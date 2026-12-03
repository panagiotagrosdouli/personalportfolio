import Image from "next/image";
import Link from "next/link";
import { SiteNav } from "@/components/portfolio/SiteNav";
import { Footer } from "@/components/portfolio/Footer";
import { projects } from "@/data/projects";

const base = process.env.GITHUB_ACTIONS === "true" ? "/personalportfolio" : "";
const selectedSlugs = ["safecrossai", "aegis-vio", "dynnav", "adaptive-multimodal-slam"];
const selectedProjects = selectedSlugs
  .map((slug) => projects.find((project) => project.slug === slug))
  .filter((project): project is (typeof projects)[number] => Boolean(project));

function Section({
  id,
  label,
  title,
  children,
}: {
  id: string;
  label: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 py-16 md:py-20">
      <div className="grid gap-8 border-t border-stone-300 pt-8 md:grid-cols-[200px_1fr] md:gap-10 md:pt-10">
        <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#245c49]">{label}</p>
        <div>
          <h2 className="font-serif text-3xl leading-tight tracking-[-0.035em] text-stone-950 md:text-4xl">{title}</h2>
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <main className="min-h-screen bg-[#fbfaf7] text-stone-950 selection:bg-[#d7ede4] selection:text-[#12372a]">
      <SiteNav />
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <header className="grid gap-12 py-16 md:grid-cols-[1fr_300px] md:items-center md:py-20 lg:grid-cols-[1fr_340px] lg:gap-16">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#245c49]">Robotics · Human Motion · Safe Autonomy</p>
            <h1 className="mt-7 max-w-4xl font-serif text-5xl leading-[0.98] tracking-[-0.055em] text-stone-950 sm:text-6xl md:text-7xl">Panagiota Grosdouli</h1>
            <p className="mt-6 max-w-2xl text-2xl leading-tight tracking-[-0.025em] text-stone-950 md:text-3xl">Electrical &amp; Computer Engineer (Integrated MEng)</p>
            <p className="mt-5 max-w-2xl text-base leading-8 text-stone-600 md:text-lg">
              I work across artificial intelligence, computer vision and robotics, with research interests in human-motion prediction, uncertainty-aware navigation and autonomous systems.
            </p>
            <p className="mt-5 text-sm leading-7 text-stone-600">Democritus University of Thrace · Diploma awarded 2026</p>
            <div className="mt-8 flex flex-wrap gap-3 text-sm font-medium">
              <Link href="#research" className="border border-stone-950 px-5 py-3 text-stone-950 transition hover:bg-stone-950 hover:text-white">Research</Link>
              <Link href="/projects" className="border border-stone-300 px-5 py-3 text-stone-700 transition hover:border-stone-950 hover:text-stone-950">Projects</Link>
              <Link href="/cv" className="border border-stone-300 px-5 py-3 text-stone-700 transition hover:border-stone-950 hover:text-stone-950">CV</Link>
            </div>
          </div>
          <figure className="mx-auto w-full max-w-[300px] md:mx-0 md:max-w-none">
            <Image
              src={`${base}/profile.png`}
              alt="Portrait of Panagiota Grosdouli"
              width={720}
              height={900}
              priority
              sizes="(max-width: 768px) 80vw, 340px"
              className="aspect-[4/5] w-full object-cover grayscale"
            />
            <figcaption className="mt-4 border-l border-stone-400 pl-4 text-sm leading-6 text-stone-600">
              Research in human-aware robotics, prediction, perception and planning under uncertainty.
            </figcaption>
          </figure>
        </header>

        <Section id="research" label="Research direction" title="Perception, prediction and planning for autonomous systems.">
          <div className="max-w-3xl space-y-4 text-base leading-8 text-stone-700">
            <p>
              My work connects questions in robotics, artificial intelligence and computer vision. I am interested in how an autonomous system can make decisions when observations are incomplete, motion is uncertain, or the environment changes.
            </p>
            <p>
              Current research interests include human-motion prediction, robotic perception, visual-inertial estimation, adaptive sensor fusion, uncertainty-aware navigation and safe autonomous systems.
            </p>
            <Link href="/research" className="inline-flex text-sm font-semibold text-[#245c49] underline-offset-4 hover:underline">Research interests and questions ↗</Link>
          </div>
        </Section>

        <Section id="thesis" label="Diploma thesis" title="Trajectory prediction of vulnerable road users at smart intersections.">
          <div className="grid gap-8 md:grid-cols-[1fr_250px]">
            <div className="space-y-4 text-base leading-8 text-stone-700">
              <p>{projects.find((project) => project.slug === "safecrossai")?.overview}</p>
              <p>{projects.find((project) => project.slug === "safecrossai")?.technicalContribution}</p>
              <Link href="/projects/safecrossai" className="inline-flex text-sm font-semibold text-[#245c49] underline-offset-4 hover:underline">Read the thesis research record ↗</Link>
            </div>
            <aside className="border-t border-stone-300 pt-5 text-sm leading-7 text-stone-600 md:border-l md:border-t-0 md:pl-6 md:pt-0">
              <p className="font-semibold text-stone-950">Degree</p>
              <p className="mt-1">Integrated MEng in Electrical &amp; Computer Engineering</p>
              <p className="mt-5 font-semibold text-stone-950">Thesis</p>
              <p className="mt-1">Completed 2026 · Grade 10/10</p>
            </aside>
          </div>
        </Section>

        <Section id="selected-research" label="Selected research" title="Projects presented through their questions and current evidence.">
          <div className="divide-y divide-stone-300">
            {selectedProjects.map((project) => (
              <article key={project.slug} className="grid gap-4 py-7 md:grid-cols-[190px_1fr] md:gap-6">
                <div>
                  <h3 className="font-serif text-2xl tracking-[-0.03em] text-stone-950"><Link href={`/projects/${project.slug}`} className="hover:text-[#245c49]">{project.shortTitle}</Link></h3>
                  <p className="mt-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#245c49]">{project.status}</p>
                </div>
                <div className="max-w-3xl">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-stone-500">Research question</p>
                  <p className="mt-2 text-base leading-7 text-stone-800">{project.scientificQuestion}</p>
                  <p className="mt-4 text-xs font-semibold uppercase tracking-[0.16em] text-stone-500">Current contribution</p>
                  <p className="mt-2 text-sm leading-7 text-stone-700">{project.technicalContribution}</p>
                </div>
              </article>
            ))}
            <article className="grid gap-4 py-7 md:grid-cols-[190px_1fr] md:gap-6">
              <div><h3 className="font-serif text-2xl text-stone-950"><Link href="/projects/predictive-ros2-delivery-robot" className="hover:text-[#245c49]">Predictive ROS 2 delivery robot</Link></h3><p className="mt-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#245c49]">Verified simulator run</p></div>
              <p className="max-w-3xl text-sm leading-7 text-stone-700">A Gazebo and Nav2 integration connecting pedestrian tracking and motion prediction with a predictive costmap and velocity supervisor. The project record distinguishes the verified simulator run from conceptual diagrams and unvalidated future work.</p>
            </article>
          </div>
          <Link href="/projects" className="mt-6 inline-flex text-sm font-semibold text-[#245c49] underline-offset-4 hover:underline">All research projects ↗</Link>
        </Section>

        <Section id="experience" label="Experience" title="Computer vision internship at OZZIE Robotics.">
          <div className="max-w-3xl border-l-2 border-[#245c49] pl-6">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-stone-500">2025 · Thessaloniki, Greece</p>
            <h3 className="mt-3 text-lg font-semibold text-stone-950">Robotics and Computer Vision Intern</h3>
            <p className="mt-3 text-sm leading-7 text-stone-700">Curated and annotated a task-specific dataset, trained and evaluated a YOLO-based semantic-segmentation model, and contributed to scene understanding for an autonomous delivery robot.</p>
          </div>
        </Section>

        <Section id="eylo" label="Research technology" title="EYLO AI.">
          <div className="max-w-3xl space-y-4 text-base leading-8 text-stone-700">
            <p>A research workspace connecting scholarly discovery, source-backed reasoning, researchers, funding records and project execution. Its interface keeps source evidence, model inference and uncertainty distinct.</p>
            <div className="flex flex-wrap gap-5 text-sm font-semibold text-[#245c49]">
              <Link href="/projects/eylo-ai" className="underline-offset-4 hover:underline">Initiative overview ↗</Link>
              <a href="https://eyloai.vercel.app/" target="_blank" rel="noreferrer" className="underline-offset-4 hover:underline">Open EYLO ↗</a>
              <a href="https://github.com/panagiotagrosdouli/eyloai" target="_blank" rel="noreferrer" className="underline-offset-4 hover:underline">Source repository ↗</a>
            </div>
          </div>
        </Section>

        <Section id="interests" label="Beyond research" title="Writing, music and movement.">
          <div className="max-w-3xl space-y-4 text-base leading-8 text-stone-700">
            <p>Outside engineering, I write fiction, develop stories and characters, write songs, and produce radio and podcast content. Photography, film, running and aviation are also part of my interests.</p>
            <div className="flex flex-wrap gap-5 text-sm font-semibold text-[#245c49]">
              <Link href="/about" className="underline-offset-4 hover:underline">About me ↗</Link>
              <Link href="/writing" className="underline-offset-4 hover:underline">Writing ↗</Link>
              <Link href="/contact" className="underline-offset-4 hover:underline">Contact ↗</Link>
            </div>
          </div>
        </Section>
      </div>
      <Footer />
    </main>
  );
}
