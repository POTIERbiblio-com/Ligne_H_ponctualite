import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

// Collecteur Ligne H : récupère les horaires temps réel (PRIM / IDFM, SIRI Lite)
// et enregistre chaque passage de train en gare (prévu, estimé ou réel, statut).
const BASE = "https://prim.iledefrance-mobilites.fr/marketplace";
const LINE = "STIF:Line::C01737:";

const v = (x: any) => (Array.isArray(x) ? x[0]?.value : x?.value) ?? null;

function jourParis(iso: string): string {
  return new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
}

function lignePassage(c: any, base: any, realise: boolean) {
  // On compare le départ quand il existe, sinon l'arrivée (terminus).
  const dep = !!c.AimedDepartureTime;
  const prevue = dep ? c.AimedDepartureTime : c.AimedArrivalTime;
  if (!prevue) return null;
  const reel = dep ? c.ActualDepartureTime : c.ActualArrivalTime;
  const estime = dep ? c.ExpectedDepartureTime : c.ExpectedArrivalTime;
  const brut = (dep ? c.DepartureStatus : c.ArrivalStatus) ?? c.DepartureStatus ?? c.ArrivalStatus;
  const supprime = c.DepartureStatus === "CANCELLED" || c.ArrivalStatus === "CANCELLED";
  const heure = reel ?? estime ?? null;
  const statut = supprime ? "SUPPRIME" : reel ? "REALISE" : (brut ?? (realise ? "REALISE" : "PREVU"));
  return {
    ...base,
    gare_id: v(c.StopPointRef),
    heure_prevue: prevue,
    arrivee_prevue: c.AimedArrivalTime ?? null,
    arrivee_reelle: supprime ? null : c.ActualArrivalTime ?? null,
    heure_estimee: supprime ? null : heure,
    retard_s: supprime || !heure ? null : Math.round((Date.parse(heure) - Date.parse(prevue)) / 1000),
    statut,
    maj: new Date().toISOString(),
  };
}

Deno.serve(async () => {
  const t0 = Date.now();
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  try {
    const key = (Deno.env.get("PRIM_API_KEY") ?? "").trim();
    const r = await fetch(`${BASE}/estimated-timetable?LineRef=${encodeURIComponent(LINE)}`, {
      headers: { apikey: key, Accept: "application/json", "Accept-Encoding": "gzip, deflate" },
    });
    if (!r.ok) throw new Error(`PRIM HTTP ${r.status}`);
    const j = await r.json();
    const frames = j?.Siri?.ServiceDelivery?.EstimatedTimetableDelivery?.[0]?.EstimatedJourneyVersionFrame ?? [];
    const journeys = frames.flatMap((f: any) => f.EstimatedVehicleJourney ?? []);

    const passages = new Map<string, any>();
    const gares = new Map<string, string>();
    for (const vj of journeys) {
      const course = v(vj.DatedVehicleJourneyRef);
      const ref = vj.OriginAimedDepartureTime ?? vj.RecordedCalls?.RecordedCall?.[0]?.AimedDepartureTime ?? vj.EstimatedCalls?.EstimatedCall?.[0]?.AimedDepartureTime;
      if (!course || !ref) continue;
      const base = {
        jour: jourParis(ref),
        course,
        numero: vj.TrainNumbers?.TrainNumberRef?.[0] ?? v(vj.VehicleJourneyName),
        mission: v(vj.JourneyNote),
        destination: v(vj.DestinationName),
        direction: v(vj.DirectionRef),
      };
      const appels = [
        ...(vj.RecordedCalls?.RecordedCall ?? []).map((c: any) => [c, true]),
        ...(vj.EstimatedCalls?.EstimatedCall ?? []).map((c: any) => [c, false]),
      ];
      for (const [c, realise] of appels) {
        const p = lignePassage(c, base, realise);
        if (!p || !p.gare_id) continue;
        const identifiant = `${p.jour}|${p.course}|${p.gare_id}`;
        const precedent = passages.get(identifiant);
        if (!precedent?.arrivee_reelle || p.arrivee_reelle) passages.set(identifiant, p);
        const nom = v(c.StopPointName);
        if (nom) gares.set(p.gare_id, nom);
      }
    }

    if (gares.size) {
      const { error } = await db.from("gares").upsert([...gares].map(([id, nom]) => ({ id, nom })), { onConflict: "id" });
      if (error) throw new Error("gares: " + error.message);
    }
    const rows = [...passages.values()];
    for (let i = 0; i < rows.length; i += 500) {
      const { error } = await db.from("passages").upsert(rows.slice(i, i + 500), { onConflict: "jour,course,gare_id" });
      if (error) throw new Error("passages: " + error.message);
    }
    await db.from("collectes").insert({ source: "prim_et_ligne_h", duree_ms: Date.now() - t0, ok: true, nb: rows.length });
    return new Response(JSON.stringify({ ok: true, trains: journeys.length, passages: rows.length, gares: gares.size }), { headers: { "Content-Type": "application/json" } });
  } catch (e) {
    await db.from("collectes").insert({ source: "prim_et_ligne_h", duree_ms: Date.now() - t0, ok: false, erreur: String(e).slice(0, 500) });
    return new Response(JSON.stringify({ ok: false, erreur: String(e) }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
});
