type Point={x:number;z:number};
export type RoofSeam={x:number;z:number;length:number};
/** Illustrative standing seams clipped to the union of roof cells. The
 * half-open edge rule avoids doubled intersections at polygon vertices.
 * Only render decoration; roof collision and sensor planes are unchanged. */
export function roofSeamSegments(cells:readonly (readonly Point[])[],spacing=1.2,inset=.18):RoofSeam[]{
 if(!cells.length||!Number.isFinite(spacing)||spacing<.3||!Number.isFinite(inset)||inset<0)return [];
 const all=cells.flat();
 if(!all.length||all.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.z)))return [];
 const lo=Math.min(...all.map(p=>p.z)),hi=Math.max(...all.map(p=>p.z));
 if(hi-lo>1000)return [];
 const result:RoofSeam[]=[];
 for(let z=Math.ceil((lo+inset)/spacing)*spacing;z<hi-inset;z+=spacing){
  const intervals:[number,number][]=[];
  for(const poly of cells){
   if(poly.length<3)continue;
   const xs:number[]=[];
   for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length];
    if((a.z>z)!==(b.z>z))xs.push(a.x+(z-a.z)*(b.x-a.x)/(b.z-a.z));
   }
   xs.sort((a,b)=>a-b);
   for(let i=1;i<xs.length;i+=2)if(xs[i]-xs[i-1]>1e-6)intervals.push([xs[i-1],xs[i]]);
  }
  intervals.sort((a,b)=>a[0]-b[0]);const joined:[number,number][]=[];
  for(const interval of intervals){const last=joined.at(-1);if(last&&interval[0]<=last[1]+1e-5)last[1]=Math.max(last[1],interval[1]);else joined.push([...interval]);}
  for(const [a,b] of joined){const length=b-a-2*inset;if(length>.35)result.push({x:(a+b)/2,z,length});}
 }
 return result;
}
