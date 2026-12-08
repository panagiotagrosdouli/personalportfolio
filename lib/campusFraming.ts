// Bounding-sphere camera fit with a reserved lower region for the narrative.
export function campusFrameDistance(radius:number,verticalFovDeg:number,aspect:number){
 const half=verticalFovDeg*Math.PI/360;
 const usable=Math.min(Math.atan(Math.tan(half)*.70),Math.atan(Math.tan(half)*Math.max(.1,aspect)*.90));
 return Math.max(.1,radius)/Math.sin(Math.max(.01,usable))*1.05;
}
const smooth=(t:number)=>{t=Math.max(0,Math.min(1,t));return t*t*t*(t*(t*6-15)+10);};
export function campusOverviewWeight(progress:number){
 return smooth((progress-.105)/.135)*smooth((.90-progress)/.14);
}

/** Find the first collision-free camera height in a bounded vertical search. */
export function findClearCameraAltitude(
 startHeight:number,
 maxHeight:number,
 isClearAtHeight:(height:number)=>boolean,
 step=1,
):number|null{
 if(!Number.isFinite(startHeight)||!Number.isFinite(maxHeight)||!Number.isFinite(step)||step<=0||maxHeight<startHeight)return null;
 const steps=Math.floor((maxHeight-startHeight)/step);
 for(let index=0;index<=steps;index++){
  const height=startHeight+index*step;
  if(isClearAtHeight(height))return height;
 }
 const lastHeight=startHeight+steps*step;
 if(lastHeight<maxHeight&&isClearAtHeight(maxHeight))return maxHeight;
 return null;
}
