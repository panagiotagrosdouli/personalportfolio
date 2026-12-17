/** Delay only the automatic introduction, allowing the loading cover to paint
 * and receive input before loading the expensive simulation. */
export const AUTO_PREVIEW_STARTUP_GRACE_MS=450;

/** The simulation is the default first-visit entry. The professional URL,
 * deep links, reduced motion and data-saving preferences bypass autoplay.
 * Explicit launch buttons remain independent of this URL policy. */
export function shouldStartGuidedPreview({search,hash,reducedMotion,saveData}:{
 search:string;hash:string;reducedMotion:boolean;saveData:boolean;
}):boolean{
 const view=new URLSearchParams(search).get("view");
 return !hash&&!reducedMotion&&!saveData&&(view===null||view==="experience");
}
type PreviewScheduler={
 requestFrame:(callback:()=>void)=>number;
 cancelFrame:(handle:number)=>void;
 setTimer:(callback:()=>void,delay:number)=>number;
 clearTimer:(handle:number)=>void;
};
export function schedulePreviewAfterPaint(scheduler:PreviewScheduler,onReady:()=>void){
 let second:number|undefined,timer:number|undefined,cancelled=false;
 const first=scheduler.requestFrame(()=>{
  if(cancelled)return;
  second=scheduler.requestFrame(()=>{
   if(cancelled)return;
   timer=scheduler.setTimer(()=>{if(!cancelled)onReady();},AUTO_PREVIEW_STARTUP_GRACE_MS);
  });
 });
 return ()=>{
  cancelled=true;
  scheduler.cancelFrame(first);
  if(second!==undefined)scheduler.cancelFrame(second);
  if(timer!==undefined)scheduler.clearTimer(timer);
 };
}
