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
            <p className="mt-5 text-sm font-medium text-[#17395c]">Open to doctoral research and engineering opportunities.</p>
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
              
            </div>
          </div>
        </div>
      </section>


      <section id="research" className="mx-auto max-w-7xl scroll-mt-24 px-6 py-20 md:px-10 lg:py-28">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-5">
          <div><p className="text-[11px] font-bold uppercase tracking-[.25em] text-[#05aeca]">01 / Selected work</p><h2 className="mt-3 font-serif text-6xl font-semibold tracking-[-.06em] md:text-7xl">Selected <span className="italic text-[#08b9d7]">work.</span></h2></div>
          <Link href="/projects" className="border-b border-[#08aeca] pb-2 text-sm font-semibold text-[#17355a]">All projects ↗</Link>
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          {studies.map(study=><Link key={study.number} href={study.href} className="group overflow-hidden rounded-2xl border border-[#d9e3ef] bg-white shadow-[0_8px_35px_rgba(25,48,90,.06)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_22px_55px_rgba(25,48,90,.13)]">
            <div className={`relative ${study.color} px-5 pt-4`}><span className="inline-block rounded-full bg-white/90 px-4 py-2 text-[10px] font-semibold uppercase tracking-[.15em] text-[#344b70] shadow-sm">{study.type}</span><div className="relative mt-3 aspect-video overflow-hidden">{study.image ? <Image src={`${base}${study.image}`} alt={study.alt} fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-contain p-2 transition duration-500 group-hover:scale-[1.02]"/> : <div className="flex h-full flex-col justify-center px-5"><p className="text-xs font-semibold uppercase tracking-[.15em] text-[#344b70]">Research overview</p><p className="mt-4 font-serif text-3xl text-[#17355a]">{study.description}</p><p className="mt-4 text-xs text-[#64758d]">Architecture and validation scope in the case study.</p></div>}</div></div>
            <div className="flex items-center justify-between gap-4 p-6 md:p-8"><div><h3 className="font-serif text-4xl font-semibold tracking-[-.045em] md:text-5xl">{study.title}</h3><p className="mt-2 text-sm text-[#64758d]">{study.description}</p></div><span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#dff5fa] text-xl text-[#164568]">↗</span></div>
          </Link>)}
        </div>
      </section>

      <section className="border-t border-[#dce6ee]"><div className="mx-auto grid max-w-7xl gap-6 px-6 py-12 sm:grid-cols-2 md:px-10 lg:grid-cols-4">{[{title:"Research",href:"/research",description:"Scientific questions and methods."},{title:"Engineering",href:"/projects",description:"Systems, implementation and evidence."},{title:"Doctoral research",href:"/phd-fit",description:"Research direction and academic fit."},{title:"About & CV",href:"/cv",description:"Training and professional experience."}].map(item=><Link key={item.href} href={item.href} className="border-l border-[#dce6ee] pl-5"><h2 className="font-serif text-3xl font-semibold">{item.title} ↗</h2><p className="mt-2 text-sm text-[#4b607b]">{item.description}</p></Link>)}</div></section>

      <section className="bg-[#13254c] text-white"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-8 px-6 py-16 md:px-10"><div><p className="text-[11px] font-bold uppercase tracking-[.22em] text-[#6be2f0]">Let&apos;s connect</p><h2 className="mt-4 font-serif text-5xl md:text-6xl">Curious about what&apos;s next?</h2><p className="mt-4 text-sm text-[#c8d7eb]">Actively seeking PhD positions, AI/ML research opportunities and engineering roles.</p></div><Link href="/contact" className="rounded-md bg-[#10c0dc] px-7 py-3.5 text-sm font-semibold text-[#10234a] transition hover:bg-white">Contact me ↗</Link></div></section>
      <Footer />
    </main>
  );
}
