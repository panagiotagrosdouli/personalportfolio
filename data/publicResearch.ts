export const publicResearch = [
  {
    slug: "safecrossai",
    title: "Trajectory Prediction of Vulnerable Road Users at Smart Intersections for Road Safety and Autonomous Driving Applications",
    shortTitle: "Vulnerable road-user trajectory prediction",
    label: "Completed diploma thesis · 2026",
    summary: "A study of how trajectory history and scene context can support future-motion prediction for pedestrians and other vulnerable road users at smart intersections.",
    href: "/projects/safecrossai",
    image: "/datasets/imptc/sample_01_overview.jpg",
    alt: "Example scene from the IMPTC smart-intersection dataset used in the thesis; this is dataset imagery, not a model result.",
    evidence: "Dataset example · not a model result",
    abstract: "This diploma thesis studies future-trajectory prediction for vulnerable road users at smart intersections. It compares deterministic and probabilistic deep-learning approaches across pedestrian, cyclist, scooter and motorcycle trajectories, and examines whether traffic-light state, velocity, distance and structured spatial context improve forecasting.",
    scientificQuestion: "Can multimodal context—motion, distance, traffic-light state and spatial grids—improve vulnerable road-user trajectory prediction over historical trajectory alone?",
    methodology: ["GRU/LSTM recurrent models", "Transformer attention and Mamba/state-space models", "Graph-convolution interaction modeling", "Mixture Density Networks for probabilistic forecasts"],
    experiments: ["Model-family comparison", "Trajectory-only and contextual-feature ablations", "MDN component-count and decoding-strategy studies", "Temporal sampling analysis across 3–20 Hz", "Prediction error across the forecast horizon"],
    metrics: ["ADE", "FDE", "Negative Log-Likelihood", "Predictive uncertainty", "Pearson correlation"],
    limitations: ["Some scripts retain absolute paths from the original server environment.", "Full reproduction may require the original dataset organization, GPU environment and Git LFS artifacts.", "The archive includes exploratory, smoke-test, intermediate and final runs that require explicit filtering.", "A unified software and data license has not yet been confirmed."],
    future: ["Create a portable reproduction protocol", "Evaluate cross-dataset generalization", "Calibrate probabilistic forecasts", "Study real-time inference"],
  },
  {
    slug: "dynnav",
    title: "DynNav: Planning to Preserve Escape Options",
    shortTitle: "DynNav",
    label: "Independent robotics research · active",
    summary: "A robotics research framework that studies whether action-history-aware planning can preserve safe-return options when robot actions can trigger future changes in environment connectivity.",
    href: "/projects/dynnav",
    image: "/project-media/dynnav-routes.png",
    alt: "A simulated grid-world route comparison from DynNav, illustrating planning under returnability constraints.",
    evidence: "Software simulation output · not a physical-robot experiment",
  },
] as const;

export const publicResearchMap = Object.fromEntries(publicResearch.map((item) => [item.slug, item])) as Record<(typeof publicResearch)[number]["slug"], (typeof publicResearch)[number]>;

export const dynNavEvidence = {
  question: "Does executed path history contain recoverability-relevant information that a state-only future-risk model discards when robot actions activate future topology hazards?",
  method: [
    "The reference planner searches an augmented state: grid position plus the set of hazards activated by executed transitions.",
    "For bounded hazard sets, the reference implementation enumerates possible future closures and estimates the probability of returning to a designated safe region.",
    "A* and Dijkstra shortest-path references, a state-only baseline, an exact history-aware A* planner, a critical-cut approximation and a hard safe-return planner are present in the repository.",
    "A separate incremental recoverability D* Lite implementation includes tests for obstacle updates and moving-start online replanning.",
  ],
  findings: [
    { scenario: "Fork topology", shortest: "0.810", history: "0.000" },
    { scenario: "L-room topology", shortest: "0.756", history: "0.000" },
    { scenario: "Chamber topology", shortest: "0.890", history: "0.000" },
  ],
  findingsNote: "These are irreversible-failure rates from retained, controlled synthetic/geometric studies. The three hand-authored topology evaluations used 500 paired seeds per topology. They are mechanism-level evidence, not physical robot results, broad generalization or a safety guarantee.",
  limitations: [
    "Results are specific to the stated controlled environments and assumptions; arbitrary-map generalization remains unestablished.",
    "Recoverability probabilities are model-based and have not been calibrated to real-world recovery outcomes.",
    "The critical-cut approximation has retained counterexamples and is not universally exact.",
    "The ROS 2 Jazzy/Nav2 integration and Gazebo protocol establish software integration and a commissioning pathway, not physical efficacy.",
    "The repository does not claim safety certification, a formal safety guarantee or demonstrated physical-robot efficacy.",
  ],
} as const;
