import { AIRFRAME_INERTIA, AIRFRAME_MASS } from "./rigidBodyMechanics";

// Isolated small-angle drop rig. World Y is up. Angles here are right-handed
// rotations about X and Z, not the flight controller's Euler coordinates.
const feet = [[-.25,-.2],[-.25,.2],[.25,-.2],[.25,.2]] as const;
const height = .18, stiffness = 1800, damping = 38, friction = .65;
const mass = AIRFRAME_MASS, weight = mass * 9.81;
export const staticCompressionM = weight / (feet.length * stiffness);

export function landingGearDrop(speed: number, tiltZ = 0, lateral = 0, hz = 960) {
  if (![speed, tiltZ, lateral, hz].every(Number.isFinite) || speed < 0 ||
      speed > 2 || Math.abs(tiltZ) > .12 || Math.abs(lateral) > 1 ||
      !Number.isInteger(hz) || hz < 480 || hz > 7680) throw RangeError("Outside drop rig envelope");
  const dt = 1 / hz;
  let y = height + .25 * Math.abs(tiltZ), vy = -speed, vx = lateral;
  let rx = 0, rz = tiltZ, wx = 0, wz = 0;
  let peakCompressionM = 0, peakForceN = 0, peakMomentNm = 0, maxReboundMps = 0;
  const loads = [0,0,0,0];
  for (let step = 0; step < 2 * hz; step++) {
    let normal = 0, mx = 0, mz = 0;
    for (const [i,[x,z]] of feet.entries()) {
      const compression = height - y - x * rz + z * rx;
      const rate = -(vy + x * wz - z * wx);
      const force = compression >= 0 ? Math.max(0, stiffness * compression + damping * rate) : 0;
      loads[i] = force;
      normal += force;
      mx -= z * force;
      mz += x * force;
      peakCompressionM = Math.max(peakCompressionM, compression);
    }
    // One planar tangential constraint. Include the pitch lever arm in
    // effective inverse mass so a friction impulse cannot reverse slip.
    const slip = vx + height * wz;
    const stopForce = -slip / (dt * (1 / mass + height ** 2 / AIRFRAME_INERTIA.z));
    const fx = Math.max(-friction * normal, Math.min(friction * normal, stopForce));
    mz += height * fx;
    peakForceN = Math.max(peakForceN, normal);
    peakMomentNm = Math.max(peakMomentNm, Math.hypot(mx,mz));
    vy += dt * (normal - weight) / mass;
    vx += dt * fx / mass;
    wx += dt * mx / AIRFRAME_INERTIA.x;
    wz += dt * mz / AIRFRAME_INERTIA.z;
    y += dt * vy;
    rx += dt * wx;
    rz += dt * wz;
    maxReboundMps = Math.max(maxReboundMps, vy);
  }
  return { speed, tiltZ, lateral, hz, kineticJ: mass * (speed ** 2 + lateral ** 2) / 2,
    peakCompressionM, peakForceN, peakMomentNm, maxReboundMps, loads,
    settledCompressionM: height - y, finalSpeedMps: Math.hypot(vx,vy), finalTilt: Math.hypot(rx,rz) };
}
