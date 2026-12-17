import type {Metadata} from "next";
import Link from "next/link";
import {SiteNav} from "@/components/portfolio/SiteNav";
import {Footer} from "@/components/portfolio/Footer";
import {RobotAssetInspector} from "@/components/portfolio/RobotAssetInspector";
import {canonical} from "@/lib/siteMetadata";

export const metadata:Metadata={title:"3D Reconstruction",description:"Independent architectural and robotic model inspection, without simulation.",alternates:{canonical:canonical("reconstruction")}};

export default function ReconstructionPage(){
 return <main className="folio clean-portfolio"><SiteNav/><article id="main-content" tabIndex={-1} className="clean-wrap clean-projects-body">
  <header className="clean-projects-head"><h1 className="clean-page-title">3D Reconstruction</h1><p>Inspect geometry, materials and architectural structure independently of the live robotics simulation.</p></header>
  <section className="clean-section" aria-label="Independent model inspection">
   <RobotAssetInspector initialChoice="campus"/>
   <p>To inspect an independently generated campus asset, open its embedded GLB file above. The default campus-scale reference and imported files are separate from the simulation plant. The DUTH reconstruction is schematic; elevations and interior layouts are not surveyed.</p>
   <Link href="/?view=portfolio" prefetch={false}>Return to portfolio without automatic simulation ↗</Link>
  </section>
 </article><Footer/></main>;
}
