import {CELL,NX,NY,index,angleResidual,type Pose,type DriveCommand} from "./portfolioSlam";
export type Goal={x:number;y:number};
// Four-connected A* on observed free cells. Unknown cells are not traversable.
// Inflate occupied cells by the illustrative robot radius plus grid margin.
export function planKnownPath(map:Float32Array,start:Goal,goal:Goal):Goal[]{
 const from=index(start.x,start.y),to=index(goal.x,goal.y);
 if(from<0||to<0)return [];
 const inflation=Math.ceil(30/CELL);
 const cache=new Int8Array(NX*NY).fill(-1);
 const computeFree=(k:number)=>{
  if(map[k]>-.35)return false;
  const x=k%NX,y=Math.floor(k/NX);
  if(x<inflation||y<inflation||x>=NX-inflation||y>=NY-inflation)return false;
  for(let dy=-inflation;dy<=inflation;dy++)for(let dx=-inflation;dx<=inflation;dx++){
   if(Math.hypot(dx,dy)*CELL<=30&&map[(y+dy)*NX+x+dx]>.2)return false;
  }
  return true;
 };
 const free=(k:number)=>{if(cache[k]<0)cache[k]=computeFree(k)?1:0;return cache[k]===1;};
 if(!free(from)||!free(to))return [];
 const g=new Float64Array(NX*NY).fill(Infinity),parent=new Int32Array(NX*NY).fill(-1),open=new Set<number>([from]);
 const h=(k:number)=>Math.abs(k%NX-to%NX)+Math.abs(Math.floor(k/NX)-Math.floor(to/NX));
 g[from]=0;
 while(open.size){
  let k=-1,best=Infinity;for(const n of open){const f=g[n]+h(n);if(f<best){best=f;k=n;}}
  if(k===to){const path:Goal[]=[];for(let n=to;n!==from;n=parent[n])path.push({x:(n%NX+.5)*CELL,y:(Math.floor(n/NX)+.5)*CELL});return path.reverse().concat([{x:goal.x,y:goal.y}]);}
  open.delete(k);
  const x=k%NX,y=Math.floor(k/NX);
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const X=x+dx,Y=y+dy;if(X<0||X>=NX||Y<0||Y>=NY)continue;
   const n=Y*NX+X;if(!free(n)||g[k]+1>=g[n])continue;
   g[n]=g[k]+1;parent[n]=k;open.add(n);
  }
 }
 return [];
}
export function followKnownPath(pose:Pose,path:Goal[]):DriveCommand{
 let closest=0,best=Infinity;
 for(let i=0;i<path.length;i++){const d=Math.hypot(path[i].x-pose.x,path[i].y-pose.y);if(d<best){best=d;closest=i;}}
 const next=path.slice(closest).find(p=>Math.hypot(p.x-pose.x,p.y-pose.y)>7)??path.at(-1);
 if(next&&Math.hypot(next.x-pose.x,next.y-pose.y)<3)return {speed:0,turn:0};
 if(!next)return {speed:0,turn:0};
 const distance=Math.hypot(next.x-pose.x,next.y-pose.y);
 const error=angleResidual(Math.atan2(next.y-pose.y,next.x-pose.x),pose.a);
 return {speed:Math.min(55,distance*3)*Math.max(0,1-Math.abs(error)/.55),turn:Math.max(-2.5,Math.min(2.5,error*5))};
}
