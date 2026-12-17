import {describe,it,expect} from "vitest";
import {independentProjects,independentProjectSource} from "../data/independentProjects";
import {publicProjectSlugs} from "../data/publicRoutes";
describe("independent public project evidence",()=>{
 it("keeps all four projects distinct from the completed diploma thesis",()=>{
  expect(independentProjects.map(p=>p.id)).toEqual(["dynnav","shield-vio","adaptive-pc-fmcw-isac","eylo"]);
  expect(publicProjectSlugs).toEqual(["diploma-thesis"]);
  for(const project of independentProjects){
   expect(project.evidence.length).toBeGreaterThan(30);expect(project.limits.length).toBeGreaterThan(30);
   expect(project.revision).toMatch(/^[a-f0-9]{40}$/);
   expect(independentProjectSource(project)).toBe("https://github.com/panagiotagrosdouli/"+project.repo+"/blob/"+project.revision+"/README.md");
  }
  expect(independentProjects[3].limits).toContain("NO-GO");
  expect(independentProjects[0].limits).toContain("failed");
 });
});
