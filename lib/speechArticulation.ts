/** Browser speech synthesis exposes word boundaries, not phonemes.
 * This word-conditioned jaw envelope is an approximation, not measured lip sync. */
export function wordJawEnvelope(word:string,elapsed:number){
 const letters=word.toLowerCase().replace(/[^a-z]/g,"");if(!letters||elapsed<0)return 0;
 const duration=Math.max(.16,Math.min(.78,.085*letters.length+.10));
 if(elapsed>=duration)return 0;
 const u=elapsed/duration,position=u*letters.length,i=Math.min(letters.length-1,Math.floor(position));
 const opening=(ch:string)=>/[mbp]/.test(ch)?.015:/[a]/.test(ch)?.22:/[eio]/.test(ch)?.14:/[uw]/.test(ch)?.085:.055;
 const blend=position-i,from=opening(letters[i]),to=opening(letters[Math.min(i+1,letters.length-1)]);
 const gate=Math.min(1,u*12,(1-u)*7);
 return gate*(from+(to-from)*blend);
}
