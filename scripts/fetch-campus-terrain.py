#!/usr/bin/env python3
"""Acquire EU-DEM samples for the real ECE campus, without inventing elevation."""
import json
import math
import time
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen

LAT, LON = 41.13966, 24.91409
STEP, SIZE = 100, 31
DEST = Path("public/media/duth-ece-terrain.json")
METRES = 111319.49
points = [(LAT + (j-SIZE//2)*STEP/METRES,
           LON + (i-SIZE//2)*STEP/(METRES*math.cos(math.radians(LAT))))
          for j in range(SIZE) for i in range(SIZE)]
heights = []
for start in range(0, len(points), 100):
    batch = points[start:start+100]
    url = "https://api.opentopodata.org/v1/eudem25m?" + urlencode({
        "locations": "|".join(f"{lat:.7f},{lon:.7f}" for lat,lon in batch),
        "interpolation": "bilinear"})
    with urlopen(url, timeout=60) as response:
        payload = json.load(response)
    results = payload.get("results", [])
    if payload.get("status") != "OK" or len(results) != len(batch):
        raise ValueError("Invalid DEM response")
    for point, result in zip(batch, results):
        value = result.get("elevation")
        location = result.get("location", {})
        if not isinstance(value, (int,float)) or not math.isfinite(value):
            raise ValueError("Missing or invalid elevation; refusing synthetic fill")
        if abs(location.get("lat", 999)-point[0]) > 1e-5 or abs(location.get("lng", 999)-point[1]) > 1e-5:
            raise ValueError("DEM response coordinate mismatch")
        heights.append(round(value, 3))
    time.sleep(1.2)
DEST.parent.mkdir(parents=True, exist_ok=True)
data = dict(dataset="eudem25m", source="https://www.opentopodata.org/datasets/eudem/",
            attribution="European Union, Copernicus Land Monitoring Service, European Environment Agency (EEA); Open Topo Data",
            latitude=LAT, longitude=LON, step=STEP, size=SIZE, heights=heights)
tmp = DEST.with_suffix(".tmp")
tmp.write_text(json.dumps(data, separators=(",",":"))+"\n")
tmp.replace(DEST)
print(f"EU-DEM: {len(heights)} real samples, {min(heights):.2f}–{max(heights):.2f} m")
