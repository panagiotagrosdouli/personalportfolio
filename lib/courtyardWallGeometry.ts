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
