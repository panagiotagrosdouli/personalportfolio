"use client";
/** Keep the real portfolio visible until the interactive scene is mounted.
 * No decorative splash, diagram, full-screen layer or focus stealing. */
export function ExperienceLoading({onCancel,failed=false,story=false}:{onCancel:()=>void;failed?:boolean;story?:boolean}){
 return <aside className="pg-experience-loading" aria-label="Interactive experience" data-experience-loading={failed?"error":"pending"} data-story-loading={story?"true":undefined}>
  <span role="status">{failed?"Simulation unavailable":story?"Every journey begins somewhere.":"Preparing simulation…"}</span>
  <button type="button" className="pg-loading-skip" onClick={onCancel}>{failed?"Dismiss":"Skip to portfolio"} <span aria-hidden="true">↗</span></button>
 </aside>;
}
