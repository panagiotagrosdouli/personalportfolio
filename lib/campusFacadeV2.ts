/** Display-only architectural assemblies. All dimensions are illustrative;
 * the mapped building shell remains the collision and range-sensor boundary.
 * Local u is along the facade, v vertical, n outward from the opaque wall. */
export type FacadeFinish="glazing"|"recess"|"frame"|"plaster"|"base";
export type FacadePart={width:number;height:number;depth:number;u:number;v:number;n:number;finish:FacadeFinish};
const part=(width:number,height:number,depth:number,u:number,v:number,n:number,finish:FacadeFinish):FacadePart=>({width,height,depth,u,v,n,finish});
export function windowAssembly(width:number,height:number):FacadePart[]{
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<.55||height<.55||width>5||height>3)return [];
 const w=width,h=height,parts:FacadePart[]=[
  // The pane is behind the outer surround; this is a layered optical recess,
  // not a cut through the numerical model's solid wall.
  part(w+.18,h+.18,.08,0,0,.065,"recess"),
  part(w,h,.035,0,0,.115,"glazing"),
  part(w+.28,.13,.26,0,h/2+.065,.17,"plaster"),
  part(w+.30,.095,.31,0,-h/2-.07,.19,"plaster"),
 ];
 for(const side of [-1,1]){
  parts.push(part(.075,h+.14,.22,side*(w/2+.075),0,.15,"plaster"));
  parts.push(part(.055,h+.06,.095,side*w/2,0,.17,"frame"));
  parts.push(part(w+.055,.055,.095,0,side*h/2,.17,"frame"));
 }
 const panes=Math.max(2,Math.round(w/.78));
 for(let k=1;k<panes;k++)parts.push(part(.035,h,.07,-w/2+k*w/panes,0,.17,"frame"));
 // High narrow transom gives the broad windows a legible architectural scale.
 if(w>=1.8)parts.push(part(w,.034,.07,0,h*.27,.17,"frame"));
 return parts;
}
export function cornerTurnDegrees(a:{x:number;y:number},b:{x:number;y:number},c:{x:number;y:number}){
 const ux=b.x-a.x,uy=b.y-a.y,vx=c.x-b.x,vy=c.y-b.y;
 const n=Math.hypot(ux,uy)*Math.hypot(vx,vy);
 if(!Number.isFinite(n)||n<1e-8)return 0;
 return Math.acos(Math.max(-1,Math.min(1,(ux*vx+uy*vy)/n)))*180/Math.PI;
}
/** Two narrow edge returns per genuine corner; no decoration on straight
 * subdivisions. Building mass and all navigation coordinates are unchanged. */
export function cornerTrim(length:number,turnStart:number,turnEnd:number):FacadePart[]{
 if(!Number.isFinite(length)||length<1.6)return [];
 const parts:FacadePart[]=[];
 for(const [side,turn] of [[-1,turnStart],[1,turnEnd]] as const){
  if(!Number.isFinite(turn)||turn<30||turn>150)continue;
  const u=side*(length/2-.23);
  parts.push(part(.27,8.35,.17,u,4.45,.105,"plaster"));
  parts.push(part(.34,.44,.19,u,.22,.11,"base"));
 }
 return parts;
}
