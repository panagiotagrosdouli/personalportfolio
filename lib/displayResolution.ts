/** ResizeObserver reports CSS geometry, not necessarily a device-pixel-ratio
 * change. Re-arm a resolution query whenever DPR changes (zoom or monitor
 * transfer), with a window resize fallback. The caller owns raster policy. */
export function observeDisplayResolution(host:Pick<Window,"devicePixelRatio"|"matchMedia"|"addEventListener"|"removeEventListener">,resize:()=>void){
 let active=true,ratio=0,query:MediaQueryList|undefined;
 const readRatio=()=>Number.isFinite(host.devicePixelRatio)&&host.devicePixelRatio>0?host.devicePixelRatio:1;
 const arm=()=>{
  query?.removeEventListener("change",changed);
  ratio=readRatio();
  query=host.matchMedia(`(resolution: ${ratio}dppx)`);
  query.addEventListener("change",changed);
 };
 const changed=()=>{
  if(!active)return;
  if(readRatio()!==ratio)arm();
  resize();
 };
 arm();
 host.addEventListener("resize",changed);
 return ()=>{
  active=false;
  query?.removeEventListener("change",changed);
  host.removeEventListener("resize",changed);
 };
}
