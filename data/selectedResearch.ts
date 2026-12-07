/** The only research case studies intended for public presentation. */
export const selectedProjectSlugs = ["safecrossai", "dynnav"] as const;
export const researchAxes = [
  { title: "Human motion forecasting", question: "How can an autonomous system anticipate a vulnerable road user's motion from trajectory history and scene context?", methods: "Deep learning · multimodal context · deterministic and probabilistic forecasting", slugs: ["safecrossai"] },
  { title: "Recoverability-aware navigation", question: "How does executed action history change a robot's ability to return when future topology can change?", methods: "History-conditioned planning · online replanning · risk and recoverability", slugs: ["dynnav"] },
] as const;
