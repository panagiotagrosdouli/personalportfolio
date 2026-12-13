import type {FlightVector} from "./dronePhysics";
export type ExplorationInput={pose:FlightVector;uncertaintyM:number;time:number;energyWh:number};
export type ExplorationDecision={kind:"inspect"|"return";target:FlightVector;gain:number;knownCells:number}|{kind:"land"|"hold";reason:string;knownCells:number};
type Column={maxY:number;last:number;frames:number;lastFrame:number};
const CLEARANCE_M=1.15,SORTIE_RADIUS_M=12;
const CELL=1.5,BOUND=18,MAX_AGE=90,MAX_GOALS=5,MAX_TIME=80,MAX_ENERGY=12;
const key=(i:number,j:number)=>i+","+j;
const distance=(a:FlightVector,b:FlightVector)=>Math.hypot(a.x-b.x,a.z-b.z);
/** Local, conservative observed-surface frontier experiment. A height column
 * is not a full free-space certificate: overhangs and unseen obstacles remain
 * outside this model. The simulator retains its independent collision guard.
 * All map input must be reconstructed sensor points in the estimated frame. */
export class ObservedAerialExploration{
 private columns=new Map<string,Column>();
 private visited:FlightVector[]=[];
 private started:number|undefined;
 private returning=false;
 constructor(readonly home:FlightVector){}
 private cell(x:number,z:number){return {i:Math.floor((x-this.home.x)/CELL+.5),j:Math.floor((z-this.home.z)/CELL+.5)};}
 observe(p:FlightVector,time:number){
  if(![p.x,p.y,p.z,time].every(Number.isFinite)||time<0)return;
  const {i,j}=this.cell(p.x,p.z);if(Math.abs(i)>BOUND||Math.abs(j)>BOUND)return;
  const k=key(i,j),frame=Math.floor(time*2),old=this.columns.get(k);
  if(old&&time<old.last)return;
  this.columns.set(k,{maxY:Math.max(p.y,old?.maxY??-Infinity),last:time,frames:Math.min(65535,(old?.frames??0)+Number(old?.lastFrame!==frame)),lastFrame:frame});
 }
 private observed(i:number,j:number,time:number){
  const c=this.columns.get(key(i,j));return c&&c.frames>=2&&time>=c.last&&time-c.last<=MAX_AGE?c:undefined;
 }
 /** Each cell intersecting the swept horizontal clearance disk must contain
  * recent surface observations and enough vertical clearance. Unknown is
  * never classified as free. Uncertainty inflates the horizontal footprint. */
 corridorSafe(a:FlightVector,b:FlightVector,uncertaintyM:number,time:number,reserveM=0){
  if(reserveM<0||reserveM>1||![a.x,a.y,a.z,b.x,b.y,b.z,uncertaintyM,time,reserveM].every(Number.isFinite)||uncertaintyM<0||uncertaintyM>.65||distance(a,b)>2*BOUND*CELL)return false;
  const radius=CLEARANCE_M+uncertaintyM+reserveM,steps=Math.max(1,Math.ceil(distance(a,b)/.5)),reach=Math.ceil(radius/CELL)+1;
  for(let n=0;n<=steps;n++){
   const t=n/steps,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,y=a.y+(b.y-a.y)*t,{i,j}=this.cell(x,z);
   for(let di=-reach;di<=reach;di++)for(let dj=-reach;dj<=reach;dj++){
    const cx=this.home.x+(i+di)*CELL,cz=this.home.z+(j+dj)*CELL;
    if(Math.hypot(Math.max(0,Math.abs(cx-x)-CELL/2),Math.max(0,Math.abs(cz-z)-CELL/2))>radius)continue;
    const c=this.observed(i+di,j+dj,time);
    if(!c||y-c.maxY<1.6)return false;
   }
  }
  return true;
 }
 private gain(p:FlightVector,time:number){
  const {i,j}=this.cell(p.x,p.z);let n=0;
  for(let di=-3;di<=3;di++)for(let dj=-3;dj<=3;dj++)if(Math.hypot(di,dj)<=3&&!this.observed(i+di,j+dj,time))n++;
  return n;
 }
 plan(input:ExplorationInput):ExplorationDecision{
  const {pose,uncertaintyM,time,energyWh}=input,knownCells=this.columns.size;
  const hold=(reason:string):ExplorationDecision=>({kind:"hold",reason,knownCells});
  if(![pose.x,pose.y,pose.z,uncertaintyM,time,energyWh].every(Number.isFinite)||uncertaintyM<0||uncertaintyM>.65||time<0||energyWh<0)return hold("invalid-or-uncertain-estimate");
  this.started??=time;
  if(time-this.started>=MAX_TIME||energyWh>=MAX_ENERGY||this.visited.length>=MAX_GOALS)this.returning=true;
  const goHome=():ExplorationDecision=>{
   this.returning=true;
   if(distance(pose,this.home)<.4)return {kind:"land",reason:"returned-to-launch-hover",knownCells};
   if(!this.corridorSafe(pose,this.home,uncertaintyM,time))return hold("no-observed-return-corridor");
   return {kind:"return",target:{...this.home},gain:0,knownCells};
  };
  if(this.returning)return goHome();
  let best:{target:FlightVector;gain:number;score:number}|undefined;
  // Reserve one corridor sample spacing for lateral tracking error at
  // selection time. In-flight checks retain the full original clearance.
  const reserveM=.5;
  // Keep the entire uncertain swept disk inside the local sortie radius.
  // A centre at the boundary leaves no room for deviation or reobservation.
  const maxCentreDistance=SORTIE_RADIUS_M-CLEARANCE_M-uncertaintyM-reserveM;
  const start=this.cell(pose.x,pose.z);
  for(let di=-4;di<=4;di++)for(let dj=-4;dj<=4;dj++){
   const target={x:this.home.x+(start.i+di)*CELL,y:this.home.y,z:this.home.z+(start.j+dj)*CELL},d=distance(pose,target);
   if(d<2||d>6||distance(target,this.home)>maxCentreDistance||this.visited.some(v=>distance(v,target)<2)||!this.corridorSafe(pose,target,uncertaintyM,time,reserveM)||!this.corridorSafe(target,this.home,uncertaintyM,time,reserveM))continue;
   const gain=this.gain(target,time),score=gain-1.1*d-.5*distance(target,this.home);
   if(gain>0&&(!best||score>best.score))best={target,gain,score};
  }
  if(best){this.visited.push(best.target);return {kind:"inspect",target:best.target,gain:best.gain,knownCells};}
  // Do not call an unobserved sortie successful merely because the launch hover is reachable.
  if(!this.visited.length&&distance(pose,this.home)<.4)return hold("awaiting-observed-frontier");
  return goHome();
 }
}
