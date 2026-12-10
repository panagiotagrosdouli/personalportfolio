import {describe,it,expect} from "vitest";
import {createPoseFilter,poseMotion,predictPose,updatePose,normalizedSquaredError} from "../lib/slamFusion";
import {refinePointToLine} from "../lib/slamRegistration";
import type {Pose} from "../lib/portfolioSlam";
describe("independent EKF and ICP checks",()=>{
 it("matches the analytic motion Jacobian to central finite differences",()=>{
  const keys=["x","y","a"] as const,p:Pose={x:13,y:-7,a:.8},eps=1e-5;
  for(const turn of [0,.03,-.4]){const m=poseMotion(p,3,turn);
   keys.forEach((key,j)=>{const a=poseMotion({...p,[key]:p[key]+eps},3,turn).pose,b=poseMotion({...p,[key]:p[key]-eps},3,turn).pose;
    keys.forEach((k,i)=>expect((a[k]-b[k])/(2*eps)).toBeCloseTo(m.jacobian[i][j],6));});
  }
 });
 it("keeps symmetric positive definite covariance during repeated prediction and Joseph updates",()=>{
  const f=createPoseFilter(2026);let p={x:0,y:0,a:0};
  for(let i=0;i<200;i++){
   p=predictPose(f,p,.4,.01,.012,1/60);
   if(i%8===0)p=updatePose(f,p,{x:p.x+.1,y:p.y-.1,a:p.a+.002},.7,.6);
   const c=f.covariance;
   for(let j=0;j<3;j++)for(let k=0;k<3;k++)expect(c[j][k]).toBeCloseTo(c[k][j],9);
   // Sylvester's criterion for symmetric 3x3 matrix.
   expect(c[0][0]).toBeGreaterThan(0);
   expect(c[0][0]*c[1][1]-c[0][1]*c[1][0]).toBeGreaterThan(0);
   const det=c[0][0]*(c[1][1]*c[2][2]-c[1][2]*c[2][1])-c[0][1]*(c[1][0]*c[2][2]-c[1][2]*c[2][0])+c[0][2]*(c[1][0]*c[2][1]-c[1][1]*c[2][0]);
   expect(det).toBeGreaterThan(0);
  }
 });
 it("computes a known quadratic statistic without assuming statistical calibration",()=>{
  expect(normalizedSquaredError([2,3,1],[[4,0,0],[0,9,0],[0,0,1]])).toBeCloseTo(3);
  expect(normalizedSquaredError([1,1,1],[[0,0,0],[0,0,0],[0,0,0]])).toBeUndefined();
 });
 it("rejects unobservable straight-wall geometry",()=>{
  const p={x:0,y:0,a:0};
  const beams=Array.from({length:60},(_,i)=>{const a=-.6+i*1.2/59;return {a,r:30/Math.cos(a),hit:true};});
  expect(refinePointToLine(p,beams,p,beams)).toBeUndefined();
 });
});
