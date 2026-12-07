#!/usr/bin/env python3
"""Retrieve the real OSM ECE footprint; never substitute invented coordinates."""
import json
import math
import pathlib
import urllib.request

WAY = 468190902
URL = f"https://api.openstreetmap.org/api/0.6/way/{WAY}/full.json"
with urllib.request.urlopen(urllib.request.Request(URL, headers={"User-Agent":"DUTH-campus-portfolio/1.0 (github.com/panagiotagrosdouli/personalportfolio)"}), timeout=30) as response:
    raw = json.load(response)
way = next(e for e in raw["elements"] if e["type"] == "way" and e["id"] == WAY)
nodes = {e["id"]: e for e in raw["elements"] if e["type"] == "node"}
assert way["nodes"][0] == way["nodes"][-1], "Expected closed building footprint"
assert len(set(way["nodes"])) >= 3
ring = [[nodes[n]["lon"], nodes[n]["lat"]] for n in way["nodes"]]
assert all(abs(lon-24.91409)<0.01 and abs(lat-41.13966)<0.01 for lon,lat in ring)
assert all(math.isfinite(v) for p in ring for v in p)
assert way.get("tags",{}).get("building"), "Expected mapped building"
out = {"type":"Feature","geometry":{"type":"Polygon","coordinates":[ring]},"properties":{"osm_way":WAY,"osm_version":way.get("version"),"osm_timestamp":way.get("timestamp"),"source":URL,"attribution":"© OpenStreetMap contributors","license":"ODbL 1.0","tags":way.get("tags",{})}}
path = pathlib.Path("public/media/duth-ece-footprint.geojson")
path.parent.mkdir(parents=True,exist_ok=True)
path.write_text(json.dumps(out,ensure_ascii=False,indent=2)+"\n")
print(f"Verified mapped footprint: {len(ring)-1} vertices; {path}")
