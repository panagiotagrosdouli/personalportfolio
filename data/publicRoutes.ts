// Explicit editorial selection: only the thesis and campus simulation have public case-study routes.
export const publicProjectSlugs: readonly string[] = ["diploma-thesis", "duth-campus-simulation"];
export const publicRoutes = ["","/about","/creative","/research","/research/lab","/research/experiment","/projects",...publicProjectSlugs.map(slug=>"/projects/"+slug),"/cv","/contact"];
