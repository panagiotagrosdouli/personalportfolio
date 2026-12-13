// Canonical personal narrative, restored from revision 748b5ad; preserve verbatim.
// Keep runtime captions in one place; the browser acceptance snapshot is intentionally independent.
export const flightNarrative = [
  {
    "at": 0,
    "label": "01 / THE BEGINNING",
    "title": "Every journey begins somewhere.",
    "text": "Mine began at Democritus University of Thrace (DUTH), where I studied Electrical and Computer Engineering at the Kimmeria campus in Xanthi, Greece."
  },
  {
    "at": 0.2,
    "label": "02 / DISCOVERY",
    "title": "Learning to understand the world.",
    "text": "During my studies, I discovered how mathematics, software and artificial intelligence can help machines perceive and interpret their surroundings."
  },
  {
    "at": 0.43,
    "label": "03 / FROM THEORY TO PRACTICE",
    "title": "Taking engineering into industry.",
    "text": "In 2025, my robotics and computer vision internship at OZZIE Robotics brought academic knowledge into an industrial setting."
  },
  {
    "at": 0.65,
    "label": "04 / A NEW CHAPTER",
    "title": "From university to engineering.",
    "text": "In 2026, I completed my five-year Integrated MEng and diploma thesis on vulnerable road-user trajectory prediction."
  },
  {
    "at": 0.85,
    "label": "05 / PERCEPTION INTO ACTION",
    "title": "The curiosity continues.",
    "text": "The aerial survey returns to its launch point and lands. A ground robot then begins local mapping with its own LiDAR and odometry."
  }
] as const;

/** Chapter selection uses normalized mission progress, never wall-clock time. */
export function flightNarrativeIndex(progress: number): number {
  const normalized = Number.isFinite(progress) ? Math.min(1, Math.max(0, progress)) : 0;
  return flightNarrative.reduce((index, chapter, i) => normalized >= chapter.at ? i : index, 0);
}

// Explanatory layer, separate from the owner-approved personal story.
export const missionExplanation = {
  aerial: "Aerial perception: the drone reconstructs range observations and estimates its position; a local map prior is retained for the ground robot.",
  transferred: "Retained near-ground returns from the launch area supply a weak local map prior through a schematic registration. The ground robot refines it using its own LiDAR and wheel odometry, while estimating its pose.",
  retainedOnly: "The aerial survey is retained for comparison. No local prior is available; the ground robot builds its map from its own simulated observations.",
  independent: "No aerial prior is available. The ground robot independently estimates its pose and maps the local environment using simulated sensors.",
  complete: "Local mapping is complete. The frozen occupancy map is handed to the humanoid motion decision: approach through observed free space, or hold.",
  direction: "I want to explore how perception and prediction can inform safer autonomous decisions.",
  scope: "Illustrative simulation: the local geometry and registration are schematic, not hardware-validated research or a survey-grade campus map."
} as const;

// Personal narrative for the two later acts. These are interests and a
// completed academic topic, not claims that the demo reproduces thesis work.
export const missionIdentity = {
  mapping: "My interest in robotics starts with a question: how can a machine make sense of the world through its sensors?",
  motion: "My diploma thesis explored human-motion prediction. I want to connect perception and prediction with autonomous decisions.",
} as const;
