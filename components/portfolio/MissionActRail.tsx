/** The current narrative act is not a scientific acceptance state. */
const acts=["Perception","Mapping","Motion"] as const;
export function MissionActRail({act}:{act:0|1|2}){
 return <ol className="pg-act-rail" aria-label="Mission story chapters">{acts.map((label,index)=><li key={label} aria-label={label} aria-current={act===index?"step":undefined}><span aria-hidden="true">0{index+1}</span><span>{label}</span></li>)}</ol>;
}
