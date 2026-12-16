/** Shared editorial description of the simulation, not an acceptance result. */
export const robotMissionStages = [
  { id: "uav", number: "01", label: "UAV", chapter: "Survey", title: "Aerial perception", question: "What can the robot observe from above?", methods: "Flight dynamics · simulated RGB and LiDAR", evidence: "Registered map evidence, when available" },
  { id: "ugv", number: "02", label: "UGV", chapter: "Mapping", title: "Ground autonomy", question: "Where am I, and what can I navigate?", methods: "Range sensing · SLAM · motion prediction", evidence: "Local map, pose and candidate corridor" },
  { id: "humanoid", number: "03", label: "Humanoid", chapter: "Motion", title: "Motion and action", question: "Does the evidence support the next move?", methods: "Observed-free route · gait reference · IK", evidence: "Candidate motion or hold; execution assessed separately" },
] as const;
