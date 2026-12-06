"use client";
export function WorldLaunch(){return <button type="button" className="pg-world-launch" onClick={()=>window.dispatchEvent(new Event("pg-launch-world"))}><span aria-hidden="true" className="pg-world-launch-orb"/> Beyond the Map <span aria-hidden="true">↗</span></button>;}
