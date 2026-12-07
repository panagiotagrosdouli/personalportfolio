// Official DUTH facilities and departmental wiki distinguish the ground floor,
// first and second floors. Heights and spacing below are illustrative, not survey data.
export const ECE_ELEVATION={height:9,floorBands:[3,6] as const,windowCenters:[1.65,4.65,7.65] as const};
// Convert the exterior normal of an x/east,y/north ring to x/east,z/south.
// For a clockwise ring, exterior is left in map coordinates, hence right in scene coordinates.
export function facadeOutwardNormal(tx:number,tz:number,clockwise:boolean){
 const sign=clockwise?1:-1;
 return {x:sign*tz,z:-sign*tx};
}
