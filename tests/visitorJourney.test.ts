import {describe,it,expect} from "vitest";
import {visitorIntents,visitorJourneys,flightConnections,groundConnection,finaleConnection,journeyLinks,isVisitorIntent} from "../data/visitorJourney";
import {flightNarrative} from "../data/flightNarrative";
import {publicNavigation} from "../data/publicNavigation";

describe("visitor-guided portfolio",()=>{
 it("maps every existing flight chapter to a real public destination",()=>{
  expect(flightConnections).toHaveLength(flightNarrative.length);
  const routes=new Set(publicNavigation.map(item=>item.href));
  for(const entry of [...flightConnections,groundConnection,finaleConnection,...visitorIntents.map(intent=>visitorJourneys[intent].destination)]){
   expect(routes.has(entry.href.split("#")[0])).toBe(true);
   expect(entry.context.length).toBeGreaterThan(0);
  }
 });
 it("keeps the selected visitor goal available throughout the mission without duplicate links",()=>{
  for(const intent of visitorIntents){
   for(const stage of [...flightConnections,groundConnection,finaleConnection]){
    const links=journeyLinks(stage,intent);
    expect(links[0]).toBe(stage);
    expect(links.some(link=>link.href===visitorJourneys[intent].destination.href)).toBe(true);
    expect(new Set(links.map(link=>link.href)).size).toBe(links.length);
   }
  }
  expect(journeyLinks(groundConnection).some(link=>link.href==="/cv")).toBe(true);
 });
 it("routes each visitor to an existing simulation mode and rejects unknown goals",()=>{
  expect(visitorJourneys.research.mode).toBe("research");
  expect(visitorJourneys.engineering.mode).toBe("engineering");
  expect(visitorJourneys.recruitment.mode).toBe("flight");
  for(const intent of visitorIntents)expect(isVisitorIntent(intent)).toBe(true);
  for(const invalid of [undefined,null,"unknown",{},123])expect(isVisitorIntent(invalid)).toBe(false);
 });
});
