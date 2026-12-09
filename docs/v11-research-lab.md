# V11 — reproducible robotics laboratory

Base revision: 30eb20499b2dbf84fe170cdd2811da53dd3c77d9. V10 mobile Lighthouse 81 / LCP 4.91 s; its LCP diagnostic named the Menu element with 91% render delay. The mobile portrait served at 6,570 bytes in Chromium at 390 px. The changes remove the homepage entry animation as a targeted rendering hypothesis; no new performance score is claimed without repeating the same lab audit.

Research now contains an explicit optional simulation lab and a worker-backed numerical dashboard. The dashboard runs three seeds, same-run raw wheel odometry comparison, full mission or bounded 1500-step stop, actual diagnostics and downloadable CSV. The numerical benchmark is separate from the aerial-coupled cinematic simulation and has no aerial prior. Results are synthetic and not thesis or hardware measurements. Research directions are proposed interests, not completed projects.

The playback clock accepts at most one second of outstanding simulated work; when backpressured, it slows rather than queuing unlimited wall time. Accepted fixed steps are not dropped. Ground-state equivalence tests exercise a short equal-step interval across three seeds, not a full accelerated browser mission or aerial sensor equivalence. The existing full-route test remains. No custom domain has been purchased or configured.

No local install, tests, production build, real-device measurements or browser audit have been executed for this revision in this session. Next.js local docs unavailable; existing lazy import, worker and Link patterns reused. CI required before production merge.

The release audit now explicitly exercises the research-page reduced-motion simulation entry and the Chromium mobile-width three-seed dashboard, checks the returned rows, and verifies that CSV export becomes available. The backpressure budget has a targeted unit test. The controller restores focus to the actual launcher instead of assuming every entry is on the homepage.

## First-visit flow (owner request)
The homepage now automatically launches the accelerated preview once per tab session for normal-motion visitors; refresh and research routes do not auto-launch. Reduced-motion visitors retain an opt-in summary. At route completion the engine stops requesting additional steps; the humanoid finale waits for explicit user action rather than timing out. The new centered accessible robot target and persistent exit replace the obstructive identity card; the portfolio guide remains on the homepage. Browser regression checks updated. No new measured duration or production deployment claimed.
