import * as THREE from "three";
import {INDOOR_WALL_HEIGHT,type IndoorWall} from "./campusIndoorWorld";
/** Synthetic architectural finishes, not measured DUTH interiors. Wall details
 * are shallow surface treatments attached to the existing wall mesh so the
 * cutaway scale and the plant's immutable wall rectangles remain authoritative.
 * No decorative furniture is placed in navigable free space. */
export function createIndoorFinishKit(){
 const lower=new THREE.MeshStandardMaterial({color:0xb8c3c4,roughness:.85});
 const base=new THREE.MeshStandardMaterial({color:0x53646d,roughness:.78});
 const cap=new THREE.MeshStandardMaterial({color:0xe9e6de,roughness:.83});
 const panel=new THREE.MeshStandardMaterial({color:0x899da5,roughness:.74,metalness:.08});
 const seam=new THREE.MeshStandardMaterial({color:0x3e555f,roughness:.82});
 const unit=new THREE.BoxGeometry(1,1,1);
 function add(parent:THREE.Object3D,w:number,h:number,d:number,x:number,y:number,z:number,mat:THREE.Material){
  const mesh=new THREE.Mesh(unit,mat);mesh.scale.set(w,h,d);mesh.position.set(x,y,z);mesh.receiveShadow=true;parent.add(mesh);return mesh;
 }
 function wall(mesh:THREE.Mesh,rect:IndoorWall){
  const w=rect.east-rect.west,d=rect.south-rect.north,h=INDOOR_WALL_HEIGHT;
  const longX=w>=d,length=longX?w:d,thickness=longX?d:w;
  const group=new THREE.Group();group.name="Illustrative wall finishes";mesh.add(group);
  const surface=(len:number,height:number,depth:number,u:number,v:number,n:number,mat:THREE.Material)=>{
   if(longX)add(group,len,height,depth,u,v,n,mat);
   else add(group,depth,height,len,n,v,u,mat);
  };
  // Colours and millimetre-scale relief make the existing wall volumes legible.
  for(const side of [-1,1]){
   const face=side*(thickness/2+.002);
   surface(length,.76,.006,0,-h/2+.43,face,lower);
   surface(length,.105,.014,0,-h/2+.06,side*(thickness/2+.006),base);
   surface(length,.025,.009,0,-h/2+.83,face,cap);
   // Interior obstruction on the upper floor is already a solid sensor/collision
   // volume. Its faces resemble a full-height equipment storage enclosure.
   if(w>1&&d>1){
    const count=Math.max(2,Math.floor(length/.55));
    for(let i=0;i<count;i++){
     const u=(i+.5)*length/count-length/2;
     surface(length/count-.025,1.9,.012,u,-.02,side*(thickness/2+.01),panel);
     surface(.025,.19,.018,u+length/count*.32,-.05,side*(thickness/2+.019),seam);
    }
   }
  }
  return group;
 }
 function floor(parent:THREE.Object3D){
  const group=new THREE.Group();group.name="Synthetic circulation finishes";parent.add(group);
  const corridor=new THREE.MeshStandardMaterial({color:0xb4bdbe,roughness:.9});
  const border=new THREE.MeshStandardMaterial({color:0x758b92,roughness:.82});
  const tile=new THREE.MeshStandardMaterial({color:0xc2c5bd,roughness:.92});
  // Flat floor finishes only, with distinct room zones and central circulation.
  add(group,23,.004,3.48,12,.003,9,corridor);
  for(const z of [7.31,10.69])add(group,23,.004,.085,12,.006,z,border);
  for(const z of [3.625,14.375])for(const x of [4.25,12,19.75])add(group,7.35,.004,5.9,x,.003,z,tile);
  return group;
 }
 return {wall,floor};
}
