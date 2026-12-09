"use client";
import Link from "next/link";
import {useEffect,useRef,useState} from "react";

const destinations=[
  {label:"Home",href:"/",keywords:"home panagiota grosdouli overview"},
  {label:"Diploma thesis",href:"/projects/diploma-thesis",keywords:"thesis trajectory prediction methodology experiments models road safety"},
  {label:"Research",href:"/research",keywords:"research robotics perception prediction"},
  {label:"Projects",href:"/projects",keywords:"projects thesis selected research"},
  {label:"Creative",href:"/creative",keywords:"eylo founder books writing music dj creative"},
  {label:"About",href:"/about",keywords:"about biography background"},
  {label:"Curriculum vitae",href:"/cv",keywords:"cv resume skills education degree experience"},
  {label:"Contact",href:"/contact",keywords:"contact email linkedin github"},
];
const stop=new Set(["what","is","the","her","your","does","about","tell","me","can","you","a","of","and","in","how","did","she","which","where","was","do","has"]);
function tokens(s:string){return s.toLowerCase().match(/[a-z0-9]+/g)?.filter(x=>!stop.has(x))??[]}
function score(query:string, corpus:string){const words=tokens(corpus);return tokens(query).reduce((sum,t)=>sum+(words.includes(t)?1:0),0)}

export function PortfolioTools(){
 const ref=useRef<HTMLDialogElement>(null),inputRef=useRef<HTMLInputElement>(null);
 const [query,setQuery]=useState("");
 function openPanel(){setQuery("");if(!ref.current?.open)ref.current?.showModal();requestAnimationFrame(()=>inputRef.current?.focus());}
 useEffect(()=>{
  const onKey=(e:KeyboardEvent)=>{
   if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"){
    if(document.querySelector(".pg-campus-flight,.pg-intro-overlay,.pg-opening-cover,.pg-reduced-summary"))return;
    e.preventDefault();if(ref.current?.open)ref.current.close();else openPanel();
   }
  };
  window.addEventListener("keydown",onKey);return()=>window.removeEventListener("keydown",onKey);
 },[]);
 const matches=destinations.filter(item=>!query.trim()||score(query,item.keywords+" "+item.label)>0);
 return <div className="portfolio-tools">
  <button type="button" className="tool-launch" onClick={openPanel} aria-label="Search portfolio" title="Search (Ctrl or Cmd + K)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/></svg></button>
  <dialog ref={ref} className="portfolio-dialog" aria-label="Portfolio search" onClick={e=>{if(e.target===e.currentTarget)ref.current?.close();}}>
   <div className="portfolio-dialog-inner">
    <div className="portfolio-dialog-head"><strong>Search portfolio</strong><button type="button" className="tool-close" aria-label="Close dialog" onClick={()=>ref.current?.close()}>×</button></div>
    <form onSubmit={e=>{e.preventDefault();ref.current?.querySelector<HTMLAnchorElement>(".portfolio-result")?.click();}}>
      <div className="portfolio-query"><input ref={inputRef} value={query} onChange={e=>setQuery(e.target.value)} aria-label="Find a page" placeholder="Find a page…" maxLength={240}/></div>
    </form>
    <div className="portfolio-results">{matches.length?matches.map(item=><Link className="portfolio-result" key={item.href} href={item.href} onClick={()=>ref.current?.close()}>{item.label}<span aria-hidden="true">↗</span></Link>):<p className="tool-note">No matching page.</p>}</div>
   </div>
  </dialog>
 </div>;
}
