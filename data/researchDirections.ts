/** Proposed studies, not completed research or reported experimental results. */
export const researchDirections = [
  {
    id: "estimation",
    title: "Reliable state estimation",
    question: "How can a robot detect when its estimate of the world is becoming unreliable?",
    hypothesis: "Combining complementary sensor observations with consistency monitoring may reduce localization degradation compared with a fixed fusion policy.",
    experiment: "Compare a fixed fusion baseline with uncertainty-aware fusion under controlled visual degradation, range noise and sensor dropout.",
    evaluation: "Trajectory error, estimation consistency and failure-detection delay."
  },
  {
    id: "prediction",
    title: "Uncertainty-aware motion decisions",
    question: "When should uncertain motion forecasts change a robot’s decision to proceed, slow down or stop?",
    hypothesis: "Accounting for calibrated predictive uncertainty may reduce unsafe decisions without imposing unnecessary stops.",
    experiment: "Compare point-forecast and probabilistic decision policies on matched simulated human-motion scenarios, varying context and observation quality.",
    evaluation: "Forecast calibration, minimum separation, intervention frequency and task completion."
  },
  {
    id: "cooperation",
    title: "Cooperative perception and mapping",
    question: "When does an uncertain aerial map prior actually improve a ground robot’s local estimate?",
    hypothesis: "Confidence-aware integration may help when registration is reliable, while limiting damage from inconsistent priors.",
    experiment: "Compare independent ground SLAM, unweighted prior fusion and confidence-aware fusion under controlled registration offsets and sparse observations.",
    evaluation: "Pose error, occupancy accuracy, explored coverage and degradation as alignment error increases."
  }
] as const;
