import {describe,expect,it} from "vitest";
import {LandingSurvey} from "../lib/landingAssessment";
function plane(s:LandingSurvey,gradient=0){for(let z=-6;z<=6;z+=.5)for(let x=-6;x<=6;x+=.5)s.observe(x,gradient*x,z);}
describe("landing patch from reconstructed observations",()=>{
 it("selects a flat fully observed patch, accounting for uncertainty",()=>{
  const s=new LandingSurvey({x:0,z:0});plane(s);const a=s.assess(.2);
  expect(a.status).toBe("candidate");if(a.status==="candidate"){expect(a.candidate.x).toBe(0);expect(a.candidate.z).toBe(0);expect(a.candidate.coverage).toBe(1);expect(a.candidate.clearanceM).toBeCloseTo(1.7);}
 });
 it("holds for unknown, steep or uncertain patches",()=>{
  const a=new LandingSurvey({x:0,z:0});expect(a.assess(.1).status).toBe("hold");a.observe(0,0,0);expect(a.assess(.1).status).toBe("hold");
  const b=new LandingSurvey({x:0,z:0});plane(b,.3);expect(b.assess(.1).status).toBe("hold");expect(b.assess(1).status).toBe("hold");
 });
 it("rejects elevated returns across the entire candidate region",()=>{
  const a=new LandingSurvey({x:0,z:0});plane(a);for(let z=-4;z<=4;z+=.5)for(let x=-4;x<=4;x+=.5)a.observe(x,.8,z);
  expect(a.assess(.1).status).toBe("hold");
 });
});
