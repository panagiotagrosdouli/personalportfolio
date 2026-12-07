"use client";

import { useId, useRef, useState } from "react";
import Link from "next/link";
import { projectMap } from "@/data/projects";
import styles from "./RobotAssistant.module.css";

const thesis = projectMap.safecrossai;
const topics = [
  { title: "Meet Panagiota", text: "Panagiota is an Electrical and Computer Engineer with an Integrated MEng from Democritus University of Thrace. Her interests include machine learning, computer vision and robotic perception.", href: "/about", terms: /about|who|education|university|degree|ποια|σπουδ/i },
  { title: "Diploma thesis", text: thesis.overview, href: "/projects/safecrossai", terms: /thesis|trajectory|research|model|ade|fde|διπλωματ|έρευνα/i },
  { title: "Robotics experience", text: "Her robotics internship at OZZIE Robotics included dataset preparation, annotation and evaluation of a YOLO-based semantic segmentation model for an autonomous delivery robot.", href: "/cv", terms: /robot|intern|experience|yolo|εργασ|ρομποτ/i },
  { title: "CV & skills", text: "Explore her engineering background, education and technical skills in the curriculum vitae.", href: "/cv", terms: /cv|skill|resume|python|βιογραφ/i },
  { title: "Get in touch", text: "Panagiota is seeking PhD, research and AI engineering opportunities. Visit the contact page for her professional links.", href: "/contact", terms: /contact|email|phd|job|opportunit|επικοινων/i },
];
const greeting = "Hello, human! I'm PG–01, your portfolio guide. Choose a mission or ask me about Panagiota's work.";

export function RobotAssistant() {
  const panelId = useId();
  const gradient = useId();
  const launcher = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [reply, setReply] = useState<{text:string;href?:string}>({text:greeting});
  const [gaze, setGaze] = useState({x:0,y:0});
  function close() { setOpen(false); launcher.current?.focus(); }
  function choose(topic: typeof topics[number]) { setReply({text:topic.text,href:topic.href}); }
  function ask() {
    const topic = topics.find(item => item.terms.test(query));
    if(topic) choose(topic);
    else setReply({text:"That is outside my documented knowledge. Try asking about the thesis, robotics, CV or contact details.",href:"/contact"});
    setQuery("");
  }
  function speak() {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(reply.text);
    utterance.lang = "en-US";
    window.speechSynthesis.speak(utterance);
  }
  return <aside className={styles.dock} aria-label="PG–01 robot assistant" onKeyDown={event=>{if(event.key==="Escape"&&open){event.stopPropagation();close();}}}>
    {open && <section id={panelId} className={styles.panel} aria-label="Robot guide conversation">
      <header className={styles.header}><div><strong>PG–01</strong><small>PORTFOLIO NAVIGATOR / ONLINE</small></div><button type="button" onClick={()=>{if("speechSynthesis" in window)window.speechSynthesis.cancel();close();}} aria-label="Close robot guide">×</button></header>
      <div className={styles.reply} aria-live="polite"><p>{reply.text}</p>{reply.href&&<Link href={reply.href} onClick={close}>Explore source ↗</Link>}</div>
      <div className={styles.actions}>{topics.map(topic=><button type="button" key={topic.title} onClick={()=>choose(topic)}>{topic.title}</button>)}</div>
      <form className={styles.form} onSubmit={event=>{event.preventDefault();if(query.trim())ask();}}><input ref={input} value={query} onChange={event=>setQuery(event.target.value)} maxLength={240} placeholder="Ask PG–01…" aria-label="Ask PG–01"/><button type="submit" disabled={!query.trim()} aria-label="Send question">↗</button></form>
      <footer className={styles.footer}><span>Local knowledge · No external AI</span><button type="button" onClick={speak}>Listen</button></footer>
    </section>}
    <button ref={launcher} type="button" className={styles.launcher} aria-label={open?"Close PG–01":"Open PG–01 robot assistant"} aria-expanded={open} aria-controls={open?panelId:undefined} onClick={()=>{if(open)close();else{setOpen(true);requestAnimationFrame(()=>input.current?.focus());}}} onPointerMove={event=>{const r=event.currentTarget.getBoundingClientRect();setGaze({x:Math.max(-5,Math.min(5,(event.clientX-r.left-r.width/2)/10)),y:Math.max(-4,Math.min(4,(event.clientY-r.top-r.height/2)/10))});}} onPointerLeave={()=>setGaze({x:0,y:0})}>
      <svg viewBox="0 0 120 140" className={styles.robot} aria-hidden="true">
        <defs><linearGradient id={gradient} x1="0" x2="1" y1="0" y2="1"><stop stopColor="#f4f9ff"/><stop offset="1" stopColor="#758da8"/></linearGradient></defs>
        <ellipse cx="60" cy="130" rx="34" ry="5" fill="#40d9ee" opacity=".23"/>
        <path d="M60 22V10" stroke="#90a5ba" strokeWidth="4"/><circle cx="60" cy="8" r="5" fill="#55e8fb"/>
        <rect x="11" y="40" width="12" height="28" rx="6" fill="#718ba4"/><rect x="97" y="40" width="12" height="28" rx="6" fill="#718ba4"/>
        <rect x="18" y="22" width="84" height="63" rx="24" fill={`url(#${gradient})`} stroke="#bce6f3"/>
        <rect x="26" y="33" width="68" height="40" rx="17" fill="#071c31"/>
        <g transform={`translate(${gaze.x} ${gaze.y})`} className={styles.eyes}><rect x="37" y="45" width="12" height="13" rx="5" fill="#63efff"/><rect x="71" y="45" width="12" height="13" rx="5" fill="#63efff"/></g>
        <path d="M54 63q6 5 12 0" fill="none" stroke="#63efff" strokeWidth="2" strokeLinecap="round"/>
        <path d="M34 87h52l-8 28H42Z" fill={`url(#${gradient})`}/><rect x="49" y="91" width="22" height="17" rx="5" fill="#142d43"/><circle cx="60" cy="99" r="5" fill="#63efff"/>
        <path d="M32 89l-12 15M88 89l12 15" stroke="#91a8bd" strokeWidth="9" strokeLinecap="round"/><path d="M48 117v6m24-6v6" stroke="#b5cada" strokeWidth="8" strokeLinecap="round"/>
      </svg><span className={styles.name}><i/> PG–01 <small>{open?"Close":"Ask me"}</small></span>
    </button>
  </aside>;
}
