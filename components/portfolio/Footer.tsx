import Link from "next/link";
export function Footer() {
  return <footer className="folio-footer"><div className="folio-footer-bottom" style={{marginTop:0,borderTop:0,alignItems:"center",flexWrap:"wrap",gap:12}}><div className="pg-footer-identity"><strong>ROBOTICS · PERCEPTION · INTELLIGENCE</strong><span>© {new Date().getFullYear()} Panagiota Grosdouli · Electrical &amp; Computer Engineer</span></div><div style={{display:"flex",gap:16}}><Link href="/contact">Contact</Link><a href="https://github.com/panagiotagrosdouli" target="_blank" rel="noreferrer">GitHub</a><a href="https://www.linkedin.com/in/panagiota-g-b468b0201/" target="_blank" rel="noreferrer">LinkedIn</a></div></div></footer>;
}
