"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const destinations = [
  { label: "Home", href: "/", keywords: "home panagiota grosdouli overview" },
  { label: "Diploma thesis", href: "/projects/safecrossai", keywords: "thesis trajectory prediction methodology experiments models road safety vulnerable road users" },
  { label: "DynNav", href: "/projects/dynnav", keywords: "dynnav navigation recoverability escape options risk replanning robotics" },
  { label: "Research interests", href: "/research", keywords: "research perception forecasting robotics uncertainty autonomy human motion" },
  { label: "Selected research", href: "/projects", keywords: "projects thesis dynnav selected work" },
  { label: "Creative", href: "/creative", keywords: "creative books writing music dj" },
  { label: "Curriculum vitae", href: "/cv", keywords: "cv resume skills education degree experience" },
  { label: "Contact", href: "/contact", keywords: "contact email linkedin github" },
];

const knowledge = [
  { title: "Education", href: "/cv", terms: "education university degree integrated master meng diploma studies graduation gpa overall grade", answer: "Panagiota Grosdouli completed a five-year Integrated MEng in Electrical and Computer Engineering at Democritus University of Thrace in 2026. See the CV for the documented overall grade." },
  { title: "Diploma thesis", href: "/projects/safecrossai", terms: "thesis dissertation topic title road safety vru vulnerable pedestrians cyclists scooter trajectory forecasting", answer: "Trajectory Prediction of Vulnerable Road Users at Smart Intersections for Road Safety and Autonomous Driving Applications. The thesis studies future-motion forecasting with trajectory history and scene context." },
  { title: "Thesis grade", href: "/projects/safecrossai", terms: "thesis grade mark score", answer: "The diploma thesis was graded 10/10." },
  { title: "Thesis methodology", href: "/projects/safecrossai#methods", terms: "models methodology architectures transformer lstm gru mamba gcn mdn probabilistic deterministic deep learning", answer: "The thesis presentation documents recurrent networks, attention and state-space models, graph-based interaction models, mixture-density output, and context and sampling ablations." },
  { title: "Thesis evaluation", href: "/projects/safecrossai#evaluation", terms: "experiments metrics results ade fde nll error evaluation ablation sampling benchmark performance", answer: "The thesis materials list ADE, FDE, NLL, predictive uncertainty and Pearson correlation. Numerical benchmark values and model rankings are not presented because a final filtered result set is not available in the portfolio." },
  { title: "DynNav", href: "/projects/dynnav", terms: "dynnav navigation risk recoverability escape shortest path action history hazards topology astar dijkstra dstar lite ros2 nav2 gazebo results", answer: "DynNav studies history-conditioned safe-return planning when executed robot actions can activate future topology hazards. The repository contains Dijkstra and A* shortest-path references, an exact history-aware A* planner, a critical-cut approximation, a hard safe-return planner, incremental recoverability D* Lite, ROS 2 Jazzy/Nav2 integration and a Gazebo commissioning protocol. Its retained synthetic results are narrow mechanism evidence; they do not establish physical-robot efficacy or a safety guarantee." },
  { title: "Industry experience", href: "/cv", terms: "internship ozzie robotics experience work yolo segmentation dataset annotation", answer: "Robotics and Computer Vision Intern at OZZIE Robotics, July–August 2025. Work included dataset preparation, annotation and training and evaluation of a YOLO-based semantic segmentation model for an autonomous delivery robot." },
  { title: "Technical skills", href: "/cv", terms: "skills tools python pytorch opencv ros slam git linux docker programming", answer: "The CV lists programming, machine-learning, computer-vision and robotics tools. See the Curriculum Vitae for the complete skills list." },
  { title: "Contact", href: "/contact", terms: "email contact linkedin github reach", answer: "Contact information and professional links are available on the Contact page." },
];

const stop = new Set(["what", "is", "the", "her", "your", "does", "about", "tell", "me", "can", "you", "a", "of", "and", "in", "how", "did", "she", "which", "where", "was", "do", "has"]);
function tokens(value: string) { return value.toLowerCase().match(/[a-z0-9]+/g)?.filter((word) => !stop.has(word)) ?? []; }
function score(query: string, corpus: string) { const words = tokens(corpus); return tokens(query).reduce((sum, token) => sum + (words.includes(token) ? 1 : 0), 0); }

export function PortfolioTools() {
  const ref = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<"search" | "ask">("search");
  const [query, setQuery] = useState("");
  const [asked, setAsked] = useState("");
  function openPanel(next: "search" | "ask") { setMode(next); setQuery(""); setAsked(""); if (!ref.current?.open) ref.current?.showModal(); requestAnimationFrame(() => inputRef.current?.focus()); }
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); if (ref.current?.open) ref.current.close(); else openPanel("search"); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const matches = destinations.filter((item) => !query.trim() || score(query, `${item.keywords} ${item.label}`) > 0);
  const answers = knowledge.map((item) => ({ ...item, rank: score(asked, item.terms) })).filter((item) => item.rank > 0).sort((a, b) => b.rank - a.rank).slice(0, 2);
  return <div className="portfolio-tools">
    <button type="button" className="tool-launch" onClick={() => openPanel("search")} aria-label="Search portfolio" title="Search (Ctrl or Cmd + K)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/></svg><kbd>⌘ K</kbd></button>
    <button type="button" className="tool-launch ask-launch" onClick={() => openPanel("ask")} aria-label="Ask about this portfolio" title="Ask about this portfolio"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5Z"/></svg></button>
    <dialog ref={ref} className="portfolio-dialog" aria-label="Portfolio search and information" onClick={(event) => { if (event.target === event.currentTarget) ref.current?.close(); }}>
      <div className="portfolio-dialog-inner">
        <div className="portfolio-dialog-head"><span className="tool-tabs"><button type="button" aria-pressed={mode === "search"} onClick={() => { setMode("search"); setQuery(""); setAsked(""); }}>Search</button><button type="button" aria-pressed={mode === "ask"} onClick={() => { setMode("ask"); setQuery(""); setAsked(""); }}>Ask about this portfolio</button></span><button type="button" className="tool-close" aria-label="Close dialog" onClick={() => ref.current?.close()}>×</button></div>
        <form onSubmit={(event) => { event.preventDefault(); if (mode === "ask") setAsked(query.trim()); else if (matches[0]) ref.current?.querySelector<HTMLAnchorElement>(".portfolio-result")?.click(); }}><div className="portfolio-query"><input ref={inputRef} value={query} onChange={(event) => setQuery(event.target.value)} aria-label={mode === "search" ? "Find a page" : "Ask a question"} placeholder={mode === "search" ? "Find a page…" : "Ask about education, thesis, DynNav or skills…"} maxLength={240}/>{mode === "ask" && <button type="submit" disabled={!query.trim()}>Ask</button>}</div></form>
        {mode === "search" ? <div className="portfolio-results">{matches.length ? matches.map((item) => <Link className="portfolio-result" key={item.href} href={item.href} onClick={() => ref.current?.close()}>{item.label}<span aria-hidden="true">↗</span></Link>) : <p className="tool-note">No matching page.</p>}</div> : <div className="portfolio-answers" aria-live="polite">{!asked ? <><p className="tool-note">A local, source-based information tool. It matches documented portfolio content; it does not use generative AI or external requests.</p><div className="tool-suggestions">{["What is the thesis about?", "What does DynNav study?", "Where did you study?", "Tell me about the internship"].map((suggestion) => <button type="button" key={suggestion} onClick={() => { setQuery(suggestion); setAsked(suggestion); }}>{suggestion}</button>)}</div></> : answers.length ? answers.map((answer) => <article key={answer.title}><h2>{answer.title}</h2><p>{answer.answer}</p><Link href={answer.href} onClick={() => ref.current?.close()}>Source: {answer.title} ↗</Link></article>) : <p className="tool-note">I could not find a documented answer. Please refer to the CV or contact Panagiota directly.</p>}</div>}
      </div>
    </dialog>
  </div>;
}
