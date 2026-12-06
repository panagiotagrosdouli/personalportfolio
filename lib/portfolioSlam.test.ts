import {describe,it,expect} from "vitest";
import {ray,scan,integrate,match,index,canMove,cameraFrame,NX,NY} from "./portfolioSlam";
describe("portfolio simulator",()=>{
 it("returns nearest wall intersection",()=>{const b=ray({x:100,y:100,a:Math.PI},0);expect(b.hit).toBe(true);expect(b.r).toBeCloseTo(60);});
 it("updates free space and occupied endpoints",()=>{const map=new Float32Array(NX*NY);integrate(map,{x:100,y:100,a:Math.PI},[{a:0,r:60,hit:true}]);expect(map[index(80,100)]).toBeLessThan(0);expect(map[index(40,100)]).toBeGreaterThan(0);});
 it("keeps the initial pose when matching an empty grid",()=>{const p={x:100,y:100,a:0};expect(match(new Float32Array(NX*NY),p,scan(p))).toEqual(p);});
 it("rejects collisions and computes camera pixel gradients",()=>{expect(canMove({x:40,y:100,a:0})).toBe(false);const f=cameraFrame({x:100,y:100,a:Math.PI});expect(f.rgb.length).toBe(160*80*4);expect(f.edges.length).toBe(f.rgb.length);expect(f.features).toBeGreaterThan(0);});
});
