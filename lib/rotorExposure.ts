/** Display-only approximation of exposure integration for two rotor blades.
 * The virtual shutter is 1/60 s; angular velocity comes from the simulator.
 * This is not a calibrated camera or temporal-reprojection motion blur. */
export function rotorExposure(angularVelocity:number,shutterSeconds=1/60){
 const speed=Number.isFinite(angularVelocity)?Math.abs(angularVelocity):0;
 const shutter=Number.isFinite(shutterSeconds)?Math.max(0,shutterSeconds):0;
 const sweptAngle=speed*shutter;
 const t=Math.max(0,Math.min(1,(sweptAngle-.15)/1.45));
 const blend=t*t*(3-2*t);
 return {sharpOpacity:1-blend,sweepOpacity:.16*blend,sweptAngle};
}
