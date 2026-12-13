import {describe,expect,it} from "vitest";
import {portfolioJourney,journeyContinuation} from "../data/portfolioJourney";
import {publicRoutes} from "../data/publicRoutes";

describe("connected portfolio narrative",()=>{
 it("connects perception, prediction, action and creation without conflating work types",()=>{
  expect(portfolioJourney.map(s=>s.id)).toEqual(["perceive","predict","act","create"]);
  expect(new Set(portfolioJourney.map(s=>s.kind)).size).toBe(4);
  expect(portfolioJourney.find(s=>s.id==="act")?.kind).toBe("Educational simulation");
 });
 it("links only to public routes and does not replay the intro on deep-link navigation",()=>{
  const links=[...portfolioJourney.map(s=>s.href),...Object.values(journeyContinuation).flatMap(s=>[s.next.href,s.related.href])];
  for(const href of links){
   const url=new URL(href,"https://portfolio.example");
   expect(publicRoutes).toContain(url.pathname==="/"?"":url.pathname);
   if(url.pathname==="/")expect(url.searchParams.get("view")).toBe("portfolio");
  }
  expect(Object.keys(journeyContinuation).sort()).toEqual(["about","contact","creative","cv","projects","research","thesis"]);
 });
});
