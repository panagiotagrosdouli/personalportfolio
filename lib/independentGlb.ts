/** Validate self-contained GLB before handing it to the local viewer.
 * External network resources are rejected; file bytes never leave the browser. */
export function validateLocalGlb(buffer:ArrayBuffer){
 if(buffer.byteLength<20||buffer.byteLength>20*1024*1024)throw Error("Choose a GLB up to 20 MB");
 const v=new DataView(buffer);
 if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==buffer.byteLength)throw Error("Invalid glTF 2.0 binary");
 const n=v.getUint32(12,true);
 if(v.getUint32(16,true)!==0x4e4f534a||n<2||n>buffer.byteLength-20)throw Error("Invalid GLB JSON chunk");
 const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,n)));
 if(doc.asset?.version!=="2.0")throw Error("glTF 2.0 required");
 for(const resource of [...(doc.buffers??[]),...(doc.images??[])]){
  if(resource.uri!==undefined)throw Error("Only fully embedded GLB resources are supported");
 }
 if((doc.extensionsRequired??[]).some((name:string)=>name==="KHR_draco_mesh_compression"||name==="EXT_meshopt_compression"||name==="KHR_texture_basisu"))throw Error("This viewer supports uncompressed embedded GLB assets");
 return doc;
}
