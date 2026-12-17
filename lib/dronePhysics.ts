import {advanceLandingGear} from "./landingGear";
import type { Vector3 } from "three";
import {AIRFRAME_MASS,AIRFRAME_INERTIA,MAX_TOTAL_THRUST,MAX_REACTION_TORQUE,attitudeTorque,integrateAttitude,dragCoefficient,groundContact} from "./rigidBodyMechanics";

// Illustrative scene units, not a calibrated aircraft or certified sensor.
export const AERIAL_SENSOR_RANGE = 80;
export const ROTOR_MAX_ANGULAR_SPEED = 2 * Math.PI * 35; // 2,100 RPM as a visual reference, not a measured motor specification.
export const ROTOR_MOTOR_TIME_CONSTANT = 0.18;

export type RotorMotorState = { phase: number; angularVelocity: number };

export function createRotorMotorState(): RotorMotorState {
  return { phase: 0, angularVelocity: 0 };
}

/** Integrate a first-order motor response exactly for a constant throttle command. */
export function stepRotorMotor(
  state: RotorMotorState,
  throttle: number,
  dt: number,
  maxAngularSpeed = ROTOR_MAX_ANGULAR_SPEED,
  timeConstant = ROTOR_MOTOR_TIME_CONSTANT,
) {
  const elapsed = Number.isFinite(dt) ? Math.max(0, dt) : 0;
  const command = Number.isFinite(throttle) ? Math.max(0, Math.min(1, throttle)) : 0;
  const target = command * Math.max(0, maxAngularSpeed);
  const tau = Math.max(0.001, timeConstant);
  const decay = Math.exp(-elapsed / tau);
  const initialSpeed = Math.max(0, state.angularVelocity);
  const travelled = target * elapsed + (initialSpeed - target) * tau * (1 - decay);
  state.phase = (state.phase + travelled) % (2 * Math.PI);
  state.angularVelocity = target + (initialSpeed - target) * decay;
  return state;
}

export type FlightVector={x:number;y:number;z:number};
export type FlightEnvironment={wind?:FlightVector;groundHeight?:number;distributedGear?:boolean};
export type GroundContactTelemetry={clearedGround:boolean;supportFeet?:number;supportSeconds?:number;maxCompressionM?:number;peakImpactSpeedMps:number|null;firstTouchdownSpeedMps:number|null;firstTouchdownNormalImpulseNs:number|null;peakNormalForceN:number|null;peakPostLiftoffNormalForceN:number|null};
export type FlightControls = { unloadGear?:boolean; environment?:FlightEnvironment; forward:number; right:number; climb:number; yaw:number; brake?:boolean; velocityTarget?:FlightVector; yawTarget?:number; accelerationFeedforward?:FlightVector };
export type QuadrotorDynamicsState = {
  position:{x:number;y:number;z:number};
  velocity:{x:number;y:number;z:number};
  roll:number; pitch:number; yaw:number;
  rollRate:number; pitchRate:number; yawRate:number;
  throttle:number; accumulator:number; simulationTime:number;
  velocityIntegral:FlightVector; accelerationCommand:FlightVector;
  motor:RotorMotorState;
  motors:RotorMotorState[]; motorsInitialized:boolean;
  thrustForce:number;bodyTorque:FlightVector;groundNormalForce:number;
  /** Monotonic contact substep count; diagnostic only. */
  groundContactSteps:number;
  contactTelemetry:GroundContactTelemetry;
  electricalPowerW:number;energyUsedWh:number;
};

// Illustrative electrical model only; not a measured motor/battery curve.
export const MODEL_BATTERY_WH=75;
export function modeledRotorPower(motors:readonly RotorMotorState[]){
  return 12+motors.reduce((sum,m)=>sum+180*Math.max(0,Math.min(1,m.angularVelocity/ROTOR_MAX_ANGULAR_SPEED))**3,0);
}
const GRAVITY=9.81;
const MAX_THRUST_ACCELERATION=GRAVITY*2.15;
const PHYSICS_STEP=1/120;
const MAX_ATTITUDE=Math.PI*24/180;
export const SURVEY_MAX_TILT=Math.PI*18/180;
export const SURVEY_GENTLE_CRUISE=6.7;
/** Project desired force onto a single circular thrust cone, preserving its
 * horizontal direction and vertical support. YZX convention matches rendering. */
export function thrustAttitude(x:number,y:number,z:number,yaw:number,maxTilt:number){
 const fy=Math.max(1e-6,y),horizontal=Math.hypot(x,z),scale=Math.min(1,fy*Math.tan(maxTilt)/Math.max(1e-9,horizontal));
 const c=Math.cos(yaw),s=Math.sin(yaw),lx=scale*(c*x-s*z),lz=scale*(s*x+c*z);
 return {roll:Math.atan2(lx,fy),pitch:Math.atan2(lz,Math.hypot(lx,fy))};
}
export function totalTilt(roll:number,pitch:number){return Math.acos(Math.max(-1,Math.min(1,Math.cos(roll)*Math.cos(pitch))));}
const clampControl=(value:number)=>Number.isFinite(value)?Math.max(-1,Math.min(1,value)):0;

/** Create a bounded, illustrative quadrotor flight state in scene units. */
export function createQuadrotorDynamicsState(position={x:0,y:1.8,z:0},yaw=0):QuadrotorDynamicsState{
  return {
    position:{...position},velocity:{x:0,y:0,z:0},roll:0,pitch:0,yaw,
    rollRate:0,pitchRate:0,yawRate:0,throttle:0,accumulator:0,simulationTime:0,motor:createRotorMotorState(),
    velocityIntegral:{x:0,y:0,z:0},accelerationCommand:{x:0,y:0,z:0},
    motors:Array.from({length:4},()=>createRotorMotorState()),motorsInitialized:false,
    thrustForce:0,bodyTorque:{x:0,y:0,z:0},groundNormalForce:0,groundContactSteps:0,contactTelemetry:{clearedGround:false,peakImpactSpeedMps:null,firstTouchdownSpeedMps:null,firstTouchdownNormalImpulseNs:null,peakNormalForceN:null,peakPostLiftoffNormalForceN:null},electricalPowerW:12,energyUsedWh:0,
  };
}

/** Initialize an already airborne, level aircraft at its modeled hover equilibrium.
 * Ground-start missions continue using the original motor spin-up state. */
export function createAirborneQuadrotorDynamicsState(position:FlightVector,yaw=0,groundHeight=0):QuadrotorDynamicsState{
 const state=createQuadrotorDynamicsState(position,yaw);
 if(![position.x,position.y,position.z,yaw,groundHeight].every(Number.isFinite)||position.y<=groundHeight)throw new RangeError("Invalid airborne initial pose");
 const groundEffect=1+.07*Math.exp(-(position.y-groundHeight)/.45);
 state.throttle=Math.sqrt(GRAVITY/(MAX_THRUST_ACCELERATION*groundEffect));
 state.motor.angularVelocity=state.throttle*ROTOR_MAX_ANGULAR_SPEED;
 for(const motor of state.motors)motor.angularVelocity=state.motor.angularVelocity;
 state.motorsInitialized=true;state.contactTelemetry.clearedGround=true;
 state.thrustForce=AIRFRAME_MASS*GRAVITY;state.electricalPowerW=modeledRotorPower(state.motors);
 return state;
}

/**
 * Fixed-step rigid-body approximation shared by autonomous and manual piloting. Collective thrust
 * follows motor speed squared; attitude uses a damped rate controller, with
 * gravity and linear aerodynamic drag applied in world coordinates.
 */
export function stepQuadrotorDynamics(state:QuadrotorDynamicsState,controls:FlightControls,dt:number){
  const elapsed=Number.isFinite(dt)?Math.min(.2,Math.max(0,dt)):0;
  state.accumulator+=elapsed;
  const forward=clampControl(controls.forward),right=clampControl(controls.right);
  const climbInput=clampControl(controls.climb),yawCommand=clampControl(controls.yaw);
  while(state.accumulator+1e-10>=PHYSICS_STEP){
    const h=PHYSICS_STEP;
    let rollTarget=right*MAX_ATTITUDE;
    let pitchTarget=-forward*MAX_ATTITUDE;
    // Vertical-rate feedback prevents momentum from turning neutral throttle into drift.
    let climb=clampControl(climbInput-state.velocity.y*.28);
    if(controls.brake || (Math.abs(forward)<.01 && Math.abs(right)<.01)){
      const forwardSpeed=-(state.velocity.x*Math.sin(state.yaw)+state.velocity.z*Math.cos(state.yaw));
      const rightSpeed=state.velocity.x*Math.cos(state.yaw)-state.velocity.z*Math.sin(state.yaw);
      const brakingGain=controls.brake ? .14 : .07;
      pitchTarget=Math.max(-MAX_ATTITUDE,Math.min(MAX_ATTITUDE,forwardSpeed*brakingGain));
      rollTarget=Math.max(-MAX_ATTITUDE,Math.min(MAX_ATTITUDE,-rightSpeed*brakingGain));
      if(controls.brake)climb=clampControl(-state.velocity.y*.28);
    }
    let verticalAcceleration: number | undefined;
    if(controls.velocityTarget){
      const target=controls.velocityTarget,feed=controls.accelerationFeedforward??{x:0,y:0,z:0};
      const ex=target.x-state.velocity.x,ey=target.y-state.velocity.y,ez=target.z-state.velocity.z;
      const integral=state.velocityIntegral;
      integral.x=Math.max(-2,Math.min(2,integral.x+ex*h));integral.y=Math.max(-1,Math.min(1,integral.y+ey*h));integral.z=Math.max(-2,Math.min(2,integral.z+ez*h));
      let ax=3.4*ex+.04*integral.x+feed.x,ay=2.8*ey+.35*integral.y+feed.y,az=3.4*ez+.04*integral.z+feed.z;
      const norm=Math.hypot(ax,az);if(norm>3.5){ax*=3.5/norm;az*=3.5/norm;}ay=Math.max(-3,Math.min(3,ay));
      // Bound the change of acceleration (jerk) before attitude conversion.
      const cmd=state.accelerationCommand,dx=ax-cmd.x,dy=ay-cmd.y,dz=az-cmd.z;
      const step=Math.min(1,16*h/Math.max(1e-9,Math.hypot(dx,dy,dz)));
      cmd.x+=dx*step;cmd.y+=dy*step;cmd.z+=dz*step;
      const wind=controls.environment?.wind??{x:0,y:0,z:0};
      const relative={x:state.velocity.x-wind.x,y:state.velocity.y-wind.y,z:state.velocity.z-wind.z};
      const drag=dragCoefficient(Math.hypot(relative.x,relative.y,relative.z));
      const fx=cmd.x+drag*relative.x,fz=cmd.z+drag*relative.z,fy=Math.max(4,GRAVITY+cmd.y+drag*relative.y);
      const attitude=thrustAttitude(fx,fy,fz,state.yaw,SURVEY_MAX_TILT);
      rollTarget=attitude.roll;pitchTarget=attitude.pitch;
      verticalAcceleration=fy-GRAVITY;
    }else{
      state.velocityIntegral.x=state.velocityIntegral.y=state.velocityIntegral.z=0;
      state.accelerationCommand.x=state.accelerationCommand.y=state.accelerationCommand.z=0;
    }
    // Manual diagonal commands and braking also share a single thrust cone.
    if(!controls.velocityTarget){
      const limited=thrustAttitude(Math.sin(rollTarget)*Math.cos(pitchTarget),Math.cos(rollTarget)*Math.cos(pitchTarget),Math.sin(pitchTarget),0,MAX_ATTITUDE);
      rollTarget=limited.roll;pitchTarget=limited.pitch;
    }
    const attitudeKp=controls.velocityTarget?24:15,attitudeKd=controls.velocityTarget?9:5.4;
    const rollAccel=(rollTarget-state.roll)*attitudeKp-state.rollRate*attitudeKd;
    const pitchAccel=(pitchTarget-state.pitch)*attitudeKp-state.pitchRate*attitudeKd;
    const yawError=controls.yawTarget===undefined?0:Math.atan2(Math.sin(controls.yawTarget-state.yaw),Math.cos(controls.yawTarget-state.yaw));
    const targetYawRate=controls.yawTarget===undefined?yawCommand*1.35:Math.max(-1.35,Math.min(1.35,2.4*yawError));
    const yawAccel=(targetYawRate-state.yawRate)*7;
    const environment=controls.environment,wind=environment?.wind??{x:0,y:0,z:0};
    const groundDistance=environment?.groundHeight===undefined?Infinity:Math.max(0,state.position.y-environment.groundHeight);
    // Small bounded induced-power correction near a flat supporting surface.
    const groundEffect=1+.07*Math.exp(-groundDistance/.45);
    const verticalSupport=Math.max(.55,Math.cos(state.roll)*Math.cos(state.pitch))*groundEffect;
    const hoverCommand=Math.sqrt(GRAVITY/(MAX_THRUST_ACCELERATION*verticalSupport));
    state.throttle=Math.max(0,Math.min(1,verticalAcceleration===undefined?hoverCommand+climb*.14:Math.sqrt(Math.max(0,GRAVITY+verticalAcceleration)/(MAX_THRUST_ACCELERATION*verticalSupport))));
    if(controls.unloadGear)state.throttle=0;
    if(!state.motorsInitialized){
      for(const m of state.motors)m.angularVelocity=state.motor.angularVelocity;
      state.motorsInitialized=true;
    }
    stepRotorMotor(state.motor,state.throttle,h);
    const collective=(state.motor.angularVelocity/ROTOR_MAX_ANGULAR_SPEED)**2;
    const rates={roll:state.rollRate,pitch:state.pitchRate,yaw:state.yawRate};
    const torque=attitudeTorque(state,rates,{roll:rollAccel,pitch:pitchAccel,yaw:yawAccel});
    const demand=mixRotorThrust(collective,-torque.z/AIRFRAME_INERTIA.z,torque.x/AIRFRAME_INERTIA.x,torque.y/AIRFRAME_INERTIA.y);
    // Contact transfers the aircraft weight to compliant feet. Use the existing
    // motor rundown time constant rather than the fast attitude-control response
    // to avoid a sudden thrust collapse while only part of the gear is supported.
    for(let i=0;i<4;i++)stepRotorMotor(state.motors[i],controls.unloadGear?0:Math.sqrt(demand[i]),h,ROTOR_MAX_ANGULAR_SPEED,controls.unloadGear?ROTOR_MOTOR_TIME_CONSTANT:.035);
    state.electricalPowerW=modeledRotorPower(state.motors);
    state.energyUsedWh+=state.electricalPowerW*h/3600;
    const loads=rotorLoads(state.motors);
    const applied={x:loads.pitch*AIRFRAME_INERTIA.x,y:loads.yaw*AIRFRAME_INERTIA.y,z:-loads.roll*AIRFRAME_INERTIA.z};
    const useGear=environment?.distributedGear&&environment.groundHeight!==undefined&&
      state.position.y-environment.groundHeight<.25+Math.abs(state.velocity.y)*h;
    if(!useGear){
      state.contactTelemetry.supportSeconds=0;state.contactTelemetry.supportFeet=0;
      const updated=integrateAttitude(state,rates,applied,h);
      state.roll=updated.attitude.roll;state.pitch=updated.attitude.pitch;state.yaw=updated.attitude.yaw;
      state.rollRate=updated.rates.roll;state.pitchRate=updated.rates.pitch;state.yawRate=updated.rates.yaw;
    }
    const thrust=loads.thrust*groundEffect;
    state.thrustForce=thrust*AIRFRAME_MASS;state.bodyTorque=applied;state.groundNormalForce=0;
    const sinRoll=Math.sin(state.roll),cosRoll=Math.cos(state.roll);
    const sinPitch=Math.sin(state.pitch),cosPitch=Math.cos(state.pitch);
    const localUpX=sinRoll*cosPitch,localUpY=cosRoll*cosPitch,localUpZ=sinPitch;
    const cosYaw=Math.cos(state.yaw),sinYaw=Math.sin(state.yaw);
    const drag=dragCoefficient(Math.hypot(state.velocity.x-wind.x,state.velocity.y-wind.y,state.velocity.z-wind.z));
    const ax=(cosYaw*localUpX+sinYaw*localUpZ)*thrust-(state.velocity.x-wind.x)*drag;
    const ay=localUpY*thrust-GRAVITY-(state.velocity.y-wind.y)*drag;
    const az=(-sinYaw*localUpX+cosYaw*localUpZ)*thrust-(state.velocity.z-wind.z)*drag;
    if(useGear){
      const gear=advanceLandingGear(state,environment.groundHeight!,{x:ax,y:ay,z:az},applied,h);
      const t=state.contactTelemetry;
      t.supportFeet=gear.support;
      t.supportSeconds=controls.unloadGear?(gear.supportDuration>=h?(t.supportSeconds??0)+h:gear.supportDuration):0;
      t.maxCompressionM=Math.max(t.maxCompressionM??0,gear.compression);
      if(gear.impulse>0){
        state.groundContactSteps++;
        state.groundNormalForce=gear.impulse/h;
        t.peakNormalForceN=Math.max(t.peakNormalForceN??0,gear.peakForce);
        if(t.clearedGround){
          t.peakImpactSpeedMps=Math.max(t.peakImpactSpeedMps??0,gear.peakSpeed);
          t.peakPostLiftoffNormalForceN=Math.max(t.peakPostLiftoffNormalForceN??0,gear.peakForce);
          if(t.firstTouchdownSpeedMps===null){
            t.firstTouchdownSpeedMps=gear.firstNormal;
            t.firstTouchdownNormalImpulseNs=gear.impulse;
          }
        }
      }
    }else{
      state.velocity.x+=ax*h;state.velocity.y+=ay*h;state.velocity.z+=az*h;
      state.position.x+=state.velocity.x*h;state.position.y+=state.velocity.y*h;state.position.z+=state.velocity.z*h;
    }
    // A real clearance excursion distinguishes landing impact from initial
    // supported motor spool-up. Values are measured before impulse projection.
    if(environment?.groundHeight!==undefined&&state.position.y-environment.groundHeight>.05)state.contactTelemetry.clearedGround=true;
    if(!useGear&&environment?.groundHeight!==undefined&&state.position.y<environment.groundHeight){
      state.position.y=environment.groundHeight;
      // Save incoming speed before the impulse removes normal and tangential motion.
      const incomingSpeed=Math.hypot(state.velocity.x,state.velocity.y,state.velocity.z);
      const contact=groundContact(state.velocity);state.velocity=contact.velocity;state.groundContactSteps++;
      state.groundNormalForce=AIRFRAME_MASS*contact.normalImpulse/h;
      const telemetry=state.contactTelemetry;
      telemetry.peakNormalForceN=Math.max(telemetry.peakNormalForceN??0,state.groundNormalForce);
      if(telemetry.clearedGround){
        if(contact.normalImpulse>0)telemetry.peakImpactSpeedMps=Math.max(telemetry.peakImpactSpeedMps??0,incomingSpeed);
        telemetry.peakPostLiftoffNormalForceN=Math.max(telemetry.peakPostLiftoffNormalForceN??0,state.groundNormalForce);
        if(telemetry.firstTouchdownSpeedMps===null&&contact.normalImpulse>0){telemetry.firstTouchdownSpeedMps=contact.normalImpulse;telemetry.firstTouchdownNormalImpulseNs=AIRFRAME_MASS*contact.normalImpulse;}
      }
    }
    state.simulationTime+=h;
    state.accumulator-=h;
  }
  return state;
}

export function limitVelocityStep(current: Vector3, target: Vector3, dt: number, acceleration: number) {
  const dx = target.x-current.x, dy=target.y-current.y, dz=target.z-current.z;
  const distance=Math.hypot(dx,dy,dz);
  if (distance===0) return current;
  const fraction=Math.min(1,Math.max(0,dt)*Math.max(0,acceleration)/distance);
  return current.set(current.x+dx*fraction,current.y+dy*fraction,current.z+dz*fraction);
}

// Braking envelope for illustrative kinematic survey; units are scene units.
export function surveyTargetSpeed(distance:number,blendCorner:boolean,verticalFraction:number){
  const cruise=7.5-4.5*Math.min(1,Math.abs(verticalFraction));
  const remaining=Math.max(0,distance);
  return Math.min(cruise,blendCorner?Math.sqrt(2*4*remaining+9):Math.min(remaining*2,Math.sqrt(2*4*remaining)));
}

// Deterministic independent noise stream for repeatable synthetic range experiments.
export function createRangeNoise(seed:number,sigma:number){
 let state=seed>>>0;
 const uniform=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return (state+.5)/4294967296;};
 return ()=>Math.sqrt(-2*Math.log(uniform()))*Math.cos(2*Math.PI*uniform())*Math.max(0,sigma);
}

// X-frame ordering matches the visual mounts: (-x,-z), (-x,+z),
// (+x,-z), (+x,+z). Coefficients represent illustrative inertia/arm
// and reaction-torque ratios; they are not manufacturer specifications.
const ROTOR_ROLL=[1,1,-1,-1],ROTOR_PITCH=[1,-1,1,-1],ROTOR_YAW=[-1,1,1,-1];
/** Visual propeller rotation is opposite the reaction-torque sign. The
 * positive motor phase is a speed integral, not a signed rotation angle. */
export function visualRotorPhase(index:number,motor:RotorMotorState|undefined){
 return motor&&Number.isFinite(motor.phase)&&Number.isInteger(index)&&index>=0&&index<4?-ROTOR_YAW[index]*motor.phase:0;
}
const TILT_TORQUE_GAIN=MAX_TOTAL_THRUST*.51/AIRFRAME_INERTIA.z,YAW_TORQUE_GAIN=MAX_REACTION_TORQUE/AIRFRAME_INERTIA.y;
export function mixRotorThrust(collective:number,roll:number,pitch:number,yaw:number){
 const base=Math.max(0,Math.min(1,collective));
 const offset=ROTOR_ROLL.map((r,i)=>r*roll/TILT_TORQUE_GAIN+ROTOR_PITCH[i]*pitch/TILT_TORQUE_GAIN+ROTOR_YAW[i]*yaw/YAW_TORQUE_GAIN);
 let scale=1;
 for(const v of offset){if(v>0)scale=Math.min(scale,(1-base)/v);else if(v<0)scale=Math.min(scale,base/-v);}
 return offset.map(v=>Math.max(0,Math.min(1,base+scale*v)));
}
export function rotorLoads(motors:RotorMotorState[]){
 const q=motors.map(m=>(m.angularVelocity/ROTOR_MAX_ANGULAR_SPEED)**2);
 const weighted=(signs:number[])=>q.reduce((sum,v,i)=>sum+v*signs[i],0)/4;
 return {thrust:MAX_THRUST_ACCELERATION*q.reduce((sum,v)=>sum+v,0)/4,roll:TILT_TORQUE_GAIN*weighted(ROTOR_ROLL),pitch:TILT_TORQUE_GAIN*weighted(ROTOR_PITCH),yaw:YAW_TORQUE_GAIN*weighted(ROTOR_YAW)};
}

/** Deterministic gentle wind field in scene units. Smooth in time and space;
 * deliberately illustrative, not local weather or CFD. */
export function campusWind(position:FlightVector,time:number):FlightVector{
 const altitude=Math.min(1,Math.max(0,position.y/5));
 return {x:altitude*(.45+.22*Math.sin(time*.7+position.z*.045)),y:altitude*.06*Math.sin(time*1.1+position.x*.07),z:altitude*(.18+.16*Math.cos(time*.43+position.x*.06))};
}
