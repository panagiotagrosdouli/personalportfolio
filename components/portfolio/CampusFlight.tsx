"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";
import {
  animateICub,
  animateTurtlebot3,
  loadICub,
  loadTurtlebot3,
  type ICubRig,
  type RobotRig,
} from "@/lib/icubModel";

type Pose = { x: number; y: number; a: number };

function extractQuadrotorPropellers(root: THREE.Object3D) {
  let mesh: THREE.Mesh | undefined;
  root.traverse((object) => { if (!mesh && object instanceof THREE.Mesh) mesh = object; });
  const geometry = mesh?.geometry;
  const sourceIndex = geometry?.index;
  if (!mesh || !geometry || !sourceIndex) return [] as THREE.Object3D[];
  const position = geometry.getAttribute("position");
  const source = sourceIndex.array;
  const parent = new Int32Array(position.count);
  for (let index = 0; index < parent.length; index += 1) parent[index] = index;
  const find = (value: number): number => {
    while (parent[value] !== value) {
      parent[value] = parent[parent[value]];
      value = parent[value];
    }
    return value;
  };
  const union = (left: number, right: number) => {
    const a = find(left);
    const b = find(right);
    if (a !== b) parent[b] = a;
  };
  for (let offset = 0; offset < source.length; offset += 3) {
    union(source[offset], source[offset + 1]);
    union(source[offset + 1], source[offset + 2]);
  }
  type Piece = { indices: number[]; min: THREE.Vector3; max: THREE.Vector3 };
  const pieces = new Map<number, Piece>();
  for (let offset = 0; offset < source.length; offset += 3) {
    const first = source[offset];
    const second = source[offset + 1];
    const third = source[offset + 2];
    const key = find(first);
    let piece = pieces.get(key);
    if (!piece) {
      piece = { indices: [], min: new THREE.Vector3(Infinity, Infinity, Infinity), max: new THREE.Vector3(-Infinity, -Infinity, -Infinity) };
      pieces.set(key, piece);
    }
    for (const index of [first, second, third]) {
      piece.indices.push(index);
      piece.min.min(new THREE.Vector3(position.getX(index), position.getY(index), position.getZ(index)));
      piece.max.max(new THREE.Vector3(position.getX(index), position.getY(index), position.getZ(index)));
    }
  }

  const hubs = [
    { x: -28, y: -34.8, indices: [] as number[], roots: new Set<number>(), zTotal: 0, pieces: 0 },
    { x: -28, y: 13.85, indices: [] as number[], roots: new Set<number>(), zTotal: 0, pieces: 0 },
    { x: 21.6, y: -34.8, indices: [] as number[], roots: new Set<number>(), zTotal: 0, pieces: 0 },
    { x: 21.6, y: 13.85, indices: [] as number[], roots: new Set<number>(), zTotal: 0, pieces: 0 },
  ];
  for (const [component, piece] of pieces) {
    const center = piece.min.clone().add(piece.max).multiplyScalar(0.5);
    const size = piece.max.clone().sub(piece.min);
    if (size.x < 6.5 || size.x > 9 || size.y < 6.5 || size.y > 9 || size.z > 0.55 || center.z > -25.4 || center.z < -27.2) continue;
    const hub = hubs.find((candidate) => Math.abs(center.x - candidate.x) < 1.5 && Math.abs(center.y - candidate.y) < 1.5);
    if (!hub) continue;
    hub.indices.push(...piece.indices);
    hub.roots.add(component);
    hub.zTotal += center.z;
    hub.pieces += 1;
  }
  const movingFaces = new Set<number>();
  for (const hub of hubs) for (const rootIndex of hub.roots) movingFaces.add(rootIndex);
  if (movingFaces.size === 0) return [] as THREE.Object3D[];
  const baseIndices: number[] = [];
  for (let offset = 0; offset < source.length; offset += 3) {
    if (movingFaces.has(find(source[offset]))) continue;
    baseIndices.push(source[offset], source[offset + 1], source[offset + 2]);
  }
  geometry.setIndex(new THREE.BufferAttribute(new Uint32Array(baseIndices), 1));

  const pivots: THREE.Object3D[] = [];
  for (const hub of hubs) {
    if (!hub.pieces) continue;
    const center = new THREE.Vector3(hub.x, hub.y, hub.zTotal / hub.pieces);
    const partGeometry = geometry.clone();
    partGeometry.setIndex(new THREE.BufferAttribute(new Uint32Array(hub.indices), 1));
    partGeometry.translate(-center.x, -center.y, -center.z);
    const pivot = new THREE.Group();
    pivot.name = "propeller rotor";
    pivot.position.copy(center);
    const propeller = new THREE.Mesh(partGeometry, mesh.material);
    propeller.castShadow = true;
    propeller.receiveShadow = true;
    pivot.add(propeller);
    mesh.add(pivot);
    pivots.push(pivot);
  }
  return pivots;
}


export function CampusFlight({
  enabled,
  intro,
  onComplete,
  onSkip,
  onRendererReady,
}: {
  enabled: boolean;
  intro: boolean;
  onComplete: () => void;
  onSkip: () => void;
  onRendererReady: () => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const finish = useRef(onComplete);
  const rendererReady = useRef(onRendererReady);
  const introMode = useRef(intro);
  const skipButton = useRef<HTMLButtonElement>(null);
  const storyMarker = useRef<HTMLSpanElement>(null);
  const storyTitle = useRef<HTMLElement>(null);

  useEffect(() => { finish.current = onComplete; }, [onComplete]);
  useEffect(() => { rendererReady.current = onRendererReady; }, [onRendererReady]);
  useEffect(() => { introMode.current = intro; }, [intro]);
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

    const basePath = process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "";
    const scene = new THREE.Scene();
    let environmentTexture: THREE.DataTexture | undefined;
    element.dataset.environmentReady = "loading";
    new RGBELoader().load(
      basePath + "/env/university_workshop_1k.hdr",
      (texture) => {
        environmentTexture = texture;
        texture.mapping = THREE.EquirectangularReflectionMapping;
        scene.environment = texture;
        scene.environmentIntensity = 0.75;
        element.dataset.environmentReady = "true";
        refreshStatic();
      },
      undefined,
      () => { element.dataset.environmentReady = "false"; },
    );
    scene.fog = new THREE.Fog(0x9cb6c5, 35, 100);
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 180);
    camera.position.set(0, 3.8, 11);
    camera.lookAt(0, 1.3, 0);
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
    box(4, 0.18, 4, 0, 0.08, 30, roof);

    const lab = new THREE.Group();
    lab.name = "Illustrative research lab";
    scene.add(lab);
    const concreteTextureCanvas = document.createElement("canvas");
    concreteTextureCanvas.width = 128;
    concreteTextureCanvas.height = 128;
    const textureContext = concreteTextureCanvas.getContext("2d");
    if (textureContext) {
      const image = textureContext.createImageData(128, 128);
      const base = new THREE.Color(0xb9bdb8);
      for (let y = 0; y < 128; y += 1) {
        for (let x = 0; x < 128; x += 1) {
          const index = (y * 128 + x) * 4;
          const grain = Math.sin(x * 0.19 + Math.cos(y * 0.13)) * 2.2 + Math.sin(y * 0.07 + x * 0.04) * 1.8;
          image.data[index] = THREE.MathUtils.clamp(base.r * 255 + grain, 0, 255);
          image.data[index + 1] = THREE.MathUtils.clamp(base.g * 255 + grain, 0, 255);
          image.data[index + 2] = THREE.MathUtils.clamp(base.b * 255 + grain, 0, 255);
          image.data[index + 3] = 255;
        }
      }
      textureContext.putImageData(image, 0, 0);
    }
    const concreteTexture = new THREE.CanvasTexture(concreteTextureCanvas);
    concreteTexture.colorSpace = THREE.SRGBColorSpace;
    concreteTexture.wrapS = THREE.RepeatWrapping;
    concreteTexture.wrapT = THREE.RepeatWrapping;
    concreteTexture.repeat.set(4, 2);
    const labWall = new THREE.MeshStandardMaterial({ color: 0xffffff, map: concreteTexture, bumpMap: concreteTexture, bumpScale: 0.006, roughness: 0.83 });
    concrete.map = concreteTexture.clone();
    concrete.map.repeat.set(7, 5);
    concrete.bumpMap = concrete.map;
    concrete.bumpScale = 0.008;
    concrete.needsUpdate = true;
    const labFloor = new THREE.MeshStandardMaterial({ color: 0x929996, map: concreteTexture, bumpMap: concreteTexture, bumpScale: 0.012, metalness: 0.08, roughness: 0.72 });
    const labGlass = new THREE.MeshPhysicalMaterial({ color: 0x45646a, metalness: 0.24, roughness: 0.18, transmission: 0.12, transparent: true, opacity: 0.7, side: THREE.DoubleSide });
    const facadeGlass = new THREE.MeshPhysicalMaterial({ color: 0x7f989b, metalness: 0.34, roughness: 0.21, transmission: 0.08, transparent: true, opacity: 0.78 });
    const labSteel = material(0x687579, 0.68, 0.34);
    const floorPlane = new THREE.Mesh(new THREE.PlaneGeometry(11.8, 6.8), labFloor);
    floorPlane.rotation.x = -Math.PI / 2;
    floorPlane.position.y = 0.035;
    floorPlane.receiveShadow = true;
    lab.add(floorPlane);
    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(11.8, 3.5), labWall);
    backWall.position.set(0, 1.75, -3.42);
    backWall.receiveShadow = true;
    lab.add(backWall);
    for (const side of [-1, 1]) {
      const sideWall = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 3.5), labWall);
      sideWall.position.set(side * 5.92, 1.75, 0);
      sideWall.rotation.y = side * Math.PI / 2;
      sideWall.receiveShadow = true;
      lab.add(sideWall);
    }
    for (const x of [-4.1, -1.35, 1.35, 4.1]) {
      const windowPane = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.35), labGlass);
      windowPane.position.set(x, 2.03, -3.39);
      lab.add(windowPane);
      box(2.46, 0.055, 0.08, x, 1.34, -3.34, labSteel, lab);
      box(2.46, 0.055, 0.08, x, 2.72, -3.34, labSteel, lab);
      box(0.055, 1.42, 0.08, x - 1.21, 2.03, -3.34, labSteel, lab);
      box(0.055, 1.42, 0.08, x + 1.21, 2.03, -3.34, labSteel, lab);
    }
    for (const x of [-5.55, 5.55]) for (const z of [-3.05, 3.05]) {
      const column = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 3.35, 16), labSteel);
      column.position.set(x, 1.68, z);
      column.castShadow = true;
      column.receiveShadow = true;
      lab.add(column);
    }
    box(11.8, 0.09, 0.16, 0, 3.43, -3.35, labSteel, lab);
    box(0.16, 0.09, 6.8, -5.86, 3.43, 0, labSteel, lab);
    box(0.16, 0.09, 6.8, 5.86, 3.43, 0, labSteel, lab);

    const surfaces: THREE.Mesh[] = [];
    const architectureSurfaces: THREE.Mesh[] = [];
    const obstacles: THREE.Box3[] = [];
    const buildingFootprints: THREE.Box3[] = [];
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
      [-13, -8, 17, 13, 12],
      [14, -12, 18, 14, 14],
      [-15, 12, 16, 12, 10],
      [14, 16, 17, 12, 13],
      [-29, -15, 10, 14, 11],
      [31, 6, 10, 15, 12],
    ]) {
      const building = box(width, height, depth, x, height / 2, z, concrete);
      const roofMesh = box(width + 0.3, 0.3, depth + 0.3, x, height + 0.15, z, roof);
      surfaces.push(building, roofMesh);
      architectureSurfaces.push(building, roofMesh);
      const bounds = new THREE.Box3(
        new THREE.Vector3(x - width / 2 - 0.2, 0, z - depth / 2 - 0.2),
        new THREE.Vector3(x + width / 2 + 0.2, height + 0.3, z + depth / 2 + 0.2),
      );
      obstacles.push(bounds);
      buildingFootprints.push(bounds);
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

    const treeMaterial = material(0x315e4d);
    const trunkMaterial = material(0x6a5546);
    for (let index = 0; index < 24; index += 1) {
      const side = index % 2 ? 1 : -1;
      const z = -36 + index * 3;
      const x = [8, 10, 12, 24, 38, 42].map((distance) => side * distance).find((candidate) =>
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
      obstacles.push(new THREE.Box3(
        new THREE.Vector3(x - 1.2, 0, z - 1.2),
        new THREE.Vector3(x + 1.2, 4.24, z + 1.2),
      ));
    }

    const safeDroneBounds = obstacles.map((bounds) => bounds.clone().expandByScalar(1));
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
    drone.position.set(0, 0.18, 30);
    drone.visible = false;
    scene.add(drone);
    const robot = new THREE.Group();
    robot.visible = false;
    scene.add(robot);
    let modelReady = false;
    let disposed = false;
    let humanoid: ICubRig | undefined;
    let mobileRig: RobotRig | undefined;
    let refreshStatic = () => {};
    let ambientDroneFlying = false;
    element.dataset.rendererStartedAt = String(performance.now());
    element.dataset.droneReady = "loading";
    element.dataset.icubReady = "loading";
    element.dataset.turtlebotReady = "loading";
    let pointerX = 0;
    let slamPose: Pose | undefined;
    let slamActive = false;
    let introScene = 0;
    let mobileLoadStarted = false;
    let humanoidLoadStarted = false;
    const rotorParts: THREE.Object3D[] = [];
    const loader = new GLTFLoader();
    loader.load(
      basePath + "/models/drone/drone.glb",
      (gltf) => {
        if (disposed) return;
        try {
          const model = gltf.scene;
          model.updateMatrixWorld(true);
          const rawBounds = new THREE.Box3().setFromObject(model);
          const rawSize = rawBounds.getSize(new THREE.Vector3());
          model.scale.setScalar(1.65 / Math.max(rawSize.x, rawSize.y, rawSize.z));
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
          });
          drone.add(model);
          drone.visible = true;
          element.dataset.droneReady = "true";
          element.dataset.droneLoadedAt = String(performance.now());
          let meshCount = 0;
          model.traverse((node) => { if (node instanceof THREE.Mesh) meshCount += 1; });
          element.dataset.droneMeshCount = String(meshCount);
          modelReady = true;
          rendererReady.current();
          refreshStatic();
          // Mount and show the licensed aircraft before doing optional mesh
          // analysis. Some browser/GPU combinations make connected-component
          // extraction expensive enough to starve the story's first frames.
          // Defer it until the model has rendered and yield again afterwards.
          window.setTimeout(() => {
            if (disposed) return;
            try {
              const startedAt = performance.now();
              rotorParts.push(...extractQuadrotorPropellers(model));
              element.dataset.droneRotorCount = String(rotorParts.length);
              element.dataset.droneRotorAnalysisMs = String(Math.round(performance.now() - startedAt));
            } catch (error) {
              element.dataset.droneRotorError = error instanceof Error ? error.message : String(error);
            }
          }, 1200);
        } catch (error) {
          element.dataset.droneReady = "false";
          element.dataset.droneError = error instanceof Error ? error.message : String(error);
          modelReady = true;
          rendererReady.current();
          refreshStatic();
        }
      },
      (progress) => {
        if (progress.total > 0) element.dataset.droneLoadProgress = (progress.loaded / progress.total).toFixed(3);
      },
      (error) => {
        element.dataset.droneReady = "false";
        element.dataset.droneError = error instanceof Error ? error.message : String(error);
        modelReady = true;
        rendererReady.current();
        refreshStatic();
      },
    );

    const loadHumanoidForGreeting = () => {
      if (humanoidLoadStarted || disposed) return;
      humanoidLoadStarted = true;
      element.dataset.icubReady = "loading";
      void loadICub(basePath).then((rig) => {
        if (disposed) return;
        humanoid = rig;
        rig.root.scale.setScalar(1.12);
        rig.root.position.set(0.9, 0, 0.65);
        rig.root.rotation.y = Math.PI / 2;
        rig.root.traverse((object) => {
          if (object instanceof THREE.Mesh) {
            object.castShadow = true;
            object.receiveShadow = true;
          }
        });
        scene.add(rig.root);
        element.dataset.icubReady = "true";
        element.dataset.icubLoadedAt = String(performance.now());
        let meshCount = 0;
        rig.root.traverse((node) => { if (node instanceof THREE.Mesh) meshCount += 1; });
        element.dataset.icubMeshCount = String(meshCount);
        window.dispatchEvent(new CustomEvent("pg-humanoid-ready", { detail: { ok: true } }));
        refreshStatic();
      }).catch(() => {
        element.dataset.icubReady = "false";
        window.dispatchEvent(new CustomEvent("pg-humanoid-ready", { detail: { ok: false } }));
      });
    };

    const loadMobileRobotForMapping = () => {
      if (mobileLoadStarted || disposed) return;
      mobileLoadStarted = true;
      element.dataset.turtlebotReady = "loading";
      void loadTurtlebot3(basePath).then((rig) => {
        if (disposed) return;
        mobileRig = rig;
        rig.root.scale.setScalar(2.4);
        // `robot` already carries the estimated SLAM pose. A second local
        // translation here applied the pose twice and left the mesh outside
        // the camera's focus, as the real Chromium scene frames showed.
        rig.root.position.set(0, 0, 0);
        rig.root.traverse((object) => {
          if (object instanceof THREE.Mesh) {
            object.castShadow = true;
            object.receiveShadow = true;
          }
        });
        robot.add(rig.root);
        robot.visible = true;
        element.dataset.turtlebotReady = "true";
        element.dataset.turtlebotLoadedAt = String(performance.now());
        let meshCount = 0;
        rig.root.traverse((node) => { if (node instanceof THREE.Mesh) meshCount += 1; });
        element.dataset.turtlebotMeshCount = String(meshCount);
        window.dispatchEvent(new CustomEvent("pg-turtlebot-ready", { detail: { ok: true } }));
        refreshStatic();
      }).catch(() => {
        element.dataset.turtlebotReady = "false";
        window.dispatchEvent(new CustomEvent("pg-turtlebot-ready", { detail: { ok: false } }));
      });
    };

    const poseListener = (event: Event) => {
      const detail = (event as CustomEvent<Pose>).detail;
      if (detail && Number.isFinite(detail.x) && Number.isFinite(detail.y) && Number.isFinite(detail.a)) {
        slamPose = detail;
        element.dataset.slamPose = `${detail.x.toFixed(2)},${detail.y.toFixed(2)},${detail.a.toFixed(2)}`;
      }
    };
    const stateListener = (event: Event) => {
      slamActive = Boolean((event as CustomEvent<{ active: boolean }>).detail?.active);
      if (slamActive) loadMobileRobotForMapping();
    };
    const sceneListener = (event: Event) => {
      const sceneIndex = (event as CustomEvent<{ stage: number }>).detail?.stage;
      if (Number.isInteger(sceneIndex)) {
        introScene = sceneIndex;
        element.dataset.storyStage = String(sceneIndex);
        if (sceneIndex === 3) {
          loadHumanoidForGreeting();
          if (humanoid) window.dispatchEvent(new CustomEvent("pg-humanoid-ready", { detail: { ok: true } }));
        }
      }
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
    const robotTarget = new THREE.Vector3();
    const droneGoal = new THREE.Vector3();
    const nextCamera = new THREE.Vector3();
    const robotEuler = new THREE.Euler(0, 0, 0);
    const robotQuaternion = new THREE.Quaternion();

    const maxPoints = 12000;
    const pointPositions = new Float32Array(maxPoints * 3);
    const pointGeometry = new THREE.BufferGeometry();
    pointGeometry.setAttribute("position", new THREE.BufferAttribute(pointPositions, 3));
    pointGeometry.setDrawRange(0, 0);
    const pointCloud = new THREE.Points(
      pointGeometry,
      new THREE.PointsMaterial({ color: 0xe7fff7, size: 0.13, transparent: true, opacity: 0.78, sizeAttenuation: true }),
    );
    pointCloud.frustumCulled = false;
    scene.add(pointCloud);

    const raycaster = new THREE.Raycaster();
    const origin = new THREE.Vector3();
    const direction = new THREE.Vector3();
    const ground = scene.children[2];
    if (ground instanceof THREE.Mesh) surfaces.push(ground);
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    let pointCount = 0;
    let architectureHits = 0;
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
    let ambientStart = 0;
    let frame = 0;
    let completed = false;
    let introPlayed = false;
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let motionAllowed = !motionPreference.matches;
    const resume = () => {
      if (document.visibilityState === "visible" && !frame) frame = requestAnimationFrame(draw);
    };
    const motionChange = () => {
      motionAllowed = !motionPreference.matches;
      if (!motionAllowed) {
        cancelAnimationFrame(frame);
        frame = 0;
        if (introMode.current && !completed) {
          completed = true;
          finish.current();
        } else {
          frame = requestAnimationFrame(draw);
        }
      } else if (document.visibilityState === "visible") {
        frame = requestAnimationFrame(draw);
      }
    };
    motionPreference.addEventListener("change", motionChange);
    const draw = (now: number) => {
      frame = 0;
      if (!ambientStart) ambientStart = now;
      let progress = 0;
      if (introMode.current) {
        drone.visible = modelReady && element.dataset.droneReady === "true";
        robot.visible = false;
        if (humanoid) humanoid.root.visible = false;
        pointCloud.visible = true;
        beams.visible = true;
        introPlayed = true;
        // Hold the opening tableau until the licensed aircraft is actually in the
        // scene. The GLB load must never consume the takeoff or hide its subject.
        if (!start && modelReady) {
          start = now;
          element.dataset.timelineStart = String(now);
        }
        // Give the opening tableau enough time for the loaded aircraft to be
        // seen before the perception pass begins, even on a busy first render.
        progress = motionAllowed && start ? Math.min(1, (now - start) / 9000) : 0;
        if (progress >= 0.28) loadHumanoidForGreeting();
        if (progress >= 0.5) loadMobileRobotForMapping();
        element.dataset.flightProgress = progress.toFixed(3);
        element.dataset.storyScene = progress < 0.52 ? "takeoff" : "perception";
        element.dataset.cameraSubject = "drone";
        if (storyMarker.current) storyMarker.current.textContent = progress < 0.52 ? "01 / THE BEGINNING" : "02 / PERCEIVE";
        if (storyTitle.current) storyTitle.current.textContent = progress < 0.52 ? "Democritus University of Thrace" : "PERCEIVE";
        const smooth = (value: number) => value * value * (3 - 2 * value);
        const lift = smooth(Math.min(1, progress / 0.25));
        const travel = smooth(THREE.MathUtils.clamp((progress - 0.25) / 0.5, 0, 1));
        const descent = smooth(Math.max(0, (progress - 0.75) / 0.25));
        droneGoal.set(0, 0.18 + lift * 9 - descent * 6.3, 30 - travel * 31);
        moveSafely(drone.position, droneGoal, safeDroneBounds);
        element.dataset.dronePosition = drone.position.toArray().map((value) => value.toFixed(2)).join(",");
        drone.rotation.x = -0.11 * Math.sin(travel * Math.PI);
        const rotorRamp = THREE.MathUtils.smoothstep(progress, 0.06, 0.3);
        if (motionAllowed) rotorParts.forEach((rotor, index) => {
          rotor.rotation.z = now * 0.045 * rotorRamp * (index % 2 ? -1 : 1);
        });
        if (progress >= 1 && !completed) {
          completed = true;
          finish.current();
        }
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

      const activeChapter = motionAllowed ? chapter : 0;
      const perceptionReveal = introMode.current && motionAllowed ? THREE.MathUtils.smoothstep(progress, 0.48, 0.92) : 0;
      concrete.transparent = true;
      concrete.opacity = 1 - perceptionReveal * 0.72;
      concrete.depthWrite = perceptionReveal < 0.22;
      roof.transparent = true;
      roof.opacity = 1 - perceptionReveal * 0.58;
      roof.depthWrite = perceptionReveal < 0.22;
      facadeGlass.transparent = true;
      facadeGlass.opacity = 0.78 - perceptionReveal * 0.42;
      facadeGlass.depthWrite = perceptionReveal < 0.22;
      grass.transparent = true;
      grass.opacity = 1 - perceptionReveal * 0.42;
      grass.depthWrite = perceptionReveal < 0.22;
      const cloudMaterial = pointCloud.material as THREE.PointsMaterial;
      cloudMaterial.opacity = 0.22 + perceptionReveal * 0.62;
      const beamMaterial = beams.material as THREE.LineBasicMaterial;
      beamMaterial.opacity = 0.08 + perceptionReveal * 0.42;

      if (humanoid) {
        humanoid.root.visible = !introMode.current && slamActive && introScene === 3;
        element.dataset.humanoidVisible = String(humanoid.root.visible);
        const elapsed = start ? (now - start) / 1000 : (now - ambientStart) / 1000;
        const chapterAttention = (activeChapter - 2) * 0.08;
        const greeting = introPlayed && introScene === 3;
        element.dataset.humanoidGreeting = greeting ? "true" : "false";
        animateICub(humanoid, elapsed, motionAllowed ? pointerX * 0.65 + chapterAttention : 0, greeting);
        const head = humanoid.joints.get("neck_yaw")?.node;
        element.dataset.humanoidPosition = humanoid.root.position.toArray().map((value) => value.toFixed(2)).join(",");
        element.dataset.humanoidYaw = humanoid.root.rotation.y.toFixed(3);
        element.dataset.humanoidAttention = head?.quaternion.toArray().map((value) => value.toFixed(3)).join(",") ?? "untracked";
      }
      if (mobileRig) {
        robot.visible = !introMode.current && slamActive && introScene !== 3;
        element.dataset.turtlebotVisible = String(robot.visible);
        const seconds = motionAllowed ? (now - ambientStart) / 1000 : 0;
        let yaw = 0;
        let moving = false;
        if (slamActive && slamPose) {
          robotTarget.set((slamPose.x - 450) * 0.007, 0, (slamPose.y - 250) * 0.007);
          yaw = -slamPose.a;
          moving = true;
        } else {
          const chapters = [[3.8, 2.4], [2.4, -1.6], [-2.4, 1.8], [3.2, -2.2], [-3.6, 0.4]];
          const waypoint = chapters[activeChapter] ?? chapters[0];
          robotTarget.set(waypoint[0], 0, waypoint[1]);
          moving = robot.position.distanceTo(robotTarget) > 0.08;
          yaw = moving ? -Math.atan2(robotTarget.x - robot.position.x, robotTarget.z - robot.position.z) : robot.rotation.y;
        }
        robot.position.lerp(robotTarget, slamActive ? 0.28 : 0.055);
        element.dataset.turtlebotPosition = [robot.position.x, robot.position.y, robot.position.z].map((v) => v.toFixed(2)).join(",");
        robotEuler.set(0, yaw, 0);
        robotQuaternion.setFromEuler(robotEuler);
        robot.quaternion.slerp(robotQuaternion, slamActive ? 0.28 : 0.055);
        animateTurtlebot3(mobileRig, seconds, moving);
      }

      pointCloud.visible = introMode.current;
      beams.visible = introMode.current;
      if (!introMode.current && ambientDroneFlying) rotorParts.forEach((rotor, index) => {
        rotor.rotation.z = now * 0.045 * (index % 2 ? -1 : 1);
      });

      origin.copy(drone.position);
      origin.y += 0.24;
      scene.updateMatrixWorld(true);
      if (now - lastScan > 65 && (motionAllowed || pointCount === 0)) {
        lastScan = now;
        for (let index = 0; index < 24; index += 1) {
          const angle = index * Math.PI * 2 / 24 + now * 0.001;
          const spread = 0.55 + (index % 3) * 0.34;
          const elevation = [-0.72, -0.38, -0.17, 0.08][index % 4];
          direction.set(Math.cos(angle) * spread, elevation, Math.sin(angle) * spread).normalize();
          raycaster.set(origin, direction);
          const hits = raycaster.intersectObjects(surfaces, false);
          const nearestHit = hits[0];
          const architectureHit = nearestHit && architectureSurfaces.includes(nearestHit.object as THREE.Mesh) ? nearestHit : undefined;
          if (architectureHit) architectureHits += 1;
          const point = nearestHit?.point ?? raycaster.ray.intersectPlane(groundPlane, hitPoint);
          if (!point) continue;
          rayData.set([origin.x, origin.y, origin.z, point.x, point.y, point.z], index * 6);
          if (pointCount < maxPoints) {
            pointPositions.set([point.x, point.y + 0.05, point.z], pointCount * 3);
            pointCount += 1;
          }
        }
        pointGeometry.attributes.position.needsUpdate = true;
        pointGeometry.setDrawRange(0, pointCount);
        element.dataset.pointCloudSamples = String(pointCount);
        element.dataset.architectureHits = String(architectureHits);
        rayGeometry.attributes.position.needsUpdate = true;
      }
      if (introMode.current) {
        nextCamera.set(
          drone.position.x + 1.5 * (1 - progress),
          drone.position.y + 1.6 + 2 * progress,
          drone.position.z + 4 + 5 * progress,
        );
        moveSafely(camera.position, nextCamera, safeCameraBounds);
        camera.lookAt(drone.position.x, Math.max(1, drone.position.y - 1.7), drone.position.z - 4);
      } else if (slamActive && introScene === 3 && humanoid) {
        element.dataset.storyScene = "humanoid";
        element.dataset.cameraSubject = "humanoid";
        const humanoidBounds = new THREE.Box3().setFromObject(humanoid.root);
        const humanoidCenter = humanoidBounds.getCenter(new THREE.Vector3());
        const humanoidSize = humanoidBounds.getSize(new THREE.Vector3());
        const greetingHeight = Math.max(0.7, humanoidSize.y);
        cameraGoal.set(humanoidCenter.x + greetingHeight * 0.62, humanoidCenter.y + greetingHeight * 0.12, humanoidCenter.z + greetingHeight * 1.8);
        camera.position.lerp(cameraGoal, 0.065);
        camera.lookAt(humanoidCenter.x, humanoidCenter.y + greetingHeight * 0.08, humanoidCenter.z);
        sun.intensity = 2.9;
      } else if (slamActive && mobileRig) {
        element.dataset.storyScene = "slam";
        element.dataset.cameraSubject = "turtlebot3";
        const turtlebotBounds = new THREE.Box3().setFromObject(robot);
        const turtlebotCenter = turtlebotBounds.getCenter(new THREE.Vector3());
        const turtlebotSize = turtlebotBounds.getSize(new THREE.Vector3());
        const framingHeight = Math.max(0.5, turtlebotSize.y);
        cameraGoal.set(turtlebotCenter.x + framingHeight * 1.9, turtlebotCenter.y + framingHeight * 2.4, turtlebotCenter.z + framingHeight * 4.6);
        camera.position.lerp(cameraGoal, 0.09);
        camera.lookAt(turtlebotCenter.x, turtlebotCenter.y + framingHeight * 0.32, turtlebotCenter.z);
        sun.intensity = 2.75;
      } else {
        element.dataset.storyScene = "homepage";
        element.dataset.cameraSubject = "campus";
        const perspective = (activeChapter - 2) * 0.22;
        cameraGoal.set(perspective, 3.8, 11);
        camera.position.lerp(cameraGoal, 0.025);
        camera.lookAt((activeChapter - 2) * 0.066, 1.3 + Math.sin(activeChapter * 0.7) * 0.05, 0);
        sun.intensity = 2.8 + activeChapter * 0.07;
      }
      // Expose a geometric camera-frustum check for the scene audit. A loaded
      // mesh can still be invisible when its camera target or scale is wrong.
      const projectedFootprint = (object: THREE.Object3D) => {
        object.updateWorldMatrix(true, true);
        camera.updateMatrixWorld(true);
        const bounds = new THREE.Box3().setFromObject(object);
        if (bounds.isEmpty()) return { visible: false, area: 0, height: 0 };
        const projected = new THREE.Vector3();
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        let minZ = Infinity, maxZ = -Infinity;
        for (const x of [bounds.min.x, bounds.max.x]) {
          for (const y of [bounds.min.y, bounds.max.y]) {
            for (const z of [bounds.min.z, bounds.max.z]) {
              projected.set(x, y, z).project(camera);
              minX = Math.min(minX, projected.x); maxX = Math.max(maxX, projected.x);
              minY = Math.min(minY, projected.y); maxY = Math.max(maxY, projected.y);
              minZ = Math.min(minZ, projected.z); maxZ = Math.max(maxZ, projected.z);
            }
          }
        }
        const left = Math.max(-1, minX), right = Math.min(1, maxX);
        const bottom = Math.max(-1, minY), top = Math.min(1, maxY);
        const visible = maxZ >= -1 && minZ <= 1 && right > left && top > bottom;
        return { visible, area: visible ? ((right - left) * (top - bottom)) / 4 : 0, height: visible ? (top - bottom) / 2 : 0 };
      };
      if (mobileRig && robot.visible) {
        const footprint = projectedFootprint(robot);
        element.dataset.turtlebotInFrame = String(footprint.visible);
        element.dataset.turtlebotScreenArea = footprint.area.toFixed(4);
        element.dataset.turtlebotScreenHeight = footprint.height.toFixed(4);
      }
      if (humanoid?.root.visible) {
        const footprint = projectedFootprint(humanoid.root);
        element.dataset.humanoidInFrame = String(footprint.visible);
        element.dataset.humanoidScreenArea = footprint.area.toFixed(4);
        element.dataset.humanoidScreenHeight = footprint.height.toFixed(4);
      }
      renderer.render(scene, camera);
      if (document.visibilityState === "visible" && (motionAllowed || !modelReady)) frame = requestAnimationFrame(draw);
    };

    refreshStatic = () => { if (!motionAllowed && document.visibilityState === "visible" && !frame) frame = requestAnimationFrame(draw); };
    frame = requestAnimationFrame(draw);
    document.addEventListener("visibilitychange", resume);
    return () => {
      disposed = true;
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pg-slam-pose", poseListener);
      window.removeEventListener("pg-slam-state", stateListener);
      window.removeEventListener("pg-intro-stage", sceneListener);
      document.removeEventListener("visibilitychange", resume);
      motionPreference.removeEventListener("change", motionChange);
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
      environmentTexture?.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [enabled]);

  return (
    <div
      className={enabled ? (intro ? "pg-campus-flight" : "pg-campus-flight--story") : "pg-campus-flight--idle"}
      aria-hidden={intro ? "false" : "true"}
    >
      <div className="pg-campus-render" ref={host} />
      <div className="pg-campus-caption">
        <span ref={storyMarker}>01 / THE BEGINNING</span>
        <strong ref={storyTitle}>Democritus University of Thrace</strong>
        <p>Where it all began. A quadrotor maps architectural surfaces through computed range observations.</p>
        <small>Illustrative university-inspired simulation · synthetic geometric sensing · not actual DUTH footage</small>
      </div>
      {intro && (
        <button ref={skipButton} className="pg-flight-skip" type="button" onClick={onSkip}>
          Skip intro <span aria-hidden="true">↗</span>
        </button>
      )}
    </div>
  );
}
