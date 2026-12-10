import {followKnownPath,planFrontier,planKnownPath,type FrontierPlan,type Goal} from "./slamNavigation";
import type {DriveCommand,Pose} from "./portfolioSlam";
export const FRONTIER_BUDGET_SECONDS=12;
export type ExplorationEnd="budget"|"no-eligible-frontier";
const stop:DriveCommand={speed:0,turn:0};
/** A bounded, map-driven extension of the existing route benchmark. No truth pose
 * or future scan is supplied. Contact-stop count acts as a simulated bumper. */
export class BoundedExploration {
  frontier:FrontierPlan|undefined;
  reason:ExplorationEnd|undefined;
  endTime:number|undefined;
  readonly excluded:Goal[]=[];
  private lastPlan=-Infinity;
  private lastPosition:Goal;
  private lastContact:number;
  constructor(readonly startTime:number,pose:Goal,contacts:number){
    this.lastPosition={...pose};this.lastContact=contacts;
  }
  update(time:number,map:Float32Array,pose:Pose,contacts:number):DriveCommand {
    if(this.reason)return stop;
    if(time-this.startTime>=FRONTIER_BUDGET_SECONDS){this.reason="budget";this.endTime=time;this.frontier=undefined;return stop;}
    const reached=this.frontier&&Math.hypot(pose.x-this.frontier.goal.x,pose.y-this.frontier.goal.y)<10;
    const due=time-this.lastPlan>=4,contact=contacts>this.lastContact;
    if(reached||due||contact){
      const stalled=due&&Math.hypot(pose.x-this.lastPosition.x,pose.y-this.lastPosition.y)<10;
      if(this.frontier&&(reached||stalled||contact)){this.excluded.push(this.frontier.goal);this.frontier=undefined;}
      if(this.frontier){
        const path=planKnownPath(map,pose,this.frontier.goal);
        if(path.length)this.frontier={...this.frontier,path};
        else {this.excluded.push(this.frontier.goal);this.frontier=undefined;}
      }
      this.frontier??=planFrontier(map,pose,this.excluded);
      this.lastPlan=time;this.lastPosition={...pose};this.lastContact=contacts;
      if(!this.frontier){this.reason="no-eligible-frontier";this.endTime=time;return stop;}
    }
    return this.frontier?followKnownPath(pose,this.frontier.path):stop;
  }
}
