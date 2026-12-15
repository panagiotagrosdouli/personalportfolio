"use client";
import { searchPublicNavigation } from "@/data/publicNavigation";
import Link from "next/link";
import {useEffect,useRef,useState} from "react";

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
 const matches=searchPublicNavigation(query);
 return <div className="portfolio-tools">
  <button type="button" className="tool-launch" onClick={openPanel} aria-label="Search portfolio" title="Search (Ctrl or Cmd + K)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/></svg></button>
  <dialog ref={ref} className="portfolio-dialog" aria-label="Portfolio search" onClick={e=>{if(e.target===e.currentTarget)ref.current?.close();}}>
   <div className="portfolio-dialog-inner">
    <div className="portfolio-dialog-head"><strong>Search portfolio</strong><button type="button" className="tool-close" aria-label="Close dialog" onClick={()=>ref.current?.close()}>×</button></div>
    <form onSubmit={e=>{e.preventDefault();ref.current?.querySelector<HTMLAnchorElement>(".portfolio-result")?.click();}}>
      <div className="portfolio-query"><input ref={inputRef} value={query} onChange={e=>setQuery(e.target.value)} aria-label="Find a page" placeholder="Find a page…" maxLength={240}/></div>
    </form>
    <div className="portfolio-results">{matches.length?matches.map(item=><Link prefetch={false} className="portfolio-result" key={item.href} href={item.href} onClick={()=>ref.current?.close()}>{item.label}<span aria-hidden="true">↗</span></Link>):<p className="tool-note">No matching page.</p>}</div>
   </div>
  </dialog>
 </div>;
}
