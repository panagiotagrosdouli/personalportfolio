"use client";
import { useEffect, useRef, useState } from "react";
import { RobotWorld, HumanoidGuide, type WorldState } from "./RobotWorld";
import { CampusFlight } from "./CampusFlight";
import { scan, integrate, match, canMove, route, cameraFrame, W, H, CELL, NX, NY, type Pose } from "@/lib/portfolioSlam";

export function RobotIntro(){
  const canvas=useRef<HTMLCanvasElement>(null);
  const world=useRef<WorldState>({pose:{x:100,y:380,a:-1.2},beams:[],finished:false});
  const [active,setActive]=useState(false);
  const [flight,setFlight]=useState(false);
  const [run,setRun]=useState(0);
  const [stage,setStage]=useState(0);
  const [guide,setGuide]=useState(false);
  const [message,setMessage]=useState(0);
  const [voice,setVoice]=useState(false);
  const [manual,setManual]=useState(false);
  const [stats,setStats]=useState({scans:0,cells:0,error:0,drift:0,edges:0});
  const keys=useRef(new Set<string>());
  const manualRef=useRef(false);
  const replay=useRef<HTMLButtonElement>(null);
  const skip=useRef<HTMLButtonElement>(null);
  const shouldFocus=useRef(false);
  useEffect(()=>{
    const id=requestAnimationFrame(()=>{try {if(!sessionStorage.getItem("pg-beyond-map-v2-seen")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){setFlight(true);sessionStorage.setItem("pg-intro-seen","1");}}catch{}});return()=>cancelAnimationFrame(id);
  },[]);
  useEffect(()=>{
    if(!active)return;
    const c=canvas.current,ctx=c?.getContext("2d");if(!c||!ctx)return;
    const map=new Float32Array(NX*NY);let truth:Pose={x:100,y:380,a:-1.2},estimate={...truth},odom={...truth},raw={...truth};
    const pressed=keys.current;const camera=document.createElement("canvas");camera.width=160;camera.height=80;const camCtx=camera.getContext("2d");const edgeCanvas=document.createElement("canvas");edgeCanvas.width=160;edgeCanvas.height=80;const edgeCtx=edgeCanvas.getContext("2d");let edgeCount=0;
    let waypoint=1,frames=0,id=0,start=0,last=0,scanAt=0,doneAt=0;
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
      if(now-scanAt>125){scanAt=now;beams=scan(truth);estimate=match(map,odom,beams);odom={...estimate};integrate(map,estimate,beams);trail.push({...estimate});if(trail.length>180)trail.shift();scans++;const frame=cameraFrame(truth);edgeCount=frame.features;if(camCtx){const img=camCtx.createImageData(frame.width,frame.height);img.data.set(frame.rgb);camCtx.putImageData(img,0,0);}if(edgeCtx){const img=edgeCtx.createImageData(frame.width,frame.height);img.data.set(frame.edges);edgeCtx.putImageData(img,0,0);}setStats({scans,cells:map.reduce((n,v)=>n+(Math.abs(v)>.2?1:0),0),error:Math.hypot(estimate.x-truth.x,estimate.y-truth.y),drift:Math.hypot(raw.x-truth.x,raw.y-truth.y),edges:edgeCount});}
      if((waypoint>=route.length||now-start>16000)&&!manualRef.current&&!doneAt){doneAt=now;setStage(3);}else if(!doneAt&&frames++%60===0)setStage(scans<8?1:2);
      world.current={pose:truth,beams,finished:!!doneAt};
      ctx.fillStyle="#091a2b";ctx.fillRect(0,0,W,H);
      for(let y=0;y<NY;y++)for(let x=0;x<NX;x++){const v=map[y*NX+x];if(Math.abs(v)<.2)continue;ctx.fillStyle=v>0?"rgba(111,225,230,"+Math.min(.94,.22+v*.19)+")":"rgba(42,112,137,"+Math.min(.38,-v*.085)+")";ctx.fillRect(x*CELL+1,y*CELL+1,CELL-2,CELL-2);}
      ctx.strokeStyle="#4bc7d7";ctx.lineWidth=2;ctx.beginPath();trail.forEach((q,i)=>i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y));ctx.stroke();
      for(let i=0;i<beams.length;i+=2){const b=beams[i],a=estimate.a+b.a,x=estimate.x+b.r*Math.cos(a),y=estimate.y+b.r*Math.sin(a);ctx.strokeStyle="#79d9e524";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(estimate.x,estimate.y);ctx.lineTo(x,y);ctx.stroke();if(b.hit){ctx.fillStyle="#b6ffff";ctx.fillRect(x-1,y-1,2,2);}}
      ctx.save();ctx.translate(estimate.x,estimate.y);ctx.rotate(estimate.a);ctx.fillStyle="#92c8d3";ctx.beginPath();ctx.roundRect(-20,-14,40,28,7);ctx.fill();ctx.fillStyle="#17384b";for(const x of [-18,6])for(const y of [-19,12])ctx.fillRect(x,y,12,7);ctx.fillStyle="#102d3e";ctx.beginPath();ctx.arc(0,0,8,0,Math.PI*2);ctx.fill();ctx.fillStyle="#7af6f3";ctx.beginPath();ctx.arc(0,0,4,0,Math.PI*2);ctx.fill();ctx.fillRect(14,-7,4,14);ctx.restore();
      ctx.fillStyle="#071421f2";ctx.fillRect(585,338,303,150);ctx.strokeStyle="#366074";ctx.strokeRect(585,338,303,150);ctx.font="10px monospace";ctx.fillStyle="#a9d8e2";ctx.fillText("SYNTHETIC CAMERA",595,354);ctx.fillText("SOBEL / EDGES",744,354);ctx.drawImage(camera,595,363,140,80);ctx.drawImage(edgeCanvas,744,363,134,80);ctx.fillText("Pixel processing · "+edgeCount+" edge pixels",595,463);
      ctx.strokeStyle="#f3b77b";ctx.setLineDash([4,4]);ctx.beginPath();ctx.moveTo(truth.x,truth.y);ctx.lineTo(raw.x,raw.y);ctx.stroke();ctx.setLineDash([]);ctx.strokeRect(raw.x-5,raw.y-5,10,10);
      ctx.strokeStyle="#e5eef5";ctx.beginPath();ctx.arc(truth.x,truth.y,7,0,Math.PI*2);ctx.stroke();
      if(doneAt&&now-doneAt>1100){setActive(false);setGuide(true);return;}id=requestAnimationFrame(draw);
    };
    id=requestAnimationFrame(draw);return()=>{cancelAnimationFrame(id);window.removeEventListener("keydown",down);window.removeEventListener("keyup",up);window.removeEventListener("blur",blur);pressed.clear();};
  },[active,run]);
  useEffect(()=>{if(!active&&shouldFocus.current){replay.current?.focus();shouldFocus.current=false;}},[active]);
  function finish(){shouldFocus.current=true;setFlight(false);setActive(false);setGuide(true);}
  function speak(){if(!("speechSynthesis" in window))return;window.speechSynthesis.cancel();if(voice){setVoice(false);return;}const utterance=new SpeechSynthesisUtterance(messages[message].body);utterance.lang="en-US";utterance.rate=.92;utterance.onend=()=>setVoice(false);utterance.onerror=()=>setVoice(false);setVoice(true);window.speechSynthesis.speak(utterance);}
  useEffect(()=>()=>{if("speechSynthesis" in window)window.speechSynthesis.cancel();},[]);
  useEffect(()=>{const launch=()=>{manualRef.current=false;setManual(false);setStage(0);setStats({scans:0,cells:0,error:0,drift:0,edges:0});setRun(n=>n+1);setActive(false);setFlight(true);setGuide(false);};window.addEventListener("pg-launch-world",launch);return()=>window.removeEventListener("pg-launch-world",launch);},[]);
  function restart(){manualRef.current=false;setManual(false);setStats({scans:0,cells:0,error:0,drift:0,edges:0});setStage(0);setRun(n=>n+1);setActive(false);setFlight(true);setGuide(false);requestAnimationFrame(()=>skip.current?.focus());}
  const phases=["Robot online","Ray-cast LiDAR / odometry","Online occupancy mapping / scan matching","Opening portfolio"];
  const messages=[
    {title:"Meet Panagiota",body:"Welcome to my world. Meet Panagiota Grosdouli, an Electrical and Computer Engineer who completed her five-year Integrated MEng at Democritus University of Thrace in 2026. Her passion is robotics and intelligent systems."},
    {title:"What she does",body:"Her background combines artificial intelligence, machine learning, computer vision and hands-on robotic perception."},
    {title:"What she is looking for",body:"Panagiota is seeking PhD opportunities, research positions and AI engineering roles in artificial intelligence, machine learning and computer vision. Get in touch through the Contact page."},
    {title:"Beyond engineering",body:"She founded EYLO AI, writes fiction and creates music. Explore the Creative page to discover her work."},
  ];
  return <>
    {flight&&<div className="pg-intro-overlay pg-flight-overlay" role="dialog" aria-label="Campus flight introduction"><div className="pg-intro-top"><span>PG / BEYOND THE MAP</span><button ref={skip} onClick={finish} type="button">Open portfolio ↗</button></div><CampusFlight onComplete={()=>{setFlight(false);setActive(true);}}/><div className="pg-flight-footer"><span>PERCEIVE · UNDERSTAND · NAVIGATE · CREATE</span><button type="button" onClick={()=>{setFlight(false);setActive(true);}}>Continue to robotics lab ↗</button></div></div>}
    {active&&<div className="pg-intro-overlay" role="dialog" aria-label="Portfolio introduction" aria-modal="false">
      <div className="pg-intro-top"><span>PG / IMMERSIVE ENGINEERING LAB</span><button ref={skip} onClick={finish} type="button">Open portfolio ↗</button></div>
      <div className="pg-intro-scene"><RobotWorld state={world}/><div className="pg-live-map"><canvas ref={canvas} width={900} height={500} aria-hidden="true"/></div><div className="pg-intro-scan-label"><i/>{phases[stage]}</div>{stage===3&&<div className="pg-intro-reveal"><HumanoidGuide speaking={true}/><strong>Panagiota Grosdouli</strong><span>Electrical &amp; Computer Engineer</span><p>Engineering intelligence. Exploring the unknown.</p></div>}</div>
      <div className="pg-intro-bottom"><span>SIMULATED 2D SLAM · {stats.scans} scans · {stats.cells} observed cells</span><button type="button" onClick={()=>{manualRef.current=!manualRef.current;setManual(manualRef.current);keys.current.clear();}}>{manual?"Autopilot":"Drive robot"}</button></div><div className="pg-telemetry" aria-label="Live simulation diagnostics"><div><span>MAP OBSERVED</span><strong>{(stats.cells/(NX*NY)*100).toFixed(1)}%</strong></div><div><span>SLAM POSITION ERROR</span><strong>{stats.error.toFixed(1)} u</strong></div><div><span>ODOMETRY BASELINE ERROR</span><strong>{stats.drift.toFixed(1)} u</strong></div><div><span>SOBEL EDGE PIXELS</span><strong>{stats.edges}</strong></div></div><p className="pg-sim-legend">White: simulated ground truth · cyan: estimated path · amber: separate biased odometry baseline. Units are simulator units; camera imagery is synthetic.</p><div className="pg-drive-controls"><span>{manual?"Manual mode":"Autonomous demo"} · WASD / arrows</span>{[["ArrowLeft","←"],["ArrowUp","↑"],["ArrowDown","↓"],["ArrowRight","→"]].map(([key,label])=><button key={key} type="button" aria-label={"Drive "+key} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);manualRef.current=true;setManual(true);keys.current.add(key);}} onPointerUp={()=>keys.current.delete(key)} onPointerCancel={()=>keys.current.delete(key)}>{label}</button>)}</div>
    </div>}
    <div className="pg-guide" aria-label="Portfolio humanoid guide">
      {guide&&<div className="pg-guide-panel"><div className="pg-guide-head"><span>PG / ROBOT GUIDE</span><button type="button" onClick={()=>{if("speechSynthesis" in window)window.speechSynthesis.cancel();setVoice(false);setGuide(false);}} aria-label="Close guide">×</button></div><strong>{messages[message].title}</strong><p aria-live="polite">{messages[message].body}</p><div className="pg-guide-actions"><button type="button" onClick={()=>setMessage(n=>(n+1)%messages.length)}>Next ↗</button><button type="button" onClick={speak}>{voice?"Stop voice":"Listen"}</button><button type="button" onClick={restart}>3D lab</button></div></div>}
      <button type="button" className="pg-world-replay" onClick={restart}>Replay 3D world ↗</button>
      <button ref={replay} className="pg-guide-button" type="button" onClick={()=>{if(guide&&"speechSynthesis" in window){window.speechSynthesis.cancel();setVoice(false);}setGuide(v=>!v);}} aria-expanded={guide} aria-label="Meet the portfolio robot"><HumanoidGuide speaking={voice||guide}/><span>Meet me</span></button>
    </div>
  </>;
}
