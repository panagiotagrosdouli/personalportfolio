"use client";
export function WorldLaunch(){return <button id="world-replay" type="button" className="pg-world-launch" onClick={()=>window.dispatchEvent(new Event("pg-replay-intro"))}>Replay the cinematic experience <span aria-hidden="true">↗</span></button>;}
