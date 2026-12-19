import {describe,it,expect,vi} from "vitest";
import {AUTO_PREVIEW_STARTUP_GRACE_MS,schedulePreviewAfterPaint,shouldStartGuidedPreview} from "../lib/previewStartup";

describe("guided preview entry policy",()=>{
 const ordinary={search:"",hash:"",reducedMotion:false,saveData:false};
 it("starts only on the explicit guided URL",()=>{
  for(const search of ["","?utm_source=linkedin","?view=portfolio","?view=experience"])
   expect(shouldStartGuidedPreview({...ordinary,search})).toBe(search.includes("view=experience"));
  expect(shouldStartGuidedPreview({...ordinary,search:"?view=experience&utm_source=linkedin"})).toBe(true);
 });
 it("keeps explicit professional and unknown views free of autoplay",()=>{
  for(const search of ["?view=portfolio","?view=portfolio&utm_source=linkedin","?view=unknown"])
   expect(shouldStartGuidedPreview({...ordinary,search})).toBe(false);
 });
 it("respects visitor preferences and direct anchors",()=>{
  expect(shouldStartGuidedPreview({...ordinary,hash:"#professional-profile"})).toBe(false);
  expect(shouldStartGuidedPreview({...ordinary,reducedMotion:true})).toBe(false);
  expect(shouldStartGuidedPreview({...ordinary,saveData:true})).toBe(false);
  const guided={...ordinary,search:"?view=experience"};
  expect(shouldStartGuidedPreview(guided)).toBe(true);
  expect(shouldStartGuidedPreview({...guided,hash:"#professional-profile"})).toBe(false);
  expect(shouldStartGuidedPreview({...guided,reducedMotion:true})).toBe(false);
  expect(shouldStartGuidedPreview({...guided,saveData:true})).toBe(false);
 });
});
function harness(){
 let id=0;
 const frames=new Map<number,()=>void>(),timers=new Map<number,()=>void>();
 const scheduler={requestFrame:(cb:()=>void)=>{frames.set(++id,cb);return id;},cancelFrame:(handle:number)=>{frames.delete(handle);},setTimer:(cb:()=>void,delay:number)=>{expect(delay).toBe(AUTO_PREVIEW_STARTUP_GRACE_MS);timers.set(++id,cb);return id;},clearTimer:(handle:number)=>{timers.delete(handle);}};
 const flush=(queue:Map<number,()=>void>)=>{for(const [handle,cb] of [...queue]){queue.delete(handle);cb();}};
 return {scheduler,frames,timers,frame:()=>flush(frames),time:()=>flush(timers)};
}
describe("automatic preview startup",()=>{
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
