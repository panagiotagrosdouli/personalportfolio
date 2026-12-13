type HandoffProps={kind:"ground";priorCells:number;hasSurvey:boolean}|{kind:"humanoid";scans:number;candidate:boolean};

/** A narrative link using only retained evidence, not an acceptance override. */
export function MissionHandoff(props:HandoffProps){
 const ground=props.kind==="ground";
 const transferred=ground&&props.priorCells>0;
 const status=ground?(transferred?"transferred":"independent"):(props.candidate?"candidate":"hold");
 const detail=ground?(transferred?`${props.priorCells.toLocaleString("en-US")} registered prior cells`:props.hasSurvey?"Survey retained · independent SLAM":"Independent SLAM"):(props.candidate?`${props.scans.toLocaleString("en-US")} ground scans · candidate corridor`:"No authorized approach · hold");
 return <div className="pg-handoff-line" data-handoff-status={status} aria-label={ground?"Aerial to ground transition":"Map to motion transition"}>
  <span className="pg-handoff-node">{ground?"UAV · Survey":"UGV · Local map"}</span><span className="pg-handoff-arrow" aria-hidden="true"/><span className="pg-handoff-node">{ground?"UGV · SLAM":"Humanoid · Motion"}</span><span className="pg-handoff-detail">{detail}</span>
 </div>;
}
