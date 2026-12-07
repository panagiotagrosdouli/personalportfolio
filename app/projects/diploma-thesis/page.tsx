import type { Metadata } from "next";
import ProjectDetailPage from "../[slug]/page";
import { canonicalUrl } from "@/lib/site";
export const metadata: Metadata = { title:"Diploma Thesis", alternates: { canonical: canonicalUrl("/projects/safecrossai/") } };
export default function DiplomaThesisPage() { return <ProjectDetailPage params={Promise.resolve({slug:"safecrossai"})}/>; }
