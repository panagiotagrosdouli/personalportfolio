import Image from "next/image";
const base = process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "";
const items = [
  { title: "EYLO AI", category: "Founder · Technology initiative", image: "/brands/eylo.png", alt: "EYLO AI logo", href: "https://eyloai.vercel.app/", label: "Visit EYLO AI", media: "creative-brand" },
  { title: "Books", category: "Writing", image: "/books/architecture-of-restraint.jpg", alt: "The Architecture of Restraint book cover", href: "https://github.com/panagiotagrosdouli/books", label: "Explore my books", media: "creative-book" },
  { title: "NUVEA", category: "Music", image: "/brands/suno.png", alt: "Suno", href: "https://suno.com/@nuvea", label: "Listen on Suno", media: "creative-brand" },
];
export function CreativeWork() {
  return <section className="clean-section" aria-label="Creative work">
    <div className="research-card-grid creative-grid">{items.map(item => <article key={item.title} className="research-card"><figure className={"creative-media "+item.media}><Image src={base+item.image} alt={item.alt} width={400} height={260} /></figure><div className="research-card-body" style={{minHeight:0}}><p className="clean-label">{item.category}</p><h3>{item.title}</h3><a className="clean-link" href={item.href} target="_blank" rel="noopener noreferrer">{item.label} ↗</a></div></article>)}</div>
    <p className="mt-6"><a className="clean-link" href="https://panagiotagrosdouli.github.io/radio/" target="_blank" rel="noopener noreferrer">Radio ↗</a></p>
    <p className="mt-4"><a className="clean-link" href="https://panagiotagrosdouli.github.io/" target="_blank" rel="noopener noreferrer">Academic website ↗</a></p>
  </section>;
}
