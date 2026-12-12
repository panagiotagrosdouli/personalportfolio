/** Non-blocking sensor milestone during the continuing automatic flight.
 * This is never a landing, localization or mission acceptance signal. */
export function previewObservation(d:Record<string,string|undefined>){
 const seconds=Number(d.flightPhysicsSeconds),rgb=Number(d.downwardRgbSeconds);
 const range=Number(d.lastRangeReturnSeconds),voxels=Number(d.pointCloudSamples);
 const scans=Number(d.lidarScanCount),altitude=Number(d.flightAltitude);
 if(d.missionPhase!=="aerial-survey"||d.pilotActive==="true"||
    ![seconds,rgb,range,voxels,scans,altitude].every(Number.isFinite))return;
 // Use the existing preview camera pairing window and two nominal LiDAR intervals.
 if(seconds<10||altitude<=2.2||rgb<=0||range<=0||rgb>seconds||range>seconds||
    seconds-rgb>1.35||seconds-range>.24||!Number.isInteger(scans)||scans<2||
    !Number.isInteger(voxels)||voxels<1)return;
 return {seconds,rgb,range,voxels,scans,altitude};
}
