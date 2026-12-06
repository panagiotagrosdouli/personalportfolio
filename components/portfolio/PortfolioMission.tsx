"use client";
import {useEffect,useRef,useState} from "react";
import Link from "next/link";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
const stations=[
 {title:"Perception",sub:"Computer vision",description:"A mobile robot scans its surroundings. The vision pipeline extracts edges from a simulated camera image.",href:"/projects/safecrossai",link:"Explore my thesis"},
 {title:"Navigation",sub:"Robotics & autonomy",description:"The rover follows a path while a drone surveys the virtual environment. Explore the interactive mapping simulator.",href:"",link:"Launch SLAM experience"},
 {title:"Engineering",sub:"Education & experience",description:"Explore my engineering education, technical background and practical experience in robotics.",href:"/cv",link:"View my CV"},
 {title:"Creation",sub:"Beyond engineering",description:"Discover my technology initiative, writing and music.",href:"/creative",link:"Explore Creative"},
];
export function PortfolioMission(){
 const host=useRef<HTMLDivElement>(null), selectedRef=useRef(0);
 const [selected,setSelected]=useState(0);
 const [paused,setPaused]=useState(false);
 const pauseRef=useRef(false);
 useEffect(()=>{selectedRef.current=selected;},[selected]);
 useEffect(()=>{pauseRef.current=paused;},[paused]);
 useEffect(()=>{
  const el=host.current;if(!el)return;let renderer:THREE.WebGLRenderer;
  try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});}catch{return;}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.5));renderer.setClearColor(0x0b1722);el.appendChild(renderer.domElement);
  const scene=new THREE.Scene();scene.fog=new THREE.Fog(0x0b1722,17,45);
  const camera=new THREE.PerspectiveCamera(42,1,.1,80);camera.position.set(9,8,13);camera.lookAt(0,0,0);
  scene.add(new THREE.HemisphereLight(0xd7f0ff,0x263943,2.4));const key=new THREE.DirectionalLight(0xffedcd,3);key.position.set(-5,9,6);scene.add(key);
  const metal=new THREE.MeshStandardMaterial({color:0xd9e4e6,metalness:.45,roughness:.27}),black=new THREE.MeshStandardMaterial({color:0x142a37,roughness:.35}),cyan=new THREE.MeshBasicMaterial({color:0x75e7ea}),floorMat=new THREE.MeshStandardMaterial({color:0x112534,roughness:.8});
  const box=(parent:THREE.Object3D,w:number,h:number,d:number,x:number,y:number,z:number,mat:THREE.Material)=>{const o=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,2,Math.min(w,h,d)*.15),mat);o.position.set(x,y,z);parent.add(o);return o;};
  box(scene,17,.15,11,0,-.1,0,floorMat);const grid=new THREE.GridHelper(16,32,0x33556a,0x1d3949);grid.position.y=.005;scene.add(grid);
  const coords=[[-5,-2],[0,-3],[5,-2],[2,3]];
  const nodes=coords.map(([x,z],i)=>{const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);const pad=new THREE.Mesh(new THREE.CylinderGeometry(1.05,1.05,.15,48),black);g.add(pad);const ring=new THREE.Mesh(new THREE.TorusGeometry(.92,.025,8,64),new THREE.MeshBasicMaterial({color:0x61d8e6}));ring.rotation.x=-Math.PI/2;ring.position.y=.09;g.add(ring);const beacon=new THREE.Mesh(new THREE.OctahedronGeometry(.26),new THREE.MeshStandardMaterial({color:0x65bfcf,emissive:0x1a7281,emissiveIntensity:1.2,metalness:.4}));beacon.position.y=.75;g.add(beacon);
   const cv=document.createElement("canvas");cv.width=256;cv.height=64;const ctx=cv.getContext("2d");if(ctx){ctx.fillStyle="#102535";ctx.fillRect(0,0,256,64);ctx.fillStyle="#c8edf0";ctx.font="bold 24px sans-serif";ctx.textAlign="center";ctx.fillText(stations[i].title.toUpperCase(),128,40);}const tex=new THREE.CanvasTexture(cv);const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:tex}));sprite.position.set(0,1.65,0);sprite.scale.set(2.5,.625,1);g.add(sprite);return {g,ring,beacon,sprite,tex};});
  const path=new THREE.CatmullRomCurve3(coords.map(([x,z])=>new THREE.Vector3(x,.08,z)),true,"centripetal");
  const pathGeo=new THREE.BufferGeometry().setFromPoints(path.getPoints(150));const pathLine=new THREE.Line(pathGeo,new THREE.LineBasicMaterial({color:0x498e9b,transparent:true,opacity:.65}));scene.add(pathLine);
  const rover=new THREE.Group();scene.add(rover);box(rover,.85,.30,.6,0,.24,0,metal);box(rover,.55,.09,.04,0,.29,.315,cyan);box(rover,.3,.15,.3,0,.49,0,black);const turret=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,.09,24),cyan);turret.position.y=.59;rover.add(turret);
  const wheels:THREE.Mesh[]=[];for(const x of [-.35,.35])for(const z of [-.22,.22]){const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,.13,20),black);wheel.rotation.z=Math.PI/2;wheel.position.set(x,.16,z);rover.add(wheel);wheels.push(wheel);}
  const drone=new THREE.Group();scene.add(drone);box(drone,.55,.15,.4,0,0,0,metal);box(drone,.22,.15,.2,0,-.13,0,black);const rotors:THREE.Group[]=[];for(const x of [-.48,.48])for(const z of [-.48,.48]){const arm=box(drone,.7,.045,.055,x/2,0,z/2,black);arm.rotation.y=-Math.atan2(z,x);const rotor=new THREE.Group();rotor.position.set(x,.08,z);drone.add(rotor);rotors.push(rotor);box(rotor,.51,.02,.065,0,0,0,metal);box(rotor,.065,.02,.51,0,0,0,metal);}
  const beamsGeo=new THREE.BufferGeometry();const beamData=new Float32Array(24*6);beamsGeo.setAttribute("position",new THREE.BufferAttribute(beamData,3));const beams=new THREE.LineSegments(beamsGeo,new THREE.LineBasicMaterial({color:0x63e8ea,transparent:true,opacity:.28}));beams.frustumCulled=false;scene.add(beams);
  const resize=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();};const ro=new ResizeObserver(resize);ro.observe(el);resize();
  const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();const click=(e:PointerEvent)=>{const rect=el.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);raycaster.setFromCamera(pointer,camera);const hits=raycaster.intersectObjects(nodes.map(n=>n.beacon));if(hits.length){const i=nodes.findIndex(n=>n.beacon===hits[0].object);if(i>=0)setSelected(i);}};el.addEventListener("pointerup",click);
  const reduce=matchMedia("(prefers-reduced-motion: reduce)");let visible=true,id=0,last=0,clock=0;const io=new IntersectionObserver(es=>{visible=es[0]?.isIntersecting??false;});io.observe(el);
  const draw=(t:number)=>{id=requestAnimationFrame(draw);const dt=Math.min(.05,(t-(last||t))/1000);last=t;if(!visible||document.hidden)return;if(!pauseRef.current&&!reduce.matches)clock+=dt;
   const u=(clock*.045)%1,p=path.getPointAt(u),tangent=path.getTangentAt(u);rover.position.set(p.x,0,p.z);rover.rotation.y=Math.atan2(tangent.x,tangent.z);wheels.forEach(w=>w.rotation.x=clock*3);
   drone.position.set(4.5*Math.cos(clock*.45),2.9+.2*Math.sin(clock),3*Math.sin(clock*.45));drone.rotation.y=-clock*.45;rotors.forEach((r,i)=>r.rotation.y=clock*35*(i%2?1:-1));
   for(let i=0;i<24;i++){const a=i*Math.PI/12+clock*2,r=2.2;beamData.set([p.x,.58,p.z,p.x+Math.cos(a)*r,.04,p.z+Math.sin(a)*r],i*6);}beamsGeo.attributes.position.needsUpdate=true;
   nodes.forEach((n,i)=>{n.beacon.rotation.y=clock*.65+i;n.beacon.position.y=.72+.12*Math.sin(clock*1.6+i);n.ring.scale.setScalar(i===selectedRef.current?1.12+.05*Math.sin(clock*2):1);n.ring.material.color.set(i===selectedRef.current?0xffdda4:0x61d8e6);});
   renderer.render(scene,camera);
  };id=requestAnimationFrame(draw);
  return()=>{cancelAnimationFrame(id);ro.disconnect();io.disconnect();el.removeEventListener("pointerup",click);const mats=new Set<THREE.Material>();scene.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.Line){o.geometry.dispose();(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>mats.add(m));}if(o instanceof THREE.Sprite)mats.add(o.material);});nodes.forEach(n=>n.tex.dispose());mats.forEach(m=>m.dispose());renderer.dispose();renderer.domElement.remove();};
 },[]);
 const station=stations[selected];
 return <section className="pg-mission" aria-labelledby="mission-heading"><header><div><p className="pg-mission-eyebrow">INTERACTIVE PORTFOLIO / 01—04</p><h2 id="mission-heading">Explore my world</h2></div><button type="button" onClick={()=>setPaused(v=>!v)}>{paused?"Resume motion":"Pause motion"}</button></header><div className="pg-mission-scene" ref={host} aria-label="Animated 3D rover and drone connecting four portfolio destinations"/><div className="pg-mission-controls" aria-label="Choose a destination">{stations.map((s,i)=><button type="button" key={s.title} aria-pressed={selected===i} onClick={()=>setSelected(i)}><small>0{i+1}</small>{s.title}</button>)}</div><div className="pg-mission-info"><div><p className="pg-mission-eyebrow">{station.sub}</p><p>{station.description}</p></div>{station.href?<Link href={station.href}>{station.link} ↗</Link>:<button type="button" onClick={()=>window.dispatchEvent(new Event("pg-launch-world"))}>{station.link} ↗</button>}</div><p className="pg-mission-note">Interactive 3D illustration · simulated motion and decorative scanning rays · technical SLAM simulator available in Navigation.</p></section>;
}
