import type { Metadata } from "next";
import ProjectDetailPage from "../[slug]/page";
const root = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://panagiotagrosdouli.github.io/personalportfolio").replace(/\/$/,"");
export const metadata: Metadata = { title:"Diploma Thesis", alternates: { canonical: root + "/projects/safecrossai/" } };
export default function DiplomaThesisPage() { return <ProjectDetailPage params={Promise.resolve({slug:"safecrossai"})}/>; }
