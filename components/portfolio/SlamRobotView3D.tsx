"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { createFallbackTurtlebot3, loadTurtlebot3, type RobotRig } from "@/lib/icubModel";
import { H, SCENE_SCALE, W, mapToScene, walls, type Beam, type Pose } from "@/lib/portfolioSlam";

type CameraMode = "orbit" | "follow" | "top" | "front" | "left" | "right" | "rear" | "free";

function makeSegment(parent: THREE.Object3D, segment: readonly [number, number, number, number]) {
  const [x1, z1, x2, z2] = segment;
  const dx = (x2 - x1) * SCENE_SCALE;
  const dz = (z2 - z1) * SCENE_SCALE;
  const length = Math.hypot(dx, dz);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(length, 0.18, 0.035), new THREE.MeshStandardMaterial({ color: 0x52747a, roughness: 0.78, metalness: 0.08 }));
  const start = mapToScene(x1, z1);
  const end = mapToScene(x2, z2);
  wall.position.set((start.x + end.x) / 2, 0.09, (start.z + end.z) / 2);
  wall.rotation.y = -Math.atan2(dz, dx);
  wall.castShadow = true;
  wall.receiveShadow = true;
  parent.add(wall);
}

function drawFallback(context: CanvasRenderingContext2D, pose: Pose, trail: readonly Pose[], beams: readonly Beam[]) {
  const width = context.canvas.width;
  const height = context.canvas.height;
  context.clearRect(0, 0, width, height);
  context.fillStyle = "#071923";
  context.fillRect(0, 0, width, height);
  const sx = width / W;
  const sy = height / H;
  const point = (x: number, y: number) => [x * sx, y * sy] as const;
  context.strokeStyle = "rgba(136, 207, 204, .15)";
  context.lineWidth = 1;
  for (let x = 0; x <= W; x += 50) { context.beginPath(); context.moveTo(x * sx, 0); context.lineTo(x * sx, height); context.stroke(); }
  for (let y = 0; y <= H; y += 50) { context.beginPath(); context.moveTo(0, y * sy); context.lineTo(width, y * sy); context.stroke(); }
  context.strokeStyle = "#679ca0";
  context.lineWidth = 3;
  for (const [x1, y1, x2, y2] of walls) { const [a, b] = point(x1, y1); const [c, d] = point(x2, y2); context.beginPath(); context.moveTo(a, b); context.lineTo(c, d); context.stroke(); }
  context.strokeStyle = "#48cfc4";
  context.lineWidth = 2;
  context.beginPath();
  trail.slice(-240).forEach((item, index) => { const [x, y] = point(item.x, item.y); if (index === 0) context.moveTo(x, y); else context.lineTo(x, y); });
  context.stroke();
  const [robotX, robotY] = point(pose.x, pose.y);
  for (const beam of beams.filter((item) => item.hit).filter((_, index) => index % 8 === 0)) {
    const end = point(pose.x + beam.r * Math.cos(pose.a + beam.a), pose.y + beam.r * Math.sin(pose.a + beam.a));
    context.strokeStyle = "rgba(255, 205, 112, .48)";
    context.beginPath(); context.moveTo(robotX, robotY); context.lineTo(end[0], end[1]); context.stroke();
  }
  context.save();
  context.translate(robotX, robotY); context.rotate(pose.a);
  context.fillStyle = "#e8efeb"; context.strokeStyle = "#48cfc4"; context.lineWidth = 2;
  context.beginPath(); context.roundRect(-14, -10, 28, 20, 4); context.fill(); context.stroke();
  context.fillStyle = "#243941"; context.fillRect(-6, -6, 12, 12);
  context.fillStyle = "#f6cf80"; context.beginPath(); context.moveTo(18, 0); context.lineTo(8, -5); context.lineTo(8, 5); context.closePath(); context.fill();
  context.restore();
}

/** A real-time 3D ground view for the SLAM stage. It consumes the same pose
 * and LiDAR events as the 2D map, with a readable 2D fallback for browsers
 * that cannot create a WebGL context. */
export function SlamRobotView3D() {
  const host = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState("initializing 3D scene…");

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let cancelled = false;
    let renderer: THREE.WebGLRenderer | undefined;
    let controls: OrbitControls | undefined;
    let robot: RobotRig | undefined;
    let robotRoot: THREE.Object3D | undefined;
    let frame = 0;
    let fallbackCanvas: HTMLCanvasElement | undefined;
    let fallbackContext: CanvasRenderingContext2D | null = null;
    let disconnectResize = () => {};
    let pose: Pose = { x: W / 2, y: H / 2, a: 0 };
    let trail: Pose[] = [];
    let beams: Beam[] = [];
    let cameraMode: CameraMode = "orbit";
    let yaw = 0.85;
    let pitch = 0.85;
    const lineGeometry = new THREE.BufferGeometry();
    const rayGeometry = new THREE.BufferGeometry();
    const pathLine = new THREE.Line(lineGeometry, new THREE.LineBasicMaterial({ color: 0x48cfc4 }));
    const rayLines = new THREE.LineSegments(rayGeometry, new THREE.LineBasicMaterial({ color: 0xf6cf80, transparent: true, opacity: 0.6 }));

    const updateCamera = (camera: THREE.PerspectiveCamera, target: THREE.Vector3) => {
      const center = target.clone();
      if (cameraMode === "top") camera.position.set(center.x, 9.5, center.z + 0.01);
      else if (cameraMode === "front") camera.position.set(center.x, 3.2, center.z + 7.5);
      else if (cameraMode === "rear") camera.position.set(center.x, 3.2, center.z - 7.5);
      else if (cameraMode === "left") camera.position.set(center.x - 7.5, 3.2, center.z);
      else if (cameraMode === "right") camera.position.set(center.x + 7.5, 3.2, center.z);
      else { const distance = cameraMode === "follow" ? 3.6 : 8.5; camera.position.set(center.x + Math.cos(yaw) * distance, Math.max(1.7, Math.sin(pitch) * distance), center.z + Math.sin(yaw) * distance); }
      camera.lookAt(center.x, 0.35, center.z);
      controls?.target.copy(center);
      controls?.update();
    };

    const poseListener = (event: Event) => { const next = (event as CustomEvent<Pose>).detail; if (!next || !Number.isFinite(next.x) || !Number.isFinite(next.y)) return; pose = next; trail = [...trail.slice(-480), next]; };
    const sensorListener = (event: Event) => { const next = (event as CustomEvent<{ beams?: Beam[] }>).detail; if (next?.beams) beams = next.beams; };
    const cameraListener = (event: Event) => { const next = (event as CustomEvent<{ mode?: CameraMode }>).detail?.mode; if (next) cameraMode = next; };
    const rotateListener = (event: Event) => { const detail = (event as CustomEvent<{ dx?: number; dy?: number }>).detail; cameraMode = "free"; yaw += (detail?.dx ?? 0) * 0.012; pitch = THREE.MathUtils.clamp(pitch + (detail?.dy ?? 0) * 0.008, 0.2, 1.4); };
    window.addEventListener("pg-slam-motion", poseListener);
    window.addEventListener("pg-slam-sensor", sensorListener);
    window.addEventListener("pg-slam-camera", cameraListener);
    window.addEventListener("pg-slam-camera-rotate", rotateListener);

    const boot = async () => {
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "low-power" });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
        renderer.setClearColor(0x071923);
        renderer.shadowMap.enabled = true;
        element.appendChild(renderer.domElement);
        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0x071923);
        scene.add(new THREE.HemisphereLight(0xdff6ff, 0x1b2c33, 1.9));
        const key = new THREE.DirectionalLight(0xffe6b6, 2.2); key.position.set(-5, 8, 4); key.castShadow = true; scene.add(key);
        const floor = new THREE.Mesh(new THREE.PlaneGeometry(W * SCENE_SCALE, H * SCENE_SCALE), new THREE.MeshStandardMaterial({ color: 0x18333a, roughness: 0.96 }));
        floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
        scene.add(new THREE.GridHelper(Math.max(W, H) * SCENE_SCALE, 18, 0x35636a, 0x21434a));
        walls.forEach((segment) => makeSegment(scene, segment));
        robot = createFallbackTurtlebot3(); robotRoot = robot.root; robotRoot.scale.setScalar(1.25); scene.add(robotRoot); scene.add(pathLine, rayLines);
        const camera = new THREE.PerspectiveCamera(42, 1, 0.05, 80); camera.position.set(6, 5, 7);
        controls = new OrbitControls(camera, renderer.domElement); controls.enableDamping = true; controls.enablePan = false; controls.minDistance = 2.2; controls.maxDistance = 18;
        const resize = () => { const width = Math.max(1, element.clientWidth); const height = Math.max(1, element.clientHeight); renderer?.setSize(width, height, false); camera.aspect = width / height; camera.updateProjectionMatrix(); };
        const observer = new ResizeObserver(resize); observer.observe(element); resize();
        disconnectResize = () => observer.disconnect();
        void loadTurtlebot3(process.env.NEXT_PUBLIC_PORTFOLIO_BASE_PATH ?? "").then((loaded) => {
          if (cancelled || !robotRoot) return;
          scene.remove(robotRoot); robotRoot.traverse((object) => { if (object instanceof THREE.Mesh) { object.geometry.dispose(); const materials = Array.isArray(object.material) ? object.material : [object.material]; materials.forEach((material) => material.dispose()); } });
          robot = loaded; robotRoot = loaded.root; robotRoot.scale.setScalar(1.25); scene.add(robotRoot); setStatus("ready · TurtleBot3 model · drag to orbit");
        }).catch(() => setStatus("ready · lightweight TurtleBot model · drag to orbit"));
        const animate = () => {
          if (cancelled || !renderer || !robotRoot) return;
          const mapped = mapToScene(pose.x, pose.y); robotRoot.position.set(mapped.x, 0.03, mapped.z); robotRoot.rotation.y = -pose.a;
          lineGeometry.setFromPoints(trail.map((item) => { const point = mapToScene(item.x, item.y); return new THREE.Vector3(point.x, 0.025, point.z); }));
          const rayPoints: THREE.Vector3[] = [];
          for (const beam of beams.filter((item) => item.hit).filter((_, index) => index % 6 === 0)) { const start = mapToScene(pose.x, pose.y); const end = mapToScene(pose.x + beam.r * Math.cos(pose.a + beam.a), pose.y + beam.r * Math.sin(pose.a + beam.a)); rayPoints.push(new THREE.Vector3(start.x, 0.3, start.z), new THREE.Vector3(end.x, 0.04, end.z)); }
          rayGeometry.setFromPoints(rayPoints);
          const target = new THREE.Vector3(mapped.x, 0.2, mapped.z); if (cameraMode !== "orbit") updateCamera(camera, target); controls?.update(); renderer.render(scene, camera); frame = requestAnimationFrame(animate);
        };
        setStatus("ready · lightweight TurtleBot model · loading production asset"); frame = requestAnimationFrame(animate);
      } catch {
        renderer?.domElement.remove();
        fallbackCanvas = document.createElement("canvas"); fallbackCanvas.setAttribute("aria-label", "2D fallback view of the simulated TurtleBot and LiDAR rays"); fallbackCanvas.style.width = "100%"; fallbackCanvas.style.height = "100%"; fallbackCanvas.style.display = "block"; element.appendChild(fallbackCanvas); fallbackContext = fallbackCanvas.getContext("2d"); setStatus("2D fallback · WebGL unavailable");
        const fallbackFrame = () => { if (cancelled || !fallbackContext || !fallbackCanvas) return; fallbackCanvas.width = Math.max(320, element.clientWidth * Math.min(window.devicePixelRatio, 2)); fallbackCanvas.height = Math.max(220, element.clientHeight * Math.min(window.devicePixelRatio, 2)); drawFallback(fallbackContext, pose, trail, beams); frame = requestAnimationFrame(fallbackFrame); }; frame = requestAnimationFrame(fallbackFrame);
      }
    };
    void boot();
    return () => { cancelled = true; cancelAnimationFrame(frame); window.removeEventListener("pg-slam-motion", poseListener); window.removeEventListener("pg-slam-sensor", sensorListener); window.removeEventListener("pg-slam-camera", cameraListener); window.removeEventListener("pg-slam-camera-rotate", rotateListener); disconnectResize(); controls?.dispose(); renderer?.dispose(); renderer?.domElement.remove(); lineGeometry.dispose(); rayGeometry.dispose(); (pathLine.material as THREE.Material).dispose(); (rayLines.material as THREE.Material).dispose(); fallbackCanvas?.remove(); };
  }, []);

  return <div ref={host} className="pg-slam-3d-stage" aria-label="Live 3D TurtleBot view"><span className="pg-slam-3d-badge">LIVE 3D · TURTLEBOT / LiDAR</span><span className="pg-slam-3d-status" role="status">{status}</span></div>;
}
