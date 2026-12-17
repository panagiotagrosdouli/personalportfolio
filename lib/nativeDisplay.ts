/** Main display resolution only. Optional effects and shadows have separate
 * budgets. The WebGL dimension limit is not a GPU memory guarantee. */
export type DisplayDimensionLimits={width:number;height:number};
export function displayDimensionLimits(gl:Pick<WebGL2RenderingContext,"getParameter"|"MAX_VIEWPORT_DIMS"|"MAX_RENDERBUFFER_SIZE"|"MAX_TEXTURE_SIZE">):DisplayDimensionLimits{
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
