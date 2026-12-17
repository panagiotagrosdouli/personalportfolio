#!/usr/bin/env python3
"""Round-trip the generated GLB in Blender; check physical shell separately
from the illustrative facade trim. Run with --python-exit-code 1."""
import json
import math
from pathlib import Path
import sys
import bpy
from mathutils import Vector

output = Path(sys.argv[sys.argv.index("--")+1]).resolve()
manifest = json.loads((output/"manifest.json").read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(output/"duth-campus-authoring.glb"))
shells = [o for o in bpy.context.scene.objects if o.type == "MESH" and o.name.startswith("ECE mapped outline, assumed 9m")]
if len(shells) != 1:
    raise RuntimeError("Missing or duplicated source shell")
shell = shells[0]
vertices = [shell.matrix_world @ v.co for v in shell.data.vertices]
if not vertices or not all(math.isfinite(c) for v in vertices for c in v):
    raise RuntimeError("Invalid exported shell vertices")
source_path = Path(__file__).resolve().parents[2]/manifest["source"]
source = json.loads(source_path.read_text())
ring = source["geometry"]["coordinates"][0][:-1]
points = [((lon-24.91409)*111319.49*math.cos(math.radians(41.13966)),
           (lat-41.13966)*111319.49) for lon,lat in ring]
expected = [Vector((x,y,z)) for x,y in points for z in (0,9)]
# GLB may split vertices at material/normal seams, but the metric shell
# must retain every original top/bottom point and invent no others.
forward = max(min((v-p).length for p in expected) for v in vertices)
reverse = max(min((v-p).length for v in vertices) for p in expected)
if max(forward,reverse) > .001:
    raise RuntimeError(f"Shell round-trip error exceeds 1 mm: {forward}, {reverse}")
meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
triangles = 0
for o in meshes:
    o.data.calc_loop_triangles()
    triangles += len(o.data.loop_triangles)
    if not all(math.isfinite(c) for v in o.data.vertices for c in v.co):
        raise RuntimeError("Nonfinite mesh vertex: "+o.name)
report = {"scope":"GLB shell round-trip and finite mesh check only, not a measured campus or visual approval",
          "shell_max_vertex_error_m":max(forward,reverse),"shell_source_vertices":len(expected),
          "mesh_objects":len(meshes),"triangles":triangles,"blender_version":bpy.app.version_string}
(output/"validation.json").write_text(json.dumps(report,indent=2)+"\n")
print(json.dumps(report))
