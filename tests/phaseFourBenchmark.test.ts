import {describe,it,expect} from "vitest";
import {FUSION_SEEDS,runFusionTrial} from "../lib/phaseFourBenchmark";
import {WORLDS,EVALUATION_SEEDS} from "../lib/phaseThreeBenchmark";
describe("phase IV independent evaluation",()=>{it("keeps calibration and evaluation seeds separate and records a real run",()=>{expect(FUSION_SEEDS.some(s=>EVALUATION_SEEDS.includes(s))).toBe(false);const r=runFusionTrial(WORLDS[0],7101,"both","nominal");expect(r.scans).toBeGreaterThan(0);expect(r.rmse).not.toBeNull();},30000);});