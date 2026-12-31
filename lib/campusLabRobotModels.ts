import * as THREE from "three";
import {batchRigidAndroidMeshes} from "./androidMeshBatch";
/** Procedural visual models for the campus-scale laboratory. They retain the
 * existing synthetic plant dimensions, rotor pivots and wheel axes. They are
 * not new collision models or replicas of a particular manufactured robot. */
export function createCampusLabRobots(){
 const drone=new THREE.Group(),ugv=new THREE.Group();
 drone.name="Campus UAV mechanical display";ugv.name="Campus UGV mechanical display";
 const mat=(color:number,roughness:number,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
 const shell=mat(0xe4e9ec,.39,.18),metal=mat(0x46525b,.32,.72),dark=mat(0x232b30,.61,.14),rubber=mat(0x202428,.94),optical=mat(0x234f60,.17,.42),board=mat(0x36554c,.72,.08),accent=mat(0x6a8292,.34,.45);
 const red=mat(0xb34e49,.45),green=mat(0x4d936a,.45);
 const geometries=new Map<string,THREE.BufferGeometry>();
 function cached(key:string,make:()=>THREE.BufferGeometry){let g=geometries.get(key);if(!g){g=make();geometries.set(key,g);}return g;}
 function mesh(parent:THREE.Object3D,g:THREE.BufferGeometry,m:THREE.Material,x:number,y:number,z:number){
  const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;
 }
 function box(parent:THREE.Object3D,w:number,h:number,d:number,x:number,y:number,z:number,m:THREE.Material){
  return mesh(parent,cached("box:"+[w,h,d].join(","),()=>new THREE.BoxGeometry(w,h,d)),m,x,y,z);
 }
 function cylinder(parent:THREE.Object3D,r:number,h:number,x:number,y:number,z:number,m:THREE.Material){
  return mesh(parent,cached("cyl:"+[r,h].join(","),()=>new THREE.CylinderGeometry(r,r,h,20)),m,x,y,z);
 }
 // Upper and lower structural plates and the battery cradle.
 box(drone,.34,.035,.43,0,.085,0,shell);box(drone,.31,.095,.35,0,.027,0,dark);
 box(drone,.32,.025,.40,0,-.027,0,metal);box(drone,.20,.055,.23,0,-.058,.055,board);
 for(const x of [-.135,.135])for(const z of [-.16,.16])cylinder(drone,.011,.11,x,.031,z,metal);
 // Camera mount and optical barrel, at the pre-existing front camera location.
 box(drone,.18,.09,.13,0,-.055,-.20,dark);
 const lens=cylinder(drone,.042,.024,0,-.055,-.276,optical);lens.rotation.x=Math.PI/2;
 for(const x of [-.145,.145]){
  box(drone,.025,.045,.30,x,-.105,0,dark);
  for(const z of [-.115,.115])box(drone,.025,.07,.025,x,-.066,z,metal);
 }
 const rotors:THREE.Group[]=[];
 for(const x of [-.32,.32])for(const z of [-.32,.32]){
  const arm=box(drone,.48,.045,.045,x/2,.055,z/2,dark);arm.rotation.y=-Math.atan2(z,x);
  cylinder(drone,.067,.055,x,.070,z,metal);
  cylinder(drone,.052,.025,x,.104,z,dark);
  box(drone,.025,.019,.035,x,.040,z,z<0?red:green);
  const rotor=new THREE.Group();rotor.position.set(x,.105,z);
  cylinder(rotor,.027,.035,0,.018,0,metal);
  // Tapered opposed blades with the original 0.44 m diameter.
  const g=cached("blade",()=>{const shape=new THREE.Shape();shape.moveTo(.018,-.015);shape.lineTo(.12,-.033);shape.lineTo(.218,-.016);shape.lineTo(.22,.003);shape.lineTo(.10,.024);shape.lineTo(.018,.014);shape.closePath();const geo=new THREE.ExtrudeGeometry(shape,{depth:.006,bevelEnabled:false});geo.rotateX(-Math.PI/2);return geo;});
  for(const angle of [0,Math.PI]){const blade=mesh(rotor,g,dark,0,.025,0);blade.rotation.y=angle;}
  drone.add(rotor);rotors.push(rotor);
 }
 // Stacked ground-robot platform, visible standoffs and protected electronics.
 box(ugv,.54,.055,.68,0,.165,0,dark);
 box(ugv,.51,.035,.64,0,.25,0,shell);
 box(ugv,.39,.07,.45,0,.42,0,metal);
 box(ugv,.33,.10,.41,0,.325,0,board);
 for(const x of [-.20,.20])for(const z of [-.24,.24])cylinder(ugv,.018,.20,x,.30,z,metal);
 for(const z of [-.32,.32])box(ugv,.44,.07,.045,0,.185,z,rubber);
 box(ugv,.22,.07,.06,0,.285,-.32,dark);
 for(const x of [-.065,.065]){const c=cylinder(ugv,.024,.016,x,.285,-.356,optical);c.rotation.x=Math.PI/2;}
 cylinder(ugv,.085,.025,0,.465,0,dark);cylinder(ugv,.085,.055,0,.505,0,optical);cylinder(ugv,.085,.025,0,.545,0,accent);
 const wheels:THREE.Group[]=[];
 for(const x of [-.36,.36]){
  const wheel=new THREE.Group();wheel.position.set(x,.17,0);
  const tire=cylinder(wheel,.17,.10,0,0,0,rubber);tire.rotation.z=Math.PI/2;
  for(const side of [-1,1]){const hub=cylinder(wheel,.093,.014,side*.052,0,0,metal);hub.rotation.z=Math.PI/2;}
  const treads=new THREE.InstancedMesh(cached("tread",()=>new THREE.BoxGeometry(.091,.009,.025)),dark,18);
  const o=new THREE.Object3D();
  for(let i=0;i<18;i++){const a=i*Math.PI*2/18;o.position.set(0,.166*Math.cos(a),.166*Math.sin(a));o.rotation.set(a,0,0);o.updateMatrix();treads.setMatrixAt(i,o.matrix);}
  treads.instanceMatrix.needsUpdate=true;treads.computeBoundingSphere();wheel.add(treads);
  ugv.add(wheel);wheels.push(wheel);
 }
 // Merge only fixed pieces sharing the same material within each pivot.
 // Instanced treads and independent wheel/rotor groups remain intact.
 const assembly=new THREE.Group();assembly.add(drone,ugv);
 batchRigidAndroidMeshes(assembly,{batchName:"Rigid laboratory mechanical parts"});
 assembly.remove(drone,ugv);
 return {drone,ugv,rotors,wheels};
}
