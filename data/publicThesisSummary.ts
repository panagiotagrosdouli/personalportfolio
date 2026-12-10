// Canonical, public-facing thesis facts shared by the portfolio and methodology page.
export const publicThesisSummary={
  "title": "Trajectory Prediction of Vulnerable Road Users at Smart Intersections for Road Safety and Autonomous Driving Applications",
  "scientificQuestion": "Can multimodal context—motion, distance, traffic-light state, and spatial grids—improve VRU trajectory prediction over historical trajectory alone?",
  "overview": "Trajectory forecasting for pedestrians, cyclists, scooter riders and motorcyclists using the IMPTC dataset.",
  "technicalContribution": "Comparison of recurrent, attention-based, graph-based, state-space, and probabilistic trajectory prediction models, including contextual features and temporal sampling.",
  "contributions": [
    "End-to-end trajectory preprocessing and model-evaluation workflow",
    "Evaluation across pedestrian, cyclist, scooter, motorcycle, and grouped Cycle+Scooter settings",
    "Recurrent, Transformer, Mamba/SSM, GCN, and MDN model comparisons",
    "Trajectory-only and multimodal context-fusion ablations",
    "Documented preprocessing, sequence construction and controlled evaluation procedures"
  ],
  "methodology": [
    "GRU/LSTM and deep fusion",
    "Transformer and Mamba/SSM",
    "GCN interaction modelling",
    "Mixture Density Networks"
  ],
  "experiments": [
    "Comparison of trajectory prediction model families",
    "Multimodal ablations: trajectory-only, no-grid, no-traffic-light, no-velocity, and no-distance",
    "MDN component-count and decoding-strategy studies",
    "Temporal sampling analysis across 3–20 Hz",
    "Prediction error across the forecasting horizon"
  ],
  "metrics": [
    "ADE",
    "FDE",
    "Negative Log-Likelihood",
    "Predictive uncertainty",
    "Pearson correlation"
  ]
} as const;
