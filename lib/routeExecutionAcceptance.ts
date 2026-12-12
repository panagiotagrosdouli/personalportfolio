import type {CooperativeEvidence} from "./cooperativeSupervisor";
export const HUMANOID_ROUTE_RESULT="pg-humanoid-route-result";
/** Only sampled reference execution, not a physical contact-force proof. */
export function sampledRouteAccepted(steps:number,duration:number,execution:NonNullable<CooperativeEvidence["execution"]>){
 const ankle=execution.maxAnkleErrorM,stance=execution.maxStanceErrorM,sole=execution.maxSoleErrorM;
 return Number.isSafeInteger(steps)&&steps>0&&Number.isFinite(duration)&&duration>0&&execution.steps===steps&&Number.isFinite(execution.elapsed)&&execution.elapsed>=duration&&execution.endpointErrorM>=0&&execution.endpointErrorM<=.025&&typeof ankle==="number"&&ankle>=0&&ankle<=.01&&typeof stance==="number"&&stance>=0&&stance<=.01&&typeof sole==="number"&&sole>=0&&sole<=.01&&Number.isSafeInteger(execution.samples)&& (execution.samples??0)>steps&&Number.isSafeInteger(execution.observedStepIndices)&&(execution.observedStepIndices??0)===steps+1&&(execution.samples??0)>=(execution.observedStepIndices??0);
}

export function routeExecutionAccepted(plan:CooperativeEvidence,execution:NonNullable<CooperativeEvidence["execution"]>){return plan.humanoid==="planned"&&sampledRouteAccepted(plan.steps,plan.plannedDuration,execution);}
