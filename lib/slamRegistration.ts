import type { Pose, Beam } from "./portfolioSlam";

export function solveLinear(matrix:number[][],rhs:number[]):number[]|undefined {
 const n=rhs.length,a=matrix.map((row,i)=>[...row,rhs[i]]);
 for(let k=0;k<n;k++){
  let pivot=k;for(let i=k+1;i<n;i++)if(Math.abs(a[i][k])>Math.abs(a[pivot][k]))pivot=i;
  if(!Number.isFinite(a[pivot][k])||Math.abs(a[pivot][k])<1e-10)return;
  [a[k],a[pivot]]=[a[pivot],a[k]];
  for(let i=k+1;i<n;i++){const f=a[i][k]/a[k][k];if(Math.abs(f)<1e-14)continue;for(let j=k;j<=n;j++)a[i][j]-=f*a[k][j];}
 }
 const x=new Array<number>(n).fill(0);
 for(let i=n-1;i>=0;i--){let r=a[i][n];for(let j=i+1;j<n;j++)r-=a[i][j]*x[j];x[i]=r/a[i][i];}
 return x.every(Number.isFinite)?x:undefined;
}

/** Factor once for repeated right-hand sides. Preserve solveLinear's pivot
 * order, skipped tiny multipliers and exact arithmetic order per RHS. */
export function factorLinear(matrix:readonly (readonly number[])[]){
 const n=matrix.length;
 if(!n||matrix.some(row=>row.length!==n))return;
 const a=matrix.map(row=>[...row]),pivots:number[]=[],factors:number[][]=[];
 for(let k=0;k<n;k++){
  let pivot=k;for(let i=k+1;i<n;i++)if(Math.abs(a[i][k])>Math.abs(a[pivot][k]))pivot=i;
  if(!Number.isFinite(a[pivot][k])||Math.abs(a[pivot][k])<1e-10)return;
  pivots.push(pivot);[a[k],a[pivot]]=[a[pivot],a[k]];
  const fs=new Array<number>(n).fill(0);
  for(let i=k+1;i<n;i++){
   const f=a[i][k]/a[k][k];if(Math.abs(f)<1e-14)continue;
   fs[i]=f;for(let j=k;j<n;j++)a[i][j]-=f*a[k][j];
  }
  factors.push(fs);
 }
 return (rhs:readonly number[]):number[]|undefined=>{
  if(rhs.length!==n)return;
  const b=[...rhs];
  for(let k=0;k<n;k++){
   const pivot=pivots[k];[b[k],b[pivot]]=[b[pivot],b[k]];
   for(let i=k+1;i<n;i++){const f=factors[k][i];if(f===0)continue;b[i]-=f*b[k];}
  }
  const x=new Array<number>(n).fill(0);
  for(let i=n-1;i>=0;i--){let v=b[i];for(let j=i+1;j<n;j++)v-=a[i][j]*x[j];x[i]=v/a[i][i];}
  return x.every(Number.isFinite)?x:undefined;
 };
}

type Point={x:number;y:number};
type Line={x:number;y:number;nx:number;ny:number;tx:number;ty:number;length:number};
const point=(p:Pose,b:Beam):Point=>({x:p.x+b.r*Math.cos(p.a+b.a),y:p.y+b.r*Math.sin(p.a+b.a)});
/** Robust local point-to-line ICP. Adjacent range returns define short line
 * segments; discontinuities, weakly observed directions and large changes
 * are rejected. No true pose or scene geometry is available here. */
export function refinePointToLine(prior:Pose,beams:Beam[],reference:Pose,referenceBeams:Beam[]){
 const lines:Line[]=[];
 for(let i=0;i<referenceBeams.length;i++){
  const a=referenceBeams[i],b=referenceBeams[(i+1)%referenceBeams.length];
  if(!a.hit||!b.hit)continue;
  const p=point(reference,a),q=point(reference,b),dx=q.x-p.x,dy=q.y-p.y,length=Math.hypot(dx,dy);
  if(length<.7||length>24)continue;
  lines.push({x:p.x,y:p.y,tx:dx/length,ty:dy/length,nx:-dy/length,ny:dx/length,length});
 }
 const hits=beams.filter(b=>b.hit).filter((_,i)=>i%2===0);
 if(lines.length<12||hits.length<12)return;
 let pose={...prior};
 const evaluate=(p:Pose)=>{
  const h=Array.from({length:3},()=>[0,0,0]),g=[0,0,0];
  let sum=0,count=0,xx=0,xy=0,yy=0;
  for(const b of hits){
   const q=point(p,b);let nearest:Line|undefined,d2=64;
   for(const l of lines){
    const dx=q.x-l.x,dy=q.y-l.y,t=Math.max(0,Math.min(l.length,dx*l.tx+dy*l.ty));
    const distance=(dx-t*l.tx)**2+(dy-t*l.ty)**2;
    if(distance<d2){d2=distance;nearest=l;}
   }
   if(!nearest)continue;
   const l=nearest,r=l.nx*(q.x-l.x)+l.ny*(q.y-l.y),w=Math.min(1,2.5/Math.max(1e-9,Math.abs(r)));
   const j=[l.nx,l.ny,(-l.nx*(q.y-p.y)+l.ny*(q.x-p.x))/100];
   for(let i=0;i<3;i++){g[i]+=w*j[i]*r;for(let k=0;k<3;k++)h[i][k]+=w*j[i]*j[k];}
   xx+=w*l.nx*l.nx;xy+=w*l.nx*l.ny;yy+=w*l.ny*l.ny;sum+=r*r;count++;
  }
  const obs=(xx+yy-Math.hypot(xx-yy,2*xy))/Math.max(1e-9,xx+yy);
  return {h,g,rmse:Math.sqrt(sum/Math.max(1,count)),overlap:count/hits.length,obs};
 };
 const initial=evaluate(pose);
 if(initial.overlap<.5||initial.obs<.035)return;
 for(let iteration=0;iteration<5;iteration++){
  const e=evaluate(pose);if(e.overlap<.5||e.obs<.035)break;
  for(let i=0;i<3;i++)e.h[i][i]+=.3;
  const step=solveLinear(e.h,e.g.map(v=>-v));if(!step)break;
  const candidate={x:pose.x+Math.max(-2,Math.min(2,step[0])),y:pose.y+Math.max(-2,Math.min(2,step[1])),a:pose.a+Math.max(-.012,Math.min(.012,step[2]/100))};
  if(Math.hypot(candidate.x-prior.x,candidate.y-prior.y)>4||Math.abs(candidate.a-prior.a)>.025)break;
  const next=evaluate(candidate);if(next.overlap<e.overlap-.05||next.rmse>e.rmse+1e-6)break;
  pose=candidate;if(Math.hypot(...step)<.02)break;
 }
 const final=evaluate(pose);
 if(final.overlap<.5||final.obs<.035||final.rmse>initial.rmse-.01)return;
 return {pose,rmse:final.rmse,overlap:final.overlap,observability:final.obs};
}

/** Local polynomial fit to noisy ranges for registration only. Symmetric
 * support avoids extrapolation at occlusions. Keep all raw rays for mapping,
 * braking and visualization. Reject discontinuities and missing returns. */
export function smoothRegistrationScan(beams:Beam[],sigma:number){
 if(!Number.isFinite(sigma)||sigma<=0||beams.length<11)return beams;
 return beams.map((b,i)=>{
  if(!b.hit)return b;
  let weighted=0;
  // Quadratic Savitzky–Golay filter, 11 beams, unit DC gain.
  const weights=[89,84,69,44,9,-36];
  for(let j=-5;j<=5;j++){
   const ray=beams[(i+j+beams.length)%beams.length];
   if(!ray.hit||Math.abs(ray.r-b.r)>5*sigma)return b;
   weighted+=weights[Math.abs(j)]*ray.r;
  }
  const r=weighted/429;
  return r>0?{...b,r}:b;
 });
}
