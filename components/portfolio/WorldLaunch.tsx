"use client";
export function WorldLaunch(){return <button type="button" className="pg-world-launch" onClick={()=>window.dispatchEvent(new Event("pg-launch-world"))}><span aria-hidden="true" className="pg-world-launch-orb"/> Explore robotics simulation <span aria-hidden="true">↗</span></button>;}
