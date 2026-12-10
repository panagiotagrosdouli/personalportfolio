import {describe,it,expect} from "vitest";
import {publicNavigationCurrent} from "../data/publicNavigation";
describe("current page semantics",()=>{
 it("normalizes static export trailing slashes",()=>{
  expect(publicNavigationCurrent("/research/","/research")).toBe("page");
  expect(publicNavigationCurrent("/contact/","/contact")).toBe("page");
  expect(publicNavigationCurrent("/","/")).toBe("page");
 });
 it("marks an ancestor but not unrelated prefix paths",()=>{
  expect(publicNavigationCurrent("/projects/diploma-thesis/","/projects")).toBe("location");
  expect(publicNavigationCurrent("/projects-old/","/projects")).toBeUndefined();
  expect(publicNavigationCurrent("/projects/","/")).toBeUndefined();
 });
});
