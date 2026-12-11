import {describe,expect,it} from "vitest";
import * as THREE from "three";
import {decodeLinearDepth,detectVisitorMarker,renderLinearDepthAsync} from "../lib/simulatedDepth";
describe("linear depth and pixel-domain visitor marker",()=>{
 it("restores render state before an asynchronous depth read completes",async()=>{
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(60,1,1,11);
  const target=new THREE.WebGLRenderTarget(1,1),material=new THREE.ShaderMaterial({uniforms:{clipNear:{value:0},clipFar:{value:0}}});
  const originalMaterial=new THREE.MeshBasicMaterial(),background=new THREE.Color("white"),sky=new THREE.Object3D(),hidden=new THREE.Object3D();hidden.visible=false;scene.add(sky,hidden);
  scene.overrideMaterial=originalMaterial;scene.background=background;
  let active:THREE.WebGLRenderTarget|null=null,complete=()=>{},clears=0;
  const pending=new Promise<void>(resolve=>{complete=()=>resolve();});
  const renderer={
   getRenderTarget:()=>active,setRenderTarget:(next:typeof active)=>{active=next;},
   autoClear:true,getClearColor:(color:THREE.Color)=>color,getClearAlpha:()=>1,setClearColor:()=>{},clear:()=>{clears++;},render:()=>{expect(renderer.autoClear).toBe(false);expect(sky.visible).toBe(false);expect(hidden.visible).toBe(false);},
   readRenderTargetPixelsAsync:()=>pending,
  } as unknown as THREE.WebGLRenderer;
  const packed=new Uint8Array([0,1,0,255]),output=new Float32Array(1);
  const depth=renderLinearDepthAsync(renderer,scene,camera,target,material,packed,output,[sky,hidden]);
  expect(sky.visible).toBe(true);expect(hidden.visible).toBe(false);
  expect(clears).toBe(1);expect(renderer.autoClear).toBe(true);expect(active).toBeNull();expect(scene.overrideMaterial).toBe(originalMaterial);expect(scene.background).toBe(background);
  camera.near=2;
  complete();
  expect(await depth).toBe(output);
  expect(output[0]).toBe(1);
 });
 it("restores auto-clear and scene state when a range render throws",()=>{
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(),target=new THREE.WebGLRenderTarget(1,1),sky=new THREE.Object3D();scene.add(sky);
  const material=new THREE.ShaderMaterial({uniforms:{clipNear:{value:0},clipFar:{value:0}}});
  const renderer={autoClear:true,getRenderTarget:()=>null,setRenderTarget:()=>{},getClearColor:(c:THREE.Color)=>c,getClearAlpha:()=>1,setClearColor:()=>{},clear:()=>{},render:()=>{throw new Error("render failed");}} as unknown as THREE.WebGLRenderer;
  expect(()=>renderLinearDepthAsync(renderer,scene,camera,target,material,new Uint8Array(4),new Float32Array(1),[sky])).toThrow("render failed");
  expect(sky.visible).toBe(true);
  expect(renderer.autoClear).toBe(true);expect(scene.overrideMaterial).toBeNull();
  target.dispose();material.dispose();
 });
 it("reuses a caller-provided typed array without narrowing the backing buffer type",()=>{
  const output:Float32Array=new Float32Array(2);
  expect(decodeLinearDepth(new Uint8Array([0,1,0,255,255,255,0,255]),1,11,output)).toBe(output);
  expect(Array.from(output)).toEqual([1,11]);
 });
 it("decodes no-return, near, mid and far without nonlinear projection ambiguity",()=>{
  const d=decodeLinearDepth(new Uint8Array([0,0,0,0,0,1,0,255,128,0,0,255,255,255,0,255]),1,11);
  expect(Number.isNaN(d[0])).toBe(true);expect(d[1]).toBe(1);expect(d[2]).toBeCloseTo(6,3);expect(d[3]).toBe(11);
 });
 it("rejects occlusion, insufficient support and distant returns; reconstructs translated camera frame",()=>{
  const camera=new THREE.PerspectiveCamera(60,1,.04,30);camera.position.set(1,2,3);const rgb=new Uint8Array(64),d=new Float32Array(16).fill(3);
  for(const k of [5,6,9,10])rgb.set([255,0,255,255],k*4);
  expect(detectVisitorMarker(rgb,d,4,4,camera)?.position.toArray()).toEqual([1,2,0]);
  d[5]=NaN;expect(detectVisitorMarker(rgb,d,4,4,camera)).toBeUndefined();
  d.fill(9);expect(detectVisitorMarker(rgb,d,4,4,camera)).toBeUndefined();
  d.fill(3);for(const k of [5,6,9,10])rgb.set([100,0,100,255],k*4);expect(detectVisitorMarker(rgb,d,4,4,camera)).toBeUndefined();
 });
 it("rejects disconnected speckles and competing markers",()=>{
  const camera=new THREE.PerspectiveCamera(60,1,.04,30),rgb=new Uint8Array(8*8*4),d=new Float32Array(64).fill(3);
  for(const k of [0,7,56,63])rgb.set([255,0,255,255],k*4);
  expect(detectVisitorMarker(rgb,d,8,8,camera)).toBeUndefined();
  rgb.fill(0);for(const k of [9,10,17,18,45,46,53,54])rgb.set([255,0,255,255],k*4);
  expect(detectVisitorMarker(rgb,d,8,8,camera)).toBeUndefined();
 });
 it("requires colored RGB pixels and valid aligned depth before reconstructing a marker",()=>{
  const camera=new THREE.PerspectiveCamera(60,1,.04,30),rgb=new Uint8Array(4*4*4),d=new Float32Array(16).fill(3);
  for(const k of [5,6,9,10])rgb.set([255,0,255,255],k*4);
  const marker=detectVisitorMarker(rgb,d,4,4,camera);
  expect(marker?.pixels).toBe(4);expect(marker?.position.z).toBeCloseTo(-3);expect(marker?.position.x).toBeCloseTo(0);
  d.fill(NaN);expect(detectVisitorMarker(rgb,d,4,4,camera)).toBeUndefined();
  d.fill(3);rgb.fill(0);expect(detectVisitorMarker(rgb,d,4,4,camera)).toBeUndefined();
 });
});
