import type {Pose,Beam} from "./portfolioSlam";
export type ReferenceGrid={cells:Float32Array;width:number;height:number;cellSize:number};
export type Relocalization={status:"accepted";pose:Pose;score:number;separation:number;hits:number}|{status:"hold";reason:"invalid-reference"|"insufficient-returns"|"ambiguous"|"poor-match";score:number;hits:number};
const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
/** Local bounded correlative relocalization against an independently supplied
 * prior. The current scan must NEVER have been inserted into this reference.
 * This is not global SLAM: without an external anchor, the absolute frame is
 * unobservable. Scores and thresholds are heuristics, not probabilities. */
export function relocalize(reference:ReferenceGrid,initial:Pose,beams:readonly Beam[]):Relocalization{
 const {cells,width,height,cellSize:c}=reference;
 const hold=(reason:Extract<Relocalization,{status:"hold"}>["reason"],score=0,hits=0):Relocalization=>({status:"hold",reason,score,hits});
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||cells.length!==width*height||!Number.isFinite(c)||c<=0||![initial.x,initial.y,initial.a].every(Number.isFinite)||!cells.some(v=>v>.8))return hold("invalid-reference");
 const all=beams.filter(b=>b.hit&&Number.isFinite(b.a)&&Number.isFinite(b.r)&&b.r>0),stride=Math.max(1,Math.ceil(all.length/60));
 const hits=all.filter((_,i)=>i%stride===0);if(hits.length<12)return hold("insufficient-returns",0,hits.length);
 const field=new Float32Array(cells.length).fill(16);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(cells[y*width+x]>.8){
  for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=width||yy>=height)continue;const k=yy*width+xx;field[k]=Math.min(field[k],dx*dx+dy*dy);}
 }
 const value=(x:number,y:number)=>{const xx=Math.floor(x/c),yy=Math.floor(y/c);return xx<0||yy<0||xx>=width||yy>=height?0:Math.exp(-field[yy*width+xx]/2);};
 const score=(p:Pose)=>{let sum=0;for(const b of hits){const a=p.a+b.a,dx=Math.cos(a)*b.r,dy=Math.sin(a)*b.r;sum+=value(p.x+dx,p.y+dy)-.25*value(p.x+dx*.6,p.y+dy*.6);}return sum/hits.length;};
 type Candidate={pose:Pose;score:number};
 const coarse:Candidate[]=[];
 for(let dx=-30;dx<=30;dx+=10)for(let dy=-30;dy<=30;dy+=10)for(let da=-.24;da<=.241;da+=.06){const pose={x:initial.x+dx,y:initial.y+dy,a:initial.a+da};coarse.push({pose,score:score(pose)});}
 coarse.sort((a,b)=>b.score-a.score);
 const separated=(a:Pose,b:Pose)=>Math.hypot(a.x-b.x,a.y-b.y)>10||Math.abs(wrap(a.a-b.a))>.075;
 const peaks:Candidate[]=[];for(const q of coarse){if(peaks.every(p=>separated(p.pose,q.pose)))peaks.push(q);if(peaks.length>=8)break;}
 const fine:Candidate[]=[];for(const q of peaks)for(let dx=-7.5;dx<=7.5;dx+=2.5)for(let dy=-7.5;dy<=7.5;dy+=2.5)for(let da=-.045;da<=.046;da+=.015){const pose={x:q.pose.x+dx,y:q.pose.y+dy,a:q.pose.a+da};if(Math.abs(pose.x-initial.x)>30||Math.abs(pose.y-initial.y)>30||Math.abs(wrap(pose.a-initial.a))>.241)continue;fine.push({pose,score:score(pose)});}
 const sorted=[...coarse,...fine].sort((a,b)=>b.score-a.score),best=sorted[0],alternative=sorted.find(q=>separated(q.pose,best.pose)),gap=best.score-(alternative?.score??best.score);
 if(best.score<.48)return hold("poor-match",best.score,hits.length);
 if(gap<.035)return hold("ambiguous",best.score,hits.length);
 return {status:"accepted",pose:best.pose,score:best.score,separation:gap,hits:hits.length};
}
