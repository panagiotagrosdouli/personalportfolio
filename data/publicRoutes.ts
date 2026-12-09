// Explicit editorial selection: the diploma thesis is the only public research case study.
export const publicProjectSlugs: readonly string[] = ["diploma-thesis"];
export const publicRoutes = ["","/about","/creative","/research","/projects",...publicProjectSlugs.map(slug=>"/projects/"+slug),"/cv","/contact"];
