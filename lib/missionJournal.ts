export const MISSION_STAGE_EVENT="pg-mission-stage-evidence";
export type StageEvidence={robot:"mission"|"uav"|"ugv"|"humanoid";transition:string;simulationSeconds:number|null;outcome:"observed"|"accepted"|"hold"|"unverified"|"partial";reason?:string;evidence?:Record<string,string|number|boolean|null>};
export type MissionJournal={schema:"pg-mission-journal/1";id:string;mode:string;outcome:"running"|"completed"|"presentation-complete"|"partial"|"aborted";events:(StageEvidence&{wallTime:string})[]};
export function createJournal(id:string,mode:string,wallTime:string):MissionJournal{
 return {schema:"pg-mission-journal/1",id,mode,outcome:"running",events:[{robot:"mission",transition:"start",simulationSeconds:null,outcome:"observed",wallTime}]};
}
export function recordStage(j:MissionJournal,e:StageEvidence,wallTime:string):MissionJournal{
 if(j.outcome!=="running")return j;
 return {...j,events:[...j.events,{...e,simulationSeconds:e.simulationSeconds!==null&&Number.isFinite(e.simulationSeconds)&&e.simulationSeconds>=0?e.simulationSeconds:null,evidence:e.evidence?Object.fromEntries(Object.entries(e.evidence).map(([key,value])=>[key,typeof value==="number"&&!Number.isFinite(value)?null:value])):undefined,wallTime}]};
}
export function closeJournal(j:MissionJournal,reason:string,wallTime:string):MissionJournal{
 if(j.outcome!=="running")return j;
 const lastIndex=(robot:StageEvidence["robot"],transition:string)=>{for(let i=j.events.length-1;i>=0;i--){const e=j.events[i];if(e.robot===robot&&e.transition===transition)return e.outcome==="accepted"?i:-1;}return -1;};
 const a=lastIndex("uav","aerial-handoff"),e=lastIndex("ugv","ground-exploration"),g=lastIndex("ugv","ground-return"),p=lastIndex("humanoid","route-plan"),h=lastIndex("humanoid","route-execution");
 const complete=j.mode==="cooperative"&&a>=0&&e>a&&g>e&&p>g&&h>p;
 const outcome=complete?"completed":reason==="skip"?"aborted":reason==="presentation-complete"?(j.mode==="cooperative"?"partial":"presentation-complete"):"partial";
 return {...recordStage(j,{robot:"mission",transition:"exit",simulationSeconds:null,outcome:outcome==="completed"?"accepted":"partial",reason},wallTime),outcome};
}
