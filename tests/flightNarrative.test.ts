import { describe, expect, it } from "vitest";
import { flightNarrative, flightNarrativeIndex } from "../data/flightNarrative";

describe("mission narrative", () => {
  it("has exactly five ordered, distinct, nonempty chapters", () => {
    expect(flightNarrative.map(c => c.at)).toEqual([0, .20, .43, .65, .85]);
    expect(new Set(flightNarrative.map(c => c.title)).size).toBe(5);
    expect(flightNarrative.every(c => c.label.length > 0 && c.text.length > 0)).toBe(true);
  });
  it("selects chapters by mission progress at every boundary", () => {
    flightNarrative.forEach((c, i) => {
      expect(flightNarrativeIndex(c.at)).toBe(i);
      if (i > 0) expect(flightNarrativeIndex(c.at - 1e-6)).toBe(i - 1);
    });
    expect(flightNarrativeIndex(1)).toBe(4);
    expect(flightNarrativeIndex(2)).toBe(4);
    expect(flightNarrativeIndex(-1)).toBe(0);
    expect(flightNarrativeIndex(NaN)).toBe(0);
  });
});
