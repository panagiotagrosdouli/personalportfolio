import type {FlightVector} from "./dronePhysics";
import {timedSurveySpeed,SURVEY_MAX_SPEED,SURVEY_MAX_VERTICAL_SPEED,SURVEY_LANDING_SPEED} from "./timedSurvey";
const difference=(a:FlightVector,b:FlightVector)=>({x:a.x-b.x,y:a.y-b.y,z:a.z-b.z});
const length=(v:FlightVector)=>Math.hypot(v.x,v.y,v.z);
const scale=(v:FlightVector,k:number)=>({x:v.x*k,y:v.y*k,z:v.z*k});
const sum=(a:FlightVector,b:FlightVector)=>({x:a.x+b.x,y:a.y+b.y,z:a.z+b.z});
const unit=(v:FlightVector)=>scale(v,1/Math.max(1e-9,length(v)));
const dot=(a:FlightVector,b:FlightVector)=>a.x*b.x+a.y*b.y+a.z*b.z;
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
export function minimumJerkProgress(elapsed:number,duration:number){
 const d=Math.max(1e-6,duration),t=clamp(elapsed/d,0,1);
 if(t===0||t===1)return {position:t,velocity:0,acceleration:0};
 return {position:t*t*t*(10+t*(-15+6*t)),velocity:30*t*t*(1-t)*(1-t)/d,acceleration:60*t*(1-t)*(1-2*t)/(d*d)};
}
/** Minimum duration of a rest-to-rest quintic reference under analytic
 * peak speed, acceleration and jerk bounds. These constrain the reference,
 * not the sampled physical acceleration of the closed-loop aircraft. */
export function minimumJerkDuration(distance:number,maxSpeed:number,maxAcceleration:number,maxJerk:number){
 if(![distance,maxSpeed,maxAcceleration,maxJerk].every(Number.isFinite)||distance<0||maxSpeed<=0||maxAcceleration<=0||maxJerk<=0)return Infinity;
 return Math.max(2,1.875*distance/maxSpeed,Math.sqrt(5.78*distance/maxAcceleration),Math.cbrt(60*distance/maxJerk));
}
export type SurveyGuidance={index:number;legElapsed:number;legOrigin:FlightVector|null;legDuration:number;yawReference?:number;};
export function createSurveyGuidance(index=1):SurveyGuidance{return {index,legElapsed:0,legOrigin:null,legDuration:0};}
export function resetSurveyLeg(state:SurveyGuidance,index=state.index){state.index=index;state.legElapsed=0;state.legOrigin=null;state.legDuration=0;}
/** Position/velocity reference for a bounded survey. Vertical stages use
 * zero endpoint velocity and acceleration quintics. Cruise steers along
 * a short continuous look-ahead on the rounded polyline. */
export const SURVEY_YAW_RATE=.85;
// Conservative terminal reference limits. Disturbed approaches retain the
// independent impact, contact, footprint and motor-rundown acceptance gates.
export const TERMINAL_DESCENT_SPEED=.85,TERMINAL_DESCENT_ACCELERATION=.8,TERMINAL_DESCENT_JERK=2;
/** Follow the horizontal polyline by arc length, not by jumping the target
 * at waypoint boundaries. The projection is clamped to the current segment.
 * Never look past the last horizontal stop or a vertical/reversing leg. */
export function surveyLookAhead(route:readonly FlightVector[],index:number,position:FlightVector,lookAhead:number):FlightVector{
 const previous=route[index-1],waypoint=route[index];
 if(!previous||!waypoint)return {...position};
 const leg=difference(waypoint,previous),len=length(leg);
 if(len<1e-6||!Number.isFinite(lookAhead)||lookAhead<=0)return {...waypoint};
 const projection=dot(difference(position,previous),unit(leg));
 // Guidance may advance up to 1.6 m before a rounded waypoint. Preserve
 // the preceding arc-length origin until the aircraft reaches the junction,
 // rather than jumping the look-ahead forward on the newly selected leg.
 // Never look backwards across a takeoff, reversal or vertical boundary.
 if(index>=2&&projection<0){
  const before=route[index-2],incoming=difference(previous,before),incomingLength=length(incoming);
  if(incomingLength>1e-6&&Math.abs(incoming.y)<=1&&Math.abs(leg.y)<=1&&dot(unit(incoming),unit(leg))>=.35){
   const incomingProjection=dot(difference(position,before),unit(incoming));
   const toJunction=incomingLength-incomingProjection;
   if(toJunction>0&&toJunction<=1.6&&length(difference(position,previous))<=1.6){
    return surveyLookAhead(route,index-1,position,lookAhead);
   }
  }
 }
 const along=clamp(projection,0,len);
 let remaining=lookAhead-(len-along);
 if(remaining<=0)return sum(previous,scale(unit(leg),Math.min(len,along+lookAhead)));
 let end=waypoint;
 for(let j=index+1;j<route.length;j++){
  const next=route[j],span=difference(next,end),spanLength=length(span);
  if(Math.abs(span.y)>1||dot(unit(difference(end,route[j-2])),unit(span))<.35)break;
  if(spanLength<1e-6)continue;
  if(remaining<=spanLength)return sum(end,scale(unit(span),remaining));
  remaining-=spanLength;end=next;
 }
 return {...end};
}
/** Rate-limited shortest-arc heading reference. Hold heading during hover,
 * rather than chasing small position-error vectors near a waypoint. */
export function surveyHeading(state:SurveyGuidance,yaw:number,direction:FlightVector,speed:number,dt:number){
 const current=state.yawReference??yaw;
 if(!Number.isFinite(current)||!Number.isFinite(dt)||dt<=0)return yaw;
 const desired=speed>=.6&&Math.hypot(direction.x,direction.z)>1e-6?Math.atan2(-direction.x,-direction.z):current;
 const error=Math.atan2(Math.sin(desired-current),Math.cos(desired-current));
 state.yawReference=current+clamp(error,-SURVEY_YAW_RATE*dt,SURVEY_YAW_RATE*dt);
 return state.yawReference;
}
/** The authorized footprint and flown terminal waypoint must be identical. */
export function selectedLandingWaypoints(hover:FlightVector,site:{x:number;z:number}):FlightVector[]{
 const target={x:site.x,y:.18,z:site.z};
 return Math.hypot(site.x-hover.x,site.z-hover.z)>1e-6?[{...target,y:hover.y},target]:[target];
}
export function surveyGuidance(state:SurveyGuidance,route:readonly FlightVector[],position:FlightVector,velocity:FlightVector,yaw:number,cruise:number,dt:number,pointToPoint=false,landingReady=true){
 const zero={x:0,y:0,z:0};
 for(let attempt=0;attempt<2;attempt++){
  if(state.index>=route.length)return {velocityTarget:zero,accelerationFeedforward:zero,yawTarget:yaw};
  const i=state.index,waypoint=route[i],previous=route[i-1],next=route[i+1];
  const leg=difference(waypoint,previous),delta=difference(waypoint,position),distance=length(delta);
  const vertical=Math.abs(leg.y)>1&&Math.hypot(leg.x,leg.z)<.5;
  const gate=!next||Math.abs(leg.y)>1||Math.abs(next.y-waypoint.y)>1;
  const reversal=next&&dot(unit(leg),unit(difference(next,waypoint)))<.35;
  const blend=!gate&&!reversal;
  const contactEndpoint=!next&&Math.abs(waypoint.y-.18)<=.003;
  const terminalContact=contactEndpoint&&!landingReady;
  if(vertical||pointToPoint||terminalContact){
   if(!state.legOrigin){state.legOrigin={...position};const d=length(difference(waypoint,state.legOrigin));
    const contactDescent=i===route.length-1&&Math.abs(waypoint.y-.18)<=.003;
    const maxSpeed=pointToPoint?Math.min(2,Math.max(.5,cruise)):contactDescent?TERMINAL_DESCENT_SPEED:i===route.length-1?SURVEY_LANDING_SPEED:SURVEY_MAX_VERTICAL_SPEED;
    state.legDuration=minimumJerkDuration(d,maxSpeed,pointToPoint?1.5:contactDescent?TERMINAL_DESCENT_ACCELERATION:2.5,pointToPoint?4:contactDescent?TERMINAL_DESCENT_JERK:8);
   }
   state.legElapsed+=dt;
   const terminal=i===route.length-1;
   if(state.legElapsed>=state.legDuration&&distance<(terminal?.08:.28)&&length(velocity)<(terminal?.25:.45)&&(!contactEndpoint||(landingReady&&position.y<=waypoint.y+.003))){resetSurveyLeg(state,i+1);continue;}
   const q=minimumJerkProgress(state.legElapsed,state.legDuration),span=difference(waypoint,state.legOrigin);
   const target=sum(state.legOrigin,scale(span,q.position)),feedback=scale(difference(target,position),1.6);
   const desired=sum(scale(span,q.velocity),feedback);
   // After the planned descent, command gentle downward contact instead of
   // declaring touchdown while hovering within the waypoint tolerance.
   // Reaching the nominal plane does not establish a supporting contact.
   // Keep the existing gentle contact-seeking command above/on the plane
   // until the external physical gate reports readiness. Below the plane,
   // leave the upward position feedback intact rather than drive penetration.
   if(contactEndpoint&&state.legElapsed>=state.legDuration&&(position.y>waypoint.y+.001||(!landingReady&&position.y>=waypoint.y)))desired.y=Math.min(desired.y,-.12);
   if(pointToPoint){const cap=Math.min(2,Math.max(.5,cruise)),horizontal=Math.hypot(desired.x,desired.z),k=Math.min(1,cap/Math.max(1e-9,horizontal));const target={x:k*desired.x,y:clamp(desired.y,-.5,.5),z:k*desired.z};return {velocityTarget:target,accelerationFeedforward:scale(span,q.acceleration),yawTarget:surveyHeading(state,yaw,target,Math.hypot(target.x,target.z),dt)};}
   return {velocityTarget:{x:clamp(desired.x,-1.5,1.5),y:clamp(desired.y,-SURVEY_MAX_VERTICAL_SPEED,SURVEY_MAX_VERTICAL_SPEED),z:clamp(desired.z,-1.5,1.5)},accelerationFeedforward:scale(span,q.acceleration),yawTarget:surveyHeading(state,yaw,zero,0,dt)};
  }
  const along=dot(difference(position,previous),unit(leg)),cross=length(difference(difference(position,previous),scale(unit(leg),along)));
  if((blend&&(distance<1.6||(along>=length(leg)&&cross<2.8)))||(!blend&&distance<.32&&length(velocity)<.65&&(!contactEndpoint||landingReady))){resetSurveyLeg(state,i+1);continue;}
  let remaining=distance,cornerDistance=Infinity;
  for(let j=i;j<route.length-2;j++){
   const l=length(difference(route[j+1],route[j]));if(l<5&&cornerDistance===Infinity)cornerDistance=remaining;remaining+=l;
  }
  if(distance<6&&length(leg)<5)cornerDistance=0;
  if(!blend)remaining=distance;
  const cornerCap=cornerDistance<Infinity?Math.sqrt(3.2**2+2*1.6*Math.max(0,cornerDistance-2)):Infinity;
  const stopCap=!blend?Math.sqrt(2*1.6*distance):Infinity;
  const speed=Math.min(cornerCap,stopCap,SURVEY_MAX_SPEED,timedSurveySpeed(distance,Math.abs(unit(delta).y),remaining,Math.min(cruise,7.5),i===route.length-1,cornerDistance),!blend?distance*.9:Infinity);
  // Look ahead along the actual rounded perimeter. A bounded 2.4–4 m
  // horizon gives advance notice of bends without cutting across the campus.
  const lookAhead=clamp(length(velocity)*.65,2.4,4);
  const aim=blend?difference(surveyLookAhead(route,i,position,lookAhead),position):delta;
  const target=scale(unit(aim),speed);
  // Use the commanded direction only while translating, with continuous
  // yaw across waypoint boundaries and a deadband around station keeping.
  const yawTarget=surveyHeading(state,yaw,target,Math.hypot(target.x,target.z),dt);
  return {velocityTarget:target,accelerationFeedforward:zero,yawTarget};
 }
 return {velocityTarget:zero,accelerationFeedforward:zero,yawTarget:yaw};
}

/** Fixed mapped demonstration perimeter. Preserve the existing 13 m exterior
 * clearance and 7 m radius; sample the tangent arcs at 15 degrees rather than
 * 30 degrees. This is not a planner or a change to cooperative waypoints. */
export function mappedSurveyRoute(bounds:{west:number;east:number;north:number;south:number},launchX:number,altitude=5.8):FlightVector[]{
 const {west,east,north,south}=bounds,radius=7;
 const route:FlightVector[]=[{x:launchX,y:.18,z:south},{x:launchX,y:altitude,z:south}];
 const corner=(x:number,z:number,from:number)=>{
  for(let i=0;i<=6;i++){
   const angle=from-i*Math.PI/12;
   route.push({x:x+radius*Math.cos(angle),y:altitude,z:z+radius*Math.sin(angle)});
  }
 };
 corner(east-radius,south-radius,Math.PI/2);
 corner(east-radius,north+radius,0);
 corner(west+radius,north+radius,-Math.PI/2);
 corner(west+radius,south-radius,-Math.PI);
 route.push({x:launchX,y:altitude,z:south},{x:launchX,y:.18,z:south});
 return route;
}

/** Round illustrative level-flight corners with tangent arcs. Preserve
 * vertical stages, reversals and endpoints. The original fallback endpoint
 * remains illustrative, not a contact-verified touchdown. */
export function roundSurveyCorners(route:readonly FlightVector[],radius:number,segmentAngle=Math.PI/12):FlightVector[]{
 if(!Number.isFinite(radius)||radius<=0||!Number.isFinite(segmentAngle)||segmentAngle<=0)return route.map(p=>({...p}));
 const out:FlightVector[]=[];
 for(let i=0;i<route.length;i++){
  const p=route[i],a=route[i-1],b=route[i+1];
  if(!a||!b||Math.abs(a.y-p.y)>1e-6||Math.abs(b.y-p.y)>1e-6){out.push({...p});continue;}
  const inX=p.x-a.x,inZ=p.z-a.z,outX=b.x-p.x,outZ=b.z-p.z,li=Math.hypot(inX,inZ),lo=Math.hypot(outX,outZ);
  if(li<1e-6||lo<1e-6){out.push({...p});continue;}
  const ux=inX/li,uz=inZ/li,vx=outX/lo,vz=outZ/lo;
  const turn=Math.acos(clamp(ux*vx+uz*vz,-1,1)),side=Math.sign(ux*vz-uz*vx);
  if(turn<segmentAngle||turn>Math.PI*.7||side===0){out.push({...p});continue;}
  const tangent=Math.min(radius*Math.tan(turn/2),li*.48,lo*.48),r=tangent/Math.tan(turn/2);
  const sx=p.x-ux*tangent,sz=p.z-uz*tangent,cx=sx-uz*side*r,cz=sz+ux*side*r;
  const start=Math.atan2(sz-cz,sx-cx),n=Math.ceil(turn/segmentAngle);
  for(let k=0;k<=n;k++){const t=start+side*turn*k/n;out.push({x:cx+r*Math.cos(t),y:p.y,z:cz+r*Math.sin(t)});}
 }
 return out;
}
