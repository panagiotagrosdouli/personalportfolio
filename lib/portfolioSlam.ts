import {relocalize,type ReferenceGrid} from "./relocalization";
import {createMotionMonitor,simulateGroundSpeed,observeGroundMotion,boundedGroundCommand,commitGroundCommand,SAFE_BRAKING_UNITS} from "./groundRobustness";
import type {LandingAssessment} from "./landingAssessment";
import {type GroundPedestrianPolicy,createGroundPedestrian,observeGroundPedestrian,limitForPedestrian,pedestrianClearance,pedestrianContact,recordPedestrianContact} from "./groundPedestrian";
import type {FlightEvidence} from "./flightDiagnostics";
import type {RegisteredAerialMapReport} from "./registeredAerialMap";
import {detectRevisit,relativeError,relativePose,optimizePoseGraph,applyGraphCorrection,type Keyframe,type ScanGraphConstraint} from "./slamGraph";
import {smoothRegistrationScan,refinePointToLine} from "./slamRegistration";
import {createPoseFilter,simulateGyro,predictPose,updatePose,uncertaintyEllipse,normalizedSquaredError} from "./slamFusion";
import {resolveWheelContact,DEFAULT_FRICTION,GROUND_TRACK} from "./groundMechanics";
import {observedGroundSweep} from "./observedGroundSweep";
// Educational 2-D lidar SLAM: noisy odometry, scan-to-map matching and log-odds occupancy mapping.
export type Pose={x:number;y:number;a:number};
export type Segment=readonly [number,number,number,number];
export type Beam={a:number;r:number;hit:boolean};
export const W=900,H=500,CELL=5,NX=180,NY=100,RANGE=230;
export const SLAM_BEAM_COUNT=180;
// Photo-inspired courtyard: north facade, east walkway edge, and a tapered lawn island.
// The outer boundary is a simulated safety perimeter, not a surveyed campus boundary.
export const lawn: readonly (readonly [number,number])[] = [[350,145],[690,145],[620,330],[250,330]];
// The uploaded oblique aerial reference shows a large central lawn and a
// second narrow grass strip beside the opposite wing. These are schematic
// local simulation coordinates, not surveyed or photo-rectified measurements.
export const sideLawn: readonly (readonly [number,number])[] = [[818,150],[839,150],[839,345],[818,345]];
export const lawns=[lawn,sideLawn] as const;
export const walls:Segment[]=[[40,40,860,40],[860,40,860,460],[860,460,40,460],[40,460,40,40],...lawns.flatMap(poly=>poly.map(([x,y],k):Segment=>[x,y,...poly[(k+1)%poly.length]]))];

const cross=(ax:number,ay:number,bx:number,by:number)=>ax*by-ay*bx;
export function ray(p:Pose,a:number,segments:readonly Segment[]=walls):Beam{const dx=Math.cos(p.a+a),dy=Math.sin(p.a+a);let r=RANGE;for(const [x,y,X,Y] of segments){const sx=X-x,sy=Y-y,d=cross(dx,dy,sx,sy);if(Math.abs(d)<1e-8)continue;const t=cross(x-p.x,y-p.y,sx,sy)/d,u=cross(x-p.x,y-p.y,dx,dy)/d;if(t>=0&&u>=0&&u<=1&&t<r)r=t;}return {a,r,hit:r<RANGE};}
export function scan(p:Pose,segments:readonly Segment[]=walls){return Array.from({length:SLAM_BEAM_COUNT},(_,i)=>ray(p,i*Math.PI*2/SLAM_BEAM_COUNT,segments));}
export function index(x:number,y:number){const i=Math.floor(x/CELL),j=Math.floor(y/CELL);return i>=0&&i<NX&&j>=0&&j<NY?j*NX+i:-1;}
// One inverse-sensor update per cell per scan: correlated beams must not
// saturate confidence or erase a return from another beam in the same scan.
export function integrate(map:Float32Array,p:Pose,beams:Beam[]){
  const free=new Set<number>(),occupied=new Set<number>();
  for(const b of beams){
    const dx=Math.cos(p.a+b.a),dy=Math.sin(p.a+b.a);
    const end=b.hit?Math.max(0,b.r-4):b.r;
    for(let r=0;r<end;r+=2.5){const k=index(p.x+r*dx,p.y+r*dy);if(k>=0)free.add(k);}
    if(b.hit){const k=index(p.x+b.r*dx,p.y+b.r*dy);if(k>=0)occupied.add(k);}
  }
  for(const k of free)if(!occupied.has(k))map[k]=Math.max(-4,map[k]-.35);
  for(const k of occupied)map[k]=Math.min(4,map[k]+.85);
}
// Interpolate occupied evidence at grid-cell centres rather than rewarding
// arbitrary adjacent cells. A conservative odometry prior suppresses drift
// along long, weakly observable facades.
export function occupiedEvidence(map:Float32Array,x:number,y:number) {
  const fx=x/CELL-.5,fy=y/CELL-.5,ix=Math.floor(fx),iy=Math.floor(fy);
  // Interior samples are overwhelmingly common. Use the same four
  // bilinear terms, in the same order, without repeated bounds checks.
  if(ix>=0&&iy>=0&&ix+1<NX&&iy+1<NY){
    const k=iy*NX+ix,wx0=1-fx+ix,wx1=fx-ix,wy0=1-fy+iy,wy1=fy-iy;
    return ((Math.max(0,map[k])*wx0*wy0+Math.max(0,map[k+1])*wx1*wy0)+
      Math.max(0,map[k+NX])*wx0*wy1)+Math.max(0,map[k+NX+1])*wx1*wy1;
  }
  let score=0;
  for(let j=0;j<2;j++)for(let i=0;i<2;i++){
    const X=ix+i,Y=iy+j;
    if(X>=0&&Y>=0&&X<NX&&Y<NY)
      score+=Math.max(0,map[Y*NX+X])*(i?fx-ix:1-fx+ix)*(j?fy-iy:1-fy+iy);
  }
  return score;
}
// Coarse-to-fine correlative scan matching. Only the prior, observed ranges
// and previously accumulated occupancy evidence are available to the estimator.
export function match(map:Float32Array,odom:Pose,beams:Beam[],reference?:Keyframe):Pose {
  const allHits=beams.filter(b=>b.hit);
  // Use a bounded angular sample in the expensive registration search.
  const hits=allHits.filter((_,i)=>i%Math.max(1,Math.ceil(allHits.length/90))===0);
  if(hits.length<6)return {...odom};
  // Each orientation is scored at nine translations. Retain the same
  // world-frame projection arithmetic and accumulation order, but compute
  // the eight offsets once for that orientation and this immutable scan.
  const projected=new Map<number,Float64Array>();
  const offsets=(heading:number)=>{
    const cached=projected.get(heading);if(cached)return cached;
    const values=new Float64Array(hits.length*8);
    for(let i=0;i<hits.length;i++){
      const b=hits[i],dx=Math.cos(heading+b.a),dy=Math.sin(heading+b.a),k=i*8;
      values[k]=b.r*dx;values[k+1]=b.r*dy;
      values[k+2]=b.r*.35*dx;values[k+3]=b.r*.35*dy;
      values[k+4]=b.r*.65*dx;values[k+5]=b.r*.65*dy;
      values[k+6]=b.r*.85*dx;values[k+7]=b.r*.85*dy;
    }
    projected.set(heading,values);return values;
  };
  const score=(p:Pose)=>{
    let evidence=0;
    const values=offsets(p.a);
    for(let k=0;k<values.length;k+=8){
      evidence+=occupiedEvidence(map,p.x+values[k],p.y+values[k+1]);
      // Preserve endpoint/free-space weights and floating-point order.
      for(let j=2;j<8;j+=2)evidence-=.18*occupiedEvidence(map,p.x+values[k+j],p.y+values[k+j+1]);
    }
    const dx=p.x-odom.x,dy=p.y-odom.y,da=angleResidual(p.a,odom.a);
    return evidence/hits.length-.018*(dx*dx+dy*dy)-120*da*da;
  };
  let best={...odom},bestScore=score(best);
  for(const [translation,rotation] of [[4,.04],[2,.02],[1,.01],[.5,.005]]){
    const center={...best};
    for(const da of [-rotation,0,rotation])for(const dx of [-translation,0,translation])for(const dy of [-translation,0,translation]){
      const p={x:center.x+dx,y:center.y+dy,a:center.a+da};
      const value=score(p);
      if(value>bestScore+1e-8){best=p;bestScore=value;}
    }
  }
  if(reference){
    const refined=refinePointToLine(best,beams,reference.pose,reference.beams);
    if(refined&&score(refined.pose)>bestScore+1e-6)best=refined.pose;
  }
  return best;
}
// Reject positions inside the solid lawn as well as outside the safety perimeter.
export function insidePolygon(x:number,y:number,polygon:readonly (readonly [number,number])[]){
  let inside=false;
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
    const [xi,yi]=polygon[i], [xj,yj]=polygon[j];
    if((yi>y)!==(yj>y) && x<(xj-xi)*(y-yi)/(yj-yi)+xi)inside=!inside;
  }
  return inside;
}
export function canMove(p:Pose,world?:GroundWorld){return p.x>40&&p.x<860&&p.y>40&&p.y<460&&!(world?.polygons??lawns).some(poly=>insidePolygon(p.x,p.y,poly))&&(world?.segments??walls).every(([x,y,X,Y])=>{const dx=X-x,dy=Y-y,t=Math.max(0,Math.min(1,((p.x-x)*dx+(p.y-y)*dy)/(dx*dx+dy*dy)));return Math.hypot(p.x-x-t*dx,p.y-y-t*dy)>19;});}
export type GroundWorld={id:string;polygons:readonly (readonly (readonly [number,number])[])[];segments:readonly Segment[]};
export function groundWorld(id:string,polygons:GroundWorld["polygons"]):GroundWorld{return {id,polygons,segments:[...walls.slice(0,4),...polygons.flatMap(poly=>poly.map(([x,y],k):Segment=>[x,y,...poly[(k+1)%poly.length]]))]};}
export const route=[{x:100,y:380},{x:155,y:220},{x:210,y:95},{x:450,y:95},{x:750,y:95},{x:758,y:260},{x:750,y:400},{x:450,y:400},{x:100,y:380}];

// Synthetic camera: project a textured planar scene into a forward pinhole view.
// Pixel-domain Sobel gradient magnitude; independent of the occupancy estimator.
export function cameraFrame(p:Pose,width=160,height=80){
  const rgb=new Uint8ClampedArray(width*height*4), gray=new Float32Array(width*height),range=new Uint8ClampedArray(width*height*4);
  for(let x=0;x<width;x++){
    const angle=Math.atan((2*x/width-1)*Math.tan(Math.PI/4)), b=ray(p,angle);
    const depth=b.r*Math.cos(angle), half=Math.min(height*2,2200/Math.max(8,depth));
    const hx=p.x+b.r*Math.cos(p.a+angle),hy=p.y+b.r*Math.sin(p.a+angle);
    for(let y=0;y<height;y++){
      const wall=b.hit&&Math.abs(y-height/2)<half;
      const stripe=(Math.floor(hx/18)+Math.floor(hy/18)+Math.floor((y-height/2)/10))%2===0;
      const value=wall?Math.max(35,180-depth*.42)+(stripe?20:0):y<height/2?19:35+Math.floor(y/8)*3;
      const k=y*width+x;gray[k]=value;rgb[k*4]=value*.65;rgb[k*4+1]=value*.95;rgb[k*4+2]=value;rgb[k*4+3]=255;
      // Planar camera ray range, repeated vertically; not a per-pixel 3D depth estimate.
      const intensity=Math.round(255*(1-Math.min(1,b.r/RANGE)));range[k*4]=intensity;range[k*4+1]=intensity;range[k*4+2]=intensity;range[k*4+3]=255;
    }
  }
  const edges=new Uint8ClampedArray(width*height*4);let features=0;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const k=y*width+x;let m=0;
    if(x>0&&x<width-1&&y>0&&y<height-1){const gx=-gray[k-width-1]+gray[k-width+1]-2*gray[k-1]+2*gray[k+1]-gray[k+width-1]+gray[k+width+1];const gy=-gray[k-width-1]-2*gray[k-width]-gray[k-width+1]+gray[k+width-1]+2*gray[k+width]+gray[k+width+1];m=Math.min(255,Math.hypot(gx,gy));}
    if(m>100)features++;edges[k*4]=m*.35;edges[k*4+1]=m;edges[k*4+2]=m;edges[k*4+3]=255;
  }
  return {rgb,edges,range,features,width,height};
}

// Exact constant-twist integration in simulator units (not calibrated hardware).
export function advancePose(p: Pose, distance: number, turn: number): Pose {
  const half = turn / 2;
  const scale = Math.abs(half) < 1e-8 ? 1 : Math.sin(half) / half;
  return {x:p.x + distance * scale * Math.cos(p.a + half), y:p.y + distance * scale * Math.sin(p.a + half), a:p.a + turn};
}
export function wheelTravel(distance: number, turn: number, radius: number, separation: number) {
  return {left:(distance + separation * turn / 2) / radius, right:(distance - separation * turn / 2) / radius};
}
// Seeded Gaussian range noise, independent of the estimator. No-return beams stay no-return.
export function noisyScan(p: Pose, random: () => number, sigma = 1.2): Beam[] {
  return scan(p).map(b => {
    if (!b.hit) return b;
    const z = Math.sqrt(-2 * Math.log(Math.max(1e-12, random()))) * Math.cos(2 * Math.PI * random());
    const r = Math.max(0, Math.min(RANGE, b.r + sigma * z));
    return {...b, r, hit:r < RANGE};
  });
}


/** Dropped samples are absent, never interpreted as free rays. The
 * range-dependent variance and quantization are illustrative. */
export function acquireLidar(p:Pose,random:()=>number,sigma=1.2,dropout=.012,segments:readonly Segment[]=walls):Beam[]{
 const beams:Beam[]=[];
 for(const b of scan(p,segments)){
  if(random()<dropout)continue;
  if(!b.hit){beams.push(b);continue;}
  const z=Math.sqrt(-2*Math.log(Math.max(1e-12,random())))*Math.cos(2*Math.PI*random());
  const spread=sigma*Math.sqrt(1+.5*(b.r/RANGE)**2);
  const r=Math.max(0,Math.min(RANGE,Math.round((b.r+spread*z)*4)/4));
  beams.push({...b,r,hit:r<RANGE});
 }
 return beams;
}
export function createWheelEncoder(){return {left:0,right:0,leftTicks:0,rightTicks:0};}
export function measureWheelEncoder(encoder:ReturnType<typeof createWheelEncoder>,distance:number,turn:number){
 // Cumulative rounding avoids systematic stepwise loss.
 const radius=.17,separation=.72,tick=2*Math.PI/4096;
 const w=wheelTravel(distance*SCENE_SCALE,turn,radius,separation);
 encoder.left+=w.left;encoder.right+=w.right;
 const l=Math.round(encoder.left/tick),r=Math.round(encoder.right/tick);
 const left=(l-encoder.leftTicks)*tick,right=(r-encoder.rightTicks)*tick;
 encoder.leftTicks=l;encoder.rightTicks=r;
 return {distance:(left+right)*radius/(2*SCENE_SCALE),turn:(left-right)*radius/separation};
}

// Shared planar coordinate frame for the sensor world and the 3D laboratory.
// The local map is expressed in simulation units; the renderer converts to meters.
export const SCENE_SCALE = 0.012;
export function mapToScene(x:number,y:number) {
  return {x:(x-W/2)*SCENE_SCALE,z:(y-H/2)*SCENE_SCALE};
}
export function sceneToMap(x:number,z:number){return {x:x/SCENE_SCALE+W/2,y:z/SCENE_SCALE+H/2};}
// Check the planned loop against an additional ground-level architectural polygon.
// This diagnostic does not use ground truth to steer the SLAM controller.
export function routeIntersectsFootprint(polygon:readonly (readonly [number,number])[]){
  for(let i=1;i<route.length;i++){
    const a=route[i-1],b=route[i];
    const steps=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/5);
    for(let k=0;k<=steps;k++){
      const t=k/steps;
      if(insidePolygon(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,polygon))return true;
    }
  }
  return false;
}

// Local collision prediction using measured ranges and a circular footprint.
// Distances use simulator units; braking envelope includes sensor latency.
export function safeVelocity(beams: Beam[], requested: number, braking = 440, latency = 0.125, radius = 19) {
  // An absent scan is unknown space, not evidence of a clear path.
  if (!Number.isFinite(requested)||requested===0||!beams.some(b=>Number.isFinite(b.a)&&Number.isFinite(b.r)&&b.r>=0)) return 0;
  let clearance = RANGE;
  const direction = requested > 0 ? 1 : -1;
  for (const b of beams) {
    if (!b.hit||!Number.isFinite(b.a)||!Number.isFinite(b.r)||b.r<0) continue;
    const longitudinal = direction * b.r * Math.cos(b.a);
    const lateral = Math.abs(b.r * Math.sin(b.a));
    if (longitudinal > 0 && lateral < radius + 5) {
      clearance = Math.min(clearance, longitudinal - Math.sqrt((radius+5)**2-lateral**2));
    }
  }
  const available = Math.max(0,clearance-5);
  const limit = Math.max(0,Math.sqrt((braking*latency)**2+2*braking*available)-braking*latency);
  const magnitude = Math.min(Math.abs(requested),limit);
  return magnitude === 0 ? 0 : direction*magnitude;
}
// Diagnostic scan residual, not a calibrated covariance or confidence interval.
// Compare measured hit endpoints with occupied evidence in the prior map.
export function scanSupport(map:Float32Array,p:Pose,beams:Beam[]){
  let sum=0,hits=0;
  for(const b of beams){
    if(!b.hit)continue;
    sum+=Math.min(1,occupiedEvidence(map,p.x+b.r*Math.cos(p.a+b.a),p.y+b.r*Math.sin(p.a+b.a))/4);
    hits++;
  }
  return {hits,support:hits?sum/hits:0};
}
// Local scan observability proxy: the eigenvalues of the 2-D endpoint
// gradient information matrix. Not a calibrated pose covariance.
export function scanObservability(map:Float32Array,p:Pose,beams:Beam[]){
  let xx=0,xy=0,yy=0;
  for(const b of beams){
    if(!b.hit)continue;
    const x=p.x+b.r*Math.cos(p.a+b.a),y=p.y+b.r*Math.sin(p.a+b.a);
    const gx=(occupiedEvidence(map,x+CELL/2,y)-occupiedEvidence(map,x-CELL/2,y))/CELL;
    const gy=(occupiedEvidence(map,x,y+CELL/2)-occupiedEvidence(map,x,y-CELL/2))/CELL;
    xx+=gx*gx;xy+=gx*gy;yy+=gy*gy;
  }
  const total=xx+yy, delta=Math.hypot(xx-yy,2*xy);
  return total>1e-9?Math.max(0,Math.min(1,(total-delta)/total)):0;
}
export function occupancyProbability(logOdds:number) { return 1/(1+Math.exp(-logOdds)); }
export function angleResidual(a:number,b:number) { return Math.atan2(Math.sin(a-b),Math.cos(a-b)); }

// Fixed-step simulation: controller uses the encoder-propagated, scan-corrected pose, never
// ground truth. The sensor is sampled every eight 60 Hz physics ticks.
export const SLAM_DT=1/60;
export const SLAM_SCAN_TICKS=8;
export type DriveCommand={speed:number;turn:number};
// Preserve every scan within a bounded correction window. Older scans are
// accumulated in a frozen prefix map, and cannot serve as new loop anchors.
export const SLAM_HISTORY_LIMIT=768;
export function rebuildScanHistory(map:Float32Array,prefix:Float32Array,history:Keyframe[]){
  map.set(prefix);
  for(const frame of history)integrate(map,frame.pose,frame.beams);
}
export function correctScanHistory(history:Keyframe[],anchorScan:number,endScan:number,end:Pose,target:Pose){
  if(endScan<=anchorScan)return;
  const dx=target.x-end.x,dy=target.y-end.y,da=angleResidual(target.a,end.a);
  for(const frame of history){
    const t=Math.max(0,Math.min(1,(frame.scan-anchorScan)/(endScan-anchorScan)));
    frame.pose={x:frame.pose.x+t*dx,y:frame.pose.y+t*dy,a:frame.pose.a+t*da};
  }
}
// Aerial ground returns only: a weak free-space prior, never a projected roof
// or a claim that the full vertical column is obstacle-free.
// Campus-scale observed-return raster in the same simulated metre frame.
export const CAMPUS_GRID_SIZE=256,CAMPUS_GRID_RESOLUTION=1;
export type CampusFootprint={way:468190902;version?:number;points:ReadonlyArray<readonly [number,number]>};
export type CampusEvidence={flight?:FlightEvidence;localizationEvaluation?:ReturnType<typeof import("./aerialLocalization").summarizeAerialEvaluation>;visualPairsProcessed?:number;visualMatchedPairs?:number;visualLate?:number;visualInnovationRejected?:number;visualInvalid?:number;exploration?:{state:string;reason:string;observedColumns:number;selectedGoals:number;completedGoals:number;returned:boolean};aerialTransfer?:RegisteredAerialMapReport;depthReconstructionReturns?:number;depthReconstructionFrames?:number;depthPriorCells?:number;visualUpdates?:number;rgbdTranslationPairs?:number;rgbdVelocityUpdates?:number;ground:Uint8Array;elevated:Uint8Array;firstGroundScan:Uint16Array;firstElevatedScan:Uint16Array;scanCount:number;landing?:LandingAssessment;landingExecuted?:boolean;landingEndpointErrorM?:number;footprint?:CampusFootprint;localRegistration?:{x:number;z:number;kind:"launch-area-schematic"}};
export function campusCell(x:number,z:number){
  const i=Math.floor(x/CAMPUS_GRID_RESOLUTION+CAMPUS_GRID_SIZE/2);
  const j=Math.floor(z/CAMPUS_GRID_RESOLUTION+CAMPUS_GRID_SIZE/2);
  return Number.isFinite(i)&&Number.isFinite(j)&&i>=0&&j>=0&&i<CAMPUS_GRID_SIZE&&j<CAMPUS_GRID_SIZE?j*CAMPUS_GRID_SIZE+i:-1;
}
export function recordCampusReturn(evidence:CampusEvidence,x:number,y:number,z:number,scan=1){
  const k=campusCell(x,z);if(k<0||!Number.isFinite(y))return;
  // Returns are observations, not proof of traversability or occupancy.
  const ordinal=Math.max(1,Math.min(65535,Math.floor(scan)||1));
  evidence.scanCount=Math.max(evidence.scanCount,ordinal);
  if(Math.abs(y)<=.12){evidence.ground[k]=1;if(!evidence.firstGroundScan[k])evidence.firstGroundScan[k]=ordinal;}
  else if(y>.12){evidence.elevated[k]=1;if(!evidence.firstElevatedScan[k])evidence.firstElevatedScan[k]=ordinal;}
}
export function createCampusEvidence():CampusEvidence{
  return {ground:new Uint8Array(CAMPUS_GRID_SIZE**2),elevated:new Uint8Array(CAMPUS_GRID_SIZE**2),firstGroundScan:new Uint16Array(CAMPUS_GRID_SIZE**2),firstElevatedScan:new Uint16Array(CAMPUS_GRID_SIZE**2),scanCount:0};
}
/** Persist only reconstructed ground returns in a declared local registration.
 * The launch-area patch is translated into a schematic local model, not a surveyed courtyard.
 * A near-ground return is weak evidence, never a traversability guarantee; duplicates do not accumulate. */
export function accumulateRegisteredGroundReturn(prior:Float32Array,x:number,y:number,z:number,registration:{x:number;z:number}):boolean{
  if(prior.length!==NX*NY||![x,y,z,registration.x,registration.z].every(Number.isFinite)||Math.abs(y)>.18)return false;
  const p=sceneToMap(x-registration.x,z-registration.z);
  // Translation from a distant scene origin can put an exact cell boundary
  // a few floating-point ULPs below its intended coordinate. Snap only
  // numerical roundoff, not physically distinct sensor measurements.
  const stable=(v:number)=>{const boundary=Math.round(v/CELL)*CELL;return Math.abs(v-boundary)<=1e-9?boundary:v;};
  const k=index(stable(p.x),stable(p.y));
  if(k<0||prior[k]!==0)return false;
  prior[k]=-.18;return true;
}
export function aerialGroundPrior(points: ArrayLike<number>, count: number) {
  const prior=new Float32Array(NX*NY);
  for(let i=0;i<Math.min(count,Math.floor(points.length/3));i++){
    const x=points[i*3],y=points[i*3+1],z=points[i*3+2];
    if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(z)||Math.abs(y)>.06)continue;
    const p=sceneToMap(x,z),k=index(p.x,p.y);
    if(k>=0)prior[k]=-.18;
  }
  return prior;
}
// Illustrative differential-drive motor and tyre model. Wheel surface speeds
// are in map units/s. Independent motor lag, torque-limited acceleration and
// slip separate encoder rotation from the motion of the body.
export function createGroundDrive(friction=DEFAULT_FRICTION){return {left:0,right:0,leftSlip:0,rightSlip:0,contactLeft:0,contactRight:0,leftTraction:0,rightTraction:0,leftTorque:0,rightTorque:0,friction};}
export function stepGroundDrive(drive:ReturnType<typeof createGroundDrive>,speed:number,turn:number,dt:number){
 const halfTrack=GROUND_TRACK/(2*SCENE_SCALE),limit=300;
 speed=Number.isFinite(speed)?speed:0;turn=Number.isFinite(turn)?turn:0;
 dt=Number.isFinite(dt)?Math.max(0,dt):0;
 const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
 const desiredLeft=clamp(speed+halfTrack*turn,-limit,limit),desiredRight=clamp(speed-halfTrack*turn,-limit,limit);
 const oldLeft=drive.left,oldRight=drive.right;
 const response=1-Math.exp(-dt/.045),maxStep=620*dt;
 drive.left+=clamp((desiredLeft-drive.left)*response,-maxStep,maxStep);
 drive.right+=clamp((desiredRight-drive.right)*response,-maxStep,maxStep);
 const slip=(v:number,old:number)=>Math.min(.035,.002+.000075*Math.abs(v-old)/Math.max(dt,1e-6)+.000025*Math.abs(v));
 const targetLeft=slip(drive.left,oldLeft),targetRight=slip(drive.right,oldRight);
 const blend=1-Math.exp(-dt/.08);
 drive.leftSlip+=(targetLeft-drive.leftSlip)*blend;drive.rightSlip+=(targetRight-drive.rightSlip)*blend;
 const left=resolveWheelContact(drive.contactLeft*SCENE_SCALE,drive.left*(1-drive.leftSlip)*SCENE_SCALE,(drive.left-oldLeft)*SCENE_SCALE/Math.max(dt,1e-6),dt,drive.friction);
 const right=resolveWheelContact(drive.contactRight*SCENE_SCALE,drive.right*(1-drive.rightSlip)*SCENE_SCALE,(drive.right-oldRight)*SCENE_SCALE/Math.max(dt,1e-6),dt,drive.friction);
 drive.contactLeft=left.speed/SCENE_SCALE;drive.contactRight=right.speed/SCENE_SCALE;
 drive.leftTraction=left.traction;drive.rightTraction=right.traction;drive.leftTorque=left.torque;drive.rightTorque=right.torque;
 return {linear:(drive.contactLeft+drive.contactRight)/2,angular:(drive.contactLeft-drive.contactRight)/(2*halfTrack),encoderDistance:(drive.left+drive.right)*dt/2,encoderTurn:(drive.left-drive.right)*dt/(2*halfTrack)};
}

export type GroundExperimentOptions={recedingClearance?:boolean;experimentalExtendedPedestrianRange?:boolean;experimentalRecentCv?:boolean;experimentalPedestrianRecovery?:import("./groundPedestrian").ExperimentalRecoveryMode;robust?:boolean;pedestrianPolicy?:GroundPedestrianPolicy;world?:GroundWorld;dropout?:number;initialOffset?:Pose;speedDropout?:number;initialReference?:ReferenceGrid;mappedProcessNoise?:boolean;correlationAware?:boolean};
export function createCourtyardSimulation(seed=2026,rangeSigma=1.2,enableLoopClosure=true,aerialPrior?:Float32Array,friction=DEFAULT_FRICTION,options:GroundExperimentOptions={}) {
  const truth:Pose={...route[0],a:-1.2};
  const pedestrian=options.pedestrianPolicy?createGroundPedestrian(seed):undefined;
  const filter=createPoseFilter(seed),encoder=createWheelEncoder(),drive=createGroundDrive(friction),monitor=options.robust?createMotionMonitor(seed):undefined;
  const offset=options.initialOffset??{x:0,y:0,a:0},assumed={x:route[0].x+offset.x,y:route[0].y+offset.y,a:-1.2+offset.a};
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const prefixMap=new Float32Array(NX*NY);
  if(aerialPrior?.length===prefixMap.length)for(let i=0;i<prefixMap.length;i++)if(Number.isFinite(aerialPrior[i]))prefixMap[i]=Math.max(-.18,Math.min(0,aerialPrior[i]));
  const map=prefixMap.slice(),beams=acquireLidar(truth,random,rangeSigma,options.dropout,options.world?.segments);
  const initialization=options.initialReference?relocalize(options.initialReference,assumed,beams):undefined;
  const initial=initialization?.status==="accepted"?initialization.pose:assumed;
  if(initialization?.status==="accepted")filter.covariance=[[25,0,0],[0,25,0],[0,0,.0025]]; // illustrative initialization uncertainty, not calibrated
  if(initialization?.status!=="hold")integrate(map,initial,beams); // do not contaminate map after rejected localization
  return {homeScan:{pose:{...initial},beams},truth,options,monitor,initialization,pedestrian,estimate:{...initial},odometry:{...initial},biasedOdometry:{...initial},rawOdometry:{...initial},truthTrail:[{...truth}] as Pose[],rawTrail:[{...initial}] as Pose[],rawSquaredError:0,
    scanPose:{...truth},map,beams,random,rangeSigma,enableLoopClosure,prefixMap,filter,encoder,drive,graphConstraints:[] as ScanGraphConstraint[],scanHistory:[{pose:{...initial},beams,scan:0}] as Keyframe[],keyframes:[{pose:{...initial},beams,scan:0}] as Keyframe[],loopClosures:0,lastLoopScan:-60,rpeSquared:0,rpeAngleSquared:0,rpeSamples:0,trail:[{...initial}] as Pose[],
    waypoint:1,scans:0,steps:0,time:0,truthTravelMeters:0,onlineEstimateTravelMeters:0,squaredError:0,baselineSquaredError:0,headingSquaredError:0,nisSum:0,nisSamples:0,neesSum:0,neesSamples:0,linearVelocity:0,
    angularVelocity:0,leftWheel:0,rightWheel:0,blockedSteps:0,limited:false,
    scanSupport:0,scanHits:0,observability:0,stalledTicks:0,recoveryTicks:0,recoveryAttempts:0,recoveryTurn:1};
}
export type CourtyardSimulation=ReturnType<typeof createCourtyardSimulation>;
export function advanceCourtyardSimulation(sim:CourtyardSimulation,command?:DriveCommand,experimentalGoal?:{x:number;y:number},experimentalRotationAllowed=true) {
  const dt=SLAM_DT;
  if(sim.initialization?.status==="hold"){sim.steps++;sim.time+=dt;sim.limited=true;return false;}
  let speed=0,turn=0;
  if(command){speed=Number.isFinite(command.speed)?command.speed:0;turn=Number.isFinite(command.turn)?command.turn:0;}
  else if(sim.waypoint<route.length){
    const goal=route[sim.waypoint],p=sim.odometry;
    const distance=Math.hypot(goal.x-p.x,goal.y-p.y);
    if(distance<12)sim.waypoint++;
    else{
      const error=angleResidual(Math.atan2(goal.y-p.y,goal.x-p.x),p.a);
      turn=Math.max(-4,Math.min(4,error*(sim.monitor?2.5:7)));
      speed=140*Math.max(0,Math.cos(error))*Math.min(1,distance/35)*Math.max(0,1-Math.abs(error)/.8);
      if(sim.monitor){
        // Brake before a corner or the terminus. The range-based obstacle
        // envelope below remains independent and can impose a tighter cap.
        const next=route[sim.waypoint+1];
        const approach=Math.atan2(goal.y-p.y,goal.x-p.x);
        const corner=next?Math.abs(angleResidual(Math.atan2(next.y-goal.y,next.x-goal.x),approach)):Math.PI;
        // 100 map units/s² = 1.2 m/s², below mu*g at the 0.15 test condition.
        const approachDeceleration=100;
        if(corner>.35)speed=Math.min(speed,Math.sqrt(2*approachDeceleration*distance));
      }
    }
  }
  const requested=speed;
  if(sim.monitor){const limited=boundedGroundCommand(sim.monitor,speed,turn,dt);speed=limited.speed;turn=limited.turn;}
  speed=safeVelocity(sim.beams,speed,sim.monitor?SAFE_BRAKING_UNITS:440);
  if(sim.pedestrian&&sim.options.pedestrianPolicy){
    observeGroundPedestrian(sim.pedestrian,sim.time,sim.truth,sim.odometry,SCENE_SCALE,(bearing,range)=>{const b=ray(sim.truth,bearing,sim.options.world?.segments);return !b.hit||b.r>=range;},sim.options.experimentalExtendedPedestrianRange,sim.options.recedingClearance);
    if(sim.options.pedestrianPolicy!=="unprotected"){
      const recovery=sim.options.experimentalPedestrianRecovery&&sim.monitor&&sim.monitor.missing<12&&command&&(Math.abs(command.speed)>1||Math.abs(command.turn)>.05)?
        (candidate:DriveCommand,points:readonly {x:number;y:number}[],radiusM:number)=>Math.abs(safeVelocity(sim.beams,candidate.speed,SAFE_BRAKING_UNITS)-candidate.speed)<1e-8&&observedGroundSweep(sim.map,NX,NY,CELL*SCENE_SCALE,points,radiusM):undefined;
      const recedingCheck=sim.options.recedingClearance&&sim.monitor&&sim.monitor.missing===0&&command?
        (candidate:DriveCommand,points:readonly {x:number;y:number}[],radiusM:number)=>Math.abs(safeVelocity(sim.beams,candidate.speed,SAFE_BRAKING_UNITS)-candidate.speed)<1e-8&&observedGroundSweep(sim.map,NX,NY,CELL*SCENE_SCALE,points,radiusM):undefined;
      const limited=limitForPedestrian(sim.pedestrian,sim.time,sim.odometry,sim.monitor?.speed??0,{speed,turn},uncertaintyEllipse(sim.filter).major*SCENE_SCALE,SCENE_SCALE,sim.options.pedestrianPolicy,recovery,sim.options.experimentalPedestrianRecovery,sim.options.experimentalRecentCv,(sim.options.experimentalPedestrianRecovery==="goal-relative"||sim.options.experimentalPedestrianRecovery==="goal-relative-turn")&&experimentalGoal?{x:experimentalGoal.x*SCENE_SCALE,y:experimentalGoal.y*SCENE_SCALE}:undefined,sim.options.experimentalPedestrianRecovery==="goal-relative-turn"&&experimentalRotationAllowed&&command?.speed===0&&Math.abs(command.turn)>.05,recedingCheck);
      speed=limited.speed;turn=limited.turn;
    }
  }
  if(sim.monitor&&sim.monitor.missing>=12){speed=0;turn=0;sim.recoveryTicks=0;sim.stalledTicks=0;}
  else if(!command && sim.waypoint<route.length){
    sim.stalledTicks=requested>20&&Math.abs(speed)<5?sim.stalledTicks+1:0;
    if(sim.stalledTicks>=90&&sim.recoveryTicks===0){
      sim.recoveryTicks=60;sim.recoveryAttempts++;sim.stalledTicks=0;
      // Choose the more open side using measured ranges only.
      let left=0,right=0;
      for(const b of sim.beams){if(Math.sin(b.a)>0)left+=b.r;else right+=b.r;}
      sim.recoveryTurn=left>=right?1:-1;
    }
    if(sim.recoveryTicks>0){speed=0;turn=sim.recoveryTurn*1.5;sim.recoveryTicks--;}
  }else{sim.stalledTicks=0;sim.recoveryTicks=0;}
  sim.limited=Math.abs(speed-requested)>1;
  if(sim.monitor)commitGroundCommand(sim.monitor,speed,turn);
  const motion=stepGroundDrive(sim.drive,speed,turn,dt);
  sim.linearVelocity=motion.linear;sim.angularVelocity=motion.angular;
  const yawDelta=sim.angularVelocity*dt,requestedDistance=sim.linearVelocity*dt;
  const next=advancePose(sim.truth,requestedDistance,yawDelta);
  const before=sim.truth;
  const dynamicBlocked=!!sim.pedestrian&&pedestrianContact(pedestrianClearance(before,next,sim.time,dt,SCENE_SCALE));
  const moved=!dynamicBlocked&&canMove(next,sim.options.world)&&canMove(advancePose(sim.truth,requestedDistance/2,yawDelta/2),sim.options.world);
  sim.truth=moved?next:advancePose(sim.truth,0,yawDelta);
  if(sim.pedestrian)recordPedestrianContact(sim.pedestrian,pedestrianClearance(before,sim.truth,sim.time,dt,SCENE_SCALE),dynamicBlocked);
  if(!moved){sim.linearVelocity=0;sim.drive.left=0;sim.drive.right=0;sim.drive.contactLeft=0;sim.drive.contactRight=0;sim.blockedSteps++;}
  const distance=moved?requestedDistance:0;
  sim.truthTravelMeters+=Math.abs(distance)*SCENE_SCALE;
  sim.biasedOdometry=advancePose(sim.biasedOdometry,distance*1.045,yawDelta*1.06);
  const measuredWheels=measureWheelEncoder(sim.encoder,(moved?motion.encoderDistance:0)*1.012,motion.encoderTurn*1.018);
  sim.rawOdometry=advancePose(sim.rawOdometry,measuredWheels.distance,measuredWheels.turn);
  const gyro=simulateGyro(sim.filter,yawDelta,dt);
  const adaptive=sim.monitor?observeGroundMotion(sim.monitor,measuredWheels.distance,simulateGroundSpeed(sim.monitor,distance/dt,sim.options.speedDropout),measuredWheels.turn,gyro,dt):undefined;
  sim.odometry=predictPose(sim.filter,sim.odometry,adaptive?.distance??measuredWheels.distance,measuredWheels.turn,gyro,dt,adaptive,sim.options.mappedProcessNoise);
  const wheels=wheelTravel((moved?motion.encoderDistance:0)*SCENE_SCALE,motion.encoderTurn,.17,.72);
  sim.leftWheel+=wheels.left;sim.rightWheel+=wheels.right;
  sim.steps++;sim.time=sim.steps*dt;
  if(sim.steps%SLAM_SCAN_TICKS!==0)return false;
  sim.scanPose={...sim.truth};
  sim.beams=acquireLidar(sim.scanPose,sim.random,sim.rangeSigma,sim.options.dropout,sim.options.world?.segments);
  let matched=match(sim.map,sim.odometry,sim.beams,sim.scanHistory.at(-1));
  // Retain a fixed launch scan outside the rolling graph. Near home, register
  // against the original sensor frame instead of reinforcing local map drift.
  const anchor=sim.homeScan;
  if(sim.options.recedingClearance&&sim.scans>=12&&Math.hypot(anchor.pose.x-sim.odometry.x,anchor.pose.y-sim.odometry.y)<40){
    const clean=(scan:Beam[])=>sim.rangeSigma>CELL/2?smoothRegistrationScan(scan,sim.rangeSigma):scan;
    const fix=refinePointToLine(sim.odometry,clean(sim.beams),anchor.pose,clean(anchor.beams));
    if(fix&&fix.overlap>=.65&&fix.observability>=.08)matched=fix.pose;
  }
  const measured=scanSupport(sim.map,matched,sim.beams);
  sim.estimate=updatePose(sim.filter,sim.odometry,matched,measured.support,scanObservability(sim.map,matched,sim.beams),!!sim.monitor,sim.options.correlationAware);
  // Consistency diagnostics before the retrospective graph correction; truth is evaluation-only.
  const nis=sim.filter.lastInnovationNis,nees=normalizedSquaredError([sim.estimate.x-sim.truth.x,sim.estimate.y-sim.truth.y,angleResidual(sim.estimate.a,sim.truth.a)],sim.filter.covariance);
  if(nis!==undefined){sim.nisSum+=nis;sim.nisSamples++;}if(nees!==undefined){sim.neesSum+=nees;sim.neesSamples++;}
  sim.odometry={...sim.estimate};
  const diagnostic=scanSupport(sim.map,sim.estimate,sim.beams);
  sim.scanSupport=diagnostic.support;sim.scanHits=diagnostic.hits;
  sim.observability=scanObservability(sim.map,sim.estimate,sim.beams);
  // Evaluate adjacent scan relative error before any retrospective correction.
  const prev=sim.trail.at(-1),prevTruth=sim.truthTrail.at(-1);
  if(prev&&prevTruth){sim.onlineEstimateTravelMeters+=Math.hypot(sim.estimate.x-prev.x,sim.estimate.y-prev.y)*SCENE_SCALE;const e=relativeError(prev,sim.estimate,prevTruth,sim.truth);sim.rpeSquared+=e.translation**2;sim.rpeAngleSquared+=e.rotation**2;sim.rpeSamples++;}
  // Match loop candidates only against poses still inside the correctable window.
  if(sim.scans%2===0){
    const candidates=sim.keyframes.filter(k=>k.scan>=sim.scanHistory[0].scan);
    const closure=sim.enableLoopClosure&&sim.scans-sim.lastLoopScan>=60?detectRevisit(candidates,sim.estimate,sim.beams,sim.scans+1):undefined;
    if(closure){
      const end=sim.scans+1,anchor=candidates[closure.index];
      const nodes=[...candidates,{pose:{...sim.estimate},beams:sim.beams,scan:end}].map(k=>({...k,pose:{...k.pose}}));
      const last=nodes[nodes.length-2];
      if(last)sim.graphConstraints.push({fromScan:last.scan,toScan:end,measurement:relativePose(last.pose,sim.estimate),weight:1});
      sim.graphConstraints.push({fromScan:anchor.scan,toScan:end,measurement:relativePose(anchor.pose,closure.pose),weight:12});
      const ids=new Map(nodes.map((k,i)=>[k.scan,i]));
      const constraints=sim.graphConstraints.filter(e=>ids.has(e.fromScan)&&ids.has(e.toScan)).map(e=>({from:ids.get(e.fromScan)!,to:ids.get(e.toScan)!,measurement:e.measurement,weight:e.weight}));
      for(let i=1;i<nodes.length;i++)if(!constraints.some(e=>e.from===i-1&&e.to===i))constraints.push({from:i-1,to:i,measurement:relativePose(nodes[i-1].pose,nodes[i].pose),weight:1});
      const optimized=optimizePoseGraph(nodes.map(k=>k.pose),constraints);
      applyGraphCorrection(sim.scanHistory,nodes,optimized);
      applyGraphCorrection(sim.keyframes,nodes,optimized);
      sim.estimate={...optimized[optimized.length-1]};sim.odometry={...sim.estimate};
      sim.keyframes.push({pose:{...sim.estimate},beams:sim.beams,scan:end});
      rebuildScanHistory(sim.map,sim.prefixMap,sim.scanHistory);
      // The visible estimate trail must agree with the corrected scan history.
      const recent=sim.scanHistory.slice(-sim.trail.length);
      for(let i=0;i<recent.length;i++)sim.trail[sim.trail.length-recent.length+i]={...recent[i].pose};
      sim.loopClosures++;sim.lastLoopScan=sim.scans;
    }
  }
  if(sim.scans%12===0&&sim.keyframes.at(-1)?.scan!==sim.scans+1){
    const previous=sim.keyframes.at(-1);
    if(previous)sim.graphConstraints.push({fromScan:previous.scan,toScan:sim.scans+1,measurement:relativePose(previous.pose,sim.estimate),weight:1});
    sim.keyframes.push({pose:{...sim.estimate},beams:sim.beams,scan:sim.scans+1});
  }
  if(sim.keyframes.length>64){
    sim.keyframes.splice(1,1);
    const retained=new Set(sim.keyframes.map(k=>k.scan));
    sim.graphConstraints=sim.graphConstraints.filter(e=>retained.has(e.fromScan)&&retained.has(e.toScan));
  }
  const frame={pose:{...sim.estimate},beams:sim.beams,scan:sim.scans+1};
  sim.scanHistory.push(frame);
  if(sim.scanHistory.length>SLAM_HISTORY_LIMIT){
    const oldest=sim.scanHistory.shift()!;
    integrate(sim.prefixMap,oldest.pose,oldest.beams);
  }
  integrate(sim.map,frame.pose,frame.beams);
  sim.trail.push({...sim.estimate});
  sim.truthTrail.push({...sim.truth});sim.rawTrail.push({...sim.rawOdometry});
  if(sim.truthTrail.length>180)sim.truthTrail.shift();if(sim.rawTrail.length>180)sim.rawTrail.shift();
  if(sim.trail.length>180)sim.trail.shift();
  sim.scans++;
  sim.squaredError+=(sim.estimate.x-sim.truth.x)**2+(sim.estimate.y-sim.truth.y)**2;
  sim.rawSquaredError+=(sim.rawOdometry.x-sim.truth.x)**2+(sim.rawOdometry.y-sim.truth.y)**2;
  sim.baselineSquaredError+=(sim.biasedOdometry.x-sim.truth.x)**2+(sim.biasedOdometry.y-sim.truth.y)**2;
  sim.headingSquaredError+=angleResidual(sim.estimate.a,sim.truth.a)**2;
  return true;
}
export function courtyardRouteComplete(sim:CourtyardSimulation){
  return sim.recoveryTicks===0&&sim.waypoint>=route.length&&Math.abs(sim.linearVelocity)<2&&Math.abs(sim.angularVelocity)<.05&&sim.scans>=12;
}

// Online ground-truth diagnostics, in the shared initial coordinate frame (no alignment fit).
export function simulationDiagnostics(sim: CourtyardSimulation) {
  const n=Math.max(1,sim.scans);
  return { uncertaintyMajor:uncertaintyEllipse(sim.filter).major*SCENE_SCALE,loopClosures:sim.loopClosures,rpeMeters:Math.sqrt(sim.rpeSquared/Math.max(1,sim.rpeSamples))*SCENE_SCALE,rpeDegrees:Math.sqrt(sim.rpeAngleSquared/Math.max(1,sim.rpeSamples))*180/Math.PI,samples:sim.scans, positionRmse:Math.sqrt(sim.squaredError/n)*SCENE_SCALE, rawOdometryRmse:Math.sqrt(sim.rawSquaredError/n)*SCENE_SCALE, baselineRmse:Math.sqrt(sim.baselineSquaredError/n)*SCENE_SCALE, headingRmseDeg:Math.sqrt(sim.headingSquaredError/n)*180/Math.PI };
}
