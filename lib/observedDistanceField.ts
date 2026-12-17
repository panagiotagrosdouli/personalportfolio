/** Exact squared Euclidean distance transform on a bounded regular 3D grid.
 * Distances are to voxel CENTRES, not a continuous reconstructed surface.
 * Unknown is masked, never reclassified as free. Snapshot diagnostics only. */
export type DistanceState=0|1|2; // unknown, positive/free, negative/occupied
export type DistanceCell={x:number;y:number;z:number};
type Size={x:number;y:number;z:number};
function edtLine(input:Float64Array,output:Float64Array,n:number,sites:Int32Array,bounds:Float64Array){
 let k=-1;
 for(let q=0;q<n;q++){
  if(!Number.isFinite(input[q]))continue;
  let s=-Infinity;
  while(k>=0){
   const p=sites[k];s=((input[q]+q*q)-(input[p]+p*p))/(2*(q-p));
   if(s>bounds[k])break;k--;
  }
  k++;sites[k]=q;bounds[k]=k===0?-Infinity:s;bounds[k+1]=Infinity;
 }
 if(k<0){output.fill(Infinity,0,n);return;}
 let j=0;
 for(let q=0;q<n;q++){while(j<k&&bounds[j+1]<q)j++;const p=sites[j];output[q]=(q-p)**2+input[p];}
}
export function squaredEdt3(mask:Uint8Array,size:Size){
 const {x,y,z}=size,n=x*y*z;
 if(![x,y,z].every(v=>Number.isSafeInteger(v)&&v>0&&v<=101)||n!==mask.length||n>250000)throw RangeError("Invalid bounded distance grid");
 const data=Float64Array.from(mask,v=>v?0:Infinity),length=Math.max(x,y,z),a=new Float64Array(length),b=new Float64Array(length),sites=new Int32Array(length),bounds=new Float64Array(length+1);
 const line=(start:number,step:number,count:number)=>{
  for(let i=0;i<count;i++)a[i]=data[start+i*step];
  edtLine(a,b,count,sites,bounds);
  for(let i=0;i<count;i++)data[start+i*step]=b[i];
 };
 for(let k=0;k<z;k++)for(let j=0;j<y;j++)line((k*y+j)*x,1,x);
 for(let k=0;k<z;k++)for(let i=0;i<x;i++)line(k*y*x+i,x,y);
 for(let j=0;j<y;j++)for(let i=0;i<x;i++)line(j*x+i,x*y,z);
 return data;
}
export function observedDistanceField(origin:DistanceCell,size:Size,resolutionM:number,read:(c:DistanceCell)=>DistanceState){
 const {x,y,z}=size,n=x*y*z;
 if(![x,y,z].every(v=>Number.isSafeInteger(v)&&v>0&&v<=101)||n>250000||!Object.values(origin).every(Number.isSafeInteger)||!Number.isFinite(resolutionM)||resolutionM<=0||resolutionM>2)throw RangeError("Invalid observed distance field");
 const states=new Uint8Array(n),positive=new Uint8Array(n),negative=new Uint8Array(n),blocked=new Uint8Array(n);
 let knownPositive=0,knownNegative=0;
 for(let k=0;k<z;k++)for(let j=0;j<y;j++)for(let i=0;i<x;i++){
  const at=(k*y+j)*x+i,s=read({x:origin.x+i,y:origin.y+j,z:origin.z+k});
  if(s!==0&&s!==1&&s!==2)throw Error("Invalid observation state");
  states[at]=s;positive[at]=Number(s===1);negative[at]=Number(s===2);blocked[at]=Number(s!==1);knownPositive+=positive[at];knownNegative+=negative[at];
 }
 const toPositive=squaredEdt3(positive,size),toNegative=squaredEdt3(negative,size),toBlocked=squaredEdt3(blocked,size);
 const signedM=new Float32Array(n).fill(NaN),clearanceLowerM=new Float32Array(n).fill(NaN);
 let signedKnown=0;
 for(let k=0;k<z;k++)for(let j=0;j<y;j++)for(let i=0;i<x;i++){
  const at=(k*y+j)*x+i,s=states[at];
  if(s===0)continue;
  const d=s===1?toNegative[at]:toPositive[at];
  if(Number.isFinite(d)){signedM[at]=(s===1?1:-1)*Math.sqrt(d)*resolutionM;signedKnown++;}
  // Centre-to-centre distance to any nonpositive cell, including unknown
  // outside crop. Subtract the half diagonal of a target voxel to obtain
  // a conservative lower bound from THIS cell centre to modeled cell boxes.
  // Does not account for motion, body dimensions, uncertainty, or sparse rays.
  if(s===1){
   const exterior=Math.min(i+1,x-i,j+1,y-j,k+1,z-k);
   clearanceLowerM[at]=Math.max(0,(Math.min(Math.sqrt(toBlocked[at]),exterior)-Math.sqrt(3)/2)*resolutionM);
  }
 }
 return {origin:{...origin},size:{...size},resolutionM,states,signedM,clearanceLowerM,knownPositive,knownNegative,unknown:n-knownPositive-knownNegative,signedKnown};
}
export type ObservedDistanceField=ReturnType<typeof observedDistanceField>;
export function distanceSnapshotJson(field:ObservedDistanceField,source:"expiring-range-occupancy"|"tsdf-sign-diagnostic",time:number){
 const cells:number[][]=[],{x,y,z}=field.size;
 for(let k=0;k<z;k++)for(let j=0;j<y;j++)for(let i=0;i<x;i++){
  const at=(k*y+j)*x+i,s=field.states[at];
  if(!s)continue;
  cells.push([field.origin.x+i,field.origin.y+j,field.origin.z+k,s,field.signedM[at],source==="expiring-range-occupancy"?field.clearanceLowerM[at]:NaN]);
 }
 return {schema:"pg-observed-distance/1",source,simulationSeconds:time,frame:"estimated x-east y-up z-south, metres",resolutionM:field.resolutionM,origin:field.origin,size:field.size,unknown:field.unknown,signedKnown:field.signedKnown,columns:["i","j","k","state","signedCentreDistanceM","centreToNonfreeBoxLowerM"],stateMeaning:source==="expiring-range-occupancy"?"1 observed free, 2 observed occupied":"1 positive TSDF sign, 2 negative TSDF sign; neither authorizes free or occupied volume",scope:"Unknown omitted; nonfinite distances serialized as null. Local snapshot, not navigation authorization; distances to opposite-sign cell centres, not continuous surfaces.",cells};
}
