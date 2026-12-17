export const MAX_CINEMATIC_RASTER_PIXELS=4_000_000;
type CinematicEffectsInput={accelerated:boolean;cinematic:boolean;motion:boolean;reduced:boolean;width:number;failed:boolean;mapping:boolean;rasterPixels?:number};
/** Mapping must use the direct, depth-sensitive display path. Keep a previously
 * created composer only across temporary mapping, never create one there. */
export function cinematicEffectsPolicy(input:CinematicEffectsInput){
 // Bound the optional multi-target SSAO allocation, never the main raster.
 const affordable=input.rasterPixels===undefined||(Number.isFinite(input.rasterPixels)&&input.rasterPixels>0&&input.rasterPixels<=MAX_CINEMATIC_RASTER_PIXELS);
 const retain=affordable&&!input.accelerated&&input.cinematic&&input.motion&&!input.reduced&&Number.isFinite(input.width)&&input.width>=700&&!input.failed;
 return {retain,render:retain&&!input.mapping};
}
