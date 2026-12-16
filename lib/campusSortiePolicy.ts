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

/** Record why exploration ended independently of subsequent return
 * recovery. Only a genuine cap-triggered return may permit another sortie.
 * A later return recovery cannot create a planned departure authorization. */
export class SortieReturnIntent{
 private original:string|null=null;
 private recovery:string|null=null;
 begin(reason:string){this.original=reason;this.recovery=null;}
 noteRecovery(reason:string){this.recovery=reason;}
 reset(){this.original=null;this.recovery=null;}
 get reason(){return this.original;}
 get recoveryReason(){return this.recovery;}
}
/** Continuous dwell measured in simulation seconds; any moving sample or
 * invalid clearance resets the dwell and requires a newer scan revision. */
export class SortieDepartureDwell{
 private startedAt:number|null=null;
 private revision=-1;
 reset(){this.startedAt=null;this.revision=-1;}
 observe(time:number,revision:number,eligible:boolean){
  if(!eligible||!Number.isFinite(time)||!Number.isSafeInteger(revision)||revision<0){this.reset();return false;}
  if(this.startedAt===null){this.startedAt=time;this.revision=revision;return false;}
  if(time<this.startedAt||revision<this.revision){this.reset();return false;}
  return time-this.startedAt>=SORTIE_SETTLE_SECONDS&&revision>this.revision;
 }
}
