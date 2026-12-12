import type { WebGLRenderer } from "three";

/** Prime lighting and camera variants before drawing. Three builds programs
 * in compile(), but defers shader diagnostics and uniform discovery to first
 * use. Interleaving those synchronous queries with drawing can drain the GPU
 * command queue once per new material variant. Never poll with a busy loop. */
export function campusProgramQueue(renderer: WebGLRenderer, stages: Array<()=>void>) {
  const gl=renderer.getContext();
  const parallel=gl.getExtension("KHR_parallel_shader_compile");
  let stage=0, index=0, started:number|undefined;
  const programs=renderer.info.programs;
  return function prepare(now:number){
    started??=now;
    // Leave the native first-use path available on unsupported or stalled drivers.
    if(!programs||now-started>4000)return true;
    if(stage<stages.length){
      stages[stage++]();
      return false;
    }
    const start=performance.now();
    while(index<programs.length){
      const program=programs[index];
      if(parallel&&!gl.getProgramParameter(program.program,parallel.COMPLETION_STATUS_KHR))return false;
      program.getUniforms();
      index++;
      if(index<programs.length&&(!parallel||performance.now()-start>4))return false;
    }
    return true;
  };
}
