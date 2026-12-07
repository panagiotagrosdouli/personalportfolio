import Image from "next/image";
import Link from "next/link";
import { SiteNav } from "./SiteNav";
import { Footer } from "./Footer";
import { featuredStudies } from "@/data/featuredResearch";
import { projectMap } from "@/data/projects";
import { notFound } from "next/navigation";
const base=process.env.GITHUB_ACTIONS==="true"?"/personalportfolio":"";
const cases: Record<string,{question:string; evidence:string; limitations:string; source:string; repository:string}> = {
 dynnav:{question:projectMap.dynnav.scientificQuestion,evidence:"Grid-world route comparison and returnability heatmap from the project simulation.",limitations:"Controlled synthetic evaluation does not establish physical robot safety or universal planner superiority.",source:"https://github.com/panagiotagrosdouli/DynNav",repository:"https://github.com/panagiotagrosdouli/DynNav"},
 "predictive-ros2-delivery-robot":{question:"Can predicted pedestrian motion inform a delivery robot's local navigation costmap?",evidence:"The documented headless Gazebo/Nav2 run recorded 329 prediction messages, a minimum LiDAR range near 1.30 m and an elapsed time of 50.46 s.",limitations:"One simulator run using ground-truth pedestrian detection; no multi-seed success probability, collision improvement or physical validation.",source:"https://github.com/panagiotagrosdouli/Predictive-ROS2-Delivery-Robot/actions/runs/47061640849",repository:"https://github.com/panagiotagrosdouli/Predictive-ROS2-Delivery-Robot"},
 "ros2-risk-aware-navigation":{question:"How can a custom navigation planner incorporate risk in a ROS 2 workspace?",evidence:"The documented partial runtime verified robot spawn, sensors, SLAM map, TF/clock and planner plugin instantiation.",limitations:"The cited run did not complete Nav2 lifecycle or autonomous NavigateToPose. No successful full navigation claim.",source:"https://github.com/panagiotagrosdouli/ROS2-Risk-Aware-Navigation/actions/runs/46977527181",repository:"https://github.com/panagiotagrosdouli/ROS2-Risk-Aware-Navigation"}
};
export function OtherResearchCase({slug}:{slug:string}) {
 const study=featuredStudies.find(item=>item.href===`/projects/${slug}`), record=cases[slug];
 if(!study||!record)notFound();
 return <main className="folio clean-portfolio pg-inner"><SiteNav/><article className="clean-wrap clean-projects-body"><header className="clean-projects-head"><Link href="/projects" className="clean-link">← Selected engineering</Link><p className="clean-label mt-6">{study.eyebrow}</p><h1 className="clean-page-title">{study.title}</h1><p>{study.description}</p></header><section className="clean-section"><h2 className="font-serif text-3xl">Research question</h2><p className="mt-4">{record.question}</p><figure className="mt-6"><Image src={base+study.image} alt={study.alt} width={960} height={540} className="w-full h-auto"/><figcaption className="mt-2 text-sm">{study.provenance}</figcaption></figure></section><section className="clean-section"><h2 className="font-serif text-3xl">Documented evidence</h2><p className="mt-4">{record.evidence}</p><a className="clean-link" href={record.source}>Evidence source ↗</a></section><section className="clean-section"><h2 className="font-serif text-3xl">Limitations</h2><p className="mt-4">{record.limitations}</p><a className="clean-link" href={record.repository}>Source repository ↗</a></section></article><Footer/></main>;
}
