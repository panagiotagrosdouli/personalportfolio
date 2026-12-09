import * as THREE from "three";
import {EffectComposer} from "three/addons/postprocessing/EffectComposer.js";
import {RenderPass} from "three/addons/postprocessing/RenderPass.js";
import {SSAOPass} from "three/addons/postprocessing/SSAOPass.js";
import {BokehPass} from "three/addons/postprocessing/BokehPass.js";
import {OutputPass} from "three/addons/postprocessing/OutputPass.js";
/** Optional screen-space effects. Campus geometry, transforms, materials
 * and camera path remain unchanged. The sensor camera bypasses this pipeline. */
export function createCinematicRenderer(renderer:THREE.WebGLRenderer,scene:THREE.Scene,camera:THREE.PerspectiveCamera,width:number,height:number){
 const composer=new EffectComposer(renderer);
 const renderPass=new RenderPass(scene,camera);
 const ao=new SSAOPass(scene,camera,width,height,16);
 ao.kernelRadius=3;ao.minDistance=.001;ao.maxDistance=.08;
 const bokeh=new BokehPass(scene,camera,{focus:3,aperture:.00018,maxblur:.005});
 const output=new OutputPass();
 composer.addPass(renderPass);composer.addPass(ao);composer.addPass(bokeh);composer.addPass(output);
 const resize=(w:number,h:number)=>{composer.setPixelRatio(Math.min(1,renderer.getPixelRatio()));composer.setSize(Math.max(1,w),Math.max(1,h));};
 resize(width,height);
 return {
  resize,
  render:(dt:number,portrait:boolean,focus:number,mapping:boolean)=>{
   ao.enabled=!mapping;
   bokeh.enabled=portrait&&!mapping;
   (bokeh.uniforms as Record<string,THREE.IUniform<number>>)["focus"].value=Math.max(.2,focus);
   // Three's SSAO material stores near/far at construction; camera.far
   // may grow when the mapped campus loads.
   ao.ssaoMaterial.uniforms["cameraNear"].value=camera.near;
   ao.ssaoMaterial.uniforms["cameraFar"].value=camera.far;
   composer.render(dt);
  },
  dispose:()=>{ao.dispose();bokeh.dispose();output.dispose();composer.dispose();}
 };
}
export type CinematicRenderer=ReturnType<typeof createCinematicRenderer>;
