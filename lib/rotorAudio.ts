/** Optional procedural quadrotor audio. Frequencies are driven by
 * simulated rotor RPM, not recordings or calibrated acoustic measurements. */
export function createRotorAudio(){
 const context=new AudioContext(),master=context.createGain(),filter=context.createBiquadFilter();
 master.gain.value=0;filter.type="lowpass";filter.frequency.value=1800;filter.Q.value=.4;
 filter.connect(master);master.connect(context.destination);
 const motors=Array.from({length:4},()=>{
  const fundamental=context.createOscillator(),harmonic=context.createOscillator(),gain=context.createGain(),overtones=context.createGain();
  fundamental.type="triangle";harmonic.type="sine";fundamental.frequency.value=40;harmonic.frequency.value=80;gain.gain.value=0;overtones.gain.value=.18;
  fundamental.connect(gain);harmonic.connect(overtones);overtones.connect(gain);gain.connect(filter);
  fundamental.start();harmonic.start();return {fundamental,harmonic,gain};
 });
 const update=(rpm:readonly number[],distance:number,active:boolean)=>{
  if(context.state==="closed")return;
  const now=context.currentTime,attenuation=1/(1+Math.max(0,distance)*.22);
  master.gain.setTargetAtTime(active?.10*attenuation:0,now,.08);
  for(let i=0;i<motors.length;i++){
   const speed=Math.max(0,rpm[i]??0),hz=Math.max(15,2*speed/60),m=motors[i];
   m.fundamental.frequency.setTargetAtTime(hz,now,.055);m.harmonic.frequency.setTargetAtTime(hz*2,now,.055);
   m.gain.gain.setTargetAtTime(Math.min(.45,speed/2100*.4),now,.07);
  }
  filter.frequency.setTargetAtTime(900+Math.max(0,...rpm)*.45,now,.1);
 };
 return {context,update,mute:()=>update([],0,false),close:()=>{master.gain.value=0;void context.close().catch(()=>{});}};
}
export type RotorAudio=ReturnType<typeof createRotorAudio>;
