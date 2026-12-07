# Panagiota Grosdouli — Academic Portfolio

Personal academic website of Panagiota Grosdouli, Electrical and Computer Engineer (Integrated MEng), Democritus University of Thrace.

**Website:** [Research portfolio](https://panagiota-research-portfolio-1bxo92ih8.vercel.app/)

The public research section presents two case studies only: the completed diploma thesis on vulnerable road-user trajectory prediction and DynNav: Planning to Preserve Escape Options. The repository retains additional historical source data, but those records are not included in the public research routes or search index.

## Diploma thesis

Trajectory Prediction of Vulnerable Road Users at Smart Intersections for Road Safety and Autonomous Driving Applications

## Development

Built with Next.js, React, TypeScript and Tailwind CSS.

```bash
npm install
npm run dev
npm run build
```

The project is configured for a static export in `out/`. GitHub Pages deployment remains available through the existing GitHub Actions workflow. Set `NEXT_PUBLIC_SITE_URL` to the canonical deployment domain when building; the default points to the Vercel deployment above.
