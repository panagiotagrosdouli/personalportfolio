#!/usr/bin/env python3
"""Production checks on the exact GitHub Pages export, before deployment."""
from __future__ import annotations
import json
import os
import re
import subprocess
import threading
import tempfile
from functools import partial
from http.server import ThreadingHTTPServer
from urllib.parse import urlparse
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError
from playwright.sync_api import sync_playwright
from verify_launch_metadata import verify_launch_metadata
from launch_score_gate import perfect_lighthouse_target
from browser_audit import ROOT, OUT, TARGET, LocalHandler, routes_from_sitemap

CV = OUT / "media" / "Panagiota_Grosdouli_CV.pdf"
EXCLUDED = ("aegis-vio", "dynnav", "adaptive-multimodal-slam", "predictive-ros2-delivery-robot", "ros2-risk-aware-navigation")
EXCLUDED_TEXT = ("aegis-vio", "dynnav", "adaptive multi-modal slam")
BASE = "https://panagiotagrosdouli.github.io/personalportfolio"

def main() -> int:
    TARGET.mkdir(parents=True, exist_ok=True)
    CV.parent.mkdir(parents=True, exist_ok=True)
    failures = []
    repeats = int(os.environ.get("LIGHTHOUSE_REPEATS", "2"))
    if not 1 <= repeats <= 5:
        raise ValueError("LIGHTHOUSE_REPEATS must be between 1 and 5")
    # Preserve the numerical experiment even if a later browser gate fails.
    # Compile with the installed compiler; do not download another runtime.
    try:
        with tempfile.TemporaryDirectory(prefix="pg-pedestrian-") as compiled:
            subprocess.run(["node", "node_modules/typescript/bin/tsc", "--target", "es2022", "--module", "commonjs", "--moduleResolution", "node", "--skipLibCheck", "--esModuleInterop", "--rootDir", "lib", "--outDir", compiled, "lib/groundPedestrianStudy.ts"], cwd=ROOT, check=True, timeout=120)
            subprocess.run(["node", "scripts/ground-pedestrian-study.mjs", compiled, str(TARGET), os.environ.get("TESTED_COMMIT", "local-unverified")], cwd=ROOT, check=True, timeout=240)
    except (subprocess.SubprocessError, OSError) as exc:
        failures.append(f"Ground pedestrian experiment did not execute: {exc}")
    records = []
    lighthouse = []
    links = []
    hero_images = []
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(LocalHandler, directory=str(OUT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    origin = f"http://127.0.0.1:{server.server_port}/personalportfolio"
    routes = routes_from_sitemap()
    try:
        # Validate the actual generated static files before the release marker is written.
        try:
            def read_export(path):
                return (OUT / (path.lstrip("/") + ("index.html" if path.endswith("/") else ""))).read_bytes()
            verify_launch_metadata(BASE, read_export)
        except Exception as exc:
            failures.append(f"Launch metadata verification: {exc}")
        # A removed case study must not exist in the actual static export.
        if set(r for r in routes if r.startswith("/projects/") and r != "/projects/") != {"/projects/diploma-thesis/"}:
            failures.append("Public sitemap does not contain only the approved thesis case study")
        for slug in EXCLUDED:
            if (OUT / "projects" / slug).exists():
                failures.append(f"Excluded project still exported: {slug}")
        with sync_playwright() as pw:
            chromium = pw.chromium.launch(headless=True, executable_path=os.environ.get("CHROMIUM_EXECUTABLE_PATH"), args=["--no-sandbox", "--disable-dev-shm-usage"])
            cv = chromium.new_page(viewport={"width": 794, "height": 1123}, color_scheme="light", reduced_motion="reduce")
            cv.goto(origin + "/cv/", wait_until="networkidle", timeout=30000)
            cv.emulate_media(media="print", color_scheme="light", reduced_motion="reduce")
            cv.pdf(path=str(CV), format="A4", prefer_css_page_size=True, print_background=True, display_header_footer=False, tagged=True)
            cv.close()
            chromium.close()
            # Verify actual emitted PDF, not only the print button.
            extracted = " ".join(subprocess.check_output(["pdftotext", str(CV), "-"], text=True).split())
            info = subprocess.check_output(["pdfinfo", str(CV)], text=True)
            count = re.search(r"^Pages:\s+(\d+)", info, re.M)
            if not count or int(count.group(1)) != 1:
                failures.append("CV PDF must be exactly one A4 page")
            for phrase in ("Panagiota Grosdouli", "OZZIE Robotics", "Trajectory Prediction", "Integrated", "p.g2a15@gmail.com", "github.com/panagiotagrosdouli", "LinkedIn"):
                if phrase.lower() not in extracted.lower():
                    failures.append(f"CV PDF missing expected text: {phrase}")
            if any(name in extracted.lower() for name in EXCLUDED_TEXT):
                failures.append("CV PDF mentions an excluded project")
            subprocess.run(["pdftoppm", "-png", "-r", "120", str(CV), str(TARGET / "cv-pdf")], check=True)

            # Firefox and WebKit supplement the existing Chromium five-viewport matrix.
            # WebKit is an engine check, not a claim of testing physical iOS Safari.
            for engine in ("chromium", "firefox", "webkit"):
                options = {"executable_path": os.environ["CHROMIUM_EXECUTABLE_PATH"]} if engine == "chromium" and os.environ.get("CHROMIUM_EXECUTABLE_PATH") else {}
                browser = getattr(pw, engine).launch(headless=True, **options)
                for route in routes:
                    for width in (390, 1280):
                        page = browser.new_page(viewport={"width":width,"height":860}, reduced_motion="reduce")
                        errors = []
                        page.on("pageerror", lambda exc: errors.append(str(exc)))
                        try:
                            response = page.goto(origin+route, wait_until="domcontentloaded", timeout=30000)
                            if response is None or response.status != 200:
                                failures.append(f"{engine} {route}: non-200 page")
                            page.locator("h1").first.wait_for(state="visible")
                            if route == "/":
                                page.wait_for_function("() => document.documentElement.dataset.cinematicIntroReady==='true'", timeout=15000)
                                if page.locator(".pg-experience-loading,.pg-campus-render,.pg-intro-overlay,.pg-reduced-summary,.pg-robot-canvas canvas").count():
                                    failures.append(f"{engine} {width}: unsolicited simulation")
                                actions=page.locator(".pg-professional-actions")
                                if not actions.locator('a[href$="Panagiota_Grosdouli_CV.pdf"]').is_visible():
                                    failures.append(f"{engine} {width}: missing direct downloadable CV")
                                if not page.locator('a[href$="/cv/"], a[href$="/cv"]').count():
                                    failures.append(f"{engine} {width}: missing HTML CV navigation")
                                for label in ("Research", "LinkedIn"):
                                    if not actions.get_by_role("link",name=label,exact=False).is_visible():
                                        failures.append(f"{engine} {width}: missing direct professional action {label}")
                                if not page.locator('section[aria-labelledby="thesis-heading"] a[href*="/projects/diploma-thesis"]').is_visible():
                                    failures.append(f"{engine} {width}: missing diploma thesis card")
                                social=page.locator(".pg-footer-links")
                                for label in ("GitHub", "Contact"):
                                    if not social.get_by_role("link",name=label,exact=False).is_visible():
                                        failures.append(f"{engine} {width}: missing contact action {label}")
                                portrait=page.locator(".pg-profile-portrait img")
                                image=portrait.evaluate("""async el => {
                                    await el.decode();
                                    return {url:el.currentSrc,width:el.naturalWidth,height:el.naturalHeight};
                                }""")
                                if not image["url"].endswith(".webp") or image["width"]<=0:
                                    failures.append(f"{engine} {width}: responsive portrait derivative missing")
                                else:
                                    response_image=page.request.get(image["url"])
                                    hero_images.append({"engine":engine,"viewport":width,"asset":urlparse(image["url"]).path,"bytes":len(response_image.body()),"width":image["width"]})
                                    if not response_image.ok:
                                        failures.append(f"{engine} {width}: portrait not served")
                                # Explicit reduced-motion choice is accessible by keyboard.
                                page.locator("#world-story").focus()
                                page.keyboard.press("Enter")
                                page.get_by_role("dialog", name="A journey through robotics").wait_for(state="visible",timeout=15000)
                                page.keyboard.press("Escape")
                                page.get_by_role("dialog", name="A journey through robotics").wait_for(state="hidden",timeout=15000)
                                # The full mission remains available in the optional modes.
                                page.locator(".pg-story-advanced summary").click()
                                page.locator("#world-research").click()
                                page.get_by_role("dialog", name="A journey through robotics").wait_for(state="visible",timeout=15000)
                                page.keyboard.press("Escape")
                                page.get_by_role("dialog", name="A journey through robotics").wait_for(state="hidden",timeout=15000)
                                if page.get_by_role("button",name="Open SLAM simulator",exact=False).count():
                                    failures.append(f"{engine} {width}: standalone SLAM entry still visible")
                                if page.locator(".pg-campus-render,.pg-robot-canvas canvas").count():
                                    failures.append(f"{engine} {width}: unsolicited WebGL after repeated reduced-motion launches")
                            if route == "/research/":
                                if page.locator(".pg-campus-render,.pg-intro-overlay,.pg-reduced-summary").count():
                                    failures.append(f"{engine} {width}: unsolicited research simulation")
                                if page.locator("#robotics-lab,.pg-lab-grid").count():
                                    failures.append(f"{engine} {width}: removed Robotics Lab is still visible")
                                if page.locator("#experiment-heading,.pg-experiment-table").count():
                                    failures.append(f"{engine} {width}: standalone SLAM dashboard still visible")
                            body = page.locator("body").inner_text().lower()
                            if route in ("/projects/diploma-thesis/", "/projects/safecrossai/"):
                                removed = ("what the experiments found", "probabilistic model loss", "matched pedestrian analysis", "context ablation · historical protocol audit", "limitations and future work", "next research directions")
                                if page.locator('#results, #limitations, a[href="#results"], a[href="#limitations"]').count() or any(heading in body for heading in removed):
                                    failures.append(f"{engine} {width}: removed thesis sections or links are visible")
                                if page.locator("article h2, article h3, article table, .thesis-jump").count():
                                    failures.append(f"{engine} {width}: thesis page is no longer a brief title-and-summary overview")
                                if not page.get_by_role("heading", name="Trajectory Prediction of Vulnerable Road Users at Smart Intersections for Road Safety and Autonomous Driving Applications", exact=True).is_visible():
                                    failures.append(f"{engine} {width}: exact thesis title missing")
                                if "imptc dataset" not in body:
                                    failures.append(f"{engine} {width}: specific thesis summary missing")
                            # The owner explicitly approved four independent summaries
                            # on the homepage and Projects, not new case-study routes.
                            # Keep all other exclusions and the CV gate unchanged.
                            allowed_dynnav = route in ("/", "/projects/")
                            if any(name in body for name in EXCLUDED_TEXT if name != "dynnav" or not allowed_dynnav):
                                failures.append(f"{engine} {route}: excluded project visible")
                            if route == "/projects/":
                                for project_id, title in (("dynnav", "DynNav"), ("shield-vio", "SHIELD-VIO"), ("adaptive-pc-fmcw-isac", "Adaptive PC-FMCW ISAC"), ("eylo", "EYLO")):
                                    card = page.locator(f"article#{project_id}")
                                    if card.count() != 1 or not card.get_by_role("heading", name=title, exact=True).is_visible() or "Limitations:" not in card.inner_text() or not card.locator('a[href*="/blob/"][href$="/README.md"]').is_visible():
                                        failures.append(f"{engine} {width}: missing independent project evidence: {title}")
                            if route == "/" and not page.locator('section[aria-labelledby="independent-work-heading"] a[href*="/projects"]').is_visible():
                                failures.append(f"{engine} {width}: independent work entry unavailable")
                            data = page.evaluate("""() => ({
                              width:document.documentElement.scrollWidth,
                              viewport:innerWidth,
                              lang:document.documentElement.lang,
                              h1:document.querySelectorAll('h1').length,
                              canonical:document.querySelector('link[rel=canonical]')?.href,
                              og:document.querySelector('meta[property="og:image"]')?.content,
                              description:document.querySelector('meta[name=description]')?.content
                            })""")
                            if data["h1"] != 1 or data["width"] > data["viewport"] + 3 or data["lang"] != "en":
                                failures.append(f"{engine} {route} {width}: heading, language or overflow issue: {data}")
                            if not data["description"] or not data["canonical"] or not data["og"]:
                                failures.append(f"{engine} {route} {width}: missing SEO metadata")
                            elif data["canonical"] != BASE + route:
                                failures.append(f"{engine} {route} {width}: unexpected canonical {data['canonical']}")
                            if route == "/" and data["og"]:
                                path=urlparse(data["og"]).path
                                if path.startswith("/personalportfolio/"):
                                    path=path[len("/personalportfolio/"):]
                                image=page.request.get(origin+"/"+path)
                                if not image.ok or "image/" not in image.headers.get("content-type",""):
                                    failures.append(f"{engine}: Open Graph image not served as image: {path}")
                            if route == "/cv/":
                                pdf = page.request.get(origin+"/media/Panagiota_Grosdouli_CV.pdf")
                                if not pdf.ok or not pdf.body().startswith(b"%PDF"):
                                    failures.append(f"{engine}: downloadable PDF not served")
                            if errors:
                                failures.append(f"{engine} {route} {width}: JS errors {errors[:2]}")
                            records.append({"engine":engine,"route":route,"viewport":width,"http":response.status if response else 0,"overflow":max(0,data["width"]-data["viewport"]),"errors":errors})
                        except Exception as exc:
                            failures.append(f"{engine} {route} {width}: {exc}")
                        finally:
                            page.close()
                browser.close()

            # Pin a known release. Lighthouse records lab LCP/CLS/TBT and audits;
            # it does not measure real-user INP, nor certify WCAG compliance.
            env=dict(os.environ,CHROME_PATH=os.environ.get("CHROMIUM_EXECUTABLE_PATH") or pw.chromium.executable_path)
            for repeat in range(1,repeats+1):
                for surface, path in (("entry", "/"), ("professional", "/?view=portfolio"), ("guided-preview", "/?view=experience")):
                    for preset in ("mobile","desktop"):
                        target=TARGET/f"lighthouse-{surface}-{preset}-run{repeat}.json"
                        args=["npx","--yes","lighthouse@12.8.2",origin+path,"--quiet","--chrome-flags=--headless --no-sandbox --disable-dev-shm-usage","--only-categories=performance,accessibility,best-practices,seo","--output=json",f"--output-path={target}"]
                        if preset=="desktop":
                            args.append("--preset=desktop")
                        try:
                            # Retry a transient Chrome/DevTools failure once with a fresh report.
                            # Keep the same URL, preset, throttling and mandatory audits.
                            for attempt in range(2):
                                target.unlink(missing_ok=True)
                                try:
                                    result=subprocess.run(args,env=env,check=True,timeout=240,capture_output=True,text=True)
                                    report=json.loads(target.read_text())
                                    if report.get("runtimeError"):
                                        raise RuntimeError(report["runtimeError"])
                                    break
                                except (subprocess.CalledProcessError,subprocess.TimeoutExpired,RuntimeError,FileNotFoundError,json.JSONDecodeError) as exc:
                                    stderr=getattr(exc,"stderr",None) or ""
                                    if isinstance(stderr,bytes):
                                        stderr=stderr.decode(errors="replace")
                                    print(f"Lighthouse {surface}/{preset} run {repeat} attempt {attempt+1}/2 failed: {exc}; {stderr[-2000:]}",flush=True)
                                    if attempt==1:
                                        raise
                                    # Do not retry a genuine failed audit score: those are checked below.
                        
                            metrics={key:report["audits"].get(key,{}).get("numericValue") for key in ("largest-contentful-paint","cumulative-layout-shift","total-blocking-time","first-contentful-paint")}
                            scores={k:v.get("score") for k,v in report["categories"].items()}
                            if any(value is None for value in metrics.values()):
                                failures.append(f"Lighthouse {surface}/{preset} run {repeat}: required lab metric missing")
                            for key in ("document-title","html-has-lang","image-alt","link-name","button-name"):
                                result=report["audits"].get(key,{})
                                if result.get("score") == 0:
                                    failures.append(f"Lighthouse {surface}/{preset} run {repeat}: failed essential audit {key}")
                            lcp_items=report["audits"].get("largest-contentful-paint-element",{}).get("details",{}).get("items",[])
                            # Report actual failing accessibility audits rather than relying on an aggregate score.
                            accessibility_issues=[]
                            for ref in report["categories"].get("accessibility",{}).get("auditRefs",[]):
                                audit=report["audits"].get(ref["id"],{})
                                score=audit.get("score")
                                if score is not None and score<1 and ref.get("weight",0)>0:
                                    nodes=[{"selector":item.get("node",{}).get("selector"),"summary":item.get("node",{}).get("failureSummary")} for item in audit.get("details",{}).get("items",[]) if item.get("node")]
                                    accessibility_issues.append({"id":ref["id"],"score":score,"title":audit.get("title"),"nodes":nodes[:10]})
                            # Explicit launch target: perfect scores on all four real runs.
                            targets={"performance":1.0,"accessibility":1.0,"best-practices":1.0,"seo":1.0,"largest-contentful-paint":2500,"cumulative-layout-shift":.1,"total-blocking-time":200}
                            gaps=[]
                            for key,limit in targets.items():
                                value=scores.get(key) if key in scores else metrics.get(key)
                                if value is None or (value<limit if key in scores else value>limit):
                                    gaps.append({"metric":key,"value":value,"target":limit})
                            # Retain trace-derived attribution and environment for every run.
                            diagnostics={key:report["audits"].get(key,{}).get("details",{}).get("items",[])[:15] for key in ("mainthread-work-breakdown","bootup-time","long-tasks","diagnostics","network-requests")}
                            lighthouse.append({"surface":surface,"preset":preset,"repeat":repeat,"lighthouse_version":report.get("lighthouseVersion"),"fetch_time":report.get("fetchTime"),"user_agent":report.get("userAgent"),"environment":report.get("environment"),"config_settings":report.get("configSettings"),"diagnostics":diagnostics,"scores":scores,"lab_metrics":metrics,"lcp_element":lcp_items,"accessibility_issues":accessibility_issues,"engineering_target_gaps":gaps})
                        except Exception as exc:
                            failures.append(f"Lighthouse {surface}/{preset} run {repeat}: {exc}")
        # A contact URL can be correct even if an external platform blocks
        # automated clients. Record the status rather than inventing reachability.
        for url in ("https://github.com/panagiotagrosdouli","https://www.linkedin.com/in/panagiota-g-b468b0201/"):
            try:
                with urlopen(Request(url,method="HEAD",headers={"User-Agent":"Mozilla/5.0 PortfolioReleaseAudit"}),timeout=12) as response:
                    links.append({"url":url,"status":response.status})
            except HTTPError as exc:
                links.append({"url":url,"status":exc.code,"note":"External platform response; manual verification may be needed"})
            except (URLError,TimeoutError) as exc:
                links.append({"url":url,"status":None,"note":str(exc)})
    except Exception as exc:
        failures.append(f"Release audit aborted: {exc}")
    finally:
        server.shutdown()
        server.server_close()
    launch_score_target_met=perfect_lighthouse_target(lighthouse, repeats)
    if os.environ.get("REQUIRE_PERFECT_LIGHTHOUSE")=="1" and not launch_score_target_met:
        failures.append(f"Perfect Lighthouse launch target not met on all six audited surface/preset combinations in all {repeats} repeats")
    record={"lighthouse_repeats":repeats,"launch_score_target_met":launch_score_target_met,"tested_commit":os.environ.get("TESTED_COMMIT","local-unverified"),"cross_browser":records,"lighthouse":lighthouse,"contact_http":links,"hero_images":hero_images,"pdf_bytes":CV.stat().st_size if CV.exists() else 0,"failures":failures,"scope":"Local static export; automated engine checks and Lighthouse lab metrics only."}
    (TARGET/"release-audit.json").write_text(json.dumps(record,indent=2))
    print(json.dumps({"lighthouse_repeats":repeats,"launch_score_target_met":launch_score_target_met,"tested_commit":record["tested_commit"],"cross_browser_pages":len(records),"lighthouse":lighthouse,"contact_http":links,"hero_images":hero_images,"pdf_bytes":record["pdf_bytes"],"failures":failures},indent=2))
    if not failures:
        (OUT/"release-revision.json").write_text(json.dumps({"commit":record["tested_commit"],"release_audit":"passed"}))
    return 1 if failures else 0

if __name__=="__main__":
    raise SystemExit(main())
