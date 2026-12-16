import {CampusIndoorPortal} from "./campusIndoorPortal";
import {CampusIndoorMultifloor} from "./campusIndoorMultifloor";
import {indoorWalkingReference,type IndoorWalkingReceipt} from "./campusIndoorHumanoid";
export class CampusIndoorConnected{
 readonly portal:CampusIndoorPortal;
 indoor?:CampusIndoorMultifloor;
 private entryReceipt?:ReturnType<CampusIndoorPortal["summary"]>;
 handoff:{revision:number;scans:number;archive:number;distanceM:number;mapIdentity:boolean;estimatorIdentity:boolean}|null=null;
 stage:"entry"|"mapping"|"walking"|"reference-complete"|"hold"="entry";
 reason="Exterior apron approach";steps=0;
 walking:IndoorWalkingReceipt[]=[];
 constructor(readonly seed=6109,readonly door:"open"|"closed"="open"){this.portal=new CampusIndoorPortal("estimated",door,seed,true);}
 get terminal(){return this.stage==="reference-complete"||this.stage==="hold";}
 private hold(reason:string){this.stage="hold";this.reason=reason;}
 step(){
  if(this.terminal)return;
  if(++this.steps>7500){this.hold("Connected mission step budget");return;}
  if(this.stage==="entry"){
   this.portal.step();
   if(this.portal.stage==="hold"){this.hold(this.portal.reason);return;}
   if(this.portal.stage==="reference-complete"){
    this.entryReceipt=this.portal.summary();const c=this.portal.takeContinuation();
    if(!c){this.hold("Continuous entry authorization denied");return;}
    const run=new CampusIndoorMultifloor(this.seed,c);
    this.handoff={revision:c.map.revision,scans:c.scans,archive:c.archive.count,distanceM:c.distanceM,mapIdentity:run.ground.map===c.map,estimatorIdentity:run.ground.localization===c.localization};
    if(!this.handoff.mapIdentity||!this.handoff.estimatorIdentity){this.hold("Continuity invariant rejected");return;}
    this.indoor=run;this.stage="mapping";this.reason="Continuing ground exploration with original map and estimator";
   }
   return;
  }
  if(!this.indoor){this.hold("Missing indoor controller");return;}
  if(this.stage==="mapping"){
   this.indoor.step();
   if(this.indoor.stage==="hold"){this.hold(this.indoor.reason);return;}
   if(this.indoor.stage==="reference-complete"){this.stage="walking";this.reason="Validate measured-map walking references";}
   return;
  }
  this.walking=([0,1] as const).map(floor=>indoorWalkingReference(this.indoor!,floor,true));
  if(this.walking.some(r=>r.status!=="reference-ready")){this.hold("Walking reference not accepted on both floors");return;}
  this.stage="reference-complete";this.reason="Continuous entry, two floor returns and walking references accepted";
 }
 summary(){return {schema:"pg-indoor-connected/1",scope:"Synthetic apron and two floors; continuous planar entry; abstract vertical transport; separate reduced-order walking references; no real building entrance or UAV plant in this fixture",seed:this.seed,door:this.door,stage:this.stage,reason:this.reason,steps:this.steps,entry:this.entryReceipt??this.portal.summary(),handoff:this.handoff,indoor:this.indoor?.summary()??null,walking:this.walking};}
}
