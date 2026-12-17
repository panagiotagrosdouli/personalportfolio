import * as THREE from "three";
import {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js";
import type {RobotRig,RobotJoint} from "./icubModel";
import {batchRigidAndroidMeshes} from "./androidMeshBatch";
import {sampleHumanoidRoute,type HumanoidRoutePlan} from "./humanoidRoute";
import {ANDROID_HIP_OFFSET,ANDROID_THIGH,ANDROID_SHIN,ANDROID_ANKLE_HEIGHT,ANDROID_HIP_ROOT_HEIGHT,ANDROID_SOLE_WIDTH,ANDROID_SOLE_LENGTH,ANDROID_SOLE_THICKNESS,ANDROID_SOLE_Z,ANDROID_SOLE_Y,ANDROID_SOLE_POINTS} from "./humanoidGeometry";
import {balanceSample,DYNAMIC_APPROACH_DURATION,portraitClockStep} from "./humanoidBalance";

// Original, life-size kinematic android. Geometry is real 3-D, not a billboard.
// Front is +Z; all articulated groups use anatomical local pivots.
export function createAndroid():RobotRig{
 const root=new THREE.Group();root.name="PG articulated android";
 const joints=new Map<string,RobotJoint>();
 const shell=new THREE.MeshPhysicalMaterial({color:0xe1e4e0,metalness:.22,roughness:.36,clearcoat:.30,clearcoatRoughness:.24});
 const metal=new THREE.MeshStandardMaterial({color:0x7d8b91,metalness:.72,roughness:.32});
 const dark=new THREE.MeshStandardMaterial({color:0x222a30,metalness:.25,roughness:.55});
 const rubber=new THREE.MeshStandardMaterial({color:0x151b20,roughness:.9});
 const gasket=new THREE.MeshStandardMaterial({color:0x4c5c62,roughness:.84,metalness:.08});
 const optic=new THREE.MeshPhysicalMaterial({color:0x172b33,metalness:.5,roughness:.13,clearcoat:1});
 const light=new THREE.MeshStandardMaterial({color:0x8bc4c1,emissive:0x347e82,emissiveIntensity:.23,roughness:.4});
 const sphere=new THREE.SphereGeometry(1,24,16), cylinder=new THREE.CylinderGeometry(1,1,1,20), ring=new THREE.TorusGeometry(1,.12,8,24);
 const mesh=(p:THREE.Object3D,g:THREE.BufferGeometry,m:THREE.Material,x:number,y:number,z:number,sx:number,sy:number,sz:number)=>{
  const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;o.receiveShadow=true;p.add(o);return o;
 };
 const ell=(p:THREE.Object3D,m:THREE.Material,x:number,y:number,z:number,sx:number,sy:number,sz:number)=>mesh(p,sphere,m,x,y,z,sx,sy,sz);
 const tube=(p:THREE.Object3D,m:THREE.Material,x:number,y:number,z:number,r:number,h:number)=>mesh(p,cylinder,m,x,y,z,r,h,r);
 const pivot=(p:THREE.Object3D,name:string,x:number,y:number,z:number,axis:[number,number,number],lower:number,upper:number)=>{
  const node=new THREE.Group();node.name=name;node.position.set(x,y,z);p.add(node);joints.set(name,{name,node,axis:new THREE.Vector3(...axis),lower,upper});return node;
 };
 // Tapered cross-sections form actual industrial shell panels, rather than
 // overlapping ellipsoids. Round bevels catch the environmental lighting.
 const armor=(p:THREE.Object3D,x:number,y:number,z:number,w:number,h:number,d:number,taper=.77)=>{
  const outline=new THREE.Shape();
  outline.moveTo(-w*.5,h*.31);outline.lineTo(-w*.37,h*.5);
  outline.lineTo(w*.37,h*.5);outline.lineTo(w*.5,h*.31);
  outline.lineTo(w*.5*taper,-h*.34);outline.lineTo(w*.32*taper,-h*.5);
  outline.lineTo(-w*.32*taper,-h*.5);outline.lineTo(-w*.5*taper,-h*.34);outline.closePath();
  const g=new THREE.ExtrudeGeometry(outline,{depth:d,bevelEnabled:true,bevelSize:.008,bevelThickness:.006,bevelSegments:3,steps:1});
  g.translate(0,0,-d/2);
  return mesh(p,g,shell,x,y,z,1,1,1);
 };
 const smallBolt=new THREE.CylinderGeometry(.003,.003,.003,8);
 const bolt=(p:THREE.Object3D,x:number,y:number,z:number)=>{
  const o=mesh(p,smallBolt,metal,x,y,z,1,1,1);o.rotation.x=Math.PI/2;
 };
 const rounded=(p:THREE.Object3D,m:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number,r:number)=>
  mesh(p,new RoundedBoxGeometry(w,h,d,3,r),m,x,y,z,1,1,1);
 const motor=(p:THREE.Object3D,r:number)=>{
  ell(p,dark,0,0,0,r,r,r);
  const cap=tube(p,metal,r*.8,0,0,r*.78,r*.3);cap.rotation.z=Math.PI/2;
  const seal=mesh(p,ring,metal,r*.97,0,0,r*.54,r*.54,r*.54);seal.rotation.y=Math.PI/2;
  const axle=tube(p,metal,-r*.85,0,0,r*.56,r*.22);axle.rotation.z=Math.PI/2;
  const hub=tube(p,dark,r*1.03,0,0,r*.32,r*.10);hub.rotation.z=Math.PI/2;
  // Recessed-looking actuator fasteners: rigid to this joint, within the cap radius.
  for(let i=0;i<4;i++){const a=i*Math.PI/2;const screw=tube(p,gasket,r*.964,Math.sin(a)*r*.60,Math.cos(a)*r*.60,r*.095,r*.065);screw.rotation.z=Math.PI/2;}
 };
 // Segmented waist, torso armor and sensor module.
 ell(root,dark,0,.98,0,.18,.12,.12);
 ell(root,shell,0,.96,.045,.18,.10,.10);
 for(let i=0;i<4;i++)tube(root,i%2?metal:rubber,0,1.04+i*.035,0,.087,.025);
 ell(root,dark,0,1.29,0,.225,.22,.13);
 for(const side of [-1,1]){
  const panel=armor(root,side*.109,1.335,.108,.185,.245,.072,.77);panel.rotation.z=side*.10;
  armor(root,side*.091,1.17,.083,.15,.088,.058,.85);
  bolt(root,side*.16,1.40,.153);bolt(root,side*.055,1.40,.153);
  for(let i=0;i<3;i++)rounded(root,dark,side*.114,1.176+i*.014,.118,.053,.005,.006,.002);
  armor(root,side*.101,1.31,-.105,.18,.26,.055,.8);
  for(let i=0;i<3;i++)rounded(root,gasket,side*.106,1.29+i*.018,-.133,.075,.007,.006,.002);
 }
 ell(root,optic,0,1.39,.151,.044,.026,.012);
 for(const x of [-.018,.018])ell(root,light,x,1.39,.162,.006,.006,.004);
 ell(root,metal,0,1.22,.13,.035,.035,.014);
 const chestRing=mesh(root,ring,light,0,1.22,.15,.023,.023,.009);
 chestRing.castShadow=false;
 rounded(root,dark,0,1.30,-.138,.105,.18,.035,.018);
 for(let i=0;i<5;i++)rounded(root,metal,0,1.24+i*.025,-.159,.075,.009,.006,.002);
 // Independent neck yaw and pitch, with optical eyes and split face panels.
 tube(root,metal,0,1.49,0,.045,.11);
 const yaw=pivot(root,"neck_yaw",0,1.53,0,[0,1,0],-.55,.55);
 const head=pivot(yaw,"neck_pitch",0,0,0,[1,0,0],-.3,.3);
 // A clearly non-human optical sensor head: a smoked visor, paired
 // optical modules and restrained indicators instead of a cartoon face.
 const faceShell=new THREE.MeshPhysicalMaterial({color:0xe1e4e0,metalness:.17,roughness:.36,clearcoat:.28});
 const visor=new THREE.MeshPhysicalMaterial({color:0x243239,metalness:.28,roughness:.27,clearcoat:.35});
 const glow=new THREE.MeshStandardMaterial({color:0xa8d7ce,emissive:0x6bb4a8,emissiveIntensity:.19,roughness:.48});
 rounded(head,faceShell,0,.137,-.009,.238,.267,.218,.087);
 rounded(head,visor,0,.145,.092,.203,.157,.041,.045);
 for(const side of [-1,1]){
  ell(head,faceShell,side*.116,.138,-.008,.018,.042,.044);
  const eye=pivot(head,side<0?"left_eye":"right_eye",side*.047,.166,.117,[0,1,0],-.22,.22);
  const bezel=mesh(eye,ring,metal,0,0,.002,.023,.023,.010);bezel.name="optical-bezel";
  const lens=ell(eye,optic,0,0,.004,.018,.018,.009);lens.name="optical-lens";
  const indicator=rounded(eye,glow,0,-.024,.008,.024,.004,.004,.001);indicator.name="sensor-indicator";
  // Retain the joint contract; the visor itself masks the lid during a blink.
  const lid=pivot(head,side<0?"left_lid":"right_lid",side*.047,.184,.128,[1,0,0],0,.85);
  rounded(lid,visor,0,.012,0,.035,.023,.008,.006);
 }
 // No anthropomorphic mouth: retain the jaw pivot for rig compatibility.
 root.userData.faceDesign="paired-optical-sensors";
 root.userData.materialDesign="neutral-industrial-shell";
 root.userData.mechanicalDetail="actuator-fasteners-and-panel-vents";
 pivot(head,"jaw_open",0,.055,.035,[1,0,0],0,.24);
 for(const side of [-1,1]){
  const n=side<0?"l":"r";
  const shoulder=pivot(root,n+"_shoulder_pitch",side*.245,1.39,0,[1,0,0],-1.6,.6);
  const arm=pivot(shoulder,n+"_shoulder_roll",0,0,0,[0,0,1],-1.3,1.3);
  motor(arm,.078);
  ell(arm,shell,side*.025,-.035,0,.081,.094,.08);
  tube(arm,metal,0,-.153,0,.035,.22);
  armor(arm,side*.010,-.15,.037,.089,.165,.045,.80);
  armor(arm,0,-.15,-.039,.078,.152,.025,.78);
  bolt(arm,side*.024,-.095,.066);bolt(arm,side*.021,-.207,.066);
  const elbow=pivot(arm,n+"_elbow",0,-.265,0,[1,0,0],-2.25,.05);
  motor(elbow,.047);
  tube(elbow,metal,0,-.105,0,.026,.18);
  armor(elbow,0,-.111,.033,.091,.147,.044,.74);
  tube(elbow,metal,side*.035,-.106,-.025,.009,.139);
  rounded(elbow,dark,0,-.103,.061,.035,.035,.006,.005);
  rounded(elbow,light,0,-.103,.065,.021,.005,.003,.001);
  for(let i=0;i<3;i++)rounded(elbow,gasket,0,-.143-i*.012,.056,.038,.004,.005,.001);
  const hand=pivot(elbow,n+"_wrist_pitch",0,-.215,0,[1,0,0],-.6,.6);
  ell(hand,dark,0,-.045,0,.045,.055,.023);
  ell(hand,shell,0,-.035,-.013,.044,.039,.017);
  for(let i=0;i<4;i++){
   const x=(i-1.5)*.021,len=i===0||i===3?.052:.064;
   const finger=pivot(hand,n+"_finger_"+i,x,-.083,0,[1,0,0],0,1.15);
   ell(finger,metal,0,-len*.24,0,.009,len*.27,.01);
   const tip=pivot(finger,n+"_tip_"+i,0,-len*.52,0,[1,0,0],0,1.15);
   ell(tip,shell,0,-len*.23,0,.008,len*.27,.009);
  }
  const thumb=pivot(hand,n+"_thumb",side*-.047,-.034,0,[0,0,1],-.6,.6);
  ell(thumb,metal,side*-.012,-.025,0,.012,.035,.012);
  const hipYaw=pivot(root,n+"_hip_yaw",side*ANDROID_HIP_OFFSET,ANDROID_HIP_ROOT_HEIGHT,0,[0,1,0],-.7,.7);
  const hipRoll=pivot(hipYaw,n+"_hip_roll",0,0,0,[0,0,1],-.24,.24);
  const hip=pivot(hipRoll,n+"_hip",0,0,0,[1,0,0],-.7,.7);motor(hip,.083);
  tube(hip,metal,0,-.21,0,.045,.33);
  armor(hip,0,-.18,.054,.143,.272,.072,.72);
  armor(hip,0,-.19,-.048,.115,.245,.038,.72);
  tube(hip,metal,side*.048,-.20,-.026,.012,.22);
  bolt(hip,side*.042,-.085,.098);bolt(hip,side*.039,-.27,.098);
  const knee=pivot(hip,n+"_knee",0,-ANDROID_THIGH,0,[1,0,0],0,1.4);motor(knee,.065);
  tube(knee,metal,0,-.19,0,.035,.31);
  armor(knee,0,-.17,.05,.108,.255,.057,.69);
  tube(knee,metal,side*.034,-.181,-.037,.013,.235);
  rounded(knee,dark,0,-.12,.084,.034,.064,.006,.004);
  for(let i=0;i<3;i++)rounded(knee,metal,0,-.105-i*.016,.088,.025,.004,.002,.001);
  const ankle=pivot(knee,n+"_ankle",0,-ANDROID_SHIN,0,[1,0,0],-.65,.65);motor(ankle,.042);
  const sole=pivot(ankle,n+"_ankle_roll",0,0,0,[0,0,1],-.24,.24);
  rounded(sole,rubber,0,ANDROID_SOLE_Y,ANDROID_SOLE_Z,ANDROID_SOLE_WIDTH,ANDROID_SOLE_THICKNESS,ANDROID_SOLE_LENGTH,.014);
  rounded(sole,shell,0,-.058,.062,.131,.057,.23,.023);
  for(const z of [-.03,.03,.09,.15])rounded(sole,dark,0,-ANDROID_ANKLE_HEIGHT+.003,z,.116,.006,.013,.002);
 }
 batchRigidAndroidMeshes(root);
 return {root,joints};
}
// Short, scripted approach using sagittal two-link inverse kinematics.
export const ANDROID_APPROACH_DURATION=2.4;
const STEP_TIME=.6,THIGH=ANDROID_THIGH,SHIN=ANDROID_SHIN;
export function androidApproachPose(time:number,balanced=false){
 const t=THREE.MathUtils.clamp(time,0,ANDROID_APPROACH_DURATION);
 const step=Math.min(3,Math.floor(t/STEP_TIME)),u=THREE.MathUtils.clamp((t-step*STEP_TIME)/STEP_TIME,0,1);
 const smooth=u*u*u*(10+u*(-15+6*u));
 // Each swing moves one foot from its previous planted world position.
 // First and last steps are half-strides, so both feet finish together.
 const feet=[0,0],lift=[0,0];
 const endpoints=[.18,.36,.54,.54];
 for(let i=0;i<step;i++)feet[i%2]=endpoints[i];
 const side=step%2;
 feet[side]=THREE.MathUtils.lerp(feet[side],endpoints[step],smooth);
 lift[side]=.055*Math.sin(Math.PI*u)**4;
 const forward=(feet[0]+feet[1])/2;
 // A bounded pelvis shift toward the stance foot; zero at step boundaries.
 // This is a kinematic support strategy, not a dynamic ZMP controller.
 const lateral=balanced?(side===0?1:-1)*.067*Math.sin(Math.PI*u)**2:0;
 const desiredHeight=.765+.025*THREE.MathUtils.smootherstep(t,2.1,2.4);
 // Limit pelvis height by both leg reach envelopes, including stance.
 const reach=THIGH+SHIN-1e-6;
 const hipHeight=Math.min(desiredHeight,...feet.map((foot,i)=>lift[i]+Math.sqrt(Math.max(0,reach**2-(foot-forward)**2-lateral*lateral))));
 const solve=(foot:number,h:number)=>{
  const z=foot-forward,vertical=hipHeight-h,y=Math.hypot(vertical,lateral);
  const roll=Math.atan2(-lateral,vertical);
  const d=THREE.MathUtils.clamp(Math.hypot(y,z),.01,THIGH+SHIN-1e-6);
  const knee=Math.PI-Math.acos(THREE.MathUtils.clamp((THIGH**2+SHIN**2-d*d)/(2*THIGH*SHIN),-1,1));
  const hip=Math.atan2(-z,y)-Math.acos(THREE.MathUtils.clamp((THIGH**2+d*d-SHIN**2)/(2*THIGH*d),-1,1));
  return {hip,knee,ankle:-(hip+knee),roll,ankleRoll:-roll};
 };
 return {forward,hipHeight,feet,lift,lateral,left:solve(feet[0],lift[0]),right:solve(feet[1],lift[1]),swing:Math.sin(t/STEP_TIME*Math.PI)*Math.sin(Math.PI*t/ANDROID_APPROACH_DURATION)};
}
/** Live approach: COM reference dynamically planned, then mapped
 * to the existing two-link IK. */
export function androidDynamicApproachPose(time:number){
 const planned=balanceSample(time),{feet,lift,lateral,forward}=planned;
 const desiredHeight=.79-.025*THREE.MathUtils.smootherstep(planned.time,0,.65)+.025*THREE.MathUtils.smootherstep(planned.time,DYNAMIC_APPROACH_DURATION-.65,DYNAMIC_APPROACH_DURATION);
 const reach=THIGH+SHIN-1e-6;
 const hipHeight=Math.min(desiredHeight,...feet.map((foot,i)=>lift[i]+Math.sqrt(Math.max(0,reach**2-(foot-forward)**2-lateral*lateral))));
 const solve=(foot:number,h:number)=>{
  const z=foot-forward,vertical=hipHeight-h,y=Math.hypot(vertical,lateral);
  const roll=Math.atan2(-lateral,vertical);
  const d=THREE.MathUtils.clamp(Math.hypot(y,z),.01,THIGH+SHIN-1e-6);
  const knee=Math.PI-Math.acos(THREE.MathUtils.clamp((THIGH**2+SHIN**2-d*d)/(2*THIGH*SHIN),-1,1));
  const hip=Math.atan2(-z,y)-Math.acos(THREE.MathUtils.clamp((THIGH**2+d*d-SHIN**2)/(2*THIGH*d),-1,1));
  return {hip,knee,ankle:-(hip+knee),roll,ankleRoll:-roll};
 };
 return {...planned,hipHeight,left:solve(feet[0],lift[0]),right:solve(feet[1],lift[1])};
}
const clocks=new WeakMap<RobotRig,{last:number;start:number;origin:THREE.Vector3;approach:number;gaze:number;head:number;vertical:number;blinkAt:number;blinkIndex:number}>();
const blinkIntervals=[3.7,5.1,2.9,4.6,6.2,3.3];
export type AndroidGesture="idle"|"nod"|"present-left"|"present-right"|"explain";
export function resetAndroidMotion(rig:RobotRig){clocks.delete(rig);rig.root.position.set(0,0,0);for(const j of rig.joints.values())j.node.quaternion.identity();}
export function animateAndroid(rig:RobotRig,time:number,attention:number,greeting:boolean,speaking=false,approach=false,jawTarget?:number,verticalAttention=0,gesture:AndroidGesture="idle",gestureTime=0){
 // Invalid presentation inputs must not poison the clock, root or joint
 // quaternions. Reject the entire frame; the next valid frame can resume
 // through the existing bounded clock step.
 if(![time,attention,verticalAttention,gestureTime].every(Number.isFinite)||time<0||(jawTarget!==undefined&&!Number.isFinite(jawTarget)))return false;
 const old=clocks.get(rig),elapsed=portraitClockStep(time-(old?.last??time-1/60)),dt=Math.min(.1,elapsed);
 const origin=old?.origin??rig.root.position.clone();
 const approachTime=approach?Math.min(DYNAMIC_APPROACH_DURATION,(old?.approach??0)+elapsed):DYNAMIC_APPROACH_DURATION;
 const walking=approach&&approachTime<DYNAMIC_APPROACH_DURATION;
 const start=greeting&&!walking?(old&&old.start>=0?old.start:time):-1;
 // Fast eyes lead a slower head turn, with bounded small fixation movements.
 const target=THREE.MathUtils.clamp(attention,-1,1);
 const gaze=THREE.MathUtils.lerp(old?.gaze??target,target,1-Math.exp(-14*dt));
 const head=THREE.MathUtils.lerp(old?.head??0,gaze,1-Math.exp(-3.2*dt));
 const vertical=THREE.MathUtils.lerp(old?.vertical??0,THREE.MathUtils.clamp(verticalAttention,-1,1),1-Math.exp(-4.2*dt));
 let blinkAt=old?.blinkAt??time+1.1,blinkIndex=old?.blinkIndex??0;
 if(time>blinkAt+.24){blinkAt=time+blinkIntervals[blinkIndex%blinkIntervals.length];blinkIndex++;}
 clocks.set(rig,{last:time,start,origin,approach:approachTime,gaze,head,vertical,blinkAt,blinkIndex});
 const t=Math.max(0,time-start);
 const wave=greeting&&!walking?THREE.MathUtils.smootherstep(t,0,.9)*(1-THREE.MathUtils.smootherstep(t,2.8,3.8)):0;
 const fixation=.012*Math.sin(time*1.6)+.006*Math.sin(time*4.3);
 const eyeTurn=THREE.MathUtils.clamp(.43*gaze-.28*head+fixation,-.20,.20);
 const targets:Record<string,number>={neck_yaw:head*.32,neck_pitch:.015*Math.sin(time*.73)+.01*Math.sin(time*1.2)+vertical*.13,left_eye:eyeTurn+.012,right_eye:eyeTurn-.012,
 r_shoulder_pitch:-.12-.72*wave+.012*Math.sin(time*1.1),r_shoulder_roll:.12+.75*wave,r_elbow:-.18-1.12*wave,r_wrist_pitch:.20*Math.sin(t*5.2-.35)*wave,
 l_shoulder_pitch:-.08,l_shoulder_roll:-.10,l_elbow:-.12};
 // Presentation gestures use bounded, eased joint targets; never override the walking reference.
 if(!walking&&!greeting&&gesture!=="idle"){
  const e=THREE.MathUtils.smootherstep(gestureTime,0,.35)*(1-THREE.MathUtils.smootherstep(gestureTime,2.1,2.8));
  if(gesture==="nod")targets.neck_pitch+=.13*e*Math.sin(gestureTime*5.2);
  if(gesture==="present-left"){targets.l_shoulder_pitch=-.28*e;targets.l_shoulder_roll=-.70*e;targets.l_elbow=-.65*e;targets.neck_yaw-=.12*e;}
  if(gesture==="present-right"){targets.r_shoulder_pitch=-.28*e;targets.r_shoulder_roll=.70*e;targets.r_elbow=-.65*e;targets.neck_yaw+=.12*e;}
  if(gesture==="explain"){targets.r_shoulder_pitch=-.35*e;targets.l_shoulder_pitch=-.28*e;targets.r_elbow=-.62*e;targets.l_elbow=-.50*e;targets.r_wrist_pitch=.10*e*Math.sin(gestureTime*4);}
 }
 // Small asymmetrical idle and speech gestures complement explicit commands.
 // Keep the gait and wave references authoritative, and all joints bounded.
 if(!walking&&!greeting){
  const breath=.012*Math.sin(time*1.9), emphasis=speaking&&gesture==="idle"?(.5+.5*Math.sin(time*2.7))**3:0;
  targets.l_shoulder_pitch+=breath-.10*emphasis;
  targets.r_shoulder_pitch+=breath-.15*emphasis;
  targets.r_elbow-=.16*emphasis;
  targets.l_elbow-=.09*emphasis;
  targets.neck_pitch+=.025*emphasis;
 }
 // Browser speech activity drives an approximate jaw envelope, not phoneme alignment.
 const speechEnvelope=speaking?(jawTarget??(.05+.15*Math.pow(Math.sin(time*11.7),2)*(.55+.45*Math.sin(time*3.1)**2))):0;
 const blinkPhase=time-blinkAt;
 const blink=.82*(blinkPhase<0||blinkPhase>.24?0:blinkPhase<.075?THREE.MathUtils.smootherstep(blinkPhase,0,.075):1-THREE.MathUtils.smootherstep(blinkPhase,.075,.24));
 targets.jaw_open=speechEnvelope;targets.left_lid=blink;targets.right_lid=blink;
 if(approach){
  const gait=androidDynamicApproachPose(approachTime);
  rig.root.userData.balanceModel="lipm-zmp-preview";rig.root.userData.support=gait.support;
  rig.root.userData.zmpX=gait.zmpX;rig.root.userData.zmpZ=gait.zmpZ;
  rig.root.position.set(origin.x+Math.sin(rig.root.rotation.y)*gait.forward+Math.cos(rig.root.rotation.y)*gait.lateral,origin.y+gait.hipHeight-.79,origin.z+Math.cos(rig.root.rotation.y)*gait.forward-Math.sin(rig.root.rotation.y)*gait.lateral);
  for(const [side,leg] of [["l",gait.left],["r",gait.right]] as const){
   targets[side+"_hip"]=leg.hip;targets[side+"_knee"]=leg.knee;targets[side+"_ankle"]=leg.ankle;targets[side+"_hip_roll"]=leg.roll;targets[side+"_ankle_roll"]=leg.ankleRoll;
  }
  if(walking){targets.l_shoulder_pitch=.20*gait.swing;targets.r_shoulder_pitch=-.20*gait.swing;targets.l_elbow=-.18;targets.r_elbow=-.18;}
 }
 const q=new THREE.Quaternion();
 for(const [name,j] of rig.joints){
  const digit=Number(name.at(-1));
  const finger=name.includes("_finger_")||name.includes("_tip_");
  const relaxed=finger?(.13+.035*(Number.isFinite(digit)?digit:0))*(1-wave)+.025*Math.sin(t*4.7-digit*.4)*wave:0;
  const angle=targets[name]??relaxed;
  q.setFromAxisAngle(j.axis,THREE.MathUtils.clamp(angle,j.lower,j.upper));
  if(approach&&/_(hip|knee|ankle|hip_roll|ankle_roll)$/.test(name))j.node.quaternion.copy(q);
  else {
   const fast=name.endsWith("_lid")||name.endsWith("_eye"),rate=fast?12:name==="jaw_open"?4.8:2.8;
   const angularDistance=j.node.quaternion.angleTo(q);
   const blend=1-Math.exp(-(name.endsWith("_lid")?38:name.endsWith("_eye")?20:8)*dt);
   j.node.quaternion.slerp(q,Math.min(blend,angularDistance>1e-8?rate*dt/angularDistance:1));
  }
 }
 return !walking&&greeting&&t>=3.8;
}

/** Apply the validated route reference to the actual authored rig.
 * Feet are fixed in the world during support; yaw changes are swing targets. */
export function applyHumanoidRoute(rig:RobotRig,plan:HumanoidRoutePlan,time:number){
 const p=sampleHumanoidRoute(plan,time);
 rig.root.position.set(p.center.x,p.hipHeight-ANDROID_THIGH-ANDROID_SHIN,p.center.z);rig.root.rotation.y=p.yaw;
 for(const [side,leg] of [["l",p.legs[0]],["r",p.legs[1]]] as const){
  for(const [name,value] of Object.entries({hip_yaw:leg.yaw,hip_roll:leg.roll,hip:leg.hip,knee:leg.knee,ankle:leg.ankle,ankle_roll:leg.ankleRoll})){
   const joint=rig.joints.get(side+"_"+name);if(joint)joint.node.quaternion.setFromAxisAngle(joint.axis,value);
  }
 }
 // Deterministic upper-body pose at every reference sample, including
 // terminal settle and arbitrary timeline seeks. Lower-body IK is untouched.
 const swing=p.step<plan.steps.length?THREE.MathUtils.clamp((p.lift[0]-p.lift[1])/.05,-1,1):0;
 for(const [side,direction] of [["l",-1],["r",1]] as const){
  for(const [name,value] of [["shoulder_pitch",direction*.18*swing],["elbow",-.12-.13*Math.abs(swing)]] as const){
   const joint=rig.joints.get(side+"_"+name);
   if(joint)joint.node.quaternion.setFromAxisAngle(joint.axis,THREE.MathUtils.clamp(value,joint.lower,joint.upper));
  }
 }
 rig.root.userData.balanceModel="world-frame-lipm-route";rig.root.userData.support=p.support;rig.root.userData.zmpX=p.zmp.x;rig.root.userData.zmpZ=p.zmp.z;
 return p;
}

/** Sample actual authored sole-frame points, not just ankle joint centers.
 * The rig's matrixWorld must be up to date. A reference alignment check;
 * not a force/contact measurement or proof of full articulated dynamics. */
export function sampleAndroidSoleError(rig:RobotRig,sample:ReturnType<typeof sampleHumanoidRoute>,side:number,scratch=new THREE.Vector3()){
 const joint=rig.joints.get(side===0?"l_ankle_roll":"r_ankle_roll"),foot=sample.feet[side];
 if(!joint||!foot)return Infinity;
 const c=Math.cos(foot.yaw),s=Math.sin(foot.yaw);let error=0;
 for(const [x,y,z] of ANDROID_SOLE_POINTS){
  scratch.set(x,y,z);joint.node.localToWorld(scratch);
  error=Math.max(error,Math.hypot(scratch.x-(foot.x+c*x+s*z),scratch.y-sample.lift[side],scratch.z-(foot.z-s*x+c*z)));
 }
 return error;
}
