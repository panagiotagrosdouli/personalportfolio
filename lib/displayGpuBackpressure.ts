/** Nonblocking GPU queue feedback for constrained automatic presentation.
 * A pending fence covers the preceding display AND sensor submissions.
 * Never use gl.finish or a blocking clientWaitSync. A driver without working
 * sync support falls back to the existing frame-pressure guard. */
export type GpuFenceContext=Pick<WebGL2RenderingContext,"fenceSync"|"clientWaitSync"|"deleteSync"|"flush"|"SYNC_GPU_COMMANDS_COMPLETE"|"ALREADY_SIGNALED"|"CONDITION_SATISFIED"|"TIMEOUT_EXPIRED"|"WAIT_FAILED">;
export class DisplayGpuBackpressure{
 private fence:WebGLSync|null=null;
 private submittedAt=0;
 private disabled=false;
 polls=0;
 skipped=0;
 completed=0;
 lastWaitMs=0;
 constructor(private readonly gl:GpuFenceContext){}
 submit(now:number){
  if(this.disabled||this.fence)return;
  try{
   this.fence=this.gl.fenceSync(this.gl.SYNC_GPU_COMMANDS_COMPLETE,0);
   if(!this.fence){this.disabled=true;return;}
   this.submittedAt=now;this.gl.flush();
  }catch{this.disable();}
 }
 ready(now:number){
  if(!this.fence)return true;
  this.polls++;
  try{
   const status=this.gl.clientWaitSync(this.fence,0,0);
   if(status===this.gl.ALREADY_SIGNALED||status===this.gl.CONDITION_SATISFIED){
    this.lastWaitMs=Math.max(0,now-this.submittedAt);this.completed++;this.clear();return true;
   }
   if(status===this.gl.TIMEOUT_EXPIRED&&now-this.submittedAt<1500){this.skipped++;return false;}
   // Do not permanently stall or bypass the ordinary slow-renderer guard
   // on a lost context, failed wait, or unexpectedly long GPU stall.
   this.disable();return true;
  }catch{this.disable();return true;}
 }
 get status(){return this.disabled?"unavailable":this.fence?"pending":"idle";}
 clear(){const fence=this.fence;this.fence=null;if(fence)try{this.gl.deleteSync(fence);}catch{/* lost context */}}
 disable(){this.clear();this.disabled=true;}
 dispose(){this.disable();}
}
