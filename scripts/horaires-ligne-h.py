#!/usr/bin/env python3
"""Extrait le calendrier et les trains directs de la ligne H du GTFS IDFM."""
import csv
import gzip
import io
import json
import sys
import zipfile
from collections import defaultdict
from datetime import date, timedelta
from pathlib import Path

SOURCE = "https://transport.data.gouv.fr/datasets/reseau-urbain-et-interurbain-dile-de-france-mobilites"
ROUTE = "IDFM:C01737"

def rows(archive, file):
    with archive.open(file + ".txt") as member:
        yield from csv.DictReader(io.TextIOWrapper(member, encoding="utf-8-sig"))

def seconds(hour):
    h, m, s = map(int, hour.split(":"))
    return 3600 * h + 60 * m + s

def parse_day(value):
    return date(int(value[:4]), int(value[4:6]), int(value[6:]))

with zipfile.ZipFile(sys.argv[1]) as archive:
    trips = {row["trip_id"]: row for row in rows(archive, "trips") if row["route_id"] == ROUTE}
    if not trips:
        raise SystemExit("Ligne H absente du GTFS")
    services = {row["service_id"] for row in trips.values()}
    active = defaultdict(set)
    days = ("monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday")
    for row in rows(archive, "calendar"):
        service = row["service_id"]
        if service not in services:
            continue
        start, end = parse_day(row["start_date"]), parse_day(row["end_date"])
        for offset in range((end - start).days + 1):
            day = start + timedelta(days=offset)
            if row[days[day.weekday()]] == "1":
                active[service].add(day)
    for row in rows(archive, "calendar_dates"):
        service = row["service_id"]
        if service in services:
            day = parse_day(row["date"])
            if row["exception_type"] == "1":
                active[service].add(day)
            else:
                active[service].discard(day)

    names = {row["stop_id"]: row["stop_name"] for row in rows(archive, "stops")
             if row["stop_id"].startswith("IDFM:monomodalStopPlace:")}
    calls = defaultdict(list)
    with archive.open("stop_times.txt") as stream:
        header = next(stream).decode("utf-8-sig").strip().split(",")
        position = {name: i for i, name in enumerate(header)}
        for line in stream:
            trip = line.split(b",", 1)[0].decode()
            if trip not in trips:
                continue
            fields = next(csv.reader([line.decode()]))
            def get(name):
                return fields[position[name]]
            station = get("stop_id")
            if station not in names or not get("arrival_time") or not get("departure_time"):
                continue
            calls[trip].append((int(get("stop_sequence")), int(station.rsplit(":", 1)[1]),
                                seconds(get("arrival_time")), seconds(get("departure_time")),
                                get("pickup_type") != "1", get("drop_off_type") != "1"))

dates = sorted(set().union(*active.values()))
date_indices = {day: i for i, day in enumerate(dates)}
stations = {}
patterns = {}
data = []
for trip_id, trip in trips.items():
    service_days = active[trip["service_id"]]
    stops = sorted(calls[trip_id])
    if not service_days or len(stops) < 2:
        continue
    station_ids = tuple(row[1] for row in stops)
    patterns.setdefault(station_ids, len(patterns))
    for station in station_ids:
        stations[station] = names[f"IDFM:monomodalStopPlace:{station}"]
    data.append([trip["trip_short_name"], trip["trip_headsign"], patterns[station_ids],
                 sorted(date_indices[day] for day in service_days),
                 [[arrival, departure, int(pickup) + 2 * int(dropoff)]
                  for _, _, arrival, departure, pickup, dropoff in stops]])
if len(stations) != 50 or not data:
    raise SystemExit(f"Extraction incomplète : {len(stations)} gares, {len(data)} services")
output = {"source": SOURCE, "dates": [str(day) for day in dates], "gares": stations,
          "parcours": list(patterns), "trains": data}
Path(sys.argv[2]).write_bytes(gzip.compress(json.dumps(output, ensure_ascii=False, separators=(",", ":")).encode(), mtime=0))
print(f"{len(data)} services, {len(stations)} gares, {dates[0]} → {dates[-1]}")
