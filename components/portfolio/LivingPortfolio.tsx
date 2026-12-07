"use client";
import {useEffect,useRef,useState} from "react";
import Link from "next/link";

const chapters=[
 {title:"Perceive",label:"01 / PERCEPTION",description:"Extract useful information from images and range observations.",detail:"Computer vision · LiDAR · sensor processing",href:"/projects/predictive-ros2-delivery-robot",points:[[22,70],[35,43],[45,65],[59,32],[74,55],[86,27]]},
 {title:"Predict",label:"02 / FORECASTING",description:"Estimate possible future human trajectories under uncertainty.",detail:"Motion forecasting · probabilistic modelling",href:"/projects/safecrossai",points:[[22,70],[35,63],[49,51],[63,41],[76,29],[90,18]]},
 {title:"Decide",label:"03 / PLANNING",description:"Reason about motion choices and preserve the ability to return.",detail:"Risk-aware navigation · recoverability",href:"/projects/dynnav",points:[[22,70],[22,30],[48,30],[48,18],[76,18],[90,40]]}
] as const;
export function LivingPortfolio(){
 const [selected,setSelected]=useState(0);
 const host=useRef<HTMLElement>(null);
 useEffect(()=>{
  const root=host.current?.closest(".pg-signature-home");if(!root)return;
  if(window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  const nodes=Array.from(root.querySelectorAll<HTMLElement>(".clean-section,.pg-world-index"));
  const observer=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting){entry.target.animate([{transform:"translateY(12px)",opacity:.75},{transform:"translateY(0)",opacity:1}],{duration:480,easing:"cubic-bezier(.2,.7,.2,1)"});observer.unobserve(entry.target);}}},{threshold:.08});
  nodes.forEach(node=>observer.observe(node));
  return()=>observer.disconnect();
 },[]);
 const item=chapters[selected];
 return <section ref={host} className="clean-section pg-living" aria-labelledby="living-heading">
 <div className="pg-living-copy"><p className="clean-label">An engineering perspective</p><h2 id="living-heading">From perception to action.</h2><p>Three connected questions shape my work in intelligent systems.</p><div className="pg-living-select" role="group" aria-label="Engineering themes">{chapters.map((chapter,i)=><button type="button" aria-pressed={selected===i} key={chapter.title} onClick={()=>setSelected(i)}>{chapter.title}</button>)}</div><div className="pg-living-description" aria-live="polite"><p className="clean-label">{item.label}</p><h3>{item.description}</h3><p>{item.detail}</p><Link className="clean-link" href={item.href}>Explore the research ↗</Link></div></div>
 <figure className="pg-living-figure"><svg viewBox="0 0 110 86" role="img" aria-label={item.title+" conceptual engineering illustration"}><defs><pattern id="living-grid" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M10 0H0V10" fill="none" stroke="currentColor" strokeOpacity=".12" strokeWidth=".3"/></pattern></defs><rect width="110" height="86" fill="url(#living-grid)"/><g key={selected} className="pg-living-trace" fill="none" stroke="currentColor"><polyline points={item.points.map(p=>p.join(",")).join(" ")} strokeWidth=".8" strokeLinejoin="round"/>{item.points.map(([x,y],i)=><circle key={i} cx={x} cy={y} r={i===0?2.2:1.3} fill="currentColor"/>)}{selected===0&&item.points.slice(1).map(([x,y],i)=><path key={i} d={`M22 70L${x} ${y}`} strokeDasharray="1 2" strokeOpacity=".5"/>)}{selected===1&&<path d="M49 51Q75 55 95 39M49 51Q60 19 75 9" strokeDasharray="2 2"/>}{selected===2&&<rect x="29" y="37" width="38" height="26" fill="currentColor" fillOpacity=".15" strokeOpacity=".5"/>}</g></svg><figcaption>Conceptual illustration · not measured data</figcaption></figure>
 </section>;
}
