/** Simulated stabilized downward RGB-D optics. This is a declared design
 * assumption, not a hardware camera calibration. The wide coverage retains
 * scene overlap over the documented 1-1.2 s constrained-renderer sampling
 * windows at the measured ~6.7 m/s survey speed. */
export const DOWNWARD_SENSOR_VERTICAL_FOV_DEG = 120;

export function focalPixelsFromVerticalFov(frameHeightPixels:number,verticalFovDegrees:number):number{
 if(!Number.isFinite(frameHeightPixels)||frameHeightPixels<=0||
    !Number.isFinite(verticalFovDegrees)||verticalFovDegrees<=0||verticalFovDegrees>=179)
  throw new RangeError("Invalid downward camera geometry");
 return frameHeightPixels/(2*Math.tan(verticalFovDegrees*Math.PI/360));
}

/** Pixel displacement predicted solely from a proposed velocity, sampling
 * interval and estimated height. Used to assess capture overlap, never as
 * a substitute for image-derived feature correspondences. */
export function expectedVerticalPixelTravel(speedMetersPerSecond:number,intervalSeconds:number,heightMeters:number,focalPixels:number):number{
 if(![speedMetersPerSecond,intervalSeconds,heightMeters,focalPixels].every(Number.isFinite)||
    speedMetersPerSecond<0||intervalSeconds<=0||heightMeters<=0||focalPixels<=0)
  throw new RangeError("Invalid image overlap estimate");
 return speedMetersPerSecond*intervalSeconds*focalPixels/heightMeters;
}
