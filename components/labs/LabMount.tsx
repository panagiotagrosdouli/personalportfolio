"use client";
import {useEffect,useRef,useState} from "react";
type Kind="sandbox"|"slam"|"vision";
export function LabMount({kind}:{kind:Kind}){
 const ref=useRef<HTMLDivElement>(null);const [error,setError]=useState("");
 useEffect(()=>{let alive=true;let cleanup:void|(()=>void);const node=ref.current;
 async function boot(){try{const mod=kind==="sandbox"?await import("./labs.js"):kind==="slam"?await import("./slamDemo.js"):await import("./neuralVision.js");if(!alive)return;cleanup=mod.mount();}catch(e){if(alive)setError(e instanceof Error?e.message:"Unable to initialize lab");}}
 void boot();return()=>{alive=false;if(typeof cleanup==="function")cleanup();if(node)node.replaceChildren();};
 },[kind]);
 return <><div ref={ref} id={kind==="sandbox"?"scientific-labs":kind==="slam"?"slam-research":"neural-vision"} className="pg-lab-panel"/>{error&&<p role="alert">{error}</p>}</>
}
