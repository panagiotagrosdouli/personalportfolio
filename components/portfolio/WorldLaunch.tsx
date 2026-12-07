"use client";
export function WorldLaunch(){return <button id="world-replay" type="button" className="pg-world-launch" onClick={()=>window.dispatchEvent(new Event("pg-replay-intro"))}>Launch interactive robotics lab <span aria-hidden="true">↗</span></button>;}
