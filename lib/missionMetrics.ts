import type {MissionResult} from "./missionResult";
export type MissionMetric={system:string;metric:string;value:number|string|null;unit:string};
/** A flat, auditable view of recorded mission evidence. Missing measurements
 * stay null, not zero. Counts are not success rates or hardware validation. */
export function missionMetricRows(result:MissionResult):MissionMetric[]{
 const rows:MissionMetric[]=[];
 const add=(system:string,metric:string,value:number|string|null|undefined,unit="")=>rows.push({system,metric,value:typeof value==="number"?(Number.isFinite(value)?value:null):value??null,unit});
 const a=result.aerial,f=a?.flight,l=a?.localizationEvaluation,m=a?.aerialTransfer,e=a?.exploration,g=result.metrics,p=g?.pedestrian,h=result.cooperative?.execution;
 if(a){
  add("UAV","Flight samples",f?.samples,"samples");add("UAV","Survey distance",f?.distanceM,"m");add("UAV","Cross-track RMSE",f?.routeCrossTrackRmseM,"m");add("UAV","Velocity target RMSE",f?.velocityTargetRmseMps,"m/s");add("UAV","Peak sampled acceleration",f?.peakSampledAccelerationMps2,"m/s²");add("UAV","Peak sampled jerk",f?.peakSampledJerkMps3,"m/s³");add("UAV","Peak body tilt",f?.peakTiltDeg,"deg");add("UAV","Energy",f?.energyWh,"Wh");add("UAV","Contact verified",f?String(f.contactVerified):null);
  add("Vision","Processed pairs",a.visualPairsProcessed,"pairs");add("Vision","Matched pairs",a.visualMatchedPairs,"pairs");add("Vision","Accepted visual updates",a.visualUpdates,"updates");add("Vision","Innovation rejections",a.visualInnovationRejected,"updates");add("Vision","Late updates",a.visualLate,"updates");add("Vision","Invalid updates",a.visualInvalid,"updates");add("Vision","Metric RGB-D pairs",a.rgbdTranslationPairs,"pairs");add("Vision","Accepted RGB-D updates",a.rgbdVelocityUpdates,"updates");add("Vision","Depth reconstruction returns",a.depthReconstructionReturns,"returns");
  add("Localization","Paired evaluation duration",l?.seconds,"s");add("Localization","Sensor-only position RMSE",l?.baselinePositionRmseM,"m");add("Localization","Vision-assisted position RMSE",l?.fusedPositionRmseM,"m");add("Localization","Sensor-only velocity RMSE",l?.baselineVelocityRmseMps,"m/s");add("Localization","Vision-assisted velocity RMSE",l?.fusedVelocityRmseMps,"m/s");
 }
 if(e){add("Exploration","State",e.state);add("Exploration","Reason",e.reason);add("Exploration","Observed columns",e.observedColumns,"columns");add("Exploration","Selected inspection goals",e.selectedGoals,"goals");add("Exploration","Completed inspection goals",e.completedGoals,"goals");add("Exploration","Returned",String(e.returned));}
 if(m){add("Transfer","Schema",m.schema);add("Transfer","Registration",m.registration.kind);add("Transfer","Observed surface cells",m.cells.length,"cells");add("Transfer","Unknown coarse cells",m.unknownCells,"cells");add("Transfer","Weak prior cells",m.weakPriorCells,"cells");add("Transfer","Excluded prior cells",m.excludedPriorCells,"cells");}
 add("UGV","Scans",result.scans,"scans");add("UGV","Position RMSE",result.scans>0?result.rmse:null,"m");add("UGV","Adjacent scan RPE",g?.scanSamples?g.rpeMeters:null,"m");add("UGV","Heading RMSE",g?.scanSamples?g.headingRmseDeg:null,"deg");add("UGV","Mean NIS",g?.meanNis);add("UGV","Mean NEES",g?.meanNees);add("UGV","Blocked physics ticks",g?.blockedTicks,"ticks");
 if(p){add("Pedestrian","Observations",p.observations,"observations");add("Pedestrian","Missed samples",p.missed,"samples");add("Pedestrian","Limited ticks",p.limitedTicks,"ticks");add("Pedestrian","Infeasible ticks",p.infeasibleTicks,"ticks");add("Pedestrian","Conflict ticks",p.conflictTicks,"ticks");add("Pedestrian","Minimum realized separation",p.minimumSeparationM,"m");}
 if(result.cooperative){add("Humanoid","Execution status",result.cooperative.humanoid);add("Humanoid","Planned footsteps",result.cooperative.steps,"steps");add("Humanoid","Endpoint error",h?.endpointErrorM,"m");add("Humanoid","Sampled ankle error",h?.maxAnkleErrorM,"m");add("Humanoid","Sampled stance error",h?.maxStanceErrorM,"m");}
 return rows;
}
export function missionMetricsCsv(result:MissionResult){
 const quote=(v:string|number|null)=>'"'+String(v??"").replaceAll('"','""')+'"';
 return ["system,metric,value,unit",...missionMetricRows(result).map(r=>[r.system,r.metric,r.value,r.unit].map(quote).join(","))].join("\r\n")+"\r\n";
}
