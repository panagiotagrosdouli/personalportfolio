import {totalTilt,type FlightVector,type QuadrotorDynamicsState} from "./dronePhysics";
const norm=(a:FlightVector)=>Math.hypot(a.x,a.y,a.z);
const sub=(a:FlightVector,b:FlightVector)=>({x:a.x-b.x,y:a.y-b.y,z:a.z-b.z});
const scale=(a:FlightVector,k:number)=>({x:a.x*k,y:a.y*k,z:a.z*k});
const dot=(a:FlightVector,b:FlightVector)=>a.x*b.x+a.y*b.y+a.z*b.z;
export function segmentDistance(p:FlightVector,a:FlightVector,b:FlightVector){
 const v=sub(b,a),d=sub(p,a),u=Math.max(0,Math.min(1,dot(d,v)/Math.max(1e-12,dot(v,v))));return norm(sub(d,scale(v,u)));
}
export type FlightEvidence={samples:number;blockedSteps:number;simulatedSeconds:number;distanceM:number;routeCrossTrackRmseM:number|null;velocityTargetRmseMps:number|null;peakTiltDeg:number;peakYawRateDegS:number;peakSampledAccelerationMps2:number;peakSampledJerkMps3:number;energyWh:number;contactVerified:boolean};
export function createFlightDiagnostics(){return {samples:0,blockedSteps:0,simulatedSeconds:0,distanceM:0,crossTrackSum:0,velocityErrorSum:0,peakTiltDeg:0,peakYawRateDegS:0,peakSampledAccelerationMps2:0,peakSampledJerkMps3:0,previousAcceleration:undefined as FlightVector|undefined,previousInterval:0};}
export type FlightDiagnostics=ReturnType<typeof createFlightDiagnostics>;
/** Samples integrated state, not the presentation camera. Cross-track error
 * measures distance to the active polyline segment, not a timed reference.
 * Acceleration and jerk are finite differences at actual sample intervals.
 * Collision rollback steps are counted separately, not treated as acceleration. */
export function sampleFlight(d:FlightDiagnostics,before:{position:FlightVector;velocity:FlightVector;simulationTime:number},after:QuadrotorDynamicsState,target:FlightVector,legStart:FlightVector,legEnd:FlightVector,blocked:boolean){
 const dt=after.simulationTime-before.simulationTime;if(!Number.isFinite(dt)||dt<=0)return;
 d.simulatedSeconds+=dt;
 if(blocked){d.blockedSteps++;d.previousAcceleration=undefined;return;}
 const acceleration=scale(sub(after.velocity,before.velocity),1/dt);
 d.samples++;d.distanceM+=norm(sub(after.position,before.position));d.crossTrackSum+=segmentDistance(after.position,legStart,legEnd)**2;d.velocityErrorSum+=norm(sub(after.velocity,target))**2;
 d.peakTiltDeg=Math.max(d.peakTiltDeg,totalTilt(after.roll,after.pitch)*180/Math.PI);d.peakYawRateDegS=Math.max(d.peakYawRateDegS,Math.abs(after.yawRate)*180/Math.PI);
 d.peakSampledAccelerationMps2=Math.max(d.peakSampledAccelerationMps2,norm(acceleration));
 if(d.previousAcceleration)d.peakSampledJerkMps3=Math.max(d.peakSampledJerkMps3,norm(sub(acceleration,d.previousAcceleration))/((dt+d.previousInterval)/2));
 d.previousAcceleration=acceleration;d.previousInterval=dt;
}
export function summarizeFlight(d:FlightDiagnostics,energyWh:number,contactVerified:boolean):FlightEvidence{
 return {samples:d.samples,blockedSteps:d.blockedSteps,simulatedSeconds:d.simulatedSeconds,distanceM:d.distanceM,routeCrossTrackRmseM:d.samples?Math.sqrt(d.crossTrackSum/d.samples):null,velocityTargetRmseMps:d.samples?Math.sqrt(d.velocityErrorSum/d.samples):null,peakTiltDeg:d.peakTiltDeg,peakYawRateDegS:d.peakYawRateDegS,peakSampledAccelerationMps2:d.peakSampledAccelerationMps2,peakSampledJerkMps3:d.peakSampledJerkMps3,energyWh,contactVerified};
}