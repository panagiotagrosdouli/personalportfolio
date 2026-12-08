export type Detection={bbox:[number,number,number,number];class:string;score:number};
type Detector={detect(input:HTMLCanvasElement,maxNumBoxes?:number,minScore?:number):Promise<Detection[]>};
type Runtime=Window & {tf?:{ready():Promise<void>};cocoSsd?:{load(options:{base:"lite_mobilenet_v2"}):Promise<Detector>}};
let loading:Promise<Detector>|undefined;
function loadScript(url:string){
 return new Promise<void>((resolve,reject)=>{
  const script=document.createElement("script");script.src=url;script.async=true;script.crossOrigin="anonymous";
  const timeout=window.setTimeout(()=>{script.remove();reject(Error("Runtime download timed out"));},30000);
  script.onload=()=>{clearTimeout(timeout);resolve();};script.onerror=()=>{clearTimeout(timeout);script.remove();reject(Error("Runtime download failed"));};document.head.appendChild(script);
 });
}
export function loadDetector(){
 if(!loading)loading=(async()=>{
  const runtime=window as Runtime;
  if(!runtime.tf)await loadScript("https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js");
  await runtime.tf?.ready();
  if(!runtime.cocoSsd)await loadScript("https://cdn.jsdelivr.net/npm/@tensorflow-models/coco-ssd@2.2.3/dist/coco-ssd.min.js");
  if(!runtime.cocoSsd)throw Error("Detector unavailable");
  return runtime.cocoSsd.load({base:"lite_mobilenet_v2"});
 })().catch(error=>{loading=undefined;throw error;});
 return loading;
}
