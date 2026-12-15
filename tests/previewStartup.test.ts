import {describe,it,expect,vi} from "vitest";
import {AUTO_PREVIEW_STARTUP_GRACE_MS,requestsGuidedPreview,schedulePreviewAfterPaint} from "../lib/previewStartup";
function harness(){
 let id=0;
 const frames=new Map<number,()=>void>(),timers=new Map<number,()=>void>();
 const scheduler={requestFrame:(cb:()=>void)=>{frames.set(++id,cb);return id;},cancelFrame:(handle:number)=>{frames.delete(handle);},setTimer:(cb:()=>void,delay:number)=>{expect(delay).toBe(AUTO_PREVIEW_STARTUP_GRACE_MS);timers.set(++id,cb);return id;},clearTimer:(handle:number)=>{timers.delete(handle);}};
 const flush=(queue:Map<number,()=>void>)=>{for(const [handle,cb] of [...queue]){queue.delete(handle);cb();}};
 return {scheduler,frames,timers,frame:()=>flush(frames),time:()=>flush(timers)};
}
describe("automatic preview startup",()=>{
 it("launches a guided tour only for an explicitly selected preview URL",()=>{
  for(const query of ["","?view=portfolio","?source=mail","?view=unknown"])expect(requestsGuidedPreview(query,"")).toBe(false);
  expect(requestsGuidedPreview("?view=preview","")).toBe(true);
  expect(requestsGuidedPreview("?view=preview","#professional-profile")).toBe(false);
 });
 it("waits for two paint opportunities and the grace timer",()=>{
  const h=harness(),ready=vi.fn();schedulePreviewAfterPaint(h.scheduler,ready);
  h.frame();expect(ready).not.toHaveBeenCalled();expect(h.timers.size).toBe(0);
  h.frame();expect(h.timers.size).toBe(1);expect(ready).not.toHaveBeenCalled();
  h.time();expect(ready).toHaveBeenCalledTimes(1);
 });
 it("cancels before or after either frame, including a queued timer callback",()=>{
  for(const steps of [0,1,2]){
   const h=harness(),ready=vi.fn(),cancel=schedulePreviewAfterPaint(h.scheduler,ready);
   for(let i=0;i<steps;i++)h.frame();
   const callbacks=[...h.frames.values(),...h.timers.values()];cancel();
   callbacks.forEach(cb=>cb());h.frame();h.time();
   expect(ready).not.toHaveBeenCalled();expect(h.frames.size+h.timers.size).toBe(0);
  }
 });
});
