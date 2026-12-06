import Image from "next/image";
import Link from "next/link";
const base = process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "";

export function CreativeWork({ full = false }: { full?: boolean }) {
  return <section className="clean-section" aria-labelledby="creative-work">
    <div className="clean-section-title"><h2 id="creative-work">{full ? "Initiatives & creative work" : "Beyond research"}</h2></div>
    <p className="research-intro">Explore my other websites and creative work.</p>
    <div className="research-card-grid creative-grid">
      <article className="research-card"><figure className="creative-media creative-brand"><Image src={base + "/brands/eylo.png"} alt="EYLO AI logo" width={400} height={220} /></figure><div className="research-card-body"><p className="clean-label">Founder · Technology initiative</p><h3>EYLO AI</h3><p>An AI-powered research and innovation initiative connecting ideas with research, potential collaborators and funding opportunities.</p><a className="clean-link" href="https://eyloai.vercel.app/" target="_blank" rel="noopener noreferrer">Explore EYLO AI ↗</a></div></article>
      <article className="research-card"><figure className="creative-media creative-book"><Image src={base + "/books/architecture-of-restraint.jpg"} alt="Cover of Architecture of Restraint" width={400} height={260} /></figure><div className="research-card-body"><p className="clean-label">Writing · Books</p><h3>Literary work</h3><p><em>The Architecture of Restraint</em> — original science fiction.</p><a className="clean-link" href="https://www.wattpad.com/story/389579020-book-i-the-architecture-of-restraint" target="_blank" rel="noopener noreferrer">Read on Wattpad ↗</a></div></article>
      <article className="research-card"><figure className="creative-media creative-music"><svg viewBox="0 0 320 180" role="img" aria-label="Stylized vinyl record and audio waveform"><circle cx="87" cy="90" r="63" fill="none" stroke="currentColor" strokeWidth="2"/><circle cx="87" cy="90" r="49" fill="none" stroke="currentColor" opacity=".35"/><circle cx="87" cy="90" r="35" fill="none" stroke="currentColor" opacity=".5"/><circle cx="87" cy="90" r="15" fill="currentColor" opacity=".2"/><circle cx="87" cy="90" r="3" fill="currentColor"/><path d="M170 90h12l8-21 11 43 12-65 12 86 13-57 11 29 10-15h34" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg></figure><div className="research-card-body"><p className="clean-label">Music · DJing</p><h3>DJ & musical exploration</h3><p>DJing, music and creative broadcasting.</p><a className="clean-link" href="https://panagiotagrosdouli.github.io/radio/" target="_blank" rel="noopener noreferrer">Visit my radio website ↗</a></div></article>
    </div>
    <p className="mt-6"><a className="clean-link" href="https://panagiotagrosdouli.github.io/" target="_blank" rel="noopener noreferrer">My academic website ↗</a></p>
    {!full && <Link href="/creative" className="clean-link mt-6 inline-block">More about my creative work ↗</Link>}
  </section>;
}
