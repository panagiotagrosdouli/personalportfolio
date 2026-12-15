// Editorial connections only: the campus simulation does not reproduce thesis
// inference, internship software or validated physical robot experiments.
export type VisitorIntent = "research" | "engineering" | "recruitment";
export type VisitorMode = "flight" | "research" | "engineering";
export type VisitorDestination = { label: string; href: string; context: string };

export const visitorJourneys = {
 research: {
  title: "Research & PhD",
  description: "See my completed research, methodology and future questions.",
  mode: "research",
  simulationLabel: "Follow perception to prediction",
  destination: {label:"Read my diploma thesis",href:"/projects/diploma-thesis",context:"Completed academic research on vulnerable road-user trajectory prediction."},
 },
 engineering: {
  title: "Robotics & engineering",
  description: "Explore my computer vision experience and technical interests.",
  mode: "engineering",
  simulationLabel: "Explore the sensor and mapping mission",
  destination: {label:"See my industry experience",href:"/about#industry-heading",context:"YOLO-based semantic segmentation at OZZIE Robotics; distinct from this simulation."},
 },
 recruitment: {
  title: "Hiring & collaboration",
  description: "Find my qualifications, experience and ways to get in touch.",
  mode: "flight",
  simulationLabel: "Watch the cinematic introduction",
  destination: {label:"View my CV",href:"/cv",context:"Education, completed research, skills and professional experience."},
 },
} as const satisfies Record<VisitorIntent,{title:string;description:string;mode:VisitorMode;simulationLabel:string;destination:VisitorDestination}>;

export const visitorIntents = ["research","engineering","recruitment"] as const;
export const VISITOR_MISSION_EVENT = "pg-visitor-mission";
export function isVisitorIntent(value:unknown):value is VisitorIntent{
 return typeof value==="string"&&visitorIntents.some(intent=>intent===value);
}

export const flightConnections:readonly VisitorDestination[]=[
 {label:"Discover my university journey",href:"/about",context:"The reconstructed campus introduces my education at DUTH."},
 {label:"Explore my research interests",href:"/research#directions-heading",context:"Simulated aerial perception illustrates questions in robotic sensing."},
 visitorJourneys.engineering.destination,
 visitorJourneys.research.destination,
 {label:"Explore autonomy research",href:"/research#directions-heading",context:"The simulated air-to-ground handoff illustrates an open engineering question."},
];
export const groundConnection:VisitorDestination={label:"Explore perception and autonomy",href:"/research#directions-heading",context:"Simulated SLAM estimates pose and maps the environment; related to my research interests, not a completed hardware project."};
export const finaleConnection:VisitorDestination={label:"Read my diploma thesis",href:"/projects/diploma-thesis",context:"My completed thesis studies human-motion prediction; the humanoid demo is separate."};

export function journeyLinks(stage:VisitorDestination,intent?:VisitorIntent):readonly VisitorDestination[]{
 const goal=intent?visitorJourneys[intent].destination:visitorJourneys.recruitment.destination;
 return stage.href===goal.href?[stage]:[stage,goal];
}
