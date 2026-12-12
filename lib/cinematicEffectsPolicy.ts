type CinematicEffectsInput={accelerated:boolean;cinematic:boolean;motion:boolean;reduced:boolean;width:number;failed:boolean;mapping:boolean};
/** Mapping must use the direct, depth-sensitive display path. Keep a previously
 * created composer only across temporary mapping, never create one there. */
export function cinematicEffectsPolicy(input:CinematicEffectsInput){
 const retain=!input.accelerated&&input.cinematic&&input.motion&&!input.reduced&&Number.isFinite(input.width)&&input.width>=700&&!input.failed;
 return {retain,render:retain&&!input.mapping};
}
