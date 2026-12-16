/** Bound alternate frontier attempts, without relaxing any clearance gate.
 * Reset the consecutive count only after a genuinely completed frontier. */
export class IndoorReplanBudget{
 total=0;consecutive=0;
 request(currentClear:boolean,hasTarget:boolean){
  if(!currentClear||!hasTarget||this.total>=12||this.consecutive>=3)return false;
  this.total++;this.consecutive++;return true;
 }
 completeFrontier(){this.consecutive=0;}
}
