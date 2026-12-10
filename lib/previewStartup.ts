/** Delay only the automatic introduction, allowing the loading cover to paint
 * and receive input before loading the expensive simulation. */
export const AUTO_PREVIEW_STARTUP_GRACE_MS=450;
type PreviewScheduler={
 requestFrame:(callback:()=>void)=>number;
 cancelFrame:(handle:number)=>void;
 setTimer:(callback:()=>void,delay:number)=>number;
 clearTimer:(handle:number)=>void;
};
export function schedulePreviewAfterPaint(scheduler:PreviewScheduler,onReady:()=>void){
 let first:number|undefined,second:number|undefined,timer:number|undefined,cancelled=false;
 first=scheduler.requestFrame(()=>{
  if(cancelled)return;
  second=scheduler.requestFrame(()=>{
   if(cancelled)return;
   timer=scheduler.setTimer(()=>{if(!cancelled)onReady();},AUTO_PREVIEW_STARTUP_GRACE_MS);
  });
 });
 return ()=>{
  cancelled=true;
  if(first!==undefined)scheduler.cancelFrame(first);
  if(second!==undefined)scheduler.cancelFrame(second);
  if(timer!==undefined)scheduler.clearTimer(timer);
 };
}
