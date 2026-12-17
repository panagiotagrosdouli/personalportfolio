import {projectMap} from "../data/projects";
import {publicThesisSummary} from "../data/publicThesisSummary";
import {describe,it,expect} from "vitest";
import {publicProfile,professionalTitle,emailHref,pdfPath} from "../data/publicProfile";
import {publicRoutes} from "../data/publicRoutes";
import {publicNavigation,searchPublicNavigation} from "../data/publicNavigation";
import {flightNarrative} from "../data/flightNarrative";
describe("public portfolio source integrity",()=>{
 it("keeps the canonical public identity consistent with the historical narrative",()=>{
  expect(professionalTitle).toBe(`${publicProfile.name} | ${publicProfile.role}`);
  expect(flightNarrative[0].text).toContain(publicProfile.university);
  expect(flightNarrative[2].text).toContain(String(publicProfile.internship.year));
  expect(flightNarrative[2].text).toContain(publicProfile.internship.organization);
  expect(flightNarrative[3].text).toContain(String(publicProfile.graduation));
  expect(emailHref).toBe("mailto:"+publicProfile.contact.email);
  expect(pdfPath.endsWith(".pdf")).toBe(true);
 });
 it("keeps public thesis facts aligned with the academic record",()=>{
  const thesis=projectMap["diploma-thesis"];
  expect(publicThesisSummary.title).toBe(thesis.title);
  expect(publicThesisSummary.scientificQuestion).toBe(thesis.scientificQuestion);
  expect(publicThesisSummary.technicalContribution).toBe(thesis.technicalContribution);
 });
 it("exposes exactly the approved routes through the public navigation index",()=>{
  const links=publicNavigation.map(item=>item.href);
  expect(new Set(links).size).toBe(links.length);
  expect([...links].sort()).toEqual(publicRoutes.map(path=>path||"/").sort());
 });
 it("ranks relevant pages, recognizes Greek queries and excludes unselected projects",()=>{
  expect(searchPublicNavigation("CV")[0]?.href).toBe("/cv");
  expect(searchPublicNavigation("διπλωματική")[0]?.href).toBe("/projects/diploma-thesis");
  expect(searchPublicNavigation("βιογραφικό")[0]?.href).toBe("/cv");
  expect(searchPublicNavigation("AEGIS-VIO")).toEqual([]);
  for(const name of ["DynNav","SHIELD-VIO","Adaptive PC-FMCW ISAC"])expect(searchPublicNavigation(name)).toEqual([]);
  expect(searchPublicNavigation("EYLO").map(item=>item.href)).toEqual(["/creative"]);
 });
});
