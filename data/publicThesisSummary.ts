// Only thesis facts used by the public browser-based portfolio guide.
export const publicThesisSummary={
  "title": "Trajectory Prediction of Vulnerable Road Users at Smart Intersections for Road Safety and Autonomous Driving Applications",
  "overview": "This diploma thesis studies future-trajectory prediction for vulnerable road users at smart intersections. It compares deterministic and probabilistic deep-learning architectures across pedestrian, cyclist, scooter, and motorcycle trajectories, and tests whether traffic-light state, velocity, distance, and structured spatial context improve forecasting accuracy.",
  "technicalContribution": "Comparison of recurrent, attention-based, graph-based, state-space, and probabilistic trajectory prediction models, including contextual features and temporal sampling.",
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
