/** Exact distance from a point to the rendered vertical rectangular wall.
 * A diagonal wall's AABB is only a broad phase; it is not solid geometry.
 * All coordinates and clearances are in the shared scene frame. */
export type VerticalWall={ax:number;az:number;bx:number;bz:number;bottom:number;top:number;clearance:number};
export function wallDistanceSquared(p:{x:number;y:number;z:number},wall:VerticalWall){
 const dx=wall.bx-wall.ax,dz=wall.bz-wall.az;
 const denom=dx*dx+dz*dz;
 const t=denom>0?Math.max(0,Math.min(1,((p.x-wall.ax)*dx+(p.z-wall.az)*dz)/denom)):0;
 const x=p.x-wall.ax-t*dx,z=p.z-wall.az-t*dz,y=Math.max(0,wall.bottom-p.y,p.y-wall.top);
 return x*x+y*y+z*z;
}
export function sphereIntersectsWall(center:{x:number;y:number;z:number},radius:number,wall:VerticalWall){
 return wallDistanceSquared(center,wall)<=(radius+wall.clearance)**2;
}

/** Identify a complete two-triangle quad using exact stored coordinates.
 * Incomplete/degenerate or nonfinite faces are retained. Unlike quantized
 * keys, nearby but distinct walls cannot cancel. The caller also checks
 * opposite normals before removing a matching pair. */
export function wallQuadKey(positions:ArrayLike<number>,normals:ArrayLike<number>,vertexOffset:number){
 if(!Number.isSafeInteger(vertexOffset)||vertexOffset<0||3*(vertexOffset+6)>positions.length||3*(vertexOffset+6)>normals.length)return;
 const keys:string[]=[],offset=vertexOffset*3,nx=normals[offset],ny=normals[offset+1],nz=normals[offset+2];
 if(![nx,ny,nz].every(Number.isFinite)||Math.abs(nx*nx+ny*ny+nz*nz-1)>1e-5)return;
 for(let j=0;j<6;j++){
  const i=offset+j*3,x=positions[i],y=positions[i+1],z=positions[i+2];
  const a=normals[i],b=normals[i+1],d=normals[i+2];
  if(![x,y,z,a,b,d].every(Number.isFinite)||Math.abs(a-nx)>1e-5||Math.abs(b-ny)>1e-5||Math.abs(d-nz)>1e-5)return;
  keys.push([x,y,z].join(","));
 }
 const first=new Set(keys.slice(0,3)),second=new Set(keys.slice(3)),unique=new Set(keys);
 if(first.size!==3||second.size!==3||unique.size!==4)return;
 return [...unique].sort().join(";");
}
