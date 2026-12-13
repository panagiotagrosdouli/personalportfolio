/** Editorial connections, not claims that separate projects share code or data. */
export const portfolioJourney = [
 {id:"perceive",number:"01",title:"Perceive",subtitle:"Understand the scene",description:"My computer vision internship at OZZIE Robotics explored semantic segmentation for autonomous delivery robots.",kind:"Industry experience",href:"/about#industry-heading",link:"See my industry experience"},
 {id:"predict",number:"02",title:"Predict",subtitle:"Anticipate motion",description:"My diploma thesis investigated future trajectories of vulnerable road users in smart intersections.",kind:"Completed academic research",href:"/projects/diploma-thesis",link:"Explore my diploma thesis"},
 {id:"act",number:"03",title:"Act",subtitle:"Turn estimates into decisions",description:"The interactive robotics world illustrates how observations, uncertainty and motion decisions can meet in a simulation.",kind:"Educational simulation",href:"/?view=portfolio#mission-feature-title",link:"Explore the robotics world"},
 {id:"create",number:"04",title:"Create",subtitle:"Explore beyond engineering",description:"EYLO AI, writing and music are independent creative expressions of my curiosity.",kind:"Personal initiatives",href:"/creative",link:"Discover my creative work"},
] as const;

export type JourneyPage="about"|"projects"|"thesis"|"research"|"creative"|"cv"|"contact";
type JourneyLink={label:string;href:string};
type JourneyContinuation={title:string;description:string;next:JourneyLink;related:JourneyLink};
export const journeyContinuation:Record<JourneyPage,JourneyContinuation>={
 about:{title:"From seeing to anticipating.",description:"Scene understanding in industry connects with a related question in my academic work: how can we anticipate the motion of the people a robot observes?",next:{label:"Explore my diploma thesis",href:"/projects/diploma-thesis"},related:{label:"Read my research interests",href:"/research#directions-heading"}},
 projects:{title:"From completed work to open questions.",description:"The thesis studies motion forecasts; my research interests extend that question toward estimation and autonomous decisions.",next:{label:"Explore my research",href:"/research"},related:{label:"Try the educational robotics world",href:"/?view=portfolio#mission-feature-title"}},
 thesis:{title:"From forecasts to decisions.",description:"Understanding future motion is one part of autonomy. I want to explore how uncertainty in those forecasts should inform a robot’s decisions.",next:{label:"Explore research directions",href:"/research#directions-heading"},related:{label:"See the illustrative robotics world",href:"/?view=portfolio#mission-feature-title"}},
 research:{title:"See the ideas in motion.",description:"The campus simulation illustrates related perception, mapping and action concepts. It does not use thesis-trained weights or represent validated hardware.",next:{label:"Enter the robotics world",href:"/?view=portfolio#mission-feature-title"},related:{label:"Read my engineering background",href:"/about"}},
 creative:{title:"Curiosity across disciplines.",description:"My independent creative initiatives and engineering work are different ways to explore ideas, make things and learn.",next:{label:"Return to the engineering journey",href:"/?view=portfolio#engineering-focus-heading"},related:{label:"Get in touch",href:"/contact"}},
 cv:{title:"Beyond the résumé.",description:"Explore the background and research that give context to my qualifications.",next:{label:"Read my engineering journey",href:"/about"},related:{label:"Explore my diploma thesis",href:"/projects/diploma-thesis"}},
 contact:{title:"Find our common ground.",description:"If these questions align with your interests, the research page explains my proposed directions in more detail.",next:{label:"Explore my research interests",href:"/research#directions-heading"},related:{label:"Return to my portfolio",href:"/?view=portfolio#engineering-focus-heading"}},
};
