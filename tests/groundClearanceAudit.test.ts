import {describe,it,expect} from "vitest";
import {auditGroundClearance} from "../lib/groundClearanceAudit";
import {NX,NY,index} from "../lib/portfolioSlam";
describe("estimated map clearance audit",()=>{
 it("distinguishes cell-centre inflation from continuous occupied-square distance",()=>{
  const map=new Float32Array(NX*NY).fill(-1),pose={x:102.5,y:102.5};
  map[index(132.5,102.5)]=1;
  const a=auditGroundClearance(map,pose,.02)!;
  expect(a.nearestOccupiedCenterFromCellM).toBeCloseTo(.36);
  expect(a.nearestOccupiedSquareFromPoseM).toBeCloseTo(.33);
  expect(a.plannerRadiusM).toBeCloseTo(.36);
  expect(a.rotationSweepRadiusM).toBeCloseTo(.348);
  expect(a.observedPlannerDisk).toBe(false);
  expect(a.observedRotationDisk).toBe(false);
 });
 it("does not mistake unknown space for occupied evidence or observed free space",()=>{
  const map=new Float32Array(NX*NY).fill(-1),pose={x:102.5,y:102.5};
  map[index(122.5,102.5)]=0;
  const a=auditGroundClearance(map,pose,.02)!;
  expect(a.nearestOccupiedCenterFromCellM).toBeNull();
  expect(a.nearestOccupiedSquareFromPoseM).toBeNull();
  expect(a.nearestNonfreeSquareFromPoseM).toBeCloseTo(.21);
  expect(a.observedPlannerDisk).toBe(false);
  map[index(122.5,102.5)]=-1;
  expect(auditGroundClearance(map,pose,.02)?.observedPlannerDisk).toBe(true);
  map[0]=NaN;
  expect(auditGroundClearance(map,pose,.02)).toBeNull();
  expect(auditGroundClearance(new Float32Array(2),pose,.02)).toBeNull();
 });
});
