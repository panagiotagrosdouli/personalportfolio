// Public editorial selection; other research records remain in source data only.
export const selectedProjectSlugs: readonly string[] = ["diploma-thesis"];
export const independentProjectSlugs = selectedProjectSlugs.slice(1);
export const researchAxes = [
  { title: "Predictive perception", question: "How can autonomous systems anticipate human motion under uncertainty?", methods: "Trajectory forecasting · multimodal context · probabilistic prediction", slugs: ["diploma-thesis"] },
] as const;
