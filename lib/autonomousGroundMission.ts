import {followKnownPath,planFrontier,planKnownPath,planKnownPathDetailed,type KnownPathFailure,type FrontierPlan,type Goal,type RejectedApproach} from "./slamNavigation";
import type {DriveCommand,Pose} from "./portfolioSlam";

export const EXPLORATION_SECONDS=36;
export const RETURN_SECONDS=30;
export const EXPERIMENTAL_RETURN_SECONDS=60;
export const EXPERIMENTAL_REOBSERVATION_SECONDS=3;
export type ReturnOutcome="returned"|"home-unexplored"|"return-unreachable"|"return-timeout"|"return-stalled";
export type GroundMissionPhase="explore"|"return"|"hold";
export type GroundMissionEvidence={phase:GroundMissionPhase;explorationEnd:"budget"|"no-eligible-frontier"|"frontier-target"|null;returnOutcome:ReturnOutcome|null;frontiersReached:number;frontiersRejected:number;home:Goal;homeErrorUnits:number;elapsedSeconds:number};
const stop:DriveCommand={speed:0,turn:0};
const distance=(a:Goal,b:Goal)=>Math.hypot(a.x-b.x,a.y-b.y);

/** Independent mission controller. Consumes the estimated pose, observed map and
 * bumper counter only. Time limits are simulated seconds, not frame counts.
 * The recorded initial estimate is the home goal, never a truth pose. */
export class AutonomousGroundMission {
  phase:GroundMissionPhase="explore";
  frontier:FrontierPlan|undefined;
  returnPath:Goal[]=[];
  readonly home:Goal;
  private excluded:Goal[]=[];
  private rejectedApproaches:RejectedApproach[]=[];
  private lastPlan=-Infinity;
  private progressTime:number;
  private progressPose:Goal;
  private lastContact:number;
  private returnStart=0;
  private explorationEnd:GroundMissionEvidence["explorationEnd"]=null;
  private returnOutcome:ReturnOutcome|null=null;
  private reached=0;
  private rejected=0;
  private returnFailures:Partial<Record<KnownPathFailure,number>>={};
  private lastReturnFailure:KnownPathFailure|null=null;
  private reobservationStart:number|null=null;
  private reobservationEpisodes=0;
  private recoveredRoutes=0;
  constructor(readonly startTime:number,pose:Goal,contacts:number,private readonly experimentalReturnAfterFirstFrontier=false,private readonly experimentalExtendedReturnBudget=false,private readonly experimentalReobservation=false){
    this.home={x:pose.x,y:pose.y};this.progressPose={...this.home};this.progressTime=startTime;this.lastContact=contacts;
  }
  get terminal(){return this.phase==="hold";}
  // Offline duration ablation: the default and all no-progress/clearance gates remain unchanged.
  get returnBudgetSeconds(){return this.experimentalExtendedReturnBudget?EXPERIMENTAL_RETURN_SECONDS:RETURN_SECONDS;}
  returnPlanningDiagnostic(){
    return {failures:{...this.returnFailures},lastFailure:this.lastReturnFailure,reobservationEpisodes:this.reobservationEpisodes,recoveredRoutes:this.recoveredRoutes};
  }
  get activeGoal(){return this.phase==="return"?this.home:this.frontier?.goal;}
  get activePath(){return this.phase==="return"?this.returnPath:this.frontier?.path??[];}
  evidence(time:number,pose:Goal):GroundMissionEvidence{
    return {phase:this.phase,explorationEnd:this.explorationEnd,returnOutcome:this.returnOutcome,frontiersReached:this.reached,frontiersRejected:this.rejected,home:{...this.home},homeErrorUnits:distance(pose,this.home),elapsedSeconds:Math.max(0,time-this.startTime)};
  }
  private beginReturn(time:number,pose:Goal,reason:NonNullable<GroundMissionEvidence["explorationEnd"]>){
    this.phase="return";this.explorationEnd=reason;this.returnStart=time;this.frontier=undefined;this.lastPlan=-Infinity;this.progressTime=time;this.progressPose={...pose};
  }
  private hold(reason:ReturnOutcome):DriveCommand{
    this.phase="hold";this.returnOutcome=reason;this.returnPath=[];return stop;
  }
  update(time:number,map:Float32Array,pose:Pose,contacts:number):DriveCommand{
    if(this.terminal)return stop;
    const contact=contacts>this.lastContact;this.lastContact=contacts;
    if(distance(pose,this.progressPose)>=5){this.progressPose={...pose};this.progressTime=time;}
    const stalled=time-this.progressTime>=6;
    if(this.phase==="explore"){
      if(time-this.startTime>=EXPLORATION_SECONDS)this.beginReturn(time,pose,"budget");
      else{
        const reached=!!this.frontier&&distance(pose,this.frontier.goal)<8;
        if(this.frontier&&(reached||contact||stalled)){
          if(contact||stalled&&!reached){
            // Record the actual initial route direction near the estimated
            // stopping pose, rather than blacklist entire map regions.
            const path=this.frontier.path;let closest=0;
            for(let i=1;i<path.length;i++)if(distance(pose,path[i])<distance(pose,path[closest]))closest=i;
            const aim=path[Math.min(closest+3,path.length-1)];
            if(aim&&distance(pose,aim)>=3){this.rejectedApproaches.push({origin:{x:pose.x,y:pose.y},heading:Math.atan2(aim.y-pose.y,aim.x-pose.x)});if(this.rejectedApproaches.length>8)this.rejectedApproaches.shift();}
          }
          this.excluded.push(this.frontier.goal);this.frontier=undefined;
          // A bumper/contact event is a rejected approach, even if the
          // estimated pose simultaneously enters the goal tolerance.
          if(reached&&!contact)this.reached++;else this.rejected++;
          this.lastPlan=-Infinity;this.progressTime=time;this.progressPose={...pose};
        }
        // Explicit offline ablation only; the normal mission still uses its
        // original exploration budget. A rejected frontier never qualifies.
        if(this.experimentalReturnAfterFirstFrontier&&this.reached>0)this.beginReturn(time,pose,"frontier-target");
        else if(time-this.lastPlan>=1){
          this.lastPlan=time;
          if(this.frontier){
            const path=planKnownPath(map,pose,this.frontier.goal);
            if(path.length)this.frontier={...this.frontier,path};
            else{this.excluded.push(this.frontier.goal);this.frontier=undefined;this.rejected++;}
          }
          this.frontier??=planFrontier(map,pose,this.excluded,this.rejectedApproaches);
          if(!this.frontier)this.beginReturn(time,pose,"no-eligible-frontier");
        }
        if(this.phase==="explore")return this.frontier?followKnownPath(pose,this.frontier.path):stop;
      }
    }
    // Return is independently bounded. No path means a visible hold, not a
    // blind drive towards the origin or a fabricated successful mission.
    // Arrival at home is not an explored-and-returned mission if no
    // measured frontier was reached, including a robot that never departed.
    if(distance(pose,this.home)<3)return this.hold(this.reached>0?"returned":"home-unexplored");
    if(time-this.returnStart>=this.returnBudgetSeconds)return this.hold("return-timeout");
    if(time-this.progressTime>=6)return this.hold("return-stalled");
    // Contact or an expired wait cannot be overridden by a newly valid map.
    if(this.reobservationStart!==null&&(contact||time-this.reobservationStart>EXPERIMENTAL_REOBSERVATION_SECONDS))return this.hold("return-unreachable");
    if(time-this.lastPlan>=1||contact){
      this.lastPlan=time;
      const result=planKnownPathDetailed(map,pose,this.home);
      this.returnPath=result.path;
      if(result.failure){
        this.lastReturnFailure=result.failure;
        this.returnFailures[result.failure]=(this.returnFailures[result.failure]??0)+1;
        // Offline only: wait for ordinary sensor/map updates. Never retain a
        // rejected route, reset the no-progress deadline, or command motion.
        const recoverable=result.failure==="disconnected"||result.failure.endsWith("not-observed-free")||result.failure.endsWith("inflated-obstacle");
        if(!this.experimentalReobservation||contact||!recoverable)return this.hold("return-unreachable");
        if(this.reobservationStart===null){this.reobservationStart=time;this.reobservationEpisodes++;}
      }else if(this.reobservationStart!==null){
        this.recoveredRoutes++;this.reobservationStart=null;
      }
    }
    if(this.reobservationStart!==null){
      if(contact||time-this.reobservationStart>=EXPERIMENTAL_REOBSERVATION_SECONDS)return this.hold("return-unreachable");
      return stop;
    }
    return followKnownPath(pose,this.returnPath);
  }
}
