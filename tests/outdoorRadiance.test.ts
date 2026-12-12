import {describe,it,expect} from "vitest";
import * as THREE from "three";
import {createOutdoorRadiance} from "../lib/outdoorRadiance";
describe("outdoor radiance",()=>{
 it("preserves every original HDR texel with the actual linear Three.js colors",()=>{
  const top=new THREE.Color(0x91bde6),horizon=new THREE.Color(0xe4e9e9),earth=new THREE.Color(0x777e58),color=new THREE.Color(),sun=new THREE.Vector3(-28,38,19).normalize(),direction=new THREE.Vector3(),original=new Float32Array(256*128*4);
  for(let y=0;y<128;y++)for(let x=0;x<256;x++){
   const theta=(y+.5)/128*Math.PI,phi=(x+.5)/256*2*Math.PI;
   direction.set(-Math.sin(theta)*Math.cos(phi),Math.cos(theta),Math.sin(theta)*Math.sin(phi));
   const h=direction.y;if(h>=0)color.copy(horizon).lerp(top,Math.pow(h,.55));else color.copy(horizon).lerp(earth,Math.min(1,-h*4));
   const glow=Math.pow(Math.max(0,direction.dot(sun)),64)*1.6,i=(y*256+x)*4;
   original[i]=color.r+glow;original[i+1]=color.g+glow*.91;original[i+2]=color.b+glow*.74;original[i+3]=1;
  }
  const actual=createOutdoorRadiance(top,horizon,earth,sun);
  expect(actual.length).toBe(original.length);
  expect(actual.every((v,i)=>Object.is(v,original[i]))).toBe(true);
 });
});
