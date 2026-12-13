// Explicit editorial selection: the diploma thesis is the only completed research project; educational studies live under Research.
export const publicProjectSlugs: readonly string[] = ["diploma-thesis"];
export const publicRoutes = ["","/about","/creative","/research","/research/freezing-robot","/projects",...publicProjectSlugs.map(slug=>"/projects/"+slug),"/cv","/contact"];
