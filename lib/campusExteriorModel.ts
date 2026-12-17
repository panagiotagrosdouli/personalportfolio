import * as THREE from "three";
import type {CampusMetricWorld} from "./campusMetricWorld";
import {createSurfaceData,createDisplayGrass,DISPLAY_GRASS_SIZE} from "./campusSurfaceData";
import {displaySurfaceFinish} from "./displaySurfaceFinish";
import {referenceRibbonAssembly,referenceFacadeRows,type FacadeFinish} from "./campusFacadeV2";
import {facadeOutwardNormal} from "./campusArchitecture";
import {roofSeamSegments} from "./campusRoofDetail";
/** Shared metric campus-scale visual asset. The mapped footprint and assumed
 * solid height are the plant boundary; exterior finish and paving are illustrative.
 * This is not the separate cinematic scene's courtyard registration. */
export function createCampusExteriorModel(world:CampusMetricWorld,maxAnisotropy=4){
 const root=new THREE.Group();root.name="Mapped campus-scale exterior";
 const material=(color:number,roughness=.7,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
 const surface=createSurfaceData("concrete",2026);
 const texture=(data:Uint8Array,color=false,size=surface.size)=>{const t=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=Math.min(8,maxAnisotropy);if(color)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t;};
 const b=world.bounds,l=world.limits,w=l.east-l.west,d=l.south-l.north,cx=(l.west+l.east)/2,cz=(l.north+l.south)/2;
 const grassData=createSurfaceData("grass",13),grassMap=texture(displaySurfaceFinish(createDisplayGrass(grassData.color),[216,220,204],.24),true,DISPLAY_GRASS_SIZE);
 grassMap.repeat.set(w/8,d/8);
 const floorMat=material(0xffffff,.96);floorMat.map=grassMap;floorMat.vertexColors=true;
 // Broad, nonperiodic-at-tile-scale landscape tint on flat ground: no change to physical height.
 const groundGeometry=new THREE.PlaneGeometry(w,d,Math.ceil(w/8),Math.ceil(d/8));
 const groundPositions=groundGeometry.getAttribute("position"),groundColors=new Float32Array(groundPositions.count*3);
 const green=new THREE.Color(0x89986b),dry=new THREE.Color(0xa6a27a),tint=new THREE.Color();
 for(let i=0;i<groundPositions.count;i++){const x=groundPositions.getX(i)+cx,z=-groundPositions.getY(i)+cz;const mix=.5+.24*Math.sin(x*.053+z*.037)+.17*Math.cos(z*.081-x*.029);tint.copy(green).lerp(dry,mix);groundColors.set([tint.r,tint.g,tint.b],i*3);}
 groundGeometry.setAttribute("color",new THREE.BufferAttribute(groundColors,3));
 const floor=new THREE.Mesh(groundGeometry,floorMat);floor.rotation.x=-Math.PI/2;floor.position.set(cx,0,cz);floor.receiveShadow=true;root.add(floor);
 const asphaltData=createSurfaceData("asphalt",11),asphaltMap=texture(displaySurfaceFinish(asphaltData.color,[221,222,220],.28),true);
 asphaltMap.repeat.set(2,(b.south-b.north+18)/4);
 const asphalt=material(0x727674,.94);asphalt.map=asphaltMap;
 const pavingMap=texture(surface.color,true);pavingMap.repeat.set(1,(b.south-b.north+18)/3);
 const paving=material(0xb9b8ad,.91);paving.map=pavingMap;
 const patch=(name:string,width:number,length:number,x:number,z:number,y:number,mat:THREE.Material)=>{
  const o=new THREE.Mesh(new THREE.PlaneGeometry(width,length),mat);o.name=name;o.rotation.x=-Math.PI/2;o.position.set(x,y,z);o.receiveShadow=true;root.add(o);
 };
 // Schematic west approach: strictly outside the mapped building bounds.
 const roadLength=b.south-b.north+18,roadZ=(b.north+b.south)/2;
 patch("Illustrative west access road",6.2,roadLength,b.west-7,roadZ,.004,asphalt);
 patch("Illustrative pedestrian pavement",1.87,roadLength,b.west-2.8,roadZ,.006,paving);
 const paint=material(0xd8d7c8,.92),marks=new THREE.InstancedMesh(new THREE.PlaneGeometry(.12,2.4),paint,Math.max(1,Math.floor(roadLength/5)));
 const marker=new THREE.Object3D();marker.rotation.x=-Math.PI/2;
 for(let i=0;i<marks.count;i++){marker.position.set(b.west-7,.009,roadZ-roadLength/2+2.5+i*5);marker.updateMatrix();marks.setMatrixAt(i,marker.matrix);}
 marks.instanceMatrix.needsUpdate=true;marks.computeBoundingSphere();root.add(marks);
 const shape=new THREE.Shape(world.outline.map(p=>new THREE.Vector2(p.x,-p.z)));
 const geometry=new THREE.ExtrudeGeometry(shape,{depth:world.height,bevelEnabled:false});geometry.rotateX(-Math.PI/2);
 const shellColor=texture(displaySurfaceFinish(surface.color,[242,242,239],.18),true),shellBump=texture(surface.height);shellColor.repeat.set(.25,.25);shellBump.repeat.set(.25,.25);
 const roof=material(0xb9c4c7,.79,.12),facade=material(0xf1f1ee,.86);roof.map=facade.map=shellColor;roof.bumpMap=facade.bumpMap=shellBump;roof.bumpScale=facade.bumpScale=.008;
 const building=new THREE.Mesh(geometry,[roof,facade]);building.castShadow=true;building.receiveShadow=true;root.add(building);
 const roofLines=roofSeamSegments([world.outline]);
 if(roofLines.length){
  const seams=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),material(0x919a9d,.76,.22),roofLines.length);
  const p=new THREE.Object3D();seams.name="Illustrative upper roof panel seams";
  roofLines.forEach((line,i)=>{p.position.set(line.x,world.height+.015,line.z);p.scale.set(line.length,.025,.032);p.updateMatrix();seams.setMatrixAt(i,p.matrix);});
  seams.instanceMatrix.needsUpdate=true;seams.computeBoundingSphere();seams.receiveShadow=true;root.add(seams);
 }
 // The same layered window kit as the cinematic campus. The shell
 // remains the only collision and analytical range boundary.
 const finish:Record<FacadeFinish,THREE.Material>={glazing:material(0x8ca9b3,.25,.16),recess:material(0x9aa7aa,.79,.05),frame:material(0xc3cdd0,.48,.30),plaster:material(0xf0f0ee,.86),base:material(0xbcc0ba,.91)};
 const panels=new Map<FacadeFinish,{x:number;y:number;z:number;yaw:number;w:number;h:number;d:number}[]>();
 const clockwise=THREE.ShapeUtils.isClockWise(world.outline.map(p=>new THREE.Vector2(p.x,-p.z)));
 for(let i=0;i<world.outline.length;i++){
  const a=world.outline[i],b=world.outline[(i+1)%world.outline.length],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz);
  if(l<2.8)continue;
  const tx=dx/l,tz=dz/l,normal=facadeOutwardNormal(tx,tz,clockwise);
  for(const [y,h,finish] of [[.18,.36,"base"],[8.92,.17,"plaster"],[9.045,.09,"plaster"]] as const){
   const list=panels.get(finish)??[];list.push({x:(a.x+b.x)/2+normal.x*.028,y,z:(a.z+b.z)/2+normal.z*.028,yaw:-Math.atan2(dz,dx),w:l,h,d:.11});panels.set(finish,list);
  }
  const innerFacing=normal.x*((world.bounds.west+world.bounds.east)/2-(a.x+b.x)/2)+normal.z*((world.bounds.north+world.bounds.south)/2-(a.z+b.z)/2)>0;
  for(const row of referenceFacadeRows(l,innerFacing))for(const p of referenceRibbonAssembly(row.width,row.height,row.ground)){
   const u=l/2+row.u+p.u;
   const list=panels.get(p.finish)??[];list.push({x:a.x+tx*u+normal.x*p.n,y:row.y+p.v,z:a.z+tz*u+normal.z*p.n,yaw:-Math.atan2(dz,dx),w:p.width,h:p.height,d:p.depth});panels.set(p.finish,list);
  }
 }
 const unitBox=new THREE.BoxGeometry(1,1,1),pose=new THREE.Object3D();
 for(const [key,list] of panels){
  const mesh=new THREE.InstancedMesh(unitBox,finish[key],list.length);
  list.forEach((p,i)=>{pose.position.set(p.x,p.y,p.z);pose.rotation.set(0,p.yaw,0);pose.scale.set(p.w,p.h,p.d);pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix);});
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.receiveShadow=true;root.add(mesh);
 }

 return {root,building};
}
