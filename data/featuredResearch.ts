/** Editorial selection; measured results and artistic illustrations are never conflated. */
export type FeaturedStudy = {
  title: string;
  eyebrow: string;
  description: string;
  href: string;
  image: string;
  alt: string;
  provenance: string;
};

export const featuredStudies: readonly FeaturedStudy[] = [
  {
    title: "Trajectory Prediction of Vulnerable Road Users at Smart Intersections for Road Safety and Autonomous Driving Applications",
    eyebrow: "Completed MEng thesis",
    description: "Predicting vulnerable road-user trajectories at smart intersections.",
    href: "/projects/diploma-thesis",
    image: "/datasets/imptc/sample_01_overview.jpg",
    alt: "Smart-intersection dataset scene used in the diploma thesis",
    provenance: "Dataset example · not a performance result",
  },
];
