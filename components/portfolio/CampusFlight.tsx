"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import {
  animateICub,
  animateTurtlebot3,
  loadICub,
  loadTurtlebot3,
  type ICubRig,
  type RobotRig,
} from "@/lib/icubModel";

type Pose = { x: number; y: number; a: number };

export function CampusFlight({
  enabled,
  intro,
  paused,
  onPauseToggle,
  onComplete,
  onSkip,
}: {
  enabled: boolean;
  intro: boolean;
  paused: boolean;
  onPauseToggle: () => void;
  onComplete: () => void;
  onSkip: () => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const finish = useRef(onComplete);
  const introMode = useRef(intro);
  const pausedRef = useRef(paused);
  const skipButton = useRef<HTMLButtonElement>(null);

  useEffect(() => { finish.current = onComplete; }, [onComplete]);
  useEffect(() => { introMode.current = intro; }, [intro]);
  useEffect(() => { pausedRef.current = paused; }, [paused]);
  useEffect(() => { if (intro) skipButton.current?.focus(); }, [intro]);

  useEffect(() => {
    if (!enabled) return;
    const element = host.current;
    if (!element) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    } catch {
      const frame = requestAnimationFrame(() => finish.current());
      return () => cancelAnimationFrame(frame);
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 700 ? 1 : 1.35));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0xb9cbd4);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    element.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x9cb6c5, 35, 100);
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 180);
    scene.add(new THREE.HemisphereLight(0xfff3df, 0x354c56, 2.1));
    const sun = new THREE.DirectionalLight(0xffe6bf, 3);
    sun.position.set(-15, 30, 10);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -55;
    sun.shadow.camera.right = 55;
    sun.shadow.camera.top = 55;
    sun.shadow.camera.bottom = -55;
    sun.shadow.camera.far = 100;
    sun.shadow.bias = -0.0002;
    scene.add(sun);

    const material = (color: number, metalness = 0, roughness = 0.7) =>
      new THREE.MeshStandardMaterial({ color, metalness, roughness });
    const concrete = material(0xb9c4c6);
    const roof = material(0x485d69);
    const glass = material(0x234a64, 0.65, 0.25);
    const road = material(0x42545b);
    const grass = material(0x597c68);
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
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = height > 0.1;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };

    box(110, 0.25, 110, 0, -0.15, 0, grass);
    box(12, 0.04, 90, 0, 0, 0, road);
    box(85, 0.04, 6, 0, 0.01, 6, road);

    const surfaces: THREE.Mesh[] = [];
    const obstacles: THREE.Box3[] = [];
    const buildingFootprints: THREE.Box3[] = [];
    for (const [x, z, width, depth, height] of [
      [-13, -8, 17, 13, 6],
      [14, -12, 18, 14, 8],
      [-15, 12, 16, 12, 5],
      [14, 16, 17, 12, 6],
      [-29, -15, 10, 14, 4],
      [31, 6, 10, 15, 5],
    ]) {
      const building = box(width, height, depth, x, height / 2, z, concrete);
      surfaces.push(building, box(width + 0.3, 0.3, depth + 0.3, x, height + 0.15, z, roof));
      const bounds = new THREE.Box3(new THREE.Vector3(x - width / 2 - 0.2, 0, z - depth / 2 - 0.2), new THREE.Vector3(x + width / 2 + 0.2, height + 0.3, z + depth / 2 + 0.2));
      obstacles.push(bounds);
      buildingFootprints.push(bounds);
      for (let floor = 1; floor < height; floor += 1.4) {
        for (let offset = -width / 2 + 1; offset < width / 2 - 1; offset += 2) {
          box(1.25, 0.78, 0.05, x + offset, floor, z + depth / 2 + 0.03, glass);
          box(1.25, 0.78, 0.05, x + offset, floor, z - depth / 2 - 0.03, glass);
        }
        for (let offset = -depth / 2 + 1; offset < depth / 2 - 1; offset += 2) {
          box(0.05, 0.78, 1.25, x + width / 2 + 0.03, floor, z + offset, glass);
          box(0.05, 0.78, 1.25, x - width / 2 - 0.03, floor, z + offset, glass);
        }
      }
    }

    const treeMaterial = material(0x315e4d);
    const trunkMaterial = material(0x6a5546);
    // Keep the entire crown outside buildings and both paved corridors.
    for (let index = 0; index < 24; index += 1) {
      const side = index % 2 ? 1 : -1;
      const z = -36 + index * 3;
      const x = [8, 10, 12, 24, 38, 42].map((v) => side * v).find((candidate) =>
        Math.abs(z - 6) > 4.5 && buildingFootprints.every((bounds) =>
          candidate + 1.5 < bounds.min.x || candidate - 1.5 > bounds.max.x ||
          z + 1.5 < bounds.min.z || z - 1.5 > bounds.max.z));
      if (x === undefined) continue;
      const trunk = box(0.22, 1.4, 0.22, x, 0.7, z, trunkMaterial);
      const tree = new THREE.Mesh(new THREE.IcosahedronGeometry(1.2, 2), treeMaterial);
      tree.scale.y = 1.45;
      tree.position.set(x, 2.5, z);
      tree.castShadow = true;
      scene.add(tree);
      surfaces.push(trunk, tree);
      obstacles.push(new THREE.Box3(new THREE.Vector3(x - 1.2, 0, z - 1.2), new THREE.Vector3(x + 1.2, 4.24, z + 1.2)));
    }

    const safeDroneBounds = obstacles.map((bounds) => bounds.clone().expandByScalar(1.0));
    const safeCameraBounds = obstacles.map((bounds) => bounds.clone().expandByScalar(0.5));
    const segment = new THREE.Ray();
    const segmentHit = new THREE.Vector3();
    const segmentLength = (from: THREE.Vector3, to: THREE.Vector3, bounds: THREE.Box3[]) => {
      const length = from.distanceTo(to);
      if (length < 0.0001) return 0;
      segment.set(from, new THREE.Vector3().subVectors(to, from).normalize());
      let allowed = length;
      for (const obstacle of bounds) {
        if (obstacle.containsPoint(from)) return 0;
        const hit = segment.intersectBox(obstacle, segmentHit);
        if (hit) allowed = Math.min(allowed, Math.max(0, from.distanceTo(hit) - 0.05));
      }
      return allowed;
    };
    const moveSafely = (position: THREE.Vector3, goal: THREE.Vector3, bounds: THREE.Box3[]) => {
      const length = position.distanceTo(goal);
      if (length > 0.0001) position.lerp(goal, segmentLength(position, goal, bounds) / length);
    };

    const drone = new THREE.Group();
    scene.add(drone);
    drone.position.set(0, 0.7, 30);
    camera.position.set(0, 2.3, 34);
    camera.lookAt(0, 1, 26);
    const droneGoal = new THREE.Vector3();
    const nextCamera = new THREE.Vector3();
    const robot = new THREE.Group();
    robot.visible = false;
    scene.add(robot);
    let modelReady = false;
    let disposed = false;
    let humanoid: ICubRig | undefined;
    let mobileRig: RobotRig | undefined;
    let pointerX = 0;
    let slamPose: Pose | undefined;
    let slamActive = false;
    const rotorParts: THREE.Object3D[] = [];
    const basePath = process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "";

    const loader = new GLTFLoader();
    loader.load(
      basePath + "/models/drone/drone.glb",
      (gltf) => {
        if (disposed) return;
        const model = gltf.scene;
        model.updateMatrixWorld(true);
        const rawBounds = new THREE.Box3().setFromObject(model);
        const rawSize = rawBounds.getSize(new THREE.Vector3());
        model.scale.setScalar(1.35 / Math.max(rawSize.x, rawSize.y, rawSize.z));
        model.updateMatrixWorld(true);
        const bounds = new THREE.Box3().setFromObject(model);
        const center = bounds.getCenter(new THREE.Vector3());
        const size = bounds.getSize(new THREE.Vector3());
        model.position.sub(center);
        model.position.y += size.y / 2;
        model.traverse((node) => {
          if (node instanceof THREE.Mesh) {
            node.castShadow = true;
            node.receiveShadow = true;
          }
          if (/prop|rotor/i.test(node.name)) rotorParts.push(node);
        });
        drone.add(model);
        modelReady = true;
      },
      undefined,
      () => {
        modelReady = true;
        if (introMode.current) finish.current();
      },
    );

    void loadICub(basePath).then((rig) => {
      if (disposed) return;
      humanoid = rig;
      rig.root.position.set(2.8, 0, -2.2);
      rig.root.rotation.y = Math.PI / 2;
      rig.root.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.castShadow = true;
          object.receiveShadow = true;
        }
      });
      scene.add(rig.root);
    }).catch(() => undefined);

    void loadTurtlebot3(basePath).then((rig) => {
      if (disposed) return;
      mobileRig = rig;
      rig.root.scale.setScalar(2.4);
      rig.root.position.set(-4, 0, 2.5);
      rig.root.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.castShadow = true;
          object.receiveShadow = true;
        }
      });
      robot.add(rig.root);
      robot.visible = true;
    }).catch(() => undefined);

    const poseListener = (event: Event) => {
      const detail = (event as CustomEvent<Pose>).detail;
      if (detail && Number.isFinite(detail.x) && Number.isFinite(detail.y) && Number.isFinite(detail.a)) slamPose = detail;
    };
    const stateListener = (event: Event) => {
      slamActive = Boolean((event as CustomEvent<{ active: boolean }>).detail?.active);
    };
    window.addEventListener("pg-slam-pose", poseListener);
    window.addEventListener("pg-slam-state", stateListener);
    const onPointerMove = (event: PointerEvent) => {
      pointerX = (event.clientX / window.innerWidth) * 2 - 1;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    const chapterNodes = Array.from(document.querySelectorAll(".pg-narrative-hero,.pg-mission,#thesis-heading,.clean-experience,.folio-contact-band"));
    let chapter = 0;
    const chapterObserver = new IntersectionObserver((entries) => {
      const current = entries.filter((entry) => entry.isIntersecting).sort((left, right) => right.intersectionRatio - left.intersectionRatio)[0];
      if (current) chapter = Math.max(0, chapterNodes.indexOf(current.target as Element));
    }, { threshold: [0.25, 0.5, 0.75] });
    chapterNodes.forEach((node) => chapterObserver.observe(node));
    const cameraGoal = new THREE.Vector3(0, 3.8, 11);

    const maxPoints = 12000;
    const pointPositions = new Float32Array(maxPoints * 3);
    const pointGeometry = new THREE.BufferGeometry();
    pointGeometry.setAttribute("position", new THREE.BufferAttribute(pointPositions, 3));
    pointGeometry.setDrawRange(0, 0);
    const pointCloud = new THREE.Points(
      pointGeometry,
      new THREE.PointsMaterial({ color: 0x8db8b5, size: 0.045, transparent: true, opacity: 0.52 }),
    );
    pointCloud.frustumCulled = false;
    scene.add(pointCloud);

    const raycaster = new THREE.Raycaster();
    const origin = new THREE.Vector3();
    const direction = new THREE.Vector3();
    // Ground returns are handled analytically by groundPlane below.
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    let pointCount = 0;
    let lastScan = 0;
    const hitPoint = new THREE.Vector3();
    const rayData = new Float32Array(24 * 6);
    const rayGeometry = new THREE.BufferGeometry();
    rayGeometry.setAttribute("position", new THREE.BufferAttribute(rayData, 3));
    const beams = new THREE.LineSegments(
      rayGeometry,
      new THREE.LineBasicMaterial({ color: 0x55ffec, transparent: true, opacity: 0.1 }),
    );
    beams.frustumCulled = false;
    scene.add(beams);

    const resize = () => {
      const width = element.clientWidth;
      const height = element.clientHeight;
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(element);
    resize();

    let start = 0;
    let pausedAt = 0;
    let ambientStart = 0;
    let frame = 0;
    let completed = false;
    const motionAllowed = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const resume = () => {
      if (document.visibilityState === "visible") frame = requestAnimationFrame(draw);
    };
    const draw = (now: number) => {
      if (!modelReady) {
        renderer.render(scene, camera);
        frame = requestAnimationFrame(draw);
        return;
      }
      if (!ambientStart) ambientStart = now;
      let progress = 0;
      if (introMode.current) {
        if (!start) start = now;
        if (pausedRef.current && !pausedAt) pausedAt = now;
        if (!pausedRef.current && pausedAt) { start += now - pausedAt; pausedAt = 0; }
        progress = motionAllowed ? Math.min(1, (now - start) / 6500) : 0;
        const smooth = (t: number) => t * t * (3 - 2 * t);
        const lift = smooth(Math.min(1, progress / 0.25));
        const travel = smooth(Math.max(0, Math.min(1, (progress - 0.25) / 0.5)));
        const descent = smooth(Math.max(0, (progress - 0.75) / 0.25));
        // Take off vertically, fly along the central road, then descend at its centre.
        droneGoal.set(0, 0.7 + lift * 13 - descent * 10.3, 30 - travel * 31);
        moveSafely(drone.position, droneGoal, safeDroneBounds);
        drone.rotation.x = -0.11 * Math.sin(travel * Math.PI);
        if (progress >= 1 && !completed) {
          completed = true;
          finish.current();
        }
      } else {
        const seconds = (now - ambientStart) / 1000;
        const scroll = window.scrollY;
        droneGoal.set(
          Math.sin(seconds * 0.16 + scroll * 0.0005) * 2.8,
          3.4 + Math.sin(seconds * 0.23) * 0.35,
          -1 + Math.cos(seconds * 0.12) * 2,
        );
        moveSafely(drone.position, droneGoal, safeDroneBounds);
        drone.rotation.set(-0.05 * Math.cos(seconds * 0.16), 0.32 + Math.sin(seconds * 0.11) * 0.16, 0.06 * Math.sin(seconds * 0.16));
      }

      if (humanoid) {
        const elapsed = start ? (now - start) / 1000 : 0;
        const chapterAttention = (chapter - 2) * 0.08;
        animateICub(humanoid, elapsed, pointerX * 0.65 + chapterAttention, introMode.current && elapsed > 5.4);
      }
      if (mobileRig) {
        const seconds = (now - ambientStart) / 1000;
        if (slamActive && slamPose) {
          robot.position.set((slamPose.x - 450) * 0.012, 0, (slamPose.y - 250) * 0.012);
          robot.rotation.y = -slamPose.a;
        } else {
          const scrollPhase = window.scrollY / Math.max(1, document.documentElement.scrollHeight) * Math.PI * 2;
          const phase = seconds * 0.16 + scrollPhase;
          robot.position.set(Math.sin(phase) * 3.7, 0, Math.cos(phase) * 2.6);
          robot.rotation.y = -Math.atan2(Math.cos(phase) * 2.6, Math.cos(phase) * 3.7);
        }
        animateTurtlebot3(mobileRig, seconds, slamActive || motionAllowed);
      }

      if (motionAllowed) rotorParts.forEach((rotor, index) => {
        rotor.rotation.y = now * 0.12 * (index % 2 ? 1 : -1);
      });

      origin.copy(drone.position);
      origin.y += 0.24;
      scene.updateMatrixWorld(true);
      if (now - lastScan > 65 && (motionAllowed || pointCount === 0)) {
        lastScan = now;
        for (let index = 0; index < 24; index += 1) {
          const angle = index * Math.PI * 2 / 24 + now * 0.001;
          const spread = 0.25 + (index % 4) * 0.26;
          direction.set(Math.cos(angle) * spread, -1, Math.sin(angle) * spread).normalize();
          raycaster.set(origin, direction);
          const hits = raycaster.intersectObjects(surfaces, false);
          const point = hits[0]?.point ?? raycaster.ray.intersectPlane(groundPlane, hitPoint);
          if (!point) continue;
          rayData.set([origin.x, origin.y, origin.z, point.x, point.y, point.z], index * 6);
          if (pointCount < maxPoints) {
            pointPositions.set([point.x, point.y + 0.05, point.z], pointCount * 3);
            pointCount += 1;
          }
        }
        pointGeometry.attributes.position.needsUpdate = true;
        pointGeometry.setDrawRange(0, pointCount);
        rayGeometry.attributes.position.needsUpdate = true;
      }
      if (introMode.current) {
        nextCamera.set(
          drone.position.x + 1.5 * (1 - progress),
          drone.position.y + 1.6 + 2 * progress,
          drone.position.z + 4 + 5 * progress,
        );
        moveSafely(camera.position, nextCamera, safeCameraBounds);
        camera.lookAt(drone.position.x, Math.max(1, drone.position.y - 2.1), drone.position.z - 4);
      } else {
        const perspective = (chapter - 2) * 0.22;
        cameraGoal.set(perspective, 3.8, 11);
        nextCamera.copy(camera.position).lerp(cameraGoal, 0.025);
        moveSafely(camera.position, nextCamera, safeCameraBounds);
        camera.lookAt((chapter - 2) * 0.066, 1.3 + Math.sin(chapter * 0.7) * 0.05, 0);
        sun.intensity = 2.8 + chapter * 0.07;
      }
      renderer.render(scene, camera);
      if (document.visibilityState === "visible") frame = requestAnimationFrame(draw);
    };

    frame = requestAnimationFrame(draw);
    document.addEventListener("visibilitychange", resume);
    return () => {
      disposed = true;
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pg-slam-pose", poseListener);
      window.removeEventListener("pg-slam-state", stateListener);
      document.removeEventListener("visibilitychange", resume);
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      chapterObserver.disconnect();
      const materials = new Set<THREE.Material>();
      const geometries = new Set<THREE.BufferGeometry>();
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.Points || object instanceof THREE.LineSegments) {
          geometries.add(object.geometry);
          (Array.isArray(object.material) ? object.material : [object.material]).forEach((mat) => materials.add(mat));
        }
      });
      geometries.forEach((geometry) => geometry.dispose());
      materials.forEach((mat) => {
        for (const value of Object.values(mat)) if (value instanceof THREE.Texture) value.dispose();
        mat.dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [enabled]);

  return (
    <div
      className={enabled ? (intro ? "pg-campus-flight" : "pg-campus-flight--ambient") : "pg-campus-flight--idle"}
      aria-hidden={intro ? "false" : "true"}
    >
      <div className="pg-campus-render" ref={host} />
      <div className="pg-campus-caption">
        <span>01 / THE BEGINNING · 02 / PERCEIVE</span>
        <strong>Democritus University of Thrace</strong>
        <p>Where it all began. A quadrotor maps architectural surfaces through computed range observations.</p>
        <small>Illustrative university-inspired simulation · synthetic geometric sensing · not actual DUTH footage</small>
      </div>
      {intro && (
        <>
          <button ref={skipButton} className="pg-flight-skip" type="button" onClick={onSkip}>
            Skip intro <span aria-hidden="true">↗</span>
          </button>
          <button className="pg-flight-pause" type="button" onClick={onPauseToggle} aria-pressed={paused}>{paused ? "Resume flight" : "Pause flight"}</button>
        </>
      )}
    </div>
  );
}
