export function ResearchFigure() {
  return (
    <figure className="pg-research-figure rounded-sm border border-[var(--mode-line)] bg-[var(--mode-panel)] p-6 shadow-[0_30px_90px_-72px_var(--mode-shadow)]">
      <div className="mb-5 flex items-center justify-between gap-4">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--mode-accent)]">Motion forecasting · concept</p>
        <p className="text-xs text-[var(--mode-quiet)]">smart intersection</p>
      </div>
      <svg viewBox="0 0 720 460" role="img" aria-label="Conceptual smart-intersection diagram with observed pedestrian and cyclist motion and alternative future trajectories; not model output" className="h-full w-full">
        <defs>
          <pattern id="intersection-grid" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" fill="none" stroke="var(--mode-line)" strokeOpacity=".28" /></pattern>
        </defs>
        <rect x="0" y="0" width="720" height="460" fill="var(--science-ground)" />
        <rect x="285" y="0" width="150" height="460" fill="var(--science-road)" />
        <rect x="0" y="160" width="720" height="140" fill="var(--science-road)" />
        <rect x="0" y="0" width="720" height="460" fill="url(#intersection-grid)" />
        <path d="M292 0v152m0 156v152M428 0v152m0 156v152M0 167h277m166 0h277M0 293h277m166 0h277" stroke="var(--science-marking)" strokeWidth="1.5" />
        <line x1="360" y1="0" x2="360" y2="460" stroke="var(--science-marking)" strokeWidth="2" strokeDasharray="12 14" />
        <line x1="0" y1="230" x2="720" y2="230" stroke="var(--science-marking)" strokeWidth="2" strokeDasharray="12 14" />
        <path d="M80 355 C165 320 220 292 310 246" fill="none" stroke="var(--science-pedestrian)" strokeWidth="6" strokeLinecap="round" />
        <path d="M80 355 C170 342 240 318 342 270" fill="none" stroke="var(--science-pedestrian)" strokeWidth="2.5" strokeDasharray="7 9" opacity=".72" />
        <path d="M80 355 C150 292 235 260 330 212" fill="none" stroke="var(--science-pedestrian)" strokeWidth="2.5" strokeDasharray="7 9" opacity=".72" />
        <path d="M640 105 C540 130 465 165 405 218" fill="none" stroke="var(--science-cyclist)" strokeWidth="5" strokeLinecap="round" />
        <path d="M640 105 C560 155 500 195 415 245" fill="none" stroke="var(--science-cyclist)" strokeWidth="2.5" strokeDasharray="7 9" opacity=".72" />
        <circle cx="80" cy="355" r="14" fill="var(--science-pedestrian)" />
        <circle cx="640" cy="105" r="12" fill="var(--science-cyclist)" />
        <rect x="438" y="236" width="62" height="32" rx="8" fill="var(--science-vehicle)" />
        <circle cx="486" cy="272" r="7" fill="var(--science-vehicle)" />
        <circle cx="452" cy="272" r="7" fill="var(--science-vehicle)" />
        <text x="55" y="395" fill="var(--science-pedestrian)" fontSize="18" fontWeight="600">pedestrian</text>
        <text x="575" y="86" fill="var(--science-cyclist)" fontSize="18" fontWeight="600">cyclist</text>
        <text x="440" y="225" fill="var(--science-vehicle)" fontSize="18" fontWeight="600">vehicle</text>
      </svg>
      <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs leading-5 text-[var(--mode-quiet)]">
        <span>Observed paths are solid · candidate futures are dashed.</span>
        <span>Conceptual illustration · not model output.</span>
      </figcaption>
    </figure>
  );
}
