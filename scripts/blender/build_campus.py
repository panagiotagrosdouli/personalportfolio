#!/usr/bin/env python3
"""Offline authoring reference for the mapped campus-scale shell, not the
cinematic courtyard reconstruction. No external downloads or paid addons.

Check the input without Blender:
    python3 scripts/blender/build_campus.py --check-only
Build editable .blend and optional GLB with Blender 4.x:
    blender --background --python scripts/blender/build_campus.py -- --output-dir artifacts/campus-authoring

The Blender Z-up model exports via glTF's Y-up convention, with east +X
and south +Z. This is a separate editable reference, not a new sensor plant.
"""
import argparse
import json
import math
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "data/geography/duth-ece-footprint.snapshot.geojson"
HEIGHT = 9.0

def footprint():
    feature = json.loads(SOURCE.read_text(encoding="utf-8"))
    ring = feature["geometry"]["coordinates"][0]
    if feature["properties"]["osm_way"] != 468190902 or ring[0] != ring[-1]:
        raise ValueError("Invalid source footprint")
    points = [((lon-24.91409)*111319.49*math.cos(math.radians(41.13966)),
               (lat-41.13966)*111319.49) for lon, lat in ring[:-1]]
    if len(points) != 50 or not all(math.isfinite(v) for p in points for v in p):
        raise ValueError("Unexpected source outline")
    area = sum(x*points[(i+1)%len(points)][1]-y*points[(i+1)%len(points)][0]
               for i, (x, y) in enumerate(points))/2
    if abs(area) < 1:
        raise ValueError("Degenerate source outline")
    return points if area > 0 else list(reversed(points))

def build(output, points):
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0

    def material(name, color, roughness, metallic=0.0):
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        node = m.node_tree.nodes.get("Principled BSDF")
        node.inputs["Base Color"].default_value = (*color, 1)
        node.inputs["Roughness"].default_value = roughness
        node.inputs["Metallic"].default_value = metallic
        m.diffuse_color = (*color, 1)
        return m

    plaster = material("Illustrative white plaster", (.78,.77,.71), .83)
    roof = material("Illustrative blue grey metal roof", (.39,.45,.48), .62,.25)
    glass = material("Illustrative glazing", (.13,.21,.25), .23,.22)
    frame = material("Illustrative aluminium", (.16,.18,.18), .48,.45)
    base = material("Illustrative plinth", (.34,.34,.30), .91)
    n = len(points)
    verts = [(x,y,z) for z in (0,HEIGHT) for x,y in points]
    faces = [tuple(reversed(range(n))),tuple(range(n,2*n))]
    faces += [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    mesh = bpy.data.meshes.new("Mapped outline solid")
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    shell = bpy.data.objects.new("ECE mapped outline, assumed 9m", mesh)
    scene.collection.objects.link(shell)
    mesh.materials.append(plaster)
    mesh.materials.append(roof)
    mesh.polygons[1].material_index = 1
    shell["source"] = "OpenStreetMap way 468190902, recovered pinned acquisition snapshot"
    shell["attribution"] = "© OpenStreetMap contributors (ODbL 1.0)"
    shell["limitations"] = "Assumed height and illustrative facade; not a measured digital twin"

    # All repeat elements share mesh geometry. Local cube X is along the wall,
    # local Y is normal to it; the original footprint remains unchanged.
    units = {}
    def part(name, width, height, depth, x, y, z, angle, mat):
        key = mat.name
        if key not in units:
            vs = [(a/2,b/2,c/2) for c in (-1,1) for b in (-1,1) for a in (-1,1)]
            fs = [(0,2,3,1),(4,5,7,6),(0,1,5,4),(1,3,7,5),(3,2,6,7),(2,0,4,6)]
            data = bpy.data.meshes.new(name+" shared unit")
            data.from_pydata(vs,[],fs)
            data.update()
            data.materials.append(mat)
            units[key] = data
        obj = bpy.data.objects.new(name, units[key])
        scene.collection.objects.link(obj)
        obj.location = (x,y,z)
        obj.rotation_euler.z = angle
        obj.scale = (width,depth,height)
        return obj

    for i, (ax, ay) in enumerate(points):
        bx, by = points[(i+1)%n]
        length = math.hypot(bx-ax, by-ay)
        if length < 2.8:
            continue
        tx, ty = (bx-ax)/length, (by-ay)/length
        nx, ny = ty, -tx
        angle = math.atan2(ty, tx)
        def local(name,w,h,d,u,z,offset,mat):
            return part(name,w,h,d,ax+tx*u+nx*offset,ay+ty*u+ny*offset,z,angle,mat)
        local("Plinth",length,.44,.12,length/2,.22,.03,base)
        local("Roof coping",length,.18,.16,length/2,8.89,.08,roof)
        count = max(1,int(length/5.4))
        pitch = length/count
        w, h = min(3.65,pitch*.68), 1.16
        for j in range(count):
            u = (j+.5)*pitch
            for z in (1.65,4.65,7.65):
                local("Glazing",w,h,.035,u,z,.115,glass)
                local("Sill",w+.30,.095,.31,u,z-h/2-.07,.19,plaster)
                local("Lintel",w+.28,.13,.26,u,z+h/2+.065,.17,plaster)
                for side in (-1,1):
                    local("Jamb",.055,h+.06,.095,u+side*w/2,z,.17,frame)
                    local("Horizontal frame",w+.055,.055,.095,u,z+side*h/2,.17,frame)
                panes = max(2,round(w/.78))
                for k in range(1,panes):
                    local("Mullion",.035,h,.07,u-w/2+k*w/panes,z,.17,frame)

    # Editable asset only: no cameras, lights or fabricated interior survey.
    output.mkdir(parents=True, exist_ok=True)
    blend = output/"duth-campus-authoring.blend"
    glb = output/"duth-campus-authoring.glb"
    bpy.ops.wm.save_as_mainfile(filepath=str(blend))
    bpy.ops.export_scene.gltf(filepath=str(glb),export_format="GLB")
    manifest = {"source":str(SOURCE.relative_to(ROOT)), "attribution":"© OpenStreetMap contributors",
                "license":"ODbL 1.0 (source geography)", "vertices":n,
                "height_m":HEIGHT, "assumed_height":True,
                "coordinate_system":"glTF Y-up, +X east, +Z south",
                "scope":"Editable schematic exterior only; not used by runtime sensors",
                "files":[{"name":p.name,"bytes":p.stat().st_size} for p in (blend,glb)]}
    (output/"manifest.json").write_text(json.dumps(manifest,indent=2)+"\n",encoding="utf-8")

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check-only",action="store_true")
    parser.add_argument("--output-dir",type=Path,default=ROOT/"artifacts/campus-authoring")
    argv = sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else sys.argv[1:]
    args = parser.parse_args(argv)
    points = footprint()
    if args.check_only:
        print(json.dumps({"vertices":len(points),"assumed_height_m":HEIGHT,
                          "width_m":max(x for x,y in points)-min(x for x,y in points),
                          "length_m":max(y for x,y in points)-min(y for x,y in points)}))
        return
    build(args.output_dir.resolve(),points)

if __name__ == "__main__":
    main()
