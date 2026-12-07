import type { Vector3 } from "three";

// Illustrative scene units, not a calibrated aircraft or certified sensor.
export const AERIAL_SENSOR_RANGE = 80;
export function limitVelocityStep(current: Vector3, target: Vector3, dt: number, acceleration: number) {
  const dx = target.x-current.x, dy=target.y-current.y, dz=target.z-current.z;
  const distance=Math.hypot(dx,dy,dz);
  if (distance===0) return current;
  const fraction=Math.min(1,Math.max(0,dt)*Math.max(0,acceleration)/distance);
  return current.set(current.x+dx*fraction,current.y+dy*fraction,current.z+dz*fraction);
}
