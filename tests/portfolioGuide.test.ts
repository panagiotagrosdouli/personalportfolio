import {describe,it,expect} from "vitest";
import {retrievePortfolioTopic} from "../lib/portfolioGuide";
describe("grounded portfolio guide",()=>{it("matches documented topics",()=>{expect(retrievePortfolioTopic("Explain SLAM")?.title).toBe("Campus introduction");expect(retrievePortfolioTopic("διπλωματική")?.title).toBe("Diploma thesis");});it("does not fabricate unknown answers",()=>{expect(retrievePortfolioTopic("weather tomorrow")).toBeNull();});});

describe("CV and project guide aliases",()=>{it("finds CV in English and Greek",()=>{expect(retrievePortfolioTopic("CV")?.href).toBe("/cv");expect(retrievePortfolioTopic("βιογραφικό")?.href).toBe("/cv");});it("finds the flagship thesis by alias",()=>{expect(retrievePortfolioTopic("SafeCrossAI")?.href).toBe("/projects/diploma-thesis");});it("does not mistake unrelated substrings for CV",()=>{expect(retrievePortfolioTopic("abcvalue")).toBeNull();});});

 it("does not promote excluded research case studies",()=>{expect(retrievePortfolioTopic("DynNav")).toBeNull();expect(retrievePortfolioTopic("AEGIS-VIO")).toBeNull();});

it("keeps the public thesis guide aligned with the brief overview",()=>{
 const t=retrievePortfolioTopic("thesis");expect(t?.href).toBe("/projects/diploma-thesis");expect(t?.body).toContain("IMPTC");expect(t?.body).not.toContain("selected recorded numerical results");
});

import {localizedTopic,quickGuideTopics,topics} from "../lib/portfolioGuide";
it("localizes documented topics and keeps source destinations identical",()=>{
 for(const topic of topics){const en=localizedTopic(topic,"en"),el=localizedTopic(topic,"el");expect(el.href).toBe(en.href);expect(el.body).not.toBe(en.body);expect(el.body.length).toBeGreaterThan(15);}
 expect(retrievePortfolioTopic("research lab")?.href).toBe("/research");
 expect(retrievePortfolioTopic("υπολογιστική όραση")?.href).toBe("/about");
 expect(quickGuideTopics.every(title=>topics.some(t=>t.title===title))).toBe(true);
});

import {resolveGuideQuestion,guideDetail} from "../lib/portfolioGuide";
it("handles follow-up questions without inventing code or identity",()=>{
 const topic=retrievePortfolioTopic("drone");expect(topic?.title).toBe("Campus introduction");
 expect(resolveGuideQuestion("tell me more",topic).kind).toBe("detail");
 expect(resolveGuideQuestion("show me the scripts",topic).kind).toBe("code");
 expect(resolveGuideQuestion("γεια σου").kind).toBe("greeting");
 expect(resolveGuideQuestion("who are you").kind).toBe("identity");
 expect(retrievePortfolioTopic("abcvalue")).toBeNull();
 expect(guideDetail(topic!,"en")).toContain("LiDAR");
});
