/** Contrast-controlled display albedo derived from existing authored maps.
 * Never mutate the sensor texture arrays. RGB values are encoded sRGB bytes;
 * the target is an illustrative, restrained material colour, not calibration. */
export function displaySurfaceFinish(source:Uint8Array,target:readonly [number,number,number],contrast:number){
 if(source.length%4!==0||!Number.isFinite(contrast)||contrast<0||contrast>1)throw new RangeError("Invalid surface finish");
 if(target.some(v=>!Number.isFinite(v)||v<0||v>255))throw new RangeError("Invalid finish colour");
 const out=new Uint8Array(source.length),mean=[0,0,0],n=source.length/4;
 if(!n)return out;
 for(let i=0;i<source.length;i+=4)for(let k=0;k<3;k++)mean[k]+=source[i+k]/n;
 for(let i=0;i<source.length;i+=4){for(let k=0;k<3;k++)out[i+k]=Math.round(Math.max(0,Math.min(255,target[k]+(source[i+k]-mean[k])*contrast)));out[i+3]=source[i+3];}
 return out;
}
