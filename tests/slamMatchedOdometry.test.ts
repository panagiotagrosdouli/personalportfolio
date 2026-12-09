import {describe,it,expect} from "vitest";
import {createCourtyardSimulation,advanceCourtyardSimulation,simulationDiagnostics} from "../lib/portfolioSlam";
describe("matched-input odometry diagnostic",()=>{it("retains independent raw odometry and synchronized trajectories",()=>{const s=createCourtyardSimulation(2026);for(let i=0;i<600;i++)advanceCourtyardSimulation(s);expect(s.rawTrail.length).toBe(s.truthTrail.length);expect(s.rawTrail.length).toBe(s.trail.length);expect(simulationDiagnostics(s).rawOdometryRmse).toBeGreaterThan(0);expect(s.rawOdometry).not.toBe(s.estimate);});});

import {snapshotSimulation} from "../lib/slamWorkerProtocol";
it("keeps all displayed pose baselines synchronized across the worker boundary",()=>{const s=createCourtyardSimulation(2026);for(let i=0;i<120;i++)advanceCourtyardSimulation(s);const snap=snapshotSimulation(s,true);expect(snap.biasedOdometry).toEqual(s.biasedOdometry);expect(snap.rawOdometry).toEqual(s.rawOdometry);expect(snap.odometry).toEqual(s.odometry);expect(snap.scanPose).toEqual(s.scanPose);expect(snap.map).toEqual(s.map);expect(snap.map).not.toBe(s.map);});
