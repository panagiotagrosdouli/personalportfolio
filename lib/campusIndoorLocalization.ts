import {SCENE_SCALE,sceneToMap,mapToScene,type Beam,type Pose} from "./portfolioSlam";
import {createPoseFilter,predictPose,simulateGyro,updatePose,uncertaintyEllipse,normalizedSquaredError} from "./slamFusion";
import {registerCampusScan,CampusScanReferences,type CampusScanFrame} from "./campusScanMatching";
import type {MetricPoint,MetricRay} from "./metricOccupancy";
import type {CampusIndoorWorld} from "./campusIndoorWorld";
const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
/** Stop-turn-translate experiment: the estimator receives only synthetic
 * incremental odometry, gyro and body-frame ranges after initialization.
 * Noise parameters are illustrative, not calibrated wheel dynamics. */
export class IndoorLocalization{
 estimate:Pose;
 readonly filter:ReturnType<typeof createPoseFilter>;
 readonly references=new CampusScanReferences();
 private last?:CampusScanFrame;
 private rng:number;
 attempts=0;accepted=0;rejected=0;keyframeAccepted=0;
 samples=0;errorSum=0;headingSum=0;neesSum=0;neesCount=0;
 constructor(start:MetricPoint,seed=6109){
  this.estimate={...sceneToMap(start.x,start.z),a:0};this.filter=createPoseFilter(seed);this.rng=seed>>>0;
 }
 private uniform(){this.rng=(Math.imul(this.rng,1664525)+1013904223)>>>0;return (this.rng+.5)/4294967296;}
 private normal(){return Math.sqrt(-2*Math.log(this.uniform()))*Math.cos(2*Math.PI*this.uniform());}
 get position(){return mapToScene(this.estimate.x,this.estimate.y);}
 get uncertaintyM(){return uncertaintyEllipse(this.filter).major*SCENE_SCALE;}
 /** The plant supplies executed increments only to this measurement model,
  * not its absolute pose. The two prediction phases model a stopped turn
  * followed by a straight displacement. */
 observeMotion(distanceM:number,turn:number){
  const turnSigma=.001+.005*Math.abs(turn),wheelTurn=turn+turnSigma*this.normal();
  this.estimate=predictPose(this.filter,this.estimate,0,wheelTurn,simulateGyro(this.filter,turn,.2),.2,{translationSigma:.001/SCENE_SCALE,angularSigma:turnSigma},true);
  const sigma=.001+.015*distanceM,measured=(distanceM+sigma*this.normal())/SCENE_SCALE;
  this.estimate=predictPose(this.filter,this.estimate,measured,0,simulateGyro(this.filter,0,.2),.2,{translationSigma:sigma/SCENE_SCALE,angularSigma:.001},true);
 }
 /** Truth is restricted to the synthetic sensor boundary. All projections
  * below use the estimated SE(2) pose, never the truth transform. */
 scan(world:CampusIndoorWorld,truth:MetricPoint,heading:number,revision:number):MetricRay[]{
  const beams:Beam[]=[];
  for(let i=0;i<180;i++){
   if(this.uniform()<.025)continue;
   const a=i*Math.PI/90,r=world.ray(truth,heading+a);if(!r)continue;
   const range=r.hit?Math.max(.05,Math.min(8,r.range+.015*this.normal())):8;
   beams.push({a,r:range/SCENE_SCALE,hit:r.hit&&range<8});
  }
  if(this.last){
   this.attempts++;
   const fit=registerCampusScan(this.estimate,beams,this.last);
   if(fit){const previous=this.filter.covariance;this.estimate=updatePose(this.filter,this.estimate,fit.pose,fit.overlap,fit.observability,true,true);if(previous!==this.filter.covariance)this.accepted++;else this.rejected++;}
  }
  if(revision%5===0){
   const fit=this.references.match(this.estimate,beams,revision);
   if(fit){const previous=this.filter.covariance;this.estimate=updatePose(this.filter,this.estimate,fit.pose,fit.overlap,fit.observability,true,true);if(previous!==this.filter.covariance)this.keyframeAccepted++;}
  }
  this.last={pose:{...this.estimate},beams,scan:revision};this.references.add(this.last);
  const p=this.position;
  // Independent truth evaluation only.
  const truthMap=sceneToMap(truth.x,truth.z),da=wrap(this.estimate.a-heading);
  this.errorSum+=(p.x-truth.x)**2+(p.z-truth.z)**2;this.headingSum+=da*da;this.samples++;
  const nees=normalizedSquaredError([this.estimate.x-truthMap.x,this.estimate.y-truthMap.y,da],this.filter.covariance);
  if(nees!==undefined){this.neesSum+=nees;this.neesCount++;}
  return beams.map(b=>({end:{x:p.x+b.r*SCENE_SCALE*Math.cos(this.estimate.a+b.a),z:p.z+b.r*SCENE_SCALE*Math.sin(this.estimate.a+b.a)},hit:b.hit}));
 }
 summary(){return {estimated:{...this.position},uncertaintyM:this.uncertaintyM,rmseM:this.samples?Math.sqrt(this.errorSum/this.samples):null,headingRmseRad:this.samples?Math.sqrt(this.headingSum/this.samples):null,meanNees:this.neesCount?this.neesSum/this.neesCount:null,scanAttempts:this.attempts,scanAccepted:this.accepted,scanRejected:this.rejected,keyframeAccepted:this.keyframeAccepted};}
}
