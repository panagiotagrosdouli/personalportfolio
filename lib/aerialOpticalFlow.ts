export type GrayFrame={width:number;height:number;pixels:Uint8Array};
export type FeatureTrack={x:number;y:number;dx:number;dy:number};
export type FlowResult={dx:number;dy:number;tracks:number;spread:number;features?:FeatureTrack[]};
export function grayscaleRGBA(rgba:Uint8Array,width:number,height:number):GrayFrame{
 const pixels=new Uint8Array(width*height);
 for(let i=0;i<pixels.length;i++)pixels[i]=(77*rgba[i*4]+150*rgba[i*4+1]+29*rgba[i*4+2])>>8;
 return {width,height,pixels};
}
const median=(values:number[])=>{const a=[...values].sort((a,b)=>a-b),i=Math.floor(a.length/2);return a.length%2?a[i]:(a[i-1]+a[i])/2;};
/** Sparse corner selection and patch correspondence on actual grayscale
 * frames. Pixel rows are bottom-up (WebGL); dx/dy describe image motion.
 * Reject ambiguous matches and inconsistent tracks, not just low texture. */
export function matchImageFeatureCandidates(previous:GrayFrame,current:GrayFrame,predictedX=0,predictedY=0,verifyBackward=false,predict?:(x:number,y:number)=>{x:number;y:number}|undefined):FeatureTrack[]{
 const {width:w,height:h,pixels:p}=previous,q=current.pixels;
 if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w!==current.width||h!==current.height||p.length!==w*h||q.length!==w*h||w<32||h<32)return [];
 // A non-finite or out-of-image prediction can otherwise make the search
 // loops nonterminating (Infinity + 1 === Infinity).
 if(!Number.isFinite(predictedX)||!Number.isFinite(predictedY)||Math.abs(predictedX)>w+9||Math.abs(predictedY)>h+9)return [];
 const candidates:{x:number;y:number;score:number;px:number;py:number}[]=[];
 for(let y=7;y<h-7;y+=3)for(let x=7;x<w-7;x+=3){
  let xx=0,yy=0,xy=0;
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
   const k=(y+j)*w+x+i,gx=p[k+1]-p[k-1],gy=p[k+w]-p[k-w];
   xx+=gx*gx;yy+=gy*gy;xy+=gx*gy;
  }
  const score=.5*(xx+yy-Math.hypot(xx-yy,2*xy));
  if(score>180){const d=predict?predict(x,y):{x:predictedX,y:predictedY};if(d&&[d.x,d.y].every(Number.isFinite)&&Math.abs(d.x)<=w+9&&Math.abs(d.y)<=h+9&&x+d.x>=-5&&x+d.x<w+5&&y+d.y>=-5&&y+d.y<h+5)candidates.push({x,y,score,px:d.x,py:d.y});}
 }
 candidates.sort((a,b)=>b.score-a.score);
 const features:typeof candidates=[];
 for(const c of candidates){if(features.every(f=>Math.hypot(f.x-c.x,f.y-c.y)>=9))features.push(c);if(features.length>=(predict?48:28))break;}
 const offsets:{x:number;y:number;originX:number;originY:number}[]=[];
 const radius=9,side=2*radius+1,costs=new Float64Array(side*side);
 for(const f of features){
  const px=Math.round(f.px),py=Math.round(f.py);
  const cost=(dx:number,dy:number)=>{
   const x=f.x+dx,y=f.y+dy;if(x<3||x>=w-3||y<3||y>=h-3)return Infinity;
   let sum=0,mean=0;
   for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){const d=p[(f.y+j)*w+f.x+i]-q[(y+j)*w+x+i];sum+=d*d;mean+=d;}
   return Math.max(0,sum/25-(mean/25)**2);
  };
  let best=Infinity,bx=0,by=0,k=0;
  // Reuse a dense Float64 scratch window; preserve row-major tie order,
  // full precision and the identical second-best exclusion radius.
  for(let dy=py-radius;dy<=py+radius;dy++)for(let dx=px-radius;dx<=px+radius;dx++){
   const c=cost(dx,dy);costs[k++]=c;
   if(Number.isFinite(c)&&c<best){best=c;bx=dx;by=dy;}
  }
  let second=Infinity;k=0;
  for(let dy=py-radius;dy<=py+radius;dy++)for(let dx=px-radius;dx<=px+radius;dx++){
   const c=costs[k++],x=dx-bx,y=dy-by;
   if(Number.isFinite(c)&&x*x+y*y>4)second=Math.min(second,c);
  }
  if(best>380||!Number.isFinite(second)||best>=.72*second||Math.abs(bx-px)>=radius||Math.abs(by-py)>=radius)continue;
  const sub=(l:number,r:number)=>{const d=l+r-2*best;return Number.isFinite(d)&&d>1e-6?Math.max(-.5,Math.min(.5,.5*(l-r)/d)):0;};
  if(verifyBackward){
   // Find the originating patch again in the previous image. This is a
   // bounded local cycle-consistency check, not an unrestricted global search.
   const tx=f.x+bx,ty=f.y+by;
   let reverse=Infinity,rx=0,ry=0;
   for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){
    const x=f.x+dx,y=f.y+dy;if(x<3||x>=w-3||y<3||y>=h-3)continue;
    let sum=0,mean=0;
    for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){const d=q[(ty+j)*w+tx+i]-p[(y+j)*w+x+i];sum+=d*d;mean+=d;}
    const c=Math.max(0,sum/25-(mean/25)**2);if(c<reverse){reverse=c;rx=dx;ry=dy;}
   }
   if(reverse>380||Math.hypot(rx,ry)>1)continue;
  }
  offsets.push({x:bx+sub(cost(bx-1,by),cost(bx+1,by)),y:by+sub(cost(bx,by-1),cost(bx,by+1)),originX:f.x,originY:f.y});
 }
 return offsets.map(o=>({x:o.originX,y:o.originY,dx:o.x,dy:o.y}));
}
export function summarizeFeatureTracks(features:FeatureTrack[]):FlowResult|undefined{
 if(features.length<5)return;
 const dx=median(features.map(o=>o.dx)),dy=median(features.map(o=>o.dy));
 return {dx,dy,tracks:features.length,spread:Math.sqrt(features.reduce((a,o)=>a+(o.dx-dx)**2+(o.dy-dy)**2,0)/features.length),features};
}
export function trackImageTranslation(previous:GrayFrame,current:GrayFrame,predictedX=0,predictedY=0,verifyBackward=false):FlowResult|undefined{
 const offsets=matchImageFeatureCandidates(previous,current,predictedX,predictedY,verifyBackward);
 if(offsets.length<5)return;
 const mx=median(offsets.map(o=>o.dx)),my=median(offsets.map(o=>o.dy));
 const inliers=offsets.filter(o=>Math.hypot(o.dx-mx,o.dy-my)<1.5);
 if(inliers.length<5||inliers.length<.6*offsets.length)return;
 return summarizeFeatureTracks(inliers);
}
/** Metric horizontal velocity for a level, north-aligned downward camera
 * over a locally planar surface. Height must come from the navigation estimate. */
export function flowVelocity(flow:FlowResult,height:number,focalPixels:number,dt:number){
 if(height<=.5||focalPixels<=0||dt<=0||![height,focalPixels,dt,flow.dx,flow.dy].every(Number.isFinite))return;
 return {x:-flow.dx*height/(focalPixels*dt),z:flow.dy*height/(focalPixels*dt)};
}

/** Allocate two adjacent downward RGB opportunities before sharing the single
 * asynchronous target with another due sensor. Alternate overdue auxiliary
 * sensors; depth and forward RGB cannot starve the downward image stream. */
export function previewCameraChannel(rgbSinceAux:number,depthAge:number,forwardAge:number,reduced:boolean,depthAvailable:boolean,forwardAvailable:boolean,lastAux:"depth"|"forward"):"rgb"|"depth"|"forward"{
 if(rgbSinceAux<2)return "rgb";
 const depthDue=depthAvailable&&depthAge>=(reduced?4:2);
 const forwardDue=forwardAvailable&&forwardAge>=(reduced?3:1);
 if(depthDue&&forwardDue)return lastAux==="depth"?"forward":"depth";
 return depthDue?"depth":forwardDue?"forward":"rgb";
}
/** Use the two capture-time navigation estimates, not the instantaneous end
 * velocity, to centre patch search. For the north-aligned downward camera,
 * world +x moves features left; world +z moves features up (WebGL rows). */
export function predictedImageShift(previous:{x:number;y:number;z:number},current:{x:number;y:number;z:number},focalPixels:number){
 const height=(previous.y+current.y)/2;
 if(height<=.5||focalPixels<=0||![height,focalPixels,previous.x,previous.z,current.x,current.z].every(Number.isFinite))return;
 return {x:-(current.x-previous.x)*focalPixels/height,y:(current.z-previous.z)*focalPixels/height};
}

/** A two-level bounded recovery search for displacement beyond the local
 * full-resolution window. The coarse result only proposes a search centre;
 * every returned track must pass full-resolution matching and cycle checks. */
export function trackImageTranslationMultiscale(previous:GrayFrame,current:GrayFrame,predictedX=0,predictedY=0):FlowResult|undefined{
 const direct=trackImageTranslation(previous,current,predictedX,predictedY,true);
 if(direct)return direct;
 if(previous.width!==current.width||previous.height!==current.height||previous.width<64||previous.height<64||
    !Number.isSafeInteger(previous.width)||!Number.isSafeInteger(previous.height)||
    previous.pixels.length!==previous.width*previous.height||current.pixels.length!==current.width*current.height||
    !Number.isFinite(predictedX)||!Number.isFinite(predictedY))return;
 const half=(f:GrayFrame):GrayFrame=>{
  const width=Math.floor(f.width/2),height=Math.floor(f.height/2),pixels=new Uint8Array(width*height);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){const i=2*y*f.width+2*x;pixels[y*width+x]=Math.round((f.pixels[i]+f.pixels[i+1]+f.pixels[i+f.width]+f.pixels[i+f.width+1])/4);}
  return {width,height,pixels};
 };
 const a=half(previous),b=half(current);
 const coarse=trackImageTranslation(a,b,predictedX/2,predictedY/2,true)??(Math.hypot(predictedX,predictedY)>4?trackImageTranslation(a,b,0,0,true):undefined);
 return coarse?trackImageTranslation(previous,current,2*coarse.dx,2*coarse.dy,true):undefined;
}
