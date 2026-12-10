// Last recorded main-branch copy, restored by dac39598. Owner approval is not independently established.
// Keep runtime captions in one place; the browser acceptance snapshot is intentionally independent.
export const flightNarrative = [
  {
    "at": 0,
    "label": "01 / THE BEGINNING",
    "title": "Where curiosity became engineering.",
    "text": "My journey began at Democritus University of Thrace (DUTH), where I studied Electrical and Computer Engineering in Xanthi."
  },
  {
    "at": 0.2,
    "label": "02 / DISCOVERY",
    "title": "Teaching machines to perceive.",
    "text": "Robotics, computer vision and artificial intelligence connect perception with intelligent motion."
  },
  {
    "at": 0.43,
    "label": "03 / ENGINEERING IN PRACTICE",
    "title": "Turning knowledge into action.",
    "text": "At OZZIE Robotics in 2025, I worked on computer vision for autonomous delivery robots."
  },
  {
    "at": 0.65,
    "label": "04 / RESEARCH",
    "title": "Understanding motion. Anticipating the future.",
    "text": "My Integrated MEng diploma thesis explores trajectory prediction for vulnerable road users."
  },
  {
    "at": 0.85,
    "label": "05 / THE NEXT CHAPTER",
    "title": "From perception to intelligent motion.",
    "text": "The simulated drone returns and lands before the ground robot begins local SLAM."
  }
] as const;

/** Chapter selection uses normalized mission progress, never wall-clock time. */
export function flightNarrativeIndex(progress: number): number {
  const normalized = Number.isFinite(progress) ? Math.min(1, Math.max(0, progress)) : 0;
  return flightNarrative.reduce((index, chapter, i) => normalized >= chapter.at ? i : index, 0);
}
