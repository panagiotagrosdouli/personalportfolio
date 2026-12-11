import {markerPixels,axialBackprojection} from "./markerPixels";
export const MARKER_CONDITIONS=["clear","partial-occlusion","full-occlusion","dim","depth-dropout","speckle-background","competing-markers","near","far"] as const;
export type MarkerCondition=typeof MARKER_CONDITIONS[number];
/** Synthetic pixel fixtures, not a rendered or real-camera dataset. The target
 * is physically present in all but the background-only case. An ambiguous,
 * occluded or out-of-range target is an intentional detector abstention. */
export function markerTrial(condition:MarkerCondition,seed:number,policy:"legacy"|"chroma"="chroma"){
 const width=32,height=24,rgba=new Uint8Array(width*height*4),depth=new Float32Array(width*height).fill(NaN);
 let state=seed>>>0;const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return (state+.5)/4294967296;};
 const z=condition==="near"?1:condition==="far"?9:3,centerX=12+Math.floor(random()*6),centerY=9+Math.floor(random()*4);
 for(let k=0;k<depth.length;k++){const gray=30+Math.round(random()*60);rgba.set([gray,gray,gray,255],k*4);depth[k]=5;}
 const put=(x:number,y:number,range:number,brightness=240)=>{const k=y*width+x;rgba.set([brightness,20,brightness,255],k*4);depth[k]=range+(random()-.5)*.05;};
 const background=condition==="speckle-background",present=!background;
 if(background){for(const [x,y] of [[1,1],[9,1],[23,1],[30,22]])put(x,y,3);}
 else if(condition!=="full-occlusion"){
  for(let dy=-2;dy<2;dy++)for(let dx=-2;dx<2;dx++){
   if(condition==="partial-occlusion"&&dx<0)continue;
   put(centerX+dx,centerY+dy,z,condition==="dim"?140:240);
   if(condition==="depth-dropout")depth[(centerY+dy)*width+centerX+dx]=NaN;
  }
  if(condition==="competing-markers")for(let dy=0;dy<4;dy++)for(let dx=0;dx<4;dx++)put(24+dx,3+dy,3);
 }
 const detectable=["clear","partial-occlusion","near"].includes(condition),found=markerPixels(rgba,depth,width,height,.04,8,policy);
 const point=found?axialBackprojection(found.x,found.y,found.depth,width,height,60,width/height):undefined;
 const truth=axialBackprojection(centerX,centerY,z,width,height,60,width/height);
 const detected=!!point&&Math.hypot(point.x,point.y,point.z)<=8;
 return {condition,seed,present,detectable,detected,positionErrorM:detected&&point&&present?Math.hypot(point.x-truth.x,point.y-truth.y,point.z-truth.z):null};
}
export function runMarkerStudy(policy:"legacy"|"chroma"="chroma"){return MARKER_CONDITIONS.flatMap(c=>Array.from({length:20},(_,i)=>markerTrial(c,5101+i,policy)));}
