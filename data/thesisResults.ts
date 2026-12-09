// Aggregate-only transcription from the author's private thesis experiment archive.
// No raw records, weights, private URLs or individual-level data are published.
export const controlledProtocol={dataset:"IMPTC",split:"scene_disjoint_v3",hz:3,observed:11,predicted:14,seed:42} as const;
export const controlledResults=[
  {
    "model": "GRU Late Fusion",
    "vru": "pedestrian",
    "ade": 0.381,
    "fde": 0.8611,
    "nll": null
  },
  {
    "model": "GRU Late Fusion",
    "vru": "cyclist",
    "ade": 0.7961,
    "fde": 1.9465,
    "nll": null
  },
  {
    "model": "GRU Late Fusion",
    "vru": "scooter",
    "ade": 1.7814,
    "fde": 4.3543,
    "nll": null
  },
  {
    "model": "GRU Late Fusion",
    "vru": "motorcycle",
    "ade": 4.9554,
    "fde": 13.6072,
    "nll": null
  },
  {
    "model": "Transformer",
    "vru": "pedestrian",
    "ade": 0.3814,
    "fde": 0.8576,
    "nll": null
  },
  {
    "model": "Transformer",
    "vru": "cyclist",
    "ade": 0.8248,
    "fde": 1.9747,
    "nll": null
  },
  {
    "model": "Transformer",
    "vru": "scooter",
    "ade": 1.9382,
    "fde": 4.7208,
    "nll": null
  },
  {
    "model": "Transformer",
    "vru": "motorcycle",
    "ade": 3.529,
    "fde": 6.9768,
    "nll": null
  },
  {
    "model": "Project MambaV2",
    "vru": "pedestrian",
    "ade": 0.3616,
    "fde": 0.8382,
    "nll": null
  },
  {
    "model": "Project MambaV2",
    "vru": "cyclist",
    "ade": 0.7626,
    "fde": 1.8783,
    "nll": null
  },
  {
    "model": "Project MambaV2",
    "vru": "scooter",
    "ade": 1.6806,
    "fde": 4.296,
    "nll": null
  },
  {
    "model": "Project MambaV2",
    "vru": "motorcycle",
    "ade": 2.2905,
    "fde": 8.2612,
    "nll": null
  },
  {
    "model": "Grid-GCN",
    "vru": "pedestrian",
    "ade": 0.3857,
    "fde": 0.8956,
    "nll": null
  },
  {
    "model": "Grid-GCN",
    "vru": "cyclist",
    "ade": 0.7948,
    "fde": 1.9122,
    "nll": null
  },
  {
    "model": "Grid-GCN",
    "vru": "scooter",
    "ade": 1.6123,
    "fde": 4.2122,
    "nll": null
  },
  {
    "model": "Grid-GCN",
    "vru": "motorcycle",
    "ade": 3.1233,
    "fde": 9.4773,
    "nll": null
  },
  {
    "model": "MDN",
    "vru": "pedestrian",
    "ade": 0.4275,
    "fde": 1.0051,
    "nll": -0.058467
  },
  {
    "model": "MDN",
    "vru": "cyclist",
    "ade": 0.7851,
    "fde": 1.9903,
    "nll": 0.155221
  },
  {
    "model": "MDN",
    "vru": "scooter",
    "ade": 1.9079,
    "fde": 5.1286,
    "nll": 2.76961
  },
  {
    "model": "MDN",
    "vru": "motorcycle",
    "ade": 2.2462,
    "fde": 4.7202,
    "nll": 3.022259
  }
] as const;
export const matchedResults=[
  {
    "model": "GRU",
    "ade": 0.333686176914745,
    "fde": 0.7434916981645434,
    "minDistanceMae": 0.10801853115835845,
    "pearson": 0.953180096111604
  },
  {
    "model": "MDN Mean",
    "ade": 0.31640035153578205,
    "fde": 0.6731296527117628,
    "minDistanceMae": 0.09903669946633285,
    "pearson": 0.9495584461703718
  },
  {
    "model": "MDN MAP",
    "ade": 0.3152004051441188,
    "fde": 0.6651114160584723,
    "minDistanceMae": 0.0977067558182256,
    "pearson": 0.9519464014573547
  }
] as const;
export const riskResults={
  "windows": 27,
  "thresholdM": 1,
  "sampledFutures": 100,
  "brier": 0.005470370370370371,
  "ece": 0.02333333333333333,
  "correlation": -0.8846575652966208
} as const;
export const exploratoryAblations=[
  {
    "variant": "FullContextConcat",
    "ade": 0.53170741,
    "fde": 1.22383225,
    "stride": 1,
    "eligible": false
  },
  {
    "variant": "NoGrid",
    "ade": 0.47973014,
    "fde": 1.15548635,
    "stride": 0.1,
    "eligible": false
  },
  {
    "variant": "NoTL",
    "ade": 0.44095132,
    "fde": 1.02081788,
    "stride": 0.1,
    "eligible": false
  },
  {
    "variant": "TrajectoryOnly",
    "ade": 0.48246539,
    "fde": 1.15886045,
    "stride": 0.1,
    "eligible": false
  }
] as const;
export const vruClasses=["pedestrian","cyclist","scooter","motorcycle"] as const;
