import Image from "next/image";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";

const base = process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "";

const studies = [
  { number: "01", type: "MEng diploma thesis", title: "SafeCrossAI", description: "Trajectory forecasting for vulnerable road users at smart intersections.", href: "/projects/safecrossai", image: "/datasets/imptc/sample_01_overview.jpg", alt: "Smart-intersection scene from the thesis dataset", color: "bg-[#eaf0f3]" },
  { number: "02", type: "Software simulation · DynNav", title: "DynNav", description: "Risk-aware online replanning and recoverability in autonomous navigation.", href: "/projects/dynnav", image: "/project-media/dynnav-routes.png", alt: "DynNav grid-world simulation route comparison", color: "bg-[#eaf0f3]" },
  { number: "03", type: "Research scaffold · Architecture", title: "Adaptive Multi-Modal SLAM", description: "Uncertainty-aware SLAM under perceptual degradation; synthetic validation.", href: "/projects/adaptive-multimodal-slam", image: "", alt: "Conceptual adaptive multi-modal SLAM architecture", color: "bg-[#eaf0f3]" },
  { number: "04", type: "Research design · Architecture", title: "Uncertainty-Aware Navigation", description: "Research on planning under uncertainty; see the case study for validation scope.", href: "/projects/uncertainty-aware-navigation", image: "", alt: "Conceptual uncertainty-aware navigation pipeline", color: "bg-[#eaf0f3]" },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-[#f9faf9] text-[#101c3a]">
      <SiteNav />
      <section className="relative isolate overflow-hidden bg-[radial-gradient(ellipse_at_70%_45%,#e2f1fb_0%,#f5f9fe_38%,#fbfaf8_73%)]">
        <div className="pointer-events-none absolute inset-0 opacity-30" aria-hidden="true" style={{backgroundImage:"linear-gradient(#c9d9e8 1px,transparent 1px),linear-gradient(90deg,#c9d9e8 1px,transparent 1px)",backgroundSize:"66px 66px",maskImage:"linear-gradient(90deg,transparent 20%,black 100%)"}} />
        <div className="relative mx-auto grid max-w-7xl gap-10 px-6 pb-14 pt-20 md:px-10 lg:min-h-[645px] lg:grid-cols-[.96fr_1.04fr] lg:items-center lg:py-24">
          <div className="relative z-10">
            <p className="flex items-center gap-4 text-[11px] font-bold uppercase tracking-[.27em] text-[#203459]"><span className="h-[2px] w-11 bg-[#13bdda]" />AI · Computer Vision · Robotics</p>
            <h1 className="mt-9 max-w-[700px] font-serif text-[4.1rem] font-semibold leading-[.94] tracking-[-.065em] text-[#101b3b] sm:text-[5.8rem] lg:text-[6.6rem]">Panagiota<br />Grosdouli<span className="text-[#08b9d7]">.</span></h1>
            <p className="mt-7 max-w-lg text-xl font-semibold leading-8 text-[#243b60]">Electrical &amp; Computer Engineer (MEng)</p>
            <p className="mt-3 max-w-lg text-base leading-7 text-[#4b607b]">My work connects machine learning, human motion forecasting, robotic perception and risk-aware navigation through research and engineering.</p>
            <div className="mt-6 inline-flex max-w-lg items-start gap-3 rounded-xl border border-[#b5dfe8] bg-white/85 px-4 py-3 shadow-sm backdrop-blur"><span aria-hidden="true" className="mt-[6px] h-2.5 w-2.5 shrink-0 rounded-full bg-[#0bb9c4] shadow-[0_0_0_4px_#d9f6f7]"/><div><p className="text-sm font-bold text-[#17395c]">Research & engineering opportunities</p><p className="mt-1 text-xs leading-5 text-[#56738c]">Open to doctoral research, AI/ML and robotics engineering roles, and scientific collaboration.</p></div></div>
            <div className="mt-9 flex flex-wrap gap-4">
              <Link href="#research" className="rounded-md bg-[#14254a] px-7 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#254777]">Explore research ↗</Link>
              <Link href="/cv" className="rounded-md border border-[#14254a] px-7 py-3.5 text-sm font-semibold text-[#14254a] transition hover:bg-white">Academic & professional CV ↗</Link>
            </div>
          </div>
          <div className="relative mx-auto flex min-h-[370px] w-full max-w-[540px] items-center justify-center py-5 lg:min-h-[510px]">
            <div className="absolute inset-8 rounded-full bg-[#b9e7ef]/60 blur-3xl" aria-hidden="true" />
            <div className="relative w-full max-w-[420px]">
              <div className="absolute -bottom-4 -right-4 h-full w-full rounded-t-[210px] rounded-b-[32px] border-2 border-[#36c5da]" aria-hidden="true" />
              <Image src={`${base}/profile.png`} alt="Panagiota Grosdouli — Electrical and Computer Engineer" width={720} height={900} priority sizes="(max-width: 1024px) 85vw, 420px" className="relative aspect-[4/5] w-full rounded-t-[210px] rounded-b-[32px] object-cover shadow-[0_30px_65px_rgba(20,50,90,.18)]" />
              <div className="absolute -bottom-3 left-4 rounded-lg border border-white/80 bg-white/90 px-5 py-3 shadow-lg backdrop-blur sm:left-6">
                <p className="text-sm font-bold text-[#17395c]">Panagiota Grosdouli</p>
                <p className="mt-1 text-xs text-[#56738c]">AI · Computer Vision · Robotics</p>
              </div>
            </div>
          </div>
        </div>
      </section>


      <section id="research" className="mx-auto max-w-7xl scroll-mt-24 px-6 py-20 md:px-10 lg:py-28">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-5">
          <div><p className="text-[11px] font-bold uppercase tracking-[.25em] text-[#05aeca]">01 / Selected work</p><h2 className="mt-3 font-serif text-6xl font-semibold tracking-[-.06em] md:text-7xl">Research, <span className="italic text-[#08b9d7]">seen.</span></h2></div>
          <Link href="/projects" className="border-b border-[#08aeca] pb-2 text-sm font-semibold text-[#17355a]">All projects ↗</Link>
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          {studies.map(study=><Link key={study.number} href={study.href} className="group overflow-hidden rounded-2xl border border-[#d9e3ef] bg-white shadow-[0_8px_35px_rgba(25,48,90,.06)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_22px_55px_rgba(25,48,90,.13)]">
            <div className={`relative ${study.color} px-5 pt-4`}><span className="inline-block rounded-full bg-white/90 px-4 py-2 text-[10px] font-semibold uppercase tracking-[.15em] text-[#344b70] shadow-sm">{study.type}</span><div className="relative mt-3 aspect-video overflow-hidden">{study.image ? <Image src={`${base}${study.image}`} alt={study.alt} fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-contain p-2 transition duration-500 group-hover:scale-[1.02]"/> : <div className="flex h-full flex-col justify-center px-5"><p className="text-xs font-semibold uppercase tracking-[.15em] text-[#344b70]">Research overview</p><p className="mt-4 font-serif text-3xl text-[#17355a]">{study.description}</p><p className="mt-4 text-xs text-[#64758d]">Architecture and validation scope in the case study.</p></div>}</div></div>
            <div className="flex items-center justify-between gap-4 p-6 md:p-8"><div><h3 className="font-serif text-4xl font-semibold tracking-[-.045em] md:text-5xl">{study.title}</h3><p className="mt-2 text-sm text-[#64758d]">{study.description}</p></div><span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#dff5fa] text-xl text-[#164568]">↗</span></div>
          </Link>)}
        </div>
      </section>

      <section className="border-y border-[#dce6ee] bg-[#edf5f9]"><div className="mx-auto max-w-7xl px-6 py-20 md:px-10">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-5"><div><p className="text-[11px] font-bold uppercase tracking-[.25em] text-[#0baac4]">02 / Inside the research</p><h2 className="mt-3 font-serif text-5xl font-semibold tracking-[-.05em] md:text-6xl">A visual research journal.</h2></div><p className="max-w-xs text-xs leading-6 text-[#63758b]">Selected dataset examples and project visualizations. See individual case studies for methods and limitations.</p></div>
        <div className="grid gap-4 md:grid-cols-12">
          <Link href="/projects/safecrossai" className="group relative overflow-hidden rounded-xl bg-white md:col-span-7"><div className="relative h-64 sm:h-80"><Image src={`${base}/datasets/imptc/sample_01_overview.jpg`} alt="Example smart-intersection scene from the thesis dataset" fill sizes="(max-width:768px) 100vw, 58vw" className="object-contain p-3 transition duration-500 group-hover:scale-105"/></div><div className="flex items-center justify-between px-5 pb-5 text-sm font-semibold text-[#294565]">Smart intersection scene <span>↗</span></div></Link>
          <Link href="/projects/safecrossai" className="group relative overflow-hidden rounded-xl bg-white md:col-span-5"><div className="relative h-56 sm:h-64"><Image src={`${base}/datasets/imptc/sample_02_vru_tracks.jpg`} alt="Sample vulnerable road-user trajectories" fill sizes="(max-width:768px) 100vw, 42vw" className="object-contain p-3 transition duration-500 group-hover:scale-105"/></div><div className="flex items-center justify-between px-5 pb-5 text-sm font-semibold text-[#294565]">Vulnerable road-user tracks <span>↗</span></div></Link>
        </div>
      </div></section>

      <section className="mx-auto grid max-w-7xl gap-10 px-6 py-20 md:px-10 lg:grid-cols-[.85fr_1.15fr] lg:items-center lg:py-24">
        <div><p className="text-[11px] font-bold uppercase tracking-[.25em] text-[#08aeca]">03 / Experience</p><h2 className="mt-4 font-serif text-5xl font-semibold leading-none tracking-[-.04em] md:text-6xl">From the lab<br/>to the world.</h2><p className="mt-5 text-sm font-semibold text-[#3c5471]">OZZIE Robotics · Computer Vision Intern · 2025</p><p className="mt-3 max-w-md text-sm leading-7 text-[#64768c]">YOLO-based road and sidewalk segmentation for an autonomous delivery robot.</p><Link href="/about" className="mt-5 inline-block border-b border-[#10afc9] pb-2 text-sm font-semibold text-[#117e9e]">About my experience ↗</Link></div>
        <div className="grid grid-cols-2 gap-4"><div className="relative col-span-2 h-64 overflow-hidden rounded-2xl bg-[#e7f1f7] sm:h-80"><Image src={`${base}/profile.png`} alt="Portrait of Panagiota Grosdouli" fill sizes="(max-width:1024px) 100vw, 55vw" className="object-contain"/></div><div className="rounded-xl border border-[#dce6ef] bg-[#f4f9fc] px-5 py-6"><p className="text-xs uppercase tracking-widest text-[#6b829a]">Research</p><p className="mt-3 font-serif text-3xl font-semibold">AI & Robotics</p></div><div className="rounded-xl border border-[#dce6ef] bg-[#f4f9fc] px-5 py-6"><p className="text-xs uppercase tracking-widest text-[#6b829a]">Training</p><p className="mt-3 font-serif text-3xl font-semibold">Integrated MEng</p></div></div>
      </section>

      <section className="bg-[#13254c] text-white"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-8 px-6 py-16 md:px-10"><div><p className="text-[11px] font-bold uppercase tracking-[.22em] text-[#6be2f0]">Let&apos;s connect</p><h2 className="mt-4 font-serif text-5xl md:text-6xl">Curious about what&apos;s next?</h2><p className="mt-4 text-sm text-[#c8d7eb]">Actively seeking PhD positions, AI/ML research opportunities and engineering roles.</p></div><Link href="/contact" className="rounded-md bg-[#10c0dc] px-7 py-3.5 text-sm font-semibold text-[#10234a] transition hover:bg-white">Contact me ↗</Link></div></section>
      <Footer />
    </main>
  );
}
