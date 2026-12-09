"use client";
import {lazy,Suspense,useEffect,useRef,useState} from "react";
const PortfolioRobot=lazy(()=>import("./PortfolioRobot").then(m=>({default:m.PortfolioRobot})));
function Placeholder(){return <div className="pg-robot-placeholder"><span>INTERACTIVE GUIDE</span><strong>Explore my engineering work.</strong><p>The local portfolio guide loads when it enters view.</p></div>;}
export function DeferredPortfolioRobot(){
 const host=useRef<HTMLDivElement>(null);
 const [visible,setVisible]=useState(false);
 useEffect(()=>{
  if(!host.current)return;
  if(!("IntersectionObserver" in window)){const frame=requestAnimationFrame(()=>setVisible(true));return()=>cancelAnimationFrame(frame);}
  const observer=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting)){setVisible(true);observer.disconnect();}},{rootMargin:"240px"});
  observer.observe(host.current);return()=>observer.disconnect();
 },[]);
 return <div ref={host} className="pg-robot-slot"><Suspense fallback={<Placeholder/>}>{visible?<PortfolioRobot/>:<Placeholder/>}</Suspense></div>;
}
