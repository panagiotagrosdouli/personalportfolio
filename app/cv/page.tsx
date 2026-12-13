import { publicThesisSummary } from "@/data/publicThesisSummary";
import { publicProfile, emailHref, pdfPath } from "@/data/publicProfile";
import type { Metadata } from "next";
import { canonical } from "@/lib/siteMetadata";
import { PrintCvButton } from "@/components/portfolio/PrintCvButton";
import { Footer } from "@/components/portfolio/Footer";
import { SiteNav } from "@/components/portfolio/SiteNav";

export const metadata: Metadata = { alternates:{canonical:canonical("cv")}, title: "Curriculum vitae" };

const base=process.env.NEXT_PUBLIC_PORTFOLIO_BASE_PATH??"";
const accent = "text-[var(--accent)]";
const link = "text-[var(--accent)] underline-offset-4 transition hover:underline";

function Section({ label, children, printHide = false }: { label: string; children: React.ReactNode; printHide?: boolean }) {
  return (
    <section className={`border-t border-[var(--line)] py-10${printHide ? " print-hide" : ""}`}>
      <div className="grid gap-6 sm:grid-cols-[210px_1fr]">
        <h2 className={`pt-0.5 font-mono text-[11px] font-semibold uppercase tracking-[0.24em] ${accent}`}>{label}</h2>
        <div>{children}</div>
      </div>
    </section>
  );
}

const skills = [
  ["Robotics & autonomy", ["Visual-Inertial Odometry", "SLAM", "Sensor Fusion", "Motion Planning", "ROS 2", "Navigation"]],
  ["Machine learning & vision", ["Python", "PyTorch", "Computer Vision", "Trajectory Prediction", "Uncertainty-Aware Evaluation", "Data Analysis"]],
  ["Programming & tools", ["NumPy", "Pandas", "OpenCV", "Matplotlib", "Git", "Linux", "Docker", "Reproducible Experiments"]],
];

export default function CVPage() {
  return (
    <main id="cv" className="folio clean-portfolio clean-document pg-inner pg-cv">
      <SiteNav />
      <div id="main-content" tabIndex={-1} className="clean-wrap pg-cv-sheet">
        <div className="p-0">
          <div className="pg-cv-editorial-head flex flex-wrap items-start justify-between gap-6 pb-10">
            <div>
              <p className={`mb-4 font-mono text-xs font-bold uppercase tracking-[0.26em] ${accent}`}>Curriculum Vitae</p>
              <h1 className="font-serif text-4xl leading-tight tracking-tight text-[var(--foreground)] md:text-5xl">{publicProfile.name}</h1>
              <p className="mt-3 text-[var(--muted)]">Electrical &amp; Computer Engineer · Integrated MEng</p>
              <p className="mt-2 text-sm text-[var(--muted)]">Robotics · Machine learning · Computer vision</p>
              <p className="mt-3 text-sm"><a className={link} href={emailHref}>{publicProfile.contact.email}</a> · <a className={link} href={publicProfile.contact.github}>github.com/panagiotagrosdouli</a> · <a className={link} href={publicProfile.contact.linkedin}>LinkedIn</a></p>
            </div>
            <div className="pg-cv-actions print-hide">
            <a href={publicProfile.contact.linkedin} target="_blank" rel="noopener noreferrer" className="print-hide focus-ring mt-2 inline-flex items-center rounded-full border border-[var(--accent)] px-5 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent)] transition hover:bg-[var(--accent)] hover:text-[var(--background)]">
              LinkedIn profile
            </a>
            {base&&<a className="print-hide clean-primary" href={base+pdfPath} download>Download CV (PDF) ↗</a>}
            <PrintCvButton />
            </div>
          </div>

          <Section label="Profile">
            <p className="max-w-3xl text-base leading-8 text-[var(--muted)]">
              Electrical and Computer Engineer (Integrated MEng, 2026), with academic research in trajectory forecasting and industry internship experience in computer vision for autonomous delivery robots.
            </p>
          </Section>


          <Section label="Education">
            <div className="pg-cv-record">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <h3 className="text-lg font-semibold tracking-tight text-[var(--foreground)]">Five-year Diploma in Electrical & Computer Engineering (Integrated Master&apos;s level)</h3>
                <span className="mt-1.5 shrink-0 font-mono text-xs text-[var(--muted)]">{publicProfile.studyStart}–{publicProfile.graduation}</span>
              </div>
              <p className="mt-1 text-sm text-[var(--muted)]">Democritus University of Thrace, Xanthi, Greece</p>
              <p className="mt-2 text-sm italic text-[var(--muted)]">Diploma thesis ({publicProfile.thesisGrade}): {publicThesisSummary.title}. Overall grade: {publicProfile.overallGrade}.</p>
            </div>
          </Section>

          <Section label="Industry Experience">
            <div className="pg-cv-record">
              <h3 className="text-lg font-semibold">OZZIE Robotics — Robotics and Computer Vision Internship</h3>
              <p className="mt-1 text-sm text-[var(--muted)]">July–August 2025 · Thessaloniki, Greece</p>
              <p className="mt-3 text-sm leading-7 text-[var(--muted)]">Curated and annotated a task-specific dataset, trained and evaluated a YOLO-based semantic segmentation model, and contributed to the scene-understanding pipeline for an autonomous delivery robot.</p>
            </div>
          </Section>



          <Section label="Selected research">
            <div className="pg-cv-record"><h3 className="font-semibold">{publicThesisSummary.title}</h3><p className="mt-2 text-sm">IMPTC dataset; deterministic and probabilistic forecasting for pedestrians, cyclists, scooters and motorcycles.</p></div>
          </Section>
          <Section label="Technical skills">
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {skills.map(([category, items]) => (
                <div key={category as string} className="pg-cv-record">
                  <p className="mb-3 font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-[var(--accent)]">{category as string}</p>
                  <ul className="space-y-2">
                    {(items as string[]).map((skill) => (
                      <li key={skill} className="text-sm text-[var(--muted)]">{skill}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </Section>



          <Section label="Contact" printHide>
            <div className="space-y-2 text-sm">
              <p><span className="inline-block w-32 font-mono text-xs text-[var(--muted)]">Email</span><a href={emailHref} className={link}>{publicProfile.contact.email}</a></p>
              <p><span className="inline-block w-32 font-mono text-xs text-[var(--muted)]">GitHub</span><a href={publicProfile.contact.github} target="_blank" rel="noreferrer" className={link}>github.com/panagiotagrosdouli</a></p>
            </div>
          </Section>
        </div>
      </div>
      <Footer journey="cv" />
    </main>
  );
}
