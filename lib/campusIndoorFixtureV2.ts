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
 const screen=new THREE.MeshStandardMaterial({color:0x223946,roughness:.31,metalness:.12});
 const bezel=new THREE.MeshStandardMaterial({color:0x262e34,roughness:.77});
 function box(root:THREE.Group,w:number,h:number,d:number,x:number,y:number,z:number,mat:THREE.Material){
  const o=new THREE.Mesh(unit,mat);o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=true;o.receiveShadow=true;root.add(o);return o;
 }
 function create(f:IndoorFixture){
  const b=f.bounds,w=b.east-b.west,d=b.south-b.north,h=f.height;
  const root=new THREE.Group();root.name="Synthetic "+f.kind;
  root.position.set((b.west+b.east)/2,0,(b.north+b.south)/2);
  // A solid base occupies the same conservative planar footprint. Workbench
  // electronics stay above it and inside that footprint; no navigation shortcut.
  const baseHeight=f.kind==="workbench"?Math.min(.94,h):h;
  box(root,w,baseHeight-.045,d-.016,0,(baseHeight-.045)/2,-.008,body);
  box(root,w,.045,d,0,baseHeight-.0225,0,top);
  const count=Math.max(2,Math.floor(w/.55));
  for(let i=0;i<count;i++){
   const x=(i+.5)*w/count-w/2;
   // Recessed-looking panels and handles stay on the inside of the footprint.
   box(root,w/count-.035,baseHeight-.16,.012,x,baseHeight/2-.025,d/2-.008,panel);
   box(root,.022,.13,.012,x+w/count*.30,baseHeight*.63,d/2-.006,handle);
  }
  if(f.kind==="workbench"&&h-baseHeight>.25){
   const monitorW=Math.min(.52,w*.36),monitorH=.29,monitorZ=-d*.24;
   box(root,.20,.025,.17,-w*.22,baseHeight+.0125,monitorZ,bezel);
   box(root,.045,h-baseHeight-monitorH,.045,-w*.22,baseHeight+(h-baseHeight-monitorH)/2,monitorZ,handle);
   box(root,monitorW,monitorH,.047,-w*.22,h-monitorH/2,monitorZ,bezel);
   box(root,monitorW-.035,monitorH-.035,.008,-w*.22,h-monitorH/2,monitorZ+.027,screen);
   box(root,.39,.025,.15,-w*.22,baseHeight+.0125,d*.18,bezel);
   box(root,.21,.23,.33,w*.24,baseHeight+.115,-d*.14,body);
   box(root,.15,.035,.01,w*.24,baseHeight+.18,-d*.14+.17,bezel);
   for(let j=0;j<4;j++)box(root,.12,.012,.008,w*.24,baseHeight+.07+j*.022,-d*.14+.17,handle);
  }
  return root;
 }
 return {create};
}
