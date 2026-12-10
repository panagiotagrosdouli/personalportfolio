import { publicProfile } from "@/data/publicProfile";
export const portfolioSiteUrl=(process.env.NEXT_PUBLIC_SITE_URL??publicProfile.website).replace(/\/$/,"");
export function canonical(path:string=""){return portfolioSiteUrl+(path?"/"+path.replace(/^\/+|\/+$/g,""):"")+"/";}
