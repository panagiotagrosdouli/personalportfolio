"use client";
import {useState} from "react";
import Link from "next/link";
import type {MissionJournal} from "@/lib/missionJournal";
export function MissionJournalPanel({journals,onDismiss,embedded=false}:{journals:readonly MissionJournal[];onDismiss?:()=>void;embedded?:boolean}){
 const [open,setOpen]=useState(false);
 const last=journals.at(-1);if(!last)return null;
 const download=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({scope:"educational browser simulation; incomplete evidence retained",journals},null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download="robotics-mission-journal.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 return <aside aria-label="Mission record" className={embedded?undefined:"pg-research-assistant"} style={embedded?undefined:{position:"fixed",right:12,bottom:12,zIndex:40,width:"min(360px,calc(100vw - 24px))",maxHeight:"70dvh",overflow:"auto",background:"#f8f6f0",color:"#203a38",border:"1px solid #879e98",borderRadius:8,padding:12}}><div style={{display:"flex",justifyContent:"space-between",gap:12}}><button type="button" aria-expanded={open} onClick={()=>setOpen(!open)}>Mission record · {last.outcome}</button>{onDismiss&&<button type="button" onClick={onDismiss} aria-label="Dismiss mission record">×</button>}</div>{open&&<div style={{display:"grid",gap:8}}><p>Recorded transitions, not hardware validation. Missing evidence is not success. {journals.length} retained run(s) in this page.</p><ol>{last.events.map((e,i)=><li key={i}>{e.robot} · {e.transition} · {e.outcome}{e.reason?": "+e.reason:""}</li>)}</ol><button type="button" onClick={download}>Export mission journal JSON</button><Link href="/research">Research</Link><Link href="/cv">CV</Link><Link href="/contact">Contact</Link><button type="button" onClick={()=>window.dispatchEvent(new Event("pg-replay-intro"))}>Replay simulation</button></div>}</aside>;
}
