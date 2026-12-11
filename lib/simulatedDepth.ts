import * as THREE from "three";
import {markerPixels,axialBackprojection} from "./markerPixels";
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
function captureLinearDepth<T>(renderer:THREE.WebGLRenderer,scene:THREE.Scene,camera:THREE.PerspectiveCamera,target:THREE.WebGLRenderTarget,material:THREE.ShaderMaterial,read:()=>T,exclude:readonly THREE.Object3D[]){
 const visibility=exclude.map(object=>({object,visible:object.visible}));
 const oldMaterial=scene.overrideMaterial,background=scene.background,clearColor=renderer.getClearColor(new THREE.Color()),alpha=renderer.getClearAlpha(),oldTarget=renderer.getRenderTarget(),oldAutoClear=renderer.autoClear;
 try{
  // Decorative backdrops are not physical sensor reflectors.
  for(const {object} of visibility)object.visible=false;
  material.uniforms.clipNear.value=camera.near;material.uniforms.clipFar.value=camera.far;
  scene.overrideMaterial=material;scene.background=null;renderer.setClearColor(0,0);renderer.setRenderTarget(target);renderer.clear(true,true,true);
  // The range pass has explicitly cleared every attachment. Avoid a second
  // automatic clear in WebGLRenderer.render, without changing sensor pixels.
  renderer.autoClear=false;
  renderer.render(scene,camera);
  return read();
 }finally{for(const {object,visible} of visibility)object.visible=visible;scene.overrideMaterial=oldMaterial;scene.background=background;renderer.setClearColor(clearColor,alpha);renderer.setRenderTarget(oldTarget);renderer.autoClear=oldAutoClear;}
}
export function renderLinearDepth(renderer:THREE.WebGLRenderer,scene:THREE.Scene,camera:THREE.PerspectiveCamera,target:THREE.WebGLRenderTarget,material:THREE.ShaderMaterial,packed:Uint8Array,output:Float32Array,exclude:readonly THREE.Object3D[]=[]){
 return captureLinearDepth(renderer,scene,camera,target,material,()=>{
  renderer.readRenderTargetPixels(target,0,0,target.width,target.height,packed);
  return decodeLinearDepth(packed,camera.near,camera.far,output);
 },exclude);
}
export function renderLinearDepthAsync(renderer:THREE.WebGLRenderer,scene:THREE.Scene,camera:THREE.PerspectiveCamera,target:THREE.WebGLRenderTarget,material:THREE.ShaderMaterial,packed:Uint8Array,output:Float32Array,exclude:readonly THREE.Object3D[]=[]){
 const {near,far}=camera;
 return captureLinearDepth(renderer,scene,camera,target,material,()=>
  renderer.readRenderTargetPixelsAsync(target,0,0,target.width,target.height,packed)
   .then(()=>decodeLinearDepth(packed,near,far,output)),exclude);
}
const depthBuffers=new WeakMap<CanvasRenderingContext2D,ImageData>();
export function drawDepthImage(ctx:CanvasRenderingContext2D,depth:Float32Array,width:number,height:number,displayRange:number){
 let image=depthBuffers.get(ctx);if(!image||image.width!==width||image.height!==height){image=ctx.createImageData(width,height);depthBuffers.set(ctx,image);}const data=image.data;let hits=0;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const d=depth[(height-y-1)*width+x],i=(y*width+x)*4;
  if(Number.isFinite(d)&&d>0){const value=Math.round(255*Math.max(0,1-d/displayRange));data[i]=Math.round(value*.55);data[i+1]=value;data[i+2]=Math.min(255,value+28);data[i+3]=255;hits++;}
  else {data[i]=14;data[i+1]=25;data[i+2]=32;data[i+3]=255;}
 }
 ctx.putImageData(image,0,0);ctx.canvas.dataset.depthPixels=String(hits);return hits;
}
/** RGB-D fiducial observation. Only rendered pixels enter the detector.
 * This intentionally recognizes a magenta marker on a simulated avatar,
 * not general human appearance or the real visitor's webcam. */
export function detectVisitorMarker(rgba:Uint8Array,depth:Float32Array,width:number,height:number,camera:THREE.PerspectiveCamera,maxRange=8){
 const selected=markerPixels(rgba,depth,width,height,camera.near,maxRange);if(!selected)return;
 const p=axialBackprojection(selected.x,selected.y,selected.depth,width,height,camera.fov,camera.aspect),local=new THREE.Vector3(p.x,p.y,p.z);
 const range=local.length();if(range>maxRange)return;
 camera.updateWorldMatrix(true,false);
 return {position:local.clone().applyMatrix4(camera.matrixWorld),range,bearing:Math.atan2(local.x,selected.depth),pixels:selected.pixels};
}
