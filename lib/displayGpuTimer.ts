type TimerExtension={TIME_ELAPSED_EXT:number;GPU_DISJOINT_EXT:number};
/** Optional non-blocking timing of the final display pass only. Never wait
 * for query completion, never time sensor passes, and never infer zero
 * cost when the extension is absent or the GPU clock becomes disjoint. */
export class DisplayGpuTimer {
 private readonly ext:TimerExtension|null;
 private pending:WebGLQuery|null=null;
 private active=false;
 private frame=0;
 private failed=false;
 private latest:number|null=null;
 private samples=0;
 constructor(private readonly gl:WebGL2RenderingContext){
  this.ext=gl.getExtension("EXT_disjoint_timer_query_webgl2") as TimerExtension|null;
 }
 begin(){
  if(!this.ext||this.failed||this.active)return;
  this.frame++;
  try{
   // A disjoint flag may be consumed before a pending result becomes
   // available. Discard that query immediately and invalidate stale timing.
   // Poll only at the existing cadence or before starting a new sample.
   const poll=this.frame%8===0,start=this.frame%60===1;
   if((poll||start)&&this.gl.getParameter(this.ext.GPU_DISJOINT_EXT)){
    if(this.pending)this.gl.deleteQuery(this.pending);
    this.pending=null;this.latest=null;
    return;
   }
   if(this.pending&&poll&&this.gl.getQueryParameter(this.pending,this.gl.QUERY_RESULT_AVAILABLE)){
    const ns=this.gl.getQueryParameter(this.pending,this.gl.QUERY_RESULT);
    this.gl.deleteQuery(this.pending);this.pending=null;
    this.latest=typeof ns==="number"&&Number.isFinite(ns)&&ns>=0?ns/1e6:null;
    if(this.latest!==null)this.samples++;
   }
   if(this.pending||!start)return;
   if(this.gl.getQuery(this.ext.TIME_ELAPSED_EXT,this.gl.CURRENT_QUERY))return;
   const query=this.gl.createQuery();if(!query)return;
   this.pending=query;this.gl.beginQuery(this.ext.TIME_ELAPSED_EXT,query);this.active=true;
  }catch{this.dispose();this.failed=true;}
 }
 end(){
  if(!this.active||!this.ext)return;
  try{this.gl.endQuery(this.ext.TIME_ELAPSED_EXT);this.active=false;}
  catch{this.active=false;this.dispose();this.failed=true;}
 }
 report(){return {status:!this.ext||this.failed?"unavailable":this.latest===null?"waiting":"measured",milliseconds:this.latest,samples:this.samples};}
 dispose(){
  try{if(this.active&&this.ext)this.gl.endQuery(this.ext.TIME_ELAPSED_EXT);}catch{/* context lost */}
  this.active=false;
  try{if(this.pending)this.gl.deleteQuery(this.pending);}catch{/* context lost */}
  this.pending=null;this.latest=null;
 }
}
