#!/usr/bin/env python3
"""Independent visual evidence from the exact built static site.

This is not a replacement for the full release audit or a Lighthouse score.
The production and scientific acceptance criteria remain unchanged.
"""
from __future__ import annotations

import json
import os
import subprocess
import sys
import threading
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright
from browser_audit import LocalHandler, OUT, routes_from_sitemap

TARGET = Path(__file__).resolve().parents[1] / "docs" / "product-visual-capture"
VIEWPORTS = {"mobile": (390, 844), "tablet": (768, 1024), "desktop": (1440, 900)}


def main() -> int:
    TARGET.mkdir(parents=True, exist_ok=True)
    tested = os.environ.get("TESTED_COMMIT", "local-unverified-commit")
    (TARGET / "TESTED_COMMIT.txt").write_text(tested + "\n")
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(LocalHandler, directory=str(OUT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    origin = f"http://127.0.0.1:{server.server_port}/personalportfolio"
    records, failures = [], []
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(headless=True)
            for route in routes_from_sitemap():
                name = route.strip("/").replace("/", "-") or "home"
                for device, (width, height) in VIEWPORTS.items():
                    for theme in ("light", "dark"):
                        page = browser.new_page(viewport={"width": width, "height": height},
                                                device_scale_factor=1, color_scheme=theme,
                                                reduced_motion="reduce")
                        errors, missing = [], []
                        page.on("pageerror", lambda exc: errors.append(str(exc)))
                        page.on("response", lambda r: missing.append(f"{r.status} {r.url}") if r.status >= 400 and r.url.startswith(origin) else None)
                        key = f"{name}-{device}-{theme}"
                        try:
                            url = origin + route
                            response = page.goto(url, wait_until="load", timeout=25000)
                            if response is None or response.status != 200:
                                raise RuntimeError(f"Navigation failed: {response}")
                            page.locator("main h1").wait_for(state="visible", timeout=15000)
                            if page.locator("html").get_attribute("data-theme") != theme:
                                raise RuntimeError("Initial theme did not follow browser preference")
                            page.evaluate("document.fonts.ready")
                            page.evaluate("""async () => {
                              for (let y=0;y<document.documentElement.scrollHeight;y+=Math.max(300,innerHeight*.8)){
                                window.scrollTo(0,y); await new Promise(r=>requestAnimationFrame(r));
                              }
                              await Promise.all([...document.images].filter(i=>i.complete).map(i=>i.decode().catch(()=>{})));
                              window.scrollTo(0,0);
                            }""")
                            page.wait_for_timeout(250)
                            page.screenshot(path=str(TARGET / f"{key}.png"), full_page=True, animations="disabled")
                            page.screenshot(path=str(TARGET / f"{key}-viewport.png"), animations="disabled")
                            data = page.evaluate("""() => ({
                              title:document.querySelector('main h1')?.textContent,
                              width:innerWidth, scrollWidth:document.documentElement.scrollWidth,
                              height:document.documentElement.scrollHeight,
                              theme:document.documentElement.dataset.theme,
                              headings:[...document.querySelectorAll('main h1,main h2')].map(e=>e.textContent),
                              incompleteImages:[...document.images].filter(i=>i.complete && !i.naturalWidth).map(i=>i.currentSrc || i.src),
                              creativeOverlaps:[...document.querySelectorAll('.pg-creative-entry')].filter(e=>{const f=e.querySelector('figure')?.getBoundingClientRect(),t=e.querySelector('.pg-creative-text')?.getBoundingClientRect();return f&&t&&f.right>t.left+1&&f.left<t.right-1&&f.bottom>t.top+1&&f.top<t.bottom-1;}).map(e=>e.querySelector('h2')?.textContent)
                            })""")
                            records.append({"route":route,"device":device,"theme":theme,**data,"pageErrors":errors,"missing":missing})
                            if data["scrollWidth"] > width + 1 or errors or missing or data["incompleteImages"] or data["creativeOverlaps"]:
                                failures.append({"capture":key,"layout":data,"pageErrors":errors,"missing":missing})
                        except Exception as exc:
                            failures.append({"capture":key,"error":str(exc)})
                        finally:
                            page.close()
            # Inspect the existing interactive research experiment at its largest
            # uncertainty and horizon, rather than only the static page.
            for device in ("mobile", "desktop"):
                width, height = VIEWPORTS[device]
                for theme in ("light", "dark"):
                    page = browser.new_page(viewport={"width": width, "height": height},
                                            color_scheme=theme, reduced_motion="reduce")
                    errors = []
                    page.on("pageerror", lambda exc: errors.append(str(exc)))
                    key = f"trajectory-lab-{device}-{theme}"
                    try:
                        page.goto(origin+"/research/", wait_until="load", timeout=25000)
                        if page.locator("#main-content input, #main-content canvas, #robotics-lab, .pg-lab-grid").count():
                            failures.append({"capture":key,"error":"Unexpected interactive Research overview content"})
                        notes = page.locator("section[aria-labelledby=robotics-notes] details")
                        if notes.count()!=1 or notes.evaluate("el => el.open"):
                            failures.append({"capture":key,"error":"Research simulation notes missing or not collapsed"})
                        page.goto(origin+"/research/lab/",wait_until="load",timeout=25000)
                        page.get_by_role("button",name="Launch trajectory lab",exact=False).click(timeout=15000)
                        plot = page.get_by_role("img",name="Observed trajectory, constant velocity forecast",exact=False)
                        plot.wait_for(state="visible",timeout=15000)
                        page.get_by_label("Motion scenario").select_option("turn")
                        page.get_by_label("Forecast horizon:",exact=False).press("End")
                        page.get_by_label("Assumed velocity uncertainty:",exact=False).press("End")
                        page.wait_for_function("""() => [...document.querySelectorAll('#trajectory-lab input[type=range]')].map(e=>Number(e.value)).join(',')==='4,0.6'""")
                        plot.screenshot(path=str(TARGET/f"{key}.png"),animations="disabled")
                        data=plot.evaluate("""svg => ({
                          circles:[...svg.querySelectorAll('circle')].map(e=>Number(e.getAttribute('r'))),
                          equalAxes:svg.textContent.includes('Equal metric axes'),
                          overflow:document.documentElement.scrollWidth>innerWidth+1,
                          background:getComputedStyle(svg.querySelector('rect')).fill,
                          forecast:getComputedStyle(svg.querySelector('polyline[stroke-dasharray="7 5"]')).stroke,
                          label:getComputedStyle(svg.querySelector('text')).fill
                        })""")
                        # Essential scientific paths and axis labels must remain visible.
                        def luminance(rgb):
                            import re
                            values = [int(x)/255 for x in re.findall(r"\d+",rgb)[:3]]
                            if len(values) != 3:
                                return None
                            return sum(w*(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4) for w,v in zip((.2126,.7152,.0722),values))
                        def contrast(a,b):
                            x,y=luminance(a),luminance(b)
                            return (max(x,y)+.05)/(min(x,y)+.05) if x is not None and y is not None else 0
                        data["forecastContrast"]=contrast(data["background"],data["forecast"])
                        data["labelContrast"]=contrast(data["background"],data["label"])
                        records.append({"interactive":key,**data,"pageErrors":errors})
                        if not data["equalAxes"] or data["overflow"] or errors or max(data["circles"],default=0)<=5 or data["forecastContrast"]<3 or data["labelContrast"]<4.5:
                            failures.append({"capture":key,"data":data,"pageErrors":errors})
                    except Exception as exc:
                        failures.append({"capture":key,"error":str(exc)})
                    finally:
                        page.close()
            # Record actual resource selection on a high-density mobile device.
            page=browser.new_page(viewport={"width":390,"height":844},device_scale_factor=3,
                                  reduced_motion="reduce")
            try:
                page.goto(origin+"/?view=portfolio",wait_until="load",timeout=25000)
                portrait=page.locator(".pg-profile-portrait img")
                portrait.wait_for(state="visible",timeout=15000)
                portrait.evaluate("img=>img.decode()")
                data=portrait.evaluate("""img=>({
                    currentSrc:img.currentSrc, renderedWidth:img.getBoundingClientRect().width,
                    dpr:devicePixelRatio,
                    resources:performance.getEntriesByType('resource').filter(e=>/profile-\\d+\\.webp(?:$|\\?)/.test(e.name)).map(e=>({url:e.name,transferBytes:e.transferSize})),
                    matchingHint:document.querySelector('link[rel=preload][as=image][imagesrcset]')?.getAttribute('imagesizes')===img.closest('picture').querySelector('source').getAttribute('sizes')
                })""")
                records.append({"interactive":"mobile-portrait-resource",**data})
                if not data["matchingHint"] or not data["resources"] or any(e["url"]!=data["currentSrc"] for e in data["resources"]):
                    failures.append({"capture":"mobile-portrait-resource","data":data})
            except Exception as exc:
                failures.append({"capture":"mobile-portrait-resource","error":str(exc)})
            finally:
                page.close()
            # Capture the real default automatic entry, distinct from the explicit profile.
            context = browser.new_context(viewport={"width":1440,"height":900},
                                          color_scheme="dark", reduced_motion="no-preference",
                                          record_video_dir=str(TARGET / "entry-recording"))
            page = context.new_page()
            try:
                page.goto(origin+"/", wait_until="domcontentloaded", timeout=25000)
                page.wait_for_function("() => document.documentElement.dataset.cinematicIntroReady === 'true'", timeout=15000)
                if page.locator("html[data-cinematic-auto-started=true]").count()!=1:
                    failures.append({"capture":"automatic-entry","error":"Default homepage did not start the simulation"})
                page.screenshot(path=str(TARGET/"automatic-entry.png"), animations="disabled")
                if page.locator(".pg-opening-cover,.pg-mission-opening").count():
                    failures.append({"capture":"automatic-entry","error":"Rejected full-screen opening returned"})
                page.wait_for_function("""() => document.querySelector('.pg-campus-render')?.dataset.frameMs ||
                    document.querySelector('.pg-reduced-summary')""", timeout=75000)
                page.screenshot(path=str(TARGET/"automatic-entry-observed.png"), animations="disabled")
                records.append({"automaticEntry":page.evaluate("""() => ({
                    outcome:document.documentElement.dataset.previewBudgetOutcome || null,
                    frameMs:document.querySelector('.pg-campus-render')?.dataset.frameMs || null,
                    missionPhase:document.querySelector('.pg-campus-render')?.dataset.missionPhase || null,
                    surfacePreparation:document.querySelector('.pg-campus-render')?.dataset.surfacePreparation || null,
                    surfaceComputeMs:document.querySelector('.pg-campus-render')?.dataset.surfaceComputeMs || null,
                    airframeGeometryBytes:JSON.parse(document.querySelector('.pg-campus-render')?.dataset.airframeGeometryBytes || 'null')
                })""")})
                page.wait_for_function("() => !!document.documentElement.dataset.previewBudgetOutcome",timeout=75000)
                if page.evaluate("() => document.documentElement.dataset.previewBudgetOutcome === 'sensor-observed'"):
                    before = page.evaluate("""() => {
                        const host=document.querySelector('.pg-campus-render');
                        window.__previewOriginalCanvas=host?.querySelector('canvas');
                        return {time:Number(host?.dataset.flightPhysicsSeconds),position:host?.dataset.dronePosition,
                                paused:!!document.querySelector('.pg-flight-pause[open]'),scale:Number(host?.dataset.simulationTimeScale)};
                    }""")
                    page.wait_for_function("""before => {
                        const host=document.querySelector('.pg-campus-render');
                        return Number(host?.dataset.flightPhysicsSeconds)>before.time+.5 && host?.dataset.dronePosition!==before.position;
                    }""",arg=before,timeout=20000)
                    after = page.evaluate("""() => {
                        const host=document.querySelector('.pg-campus-render');
                        return {time:Number(host?.dataset.flightPhysicsSeconds),position:host?.dataset.dronePosition,
                                paused:!!document.querySelector('.pg-flight-pause[open]')||host?.dataset.flightPaused==='true',
                                sameCanvas:window.__previewOriginalCanvas===host?.querySelector('canvas'),scale:Number(host?.dataset.simulationTimeScale)};
                    }""")
                    records.append({"automaticFlightContinuity":{"before":before,"after":after}})
                    if before["paused"] or after["paused"] or not after["sameCanvas"] or before["scale"] != 1.5 or after["scale"] != 1.5:
                        failures.append({"capture":"automatic-flight-continuity","before":before,"after":after})
                page.screenshot(path=str(TARGET/"automatic-entry-outcome.png"),animations="disabled")
                records.append({"automaticEntryOutcome":page.evaluate("""() => ({outcome:document.documentElement.dataset.previewBudgetOutcome,position:document.querySelector('.pg-campus-render')?.dataset.dronePosition || null,phase:document.querySelector('.pg-campus-render')?.dataset.missionPhase || null})""")})
                if page.evaluate("() => (document.documentElement.dataset.previewBudgetOutcome || '').startsWith('partial-')"):
                    panel = page.locator(".pg-preview-interruption")
                    panel.wait_for(state="visible", timeout=10000)
                    transcript = panel.locator("details")
                    dismiss = panel.get_by_role("button", name="Continue to portfolio")
                    restart = panel.get_by_role("button", name="Restart full simulation")
                    state = panel.evaluate("""el => ({
                        collapsed: !el.querySelector('details').open,
                        overflow: el.firstElementChild.scrollWidth > el.firstElementChild.clientWidth + 3,
                        truthful: el.querySelector('[role=status]').textContent.includes('interrupted, not completed'),
                        transcriptChapters: el.querySelectorAll('details li').length
                    })""")
                    records.append({"automaticInterruption":state})
                    if not state["collapsed"] or state["overflow"] or not state["truthful"] or state["transcriptChapters"] < 1 or not dismiss.is_visible() or not restart.is_visible():
                        failures.append({"capture":"automatic-interruption","data":state})
                    transcript.locator("summary").click()
                    if not transcript.evaluate("el => el.open"):
                        failures.append({"capture":"automatic-interruption","error":"Narrative did not expand"})
                    transcript.locator("summary").click()
                    dismiss.click()
                    page.wait_for_function("() => !document.querySelector('.pg-preview-interruption,.pg-campus-render') && !document.querySelector('#main-content')?.inert", timeout=10000)

            except Exception as exc:
                failures.append({"capture":"automatic-entry","error":str(exc)})
            finally:
                context.close()
                browser.close()
        # Explicit cinematic launch, distinct from automatic-preview performance.
        # Record real screenshots and diagnostics, including incomplete runs.
        with sync_playwright() as pw:
            browser = pw.chromium.launch(headless=True)
            for device, (width, height) in (("desktop", VIEWPORTS["desktop"]), ("mobile", VIEWPORTS["mobile"])):
                page = browser.new_page(viewport={"width": width, "height": height}, device_scale_factor=1, color_scheme="dark", reduced_motion="no-preference")
                report = {"capture":"visitor-story-"+device,"status":"incomplete","testedCommit":tested}
                errors = []
                page.on("pageerror", lambda exc: errors.append(str(exc)))
                try:
                    page.goto(origin+"/?view=portfolio", wait_until="domcontentloaded", timeout=25000)
                    page.locator("#world-story").click(timeout=20000)
                    page.wait_for_function("""() => {
                      const d=document.querySelector('.pg-campus-render')?.dataset;
                      return d?.firstFrameReady==='true' && d?.storyDisplay==='clean' && Number(d?.flightProgress)>.015;
                    }""", timeout=90000)
                    page.screenshot(path=str(TARGET/("visitor-story-"+device+".png")))
                    report.update(page.evaluate("""() => {
                      const host=document.querySelector('.pg-campus-render'), panel=document.querySelector('.pg-campus-caption'), sensor=document.querySelector('[aria-label="Live simulated aerial sensors"]');
                      const r=panel?.getBoundingClientRect();
                      return {renderer:{...host?.dataset},caption:panel?.innerText,captionInViewport:!!r&&r.top>=-1&&r.bottom<=innerHeight+1,technicalPanelHidden:!!sensor&&getComputedStyle(sensor).display==='none'};
                    }"""))
                    if errors or not report.get("captionInViewport") or not report.get("technicalPanelHidden"):
                        failures.append({"capture":report["capture"],"errors":errors,"captionInViewport":report.get("captionInViewport"),"technicalPanelHidden":report.get("technicalPanelHidden")})
                    else:
                        report["status"]="captured"
                    page.locator(".pg-campus-flight .pg-flight-skip").click(timeout=10000)
                except Exception as exc:
                    report["error"]=str(exc)
                finally:
                    report["pageErrors"]=errors
                    (TARGET/(report["capture"]+".json")).write_text(json.dumps(report,indent=2)+"\n")
                    records.append(report)
                    print(json.dumps({"capture":report["capture"],"status":report["status"],"error":report.get("error")}),flush=True)
                    page.close()
            browser.close()
        # Demand-rendered model studio: actual builders/URDF assets, not concept art.
        with sync_playwright() as pw:
            browser = pw.chromium.launch(headless=True)
            page = browser.new_page(viewport={"width": 1280, "height": 900}, device_scale_factor=1, color_scheme="dark", reduced_motion="reduce")
            errors = []
            page.on("pageerror", lambda exc: errors.append(str(exc)))
            try:
                page.goto(origin+"/?view=portfolio", wait_until="domcontentloaded", timeout=25000)
                page.locator(".pg-story-advanced summary").click()
                page.locator("#world-model-inspection").click(timeout=15000)
                dialog = page.get_by_role("dialog", name="3D robot model studio")
                dialog.wait_for(state="visible",timeout=15000)
                model = dialog.get_by_role("combobox",name="Inspection model")
                for name in ("uav","cinematic-uav","ugv","android","turtlebot","icub","campus","indoor","multifloor","advanced-campus"):
                    if model.input_value() != name:
                        model.select_option(name)
                    host = dialog.locator("[data-model-state]")
                    host.locator("canvas").wait_for(state="visible", timeout=45000)
                    page.wait_for_function("""name => {const d=document.querySelector('[data-model-state]')?.dataset;return d?.modelState === 'ready' && d?.renderedAsset === name;}""",arg=name,timeout=45000)
                    stats = host.evaluate("""el => ({drawCalls:Number(el.dataset.drawCalls),triangles:Number(el.dataset.triangles),canvas:!!el.querySelector('canvas')})""")
                    if not stats["canvas"] or stats["drawCalls"] <= 0 or stats["triangles"] <= 0:
                        failures.append({"capture":"model-inspection-"+name,"data":stats})
                    dialog.screenshot(path=str(TARGET/("model-inspection-"+name+".png")))
                    # Confirm the captured scene belongs to the selected asset, not a stale canvas.
                    if model.input_value() != name:
                        failures.append({"capture":"model-inspection-selection","expected":name})
                    records.append({"capture":"model-inspection-"+name,"testedCommit":tested,**stats})
                dialog.get_by_role("button",name="Close").click()
                dialog.wait_for(state="hidden")
                page.goto(origin+"/reconstruction/",wait_until="domcontentloaded",timeout=25000)
                page.wait_for_function("""() => {const d=document.querySelector('[data-model-state]')?.dataset;return d?.modelState==='ready'&&d?.renderedAsset==='advanced-campus';}""",timeout=45000)
                host=page.locator("[data-model-state]")
                stats=host.evaluate("""el=>({drawCalls:Number(el.dataset.drawCalls),triangles:Number(el.dataset.triangles),assetTriangles:Number(el.dataset.assetTriangles)})""")
                if stats["assetTriangles"]!=13936 or stats["triangles"]<=0 or stats["drawCalls"]<=0 or page.locator(".pg-experience-loading,.pg-campus-render,.pg-intro-overlay").count():
                    failures.append({"capture":"standalone-reconstruction","error":"Unexpected model triangle count or simulation launch","data":stats})
                page.screenshot(path=str(TARGET/"standalone-reconstruction.png"),animations="disabled")
                for label,preset in (("Top","plan"),("Side","facade"),("Reset","reset")):
                    page.get_by_role("button",name=label,exact=True).click()
                    page.wait_for_function("""preset => document.querySelector('[data-model-state]')?.dataset.cameraPreset===preset""",arg=preset,timeout=10000)
                page.set_viewport_size({"width":390,"height":844})
                page.wait_for_function("""() => {const e=document.querySelector('[data-model-state]');return e && e.clientWidth<=390 && e.clientHeight>=240 && document.documentElement.scrollWidth<=window.innerWidth+1;}""",timeout=10000)
                page.get_by_role("button",name="Reset",exact=True).click()
                page.screenshot(path=str(TARGET/"standalone-reconstruction-mobile.png"),animations="disabled")
                records.append({"capture":"standalone-reconstruction","testedCommit":tested,**stats})
            except Exception as exc:
                failures.append({"capture":"robot-model-inspection","error":str(exc),"pageErrors":errors})
            finally:
                if errors:
                    failures.append({"capture":"robot-model-inspection-page-errors","errors":errors})
                page.close()
                browser.close()
        # Same-build paired comparison, separate fresh Chromium processes.
        # Fixed control-first order, not a randomized performance experiment.
        # Both incomplete and slow arms remain visible; no release gate changes.
        def mobile_flight(arm, filename, expected, force):
            env = dict(os.environ, PG_PREVIEW_EXPECT_AA=expected, PG_PREVIEW_CONTROL_AA="1" if force else "0")
            try:
                run = subprocess.run([sys.executable, str(Path(__file__).with_name("preview-continuity.py")),
                                      origin+"/?view=experience", str(TARGET/(filename+".png"))],
                                     capture_output=True, text=True, timeout=150, env=env)
                if run.returncode == 0:
                    flight = json.loads(run.stdout.strip().splitlines()[-1])
                    report = {"testedCommit": tested, "arm": arm, "status": "measured", **flight}
                else:
                    report = {"testedCommit": tested, "arm": arm, "status": "incomplete",
                              "exitCode": run.returncode, "stderr": run.stderr[-12000:], "stdout": run.stdout[-12000:]}
                    for line in reversed(run.stderr.splitlines()):
                        if line.startswith("PG_PREVIEW_FAILURE "):
                            try:
                                report["failureDiagnostic"] = json.loads(line[len("PG_PREVIEW_FAILURE "):])
                            except ValueError:
                                pass
                            break
            except (subprocess.TimeoutExpired, ValueError, IndexError, OSError) as exc:
                report = {"testedCommit": tested, "arm": arm, "status": "incomplete", "error": str(exc)}
            (TARGET/(filename+".json")).write_text(json.dumps(report,indent=2)+"\n")
            # The runner log is independently inspectable without downloading
            # the full screenshot archive. Print only summary or failure.
            print(json.dumps({"testedCommit":tested,"arm":arm,"status":report["status"],
                              "flightPresentation":report.get("flightPresentation"),
                              "failureDiagnostic":report.get("failureDiagnostic"),
                              "error":report.get("error"),"exitCode":report.get("exitCode")}),flush=True)
            return report
        control = mobile_flight("aa-control", "mobile-flight-aa-control", "true", False)
        report = mobile_flight("no-aa-candidate", "mobile-flight-cadence", "false", True)
        paired = {"testedCommit":tested,"order":["aa-control","no-aa-candidate"],
                  "scope":"single paired software-rendered Chromium comparison; not hardware FPS or release acceptance",
                  "controlStatus":control["status"],"candidateStatus":report["status"]}
        if control["status"] == report["status"] == "measured":
            a, b = control["flightPresentation"], report["flightPresentation"]
            paired["differencesCandidateMinusControl"] = {key:b[key]-a[key] for key in
                ("averageFps","achievedScale","p95FrameMs","over40msFraction","inFrameFraction","lineOfSightFraction","collisionFrames")
                if isinstance(a.get(key),(int,float)) and isinstance(b.get(key),(int,float))}
        (TARGET/"mobile-flight-aa-comparison.json").write_text(json.dumps(paired,indent=2)+"\n")
        print(json.dumps(paired))
        records.append({"mobileFlightCadence":report.get("flightPresentation"),"status":report["status"]})
    finally:
        server.shutdown()
        (TARGET/"capture.json").write_text(json.dumps({"testedCommit":tested,"captures":records,"failures":failures},indent=2)+"\n")
    print(json.dumps({"testedCommit":tested,"captures":len(records),"failures":failures},indent=2))
    return int(bool(failures))


if __name__ == "__main__":
    raise SystemExit(main())
