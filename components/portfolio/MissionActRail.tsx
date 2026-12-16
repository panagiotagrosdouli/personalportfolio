import { robotMissionStages } from "../../data/robotMissionStages";

/** The current narrative act is not a scientific acceptance state. */
export function MissionActRail({act}:{act:0|1|2}){
 return <ol className="pg-act-rail" aria-label="Mission story chapters">{robotMissionStages.map((stage,index)=><li key={stage.id} aria-label={stage.label+" · "+stage.chapter} aria-current={act===index?"step":undefined}><span aria-hidden="true">{stage.number}</span><span>{stage.label} · {stage.chapter}</span></li>)}</ol>;
}
