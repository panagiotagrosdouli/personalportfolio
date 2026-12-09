/** Illustrative differential-drive parameters. Scene-scaled model,
 * not TurtleBot3 manufacturer specifications. */
export const GROUND_MASS=3;
export const GROUND_TRACK=.72;
export const WHEEL_RADIUS=.17;
export const WHEEL_INERTIA=.018;
export const GROUND_YAW_INERTIA=GROUND_MASS*(GROUND_TRACK/2)**2;
export const MAX_WHEEL_TORQUE=3.2;
export const DEFAULT_FRICTION=.95;
export const WHEEL_NORMAL_FORCE=GROUND_MASS*9.81/2;
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
/** Couple a speed-controlled shaft to the contact velocity of one side
 * of an equivalent two-contact rigid body. Torque = I*alpha + r*F;
 * force is limited by both the Coulomb cone and the motor torque budget.
 * The two-side equivalent inertia gives m*dv=FL+FR and
 * Iz*d(heading rate)=(FL-FR)*track/2 in the map's handedness. */
export function resolveWheelContact(previous:number,target:number,shaftAcceleration:number,dt:number,friction:number){
 const mu=Number.isFinite(friction)?clamp(friction,0,1.5):DEFAULT_FRICTION;
 if(!Number.isFinite(dt)||dt<=0)return {speed:previous,traction:0,torque:0};
 const inertialTorque=WHEEL_INERTIA*shaftAcceleration/WHEEL_RADIUS;
 const bound=mu*WHEEL_NORMAL_FORCE;
 const lower=Math.max(-bound,(-MAX_WHEEL_TORQUE-inertialTorque)/WHEEL_RADIUS);
 const upper=Math.min(bound,(MAX_WHEEL_TORQUE-inertialTorque)/WHEEL_RADIUS);
 const wanted=(target-previous)*GROUND_MASS/(2*dt);
 const force=clamp(wanted,lower,upper);
 const speed=force===wanted?target:previous+2*force*dt/GROUND_MASS;
 return {speed,traction:force,torque:inertialTorque+WHEEL_RADIUS*force};
}
