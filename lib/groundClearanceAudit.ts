import {CELL,NX,NY,SCENE_SCALE,index,type Pose} from "./portfolioSlam";
import {observedGroundSweep} from "./observedGroundSweep";

export type GroundClearanceAudit={
 pose:{x:number;y:number};pose2SigmaM:number;
 startLogOdds:number;nearestOccupiedCenterFromCellM:number|null;
 nearestOccupiedSquareFromPoseM:number|null;nearestNonfreeSquareFromPoseM:number|null;
 plannerRadiusM:number;nominalBodyRadiusM:number;rotationSweepRadiusM:number;
 observedPlannerDisk:boolean;observedRotationDisk:boolean;
};
/** Evaluation-only estimate geometry. Occupied squares are not truth obstacles.
 * Distance to a closed cell square, unlike its centre, accounts for its extent.
 * The existing conservative sweep predicate also includes discretization pads.
 * No clearance measurement here authorizes a command. */
export function auditGroundClearance(map:Float32Array,pose:Pick<Pose,"x"|"y">,pose2SigmaM:number):GroundClearanceAudit|null{
 if(map.length!==NX*NY||!Number.isFinite(pose.x)||!Number.isFinite(pose.y)||!Number.isFinite(pose2SigmaM)||pose2SigmaM<0)return null;
 const from=index(pose.x,pose.y);if(from<0)return null;
 const cx=(from%NX+.5)*CELL,cy=(Math.floor(from/NX)+.5)*CELL;
 let center=Infinity,occupied=Infinity,nonfree=Infinity;
 for(let k=0;k<map.length;k++){
  const v=map[k];if(!Number.isFinite(v))return null;
  if(v<=-.34)continue;
  const x=(k%NX+.5)*CELL,y=(Math.floor(k/NX)+.5)*CELL;
  const d=Math.hypot(Math.max(0,Math.abs(pose.x-x)-CELL/2),Math.max(0,Math.abs(pose.y-y)-CELL/2))*SCENE_SCALE;
  nonfree=Math.min(nonfree,d);
  if(v>.2){occupied=Math.min(occupied,d);center=Math.min(center,Math.hypot(cx-x,cy-y)*SCENE_SCALE);}
 }
 const finite=(v:number)=>Number.isFinite(v)?v:null;
 const plannerRadiusM=30*SCENE_SCALE,nominalBodyRadiusM=19*SCENE_SCALE,rotationSweepRadiusM=nominalBodyRadiusM+pose2SigmaM+.06+.04;
 const point=[{x:pose.x*SCENE_SCALE,y:pose.y*SCENE_SCALE}];
 return {pose:{x:pose.x,y:pose.y},pose2SigmaM,startLogOdds:map[from],nearestOccupiedCenterFromCellM:finite(center),nearestOccupiedSquareFromPoseM:finite(occupied),nearestNonfreeSquareFromPoseM:finite(nonfree),plannerRadiusM,nominalBodyRadiusM,rotationSweepRadiusM,observedPlannerDisk:observedGroundSweep(map,NX,NY,CELL*SCENE_SCALE,point,plannerRadiusM),observedRotationDisk:observedGroundSweep(map,NX,NY,CELL*SCENE_SCALE,point,rotationSweepRadiusM)};
}
