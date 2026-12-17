import {describe,it,expect} from "vitest";
import * as THREE from "three";
import {displaySurfaceFinish} from "../lib/displaySurfaceFinish";
import {studioCameraDistance} from "../lib/studioFraming";
describe("display-only finishes",()=>{
 it("does not mutate source bytes, preserves alpha and reduces contrast",()=>{
  const input=new Uint8Array([30,60,90,255,170,180,190,128]),before=input.slice();
  const result=displaySurfaceFinish(input,[220,220,220],.2);
  expect(input).toEqual(before);expect(result[3]).toBe(255);expect(result[7]).toBe(128);
  expect(result[4]-result[0]).toBe(28);
  expect((result[4]+result[0])/2).toBe(220);
 });
 it("fits every bounding box corner across mobile and desktop aspect ratios",()=>{
  const b=new THREE.Box3(new THREE.Vector3(-.4,0,-.3),new THREE.Vector3(.4,1.8,.3));
  const direction=new THREE.Vector3(1.7,.82,2.1).normalize(),center=b.getCenter(new THREE.Vector3());
  for(const aspect of [.6,1,1.8]){
   const camera=new THREE.PerspectiveCamera(38,aspect,.001,100);
   camera.position.copy(center).addScaledVector(direction,studioCameraDistance(b,direction,38,aspect));camera.lookAt(center);camera.updateMatrixWorld(true);
   for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){
    const p=new THREE.Vector3(x,y,z).project(camera);
    expect(Math.abs(p.x)).toBeLessThanOrEqual(.760001);expect(Math.abs(p.y)).toBeLessThanOrEqual(.760001);
   }
  }
 });
});
