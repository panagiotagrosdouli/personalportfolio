import {describe,it,expect} from "vitest";
import * as THREE from "three";
import {createIndoorFinishKit} from "../lib/campusIndoorFinishV2";
import {CampusIndoorWorld,INDOOR_WALL_HEIGHT} from "../lib/campusIndoorWorld";
describe("synthetic indoor architectural finishes",()=>{
 it("keeps all details attached to existing immutable wall volumes",()=>{
  const world=new CampusIndoorWorld(1),kit=createIndoorFinishKit(),root=new THREE.Group();
  for(const w of world.walls){
   const wall=new THREE.Mesh(new THREE.BoxGeometry(w.east-w.west,INDOOR_WALL_HEIGHT,w.south-w.north));
   wall.position.set((w.west+w.east)/2,INDOOR_WALL_HEIGHT/2,(w.north+w.south)/2);root.add(wall);
   const detail=kit.wall(wall,w);expect(detail.parent).toBe(wall);
   const b=new THREE.Box3().setFromObject(wall);
   expect(b.min.x).toBeGreaterThanOrEqual(w.west-.04);expect(b.max.x).toBeLessThanOrEqual(w.east+.04);
   expect(b.min.z).toBeGreaterThanOrEqual(w.north-.04);expect(b.max.z).toBeLessThanOrEqual(w.south+.04);
   wall.scale.y=.46;wall.position.y=INDOOR_WALL_HEIGHT*.46/2;
   expect(new THREE.Box3().setFromObject(wall).max.y).toBeCloseTo(INDOOR_WALL_HEIGHT*.46,5);
  }
  const floor=kit.floor(root),bounds=new THREE.Box3().setFromObject(floor);
  expect(bounds.max.y).toBeLessThan(.01);expect(bounds.min.x).toBeGreaterThanOrEqual(0);expect(bounds.max.x).toBeLessThanOrEqual(24);
  const geos=new Set<THREE.BufferGeometry>(),mats=new Set<THREE.Material>();
  root.traverse(o=>{if(o instanceof THREE.Mesh){geos.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])mats.add(m);}});
  geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());
 });
});
