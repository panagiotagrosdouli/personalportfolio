/** Presentation chapter indicators: never a mission success indicator. */
const acts=["Perceive","Understand","Act"] as const;
export function StoryActRail({act}:{act:0|1|2}){
 return <ol className="pg-story-act-rail" aria-label="Story chapter">{acts.map((label,i)=><li key={label} aria-current={i===act?"step":undefined}><span aria-hidden="true">0{i+1}</span><span>{label}</span></li>)}</ol>;
}
