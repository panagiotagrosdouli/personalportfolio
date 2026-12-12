import {createCampusSurfaceData,createDisplayGrass,DISPLAY_GRASS_SIZE,type SurfaceData} from "./campusSurfaceData";
export type CampusSurfaceResult={data:SurfaceData[];displayGrass:Uint8Array;backend:"worker"|"synchronous";computeMs:number};
function validData(data:unknown):data is SurfaceData[]{
 return Array.isArray(data)&&data.length===3&&data.every(d=>d?.size===256&&[d.color,d.height,d.roughness].every(bytes=>bytes instanceof Uint8Array&&bytes.length===256*256*4));
}
/** Move deterministic CPU texture synthesis off the UI thread. All maps must
 * be ready before scene construction uses them; never substitute cheaper maps.
 * Abort on teardown, and use the exact same generator if worker setup fails. */
export function loadCampusSurfaceData(signal:AbortSignal,makeWorker:()=>Worker):Promise<CampusSurfaceResult>{
 return new Promise((resolve,reject)=>{
  let worker:Worker|undefined,timer:ReturnType<typeof setTimeout>|undefined,done=false;
  const cleanup=()=>{worker?.terminate();if(timer!==undefined)clearTimeout(timer);signal.removeEventListener("abort",abort);};
  const finish=(result:CampusSurfaceResult)=>{if(done)return;done=true;cleanup();resolve(result);};
  const abort=()=>{if(done)return;done=true;cleanup();reject(new DOMException("Surface preparation aborted","AbortError"));};
  const fallback=()=>{if(done)return;if(signal.aborted){abort();return;}const start=performance.now();try{const data=createCampusSurfaceData(),displayGrass=createDisplayGrass(data[2].color);finish({data,displayGrass,backend:"synchronous",computeMs:performance.now()-start});}catch(error){done=true;cleanup();reject(error);}};
  if(signal.aborted){abort();return;}
  signal.addEventListener("abort",abort,{once:true});
  try{
   worker=makeWorker();
   worker.onmessage=(event:MessageEvent)=>{const result=event.data;if(validData(result?.data)&&result.displayGrass instanceof Uint8Array&&result.displayGrass.length===DISPLAY_GRASS_SIZE**2*4&&Number.isFinite(result.computeMs)&&result.computeMs>=0)finish({...result,backend:"worker"});else fallback();};
   worker.onerror=fallback;worker.onmessageerror=fallback;
   timer=setTimeout(fallback,10000);
   worker.postMessage(null);
  }catch{fallback();}
 });
}
