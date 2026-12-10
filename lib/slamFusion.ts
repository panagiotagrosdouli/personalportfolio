import type {Pose} from "./portfolioSlam";
import {solveLinear} from "./slamRegistration";

export type PoseFilter={covariance:number[][];rng:number;gyroBias:number;lastInnovationNis?:number};
const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
const diagonal=(x:number,y:number,a:number)=>[[x,0,0],[0,y,0],[0,0,a]];
const transpose=(a:number[][])=>a[0].map((_,j)=>a.map(row=>row[j]));
const multiply=(a:number[][],b:number[][])=>a.map(row=>b[0].map((_,j)=>row.reduce((sum,v,k)=>sum+v*b[k][j],0)));
const add=(a:number[][],b:number[][])=>a.map((row,i)=>row.map((v,j)=>v+b[i][j]));
const identity=()=>diagonal(1,1,1);
export function createPoseFilter(seed:number):PoseFilter{
 return {covariance:diagonal(.25,.25,.000025),rng:(seed^0x9e3779b9)>>>0,gyroBias:.002};
}
function random(filter:PoseFilter){filter.rng=(Math.imul(filter.rng,1664525)+1013904223)>>>0;return (filter.rng+.5)/4294967296;}
/** Independent illustrative gyroscope measurement. True turn is used only
 * in this sensor simulator, never supplied to prediction or measurement update. */
export function simulateGyro(filter:PoseFilter,trueTurn:number,dt:number){
 const z=Math.sqrt(-2*Math.log(random(filter)))*Math.cos(2*Math.PI*random(filter));
 return trueTurn+(filter.gyroBias+.025*z)*dt;
}
/** SE(2) EKF motion prediction with independent encoder and gyro increments.
 * Encoder/gyro heading increments are fused by inverse-variance weighting. */
export function poseMotion(pose:Pose,distance:number,turn:number){
 const half=turn/2,scale=Math.abs(half)<1e-8?1:Math.sin(half)/half;
 const dx=distance*scale*Math.cos(pose.a+half),dy=distance*scale*Math.sin(pose.a+half);
 return {pose:{x:pose.x+dx,y:pose.y+dy,a:pose.a+turn},jacobian:[[1,0,-dy],[0,1,dx],[0,0,1]]};
}
/** Dimensionless quadratic consistency statistic; undefined for singular/invalid covariance.
 * NIS uses innovation covariance; NEES uses state-error covariance in the same frame and units. */
export function normalizedSquaredError(error:readonly number[],covariance:number[][]){
 if(error.length!==3||!error.every(Number.isFinite)||covariance.length!==3||covariance.some(r=>r.length!==3||!r.every(Number.isFinite)))return;
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)if(Math.abs(covariance[i][j]-covariance[j][i])>1e-8*Math.max(1,Math.abs(covariance[i][j]),Math.abs(covariance[j][i])))return;
 const c=covariance,l00=Math.sqrt(c[0][0]);if(!(l00>0))return;
 const l10=c[1][0]/l00,l20=c[2][0]/l00,l11=Math.sqrt(c[1][1]-l10*l10);if(!(l11>0))return;
 const l21=(c[2][1]-l20*l10)/l11,l22=Math.sqrt(c[2][2]-l20*l20-l21*l21);if(!(l22>0))return;
 const x=solveLinear(covariance,[...error]);if(!x)return;
 const v=x.reduce((n,q,i)=>n+q*error[i],0);return Number.isFinite(v)&&v>=0?v:undefined;
}
/** Jacobian wrt distance and turn, including induced x/y/heading correlation. */
export function poseInputJacobian(pose:Pose,distance:number,turn:number){
 const q=turn/2,s=Math.abs(q)<1e-5?1-q*q/6:Math.sin(q)/q,ds=Math.abs(q)<1e-5?-turn/12:(q*Math.cos(q)-Math.sin(q))/(2*q*q),a=pose.a+q,c=Math.cos(a),v=Math.sin(a);
 return [[s*c,distance*(ds*c-.5*s*v)],[s*v,distance*(ds*v+.5*s*c)],[0,1]];
}
export function mappedProcessCovariance(pose:Pose,distance:number,turn:number,translationVar:number,angleVar:number){const g=poseInputJacobian(pose,distance,turn);return multiply(multiply(g,[[translationVar,0],[0,angleVar]]),transpose(g));}
const invert=(a:number[][])=>{const columns=identity().map(col=>solveLinear(a,col));return columns.some(c=>!c)?undefined:transpose(columns as number[][]);};
/** Covariance intersection for possibly correlated pose estimates. Requires
 * conservative input covariance bounds for any formal consistency guarantee. */
export function intersectPoseCovariance(prior:number[][],measurement:number[][],innovation:number[],weight=.5){
 if(!(weight>0&&weight<1)||normalizedSquaredError(innovation,prior)===undefined||normalizedSquaredError(innovation,measurement)===undefined)return;
 const a=invert(prior),b=invert(measurement);if(!a||!b)return;
 const info=add(a.map(row=>row.map(v=>v*weight)),b.map(row=>row.map(v=>v*(1-weight)))),covariance=invert(info);if(!covariance)return;
 const gain=multiply(covariance,b).map(row=>row.map(v=>v*(1-weight))),correction=gain.map(row=>row.reduce((n,v,i)=>n+v*innovation[i],0));
 return {covariance,correction};
}
export function predictPose(filter:PoseFilter,pose:Pose,distance:number,wheelTurn:number,gyroTurn:number,dt:number,adaptive?:{translationSigma:number;angularSigma:number},mappedNoise=false):Pose{
 const wheelVar=(.0004+.025*Math.abs(wheelTurn))**2+(adaptive?.angularSigma??0)**2,gyroVar=(.025*dt)**2+.0002**2;
 const turn=(wheelTurn*gyroVar+gyroTurn*wheelVar)/(wheelVar+gyroVar);
 const motion=poseMotion(pose,distance,turn),f=motion.jacobian;
 // Process floor accounts for unmodeled wheel slip and correlation in the synthetic world.
 const translationVar=adaptive?adaptive.translationSigma**2:(.35+.02*Math.abs(distance))**2,angleVar=wheelVar*gyroVar/(wheelVar+gyroVar)+.0007**2+(adaptive?.angularSigma??0)**2;
 const q=mappedNoise?mappedProcessCovariance(pose,distance,turn,translationVar,angleVar):diagonal(translationVar,translationVar,angleVar);
 filter.covariance=add(multiply(multiply(f,filter.covariance),transpose(f)),q);
 return motion.pose;
}
/** Scan matching supplies a pose observation, not ground truth. R increases
 * in poorly observed scenes. This is an illustrative covariance model. */
export function updatePose(filter:PoseFilter,prior:Pose,measurement:Pose,support:number,observability:number,robust=false,correlationAware=false):Pose{
 filter.lastInnovationNis=undefined;
 if(support<.04)return {...prior};
 const sigma=(robust?2:.35)+1.4*(1-support)+.7*(1-observability);
 const sigmaAngle=(robust?.02:.003)+.005*(1-support);
 const r=diagonal(sigma*sigma,sigma*sigma,sigmaAngle*sigmaAngle),p=filter.covariance,s=add(p,r);
 const columns=identity().map(col=>solveLinear(s,col));if(columns.some(c=>!c))return {...prior};
 const inv=transpose(columns as number[][]),k=multiply(p,inv);
 const innovation=[measurement.x-prior.x,measurement.y-prior.y,wrap(measurement.a-prior.a)];
 filter.lastInnovationNis=normalizedSquaredError(innovation,s);
 // Nominal chi-square(3) 99% threshold is a heuristic gate here: scan-to-map
 // measurements are correlated with the prior; no calibration claim is made.
 if(robust&&(filter.lastInnovationNis===undefined||filter.lastInnovationNis>11.345))return {...prior};
 if(correlationAware){const ci=intersectPoseCovariance(p,r,innovation);if(!ci)return {...prior};filter.covariance=ci.covariance;return {x:prior.x+ci.correction[0],y:prior.y+ci.correction[1],a:prior.a+ci.correction[2]};}
 const correction=k.map(row=>row.reduce((sum,v,j)=>sum+v*innovation[j],0));
 const ik=identity().map((row,i)=>row.map((v,j)=>v-k[i][j]));
 filter.covariance=add(multiply(multiply(ik,p),transpose(ik)),multiply(multiply(k,r),transpose(k)));
 return {x:prior.x+correction[0],y:prior.y+correction[1],a:prior.a+correction[2]};
}
export function uncertaintyEllipse(filter:PoseFilter){
 const p=filter.covariance,xx=Math.max(0,p[0][0]),yy=Math.max(0,p[1][1]),xy=(p[0][1]+p[1][0])/2,d=Math.hypot(xx-yy,2*xy);
 return {major:2*Math.sqrt(Math.max(0,(xx+yy+d)/2)),minor:2*Math.sqrt(Math.max(0,(xx+yy-d)/2)),angle:.5*Math.atan2(2*xy,xx-yy),heading:2*Math.sqrt(Math.max(0,p[2][2]))};
}
