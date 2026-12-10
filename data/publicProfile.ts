/** Canonical public identity. Editorial statements are separate from academic facts. */
export const publicProfile = {
  name: "Panagiota Grosdouli",
  role: "Electrical & Computer Engineer",
  degree: "Integrated MEng",
  university: "Democritus University of Thrace",
  universityShort: "DUTH",
  location: "Xanthi, Greece",
  studyStart: 2020,
  graduation: 2026,
  thesisGrade: "10/10",
  overallGrade: "7.58/10",
  internship: { organization: "OZZIE Robotics", role: "Robotics and Computer Vision Intern", period: "July–August 2025", year: 2025 },
  contact: {
    email: "p.g2a15@gmail.com",
    github: "https://github.com/panagiotagrosdouli",
    linkedin: "https://www.linkedin.com/in/panagiota-g-b468b0201/",
  },
  website: "https://panagiotagrosdouli.github.io/personalportfolio",
  researchStatement: "My research direction: robotic perception, motion prediction and uncertainty-aware autonomous decision-making.",
} as const;
export const professionalTitle = `${publicProfile.name} | ${publicProfile.role}`;
export const emailHref = `mailto:${publicProfile.contact.email}`;
export const pdfPath = "/media/Panagiota_Grosdouli_CV.pdf";
