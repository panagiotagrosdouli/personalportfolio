"use client";
import { useEffect, useRef, useState } from "react";
import { scan, integrate, match, canMove, route, cameraFrame, W, H, CELL, NX, NY, type Pose } from "@/lib/portfolioSlam";
import { CampusFlight } from "./CampusFlight";

export function RobotIntro(){
  const canvas=useRef<HTMLCanvasElement>(null);
  const [active,setActive]=useState(false);
  const [flight,setFlight]=useState(false);
  const [ambient,setAmbient]=useState(false);
  const [run,setRun]=useState(0);
  const [stage,setStage]=useState(0);
  const [guide,setGuide]=useState(false);
  const [message,setMessage]=useState(0);
  const [voice,setVoice]=useState(false);
  const [manual,setManual]=useState(false);
  const [engineering,setEngineering]=useState(false);
  const engineeringRef=useRef(false);
  useEffect(()=>{engineeringRef.current=engineering;},[engineering]);
  const doneAtRef=useRef(0);
  const [stats,setStats]=useState({scans:0,cells:0,error:0,drift:0,edges:0});
  const keys=useRef(new Set<string>());
  const manualRef=useRef(false);
  const replay=useRef<HTMLButtonElement>(null);
  const skip=useRef<HTMLButtonElement>(null);
  const shouldFocus=useRef(false);
  useEffect(()=>{
    let timer=0;
    const markIntroductionSeen=()=>{
      try{sessionStorage.setItem("pg-cinematic-intro-v1","done");}catch{ /* Intro state remains in memory when storage is disabled. */ }
    };
    const beginIntroduction=()=>{
      setAmbient(true);
      if(window.matchMedia("(prefers-reduced-motion: reduce)").matches){setGuide(true);markIntroductionSeen();}
      else setFlight(true);
    };
    try{
      if(sessionStorage.getItem("pg-cinematic-intro-v1")==="done"){timer=window.setTimeout(()=>setAmbient(true),0);return()=>window.clearTimeout(timer);}
      timer=window.setTimeout(beginIntroduction,0);
    }catch{timer=window.setTimeout(beginIntroduction,0);}
    return()=>window.clearTimeout(timer);
  },[]);
  useEffect(()=>{
    if(!active)return;
    const c=canvas.current,ctx=c?.getContext("2d");if(!c||!ctx)return;
    const map=new Float32Array(NX*NY);let truth:Pose={x:100,y:380,a:-1.2},estimate={...truth},odom={...truth},raw={...truth};
    const pressed=keys.current;const camera=document.createElement("canvas");camera.width=160;camera.height=80;const camCtx=camera.getContext("2d");const edgeCanvas=document.createElement("canvas");edgeCanvas.width=160;edgeCanvas.height=80;const edgeCtx=edgeCanvas.getContext("2d");let edgeCount=0;
    let waypoint=1,frames=0,id=0,start=0,last=0,scanAt=0;
    let beams=scan(truth);const trail:Pose[]=[{...estimate}];let scans=0;
    integrate(map,estimate,beams);
    const down=(e:KeyboardEvent)=>{if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","w","a","s","d"].includes(e.key)){e.preventDefault();manualRef.current=true;setManual(true);keys.current.add(e.key);}};
    const up=(e:KeyboardEvent)=>keys.current.delete(e.key);
    const blur=()=>pressed.clear();window.addEventListener("blur",blur);
    window.addEventListener("keydown",down);window.addEventListener("keyup",up);
    const draw=(now:number)=>{
      if(!start)start=now;const dt=Math.min(.05,(now-(last||now))/1000);last=now;
      let speed=0,turn=0;
      if(manualRef.current){speed=(keys.current.has("ArrowUp")||keys.current.has("w")?105:0)-(keys.current.has("ArrowDown")||keys.current.has("s")?75:0);turn=(keys.current.has("ArrowRight")||keys.current.has("d")?2.3:0)-(keys.current.has("ArrowLeft")||keys.current.has("a")?2.3:0);}
      else if(waypoint<route.length){const goal=route[waypoint],dist=Math.hypot(goal.x-truth.x,goal.y-truth.y);if(dist<12)waypoint++;else{const target=Math.atan2(goal.y-truth.y,goal.x-truth.x);const err=Math.atan2(Math.sin(target-truth.a),Math.cos(target-truth.a));turn=Math.max(-4,Math.min(4,err*7));speed=Math.abs(err)<.45?165:0;}}
      const a=truth.a+turn*dt;const next={x:truth.x+Math.cos(a)*speed*dt,y:truth.y+Math.sin(a)*speed*dt,a};const moved=canMove(next);truth=moved?next:{...truth,a};
      const delta=moved?speed*dt:0;raw={x:raw.x+Math.cos(raw.a+turn*dt)*delta*1.045,y:raw.y+Math.sin(raw.a+turn*dt)*delta*1.045,a:raw.a+turn*dt*1.06};odom={x:odom.x+Math.cos(odom.a+turn*dt)*delta*1.012,y:odom.y+Math.sin(odom.a+turn*dt)*delta*1.012,a:odom.a+turn*dt*1.018};
      if(now-scanAt>125){scanAt=now;beams=scan(truth);estimate=match(map,odom,beams);odom={...estimate};integrate(map,estimate,beams);window.dispatchEvent(new CustomEvent("pg-slam-pose",{detail:estimate}));trail.push({...estimate});if(trail.length>180)trail.shift();scans++;const frame=cameraFrame(truth);edgeCount=frame.features;if(camCtx){const img=camCtx.createImageData(frame.width,frame.height);img.data.set(frame.rgb);camCtx.putImageData(img,0,0);}if(edgeCtx){const img=edgeCtx.createImageData(frame.width,frame.height);img.data.set(frame.edges);edgeCtx.putImageData(img,0,0);}setStats({scans,cells:map.reduce((n,v)=>n+(Math.abs(v)>.2?1:0),0),error:Math.hypot(estimate.x-truth.x,estimate.y-truth.y),drift:Math.hypot(raw.x-truth.x,raw.y-truth.y),edges:edgeCount});}
      if((waypoint>=route.length||now-start>10000)&&!manualRef.current&&!doneAtRef.current){doneAtRef.current=now;setStage(3);}else if(!doneAtRef.current&&frames++%60===0)setStage(scans<8?1:2);
      ctx.fillStyle="#091a2b";ctx.fillRect(0,0,W,H);
      for(let y=0;y<NY;y++)for(let x=0;x<NX;x++){const v=map[y*NX+x];if(Math.abs(v)<.2)continue;ctx.fillStyle=v>0?"rgba(111,225,230,"+Math.min(.94,.22+v*.19)+")":"rgba(42,112,137,"+Math.min(.38,-v*.085)+")";ctx.fillRect(x*CELL+1,y*CELL+1,CELL-2,CELL-2);}
      ctx.strokeStyle="#4bc7d7";ctx.lineWidth=2;ctx.beginPath();trail.forEach((q,i)=>i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y));ctx.stroke();
      for(let i=0;i<beams.length;i+=2){const b=beams[i],a=estimate.a+b.a,x=estimate.x+b.r*Math.cos(a),y=estimate.y+b.r*Math.sin(a);ctx.strokeStyle="#79d9e524";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(estimate.x,estimate.y);ctx.lineTo(x,y);ctx.stroke();if(b.hit){ctx.fillStyle="#b6ffff";ctx.fillRect(x-1,y-1,2,2);}}
      ctx.save();ctx.translate(estimate.x,estimate.y);ctx.rotate(estimate.a);ctx.strokeStyle="#c8eeec";ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,8,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(17,0);ctx.lineTo(11,-5);ctx.moveTo(17,0);ctx.lineTo(11,5);ctx.stroke();ctx.restore();
      if(engineeringRef.current){ctx.fillStyle="#071421f2";ctx.fillRect(585,338,303,150);ctx.strokeStyle="#366074";ctx.strokeRect(585,338,303,150);ctx.font="10px monospace";ctx.fillStyle="#a9d8e2";ctx.fillText("SYNTHETIC CAMERA",595,354);ctx.fillText("SOBEL / EDGES",744,354);ctx.drawImage(camera,595,363,140,80);ctx.drawImage(edgeCanvas,744,363,134,80);ctx.fillText("Pixel processing · "+edgeCount+" edge pixels",595,463);}
      ctx.strokeStyle="#f3b77b";ctx.setLineDash([4,4]);ctx.beginPath();ctx.moveTo(truth.x,truth.y);ctx.lineTo(raw.x,raw.y);ctx.stroke();ctx.setLineDash([]);ctx.strokeRect(raw.x-5,raw.y-5,10,10);
      ctx.strokeStyle="#e5eef5";ctx.beginPath();ctx.arc(truth.x,truth.y,7,0,Math.PI*2);ctx.stroke();
      if(doneAtRef.current&&now-doneAtRef.current>3000&&!manualRef.current){try{sessionStorage.setItem("pg-cinematic-intro-v1","done");}catch{/* Keep the completed state in memory. */}setActive(false);setGuide(true);return;}id=requestAnimationFrame(draw);
    };
    id=requestAnimationFrame(draw);return()=>{cancelAnimationFrame(id);window.removeEventListener("keydown",down);window.removeEventListener("keyup",up);window.removeEventListener("blur",blur);pressed.clear();};
  },[active,run]);
  useEffect(()=>{if(!active&&shouldFocus.current){replay.current?.focus();shouldFocus.current=false;}},[active]);
  useEffect(()=>{window.dispatchEvent(new CustomEvent("pg-slam-state",{detail:{active}}));return()=>{window.dispatchEvent(new CustomEvent("pg-slam-state",{detail:{active:false}}));};},[active]);
  useEffect(()=>{window.dispatchEvent(new CustomEvent("pg-intro-stage",{detail:{stage}}));},[stage]);
  function finish(){try{sessionStorage.setItem("pg-cinematic-intro-v1","done");}catch{/* Keep the completed state in memory. */}shouldFocus.current=true;setActive(false);setGuide(true);}
  function speak(){if(!("speechSynthesis" in window))return;window.speechSynthesis.cancel();if(voice){setVoice(false);return;}const utterance=new SpeechSynthesisUtterance(messages[message].body);utterance.lang="en-US";utterance.rate=.92;utterance.onend=()=>setVoice(false);utterance.onerror=()=>setVoice(false);setVoice(true);window.speechSynthesis.speak(utterance);}
  useEffect(()=>()=>{if("speechSynthesis" in window)window.speechSynthesis.cancel();},[]);
  useEffect(()=>{const launch=()=>{manualRef.current=false;doneAtRef.current=0;setManual(false);setActive(false);setStage(0);setStats({scans:0,cells:0,error:0,drift:0,edges:0});const reduce=window.matchMedia("(prefers-reduced-motion: reduce)").matches;setGuide(reduce);setFlight(!reduce);if(reduce)setAmbient(true);};window.addEventListener("pg-launch-world",launch);window.addEventListener("pg-replay-intro",launch);return()=>{window.removeEventListener("pg-launch-world",launch);window.removeEventListener("pg-replay-intro",launch);};},[]);
  function restart(){manualRef.current=false;doneAtRef.current=0;setManual(false);setStats({scans:0,cells:0,error:0,drift:0,edges:0});setStage(0);setRun(n=>n+1);setActive(true);setGuide(false);requestAnimationFrame(()=>skip.current?.focus());}
  const phases=["03 / UNDERSTAND · simulated indoor research route","03 / UNDERSTAND · geometric LiDAR and noisy odometry","03 / UNDERSTAND · occupancy mapping and scan matching","04 / MEET PANAGIOTA"];
  const messages=[
    {title:"Meet Panagiota",body:"Meet Panagiota Grosdouli, an Electrical and Computer Engineer passionate about robotics, artificial intelligence, machine learning and computer vision. Welcome to her world."},
    {title:"What she does",body:"Her background combines artificial intelligence, machine learning, computer vision and hands-on robotic perception."},
    {title:"What she is looking for",body:"Panagiota is seeking PhD opportunities, research positions and AI engineering roles in artificial intelligence, machine learning and computer vision. Get in touch through the Contact page."},
    {title:"Explore the work",body:"Continue below to see her completed diploma thesis, professional experience and computational robotics demonstrations."},
  ];
  return <>
    <CampusFlight enabled={flight||ambient} intro={flight} onComplete={()=>{setFlight(false);setAmbient(true);setStage(0);setRun(n=>n+1);setActive(true);}} onSkip={()=>{try{sessionStorage.setItem("pg-cinematic-intro-v1","done");}catch{/* Keep the completed state in memory. */}setFlight(false);setAmbient(true);setActive(false);setGuide(false);requestAnimationFrame(()=>replay.current?.focus());}}/>
    {active&&<div className="pg-intro-overlay" data-stage={stage} role="dialog" aria-labelledby="beyond-map-title" aria-modal="false">
      <div className="pg-intro-top"><h2 id="beyond-map-title">Beyond the Map</h2><button ref={skip} onClick={finish} type="button">Open portfolio ↗</button></div>
      <div className="pg-intro-scene"><div className="pg-live-map"><canvas ref={canvas} width={900} height={500} aria-hidden="true"/></div><div className="pg-intro-scan-label"><i/>{phases[stage]}</div>{stage===3&&<div className="pg-intro-reveal"><strong>Panagiota Grosdouli</strong><span>Electrical &amp; Computer Engineer</span><p className="pg-narration-caption" aria-live="polite">Meet Panagiota Grosdouli, an Electrical and Computer Engineer passionate about robotics, artificial intelligence, machine learning and computer vision. Welcome to her world.</p><p>Integrated MEng · Democritus University of Thrace · 2026</p></div>}</div>
      <div className="pg-intro-bottom"><span>SYNTHETIC 2D SLAM · {stats.scans} scans · {stats.cells} observed cells</span><div><button type="button" onClick={()=>setEngineering(v=>!v)} aria-expanded={engineering}>{engineering?"Hide engineering details":"Engineering details"}</button><button type="button" onClick={()=>{const next=!manualRef.current;manualRef.current=next;if(next)doneAtRef.current=0;setManual(next);keys.current.clear();}}>{manual?"Autonomous demo":"Drive simulation"}</button></div></div>{engineering&&<><div className="pg-telemetry" aria-label="Live simulation diagnostics"><div><span>MAP OBSERVED</span><strong>{(stats.cells/(NX*NY)*100).toFixed(1)}%</strong></div><div><span>SLAM POSITION ERROR</span><strong>{stats.error.toFixed(1)} u</strong></div><div><span>ODOMETRY BASELINE ERROR</span><strong>{stats.drift.toFixed(1)} u</strong></div><div><span>SOBEL EDGE PIXELS</span><strong>{stats.edges}</strong></div></div><p className="pg-sim-legend">Map and pose marker: SLAM estimate · white outline: simulated ground truth · amber: biased odometry baseline. Units are simulator units; camera imagery is synthetic. The 3D TurtleBot model follows the live estimated pose.</p></> }<div className="pg-drive-controls"><span>{manual?"Manual mode":"Autonomous demo"} · WASD / arrows</span>{[["ArrowLeft","←"],["ArrowUp","↑"],["ArrowDown","↓"],["ArrowRight","→"]].map(([key,label])=><button key={key} type="button" aria-label={"Drive simulation "+key} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);manualRef.current=true;doneAtRef.current=0;setManual(true);keys.current.add(key);}} onPointerUp={()=>keys.current.delete(key)} onPointerCancel={()=>keys.current.delete(key)}>{label}</button>)}</div>
    </div>}
    <div className="pg-guide" aria-label="Portfolio profile guide">
      {guide&&<div className="pg-guide-panel"><div className="pg-guide-head"><span>PG / PROFILE GUIDE</span><button type="button" onClick={()=>{if("speechSynthesis" in window)window.speechSynthesis.cancel();setVoice(false);setGuide(false);}} aria-label="Close guide">×</button></div><strong>{messages[message].title}</strong><p aria-live="polite">{messages[message].body}</p><div className="pg-guide-actions"><button type="button" onClick={()=>setMessage(n=>(n+1)%messages.length)}>Next ↗</button><button type="button" onClick={speak}>{voice?"Stop voice":"Listen"}</button><button type="button" onClick={restart}>SLAM demo</button></div></div>}
      <button type="button" className="pg-world-replay" onClick={()=>window.dispatchEvent(new Event("pg-replay-intro"))}>Replay introduction ↗</button>
      <button ref={replay} className="pg-guide-button" type="button" onClick={()=>{if(guide&&"speechSynthesis" in window){window.speechSynthesis.cancel();setVoice(false);}setGuide(v=>!v);}} aria-expanded={guide} aria-label="Open portfolio profile guide"><span className="pg-guide-mark" aria-hidden="true">PG</span><span>Meet me</span></button>
    </div>
  </>;
}
