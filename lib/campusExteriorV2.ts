/** Campus Exterior V2 — pure geometry helpers (no Three.js dependency).
 * Everything here is ILLUSTRATIVE: plan geometry comes from the mapped OSM outline,
 * but quoins, lintels, downpipes, curbs and sidewalks are synthetic details with no
 * survey or photographic measurement behind their dimensions. */

export type FacadePanelSpec={width:number;height:number;depth:number;x:number;y:number;z:number;angle:number;kind:"quoin"|"downpipe"};

/** Exterior turn angle (degrees) at a ring vertex between unit tangents a→b. 0 = straight, 90 = right-angle corner. */
export function turnAngleDegrees(ax:number,az:number,bx:number,bz:number){
 const dot=Math.min(1,Math.max(-1,ax*bx+az*bz));
 return Math.acos(dot)*180/Math.PI;
}

export type FacadeEdge={length:number;tx:number;tz:number;nx:number;nz:number;cx:number;cz:number;angle:number;turnStartDeg:number;turnEndDeg:number};

/** Corner pilasters (quoins) and rainwater downpipes, only at real corners (turn >= minTurnDeg),
 * so the gently curved mapped outline is not decorated at every vertex. Heights stay between the
 * existing plinth (0.44) and eaves band (8.66) to avoid coplanar faces with those bands. */
export function facadeCornerDetails(edge:FacadeEdge,minTurnDeg=28):FacadeEdgePanels{
 const out:FacadePanelSpec[]=[];
 if(!(edge.length>=4))return out;
 const bottom=.44,top=8.66,h=top-bottom,mid=(top+bottom)/2;
 for(const [end,turn] of [[-1,edge.turnStartDeg],[1,edge.turnEndDeg]] as const){
  if(!(turn>=minTurnDeg))continue;
  const along=end*(edge.length/2-.17);
  const px=edge.cx+edge.tx*along+edge.nx*.06,pz=edge.cz+edge.tz*along+edge.nz*.06;
  out.push({width:.34,height:h,depth:.12,x:px,y:mid,z:pz,angle:edge.angle,kind:"quoin"});
  const dAlong=end*(edge.length/2-.62);
  out.push({width:.09,height:h-.1,depth:.09,x:edge.cx+edge.tx*dAlong+edge.nx*.17,y:mid-.05,z:edge.cz+edge.tz*dAlong+edge.nz*.17,angle:edge.angle,kind:"downpipe"});
 }
 return out;
}
export type FacadeEdgePanels=FacadePanelSpec[];

/** Projecting head band above a window bay: [width, height, depth, vertical offset from bay centre, outward offset]. */
export function lintelSpec(bayWidth:number,bayHeight:number){
 return {width:bayWidth+.2,height:.09,depth:.10,v:bayHeight/2+.12,offset:.14};
}

export type PathPoint={x:number;z:number};
export type ProfilePoint={offset:number;y:number};
export type RibbonGeometry={positions:number[];indices:number[];uvs:number[]};

/** Sweep a 2-D (lateral offset, height) profile along a ground-plane path. Offsets are measured
 * to the path's left (+) in x/z with z south, matching the road mesh in CampusFlight where side=-1
 * is the building side. Consecutive profile points form quads; faces are emitted with both
 * orientations' worth of validity left to a DoubleSide material. */
export function sweepProfile(path:readonly PathPoint[],profile:readonly ProfilePoint[],baseY=0):RibbonGeometry{
 const positions:number[]=[],indices:number[]=[],uvs:number[]=[];
 if(path.length<2||profile.length<2)return {positions,indices,uvs};
 let run=0;
 for(let i=0;i<path.length;i++){
  const prev=path[Math.max(0,i-1)],next=path[Math.min(path.length-1,i+1)];
  const dx=next.x-prev.x,dz=next.z-prev.z,len=Math.hypot(dx,dz)||1,tx=dx/len,tz=dz/len;
  if(i>0)run+=Math.hypot(path[i].x-path[i-1].x,path[i].z-path[i-1].z);
  // Left of travel in x/south-z: rotate tangent by -90° → (tz,-tx); callers choose sign via offset.
  const lx=-tz,lz=tx;
  profile.forEach((p,j)=>{positions.push(path[i].x+lx*p.offset,baseY+p.y,path[i].z+lz*p.offset);uvs.push(j/(profile.length-1),run);});
 }
 const m=profile.length;
 for(let i=0;i<path.length-1;i++)for(let j=0;j<m-1;j++){
  const a=i*m+j,b=a+1,c=a+m,d=c+1;
  indices.push(a,c,b,b,c,d);
 }
 return {positions,indices,uvs};
}

/** Longest leading run of path points whose offset edge stays at least `clearance` metres from an
 * axis-aligned obstacle box (the mapped buildings). Used to stop sidewalks before they would
 * meet an entrance, steps or the facade. Returns the number of points kept (0 if none). */
export function leadingRunClearOfBox(path:readonly PathPoint[],offset:number,box:{minX:number;maxX:number;minZ:number;maxZ:number},clearance:number){
 let kept=0;
 for(let i=0;i<path.length;i++){
  const prev=path[Math.max(0,i-1)],next=path[Math.min(path.length-1,i+1)];
  const dx=next.x-prev.x,dz=next.z-prev.z,len=Math.hypot(dx,dz)||1;
  const x=path[i].x+(-dz/len)*offset,z=path[i].z+(dx/len)*offset;
  const inside=x>box.minX-clearance&&x<box.maxX+clearance&&z>box.minZ-clearance&&z<box.maxZ+clearance;
  if(inside)break;kept++;
 }
 return kept;
}

/** Standard kerb section: vertical road face, flat top, vertical back (metres, offsets from road centreline). */
export function curbProfile(roadHalfWidth=3.1,width=.22,height=.14,sign:1|-1=1):ProfilePoint[]{
 const a=sign*roadHalfWidth,b=sign*(roadHalfWidth+width);
 return [{offset:a,y:0},{offset:a,y:height},{offset:b,y:height},{offset:b,y:0}];
}
/** Pavement slab beyond the kerb: flat top at kerb height with a short vertical outer edge. */
export function sidewalkProfile(roadHalfWidth=3.1,curbWidth=.22,width=1.9,height=.14,sign:1|-1=1):ProfilePoint[]{
 const a=sign*(roadHalfWidth+curbWidth),b=sign*(roadHalfWidth+curbWidth+width);
 return [{offset:a,y:height},{offset:b,y:height},{offset:b,y:0}];
}
