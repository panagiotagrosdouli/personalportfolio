import * as THREE from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";

// Batch only direct mesh children of each rigid transform. Never merge across
// joint groups, transparent materials or different shadow flags.
export function batchRigidAndroidMeshes(root:THREE.Group,options:{preserveNamed?:boolean;rootOnly?:boolean;batchName?:string}={}){
 const groups:THREE.Object3D[]=[];
 root.traverse(node=>{if(node instanceof THREE.Group&&(!options.rootOnly||node===root))groups.push(node);});
 const originalGeometries=new Set<THREE.BufferGeometry>();
 let before=0,after=0,expandedBytes=0,mergedBytes=0;
 for(const parent of groups){
  const batches=new Map<string,THREE.Mesh[]>();
  for(const node of parent.children){
   if(!(node instanceof THREE.Mesh))continue;
   before++;
   if(node instanceof THREE.InstancedMesh||node instanceof THREE.SkinnedMesh||Array.isArray(node.material)||node.material.transparent||node.children.length||!node.visible||(options.preserveNamed&&!!node.name)){after++;continue;}
   // Never combine incompatible vertex layouts (the custom skull has no UVs).
   // Preserve the existing attributes instead of inventing texture coordinates.
   const layout=["position","normal","uv"].map(name=>{const a=node.geometry.getAttribute(name);return a?`${name}:${a.itemSize}:${a.normalized}:${a.array.constructor.name}`:`${name}:absent`;}).join("|");
   const key=node.material.uuid+":"+node.castShadow+":"+node.receiveShadow+":"+node.renderOrder+":"+node.layers.mask+":"+layout;
   const batch=batches.get(key)??[];batch.push(node);batches.set(key,batch);
  }
  for(const parts of batches.values()){
   if(parts.length<2){after+=parts.length;continue;}
   // Keep shared vertices and triangle indices whenever every source is indexed.
   // Mixed layouts retain the nonindexed fallback. No welding or simplification.
   const indexed=parts.every(part=>part.geometry.index!==null);
   const copies=parts.map(part=>{
    part.updateMatrix();
    const geometry=!indexed&&part.geometry.index?part.geometry.toNonIndexed():part.geometry.clone();
    geometry.applyMatrix4(part.matrix);
    // All android materials use only position, normals and UVs.
    for(const name of Object.keys(geometry.attributes))if(!["position","normal","uv"].includes(name))geometry.deleteAttribute(name);
    geometry.clearGroups();
    return geometry;
   });
   const merged=mergeGeometries(copies,false);
   if(merged){
    for(const g of copies){const vertices=g.index?.count??g.getAttribute("position").count;for(const attr of Object.values(g.attributes))expandedBytes+=vertices*attr.itemSize*attr.array.BYTES_PER_ELEMENT;}
    for(const attr of Object.values(merged.attributes))mergedBytes+=attr.array.byteLength;
    mergedBytes+=merged.index?.array.byteLength??0;
   }
   copies.forEach(g=>g.dispose());
   if(!merged){after+=parts.length;continue;}
   const first=parts[0],mesh=new THREE.Mesh(merged,first.material);
   mesh.name=options.batchName??"Rigid android material batch";mesh.castShadow=first.castShadow;mesh.receiveShadow=first.receiveShadow;
   mesh.renderOrder=first.renderOrder;mesh.layers.mask=first.layers.mask;
   merged.computeBoundingBox();merged.computeBoundingSphere();
   for(const part of parts){originalGeometries.add(part.geometry);parent.remove(part);}
   parent.add(mesh);after++;
  }
 }
 // The primitive geometries are shared by many joints; release only unused ones.
 const retained=new Set<THREE.BufferGeometry>();
 root.traverse(node=>{if(node instanceof THREE.Mesh)retained.add(node.geometry);});
 for(const geometry of originalGeometries)if(!retained.has(geometry))geometry.dispose();
 root.userData.androidMeshCounts={before,after};
 root.userData.rigidBatchGeometryBytes={expandedBytes,mergedBytes};
 return {before,after};
}
