"use client";
import {useEffect,useRef,useState} from "react";
import * as THREE from "three";
export function CampusFlight({onComplete}:{onComplete:()=>void}){
 const host=useRef<HTMLDivElement>(null), finish=useRef(onComplete);
 const [status,setStatus]=useState("Loading OpenStreetMap campus geometry…");
 const [telemetry,setTelemetry]=useState({lat:41.14144,lon:24.91588,alt:0,points:0});
 useEffect(()=>{finish.current=onComplete;},[onComplete]);
 useEffect(()=>{
  const el=host.current;if(!el)return;let renderer:THREE.WebGLRenderer;
  try{renderer=new THREE.WebGLRenderer({antialias:true});}catch{const id=requestAnimationFrame(()=>finish.current());return()=>cancelAnimationFrame(id);}
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setClearColor(0x9cb6c5);el.appendChild(renderer.domElement);
  const scene=new THREE.Scene();scene.fog=new THREE.Fog(0x9cb6c5,450,1800);const camera=new THREE.PerspectiveCamera(60,1,.1,3000);
  scene.add(new THREE.HemisphereLight(0xfff3df,0x354c56,2.1));const sun=new THREE.DirectionalLight(0xffe6bf,3);sun.position.set(-15,30,10);scene.add(sun);
  const mat=(color:number,metalness=0,roughness=.7)=>new THREE.MeshStandardMaterial({color,metalness,roughness});
  const concrete=mat(0xb9c4c6),road=mat(0x42545b),grass=mat(0x597c68),metal=mat(0xe4e9ec,.7,.25),black=mat(0x172733,.4),glow=new THREE.MeshBasicMaterial({color:0x65ffed});
  function box(w:number,h:number,d:number,x:number,y:number,z:number,m:THREE.Material,parent:THREE.Object3D=scene){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);parent.add(o);return o;}
  const lat0=41.14144,lon0=24.91588, north=111320,east=north*Math.cos(lat0*Math.PI/180);
  const local=(lat:number,lon:number)=>new THREE.Vector2((lon-lon0)*east,-(lat-lat0)*north);
  const ground=box(1800,.25,1800,0,-.15,0,grass);
  const surfaces:THREE.Mesh[]=[ground];
  type Way={id:number;type:string;tags?:Record<string,string>;geometry?:{lat:number;lon:number}[]};
  const controller=new AbortController();let disposed=false,ready=false,timeoutId=0;const abortTimer=window.setTimeout(()=>controller.abort(),12000);
  const query="[out:json][timeout:15];(way[building](41.1378,24.9055,41.1465,24.9205);way[highway](41.1378,24.9055,41.1465,24.9205););out geom;";
  function addWays(ways:Way[]){
    let buildings=0;
    for(const way of ways){const g=way.geometry;if(!g||g.length<2)continue;
      const pts=g.map(v=>local(v.lat,v.lon));
      if(way.tags?.building&&pts.length>=4){
        const shape=new THREE.Shape(pts.map(v=>new THREE.Vector2(v.x,-v.y)));
        const taggedHeight=parseFloat(way.tags.height??"");
        const levels=parseFloat(way.tags["building:levels"]??"");
        const height=Number.isFinite(taggedHeight)&&taggedHeight>0?taggedHeight:Number.isFinite(levels)&&levels>0?levels*3.2:9;
        const geom=new THREE.ExtrudeGeometry(shape,{depth:Math.min(height,70),bevelEnabled:false});geom.rotateX(-Math.PI/2);
        const mesh=new THREE.Mesh(geom,concrete);scene.add(mesh);surfaces.push(mesh);buildings++;
      }else if(way.tags?.highway){
        for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],len=a.distanceTo(b);if(len<.1)continue;const width=way.tags.highway==="footway"||way.tags.highway==="path"?1.5:5;const m=box(len,.025,width,(a.x+b.x)/2,.02,(a.y+b.y)/2,road);m.rotation.y=-Math.atan2(b.y-a.y,b.x-a.x);}
      }
    }
    scene.updateMatrixWorld(true);return buildings;
  }
  async function load(){
   try{
    let ways:Way[]|undefined;
    try{const cached=sessionStorage.getItem("pg-duth-osm-v1");if(cached)ways=JSON.parse(cached) as Way[];}catch{}
    if(!ways){const response=await fetch("https://overpass-api.de/api/interpreter?data="+encodeURIComponent(query),{signal:controller.signal});if(!response.ok)throw new Error("OSM unavailable");const json=await response.json() as {elements?:Way[]};ways=json.elements??[];if(ways.length){try{sessionStorage.setItem("pg-duth-osm-v1",JSON.stringify(ways));}catch{}}}
    if(disposed)return;const count=addWays(ways);if(!count)throw new Error("No mapped buildings");setStatus(count+" mapped building footprints · OSM · estimated heights where unavailable");ready=true;
   }catch{if(!disposed){setStatus("Campus map unavailable · proceeding to robotics simulator");timeoutId=window.setTimeout(()=>finish.current(),1800);}}
  }
  void load();
  const drone=new THREE.Group();drone.scale.setScalar(5);scene.add(drone);box(.76,.19,.57,0,0,0,metal,drone);box(.32,.22,.35,0,-.17,0,black,drone);box(.18,.12,.04,0,-.17,.19,glow,drone);
  const rotors:THREE.Group[]=[];for(const x of [-.68,.68])for(const z of [-.68,.68]){const arm=box(Math.hypot(x,z),.07,.08,x/2,0,z/2,black,drone);arm.rotation.y=-Math.atan2(z,x);const rotor=new THREE.Group();rotor.position.set(x,.12,z);drone.add(rotor);rotors.push(rotor);box(.72,.025,.085,0,0,0,metal,rotor);box(.085,.025,.72,0,0,0,metal,rotor);const hub=new THREE.Mesh(new THREE.CylinderGeometry(.11,.11,.08,16),black);hub.position.y=-.04;rotor.add(hub);}
  const max=16000,positions=new Float32Array(max*3),geometry=new THREE.BufferGeometry();geometry.setAttribute("position",new THREE.BufferAttribute(positions,3));geometry.setDrawRange(0,0);const cloud=new THREE.Points(geometry,new THREE.PointsMaterial({color:0x52fff1,size:.12,transparent:true,opacity:.9}));cloud.frustumCulled=false;scene.add(cloud);
  const raycaster=new THREE.Raycaster(),origin=new THREE.Vector3(),direction=new THREE.Vector3();
  const groundPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0);let n=0,lastScan=0;const hitPoint=new THREE.Vector3();
  const rayData=new Float32Array(24*6),rayGeo=new THREE.BufferGeometry();rayGeo.setAttribute("position",new THREE.BufferAttribute(rayData,3));const beams=new THREE.LineSegments(rayGeo,new THREE.LineBasicMaterial({color:0x55ffec,transparent:true,opacity:.26}));beams.frustumCulled=false;scene.add(beams);
  const resize=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();};const ro=new ResizeObserver(resize);ro.observe(el);resize();scene.updateMatrixWorld(true);
  let start=0,id=0,lastTelemetry=0;const draw=(now:number)=>{if(!ready){camera.position.set(0,200,230);camera.lookAt(0,0,0);renderer.render(scene,camera);id=requestAnimationFrame(draw);return;}if(!start)start=now;const t=Math.min(1,(now-start)/10000),lift=Math.min(1,t/.25),travel=Math.max(0,(t-.12)/.88);drone.position.set(-350+travel*440, 28+lift*85, 180-travel*290);drone.rotation.x=-.11*Math.sin(travel*Math.PI);rotors.forEach((r,i)=>r.rotation.y=now*.055*(i%2?1:-1));origin.copy(drone.position);
   if(now-lastScan>65){lastScan=now;for(let i=0;i<24;i++){const a=i*Math.PI*2/24+now*.001,spread=.25+(i%4)*.26;direction.set(Math.cos(a)*spread,-1,Math.sin(a)*spread).normalize();raycaster.set(origin,direction);const hits=raycaster.intersectObjects(surfaces,false);const point=hits[0]?.point??raycaster.ray.intersectPlane(groundPlane,hitPoint);if(point){rayData.set([origin.x,origin.y,origin.z,point.x,point.y,point.z],i*6);if(n<max){positions.set([point.x,point.y+.05,point.z],n*3);n++;}}}geometry.attributes.position.needsUpdate=true;geometry.setDrawRange(0,n);rayGeo.attributes.position.needsUpdate=true;}
   if(now-lastTelemetry>200){lastTelemetry=now;setTelemetry({lat:lat0-drone.position.z/north,lon:lon0+drone.position.x/east,alt:drone.position.y,points:n});}camera.position.set(drone.position.x-45,drone.position.y+32,drone.position.z+45);camera.lookAt(drone.position.x+35,0,drone.position.z-25);renderer.render(scene,camera);if(t>=1){finish.current();return;}id=requestAnimationFrame(draw);};id=requestAnimationFrame(draw);
  return()=>{disposed=true;window.clearTimeout(abortTimer);controller.abort();window.clearTimeout(timeoutId);cancelAnimationFrame(id);ro.disconnect();const materials=new Set<THREE.Material>();scene.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.Points||o instanceof THREE.LineSegments){o.geometry.dispose();(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>materials.add(m));}});materials.forEach(m=>m.dispose());renderer.dispose();renderer.domElement.remove();};
 },[]);
 return <div className="pg-campus-flight"><div className="pg-campus-render" ref={host}/><div className="pg-campus-caption"><span>01 / WHERE IT ALL BEGAN</span><strong>Democritus University of Thrace</strong><p>Every journey begins somewhere.</p><small>{status}</small><small>SIMULATED GNSS · {telemetry.lat.toFixed(5)}° N / {telemetry.lon.toFixed(5)}° E · {telemetry.alt.toFixed(0)} m above model ground · {telemetry.points} synthetic returns</small><small><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a> · virtual flight, not live drone footage</small></div></div>;
}
