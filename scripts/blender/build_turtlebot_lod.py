#!/usr/bin/env python3
"""Candidate visual LODs for the licensed TurtleBot3 STL meshes.
Never overwrite source meshes or change URDF scales/joints. A sampled surface
error gate is a screening test, not a certified geometric Hausdorff bound.
Candidates are artifacts only until visual approval and runtime integration."""
import json
import math
from pathlib import Path
import sys
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT/"public/models/turtlebot3/meshes/meshes"
OUT = Path(sys.argv[sys.argv.index("--")+1]).resolve()
OUT.mkdir(parents=True, exist_ok=True)

def mesh_info(obj):
    mesh = obj.data
    mesh.calc_loop_triangles()
    vertices = [obj.matrix_world @ v.co for v in mesh.vertices]
    triangles = [tuple(t.vertices) for t in mesh.loop_triangles]
    if not vertices or not triangles or not all(math.isfinite(x) for v in vertices for x in v):
        raise ValueError("Invalid source or derivative")
    lo = Vector(tuple(min(v[i] for v in vertices) for i in range(3)))
    hi = Vector(tuple(max(v[i] for v in vertices) for i in range(3)))
    return vertices, triangles, lo, hi

def sampled_distance(vertices, triangles, target):
    # Uniform deterministic vertex and triangle-centroid subsampling.
    stride = max(1, math.ceil(len(vertices)/4096))
    face_stride = max(1, math.ceil(len(triangles)/4096))
    points = vertices[::stride] + [sum((vertices[i] for i in t), Vector((0,0,0)))/3
                                    for t in triangles[::face_stride]]
    distances = [target.find_nearest(p)[3] for p in points]
    if any(d is None or not math.isfinite(d) for d in distances):
        raise ValueError("Nearest-surface query failed")
    return max(distances)

reports = []
for source in sorted(SOURCE.rglob("*.stl")):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if bpy.app.version >= (4,0,0):
        bpy.ops.wm.stl_import(filepath=str(source))
    else:
        bpy.ops.import_mesh.stl(filepath=str(source))
    objects = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    if len(objects) != 1:
        raise RuntimeError("Expected one STL mesh: "+str(source))
    obj = objects[0]
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    original, faces, lo, hi = mesh_info(obj)
    diagonal = (hi-lo).length
    if diagonal <= 0:
        raise ValueError("Degenerate source bounds")
    original_bvh = BVHTree.FromPolygons(original, faces, all_triangles=True)
    if obj.data.users > 1:
        obj.data = obj.data.copy()
    modifier = obj.modifiers.new("Candidate visual LOD", "DECIMATE")
    modifier.ratio = .45
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    reduced, reduced_faces, rlo, rhi = mesh_info(obj)
    reduced_bvh = BVHTree.FromPolygons(reduced,reduced_faces,all_triangles=True)
    bounds_error = max((lo-rlo).length,(hi-rhi).length)/diagonal
    sampled_error = max(sampled_distance(original,faces,reduced_bvh),
                        sampled_distance(reduced,reduced_faces,original_bvh))/diagonal
    accepted = len(reduced_faces) < len(faces)*.7 and bounds_error <= .002 and sampled_error <= .004
    entry = {"source":str(source.relative_to(ROOT)), "source_triangles":len(faces),
             "candidate_triangles":len(reduced_faces),"relative_bounds_error":bounds_error,
             "relative_sampled_surface_error":sampled_error,"screening_accepted":accepted}
    if accepted:
        obj.name = source.stem+" candidate LOD"
        destination = OUT/(source.stem+".candidate.glb")
        # Export selected evaluated object; reject a GLB that silently contains no mesh.
        bpy.ops.object.select_all(action="DESELECT")
        obj.hide_set(False)
        obj.hide_viewport=False
        obj.hide_render=False
        obj.select_set(True)
        bpy.context.view_layer.objects.active=obj
        bpy.ops.export_scene.gltf(filepath=str(destination),export_format="GLB",use_selection=True)
        import struct
        raw=destination.read_bytes()
        if len(raw)<20 or raw[:4]!=b"glTF":
            raise RuntimeError("Invalid exported GLB header")
        json_size=struct.unpack_from("<I",raw,12)[0]
        doc=json.loads(raw[20:20+json_size])
        exported_triangles=sum(doc["accessors"][p["indices"]]["count"]//3 for m in doc.get("meshes",[]) for p in m.get("primitives",[]) if p.get("mode",4)==4 and "indices" in p)
        entry["exported_triangles"]=exported_triangles
        if exported_triangles != len(reduced_faces):
            entry["screening_accepted"]=False
            entry["rejection"]="Exported mesh triangle count did not match screened candidate"
            destination.unlink()
        else:
            entry["file"] = destination.name
            entry["bytes"] = destination.stat().st_size
    reports.append(entry)

if not reports:
    raise RuntimeError("No pinned STL source meshes")
report = {"license":"Apache-2.0; original TurtleBot3 source files and notices retained",
          "scope":"candidate visual derivatives; no runtime loading, no URDF change",
          "blender_version":bpy.app.version_string,"entries":reports}
(OUT/"lod-report.json").write_text(json.dumps(report,indent=2)+"\n")
print(json.dumps(report))
