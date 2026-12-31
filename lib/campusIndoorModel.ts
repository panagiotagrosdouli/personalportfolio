import * as THREE from "three";
import {INDOOR_WALL_HEIGHT,type CampusIndoorWorld} from "./campusIndoorWorld";
import {createIndoorFinishKit} from "./campusIndoorFinishV2";
import {createIndoorFixtureKit} from "./campusIndoorFixtureV2";
/** The same single-floor physical plant and visual finishes used by the
 * mapping scene and static inspection studio. */
export function createIndoorExteriorCutaway(world:CampusIndoorWorld){
 const root=new THREE.Group();root.name="Synthetic indoor laboratory";
 const mat=(color:number,roughness=.8,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
 const floorMat=mat(0xabb3b4,.95),wallMat=mat(0xe4e1d8,.84);
 const floor=new THREE.Mesh(new THREE.BoxGeometry(24,.16,18),floorMat);floor.position.set(12,-.08,9);floor.receiveShadow=true;root.add(floor);
 const finishes=createIndoorFinishKit();finishes.floor(root);
 const walls:THREE.Mesh[]=[];
 const fixtureKit=world.fixtures.length?createIndoorFixtureKit():undefined;
 for(const w of world.walls){
  const fixture=world.fixtures.find(f=>f.bounds===w);
  if(fixture&&fixtureKit){root.add(fixtureKit.create(fixture));continue;}
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w.east-w.west,INDOOR_WALL_HEIGHT,w.south-w.north),wallMat);
  mesh.position.set((w.west+w.east)/2,INDOOR_WALL_HEIGHT/2,(w.north+w.south)/2);mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);walls.push(mesh);finishes.wall(mesh,w);
 }

 function setCutaway(fraction:number){
  const scale=Math.max(.15,Math.min(1,fraction));
  for(const wall of walls){wall.scale.y=scale;wall.position.y=INDOOR_WALL_HEIGHT*scale/2;}
 }
 return {root,walls,setCutaway};
}
