import * as THREE from "three";
/** Linear axial depth, quantized to 16 bits over the camera clip range.
 * Zero is reserved for background/no return. Static meshes and instancing
 * are supported; transparent surfaces are treated as opaque range returns. */
export function createLinearDepthMaterial(){
 return new THREE.ShaderMaterial({uniforms:{clipNear:{value:.04},clipFar:{value:30}},vertexShader:`
 varying float axialDepth;
 void main(){
   vec4 p=vec4(position,1.0);
   #ifdef USE_INSTANCING
   p=instanceMatrix*p;
   #endif
   vec4 view=modelViewMatrix*p;
   axialDepth=-view.z;
   gl_Position=projectionMatrix*view;
 }`,fragmentShader:`
 varying float axialDepth;
 uniform float clipNear;
 uniform float clipFar;
 void main(){
   float code=1.0+floor(clamp((axialDepth-clipNear)/(clipFar-clipNear),0.0,1.0)*65534.0+0.5);
   gl_FragColor=vec4(floor(code/256.0)/255.0,mod(code,256.0)/255.0,0.0,1.0);
 }`,toneMapped:false,blending:THREE.NoBlending,side:THREE.DoubleSide});
}
export function decodeLinearDepth(rgba:Uint8Array,near:number,far:number,output:Float32Array=new Float32Array(rgba.length/4)){
 for(let k=0;k<output.length;k++){
  const code=rgba[k*4]*256+rgba[k*4+1];
  output[k]=code?near+(code-1)/65534*(far-near):NaN;
 }
 return output;
}
/** Caller owns render target, viewport and visibility; this restores all
 * scene and clear-state changes made by the range pass even on failure. */
export function renderLinearDepth(renderer:THREE.WebGLRenderer,scene:THREE.Scene,camera:THREE.PerspectiveCamera,target:THREE.WebGLRenderTarget,material:THREE.ShaderMaterial,packed:Uint8Array,output:Float32Array){
 const oldMaterial=scene.overrideMaterial,background=scene.background,clearColor=renderer.getClearColor(new THREE.Color()),alpha=renderer.getClearAlpha(),oldTarget=renderer.getRenderTarget();
 try{
  material.uniforms.clipNear.value=camera.near;material.uniforms.clipFar.value=camera.far;
  scene.overrideMaterial=material;scene.background=null;renderer.setClearColor(0,0);renderer.setRenderTarget(target);renderer.clear(true,true,true);
  renderer.render(scene,camera);renderer.readRenderTargetPixels(target,0,0,target.width,target.height,packed);
  return decodeLinearDepth(packed,camera.near,camera.far,output);
 }finally{scene.overrideMaterial=oldMaterial;scene.background=background;renderer.setClearColor(clearColor,alpha);renderer.setRenderTarget(oldTarget);}
}
export function drawDepthImage(ctx:CanvasRenderingContext2D,depth:Float32Array,width:number,height:number,displayRange:number){
 const image=ctx.createImageData(width,height);let hits=0;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const d=depth[(height-y-1)*width+x],i=(y*width+x)*4;
  if(Number.isFinite(d)&&d>0){const value=Math.round(255*Math.max(0,1-d/displayRange));image.data.set([Math.round(value*.55),value,Math.min(255,value+28),255],i);hits++;}
  else image.data.set([14,25,32,255],i);
 }
 ctx.putImageData(image,0,0);ctx.canvas.dataset.depthPixels=String(hits);return hits;
}
/** RGB-D fiducial observation. Only rendered pixels enter the detector.
 * This intentionally recognizes a magenta marker on a simulated avatar,
 * not general human appearance or the real visitor's webcam. */
export function detectVisitorMarker(rgba:Uint8Array,depth:Float32Array,width:number,height:number,camera:THREE.PerspectiveCamera,maxRange=8){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||rgba.length!==width*height*4||depth.length!==width*height)return;
 // Disconnected color speckles must not accumulate into a fictitious target.
 // A depth-consistent connected component supplies each candidate.
 const mask=new Uint8Array(depth.length);
 for(let k=0;k<depth.length;k++){
  const i=k*4,z=depth[k],r=rgba[i],g=rgba[i+1],b=rgba[i+2];
  if(r>170&&b>170&&g<85&&r-g>100&&b-g>100&&Number.isFinite(z)&&z>=camera.near&&z<=maxRange)mask[k]=1;
 }
 let best:number[]=[],second=0;
 for(let k=0;k<mask.length;k++){
  if(!mask[k])continue;
  const component=[k];mask[k]=0;
  for(let i=0;i<component.length;i++){
   const p=component[i],x=p%width;
   const neighbors=[x>0?p-1:-1,x+1<width?p+1:-1,p-width,p+width];
   for(const q of neighbors)if(q>=0&&q<mask.length&&mask[q]&&Math.abs(depth[q]-depth[p])<.20){mask[q]=0;component.push(q);}
  }
  if(component.length>best.length){second=best.length;best=component;}else second=Math.max(second,component.length);
 }
 // Similar-sized competing components are ambiguous. A single fiducial is assumed.
 if(best.length<4||second>=4&&second>=best.length*.75)return;
 const samples=best.map(k=>({x:k%width,y:Math.floor(k/width),z:depth[k]}));
 const zs=samples.map(p=>p.z).sort((a,b)=>a-b),median=zs[Math.floor(zs.length/2)];
 const inliers=samples.filter(p=>Math.abs(p.z-median)<.20);
 if(inliers.length<4)return;
 const x=inliers.reduce((n,p)=>n+p.x+.5,0)/inliers.length,y=inliers.reduce((n,p)=>n+p.y+.5,0)/inliers.length;
 const tan=Math.tan(THREE.MathUtils.degToRad(camera.fov)/2);
 const local=new THREE.Vector3((2*x/width-1)*tan*camera.aspect*median,(2*y/height-1)*tan*median,-median);
 const range=local.length();if(range>maxRange)return;
 return {position:local.clone().applyQuaternion(camera.quaternion).add(camera.position),range,bearing:Math.atan2(local.x,median),pixels:inliers.length};
}
