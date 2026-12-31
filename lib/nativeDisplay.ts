/** Main display resolution only. Optional effects and shadows have separate
 * budgets. The WebGL dimension limit is not a GPU memory guarantee. */
export type DisplayDimensionLimits={width:number;height:number};
type DisplayGLContext={readonly MAX_VIEWPORT_DIMS:number;readonly MAX_RENDERBUFFER_SIZE:number;readonly MAX_TEXTURE_SIZE:number;getParameter:(key:number)=>unknown};
export function displayDimensionLimits(gl:DisplayGLContext):DisplayDimensionLimits{
 const viewport=gl.getParameter(gl.MAX_VIEWPORT_DIMS) as Int32Array;
 const buffer=Number(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE)),texture=Number(gl.getParameter(gl.MAX_TEXTURE_SIZE));
 return {width:Math.min(viewport[0],buffer,texture),height:Math.min(viewport[1],buffer,texture)};
}
export function nativeDisplayRatio(width:number,height:number,dpr:number,limits:DisplayDimensionLimits={width:Infinity,height:Infinity}){
 const native=Number.isFinite(dpr)&&dpr>0?Math.max(1,dpr):1;
 const w=Number.isFinite(width)&&width>0?width:1,h=Number.isFinite(height)&&height>0?height:1;
 const bound=(n:number)=>n>0?n:Infinity;
 return Math.min(native,bound(limits.width)/w,bound(limits.height)/h);
}

/** Resize an existing display exactly once per CSS size or DPR transition.
 * Does not touch CSS sizing, render targets, simulation or sensor sampling. */
export function createNativeDisplayResize(renderer:{getContext:()=>DisplayGLContext;setDrawingBufferSize:(w:number,h:number,ratio:number)=>void},camera:{aspect:number;updateProjectionMatrix:()=>void}){
 const limits=displayDimensionLimits(renderer.getContext());
 let lastWidth=0,lastHeight=0,lastRatio=0;
 return (width:number,height:number,dpr:number)=>{
  if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return false;
  const ratio=nativeDisplayRatio(width,height,dpr,limits);
  if(width===lastWidth&&height===lastHeight&&ratio===lastRatio)return false;
  renderer.setDrawingBufferSize(width,height,ratio);
  lastWidth=width;lastHeight=height;lastRatio=ratio;
  camera.aspect=width/height;camera.updateProjectionMatrix();return true;
 };
}
