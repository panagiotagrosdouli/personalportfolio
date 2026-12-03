import type { Metadata } from "next";
import ProjectDetailPage from "../[slug]/page";
const root = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://panagiotagrosdouli.github.io/personalportfolio").replace(/\/$/,"");
export const metadata: Metadata = { title:"AEGIS-VIO", alternates: { canonical: root + "/projects/aegis-vio/" } };
export default function AegisVioPage() { return <ProjectDetailPage params={Promise.resolve({slug:"aegis-vio"})}/>; }
