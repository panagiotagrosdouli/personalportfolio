import * as THREE from "three";
import type {IndoorFixture} from "./campusIndoorWorld";
/** Solid-base laboratory furniture. All decorative geometry remains inside the
 * very same rectangle used by the planar collision and LiDAR models. */
export function createIndoorFixtureKit(){
 const unit=new THREE.BoxGeometry(1,1,1);
 const body=new THREE.MeshStandardMaterial({color:0x9caab0,roughness:.72,metalness:.18});
 const top=new THREE.MeshStandardMaterial({color:0x39464d,roughness:.58,metalness:.14});
 const panel=new THREE.MeshStandardMaterial({color:0xc2c9c8,roughness:.78});
 const handle=new THREE.MeshStandardMaterial({color:0x586770,roughness:.4,metalness:.65});
 function box(root:THREE.Group,w:number,h:number,d:number,x:number,y:number,z:number,mat:THREE.Material){
  const o=new THREE.Mesh(unit,mat);o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=true;o.receiveShadow=true;root.add(o);return o;
 }
 function create(f:IndoorFixture){
  const b=f.bounds,w=b.east-b.west,d=b.south-b.north,h=f.height;
  const root=new THREE.Group();root.name="Synthetic "+f.kind;
  root.position.set((b.west+b.east)/2,0,(b.north+b.south)/2);
  // A full solid body spans the footprint at planar LiDAR height.
  box(root,w,h-.045,d-.016,0,(h-.045)/2,-.008,body);
  box(root,w,.045,d,0,h-.0225,0,top);
  const count=Math.max(2,Math.floor(w/.55));
  for(let i=0;i<count;i++){
   const x=(i+.5)*w/count-w/2;
   // Recessed-looking panels and handles stay on the inside of the footprint.
   box(root,w/count-.035,h-.16,.012,x,h/2-.025,d/2-.008,panel);
   box(root,.022,.13,.012,x+w/count*.30,h*.63,d/2-.006,handle);
  }
  return root;
 }
 return {create};
}
