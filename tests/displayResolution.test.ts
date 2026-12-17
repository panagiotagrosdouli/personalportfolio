import {describe,it,expect,vi} from "vitest";
import {observeDisplayResolution} from "../lib/displayResolution";

describe("display resolution lifecycle",()=>{
 it("tracks successive DPR-only changes and cleans up old and current listeners",()=>{
  const queries:{value:string;events:EventTarget}[]=[],events=new EventTarget();
  const host={devicePixelRatio:1,matchMedia:(value:string)=>{
   const target=new EventTarget();queries.push({value,events:target});return target;
  },addEventListener:events.addEventListener.bind(events),removeEventListener:events.removeEventListener.bind(events)};
  const resize=vi.fn(),stop=observeDisplayResolution(host as unknown as Window,resize);
  expect(queries[0].value).toBe("(resolution: 1dppx)");
  host.devicePixelRatio=2;queries[0].events.dispatchEvent(new Event("change"));
  expect(queries[1].value).toBe("(resolution: 2dppx)");expect(resize).toHaveBeenCalledTimes(1);
  queries[0].events.dispatchEvent(new Event("change"));expect(resize).toHaveBeenCalledTimes(1);
  host.devicePixelRatio=3;events.dispatchEvent(new Event("resize"));
  expect(queries[2].value).toBe("(resolution: 3dppx)");expect(resize).toHaveBeenCalledTimes(2);
  stop();queries[2].events.dispatchEvent(new Event("change"));events.dispatchEvent(new Event("resize"));
  expect(resize).toHaveBeenCalledTimes(2);
 });
});
