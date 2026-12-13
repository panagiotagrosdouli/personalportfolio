import {AutonomousGroundMission} from "./autonomousGroundMission";
import {advanceCourtyardSimulation,SCENE_SCALE,type CourtyardSimulation,type DriveCommand} from "./portfolioSlam";
import {observedActorGoal} from "./slamNavigation";

/** A 30 Hz planner on the 60 Hz plant clock. Rendering and worker messages
 * may partition the stream anywhere, including halfway through a command.
 * Range, braking and pedestrian checks still run on every physics tick. */
export class CooperativeGroundLoop {
 readonly mission:AutonomousGroundMission;
 private held:DriveCommand={speed:0,turn:0};
 constructor(sim:CourtyardSimulation){
  this.mission=new AutonomousGroundMission(sim.time,sim.odometry,sim.blockedSteps,false,true);
 }
 tick(sim:CourtyardSimulation){
  if(sim.steps%2===0){
   const actor=observedActorGoal(sim.pedestrian?.history.at(-1),sim.time,SCENE_SCALE);
   this.held=this.mission.update(sim.time,sim.map,sim.odometry,sim.blockedSteps,actor);
  }
  return advanceCourtyardSimulation(sim,this.held);
 }
 settled(sim:CourtyardSimulation){
  return this.mission.terminal&&Math.abs(sim.linearVelocity)<2&&Math.abs(sim.angularVelocity)<.05;
 }
}
