export const portfolioSiteUrl=(process.env.NEXT_PUBLIC_SITE_URL??"https://panagiotagrosdouli.github.io/personalportfolio").replace(/\/$/,"");
export function canonical(path:string=""){return portfolioSiteUrl+(path?"/"+path.replace(/^\/+|\/+$/g,""):"")+"/";}
