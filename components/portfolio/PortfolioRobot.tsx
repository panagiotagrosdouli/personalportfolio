"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {type retrievePortfolioTopic,resolveGuideQuestion,guideDetail,localizedTopic,topics,quickGuideTopics,type GuideLanguage} from "@/lib/portfolioGuide";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import {createAndroid,animateAndroid,resetAndroidMotion,type AndroidGesture} from "@/lib/androidModel";
import {DYNAMIC_APPROACH_DURATION} from "@/lib/humanoidBalance";
import {wordJawEnvelope} from "@/lib/speechArticulation";
import {observeDisplayResolution} from "@/lib/displayResolution";
import {nativeDisplayRatio,displayDimensionLimits} from "@/lib/nativeDisplay";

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
  const actionRequest=useRef<{id:number;action:AndroidGesture|"wave"|"walk"|"reset"}>({id:0,action:"idle"});
  const [language,setLanguage]=useState<GuideLanguage>("en");
  const [vision,setVision]=useState(false);
  const visionRef=useRef(false);
  const requestStaticFrame=useRef<()=>void>(()=>{});
  const visionReadout=useRef<HTMLSpanElement>(null);
  const [speechStatus,setSpeechStatus]=useState("");
  const [actionLabel,setActionLabel]=useState("");
  const requestAction=(action:AndroidGesture|"wave"|"walk"|"reset")=>{actionRequest.current={id:actionRequest.current.id+1,action};setActionLabel(action);requestStaticFrame.current();};
  const text=(en:string,el:string)=>language==="el"?el:en;
  const speaking = useRef(false);
  const speechWord = useRef({word:"",at:-Infinity});
  const speechSession = useRef(0);
  const guideOpen = useRef(initialGuide);
  const [guide, setGuide] = useState(initialGuide);
  const [message, setMessage] = useState(0);
  const [question,setQuestion]=useState("");
  const [answer,setAnswer]=useState<ReturnType<typeof retrievePortfolioTopic>|undefined>(undefined);
  const [voice, setVoice] = useState(false);
  const [replyKind,setReplyKind]=useState<ReturnType<typeof resolveGuideQuestion>["kind"]>("topic");
  const previousTopic=useRef<ReturnType<typeof retrievePortfolioTopic>>(null);
  const guideButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (guide) closeButton.current?.focus({preventScroll:true}); }, [guide]);
  const messageTopics=["About Panagiota","Education","Diploma thesis","Industry experience","Research interests","Contact"] as const;
  const messages=messageTopics.map(title=>localizedTopic(topics.find(topic=>topic.title===title)!,language));
  const localizedAnswer=answer?localizedTopic(answer,language):null;
  const responseBody=replyKind==="greeting"?text("Hello! I can help you explore Panagiota’s studies, thesis, experience and research. What would you like to know?","Γεια σου! Μπορώ να σε βοηθήσω να γνωρίσεις τις σπουδές, τη διπλωματική, την εμπειρία και την έρευνα της Παναγιώτας. Τι θα ήθελες να μάθεις;"):
    replyKind==="identity"?text("I am an interactive guide to this portfolio. I can explain the documented work and help you find the relevant pages.","Είμαι ένας διαδραστικός οδηγός του portfolio. Μπορώ να εξηγήσω την τεκμηριωμένη δουλειά και να σε οδηγήσω στις σχετικές σελίδες."):
    replyKind==="code"?text("I can explain the methodology and point you to the relevant portfolio page, but I do not generate or reproduce source code.","Μπορώ να εξηγήσω τη μεθοδολογία και να σε οδηγήσω στη σχετική σελίδα, αλλά δεν παράγω ή εμφανίζω πηγαίο κώδικα."):
    replyKind==="detail"&&answer?guideDetail(answer,language):
    localizedAnswer?.body??(answer===null?text("I don't have documented information about that. Try asking about the thesis, education, robotics or experience.","Δεν έχω τεκμηριωμένες πληροφορίες για αυτό. Δοκίμασε μια ερώτηση για τη διπλωματική, τις σπουδές, τη ρομποτική ή την εμπειρία."):messages[message].body);
  const responseTitle=replyKind==="greeting"||replyKind==="identity"?text("Welcome","Καλώς ήρθες"):replyKind==="code"?text("Methodology and sources","Μεθοδολογία και πηγές"):replyKind==="unknown"?text("Let's find the right topic","Ας βρούμε το κατάλληλο θέμα"):localizedAnswer?.title??messages[message].title;
  function submitQuestion(){
    stopVoice();
    const reply=resolveGuideQuestion(question,previousTopic.current);
    setReplyKind(reply.kind);setAnswer(reply.topic);
    if(/[\u0370-\u03ff]/u.test(question))setLanguage("el");
    if(reply.topic)previousTopic.current=reply.topic;
    setQuestion("");
    requestAction(reply.kind==="greeting"?"wave":reply.kind==="detail"||reply.kind==="topic"?"explain":"nod");
  }
  useEffect(()=>{visionRef.current=vision;requestStaticFrame.current();},[vision]);
  function selectTopic(title:string){
    stopVoice();const match=topics.find(topic=>topic.title===title);
    setAnswer(match);setReplyKind("topic");previousTopic.current=match??null;setQuestion("");requestAction("explain");
  }
  function changeLanguage(next:GuideLanguage){stopVoice();setLanguage(next);setSpeechStatus("");}
  function stopVoice() {
    speechSession.current += 1;
    speaking.current = false;
    speechWord.current={word:"",at:-Infinity};
    setSpeechStatus("");
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setVoice(false);
  }
  function openGuide() {
    requestAction("nod");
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
    if (!("speechSynthesis" in window)) {setSpeechStatus(text("Speech is unavailable in this browser.","Η ομιλία δεν υποστηρίζεται από τον browser."));return;}
    if (voice) { stopVoice(); return; }
    window.speechSynthesis.cancel();
    const messageText=responseBody;
    speechWord.current={word:"",at:-Infinity};
    const utterance = new SpeechSynthesisUtterance(messageText);
    utterance.lang = language==="el"?"el-GR":"en-US";
    utterance.rate = 0.92;
    const voices = window.speechSynthesis.getVoices();
    const local=voices.filter(v=>v.localService&&v.lang.toLowerCase().startsWith(language));
    const preferred=local.find(v=>/natural|premium|enhanced|neural/i.test(v.name))??local[0];
    if(!preferred){setSpeechStatus(text("No local voice for this language is available. The text is still readable.","Δεν υπάρχει διαθέσιμη τοπική φωνή για αυτή τη γλώσσα. Το κείμενο παραμένει διαθέσιμο."));return;}
    utterance.voice=preferred;setSpeechStatus("");requestAction("explain");
    const session = ++speechSession.current;
    utterance.onstart = () => { if (session === speechSession.current) speaking.current = true; };
    utterance.onboundary = event => { if (session === speechSession.current&&event.name==="word") speechWord.current={word:messageText.slice(event.charIndex).match(/^\S+/)?.[0]??"",at:performance.now()}; };
    utterance.onend = () => { if (session === speechSession.current) { speaking.current = false; setVoice(false); } };
    utterance.onerror = () => { if (session === speechSession.current) { speaking.current = false; setVoice(false);setSpeechStatus(text("Voice playback unavailable.","Η αναπαραγωγή φωνής δεν είναι διαθέσιμη.")); } };
    setVoice(true);
    window.speechSynthesis.speak(utterance);
  }
  useEffect(() => {
    const stopWhenHidden=()=>{
      if(!document.hidden)return;
      speechSession.current+=1;speaking.current=false;speechWord.current={word:"",at:-Infinity};
      if("speechSynthesis" in window)window.speechSynthesis.cancel();
      setVoice(false);setSpeechStatus("");
    };
    document.addEventListener("visibilitychange",stopWhenHidden);
    return()=>{document.removeEventListener("visibilitychange",stopWhenHidden);speechSession.current+=1;if("speechSynthesis" in window)window.speechSynthesis.cancel();};
  }, []);
  useEffect(() => {
    const hide = () => { speechSession.current += 1; speaking.current = false; guideOpen.current = false; if ("speechSynthesis" in window) window.speechSynthesis.cancel(); setVoice(false); setGuide(false); };
    window.addEventListener("pg-launch-world", hide);
    window.addEventListener("pg-replay-intro", hide);
    window.addEventListener("pg-open-slam", hide);
    window.addEventListener("pg-research-simulation", hide);
    return () => { window.removeEventListener("pg-launch-world", hide); window.removeEventListener("pg-replay-intro", hide); window.removeEventListener("pg-open-slam",hide);window.removeEventListener("pg-research-simulation",hide); };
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
    const rasterLimits=displayDimensionLimits(renderer.getContext());
    const robotPixelRatio=()=>nativeDisplayRatio(element.clientWidth,element.clientHeight,window.devicePixelRatio,rasterLimits);
    renderer.setPixelRatio(robotPixelRatio());
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = .92;
    renderer.shadowMap.enabled = window.innerWidth>=700;
    renderer.shadowMap.needsUpdate=true;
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
    const key = new THREE.DirectionalLight(0xfff5e8, 2.15);
    key.position.set(-3.5, 5, 4.5);
    key.castShadow = true;
    key.shadow.mapSize.set(512, 512);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xc8dfff, 1.1);
    rim.position.set(3, 2.4, -3);
    scene.add(rim);
    const fill=new THREE.DirectionalLight(0xdce9f3,.85);fill.position.set(2,1.3,3);scene.add(fill);

    const robot = createAndroid();
    // Synthetic geometric sensor demonstration, not a camera or learned detector.
    const visionTarget=new THREE.Mesh(new THREE.SphereGeometry(.095,16,12),new THREE.MeshBasicMaterial({color:0x55cdd5}));
    const rayPositions=new Float32Array(6),rayGeometry=new THREE.BufferGeometry();
    const targetHits:THREE.Intersection[]=[];
    rayGeometry.setAttribute("position",new THREE.BufferAttribute(rayPositions,3));
    const visionRay=new THREE.Line(rayGeometry,new THREE.LineBasicMaterial({color:0x55cdd5,transparent:true,opacity:.8}));
    visionRay.frustumCulled=false;visionTarget.visible=visionRay.visible=false;scene.add(visionTarget,visionRay);
    const eyePosition=new THREE.Vector3(),eyeDirection=new THREE.Vector3(),raycaster=new THREE.Raycaster();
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
    let rasterWidth=0,rasterHeight=0,rasterRatio=0;
    const resize = () => {
      const width=element.clientWidth,height=element.clientHeight;
      if(!width||!height)return;
      const ratio=robotPixelRatio();
      if(width===rasterWidth&&height===rasterHeight&&ratio===rasterRatio)return;
      renderer.setDrawingBufferSize(width,height,ratio);
      rasterWidth=width;rasterHeight=height;rasterRatio=ratio;
      camera.aspect = width / height;
      camera.position.z=Math.max(3.65,2.1/Math.max(.4,camera.aspect));
      camera.updateProjectionMatrix();
      // Reduced-motion mode renders on demand; a resized buffer needs a frame.
      requestStaticFrame.current();
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(element);
    const stopDisplayResolution=observeDisplayResolution(window,resize);
    resize();

    const pointer = { x: 0, y: 0 };
    const projectedHead = new THREE.Vector3();
    let proximity = 0;
    const onTouch = (event: PointerEvent) => { if (event.pointerType === 'touch') onPointerMove(event); };
    let pointerFrame=0,pointerClientX=0,pointerClientY=0;
    const onPointerMove = (event: PointerEvent) => {
      pointerClientX=event.clientX;pointerClientY=event.clientY;
      if(pointerFrame)return;
      pointerFrame=requestAnimationFrame(()=>{
      pointerFrame=0;
      const rect = element.getBoundingClientRect();
      head.getWorldPosition(projectedHead).project(camera);
      const cx = rect.left + (projectedHead.x + 1) * rect.width / 2;
      const cy = rect.top + (1 - projectedHead.y) * rect.height / 2;
      pointer.x = THREE.MathUtils.clamp((pointerClientX - cx) / Math.max(100, rect.width * 0.55), -1, 1);
      pointer.y = THREE.MathUtils.clamp((pointerClientY - cy) / Math.max(100, rect.height * 0.55), -1, 1);
      proximity = Math.max(0, 1 - Math.hypot(pointerClientX - cx, pointerClientY - cy) / 180);
      });
    };
    const onPointerLeave = () => { cancelAnimationFrame(pointerFrame);pointerFrame=0;pointer.x = 0; pointer.y = 0; proximity = 0; };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("blur", onPointerLeave);
    element.addEventListener("pointerdown", onTouch);

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let frame = 0;
    let previous=0,elapsed=0,waveStart=0,lastShadow=-Infinity;
    let seenAction=-1,actionStart=0,walkPose=false,walkStarted=-Infinity,gesture:AndroidGesture="idle",lastVision=-Infinity;
    visionTarget.position.set(.26,1.57,.75);
    const homeYaw=-.20;
    let cinematic=false,attentionX=0,attentionY=0;
    const draw=(milliseconds:number)=>{
      frame=0;
      if(!visible||document.hidden||cinematic)return;
      const activeMotion=speaking.current||(walkPose&&elapsed-walkStarted<DYNAMIC_APPROACH_DURATION)||elapsed-waveStart<3.8||(gesture!=="idle"&&elapsed-actionStart<2.8)||proximity>.15;
      const interval=reducedMotion.matches?200:window.innerWidth<700?(activeMotion?33:66):activeMotion?16:50;
      if(previous&&milliseconds-previous<interval-1){schedule();return;}
      const dt=Math.min(.1,previous?(milliseconds-previous)/1000:1/60);
      previous=milliseconds;elapsed+=dt;
      const motion=!reducedMotion.matches;
      const action=actionRequest.current;
      if(seenAction!==action.id){seenAction=action.id;actionStart=elapsed;gesture="idle";waveStart=-10;
        if(action.action==="reset"||(action.action==="walk"&&!walkPose)){resetAndroidMotion(robot);robot.root.rotation.y=homeYaw;walkPose=motion&&action.action==="walk";walkStarted=walkPose?elapsed:-Infinity;}
        else if(action.action==="wave"){waveStart=elapsed;}
        else if(action.action!=="walk")gesture=action.action;
      }
      const gestureTime=elapsed-actionStart;
      const walkingActive=walkPose&&elapsed-walkStarted<DYNAMIC_APPROACH_DURATION;
      const greeting=motion&&!walkingActive&&elapsed-waveStart<3.8;
      attentionX=THREE.MathUtils.damp(attentionX,pointer.x,5,dt);
      attentionY=THREE.MathUtils.damp(attentionY,pointer.y,5,dt);
      const word=speechWord.current;
      const jaw=word.word&&milliseconds-word.at<1200?wordJawEnvelope(word.word,(milliseconds-word.at)/1000):undefined;
      const walkingDemo=walkPose;
      animateAndroid(robot,motion?elapsed:0,motion?attentionX:0,greeting,motion&&speaking.current,walkingDemo,jaw,motion?attentionY:0,motion&&gestureTime<2.8?gesture:"idle",gestureTime);
      // Hold the final contact-consistent gait pose until Reset; no teleporting during motion.
      if(!walkingDemo)robot.root.rotation.y=THREE.MathUtils.damp(robot.root.rotation.y,homeYaw+(motion?attentionX*.13:0),3,dt);
      camera.position.z=Math.max(3.65,2.1/Math.max(.4,camera.aspect))+robot.root.position.z;
      camera.lookAt(robot.root.position.x,.88,robot.root.position.z);
      visionTarget.visible=visionRay.visible=visionRef.current;
      if(visionRef.current){
        robot.root.updateMatrixWorld(true);robot.joints.get("left_eye")!.node.getWorldPosition(eyePosition);
        visionTarget.updateMatrixWorld(true);eyeDirection.copy(visionTarget.position).sub(eyePosition).normalize();
        raycaster.set(eyePosition,eyeDirection);targetHits.length=0;raycaster.intersectObject(visionTarget,false,targetHits);const hit=targetHits[0];
        const end=hit?.point??visionTarget.position;rayPositions.set([eyePosition.x,eyePosition.y,eyePosition.z,end.x,end.y,end.z]);rayGeometry.attributes.position.needsUpdate=true;
        if(milliseconds-lastVision>200){lastVision=milliseconds;if(visionReadout.current)visionReadout.current.textContent=hit?hit.distance.toFixed(2)+" m":"—";}
      }
      const gaze=["left_eye","right_eye"].map(name=>robot.joints.get(name)!.node.quaternion.y.toFixed(5)).join(";");
      element.dataset.eyeGaze=gaze;
      element.dataset.behavior=walkingActive?"walking":greeting?"greeting":speaking.current?"introducing":gesture!=="idle"&&gestureTime<2.8?gesture:walkingDemo?"standing":guideOpen.current?"attentive":"resting";
      element.dataset.robotModel="shared-articulated-android";
      element.dataset.visionMode=String(visionRef.current);
      if(element.parentElement)element.parentElement.dataset.eyeGaze=gaze;
      if(milliseconds-lastShadow>=(greeting?100:350)){renderer.shadowMap.needsUpdate=true;lastShadow=milliseconds;}
      renderer.render(scene, camera);
      if(!reducedMotion.matches)schedule();
    };
    const schedule = () => {
      if (visible && !document.hidden && !cinematic && !frame) frame = requestAnimationFrame(draw);
    };
    requestStaticFrame.current=schedule;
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
    const onMotionChange=()=>{previous=0;if(reducedMotion.matches){resetAndroidMotion(robot);robot.root.rotation.y=homeYaw;walkPose=false;walkStarted=-Infinity;gesture="idle";waveStart=-10;}schedule();};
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
      requestStaticFrame.current=()=>{};
      cancelAnimationFrame(pointerFrame);
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      stopDisplayResolution();
      observer.disconnect();
      sceneObserver.disconnect();
      renderer.domElement.removeEventListener("webglcontextlost",contextLost);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      reducedMotion.removeEventListener("change",onMotionChange);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("blur", onPointerLeave);
      element.removeEventListener("pointerdown", onTouch);
      rayGeometry.dispose();(visionRay.material as THREE.Material).dispose();
      disposeScene(scene);
      environment.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, [renderEnabled,unavailable]);

  return (
    <>
    <div className="pg-robot-companion" role="button" tabIndex={0} style={{ cursor: "pointer", pointerEvents: "auto" }} aria-label={text("Interactive robot companion. Activate to meet Panagiota.","Διαδραστικός οδηγός ρομπότ. Ενεργοποίηση για να γνωρίσεις την Παναγιώτα.")} aria-expanded={guide} aria-controls={guide?"pg-companion-guide-panel":undefined} onClick={openGuide} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); openGuide(); } }}>
      <div ref={host} className="pg-robot-canvas" aria-hidden="true" />
      {unavailable && <div className="pg-robot-fallback">
        <span className="pg-android-fallback-label">PORTFOLIO GUIDE</span>

        <span>Interactive 3D is unavailable in this browser.</span>
      </div>}
    </div>
    <aside className="pg-guide pg-companion-guide" aria-label="Portfolio profile guide" onKeyDown={(event) => { if (event.key === "Escape" && guide) closeGuide(); }}>
      <div className="pg-android-intro"><span>{text("INTERACTIVE PORTFOLIO","ΔΙΑΔΡΑΣΤΙΚΟ PORTFOLIO")}</span><strong>{text("Explore my work.","Γνώρισε τη δουλειά μου.")}</strong><p>{text("Discover Panagiota’s work, research and engineering journey.","Ανακάλυψε τη δουλειά και την ερευνητική πορεία της Παναγιώτας.")}</p></div>
      {guide && <section id="pg-companion-guide-panel" className="pg-guide-panel" aria-labelledby="pg-guide-title" lang={language}>
        <div className="pg-guide-head"><span>{text("PORTFOLIO GUIDE","ΟΔΗΓΟΣ PORTFOLIO")}</span><button ref={closeButton} type="button" onClick={closeGuide} aria-label={text("Close guide","Κλείσιμο οδηγού")}>×</button></div>
        <div className="pg-robot-languages" aria-label={text("Language","Γλώσσα")}><button type="button" aria-pressed={language==="en"} onClick={()=>changeLanguage("en")}>EN</button><button type="button" aria-pressed={language==="el"} onClick={()=>changeLanguage("el")}>ΕΛ</button></div>
        <strong id="pg-guide-title">{responseTitle}</strong>
        <p aria-live="polite">{responseBody}</p>
        {localizedAnswer&&<Link className="clean-link" href={localizedAnswer.href} onClick={stopVoice}>{text("Explore source","Δες την πηγή")} ↗</Link>}
        <div className="pg-robot-topics" aria-label={text("Suggested topics","Προτεινόμενα θέματα")}>{quickGuideTopics.map(title=>{const topic=topics.find(t=>t.title===title)!;return <button key={title} type="button" aria-pressed={answer?.title===title} onClick={()=>selectTopic(title)}>{localizedTopic(topic,language).title}</button>;})}</div>
        <form className="pg-guide-search" onSubmit={event=>{event.preventDefault();submitQuestion();}}>
          <label htmlFor="pg-guide-question">{text("Ask about my work","Ρώτησε για τη δουλειά μου")}</label><input id="pg-guide-question" value={question} onChange={event=>setQuestion(event.target.value)} placeholder={text("Thesis, CV, SLAM, experience…","Διπλωματική, CV, SLAM, εμπειρία…")} maxLength={240} required/><button type="submit">{text("Ask","Ρώτησε")} ↗</button>
        </form>
        <div className="pg-guide-actions">
          <button type="button" onClick={()=>{stopVoice();setAnswer(undefined);setReplyKind("topic");const next=(message+1)%messages.length;previousTopic.current=topics.find(topic=>topic.title===messageTopics[next])??null;setMessage(next);requestAction("nod");}}>{text("Next","Επόμενο")} ↗</button>
          <button type="button" onClick={listen} disabled={replyKind==="unknown"}>{voice?text("Stop voice","Διακοπή"):text("Listen","Άκουσε")}</button>
        </div>
        {speechStatus&&<p role="status">{speechStatus}</p>}
        <small>{text("Answers based on documented portfolio information.","Απαντήσεις βάσει των τεκμηριωμένων πληροφοριών του portfolio.")}</small>
      </section>}
      <details className="pg-robot-actions"><summary>{text("Robot demonstrations","Επιδείξεις ρομπότ")}</summary><div className="pg-robot-topics">
        <button type="button" onClick={()=>requestAction("wave")}>{text("Wave","Χαιρετισμός")}</button>
        <button type="button" onClick={()=>requestAction("nod")}>{text("Nod","Νεύμα")}</button>
        <button type="button" onClick={()=>requestAction("present-left")}>{text("Present","Παρουσίαση")}</button>
        <button type="button" disabled={unavailable} onClick={()=>requestAction("walk")}>{text("Walk demo","Βάδιση")}</button>
        <button type="button" onClick={()=>requestAction("reset")}>{text("Reset pose","Επαναφορά στάσης")}</button>
        <button type="button" disabled={unavailable} aria-pressed={vision} onClick={()=>setVision(v=>!v)}>{text("Sensor ray","Ακτίνα αισθητήρα")}</button>
      </div>{actionLabel&&<small role="status">{text("Selected behaviour: ","Επιλεγμένη συμπεριφορά: ")}{actionLabel==="walk"?text("Bounded forward gait. Reset pose before replay; reduced motion uses a still pose.","Περιορισμένη βάδιση. Επαναφορά πριν την επανάληψη· στατική στάση σε reduced motion."):actionLabel}</small>}{vision&&<p className="pg-robot-sensor-readout">{text("Synthetic ray intersection: ","Συνθετική τομή ακτίνας: ")}<span ref={visionReadout}>—</span><br/>{text("Ray to a known virtual target; not measured hardware or AI detection.","Ακτίνα προς γνωστό εικονικό στόχο· όχι πραγματική μέτρηση ή ανίχνευση AI.")}</p>}</details>
      <button ref={guideButton} type="button" className="pg-guide-button" aria-expanded={guide} aria-controls={guide ? "pg-companion-guide-panel" : undefined} onClick={() => guide ? closeGuide() : openGuide()}>
        <span>{guide?text("Close guide","Κλείσιμο οδηγού"):text("Ask about my work","Ρώτησε για τη δουλειά μου")} ↗</span>
      </button>
    </aside>
    </>
  );
}
