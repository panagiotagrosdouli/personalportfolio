import { describe, expect, it } from "vitest";
import { featuredStudies } from "../data/featuredResearch";
import { projectMedia } from "../data/projectMedia";
import { projects } from "../data/projects";
import { dynNavEvidence, publicResearch } from "../data/publicResearch";
import { selectedProjectSlugs } from "../data/selectedResearch";

describe("portfolio research integrity", () => {
  it("publishes only the diploma thesis and DynNav", () => {
    expect(selectedProjectSlugs).toEqual(["safecrossai", "dynnav"]);
    expect(publicResearch.map((study) => study.slug)).toEqual(["safecrossai", "dynnav"]);
    expect(featuredStudies.map((study) => study.href)).toEqual(["/projects/safecrossai", "/projects/dynnav"]);
    expect(new Set(featuredStudies.map(study => study.href)).size).toBe(featuredStudies.length);
  });
  it("links featured studies only to the two public routes", () => {
    for (const study of featuredStudies) {
      expect(study.href.startsWith("/projects/")).toBe(true);
      const slug = study.href.split("/")[2];
      expect(selectedProjectSlugs.includes(slug as (typeof selectedProjectSlugs)[number])).toBe(true);
      expect(study.image.startsWith("/")).toBe(true);
      expect(study.alt.length).toBeGreaterThan(15);
      expect(study.provenance.length).toBeGreaterThan(10);
    }
  });
  it("never passes conceptual art off as experimental screenshots", () => {
    for (const study of featuredStudies) {
      if (study.image.includes("/concept-")) {
        expect(study.provenance.toLowerCase()).toMatch(/artistic concept/);
        expect(study.provenance.toLowerCase()).toMatch(/not a/);
      }
    }
    for (const media of Object.values(projectMedia)) {
      if (media.src.includes("/concept-")) {
        expect(media.label.toLowerCase()).toMatch(/illustration/);
      }
    }
  });
  it("maintains project route uniqueness and a research question", () => {
    expect(new Set(projects.map(project => project.slug)).size).toEqual(projects.length);
    for (const project of projects) {
      expect(project.scientificQuestion.length).toBeGreaterThan(15);
      expect(project.limitations.length).toBeGreaterThan(0);
    }
  });
  it("states DynNav evidence boundaries alongside computational results", () => {
    expect(dynNavEvidence.findings).toHaveLength(3);
    expect(dynNavEvidence.findingsNote).toMatch(/synthetic/i);
    expect(dynNavEvidence.limitations.join(" ")).toMatch(/physical-robot efficacy/i);
    expect(dynNavEvidence.limitations.join(" ")).toMatch(/safety guarantee/i);
  });
});
