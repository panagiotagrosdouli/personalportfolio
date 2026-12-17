import type {Metadata} from "next";
import styles from "./reconstruction.module.css";
import Link from "next/link";
import {SiteNav} from "@/components/portfolio/SiteNav";
import {Footer} from "@/components/portfolio/Footer";
import {RobotAssetInspector} from "@/components/portfolio/RobotAssetInspector";
import {canonical} from "@/lib/siteMetadata";

export const metadata:Metadata={title:"3D Reconstruction",description:"Independent architectural and robotic model inspection, without simulation.",alternates:{canonical:canonical("reconstruction")}};

export default function ReconstructionPage(){
 return <main className="folio clean-portfolio"><SiteNav/><article id="main-content" tabIndex={-1} className={`clean-wrap ${styles.page}`}>
  <header className={styles.header}><h1 className={styles.title}>3D Reconstruction</h1><p>Explore the independent DUTH campus reconstruction, recessed glazing, architectural structure and materials without running the live robotics simulation.</p></header>
  <section className={styles.inspection} aria-label="Independent model inspection">
   <RobotAssetInspector initialChoice="advanced-campus" immersive/>
   <p>The default model loads directly from a bundled GLB: 274 recessed window openings, 26 connector supports and 13,936 triangles. This photo-informed reconstruction is separate from the simulation plant. Elevations, facade details and local roads are illustrative, not surveyed.</p>
   <p><a href={`${process.env.NEXT_PUBLIC_PORTFOLIO_BASE_PATH??""}/models/campus/duth-advanced-campus.glb`} download>Download the editable campus GLB</a> · © OpenStreetMap contributors (ODbL 1.0).</p>
   <p>Photogrammetry workbench: open an independently reconstructed binary PLY point cloud with the file input above. Sparse SfM coordinates are not metric until registered to independent controls. No photographs are uploaded by this viewer.</p>
   <Link href="/?view=portfolio" prefetch={false}>Return to portfolio without automatic simulation ↗</Link>
  </section>
 </article><Footer/></main>;
}
