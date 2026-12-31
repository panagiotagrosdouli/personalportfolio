// Explicit editorial selection: the diploma thesis is the only public research case study.
export const publicProjectSlugs: readonly string[] = ["diploma-thesis"];
export const publicRoutes = ["","/about","/creative","/research","/research/lab","/research/experiment","/projects",...publicProjectSlugs.map(slug=>"/projects/"+slug),"/cv","/contact"];
