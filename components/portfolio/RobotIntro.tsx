"use client";
import { useEffect, useRef, useState } from "react";

type Point = { x: number; y: number };
const walls = [
  [65,65,835,65],[835,65,835,435],[835,435,65,435],[65,435,65,65],
  [310,65,310,175],[310,245,310,435],[610,65,610,175],[610,245,610,435],
  [65,330,210,330],[410,330,510,330],[710,330,835,330],
  [405,110,485,110],[485,110,485,160],[485,160,405,160],[405,160,405,110],
  [710,120,770,120],[770,120,770,180],[770,180,710,180],[710,180,710,120],
];
const route = [{x:110,y:390},{x:175,y:250},{x:270,y:210},{x:385,y:210},{x:520,y:235},{x:660,y:210},{x:790,y:250}];
function position(t:number):Point {
  const d=Math.min(.99999,Math.max(0,t))*(route.length-1);
  const a=route[Math.floor(d)],b=route[Math.floor(d)+1],f=d-Math.floor(d);
  return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f};
}
function Rover({className=""}:{className?:string}) {
  return <svg className={className} viewBox="0 0 100 76" aria-hidden="true">
    <defs><linearGradient id={"robot-metal-"+className} x2="0" y2="1"><stop stopColor="#edf7fa"/><stop offset="1" stopColor="#839fab"/></linearGradient></defs>
    <ellipse cx="50" cy="68" rx="35" ry="5" fill="#020b16" opacity=".3"/>
    <rect x="14" y="37" width="72" height="28" rx="9" fill="#18374a"/>
    <rect x="10" y="43" width="15" height="24" rx="7" fill="#10212f"/><rect x="75" y="43" width="15" height="24" rx="7" fill="#10212f"/>
    <path d="M22 30h56l8 13-7 12H21l-7-12z" fill={"url(#robot-metal-"+className+")"} stroke="#638491" strokeWidth="1.3"/>
    <rect x="27" y="37" width="46" height="12" rx="5" fill="#112d40"/><circle cx="40" cy="43" r="3" fill="#67e8ed"/><circle cx="60" cy="43" r="3" fill="#67e8ed"/>
    <rect x="37" y="19" width="26" height="13" rx="5" fill="#1c4051"/><ellipse cx="50" cy="19" rx="14" ry="5" fill="#accbd4"/><ellipse cx="50" cy="18" rx="8" ry="2" fill="#56dfe6"/>
    <path d="M72 30V15" stroke="#92b2be" strokeWidth="2"/><circle cx="72" cy="14" r="2" fill="#6de5e7"/>
  </svg>;
}
export function RobotIntro(){
  const canvas=useRef<HTMLCanvasElement>(null);
  const [active,setActive]=useState(false);
  const [run,setRun]=useState(0);
  const [stage,setStage]=useState(0);
  const [guide,setGuide]=useState(false);
  const [message,setMessage]=useState(0);
  const replay=useRef<HTMLButtonElement>(null);
  const skip=useRef<HTMLButtonElement>(null);
  const shouldFocus=useRef(false);
  useEffect(()=>{
    try {if(!sessionStorage.getItem("pg-intro-seen")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){setActive(true);sessionStorage.setItem("pg-intro-seen","1");}}catch{}
  },[]);
  useEffect(()=>{
    if(!active)return;
    const c=canvas.current,ctx=c?.getContext("2d");if(!c||!ctx)return;
    let id=0;let start=0;let lastStage=-1;let lastPoint:Point={x:110,y:390};
    const discovered=new Map<string,Point>();
    const draw=(now:number)=>{
      if(!start)start=now;
      const elapsed=now-start;const t=Math.min(1,elapsed/6200);const p=position(Math.min(1,t/0.82));const phase=t<.18?0:t<.48?1:t<.82?2:3;
      if(phase!==lastStage){lastStage=phase;setStage(phase);}
      ctx.clearRect(0,0,900,500);ctx.fillStyle="#091a2b";ctx.fillRect(0,0,900,500);
      ctx.strokeStyle="#16394a";ctx.lineWidth=.6;for(let x=0;x<900;x+=25){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,500);ctx.stroke();}for(let y=0;y<500;y+=25){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(900,y);ctx.stroke();}
      for(const [x1,y1,x2,y2] of walls){const n=Math.ceil(Math.hypot(x2-x1,y2-y1)/6);for(let i=0;i<=n;i++){const x=x1+(x2-x1)*i/n,y=y1+(y2-y1)*i/n;if(Math.hypot(x-p.x,y-p.y)<210)discovered.set(x.toFixed(1)+","+y.toFixed(1),{x,y});}}
      ctx.fillStyle="#47b4c8";ctx.globalAlpha=.13;for(const q of discovered.values())ctx.fillRect(q.x-9,q.y-9,18,18);ctx.globalAlpha=1;
      ctx.fillStyle="#85e5e9";for(const q of discovered.values())ctx.fillRect(q.x-1.1,q.y-1.1,2.2,2.2);
      ctx.beginPath();ctx.strokeStyle="#2ea5b6";ctx.lineWidth=2;ctx.setLineDash([5,6]);ctx.moveTo(route[0].x,route[0].y);for(let i=0;i<Math.floor(Math.min(.9999,t/.82)*(route.length-1))+1;i++)ctx.lineTo(route[i].x,route[i].y);ctx.lineTo(p.x,p.y);ctx.stroke();ctx.setLineDash([]);
      const angle=Math.atan2(p.y-lastPoint.y,p.x-lastPoint.x);const heading=Number.isFinite(angle)?angle:0;
      const scan=ctx.createRadialGradient(p.x,p.y,5,p.x,p.y,210);scan.addColorStop(0,"#49dbe655");scan.addColorStop(1,"#49dbe600");ctx.fillStyle=scan;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.arc(p.x,p.y,210,heading-1.2,heading+1.2);ctx.closePath();ctx.fill();
      ctx.strokeStyle="#60d9e755";ctx.lineWidth=.7;for(let i=0;i<15;i++){const a=heading-1.2+i*2.4/14;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x+210*Math.cos(a),p.y+210*Math.sin(a));ctx.stroke();}
      ctx.strokeStyle="#55dce8";ctx.beginPath();ctx.arc(p.x,p.y,18+(elapsed%1000)/100,0,Math.PI*2);ctx.stroke();
      ctx.save();ctx.translate(p.x,p.y);ctx.rotate(heading);ctx.fillStyle="#a5dce3";ctx.beginPath();ctx.roundRect(-20,-14,40,28,8);ctx.fill();ctx.fillStyle="#142e42";ctx.fillRect(-18,-19,12,7);ctx.fillRect(6,-19,12,7);ctx.fillRect(-18,12,12,7);ctx.fillRect(6,12,12,7);ctx.fillStyle="#142e42";ctx.beginPath();ctx.arc(0,0,8,0,Math.PI*2);ctx.fill();ctx.fillStyle="#73eff4";ctx.beginPath();ctx.arc(0,0,4,0,Math.PI*2);ctx.fill();ctx.restore();lastPoint=p;
      if(t<1)id=requestAnimationFrame(draw);else {setActive(false);setGuide(true);}
    };
    id=requestAnimationFrame(draw);return()=>cancelAnimationFrame(id);
  },[active,run]);
  useEffect(()=>{if(!active&&shouldFocus.current){replay.current?.focus();shouldFocus.current=false;}},[active]);
  function finish(){shouldFocus.current=true;setActive(false);setGuide(true);}
  function restart(){setStage(0);setRun(n=>n+1);setActive(true);setGuide(false);requestAnimationFrame(()=>skip.current?.focus());}
  const phases=["Robot online","Scanning the environment","Building a spatial map","Map complete · opening portfolio"];
  const messages=[
    {title:"Meet Panagiota",body:"Panagiota is an Electrical & Computer Engineer. She completed her five-year Integrated MEng at Democritus University of Thrace in 2026."},
    {title:"What she does",body:"Her background combines artificial intelligence, machine learning, computer vision and hands-on robotic perception."},
    {title:"What she is looking for",body:"Panagiota is seeking PhD opportunities, research positions and AI engineering roles in artificial intelligence, machine learning and computer vision. Get in touch through the Contact page."},
    {title:"Beyond engineering",body:"She founded EYLO AI, writes fiction and creates music. Explore the Creative page to discover her work."},
  ];
  return <>
    {active&&<div className="pg-intro-overlay" role="dialog" aria-label="Portfolio introduction" aria-modal="false">
      <div className="pg-intro-top"><span>PG / PORTFOLIO</span><button ref={skip} onClick={finish} type="button">Skip intro ↗</button></div>
      <div className="pg-intro-scene"><canvas ref={canvas} width={900} height={500} aria-hidden="true"/><div className="pg-intro-scan-label"><i/>{phases[stage]}</div>{stage===3&&<div className="pg-intro-reveal"><Rover className="intro-rover"/><strong>Panagiota Grosdouli</strong><span>Electrical &amp; Computer Engineer</span></div>}</div>
      <div className="pg-intro-bottom"><span>Conceptual mapping animation</span><div className="pg-intro-progress"><i key={run}/></div></div>
    </div>}
    <div className="pg-guide" aria-label="Portfolio robot guide">
      {guide&&<div className="pg-guide-panel"><div className="pg-guide-head"><span>PG / ROBOT GUIDE</span><button type="button" onClick={()=>setGuide(false)} aria-label="Close guide">×</button></div><strong>{messages[message].title}</strong><p aria-live="polite">{messages[message].body}</p><div className="pg-guide-actions"><button type="button" onClick={()=>setMessage(n=>(n+1)%messages.length)}>Next ↗</button><button type="button" onClick={restart}>Replay intro</button></div></div>}
      <button ref={replay} className="pg-guide-button" type="button" onClick={()=>setGuide(v=>!v)} aria-expanded={guide} aria-label="Meet the portfolio robot"><Rover className="guide-rover"/><span>Meet me</span></button>
    </div>
  </>;
}
