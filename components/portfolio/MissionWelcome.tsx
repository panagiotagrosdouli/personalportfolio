import styles from "./MissionWelcome.module.css";

/** A lightweight greeting in the existing hero, independent of WebGL. */
export function MissionWelcome(){
 return <div className={styles.welcome} aria-label="Robotic perception, motion prediction and autonomous decision-making">
   <svg viewBox="0 0 64 72" className={styles.robot} aria-hidden="true">
     <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
       <path d="M22 30h20l5 8-4 18H21l-4-18z" fill="var(--world-glass)"/><rect x="18" y="5" width="28" height="22" rx="8" fill="var(--paper)"/><path d="M22 13h20v7H22z" fill="var(--teal)" fillOpacity=".18"/><circle cx="27" cy="16.5" r="2" fill="var(--teal)"/><circle cx="37" cy="16.5" r="2" fill="var(--teal)"/><path d="M27 27v3m10-3v3M24 56l-2 12h9l1-12m8 0 2 12h-9l-1-12M17 37l-7 12-1 7"/>
       <g className={styles.arm}><path d="M47 36l8-6 3-13m-4 0 4 3 3-5"/></g>
       <circle cx="32" cy="41" r="4" stroke="var(--teal)"/><path d="M27 49h10"/>
     </g>
   </svg>
   <div><p className="clean-label">PERCEIVE · PREDICT · ACT</p><p className={styles.message}>From aerial perception to ground mapping and autonomous motion.</p><p className={styles.caption}>One cooperative robotics mission. A simulation of the research questions I want to pursue.</p></div>
 </div>;
}
