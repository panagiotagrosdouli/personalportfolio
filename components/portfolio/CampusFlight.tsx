"use client";

import { useEffect, useRef, useState } from "react";
import { drawMissionMinimap, copySensorImage, humanoidMapCommand } from "@/lib/cooperativeMission";
import {landingPhase,LandingSurvey,touchdownEligible,TOUCHDOWN_SPEED_LIMIT} from "@/lib/landingAssessment";
import {createLinearDepthMaterial,renderLinearDepth,renderLinearDepthAsync,drawDepthImage,detectVisitorMarker} from "@/lib/simulatedDepth";
import {freezeSensorSceneMatrices} from "@/lib/sensorSceneSnapshot";
import {awaitingCampusAssets,freezeStaticCampusTransforms} from "@/lib/campusStartup";
import {submitSensorRead,captureOpticalState} from "@/lib/asyncSensorReadback";
import {StaticBoxGeometryPool} from "@/lib/staticBoxGeometryPool";
import {spatialInstanceBatches} from "@/lib/spatialInstanceBatches";
import {drawAerialRangeRaster} from "@/lib/aerialRangeDisplay";
import {mountHumanoidCamera,virtualCameraAttention,HUMANOID_SENSOR_EVENT,type HumanoidSensorFrame} from "@/lib/humanoidPerception";
import {MarkerMotionTracker} from "@/lib/markerMotionTracking";
import type { HumanoidHandoff } from "@/lib/humanoidHandoff";
import {APPROACH_DISTANCE_M} from "@/lib/humanoidBalance";
import missionStyles from "./MissionSensorPanel.module.css";
import { flightNarrative, flightNarrativeIndex, missionExplanation } from "@/data/flightNarrative";
import {flightConnections,type VisitorIntent} from "@/data/visitorJourney";
import {VisitorConnection} from "./VisitorConnection";
import {StoryActRail} from "./StoryActRail";
import Image from "next/image";
import MappedEceView from "./MappedEceView";
import { campusFrameDistance, findClearCameraAltitude } from "@/lib/campusFraming";
import * as THREE from "three";
import {campusMapPoint} from "@/lib/campusCoordinates";
import {campusProgramQueue} from "@/lib/campusProgramQueue";
import {sharpCampusPixelRatio,automaticDisplayRatio,nextDisplayTier,previewFrameUnderPressure,fullCinematicDisplay} from "@/lib/renderBudget";
import {FrameIntervalWindow} from "@/lib/frameIntervalWindow";
import {DisplayGpuTimer} from "@/lib/displayGpuTimer";
import {DisplayGpuBackpressure} from "@/lib/displayGpuBackpressure";
import { facadeOutwardNormal, matchConnectorAnchors } from "@/lib/campusArchitecture";
import {referenceRibbonAssembly,referenceFacadeRows,type FacadeFinish} from "@/lib/campusFacadeV2";
import { surfaceTextures, applySurfaceMaps, createDisplayGrassTexture } from "@/lib/campusMaterials";
import {displaySurfaceFinish} from "@/lib/displaySurfaceFinish";
import {withCampusDisplayLod,type CampusDetailBatch} from "@/lib/campusDisplayLod";
import {roofSeamSegments} from "@/lib/campusRoofDetail";
import {loadCampusSurfaceData} from "@/lib/campusSurfaceLoader";
import { EconomicalCampusMaterials } from "@/lib/economicalCampusMaterials";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import {
  animateTurtlebot3,
  createFallbackTurtlebot3,
  loadTurtlebot3,
  type ICubRig,
  type RobotRig,
} from "@/lib/icubModel";
import {HUMANOID_ROUTE_RESULT,sampledRouteAccepted} from "@/lib/cooperativeSupervisor";
import type {HumanoidRoutePlan} from "@/lib/humanoidRoute";
import {createAndroid,animateAndroid,applyHumanoidRoute,sampleAndroidSoleError} from "@/lib/androidModel";
import {ANDROID_ANKLE_HEIGHT} from "@/lib/humanoidGeometry";
import {DYNAMIC_APPROACH_DURATION,portraitClockStep} from "@/lib/humanoidBalance";
import type {CinematicRenderer} from "@/lib/cinematicRender";
import {MissionControl} from "./MissionControl";
import {MissionActRail} from "./MissionActRail";
import {publicProfile} from "@/data/publicProfile";
import {clearView,findSlamEye} from "@/lib/slamCamera";
import {sphereIntersectsWall,wallQuadKey,type VerticalWall} from "@/lib/courtyardWallGeometry";
import {rotorExposure} from "@/lib/rotorExposure";
import {SURVEY_TARGET_SECONDS,surveyLapLength,timedSurveyCruise} from "@/lib/timedSurvey";
import {createSurveyGuidance,resetSurveyLeg,surveyGuidance,selectedLandingWaypoints,mappedSurveyRoute,roundSurveyCorners} from "@/lib/flightTrajectory";
import {RenderPoseInterpolator} from "@/lib/renderPose";
import {scanLandingFootprint,landingScanDue} from "@/lib/landingFootprintScan";
import {createLandingRecovery,landingRecoveryDecision} from "@/lib/landingRecovery";
import {createFlightDiagnostics,sampleFlight,summarizeFlight} from "@/lib/flightDiagnostics";
import {reconstructDownwardDepth,downwardDepthNormal,downwardDepthSampling} from "@/lib/depthReconstruction";
import {DownwardTsdf,tsdfObj} from "@/lib/downwardTsdf";
import {GeometricSurfaceMap,surfaceColors,surfaceLabels,type SurfaceObservation} from "@/lib/geometricSurfaceMap";
import {observedDistanceField,distanceSnapshotJson,type ObservedDistanceField} from "@/lib/observedDistanceField";
import {ObservedAerialExploration,type ExplorationDecision} from "@/lib/observedAerialExploration";
import {RegisteredAerialMap} from "@/lib/registeredAerialMap";
import {createAerialVoxelMap,insertVoxelReturn,buildObservedSurface,summarizeVoxelEvidence,exportObservedVoxels} from "@/lib/aerialVoxelMap";
import {grayscaleRGBA,flowVelocity,predictedImageShift,type GrayFrame,type FlowResult} from "@/lib/aerialOpticalFlow";
import {DOWNWARD_SENSOR_VERTICAL_FOV_DEG,focalPixelsFromVerticalFov} from "@/lib/aerialCameraGeometry";
import {isCurrentVisionReply,SensorCaptureGeneration} from "@/lib/visionReplyGate";
import {createSensorRayQuery} from "@/lib/sensorRayQuery";
import {createOutdoorRadiance} from "@/lib/outdoorRadiance";
import {aerialGroundCue} from "@/lib/aerialGroundCue";
import type {AerialVisionRequest,AerialVisionResponse} from "@/lib/aerialVision.worker";
import {createCinematicDrone,type RotorPart} from "@/lib/cinematicDroneModel";
import {createRotorAudio,type RotorAudio} from "@/lib/rotorAudio";
import {createAerialSensors,createAerialEstimator,sampleAerialSensors,advanceAerialLagHistory,createAerialLagHistory,fuseAerialIntervalVelocity,estimatedReturn,advanceAerialEstimator,createAerialEvaluation,recordAerialEvaluation,summarizeAerialEvaluation,type AerialSensors,type AerialEstimator,type AerialLagHistory} from "@/lib/aerialLocalization";

import { createRangeNoise, AERIAL_SENSOR_RANGE, createRotorMotorState, stepRotorMotor, createQuadrotorDynamicsState, stepQuadrotorDynamics, SURVEY_GENTLE_CRUISE, totalTilt, MODEL_BATTERY_WH } from "@/lib/dronePhysics";
import {visibleFlightElapsed,landingHoldElapsed,landingHandoffReady,flightTrackingElapsed} from "@/lib/experienceTiming";
import {FixedSurveyClock,SURVEY_CONTROL_STEP,SurveyPacing} from "@/lib/fixedSurveyClock";
import {captureHoldTarget,positionHoldCommand,type HoldTarget,type HoldEstimate} from "@/lib/manualFlightAssist";
import {aerialScenarios,scenarioGnssAvailable,scenarioWind,type AerialScenarioId,type AerialScenario} from "@/lib/aerialScenario";
import {MISSION_STAGE_EVENT,type StageEvidence} from "@/lib/missionJournal";
import {AVOIDANCE_RANGE_M,AVOIDANCE_SCAN_INTERVAL,AVOIDANCE_SECTORS,localAvoidance,crossingObstacle,type AvoidanceScan} from "@/lib/aerialAvoidance";
import {AerialOccupancy,type OccupancyPlan} from "@/lib/aerialOccupancy";
import {roadPaintGeometry,parkingPaintGeometry,type RoadPaint} from "@/lib/campusRoadDetail";
import {roadsideStrip,type SurfaceStrip} from "@/lib/campusEnvironmentV2";
import {AerialObjectTracker,clusterRangeReturns,predictedConflict,TRACK_HORIZON_SECONDS,type AerialTrack} from "@/lib/aerialObjectTracking";
import {boundFlightCamera,FLIGHT_CAMERA_LINEAR_SPEED,FLIGHT_CAMERA_ANGULAR_SPEED} from "@/lib/flightCameraMotion";
import {cinematicEffectsPolicy} from "@/lib/cinematicEffectsPolicy";
import { SLAM_BEAM_COUNT, walls, lawns, mapToScene, sceneToMap, routeIntersectsFootprint, accumulateRegisteredGroundReturn, NX, NY, createCampusEvidence, recordCampusReturn, type CampusEvidence, type Beam, type Pose } from "@/lib/portfolioSlam";

export function CampusFlight({
  enabled,
  intro,
  timeScale,
  finaleDecision,
  firstVisit=false,
  storyMode=false,
  visitorIntent,
  visitorOffset=0,
  cooperative=false,
  humanoidRoute,
  onComplete,
  onSkip,
  onUnavailable,
}: {
  enabled: boolean;
  intro: boolean;
  timeScale: number;
  finaleDecision?: HumanoidHandoff;
  firstVisit?:boolean;
  storyMode?:boolean;
  visitorIntent?:VisitorIntent;
  visitorOffset?:number;
  cooperative?:boolean;
  humanoidRoute?:HumanoidRoutePlan;
  onComplete: (prior?:Float32Array,evidence?:CampusEvidence) => void;
  onSkip: () => void;
  onUnavailable?: () => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const missionMap=useRef<HTMLCanvasElement>(null),sensorCamera=useRef<HTMLCanvasElement>(null),sensorState=useRef<HTMLSpanElement>(null);
  const flowEvidenceCanvas=useRef<HTMLCanvasElement>(null),flowEvidenceLabel=useRef<HTMLSpanElement>(null);
  const exportMap=useRef<(()=>void)|null>(null),mappingStatus=useRef<HTMLSpanElement>(null);
  const forwardSensor=useRef<HTMLCanvasElement>(null),forwardState=useRef<HTMLSpanElement>(null),aerialDepth=useRef<HTMLCanvasElement>(null);
  const rangeCanvas=useRef<HTMLCanvasElement>(null),rangeState=useRef<HTMLSpanElement>(null),navigationState=useRef<HTMLSpanElement>(null);
  const finish = useRef(onComplete);
  const unavailableCallback=useRef(onUnavailable);
  const introMode = useRef(intro);
  const timeScaleRef=useRef(timeScale);
  const finaleDecisionRef=useRef(finaleDecision);
  const visitorOffsetRef=useRef(visitorOffset);
  const cooperativeRef=useRef(cooperative);
  const humanoidRouteRef=useRef(humanoidRoute);
  const skipButton = useRef<HTMLButtonElement>(null);
  const [storyChapter,setStoryChapter]=useState(0);
  const storyMarker = useRef<HTMLSpanElement>(null);
  const storyTitle = useRef<HTMLElement>(null);
  const storyText = useRef<HTMLParagraphElement>(null);
  const liveWaypoint=useRef<HTMLSpanElement>(null),liveLidar=useRef<HTMLSpanElement>(null),liveProgress=useRef<HTMLSpanElement>(null);
  const livePace=useRef<HTMLSpanElement>(null);
  const liveMissionPhase=useRef<HTMLElement>(null);
  const pauseDialog=useRef<HTMLDialogElement>(null);
  const pauseSummary=useRef<HTMLParagraphElement>(null);
  const referenceDialog=useRef<HTMLDialogElement>(null);
  const [pilot,setPilot]=useState(false);
  const [positionHold,setPositionHold]=useState(false);
  const holdEnabled=useRef(false);
  const [scenarioId,setScenarioId]=useState<AerialScenarioId>("nominal");
  const scenarioRef=useRef<AerialScenarioId>("nominal");
  const manualTelemetry=useRef<HTMLElement>(null);
  const [avoidanceEnabled,setAvoidanceEnabled]=useState(false);
  const avoidanceRef=useRef(false),avoidanceTelemetry=useRef<HTMLElement>(null);
  const [voxelPlanning,setVoxelPlanning]=useState(false),voxelPlanningRef=useRef(false);
  const [predictiveTracking,setPredictiveTracking]=useState(false),predictiveTrackingRef=useRef(false);
  const trackingTelemetry=useRef<HTMLElement>(null);
  const pilotRef=useRef(false);
  const [flightCamera,setFlightCamera]=useState("follow");
  const cameraRef=useRef("follow");
  const flightKeys=useRef(new Set<string>());
  const [flightReady,setFlightReady]=useState(false);
  const [showFlightControls,setShowFlightControls]=useState(false);
  const [flightHud,setFlightHud]=useState("Ready for takeoff");
  const [recoveryNotice,setRecoveryNotice]=useState("");
  const [sound,setSound]=useState(false);
  const [surfaceMode,setSurfaceMode]=useState(false);
  const [tsdfEnabled,setTsdfEnabled]=useState(false);
  const [semanticEnabled,setSemanticEnabled]=useState(false);
  const semanticEnabledRef=useRef(false),semanticStatus=useRef<HTMLSpanElement>(null),semanticActions=useRef<{refresh:()=>void;download:()=>void;clear:()=>void}|null>(null);
  const esdfCanvas=useRef<HTMLCanvasElement>(null),esdfStatus=useRef<HTMLSpanElement>(null),esdfActions=useRef<{build:(source:"range"|"tsdf")=>void;download:()=>void}|null>(null);
  const tsdfEnabledRef=useRef(false),tsdfStatus=useRef<HTMLSpanElement>(null),tsdfActions=useRef<{refresh:()=>void;download:()=>void;reset:()=>void}|null>(null);
  const [missionControl,setMissionControl]=useState(false);
  const [cinematic,setCinematic]=useState(storyMode);
  const cinematicRef=useRef(storyMode);
  const surfaceModeRef=useRef(false);
  const audioRef=useRef<RotorAudio|null>(null);
  const toggleSound=()=>{
    if(audioRef.current){audioRef.current.close();audioRef.current=null;setSound(false);return;}
    try{const audio=createRotorAudio();audioRef.current=audio;setSound(true);void audio.context.resume().catch(()=>{if(audioRef.current===audio){audio.close();audioRef.current=null;setSound(false);}});}
    catch{setSound(false);}
  };
  const chooseFlightCamera=(mode:string)=>{cameraRef.current=mode;setFlightCamera(mode);};
  const takeControl=()=>{pilotRef.current=true;setPilot(true);setRecoveryNotice("");flightKeys.current.clear();};
  const viewCampus=()=>{takeControl();chooseFlightCamera("campus");};
  const freeOrbit=useRef({yaw:0,pitch:0.45});
  const orbitDrag=useRef<{x:number;y:number}|null>(null);
  const photoSrc=(process.env.NEXT_PUBLIC_PORTFOLIO_BASE_PATH ?? "")+"/media/duth-campus-2026.jpg";

  useEffect(() => { finish.current = onComplete; }, [onComplete]);
  useEffect(()=>{unavailableCallback.current=onUnavailable;},[onUnavailable]);
  useEffect(() => { introMode.current = intro; }, [intro]);
  useEffect(() => { timeScaleRef.current = timeScale; }, [timeScale]);
  useEffect(() => { finaleDecisionRef.current=finaleDecision; },[finaleDecision]);
  useEffect(()=>{visitorOffsetRef.current=visitorOffset;},[visitorOffset]);
  useEffect(()=>{cooperativeRef.current=cooperative;},[cooperative]);
  useEffect(()=>{humanoidRouteRef.current=humanoidRoute;},[humanoidRoute]);
  useEffect(() => { if (intro&&!firstVisit) skipButton.current?.focus(); }, [intro,firstVisit]);
  useEffect(()=>()=>{audioRef.current?.close();audioRef.current=null;},[]);

  useEffect(() => {
    if (!enabled) return;
    const element = host.current;
    if (!element) return;

    element.dataset.photoGate="disabled";
    if(introMode.current){element.dataset.storyScene="takeoff";element.dataset.cameraSubject="drone";element.dataset.flightCamera="cinematic-follow";}
    const acceleratedPreview=timeScaleRef.current>1;
    // Playback speed does not select a lower-quality renderer or sensor stream.
    // Both speeds use the same cinematic display and load-adaptation policy.
    const display=fullCinematicDisplay();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: display.antialias, alpha: false, powerPreference: display.powerPreference });
    } catch {
      let frame=0;
      const tick=()=>{element.dataset.graphicsStatus="unavailable";unavailableCallback.current?.();if(introMode.current)finish.current();};
      frame=requestAnimationFrame(tick);
      return ()=>cancelAnimationFrame(frame);
    }
    // Cooperative guidance must see the completed optical batch before the
    // next control step. Await GPU fences off the UI thread's call stack.
    element.dataset.displayContextAntialias=String(renderer.getContext().getContextAttributes()?.antialias??"unavailable");
    const asyncAerialReadback=typeof renderer.readRenderTargetPixelsAsync==="function";
    element.dataset.aerialReadbackMode=asyncAerialReadback?
      (cooperativeRef.current?"cooperative-fenced":"bounded-async"):"synchronous";
    let displayTier:"normal"|"low"|"essential"="normal";
    let rasterCeiling=display.rasterCeiling;
    const rasterBudget=display.rasterBudget;
    renderer.setPixelRatio(sharpCampusPixelRatio(element.clientWidth,element.clientHeight,window.devicePixelRatio,rasterCeiling,rasterBudget));
    element.dataset.rasterRatio=renderer.getPixelRatio().toFixed(3);
    element.dataset.campusClarity="sharp-no-fog-no-defocus";
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0xb9cbd4);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.shadowMap.enabled = display.shadows;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    element.appendChild(renderer.domElement);
    element.dataset.graphicsStatus="available";element.dataset.presentationBudget="full";

    const basePath = process.env.NEXT_PUBLIC_PORTFOLIO_BASE_PATH ?? "";
    // Start real data requests before synchronous scene/texture construction.
    const footprintAbort=new AbortController();
    const surfaceStart=performance.now();
    element.dataset.surfacePreparation="loading";
    const surfaceData=loadCampusSurfaceData(footprintAbort.signal,()=>new Worker(new URL("../../lib/campusSurface.worker.ts",import.meta.url)));
    const terrainRequest=fetch(basePath+"/media/duth-ece-terrain.json",{signal:footprintAbort.signal})
      .then(response=>{if(!response.ok)throw Error("DEM unavailable");return response.json();});
    const footprintRequest=fetch(basePath+"/media/duth-ece-footprint.geojson",{signal:footprintAbort.signal})
      .then(response=>{if(!response.ok)throw Error("footprint unavailable");return response.json();});
    // Attach rejection handlers immediately; the normal processing below
    // still receives and handles the original rejected promises.
    void terrainRequest.catch(()=>{});void footprintRequest.catch(()=>{});
    const scene = new THREE.Scene();
    const economicalMaterials=new EconomicalCampusMaterials();
    // Shared illustrative sun direction for direct light, sky and environment reflections.
    const sunDirection=new THREE.Vector3(-28,26,19).normalize();
    // Atmospheric daylight backdrop; decorative, not a reconstruction of Xanthi terrain.
    const sky = new THREE.Mesh(new THREE.SphereGeometry(1,32,16),new THREE.ShaderMaterial({
      side:THREE.BackSide,depthWrite:false,depthTest:true,depthFunc:THREE.LessEqualDepth,
      uniforms:{horizon:{value:new THREE.Color(0xd5dfe2)},zenith:{value:new THREE.Color(0x7199c1)},sunDirection:{value:sunDirection},sunTint:{value:new THREE.Color(0xffdfae)}},
      vertexShader:`varying vec3 direction; void main(){direction=position; vec4 clip=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position=clip.xyww;}`,
      fragmentShader:`varying vec3 direction; uniform vec3 horizon; uniform vec3 zenith; uniform vec3 sunDirection; uniform vec3 sunTint; void main(){vec3 ray=normalize(direction);float h=max(0.,ray.y);float alignment=max(0.,dot(ray,sunDirection));float halo=pow(alignment,24.);float disc=smoothstep(.99965,.99987,alignment);vec3 daylight=mix(horizon,zenith,pow(h,.55));daylight=mix(daylight,sunTint,.19*halo)+sunTint*disc*.8;gl_FragColor=vec4(daylight,1.); #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`.replace("; #include",";\n#include")
    }));
    // Draw the sky at far depth after opaque geometry. Early depth rejection
    // skips gradient shading behind the campus, before transparent overlays.
    sky.scale.setScalar(100);sky.frustumCulled=false;sky.renderOrder=100;scene.add(sky);
    // Procedural outdoor radiance map: the previous indoor workshop HDR
    // introduced artificial ceiling reflections on exterior windows.
    // Generate a small linear HDR sky once, then let Three prefilter it.
    const environmentPixels=createOutdoorRadiance(new THREE.Color(0x91bde6),new THREE.Color(0xe4e9e9),new THREE.Color(0x777e58),sunDirection);
    const environmentTexture=new THREE.DataTexture(environmentPixels,256,128,THREE.RGBAFormat,THREE.FloatType);
    environmentTexture.mapping=THREE.EquirectangularReflectionMapping;
    environmentTexture.needsUpdate=true;
    scene.environment=environmentTexture;scene.environmentIntensity=.65;
    element.dataset.environmentReady="true";
    element.dataset.environmentSource="procedural-outdoor-sky";
    scene.fog = null;
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 180);
    camera.position.set(0, 3.8, 11);
    camera.lookAt(0, 1.3, 0);
    scene.add(new THREE.HemisphereLight(0xe8f1ff, 0xb5b7ad, 1.12));
    const sun = new THREE.DirectionalLight(0xfff5e9, 2.5);
    sun.position.set(-28, 26, 19);
    sun.castShadow = true;
    sun.shadow.mapSize.set(window.innerWidth>=900?2048:1024,window.innerWidth>=900?2048:1024);
    sun.shadow.normalBias=.07;
    sun.shadow.radius=3;
    sun.shadow.camera.left = -55;
    sun.shadow.camera.right = 55;
    sun.shadow.camera.top = 55;
    sun.shadow.camera.bottom = -55;
    sun.shadow.camera.far = 100;
    sun.shadow.bias = -0.00055;
    scene.add(sun);
    // Local portrait lights, active only in the android greeting stage.
    // No extra shadow maps; short ranges limit illumination of the background.
    const portraitKey=new THREE.SpotLight(0xffedda,0,9,Math.PI/5,.8,2);
    const portraitFill=new THREE.PointLight(0xc8dfff,0,5,2);
    const portraitRim=new THREE.PointLight(0xd9f4ff,0,5,2);
    const portraitTarget=new THREE.Object3D();
    portraitKey.target=portraitTarget;
    for(const light of [portraitKey,portraitFill,portraitRim]){
      light.visible=false;scene.add(light);
    }
    scene.add(portraitTarget);

    const material = (color: number, metalness = 0, roughness = 0.7) =>
      new THREE.MeshStandardMaterial({ color, metalness, roughness });
    const concrete = material(0xf1f1ee, 0, 0.86);
    const roof = material(0xb9c4c7, 0.12, 0.79);
    const road = material(0x5d6060, 0, 0.92);
    const grass = material(0x83936d, 0, 0.96);
    let surfaceReady=false,surfaceFailed=false;
    let displayGrassTexture:THREE.DataTexture|undefined,displayFacadeTexture:THREE.DataTexture|undefined,displayRoadTexture:THREE.DataTexture|undefined;
    const displayRoadMaterials=new Set<THREE.MeshStandardMaterial>([road]);
    const displayGrassMaterials=new Set<THREE.MeshStandardMaterial>([grass]);
    const surfacePreparation=surfaceData.then(result=>{
      if(footprintAbort.signal.aborted)return;
      const [concreteMaps,asphaltMaps,grassMaps]=result.data.map(data=>surfaceTextures(data,renderer.capabilities.getMaxAnisotropy()));
      applySurfaceMaps(road,asphaltMaps,3,.012);
      applySurfaceMaps(grass,grassMaps,5,.002);
      displayGrassTexture=createDisplayGrassTexture(displaySurfaceFinish(result.displayGrass,[225,229,219],.16),renderer.capabilities.getMaxAnisotropy());
      const finish=(data:typeof result.data[number],target:readonly [number,number,number],contrast:number,repeat:number)=>{const t=new THREE.DataTexture(displaySurfaceFinish(data.color,target,contrast),data.size,data.size);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.repeat.set(repeat,repeat);t.needsUpdate=true;return t;};
      displayFacadeTexture=finish(result.data[0],[250,250,249],.07,6);
      displayRoadTexture=finish(result.data[1],[226,228,228],.13,3);
      applySurfaceMaps(roof,concreteMaps,5,.018);
      applySurfaceMaps(concrete,concreteMaps,6,.012);
      for(const maps of [concreteMaps,asphaltMaps,grassMaps]){maps.color.dispose();maps.height.dispose();maps.roughness.dispose();}
      element.dataset.surfacePreparation=result.backend;
      element.dataset.surfaceComputeMs=result.computeMs.toFixed(2);
      element.dataset.surfaceWallMs=(performance.now()-surfaceStart).toFixed(2);
      surfaceReady=true;
    }).catch(()=>{if(!footprintAbort.signal.aborted){surfaceFailed=true;element.dataset.surfacePreparation="unavailable";}});

    // Repeated architectural dimensions share identical immutable buffers.
    // Mesh transforms, material, visibility, raycasts and triangle geometry remain unchanged.
    const staticBoxes=new StaticBoxGeometryPool();
    const box = (
      width: number,
      height: number,
      depth: number,
      x: number,
      y: number,
      z: number,
      mat: THREE.Material,
      parent: THREE.Object3D = scene,
    ) => {
      const mesh = new THREE.Mesh(staticBoxes.get(width,height,depth), mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = height > 0.1;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };
    type CampusObstacle={name:string;bounds:THREE.Box3;triangle?:THREE.Triangle;wall?:VerticalWall};
    const obstacles: CampusObstacle[] = [];
    // Exact triangle-vs-box narrow phase for the mapped polygon extrusion.
    const intersectsObstacle=(bounds:THREE.Box3, obstacle:CampusObstacle)=>{
      if(!bounds.intersectsBox(obstacle.bounds))return false;
      if(!obstacle.triangle)return true;
      // Reuse the narrow-phase box and its vectors during swept collision checks.
      collisionFootprint.min.set(bounds.min.x-.08,-.01,bounds.min.z-.08);
      collisionFootprint.max.set(bounds.max.x+.08,.01,bounds.max.z+.08);
      return collisionFootprint.intersectsTriangle(obstacle.triangle);
    };
    const cameraCollisionBox=new THREE.Box3();
    const collisionFootprint=new THREE.Box3();
    const cameraCollisionSize=new THREE.Vector3();
    const cameraIntersectsObstacle=(sphere:THREE.Sphere,obstacle:CampusObstacle)=>{
      if(!sphere.intersectsBox(obstacle.bounds))return false;
      if(obstacle.wall)return sphereIntersectsWall(sphere.center,sphere.radius,obstacle.wall);
      if(!obstacle.triangle)return true;
      return intersectsObstacle(cameraCollisionBox.setFromCenterAndSize(sphere.center,cameraCollisionSize.setScalar(sphere.radius*2)),obstacle);
    };
    const registerObstacle = (name: string, mesh: THREE.Mesh, clearance = 0.08) => {
      mesh.updateMatrixWorld(true);
      obstacles.push({ name, bounds: new THREE.Box3().setFromObject(mesh).expandByScalar(clearance) });
    };

    // One continuous world-space ground surface, shared by both campus layouts.
    const continuousGround=new THREE.Mesh(new THREE.PlaneGeometry(2000,2000),grass);
    continuousGround.rotation.x=-Math.PI/2;continuousGround.position.y=-.025;
    // UVs in 20 m tiles rather than a single image stretched over 2 km.
    const groundUV=continuousGround.geometry.getAttribute("uv");
    for(let i=0;i<groundUV.count;i++)groundUV.setXY(i,groundUV.getX(i)*100,groundUV.getY(i)*100);
    groundUV.needsUpdate=true;
    continuousGround.receiveShadow=true;scene.add(continuousGround);
    freezeStaticCampusTransforms(continuousGround);
    element.dataset.groundSurface="single-flat";
    // Ground UVs already encode world scale. Do not multiply by another 90.
    // The asynchronously prepared grass maps use the same UV repeat and bump scale.
    // These are fallback-only roads and paving, not part of the mapped ECE site.
    const fallbackGroundDetails=new THREE.Group();
    fallbackGroundDetails.name="Fallback-only roads and paving";
    scene.add(fallbackGroundDetails);
    box(12, 0.04, 90, 0, 0, 0, road,fallbackGroundDetails);
    box(85, 0.04, 6, 0, 0.01, 6, road,fallbackGroundDetails);
    box(3.2,0.07,70, -5.8,0.03,0,material(0xb6b0a1),fallbackGroundDetails);
    box(25,0.055,12,-16,0.025,4,material(0xb9b3a5),fallbackGroundDetails);
    const takeoffPad = box(4, 0.18, 4, 0, 0.08, 30, roof,fallbackGroundDetails);
    element.dataset.groundDetails="fallback";
    registerObstacle("takeoff-pad-roof", takeoffPad, 0.005);

    // The retired indoor scene was permanently invisible and excluded from
    // collision checks. Do not construct its geometry, texture or materials.

    const facadeGlass = new THREE.MeshPhysicalMaterial({ color: 0x7f989b, metalness: 0.34, roughness: 0.21, transmission: 0, transparent: true, opacity: 0.78 });
    const labSteel = material(0x687579, 0.68, 0.34);

    // Photo-inspired DUTH courtyard, built in the same frame as the simulated LiDAR.
    const slamLab = new THREE.Group();
    slamLab.name = "DUTH courtyard simulation";
    // The courtyard is a persistent part of the approximate campus scene.
    slamLab.visible = true;
    scene.add(slamLab);
    const slamFloor = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 6), material(0xb9b7ac,0,0.9));
    slamFloor.rotation.x = -Math.PI / 2;
    slamFloor.position.y = 0.04;
    slamFloor.receiveShadow = true;
    slamLab.add(slamFloor);
    const wallMaterial = new THREE.MeshStandardMaterial({color:0xe9e7df,roughness:0.85,side:THREE.DoubleSide});
    const curbMaterial = new THREE.MeshStandardMaterial({color:0x9b9e91,roughness:0.9,side:THREE.DoubleSide});
    for(const lawn of lawns){
      const lawnShape = new THREE.Shape();
      lawn.forEach(([x,y],k)=>{const a=mapToScene(x,y);if(k===0)lawnShape.moveTo(a.x,-a.z);else lawnShape.lineTo(a.x,-a.z);});
      lawnShape.closePath();
      const lawnMesh=new THREE.Mesh(new THREE.ShapeGeometry(lawnShape),material(0x697d42,0,0.98));
      lawnMesh.rotation.x=-Math.PI/2;lawnMesh.position.y=0.075;lawnMesh.receiveShadow=true;slamLab.add(lawnMesh);
    }
    const courtyardJoints:number[]=[];
    for(let x=-5.4;x<=5.4;x+=0.48)courtyardJoints.push(x,0.05,-3,x,0.05,3);
    for(let z=-3;z<=3;z+=0.48)courtyardJoints.push(-5.4,0.05,z,5.4,0.05,z);
    const courtyardGrid=new THREE.BufferGeometry();
    courtyardGrid.setAttribute("position",new THREE.Float32BufferAttribute(courtyardJoints,3));
    slamLab.add(new THREE.LineSegments(courtyardGrid,new THREE.LineBasicMaterial({color:0x777a73,transparent:true,opacity:0.32})));
    const courtyardGlass=material(0x52636c,0.3,0.32);
    const brick=material(0xaa624b,0,0.85);
    for(const x of [-3.6,-1.8,0,1.8,3.6]){
      box(1.25,0.65,0.035,x,1.55,-2.49,courtyardGlass,slamLab);
      box(0.13,0.68,0.04,x+0.78,1.55,-2.49,brick,slamLab);
    }
    box(1.15,2.1,0.035,0,1.09,-2.48,courtyardGlass,slamLab);
    const edgeMaterial = new THREE.LineBasicMaterial({color:0x70868a,transparent:true,opacity:0.6});
    const courtyardWallGeometry=new Map<THREE.Mesh,VerticalWall>();
    walls.forEach(([x,y,X,Y],index) => {
      const a = mapToScene(x,y), b = mapToScene(X,Y);
      const length = Math.hypot(b.x-a.x,b.z-a.z);
      const height = index === 0 ? 2.8 : 0.48;
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(length,height),index===0 ? wallMaterial : curbMaterial);
      mesh.position.set((a.x+b.x)/2,height/2+0.04,(a.z+b.z)/2);
      mesh.rotation.y = -Math.atan2(b.z-a.z,b.x-a.x);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry),edgeMaterial));
      courtyardWallGeometry.set(mesh,{ax:a.x,az:a.z,bx:b.x,bz:b.z,bottom:.04,top:height+.04,clearance:.08});
      slamLab.add(mesh);
    });
    const slamRayGeometry = new THREE.BufferGeometry();
    const slamRayData = new Float32Array(SLAM_BEAM_COUNT*6);
    slamRayGeometry.setAttribute("position",new THREE.BufferAttribute(slamRayData,3));
    const slamRays = new THREE.LineSegments(slamRayGeometry,new THREE.LineBasicMaterial({color:0x41e5df,transparent:true,opacity:0.52,depthWrite:false}));
    slamRays.frustumCulled = false;
    slamRays.visible = false;
    slamLab.add(slamRays);
    const slamHitData=new Float32Array(SLAM_BEAM_COUNT*3),slamHitGeometry=new THREE.BufferGeometry();
    slamHitGeometry.setAttribute("position",new THREE.BufferAttribute(slamHitData,3).setUsage(THREE.DynamicDrawUsage));
    slamHitGeometry.setDrawRange(0,0);
    const slamHits=new THREE.Points(slamHitGeometry,new THREE.PointsMaterial({color:0xffc66b,size:.065,transparent:true,opacity:.95,depthWrite:false}));
    slamHits.frustumCulled=false;slamHits.visible=false;slamLab.add(slamHits);
    let renderedBeams:Beam[]|undefined;

    const surfaces: THREE.Mesh[] = [];
    slamLab.traverse(object => {
      if (object instanceof THREE.Mesh) {
        surfaces.push(object);
        if (object.geometry instanceof THREE.PlaneGeometry && object.position.y > 0.1) {
          registerObstacle("courtyard-surface-" + object.id, object);
          obstacles[obstacles.length-1].wall=courtyardWallGeometry.get(object);
        }
      }
    });
    const illustrativeStart = new Set(scene.children);
    const illustrativeObstacleStart = obstacles.length;
    const illustrativeSurfaceStart = surfaces.length;
    const windowPanes: THREE.Matrix4[] = [];
    const windowFrames: THREE.Matrix4[] = [];
    const windowObject = new THREE.Object3D();
    const addWindowPart = (target: THREE.Matrix4[], x: number, y: number, z: number, width: number, height: number, depth: number, rotationY: number) => {
      windowObject.position.set(x, y, z);
      windowObject.rotation.set(0, rotationY, 0);
      windowObject.scale.set(width, height, depth);
      windowObject.updateMatrix();
      target.push(windowObject.matrix.clone());
    };
    for (const [x, z, width, depth, height] of [
      // Diagram-derived massing, aligned approximately with north along -Z.
      // A: broad teaching wing, two auditorium volumes and southern wing.
      [-22, -15, 24, 8, 6.4],
      [-13, -24, 9, 10, 6.4],
      [-3.5, -24, 10, 10, 6.4],
      [-8, -9, 6, 12, 6.4],
      // B: office/lab base with two north-facing wings.
      [-15, 24, 19, 8, 6.4],
      [-19, 16, 5, 10, 6.4],
      [-11, 16, 5, 10, 6.4],
    ]) {
      const building = box(width, height, depth, x, height / 2, z, concrete);
      const buildingRoof = box(width + 0.3, 0.3, depth + 0.3, x, height + 0.15, z, roof);
      surfaces.push(building, buildingRoof);
      registerObstacle(`building-${x}-${z}`, building);
      registerObstacle(`roof-${x}-${z}`, buildingRoof);
      box(width + 0.42, 0.32, depth + 0.42, x, 0.16, z, material(0x899195, 0.08, 0.82));
      const floors = Math.floor(height / 2.8);
      for (let floor = 0; floor < floors; floor += 1) {
        const windowY = 1.35 + floor * 2.8;
        for (let offset = -width / 2 + 1.7; offset < width / 2 - 1.2; offset += 2.65) {
          for (const sign of [-1, 1]) {
            const frontZ = z + sign * (depth / 2 + 0.045);
            addWindowPart(windowPanes, x + offset, windowY, frontZ, 1.36, 1.45, 0.08, 0);
            const frameZ = frontZ + sign * 0.045;
            addWindowPart(windowFrames, x + offset, windowY - 0.74, frameZ, 1.48, 0.07, 0.09, 0);
            addWindowPart(windowFrames, x + offset, windowY + 0.74, frameZ, 1.48, 0.07, 0.09, 0);
            addWindowPart(windowFrames, x + offset - 0.74, windowY, frameZ, 0.07, 1.48, 0.09, 0);
            addWindowPart(windowFrames, x + offset + 0.74, windowY, frameZ, 0.07, 1.48, 0.09, 0);
          }
        }
        for (let offset = -depth / 2 + 1.5; offset < depth / 2 - 1; offset += 2.7) {
          for (const sign of [-1, 1]) {
            const sideX = x + sign * (width / 2 + 0.045);
            const paneRotation = Math.PI / 2;
            addWindowPart(windowPanes, sideX, windowY, z + offset, 1.36, 1.45, 0.08, paneRotation);
            const frameX = sideX + sign * 0.045;
            addWindowPart(windowFrames, frameX, windowY - 0.74, z + offset, 1.48, 0.07, 0.09, paneRotation);
            addWindowPart(windowFrames, frameX, windowY + 0.74, z + offset, 1.48, 0.07, 0.09, paneRotation);
            addWindowPart(windowFrames, frameX, windowY, z + offset - 0.74, 0.07, 1.48, 0.09, paneRotation);
            addWindowPart(windowFrames, frameX, windowY, z + offset + 0.74, 0.07, 1.48, 0.09, paneRotation);
          }
        }
      }
    }
    const paneInstances = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), facadeGlass, windowPanes.length);
    const frameInstances = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), labSteel, windowFrames.length);
    windowPanes.forEach((matrix, index) => paneInstances.setMatrixAt(index, matrix));
    windowFrames.forEach((matrix, index) => frameInstances.setMatrixAt(index, matrix));
    paneInstances.instanceMatrix.needsUpdate = true;
    frameInstances.instanceMatrix.needsUpdate = true;
    paneInstances.receiveShadow = true;
    frameInstances.castShadow = true;
    frameInstances.receiveShadow = true;
    scene.add(paneInstances, frameInstances);

    // Campus wayfinding: textual labels identify the two documented buildings.
    const addCampusSign = (label:string,x:number,z:number) => {
      const canvas = document.createElement("canvas");
      canvas.width=1024;canvas.height=256;
      const ctx=canvas.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle="#e9e5db";ctx.fillRect(0,0,1024,256);
      ctx.fillStyle="#20363b";ctx.font="bold 80px sans-serif";ctx.fillText(label,48,105);
      ctx.font="40px sans-serif";ctx.fillText("DUTH  ·  ECE  ·  KIMMERIA",48,184);
      const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
      const sign=new THREE.Mesh(new THREE.PlaneGeometry(5.2,1.3),new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide}));
      sign.rotation.y=Math.PI/2;sign.position.set(x,2.4,z);scene.add(sign);
    };
    addCampusSign("BUILDING A",1.58,-24);
    addCampusSign("BUILDING B",-5.38,24);
    // Photo-informed entrance treatment; dimensions remain illustrative.
    const columnRed = material(0xb24d32,0.06,0.67);
    const entranceGlass = new THREE.MeshStandardMaterial({color:0x557c88,metalness:0.35,roughness:0.24});
    const paving = material(0xc9c6bb,0,0.92);
    box(9,0.06,12,-10.4,0.055,-1.7,paving);
    const entryCanopy = box(3.2,0.28,7.6,-3.45,3.8,-9,concrete);
    registerObstacle("A-entry-canopy",entryCanopy);
    surfaces.push(entryCanopy);
    for(const z of [-12,-6]){
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.25,0.25,3.65,24),columnRed);
      pillar.position.set(-2.2,1.825,z);
      pillar.castShadow=true;pillar.receiveShadow=true;
      scene.add(pillar);registerObstacle("A-entry-column-"+z,pillar);surfaces.push(pillar);
    }
    const entrance = box(0.06,2.65,5.6,-4.94,1.36,-9,entranceGlass);
    surfaces.push(entrance);
    for(const z of [-11.8,-10.4,-9,-7.6,-6.2])box(0.08,2.65,0.05,-4.88,1.36,z,labSteel);
    box(0.09,0.06,5.6,-4.88,2.7,-9,labSteel);
    // Flat-roof parapets and rooftop equipment, derived from the campus photo.
    const roofEquipment = material(0x8c9495,0.16,0.75);
    for(const [x,z,w,depth] of [[-22,-15,24,8],[-15,24,19,8]]){
      for(const side of [-1,1]){
        const edge = box(w,0.28,0.18,x,6.86,z+side*(depth/2-0.1),concrete);
        registerObstacle("roof-parapet-"+x+"-"+side,edge);surfaces.push(edge);
      }
      const unit=box(2.4,0.55,1.2,x-3,6.98,z,roofEquipment);
      registerObstacle("roof-equipment-"+x,unit);surfaces.push(unit);
    }
    // Subtle pavement joints, merged in one line geometry.
    const joints:number[]=[];
    for(let x=-28;x<=-5;x+=1.2)joints.push(x,0.065,-2,x,0.065,10);
    for(let z=-2;z<=10;z+=1.2)joints.push(-28,0.065,z,-5,0.065,z);
    const pavingGeometry=new THREE.BufferGeometry();
    pavingGeometry.setAttribute("position",new THREE.Float32BufferAttribute(joints,3));
    scene.add(new THREE.LineSegments(pavingGeometry,new THREE.LineBasicMaterial({color:0x90928b,transparent:true,opacity:0.5})));
    const illustrativeObjects = scene.children.filter(object=>!illustrativeStart.has(object));
    const illustrativeObstacles = new Set(obstacles.slice(illustrativeObstacleStart));
    const illustrativeSurfaces = new Set(surfaces.slice(illustrativeSurfaceStart));
    const landscapeStart=new Set(scene.children);
    const landscapeObstacleStart=obstacles.length,landscapeSurfaceStart=surfaces.length;
    const treeMaterial = material(0x536343, 0, 0.96);
    const foliageGeometry=new THREE.IcosahedronGeometry(1,2);
    const foliageMaterials=[treeMaterial,material(0x65774b,0,.98),material(0x465b3c,0,.94)];
    const trunkMaterial = material(0x6a5546);
    for (let index = 0; index < 24; index += 1) {
      const x = (index % 2 ? 1 : -1) * (8 + (index % 3) * 1.8);
      const z = -36 + index * 3;
      if (Math.abs(z - 6) <= 4.5) continue;
      const foliageBounds = new THREE.Box3(
        new THREE.Vector3(x - 1.25, 0, z - 1.25),
        new THREE.Vector3(x + 1.25, 4.25, z + 1.25),
      );
      if (obstacles.some((obstacle) => foliageBounds.intersectsBox(obstacle.bounds))) continue;
      const trunk = box(0.22, 1.4, 0.22, x, 0.7, z, trunkMaterial);
      const crown = new THREE.Group();
      crown.position.set(x,2.4,z);
      scene.add(crown);
      for(let j=0;j<7;j++){
        const a=j*2.399963+index*.73,radius=j===0?0:.61;
        const lobe=new THREE.Mesh(foliageGeometry,foliageMaterials[(j+index)%3]);
        lobe.position.set(Math.cos(a)*radius,j===0?.34:.13*Math.sin(a),Math.sin(a)*radius);
        lobe.scale.set(.58+.12*Math.sin(a*2),.82+.14*Math.cos(a),.62);
        lobe.castShadow=true;lobe.receiveShadow=true;crown.add(lobe);
        surfaces.push(lobe);
        registerObstacle(`tree-canopy-${index}-${j}`,lobe,.04);
      }
      surfaces.push(trunk);
      registerObstacle(`tree-trunk-${index}`, trunk);
    }

    const illustrativeLandscape=scene.children.filter(object=>!landscapeStart.has(object));
    const landscapeObstacles=new Set(obstacles.slice(landscapeObstacleStart));
    const landscapeSurfaces=new Set(surfaces.slice(landscapeSurfaceStart));
    const drone = new THREE.Group();
    // Yaw, body roll and pitch follow the same order as the physics thrust vector.
    drone.rotation.order="YZX";
    drone.position.set(0, 0.18, 30);
    drone.visible = false;
    scene.add(drone);
    const robot = new THREE.Group();
    robot.visible = false;
    scene.add(robot);
    // Small local contact occlusion for the mobile robot; it remains visible
    // when the GPU falls back to cached or disabled dynamic shadow maps.
    const contactPixels=new Uint8Array(64*64*4);
    for(let y=0;y<64;y++)for(let x=0;x<64;x++){
      const radius=Math.hypot((x+0.5-32)/32,(y+0.5-32)/32);
      const alpha=Math.max(0,1-radius*radius)**2,i=(y*64+x)*4;
      contactPixels[i]=contactPixels[i+1]=contactPixels[i+2]=0;contactPixels[i+3]=Math.round(255*alpha);
    }
    const contactTexture=new THREE.DataTexture(contactPixels,64,64,THREE.RGBAFormat);
    contactTexture.needsUpdate=true;contactTexture.minFilter=THREE.LinearFilter;contactTexture.magFilter=THREE.LinearFilter;
    const mobileContact=new THREE.Mesh(new THREE.PlaneGeometry(.88,.82),new THREE.MeshBasicMaterial({map:contactTexture,transparent:true,opacity:.30,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
    mobileContact.rotation.x=-Math.PI/2;mobileContact.visible=false;scene.add(mobileContact);
    // Presentation-only soft shadow on the schematic courtyard plane. Never
    // used as contact or balance evidence, and excluded from sensor rendering.
    const humanoidContact=new THREE.Mesh(new THREE.PlaneGeometry(.72,.60),new THREE.MeshBasicMaterial({map:contactTexture,transparent:true,opacity:.32,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
    humanoidContact.rotation.x=-Math.PI/2;humanoidContact.visible=false;scene.add(humanoidContact);
    // Reuse the authored radial texture; never add this cue to ray surfaces.
    const aerialContact=new THREE.Mesh(new THREE.PlaneGeometry(2.5,2.5),new THREE.MeshBasicMaterial({map:contactTexture,transparent:true,opacity:0,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
    aerialContact.rotation.x=-Math.PI/2;aerialContact.visible=false;scene.add(aerialContact);
    let modelReady = false;
    let disposed = false;
    let droneLocalBounds: THREE.Box3 | undefined;
    let humanoid: ICubRig | undefined;
    let mobileRig: RobotRig | undefined;
    const mobileLocalBounds=new THREE.Box3(),mobileWorldBounds=new THREE.Box3();
    let fallbackMobile: RobotRig | undefined;
    let refreshStatic = () => {};
    // Mapped horizontal geometry, with an explicitly assumed vertical extent.
    // The local placement relative to the synthetic courtyard is not surveyed.
    let mappedReady=false;
    const retiredFallbackRoots:THREE.Object3D[]=[];
    const distantCampusGroups: THREE.Object3D[]=[];
    const displayDetailBatches:CampusDetailBatch[]=[];
    const registerDetail=(mesh:THREE.InstancedMesh,kind:CampusDetailBatch["kind"])=>{mesh.updateWorldMatrix(true,false);mesh.computeBoundingSphere();if(mesh.boundingSphere){const bound=mesh.boundingSphere.clone().applyMatrix4(mesh.matrixWorld);displayDetailBatches.push({mesh,center:bound.center,radius:bound.radius,kind});}};
    let flightLimit=42;
    // Optional retained EU-DEM data, aligned to the same local east/north
    // projection as the OSM footprint. Keep the synthetic operating area flat:
    // survey-grade local heights and collision geometry are not available.
    let regionalTerrainReady=false;
    const applyRegionalVisibility=()=>{
      camera.far=Math.max(camera.far,2600);camera.updateProjectionMatrix();
      scene.fog=null;
    };
    element.dataset.terrainGeometry="loading";
    void Promise.all([terrainRequest,surfacePreparation])
      .then(([data])=>{
        if(disposed||start||data.dataset!=="eudem25m"||data.latitude!==41.13966||data.longitude!==24.91409||data.size!==31||data.step!==100||!Array.isArray(data.heights)||data.heights.length!==961||!data.heights.every(Number.isFinite)){if(!disposed)element.dataset.terrainGeometry="unavailable";return;}
        const size=31,step=100,datum=data.heights[480];
        const positions:number[]=[],indices:number[]=[],colors:number[]=[],uvs:number[]=[];
        const low=new THREE.Color(0x879574),high=new THREE.Color(0x526c58),shade=new THREE.Color();
        for(let j=0;j<size;j++)for(let i=0;i<size;i++){
          const x=(i-15)*step+3,z=-(j-15)*step-10;
          const radius=Math.hypot(x,z);
          const height=(data.heights[j*size+i]-datum)*THREE.MathUtils.smoothstep(radius,160,360);
          // Keep the DEM below the operating floor at the inner transition.
          positions.push(x,height-.025,z);
          uvs.push(x/20,-z/20);
          shade.copy(low).lerp(high,THREE.MathUtils.clamp((height+20)/180,0,1));
          colors.push(shade.r,shade.g,shade.b);
          if(i<size-1&&j<size-1){const k=j*size+i;indices.push(k,k+1,k+size,k+1,k+size+1,k+size);}
        }
        const geometry=new THREE.BufferGeometry();
        geometry.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
        geometry.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
        geometry.setAttribute("uv",new THREE.Float32BufferAttribute(uvs,2));
        geometry.setIndex(indices);geometry.computeVertexNormals();
        const terrainMaterial=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,map:grass.map});
        displayGrassMaterials.add(terrainMaterial);
        const terrain=new THREE.Mesh(geometry,terrainMaterial);
        terrain.name="EU-DEM regional surface (local operational area flattened)";
        terrain.receiveShadow=true;
        scene.add(terrain);freezeStaticCampusTransforms(terrain);
        // A single visible ground surface eliminates overlapping depth layers.
        // The central DEM vertices are already flattened by the height function.
        continuousGround.visible=false;
        element.dataset.groundSurface="single-dem";
        // DEM is backdrop only, outside the bounded operational flight area.
        regionalTerrainReady=true;applyRegionalVisibility();
        element.dataset.terrainGeometry="eudem25m-regional-local-flat";
        refreshStatic();
      }).catch(()=>{if(!disposed)element.dataset.terrainGeometry="unavailable";});
    element.dataset.campusGeometry="loading";
    void Promise.all([footprintRequest,surfacePreparation])
      .then(([data])=>{
        if(disposed||mappedReady)return;
        if(start){element.dataset.campusGeometryError="Footprint arrived after flight initialization";return;}
        const ring=data.geometry?.coordinates?.[0] as number[][]|undefined;
        if(data.geometry?.type!=="Polygon"||data.properties?.osm_way!==468190902||!ring||ring.length<4||ring.some(p=>!Number.isFinite(p[0])||!Number.isFinite(p[1])))throw Error("invalid ECE footprint");
        const points=ring.map(([lon,lat])=>(()=>{const p=campusMapPoint(lon,lat);return new THREE.Vector2(p.x,-p.z);})());
        const bounds=new THREE.Box2().setFromPoints(points);
        const anchors=matchConnectorAnchors(points.slice(0,-1));
        if(!anchors)throw Error("Mapped connector anchors changed; architectural review required");
        element.dataset.campusGeometrySource="osm-way-468190902";
        const [innerStart,innerEnd,outerStart,outerEnd]=anchors;
        // Align the local SLAM demonstration within the mapped central opening.
        // Origin corresponds to an inferred courtyard point, not surveyed control.
        points.forEach(p=>{p.x+=3;p.y+=10;});
        illustrativeObjects.forEach(object=>{object.visible=false;});
        illustrativeLandscape.forEach(object=>{object.visible=false;});
        for(let i=obstacles.length-1;i>=0;i--)if(landscapeObstacles.has(obstacles[i]))obstacles.splice(i,1);
        for(let i=surfaces.length-1;i>=0;i--)if(landscapeSurfaces.has(surfaces[i]))surfaces.splice(i,1);
        element.dataset.architectureScope="ece-buildings-a-b-and-connector";
        for(let i=obstacles.length-1;i>=0;i--)if(illustrativeObstacles.has(obstacles[i]))obstacles.splice(i,1);
        for(let i=surfaces.length-1;i>=0;i--)if(illustrativeSurfaces.has(surfaces[i]))surfaces.splice(i,1);
        // The uploaded aerial photograph shows the long western connector
        // elevated on slender green supports. Its mapped plan is part of the
        // single OSM polygon. Infer the connector span from the two inner
        // corners of that polygon; vertical dimensions remain approximate.
        const vertices=points.slice(0,-1);
        const triangles=THREE.ShapeUtils.triangulateShape(vertices.slice(),[]);
        const bridgeStart=vertices[innerStart],bridgeEnd=vertices[innerEnd];
        const axis=bridgeEnd.clone().sub(bridgeStart).normalize();
        const span=bridgeStart.distanceTo(bridgeEnd);
        const along=(p:THREE.Vector2)=>p.clone().sub(bridgeStart).dot(axis);
        const across=(p:THREE.Vector2)=>{const d=p.clone().sub(bridgeStart);return d.x*axis.y-d.y*axis.x;};
        const clip=(poly:THREE.Vector2[],f:(p:THREE.Vector2)=>number)=>{
          const out:THREE.Vector2[]=[];
          for(let i=0;i<poly.length;i++){
            const a=poly[i],b=poly[(i+1)%poly.length],fa=f(a),fb=f(b);
            if(fa>=-1e-7)out.push(a.clone());
            if((fa>1e-7&&fb< -1e-7)||(fa< -1e-7&&fb>1e-7))out.push(a.clone().lerp(b,fa/(fa-fb)));
          }
          return out;
        };
        const buildingGroup=new THREE.Group();buildingGroup.name="Mapped ECE wings and elevated connector";scene.add(buildingGroup);distantCampusGroups.push(buildingGroup);
        const bridgeMat=material(0xd9dfe0,.08,.77);
        let routeFootprintOverlap=false;
        const roofCells:{x:number;z:number}[][]=[];
        // Batch opaque mapped surfaces by material while keeping the original
        // per-triangle collision volumes. Avoid a draw call per clipped prism.
        const shellBatches=new Map<THREE.Material,THREE.BufferGeometry[]>();
        // Coincident vertical triangles between clipped cells are not exterior
        // surfaces. Cancel exact opposing pairs, retaining all unmatched faces
        // (including stepped joins between the bridge and taller wings).
        const wallFaces=new Map<string,{geometry:THREE.BufferGeometry;normal:THREE.Vector3;mat:THREE.Material}>();
        let culledWallQuads=0;
        const addPrism=(poly:THREE.Vector2[],bottom:number,top:number,name:string)=>{
          if(poly.length<3||Math.abs(THREE.ShapeUtils.area(poly))<1e-5)return;
          if(top===9)roofCells.push(poly.map(p=>({x:p.x,z:-p.y})));
          if(bottom<.5&&routeIntersectsFootprint(poly.map(p=>{const q=sceneToMap(p.x,-p.y);return [q.x,q.y] as const;})))routeFootprintOverlap=true;
          const g=new THREE.ExtrudeGeometry(new THREE.Shape(poly),{depth:top-bottom,bevelEnabled:false});
          g.rotateX(-Math.PI/2);g.translate(0,bottom,0);
          // ExtrudeGeometry supplies world-unit UVs. Normalize to 6 m
          // tiles before the existing material repetition, avoiding tiny noise.
          const uv=g.getAttribute("uv");
          for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/6,uv.getY(i)/6);
          uv.needsUpdate=true;
          for(const group of g.groups){
            const mat=group.materialIndex===0?roof:bottom>0?bridgeMat:concrete;
            const face=new THREE.BufferGeometry();
            for(const attr of ["position","normal","uv"]){
              const source=g.getAttribute(attr);
              const values=new Float32Array(group.count*source.itemSize);
              for(let i=0;i<values.length;i++)values[i]=source.array[group.start*source.itemSize+i];
              face.setAttribute(attr,new THREE.BufferAttribute(values,source.itemSize));
            }
            if(group.materialIndex===0){
              const batch=shellBatches.get(mat)??[];
              batch.push(face);shellBatches.set(mat,batch);
            }else{
              const positions=face.getAttribute("position");
              const normals=face.getAttribute("normal");
              // ExtrudeGeometry emits each wall quad as six vertices. Match
              // whole quads instead of triangles (diagonal choices can differ).
              for(let i=0;i<positions.count;i+=6){
                const key=wallQuadKey(positions.array,normals.array,i);
                const normal=new THREE.Vector3(normals.getX(i),normals.getY(i),normals.getZ(i));
                const prior=key===undefined?undefined:wallFaces.get(key);
                if(key!==undefined&&prior&&prior.normal.dot(normal)<-.999){prior.geometry.dispose();wallFaces.delete(key);culledWallQuads+=2;continue;}
                const quad=new THREE.BufferGeometry();
                for(const attr of ["position","normal","uv"]){
                  const source=face.getAttribute(attr);
                  const values=new Float32Array(Math.min(6,positions.count-i)*source.itemSize);
                  for(let j=0;j<values.length;j++)values[j]=source.array[i*source.itemSize+j];
                  quad.setAttribute(attr,new THREE.BufferAttribute(values,source.itemSize));
                }
                if(key===undefined||prior){
                  // Preserve invalid quads and unexpected coincident same-facing geometry.
                  const batch=shellBatches.get(mat)??[];
                  batch.push(quad);shellBatches.set(mat,batch);
                }else wallFaces.set(key,{geometry:quad,normal,mat});
              }
              face.dispose();
            }
          }
          g.dispose();
          for(const [a,b,c] of THREE.ShapeUtils.triangulateShape(poly.slice(),[])){
            const tri=new THREE.Triangle(...[a,b,c].map(i=>new THREE.Vector3(poly[i].x,0,-poly[i].y)) as [THREE.Vector3,THREE.Vector3,THREE.Vector3]);
            const bb=new THREE.Box3().setFromPoints([tri.a,tri.b,tri.c]);bb.min.y=bottom;bb.max.y=top;bb.expandByScalar(.08);
            obstacles.push({name,bounds:bb,triangle:tri});
          }
        };
        // Across is positive on the western side for this ordered mapped edge.
        const westSign=Math.sign(across(vertices[outerStart]))||1;
        const isBridge=(p:THREE.Vector2)=>along(p)>0&&along(p)<span&&across(p)*westSign>=-.15;
        for(const [a,b,c] of triangles){
          const tri=[vertices[a],vertices[b],vertices[c]];
          addPrism(clip(tri,p=>-along(p)),0,9,"mapped-north-wing");
          addPrism(clip(tri,p=>along(p)-span),0,9,"mapped-south-wing");
          const middle=clip(clip(tri,p=>along(p)),p=>span-along(p));
          addPrism(clip(middle,p=>-across(p)*westSign),0,9,"mapped-wing-return");
          addPrism(clip(middle,p=>across(p)*westSign),3.3,6.35,"mapped-elevated-connector");
        }
        for(const {geometry,mat} of wallFaces.values()){
          const batch=shellBatches.get(mat)??[];
          batch.push(geometry);shellBatches.set(mat,batch);
        }
        wallFaces.clear();
        for(const [mat,parts] of shellBatches){
          const shell=mergeGeometries(parts,false);
          if(shell){
            shell.computeBoundingBox();shell.computeBoundingSphere();
            const mesh=new THREE.Mesh(shell,mat);
            mesh.name="Mapped ECE batched architectural shell";
            mesh.castShadow=true;mesh.receiveShadow=true;
            buildingGroup.add(mesh);mesh.updateWorldMatrix(true,false);surfaces.push(mesh);
          }
          parts.forEach(part=>part.dispose());
        }
        // Only the upper wing roof cells participate. The lower connector
        // and courtyard keep their independently modeled roof/void geometry.
        const roofLines=roofSeamSegments(roofCells),roofPose=new THREE.Object3D();
        if(roofLines.length){
          const wingSeams=new THREE.InstancedMesh(staticBoxes.get(1,1,1),material(0x919a9d,.22,.76),roofLines.length);
          wingSeams.name="Illustrative upper roof panel seams";
          roofLines.forEach((p,i)=>{roofPose.position.set(p.x,9.015,p.z);roofPose.scale.set(p.length,.025,.032);roofPose.updateMatrix();wingSeams.setMatrixAt(i,roofPose.matrix);});
          wingSeams.instanceMatrix.needsUpdate=true;wingSeams.computeBoundingSphere();wingSeams.receiveShadow=true;buildingGroup.add(wingSeams);registerDetail(wingSeams,"trim");
        }
        element.dataset.upperRoofSeams=String(roofLines.length);
        element.dataset.shellBatches=String(shellBatches.size);
        element.dataset.culledWallQuads=String(culledWallQuads);
        const supportMat=material(0x35645c,.48,.55);
        const bridgeWindowMat=material(0x92a9b2,.18,.31);
        const direction=new THREE.Vector2(axis.y,-axis.x).multiplyScalar(westSign);
        const angle=Math.atan2(axis.y,axis.x);
        const bridgeWidth=Math.min(Math.abs(across(vertices[outerStart])),Math.abs(across(vertices[outerEnd])));
        const bridgeRoofMat=material(0xa4b6bf,.25,.68);
        const bridgeEdgeMat=material(0x427b72,.35,.64);
        const bridgeFrameMat=material(0xc8d3d4,.32,.55);
        const ridge=.32;
        // Two shallow pitched roof panels and regular raised seam detail,
        // reflecting the metal-clad connector visible in the supplied image.
        for(const side of [0,1]){
          const offsets=side===0?[0,bridgeWidth/2]:[bridgeWidth/2,bridgeWidth];
          const roofPoints=offsets.flatMap(offset=>[0,span].map(t=>{
            const p=bridgeStart.clone().addScaledVector(axis,t).addScaledVector(direction,offset);
            return [p.x,6.38+(Math.abs(offset-bridgeWidth/2)<.01?ridge:0),-p.y];
          }));
          const g=new THREE.BufferGeometry();
          g.setAttribute("position",new THREE.Float32BufferAttribute(roofPoints.flat(),3));
          g.setIndex([0,2,1,1,2,3]);g.computeVertexNormals();
          const sheet=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:0xb1c3cc,metalness:.25,roughness:.72,side:THREE.DoubleSide}));
          sheet.castShadow=true;sheet.receiveShadow=true;buildingGroup.add(sheet);sheet.updateWorldMatrix(true,false);surfaces.push(sheet);
        }
        const seam=new THREE.Object3D();
        const seamCount=Math.floor(span/.42);
        const seams=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),bridgeRoofMat,seamCount*2);
        for(let i=0;i<seamCount;i++)for(let side=0;side<2;side++){
          const p=bridgeStart.clone().addScaledVector(axis,(i+.5)*.42).addScaledVector(direction,(side+.5)*bridgeWidth/2);
          seam.position.set(p.x,6.38+ridge/2+.03,-p.y);seam.rotation.set(0,angle,0);
          seam.scale.set(.035,.045,bridgeWidth/2);seam.updateMatrix();seams.setMatrixAt(i*2+side,seam.matrix);
        }
        seams.instanceMatrix.needsUpdate=true;seams.computeBoundingSphere();buildingGroup.add(seams);
        // Continuous green eaves are visible in the official 2022–23 guide, p. 4.
        // Profile dimensions remain approximate; decorative trim adds no collision volume.
        for(const offset of [0,bridgeWidth]){
          const p=bridgeStart.clone().addScaledVector(axis,span/2).addScaledVector(direction,offset);
          const trim=box(span,.12,.12,p.x,6.36,-p.y,bridgeEdgeMat,buildingGroup);
          trim.rotation.y=angle;trim.castShadow=false;
        }
        for(let t=2;t<span-1;t+=3.1){
          const p=bridgeStart.clone().addScaledVector(axis,t);
          for(const offset of [.5,Math.max(.7,bridgeWidth-.5)]){
            const q=p.clone().addScaledVector(direction,offset);
            const support=box(.16,3.3,.16,q.x,1.65,-q.y,supportMat,buildingGroup);
            support.updateWorldMatrix(true,false);registerObstacle("connector-support",support);surfaces.push(support);
          }
          for(const offset of [-.04,bridgeWidth+.04]){
            const q=p.clone().addScaledVector(direction,offset);
            const surround=box(.54,1.85,.07,q.x,4.85,-q.y,bridgeFrameMat,buildingGroup);surround.rotation.y=angle;surround.castShadow=false;
            const face=q.clone().addScaledVector(direction,offset<0?-.045:.045);
            const win=box(.42,1.71,.045,face.x,4.85,-face.y,bridgeWindowMat,buildingGroup);win.rotation.y=angle;win.castShadow=false;win.updateWorldMatrix(true,false);
          }
        }
        element.dataset.connectorGeometry="photo-referenced-elevated-approximation";
        element.dataset.slamFootprintCheck=routeFootprintOverlap?"route-overlaps-ground-mass":"no-sampled-route-overlap";
        // Reference-inspired facade treatment. The plan is mapped; glazing
        // spacing, floor elevations and facade dimensions are illustrative.
        const facadeGroup=new THREE.Group();
        facadeGroup.name="ECE reference-inspired architectural elevations";
        scene.add(facadeGroup);distantCampusGroups.push(facadeGroup);
        const glazing=new THREE.MeshStandardMaterial({color:0x8ca9b3,metalness:.16,roughness:.25,envMapIntensity:1.2});
        const recessMat=material(0x9aa7aa,.05,.79);
        const frameMat=material(0xc3cdd0,.30,.48);
        const slabMat=material(0xf0f0ee,0,.86);
        const plinthMat=material(0xbcc0ba,0,.91);
        const columnMat=material(0xb45437,.08,.68);
        const panels: {width:number;height:number;depth:number;x:number;y:number;z:number;angle:number;mat:THREE.Material}[]=[];
        const addPanel=(width:number,height:number,depth:number,x:number,y:number,z:number,angle:number,mat:THREE.Material)=>panels.push({width,height,depth,x,y,z,angle,mat});
        // ShapeUtils determines winding so the facade normal is always outward.
        const clockwise=THREE.ShapeUtils.isClockWise(vertices);
        const facadeFinishes:Record<FacadeFinish,THREE.Material>={glazing,recess:recessMat,frame:frameMat,plaster:slabMat,base:plinthMat};
        let detailedWindowCount=0;const cornerDetailCount=0;
        for(let i=0;i<vertices.length;i++){
          const a=vertices[i],b=vertices[(i+1)%vertices.length];
          const dx=b.x-a.x,dz=-(b.y-a.y),length=Math.hypot(dx,dz);
          if(length<.35||isBridge(a.clone().lerp(b,.5))||((i===outerStart&&(i+1)%vertices.length===outerEnd)||(i===outerEnd&&(i+1)%vertices.length===outerStart)))continue;
          const tx=dx/length,tz=dz/length;
          // The map Y axis becomes negative world Z: account for this reflection.
          const {x:nx,z:nz}=facadeOutwardNormal(tx,tz,clockwise);
          const angle=-Math.atan2(tz,tx);
          const cx=(a.x+b.x)/2,cz=-(a.y+b.y)/2;
          const band=(y:number,h:number,offset:number,depth:number,mat:THREE.Material)=>addPanel(length,h,depth,cx+nx*offset,y,cz+nz*offset,angle,mat);
          // Continuous pale parapet and a subdued base; no heavy floor stripes
          // or decorative corner pilasters on the smooth reference facade.
          band(.18,.36,.015,.07,plinthMat);
          band(8.92,.17,.028,.11,slabMat);
          band(9.045,.09,.028,.13,slabMat);
          if(length<2.8)continue;
          // The official study guide (2022–23, PDF page 4) shows narrow
          // vertical glazed stair cores interrupting broad white wings.
          // Their exact locations on unseen elevations are not surveyed.
          // Only use a small fraction of long inner-facing facade edges.
          const innerFacing=nx*((bounds.min.x+bounds.max.x)/2-cx)+nz*(-(bounds.min.y+bounds.max.y)/2-cz)>0;
          if(innerFacing&&length>12){
            const u=length*.34;
            const px=cx+tx*u,pz=cz+tz*u;
            const coreWidth=.88;
            const core=(w:number,h:number,d:number,offset:number,y:number,mat:THREE.Material)=>
              addPanel(w,h,d,px+nx*offset,y,pz+nz*offset,angle,mat);
            core(coreWidth+.18,8.35,.17,.12,4.55,slabMat);
            core(coreWidth,8.05,.08,.24,4.55,glazing);
            for(let level=1;level<9;level++)
              core(coreWidth,.055,.09,.30,level,frameMat);
          }
          // The official 2022–23 guide shows grouped horizontal openings
          // separated by broad opaque white piers, not a glass curtain wall.
          // Bay dimensions and distribution on unphotographed faces are estimates.
          for(const row of referenceFacadeRows(length,innerFacing)){
            const {u,y,width,height,ground}=row;
            if(innerFacing&&length>12&&Math.abs(u-length*.34)<width/2+.65)continue;
            const px=cx+tx*u,pz=cz+tz*u;
            for(const p of referenceRibbonAssembly(width,height,ground)){
              addPanel(p.width,p.height,p.depth,px+tx*p.u+nx*p.n,y+p.v,pz+tz*p.u+nz*p.n,angle,facadeFinishes[p.finish]);
            }
            detailedWindowCount++;
          }
        }
        // Material-only batches span the whole campus, defeating frustum
        // rejection for low-altitude cameras. Preserve exact instances in
        // conservative spatial batches; Three computes full instance bounds.
        const transform=new THREE.Object3D(),glazingTint=new THREE.Color();let facadeBatchCount=0;
        for(const mat of [glazing,recessMat,frameMat,slabMat,plinthMat]){
          const batches=spatialInstanceBatches(panels.filter(p=>p.mat===mat),32);
          for(const batch of batches){
          const instanced=new THREE.InstancedMesh(staticBoxes.get(1,1,1),mat,batch.length);facadeBatchCount++;
          batch.forEach((p,i)=>{
            transform.position.set(p.x,p.y,p.z);transform.rotation.set(0,p.angle,0);
            transform.scale.set(p.width,p.height,p.depth);transform.updateMatrix();instanced.setMatrixAt(i,transform.matrix);
            if(mat===glazing){const variation=.5+.5*Math.sin(p.x*1.73+p.z*.91+p.y*.63);glazingTint.setRGB(.82+.18*variation,.88+.12*variation,.94+.06*variation);instanced.setColorAt(i,glazingTint);}
          });
          instanced.instanceMatrix.needsUpdate=true;if(instanced.instanceColor)instanced.instanceColor.needsUpdate=true;instanced.computeBoundingSphere();
          instanced.castShadow=false;instanced.receiveShadow=true;facadeGroup.add(instanced);
          // The opaque mapped wall prisms represent the facade in the synthetic sensor.
          // Decorative mullions and window instances are excluded from expensive per-beam intersections.
          instanced.updateWorldMatrix(true,false);
          if(mat===frameMat||mat===recessMat)registerDetail(instanced,"trim");
          }
        }
        element.dataset.facadeInstances=String(panels.length);element.dataset.facadeSpatialBatches=String(facadeBatchCount);
        element.dataset.facadeV2Windows=String(detailedWindowCount);element.dataset.facadeV2CornerParts=String(cornerDetailCount);
        // One east-facing representative entrance: inspired by the documented
        // white canopy and terracotta cylindrical columns, not a surveyed gate.
        const eastEdges=vertices.map((a,i)=>{
          const b=vertices[(i+1)%vertices.length],dx=b.x-a.x,dz=a.y-b.y,length=Math.hypot(dx,dz);
          return {a,b,length,normal:facadeOutwardNormal(dx/Math.max(length,.001),dz/Math.max(length,.001),clockwise)};
        }).filter(({a,b,length,normal})=>length>8&&normal.x>.65&&a.y+b.y>0&&!isBridge(a.clone().lerp(b,.5)));
        eastEdges.sort((p,q)=>q.length*q.normal.x-p.length*p.normal.x);
        const entry=eastEdges[0];
        if(entry){
          const x=(entry.a.x+entry.b.x)/2,z=-(entry.a.y+entry.b.y)/2;
          const width=Math.min(8,entry.length-1);
          const entryGroup=new THREE.Group();entryGroup.position.set(x,0,z);entryGroup.rotation.y=-Math.atan2(entry.normal.z,entry.normal.x);facadeGroup.add(entryGroup);
          const entryBox=(w:number,h:number,d:number,X:number,Y:number,Z:number,mat:THREE.Material)=>box(w,h,d,X-x,Y,Z-z,mat,entryGroup);
          // Cover of the official 2010–11 study guide: full-height glazed lobby,
          // deep white upper-storey overhang and broad shallow entrance steps.
          // Dimensions and placement remain illustrative, not photogrammetric.
          const entryGlass=material(0x465b63,.22,.21);
          const canopy=entryBox(3.4,.48,width,x+1.7,4.4,z,slabMat);
          const upper=entryBox(3.1,4.0,width,x+1.55,6.6,z,slabMat);
          const ribbon=entryBox(.08,1.35,width-.32,x+3.12,6.78,z,glazing);
          const lobby=entryBox(.12,3.8,width-.5,x+.12,2.1,z,entryGlass);
          const entryParts=[canopy,upper,ribbon,lobby];
          for(let step=0;step<3;step++){
            const depth=3.9-step*.38;
            entryParts.push(entryBox(depth,.12*(step+1),width+.65-step*.18,x+depth/2,.06*(step+1),z,plinthMat));
          }
          for(let j=0;j<=8;j++){
            const p=z-width/2+.24+(width-.48)*j/8;
            entryParts.push(entryBox(.10,1.43,.055,x+3.18,6.78,p,frameMat));
            entryParts.push(entryBox(.10,3.78,.075,x+.21,2.1,p,frameMat));
          }
          for(const y of [1.1,2.1,3.1]){
            entryParts.push(entryBox(.12,.06,width-.5,x+.23,y,z,frameMat));
          }
          for(const part of entryParts){part.updateWorldMatrix(true,false);surfaces.push(part);}
          for(const part of [canopy,upper,lobby])registerObstacle("reference-entry-structure",part);
          for(const side of [-1,1]){
            const column=new THREE.Mesh(new THREE.CylinderGeometry(.28,.28,3.83,32),columnMat);
            column.position.set(2.7,2.275,side*(width/2-.65));column.castShadow=true;column.receiveShadow=true;
            entryGroup.add(column);column.updateWorldMatrix(true,false);registerObstacle("reference-entry-column",column);surfaces.push(column);
          }
        }
        // Study guide p.122 shows a road west of both buildings, turning
        // around the south wing. This is a schematic alignment only:
        // no surveyed road centerline or entrance gate has been obtained.
        const planBounds=new THREE.Box3().setFromObject(buildingGroup);
        const roadWest=planBounds.min.x-7;
        const roadSouth=planBounds.max.z+9;
        const roadNorth=planBounds.min.z-10;
        const roadPath=new THREE.CatmullRomCurve3([
          new THREE.Vector3(roadWest,.035,roadNorth),
          new THREE.Vector3(roadWest,.035,(roadNorth+roadSouth)/2),
          new THREE.Vector3(roadWest,.035,roadSouth-9),
          new THREE.Vector3(roadWest+8,.035,roadSouth),
          new THREE.Vector3(planBounds.max.x-8,.035,roadSouth),
          new THREE.Vector3(planBounds.max.x+5,.035,roadSouth-12)
        ]);
        const roadSamples=roadPath.getPoints(96);
        const roadVertices:number[]=[],roadIndices:number[]=[],roadUV:number[]=[];
        let roadLength=0;
        for(let i=0;i<roadSamples.length;i++){
          const p=roadSamples[i],t=roadPath.getTangent(i/96);
          if(i>0)roadLength+=p.distanceTo(roadSamples[i-1]);
          for(const side of [-1,1]){roadVertices.push(p.x-side*t.z*3.1,p.y,p.z+side*t.x*3.1);roadUV.push((side+1)/2,roadLength/6.2);}
          if(i<96){const k=i*2;roadIndices.push(k,k+2,k+1,k+1,k+2,k+3);}
        }
        const roadGeometry=new THREE.BufferGeometry();
        roadGeometry.setAttribute("position",new THREE.Float32BufferAttribute(roadVertices,3));
        roadGeometry.setAttribute("uv",new THREE.Float32BufferAttribute(roadUV,2));
        roadGeometry.setIndex(roadIndices);roadGeometry.computeVertexNormals();
        const accessRoad=new THREE.Mesh(roadGeometry,new THREE.MeshStandardMaterial({color:0x777873,roughness:.97,side:THREE.DoubleSide,map:road.map,bumpMap:road.bumpMap,roughnessMap:road.roughnessMap,bumpScale:.025}));
        accessRoad.name="Illustrative road alignment from official site diagram";
        accessRoad.receiveShadow=true;scene.add(accessRoad);surfaces.push(accessRoad);displayRoadMaterials.add(accessRoad.material);
        // Flat display-only roadside finishes, clipped to the western approach.
        const pavedEdge=new THREE.Group();pavedEdge.name="Illustrative western campus pavement and road edge";scene.add(pavedEdge);distantCampusGroups.push(pavedEdge);
        const safePaving=(x:number,z:number)=>x<=planBounds.min.x-1.6&&z>=roadNorth+2&&z<=planBounds.max.z-4;
        const pavementMat=new THREE.MeshStandardMaterial({color:0xbdb9ad,roughness:.92,side:THREE.DoubleSide,map:concrete.map,bumpMap:concrete.bumpMap,bumpScale:.012});
        const edgeMat=new THREE.MeshStandardMaterial({color:0xd9d6c9,roughness:.86,side:THREE.DoubleSide});
        const addRoadside=(data:SurfaceStrip,mat:THREE.Material)=>{if(!data.indices.length)return;const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(data.positions,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(data.uv,2));g.setIndex(data.indices);g.computeVertexNormals();const mesh=new THREE.Mesh(g,mat);mesh.receiveShadow=true;pavedEdge.add(mesh);};
        const footway=roadsideStrip(roadSamples,-5.15,-3.28,safePaving,.041);
        addRoadside(footway,pavementMat);
        addRoadside(roadsideStrip(roadSamples,-3.28,-3.1,safePaving,.045),edgeMat);
        element.dataset.roadsidePavementM=footway.length.toFixed(2);
        // Metric paint geometry instead of screen-width lines. Illustrative markings,
        // not surveyed traffic infrastructure; do not add obstacle volumes.
        const paintMaterial=new THREE.MeshStandardMaterial({color:0xd9d8c8,roughness:.89,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
        const paintGroup=new THREE.Group();paintGroup.name="Illustrative road surface markings";scene.add(paintGroup);distantCampusGroups.push(paintGroup);
        const addPaint=(data:RoadPaint)=>{if(!data.indices.length)return;const geometry=new THREE.BufferGeometry();geometry.setAttribute("position",new THREE.Float32BufferAttribute(data.positions,3));geometry.setIndex(data.indices);geometry.computeVertexNormals();const mesh=new THREE.Mesh(geometry,paintMaterial);mesh.receiveShadow=true;paintGroup.add(mesh);};
        const roadPaint=roadPaintGeometry(roadSamples);addPaint(roadPaint);element.dataset.roadPaintDashes=String(roadPaint.dashCount);
        // The official study-guide photo shows a marked parking strip beside
        // the western approach. Its dimensions are illustrative, not surveyed.
        const parkingStart=roadNorth+12;
        const parkingEnd=roadSouth-16;
        const parkingLength=Math.max(0,parkingEnd-parkingStart);
        if(parkingLength>8){
          const parkingX=roadWest-6.1;
          const parking=box(5.8,.045,parkingLength,parkingX,.027,(parkingStart+parkingEnd)/2,road);
          parking.receiveShadow=true;parking.castShadow=false;surfaces.push(parking);
          addPaint(parkingPaintGeometry(parkingX,parkingStart,parkingEnd));
        }
        element.dataset.parkingGeometry="photo-referenced-unmeasured";
        element.dataset.roadGeometry="study-guide-schematic";
        element.dataset.roadMarkings="metric-illustrative-paint";
        element.dataset.facadeGeometry="reference-inspired-unmeasured";element.dataset.facadeStyle="duth-guide-2022-ribbon-windows";
        const groundExtent=Math.max(110,bounds.getSize(new THREE.Vector2()).length()*2+40);
        // The shared terrain already covers the mapped campus and horizon.
        // Paved central circulation zone, inferred from the aerial image.
        const plaza=box(19,.06,16,0,.065,0,paving);surfaces.push(plaza);
        const joints:number[]=[];
        for(let x=-9.5;x<=9.5;x+=1.05)joints.push(x,.098,-8,x,.098,8);
        for(let z=-8;z<=8;z+=1.05)joints.push(-9.5,.098,z,9.5,.098,z);
        const jointsGeo=new THREE.BufferGeometry();jointsGeo.setAttribute("position",new THREE.Float32BufferAttribute(joints,3));
        scene.add(new THREE.LineSegments(jointsGeo,new THREE.LineBasicMaterial({color:0x8c8a83,transparent:true,opacity:.48})));
        camera.far=Math.max(180,groundExtent*2);camera.updateProjectionMatrix();
        scene.fog=null;
        if(regionalTerrainReady)applyRegionalVisibility();

        const mappedBounds=new THREE.Box3().setFromObject(buildingGroup).union(new THREE.Box3().setFromObject(facadeGroup));
        campusFramingBounds.copy(mappedBounds);
        campusOverview.copy(mappedBounds.getCenter(new THREE.Vector3()));
        campusOverviewRadius=mappedBounds.getSize(new THREE.Vector3()).length()/2;
        const west=mappedBounds.min.x-8,east=mappedBounds.max.x+8;
        const north=mappedBounds.min.z-8,south=mappedBounds.max.z+8;
        // Fly alongside the facades, not above the campus. All cruise legs
        // remain outside the mapped building bounds, with corner clearance.
        const altitude=5.8;
        // Center the daylight shadow frustum on the actual mapped complex.
        sun.target.position.copy(campusOverview);sun.target.position.y=0;
        scene.add(sun.target);
        sun.position.copy(sun.target.position).add(new THREE.Vector3(-65,105,48));
        const shadowExtent=Math.max(65,campusOverviewRadius+24);
        sun.shadow.camera.left=-shadowExtent;sun.shadow.camera.right=shadowExtent;
        sun.shadow.camera.top=shadowExtent;sun.shadow.camera.bottom=-shadowExtent;
        sun.shadow.camera.far=290;sun.shadow.camera.updateProjectionMatrix();
        renderer.shadowMap.needsUpdate=true;
        const launchX=campusOverview.x;
        const lapWest=west-5,lapEast=east+5,lapNorth=north-5,lapSouth=south+5;
        flightLimit=Math.max(42,Math.abs(west)+10,Math.abs(east)+10,Math.abs(north)+10,Math.abs(south)+10);
        // Keep the mapped perimeter and its clearance, but sample smoother
        // tangent arcs. Cooperative exploration below replaces this fixed lap.
        surveyRoute.splice(0,surveyRoute.length,...mappedSurveyRoute({
          west:lapWest,east:lapEast,north:lapNorth,south:lapSouth
        },launchX,altitude).map(p=>new THREE.Vector3(p.x,p.y,p.z)));
        if(cooperativeRef.current){
          // Only the launch hover and landing placeholder are prescribed. Each
          // intervening inspection goal comes from the estimated observed map.
          surveyRoute.splice(2,surveyRoute.length-2,new THREE.Vector3(launchX,.18,lapSouth));
          aerialExploration=new ObservedAerialExploration({x:launchX,y:altitude,z:lapSouth});
          campusEvidence.exploration={state:"takeoff",reason:"awaiting-observations",observedColumns:0,selectedGoals:0,completedGoals:0,returned:false};
        }
        drone.position.copy(surveyRoute[0]);
        campusEvidence.localRegistration={x:launchX,z:lapSouth,kind:"launch-area-schematic"};
        registeredAerialMap=new RegisteredAerialMap({x:launchX,z:lapSouth});
        // Illustrative low shrubs in a limited strip outside the east facade.
        // Keep them inside the perimeter flight path, away from access roads,
        // and label the planting as illustrative rather than surveyed.
        const shrubs=new THREE.Group();shrubs.name="Illustrative east-side planting";scene.add(shrubs);distantCampusGroups.push(shrubs);
        const plantingMaterial=material(0xffffff,0,.94);
        const plantingGeometry=new THREE.IcosahedronGeometry(1,2);
        // Bounded irregular foliage silhouettes, with shared instanced geometry.
        const foliageVertices=plantingGeometry.getAttribute("position");
        for(let i=0;i<foliageVertices.count;i++){const x=foliageVertices.getX(i),y=foliageVertices.getY(i),z=foliageVertices.getZ(i),r=.89+.11*Math.sin(13*x+7*y+11*z)*Math.cos(17*z-9*y);foliageVertices.setXYZ(i,x*r,y*r,z*r);}
        foliageVertices.needsUpdate=true;plantingGeometry.computeVertexNormals();
        const plantingPositions:THREE.Vector3[]=[];
        for(let z=mappedBounds.min.z+5;z<mappedBounds.max.z-5;z+=4.5){
          const x=mappedBounds.max.x+3.1;
          const clearance=new THREE.Box3(new THREE.Vector3(x-1,0,z-1),new THREE.Vector3(x+1,1.3,z+1));
          if(obstacles.some(o=>intersectsObstacle(clearance,o)))continue;
          if(roadSamples.some(p=>Math.hypot(p.x-x,p.z-z)<5.4))continue;
          plantingPositions.push(new THREE.Vector3(x,.48,z));
        }
        if(plantingPositions.length){
          // Clustered irregular foliage instead of single identical spheres.
          // Keep the entire planting strip below the low flight envelope.
          const plants=new THREE.InstancedMesh(plantingGeometry,plantingMaterial,plantingPositions.length*9);
          const pose=new THREE.Object3D();
          const foliageColor=new THREE.Color();
          plantingPositions.forEach((point,i)=>{
            for(let j=0;j<9;j++){
              const angle=j*2.399963+i*.83,spread=j===0?0:j<6?.37:.19;
              pose.position.set(point.x+Math.cos(angle)*spread,.35+(j===0?.21:j>=6?.25:.05*Math.sin(angle)),point.z+Math.sin(angle)*spread);
              pose.rotation.set(.2*Math.sin(angle),angle,.15*Math.cos(angle));
              pose.scale.set(.34+.07*Math.sin(i+j),.37+.07*Math.cos(i+j),.34);
              pose.updateMatrix();const instance=i*9+j;plants.setMatrixAt(instance,pose.matrix);
              foliageColor.setHSL(.23+.025*Math.sin(i+j),.40+.08*Math.cos(j),.24+.055*Math.sin(angle));
              plants.setColorAt(instance,foliageColor);
            }
          });
          plants.instanceMatrix.needsUpdate=true;if(plants.instanceColor)plants.instanceColor.needsUpdate=true;plants.computeBoundingSphere();plants.receiveShadow=true;shrubs.add(plants);registerDetail(plants,"foliage");
        }else{plantingGeometry.dispose();plantingMaterial.dispose();}
        element.dataset.landscapeGeometry="illustrative-east-shrubs";
        element.dataset.surveyGeometry="mapped-low-perimeter-lap";
        element.dataset.lapCenter=[campusOverview.x,campusOverview.z].map(v=>v.toFixed(4)).join(",");
        element.dataset.lapBounds=[lapWest,lapEast,lapNorth,lapSouth].map(v=>v.toFixed(4)).join(",");
        // Only hide fallback roads after a successful mapped reconstruction.
        fallbackGroundDetails.visible=false;
        for(let i=obstacles.length-1;i>=0;i--)if(obstacles[i].name==="takeoff-pad-roof")obstacles.splice(i,1);
        element.dataset.groundDetails="mapped-only";
        campusEvidence.footprint={way:468190902,version:typeof data.properties?.osm_version==="number"?data.properties.osm_version:undefined,points:points.map(p=>[p.x,-p.y] as const)};
        // No fallback geometry participates in the successful mapped scene.
        // Retain detached roots solely for shared-resource teardown; they
        // need not be visited by the renderer or matrix update every frame.
        for(const root of [...illustrativeObjects,...illustrativeLandscape,fallbackGroundDetails]){root.removeFromParent();retiredFallbackRoots.push(root);}
        element.dataset.retiredFallbackRoots=String(retiredFallbackRoots.length);
        // These roots are fixed in the world for this mission. Visibility may
        // change, but neither scene transforms nor geometry are animated.
        let frozenNodes=0;for(const group of distantCampusGroups)frozenNodes+=freezeStaticCampusTransforms(group);
        element.dataset.frozenCampusTransforms=String(frozenNodes);
        mappedReady=true;element.dataset.campusGeometry="osm-footprint-assumed-height";refreshStatic();
      }).catch(error=>{if(!disposed){element.dataset.campusGeometry="illustrative-fallback";element.dataset.campusGeometryError=String(error);}});

    let ambientDroneFlying = false;
    element.dataset.droneReady = "loading";
    element.dataset.icubReady = "loading";
    element.dataset.turtlebotReady = "loading";
    let pointerX = 0;
    let slamPose: Pose | undefined;
    let physicalPose: Pose | undefined;
    let scanPose: Pose | undefined;
    let sensorBeams: Beam[] = [];
    // Dynamic import may mount after the parent has dispatched its initial state event.
    let slamActive = Boolean(document.querySelector('.pg-intro-overlay'));
    let introScene = Number(document.querySelector<HTMLElement>('.pg-intro-overlay')?.dataset.stage ?? 0);
    element.dataset.droneCollision = "none";
    element.dataset.cameraCollision = "none";
    element.dataset.collisionFrames = "0";
    const rotorParts: RotorPart[] = [];
    let rotorLastFrame = 0;
    const spinRotors = (now: number, throttle: number, physicalMotors?: readonly ReturnType<typeof createRotorMotorState>[]) => {
      const dt = rotorLastFrame ? Math.min(0.25, Math.max(0, (now - rotorLastFrame) / 1000)) : 0;
      rotorLastFrame = now;
      let meanPhase=0,meanSpeed=0;
      rotorParts.forEach(({ node, axis, direction, motor, blur, blades, bladeMaterials },index) => {
        const physical=physicalMotors?.[index];
        if(physical){motor.phase=physical.phase;motor.angularVelocity=physical.angularVelocity;}
        else stepRotorMotor(motor,throttle,dt);
        node.rotation[axis] = motor.phase * direction;
        const material=blur.material as THREE.MeshBasicMaterial;
        const exposure=rotorExposure(motor.angularVelocity);
        material.opacity=exposure.sweepOpacity;blur.visible=exposure.sweepOpacity>.001;
        for(const m of bladeMaterials)m.opacity=exposure.sharpOpacity;
        for(const blade of blades){blade.visible=exposure.sharpOpacity>.015;blade.castShadow=blade.name==="rotor-blade"&&exposure.sharpOpacity>.65;}
        meanPhase+=motor.phase;meanSpeed+=motor.angularVelocity;
      });
      element.dataset.rotorCount = String(rotorParts.length);
      element.dataset.rotorAngle = (meanPhase/Math.max(1,rotorParts.length)).toFixed(3);
      element.dataset.rotorAngularVelocity=(meanSpeed/Math.max(1,rotorParts.length)).toFixed(2);
      element.dataset.rotorAxes=rotorParts.map(({axis})=>axis).join("");
      element.dataset.rotorDirections=rotorParts.map(({direction})=>direction>0?"+":"-").join("");
      element.dataset.rotorSpeeds=rotorParts.map(({motor})=>(motor.angularVelocity*60/(2*Math.PI)).toFixed(0)).join(",");
    };
    const disposeRig = (rig: RobotRig) => {
      rig.root.removeFromParent();
      rig.root.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        object.geometry.dispose();
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach((entry) => entry.dispose());
      });
    };
    const attachHumanoid = (rig: ICubRig) => {
      if (disposed) return;
      humanoid = rig;
      rig.root.scale.setScalar(1);
      rig.root.position.set(1.05, 0, 4.5);
      rig.root.rotation.y = .55;
      rig.root.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.castShadow = true;
          object.receiveShadow = true;
        }
      });
      scene.add(rig.root);
      element.dataset.icubReady = "true";
      element.dataset.icubModel = "articulated-android";
      element.dataset.humanoidModel="articulated-android";
      refreshStatic();
    };
    const attachMobile = (rig: RobotRig, authored: boolean) => {
      if (disposed) return;
      if (fallbackMobile && fallbackMobile !== rig) {
        disposeRig(fallbackMobile);
        fallbackMobile = undefined;
      }
      mobileRig = rig;
      rig.root.scale.setScalar(authored ? 2.4 : 1);
      rig.root.position.set(0, 0, 0);
      // Cache the real rig envelope before attaching it to the moving robot.
      rig.root.updateMatrixWorld(true);mobileLocalBounds.setFromObject(rig.root);
      rig.root.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.castShadow = true;
          object.receiveShadow = true;
        }
      });
      robot.add(rig.root);
      robot.visible = true;
      element.dataset.turtlebotReady = "true";
      element.dataset.turtlebotModel = authored ? "authored-urdf" : "procedural-fallback";
      refreshStatic();
    };
    let mobileFallbackTimer:number|undefined;
    // Purpose-built real-time quadcopter: separate rigid airframe, four motor
    // pivots and a forward-facing camera. No downloaded mesh extraction or
    // late model replacement during flight.
    const buildDrone = () => {
      const {rig,rotorParts:parts,airframeCounts}=createCinematicDrone();
      rotorParts.push(...parts);
      element.dataset.airframeMeshesBefore=String(airframeCounts.before);element.dataset.airframeMeshesAfter=String(airframeCounts.after);element.dataset.airframeGeometryBytes=JSON.stringify(rig.userData.rigidBatchGeometryBytes);
      drone.add(rig);
      // Include full rotor swept envelopes, independent of propeller phase.
      droneLocalBounds=new THREE.Box3(new THREE.Vector3(-.95,0,-.90),new THREE.Vector3(.95,.36,.90));
      // Construct immediately, but do not expose the aircraft until the site
      // and its launch coordinate have been selected together.
      drone.visible=false;modelReady=true;
      element.dataset.droneReady="false";element.dataset.droneModel="engineered-quadcopter";element.dataset.droneDetail="survey-payload-and-landing-runners";element.dataset.airframeDetailV2="vented-panels-motor-fasteners-optical-bezel";
    };
    buildDrone();

    let humanoidRequested=false,mobileRequested=false;
    const requestHumanoid=()=>{
      if(humanoidRequested||disposed)return;humanoidRequested=true;
      if(!humanoid&&!disposed)attachHumanoid(createAndroid());

    };
    const requestMobile=()=>{
      if(mobileRequested||disposed)return;mobileRequested=true;
      // Give the real rig a head start; the fallback timer starts only once
      // its asset request begins, not during the initial aerial scene setup.
      mobileFallbackTimer=window.setTimeout(()=>{if(!mobileRig&&!disposed){fallbackMobile=createFallbackTurtlebot3();attachMobile(fallbackMobile,false);}},1400);
      void loadTurtlebot3(basePath).then((rig) => {
      if (disposed) { disposeRig(rig); return; }
      window.clearTimeout(mobileFallbackTimer);
      attachMobile(rig, true);
    }).catch(() => {
      window.clearTimeout(mobileFallbackTimer);
      if (!mobileRig && !disposed) {
        fallbackMobile = createFallbackTurtlebot3();
        attachMobile(fallbackMobile, false);
      }
    });

    };
    // Aerial mode preloads at actual survey milestones below. Wall time alone
    // must not start decoding other robots while takeoff is still pending.
    const stagedMobileTimer=introMode.current?undefined:window.setTimeout(requestMobile,0);
    const stagedHumanoidTimer=introMode.current?undefined:window.setTimeout(requestHumanoid,2500);
    const poseListener = (event: Event) => {
      const detail = (event as CustomEvent<Pose>).detail;
      if (detail && Number.isFinite(detail.x) && Number.isFinite(detail.y) && Number.isFinite(detail.a)) {
        slamPose = detail;
        element.dataset.slamPose = `${detail.x.toFixed(2)},${detail.y.toFixed(2)},${detail.a.toFixed(2)}`;
      }
    };
    const sensorListener = (event: Event) => {
      const detail = (event as CustomEvent<{pose:Pose;beams:Beam[]}>).detail;
      if (detail?.pose && Array.isArray(detail.beams)) {
        scanPose = detail.pose;
        if(!physicalPose)physicalPose=detail.pose;
        sensorBeams = detail.beams;
      }
    };
    const motionListener=(event:Event)=>{const pose=(event as CustomEvent<Pose>).detail;if(pose&&Number.isFinite(pose.x)&&Number.isFinite(pose.y)&&Number.isFinite(pose.a)){physicalPose=pose;slamActive=true;}};
    window.addEventListener("pg-slam-motion",motionListener);
    window.addEventListener("pg-slam-sensor",sensorListener);
    let wheelAngles = {left:0, right:0};
    const wheelsListener = (event: Event) => {
      const detail = (event as CustomEvent<{left:number;right:number}>).detail;
      if (Number.isFinite(detail?.left) && Number.isFinite(detail?.right)) wheelAngles = detail;
    };
    window.addEventListener("pg-slam-wheels", wheelsListener);
    const stateListener = (event: Event) => {
      slamActive = Boolean((event as CustomEvent<{ active: boolean }>).detail?.active);
      if (!slamActive) { physicalPose = undefined; scanPose=undefined; sensorBeams = []; slamPose = undefined; }
    };
    const graphicsListener=(event:Event)=>{cinematicRef.current=Boolean((event as CustomEvent<{enabled:boolean}>).detail?.enabled);setCinematic(cinematicRef.current);};
    window.addEventListener("pg-cinematic-graphics",graphicsListener);
    const sceneListener = (event: Event) => {
      const sceneIndex = (event as CustomEvent<{ stage: number }>).detail?.stage;
      if (Number.isInteger(sceneIndex)) { introScene = sceneIndex; element.dataset.storyStage = String(sceneIndex); }
    };
    window.addEventListener("pg-slam-pose", poseListener);
    window.addEventListener("pg-slam-state", stateListener);
    window.addEventListener("pg-intro-stage", sceneListener);
    const onPointerMove = (event: PointerEvent) => {
      pointerX = (event.clientX / window.innerWidth) * 2 - 1;
      element.dataset.pointerX = pointerX.toFixed(3);
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    const chapterNodes = Array.from(document.querySelectorAll(".pg-narrative-hero,#thesis-heading,.clean-experience,.folio-contact-band"));
    let chapter = 0;
    const chapterObserver = new IntersectionObserver((entries) => {
      const current = entries.filter((entry) => entry.isIntersecting).sort((left, right) => right.intersectionRatio - left.intersectionRatio)[0];
      if (current) chapter = Math.max(0, chapterNodes.indexOf(current.target as Element));
    }, { threshold: [0.25, 0.5, 0.75] });
    chapterNodes.forEach((node) => chapterObserver.observe(node));
    const cameraGoal = new THREE.Vector3(0, 3.8, 11);
    const gimbalOffset=new THREE.Vector3(),gimbalLook=new THREE.Vector3();
    const gimbalHeading=new THREE.Quaternion();let onboardActive=false;
    const campusOverview=new THREE.Vector3();
    const campusFramingBounds=new THREE.Box3();
    const projectedCorner=new THREE.Vector3();
    const humanoidHitBounds=new THREE.Box3();
    let lastHumanoidHitUpdate=-Infinity;
    let campusOverviewRadius=0;
    const outwardCamera=new THREE.Vector3();
    const cinematicTarget=new THREE.Vector3(0,1.3,0);
    const cinematicLook=new THREE.Vector3();
    let slamCameraMode = document.querySelector(".pg-camera-panel button[aria-pressed=true]")?.textContent?.trim().toLowerCase() || "orbit";
    let orbitAngle = 0.7;
    let orbitPitch = 0.65;
    const cameraModeListener = (event:Event) => {
      const mode=(event as CustomEvent<{mode:string}>).detail?.mode;
      if(["orbit","follow","top","front","left","right","rear"].includes(mode))slamCameraMode=mode;
    };
    const cameraRotateListener=(event:Event)=>{
      const detail=(event as CustomEvent<{dx:number;dy:number}>).detail;
      if(!detail || !Number.isFinite(detail.dx) || !Number.isFinite(detail.dy))return;
      slamCameraMode="free";
      orbitAngle+=detail.dx*0.012;
      orbitPitch=THREE.MathUtils.clamp(orbitPitch+detail.dy*0.008,0.28,1.35);
    };
    window.addEventListener("pg-slam-camera",cameraModeListener);
    window.addEventListener("pg-slam-camera-rotate",cameraRotateListener);
    const robotTarget = new THREE.Vector3();
    const robotEuler = new THREE.Euler(0, 0, 0);
    const robotQuaternion = new THREE.Quaternion();

    const campusEvidence=createCampusEvidence();
    let registeredAerialMap:RegisteredAerialMap|undefined;
    let aerialExploration:ObservedAerialExploration|undefined,explorationDecision:ExplorationDecision|undefined,explorationTarget:THREE.Vector3|undefined;
    let explorationLastPlan=-Infinity,explorationLastCheck=-Infinity,explorationSafe=true,explorationHoldSince:number|undefined,explorationHoldPose:{x:number;y:number;z:number}|undefined;
    let landingSurvey:LandingSurvey|undefined,landingCommitted=false,lastLandingAssessmentScan=-Infinity;
    let selectedLanding:{x:number;z:number}|undefined;
    let lastLandingRange=-Infinity,landingContactVerified=false;
    const landingRecovery=createLandingRecovery();
    const landingRangeNoise=createRangeNoise(2031,.02),landingRayOrigin=new THREE.Vector3(),landingRayEstimate=new THREE.Vector3(),landingRayDirection=new THREE.Vector3(),landingPlanePoint=new THREE.Vector3();
    const landingRayHits:THREE.Intersection[]=[];
    const retainedLocalPrior=new Float32Array(NX*NY);let retainedLocalCells=0;
    const voxelMap=createAerialVoxelMap(32000,.3);
    exportMap.current=()=>{
      if(!voxelMap.count){if(mappingStatus.current)mappingStatus.current.textContent="No observed returns yet";return;}
      const bytes=exportObservedVoxels(voxelMap),url=URL.createObjectURL(new Blob([Uint8Array.from(bytes)],{type:"application/octet-stream"}));
      const a=document.createElement("a");a.href=url;a.download="simulated-campus-observations.ply";a.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);
    };
    const maxPoints=voxelMap.capacity;
    const scanChannels=4, beamsPerScan=96;
    let scanNumber=0, missedReturns=0;
    const estimatedTrack:{x:number;z:number}[]=[],truthTrack:{x:number;z:number}[]=[];
    let lastTrackTime=-Infinity;
    const scanRanges=new Float32Array(beamsPerScan);
    const measuredPoint=new THREE.Vector3(),localDirection=new THREE.Vector3();
    const rangeNoise=createRangeNoise(2026,.035);
    const pointPositions = voxelMap.positions;
    const pointColors = new Float32Array(maxPoints * 3);
    const pointColor = new THREE.Color();
    const pointGeometry = new THREE.BufferGeometry();
    pointGeometry.setAttribute("position", new THREE.BufferAttribute(pointPositions, 3));
    pointGeometry.setAttribute("color",new THREE.BufferAttribute(pointColors,3));
    pointGeometry.setDrawRange(0, 0);
    const pointCloud = new THREE.Points(
      pointGeometry,
      new THREE.PointsMaterial({ color: 0xffffff, vertexColors:true, size: 0.11, transparent: true, opacity: 0.76, sizeAttenuation: true }),
    );
    pointCloud.frustumCulled = false;
    scene.add(pointCloud);
    const surfaceGeometry=new THREE.BufferGeometry();
    const surfaceIndices=new THREE.BufferAttribute(new Uint32Array(24000*3),1).setUsage(THREE.DynamicDrawUsage);
    surfaceGeometry.setIndex(surfaceIndices);surfaceGeometry.setDrawRange(0,0);
    surfaceGeometry.setAttribute("position",pointGeometry.getAttribute("position"));
    surfaceGeometry.setAttribute("color",pointGeometry.getAttribute("color"));
    const surfaceMesh=new THREE.Mesh(surfaceGeometry,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.50,side:THREE.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
    surfaceMesh.visible=false;surfaceMesh.frustumCulled=false;scene.add(surfaceMesh);
    let lastSurfaceScan=-Infinity,lastSurfaceEvictions=-1;
    // Opt-in reconstruction, deliberately detached from the physical scene.
    // It is attached only during the final display pass, never sensor capture.
    const semanticMap=new GeometricSurfaceMap();
    let semanticLastAttempt=-Infinity,semanticSnapshot=semanticMap.snapshot();
    const semanticPoints=new THREE.Points(new THREE.BufferGeometry(),new THREE.PointsMaterial({size:.24,vertexColors:true,depthWrite:false}));
    semanticPoints.name="Observed geometric surface labels (display only)";
    const reportSemantic=()=>{
      const snapshot=semanticMap.snapshot();
      element.dataset.semanticFrames=String(snapshot.frames);element.dataset.semanticCells=String(snapshot.cells.length);element.dataset.semanticUnknown=String(snapshot.counts[0]);
      if(semanticStatus.current)semanticStatus.current.textContent=`${snapshot.frames} frames · ${snapshot.cells.length} observed cells · ${snapshot.counts[0]} unknown / ambiguous · ${snapshot.capacityDrops} capacity drops. Refresh to see current labels.`;
    };
    semanticActions.current={
      refresh:()=>{
        semanticSnapshot=semanticMap.snapshot();
        const pos:number[]=[],colors:number[]=[];
        for(const p of semanticSnapshot.cells){pos.push(p.x,p.y,p.z);const rgb=surfaceColors[p.label],c=new THREE.Color().setRGB(rgb[0]/255,rgb[1]/255,rgb[2]/255,THREE.SRGBColorSpace);colors.push(c.r,c.g,c.b);}
        const geometry=new THREE.BufferGeometry();geometry.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));geometry.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));if(pos.length)geometry.computeBoundingSphere();
        semanticPoints.geometry.dispose();semanticPoints.geometry=geometry;
        if(semanticStatus.current)semanticStatus.current.textContent=surfaceLabels.map((label,i)=>label+": "+semanticSnapshot.counts[i]).join(" · ");
      },
      download:()=>{
        if(!semanticSnapshot.cells.length){if(semanticStatus.current)semanticStatus.current.textContent="Refresh a nonempty observed label snapshot first";return;}
        const url=URL.createObjectURL(new Blob([JSON.stringify(semanticSnapshot)],{type:"application/json"})),a=document.createElement("a");
        a.href=url;a.download="observed-geometric-surface-labels.json";a.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);
      },
      clear:()=>{semanticMap.clear();semanticSnapshot=semanticMap.snapshot();semanticLastAttempt=-Infinity;semanticPoints.geometry.dispose();semanticPoints.geometry=new THREE.BufferGeometry();reportSemantic();}
    };
    const tsdf=new DownwardTsdf();
    let tsdfFocus:{x:number;y:number;z:number}|undefined,tsdfFocusTime=0;
    let tsdfLastAttempt=-Infinity,tsdfSnapshot:Float32Array=new Float32Array(0);
    const tsdfMesh=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial({color:0x55c9bd,side:THREE.DoubleSide,transparent:true,opacity:.75,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
    tsdfMesh.name="Observed TSDF display-only surface";
    const reportTsdf=()=>{
      const q=tsdf.summary();
      element.dataset.tsdfFrames=String(q.frames);element.dataset.tsdfVoxels=String(q.voxels);element.dataset.tsdfRejectedFrames=String(q.rejectedFrames);element.dataset.tsdfCapacityDrops=String(q.capacityDrops);element.dataset.tsdfCandidateLimitFrames=String(q.candidateLimitFrames);
      if(tsdfStatus.current)tsdfStatus.current.textContent=`${q.frames} integrated frames · ${q.voxels.toLocaleString("en-US")} samples · ${tsdfSnapshot.length/9} snapshot triangles · ${q.capacityDrops} capacity drops`;
    };
    tsdfActions.current={
      refresh:()=>{
        const result=tsdf.mesh();
        tsdfSnapshot=result.positions;
        const geometry=new THREE.BufferGeometry();geometry.setAttribute("position",new THREE.BufferAttribute(result.positions,3));if(result.triangles){geometry.computeVertexNormals();geometry.computeBoundingSphere();}
        tsdfMesh.geometry.dispose();tsdfMesh.geometry=geometry;
        element.dataset.tsdfTriangles=String(result.triangles);element.dataset.tsdfMeshTruncated=String(result.truncated);
        reportTsdf();
        if(!result.triangles&&tsdfStatus.current)tsdfStatus.current.textContent+=" · Need overlapping observed depth with full cube support";
      },
      download:()=>{
        if(!tsdfSnapshot.length){if(tsdfStatus.current)tsdfStatus.current.textContent="Build a supported TSDF surface first";return;}
        const url=URL.createObjectURL(new Blob([tsdfObj(tsdfSnapshot)],{type:"text/plain"})),a=document.createElement("a");
        a.href=url;a.download="simulated-campus-tsdf.obj";a.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);
      },
      reset:()=>{
        tsdf.clear();tsdfFocus=undefined;tsdfLastAttempt=-Infinity;tsdfSnapshot=new Float32Array(0);
        tsdfMesh.geometry.dispose();tsdfMesh.geometry=new THREE.BufferGeometry();
        element.dataset.tsdfTriangles="0";element.dataset.tsdfMeshTruncated="false";reportTsdf();
      }
    };
    reportTsdf();
    // Downward gimbal camera: simulated optics, north-aligned and stabilized.
    // An actual rendered image is the only input to feature correspondence.
    const flowWidth=128,flowHeight=96;
    const flowCamera=new THREE.PerspectiveCamera(DOWNWARD_SENSOR_VERTICAL_FOV_DEG,flowWidth/flowHeight,.12,80);
    const flowFocal=focalPixelsFromVerticalFov(flowHeight,flowCamera.fov);
    const forwardCamera=new THREE.PerspectiveCamera(68,flowWidth/flowHeight,.12,80),forwardOffset=new THREE.Vector3();
    let lastForwardFrame=-Infinity,forwardFailed=false,previewReadPending=false;
    const captureGeneration=new SensorCaptureGeneration();
    flowCamera.up.set(0,0,-1);
    const flowTarget=new THREE.WebGLRenderTarget(flowWidth,flowHeight,{depthBuffer:true});
    const flowDepthTarget=new THREE.WebGLRenderTarget(flowWidth,flowHeight,{depthBuffer:true});
    const forwardReadTarget=new THREE.WebGLRenderTarget(flowWidth,flowHeight,{depthBuffer:true});
    const flowPixels=new Uint8Array(flowWidth*flowHeight*4),forwardReadPixels=new Uint8Array(flowPixels.length);
    const depthMaterial=createLinearDepthMaterial(),depthPacked=new Uint8Array(flowPixels.length),depthPixels=new Float32Array(flowWidth*flowHeight);
    let lastDepthFrame=-Infinity,depthFailed=false;
    // A sensor-visible synthetic avatar with a high-contrast chest fiducial.
    // The target position belongs to the scene simulator, never the RGB-D detector.
    const visitorAvatar=new THREE.Group();visitorAvatar.visible=false;visitorAvatar.name="Synthetic visitor RGB-D target";
    const visitorClothing=new THREE.MeshStandardMaterial({color:0x344c61,roughness:.9});
    const visitorSkin=new THREE.MeshStandardMaterial({color:0xb39176,roughness:.85});
    const visitorMarker=new THREE.MeshBasicMaterial({color:0xff00ff,toneMapped:false});
    const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.22,.39,4,8),visitorClothing);torso.position.y=1.25;visitorAvatar.add(torso);
    const headMesh=new THREE.Mesh(new THREE.SphereGeometry(.12,12,8),visitorSkin);headMesh.position.y=1.72;visitorAvatar.add(headMesh);
    for(const side of [-1,1]){const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.085,.61,4,8),visitorClothing);leg.position.set(side*.105,.43,0);visitorAvatar.add(leg);const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.065,.42,4,8),visitorClothing);arm.position.set(side*.28,1.18,0);visitorAvatar.add(arm);}
    const marker=new THREE.Mesh(new THREE.BoxGeometry(.23,.23,.035),visitorMarker);marker.position.set(0,1.42,.235);visitorAvatar.add(marker);scene.add(visitorAvatar);
    // Reuse the optical target after flight; no second WebGL context.
    const headCamera=new THREE.PerspectiveCamera(65,flowWidth/flowHeight,.04,30);
    const headRaycaster=new THREE.Raycaster();headRaycaster.far=8;
    const headRanges=new Float32Array(24),headHits:THREE.Intersection[]=[],headDirection=new THREE.Vector3();
    let lastHeadFrame=-Infinity,headSensorFailed=false;
    type VisionFrame={frame:GrayFrame;time:number;height:number;pose:{x:number;y:number;z:number};evaluationTruth:{x:number;y:number;z:number};depth?:Float32Array;depthAnchor?:boolean};
    let previousFlow:VisionFrame|undefined,lastFlowTime=-Infinity,flowFailed=false,flowTracks=0;
    let visionWorker:Worker|undefined,visionUnavailable=false,visionSequence=0,visionLastTime=-Infinity,visionAccepted=false,visionBusy=false,visionPairs=0,visionMatchedPairs=0,rgbdTranslationPairs=0,rgbdVelocityUpdates=0;
    let visionPending:{id:number;frame:GrayFrame;rgb:Uint8Array;time:number;height:number;elapsed:number;expected:{x:number;z:number};evaluationTruthVelocity:{x:number;z:number};pairedDepth:boolean}|undefined;
    let lastDownwardRgb:Uint8Array|undefined,lastDownwardTime=-Infinity;
    const showRawVision=()=>{
      const ctx=flowEvidenceCanvas.current?.getContext("2d");
      if(ctx&&lastDownwardRgb){copySensorImage(ctx,lastDownwardRgb,flowWidth,flowHeight);ctx.canvas.dataset.captureTime=lastDownwardTime.toFixed(3);ctx.canvas.dataset.trackCount="0";}
    };
    const publishDownwardRgb=(pixels:Uint8Array,time:number,trackingEligible:boolean)=>{
      lastDownwardRgb=pixels.slice();lastDownwardTime=time;
      element.dataset.downwardRgbSeconds=String(time);
      const ctx=sensorCamera.current?.getContext("2d");
      if(ctx){copySensorImage(ctx,pixels,flowWidth,flowHeight);ctx.canvas.dataset.captureTime=time.toFixed(3);}
      if(sensorState.current)sensorState.current.textContent=`Downward RGB · t=${time.toFixed(1)} s${trackingEligible?"":" · near ground"}`;
      if(visionLastTime===-Infinity){showRawVision();if(flowEvidenceLabel.current)flowEvidenceLabel.current.textContent=!trackingEligible?"Live RGB · tracking requires altitude":visionUnavailable?"Live RGB · tracking unavailable":"Live RGB · awaiting consistent tracks";}
    };
    const clearVision=()=>{visionSequence++;previousFlow=undefined;visionPending=undefined;visionBusy=false;flowTracks=0;visionLastTime=-Infinity;visionAccepted=false;showRawVision();if(flowEvidenceLabel.current)flowEvidenceLabel.current.textContent=lastDownwardRgb?(visionUnavailable?"Last RGB · tracking unavailable":"Last RGB · no active tracks"):"Awaiting first camera frame";};
    const drawVision=(frame:GrayFrame,rgb:Uint8Array,time:number,flow:FlowResult|undefined)=>{
      const ctx=flowEvidenceCanvas.current?.getContext("2d");if(!ctx)return;
      copySensorImage(ctx,rgb,frame.width,frame.height);
      ctx.canvas.dataset.captureTime=time.toFixed(3);ctx.canvas.dataset.trackCount=String(flow?.tracks??0);
      ctx.strokeStyle="#62ffe0";ctx.fillStyle="#62ffe0";ctx.lineWidth=1;
      for(const f of flow?.features??[]){const x=f.x+f.dx+.5,y=frame.height-f.y-f.dy-.5;ctx.beginPath();ctx.moveTo(f.x+.5,frame.height-f.y-.5);ctx.lineTo(x,y);ctx.stroke();ctx.fillRect(x-1,y-1,2,2);}
    };

    const raycaster = new THREE.Raycaster();
    raycaster.far = AERIAL_SENSOR_RANGE;
    const scanHits:THREE.Intersection[]=[];
    const droneBounds = new THREE.Box3();
    const cameraProbe = new THREE.Sphere(new THREE.Vector3(), 0.18);
    const previousCamera = new THREE.Vector3();
    const previousRenderedOrientation=new THREE.Quaternion();
    const previousFlightPosition=new THREE.Vector3(), flightDelta=new THREE.Vector3();
    const flightSubject=new THREE.Vector3(), flightSightSample=new THREE.Vector3();
    let renderedFlightPose=false;
    const cameraSample = new THREE.Vector3();
    const cameraCandidate = new THREE.Vector3();
    const finalCameraCandidate=new THREE.Vector3(),finalCameraSample=new THREE.Vector3();
    let cameraInitialized = false;
    let cameraGeometryReady=false;
    const safeCameraEye=new THREE.Vector3();
    const slamViewEye=new THREE.Vector3(),slamViewTarget=new THREE.Vector3(),slamViewSample=new THREE.Vector3();
    let wasSlamView=false;
    // Track committed subjects, not requested stages. A slow asset must not
    // trigger the next shot before its actual first display frame.
    let lastPresentedSubject="";
    const cameraRecoveryEye=new THREE.Vector3();
    const cameraClear = (point: THREE.Vector3) => { cameraProbe.center.copy(point); return !obstacles.some(obstacle => cameraIntersectsObstacle(cameraProbe,obstacle)); };
    const liftCameraUntilClear=(point:THREE.Vector3,roofMargin=3)=>{
      if(cameraClear(point))return true;
      const originalY=point.y;
      const minimumY=Math.max(originalY,mappedReady?campusFramingBounds.max.y+roofMargin:originalY+2);
      const clearY=findClearCameraAltitude(minimumY,minimumY+48,(height)=>{point.y=height;return cameraClear(point);});
      if(clearY===null){point.y=originalY;return false;}
      point.y=clearY;
      return true;
    };
    let collisionFrames = 0;
    const origin = new THREE.Vector3();
    const direction = new THREE.Vector3();
    // The analytical ground plane below is the explicit fallback surface.
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    let pointCount = 0;
    let architectureHits = 0;
    let lastScan = 0,lastRangeReturn=-Infinity;
    const hitPoint = new THREE.Vector3();
    
    const rayData = new Float32Array(beamsPerScan * 6);
    const rayGeometry = new THREE.BufferGeometry();
    rayGeometry.setAttribute("position", new THREE.BufferAttribute(rayData, 3));
    const beams = new THREE.LineSegments(
      rayGeometry,
      new THREE.LineBasicMaterial({ color: 0x55ffec, transparent: true, opacity: 0.1 }),
    );
    beams.frustumCulled = false;
    scene.add(beams);

    let effectsModule:typeof import("@/lib/cinematicRender")|undefined;
    let effectsLoading=false;
    let cinematicRenderer:CinematicRenderer|undefined,cinematicFailed=false;
    let storyViewportKey="",lastViewportSync=-Infinity;
    let lastRasterWidth=0,lastRasterHeight=0,lastRasterRatio=0,rasterResizes=0;
    const resize = () => {
      const width = element.clientWidth;
      const height = element.clientHeight;
      if (!width || !height) return;
      const autoBudget=firstVisit&&introMode.current&&!pilotRef.current&&!cooperativeRef.current;
      const ratio=autoBudget?automaticDisplayRatio(width,height,window.devicePixelRatio,displayTier,rasterCeiling,rasterBudget):sharpCampusPixelRatio(width,height,window.devicePixelRatio,rasterCeiling,rasterBudget);
      element.dataset.rasterPolicy=autoBudget?"first-visit-adaptive":"manual-research-clarity";
      element.dataset.displaySampling=ratio<1?"adaptive-subnative":"native-or-higher";
      const sameSize=width===lastRasterWidth&&height===lastRasterHeight;
      if(sameSize&&Math.abs(lastRasterRatio-ratio)<=.001)return;
      const ratioChanged=Math.abs(renderer.getPixelRatio()-ratio)>.001;
      if(ratioChanged)renderer.setPixelRatio(ratio);
      // setPixelRatio already updates the current drawing buffer dimensions.
      if(!sameSize)renderer.setSize(width,height,false);
      lastRasterWidth=width;lastRasterHeight=height;lastRasterRatio=ratio;
      element.dataset.rasterResizes=String(++rasterResizes);
      element.dataset.rasterRatio=ratio.toFixed(3);
      cinematicRenderer?.resize(width,height);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    const syncStoryViewport=(active:boolean,now:number)=>{
      if(active&&now-lastViewportSync<150&&storyViewportKey)return;
      lastViewportSync=now;
      const slot=active?document.querySelector<HTMLElement>(".pg-slam-view-window"):null;
      const rect=slot?.getBoundingClientRect();
      if(rect&&rect.width>40&&rect.height>40){
        const left=Math.round(rect.left),top=Math.round(rect.top),width=Math.round(rect.width),height=Math.round(rect.height);
        const key=[left,top,width,height].join(",");
        if(key!==storyViewportKey){
          storyViewportKey=key;
          Object.assign(element.style,{left:left+"px",top:top+"px",width:width+"px",height:height+"px",right:"auto",bottom:"auto"});
          resize();
        }
        element.dataset.slamViewport="separate";
      }else if(!active&&storyViewportKey){
        storyViewportKey="";
        for(const property of ["left","top","width","height","right","bottom"])element.style.removeProperty(property);
        delete element.dataset.slamViewport;resize();
      }
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(element);
    resize();

    let start = 0;
    let flightElapsed = 0;
    let dynamicsInitialized=false;
    let pilotYaw=0;
    let pilotOrbit=0;
    let lastHud=0;
    const pilotVelocity=new THREE.Vector3();
    const flightBody=createQuadrotorDynamicsState(),flightDiagnostics=createFlightDiagnostics();
    let activeScenario:AerialScenario={id:"nominal",startedAt:0};
    let lastGnssAvailable=true;
    const recordExperiment=(transition:string,evidence:StageEvidence["evidence"])=>window.dispatchEvent(new CustomEvent<StageEvidence>(MISSION_STAGE_EVENT,{detail:{robot:"uav",transition,simulationSeconds:flightBody.simulationTime,outcome:"observed",evidence}}));
    const scenario=()=>{if(activeScenario.id!==scenarioRef.current){activeScenario={id:scenarioRef.current,startedAt:flightBody.simulationTime};recordExperiment("test-scenario",{scenario:activeScenario.id});}return activeScenario;};
    const modeledWind=()=>scenarioWind(scenario(),flightBody.position,flightBody.simulationTime);
    let avoidanceUsed=false,avoidanceWasActive=false,avoidanceState="",avoidanceScan:AvoidanceScan|undefined;
    const occupancy=new AerialOccupancy(),occupancyGround=new THREE.Vector3();
    let esdfSnapshot:{field:ObservedDistanceField;source:"expiring-range-occupancy"|"tsdf-sign-diagnostic";time:number}|undefined;
    const paintEsdf=(field:ObservedDistanceField,source:"expiring-range-occupancy"|"tsdf-sign-diagnostic")=>{
      const canvas=esdfCanvas.current,ctx=canvas?.getContext("2d");if(!canvas||!ctx)return;
      const {x,y,z}=field.size,layer=Math.floor(y/2),cw=canvas.width/x,ch=canvas.height/z;
      ctx.clearRect(0,0,canvas.width,canvas.height);
      for(let k=0;k<z;k++)for(let i=0;i<x;i++){
        const at=(k*y+layer)*x+i,st=field.states[at],distance=field.signedM[at];
        const safe=source==="expiring-range-occupancy"?field.clearanceLowerM[at]:Math.abs(distance);
        ctx.fillStyle=st===0?"#35404a":st===2?"#cb7467":Number.isFinite(safe)?`hsl(${Math.min(170,35+safe*48)} 55% 52%)`:"#748e9c";
        ctx.fillRect(i*cw,k*ch,Math.ceil(cw),Math.ceil(ch));
      }
    };
    esdfActions.current={
      build:(choice)=>{
        const source=choice==="range"?"expiring-range-occupancy":"tsdf-sign-diagnostic";
        const center=choice==="range"?(aerialEstimate?occupancy.cell(aerialEstimate.position):undefined):tsdfFocus;
        if(!center){if(esdfStatus.current)esdfStatus.current.textContent="No estimated pose or supported depth yet";return;}
        const time=choice==="range"?flightBody.simulationTime:tsdfFocusTime;
        const resolution=choice==="range"?occupancy.resolution:tsdf.resolution;
        const start=performance.now(),size={x:25,y:17,z:25};
        const field=observedDistanceField({x:center.x-12,y:center.y-8,z:center.z-12},size,resolution,c=>{
          if(choice==="range"){const st=occupancy.state(c,time);return st==="free"?1:st==="occupied"?2:0;}
          const sample=tsdf.sample(c.x,c.y,c.z);return !sample||sample.frames<2?0:sample.value>=0?1:2;
        });
        esdfSnapshot={field,source,time};paintEsdf(field,source);
        element.dataset.esdfSource=source;element.dataset.esdfKnown=String(field.knownPositive+field.knownNegative);element.dataset.esdfUnknown=String(field.unknown);element.dataset.esdfSignedKnown=String(field.signedKnown);element.dataset.esdfCpuMs=(performance.now()-start).toFixed(2);
        if(esdfStatus.current)esdfStatus.current.textContent=`${source} · t=${time.toFixed(2)} s · ${field.signedKnown} signed distances · ${field.unknown} unknown cells · slice y=${((center.y+.5)*resolution).toFixed(2)} m. Snapshot only.`;
      },
      download:()=>{
        if(!esdfSnapshot){if(esdfStatus.current)esdfStatus.current.textContent="Build a distance snapshot first";return;}
        const {field,source,time}=esdfSnapshot,url=URL.createObjectURL(new Blob([JSON.stringify(distanceSnapshotJson(field,source,time))],{type:"application/json"})),a=document.createElement("a");
        a.href=url;a.download="observed-distance-snapshot.json";a.click();window.setTimeout(()=>URL.revokeObjectURL(url),1000);
      }
    };
    const objectTracker=new AerialObjectTracker(),trackingNoise=createRangeNoise(2031,.035);let tracks:AerialTrack[]=[],trackingWasEnabled=false,predictionState="";
    const clearTracking=()=>{objectTracker.clear();tracks=[];predictionState="";delete element.dataset.predictedConflict;delete element.dataset.dynamicTrackCount;delete element.dataset.dynamicTracks;delete element.dataset.predictionDecision;delete element.dataset.trackingReturnCount;delete element.dataset.trackingScanSeconds;};
    let voxelPlan:OccupancyPlan|undefined,voxelPlanTime=-Infinity,voxelWasEnabled=false,voxelPlanState="";
    let crossingMesh:THREE.Mesh|undefined,crossingBody:CampusObstacle|undefined,crossingStart=0,crossingHeading=0,crossingAnchor: {x:number;y:number;z:number}|undefined;
    const crossingBounds=new THREE.Box3(),crossingPrevious=new THREE.Box3(),crossingSize=new THREE.Vector3(1.3,1.5,1.3),crossingPosition=new THREE.Vector3();
    const avoidRay=new THREE.Raycaster(),avoidDirection=new THREE.Vector3(),avoidOrigin=new THREE.Vector3(),avoidHits:THREE.Intersection[]=[],avoidNoise=createRangeNoise(2049,.025);
    avoidRay.far=AVOIDANCE_RANGE_M;
    const removeCrossing=()=>{if(crossingMesh)crossingMesh.visible=false;if(crossingBody){const index=obstacles.indexOf(crossingBody);if(index>=0)obstacles.splice(index,1);}crossingBody=undefined;crossingAnchor=undefined;avoidanceScan=undefined;occupancy.clear();voxelPlan=undefined;voxelPlanTime=-Infinity;clearTracking();delete element.dataset.crossingObstaclePosition;delete element.dataset.voxelPlan;};
    const updateCrossing=(goal:THREE.Vector3)=>{
      const p=flightBody.position,t=flightBody.simulationTime;
      if(!crossingAnchor){
        const dx=goal.x-p.x,dz=goal.z-p.z,d=Math.hypot(dx,dz);if(d<5.5)return;
        const heading=Math.atan2(dx,dz),anchor={x:p.x+5*dx/d,y:p.y,z:p.z+5*dz/d};
        // World setup may inspect geometry; the controller below cannot.
        for(const offset of [-2.8,-1.4,0,1.4,2.8]){crossingPosition.set(anchor.x+Math.cos(heading)*offset,anchor.y,anchor.z-Math.sin(heading)*offset);crossingBounds.setFromCenterAndSize(crossingPosition,crossingSize).expandByScalar(.2);if(obstacles.some(o=>intersectsObstacle(crossingBounds,o)))return;}
        crossingAnchor=anchor;crossingHeading=heading;crossingStart=t;
        crossingMesh??=new THREE.Mesh(new THREE.BoxGeometry(1.3,1.5,1.3),new THREE.MeshStandardMaterial({color:0xd98632,roughness:.65}));
        crossingMesh.name="Experimental moving suspended obstacle";crossingMesh.visible=true;scene.add(crossingMesh);
        crossingBody={name:"experimental-crossing-obstacle",bounds:new THREE.Box3()};obstacles.push(crossingBody);
        recordExperiment("crossing-obstacle-start",{motion:"deterministic lateral crossing"});
      }
      if(!crossingMesh||!crossingBody||!crossingAnchor)return;
      const point=crossingObstacle(crossingAnchor,crossingHeading,t-crossingStart);
      crossingPrevious.setFromCenterAndSize(crossingMesh.position,crossingSize);
      crossingMesh.position.set(point.x,point.y,point.z);crossingMesh.updateWorldMatrix(true,false);
      crossingBody.bounds.setFromCenterAndSize(crossingMesh.position,crossingSize);
      if(t>crossingStart)crossingBody.bounds.union(crossingPrevious);
      element.dataset.crossingObstaclePosition=crossingMesh.position.toArray().map(v=>v.toFixed(2)).join(",");
    };
    let aerialSensors:AerialSensors|undefined,aerialEstimate:AerialEstimator|undefined,aerialHistory:AerialLagHistory|undefined,lastSensorTime=0;
    let visionLate=0,visionInnovationRejected=0,visionInvalid=0;
    let aerialBaseline:AerialEstimator|undefined;const aerialEvaluation=createAerialEvaluation();
    // One in-flight image pair at a time. No queue of stale frames, no scene
    // coordinates in the tracker, and no main-thread patch-search fallback.
    try{
      if(introMode.current){visionWorker=new Worker(new URL("../../lib/aerialVision.worker.ts",import.meta.url));
       visionWorker.onmessage=(event:MessageEvent<AerialVisionResponse>)=>{
        const result=event.data,pending=visionPending;
        if(!isCurrentVisionReply(pending,result.id)||disposed)return;
        visionBusy=false;visionPending=undefined;
        if(!result.failed){visionPairs++;if(result.flow)visionMatchedPairs++;element.dataset.visualPairsProcessed=String(visionPairs);element.dataset.visualMatchedPairs=String(visionMatchedPairs);}
        if(result.failed){visionUnavailable=true;visionWorker?.terminate();visionWorker=undefined;clearVision();return;}
        const age=flightBody.simulationTime-pending.time;if(!Number.isFinite(age)||age<0||landed||!aerialEstimate||!aerialHistory||document.hidden||referenceDialog.current?.open)return;
        if(age>1.2){if(result.flow){visionLate++;element.dataset.visualLate=String(visionLate);}return;}
        const flow=result.flow;flowTracks=flow?.tracks??0;visionLastTime=pending.time;visionAccepted=false;
        // A delayed velocity observation is not applied as if it were current.
        if(result.translation){rgbdTranslationPairs++;element.dataset.rgbdTranslationPairs=String(rgbdTranslationPairs);}
        if(flow){
         const translation=result.translation;
         const observation=translation?{x:translation.delta.x/pending.elapsed,z:translation.delta.z/pending.elapsed}:pending.pairedDepth?undefined:flowVelocity(flow,pending.height,flowFocal,pending.elapsed);
         const variance=translation?Math.max(.16,(translation.medianDepthM/flowFocal+translation.rmsResidualM)**2/pending.elapsed**2):Math.max(.16,(pending.height/(flowFocal*pending.elapsed))**2*(1+flow.spread**2));
         const outcome=observation?fuseAerialIntervalVelocity(aerialHistory,aerialEstimate,observation,variance,pending.time-pending.elapsed,pending.time):"invalid";
         element.dataset.visualLastObservation=JSON.stringify({time:pending.time,elapsed:pending.elapsed,tracks:flow.tracks,pairedDepth:pending.pairedDepth,metric:!!translation,dx:flow.dx,dy:flow.dy,observation:observation??null,estimatedIntervalVelocity:pending.expected,truthIntervalVelocityEvaluationOnly:pending.evaluationTruthVelocity,velocityErrorMps:observation?Math.hypot(observation.x-pending.evaluationTruthVelocity.x,observation.z-pending.evaluationTruthVelocity.z):null,variance,outcome});
         visionAccepted=outcome==="accepted";if(outcome==="outside-history")visionLate++;else if(outcome==="innovation-rejected")visionInnovationRejected++;else if(outcome==="invalid")visionInvalid++;
         element.dataset.visualLate=String(visionLate);element.dataset.visualInnovationRejected=String(visionInnovationRejected);element.dataset.visualInvalid=String(visionInvalid);
         if(visionAccepted&&translation){rgbdVelocityUpdates++;element.dataset.rgbdVelocityUpdates=String(rgbdVelocityUpdates);}
        }
        drawVision(pending.frame,pending.rgb,pending.time,flow);element.dataset.visualComputeMs=result.computeMs.toFixed(2);
        if(flowEvidenceLabel.current)flowEvidenceLabel.current.textContent=flow?`t=${pending.time.toFixed(1)} s · ${flow.tracks} tracks · ${result.translation?`RGB-D Δ ${Math.hypot(result.translation.delta.x,result.translation.delta.y,result.translation.delta.z).toFixed(2)} m`:`Δ ${flow.dx.toFixed(1)}, ${flow.dy.toFixed(1)} px`} · ${visionAccepted?"fused":"not fused"}`:`RGB at t=${pending.time.toFixed(1)} s · no consistent tracks`;
       };
       visionWorker.onerror=()=>{visionBusy=false;visionUnavailable=true;visionWorker?.terminate();visionWorker=undefined;clearVision();};
      }
    }catch{visionUnavailable=true;}
    const updateAerialLocalization=()=>{
      if(!aerialSensors||!aerialEstimate||!aerialHistory)return;
      const elapsed=flightBody.simulationTime-lastSensorTime;
      if(elapsed<1e-6)return;
      lastSensorTime=flightBody.simulationTime;
      const gnssAvailable=scenarioGnssAvailable(scenario(),flightBody.simulationTime);
      if(lastGnssAvailable!==gnssAvailable){lastGnssAvailable=gnssAvailable;recordExperiment(gnssAvailable?"gnss-restored":"gnss-outage",{scenario:activeScenario.id,gnssUpdates:aerialEstimate.gnssUpdates,horizontalUncertaintyM:2*Math.sqrt(Math.max(aerialEstimate.covariance[0][0],aerialEstimate.covariance[2][0]))});}
      const measurement=sampleAerialSensors(aerialSensors,flightBody,elapsed,gnssAvailable);
      advanceAerialLagHistory(aerialHistory,aerialEstimate,measurement,elapsed,lastSensorTime);
      if(aerialBaseline){advanceAerialEstimator(aerialBaseline,measurement,elapsed);recordAerialEvaluation(aerialEvaluation,aerialBaseline,aerialEstimate,flightBody,elapsed);}
    };
    const initializeDynamics=()=>{
      if(dynamicsInitialized)return;
      dynamicsInitialized=true;
      flightBody.position={x:drone.position.x,y:drone.position.y,z:drone.position.z};
      flightBody.yaw=drone.rotation.y;flightBody.pitch=drone.rotation.x;flightBody.roll=-drone.rotation.z;
      // Motors spool from rest while the aircraft is constrained by ground contact.
      flightBody.motor.angularVelocity=0;
      aerialSensors=createAerialSensors(flightBody);aerialEstimate=createAerialEstimator(flightBody);aerialBaseline=createAerialEstimator(flightBody);aerialHistory=createAerialLagHistory(aerialEstimate,flightBody.simulationTime);
      lastSensorTime=flightBody.simulationTime;
    };
    const stopDynamics=()=>{
      flightBody.position={x:drone.position.x,y:drone.position.y,z:drone.position.z};
      flightBody.velocity={x:0,y:0,z:0};flightBody.accelerationCommand={x:0,y:0,z:0};flightBody.velocityIntegral={x:0,y:0,z:0};
    };
    const pilotCandidate=new THREE.Vector3(),fallbackDroneSize=new THREE.Vector3(2,1,2);
    const pilotBounds=new THREE.Box3();
    const sweptDroneBounds=new THREE.Box3();
    const keyDown=(event:KeyboardEvent)=>{
      if(pauseDialog.current?.open||referenceDialog.current?.open||!introMode.current||!pilotRef.current||event.altKey||event.ctrlKey||event.metaKey)return;
      if(event.target instanceof HTMLElement&&event.target.closest("input,textarea,select,[contenteditable=true]"))return;
      const key=event.key.toLowerCase();
      if(event.defaultPrevented||(key===" "&&event.target instanceof HTMLElement&&event.target.closest("button,a[href],[role=button]")))return;
      if(["w","a","s","d","q","e","arrowup","arrowdown","arrowleft","arrowright"," "].includes(key)){event.preventDefault();flightKeys.current.add(key);}
    };
    const keyUp=(event:KeyboardEvent)=>flightKeys.current.delete(event.key.toLowerCase());
    const clearFlightKeys=()=>flightKeys.current.clear();
    window.addEventListener("keydown",keyDown);
    window.addEventListener("keyup",keyUp);
    window.addEventListener("blur",clearFlightKeys);
    const surveyVertices = [
      new THREE.Vector3(0, 0.18, 30),
      new THREE.Vector3(0, 12, 30),
      new THREE.Vector3(-15, 12, 24),
      new THREE.Vector3(-30, 12, 12),
      new THREE.Vector3(-29, 12, -16),
      new THREE.Vector3(-12, 12, -30),
      new THREE.Vector3(5, 12, -16),
      new THREE.Vector3(5, 12, 4),
      new THREE.Vector3(0, 12, 4),
      new THREE.Vector3(0, 4, 4),
    ];
    const surveyRoute=roundSurveyCorners(surveyVertices,6).map(p=>new THREE.Vector3(p.x,p.y,p.z));
    const renderPose=new RenderPoseInterpolator();
    const surveyVelocity = new THREE.Vector3();
    const smoothOutward = new THREE.Vector3();
    const nextDirection = new THREE.Vector3();
    const cameraHeading = new THREE.Vector3(0,0,1);
    let surveyProgress = 0;
    const guidance=createSurveyGuidance();
    let surveyIndex = 1;
    let surveyCruise=SURVEY_GENTLE_CRUISE;
    let surveyLength=0;
    let surveyBlocked = false;
    let surveyBlockedTime = 0;
    let lastMeaningfulProgress=0,lastProgressAt=0;
    let lastCaptionMeasure=-Infinity,captionTopFraction=1;
    const captionPanel=element.parentElement?.querySelector<HTMLElement>(".pg-campus-caption");
    let previouslyManual = false;
    let lastFlightFrame = 0;
    const surveyClock=new FixedSurveyClock(),manualClock=new FixedSurveyClock(),pacing=new SurveyPacing();
    let holdTarget:HoldTarget|undefined,manualLastFrame=0,manualBlockedTicks=0,manualGuidanceTicks=0;
    const holdEstimate=():HoldEstimate|undefined=>aerialEstimate?{position:aerialEstimate.position,velocity:aerialEstimate.velocity,yaw:aerialEstimate.attitude.yaw,uncertaintyM:2*Math.sqrt(Math.max(aerialEstimate.covariance[0][0],aerialEstimate.covariance[2][0]))}:undefined;
    let displayWasManual=pilotRef.current;
    let lastRenderFrame = 0;
    let slowFrames = 0;
    let reducedResolution = false;
    let essentialResolution=false;
    let localDetailLatched = false;
    let lastShadowUpdate=-Infinity;
    let lastMetricsUpdate=-Infinity;
    const frameHistory=new FrameIntervalWindow();
    const gpuContext=renderer.getContext();
    const displayGpu=typeof WebGL2RenderingContext!=="undefined"&&gpuContext instanceof WebGL2RenderingContext?new DisplayGpuTimer(gpuContext):undefined;
    const gpuBackpressure=typeof WebGL2RenderingContext!=="undefined"&&gpuContext instanceof WebGL2RenderingContext?new DisplayGpuBackpressure(gpuContext):undefined;
    let wasFlight = introMode.current;
    let ambientStart = 0;
    let frame = 0;
    let graphicsLost=false;
    let completed = false;
    let androidPortraitStart=-1,androidPortraitClock=0;
    let androidGreetingRendered=false,visitorTracker=new MarkerMotionTracker(),visitorOriginYaw=0;
    let androidApproachOrigin:THREE.Vector3|undefined,routeReportSent=false;
    let routeSamples=0,maxAnkleError=0,maxStanceError=0,maxSoleError=0,routeExecutionVerified=false;
    const sampledSteps=new Set<number>(),ankleWorld=new THREE.Vector3();
    let touchdownHold=0,settledLanding=false;
    let landed=false;
    let lastStoryChapter=-1;

    let lastHudUpdate=-Infinity,lastStoryScale=-1,lastMissionMap=-Infinity;
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let motionAllowed = !motionPreference.matches;
    const resume = () => {
      if(graphicsLost)return;
      if(document.hidden){captureGeneration.invalidate();clearVision();}
      surveyClock.reset();manualClock.reset();manualLastFrame=0;holdTarget=undefined;renderPose.reset();frameHistory.reset();
      if (document.visibilityState === "visible") { lastFlightFrame = 0; lastRenderFrame = 0; if (!frame) frame = requestAnimationFrame(draw); } else { cancelAnimationFrame(frame); frame = 0; lastFlightFrame = 0; lastRenderFrame = 0; }
    };
    const motionChange = () => {
      if(graphicsLost)return;
      motionAllowed = !motionPreference.matches;
      if (!motionAllowed) {
        captureGeneration.invalidate();clearVision();
        cancelAnimationFrame(frame);
        frame = 0;
        if (introMode.current && !completed) {
          completed = true;
          finish.current();
        } else {
          frame = requestAnimationFrame(draw);
        }
      } else if (document.visibilityState === "visible" && !frame) {
        lastRenderFrame = 0;
        lastFlightFrame = 0;
        frame = requestAnimationFrame(draw);
      }
    };
    motionPreference.addEventListener("change", motionChange);
    const dialog=referenceDialog.current;
    const invalidateDialogCapture=()=>{captureGeneration.invalidate();clearVision();};
    dialog?.addEventListener("close",invalidateDialogCapture);
    let asyncBatchesSubmitted=0,asyncBatchesPublished=0,asyncBatchesDiscarded=0;
    const queuePreviewRead=<T,>(read:Promise<T>,publish:(result:T)=>void,fail:()=>void,minAltitude=2.2)=>{
      previewReadPending=true;
      const generation=captureGeneration.capture();
      const active=()=>captureGeneration.isCurrent(generation)&&!disposed&&!graphicsLost&&!document.hidden&&!referenceDialog.current?.open&&motionAllowed&&introMode.current&&!landed&&Boolean(aerialEstimate&&aerialEstimate.position.y>minAltitude);
      const submittedAt=performance.now();asyncBatchesSubmitted++;element.dataset.asyncBatchesSubmitted=String(asyncBatchesSubmitted);
       let readSettledAt=submittedAt;
       // Measure the fence separately from CPU-side publication and reconstruction.
       const measuredRead=read.then(result=>{readSettledAt=performance.now();return result;},error=>{readSettledAt=performance.now();throw error;});
      void measuredRead.then(result=>{if(active()){publish(result);asyncBatchesPublished++;}else asyncBatchesDiscarded++;}).catch(()=>{if(active())fail();else asyncBatchesDiscarded++;})
        .finally(()=>{previewReadPending=false;if(!disposed){element.dataset.asyncBatchesPublished=String(asyncBatchesPublished);element.dataset.asyncBatchesDiscarded=String(asyncBatchesDiscarded);const finishedAt=performance.now();element.dataset.asyncBatchWallMs=(finishedAt-submittedAt).toFixed(2);element.dataset.asyncReadWaitMs=(readSettledAt-submittedAt).toFixed(2);element.dataset.asyncPublishWallMs=(finishedAt-readSettledAt).toFixed(2);
          if(cooperativeRef.current&&!graphicsLost&&!document.hidden&&motionAllowed&&!pause?.open&&!frame){
            frame=requestAnimationFrame(draw);
          }
        }});
    };
    // Every real depth channel uses identical capture-time registration.
    const publishDownwardDepth=(depth:Float32Array,pose:{x:number;y:number;z:number},capturedAt:number,pose2SigmaM:number)=>{
              const ctx=aerialDepth.current?.getContext("2d");if(ctx)drawDepthImage(ctx,depth,flowWidth,flowHeight,80);
              const observed=reconstructDownwardDepth(depth,flowWidth,flowHeight,flowCamera.fov,pose,p=>{
                aerialExploration?.observe(p,capturedAt);
                registeredAerialMap?.observe(p,capturedAt,pose2SigmaM,"rgbd");
                // Scientific fine-grid evidence must not depend on visual voxel
                // deduplication, capacity, or eviction. Match the LiDAR path.
                if(campusEvidence.localRegistration&&accumulateRegisteredGroundReturn(retainedLocalPrior,p.x,p.y,p.z,campusEvidence.localRegistration)){retainedLocalCells++;campusEvidence.depthPriorCells=(campusEvidence.depthPriorCells??0)+1;}
                const slot=insertVoxelReturn(voxelMap,p.x,p.y,p.z,{source:"rgbd",time:capturedAt,pose2SigmaM});if(slot<0)return;
                pointColor.setHSL(.55-.43*THREE.MathUtils.clamp(pointPositions[slot*3+1]/18,0,1),.65,.59);
                pointColors.set([pointColor.r,pointColor.g,pointColor.b],slot*3);
              },8);
              if(observed){campusEvidence.depthReconstructionReturns=(campusEvidence.depthReconstructionReturns??0)+observed;campusEvidence.depthReconstructionFrames=(campusEvidence.depthReconstructionFrames??0)+1;pointCount=voxelMap.count;pointGeometry.attributes.position.needsUpdate=true;pointGeometry.attributes.color.needsUpdate=true;pointGeometry.setDrawRange(0,pointCount);}
              // Sample only the captured image; no ground-truth surface normals.
              // Report edge-rejected local slope support independently of control.
              let supported=0,slopeSum=0,footprintSum=0;
              for(let y=8;y<flowHeight-1;y+=16)for(let x=8;x<flowWidth-1;x+=16){
                const result=downwardDepthNormal(depth,flowWidth,flowHeight,flowCamera.fov,x,y);
                const sampling=downwardDepthSampling(depth[y*flowWidth+x],flowHeight,flowCamera.fov,flowCamera.near,flowCamera.far);
                if(result&&sampling){supported++;slopeSum+=result.slopeDeg;footprintSum+=sampling.pixelFootprintM;}
              }
              if(semanticEnabledRef.current&&capturedAt-semanticLastAttempt>=.75){
                semanticLastAttempt=capturedAt;
                const f=flowHeight/(2*Math.tan(flowCamera.fov*Math.PI/360)),observations:SurfaceObservation[]=[];
                for(let y=2;y<flowHeight-2;y+=4)for(let x=2;x<flowWidth-2;x+=4){
                  const normal=downwardDepthNormal(depth,flowWidth,flowHeight,flowCamera.fov,x,y),d=depth[y*flowWidth+x];
                  if(normal&&d>=flowCamera.near&&d<=flowCamera.far)observations.push({x:pose.x+(x+.5-flowWidth/2)*d/f,y:pose.y-d,z:pose.z-(y+.5-flowHeight/2)*d/f,slopeDeg:normal.slopeDeg});
                }
                semanticMap.integrate(observations,capturedAt,pose2SigmaM);reportSemantic();
              }
              if(tsdfEnabledRef.current&&capturedAt-tsdfLastAttempt>=.75){
                tsdfLastAttempt=capturedAt;const started=performance.now();
                const updates=tsdf.integrate(depth,flowWidth,flowHeight,flowCamera.fov,pose,capturedAt,pose2SigmaM);
                const centerDepth=depth[Math.floor(flowHeight/2)*flowWidth+Math.floor(flowWidth/2)];
                if(updates&&Number.isFinite(centerDepth)&&centerDepth>=.12&&centerDepth<=80){tsdfFocus={x:Math.floor(pose.x/tsdf.resolution),y:Math.floor((pose.y-centerDepth)/tsdf.resolution),z:Math.floor(pose.z/tsdf.resolution)};tsdfFocusTime=capturedAt;}
                element.dataset.tsdfIntegrationCpuMs=(performance.now()-started).toFixed(2);reportTsdf();
              }
              element.dataset.mappingNormalSamples=String(supported);
              element.dataset.mappingMeanSlopeDeg=supported?(slopeSum/supported).toFixed(2):"unknown";
              element.dataset.mappingMeanPixelFootprintM=supported?(footprintSum/supported).toFixed(4):"unknown";
              element.dataset.depthReconstructionReturns=String(campusEvidence.depthReconstructionReturns??0);
              // RGB-D can add registered cells between LiDAR scans; publish the raw count at acquisition time.
              element.dataset.retainedLocalPriorCells=String(retainedLocalCells);
              const registration=campusEvidence.localRegistration;
              if(registration){
                landingSurvey??=new LandingSurvey(registration);
                if(Math.hypot(pose.x-registration.x,pose.z-registration.z)<12)landingSurvey.observeDownDepth(depth,flowWidth,flowHeight,flowCamera.fov,pose,capturedAt);
              }
    };
    // Rendering and acquisition have distinct shader keys (tone mapping,
    // target colour space and instancing). Compile without taking a sample.
    const preparePrograms=campusProgramQueue(renderer,[
      ()=>renderer.compile(scene,camera),
      ()=>{
        const previous=renderer.getRenderTarget();
        try{
          renderer.setRenderTarget(flowTarget);
          renderer.compile(scene,flowCamera);
          const proxy=new THREE.Group();
          const geometry=new THREE.BufferGeometry();
          const plain=new THREE.InstancedMesh(geometry,depthMaterial,1);
          // Three keys the depth override on instanceColor even though the
          // range shader only consumes position. The campus uses both variants.
          const tinted=new THREE.InstancedMesh(geometry,depthMaterial,1);
          tinted.setColorAt(0,new THREE.Color(0xffffff));
          proxy.add(new THREE.Mesh(geometry,depthMaterial),plain,tinted);
          try{renderer.compile(proxy,flowCamera,scene);}
          finally{plain.dispose();tinted.dispose();geometry.dispose();}
        }finally{renderer.setRenderTarget(previous);}
      },
      ()=>{
        const shadows=renderer.shadowMap.enabled;
        try{
          renderer.shadowMap.enabled=false;
          economicalMaterials.render(scene,()=>renderer.compile(scene,camera));
        }finally{renderer.shadowMap.enabled=shadows;}
      }
    ]);
    let startupWaitFrames=0,firstRealFrame=false,preparationStarted:number|undefined;
    const pause=pauseDialog.current;
    const pauseFlight=(event:Event)=>{
      if(!pause||pause.open||dialog?.open||!introMode.current||disposed||graphicsLost)return;
      const summary=(event as CustomEvent<string>).detail;
      if(pauseSummary.current)pauseSummary.current.textContent=summary||"Your flight is paused. Resume from this position or return to the portfolio.";
      pause.showModal();
      cancelAnimationFrame(frame);frame=0;
      clearFlightKeys();audioRef.current?.mute();captureGeneration.invalidate();clearVision();
      element.dataset.flightPaused="true";
    };
    const resumeFlight=()=>{
      if(disposed)return;
      element.dataset.flightPaused="false";
      resume();
    };
    element.addEventListener("pg-pause-flight",pauseFlight);
    pause?.addEventListener("close",resumeFlight);
    // Independent range acquisition uses its own raycaster and a single
    // simulated-time cadence, including on-demand pre-gate refresh.
    const landingRaycaster=new THREE.Raycaster();landingRaycaster.far=8;
    const acquireLandingFootprint=(reason:"periodic"|"pre-gate")=>{
      if(!introMode.current||!cooperativeRef.current||!landingCommitted||!selectedLanding||!landingSurvey||!aerialEstimate||landed||!motionAllowed||!landingScanDue(flightBody.simulationTime,lastLandingRange,reason))return false;
        lastLandingRange=flightBody.simulationTime;
        scene.updateMatrixWorld(true);
        const uncertainty=2*Math.sqrt(Math.max(aerialEstimate.covariance[0][0],aerialEstimate.covariance[2][0]));
        const targets=landingSurvey.footprintCenters(selectedLanding,uncertainty);
        const visibleSurfaces=surfaces.filter(surface=>{for(let node:THREE.Object3D|null=surface;node;node=node.parent)if(!node.visible)return false;return true;});
        const query=createSensorRayQuery(visibleSurfaces);
        landingRayOrigin.copy(drone.position);landingRayOrigin.y+=.24;
        landingRayEstimate.set(aerialEstimate.position.x,aerialEstimate.position.y+.24,aerialEstimate.position.z);
        const scan=scanLandingFootprint(targets,target=>{
         landingRayDirection.set(target.x-landingRayEstimate.x,-landingRayEstimate.y,target.z-landingRayEstimate.z).normalize();
         landingRaycaster.set(landingRayOrigin,landingRayDirection);landingRayHits.length=0;
         const mesh=query.intersect(landingRaycaster,landingRayHits)[0],plane=landingRaycaster.ray.intersectPlane(groundPlane,landingPlanePoint);
         const groundDistance=plane?landingRayOrigin.distanceTo(plane):Infinity,range=Math.min(mesh?.distance??Infinity,groundDistance);
         if(!Number.isFinite(range)||range<.12||range>8)return;
         const measured=range+landingRangeNoise();if(measured<.12||measured>8)return;
         return {x:landingRayEstimate.x+landingRayDirection.x*measured,y:landingRayEstimate.y+landingRayDirection.y*measured,z:landingRayEstimate.z+landingRayDirection.z*measured};
        });
        landingSurvey.observeRangeFrame(scan.returns,lastLandingRange);
        element.dataset.landingRangeReturns=String(scan.returns.length);
        element.dataset.landingFootprintScan=JSON.stringify({attempts:scan.attempts,correctionAttempts:scan.correctionAttempts,requestedCenters:scan.requestedCenters,coveredCenters:scan.coveredCenters,...landingSurvey.footprintFreshness(selectedLanding,uncertainty,lastLandingRange),estimatedOrigin:{x:landingRayEstimate.x,y:landingRayEstimate.y,z:landingRayEstimate.z},scanTime:lastLandingRange});
        element.dataset.landingTarget=JSON.stringify(selectedLanding);
        element.dataset.landingUncertaintyM=String(uncertainty);
        element.dataset.landingClearance=campusEvidence.landing?.status??"unknown";
        element.dataset.landingScanTrigger=reason;
        return true;
    };
    const draw = (now: number) => {
      frame = 0;
      if(graphicsLost||disposed||pause?.open)return;
      if((!introMode.current||!avoidanceRef.current||pilotRef.current||cooperativeRef.current)&&crossingBody)removeCrossing();
      if(surfaceFailed){unavailableCallback.current?.();if(introMode.current&&!completed){completed=true;finish.current();}return;}
      if(!surfaceReady){if(!document.hidden)frame=requestAnimationFrame(draw);return;}
      // Do not advance a cooperative planner against a pending camera frame.
      // The completion handler schedules the next draw, including on failure.
      if(cooperativeRef.current&&previewReadPending)return;
      const limitGpuQueue=firstVisit&&introMode.current&&essentialResolution&&!pilotRef.current&&!cooperativeRef.current&&motionAllowed;
      if(limitGpuQueue&&gpuBackpressure&&!gpuBackpressure.ready(now)){
        element.dataset.gpuQueueStatus=gpuBackpressure.status;element.dataset.gpuQueueSkipped=String(gpuBackpressure.skipped);
        if(!document.hidden)frame=requestAnimationFrame(draw);
        return;
      }
      if(!limitGpuQueue)gpuBackpressure?.clear();
      if(!introMode.current||landed||referenceDialog.current?.open||!motionAllowed){captureGeneration.invalidate();}
      if (!ambientStart) ambientStart = now;
      // The flight has always required the selected footprint and terrain
      // before initialization. Do not compile/upload/draw a second temporary
      // campus while those actual requests are pending. The existing caption
      // and skip action remain accessible; no sensor or physics frame is
      // recorded until rendering begins. No arbitrary startup grace added.
      if(introMode.current&&!start&&awaitingCampusAssets(now-ambientStart,element.dataset.campusGeometry,element.dataset.terrainGeometry,element.dataset.environmentReady)){
        element.dataset.startupState="awaiting-campus-assets";startupWaitFrames++;
        if(liveMissionPhase.current&&liveMissionPhase.current.textContent!=="Preparing mapped campus assets")liveMissionPhase.current.textContent="Preparing mapped campus assets";
        if(document.visibilityState==="visible")frame=requestAnimationFrame(draw);
        return;
      }
      if(!firstRealFrame&&introMode.current&&motionAllowed){
        try{
          preparationStarted??=performance.now();
          if(!preparePrograms(now)){
            element.dataset.startupState="preparing-camera-programs";
            if(liveMissionPhase.current)liveMissionPhase.current.textContent="Preparing flight and camera rendering";
            if(!document.hidden)frame=requestAnimationFrame(draw);
            return;
          }
          const preparationMs=performance.now()-preparationStarted;
          element.dataset.programPreparationMs=preparationMs.toFixed(1);
          // Allocate before submitting display work. Reallocating a busy
          // default framebuffer can synchronize the whole graphics queue.
          if(preparationMs>600){
            displayTier="essential";
            reducedResolution=true;
            essentialResolution=true;
            renderer.shadowMap.enabled=false;
            element.dataset.renderQuality="adaptive-essential";
            resize();
          }
        }catch{element.dataset.programPreparation="native-fallback";}
      }
      if(!firstRealFrame){firstRealFrame=true;element.dataset.startupState="rendering";element.dataset.startupWaitFrames=String(startupWaitFrames);element.dataset.startupAssetReadyMs=(now-ambientStart).toFixed(2);}
      const landedBeforeFrame=landed;
       const flightTimeBeforeFrame=flightBody.simulationTime;
      const frameCpuStart=performance.now();let aerialSensorCpuMs=0,headSensorCpuMs=0,lidarCpuMs=0,lidarCandidates=0,lidarPotential=0,lidarBoundsTests=0,aerialRenderCalls=0,aerialRenderTriangles=0;
      const countSensorDraw=()=>{aerialRenderCalls+=renderer.info.render.calls;aerialRenderTriangles+=renderer.info.render.triangles;};
       const frameMs = lastRenderFrame ? Math.max(0, now - lastRenderFrame) : 16.7;
      lastRenderFrame = now;
      // Cap catch-up to keep a single render frame from jumping across the campus.
      // The survey collision check below covers the full swept drone bounds.
      const dt = Math.min(0.20, frameMs / 1000);
      // Automatic survey uses elapsed time with bounded 60 Hz substeps.
      // Manual flight also uses fixed 60 Hz guidance and the same 120 Hz physics.
      let surveySteps=0;
      const cameraDt=Math.min(.20,frameMs/1000);
      if (previewFrameUnderPressure(frameMs,false)) slowFrames += 1; else slowFrames = Math.max(0, slowFrames - 1);
      if(displayWasManual!==pilotRef.current){displayWasManual=pilotRef.current;resize();}
      const nextTier=nextDisplayTier(displayTier,firstVisit&&introMode.current&&!pilotRef.current&&!cooperativeRef.current,slowFrames,frameMs);
      if(nextTier!==displayTier){
        displayTier=nextTier;
        reducedResolution=nextTier!=="normal";
        essentialResolution=nextTier==="essential";
        if(essentialResolution)renderer.shadowMap.enabled=false;
        else renderer.shadowMap.needsUpdate=true;
        rasterCeiling=Math.min(rasterCeiling,1.5);
        // Keep raster, lighting and load-guard telemetry in the same tier.
        // The sensor cameras retain their original target and materials.
        resize();
        element.dataset.renderQuality=essentialResolution?"adaptive-essential":"adaptive-low";
      }
      frameHistory.observe(now,motionAllowed&&!referenceDialog.current?.open&&document.visibilityState==="visible");
      if (wasFlight && !introMode.current) { pilotVelocity.set(0,0,0);resize(); }
      wasFlight = introMode.current;
      let progress = 0;
      if (introMode.current) {
        drone.visible = modelReady && !!start;
        element.dataset.droneReady=String(drone.visible);
        robot.visible = false;
        if (humanoid) humanoid.root.visible = false;
        pointCloud.visible = true;
        beams.visible = true;
        // Commit the mapped launch position before exposing the first flight frame.
        // If the mapping request times out, freeze the fallback geometry for this run.
        const photoFinished=true;
        if (!start && photoFinished && modelReady && (element.dataset.campusGeometry!=="loading" || now-ambientStart>20000) && (element.dataset.environmentReady !== "loading" || now - ambientStart > 4000) && (element.dataset.terrainGeometry!=="loading"||now-ambientStart>20000)) {
          if(element.dataset.campusGeometry==="loading"){element.dataset.campusGeometry="illustrative-fallback";element.dataset.campusGeometryError="Footprint request timed out before takeoff";}
          if(element.dataset.terrainGeometry==="loading")element.dataset.terrainGeometry="unavailable";
          if(cooperativeRef.current&&!aerialExploration){element.dataset.aerialExplorationState="hold";element.dataset.aerialExplorationReason="unregistered-launch";pilotRef.current=true;setPilot(true);setRecoveryNotice("No registered launch area. Automatic exploration is not authorized.");}
          surveyLength=surveyLapLength(surveyRoute);surveyCruise=cooperativeRef.current?2:Math.min(SURVEY_GENTLE_CRUISE,timedSurveyCruise(surveyLength));
          element.dataset.surveyLengthM=surveyLength.toFixed(2);element.dataset.surveyTargetSeconds=String(Math.max(SURVEY_TARGET_SECONDS,Math.ceil(surveyLength/(surveyCruise*.8)+14)));
          element.dataset.surveyCruiseMps=surveyCruise.toFixed(2);
          start=now;drone.visible=true;element.dataset.droneReady="true";
        }
        if (start && motionAllowed && !pilotRef.current && !landed && !referenceDialog.current?.open) {
          if(!lastFlightFrame)renderPose.reset();
          if(lastFlightFrame){
            const wall=Math.max(0,now-lastFlightFrame)/1000;
            const admitted=visibleFlightElapsed(wall,timeScaleRef.current);
            pacing.record(wall,timeScaleRef.current,admitted);
            surveySteps=surveyClock.advance(admitted);
          }
          lastFlightFrame=now;
        }else{lastFlightFrame=0;surveyClock.reset();renderPose.reset();}
        // Continuous, monotonic narrative progress, rather than discrete waypoint jumps.
        if(surveyIndex>=surveyRoute.length)surveyProgress=1;
        else {
          const a=surveyRoute[surveyIndex-1],b=surveyRoute[surveyIndex];
          const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
          const fraction=THREE.MathUtils.clamp(((drone.position.x-a.x)*dx+(drone.position.y-a.y)*dy+(drone.position.z-a.z)*dz)/Math.max(1e-6,dx*dx+dy*dy+dz*dz),0,1);
          surveyProgress=Math.min(.999,Math.max(surveyProgress,(surveyIndex-1+fraction)/(surveyRoute.length-1)));
        }
        progress=surveyProgress;
        // Watch only active autonomous simulated time, never hidden-tab or manual time.
        if(progress>lastMeaningfulProgress+.002||pilotRef.current||!start){lastMeaningfulProgress=progress;lastProgressAt=flightElapsed;}
        if(start&&!pilotRef.current&&!landed&&flightElapsed-lastProgressAt>20000){
          pilotRef.current=true;setPilot(true);setRecoveryNotice("The automatic survey has stopped making progress. Resume it, fly manually, or continue to local mapping.");
          lastProgressAt=flightElapsed;
        }
        // The cooperative route grows as new goals are observed. Its early
        // progress fraction is not a reliable signal to decode ground assets.
        if(cooperativeRef.current){
          if(explorationDecision?.kind==="return"||landingCommitted)requestMobile();
          if(landingCommitted)requestHumanoid();
        }else{
          if(progress>.12)requestMobile();
          if(progress>.35)requestHumanoid();
        }
        element.dataset.flightProgress = progress.toFixed(3);
        element.dataset.storyScene = progress < 0.48 ? "takeoff" : "perception";
        element.dataset.cameraSubject = "drone";
        if (drone.visible && progress < 0.48 && !element.dataset.takeoffPosition) element.dataset.takeoffPosition = drone.position.toArray().map(value => value.toFixed(2)).join(",");
        const scale=pilotRef.current?1:timeScaleRef.current;
        const flightStory=flightNarrative;
        const chapter=flightNarrativeIndex(progress);
        if(chapter!==lastStoryChapter||lastStoryScale!==scale){
          lastStoryScale=scale;
          lastStoryChapter=chapter;
          setStoryChapter(chapter);
          const story=flightStory[chapter];
          if(storyMarker.current)storyMarker.current.textContent=story.label;
          if(storyTitle.current)storyTitle.current.textContent=story.title;
          if(storyText.current)storyText.current.textContent=story.text;
          element.dataset.narrativeChapter=String(chapter+1);
          if(motionAllowed)for(const node of [storyMarker.current,storyTitle.current,storyText.current]){node?.getAnimations().forEach(animation=>animation.cancel());node?.animate([{opacity:0,transform:"translateY(5px)"},{opacity:1,transform:"translateY(0)"}],{duration:220,easing:"ease-out"});}
        }
        if(now-lastHudUpdate>=200){lastHudUpdate=now;
          if(liveWaypoint.current)liveWaypoint.current.textContent=start?String(Math.min(surveyIndex-1,surveyRoute.length-1))+"/"+String(surveyRoute.length-1):"Preparing";
          if(liveLidar.current)liveLidar.current.textContent=pointCount>0?pointCount.toLocaleString("en-US")+" voxels":"Awaiting returns";
          if(liveProgress.current)liveProgress.current.style.width=(100*progress).toFixed(1)+"%";
        }
        if(!pilotRef.current){
          manualClock.reset();manualLastFrame=0;holdTarget=undefined;
          if(previouslyManual){surveyVelocity.copy(pilotVelocity);resetSurveyLeg(guidance,surveyIndex);guidance.yawReference=flightBody.yaw;explorationHoldSince=undefined;explorationHoldPose=undefined;explorationLastCheck=-Infinity;explorationLastPlan=-Infinity;previouslyManual=false;}
          if(start && motionAllowed && !referenceDialog.current?.open && surveySteps>0 && surveyIndex < surveyRoute.length){
            // A 60 Hz guidance tick always executes exactly two 120 Hz
            // physics substeps, independent of the browser frame partition.
            const surveyStep=SURVEY_CONTROL_STEP;
            for(let step=0;step<surveySteps&&surveyIndex<surveyRoute.length&&!pilotRef.current;step++){
              initializeDynamics();
              let holdControl:ReturnType<typeof surveyGuidance>|undefined;
              const holdExploration=(reason:string)=>{
                explorationHoldSince??=flightBody.simulationTime;
                explorationHoldPose??=aerialEstimate?{...aerialEstimate.position}:undefined;
                const p=aerialEstimate?.position,h=explorationHoldPose;
                const axis=(v:number)=>Math.max(-.4,Math.min(.4,v));
                holdControl={velocityTarget:p&&h?{x:axis(h.x-p.x),y:axis(h.y-p.y),z:axis(h.z-p.z)}:{x:0,y:0,z:0},accelerationFeedforward:{x:0,y:0,z:0},yawTarget:guidance.yawReference??flightBody.yaw};
                element.dataset.aerialExplorationState="hold";element.dataset.aerialExplorationReason=reason;
                if(campusEvidence.exploration){campusEvidence.exploration.state="hold";campusEvidence.exploration.reason=reason;}
                if(flightBody.simulationTime-(explorationHoldSince??flightBody.simulationTime)>=6){
                  pilotRef.current=true;setPilot(true);setRecoveryNotice("Exploration hold: "+reason+". No automatic route authorized. Fly manually or exit.");
                }
              };
              if(cooperativeRef.current&&!landingCommitted&&(!aerialExploration||!aerialEstimate)){holdExploration("unregistered-or-unlocalized");}
              if(cooperativeRef.current&&!landingCommitted&&aerialExploration&&aerialEstimate){
                const time=flightBody.simulationTime,uncertaintyM=2*Math.sqrt(Math.max(aerialEstimate.covariance[0][0],aerialEstimate.covariance[2][0]));
                if(guidance.index===surveyRoute.length-1){
                  explorationTarget=undefined;
                  if(time-explorationLastPlan>=.5||!explorationDecision){
                    explorationLastPlan=time;
                    explorationDecision=aerialExploration.plan({pose:aerialEstimate.position,uncertaintyM,time,energyWh:flightBody.energyUsedWh});
                    element.dataset.aerialExplorationState=explorationDecision.kind;
                    element.dataset.aerialExplorationObservedColumns=String(explorationDecision.knownCells);
                    element.dataset.aerialExplorationReason="reason" in explorationDecision?explorationDecision.reason:"observed-corridor";
                    if(campusEvidence.exploration){campusEvidence.exploration.state=explorationDecision.kind;campusEvidence.exploration.reason=element.dataset.aerialExplorationReason;campusEvidence.exploration.observedColumns=explorationDecision.knownCells;if(explorationDecision.kind==="land")campusEvidence.exploration.returned=campusEvidence.exploration.completedGoals>0;}
                    if(explorationDecision.kind==="inspect"||explorationDecision.kind==="return"){
                      const target=explorationDecision.target;
                      explorationTarget=new THREE.Vector3(target.x,target.y,target.z);
                      surveyRoute.splice(surveyRoute.length-1,0,explorationTarget);
                      resetSurveyLeg(guidance,surveyIndex);
                      element.dataset.aerialExplorationGain=String(explorationDecision.gain);
                      element.dataset.aerialExplorationGoals=String(Number(element.dataset.aerialExplorationGoals??0)+Number(explorationDecision.kind==="inspect"));
                      if(campusEvidence.exploration&&explorationDecision.kind==="inspect")campusEvidence.exploration.selectedGoals++;
                      explorationLastCheck=-Infinity;explorationSafe=true;lastProgressAt=flightElapsed;
                      explorationHoldSince=undefined;explorationHoldPose=undefined;
                    }
                  }
                  if(explorationDecision?.kind==="hold")holdExploration(explorationDecision.reason);
                  else if(!explorationTarget&&explorationDecision?.kind!=="land")holdExploration("waiting-for-next-map-assessment");
                }
                if(explorationTarget){
                  if(time-explorationLastCheck>=.5){
                    explorationLastCheck=time;
                    explorationSafe=aerialExploration.corridorSafe(aerialEstimate.position,explorationTarget,uncertaintyM,time);
                  }
                  if(!explorationSafe)holdExploration("observed-corridor-no-longer-authorized");
                  else {if(explorationHoldSince!==undefined)resetSurveyLeg(guidance,surveyIndex);explorationHoldSince=undefined;explorationHoldPose=undefined;element.dataset.aerialExplorationState=explorationDecision?.kind??"inspect";}
                }
              }
              if(pilotRef.current)break;
              if(cooperativeRef.current&&!landingCommitted&&!holdControl&&guidance.index===surveyRoute.length-1){
                 const uncertainty=aerialEstimate?2*Math.sqrt(Math.max(aerialEstimate.covariance[0][0],aerialEstimate.covariance[2][0])):Infinity;
                 const assessment=(mappedReady?landingSurvey?.assess(uncertainty,{now:flightBody.simulationTime,maxAge:4}):undefined)??{status:"hold" as const,reason:"insufficient-observations" as const,tested:0,scanTime:0};
                 campusEvidence.landing=assessment;
                 if(assessment.status!=="candidate"){
                   pilotRef.current=true;setPilot(true);setRecoveryNotice("Landing assessment: "+assessment.reason+". Automatic descent not authorized. Resume to reassess or exit.");break;
                 }
                 const c=assessment.candidate,hover=surveyRoute[surveyRoute.length-2];
                 const terminal=selectedLandingWaypoints(hover,c).map(p=>new THREE.Vector3(p.x,p.y,p.z));
                 surveyRoute.splice(surveyRoute.length-1,1,...terminal);
                 resetSurveyLeg(guidance,surveyIndex);
                 selectedLanding={x:c.x,z:c.z};landingCommitted=true;
               }
               if(cooperativeRef.current&&landingCommitted&&selectedLanding){
                  const uncertainty=aerialEstimate?2*Math.sqrt(Math.max(aerialEstimate.covariance[0][0],aerialEstimate.covariance[2][0])):Infinity;
                  let valid=landingSurvey?.assess(uncertainty,{now:flightBody.simulationTime,maxAge:4},selectedLanding);
                  // Reacquire actual observations before declaring an expired
                  // candidate, but only on the next eligible simulated tick.
                  // Never renew timestamps from the control loop alone.
                  if(valid?.status==="hold"&&valid.reason==="stale-observations"&&acquireLandingFootprint("pre-gate"))valid=landingSurvey?.assess(uncertainty,{now:flightBody.simulationTime,maxAge:4},selectedLanding);
                  const contact=flightBody.groundNormalForce>0||(flightBody.contactTelemetry.supportFeet??0)>0||flightBody.contactTelemetry.peakImpactSpeedMps!==null;
                  const recovery=landingRecoveryDecision(landingRecovery,valid,surveyStep,contact);
                  element.dataset.landingRecovery=recovery;
                  element.dataset.landingRecoverySeconds=landingRecovery.usedSeconds.toFixed(3);
                  if(valid?.status!=="candidate"){
                    element.dataset.landingHoldReason=valid?.reason??"insufficient-observations";
                    if(!element.dataset.landingHold)element.dataset.landingHold=JSON.stringify({reason:element.dataset.landingHoldReason,time:flightBody.simulationTime,estimate:aerialEstimate?.position,position:flightBody.position,target:selectedLanding,footprint:landingSurvey?.footprintFreshness(selectedLanding,uncertainty,flightBody.simulationTime),lastScan:JSON.parse(element.dataset.landingFootprintScan??"null")});
                    campusEvidence.landing=valid??{status:"hold",reason:"insufficient-observations",tested:0,scanTime:0};campusEvidence.landingExecuted=false;
                    if(recovery!=="brake"){
                      pilotRef.current=true;setPilot(true);setRecoveryNotice("Landing clearance expired or changed. Automatic descent stopped; resume to reassess or exit.");break;
                    }
                    // Zero velocity reference, no descent feedforward or gear
                    // unloading. Existing physics and swept collision checks remain active.
                    holdControl={velocityTarget:{x:0,y:0,z:0},accelerationFeedforward:{x:0,y:0,z:0},yawTarget:guidance.yawReference??flightBody.yaw};
                  }else{
                    campusEvidence.landing=valid;
                    if(recovery==="restart-leg"){resetSurveyLeg(guidance,surveyIndex);delete element.dataset.landingHoldReason;}
                  }
                }
                const oldIndex=guidance.index;
              const estimatedCruise=!!explorationTarget&&!!aerialEstimate&&!landingCommitted;
              // Opt-in non-cooperative local avoidance experiment on level survey legs.
              const goal=surveyRoute[guidance.index];
              const avoidanceActive=avoidanceRef.current&&!cooperativeRef.current&&mappedReady&&!!goal&&guidance.index>1&&guidance.index<surveyRoute.length-1;
              if(avoidanceActive){
                if(!avoidanceWasActive){avoidanceUsed=true;avoidanceWasActive=true;recordExperiment("local-avoidance-start",{priorTransfer:"withheld for dynamic-scene experiment"});}
                updateCrossing(goal);
                const voxelEnabled=voxelPlanningRef.current,trackingEnabled=predictiveTrackingRef.current;
                if(trackingEnabled!==trackingWasEnabled){clearTracking();avoidanceScan=undefined;trackingWasEnabled=trackingEnabled;}
                if(voxelEnabled!==voxelWasEnabled){occupancy.clear();voxelPlan=undefined;voxelPlanTime=-Infinity;avoidanceScan=undefined;voxelWasEnabled=voxelEnabled;voxelPlanState="";if(!voxelEnabled)delete element.dataset.voxelPlan;}
                const estimate=aerialEstimate,time=flightBody.simulationTime;
                const heading=estimate?Math.atan2(goal.x-estimate.position.x,goal.z-estimate.position.z):0;
                if(estimate&&(!avoidanceScan||time-avoidanceScan.time>=AVOIDANCE_SCAN_INTERVAL)){
                  scene.updateMatrixWorld(true);
                  const visible=surfaces.filter(surface=>{for(let node:THREE.Object3D|null=surface;node;node=node.parent)if(!node.visible)return false;return true;});
                  if(crossingMesh?.visible)visible.push(crossingMesh);
                  const query=createSensorRayQuery(visible);
                  avoidOrigin.copy(drone.position);avoidOrigin.y+=.15;
                  const measuredReturns:{x:number;y:number;z:number}[]=[];
                  const distances=AVOIDANCE_SECTORS.map(sector=>{
                    let nearest=AVOIDANCE_RANGE_M;
                    for(const az of [-.11,0,.11])for(const elevation of [-.12,0,.12]){
                      const estimatedAngle=heading+sector+az,angle=estimatedAngle+flightBody.yaw-estimate.attitude.yaw;
                      avoidDirection.set(Math.sin(angle),elevation,Math.cos(angle)).normalize();avoidRay.set(avoidOrigin,avoidDirection);
                      const hit=query.intersect(avoidRay,avoidHits)[0];if(hit){const range=THREE.MathUtils.clamp(hit.distance+avoidNoise(),0,AVOIDANCE_RANGE_M);nearest=Math.min(nearest,range);}
                    }
                    return nearest;
                  });
                  avoidanceScan={time,heading,clearances:[distances[0],distances[1],distances[2]]};
                  if(voxelEnabled){
                    const uncertainty=2*Math.sqrt(Math.max(estimate.covariance[0][0],estimate.covariance[1][0],estimate.covariance[2][0]));
                    // A separate 60-ray panoramic range sweep. Scene truth is
                    // restricted to sensor generation; ray endpoints use the estimate.
                    if(Number.isFinite(uncertainty)&&uncertainty<=.65){
                      const estimatedOrigin={x:estimate.position.x,y:estimate.position.y+.15,z:estimate.position.z};
                      for(let azimuth=0;azimuth<12;azimuth++)for(const elevation of [-.5,-.25,0,.25,.5]){
                        const angle=heading+azimuth*Math.PI/6,actualAngle=angle+flightBody.yaw-estimate.attitude.yaw;
                        const cos=Math.cos(elevation),sin=Math.sin(elevation);
                        avoidDirection.set(Math.sin(actualAngle)*cos,sin,Math.cos(actualAngle)*cos);avoidRay.set(avoidOrigin,avoidDirection);
                        const surface=query.intersect(avoidRay,avoidHits)[0];
                        const ground=avoidRay.ray.intersectPlane(groundPlane,occupancyGround);
                        const hitDistance=Math.min(surface?.distance??Infinity,ground?avoidOrigin.distanceTo(ground):Infinity);
                        const hit=hitDistance<=AVOIDANCE_RANGE_M,range=hit?THREE.MathUtils.clamp(hitDistance+avoidNoise(),.05,AVOIDANCE_RANGE_M):AVOIDANCE_RANGE_M;
                        occupancy.observeRay(estimatedOrigin,{x:estimatedOrigin.x+Math.sin(angle)*cos*range,y:estimatedOrigin.y+sin*range,z:estimatedOrigin.z+Math.cos(angle)*cos*range},hit,time);
                      }
                    }
                    voxelPlan=occupancy.plan(estimate.position,goal,time,uncertainty);voxelPlanTime=time;
                    const stats=occupancy.stats(time);element.dataset.voxelPlan=voxelPlan.kind;element.dataset.voxelPlanPath=JSON.stringify(voxelPlan.path);element.dataset.voxelPlanExpanded=String(voxelPlan.expanded);element.dataset.voxelFreeCells=String(stats.free);element.dataset.voxelOccupiedCells=String(stats.occupied);
                    if(voxelPlanState!==voxelPlan.kind){voxelPlanState=voxelPlan.kind;recordExperiment("voxel-plan",{decision:voxelPlan.kind,pathCells:voxelPlan.path.length,freeCells:stats.free,occupiedCells:stats.occupied});}
                  }
                  if(trackingEnabled){
                    const sigma=2*Math.sqrt(Math.max(estimate.covariance[0][0],estimate.covariance[1][0],estimate.covariance[2][0]));
                    if(Number.isFinite(sigma)&&sigma<=.65){
                      // Dedicated 63-ray forward scan; fill gaps between avoidance sectors.
                      // Independent noise stream preserves baseline proximity measurements.
                      for(let az=-10;az<=10;az++)for(const elevation of [-.12,0,.12]){
                        const angle=heading+az*Math.PI/30,actual=angle+flightBody.yaw-estimate.attitude.yaw;
                        avoidDirection.set(Math.sin(actual),elevation,Math.cos(actual)).normalize();avoidRay.set(avoidOrigin,avoidDirection);
                        const hit=query.intersect(avoidRay,avoidHits)[0];if(!hit)continue;
                        const range=THREE.MathUtils.clamp(hit.distance+trackingNoise(),.05,AVOIDANCE_RANGE_M),scale=range/Math.hypot(1,elevation);
                        measuredReturns.push({x:estimate.position.x+Math.sin(angle)*scale,y:estimate.position.y+.15+elevation*scale,z:estimate.position.z+Math.cos(angle)*scale});
                      }
                      tracks=objectTracker.update(clusterRangeReturns(measuredReturns),time);
                    }else clearTracking();
                    element.dataset.trackingReturnCount=String(measuredReturns.length);
                    element.dataset.dynamicTrackCount=String(tracks.filter(track=>track.moving&&track.hits>=3).length);
                    element.dataset.dynamicTracks=JSON.stringify(tracks);
                    element.dataset.trackingScanSeconds=String(time);
                  }
                }
                const uncertaintyM=estimate?2*Math.sqrt(Math.max(estimate.covariance[0][0],estimate.covariance[2][0])):Infinity;
                const decision=localAvoidance(avoidanceScan,{time,position:estimate?.position??{x:NaN,y:NaN,z:NaN},velocity:estimate?.velocity??{x:0,y:0,z:0},goal,uncertaintyM});
                const distance=estimate?Math.hypot(goal.x-estimate.position.x,goal.z-estimate.position.z):Infinity;
                const arrived=!!estimate&&Number.isFinite(uncertaintyM)&&uncertaintyM>=0&&uncertaintyM<=.65&&distance<.65&&Math.abs(goal.y-estimate.position.y)<.45&&Math.hypot(estimate.velocity.x,estimate.velocity.z)<.7;
                if(arrived){resetSurveyLeg(guidance,guidance.index+1);avoidanceScan=undefined;}
                holdControl={velocityTarget:{...decision.velocityTarget,y:decision.kind==="hold"||arrived||!estimate?0:THREE.MathUtils.clamp((goal.y-estimate.position.y)*.65,-.35,.35)},accelerationFeedforward:{x:0,y:0,z:0},yawTarget:estimate?.attitude.yaw??flightBody.yaw};
                if(voxelEnabled){
                  const next=voxelPlan?.path[1];
                  // Recompute each sensor sweep; never execute stale or unknown cells.
                  const spatialUncertainty=estimate?2*Math.sqrt(Math.max(estimate.covariance[0][0],estimate.covariance[1][0],estimate.covariance[2][0])):Infinity;
                  const usable=!!next&&!!estimate&&spatialUncertainty<=.65&&time>=voxelPlanTime&&time-voxelPlanTime<=.45&&decision.clearanceM>=1.6&&Math.hypot(estimate.velocity.x,estimate.velocity.y,estimate.velocity.z)<=1.5;
                  const delta=usable&&next&&estimate?{x:next.x-estimate.position.x,y:next.y-estimate.position.y,z:next.z-estimate.position.z}:{x:0,y:0,z:0};
                  const factor=Math.min(.65,.65/Math.max(.001,Math.hypot(delta.x,delta.y,delta.z)));
                  holdControl.velocityTarget={x:delta.x*factor,y:THREE.MathUtils.clamp(delta.y*factor,-.35,.35),z:delta.z*factor};
                }
                if(trackingEnabled){
                  const sigma=estimate?2*Math.sqrt(Math.max(estimate.covariance[0][0],estimate.covariance[1][0],estimate.covariance[2][0])):Infinity;
                  const fresh=!!estimate&&Number.isFinite(sigma)&&sigma<=.65&&!!avoidanceScan&&time>=avoidanceScan.time&&time-avoidanceScan.time<=.45;
                  const conflict=fresh&&estimate?(predictedConflict(tracks,estimate.position,holdControl.velocityTarget,time,sigma)??predictedConflict(tracks,estimate.position,estimate.velocity,time,sigma)):undefined;
                  const state=!fresh?"hold-unreliable-estimate":conflict?"hold-predicted-conflict":"no-confirmed-conflict";
                  if(!fresh||conflict)holdControl.velocityTarget={x:0,y:0,z:0};
                  element.dataset.predictionDecision=state;
                  element.dataset.predictedConflict=JSON.stringify(conflict??null);
                  if(predictionState!==state){predictionState=state;recordExperiment("trajectory-prediction",{decision:state,trackId:conflict?.trackId??null,closestTime:conflict?.closestTime??null,separationM:conflict?.separationM??null});}
                  if(trackingTelemetry.current)trackingTelemetry.current.textContent=`${tracks.filter(track=>track.moving&&track.hits>=3).length} moving hypotheses · ${TRACK_HORIZON_SECONDS}s horizon · ${state}${conflict?" · closest approach "+conflict.separationM.toFixed(2)+" m":""}`;
                }
                if(arrived){holdControl.velocityTarget={x:0,y:0,z:0};voxelPlan=undefined;}
                if(avoidanceState!==decision.kind){avoidanceState=decision.kind;recordExperiment("local-avoidance-decision",{decision:decision.kind,clearanceM:decision.clearanceM,requiredM:decision.requiredM});}
                element.dataset.localAvoidance=decision.kind;element.dataset.avoidanceClearances=JSON.stringify(avoidanceScan?.clearances??[]);element.dataset.avoidanceScanSeconds=String(avoidanceScan?.time??-1);element.dataset.avoidanceRequiredM=decision.requiredM.toFixed(3);
                if(avoidanceTelemetry.current)avoidanceTelemetry.current.textContent=`${voxelEnabled?"3D A* "+(voxelPlan?.kind??"hold")+" · "+(voxelPlan?.path.length??0)+" cells":decision.kind} · measured clearance ${decision.clearanceM.toFixed(2)} m · stopping envelope ${decision.requiredM.toFixed(2)} m · ${crossingBody?"moving obstacle active":"waiting for obstacle placement"}`;
              }else if(avoidanceWasActive){removeCrossing();avoidanceWasActive=false;avoidanceState="";resetSurveyLeg(guidance,guidance.index);delete element.dataset.localAvoidance;}
              const gearPhase=mappedReady&&guidance.index===surveyRoute.length-1&&!holdControl?
                landingPhase(flightBody,surveyRoute[surveyRoute.length-1]):"approach";
              if(gearPhase==="rejected"){
                element.dataset.landingRejection=JSON.stringify({position:{...flightBody.position},velocity:{...flightBody.velocity},target:{...surveyRoute[surveyRoute.length-1]},peakImpactSpeedMps:flightBody.contactTelemetry.peakImpactSpeedMps,supportFeet:flightBody.contactTelemetry.supportFeet??0,simulationSeconds:flightBody.simulationTime});
                pilotRef.current=true;setPilot(true);
                setRecoveryNotice("Touchdown exceeded the speed limit. Mission unverified. Exit and restart the survey.");
                break;
              }
              const control=holdControl??surveyGuidance(guidance,surveyRoute,estimatedCruise?aerialEstimate!.position:flightBody.position,estimatedCruise?aerialEstimate!.velocity:flightBody.velocity,estimatedCruise?aerialEstimate!.attitude.yaw:flightBody.yaw,surveyCruise,surveyStep,estimatedCruise,!mappedReady||gearPhase==="settled");
              surveyIndex=guidance.index;
              if(cooperativeRef.current&&!landingCommitted&&surveyIndex===surveyRoute.length-1&&oldIndex!==surveyIndex){if(explorationTarget&&explorationDecision?.kind==="inspect"&&campusEvidence.exploration){campusEvidence.exploration.completedGoals++;element.dataset.aerialExplorationCompletedGoals=String(campusEvidence.exploration.completedGoals);}resetSurveyLeg(guidance,surveyIndex);explorationLastPlan=-Infinity;continue;}
              if(surveyIndex>=surveyRoute.length)break;
              const before={position:{...flightBody.position},velocity:{...flightBody.velocity},simulationTime:flightBody.simulationTime,groundContactSteps:flightBody.groundContactSteps,accelerationCommand:{...flightBody.accelerationCommand}};
              stepQuadrotorDynamics(flightBody,{forward:0,right:0,climb:0,yaw:0,...control,unloadGear:gearPhase==="unloading"||gearPhase==="settled",environment:{wind:modeledWind(),groundHeight:.18,distributedGear:true}},surveyStep);
              flightElapsed+=(flightBody.simulationTime-before.simulationTime)*1000;
              if(gearPhase==="unloading"||gearPhase==="settled"){
                element.dataset.peakContactSpeed=String(flightBody.contactTelemetry.peakImpactSpeedMps);
                element.dataset.supportSeconds=String(flightBody.contactTelemetry.supportSeconds);
                element.dataset.landingGear=gearPhase;
                element.dataset.supportFeet=String(flightBody.contactTelemetry.supportFeet);
              }
              renderPose.capture(drone);
              pilotCandidate.set(flightBody.position.x,flightBody.position.y,flightBody.position.z);
              if(droneLocalBounds){
                pilotBounds.copy(droneLocalBounds).translate(drone.position);
                sweptDroneBounds.copy(droneLocalBounds).translate(pilotCandidate);
              }else{
                pilotBounds.setFromCenterAndSize(drone.position,fallbackDroneSize);
                sweptDroneBounds.setFromCenterAndSize(pilotCandidate,fallbackDroneSize);
              }
              pilotBounds.union(sweptDroneBounds).expandByScalar(.15);
              surveyBlocked=obstacles.some(obstacle=>!(oldIndex===1&&obstacle.name==="takeoff-pad-roof")&&intersectsObstacle(pilotBounds,obstacle));
              if(!surveyBlocked){drone.position.copy(pilotCandidate);surveyBlockedTime=0;}
              else {renderPose.reset();stopDynamics();resetSurveyLeg(guidance,oldIndex);surveyIndex=oldIndex;surveyBlockedTime+=surveyStep;}
              sampleFlight(flightDiagnostics,before,flightBody,control.velocityTarget,surveyRoute[surveyIndex-1],surveyRoute[surveyIndex],surveyBlocked);
              updateAerialLocalization();
              surveyVelocity.set(flightBody.velocity.x,flightBody.velocity.y,flightBody.velocity.z);
              drone.rotation.set(flightBody.pitch,flightBody.yaw,-flightBody.roll);
              pilotYaw=flightBody.yaw;
              if(surveyBlockedTime>2){pilotRef.current=true;setPilot(true);setRecoveryNotice("The automatic route is obstructed. Resume the survey, fly manually, or continue to local mapping.");surveyBlockedTime=0;}
            }
          }
          const descending=mappedReady&&surveyIndex===surveyRoute.length-1;
          if(mappedReady&&surveyIndex>=surveyRoute.length&&!landed){
             const selected=cooperativeRef.current?selectedLanding:surveyRoute[surveyRoute.length-1];
             landingContactVerified=flightBody.contactTelemetry.supportFeet===4&&!!selected&&(!cooperativeRef.current||campusEvidence.landing?.status==="candidate")&&touchdownEligible(flightBody.position,flightBody.velocity,totalTilt(flightBody.roll,flightBody.pitch),flightBody.groundNormalForce,selected,flightBody.contactTelemetry.peakImpactSpeedMps);
             if((flightBody.contactTelemetry.peakImpactSpeedMps??0)>TOUCHDOWN_SPEED_LIMIT){
               pilotRef.current=true;
               setPilot(true);
               setRecoveryNotice("Touchdown exceeded the speed limit. Mission unverified. Exit and restart the survey.");
             }
             if(!landingContactVerified){resetSurveyLeg(guidance,surveyRoute.length-1);surveyIndex=guidance.index;campusEvidence.landingExecuted=false;}
             else if(selected){campusEvidence.landingEndpointErrorM=Math.hypot(flightBody.position.x-selected.x,flightBody.position.z-selected.z);}
           }
           if(mappedReady&&surveyIndex>=surveyRoute.length&&!landed){
            stopDynamics();surveyVelocity.set(0,0,0);
            landed=true;touchdownHold=0;element.dataset.landingGear="settled";
             if(cooperativeRef.current&&landingCommitted&&campusEvidence.landing?.status==="candidate"){
               campusEvidence.landingExecuted=false; // only the settled, contact-verified handoff can set true
             }
            flightKeys.current.clear();setFlightReady(false);
            element.dataset.surveyActualSeconds=(flightElapsed/1000).toFixed(2);
            surveyProgress=1;progress=1;
            element.dataset.flightProgress="1.000";
            element.dataset.touchdownPosition=drone.position.toArray().map(v=>v.toFixed(3)).join(",");
          }
          element.dataset.missionPhase=landed?"landed":!mappedReady&&surveyIndex>=surveyRoute.length?"survey-ended-airborne":descending?"landing":"aerial-survey";
          element.dataset.surveyWaypoint=String(surveyIndex-1);
          element.dataset.surveyBlocked=String(surveyBlocked);
        }else if(photoFinished&&modelReady&&motionAllowed&&!landed&&!referenceDialog.current?.open){
          previouslyManual=true;
          initializeDynamics();
          const keys=flightKeys.current;
          const forward=Number(keys.has("w")||keys.has("arrowup"))-Number(keys.has("s")||keys.has("arrowdown"));
          const side=Number(keys.has("d"))-Number(keys.has("a"));
          const vertical=Number(keys.has("e"))-Number(keys.has("q"));
          const yaw=Number(keys.has("arrowleft"))-Number(keys.has("arrowright"));
          const commanded=Boolean(forward||side||vertical||yaw||keys.has(" "));
          const ticks=manualClock.advance(manualLastFrame?Math.min(.2,Math.max(0,now-manualLastFrame)/1000):0);manualLastFrame=now;
          let holdStatus=holdEnabled.current?"awaiting-estimate":"off";
          for(let tick=0;tick<ticks;tick++){
          manualGuidanceTicks++;
          const estimate=holdEstimate();
          if(commanded||!holdEnabled.current)holdTarget=undefined;
          else holdTarget??=captureHoldTarget(estimate);
          const assist=holdTarget&&positionHoldCommand(holdTarget,estimate);
          if(!assist)holdTarget=undefined;
          holdStatus=commanded?"pilot-command":assist?"holding":holdEnabled.current?"awaiting-estimate":"off";
          stepQuadrotorDynamics(flightBody,{forward,right:side,climb:vertical,yaw,brake:keys.has(" "),...assist,environment:{wind:modeledWind(),groundHeight:.18,distributedGear:true}},SURVEY_CONTROL_STEP);
          if(droneLocalBounds)pilotBounds.copy(droneLocalBounds).translate(drone.position);
          else pilotBounds.setFromCenterAndSize(drone.position,fallbackDroneSize);
          flightBody.position.x=THREE.MathUtils.clamp(flightBody.position.x,-flightLimit,flightLimit);
          flightBody.position.y=Math.min(flightBody.position.y,28);
          flightBody.position.z=THREE.MathUtils.clamp(flightBody.position.z,-flightLimit,flightLimit);
          if(Math.abs(flightBody.position.x)===flightLimit)flightBody.velocity.x=0;
          if(flightBody.position.y===28)flightBody.velocity.y=0;
          if(Math.abs(flightBody.position.z)===flightLimit)flightBody.velocity.z=0;
          pilotCandidate.set(flightBody.position.x,flightBody.position.y,flightBody.position.z);
          if(droneLocalBounds){
            sweptDroneBounds.copy(droneLocalBounds).translate(pilotCandidate);
            pilotBounds.union(sweptDroneBounds).expandByScalar(.35);
          }else{
            sweptDroneBounds.setFromCenterAndSize(pilotCandidate,fallbackDroneSize);
            pilotBounds.union(sweptDroneBounds);
          }
          if(!obstacles.some(obstacle=>intersectsObstacle(pilotBounds,obstacle)))drone.position.copy(pilotCandidate);
          else{
            manualBlockedTicks++;holdTarget=undefined;
            flightBody.position.x=drone.position.x;flightBody.position.y=drone.position.y;flightBody.position.z=drone.position.z;
            flightBody.velocity.x=0;flightBody.velocity.y=0;flightBody.velocity.z=0;
          }
          pilotYaw=flightBody.yaw;
          drone.rotation.set(flightBody.pitch,flightBody.yaw,-flightBody.roll);
          updateAerialLocalization();
          pilotVelocity.set(flightBody.velocity.x,flightBody.velocity.y,flightBody.velocity.z);
          }
          element.dataset.manualPositionHold=holdStatus;
          element.dataset.manualControlHz="60";
          element.dataset.manualGuidanceTicks=String(manualGuidanceTicks);
          element.dataset.manualBlockedTicks=String(manualBlockedTicks);
          if(manualTelemetry.current){const e=holdEstimate();const error=e&&holdTarget?Math.hypot(e.position.x-holdTarget.position.x,e.position.y-holdTarget.position.y,e.position.z-holdTarget.position.z):undefined;manualTelemetry.current.textContent=`Hold: ${holdStatus} · ${error===undefined?"No hold target":error.toFixed(2)+" m estimated target error"} · ${flightBody.electricalPowerW.toFixed(0)} W · ${flightBody.energyUsedWh.toFixed(2)} Wh · ${manualBlockedTicks} blocked guidance ticks · GNSS ${scenarioGnssAvailable(scenario(),flightBody.simulationTime)?"available":"outage"}`; }
        }else{manualClock.reset();manualLastFrame=0;holdTarget=undefined;}
        if(!pilotRef.current){delete element.dataset.manualPositionHold;delete element.dataset.manualControlHz;}
        if(photoFinished&&modelReady&&(element.dataset.campusGeometry!=="loading"||now-ambientStart>20000)&&!element.dataset.pilotAvailable){element.dataset.pilotAvailable="true";setFlightReady(true);}
        element.dataset.dronePosition = drone.position.toArray().map((value) => value.toFixed(2)).join(",");
        const velocity=pilotRef.current?pilotVelocity:surveyVelocity;
        element.dataset.aerialScenario=scenario().id;
        element.dataset.scenarioSeconds=(flightBody.simulationTime-scenario().startedAt).toFixed(2);
        element.dataset.gnssAvailable=String(scenarioGnssAvailable(scenario(),flightBody.simulationTime));
        element.dataset.gnssUpdates=String(aerialEstimate?.gnssUpdates??0);
        element.dataset.flightAltitude=drone.position.y.toFixed(2);
        element.dataset.flightSpeed=velocity.length().toFixed(2);
        element.dataset.flightYaw=THREE.MathUtils.radToDeg(drone.rotation.y).toFixed(1);
        element.dataset.flightTilt=THREE.MathUtils.radToDeg(totalTilt(flightBody.roll,flightBody.pitch)).toFixed(3);
        if(now-lastHud>250){lastHud=now;campusEvidence.flight=summarizeFlight(flightDiagnostics,flightBody.energyUsedWh,landed&&settledLanding&&landingContactVerified,flightBody.contactTelemetry);element.dataset.flightPeakTilt=campusEvidence.flight.peakTiltDeg.toFixed(2);element.dataset.flightPeakYawRate=campusEvidence.flight.peakYawRateDegS.toFixed(2);setFlightHud(`Altitude ${drone.position.y.toFixed(1)} u · Speed ${velocity.length().toFixed(1)} u/s · Yaw ${THREE.MathUtils.radToDeg(drone.rotation.y).toFixed(0)}°`);}
        // Record the actual physical gate inputs once per rendered cooperative frame,
        // including paused/hold states. Never alter the control or landing decision.
        if(cooperativeRef.current&&landingCommitted&&surveyRoute.length>0){
          const target=surveyRoute[surveyRoute.length-1],t=flightBody.contactTelemetry;
          element.dataset.landingDiagnostics=JSON.stringify({
            phase:landingPhase(flightBody,target),target:{x:target.x,y:target.y,z:target.z},position:{...flightBody.position},velocity:{...flightBody.velocity},
            horizontalErrorM:Math.hypot(flightBody.position.x-target.x,flightBody.position.z-target.z),
            verticalErrorM:flightBody.position.y-target.y,
            tiltRad:totalTilt(flightBody.roll,flightBody.pitch),normalForceN:flightBody.groundNormalForce,
            peakImpactSpeedMps:t.peakImpactSpeedMps,supportFeet:t.supportFeet??0,supportSeconds:t.supportSeconds??0,
            motorSpeedsRadS:flightBody.motors.map(m=>m.angularVelocity),
            legElapsed:guidance.legElapsed,legDuration:guidance.legDuration,
            candidateStatus:campusEvidence.landing?.status??"unavailable",
            pilotActive:pilotRef.current,surveyIndex,simulationSeconds:flightBody.simulationTime
          });
        }
        element.dataset.flightController="four-motor-fixed-step-dynamics";
        element.dataset.pilotActive=String(pilotRef.current);
        element.dataset.simulationTimeScale=String(pilotRef.current?1:timeScaleRef.current);
        if(!pilotRef.current&&now-lastMetricsUpdate>=1000){
          element.dataset.activeSurveyWallSeconds=pacing.wallSeconds.toFixed(3);
          element.dataset.surveySlowdownSeconds=pacing.slowdownSeconds.toFixed(3);
          element.dataset.admittedSurveySeconds=pacing.admittedSeconds.toFixed(3);
          element.dataset.requestedSurveySeconds=pacing.requestedSeconds.toFixed(3);
          element.dataset.integratedSurveySeconds=(flightElapsed/1000).toFixed(3);
          const scale=pacing.effectiveScale(flightElapsed/1000);
          element.dataset.effectiveSurveyScale=scale.toFixed(3);
          if(livePace.current&&pacing.wallSeconds>0){
            const mode=acceleratedPreview?"Preview":"Research";
            livePace.current.textContent=mode+" · "+(scale>0&&scale<.05?"<0.05":scale.toFixed(1))+"× avg"+(lastRasterRatio<1?" · adaptive":"");
          }
        }
        if(aerialEstimate){
          const p=aerialEstimate.position;
          element.dataset.aerialLocalization="synthetic-imu-gnss-barometer";
          element.dataset.aerialEstimatedPosition=[p.x,p.y,p.z].map(v=>v.toFixed(3)).join(",");
          element.dataset.aerialPoseError=Math.hypot(p.x-drone.position.x,p.y-drone.position.y,p.z-drone.position.z).toFixed(3);
          element.dataset.aerialGnssUpdates=String(aerialEstimate.gnssUpdates);
          element.dataset.aerialBarometerUpdates=String(aerialEstimate.barometerUpdates);
          element.dataset.aerialUncertainty=(2*Math.sqrt(Math.max(...aerialEstimate.covariance.map(p=>p[0])))).toFixed(3);
        }
        const wind=modeledWind();
        element.dataset.physicsModel="coupled-newton-euler";
        element.dataset.thrustForce=flightBody.thrustForce.toFixed(2);
        element.dataset.bodyTorque=Math.hypot(flightBody.bodyTorque.x,flightBody.bodyTorque.y,flightBody.bodyTorque.z).toFixed(3);
        element.dataset.groundNormalForce=flightBody.groundNormalForce.toFixed(2);
        element.dataset.simulatedWind= Math.hypot(wind.x,wind.y,wind.z).toFixed(3);
        // No separate animated spool-up before the actual motor model starts.
        // On the first touchdown frame copy the final integrated motor phase,
        // then retain the existing parked-aircraft spin-down presentation.
        const rotorCommand=landed?0:dynamicsInitialized?flightBody.throttle:0;
        spinRotors(now,motionAllowed?rotorCommand:0,motionAllowed&&(!landed||!landedBeforeFrame)&&flightBody.motorsInitialized?flightBody.motors:undefined);
        element.dataset.guidanceStepHz="60";element.dataset.flightPhysicsSeconds=String(flightBody.simulationTime);
        if(landed){
          if(landedBeforeFrame&&motionAllowed&&!referenceDialog.current?.open&&document.visibilityState==="visible")touchdownHold=landingHoldElapsed(touchdownHold,dt);
          settledLanding=landingHandoffReady(touchdownHold,rotorParts.map(({motor})=>motor.angularVelocity));
           if(cooperativeRef.current&&settledLanding)campusEvidence.landingExecuted=landingContactVerified&&campusEvidence.landing?.status==="candidate";
          element.dataset.touchdownHoldSeconds=touchdownHold.toFixed(3);
          element.dataset.landingHandoffReady=String(settledLanding);
        }
        const missionPhase=landed?(settledLanding?"Survey complete · Ground mission ready":"Touchdown · Motors slowing"):element.dataset.missionPhase==="survey-ended-airborne"?"Illustrative survey ended · No touchdown":element.dataset.missionPhase==="landing"?(flightBody.contactTelemetry.supportSeconds?"Landing · Verifying four-foot support":"Returning to land"):progress<.08?"Takeoff · Aerial sensing":"Aerial survey · Collecting observations";
        if(liveMissionPhase.current&&liveMissionPhase.current.textContent!==missionPhase)liveMissionPhase.current.textContent=missionPhase;
        if (progress >= 0.48 && modelReady) element.dataset.perceptionPosition = drone.position.toArray().map(value => value.toFixed(2)).join(",");

      } else if(landed){
        // Retain the parked aircraft at its real touchdown position while
        // the independent ground robot begins its local SLAM mission.
        drone.visible=modelReady;ambientDroneFlying=false;
        // Keep the actual contact attitude instead of snapping the parked aircraft level.
        element.dataset.missionPhase=introScene===3?"humanoid":"ground-slam";
      } else {
        drone.visible = false;
        const seconds = motionAllowed ? (now - ambientStart) / 1000 : 0;
        const scrollOffset = motionAllowed ? window.scrollY * 0.00022 : 0;
        const cycle = seconds % 26;
        let progress = 0;
        let startX = 4;
        let startZ = -5;
        let endX = -4;
        let endZ = 4;
        if (cycle < 10) {
          progress = THREE.MathUtils.smoothstep(cycle, 0, 10);
          ambientDroneFlying = motionAllowed;
        } else if (cycle < 16) {
          progress = 1;
          ambientDroneFlying = false;
        } else if (cycle < 24) {
          startX = -4;
          startZ = 4;
          endX = 4;
          endZ = -5;
          progress = THREE.MathUtils.smoothstep(cycle, 16, 24);
          ambientDroneFlying = motionAllowed;
        } else {
          progress = 0;
          ambientDroneFlying = false;
        }
        const x = THREE.MathUtils.lerp(startX, endX, progress) + scrollOffset;
        const z = THREE.MathUtils.lerp(startZ, endZ, progress);
        drone.position.set(x, 3.7 + Math.sin(progress * Math.PI) * 0.28, z);
        element.dataset.dronePosition = [drone.position.x, drone.position.y, drone.position.z].map((v) => v.toFixed(2)).join(",");
        drone.rotation.set(-0.07 * (1 - 2 * progress), 0.32 + progress * 0.25, 0.08 * Math.sin(progress * Math.PI * 2));
      }

      const showSlamLab = !introMode.current && slamActive && introScene !== 3;
      if(showSlamLab)requestMobile();
      if(!introMode.current&&slamActive&&introScene===3)requestHumanoid();
      syncStoryViewport(showSlamLab,now);
      // Preserve the full aerial campus and normal-GPU rendering. On persistently
      // constrained renderers, the independent local courtyard geometry is enough
      // for SLAM and greeting; avoid drawing the distant decorative campus.
      // Latch the local courtyard detail level until the SLAM scene ends.
      // A fluctuating frame-time counter must not make buildings flicker.
      if(!slamActive||introMode.current)localDetailLatched=false;
      else if(reducedResolution&&slowFrames>=12)localDetailLatched=true;
      const localDetailOnly=localDetailLatched;
      for(const group of distantCampusGroups)group.visible=!localDetailOnly;
      element.dataset.campusDetail=localDetailOnly?"local-courtyard":"full-campus";
      slamLab.visible = !introMode.current;
      slamRays.visible = showSlamLab && Boolean(scanPose) && sensorBeams.length > 0;
      slamHits.visible=slamRays.visible;
      if(!slamRays.visible){element.dataset.slamHitCount="0";element.dataset.slamRayCount="0";renderedBeams=undefined;}
      if (slamRays.visible && scanPose && renderedBeams!==sensorBeams) {
        renderedBeams=sensorBeams;
        let hits=0;
        const p = scanPose;
        const start = mapToScene(p.x,p.y);
        sensorBeams.slice(0,SLAM_BEAM_COUNT).forEach((beam,index) => {
          const end = mapToScene(p.x+beam.r*Math.cos(p.a+beam.a),p.y+beam.r*Math.sin(p.a+beam.a));
          slamRayData.set([start.x,0.43,start.z,end.x,0.43,end.z],index*6);
          if(beam.hit){slamHitData.set([end.x,.43,end.z],hits*3);hits++;}
        });
        slamRayGeometry.setDrawRange(0,Math.min(SLAM_BEAM_COUNT,sensorBeams.length)*2);
        slamRayGeometry.attributes.position.needsUpdate = true;
        slamHitGeometry.setDrawRange(0,hits);slamHitGeometry.attributes.position.needsUpdate=true;
        element.dataset.slamHitCount=String(hits);element.dataset.slamRayCount=String(Math.min(SLAM_BEAM_COUNT,sensorBeams.length));
      }
      element.dataset.slamGeometry = showSlamLab ? "shared-wall-segments" : "inactive";
      element.dataset.slamLocation = showSlamLab ? "duth-courtyard-approximation" : "inactive";
      const activeChapter = motionAllowed ? chapter : 0;
      const perceptionReveal = introMode.current && motionAllowed ? THREE.MathUtils.smoothstep(progress, 0.48, 0.92) : 0;
      // Perception is an overlay: physical surfaces remain opaque in every stage.
      concrete.transparent = false;
      concrete.opacity = 1;
      concrete.depthWrite = true;
      roof.transparent = false;
      roof.opacity = 1;
      roof.depthWrite = true;
      facadeGlass.opacity = 0.78;
      facadeGlass.depthWrite = true;
      grass.transparent = false;
      grass.opacity = 1;
      grass.depthWrite = true;
      const cloudMaterial = pointCloud.material as THREE.PointsMaterial;
      cloudMaterial.opacity = 0.05 + perceptionReveal * 0.62;
      const beamMaterial = beams.material as THREE.LineBasicMaterial;
      beamMaterial.opacity = 0.02 + perceptionReveal * 0.14;

      const portraitActive=!introMode.current&&slamActive&&introScene===3&&Boolean(humanoid);
      for(const light of [portraitKey,portraitFill,portraitRim])light.visible=portraitActive;
      if(portraitActive){
        if(androidPortraitStart<0){androidPortraitStart=now;androidPortraitClock=0;}
        else if(motionAllowed)androidPortraitClock+=portraitClockStep(frameMs/1000);
      }else{if(androidPortraitStart>=0){visitorTracker=new MarkerMotionTracker();delete element.dataset.humanoidMarkerTrack;}androidPortraitStart=-1;androidPortraitClock=0;androidGreetingRendered=false;androidApproachOrigin=undefined;routeReportSent=false;routeExecutionVerified=false;delete element.dataset.humanoidExecutionVerified;routeSamples=0;maxAnkleError=0;maxStanceError=0;maxSoleError=0;sampledSteps.clear();}
      humanoidContact.visible=false;
      if (humanoid) {
        humanoid.root.visible = portraitActive;
        const elapsed = androidPortraitClock;
        const greeting = introScene === 3;
        element.dataset.humanoidGreeting = greeting ? "true" : "false";
        if (humanoid.root.visible) {
          const command=humanoidMapCommand(finaleDecisionRef.current);
          if(!androidApproachOrigin){if(command){humanoid.root.position.set(command.start.x,0,command.start.z);humanoid.root.rotation.y=command.yaw;element.dataset.humanoidMapStart=[command.start.x,command.start.z].join(",");element.dataset.humanoidMapGoal=[command.goal.x,command.goal.z].join(",");}else{delete element.dataset.humanoidMapStart;delete element.dataset.humanoidMapGoal;}}
          const greetingPhase=!androidGreetingRendered;
          if(!androidApproachOrigin){androidApproachOrigin=humanoid.root.position.clone();visitorOriginYaw=humanoid.root.rotation.y;}
          const approachAuthorized=motionAllowed&&finaleDecisionRef.current?.status==="candidate";
          const predictedMarker=visitorTracker.predict(elapsed,.15),markerPosition=predictedMarker?.position;
          const attention=markerPosition?virtualCameraAttention(humanoid.root,new THREE.Vector3(markerPosition.x,markerPosition.y,markerPosition.z)):{horizontal:.35*Math.sin(elapsed*1.1),vertical:0};
          const routePlan=humanoidRouteRef.current;
          const routeActive=Boolean(routePlan&&approachAuthorized),routeWalking=Boolean(routeActive&&routePlan&&elapsed<routePlan.duration);
          const markerGreetingAllowed=visitorTracker.greetingAllowed(elapsed,humanoid.root.position);
          const greetingAuthorized=!cooperativeRef.current||routeExecutionVerified&&markerGreetingAllowed;
          element.dataset.humanoidPersonalSpace=markerGreetingAllowed?"observed-clearance":"not-authorized";
          const greetingActive=greeting&&greetingPhase&&!routeWalking&&greetingAuthorized;
          element.dataset.greetingActive=String(greetingActive);
          const greetingComplete=animateAndroid(humanoid,elapsed,attention.horizontal,greetingActive,false,approachAuthorized&&!routePlan,undefined,attention.vertical);
          if(routePlan&&routeActive){
            const sample=applyHumanoidRoute(humanoid,routePlan,elapsed);
            if(!routeReportSent){humanoid.root.updateMatrixWorld(true);routeSamples++;sampledSteps.add(sample.step);
             for(const [k,side] of ["l","r"].entries()){
              const ankle=humanoid.joints.get(side+"_ankle");let error=Infinity;
              if(ankle){ankle.node.getWorldPosition(ankleWorld);error=Math.hypot(ankleWorld.x-sample.feet[k].x,ankleWorld.y-(ANDROID_ANKLE_HEIGHT+sample.lift[k]),ankleWorld.z-sample.feet[k].z);}
              maxAnkleError=Math.max(maxAnkleError,error);if(sample.lift[k]===0)maxStanceError=Math.max(maxStanceError,error);
              maxSoleError=Math.max(maxSoleError,sampleAndroidSoleError(humanoid,sample,k,ankleWorld));
             }
            }
            element.dataset.humanoidRouteSteps=String(sample.step);
            element.dataset.humanoidRouteTotalSteps=String(routePlan.steps.length);
            if(!routeReportSent&&elapsed>=routePlan.duration){
              routeReportSent=true;
              const goal=routePlan.points[routePlan.points.length-1],target=mapToScene(goal.x,goal.y);
              const execution={elapsed,endpointErrorM:Math.hypot(humanoid.root.position.x-target.x,humanoid.root.position.z-target.z),steps:routePlan.steps.length,samples:routeSamples,maxAnkleErrorM:maxAnkleError,maxStanceErrorM:maxStanceError,maxSoleErrorM:maxSoleError,observedStepIndices:sampledSteps.size};
              routeExecutionVerified=sampledRouteAccepted(routePlan.steps.length,routePlan.duration,execution);
              element.dataset.humanoidExecutionVerified=String(routeExecutionVerified);
              window.dispatchEvent(new CustomEvent(HUMANOID_ROUTE_RESULT,{detail:execution}));
            }
          }
          if(greetingComplete)androidGreetingRendered=true;
          element.dataset.humanoidMotionDecision=approachAuthorized?"candidate":"hold";
          element.dataset.humanoidApproachDisplacementM=Math.hypot(humanoid.root.position.x-androidApproachOrigin.x,humanoid.root.position.z-androidApproachOrigin.z).toFixed(4);
          element.dataset.humanoidBehavior=!motionAllowed?"resting":(routeWalking||approachAuthorized&&!routePlan&&elapsed<DYNAMIC_APPROACH_DURATION)?"approaching":androidGreetingRendered?"attentive":greetingAuthorized?"greeting":"hold";
        }
        if(portraitActive){
          const p=humanoid.root.position;
          humanoidContact.position.set(p.x,.052,p.z);humanoidContact.visible=true;
          portraitKey.position.set(p.x+1.6,p.y+2.35,p.z+2.0);
          portraitTarget.position.set(p.x,p.y+1.30,p.z);
          portraitFill.position.set(p.x-1.25,p.y+1.55,p.z+1.4);
          portraitRim.position.set(p.x+.15,p.y+1.95,p.z-1.05);
          // The robot stands in the same daylight as the ground survey.
          // Subtle fill protects visor legibility without a studio-lit appearance.
          portraitKey.intensity=1.35;portraitFill.intensity=.8;portraitRim.intensity=.3;
        }
        element.dataset.humanoidLighting=portraitActive?"campus-daylight-with-soft-fill":"inactive";
        if(portraitActive&&humanoid.root.userData.balanceModel){element.dataset.humanoidBalance=String(humanoid.root.userData.balanceModel);element.dataset.humanoidSupport=String(humanoid.root.userData.support);element.dataset.humanoidZmp=[humanoid.root.userData.zmpX,humanoid.root.userData.zmpZ].map(v=>Number(v).toFixed(4)).join(",");}
        const head = humanoid.joints.get("neck_yaw")?.node;
        element.dataset.humanoidPosition = humanoid.root.position.toArray().map((value) => value.toFixed(2)).join(",");
        element.dataset.humanoidYaw = humanoid.root.rotation.y.toFixed(3);
        element.dataset.humanoidAttention = head?.quaternion.toArray().map((value) => value.toFixed(3)).join(",") ?? "untracked";
      }
      mobileContact.visible=false;
      if (mobileRig) {
        robot.visible = !introMode.current && slamActive && introScene !== 3;
        const seconds = motionAllowed ? (now - ambientStart) / 1000 : 0;
        let yaw = 0;
        let moving = false;
        if (slamActive && (physicalPose||slamPose)) {
          const pose = (physicalPose??slamPose)!;
          const world = mapToScene(pose.x,pose.y);
          robotTarget.set(world.x,0.04,world.z);
          yaw = -pose.a;
          moving = true;
        } else {
          const chapters = [[3.8, 2.4], [2.4, -1.6], [-2.4, 1.8], [3.2, -2.2], [-3.6, 0.4]];
          const waypoint = chapters[activeChapter] ?? chapters[0];
          robotTarget.set(waypoint[0], 0, waypoint[1]);
          moving = robot.position.distanceTo(robotTarget) > 0.08;
          yaw = moving ? -Math.atan2(robotTarget.x - robot.position.x, robotTarget.z - robot.position.z) : robot.rotation.y;
        }
        if(showSlamLab&&physicalPose){robot.position.copy(robotTarget);}
        else robot.position.lerp(robotTarget, 1 - Math.exp(-(slamActive ? 12 : 3.4) * dt));
        element.dataset.turtlebotPosition = [robot.position.x, robot.position.y, robot.position.z].map((v) => v.toFixed(2)).join(",");
        robotEuler.set(0, yaw, 0);
        robotQuaternion.setFromEuler(robotEuler);
        robot.quaternion.slerp(robotQuaternion, 1 - Math.exp(-(slamActive ? 12 : 3.4) * dt));
        if(showSlamLab&&physicalPose)robot.quaternion.copy(robotQuaternion);
        if (robot.visible) {
          animateTurtlebot3(mobileRig, seconds, moving, slamActive ? wheelAngles : undefined);
          mobileContact.position.set(robot.position.x,.052,robot.position.z);mobileContact.visible=showSlamLab;
        }
      }

      pointCloud.visible = introMode.current && (progress>=.12||pilotRef.current);
      beams.visible = introMode.current && (progress>=.43||pilotRef.current);
      surfaceMesh.visible=pointCloud.visible&&surfaceModeRef.current;
      if(surfaceMesh.visible&&voxelMap.evictions!==lastSurfaceEvictions){surfaceGeometry.setDrawRange(0,0);element.dataset.aerialSurfaceTriangles="0";}
      if (!introMode.current) spinRotors(now, ambientDroneFlying && motionAllowed ? 1 : 0);

      origin.set(0, 0.24, 0).applyQuaternion(drone.quaternion).add(drone.position);
      // Capture cadence follows mission mode, independently of display raster quality.
      // IMU/GNSS fusion stays active; the image worker processes bounded pairs when usable.
      if(introMode.current&&modelReady&&aerialEstimate&&motionAllowed&&!landed&&!flowFailed&&!referenceDialog.current?.open&&aerialEstimate.position.y>.25&&flightBody.simulationTime-lastFlowTime>=.25&&(!asyncAerialReadback||!previewReadPending)){
        const sensorStart=performance.now();
         lastFlowTime=flightBody.simulationTime;
        const oldTarget=renderer.getRenderTarget(),oldShadow=renderer.shadowMap.needsUpdate,oldAutoClear=renderer.autoClear;
        const oldViewport=renderer.getViewport(new THREE.Vector4()),oldScissor=renderer.getScissor(new THREE.Vector4()),oldScissorTest=renderer.getScissorTest();
        const droneVisible=drone.visible,cloudVisible=pointCloud.visible,beamVisible=beams.visible,surfaceVisible=surfaceMesh.visible;
        let restoreSceneMatrices:(()=>void)|undefined;
        try{
          drone.visible=false;pointCloud.visible=false;beams.visible=false;surfaceMesh.visible=false;
          // All optical passes in this synchronous submission batch share one scene pose.
          restoreSceneMatrices=freezeSensorSceneMatrices(scene);
          flowCamera.position.copy(drone.position);flowCamera.lookAt(drone.position.x,drone.position.y-1,drone.position.z);
          renderer.shadowMap.needsUpdate=false;
          renderer.setRenderTarget(flowTarget);renderer.setScissorTest(false);renderer.autoClear=true;
          if(aerialEstimate.position.y<=2.2){
            // Display-only near-ground capture; preserve all metric localization gates.
            if(previousFlow||visionPending||flowTracks)clearVision();
            const capturedAt=lastFlowTime;
            renderer.render(scene,flowCamera);countSensorDraw();
            if(asyncAerialReadback){
              queuePreviewRead(submitSensorRead(()=>renderer.readRenderTargetPixelsAsync(flowTarget,0,0,flowWidth,flowHeight,flowPixels)),()=>publishDownwardRgb(flowPixels,capturedAt,false),()=>{if(sensorState.current)sensorState.current.textContent="Camera readback unavailable";},.25);
            }else{
              renderer.readRenderTargetPixels(flowTarget,0,0,flowWidth,flowHeight,flowPixels);
              publishDownwardRgb(flowPixels,capturedAt,false);
            }
          }else if(asyncAerialReadback){
            // Distinct optical targets, captured at one simulation pose.
            const {capturedAt,pose,velocity,evaluationTruth,pose2SigmaM}=captureOpticalState(aerialEstimate,flightBody.position,lastFlowTime);
            const pairMaxAge=.65;
            const regularDepth=capturedAt-lastDepthFrame>=1;
            const pairedDepth=!!visionWorker&&!!previousFlow?.depthAnchor&&capturedAt-previousFlow.time<=pairMaxAge&&!visionBusy;
            const wantDepth=!depthFailed&&(regularDepth||pairedDepth);
            const wantForward=!forwardFailed&&capturedAt-lastForwardFrame>=1;
            const rgbRead=submitSensorRead(()=>{renderer.render(scene,flowCamera);countSensorDraw();return renderer.readRenderTargetPixelsAsync(flowTarget,0,0,flowWidth,flowHeight,flowPixels);});
            const depthRead=wantDepth?submitSensorRead(()=>{const read=renderLinearDepthAsync(renderer,scene,flowCamera,flowDepthTarget,depthMaterial,depthPacked,depthPixels,[sky]);countSensorDraw();return read;}):Promise.resolve(undefined);
            const forwardRead=wantForward?submitSensorRead(()=>{
              lastForwardFrame=capturedAt;
              forwardOffset.set(0,.35,-.18).applyQuaternion(drone.quaternion);
              forwardCamera.position.copy(drone.position).add(forwardOffset);forwardCamera.quaternion.copy(drone.quaternion);forwardCamera.updateMatrixWorld(true);
              renderer.setRenderTarget(forwardReadTarget);renderer.render(scene,forwardCamera);countSensorDraw();
              return renderer.readRenderTargetPixelsAsync(forwardReadTarget,0,0,flowWidth,flowHeight,forwardReadPixels);
            }):Promise.resolve(undefined);
            // Settle all channels even after a later submission fails.
            queuePreviewRead(Promise.allSettled([rgbRead,depthRead,forwardRead] as const),([rgb,depth,front])=>{
              const validDepth=depth.status==="fulfilled"?depth.value:undefined;
              if(wantDepth){
                if(validDepth){lastDepthFrame=capturedAt;publishDownwardDepth(validDepth,pose,capturedAt,pose2SigmaM);}
                else depthFailed=true;
              }
              if(wantForward){
                if(front.status==="fulfilled"){const ctx=forwardSensor.current?.getContext("2d");if(ctx)copySensorImage(ctx,forwardReadPixels,flowWidth,flowHeight);if(forwardState.current)forwardState.current.textContent=`Body-fixed RGB · t=${capturedAt.toFixed(1)} s`;}
                else{forwardFailed=true;if(forwardState.current)forwardState.current.textContent="Front camera unavailable";}
              }
              if(rgb.status!=="fulfilled"){clearVision();if(sensorState.current)sensorState.current.textContent="Camera readback unavailable";return;}
              publishDownwardRgb(flowPixels,capturedAt,true);
              const current:VisionFrame|undefined=visionWorker?{frame:grayscaleRGBA(flowPixels,flowWidth,flowHeight),time:capturedAt,height:pose.y,pose,evaluationTruth,depth:validDepth?.slice(),depthAnchor:!!validDepth&&regularDepth&&!pairedDepth}:undefined;
              if(previousFlow&&current&&visionWorker&&!visionBusy){
                const elapsed=current.time-previousFlow.time,height=(current.height+previousFlow.height)/2;
                if(elapsed>=.2&&elapsed<=pairMaxAge&&(!!current.depth&&!!previousFlow.depth||Math.abs(current.height-previousFlow.height)<.045*height&&Math.abs(velocity.y)<.45)){
                  const prediction=predictedImageShift(previousFlow.pose,current.pose,flowFocal);
                  const predictedX=prediction?.x??0,predictedY=prediction?.y??0,id=++visionSequence;
                  const priorDelta={x:current.pose.x-previousFlow.pose.x,y:current.pose.y-previousFlow.pose.y,z:current.pose.z-previousFlow.pose.z};
                  visionPending={id,frame:current.frame,rgb:flowPixels.slice(),time:current.time,height,elapsed,expected:{x:priorDelta.x/elapsed,z:priorDelta.z/elapsed},evaluationTruthVelocity:{x:(current.evaluationTruth.x-previousFlow.evaluationTruth.x)/elapsed,z:(current.evaluationTruth.z-previousFlow.evaluationTruth.z)/elapsed},pairedDepth:!!current.depth&&!!previousFlow.depth};visionBusy=true;
                  const request:AerialVisionRequest={id,previous:previousFlow.frame,current:current.frame,predictedX,predictedY,previousDepth:previousFlow.depth,currentDepth:current.depth,focalPixels:flowFocal,priorDelta};
                  visionWorker.postMessage(request);
                }
              }
              previousFlow=current;
            },()=>{clearVision();if(sensorState.current)sensorState.current.textContent="Camera readback unavailable";});
          }else{
          renderer.render(scene,flowCamera);countSensorDraw();
          renderer.readRenderTargetPixels(flowTarget,0,0,flowWidth,flowHeight,flowPixels);
          publishDownwardRgb(flowPixels,lastFlowTime,true);
          const current:VisionFrame|undefined=visionWorker?{frame:grayscaleRGBA(flowPixels,flowWidth,flowHeight),time:lastFlowTime,height:aerialEstimate.position.y,pose:{...aerialEstimate.position},evaluationTruth:{...flightBody.position}}:undefined;
          const regularDepth=lastFlowTime-lastDepthFrame>=1;
          const pairedDepth=!!current&&!!previousFlow?.depthAnchor&&current.time-previousFlow.time<=.65&&!visionBusy;
          if(!depthFailed&&(regularDepth||pairedDepth)){
            lastDepthFrame=lastFlowTime;
            try{
              renderLinearDepth(renderer,scene,flowCamera,flowTarget,depthMaterial,depthPacked,depthPixels,[sky]);countSensorDraw();
              // Retain occasional synchronized RGB-D pairs even in adaptive 1× quality.
              // The paired capture is bounded by the regular depth cadence.
              if(current){current.depth=depthPixels.slice();current.depthAnchor=regularDepth&&!pairedDepth;}
              publishDownwardDepth(depthPixels,aerialEstimate.position,lastFlowTime,2*Math.sqrt(Math.max(aerialEstimate.covariance[0][0],aerialEstimate.covariance[2][0])));
            }catch{depthFailed=true;}
          }
          if(previousFlow&&current&&visionWorker&&!visionBusy){
            const elapsed=current.time-previousFlow.time,height=(current.height+previousFlow.height)/2;
            if(elapsed>=.2&&elapsed<=.65&&(!!current.depth&&!!previousFlow.depth||Math.abs(current.height-previousFlow.height)<.045*height&&Math.abs(aerialEstimate.velocity.y)<.45)){
              const prediction=predictedImageShift(previousFlow.pose,current.pose,flowFocal);
              const predictedX=prediction?.x??0,predictedY=prediction?.y??0,id=++visionSequence;
              const priorDelta={x:current.pose.x-previousFlow.pose.x,y:current.pose.y-previousFlow.pose.y,z:current.pose.z-previousFlow.pose.z};
              visionPending={id,frame:current.frame,rgb:flowPixels.slice(),time:current.time,height,elapsed,expected:{x:priorDelta.x/elapsed,z:priorDelta.z/elapsed},evaluationTruthVelocity:{x:(current.evaluationTruth.x-previousFlow.evaluationTruth.x)/elapsed,z:(current.evaluationTruth.z-previousFlow.evaluationTruth.z)/elapsed},pairedDepth:!!current.depth&&!!previousFlow.depth};visionBusy=true;
              const request:AerialVisionRequest={id,previous:previousFlow.frame,current:current.frame,predictedX,predictedY,previousDepth:previousFlow.depth,currentDepth:current.depth,focalPixels:flowFocal,priorDelta};
              visionWorker.postMessage(request);
            }
          }
          previousFlow=current;
          // Independent body-fixed front optics, sharing the bounded render target.
          // It never feeds the downward optical-flow estimator.
          // On constrained GPUs, stagger the independent forward and dense-depth readbacks.
           if(!forwardFailed&&lastFlowTime-lastForwardFrame>=1){
            lastForwardFrame=lastFlowTime;
            try{
              forwardOffset.set(0,.35,-.18).applyQuaternion(drone.quaternion);
              forwardCamera.position.copy(drone.position).add(forwardOffset);
              forwardCamera.quaternion.copy(drone.quaternion);forwardCamera.updateMatrixWorld(true);
              renderer.render(scene,forwardCamera);countSensorDraw();renderer.readRenderTargetPixels(flowTarget,0,0,flowWidth,flowHeight,flowPixels);
              const ctx=forwardSensor.current?.getContext("2d");if(ctx){copySensorImage(ctx,flowPixels,flowWidth,flowHeight);if(forwardState.current)forwardState.current.textContent=`Body-fixed RGB · t=${lastFlowTime.toFixed(1)} s`;}
            }catch{forwardFailed=true;if(forwardState.current)forwardState.current.textContent="Front camera unavailable";}
          }
          }
        }catch{flowFailed=true;visionWorker?.terminate();visionWorker=undefined;visionBusy=false;clearVision();}
        finally{
          restoreSceneMatrices?.();
          renderer.setRenderTarget(oldTarget);renderer.setViewport(oldViewport);renderer.setScissor(oldScissor);renderer.setScissorTest(oldScissorTest);renderer.autoClear=oldAutoClear;renderer.shadowMap.needsUpdate=oldShadow;
          drone.visible=droneVisible;pointCloud.visible=cloudVisible;beams.visible=beamVisible;surfaceMesh.visible=surfaceVisible;
          aerialSensorCpuMs=performance.now()-sensorStart;
        }
      }else if(!introMode.current||aerialEstimate&&aerialEstimate.position.y<=2.2){if(previousFlow||visionPending||flowTracks)clearVision();}
      if(landed||!motionAllowed||referenceDialog.current?.open){if(previousFlow||visionPending||flowTracks)clearVision();}
      if(visionLastTime!==-Infinity&&flightBody.simulationTime-visionLastTime>2.5){flowTracks=0;visionAccepted=false;visionLastTime=-Infinity;showRawVision();if(flowEvidenceLabel.current)flowEvidenceLabel.current.textContent="Last RGB · previous tracks expired";}
      if(introMode.current&&(flowFailed||landed||!aerialEstimate||aerialEstimate.position.y<=2.2)){const depth=aerialDepth.current;if(depth&&depth.dataset.depthPixels!=="0"){depth.getContext("2d")?.clearRect(0,0,depth.width,depth.height);depth.dataset.depthPixels="0";}const front=forwardSensor.current;if(front&&front.dataset.sensorFrame!=="unavailable"){front.getContext("2d")?.clearRect(0,0,front.width,front.height);front.dataset.sensorFrame="unavailable";}if(forwardState.current)forwardState.current.textContent=landed?"Landed":flowFailed?"Front camera unavailable":"Awaiting altitude";if(flowFailed||landed||!aerialEstimate||aerialEstimate.position.y<=.25){const c=sensorCamera.current;if(c)c.dataset.sensorFrame=lastDownwardRgb?"retained":"unavailable";if(sensorState.current)sensorState.current.textContent=lastDownwardRgb?`Last RGB · t=${lastDownwardTime.toFixed(1)} s · ${landed?"landed":flowFailed?"camera unavailable":"near ground"}`:flowFailed?"Camera unavailable":landed?"Landed":"Awaiting first camera frame";}}
      element.dataset.visualTracking=flowFailed||visionUnavailable?"unavailable":flowTracks>0?"tracked":visionPending?"processing":"waiting-for-texture";
      element.dataset.visualFused=String(visionAccepted);
      element.dataset.visualTracks=String(flowTracks);
      campusEvidence.localizationEvaluation=summarizeAerialEvaluation(aerialEvaluation);
      element.dataset.aerialLocalizationEvaluation=JSON.stringify(campusEvidence.localizationEvaluation);
      element.dataset.visualUpdates=String(aerialEstimate?.visualUpdates??0);campusEvidence.visualUpdates=aerialEstimate?.visualUpdates??0;campusEvidence.rgbdTranslationPairs=rgbdTranslationPairs;campusEvidence.rgbdVelocityUpdates=rgbdVelocityUpdates;
      campusEvidence.visualPairsProcessed=visionPairs;campusEvidence.visualMatchedPairs=visionMatchedPairs;campusEvidence.visualLate=visionLate;campusEvidence.visualInnovationRejected=visionInnovationRejected;campusEvidence.visualInvalid=visionInvalid;
      if (introMode.current && modelReady && aerialEstimate && !landed && (pointCloud.visible || (mappedReady && flightBody.simulationTime>0 && drone.position.y>.45)) && flightBody.simulationTime - lastScan > 0.12 && (motionAllowed || pointCount === 0)) {
        const lidarStart=performance.now();
        // Raycasting needs current world transforms only when a scan is due.
        scene.updateMatrixWorld(true);
        lastScan = flightBody.simulationTime;
        scanNumber++;
        const scanSurfaces=surfaces.filter(surface=>{for(let node:THREE.Object3D|null=surface;node;node=node.parent)if(!node.visible)return false;return true;});
        const query=createSensorRayQuery(scanSurfaces);
        const activeBeams=beamsPerScan;
        scanRanges.fill(NaN);
        for (let index = 0; index < activeBeams; index += 1) {
          // Interleaved downward channels with rotating azimuth, not a certified hardware model.
          const angle = (Math.floor(index/scanChannels)*scanChannels+index%scanChannels)*Math.PI*2/activeBeams + scanNumber*.381966;
          const spread = [0.18,.42,.75,1.15][index%scanChannels];
          localDirection.set(Math.cos(angle) * spread, -1, Math.sin(angle) * spread).normalize();
          direction.copy(localDirection).applyQuaternion(drone.quaternion);
          raycaster.set(origin, direction);
          scanHits.length=0;
          const hits = query.intersect(raycaster,scanHits);
          if (hits[0]) architectureHits += 1;
          const point = hits[0]?.point ?? raycaster.ray.intersectPlane(groundPlane, hitPoint);
          if (!point || origin.distanceTo(point) > AERIAL_SENSOR_RANGE || origin.distanceTo(point)<.12) {
            missedReturns++;
            rayData.set([origin.x,origin.y,origin.z,origin.x,origin.y,origin.z], index*6);
            continue;
          }
          const measuredRange=THREE.MathUtils.clamp(origin.distanceTo(point)+rangeNoise(),.12,AERIAL_SENSOR_RANGE);
          scanRanges[index]=measuredRange;lastRangeReturn=lastScan;
          measuredPoint.copy(origin).addScaledVector(direction,measuredRange);
          rayData.set([origin.x,origin.y,origin.z,measuredPoint.x,measuredPoint.y,measuredPoint.z],index*6);
          // The raycast belongs to the sensor simulator; reconstruction uses
          // only measured range and the independent navigation estimate.
          const reconstructed=estimatedReturn(aerialEstimate,{x:0,y:.24,z:0},localDirection,measuredRange);
          recordCampusReturn(campusEvidence,reconstructed.x,reconstructed.y,reconstructed.z,scanNumber);
          if(campusEvidence.localRegistration&&accumulateRegisteredGroundReturn(retainedLocalPrior,reconstructed.x,reconstructed.y,reconstructed.z,campusEvidence.localRegistration))retainedLocalCells++;
          aerialExploration?.observe(reconstructed,flightBody.simulationTime);
          if(registeredAerialMap)registeredAerialMap.observe(reconstructed,flightBody.simulationTime,2*Math.sqrt(Math.max(aerialEstimate.covariance[0][0],aerialEstimate.covariance[2][0])),"range");
          const slot=insertVoxelReturn(voxelMap,reconstructed.x,reconstructed.y,reconstructed.z,{source:"range",time:flightBody.simulationTime,pose2SigmaM:2*Math.sqrt(Math.max(aerialEstimate.covariance[0][0],aerialEstimate.covariance[2][0]))});
          if(slot>=0){
            pointColor.setHSL(.55-.43*THREE.MathUtils.clamp(pointPositions[slot*3+1]/18,0,1),.65,.59);
            pointColors.set([pointColor.r,pointColor.g,pointColor.b],slot*3);
          }
          pointCount=voxelMap.count;
        }
        lidarCandidates=query.candidatesTested;lidarPotential=query.potentialTests;lidarBoundsTests+=query.boundsTests;
        element.dataset.lidarRayCandidates=String(lidarCandidates);
        element.dataset.lidarRayPotential=String(lidarPotential);
        const rangeContext=rangeCanvas.current?.getContext("2d");
        if(rangeContext){const summary=drawAerialRangeRaster(rangeContext,scanRanges.subarray(0,activeBeams),scanChannels,AERIAL_SENSOR_RANGE);rangeContext.canvas.dataset.sensorFrame="available";if(rangeState.current)rangeState.current.textContent=summary.hits?`${summary.hits}/${activeBeams} returns · ${summary.min?.toFixed(1)}–${summary.max?.toFixed(1)} m`:`0/${activeBeams} returns`;}
        pointGeometry.attributes.position.needsUpdate = true;
        pointGeometry.attributes.color.needsUpdate = true;
        pointGeometry.setDrawRange(0, pointCount);
        if(surfaceMesh.visible&&(voxelMap.evictions!==lastSurfaceEvictions||scanNumber-lastSurfaceScan>=(reducedResolution?8:4))){
          lastSurfaceScan=scanNumber;lastSurfaceEvictions=voxelMap.evictions;
          const indices=buildObservedSurface(voxelMap,reducedResolution?8000:24000);
          (surfaceIndices.array as Uint32Array).set(indices);surfaceIndices.needsUpdate=true;surfaceGeometry.setDrawRange(0,indices.length);
          element.dataset.aerialSurfaceTriangles=String(indices.length/3);
        }
        element.dataset.pointCloudSamples = String(pointCount);
        element.dataset.aerialRawReturns=String(voxelMap.returns);
        const mapSummary=summarizeVoxelEvidence(voxelMap);
        element.dataset.mappingRgbdOnly=String(mapSummary.rgbdOnly);element.dataset.mappingRangeOnly=String(mapSummary.rangeOnly);element.dataset.mappingMixed=String(mapSummary.mixed);element.dataset.mappingUnknown=String(mapSummary.unknown);element.dataset.mappingEvictions=String(mapSummary.evictions);
        if(mappingStatus.current)mappingStatus.current.textContent=`${mapSummary.retained.toLocaleString("en-US")} retained · ${mapSummary.mixed} observed by both · ${mapSummary.evictions} evictions`;
        element.dataset.aerialVoxelResolution=String(voxelMap.resolution);
        element.dataset.architectureHits = String(architectureHits);
        element.dataset.lidarMissedReturns=String(missedReturns);
        element.dataset.lidarScanCount=String(scanNumber);
        if(Number.isFinite(lastRangeReturn))element.dataset.lastRangeReturnSeconds=String(lastRangeReturn);
        element.dataset.retainedLocalPriorCells=String(retainedLocalCells);
        rayGeometry.setDrawRange(0,activeBeams*2);
        rayGeometry.attributes.position.needsUpdate = true;
        lidarCpuMs=performance.now()-lidarStart;
      }
      acquireLandingFootprint("periodic");
       if(introMode.current&&now-lastMissionMap>=200){
        lastMissionMap=now;
        if(aerialEstimate&&flightBody.simulationTime-lastTrackTime>=.2){
          lastTrackTime=flightBody.simulationTime;
          estimatedTrack.push({x:aerialEstimate.position.x,z:aerialEstimate.position.z});truthTrack.push({x:drone.position.x,z:drone.position.z});
          if(estimatedTrack.length>1200){estimatedTrack.shift();truthTrack.shift();}
        }
        const ctx=missionMap.current?.getContext("2d");if(ctx){
          const time=flightBody.simulationTime;
          const showExperiment=avoidanceRef.current&&avoidanceWasActive&&!pilotRef.current;
          const experiment=showExperiment?{path:voxelPlanningRef.current&&time-voxelPlanTime<=.45?voxelPlan?.path??[]:[],predictions:predictiveTrackingRef.current?tracks.filter(track=>track.moving&&track.hits>=3&&time>=track.time&&time-track.time<=.6).map(track=>({position:track.position,end:{x:track.position.x+track.velocity.x*TRACK_HORIZON_SECONDS,z:track.position.z+track.velocity.z*TRACK_HORIZON_SECONDS}})):[]}:undefined;
          drawMissionMinimap(ctx,surveyRoute,surveyIndex,aerialEstimate?.position,pointPositions,pointCount,campusEvidence.footprint?.points,estimatedTrack,truthTrack,experiment);
        }
        if(landingSurvey&&aerialEstimate&&!landingCommitted&&Math.hypot(aerialEstimate.position.x-landingSurvey.origin.x,aerialEstimate.position.z-landingSurvey.origin.z)<12&&lastDepthFrame===lastFlowTime&&lastDepthFrame!==lastLandingAssessmentScan){lastLandingAssessmentScan=lastDepthFrame;campusEvidence.landing=landingSurvey.assess(2*Math.sqrt(Math.max(aerialEstimate.covariance[0][0],aerialEstimate.covariance[2][0])));}
         if(navigationState.current&&aerialEstimate){const p=aerialEstimate.position;navigationState.current.textContent=`Pose error ${Math.hypot(p.x-drone.position.x,p.y-drone.position.y,p.z-drone.position.z).toFixed(2)} m · modeled 2σ ${ (2*Math.sqrt(Math.max(...aerialEstimate.covariance.map(p=>p[0])))).toFixed(2)} m · modeled ${flightBody.electricalPowerW.toFixed(0)} W / ${flightBody.energyUsedWh.toFixed(2)} Wh · ${Math.max(0,100*(1-flightBody.energyUsedWh/MODEL_BATTERY_WH)).toFixed(1)}% of assumed 75 Wh · landing ${campusEvidence.landing?.status??"awaiting evidence"}${cooperativeRef.current?" (selection enabled)":" (advisory)"}${aerialExploration?` · exploration ${element.dataset.aerialExplorationState??"takeoff"} · ${element.dataset.aerialExplorationObservedColumns??"0"} observed columns · ${element.dataset.aerialExplorationGoals??"0"} inspection goals`:""}`;}
      }
      // Check physical bounds before temporarily changing the display pose.
      // Do not interpolate manual, cooperative, landed or stationary scenes.
      let physicalDroneCollision="none";
      if(drone.visible&&droneLocalBounds){drone.updateWorldMatrix(true,false);droneBounds.copy(droneLocalBounds).applyMatrix4(drone.matrixWorld);physicalDroneCollision=obstacles.find(o=>intersectsObstacle(droneBounds,o))?.name??"none";}
      if(introMode.current&&drone.visible&&!pilotRef.current&&!cooperativeRef.current&&!landed&&lastFlightFrame&&motionAllowed&&!referenceDialog.current?.open){
        renderPose.apply(drone,surveyClock.remainder/SURVEY_CONTROL_STEP);
      }else renderPose.reset();
      try{
      if (introMode.current && pilotRef.current) {
        const mode=cameraRef.current;
        if(mode==="orbit")pilotOrbit+=dt*.48;
        else if(mode==="front")pilotOrbit=-pilotYaw-Math.PI/2;
        else if(mode==="left")pilotOrbit=Math.PI-pilotYaw;
        else if(mode==="right")pilotOrbit=-pilotYaw;
        else if(mode==="free")pilotOrbit=freeOrbit.current.yaw;
        else pilotOrbit=Math.PI/2-pilotYaw;
        if(mode==="campus"&&mappedReady){
          const distance=campusFrameDistance(campusOverviewRadius,camera.fov,camera.aspect);
          const requiredFar=distance+campusOverviewRadius*3;
          if(camera.far<requiredFar){camera.far=requiredFar;camera.updateProjectionMatrix();}
          cameraGoal.set(campusOverview.x,campusOverview.y+distance,campusOverview.z+.01);
        }else if(mode==="top"||mode==="campus")cameraGoal.set(drone.position.x,drone.position.y+Math.max(15,mappedReady?flightLimit*.85:15),drone.position.z+.01);
        else if(mode==="onboard"){
          // Camera mount follows body translation; a stabilized horizon does
          // not inherit full roll/pitch from the vehicle.
          gimbalOffset.set(0,.35,-.18).applyQuaternion(drone.quaternion);
          cameraGoal.copy(drone.position).add(gimbalOffset);
        }
        else {
          const pitch=mode==="free"?freeOrbit.current.pitch:0.42;
          const radius=mode==="third"?4.5:8;
          cameraGoal.set(drone.position.x+Math.cos(pilotOrbit)*radius*Math.cos(pitch),drone.position.y+radius*Math.sin(pitch),drone.position.z+Math.sin(pilotOrbit)*radius*Math.cos(pitch));
        }
        if(cameraClear(cameraGoal)){
          if(mode==="onboard"&&onboardActive)camera.position.copy(cameraGoal);
          else camera.position.lerp(cameraGoal,1-Math.exp(-5*dt));
        }
        if(mode==="onboard"){
          gimbalLook.set(camera.position.x-Math.sin(pilotYaw)*10,camera.position.y-1,camera.position.z-Math.cos(pilotYaw)*10);
          camera.lookAt(gimbalLook);
          if(!onboardActive)gimbalHeading.copy(camera.quaternion);
          else gimbalHeading.slerp(camera.quaternion,1-Math.exp(-8*cameraDt));
          camera.quaternion.copy(gimbalHeading);onboardActive=true;
        }
        else {
          onboardActive=false;
          if(mode==="campus"&&mappedReady)camera.lookAt(campusOverview);
          else camera.lookAt(drone.position.x,drone.position.y,drone.position.z);
        }
        element.dataset.flightCamera=mode==="campus"&&mappedReady?"campus-overview":mode;
        element.closest(".pg-campus-flight")?.setAttribute("data-camera-composition",mode==="campus"&&mappedReady?"campus-overview":"aircraft-follow");
        element.dataset.flightControl="manual";
      } else if (introMode.current) {
        onboardActive=false;
        const trackingDt=flightTrackingElapsed(cameraDt,flightBody.simulationTime-flightTimeBeforeFrame);
        // Direct the presentation independently of the fixed-step aircraft dynamics.
        // Close takeoff, elevated campus reveal, lateral survey and close landing.
        // All proposed eyes still pass the existing visibility and motion bounds.
        const altitudeBlend=THREE.MathUtils.smootherstep(drone.position.y,1.2,5.5);
        const landingBlend=THREE.MathUtils.smootherstep(progress,.85,.94);
        const blend=mappedReady?Math.max(altitudeBlend,landingBlend):0;
        const opening=1-THREE.MathUtils.smootherstep(progress,.025,.13);
        const reveal=THREE.MathUtils.smootherstep(progress,.10,.26)*(1-THREE.MathUtils.smootherstep(progress,.38,.55));
        const landingClose=THREE.MathUtils.smootherstep(progress,.82,.97);
        element.dataset.cinematicShot=progress<.10?"takeoff":progress<.55?"campus-reveal":progress<.82?"survey":"landing";
        element.parentElement?.setAttribute("data-cinematic-shot",element.dataset.cinematicShot);
        // Chase from the actual direction of travel. During vertical segments retain the last heading.
        if(Math.hypot(surveyVelocity.x,surveyVelocity.z)>.4){
          nextDirection.set(-surveyVelocity.x,0,-surveyVelocity.z).normalize();
          // Interpolate the heading angle, not opposing direction vectors.
          // A 180-degree reversal must rotate continuously rather than flip.
          const headingAngle=Math.atan2(cameraHeading.x,cameraHeading.z);
          const targetAngle=Math.atan2(nextDirection.x,nextDirection.z);
          const difference=Math.atan2(Math.sin(targetAngle-headingAngle),Math.cos(targetAngle-headingAngle));
          const angle=headingAngle+difference*(1-Math.exp(-1.6*trackingDt));
          cameraHeading.set(Math.sin(angle),0,Math.cos(angle));
        }
        const aspectAllowance=THREE.MathUtils.clamp(1/Math.max(.5,camera.aspect),1,1.4);
        const chaseDistance=THREE.MathUtils.lerp(5.2,3.4,opening)*aspectAllowance;
        const chaseHeight=THREE.MathUtils.lerp(2.6,1.05,opening);
        const sideOffset=THREE.MathUtils.lerp(1.6,1.15,opening);
        cameraGoal.set(drone.position.x+cameraHeading.x*chaseDistance+cameraHeading.z*sideOffset,drone.position.y+chaseHeight,drone.position.z+cameraHeading.z*chaseDistance-cameraHeading.x*sideOffset);
        // Reserve the caption's actual screen area on compact displays.
        if(now-lastCaptionMeasure>250){
          lastCaptionMeasure=now;
          const panel=captionPanel?.getBoundingClientRect(),viewport=element.getBoundingClientRect();
          captionTopFraction=panel&&viewport.height>0?THREE.MathUtils.clamp((panel.top-viewport.top)/viewport.height,.25,1):1;
        }
        const mobileOffset=camera.aspect<.8?THREE.MathUtils.clamp((.62-captionTopFraction)*5+1.05,1.05,2.1):.65;
        cinematicLook.set(drone.position.x,drone.position.y-mobileOffset,drone.position.z);
        if(blend>0){
          // Use the nearest point of the mapped bounds rather than a radial
          // vector to the campus centre. This stays nearly normal to each facade.
          const facadeX=THREE.MathUtils.clamp(drone.position.x,campusFramingBounds.min.x,campusFramingBounds.max.x);
          const facadeZ=THREE.MathUtils.clamp(drone.position.z,campusFramingBounds.min.z,campusFramingBounds.max.z);
          outwardCamera.set(drone.position.x-facadeX,0,drone.position.z-facadeZ).normalize();
          if(outwardCamera.lengthSq()>.5){
            if(smoothOutward.lengthSq()<.5)smoothOutward.copy(outwardCamera);
            else{
              const from=Math.atan2(smoothOutward.x,smoothOutward.z),to=Math.atan2(outwardCamera.x,outwardCamera.z);
              const delta=Math.atan2(Math.sin(to-from),Math.cos(to-from));
              const angle=from+THREE.MathUtils.clamp(delta,-.85*cameraDt,.85*cameraDt);
              smoothOutward.set(Math.sin(angle),0,Math.cos(angle));
            }
          }
          outwardCamera.copy(smoothOutward);
          // A continuous dolly-out establishes the building and landscape before
          // returning to a more intimate tracking shot. Keep the aircraft as
          // the subject, with the campus entering the composition behind it.
          const contextBlend=Math.sin(Math.PI*THREE.MathUtils.smoothstep(progress,.18,.84))**2;
          const wideDistance=THREE.MathUtils.clamp(campusOverviewRadius*.36,11,19);
          const exteriorDistance=THREE.MathUtils.lerp(5.6+1.5*contextBlend,wideDistance,reveal)*(1-.38*landingClose)*aspectAllowance;
          const exteriorHeight=THREE.MathUtils.lerp(1.6+.95*contextBlend,Math.min(wideDistance*.58,4.4),reveal)*(1-.55*landingClose);
          const lateral=1.5*Math.sin(Math.PI*THREE.MathUtils.smoothstep(progress,.48,.8))*(1-landingClose);
          cameraGoal.x=THREE.MathUtils.lerp(cameraGoal.x,drone.position.x+outwardCamera.x*exteriorDistance+outwardCamera.z*lateral,blend);
          cameraGoal.z=THREE.MathUtils.lerp(cameraGoal.z,drone.position.z+outwardCamera.z*exteriorDistance-outwardCamera.x*lateral,blend);
          cameraGoal.y=THREE.MathUtils.lerp(cameraGoal.y,drone.position.y+exteriorHeight,blend);
          // Shift the composition gently toward the campus without abandoning
          // the tracked aircraft or bypassing the existing framing guard.
          cinematicLook.x=THREE.MathUtils.lerp(cinematicLook.x,campusOverview.x,.12*reveal*blend);
          cinematicLook.z=THREE.MathUtils.lerp(cinematicLook.z,campusOverview.z,.12*reveal*blend);
        }
        if((!cameraInitialized||!cameraGeometryReady)&&modelReady&&mappedReady&&!!start){
          // Geometry arrives asynchronously. Establish a valid eye before the first mapped frame.
          safeCameraEye.copy(cameraGoal);
          if(liftCameraUntilClear(safeCameraEye,3)){
            cameraGeometryReady=true;
            camera.position.copy(safeCameraEye);previousCamera.copy(safeCameraEye);cinematicTarget.copy(cinematicLook);
          }
        }
        // Feed forward actual aircraft translation before damping the relative offset.
        // A camera damped in world coordinates lags far behind accelerated previews.
        if(renderedFlightPose&&drone.visible){
          flightDelta.subVectors(drone.position,previousFlightPosition);
          cameraCandidate.copy(camera.position).add(flightDelta);
          if(cameraClear(cameraCandidate))camera.position.copy(cameraCandidate);
        }
        if(liftCameraUntilClear(cameraGoal,3))camera.position.lerp(cameraGoal,1-Math.exp(-2.8*trackingDt));
        cinematicTarget.copy(cinematicLook);
        camera.lookAt(cinematicTarget);
        element.dataset.flightCamera=blend>.98?"campus-low-lap":"cinematic-follow";
        element.dataset.overviewBlend=blend.toFixed(3);
        element.parentElement?.setAttribute("data-camera-composition","aircraft-follow");
      } else if (slamActive && introScene === 3 && humanoid) {
        element.dataset.storyScene = "humanoid";
        element.dataset.cameraSubject = "humanoid";
        // Keep the entire figure in view through the final greeting. A restrained
        // dolly preserves the projected click target and space for the bottom caption.
        const framing=Math.max(1,.70/Math.max(.40,camera.aspect));
        const radius=(storyMode?3.45:3.15)*framing;
        const portraitOrigin=humanoidRouteRef.current?humanoid.root.position:androidApproachOrigin??humanoid.root.position;
        const facing=humanoid.root.rotation.y;
        // A modest three-quarter portrait, still subject to all existing camera clearance checks.
        const portraitAngle=facing+(storyMode&&camera.aspect>1.1?.18:0);
        cameraGoal.set(portraitOrigin.x+Math.sin(portraitAngle)*radius,1.48,portraitOrigin.z+Math.cos(portraitAngle)*radius);
        // Choose a clear eye around the actual map-command start; never move the robot to fit the camera.
        if(!cameraClear(cameraGoal)){
          const fallbackRadius=4.2*Math.max(1,1.0/Math.max(.5,camera.aspect));
          for(const angle of [facing,facing+Math.PI/2,facing-Math.PI/2,facing+Math.PI]){cameraGoal.set(portraitOrigin.x+Math.sin(angle)*fallbackRadius,1.82,portraitOrigin.z+Math.cos(angle)*fallbackRadius);if(cameraClear(cameraGoal))break;}
        }
        // The SLAM-to-portrait transition is a scene cut, not a dolly through campus walls.
        if(wasSlamView&&cameraClear(cameraGoal)){camera.position.copy(cameraGoal);previousCamera.copy(cameraGoal);}
        else camera.position.lerp(cameraGoal, 1 - Math.exp(-3.1 * dt));
        cinematicLook.set(humanoid.root.position.x,.98,humanoid.root.position.z);
        element.dataset.humanoidFraming="full-body";
        if(wasSlamView)cinematicTarget.copy(cinematicLook);
        else cinematicTarget.lerp(cinematicLook,1-Math.exp(-3.2*dt));
        camera.lookAt(cinematicTarget);
        sun.intensity += (2.9-sun.intensity)*(1-Math.exp(-2*cameraDt));
      } else if (slamActive && mobileRig) {
        element.dataset.storyScene = "slam";
        element.dataset.cameraSubject = "turtlebot3";
        const heading=physicalPose?.a ?? slamPose?.a ?? 0;
        if(slamCameraMode==="orbit")orbitAngle+=dt*0.48;
        else if(slamCameraMode==="follow"||slamCameraMode==="rear")orbitAngle=heading+Math.PI;
        else if(slamCameraMode==="front")orbitAngle=heading;
        else if(slamCameraMode==="left")orbitAngle=heading-Math.PI/2;
        else if(slamCameraMode==="right")orbitAngle=heading+Math.PI/2;
        if(slamCameraMode==="top")cameraGoal.set(robot.position.x,6.8,robot.position.z+0.01);
        else {
          const pitch=slamCameraMode==="free"?orbitPitch:0.65;
          const radius=slamCameraMode==="follow"||slamCameraMode==="rear"?2.7:3.2;
          cameraGoal.set(robot.position.x+Math.cos(orbitAngle)*Math.cos(pitch)*radius,0.7+Math.sin(pitch)*radius,robot.position.z+Math.sin(orbitAngle)*Math.cos(pitch)*radius);
        }
        // A collision-free eye can still be on the wrong side of a facade.
        slamViewTarget.set(robot.position.x,.40,robot.position.z);
        if(cameraGoal.z < -2.35) cameraGoal.y=Math.max(cameraGoal.y,3.8);
        const view=findSlamEye(slamViewEye,slamViewTarget,cameraGoal,cameraClear,slamViewSample);
        element.dataset.slamViewFallback=view;
        if(view!=="blocked"){
          cameraCandidate.copy(camera.position).lerp(slamViewEye,1-Math.exp(-4.5*dt));
          // Virtual camera cut on scene entry or blocked interpolation.
          if(!wasSlamView||!clearView(cameraCandidate,slamViewTarget,cameraClear,slamViewSample)||
             !clearView(camera.position,cameraCandidate,cameraClear,slamViewSample)){
            camera.position.copy(slamViewEye);
          }else camera.position.copy(cameraCandidate);
          previousCamera.copy(camera.position);
          cameraInitialized=true;
        }
        cinematicTarget.copy(slamViewTarget);
        camera.lookAt(cinematicTarget);
        element.dataset.slamCamera=slamCameraMode;
        sun.intensity += (2.75-sun.intensity)*(1-Math.exp(-2*cameraDt));
      } else {
        element.dataset.storyScene = "homepage";
        element.dataset.cameraSubject = "campus";
        const perspective = (activeChapter - 2) * 0.22;
        cameraGoal.set(perspective, 3.8, 11);
        camera.position.lerp(cameraGoal, 1-Math.exp(-1.52*cameraDt));
        camera.lookAt((activeChapter - 2) * 0.066, 1.3 + Math.sin(activeChapter * 0.7) * 0.05, 0);
        sun.intensity += (2.8+activeChapter*.07-sun.intensity)*(1-Math.exp(-2*cameraDt));
      }
      let droneCollision = physicalDroneCollision;
      if (drone.visible && droneLocalBounds) {
        // Only the drone world matrix is needed for this collision probe.
        // WebGLRenderer updates the scene before rendering below.
        drone.updateWorldMatrix(true, false);
        droneBounds.copy(droneLocalBounds).applyMatrix4(drone.matrixWorld);
        if(droneCollision==="none")droneCollision = obstacles.find((obstacle) => intersectsObstacle(droneBounds,obstacle))?.name ?? "none";
      }
      const inSlamView=!introMode.current&&slamActive&&introScene!==3&&Boolean(mobileRig);
      // A sweep must begin outside obstacles. An invalid previous eye cannot
      // be used as the anchor, otherwise every subsequent frame remains trapped.
      if(cameraInitialized&&!cameraClear(previousCamera)){
        cameraRecoveryEye.copy(camera.position);
        if(liftCameraUntilClear(cameraRecoveryEye,4)){camera.position.copy(cameraRecoveryEye);previousCamera.copy(cameraRecoveryEye);}
      }
      if (cameraInitialized&&cameraClear(previousCamera)) {
        // Bound camera dolly motion before the collision sweep. The wide campus
        // reveal must not produce a large single-frame jump on slow renderers.
        if(introMode.current&&!pilotRef.current&&renderedFlightPose){
          const distance=previousCamera.distanceTo(camera.position);
          const maxStep=FLIGHT_CAMERA_LINEAR_SPEED*cameraDt;
          if(distance>maxStep)camera.position.lerpVectors(previousCamera,camera.position,maxStep/distance);
        }
        const candidate = cameraCandidate.copy(camera.position);
        const steps = Math.max(1, Math.ceil(previousCamera.distanceTo(candidate) / 0.12));
        for (let step = 1; step <= steps; step += 1) {
          cameraSample.lerpVectors(previousCamera, candidate, step / steps);
          if (!cameraClear(cameraSample)) { camera.position.lerpVectors(previousCamera, candidate, (step - 1) / steps); break; }
        }
      }
      if (!cameraClear(camera.position)) {
        if(cameraClear(previousCamera))camera.position.copy(previousCamera);
        else{cameraRecoveryEye.copy(camera.position);if(liftCameraUntilClear(cameraRecoveryEye,4))camera.position.copy(cameraRecoveryEye);}
      }
      // Collision correction changes the eye position; update orientation before drawing.
      if(inSlamView){
        camera.lookAt(slamViewTarget);
        camera.updateMatrixWorld(true);
        robot.updateWorldMatrix(true,false);
        mobileWorldBounds.copy(mobileLocalBounds).applyMatrix4(robot.matrixWorld);
        let fullyFramed=!mobileWorldBounds.isEmpty();
        for(const x of [mobileWorldBounds.min.x,mobileWorldBounds.max.x])
          for(const y of [mobileWorldBounds.min.y,mobileWorldBounds.max.y])
            for(const z of [mobileWorldBounds.min.z,mobileWorldBounds.max.z]){
              projectedCorner.set(x,y,z).project(camera);
              fullyFramed=fullyFramed&&Math.abs(projectedCorner.x)<.98&&Math.abs(projectedCorner.y)<.98&&projectedCorner.z>=-1&&projectedCorner.z<=1;
            }
        element.dataset.slamRobotInFrame=String(robot.visible&&fullyFramed);
        element.dataset.slamLineOfSight=String(clearView(camera.position,slamViewTarget,cameraClear,slamViewSample));
      }else{delete element.dataset.slamRobotInFrame;delete element.dataset.slamLineOfSight;}
      wasSlamView=inSlamView;
      if(introMode.current&&!pilotRef.current){
        camera.lookAt(cinematicTarget);
        if(renderedFlightPose){
          const angle=previousRenderedOrientation.angleTo(camera.quaternion);
          const maxAngle=FLIGHT_CAMERA_ANGULAR_SPEED*cameraDt;
          if(angle>maxAngle)camera.quaternion.slerp(previousRenderedOrientation,1-maxAngle/angle);
        }
      }
      element.dataset.flightCameraRecovery="false";
      if(introMode.current&&drone.visible&&droneLocalBounds){
        flightSubject.copy(drone.position);flightSubject.y+=.23;
        const isFramed=()=>{
          camera.updateMatrixWorld(true);
          let framed=true;
          for(const x of [droneBounds.min.x,droneBounds.max.x])
            for(const y of [droneBounds.min.y,droneBounds.max.y])
              for(const z of [droneBounds.min.z,droneBounds.max.z]){
                projectedCorner.set(x,y,z).project(camera);
                framed=framed&&Math.abs(projectedCorner.x)<.98&&Math.abs(projectedCorner.y)<.98&&projectedCorner.z>=-1&&projectedCorner.z<=1;
              }
          return framed;
        };
        let sight=clearView(camera.position,flightSubject,cameraClear,flightSightSample);
        let framed=isFramed();
        // Keep manual/onboard/overview cameras intentional. Automatic framing
        // may recover when the building blocks the view or bounded yaw lags.
        if(!pilotRef.current&&(!sight||!framed)){
          element.dataset.flightCameraRecovery="true";
          camera.lookAt(cinematicTarget);
          framed=isFramed();
          if(!sight||!framed){
            const angle=Math.atan2(cameraGoal.z-drone.position.z,cameraGoal.x-drone.position.x);
            const radius=5.2*THREE.MathUtils.clamp(1/Math.max(.5,camera.aspect),1,1.4);
            for(const offset of [0,Math.PI/6,-Math.PI/6,Math.PI/3,-Math.PI/3,Math.PI/2,-Math.PI/2,Math.PI]){
              safeCameraEye.set(drone.position.x+Math.cos(angle+offset)*radius,drone.position.y+2,drone.position.z+Math.sin(angle+offset)*radius);
              if(!clearView(safeCameraEye,flightSubject,cameraClear,flightSightSample))continue;
              camera.position.copy(safeCameraEye);
              camera.lookAt(cinematicTarget);
              sight=true;framed=isFramed();
              if(framed)break;
            }
          }
        }
        // Recovery proposes an eye, never an exception to the motion envelope.
        // Apply the final bound after ALL recovery branches and re-evaluate
        // actual framing/line of sight. A camera may temporarily lose framing
        // rather than teleport or falsely report that a subject is visible.
        const bounded=!pilotRef.current&&renderedFlightPose&&cameraClear(previousCamera);
        if(bounded){
          finalCameraCandidate.copy(camera.position);
          boundFlightCamera(previousCamera,previousRenderedOrientation,finalCameraCandidate,cinematicTarget,camera,cameraDt,cameraClear,finalCameraSample);
          sight=clearView(camera.position,flightSubject,cameraClear,flightSightSample);
          framed=isFramed();
          element.dataset.cameraTranslationStepM=previousCamera.distanceTo(camera.position).toFixed(5);
          element.dataset.cameraRotationStepDeg=THREE.MathUtils.radToDeg(previousRenderedOrientation.angleTo(camera.quaternion)).toFixed(5);
        }else{delete element.dataset.cameraTranslationStepM;delete element.dataset.cameraRotationStepDeg;}
        element.dataset.cameraMotionBounded=String(bounded);
        element.dataset.droneInFrame=String(framed);
        element.dataset.droneLineOfSight=String(sight);
      }else{delete element.dataset.droneInFrame;delete element.dataset.droneLineOfSight;}
      if(introMode.current&&drone.visible){previousRenderedOrientation.copy(camera.quaternion);previousFlightPosition.copy(drone.position);renderedFlightPose=true;}
      else renderedFlightPose=false;
      cameraInitialized=cameraClear(camera.position);
      if(cameraInitialized)previousCamera.copy(camera.position);
      // Center the sky on the final collision-corrected camera position.
      sky.position.copy(camera.position);sky.scale.setScalar(Math.max(100,camera.far*.85));
      cameraProbe.center.copy(camera.position);
      const cameraCollision = obstacles.find((obstacle) => cameraIntersectsObstacle(cameraProbe,obstacle))?.name ?? "none";
      if (droneCollision !== "none" || cameraCollision !== "none") collisionFrames += 1;
      element.dataset.droneCollision = droneCollision;
      element.dataset.cameraCollision = cameraCollision;
      element.dataset.collisionFrames = String(collisionFrames);
      renderer.shadowMap.needsUpdate = renderer.shadowMap.enabled&&now-lastShadowUpdate>=(reducedResolution?4000:display.shadowIntervalMs);
      if(renderer.shadowMap.needsUpdate)lastShadowUpdate=now;
      if(introMode.current&&mappedReady&&element.dataset.flightCamera==="campus-overview"){
        camera.updateMatrixWorld(true);
        let maxX=0,maxY=0,allInFront=true;
        for(const x of [campusFramingBounds.min.x,campusFramingBounds.max.x])
          for(const y of [campusFramingBounds.min.y,campusFramingBounds.max.y])
            for(const z of [campusFramingBounds.min.z,campusFramingBounds.max.z]){
              projectedCorner.set(x,y,z).project(camera);
              maxX=Math.max(maxX,Math.abs(projectedCorner.x));maxY=Math.max(maxY,Math.abs(projectedCorner.y));
              allInFront=allInFront&&projectedCorner.z>=-1&&projectedCorner.z<=1;
            }
        element.dataset.campusFrameX=maxX.toFixed(3);
        element.dataset.campusFrameY=maxY.toFixed(3);
        element.dataset.campusFullyFramed=String(allInFront&&maxX<.95&&maxY<.95);
      }else element.dataset.campusFullyFramed="false";
      audioRef.current?.update(rotorParts.map(({motor})=>motor.angularVelocity*60/(2*Math.PI)),camera.position.distanceTo(drone.position),introMode.current&&drone.visible&&motionAllowed&&!referenceDialog.current?.open&&document.visibilityState==="visible");
      // Sample an actual head-mounted view, at bounded frequency, from the current articulated pose.
      if(portraitActive&&humanoid&&!headSensorFailed&&!previewReadPending&&now-lastHeadFrame>=500){
        const head=humanoid.joints.get("neck_pitch")?.node;
        if(head){
          const headStart=performance.now();
          lastHeadFrame=now;mountHumanoidCamera(head,headCamera);scene.updateMatrixWorld(true);
          const visibleSurfaces=surfaces.filter(surface=>{for(let node:THREE.Object3D|null=surface;node;node=node.parent)if(!node.visible)return false;return true;});
          const query=createSensorRayQuery(visibleSurfaces);
          // The cooperative visitor has an independent bounded lateral motion in the launch frame.
          // This simulator-side transform is never a tracker input.
          // Place the cinematic reception area beyond the full three-segment
          // approach. Keep the 2.4 m near-visitor trial in research mode.
          // This is scene geometry only. The tracker sees rendered RGB-D.
          const visitorStationM=acceleratedPreview?2.4+3*APPROACH_DISTANCE_M:2.4;
          const proxy=cooperativeRef.current&&androidApproachOrigin?androidApproachOrigin.clone().add(new THREE.Vector3(.35*Math.sin(androidPortraitClock*.7)+visitorOffsetRef.current*.65,0,visitorStationM).applyAxisAngle(new THREE.Vector3(0,1,0),visitorOriginYaw)):camera.position.clone().add(new THREE.Vector3(visitorOffsetRef.current*.9,0,0).applyQuaternion(camera.quaternion));
          visitorAvatar.position.set(proxy.x,0,proxy.z);
          visitorAvatar.rotation.y=Math.atan2(headCamera.position.x-proxy.x,headCamera.position.z-proxy.z);
          headRanges.fill(NaN);
          for(let k=0;k<headRanges.length;k++){
            headDirection.set((Math.floor(k/3)/7-.5)*1.1,(k%3-1)*.32,-1).normalize().applyQuaternion(headCamera.quaternion);
            headRaycaster.set(headCamera.position,headDirection);headHits.length=0;query.intersect(headRaycaster,headHits);
            if(headHits[0])headRanges[k]=headHits[0].distance;
          }
          const target=renderer.getRenderTarget(),viewport=renderer.getViewport(new THREE.Vector4()),scissor=renderer.getScissor(new THREE.Vector4()),scissorTest=renderer.getScissorTest(),autoClear=renderer.autoClear,shadow=renderer.shadowMap.needsUpdate;
          const visible=humanoid.root.visible,contactVisible=humanoidContact.visible;
          let restoreSceneMatrices:(()=>void)|undefined;
          try{
            humanoidContact.visible=false;humanoid.root.visible=false;visitorAvatar.visible=true;renderer.shadowMap.needsUpdate=false;renderer.setRenderTarget(flowTarget);renderer.setScissorTest(false);renderer.autoClear=true;
            restoreSceneMatrices=freezeSensorSceneMatrices(scene);
            renderer.render(scene,headCamera);renderer.readRenderTargetPixels(flowTarget,0,0,flowWidth,flowHeight,flowPixels);
            let depth:Float32Array|undefined;
            try{depth=renderLinearDepth(renderer,scene,headCamera,flowTarget,depthMaterial,depthPacked,depthPixels,[sky]);}catch{/* RGB remains available */}
            const observation=depth?detectVisitorMarker(flowPixels,depth,flowWidth,flowHeight,headCamera):undefined;
            const focal=flowHeight/(2*Math.tan(headCamera.fov*Math.PI/360));
            visitorTracker.update(androidPortraitClock,observation?{position:observation.position,range:observation.range,pixels:observation.pixels,varianceM2:.035**2+(observation.range/focal)**2}:undefined);
            const markerReport=visitorTracker.report(androidPortraitClock),markerForecast=visitorTracker.predict(androidPortraitClock,.5);
            element.dataset.humanoidVisitorTracking=markerReport.state;
            element.dataset.humanoidMarkerTrack=JSON.stringify({...markerReport,prediction:markerForecast??null});
            element.dataset.humanoidMarkerPixels=String(observation?.pixels??0);
            const detail:HumanoidSensorFrame={rgba:flowPixels,width:flowWidth,height:flowHeight,ranges:headRanges,channels:3,maxRange:headRaycaster.far,depth,behavior:element.dataset.humanoidBehavior??"unavailable",visitor:`RGB-D synthetic marker · ${markerReport.state}${markerReport.positionRadius95M===null?"":` · modeled 95% radius ${markerReport.positionRadius95M.toFixed(2)} m`}${markerForecast?` · CV prediction 0.5 s`:""}`};
            window.dispatchEvent(new CustomEvent(HUMANOID_SENSOR_EVENT,{detail}));
            element.dataset.humanoidSensorFrame="available";
          }catch{headSensorFailed=true;element.dataset.humanoidSensorFrame="unavailable";}
          finally{restoreSceneMatrices?.();visitorAvatar.visible=false;humanoid.root.visible=visible;humanoidContact.visible=contactVisible;renderer.setRenderTarget(target);renderer.setViewport(viewport);renderer.setScissor(scissor);renderer.setScissorTest(scissorTest);renderer.autoClear=autoClear;renderer.shadowMap.needsUpdate=shadow;headSensorCpuMs=performance.now()-headStart;}
        }
      }
      // Expensive postprocessing is opt-in and disabled on constrained GPUs.
      // Keep direct rendering for depth-sensitive mapping overlays and sensor frames.
      const mainRenderStart=performance.now();
      // Only presentation visibility changes, after all sensor submissions.
      // Keep the original flags for the next physical/sensor step.
      const storyDisplay=storyMode&&(introMode.current?element.parentElement?.dataset.storyView==="true":Boolean(document.querySelector('.pg-intro-overlay[data-story-view="true"]')));
      const displayOverlays=[pointCloud,surfaceMesh,beams,slamRays,slamHits];
      const originalOverlayVisibility=displayOverlays.map(o=>o.visible);
      const showTsdf=!storyDisplay&&introMode.current&&tsdfEnabledRef.current&&tsdfSnapshot.length>0;
      const showSemantic=!storyDisplay&&introMode.current&&semanticEnabledRef.current&&semanticSnapshot.cells.length>0;
      const mappingOverlay=!storyDisplay&&(pointCloud.visible||surfaceMesh.visible||beams.visible||slamRays.visible||showTsdf||showSemantic);
      element.dataset.storyDisplay=storyDisplay?"clean":"technical";
      const effects=cinematicEffectsPolicy({accelerated:false,cinematic:cinematicRef.current,motion:motionAllowed,reduced:reducedResolution,width:element.clientWidth,failed:cinematicFailed,mapping:mappingOverlay});
      const effectsAllowed=effects.render;
      if(effectsAllowed&&!effectsModule&&!effectsLoading){
        effectsLoading=true;
        void import("@/lib/cinematicRender").then(module=>{
          if(!disposed&&!graphicsLost)effectsModule=module;
        }).catch(()=>{cinematicFailed=true;});
      }
      if(effectsAllowed&&effectsModule&&!cinematicRenderer){
        try{cinematicRenderer=effectsModule.createCinematicRenderer(renderer,scene,camera,element.clientWidth,element.clientHeight);}
        catch{cinematicFailed=true;}
      }
      if(cinematicRenderer&&(!effects.retain||cinematicFailed)){cinematicRenderer.dispose();cinematicRenderer=undefined;}
      const groundCue=aerialGroundCue(drone.position.y,mappedReady,introMode.current&&drone.visible,renderer.shadowMap.enabled);
      aerialContact.position.set(drone.position.x,.052,drone.position.z);aerialContact.scale.setScalar(groundCue.scale);aerialContact.material.opacity=groundCue.opacity;
      aerialContact.visible=groundCue.opacity>0;
      // All sensor submissions are complete before this display-only cue is
      // made visible; restore even when display rendering throws.
      const originalGroundMaps:[THREE.MeshStandardMaterial,THREE.Texture|null][]=[];
      try{
      if(storyDisplay)for(const o of displayOverlays)o.visible=false;
      if(showTsdf)scene.add(tsdfMesh);
      if(showSemantic)scene.add(semanticPoints);
      const replaceDisplayMap=(m:THREE.MeshStandardMaterial,map:THREE.Texture|undefined)=>{if(map&&m.map){originalGroundMaps.push([m,m.map]);m.map=map;}};
      if(displayGrassTexture)for(const m of displayGrassMaterials)replaceDisplayMap(m,displayGrassTexture);
      replaceDisplayMap(concrete,displayFacadeTexture);
      if(displayRoadTexture)for(const m of displayRoadMaterials)replaceDisplayMap(m,displayRoadTexture);
      displayGpu?.begin();
      if(cinematicRenderer&&effectsAllowed){
        try{
          cinematicRenderer.render(dt);
          element.dataset.cinematicEffects=mappingOverlay?"mapping-safe":"ssao";
        }catch{
          cinematicFailed=true;cinematicRenderer.dispose();cinematicRenderer=undefined;
          renderer.setRenderTarget(null);renderer.render(scene,camera);element.dataset.cinematicEffects="fallback";
        }
      }else{
        // A constrained renderer gets cheaper lighting at the same canvas
        // resolution. RGB-D sensor captures still use the original materials.
        if(essentialResolution){
          const count=withCampusDisplayLod(displayDetailBatches,camera.position,firstVisit&&introMode.current&&!pilotRef.current&&!cooperativeRef.current,()=>economicalMaterials.render(scene,()=>renderer.render(scene,camera)));
          element.dataset.displayLodHiddenBatches=String(count);
        }else{element.dataset.displayLodHiddenBatches="0";renderer.render(scene,camera);}
        element.dataset.displayLighting=essentialResolution?"diffuse-adaptive":"original-pbr";
        element.dataset.cinematicEffects=cinematicRef.current?(cinematicFailed?"fallback":mappingOverlay?"mapping-safe":"adaptive-disabled"):"balanced";
      }
      }finally{semanticPoints.removeFromParent();tsdfMesh.removeFromParent();displayGpu?.end();for(const [m,map] of originalGroundMaps)m.map=map;displayOverlays.forEach((o,i)=>{o.visible=originalOverlayVisibility[i];});aerialContact.visible=false;}
      element.dataset.displayGrassTile=displayGrassTexture?"8m-authored-display-only":"original";
      element.dataset.aerialGroundCue=groundCue.opacity>0?"display-only":"disabled";
      element.dataset.cameraPosition=camera.position.toArray().map(v=>v.toFixed(4)).join(",");
      element.dataset.cameraQuaternion=camera.quaternion.toArray().map(v=>v.toFixed(6)).join(",");
      element.dataset.displayDronePosition=drone.position.toArray().map(v=>v.toFixed(6)).join(",");
      element.dataset.displayDroneQuaternion=drone.quaternion.toArray().map(v=>v.toFixed(6)).join(",");
      element.dataset.mainRenderCpuMs=(performance.now()-mainRenderStart).toFixed(2);
      }finally{renderPose.restore(drone);}
      element.dataset.droneQuaternion=drone.quaternion.toArray().map(v=>v.toFixed(6)).join(",");
      element.dataset.frameMs = frameMs.toFixed(1);
      element.dataset.aerialRenderCalls=String(aerialRenderCalls);element.dataset.aerialRenderTriangles=String(aerialRenderTriangles);
      element.dataset.aerialSensorCpuMs=aerialSensorCpuMs.toFixed(2);element.dataset.headSensorCpuMs=headSensorCpuMs.toFixed(2);element.dataset.lidarCpuMs=lidarCpuMs.toFixed(2);element.dataset.frameLidarCandidates=String(lidarCandidates);element.dataset.frameLidarPotential=String(lidarPotential);element.dataset.frameLidarBoundsTests=String(lidarBoundsTests);
      element.dataset.finalRenderCalls=String(renderer.info.render.calls);element.dataset.finalRenderTriangles=String(renderer.info.render.triangles);element.dataset.frameCpuMs=(performance.now()-frameCpuStart).toFixed(2);
      element.dataset.humanoidGreetingComplete=String(portraitActive&&androidGreetingRendered);
      element.dataset.humanoidPortraitClock=androidPortraitClock.toFixed(3);
      if(portraitActive&&humanoid&&now-lastHumanoidHitUpdate>=80){
        lastHumanoidHitUpdate=now;
        camera.updateMatrixWorld(true);
        humanoidHitBounds.setFromObject(humanoid.root);
        let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity,visible=true;
        for(const x of [humanoidHitBounds.min.x,humanoidHitBounds.max.x])
          for(const y of [humanoidHitBounds.min.y,humanoidHitBounds.max.y])
            for(const z of [humanoidHitBounds.min.z,humanoidHitBounds.max.z]){
              projectedCorner.set(x,y,z).project(camera);
              visible=visible&&Number.isFinite(projectedCorner.x)&&Number.isFinite(projectedCorner.y)&&projectedCorner.z>=-1&&projectedCorner.z<=1;
              const px=(projectedCorner.x+1)*50,py=(1-projectedCorner.y)*50;
              left=Math.min(left,px);right=Math.max(right,px);top=Math.min(top,py);bottom=Math.max(bottom,py);
            }
        const l=Math.max(0,left),t=Math.max(0,top),r=Math.min(100,right),b=Math.min(100,bottom);
        element.dataset.humanoidFullyInFrame=String(visible&&left>=0&&top>=0&&right<=100&&bottom<=100);
        element.dataset.humanoidFrameHeightPct=visible?(bottom-top).toFixed(2):"0";
        if(visible&&r-l>1&&b-t>1)element.dataset.humanoidHitRect=[l,t,r-l,b-t].map(v=>v.toFixed(2)).join(",");
        else delete element.dataset.humanoidHitRect;
      }else if(!portraitActive){delete element.dataset.humanoidHitRect;delete element.dataset.humanoidFullyInFrame;delete element.dataset.humanoidFrameHeightPct;lastHumanoidHitUpdate=-Infinity;}
      // Set only after the actual display render above has completed.
      // Shader preparation and asset waits must not reveal a blank overlay.
      if(element.dataset.firstFrameReady!=="true")element.dataset.firstFrameReady="true";
      const subject=element.dataset.cameraSubject;
      if(subject==="drone"&&drone.visible)lastPresentedSubject="drone";
      if(subject==="turtlebot3"&&mobileRig&&robot.visible&&lastPresentedSubject!=="turtlebot3"){
        if(lastPresentedSubject==="drone"){element.dataset.handoffShot="air-to-ground";if(storyMode&&motionAllowed)renderer.domElement.animate([{opacity:.42},{opacity:1}],{duration:480,easing:"ease-out"});}
        lastPresentedSubject="turtlebot3";
      }
      if(subject==="humanoid"&&humanoid&&humanoid.root.visible&&lastPresentedSubject!=="humanoid"){
        if(lastPresentedSubject==="turtlebot3"){element.dataset.handoffShot="map-to-motion";if(storyMode&&motionAllowed)renderer.domElement.animate([{opacity:.38},{opacity:1}],{duration:560,easing:"ease-out"});}
        lastPresentedSubject="humanoid";
      }
      if(firstVisit&&introMode.current&&essentialResolution&&!pilotRef.current&&!cooperativeRef.current&&motionAllowed)gpuBackpressure?.submit(performance.now());
      element.dataset.gpuQueueStatus=gpuBackpressure?.status??"unavailable";element.dataset.gpuQueueSkipped=String(gpuBackpressure?.skipped??0);element.dataset.gpuQueueCompleted=String(gpuBackpressure?.completed??0);element.dataset.gpuQueueWaitMs=(gpuBackpressure?.lastWaitMs??0).toFixed(2);
      element.dispatchEvent(new CustomEvent('pg-rendered-frame',{bubbles:true}));
      if(now-lastMetricsUpdate>=1000){
        lastMetricsUpdate=now;
        const timing=frameHistory.summary(),gpu=displayGpu?.report();
        element.dataset.frameIntervalSamples=String(timing?.samples??0);
        element.dataset.gpuTimingStatus=gpu?.status??"unavailable";
        element.dataset.gpuTimingSamples=String(gpu?.samples??0);
        if(gpu?.milliseconds!=null)element.dataset.displayGpuMs=gpu.milliseconds.toFixed(2);else delete element.dataset.displayGpuMs;
        if(timing){
          element.dataset.frameMedianMs=timing.medianMs.toFixed(1);
          element.dataset.frameP95Ms=timing.p95Ms.toFixed(1);
          element.dataset.slowFrameFraction=timing.slowFraction.toFixed(3);
          element.dataset.measuredFps=timing.fps.toFixed(2);
          element.dataset.within60FpsBudget=timing.within60.toFixed(3);
          element.dataset.within30FpsBudget=timing.within30.toFixed(3);
        }else for(const key of ["frameMedianMs","frameP95Ms","slowFrameFraction","measuredFps","within60FpsBudget","within30FpsBudget"])delete element.dataset[key];
        element.dataset.drawCalls=String(renderer.info.render.calls);
        element.dataset.triangles=String(renderer.info.render.triangles);
        element.dataset.gpuGeometries=String(renderer.info.memory.geometries);
        element.dataset.staticBoxMeshes=String(staticBoxes.requests);element.dataset.staticBoxGeometries=String(staticBoxes.size);
        element.dataset.gpuTextures=String(renderer.info.memory.textures);
      }
      if (introMode.current && !pilotRef.current && surveyIndex >= surveyRoute.length && !completed && (!mappedReady||(landed&&settledLanding))) { completed = true;campusEvidence.flight=summarizeFlight(flightDiagnostics,flightBody.energyUsedWh,landed&&settledLanding&&landingContactVerified,flightBody.contactTelemetry);const transfer=landed&&registeredAerialMap&&!avoidanceUsed?registeredAerialMap.finish(retainedLocalPrior):undefined;if(transfer)campusEvidence.aerialTransfer=transfer.report;finish.current(landed&&transfer?transfer.filtered:undefined,campusEvidence); }
      if (!(cooperativeRef.current&&previewReadPending) && !pause?.open && document.visibilityState === "visible" && (motionAllowed || !modelReady)) frame = requestAnimationFrame(draw);
    };

    refreshStatic = () => { if (!graphicsLost && !motionAllowed && document.visibilityState === "visible" && !frame) frame = requestAnimationFrame(draw); };
    frame = requestAnimationFrame(draw);
    const contextLost=(event:Event)=>{
      event.preventDefault();
      if(disposed||graphicsLost)return;
      graphicsLost=true;captureGeneration.invalidate();element.dataset.graphicsStatus="unavailable";
      cancelAnimationFrame(frame);frame=0;clearFlightKeys();audioRef.current?.mute();
      renderer.domElement.style.visibility="hidden";
      unavailableCallback.current?.();
      if(introMode.current&&!completed){completed=true;finish.current();}
    };
    renderer.domElement.addEventListener("webglcontextlost",contextLost);
    const muteWhenHidden=()=>{if(document.hidden){clearFlightKeys();audioRef.current?.mute();}};
    document.addEventListener("visibilitychange",muteWhenHidden);
    document.addEventListener("visibilitychange", resume);
    return () => {
      disposed = true;
      visionWorker?.terminate();visionWorker=undefined;visionPending=undefined;
      renderer.domElement.removeEventListener("webglcontextlost",contextLost);
      footprintAbort.abort();
      window.clearTimeout(mobileFallbackTimer);
      window.clearTimeout(stagedMobileTimer);
      window.clearTimeout(stagedHumanoidTimer);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pg-slam-pose", poseListener);
      window.removeEventListener("pg-slam-sensor",sensorListener);
      window.removeEventListener("pg-slam-motion",motionListener);
      window.removeEventListener("pg-slam-wheels", wheelsListener);
      window.removeEventListener("keydown",keyDown);
      window.removeEventListener("keyup",keyUp);
      window.removeEventListener("blur",clearFlightKeys);
      window.removeEventListener("pg-slam-state", stateListener);
      window.removeEventListener("pg-slam-camera",cameraModeListener);
      window.removeEventListener("pg-slam-camera-rotate",cameraRotateListener);
      window.removeEventListener("pg-intro-stage", sceneListener);
      window.removeEventListener("pg-cinematic-graphics",graphicsListener);
      element.removeEventListener("pg-pause-flight",pauseFlight);
      pause?.removeEventListener("close",resumeFlight);
      document.removeEventListener("visibilitychange", resume);
      document.removeEventListener("visibilitychange",muteWhenHidden);
      audioRef.current?.mute();
      motionPreference.removeEventListener("change", motionChange);
      dialog?.removeEventListener("close",invalidateDialogCapture);
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      chapterObserver.disconnect();
      const materials = new Set<THREE.Material>();
      const geometries = new Set<THREE.BufferGeometry>();
      for(const root of [scene,...retiredFallbackRoots])root.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Points || object instanceof THREE.LineSegments) {
          geometries.add(object.geometry);
          (Array.isArray(object.material) ? object.material : [object.material]).forEach((mat) => materials.add(mat));
        }
      });
      // The pool owns these buffers, including any geometry removed before teardown.
      for(const geometry of staticBoxes.geometries())geometries.delete(geometry);
      staticBoxes.dispose();
      geometries.forEach((geometry) => geometry.dispose());
      materials.forEach((mat) => {
        for (const value of Object.values(mat)) if (value instanceof THREE.Texture) value.dispose();
        mat.dispose();
      });
      economicalMaterials.dispose();
      displayGrassTexture?.dispose();displayFacadeTexture?.dispose();displayRoadTexture?.dispose();
      environmentTexture?.dispose();
      flowTarget.dispose();flowDepthTarget.dispose();forwardReadTarget.dispose();depthMaterial.dispose();
      cinematicRenderer?.dispose();
      exportMap.current=null;semanticActions.current=null;semanticMap.clear();semanticPoints.geometry.dispose();semanticPoints.material.dispose();esdfActions.current=null;esdfSnapshot=undefined;tsdfActions.current=null;tsdfMesh.geometry.dispose();tsdfMesh.material.dispose();tsdf.clear();gpuBackpressure?.dispose();displayGpu?.dispose();
      renderer.dispose();
      // This renderer owns its canvas. Release its GPU context immediately
      // rather than waiting for GC across repeated Skip/Replay cycles.
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, [enabled,firstVisit]);

  return (
    <div
      className={enabled ? (intro ? "pg-campus-flight" : "pg-campus-flight--story") : "pg-campus-flight--idle"}
      data-story-view={storyMode&&!showFlightControls&&!pilot?"true":undefined} data-presentation={timeScale>1&&!pilot?"preview":"research"} data-controls-open={showFlightControls} data-first-visit={intro&&firstVisit?true:undefined}
      role={intro?"dialog":undefined} aria-modal={intro?true:undefined} aria-label={intro?"Aerial perception simulation":undefined}
      aria-hidden={intro ? "false" : "true"}
    >
      <div className="pg-campus-render" ref={host} />
      {intro&&<aside className={missionStyles.sensorPanel} data-compact={timeScale>1&&!pilot&&!showFlightControls} tabIndex={0} role="complementary" aria-label="Live simulated aerial sensors"><div className={missionStyles.scrollHint}><strong>LIVE PERCEPTION</strong><span>Simulated observations · scroll ↓</span></div><figure className={missionStyles.groundVision}><canvas ref={sensorCamera} className={missionStyles.camera} width={128} height={96} data-sensor-frame="unavailable" aria-label="Simulated downward-facing camera"/><figcaption><strong>DOWNWARD RGB · GROUND VIEW</strong><span ref={sensorState}>Awaiting first camera frame</span></figcaption><canvas ref={flowEvidenceCanvas} width={128} height={96} data-sensor-frame="unavailable" aria-label="Rendered RGB image with measured feature tracks"/><figcaption><strong>COMPUTER VISION · FEATURE TRACKS</strong><span ref={flowEvidenceLabel}>Awaiting first camera frame</span></figcaption></figure><figure><canvas ref={missionMap} width={220} height={180} aria-label="Planned campus route, estimated drone position and reconstructed range observations"/><figcaption><strong>LIVE SURVEY MAP</strong>Dashed: planned · teal: estimated · dotted amber: truth (evaluation only) · points: range / depth returns</figcaption><figcaption><span ref={mappingStatus}>Awaiting observed returns</span><button type="button" onClick={()=>exportMap.current?.()}>Export observed map (PLY)</button></figcaption></figure><figure><div><canvas ref={forwardSensor} className={missionStyles.camera} width={128} height={96} data-sensor-frame="unavailable" aria-label="Simulated body-fixed forward camera"/><div className={missionStyles.cameraCaption}><strong>FORWARD RGB</strong><span ref={forwardState}>Awaiting altitude</span></div></div><canvas ref={aerialDepth} width={128} height={96} data-depth-pixels="0" style={{maxHeight:48,objectFit:"contain"}} aria-label="Downward dense simulated axial depth"/><figcaption><strong>AXIAL DEPTH · 128 × 96</strong></figcaption><canvas ref={rangeCanvas} width={128} height={24} data-sensor-frame="unavailable" className={missionStyles.range} aria-label="Measured LiDAR ranges in four interleaved acquisition channels"/><figcaption><strong>LiDAR RANGE · NEAR BRIGHT / MISS DARK</strong><span ref={rangeState}>Awaiting scan</span></figcaption><figcaption><span ref={navigationState}>Awaiting navigation estimate</span></figcaption></figure></aside>}
      <div className="pg-campus-caption">
        <span ref={storyMarker}>{flightNarrative[0].label}</span>
        <strong ref={storyTitle}>{flightNarrative[0].title}</strong>
        <p ref={storyText} aria-live="polite">{flightNarrative[0].text}</p>
        {intro&&<VisitorConnection stage={flightConnections[storyChapter]??flightConnections[0]} intent={visitorIntent}/> }
        <div className="pg-flight-hud" aria-label="Live synthetic flight telemetry"><span>120 Hz dynamics</span><span>Waypoint <b ref={liveWaypoint}>Preparing</b></span><span>LiDAR <b ref={liveLidar}>Awaiting returns</b></span></div><div className="pg-flight-progress" aria-hidden="true"><span ref={liveProgress}/></div><small className="pg-flight-story-status"><span ref={liveMissionPhase}>Preparing aerial survey</span><span>{timeScale>1&&!pilot?`Up to ${timeScale}×`:"1× simulation"}</span></small><small className="pg-flight-scope">{missionExplanation.aerial} · Illustrative campus reconstruction</small>
      </div>
      {intro && <dialog ref={pauseDialog} className="pg-flight-pause" aria-labelledby="flight-pause-title" aria-describedby="flight-pause-summary">
        <p className="pg-chapter-kicker">01 / 03 · AERIAL PERCEPTION</p>
        <h2 id="flight-pause-title">Flight paused</h2>
        <p ref={pauseSummary} id="flight-pause-summary"/>
        <button type="button" data-preview-dismiss="true" onClick={onSkip}>Continue to portfolio</button>
        <button type="button" onClick={()=>pauseDialog.current?.close()}>Resume flight</button>
      </dialog>}
      {intro && <dialog ref={referenceDialog} aria-labelledby="campus-reference-title" onClose={()=>flightKeys.current.clear()} style={{width:"min(92vw, 900px)",maxHeight:"86dvh",overflow:"auto",background:"#f5f4ef",color:"#222",border:"1px solid #aaa",borderRadius:8,padding:20}}>
        <button type="button" onClick={()=>referenceDialog.current?.close()} style={{float:"right"}}>Return to simulation</button>
        <h2 id="campus-reference-title">Electrical and Computer Engineering · Xanthi</h2>
        <p>Original photographic reference of the ECE department in its campus context, not AI-generated. The interactive 3D environment is an approximate reconstruction, not a measured digital twin.</p>
        <figure style={{margin:"16px 0"}}>
          <Image src={photoSrc} alt="Kimmeria campus aerial photograph, with Electrical and Computer Engineering in the right background" width={3829} height={1934} unoptimized style={{width:"100%",height:"auto"}} />
          <figcaption>Gepsimos, September 2026 · <a href="https://commons.wikimedia.org/wiki/File:Democritus_University_of_Thrace_buildings_in_Xanthi.jpg" target="_blank" rel="noreferrer">Original photograph</a> · <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noreferrer">CC0 1.0</a></figcaption>
        </figure>
        <h3>Official campus site arrangement</h3>
        <p>Building A (6,606.43 m²) houses teaching spaces and administration; Building B (5,119.71 m²) contains offices and laboratories. These are reported floor areas, not footprint measurements. The department wiki identifies ground level, first and second floors, and a western elevated passage. Floor heights and exact window locations are estimated.</p>
        <p><a href="https://www.ee.duth.gr/wp-content/uploads/diataksi_ktiriwn_tmimatos.jpg" target="_blank" rel="noreferrer">View the official A/B campus arrangement drawing ↗</a> · <a href="https://www.ee.duth.gr/en/the-department/facilities/" target="_blank" rel="noreferrer">Department facilities ↗</a> · <a href="https://www.ee.duth.gr/wp-content/uploads/HMMY-2021-22.pdf" target="_blank" rel="noreferrer">2021–22 study guide ↗</a></p>
        <h3>Mapped building footprint</h3>
        <MappedEceView />
        <p>Original OpenStreetMap polygon projected into a local metric frame. Building heights and facade details are not derived from this data.</p>
        <figure style={{margin:"16px 0"}}>
          <Image src={(process.env.NEXT_PUBLIC_PORTFOLIO_BASE_PATH ?? "")+"/media/duth-ece-footprint.svg"} alt="North-up plan of the actual mapped Electrical and Computer Engineering building footprint with a ten metre scale bar" width={720} height={410} unoptimized loading="lazy" style={{width:"100%",height:"auto"}} />
          <figcaption>© <a href="https://www.openstreetmap.org/way/468190902" target="_blank" rel="noreferrer">OpenStreetMap contributors</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">ODbL 1.0</a> · <a href={(process.env.NEXT_PUBLIC_PORTFOLIO_BASE_PATH ?? "")+"/media/duth-ece-footprint.geojson"} download>Source GeoJSON</a></figcaption>
        </figure>
        <p><a href="https://www.ee.duth.gr/en/the-department/facilities/" target="_blank" rel="noreferrer">Official ECE facilities and building layouts</a></p>
      </dialog>}
      {intro&&flightReady&&(storyMode||timeScale>1)&&!pilot&&<button type="button" className="pg-preview-flight-controls" aria-expanded={showFlightControls} onClick={()=>setShowFlightControls(v=>!v)}>{showFlightControls?"Hide flight controls":storyMode?"Technical view":"Flight controls"}</button>}
      {intro && flightReady && ((!storyMode&&timeScale<=1)||pilot||showFlightControls) && <aside className="pg-flight-console" aria-label="Drone flight controls">
        {recoveryNotice&&<p role="status">{recoveryNotice}</p>}
        <button type="button" onClick={()=>host.current?.dispatchEvent(new Event("pg-pause-flight"))}>Pause flight</button>
        <button type="button" onClick={()=>{flightKeys.current.clear();referenceDialog.current?.showModal();}}>Environment references</button>
        <button type="button" aria-pressed={sound} onClick={toggleSound}>{sound?"Mute rotor audio":"Enable rotor audio"}</button>
        <button type="button" aria-pressed={cinematic} onClick={()=>{cinematicRef.current=!cinematicRef.current;setCinematic(cinematicRef.current);}}>{cinematic?"Balanced graphics":"Enable cinematic graphics"}</button>
        <label>Simulation test conditions <select aria-label="Aerial test scenario" value={scenarioId} onChange={event=>{const next=aerialScenarios.find(item=>item.id===event.currentTarget.value);if(next){scenarioRef.current=next.id;setScenarioId(next.id);}}}>{aerialScenarios.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
        <small>GNSS outage starts after 2 simulated seconds and lasts 12 seconds. Wind disturbance is deterministic. These are modeled conditions, not measured weather.</small>
        {!cooperative&&<><button type="button" aria-pressed={avoidanceEnabled} onClick={()=>{avoidanceRef.current=!avoidanceRef.current;setAvoidanceEnabled(avoidanceRef.current);}}>{avoidanceEnabled?"Disable moving obstacle experiment":"Enable moving obstacle experiment"}</button>{avoidanceEnabled&&<><small>Local range-based steering on level autonomous legs; sparse rays are not certified free space. Aerial prior transfer is withheld after this experiment.</small><label><input type="checkbox" checked={voxelPlanning} onChange={event=>{voxelPlanningRef.current=event.currentTarget.checked;setVoxelPlanning(event.currentTarget.checked);}}/> Experimental 3D occupancy A* planning</label><small>Observed ray voxels only; unknown cells are excluded. May hold if no observed path is available.</small><label><input type="checkbox" checked={predictiveTracking} onChange={event=>{predictiveTrackingRef.current=event.currentTarget.checked;setPredictiveTracking(event.currentTarget.checked);}}/> Experimental motion tracking and prediction</label>{predictiveTracking&&<><small>Range clusters, estimated velocity and 2 s constant-velocity forecast. No confirmed conflict is not proof of safety.</small><small ref={trackingTelemetry} aria-live="off">Waiting for range observations</small></>}<small ref={avoidanceTelemetry} aria-live="off">Waiting for level autonomous survey</small></>}</>}
        <button type="button" aria-expanded={missionControl} onClick={()=>setMissionControl(value=>!value)}>{missionControl?"Hide mission control":"Mission control"}</button>
        <button type="button" aria-pressed={surfaceMode} onClick={()=>{surfaceModeRef.current=!surfaceModeRef.current;setSurfaceMode(surfaceModeRef.current);}}>{surfaceMode?"Hide reconstructed surface":"Show reconstructed surface"}</button>
        <details><summary>Volumetric mapping · TSDF</summary>
          <label><input type="checkbox" checked={tsdfEnabled} onChange={event=>{tsdfEnabledRef.current=event.currentTarget.checked;setTsdfEnabled(event.currentTarget.checked);}}/> Integrate observed RGB-D frames</label>
          <small>0.30 m grid · 0.60 m truncation · bounded to 60,000 samples. Requires overlapping depth and estimated pose. Snapshot only; not navigation or landing evidence.</small>
          <span ref={tsdfStatus} aria-live="off">Awaiting enabled depth fusion</span>
          <button type="button" disabled={!tsdfEnabled} onClick={()=>tsdfActions.current?.refresh()}>Build / refresh TSDF surface</button>
          <button type="button" onClick={()=>tsdfActions.current?.download()}>Export TSDF surface (OBJ)</button>
          <button type="button" onClick={()=>tsdfActions.current?.reset()}>Clear TSDF volume</button>
        </details>
        <details><summary>Geometric semantic mapping</summary>
          <label><input type="checkbox" checked={semanticEnabled} onChange={event=>{semanticEnabledRef.current=event.currentTarget.checked;setSemanticEnabled(event.currentTarget.checked);}}/> Integrate observed depth surface labels</label>
          <small>Geometry-based labels only; no learned object detector. Height is relative to the estimated local datum. Two or more supporting frames and 75% vote agreement required.</small>
          <span ref={semanticStatus} aria-live="off">Awaiting enabled surface observations</span>
          <button type="button" disabled={!semanticEnabled} onClick={()=>semanticActions.current?.refresh()}>Refresh surface label snapshot</button>
          <small>Grey: ambiguous · green: near-datum horizontal · blue: elevated horizontal · beige: uncertain-height horizontal · amber: inclined · red: steep.</small>
          <button type="button" onClick={()=>semanticActions.current?.download()}>Export surface labels JSON</button>
          <button type="button" onClick={()=>semanticActions.current?.clear()}>Clear surface labels</button>
        </details>
        <details><summary>Observed distance field · ESDF</summary>
          <small>Local 25 × 17 × 25 cell snapshot. Range source uses the existing experimental 3D occupancy rays (enable that experiment first). TSDF sign source is diagnostic only; not free-space evidence.</small>
          <button type="button" onClick={()=>esdfActions.current?.build("range")}>Build range occupancy ESDF</button>
          <button type="button" onClick={()=>esdfActions.current?.build("tsdf")}>Build TSDF sign distance field</button>
          <canvas ref={esdfCanvas} width={225} height={225} aria-label="Horizontal observed distance field slice; grey unknown, red negative or occupied, coloured positive cells" style={{width:"100%",maxWidth:225,aspectRatio:"1",background:"#35404a"}}/>
          <span ref={esdfStatus} role="status">No distance snapshot yet</span>
          <small>Grey: unknown · red: occupied / negative · coloured: free / positive. Distances are to voxel centres, not continuous surfaces. Snapshot does not authorize motion.</small>
          <button type="button" onClick={()=>esdfActions.current?.download()}>Export distance field JSON</button>
        </details>
        <button type="button" aria-pressed={pilot&&flightCamera==="campus"} onClick={viewCampus}>ECE buildings A &amp; B · overhead view</button>
        <MissionControl enabled={missionControl}/>
        {!pilot ? <button type="button" onClick={takeControl}>Explore campus · Fly the drone</button> : <>
          <strong>MANUAL FLIGHT</strong><span aria-live="off">{flightHud}</span>
          <button type="button" aria-pressed={positionHold} onClick={()=>{holdEnabled.current=!holdEnabled.current;setPositionHold(holdEnabled.current);}}>{positionHold?"Disable position hold":"Enable position hold"}</button>
          {positionHold&&<small>Release controls to hold an estimated airborne position. If localization is uncertain, assisted hold disengages; this is not obstacle avoidance.</small>}
          <small ref={manualTelemetry} aria-live="off">Waiting for manual flight telemetry</small>
          <button type="button" onClick={()=>{flightKeys.current.clear();pilotRef.current=false;setPilot(false);setRecoveryNotice("");}}>Resume autonomous survey</button>
          <div className="pg-flight-views">{["follow","third","orbit","top","onboard","front","rear","left","right","free"].map(mode=><button type="button" key={mode} aria-pressed={flightCamera===mode} onClick={()=>chooseFlightCamera(mode)}>{mode[0].toUpperCase()+mode.slice(1)}</button>)}</div>
          {flightCamera==="free" && <button type="button" aria-label="Rotate drone camera with arrow keys or drag" onKeyDown={event=>{const delta:Record<string,[number,number]>={ArrowLeft:[-.15,0],ArrowRight:[.15,0],ArrowUp:[0,.12],ArrowDown:[0,-.12]};if(!delta[event.key])return;event.preventDefault();event.stopPropagation();freeOrbit.current.yaw+=delta[event.key][0];freeOrbit.current.pitch=THREE.MathUtils.clamp(freeOrbit.current.pitch+delta[event.key][1],.1,1.4);}} onPointerDown={event=>{event.currentTarget.setPointerCapture(event.pointerId);orbitDrag.current={x:event.clientX,y:event.clientY};}} onPointerMove={event=>{if(!orbitDrag.current)return;freeOrbit.current.yaw+=(event.clientX-orbitDrag.current.x)*.012;freeOrbit.current.pitch=THREE.MathUtils.clamp(freeOrbit.current.pitch+(event.clientY-orbitDrag.current.y)*.008,.1,1.4);orbitDrag.current={x:event.clientX,y:event.clientY};}} onPointerUp={()=>{orbitDrag.current=null;}} onPointerCancel={()=>{orbitDrag.current=null;}} onLostPointerCapture={()=>{orbitDrag.current=null;}}>Rotate camera ↔</button>}
          <div className="pg-flight-pad">{[["w","Forward"],["a","Left"],["s","Back"],["d","Right"],["e","Ascend"],["q","Descend"],["arrowleft","Yaw left"],["arrowright","Yaw right"],[" ","Brake"]].map(([key,label])=><button type="button" key={key} onPointerDown={event=>{event.currentTarget.setPointerCapture(event.pointerId);flightKeys.current.add(key);}} onPointerUp={()=>flightKeys.current.delete(key)} onPointerCancel={()=>flightKeys.current.delete(key)} onLostPointerCapture={()=>flightKeys.current.delete(key)}>{label}</button>)}</div>
          <small>WASD · Q/E altitude · ←/→ yaw · Space brake</small>
          <button type="button" onClick={()=>{flightKeys.current.clear();finish.current();}}>Continue to courtyard SLAM ↗</button>
        </>}
      </aside>}
      {intro && (
        <div className="pg-flight-timescale" aria-label={pilot?"Manual flight at real-time simulation speed":"Autonomous flight simulation speed"}>
          <span className="pg-chapter-kicker pg-mission-owner" aria-label="Portfolio owner">{publicProfile.name}</span><MissionActRail act={0}/>{storyMode&&<StoryActRail act={0}/>}<span ref={livePace}>{pilot?"Manual flight · 1× simulation":timeScale>1?`Cinematic preview · up to ${timeScale}×`:"Research simulation · 1× simulation"}</span>
        </div>
      )}
      {intro && (
        <button ref={skipButton} className="pg-flight-skip" type="button" onClick={onSkip}>
          {pilot?"Exit simulation":timeScale>1?"Skip to portfolio":"Exit simulation"} <span aria-hidden="true">↗</span>
        </button>
      )}
    </div>
  );
}
