"use client";
import {publicProfile} from "@/data/publicProfile";
/** A meaningful opening frame while the real simulation loads.
 * This is a schematic mission illustration, never presented as sensor data. */
export function MissionOpeningCover({onSkip}:{onSkip:()=>void}){
 return <div className="pg-opening-cover pg-mission-opening" role="dialog" aria-modal="true" aria-label="Preparing simulation" onKeyDown={event=>{if(event.key==="Escape"){event.preventDefault();onSkip();}}}>
  <header className="pg-opening-header"><span className="pg-opening-identity">{publicProfile.name} <span>· {publicProfile.role}</span></span><span>ROBOTICS · PERCEPTION · AUTONOMY</span></header>
  <div className="pg-opening-content">
   <div className="pg-opening-copy"><p className="pg-opening-kicker">INTERACTIVE ENGINEERING SHOWCASE</p><h2>From perception<br/>to intelligent action.</h2><p>One environment. Three robotic perspectives. A simulated aerial survey gathers observations, local mapping builds understanding, and a humanoid decision turns evidence into action.</p><p className="pg-opening-state" role="status"><span aria-hidden="true"/>Preparing the live simulation</p></div>
   <div className="pg-opening-diagram">
    <svg viewBox="0 0 480 340" role="img" aria-label="Conceptual mission diagram: aerial survey, ground mapping, humanoid decision">
     <defs><pattern id="pg-opening-grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#416360" strokeOpacity=".36" strokeWidth="1"/></pattern></defs>
     <rect x="1" y="1" width="478" height="338" fill="url(#pg-opening-grid)" stroke="#527773"/>
     <g fill="none" stroke="#9bd1c3" strokeWidth="1.5"><path d="M76 84H398V270H76Z" strokeDasharray="5 7"/><path d="M76 270L155 190L220 232L320 150L398 84" strokeDasharray="3 5"/><path d="M240 48V293M32 170H448" strokeOpacity=".25"/><circle cx="240" cy="170" r="118" strokeOpacity=".4"/><circle cx="240" cy="170" r="76" strokeOpacity=".3"/></g>
     <g stroke="#c9e6d9" strokeWidth="2" fill="#132c2c"><path d="M200 86L240 60L280 86L240 112Z"/><path d="M212 76L188 56M268 76L292 56M212 96L188 116M268 96L292 116"/><circle cx="188" cy="56" r="14"/><circle cx="292" cy="56" r="14"/><circle cx="188" cy="116" r="14"/><circle cx="292" cy="116" r="14"/><rect x="91" y="214" width="64" height="42" rx="8"/><path d="M99 256V265H147V256M123 214V196"/><circle cx="123" cy="196" r="9"/><circle cx="356" cy="183" r="15"/><path d="M356 198V245M327 217L356 202L385 217M356 245L340 273M356 245L372 273"/></g>
     <g fill="#a3d8c6" fontSize="11" fontFamily="system-ui,sans-serif" letterSpacing="2"><text x="240" y="142" textAnchor="middle">01 / UAV</text><text x="123" y="290" textAnchor="middle">02 / UGV</text><text x="356" y="298" textAnchor="middle">03 / HUMANOID</text></g>
     <g fill="#e1c596"><circle cx="76" cy="84" r="4"/><circle cx="398" cy="270" r="4"/><circle cx="220" cy="232" r="3"/><circle cx="320" cy="150" r="3"/></g>
    </svg>
    <p>MISSION ARCHITECTURE <span>· CONCEPTUAL DIAGRAM</span></p>
   </div>
  </div>
  <footer className="pg-opening-footer"><span>01 AERIAL SURVEY</span><span>02 LOCAL MAPPING</span><span>03 MOTION DECISION</span></footer>
  <button autoFocus type="button" className="pg-loading-skip" onClick={onSkip}>Skip to portfolio ↗</button>
 </div>;
}
