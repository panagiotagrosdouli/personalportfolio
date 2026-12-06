"use client";
import { useEffect, useRef, useState } from "react";
import { scan, integrate, match, canMove, route, W, H, CELL, NX, NY, type Pose } from "@/lib/portfolioSlam";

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
  const [manual,setManual]=useState(false);
  const [stats,setStats]=useState({scans:0,cells:0});
  const keys=useRef(new Set<string>());
  const manualRef=useRef(false);
  const replay=useRef<HTMLButtonElement>(null);
  const skip=useRef<HTMLButtonElement>(null);
  const shouldFocus=useRef(false);
  useEffect(()=>{
    try {if(!sessionStorage.getItem("pg-intro-seen")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){setActive(true);sessionStorage.setItem("pg-intro-seen","1");}}catch{}
  },[]);
  useEffect(()=>{
    if(!active)return;
    const c=canvas.current,ctx=c?.getContext("2d");if(!c||!ctx)return;
    const map=new Float32Array(NX*NY);let truth:Pose={x:100,y:380,a:-1.2},estimate={...truth},odom={...truth};
    let waypoint=1,frames=0,id=0,start=0,last=0,scanAt=0,doneAt=0;
    let beams=scan(truth);const trail:Pose[]=[{...estimate}];let scans=0;
    integrate(map,estimate,beams);
    const down=(e:KeyboardEvent)=>{if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","w","a","s","d"].includes(e.key)){e.preventDefault();manualRef.current=true;setManual(true);keys.current.add(e.key);}};
    const up=(e:KeyboardEvent)=>keys.current.delete(e.key);
    window.addEventListener("keydown",down);window.addEventListener("keyup",up);
    const draw=(now:number)=>{
      if(!start)start=now;const dt=Math.min(.05,(now-(last||now))/1000);last=now;
      let speed=0,turn=0;
      if(manualRef.current){speed=(keys.current.has("ArrowUp")||keys.current.has("w")?105:0)-(keys.current.has("ArrowDown")||keys.current.has("s")?75:0);turn=(keys.current.has("ArrowRight")||keys.current.has("d")?2.3:0)-(keys.current.has("ArrowLeft")||keys.current.has("a")?2.3:0);}
      else if(waypoint<route.length){const goal=route[waypoint],dist=Math.hypot(goal.x-truth.x,goal.y-truth.y);if(dist<12)waypoint++;else{const target=Math.atan2(goal.y-truth.y,goal.x-truth.x);const err=Math.atan2(Math.sin(target-truth.a),Math.cos(target-truth.a));turn=Math.max(-4,Math.min(4,err*7));speed=Math.abs(err)<.45?165:0;}}
      const a=truth.a+turn*dt;const next={x:truth.x+Math.cos(a)*speed*dt,y:truth.y+Math.sin(a)*speed*dt,a};const moved=canMove(next);truth=moved?next:{...truth,a};
      const delta=moved?speed*dt:0;odom={x:odom.x+Math.cos(odom.a+turn*dt)*delta*1.012,y:odom.y+Math.sin(odom.a+turn*dt)*delta*1.012,a:odom.a+turn*dt*1.018};
      if(now-scanAt>125){scanAt=now;beams=scan(truth);estimate=match(map,odom,beams);odom={...estimate};integrate(map,estimate,beams);trail.push({...estimate});if(trail.length>180)trail.shift();scans++;setStats({scans,cells:map.reduce((n,v)=>n+(Math.abs(v)>.2?1:0),0)});}
      if(waypoint>=route.length&&!manualRef.current&&!doneAt){doneAt=now;setStage(3);}else if(!doneAt&&frames++%60===0)setStage(scans<8?1:2);
      ctx.fillStyle="#091a2b";ctx.fillRect(0,0,W,H);
      for(let y=0;y<NY;y++)for(let x=0;x<NX;x++){const v=map[y*NX+x];if(Math.abs(v)<.2)continue;ctx.fillStyle=v>0?"rgba(111,225,230,"+Math.min(.94,.22+v*.19)+")":"rgba(42,112,137,"+Math.min(.38,-v*.085)+")";ctx.fillRect(x*CELL+1,y*CELL+1,CELL-2,CELL-2);}
      ctx.strokeStyle="#4bc7d7";ctx.lineWidth=2;ctx.beginPath();trail.forEach((q,i)=>i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y));ctx.stroke();
      for(let i=0;i<beams.length;i+=2){const b=beams[i],a=estimate.a+b.a,x=estimate.x+b.r*Math.cos(a),y=estimate.y+b.r*Math.sin(a);ctx.strokeStyle="#79d9e524";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(estimate.x,estimate.y);ctx.lineTo(x,y);ctx.stroke();if(b.hit){ctx.fillStyle="#b6ffff";ctx.fillRect(x-1,y-1,2,2);}}
      ctx.save();ctx.translate(estimate.x,estimate.y);ctx.rotate(estimate.a);ctx.fillStyle="#92c8d3";ctx.beginPath();ctx.roundRect(-20,-14,40,28,7);ctx.fill();ctx.fillStyle="#17384b";for(const x of [-18,6])for(const y of [-19,12])ctx.fillRect(x,y,12,7);ctx.fillStyle="#102d3e";ctx.beginPath();ctx.arc(0,0,8,0,Math.PI*2);ctx.fill();ctx.fillStyle="#7af6f3";ctx.beginPath();ctx.arc(0,0,4,0,Math.PI*2);ctx.fill();ctx.fillRect(14,-7,4,14);ctx.restore();
      // A forward range-image panel, computed from the same lidar measurements (not a camera).
      ctx.fillStyle="#071421ed";ctx.fillRect(690,350,195,135);ctx.strokeStyle="#366074";ctx.strokeRect(690,350,195,135);ctx.font="10px monospace";ctx.fillStyle="#a9d8e2";ctx.fillText("FORWARD DEPTH / LiDAR",702,368);
      for(let i=-15;i<=15;i++){const b=beams[(i+90)%90],h=Math.min(94,4500/Math.max(20,b.r));ctx.fillStyle="hsl(190 65% "+Math.max(17,70-b.r*.19)+"%)";ctx.fillRect(702+(i+15)*5.5,425-h/2,5,h);}
      if(doneAt&&now-doneAt>1100){setActive(false);setGuide(true);return;}id=requestAnimationFrame(draw);
    };
    id=requestAnimationFrame(draw);return()=>{cancelAnimationFrame(id);window.removeEventListener("keydown",down);window.removeEventListener("keyup",up);keys.current.clear();};
  },[active,run]);
  useEffect(()=>{if(!active&&shouldFocus.current){replay.current?.focus();shouldFocus.current=false;}},[active]);
  function finish(){shouldFocus.current=true;setActive(false);setGuide(true);}
  function restart(){manualRef.current=false;setManual(false);setStats({scans:0,cells:0});setStage(0);setRun(n=>n+1);setActive(true);setGuide(false);requestAnimationFrame(()=>skip.current?.focus());}
  const phases=["Robot online","Ray-cast LiDAR / odometry","Online occupancy mapping / scan matching","Opening portfolio"];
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
      <div className="pg-intro-bottom"><span>SIMULATED 2D SLAM · {stats.scans} scans · {stats.cells} observed cells</span><button type="button" onClick={()=>{manualRef.current=!manualRef.current;setManual(manualRef.current);keys.current.clear();}}>{manual?"Autopilot":"Drive robot"}</button></div><div className="pg-drive-controls"><span>{manual?"Manual mode":"Autonomous demo"} · WASD / arrows</span>{[["ArrowLeft","←"],["ArrowUp","↑"],["ArrowDown","↓"],["ArrowRight","→"]].map(([key,label])=><button key={key} type="button" aria-label={"Drive "+key} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);manualRef.current=true;setManual(true);keys.current.add(key);}} onPointerUp={()=>keys.current.delete(key)} onPointerCancel={()=>keys.current.delete(key)}>{label}</button>)}</div>
    </div>}
    <div className="pg-guide" aria-label="Portfolio robot guide">
      {guide&&<div className="pg-guide-panel"><div className="pg-guide-head"><span>PG / ROBOT GUIDE</span><button type="button" onClick={()=>setGuide(false)} aria-label="Close guide">×</button></div><strong>{messages[message].title}</strong><p aria-live="polite">{messages[message].body}</p><div className="pg-guide-actions"><button type="button" onClick={()=>setMessage(n=>(n+1)%messages.length)}>Next ↗</button><button type="button" onClick={restart}>Replay intro</button></div></div>}
      <button ref={replay} className="pg-guide-button" type="button" onClick={()=>setGuide(v=>!v)} aria-expanded={guide} aria-label="Meet the portfolio robot"><Rover className="guide-rover"/><span>Meet me</span></button>
    </div>
  </>;
}
