/** Illustrative rigid-body parameters in a unit-scale world.
 * Inertia is chosen to preserve the established low-angle motor authority;
 * these are not identified parameters of a real aircraft. Y is vertical.
 * R = Ry(yaw) Rz(-roll) Rx(pitch), matching Three.js YZX rotation order.
 */
export type BodyVector={x:number;y:number;z:number};
export type Attitude={roll:number;pitch:number;yaw:number};
export const AIRFRAME_MASS=1.6;
export const ARM_X=.51,ARM_Z=.46;
export const MAX_TOTAL_THRUST=AIRFRAME_MASS*9.81*2.15;
export const AIRFRAME_INERTIA={x:MAX_TOTAL_THRUST*ARM_Z/125,y:.21,z:MAX_TOTAL_THRUST*ARM_X/125};
export const MAX_REACTION_TORQUE=AIRFRAME_INERTIA.y*22;
const I=AIRFRAME_INERTIA;
export function cross(a:BodyVector,b:BodyVector):BodyVector{
 return {x:a.y*b.z-a.z*b.y,y:a.z*b.x-a.x*b.z,z:a.x*b.y-a.y*b.x};
}
export function bodyRates(a:Attitude,r:Attitude):BodyVector{
 const sr=Math.sin(a.roll),cr=Math.cos(a.roll),sp=Math.sin(a.pitch),cp=Math.cos(a.pitch);
 return {x:r.pitch-r.yaw*sr,y:r.yaw*cr*cp-r.roll*sp,z:-r.yaw*cr*sp-r.roll*cp};
}
export function eulerRates(a:Attitude,w:BodyVector):Attitude{
 const cr=Math.cos(a.roll),sp=Math.sin(a.pitch),cp=Math.cos(a.pitch);
 // The flight controller operates far from the YZX chart singularity.
 const yaw=(w.y*cp-w.z*sp)/(Math.abs(cr)<1e-6?Math.sign(cr||1)*1e-6:cr);
 return {roll:-w.y*sp-w.z*cp,pitch:w.x+yaw*Math.sin(a.roll),yaw};
}
export function angularMomentum(w:BodyVector):BodyVector{return {x:I.x*w.x,y:I.y*w.y,z:I.z*w.z};}
export function angularAcceleration(w:BodyVector,torque:BodyVector):BodyVector{
 const g=cross(w,angularMomentum(w));
 return {x:(torque.x-g.x)/I.x,y:(torque.y-g.y)/I.y,z:(torque.z-g.z)/I.z};
}
/** Computed torque: transform Euler acceleration command into body angular
 * acceleration, including Jdot*qdot and gyroscopic coupling. Motor lag and
 * mixer saturation still constrain the torque actually applied. */
export function attitudeTorque(a:Attitude,r:Attitude,command:Attitude):BodyVector{
 const w=bodyRates(a,r),b=bodyRates(a,command),sr=Math.sin(a.roll),cr=Math.cos(a.roll),sp=Math.sin(a.pitch),cp=Math.cos(a.pitch);
 const dx=-r.yaw*cr*r.roll;
 const dy=-r.yaw*sr*r.roll*cp-r.yaw*cr*sp*r.pitch-r.roll*cp*r.pitch;
 const dz=r.yaw*sr*r.roll*sp-r.yaw*cr*cp*r.pitch+r.roll*sp*r.pitch;
 const g=cross(w,angularMomentum(w));
 return {x:I.x*(b.x+dx)+g.x,y:I.y*(b.y+dy)+g.y,z:I.z*(b.z+dz)+g.z};
}
export function integrateAttitude(a:Attitude,r:Attitude,torque:BodyVector,dt:number){
 const w=bodyRates(a,r),d=angularAcceleration(w,torque);
 const mid={x:w.x+.5*dt*d.x,y:w.y+.5*dt*d.y,z:w.z+.5*dt*d.z};
 const dm=angularAcceleration(mid,torque),next={x:w.x+dt*dm.x,y:w.y+dt*dm.y,z:w.z+dt*dm.z};
 const half={roll:a.roll+.5*dt*r.roll,pitch:a.pitch+.5*dt*r.pitch,yaw:a.yaw+.5*dt*r.yaw};
 const rate=eulerRates(half,mid);
 const attitude={roll:a.roll+dt*rate.roll,pitch:a.pitch+dt*rate.pitch,yaw:a.yaw+dt*rate.yaw};
 return {attitude,rates:eulerRates(attitude,next)};
}
/** Quadratic plus linear translational drag, expressed as acceleration. */
export function dragCoefficient(speed:number){return .32+.012*Math.max(0,speed);}
/** Inelastic contact with a Coulomb-limited tangential impulse.
 * Normal impulse is per unit mass; an upward velocity is never cancelled. */
export function groundContact(velocity:BodyVector,mu=.65){
 const normalImpulse=Math.max(0,-velocity.y),speed=Math.hypot(velocity.x,velocity.z),tangentImpulse=Math.min(speed,mu*normalImpulse);
 const scale=speed>0?1-tangentImpulse/speed:0;
 return {velocity:{x:velocity.x*scale,y:Math.max(0,velocity.y),z:velocity.z*scale},normalImpulse,tangentImpulse};
}
