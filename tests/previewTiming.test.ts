import {describe,it,expect} from "vitest";
import {PREVIEW_FLIGHT_MS,PREVIEW_SLAM_MS} from "../lib/previewTiming";
describe("cinematic preview budgets",()=>{it("keeps the nominal combined excerpt under 25 seconds",()=>{expect(PREVIEW_FLIGHT_MS).toBeLessThanOrEqual(12000);expect(PREVIEW_SLAM_MS).toBeLessThanOrEqual(10000);expect(PREVIEW_FLIGHT_MS+PREVIEW_SLAM_MS).toBeLessThan(25000);});});
