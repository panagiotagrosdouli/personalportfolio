"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import cycle from "@/data/rosie600-cycle.json";
import { sampleRobotCycle, type RobotMotionSample } from "@/lib/robotMotion";

const basePath = process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "";
const duration = cycle[cycle.length - 1][0];
const motion = cycle as unknown as RobotMotionSample[];
const jointAxes = [
  new THREE.Vector3(0, 0, 1),
  new THREE.Vector3(0, 1, 0),
  new THREE.Vector3(0, 1, 0),
  new THREE.Vector3(1, 0, 0),
  new THREE.Vector3(0, 1, 0),
  new THREE.Vector3(0, 0, 1),
];

export function PortfolioMission() {
  const host = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const pausedRef = useRef(false);
  const motionOverride = useRef(false);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncPreference = () => {
      setReducedMotion(preference.matches);
      if (preference.matches && !motionOverride.current) setPaused(true);
    };
    const frame = requestAnimationFrame(syncPreference);
    preference.addEventListener("change", syncPreference);
    return () => {
      cancelAnimationFrame(frame);
      preference.removeEventListener("change", syncPreference);
    };
  }, []);

  useEffect(() => {
    const el = host.current;
    if (!el) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    } catch {
      queueMicrotask(() => setFailed(true));
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x151b21);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x151b21);
    const camera = new THREE.PerspectiveCamera(36, 1, 0.05, 12);
    camera.position.set(1.05, 0.88, 1.72);
    camera.lookAt(0.02, 0.27, 0);

    scene.add(new THREE.HemisphereLight(0xe4edf0, 0x39464d, 2.15));
    const key = new THREE.DirectionalLight(0xfff0d7, 3.2);
    key.position.set(-2.2, 3.7, 3.1);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -1.5;
    key.shadow.camera.right = 1.5;
    key.shadow.camera.top = 1.5;
    key.shadow.camera.bottom = -1.5;
    key.shadow.bias = -0.00015;
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x81b7bb, 1.6);
    rim.position.set(2, 1.8, -2.5);
    scene.add(rim);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(5, 5),
      new THREE.MeshStandardMaterial({ color: 0x242b2f, roughness: 0.9 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.012;
    floor.receiveShadow = true;
    scene.add(floor);

    let visible = false;
    let requested = false;
    let loaded = false;
    let frameId = 0;
    let previousFrame = 0;
    let elapsed = 0;
    const links: THREE.Object3D[] = [];
    const home = new Map<string, THREE.Quaternion>();
    let robot: THREE.Object3D | undefined;
    const resize = () => {
      const { clientWidth: width, clientHeight: height } = el;
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      if (loaded) renderer.render(scene, camera);
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(el);

    const loader = new GLTFLoader();
    const loadRobot = () => {
      if (requested) return;
      requested = true;
      loader.load(
        `${basePath}/models/rosie-600/rosie_600.glb`,
        (gltf) => {
          robot = gltf.scene;
          robot.scale.setScalar(1.16);
          robot.position.y = -0.015;
          robot.traverse((object) => {
            if (object instanceof THREE.Mesh) {
              object.castShadow = true;
              object.receiveShadow = true;
              if (object.name.startsWith("link_")) {
                links[Number(object.name.slice(5)) - 1] = object;
                home.set(object.name, object.quaternion.clone());
              }
            }
          });
          scene.add(robot);
          loaded = true;
          setReady(true);
          resize();
        },
        undefined,
        () => setFailed(true),
      );
    };
    const observer = new IntersectionObserver((entries) => {
      visible = entries[0]?.isIntersecting ?? false;
      if (visible) loadRobot();
    });
    observer.observe(el);

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const draw = (time: number) => {
      frameId = requestAnimationFrame(draw);
      if (!visible || document.hidden || !loaded || time - previousFrame < 16) return;
      const delta = Math.min(0.05, (time - (previousFrame || time)) / 1000);
      previousFrame = time;
      if (!pausedRef.current && (!reducedMotion.matches || motionOverride.current)) elapsed += delta;

      const jointAngles = sampleRobotCycle(motion, (elapsed * 1000) % duration);
      links.forEach((link, index) => {
        link.quaternion.copy(home.get(link.name) ?? new THREE.Quaternion());
        link.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(jointAxes[index], jointAngles[index]));
      });
      renderer.render(scene, camera);
    };
    frameId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frameId);
      observer.disconnect();
      resizeObserver.disconnect();
      const materials = new Set<THREE.Material>();
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          (Array.isArray(object.material) ? object.material : [object.material]).forEach((material) => materials.add(material));
        }
      });
      materials.forEach((material) => material.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <section className="pg-mission" aria-labelledby="mission-heading">
      <div className="pg-mission-stage">
        <div className="pg-mission-render" ref={host} aria-hidden="true" />
        {!ready && !failed && <p className="pg-model-status">Loading the Rosie 600 model…</p>}
        {failed && <p className="pg-model-status">3D preview unavailable. The model source and motion details are listed below.</p>}
        <p className="pg-mission-stage-label">DIGITAL MODEL · ROSIE 600</p>
      </div>
      <div className="pg-mission-copy">
        <p className="clean-label">PERCEIVE · UNDERSTAND · CREATE</p>
        <h2 id="mission-heading">Engineering, in motion.</h2>
        <p className="pg-mission-lead">A six-axis industrial arm moves through a published 1 kg pick-and-place reference cycle. The model comes from an open ROS 2 simulation kit, and the website interpolates its supplied joint trajectory.</p>
        <p className="pg-mission-note">Illustrative digital playback. It is not a physical robot test, and does not imply ownership or operation of this robot.</p>
        <div className="pg-mission-actions">
          <button type="button" className="pg-motion-control" onClick={() => { motionOverride.current = true; setPaused((value) => !value); setPlaying(true); }} aria-pressed={paused}>
            {paused || (reducedMotion && !playing) ? "Play motion" : "Pause motion"}
          </button>
          <a href="https://github.com/advanced-metal-research/rosie-sim-kits/tree/main/sim/600" target="_blank" rel="noreferrer">Model source &amp; license ↗</a>
        </div>
        <p className="pg-motion-state" aria-live="polite">{playing ? (paused ? "Motion paused." : "Reference cycle playing.") : (reducedMotion ? "Motion is paused by your system preference." : "The reference cycle plays automatically.")}</p>
      </div>
    </section>
  );
}
