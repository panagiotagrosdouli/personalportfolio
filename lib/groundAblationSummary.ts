/** Descriptive statistics for a frozen matched-condition simulation record.
 * Travel is not mission success, and conflict ticks are not independent events. */
export type AblationRow={policy:string;scenario:string;batch:number;priorCells:number;truthTravelM:number;truthHomeErrorM:number;frontiersReached:number;truthReturnVerified:boolean;conflictTicks:number;blockedTicks:number};
export function summarizeGroundAblations(rows:readonly AblationRow[]){
 const groups=new Map<string,AblationRow[]>();
 for(const r of rows){const a=groups.get(r.policy)??[];a.push(r);groups.set(r.policy,a);}
 return [...groups].map(([policy,a])=>{
  const sum=(key:"truthTravelM"|"truthHomeErrorM"|"frontiersReached"|"conflictTicks"|"blockedTicks")=>a.reduce((n,r)=>n+r[key],0);
  return {policy,n:a.length,verified:a.filter(r=>r.truthReturnVerified).length,frontiers:sum("frontiersReached"),meanTravelM:sum("truthTravelM")/a.length,meanHomeErrorM:sum("truthHomeErrorM")/a.length,conflictTicks:sum("conflictTicks"),blockedTicks:sum("blockedTicks")};
 });
}
