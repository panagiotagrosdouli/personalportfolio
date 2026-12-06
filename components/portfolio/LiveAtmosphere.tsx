"use client";
import {useEffect,useRef} from "react";
export function LiveAtmosphere(){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const canvas=ref.current,ctx=canvas?.getContext("2d");if(!canvas||!ctx)return;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");let id=0,w=1,h=1,last=0;
  let mouse={x:-1000,y:-1000};let dark=false;
  const resize=()=>{w=innerWidth;h=innerHeight;const d=Math.min(devicePixelRatio,1.5);canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);ctx.setTransform(d,0,0,d,0,0);};resize();
  const move=(e:PointerEvent)=>{mouse={x:e.clientX,y:e.clientY};};const leave=()=>{mouse={x:-1000,y:-1000};};
  const theme=()=>{dark=document.documentElement.dataset.theme==="dark";};theme();const mo=new MutationObserver(theme);mo.observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
  const particles=Array.from({length:44},(_,i)=>({x:((i*137.508)%360)/360,y:((i*73.71)%360)/360,phase:i*.89}));
  const draw=(t:number)=>{id=requestAnimationFrame(draw);if(document.hidden||t-last<40)return;last=t;ctx.clearRect(0,0,w,h);const color=dark?"101,213,225":"25,120,145";const time=reduced.matches?0:t*.00013;
   const pts=particles.map(p=>({x:(p.x+.035*Math.sin(time+p.phase))*w,y:(p.y+.04*Math.cos(time+p.phase))*h}));
   for(let i=0;i<pts.length;i++){const a=pts[i];ctx.fillStyle="rgba("+color+",.24)";ctx.fillRect(a.x,a.y,1.8,1.8);for(let j=i+1;j<pts.length;j++){const b=pts[j],d=Math.hypot(a.x-b.x,a.y-b.y);if(d<115){ctx.strokeStyle="rgba("+color+","+(.10*(1-d/115))+")";ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}}if(!reduced.matches&&Math.hypot(a.x-mouse.x,a.y-mouse.y)<140){ctx.strokeStyle="rgba("+color+",.13)";ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(mouse.x,mouse.y);ctx.stroke();}}
  };id=requestAnimationFrame(draw);window.addEventListener("resize",resize);window.addEventListener("pointermove",move,{passive:true});window.addEventListener("pointerout",leave);return()=>{cancelAnimationFrame(id);mo.disconnect();window.removeEventListener("resize",resize);window.removeEventListener("pointermove",move);window.removeEventListener("pointerout",leave);};
 },[]);
 return <canvas ref={ref} className="pg-live-atmosphere" aria-hidden="true"/>;
}
