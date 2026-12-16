const MISSION_CSS="/mission-scene-a43b14f2.css";
const pending=new WeakMap<Document,Promise<void>>();
/** Request the scene-only stylesheet on actual launch, not navigation.
 * A failed stylesheet must never reveal an unstyled or inaccessible modal. */
export function loadMissionStyles(doc:Document=document):Promise<void>{
 const existing=pending.get(doc);if(existing)return existing;
 const link=doc.createElement("link");
 link.rel="stylesheet";link.href=(process.env.NEXT_PUBLIC_PORTFOLIO_BASE_PATH??"")+MISSION_CSS;
 link.dataset.missionStyles="true";
 const promise=new Promise<void>((resolve,reject)=>{
  const finish=(error?:Error)=>{
   clearTimeout(timer);link.removeEventListener("load",loaded);link.removeEventListener("error",failed);
   if(error){link.remove();reject(error);}else resolve();
  };
  const loaded=()=>finish(),failed=()=>finish(new Error("Mission styles unavailable"));
  const timer=setTimeout(()=>finish(new Error("Mission styles timed out")),12000);
  link.addEventListener("load",loaded,{once:true});link.addEventListener("error",failed,{once:true});
  doc.head.append(link);
 });
 pending.set(doc,promise);
 void promise.catch(()=>{if(pending.get(doc)===promise)pending.delete(doc);});
 return promise;
}
