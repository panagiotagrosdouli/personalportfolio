#!/usr/bin/env python3
"""Development-only scene inspection. Drives the PRODUCTION CampusFlight scene in Chrome
(through the dev-only window.__inspect camera override) and saves real screenshots + renderer stats.
Usage: npm run dev (port 3100) then: python3 -I scripts/inspect-scenes.py [outdir] [view ...]
Nothing here is mocked: geometry, materials and loaders are the app's own. Software GL
(SwiftShader) timings are NOT representative of real GPUs."""
import asyncio,json,sys,pathlib
from playwright.async_api import async_playwright
OUT=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else "inspection-output");OUT.mkdir(parents=True,exist_ok=True)
WANT=set(sys.argv[2:])
BASE="http://localhost:3100/"
JS_CENTER="""()=>{const I=window.__campusInspect,T=I.THREE;const g=I.scene.getObjectByName('Mapped ECE wings and elevated connector');const b=new T.Box3().setFromObject(g);const c=b.getCenter(new T.Vector3());return {min:b.min.toArray(),max:b.max.toArray(),c:c.toArray()}}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
        pg=await b.new_page(viewport={"width":1280,"height":800})
        await pg.goto(BASE,wait_until="domcontentloaded",timeout=120000);await pg.wait_for_timeout(3000)
        await pg.get_by_text("Begin the experience").first.click()
        await pg.wait_for_function("()=>window.__campusInspect&&document.querySelector('[data-facade-exterior-v2-details]')",timeout=120000)
        await pg.wait_for_timeout(4000)
        box=await pg.evaluate(JS_CENTER)
        mn,mx,c=box["min"],box["max"],box["c"]
        views={
         "campus-exterior":{"pos":[c[0]-105,70,c[2]+120],"look":[c[0],2,c[2]],"fov":50},
         "building-facade":{"pos":[mn[0]-16,5.5,c[2]-6],"look":[mn[0]+1,4.2,c[2]-6],"fov":55},
         "facade-pedestrian":{"pos":[mn[0]-7,1.7,c[2]+6],"look":[mn[0]+1,3.2,c[2]+14],"fov":65},
         "drone":{"follow":"drone","offset":[1.7,.85,1.7],"lookOffset":[0,0,0],"fov":40},
         "turtlebot3":{"follow":"mobile","offset":[1.2,.7,1.2],"lookOffset":[0,.15,0],"fov":40},
         "humanoid":{"follow":"humanoid","offset":[2.4,1.3,2.4],"lookOffset":[0,.8,0],"fov":40},
        }
        report={}
        for name,view in views.items():
            if WANT and name not in WANT:continue
            if view.get("follow") in("mobile","humanoid"):
                key=view["follow"]
                try:await pg.wait_for_function(f"()=>!!window.__campusInspect.{key}",timeout=150000)
                except Exception:
                    report[name]={"status":"rig-not-loaded-within-150s"};print(name,"NOT LOADED");continue
                # Rigs are lazily staged and parked hidden until their mission chapter. Inspection-only:
                # make the rig and its ancestors visible; geometry/materials are untouched.
                await pg.evaluate(f"()=>{{for(let o=window.__campusInspect.{key}.root;o;o=o.parent)o.visible=true}}")
            await pg.evaluate("v=>{window.__inspect=v;}",view)
            await pg.wait_for_timeout(2500)
            stats=await pg.evaluate("()=>{const i=window.__campusInspect.info.render;return {calls:i.calls,triangles:i.triangles,programs:window.__campusInspect.info.programs?.length,geometries:window.__campusInspect.info.memory.geometries,textures:window.__campusInspect.info.memory.textures}}")
            await pg.screenshot(path=str(OUT/f"{name}.png"))
            report[name]=stats;print(name,stats)
        (OUT/"render-stats.json").write_text(json.dumps(report,indent=2))
        await b.close()
asyncio.run(main())
