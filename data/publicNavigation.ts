type Destination = {label:string;href:string;keywords:string;primary?:boolean};
export const publicNavigation: readonly Destination[] = [
  {label:"Home",href:"/",keywords:"home panagiota grosdouli overview αρχική παναγιώτα"},
  {label:"Research",href:"/research",primary:true,keywords:"research robotics perception prediction methodology uncertainty έρευνα μεθοδολογία ρομποτική"},
  {label:"Trajectory lab",href:"/research/lab",keywords:"synthetic motion forecasting interactive demonstration trajectory lab προσομοίωση"},
  {label:"Research experiment",href:"/research/experiment",keywords:"reproducible trajectory evaluation ATE RPE drift ground truth SLAM provenance"},
  {label:"Projects",href:"/projects",primary:true,keywords:"projects thesis selected research έργα"},
  {label:"About",href:"/about",primary:true,keywords:"about biography background education duth university internship ozzie σπουδές πανεπιστήμιο πρακτική"},
  {label:"CV",href:"/cv",primary:true,keywords:"curriculum vitae resume pdf skills education degree experience βιογραφικό δεξιότητες"},
  {label:"Creative",href:"/creative",primary:true,keywords:"eylo books writing music dj creative βιβλία μουσική"},
  {label:"Diploma thesis",href:"/projects/diploma-thesis",keywords:"thesis trajectory prediction methodology experiments models road safety imptc ade fde nll διπλωματική τροχιές πρόβλεψη"},
  {label:"DUTH Campus Simulation",href:"/projects/duth-campus-simulation",keywords:"DUTH campus simulation drone SLAM Android humanoid robotics 3D Three.js Xanthi university προσομοίωση πανεπιστήμιο"},
  {label:"Contact",href:"/contact",keywords:"contact email linkedin github collaboration επικοινωνία συνεργασία"},
];
const normalize=(value:string)=>value.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu,"").trim();
const tokens=(value:string):string[]=>normalize(value).match(/[\p{L}\p{N}]+/gu)??[];
const stop=new Set(["what","is","the","her","your","does","tell","me","can","you","a","of","and","in","how","did","she","which","where","was","do","has","το","η","ο","της","μου","για","και","να"]);
/** Local deterministic search: no remote requests or hidden project results. */
export function searchPublicNavigation(query:string):readonly Destination[]{
  const q=tokens(query).filter(term=>!stop.has(term));
  if(!query.trim())return publicNavigation;
  if(!q.length)return [];
  return publicNavigation.map((item,order)=>{
    const label=tokens(item.label),corpus=tokens(item.label+" "+item.keywords);
    const score=q.reduce((total,t)=>total+(label.includes(t)?6:corpus.includes(t)?3:t.length>=3&&corpus.some(w=>w.startsWith(t))?1:0),0);
    return {item,score,order};
  }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.order-b.order).map(x=>x.item);
}

/** Next static exports may report a trailing slash. Exact page and ancestor
 * semantics are shared by desktop and mobile navigation. */
export function publicNavigationCurrent(pathname:string|null|undefined,href:string):"page"|"location"|undefined{
 const path=(pathname??"/").replace(/\/+$/,"")||"/";
 const target=href.replace(/\/+$/,"")||"/";
 return path===target?"page":target!=="/"&&path.startsWith(target+"/")?"location":undefined;
}
