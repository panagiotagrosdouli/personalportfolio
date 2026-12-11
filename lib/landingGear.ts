import {AIRFRAME_MASS,bodyRates,cross,integrateAttitude,type BodyVector} from "./rigidBodyMechanics";
import type {QuadrotorDynamicsState} from "./dronePhysics";

export const feet = [[-.25,-.2],[-.25,.2],[.25,-.2],[.25,.2]] as const;
export const height=.18, stiffness=1800, damping=38, friction=.65;
const dot=(a:BodyVector,b:BodyVector)=>a.x*b.x+a.y*b.y+a.z*b.z;

/** The ground reference is the centre height at uncompressed level support.
 * Integrate external acceleration and body torque once, alongside the foot forces.
 * Column vectors below implement Ry(yaw) Rz(-roll) Rx(pitch).
 */
export function advanceLandingGear(s:QuadrotorDynamicsState,ground:number,external:BodyVector,
  drive:BodyVector,h:number,steps=16){
 const dt=h/steps, v=s.velocity, p=s.position;
 let continuousSupport=0;
 let impulse=0,peakForce=0,peakSpeed=0,compression=0,support=0,firstNormal=0;
 for(let i=0;i<steps;i++){
  const c=Math.cos(s.yaw),d=Math.sin(s.yaw),r=Math.cos(s.roll),q=Math.sin(s.roll),a=Math.cos(s.pitch),b=Math.sin(s.pitch);
  const X={x:c*r,y:-q,z:-d*r};
  const Y={x:c*q*a+d*b,y:r*a,z:-d*q*a+c*b};
  const Z={x:-c*q*b+d*a,y:-r*b,z:d*q*b+c*a};
  const n={x:X.y,y:Y.y,z:Z.y};
  const local={x:dot(v,X),y:dot(v,Y),z:dot(v,Z)};
  const rates={roll:s.rollRate,pitch:s.pitchRate,yaw:s.yawRate};
  const w=bodyRates(s,rates), torque={...drive};
  let fx=0,fy=0,fz=0,normal=0;
  support=0;
  for(const [x,z] of feet){
   const foot={x,y:-height,z};
   const depth=ground-height-p.y-dot(foot,n);
   if(depth<0)continue;
   compression=Math.max(compression,depth);
   const u=cross(w,foot);
   u.x+=local.x;u.y+=local.y;u.z+=local.z;
   const vn=dot(u,n);
   const load=Math.max(0,stiffness*depth-damping*vn);
   if(!load)continue;
   if(!normal&&!impulse)firstNormal=Math.max(0,-v.y);
   support++;normal+=load;
   peakSpeed=Math.max(peakSpeed,Math.hypot(v.x,v.y,v.z),Math.hypot(u.x,u.y,u.z));
   const tx=u.x-vn*n.x,ty=u.y-vn*n.y,tz=u.z-vn*n.z;
   // Regularized Coulomb friction, linear below 2 cm/s to avoid sign chatter.
   const k=friction*load/Math.max(.02,Math.hypot(tx,ty,tz));
   const f={x:load*n.x-k*tx,y:load*n.y-k*ty,z:load*n.z-k*tz};
   fx+=f.x;fy+=f.y;fz+=f.z;
   const m=cross(foot,f);
   torque.x+=m.x;torque.y+=m.y;torque.z+=m.z;
  }
  continuousSupport=support===4?continuousSupport+1:0;
  impulse+=normal*dt;peakForce=Math.max(peakForce,normal);
  v.x+=dt*(external.x+(X.x*fx+Y.x*fy+Z.x*fz)/AIRFRAME_MASS);
  v.y+=dt*(external.y+normal/AIRFRAME_MASS);
  v.z+=dt*(external.z+(X.z*fx+Y.z*fy+Z.z*fz)/AIRFRAME_MASS);
  p.x+=dt*v.x;p.y+=dt*v.y;p.z+=dt*v.z;
  const next=integrateAttitude(s,rates,torque,dt);
  s.roll=next.attitude.roll;s.pitch=next.attitude.pitch;s.yaw=next.attitude.yaw;
  s.rollRate=next.rates.roll;s.pitchRate=next.rates.pitch;s.yawRate=next.rates.yaw;
 }
 return {supportDuration:continuousSupport*dt,impulse,peakForce,peakSpeed,compression,support,firstNormal};
}
