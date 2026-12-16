// @vitest-environment jsdom
import {describe,it,expect} from "vitest";
import {loadMissionStyles} from "../lib/missionStyles";
describe("deferred scene stylesheet",()=>{
 it("loads only on request, shares in-flight work, and resolves after the stylesheet loads",async()=>{
  const doc=document.implementation.createHTMLDocument("mission");
  expect(doc.querySelector("link[data-mission-styles]")).toBeNull();
  const first=loadMissionStyles(doc),second=loadMissionStyles(doc);
  expect(first).toBe(second);
  const links=doc.querySelectorAll("link[data-mission-styles]");
  expect(links).toHaveLength(1);
  expect(links[0].getAttribute("href")).toMatch(/mission-scene-[a-f0-9]+\.css$/);
  let ready=false;void first.then(()=>{ready=true;});
  await Promise.resolve();expect(ready).toBe(false);
  links[0].dispatchEvent(new Event("load"));await first;
  expect(ready).toBe(true);expect(loadMissionStyles(doc)).toBe(first);
 });
 it("rejects failed CSS and permits a later independent request",async()=>{
  const doc=document.implementation.createHTMLDocument("mission");
  const failed=loadMissionStyles(doc);
  doc.querySelector("link")!.dispatchEvent(new Event("error"));
  await expect(failed).rejects.toThrow("Mission styles unavailable");
  expect(doc.querySelector("link")).toBeNull();
  const retry=loadMissionStyles(doc);expect(retry).not.toBe(failed);
  doc.querySelector("link")!.dispatchEvent(new Event("load"));await retry;
 });
});
