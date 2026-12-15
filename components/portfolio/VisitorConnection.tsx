import Link from "next/link";
import {journeyLinks,type VisitorDestination,type VisitorIntent} from "@/data/visitorJourney";

export function VisitorConnection({stage,intent}:{stage:VisitorDestination;intent?:VisitorIntent}){
 const links=journeyLinks(stage,intent);
 return <div className="pg-visitor-connection" aria-label="Related portfolio work">
  <small>{stage.context}</small>
  <div className="pg-visitor-links">{links.map(link=><Link key={link.href} prefetch={false} href={link.href}>{link.label} <span aria-hidden="true">↗</span></Link>)}</div>
 </div>;
}
