import Link from "next/link";
import {portfolioJourney,journeyContinuation,type JourneyPage} from "@/data/portfolioJourney";

export function PortfolioJourney(){
 return <section className="clean-section pg-connected-journey" aria-labelledby="engineering-focus-heading">
  <header className="pg-journey-heading"><p className="clean-label">02 / ONE CONNECTED JOURNEY</p><h2 id="engineering-focus-heading">From perception to possibility.</h2><p>Four connected ideas, different kinds of work. Explore the experience, evidence and questions behind each one.</p></header>
  <ol className="pg-journey-track">{portfolioJourney.map(step=><li key={step.id}>
   <Link prefetch={false} href={step.href} className="pg-journey-step"><span className="pg-journey-number">{step.number}</span><span className="pg-journey-kind">{step.kind}</span><h3>{step.title}<span>{step.subtitle}</span></h3><p>{step.description}</p><span className="pg-journey-action">{step.link} <span aria-hidden="true">↗</span></span></Link>
  </li>)}</ol>
 </section>;
}
export function JourneyContinuation({page}:{page:JourneyPage}){
 const item=journeyContinuation[page];
 return <section className="pg-journey-continuation print-hide" aria-labelledby="journey-continuation-title">
  <div><p className="clean-label">CONTINUE THE JOURNEY</p><h2 id="journey-continuation-title">{item.title}</h2><p>{item.description}</p></div>
  <div className="pg-journey-next"><Link prefetch={false} href={item.next.href} className="clean-primary">{item.next.label} <span aria-hidden="true">↗</span></Link><Link prefetch={false} href={item.related.href} className="clean-link">{item.related.label} <span aria-hidden="true">↗</span></Link></div>
 </section>;
}
