export const SORTIE_FRONTIERS=12;
export const MAX_SORTIES=3;
export const SORTIE_MIN_REMAINING_S=300;
export const SORTIE_SETTLE_SECONDS=2;
/** Optional bounded mission policy. A sortie is not completed merely
 * because its exploration cap was reached; the caller must first satisfy
 * the ordinary measured return and uncertainty gates. */
export function sortieFrontierCap(completedSorties:number){
 return Math.min(MAX_SORTIES,Math.max(1,Math.floor(completedSorties)+1))*SORTIE_FRONTIERS;
}
export function mayResumeSortie(completedSorties:number,remainingSeconds:number,stopReason:string|null,settledReturn:boolean,clearDeparture:boolean){
 return Number.isSafeInteger(completedSorties)&&completedSorties>=1&&completedSorties<MAX_SORTIES&&Number.isFinite(remainingSeconds)&&remainingSeconds>=SORTIE_MIN_REMAINING_S&&stopReason==="sortie-frontier-budget"&&settledReturn&&clearDeparture;
}
