import { describe, it, expect } from "vitest";
import { publicThesisSummary } from "../data/publicThesisSummary";
import * as results from "../data/thesisResults";
describe("thesis publication boundary", () => {
  it("withholds numerical evidence and experimental details", () => {
    expect(Object.keys(results)).toEqual([]);
    expect(publicThesisSummary.experiments).toEqual([]);
    expect(publicThesisSummary.metrics).toEqual([]);
    expect(publicThesisSummary.publicationNotice).toContain("future publication");
  });
});
