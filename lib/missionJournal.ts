export const MISSION_STAGE_EVENT="pg-mission-stage-evidence";
export type StageEvidence={robot:"mission"|"uav"|"ugv"|"humanoid";transition:string;simulationSeconds:number|null;outcome:"observed"|"accepted"|"hold"|"unverified"|"partial";reason?:string;evidence?:Record<string,string|number|boolean|null>};
export type MissionJournal={schema:"pg-mission-journal/1";id:string;mode:string;outcome:"running"|"completed"|"presentation-complete"|"partial"|"aborted";events:(StageEvidence&{wallTime:string})[]};
export function createJournal(id:string,mode:string,wallTime:string):MissionJournal{
 return {schema:"pg-mission-journal/1",id,mode,outcome:"running",events:[{robot:"mission",transition:"start",simulationSeconds:null,outcome:"observed",wallTime}]};
}
export function recordStage(j:MissionJournal,e:StageEvidence,wallTime:string):MissionJournal{
 if(j.outcome!=="running")return j;
 return {...j,events:[...j.events,{...e,simulationSeconds:e.simulationSeconds!==null&&Number.isFinite(e.simulationSeconds)&&e.simulationSeconds>=0?e.simulationSeconds:null,evidence:e.evidence?{...e.evidence}:undefined,wallTime}]};
}
export function closeJournal(j:MissionJournal,reason:string,wallTime:string):MissionJournal{
 if(j.outcome!=="running")return j;
 const accepted=(robot:StageEvidence["robot"],transition:string)=>j.events.some(e=>e.robot===robot&&e.transition===transition&&e.outcome==="accepted");
 const complete=j.mode==="cooperative"&&accepted("uav","aerial-handoff")&&accepted("ugv","ground-return")&&accepted("humanoid","route-execution");
 const outcome=reason==="skip"?"aborted":reason==="presentation-complete"?(complete?"completed":j.mode==="cooperative"?"partial":"presentation-complete"):"partial";
 return {...recordStage(j,{robot:"mission",transition:"exit",simulationSeconds:null,outcome:outcome==="completed"?"accepted":"partial",reason},wallTime),outcome};
}
