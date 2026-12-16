/** Reduced-order dynamic walking reference: c'' = g/h (c - ZMP).
 * Finite-horizon COM plan with explicit double support. The geometric
 * pelvis is a COM proxy, not a fully articulated dynamics solution. */
export const BALANCE_DT=1/120;
/** The walking reference is pre-solved, not integrated at render cadence.
 * Sample bounded active-visible time even on a slow rendering device. */
export const portraitClockStep=(elapsed:number)=>Number.isFinite(elapsed)?Math.min(.25,Math.max(0,elapsed)):0;
export const COM_HEIGHT=.85;
export const GRAVITY=9.81;
const PREP=1.5,SWING=.6,TRANSFER=.2,SETTLE=1.5;
export const DYNAMIC_APPROACH_DURATION=PREP+4*SWING+3*TRANSFER+SETTLE;
const N=Math.round(DYNAMIC_APPROACH_DURATION/BALANCE_DT);
export const APPROACH_DISTANCE_M=.54;
const ends=[.18,.36,APPROACH_DISTANCE_M,APPROACH_DISTANCE_M],footX=[-.105,.105];
const clamp=(u:number)=>Math.max(0,Math.min(1,u));
const smooth=(u:number)=>{u=clamp(u);return u*u*u*(10+u*(-15+6*u));};
const mix=(a:number,b:number,u:number)=>a+(b-a)*smooth(u);
function supportReference(time:number){
 const t=Math.max(0,Math.min(DYNAMIC_APPROACH_DURATION,time));
 const feet=[0,0],lift=[0,0];
 if(t<PREP)return {feet,lift,zmpX:mix(0,footX[1],(t-(PREP-.65))/.65),zmpZ:0,swing:0,support:"double"};
 for(let k=0;k<4;k++){
  const start=PREP+k*(SWING+TRANSFER),side=k%2,stance=1-side,u=(t-start)/SWING;
  if(u<1){
   const phase=clamp(u);feet[side]=mix(feet[side],ends[k],phase);
   lift[side]=.055*Math.sin(Math.PI*phase)**4;
   return {feet,lift,zmpX:footX[stance],zmpZ:feet[stance],swing:(side===0?1:-1)*Math.sin(Math.PI*phase),support:stance===0?"left":"right"};
  }
  feet[side]=ends[k];
  if(k<3&&t<start+SWING+TRANSFER){
   const blend=(t-start-SWING)/TRANSFER;
   return {feet,lift,zmpX:mix(footX[stance],footX[side],blend),zmpZ:mix(feet[stance],feet[side],blend),swing:0,support:"double"};
  }
 }
 return {feet,lift,zmpX:mix(footX[0],0,(t-(DYNAMIC_APPROACH_DURATION-SETTLE))/.65),zmpZ:.54,swing:0,support:"double"};
}
function solve(reference:Float64Array,start:number,end:number){
 const lambda=BALANCE_DT**2*GRAVITY/COM_HEIGHT,diagonal=2+lambda;
 const c=new Float64Array(N+1),d=new Float64Array(N+1),x=new Float64Array(N+1);
 x[0]=start;x[N]=end;
 for(let i=1;i<N;i++){
  const den=diagonal+(i>1?c[i-1]:0);
  c[i]=-1/den;
  d[i]=(lambda*reference[i]+(i===1?start:0)+(i===N-1?end:0)+(i>1?d[i-1]:0))/den;
 }
 for(let i=N-1;i>=1;i--)x[i]=d[i]-c[i]*(i===N-1?0:x[i+1]);
 return x;
}
let plan:{x:Float64Array;z:Float64Array}|undefined;
function interpolate(samples:Float64Array,time:number){
 const index=time/BALANCE_DT,i=Math.min(N-1,Math.floor(index)),u=clamp(index-i);
 const a=samples[i],b=samples[i+1];
 const m0=i===0?0:(samples[i+1]-samples[i-1])/2;
 const m1=i+1===N?0:(samples[i+2]-samples[i])/2;
 return (2*u**3-3*u*u+1)*a+(u**3-2*u*u+u)*m0+(-2*u**3+3*u*u)*b+(u**3-u*u)*m1;
}
export function balanceSample(time:number){
 const t=Math.max(0,Math.min(DYNAMIC_APPROACH_DURATION,Number.isFinite(time)?time:0));
 if(!plan){
  const x=new Float64Array(N+1),z=new Float64Array(N+1);
  for(let i=1;i<N;i++){const reference=supportReference(i*BALANCE_DT);x[i]=reference.zmpX;z[i]=reference.zmpZ;}
  plan={x:solve(x,0,0),z:solve(z,0,.54)};
 }
 const reference=supportReference(t);
 return {...reference,lateral:interpolate(plan.x,t),forward:interpolate(plan.z,t),time:t};
}
