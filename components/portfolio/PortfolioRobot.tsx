"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

type EyeRig = { eye: THREE.Group; iris: THREE.Group; side: number };

function makeCompanion() {
  const root = new THREE.Group();
  const shell = new THREE.MeshPhysicalMaterial({ color: 0xe9ece8, metalness: 0.18, roughness: 0.27, clearcoat: 0.48, clearcoatRoughness: 0.22 });
  const trim = new THREE.MeshPhysicalMaterial({ color: 0x273c43, metalness: 0.64, roughness: 0.24, clearcoat: 0.28 });
  const ceramic = new THREE.MeshPhysicalMaterial({ color: 0xf8f8f2, metalness: 0.04, roughness: 0.2, clearcoat: 0.72 });
  const irisMaterial = new THREE.MeshPhysicalMaterial({ color: 0x418c8b, metalness: 0.2, roughness: 0.19, clearcoat: 1 });
  const pupilMaterial = new THREE.MeshBasicMaterial({ color: 0x101b20 });
  const glintMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const lightMaterial = new THREE.MeshStandardMaterial({ color: 0xb6e5dc, emissive: 0x4d9c8b, emissiveIntensity: 0.9, metalness: 0.35, roughness: 0.28 });
  const box = (parent: THREE.Object3D, size: [number, number, number], at: [number, number, number], material: THREE.Material, bevel = 0.1) => {
    const geometry = new RoundedBoxGeometry(...size, 5, bevel);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...at);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const sphere = (parent: THREE.Object3D, radius: number, at: [number, number, number], material: THREE.Material, scale: [number, number, number] = [1, 1, 1]) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 24), material);
    mesh.position.set(...at);
    mesh.scale.set(...scale);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // Retained from the portfolio's original companion: a compact, friendly biped
  // with a softened shell, articulated limbs and an expressive face.
  sphere(root, 0.28, [0, 1.28, 0], shell, [0.92, 1.08, 0.55]);
  box(root, [0.32, 0.13, 0.22], [0, 0.98, 0], trim, 0.055);
  box(root, [0.3, 0.12, 0.22], [0, 0.86, 0], shell, 0.055);
  const core = sphere(root, 0.073, [0, 1.28, 0.151], lightMaterial, [1, 1, 0.3]);

  const head = new THREE.Group();
  head.position.set(0, 1.82, 0);
  root.add(head);
  sphere(head, 0.205, [0, 0, 0], shell, [1, 1.12, 0.92]);
  sphere(head, 0.16, [0, 0.01, 0.081], trim, [1, 0.7, 0.46]);
  const eyes: EyeRig[] = [];
  for (const side of [-1, 1]) {
    const eye = new THREE.Group();
    eye.position.set(side * 0.073, 0.026, 0.143);
    head.add(eye);
    sphere(eye, 0.043, [0, 0, 0], ceramic, [0.9, 1, 0.55]);
    const iris = new THREE.Group();
    iris.position.set(0, 0, 0.019);
    eye.add(iris);
    sphere(iris, 0.023, [0, 0, 0], irisMaterial, [0.92, 1, 0.44]);
    sphere(iris, 0.013, [0, 0, 0.008], pupilMaterial, [0.9, 1, 0.36]);
    sphere(iris, 0.0045, [-0.006, 0.008, 0.014], glintMaterial, [1, 1, 0.5]);
    eyes.push({ eye, iris, side });
  }
  for (const side of [-1, 1]) {
    sphere(head, 0.052, [side * 0.183, 0, 0], trim, [0.72, 0.9, 0.7]);
    sphere(head, 0.014, [side * 0.115, 0.019, 0.18], lightMaterial, [1, 1, 0.5]);
  }

  const shoulders: THREE.Group[] = [];
  const elbows: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.32, 1.48, 0);
    root.add(shoulder);
    sphere(shoulder, 0.09, [0, 0, 0], trim);
    box(shoulder, [0.145, 0.31, 0.15], [0, -0.18, 0], shell, 0.06);
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.35, 0);
    shoulder.add(elbow);
    sphere(elbow, 0.064, [0, 0, 0], trim);
    box(elbow, [0.13, 0.28, 0.135], [0, -0.15, 0], shell, 0.055);
    sphere(elbow, 0.066, [0, -0.32, 0.012], ceramic, [1, 0.7, 0.8]);
    shoulders.push(shoulder);
    elbows.push(elbow);
    sphere(root, 0.11, [side * 0.14, 0.82, 0], trim, [1, 0.9, 0.9]);
    box(root, [0.18, 0.34, 0.2], [side * 0.14, 0.62, 0], shell, 0.07);
    sphere(root, 0.09, [side * 0.14, 0.42, 0], trim, [1, 0.9, 0.9]);
    box(root, [0.16, 0.28, 0.18], [side * 0.14, 0.23, 0], shell, 0.06);
    box(root, [0.2, 0.09, 0.32], [side * 0.14, 0.065, 0.065], trim, 0.04);
  }
  return { root, head, eyes, shoulders, elbows, core };
}

function disposeScene(scene: THREE.Scene) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  scene.traverse((object) => {
    if (object instanceof THREE.Mesh) {
      geometries.add(object.geometry);
      (Array.isArray(object.material) ? object.material : [object.material]).forEach((material) => materials.add(material));
    }
  });
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => material.dispose());
}

export function PortfolioRobot() {
  const host = useRef<HTMLDivElement>(null);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let renderer: THREE.WebGLRenderer;
    let fallbackFrame = 0;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      fallbackFrame = window.requestAnimationFrame(() => setUnavailable(true));
      return () => window.cancelAnimationFrame(fallbackFrame);
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 700 ? 1 : 1.4));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);
    element.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(33, 1, 0.1, 30);
    camera.position.set(2.35, 1.72, 5.3);
    camera.lookAt(0, 1.18, 0);
    scene.add(new THREE.HemisphereLight(0xf6f5ee, 0x52636a, 2.15));
    const key = new THREE.DirectionalLight(0xfff1d9, 3.2);
    key.position.set(-3.5, 5, 4.5);
    key.castShadow = true;
    key.shadow.mapSize.set(512, 512);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x9dcac2, 1.8);
    rim.position.set(3, 2.4, -3);
    scene.add(rim);

    const robot = makeCompanion();
    scene.add(robot.root);
    const resize = () => {
      if (!element.clientWidth || !element.clientHeight) return;
      renderer.setSize(element.clientWidth, element.clientHeight, false);
      camera.aspect = element.clientWidth / element.clientHeight;
      camera.updateProjectionMatrix();
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(element);
    resize();

    const pointer = { x: 0, y: 0 };
    const onPointerMove = (event: PointerEvent) => {
      pointer.x = THREE.MathUtils.clamp((event.clientX / window.innerWidth - 0.5) * 2, -1, 1);
      pointer.y = THREE.MathUtils.clamp((event.clientY / window.innerHeight - 0.5) * 2, -1, 1);
    };
    const onPointerLeave = () => { pointer.x = 0; pointer.y = 0; };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("blur", onPointerLeave);

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let frame = 0;
    let blinkAt = 2.4;
    const draw = (milliseconds: number) => {
      frame = 0;
      if (!visible || document.hidden) return;
      const time = milliseconds / 1000;
      const motion = reducedMotion.matches ? 0 : 1;
      const gazeLerp = reducedMotion.matches ? 0.42 : 0.13;
      robot.head.rotation.y += (pointer.x * 0.22 * motion - robot.head.rotation.y) * 0.045;
      robot.head.rotation.x += (pointer.y * 0.08 * motion - robot.head.rotation.x) * 0.045;
      robot.root.position.y = Math.sin(time * 1.1) * 0.012 * motion;
      robot.shoulders[0].rotation.z = 0.13 + Math.sin(time * 0.72) * 0.018 * motion;
      robot.shoulders[1].rotation.z = -0.13 - Math.sin(time * 0.72) * 0.018 * motion;
      robot.elbows[0].rotation.x = Math.sin(time * 0.6) * 0.018 * motion;
      robot.elbows[1].rotation.x = -Math.sin(time * 0.6) * 0.018 * motion;
      robot.core.scale.setScalar(1 + Math.sin(time * 1.4) * 0.035 * motion);

      for (const eye of robot.eyes) {
        const targetX = pointer.x * (eye.side < 0 ? 0.012 : 0.013);
        const targetY = -pointer.y * (eye.side < 0 ? 0.009 : 0.01);
        eye.iris.position.x += (targetX - eye.iris.position.x) * gazeLerp;
        eye.iris.position.y += (targetY - eye.iris.position.y) * gazeLerp;
        const blinkPhase = time - blinkAt;
        const blink = !reducedMotion.matches && blinkPhase > 0 && blinkPhase < 0.17
          ? Math.sin((blinkPhase / 0.17) * Math.PI)
          : 0;
        eye.eye.scale.y = 1 - blink * 0.91;
      }
      const gaze = robot.eyes.map((eye) => `${eye.iris.position.x.toFixed(4)},${eye.iris.position.y.toFixed(4)}`).join(";");
      element.dataset.eyeGaze = gaze;
      if (element.parentElement) element.parentElement.dataset.eyeGaze = gaze;
      if (time > blinkAt + 0.17) blinkAt = time + 3.2 + ((Math.sin(time * 0.37) + 1) * 0.6);
      renderer.render(scene, camera);
      schedule();
    };
    const schedule = () => {
      if (visible && !document.hidden && !frame) frame = requestAnimationFrame(draw);
    };
    const pause = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) schedule();
      else pause();
    });
    const onVisibilityChange = () => {
      if (document.hidden) pause();
      else schedule();
    };
    observer.observe(element);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("blur", onPointerLeave);
      disposeScene(scene);
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <div className="pg-robot-companion" role="img" aria-label="Interactive three-dimensional robot companion. Its eyes follow the pointer and blink naturally.">
      <div ref={host} className="pg-robot-canvas" aria-hidden="true" />
      {unavailable && <p className="pg-robot-fallback">Interactive 3D is unavailable in this browser.</p>}
    </div>
  );
}
