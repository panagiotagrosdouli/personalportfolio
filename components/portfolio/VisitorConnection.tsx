"use client";
import Link from "next/link";
import {journeyLinks,visitorIntents,visitorJourneys,isVisitorIntent,VISITOR_MISSION_EVENT,type VisitorDestination,type VisitorIntent} from "@/data/visitorJourney";

export function VisitorConnection({stage,intent}:{stage:VisitorDestination;intent?:VisitorIntent}){
 const links=journeyLinks(stage,intent);
 return <div className="pg-visitor-connection" aria-label="Related portfolio work">
  <label className="pg-visitor-switch"><span>Explore as</span><select aria-label="Your portfolio interest" value={intent??""} onChange={event=>{const value=event.currentTarget.value;if(isVisitorIntent(value))window.dispatchEvent(new CustomEvent(VISITOR_MISSION_EVENT,{detail:{intent:value,retargetOnly:true}}));}}><option value="" disabled>Choose your interest</option>{visitorIntents.map(value=><option key={value} value={value}>{visitorJourneys[value].title}</option>)}</select></label>
  <small>{stage.context}</small>
  <div className="pg-visitor-links">{links.map(link=><Link key={link.href} prefetch={false} href={link.href}>{link.label} <span aria-hidden="true">↗</span></Link>)}</div>
 </div>;
}
