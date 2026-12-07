import { publicResearch } from "./publicResearch";

/** The two public case studies; do not extend with independent or planned work. */
export const featuredStudies = publicResearch.map((study) => ({
  title: study.title,
  eyebrow: study.label,
  description: study.summary,
  href: study.href,
  image: study.image,
  alt: study.alt,
  provenance: study.evidence,
}));
