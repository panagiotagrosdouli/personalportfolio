/** Artistic ground-plane cue only. No physical contact or measured range is
 * inferred. Restrict it to the local flat mapped scene and near-ground flight. */
export function aerialGroundCue(altitude:number,mapped:boolean,visible:boolean,shadowsEnabled:boolean){
 if(!mapped||!visible||shadowsEnabled||!Number.isFinite(altitude)||altitude<.15||altitude>=2.5)return {opacity:0,scale:1};
 const t=Math.max(0,Math.min(1,(altitude-.18)/2.32));
 return {opacity:.30*(1-t)**2,scale:1+.45*t};
}
