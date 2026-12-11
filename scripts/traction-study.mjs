import { createRequire } from "node:module";
import { resolve } from "node:path";

const require = createRequire(import.meta.url);
if (!process.argv[2]) throw Error("Provide the compiled benchmark directory");
const directory = resolve(process.argv[2]);
const { WORLDS } = require(resolve(directory, "phaseThreeBenchmark.js"));
const { FUSION_SEEDS } = require(resolve(directory, "phaseFourBenchmark.js"));
const { createCourtyardSimulation, advanceCourtyardSimulation, courtyardRouteComplete, simulationDiagnostics } =
  require(resolve(directory, "portfolioSlam.js"));

console.log("world,seed,friction,complete,steps,blockedSteps,recoveryAttempts,positionRmseM");
for (const world of WORLDS) {
  for (const seed of FUSION_SEEDS) {
    for (const friction of [.95, .35, .15]) {
      const sim = createCourtyardSimulation(seed, 1.2, true, undefined, friction, { robust: true, world });
      while (sim.steps < 1500 && !courtyardRouteComplete(sim)) advanceCourtyardSimulation(sim);
      console.log([world.id, seed, friction, Number(courtyardRouteComplete(sim)), sim.steps,
        sim.blockedSteps, sim.recoveryAttempts, simulationDiagnostics(sim).positionRmse].join(","));
    }
  }
}
