"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {retrievePortfolioTopic} from "@/lib/portfolioGuide";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import {createAndroid,animateAndroid} from "@/lib/androidModel";
import {wordJawEnvelope} from "@/lib/speechArticulation";

function disposeScene(scene: THREE.Scene) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  scene.traverse((object) => {
    if (object instanceof THREE.Mesh) {
      geometries.add(object.geometry);
      (Array.isArray(object.material) ? object.material : [object.material]).forEach((material) => materials.add(material));
    }
  });
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach(material=>{for(const value of Object.values(material))if(value instanceof THREE.Texture)textures.add(value);material.dispose();});
  textures.forEach(texture=>texture.dispose());
}

export function PortfolioRobot({initialGuide=false}:{initialGuide?:boolean}) {
  const host = useRef<HTMLDivElement>(null);
  const [unavailable, setUnavailable] = useState(false);
  const waveRequest = useRef(0);
  const speaking = useRef(false);
  const speechWord = useRef({word:"",at:-Infinity});
  const speechSession = useRef(0);
  const guideOpen = useRef(initialGuide);
  const [guide, setGuide] = useState(initialGuide);
  const [message, setMessage] = useState(0);
  const [question,setQuestion]=useState("");
  const [answer,setAnswer]=useState<ReturnType<typeof retrievePortfolioTopic>|undefined>(undefined);
  const [voice, setVoice] = useState(false);
  const guideButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (guide) closeButton.current?.focus({preventScroll:true}); }, [guide]);
  const messages = [
    { title: "Meet Panagiota", body: "Welcome to my world. Meet Panagiota Grosdouli, an Electrical and Computer Engineer who completed her five-year Integrated MEng at Democritus University of Thrace, known as DUTH, a public university in Greece, in 2026. Her passion is robotics and intelligent systems." },
    { title: "From university to industry", body: "Her journey began in Xanthi, where she studied electrical and computer engineering. In 2025, she brought her academic knowledge into industry during a robotics and computer vision internship at OZZIE Robotics. After completing her degree in 2026, she is building her career around intelligent systems, perception and robotics." },
    { title: "Explore her research", body: "Her diploma thesis is titled Trajectory Prediction of Vulnerable Road Users at Smart Intersections for Road Safety and Autonomous Driving Applications." },
    { title: "Connect", body: "Connect with Panagiota about robotics and intelligent systems through the Contact page." },
  ];
  function stopVoice() {
    speechSession.current += 1;
    speaking.current = false;
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setVoice(false);
  }
  function openGuide() {
    waveRequest.current += 1;
    guideOpen.current = true;
    setGuide(true);
  }
  function closeGuide() {
    stopVoice();
    guideOpen.current = false;
    setGuide(false);
    guideButton.current?.focus({preventScroll:true});
  }
  function listen() {
    if (!("speechSynthesis" in window)) return;
    if (voice) { stopVoice(); return; }
    window.speechSynthesis.cancel();
    const messageText=answer?.body??messages[message].body;
    speechWord.current={word:"",at:-Infinity};
    const utterance = new SpeechSynthesisUtterance(messageText);
    utterance.lang = "en-US";
    utterance.rate = 0.92;
    const voices = window.speechSynthesis.getVoices();
    const preferred = voices.find(v => /^en[-_]US/i.test(v.lang) && /natural|premium|enhanced|neural/i.test(v.name)) ?? voices.find(v => /^en[-_]US/i.test(v.lang));
    if (preferred) utterance.voice = preferred;
    const session = ++speechSession.current;
    utterance.onstart = () => { if (session === speechSession.current) speaking.current = true; };
    utterance.onboundary = event => { if (session === speechSession.current&&event.name==="word") speechWord.current={word:messageText.slice(event.charIndex).match(/^\S+/)?.[0]??"",at:performance.now()}; };
    utterance.onend = utterance.onerror = () => { if (session === speechSession.current) { speaking.current = false; setVoice(false); } };
    setVoice(true);
    window.speechSynthesis.speak(utterance);
  }
  useEffect(() => () => { if ("speechSynthesis" in window) window.speechSynthesis.cancel(); }, []);
  useEffect(() => {
    const hide = () => { speechSession.current += 1; speaking.current = false; guideOpen.current = false; if ("speechSynthesis" in window) window.speechSynthesis.cancel(); setVoice(false); setGuide(false); };
    window.addEventListener("pg-launch-world", hide);
    window.addEventListener("pg-replay-intro", hide);
    window.addEventListener("pg-open-slam", hide);
    return () => { window.removeEventListener("pg-launch-world", hide); window.removeEventListener("pg-replay-intro", hide); window.removeEventListener("pg-open-slam",hide); };
  }, []);

  const [renderEnabled,setRenderEnabled]=useState(false);
  useEffect(()=>{
    const element=host.current;if(!element)return;
    let visible=false,frame=0;
    const reconcile=()=>{
      if(frame)return;
      frame=requestAnimationFrame(()=>{
        frame=0;
        const blocked=document.querySelector(".pg-opening-cover,.pg-campus-flight,.pg-intro-overlay,.pg-reduced-summary");
        setRenderEnabled(visible&&!blocked&&document.documentElement.dataset.cinematicIntroReady==="true");
      });
    };
    const observer=new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);reconcile();},{rootMargin:"120px"});
    observer.observe(element);
    const lifecycle=new MutationObserver(reconcile);
    lifecycle.observe(document.body,{childList:true,subtree:true});
    lifecycle.observe(document.documentElement,{attributes:true,attributeFilter:["data-cinematic-intro-ready"]});
    reconcile();
    return()=>{observer.disconnect();lifecycle.disconnect();cancelAnimationFrame(frame);};
  },[]);
  useEffect(() => {
    if(!renderEnabled||unavailable)return;
    const element = host.current;
    if (!element) return;
    let renderer: THREE.WebGLRenderer;
    let fallbackFrame = 0;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      fallbackFrame = window.requestAnimationFrame(() => setUnavailable(true));
      return () => window.cancelAnimationFrame(fallbackFrame);
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 700 ? 1 : 1.4));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = .92;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
    renderer.setClearColor(0x000000, 0);
    element.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const studio = new RoomEnvironment();
    const environment = pmrem.fromScene(studio, 0.06);
    scene.environment = environment.texture;
    scene.environmentIntensity = 1.05;
    studio.dispose();
    pmrem.dispose();
    const camera = new THREE.PerspectiveCamera(33, 1, 0.1, 30);
    camera.position.set(0.27, 1.24, 3.65);
    camera.lookAt(0, .88, 0);
    scene.add(new THREE.HemisphereLight(0xf6f5ee, 0x777777, 0.48));
    const key = new THREE.DirectionalLight(0xfff5e8, 2.35);
    key.position.set(-3.5, 5, 4.5);
    key.castShadow = true;
    key.shadow.mapSize.set(512, 512);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xc8dfff, 1.35);
    rim.position.set(3, 2.4, -3);
    scene.add(rim);
    const fill=new THREE.DirectionalLight(0xc8e0f1,.65);fill.position.set(2,1.3,3);scene.add(fill);

    const robot = createAndroid();
    const head=robot.joints.get("neck_pitch")!.node;
    robot.root.rotation.y=-.20;
    scene.add(robot.root);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.ShadowMaterial({ opacity: 0.24 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0.012;
    floor.receiveShadow = true;
    scene.add(floor);
    key.shadow.camera.left = -1.6;
    key.shadow.camera.right = 1.6;
    key.shadow.camera.top = 2.5;
    key.shadow.camera.bottom = -1.6;
    key.shadow.normalBias = 0.012;
    const resize = () => {
      if (!element.clientWidth || !element.clientHeight) return;
      renderer.setSize(element.clientWidth, element.clientHeight, false);
      camera.aspect = element.clientWidth / element.clientHeight;
      camera.position.z=Math.max(3.65,2.1/Math.max(.4,camera.aspect));
      camera.updateProjectionMatrix();
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(element);
    resize();

    const pointer = { x: 0, y: 0 };
    const projectedHead = new THREE.Vector3();
    let proximity = 0;
    const onTouch = (event: PointerEvent) => { if (event.pointerType === 'touch') onPointerMove(event); };
    const onPointerMove = (event: PointerEvent) => {
      const rect = element.getBoundingClientRect();
      head.getWorldPosition(projectedHead).project(camera);
      const cx = rect.left + (projectedHead.x + 1) * rect.width / 2;
      const cy = rect.top + (1 - projectedHead.y) * rect.height / 2;
      pointer.x = THREE.MathUtils.clamp((event.clientX - cx) / Math.max(100, rect.width * 0.55), -1, 1);
      pointer.y = THREE.MathUtils.clamp((event.clientY - cy) / Math.max(100, rect.height * 0.55), -1, 1);
      proximity = Math.max(0, 1 - Math.hypot(event.clientX - cx, event.clientY - cy) / 180);
    };
    const onPointerLeave = () => { pointer.x = 0; pointer.y = 0; proximity = 0; };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("blur", onPointerLeave);
    element.addEventListener("pointerdown", onTouch);

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let frame = 0;
    let previous=0,elapsed=0,seenWave=waveRequest.current,waveStart=-10,lastShadow=-Infinity;
    let cinematic=false,attentionX=0,attentionY=0;
    const draw=(milliseconds:number)=>{
      frame=0;
      if(!visible||document.hidden||cinematic)return;
      const interval=reducedMotion.matches?200:speaking.current||guideOpen.current||proximity>.15?16:50;
      if(previous&&milliseconds-previous<interval-1){schedule();return;}
      const dt=Math.min(.1,previous?(milliseconds-previous)/1000:1/60);
      previous=milliseconds;elapsed+=dt;
      if(seenWave!==waveRequest.current){seenWave=waveRequest.current;waveStart=elapsed;}
      const motion=!reducedMotion.matches;
      const greeting=motion&&elapsed-waveStart<3.8;
      attentionX=THREE.MathUtils.damp(attentionX,pointer.x,5,dt);
      attentionY=THREE.MathUtils.damp(attentionY,pointer.y,5,dt);
      const word=speechWord.current;
      const jaw=word.word&&milliseconds-word.at<1200?wordJawEnvelope(word.word,(milliseconds-word.at)/1000):undefined;
      animateAndroid(robot,motion?elapsed:0,motion?attentionX:0,greeting,motion&&speaking.current,false,jaw,motion?attentionY:0);
      const gaze=["left_eye","right_eye"].map(name=>robot.joints.get(name)!.node.quaternion.y.toFixed(5)).join(";");
      element.dataset.eyeGaze=gaze;
      element.dataset.behavior=greeting?"greeting":speaking.current?"introducing":guideOpen.current?"attentive":"resting";
      element.dataset.robotModel="shared-articulated-android";
      if(element.parentElement)element.parentElement.dataset.eyeGaze=gaze;
      if(milliseconds-lastShadow>=(greeting?100:350)){renderer.shadowMap.needsUpdate=true;lastShadow=milliseconds;}
      renderer.render(scene, camera);
      if(!reducedMotion.matches)schedule();
    };
    const schedule = () => {
      if (visible && !document.hidden && !cinematic && !frame) frame = requestAnimationFrame(draw);
    };
    const contextLost=(event:Event)=>{event.preventDefault();pause();setUnavailable(true);};
    const pause = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      previous = 0;
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) schedule();
      else pause();
    });
    const onMotionChange=()=>{previous=0;schedule();};
    reducedMotion.addEventListener("change",onMotionChange);
    const onVisibilityChange = () => {
      if (document.hidden) pause();
      else schedule();
    };
    observer.observe(element);
    const checkCinematic = () => { cinematic = !!document.querySelector(".pg-opening-cover, .pg-intro-overlay, .pg-campus-flight, .pg-reduced-summary"); if (cinematic) pause(); else schedule(); };
    const sceneObserver = new MutationObserver(checkCinematic);
    sceneObserver.observe(document.body, { childList: true, subtree: true });
    checkCinematic();
    renderer.domElement.addEventListener("webglcontextlost",contextLost);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      observer.disconnect();
      sceneObserver.disconnect();
      renderer.domElement.removeEventListener("webglcontextlost",contextLost);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      reducedMotion.removeEventListener("change",onMotionChange);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("blur", onPointerLeave);
      element.removeEventListener("pointerdown", onTouch);
      disposeScene(scene);
      environment.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, [renderEnabled,unavailable]);

  return (
    <>
    <div className="pg-robot-companion" role="button" tabIndex={0} style={{ cursor: "pointer", pointerEvents: "auto" }} aria-label="Interactive robot companion. Activate to meet Panagiota." aria-expanded={guide} onClick={openGuide} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); openGuide(); } }}>
      <div ref={host} className="pg-robot-canvas" aria-hidden="true" />
      {unavailable && <div className="pg-robot-fallback">
        <span className="pg-android-fallback-label">PG / PORTFOLIO GUIDE</span>

        <span>Interactive 3D is unavailable in this browser.</span>
      </div>}
    </div>
    <aside className="pg-guide pg-companion-guide" aria-label="Portfolio profile guide" onKeyDown={(event) => { if (event.key === "Escape" && guide) closeGuide(); }}>
      {guide && <section id="pg-companion-guide-panel" className="pg-guide-panel" aria-labelledby="pg-guide-title">
        <div className="pg-guide-head"><span>PG / PROFILE GUIDE</span><button ref={closeButton} type="button" onClick={closeGuide} aria-label="Close guide">×</button></div>
        <strong id="pg-guide-title">{messages[message].title}</strong>
        <p aria-live="polite">{messages[message].body}</p>
        <form className="pg-guide-search" onSubmit={event=>{event.preventDefault();stopVoice();setAnswer(retrievePortfolioTopic(question));waveRequest.current+=1;}}>
          <label htmlFor="pg-guide-question">Ask about my work</label><input id="pg-guide-question" value={question} onChange={event=>setQuestion(event.target.value)} placeholder="Thesis, CV, SLAM, experience…" maxLength={240} required/><button type="submit">Ask ↗</button>
        </form>
        {answer!==undefined&&<div className="pg-guide-answer" aria-live="polite">{answer?<><strong>{answer.title}</strong><p>{answer.body}</p><Link className="clean-link" href={answer.href}>Read source ↗</Link></>:<p>I could not match that question. Try thesis, CV, SLAM, education or experience.</p>}</div>}
        <small>Local portfolio knowledge guide · not generative AI</small>
        <div className="pg-guide-actions">
          <button type="button" onClick={() => { stopVoice(); setAnswer(undefined); setMessage(n => (n + 1) % messages.length); waveRequest.current += 1; }}>Next ↗</button>
          <button type="button" onClick={listen}>{voice ? "Stop voice" : "Listen"}</button>
          <button type="button" onClick={() => { closeGuide(); window.dispatchEvent(new Event("pg-open-slam")); }}>SLAM demo</button>
        </div>
      </section>}
      {!guide&&<div className="pg-android-intro"><span>INTERACTIVE GUIDE</span><strong>Explore my engineering work.</strong><p>Thesis, robotics, experience and CV.</p></div>}
      <button type="button" className="pg-world-replay" onClick={() => { closeGuide(); window.dispatchEvent(new Event("pg-open-slam")); }}>Open SLAM simulator ↗</button>
      <button ref={guideButton} type="button" className="pg-guide-button" aria-expanded={guide} aria-controls={guide ? "pg-companion-guide-panel" : undefined} onClick={() => guide ? closeGuide() : openGuide()}>
        <span>Ask about my work ↗</span>
      </button>
    </aside>
    </>
  );
}
