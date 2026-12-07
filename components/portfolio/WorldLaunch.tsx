"use client";
import dynamic from "next/dynamic";
import { useState } from "react";

const RobotIntro = dynamic(() => import("./RobotIntro").then((module) => module.RobotIntro), {
  ssr: false,
  loading: () => <p className="world-loading" role="status">Preparing the robotics experience…</p>,
});

export function WorldLaunch() {
  const [started, setStarted] = useState(false);
  return <>
    {!started && <button type="button" className="pg-world-launch" onClick={() => setStarted(true)}><span aria-hidden="true" className="pg-world-launch-orb"/> Explore my robotics world <span aria-hidden="true">↗</span></button>}
    {started && <RobotIntro autoStart onExit={() => setStarted(false)} />}
  </>;
}
