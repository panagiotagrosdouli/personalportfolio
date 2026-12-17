#!/usr/bin/env python3
"""Independent photo-informed architectural asset, NOT the simulation plant.
Usage: python scripts/build_advanced_campus.py SOURCE.geojson OUTPUT_DIR
Requires numpy, shapely>=2.1 and trimesh. Geometry in metres, glTF Y-up.
"""
import json, math, sys
from pathlib import Path
import numpy as np
import shapely
from shapely.geometry import Polygon, Point
from shapely.geometry.polygon import orient
import trimesh
from trimesh.visual.material import PBRMaterial
from trimesh.visual.texture import TextureVisuals

source, out = Path(sys.argv[1]), Path(sys.argv[2]); out.mkdir(parents=True,exist_ok=True)
f=json.loads(source.read_text()); assert f['properties']['osm_way']==468190902
ring=f['geometry']['coordinates'][0]
points=np.array([[(lon-24.91409)*111319.49*math.cos(math.radians(41.13966)),(lat-41.13966)*111319.49] for lon,lat in ring[:-1]])
foot=orient(Polygon(points),sign=1); assert foot.is_valid and len(points)==50
anchors=np.array([[-28.596,-2.994],[-14.512,-46.465],[-44.651,30.579],[-18.108,-53.211]])
idx=[int(np.argmin(np.linalg.norm(points-a,axis=1))) for a in anchors]; assert len(set(idx))==4 and max(np.linalg.norm(points[i]-a) for i,a in zip(idx,anchors))<.25
start,end,outer=points[idx[0]],points[idx[1]],points[idx[2]]
axis=(end-start)/np.linalg.norm(end-start); span=float(np.linalg.norm(end-start)); normal=np.array([axis[1],-axis[0]]); normal*=np.sign(np.dot(outer-start,normal))
def local(u,v):return start+axis*u+normal*v
bridge=foot.intersection(Polygon([local(0,0),local(span,0),local(span,300),local(0,300)])); wings=foot.difference(bridge)
assert bridge.area>0 and abs(wings.area+bridge.area-foot.area)<1e-6
palette={'Plaster':([240,240,236,255],.86,0),'Glazing':([81,121,145,255],.23,.20),'Aluminium':([187,200,205,255],.44,.35),'Reveal':([167,174,172,255],.82,0),'Roof':([153,174,185,255],.63,.25),'Plinth':([178,182,174,255],.94,0),'Connector green':([60,114,100,255],.69,.2),'Ground':([133,150,116,255],.98,0),'Paving':([197,196,185,255],.92,0),'Asphalt':([91,98,101,255],.96,0)}
batches={k:[] for k in palette}; openings=[]
def xyz(p,h):return (float(p[0]),float(h),float(-p[1]))
def tri(mat,a,b,c):
 if np.linalg.norm(np.cross(np.subtract(b,a),np.subtract(c,a)))>1e-9:batches[mat].append([a,b,c])
def quad(mat,a,b,c,d):tri(mat,a,b,c);tri(mat,a,c,d)
def polygons(p):return [p] if p.geom_type=='Polygon' else [q for q in p.geoms if q.geom_type=='Polygon']
def horizontal(poly,h,mat,down=False):
 for p in polygons(poly):
  for t in shapely.constrained_delaunay_triangles(p).geoms:
   v=[xyz(q,h(q) if callable(h) else h) for q in orient(t,sign=1).exterior.coords[:3]]
   tri(mat,*((v[0],v[2],v[1]) if down else v))
def rect_surface(a,b,bottom,top,connector=False,exterior=True):
 a,b=np.array(a),np.array(b); d=b-a; L=float(np.linalg.norm(d))
 if L<1e-5:return
 t=d/L; n=np.array([t[1],-t[0]])
 def p(u,y,o=0):return xyz(a+t*u+n*o,y)
 def face(mat,u0,u1,y0,y1,o=0):
  if u1-u0>1e-5 and y1-y0>1e-5:quad(mat,p(u0,y0,o),p(u1,y0,o),p(u1,y1,o),p(u0,y1,o))
 holes=[]
 if exterior and L>=2.8:
  count=max(1,math.ceil(L/(2.3 if connector else 11))); pitch=L/count
  rows=[(4.85,1.67,.66)] if connector else [(1.52,1.08,.51),(4.65,.96,.85),(7.45,.96,.85)]
  for cy,h,fill in rows:
   for j in range(count):
    w=min(10,pitch*fill); u=(j+.5)*pitch
    if w>.55:holes.append((u-w/2,u+w/2,cy-h/2,cy+h/2))
 # A planar facade grid with actual empty rectangles, not decals.
 xs=sorted(set([0,L]+[x for h in holes for x in h[:2]])); ys=sorted(set([bottom,top]+[y for h in holes for y in h[2:]]))
 for u0,u1 in zip(xs,xs[1:]):
  for y0,y1 in zip(ys,ys[1:]):
   u,y=(u0+u1)/2,(y0+y1)/2
   if not any(x0<u<x1 and z0<y<z1 for x0,x1,z0,z1 in holes):face('Plaster',u0,u1,y0,y1)
 depth=.18
 for u0,u1,y0,y1 in holes:
  openings.append({'width_m':u1-u0,'height_m':y1-y0,'recess_m':depth,'connector':connector})
  for q0,q1 in [((u0,y0),(u1,y0)),((u1,y0),(u1,y1)),((u1,y1),(u0,y1)),((u0,y1),(u0,y0))]:
   quad('Reveal',p(*q0),p(*q1),p(*q1,-depth),p(*q0,-depth))
  face('Glazing',u0,u1,y0,y1,-depth)
  bar=.045
  for x in [u0,u1]:face('Aluminium',max(u0,x-bar/2),min(u1,x+bar/2),y0,y1,-depth+.012)
  for y in [y0,y1]:face('Aluminium',u0,u1,max(y0,y-bar/2),min(y1,y+bar/2),-depth+.012)
  panes=max(1,round((u1-u0)/(.75 if not connector else .60)))
  for j in range(1,panes):
   x=u0+j*(u1-u0)/panes;face('Aluminium',x-bar/2,x+bar/2,y0,y1,-depth+.012)
 if not connector:face('Plinth',0,L,bottom,bottom+.17,.006)
 face('Connector green' if connector else 'Aluminium',0,L,top-.10,top,.008)
def shell(poly,bottom,top,connector=False):
 for region in polygons(poly):
  region=orient(region,sign=1)
  horizontal(region,bottom,'Plinth',True);horizontal(region,top,'Roof')
  for r in [region.exterior,*region.interiors]:
   coords=list(r.coords)
   for a,b in zip(coords,coords[1:]):
    exterior=foot.boundary.distance(Point((np.array(a)+np.array(b))/2))<.04
    rect_surface(a,b,bottom,top,connector,exterior)
shell(wings,0,9);shell(bridge,3.3,6.35,True)
vs=[float(np.dot(np.array(q)-start,normal)) for p in polygons(bridge) for q in p.exterior.coords]; mid=(min(vs)+max(vs))/2; half=max(.1,(max(vs)-min(vs))/2)
for v0,v1 in [(min(vs)-1,mid),(mid,max(vs)+1)]:
 roof_region=bridge.intersection(Polygon([local(-1,v0),local(span+1,v0),local(span+1,v1),local(-1,v1)]))
 if roof_region.area>1e-8:horizontal(roof_region,lambda q:6.39+.32*max(0,1-abs(float(np.dot(np.array(q)-start,normal))-mid)/half),'Roof')
for u in np.arange(2,span-1,3.3):
 for v in (min(vs)+.55,max(vs)-.55):
  c=local(u,v); support=Point(c).buffer(.13,quad_segs=4)
  if bridge.covers(support):
   horizontal(support,3.3,'Connector green')
   coords=list(orient(support,sign=1).exterior.coords)
   for a,b in zip(coords,coords[1:]):quad('Connector green',xyz(a,0),xyz(b,0),xyz(b,3.3),xyz(a,3.3))
loX,loY,hiX,hiY=foot.bounds
def patch(mat,x0,y0,x1,y1,h):horizontal(Polygon([(x0,y0),(x1,y0),(x1,y1),(x0,y1)]),h,mat)
patch('Ground',loX-17,loY-14,hiX+14,hiY+14,-.045)
patch('Asphalt',loX-10,loY-9,loX-3.8,hiY+9,-.025)
patch('Paving',loX-3.7,loY-9,loX-1.83,hiY+9,-.015)
scene=trimesh.Scene(); count=0
for name,faces in batches.items():
 if not faces:continue
 vertices=np.asarray(faces,dtype=np.float64).reshape(-1,3);indices=np.arange(len(vertices)).reshape(-1,3)
 mesh=trimesh.Trimesh(vertices=vertices,faces=indices,process=False)
 color,rough,metal=palette[name];mesh.visual=TextureVisuals(material=PBRMaterial(name=name,baseColorFactor=color,roughnessFactor=rough,metallicFactor=metal,doubleSided=True))
 scene.add_geometry(mesh,node_name=name,geom_name=name);count+=len(indices)
path=out/'duth-advanced-campus.glb';path.write_bytes(scene.export(file_type='glb'))
loaded=trimesh.load(path,force='scene'); assert sum(len(m.faces) for m in loaded.geometry.values())==count
assert all(np.isfinite(m.vertices).all() for m in loaded.geometry.values())
report={'source_way':468190902,'attribution':'© OpenStreetMap contributors; ODbL 1.0','source_vertices':len(points),'footprint_area_m2':foot.area,'wing_area_m2':wings.area,'connector_area_m2':bridge.area,'partition_residual_m2':abs(wings.area+bridge.area-foot.area),'assumed_wing_height_m':9,'assumed_connector_floor_m':3.3,'window_openings':len(openings),'recess_m':.18,'triangle_count':count,'material_batches':len(loaded.geometry),'bytes':path.stat().st_size,'scope':'Photo-informed architectural hypothesis; not photogrammetry, measured elevations or simulation collision geometry. No measured interiors. GLB round-trip finite vertices and face count checked.'}
(out/'validation.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2))
