#!/usr/bin/env python3
"""Real Chromium smoke audit of Next.js static export; no fake screenshots.

The script serves out/ through a local HTTP server and checks all sitemap URLs at
320, 390, 768, 1280 and 1440 CSS pixels. It only records the build actually tested.
"""
from __future__ import annotations

import json
import os
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse
import xml.etree.ElementTree as ET

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "out"
TARGET = ROOT / "docs" / "screenshots"
SIZES = {"small-mobile": 320, "mobile": 390, "tablet": 768, "laptop": 1280, "desktop": 1440}
CAPTURE = {
    "/": "home",
    "/projects/": "projects",
    "/research/": "research",
    "/about/": "about",
    "/cv/": "cv",
    "/contact/": "contact",
    "/projects/safecrossai/": "safecrossai",
}


class LocalHandler(SimpleHTTPRequestHandler):
    def translate_path(self, path: str) -> str:
        parsed = urlparse(path).path
        prefix = "/personalportfolio"
        if parsed == prefix or parsed.startswith(prefix + "/"):
            parsed = parsed[len(prefix):] or "/"
        # The static Next.js export writes routes as directory/index.html.
        if parsed.endswith("/"):
            parsed += "index.html"
        return super().translate_path(parsed)
    def log_message(self, fmt: str, *args: object) -> None:
        return


def routes_from_sitemap() -> list[str]:
    sitemap = OUT / "sitemap.xml"
    if not sitemap.exists():
        raise FileNotFoundError("out/sitemap.xml is required before browser auditing")
    tree = ET.parse(sitemap)
    locs = [x.text for x in tree.findall(".//{*}loc") if x.text]
    routes: set[str] = {"/"}
    for url in locs:
        parsed = urlparse(url)
        path = parsed.path
        if path.startswith("/personalportfolio/"):
            path = path[len("/personalportfolio"):]
        routes.add(path if path.endswith("/") else path + "/")
    return sorted(routes)


def main() -> int:
    if not OUT.exists():
        raise FileNotFoundError("Static build missing; run npm run build first")
    TARGET.mkdir(parents=True, exist_ok=True)
    tested_commit = os.environ.get("TESTED_COMMIT", "local-unverified-commit")
    handler = partial(LocalHandler, directory=str(OUT))
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    origin = f"http://127.0.0.1:{server.server_port}/personalportfolio"
    routes = routes_from_sitemap()
    failures: list[str] = []
    summary: list[dict[str, object]] = []
    page_count = 0
    performance: dict[str, float] = {}
    removed_robot_assets = (
        ROOT / "components/portfolio/PortfolioMission.tsx",
        ROOT / "data/rosie600-cycle.json",
        ROOT / "public/models/rosie-600",
    )
    for path in removed_robot_assets:
        if path.exists():
            failures.append(f"removed Rosie visualization artifact remains: {path.relative_to(ROOT)}")

    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(
                headless=True,
                executable_path=os.environ.get("CHROMIUM_EXECUTABLE_PATH"),
                args=["--no-sandbox", "--disable-dev-shm-usage"],
            )
            for route in routes:
                for name, width in SIZES.items():
                    page = browser.new_page(viewport={"width": width, "height": 860}, device_scale_factor=1, reduced_motion="reduce")
                    # The route matrix measures page controls, not the first-visit
                    # onboarding overlay. Dedicated tests below cover that flow.
                    page.add_init_script('try{sessionStorage.setItem("pg-cinematic-intro-v1","done")}catch{}')
                    errors: list[str] = []
                    page.on("pageerror", lambda exc: errors.append(str(exc)))
                    response = None
                    try:
                        response = page.goto(origin + route, wait_until="domcontentloaded", timeout=25000)
                        page.wait_for_timeout(170)
                        navigation_metrics = page.evaluate("""() => {
                          const nav = performance.getEntriesByType('navigation')[0];
                          const paint = performance.getEntriesByType('paint');
                          return {
                            dom_content_loaded_ms: nav ? Math.round(nav.domContentLoadedEventEnd) : 0,
                            first_contentful_paint_ms: Math.round(paint.find(entry => entry.name === 'first-contentful-paint')?.startTime || 0)
                          };
                        }""")
                        # Do not let an offscreen lazy image hold up the whole route matrix.
                        # Loaded images are decoded before capture; incomplete images are
                        # checked below and remain visible as browser-rendered placeholders.
                        page.locator("img").evaluate_all("(imgs) => Promise.all(imgs.filter(img => img.complete && img.naturalWidth > 0).map(img => img.decode().catch(() => undefined)))")
                        status = response.status if response else 0
                        h1 = page.locator("h1").count()
                        title = page.title()
                        if "the magic of panagiota" in page.locator("html").inner_html().lower():
                            failures.append(f"{route} [{width}] retired branding remains in page text or metadata")
                        if "rosie 600" in page.locator("body").inner_text().lower():
                            failures.append(f"{route} [{width}] removed Rosie 600 visualization remains in rendered content")
                        scroll_width = page.evaluate("document.documentElement.scrollWidth")
                        viewport_width = page.evaluate("window.innerWidth")
                        broken_images = page.locator("img").evaluate_all(
                            "(els) => els.filter(img => img.complete && img.naturalWidth === 0).map(img => img.currentSrc || img.src)"
                        )
                        if status != 200: failures.append(f"{route} [{width}] HTTP {status}")
                        if h1 != 1: failures.append(f"{route} [{width}] expected one h1, got {h1}")
                        if not title: failures.append(f"{route} [{width}] missing document title")
                        if scroll_width > viewport_width + 3: failures.append(f"{route} [{width}] horizontal overflow: {scroll_width} > {viewport_width}")
                        if broken_images: failures.append(f"{route} [{width}] image load failures: {broken_images[:3]}")
                        if errors: failures.append(f"{route} [{width}] JavaScript errors: {errors[:2]}")
                        if route in CAPTURE and name in ("mobile", "desktop"):
                            page.screenshot(path=str(TARGET / f"{CAPTURE[route]}-{name}.png"), full_page=True, animations="disabled")
                        toggle = page.get_by_role("button", name="Dark mode")
                        if toggle.count() != 1:
                            failures.append(f"{route} [{width}] missing theme toggle")
                        else:
                            original = page.evaluate("document.documentElement.dataset.theme")
                            toggle.click()
                            expected = "light" if original == "dark" else "dark"
                            if page.evaluate("document.documentElement.dataset.theme") != expected:
                                failures.append(f"{route} [{width}] theme toggle failed")
                            page.reload(wait_until="domcontentloaded")
                            if page.evaluate("document.documentElement.dataset.theme") != expected:
                                failures.append(f"{route} [{width}] theme persistence failed")
                        search = page.get_by_role("button", name="Search portfolio")
                        search.click()
                        dialog = page.get_by_role("dialog")
                        dialog.wait_for(state="visible")
                        dialog.get_by_role("textbox", name="Find a page").fill("thesis")
                        if not dialog.get_by_role("link", name="Diploma thesis").is_visible():
                            failures.append(f"{route} [{width}] portfolio search failed")
                        page.keyboard.press("Escape")
                        dialog.wait_for(state="hidden")
                        page.get_by_role("button", name="Ask my portfolio", exact=True).click()
                        dialog.wait_for(state="visible")
                        dialog.get_by_role("textbox", name="Ask a question").fill("thesis grade")
                        dialog.get_by_role("button", name="Ask", exact=True).click()
                        if not dialog.get_by_text("The diploma thesis was graded 10/10.", exact=True).is_visible():
                            failures.append(f"{route} [{width}] documented answer missing")
                        page.keyboard.press("Escape")
                        dialog.wait_for(state="hidden")
                        page.keyboard.press("Control+k")
                        dialog.wait_for(state="visible")
                        page.keyboard.press("Escape")
                        dialog.wait_for(state="hidden")
                        if route == "/":
                            page.keyboard.press("Tab")
                            if not page.evaluate("Boolean(document.activeElement && (document.activeElement.matches('a,button,input')))"):
                                failures.append(f"{route} [{width}] first keyboard focus is not interactive")
                        summary.append({"route": route, "viewport": width, "http": status, "h1": h1, "overflow_px": max(scroll_width-viewport_width,0), "page_errors": len(errors), "broken_images": len(broken_images), **navigation_metrics})
                        page_count += 1
                    except Exception as exc:
                        failures.append(f"{route} [{width}] browser exception: {exc}")
                    finally:
                        page.close()
            # Compare the three genuine homepage directions in the same Chromium run.
            # The preview uses the repository's original portrait and real project assets;
            # all project artwork retains its explicit provenance caption.
            preview = ROOT / "docs" / "design-previews" / "homepage-previews.html"
            for variant in ("editorial", "scientific", "hybrid"):
                page = browser.new_page(viewport={"width": 1440, "height": 1100}, device_scale_factor=1, reduced_motion="reduce")
                try:
                    page.goto(preview.as_uri() + f"?v={variant}", wait_until="domcontentloaded", timeout=25000)
                    page.locator("img").evaluate_all("(imgs) => Promise.all(imgs.filter(img => img.complete && img.naturalWidth > 0).map(img => img.decode().catch(() => undefined)))")
                    page.screenshot(path=str(TARGET / f"preview-{variant}.png"), full_page=True, animations="disabled")
                finally:
                    page.close()

            # Exercise the actual robotics controls in Chromium with normal motion.
            # Capture the accessible optional SLAM experience at desktop and mobile
            # widths, then verify manual control and the continuous homepage handoff.
            for name, width in (("desktop", 1440), ("mobile", 390)):
                page = browser.new_page(viewport={"width": width, "height": 860}, device_scale_factor=1, reduced_motion="no-preference")
                errors: list[str] = []
                page.add_init_script('try{sessionStorage.setItem("pg-cinematic-intro-v1","done")}catch{}')
                page.on("pageerror", lambda exc: errors.append(str(exc)))
                try:
                    response = page.goto(origin + "/", wait_until="domcontentloaded", timeout=25000)
                    if not response or response.status != 200:
                        failures.append(f"robotics [{name}] homepage did not return HTTP 200")
                    page.get_by_role("button", name="Explore robotics simulation").click()
                    page.get_by_role("heading", name="Beyond the Map").wait_for(state="visible")
                    if not page.get_by_text("SYNTHETIC 2D SLAM", exact=False).is_visible():
                        failures.append(f"robotics [{name}] SLAM diagnostics are not visible")
                    engineering = page.get_by_role("button", name="Engineering details", exact=True)
                    engineering.click(timeout=5000, force=True)
                    if page.get_by_role("button", name="Hide engineering details", exact=True).get_attribute("aria-expanded") != "true":
                        failures.append(f"robotics [{name}] engineering detail toggle failed to open")
                    page.screenshot(path=str(TARGET / f"robotics-engineering-{name}.png"), full_page=False, animations="disabled")
                    page.get_by_role("button", name="Hide engineering details", exact=True).click(timeout=5000, force=True)
                    # Take control before the short reference route reaches its final pose.
                    page.get_by_role("button", name="Drive simulation", exact=True).click(timeout=5000, force=True)
                    if not page.get_by_role("button", name="Autonomous demo").is_visible():
                        failures.append(f"robotics [{name}] manual driving toggle failed")
                    page.screenshot(path=str(TARGET / f"robotics-slam-{name}.png"), full_page=False, animations="disabled")
                    page.locator(".pg-intro-top button").click(timeout=5000, force=True)
                    page.locator(".pg-intro-overlay").wait_for(state="hidden", timeout=5000)
                    page.wait_for_function(
                        "() => { const e=document.querySelector('.pg-campus-render'); return e?.dataset.storyScene==='homepage' && Boolean(e?.dataset.dronePosition) && Boolean(e?.dataset.turtlebotPosition) && Boolean(e?.dataset.humanoidPosition); }",
                        timeout=10000,
                    )
                    if not page.get_by_role("heading", name="Panagiota Grosdouli").is_visible():
                        failures.append(f"cinematic [{name}] portfolio handoff hid the professional identity")
                    for model, attribute in (("drone", "data-drone-ready"), ("TurtleBot3", "data-turtlebot-ready"), ("humanoid", "data-icub-ready")):
                        if page.locator(".pg-campus-render").get_attribute(attribute) != "true":
                            failures.append(f"cinematic [{name}] homepage {model} model did not remain loaded after SLAM")
                    page.wait_for_timeout(1200)
                    page.screenshot(path=str(TARGET / f"robotics-homepage-{name}.png"), full_page=False, animations="disabled")
                    if errors:
                        failures.append(f"robotics [{name}] JavaScript errors: {errors[:2]}")
                except Exception as exc:
                    failures.append(f"robotics [{name}] interaction exception: {exc}")
                finally:
                    page.close()
            # Verify skip and replay without carrying the automatic first-visit transition into this control test.
            controls = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="no-preference")
            controls.add_init_script('try{sessionStorage.setItem("pg-cinematic-intro-v1","done")}catch{}')
            try:
                controls.goto(origin + "/", wait_until="domcontentloaded", timeout=25000)
                controls.wait_for_function("() => document.querySelector('.pg-campus-render')?.dataset.droneReady !== 'loading'", timeout=15000)
                if controls.locator(".pg-campus-render").get_attribute("data-drone-ready") != "true":
                    failures.append("cinematic [skip-replay] local drone asset failed to load")
                controls.wait_for_function("() => document.querySelector('.pg-campus-flight--ambient canvas')", timeout=10000)
                controls.locator(".pg-world-replay").click(timeout=10000, force=True)
                controls.locator(".pg-flight-skip").wait_for(state="visible", timeout=10000)
                controls.locator(".pg-flight-skip").click(timeout=10000)
                controls.locator(".pg-campus-flight--ambient canvas").wait_for(state="visible", timeout=10000)
                controls.locator(".pg-world-replay").click(timeout=10000, force=True)
                controls.locator(".pg-flight-skip").wait_for(state="visible", timeout=10000)
                controls.locator(".pg-flight-skip").click(timeout=10000)
            except Exception as exc:
                state = controls.evaluate("""() => {
                  const host = document.querySelector('.pg-campus-render');
                  return {flight: Boolean(document.querySelector('.pg-flight-skip')),
                    ambient: Boolean(document.querySelector('.pg-campus-flight--ambient canvas')),
                    drone: host?.dataset.droneReady || 'missing', stage: document.querySelector('.pg-intro-overlay')?.dataset.stage || 'none'};
                }""")
                failures.append(f"cinematic [skip-replay] interaction exception: {exc}; state: {state}")
            finally:
                controls.close()

            # Capture the actual first-visit cinematic, living homepage, mobile state,
            # reduced-motion behavior and WebGL fallback in real Chromium.
            video_dir = TARGET / "recording"
            video_dir.mkdir(parents=True, exist_ok=True)
            cinematic_context = browser.new_context(
                viewport={"width": 1440, "height": 900},
                device_scale_factor=1,
                reduced_motion="no-preference",
                record_video_dir=str(video_dir),
                record_video_size={"width": 1280, "height": 720},
            )
            cinematic_context.add_init_script('try{sessionStorage.removeItem("pg-cinematic-intro-v1")}catch{}')
            cinematic = cinematic_context.new_page()
            cinematic_errors: list[str] = []
            cinematic_asset_responses: list[tuple[str, int, str]] = []
            cinematic_request_failures: list[str] = []
            cinematic.on("pageerror", lambda exc: cinematic_errors.append(str(exc)))
            cinematic.on("requestfailed", lambda request: cinematic_request_failures.append(f"{request.url}: {request.failure}"))
            cinematic.on("response", lambda response: cinematic_asset_responses.append((response.url, response.status, response.headers.get("content-type", ""))) if "/models/" in response.url or response.url.endswith("university_workshop_1k.hdr") else None)
            video = cinematic.video
            try:
                response = cinematic.goto(origin + "/", wait_until="domcontentloaded", timeout=25000)
                if not response or response.status != 200:
                    failures.append("cinematic [desktop] homepage did not return HTTP 200")
                cinematic.locator(".pg-flight-skip").wait_for(state="visible", timeout=12000)
                # Capture as soon as the first-visit scene appears. Waiting for all
                # model and environment responses first used to miss this short flight.
                cinematic.screenshot(path=str(TARGET / "00-automatic-introduction.png"), full_page=False)
                render_host = cinematic.locator(".pg-campus-render")
                cinematic.wait_for_function("() => document.querySelector('.pg-campus-render')?.dataset.droneReady !== 'loading'", timeout=10000)
                if render_host.get_attribute("data-drone-ready") != "true":
                    failures.append("cinematic [desktop] local drone model failed to load")
                cinematic.wait_for_function("() => document.querySelector('.pg-campus-render')?.dataset.environmentReady !== 'loading'", timeout=10000)
                if cinematic.locator(".pg-campus-render").get_attribute("data-environment-ready") != "true":
                    failures.append(f"cinematic [HDRI] environment failed to load; asset responses: {cinematic_asset_responses}")
                if not cinematic.get_by_text("Where it all began.", exact=False).is_visible():
                    failures.append("cinematic [scene 1] DUTH introduction caption is missing")
                cinematic.screenshot(path=str(TARGET / "01-drone-before-takeoff.png"), full_page=False)
                cinematic.wait_for_function("() => Number(document.querySelector('.pg-campus-render')?.dataset.flightProgress || 0) >= 0.25", timeout=7000)
                cinematic.screenshot(path=str(TARGET / "02-drone-in-flight.png"), full_page=False)
                cinematic.wait_for_function("() => Number(document.querySelector('.pg-campus-render')?.dataset.flightProgress || 0) >= 0.68 && Number(document.querySelector('.pg-campus-render')?.dataset.pointCloudSamples || 0) > 0", timeout=7000)
                if not cinematic.evaluate("Number(document.querySelector('.pg-campus-render')?.dataset.pointCloudSamples || 0) > 0"):
                    failures.append("cinematic [aerial] point cloud did not receive any geometric hits")
                cinematic.screenshot(path=str(TARGET / "03-aerial-point-cloud.png"), full_page=False)
                cinematic.locator(".pg-intro-overlay").wait_for(state="visible", timeout=12000)
                cinematic.wait_for_function("() => document.querySelector('.pg-campus-render')?.dataset.turtlebotReady === 'true'", timeout=12000)
                cinematic.wait_for_function("() => document.querySelector('.pg-campus-render')?.dataset.cameraSubject === 'turtlebot3'", timeout=5000)
                cinematic.wait_for_function("() => ['1','2'].includes(document.querySelector('.pg-campus-render')?.dataset.storyStage)", timeout=5000)
                if not cinematic.evaluate("Boolean(document.querySelector('.pg-campus-render')?.dataset.slamPose)"):
                    failures.append("cinematic [SLAM] mobile model received no estimated pose")
                cinematic.screenshot(path=str(TARGET / "04-turtlebot-slam-mapping.png"), full_page=False)
                cinematic.get_by_text("04 / MEET PANAGIOTA", exact=True).wait_for(state="visible", timeout=16000)
                cinematic.wait_for_function("() => document.querySelector('.pg-campus-render')?.dataset.icubReady === 'true'", timeout=12000)
                cinematic.wait_for_function("() => document.querySelector('.pg-campus-render')?.dataset.cameraSubject === 'humanoid'", timeout=5000)
                cinematic.wait_for_function("() => document.querySelector('.pg-campus-render')?.dataset.storyScene === 'humanoid'", timeout=5000)
                cinematic.screenshot(path=str(TARGET / "05-humanoid-introduction.png"), full_page=False)
                cinematic.locator(".pg-intro-overlay").wait_for(state="hidden", timeout=5000)
                cinematic.locator(".pg-campus-flight--ambient canvas").wait_for(state="visible", timeout=12000)
                cinematic.wait_for_timeout(350)
                cinematic.screenshot(path=str(TARGET / "06-living-homepage-robotics.png"), full_page=False)
                if cinematic_errors:
                    failures.append(f"cinematic [desktop] JavaScript errors: {cinematic_errors[:3]}")
            except Exception as exc:
                state = cinematic.evaluate("""() => {
                  const host = document.querySelector('.pg-campus-render');
                  return {flight: Boolean(document.querySelector('.pg-flight-skip')),
                    intro: Boolean(document.querySelector('.pg-intro-overlay')),
                    ambient: Boolean(document.querySelector('.pg-campus-flight--ambient canvas')),
                    drone: host?.dataset.droneReady || 'missing', humanoid: host?.dataset.icubReady || 'missing',
                    environment: host?.dataset.environmentReady || 'missing', storage: sessionStorage.getItem('pg-cinematic-intro-v1')};
                }""")
                failures.append(f"cinematic [desktop] interaction exception: {exc}; state: {state}; assets: {cinematic_asset_responses}; failed requests: {cinematic_request_failures[:12]}; errors: {cinematic_errors[:2]}")
            finally:
                cinematic.close()
                if video:
                    try:
                        video.save_as(str(TARGET / "intro-sequence.webm"))
                    except Exception as exc:
                        failures.append(f"cinematic [video] recording could not be saved: {exc}")
                cinematic_context.close()

            chapters = browser.new_page(viewport={"width": 1440, "height": 900}, reduced_motion="reduce")
            chapters.add_init_script('try{sessionStorage.setItem("pg-cinematic-intro-v1","done")}catch{}')
            try:
                chapters.goto(origin + "/", wait_until="domcontentloaded", timeout=25000)
                chapters.get_by_role("heading", name="Diploma thesis").scroll_into_view_if_needed()
                chapters.wait_for_timeout(350)
                chapters.screenshot(path=str(TARGET / "07-scroll-thesis-chapter.png"), full_page=False)
                chapters.goto(origin + "/creative/", wait_until="domcontentloaded", timeout=25000)
                chapters.wait_for_timeout(200)
                chapters.screenshot(path=str(TARGET / "08-creative-page.png"), full_page=True)
            except Exception as exc:
                failures.append(f"cinematic [chapters] interaction exception: {exc}")
            finally:
                chapters.close()

            # Check the same living campus world on desktop while scrolling, then
            # return to the actual hero so the screenshot shows the integrated name,
            # portrait, humanoid, drone and mobile robot together.
            desktop_motion = browser.new_page(viewport={"width": 1440, "height": 900}, reduced_motion="no-preference")
            desktop_motion.add_init_script('try{sessionStorage.setItem("pg-cinematic-intro-v1","done")}catch{}')
            try:
                desktop_motion.goto(origin + "/", wait_until="domcontentloaded", timeout=25000)
                desktop_motion.wait_for_function(
                    "() => { const e=document.querySelector('.pg-campus-render'); return e && e.dataset.droneReady!=='loading' && e.dataset.turtlebotReady!=='loading' && e.dataset.icubReady!=='loading'; }",
                    timeout=25000,
                )
                for model, attribute in (("drone", "data-drone-ready"), ("TurtleBot3", "data-turtlebot-ready"), ("iCub", "data-icub-ready")):
                    if desktop_motion.locator(".pg-campus-render").get_attribute(attribute) != "true":
                        failures.append(f"cinematic [desktop homepage] local {model} model failed to load")
                desktop_motion.wait_for_function(
                    "() => { const e=document.querySelector('.pg-campus-render'); return Boolean(e?.dataset.dronePosition && e?.dataset.turtlebotPosition); }",
                    timeout=10000,
                )
                start_positions = desktop_motion.evaluate("() => { const e=document.querySelector('.pg-campus-render'); return [e.dataset.dronePosition,e.dataset.turtlebotPosition]; }")
                thesis_top = desktop_motion.locator("#thesis-heading").evaluate("el => Math.round(el.getBoundingClientRect().top + window.scrollY)")
                desktop_motion.evaluate("y => window.scrollTo(0,y-80)", thesis_top)
                desktop_motion.wait_for_timeout(1800)
                chapter_positions = desktop_motion.evaluate("() => { const e=document.querySelector('.pg-campus-render'); return [e.dataset.dronePosition,e.dataset.turtlebotPosition]; }")
                if start_positions[0] == chapter_positions[0]:
                    failures.append("cinematic [desktop scroll] drone did not change trajectory with scroll/time")
                if start_positions[1] == chapter_positions[1]:
                    failures.append("cinematic [desktop scroll] TurtleBot did not follow the thesis chapter")
                desktop_motion.screenshot(path=str(TARGET / "12-scroll-driven-homepage-robotics.png"), full_page=False, animations="disabled")
                desktop_motion.evaluate("window.scrollTo(0,0)")
                desktop_motion.wait_for_timeout(400)
                desktop_motion.screenshot(path=str(TARGET / "13-living-homepage-robotics-desktop.png"), full_page=False, animations="disabled")
            except Exception as exc:
                failures.append(f"cinematic [desktop homepage] interaction exception: {exc}")
            finally:
                desktop_motion.close()

            mobile_context = browser.new_context(
                viewport={"width": 390, "height": 844},
                device_scale_factor=1,
                reduced_motion="no-preference",
            )
            mobile_context.add_init_script('try{sessionStorage.setItem("pg-cinematic-intro-v1","done")}catch{}')
            mobile = mobile_context.new_page()
            try:
                mobile.goto(origin + "/", wait_until="domcontentloaded", timeout=25000)
                mobile.wait_for_function(
                    "() => { const e=document.querySelector('.pg-campus-render'); return e && e.dataset.droneReady!=='loading' && e.dataset.turtlebotReady!=='loading' && e.dataset.icubReady!=='loading'; }",
                    timeout=25000,
                )
                for model, attribute in (("drone", "data-drone-ready"), ("TurtleBot3", "data-turtlebot-ready"), ("iCub", "data-icub-ready")):
                    if mobile.locator(".pg-campus-render").get_attribute(attribute) != "true":
                        failures.append(f"cinematic [mobile] local {model} model failed to load")
                mobile.wait_for_function(
                    "() => { const e=document.querySelector('.pg-campus-render'); return Boolean(e?.dataset.dronePosition && e?.dataset.turtlebotPosition); }",
                    timeout=10000,
                )
                if mobile.locator(".pg-campus-render").get_attribute("data-environment-ready") != "true":
                    failures.append("cinematic [mobile] HDRI environment failed to load")
                before = mobile.evaluate("() => { const e=document.querySelector('.pg-campus-render'); return [e.dataset.dronePosition,e.dataset.turtlebotPosition]; }")
                ambient_opacity = mobile.locator(".pg-campus-flight--ambient").evaluate("el => Number.parseFloat(getComputedStyle(el).opacity)")
                if ambient_opacity < 0.28:
                    failures.append(f"cinematic [mobile] homepage robotics scene is too faint: opacity {ambient_opacity}")
                mobile.mouse.move(24, 420)
                mobile.wait_for_timeout(500)
                humanoid_left = mobile.evaluate("() => (document.querySelector('.pg-campus-render')?.dataset.humanoidAttention || '').split(',').map(Number)")
                humanoid_yaw_left = mobile.locator(".pg-campus-render").get_attribute("data-humanoid-yaw")
                pointer_left = mobile.locator(".pg-campus-render").get_attribute("data-pointer-x")
                mobile.mouse.move(366, 420)
                mobile.wait_for_timeout(500)
                humanoid_right = mobile.evaluate("() => (document.querySelector('.pg-campus-render')?.dataset.humanoidAttention || '').split(',').map(Number)")
                humanoid_yaw_right = mobile.locator(".pg-campus-render").get_attribute("data-humanoid-yaw")
                pointer_right = mobile.locator(".pg-campus-render").get_attribute("data-pointer-x")
                head_delta = sum((a-b)**2 for a,b in zip(humanoid_left, humanoid_right)) ** 0.5 if len(humanoid_left) == 4 and len(humanoid_right) == 4 else 0
                body_delta = abs(float(humanoid_yaw_left or 0) - float(humanoid_yaw_right or 0))
                if head_delta < 0.025 and body_delta < 0.025:
                    failures.append(f"cinematic [mobile] humanoid pose did not respond to visitor pointer movement; pointer {pointer_left} → {pointer_right}, head {humanoid_left} → {humanoid_right}, body yaw {humanoid_yaw_left} → {humanoid_yaw_right}")
                thesis_top = mobile.locator("#thesis-heading").evaluate("el => Math.round(el.getBoundingClientRect().top + window.scrollY)")
                mobile.evaluate("y => window.scrollTo(0,y-50)", thesis_top)
                mobile.wait_for_timeout(1800)
                after = mobile.evaluate("() => { const e=document.querySelector('.pg-campus-render'); return [e.dataset.dronePosition,e.dataset.turtlebotPosition]; }")
                if not before[0] or before[0] == after[0]:
                    failures.append("cinematic [mobile] homepage drone did not move after load")
                if not before[1] or before[1] == after[1]:
                    failures.append("cinematic [mobile] homepage TurtleBot did not move after load")
                mobile.screenshot(path=str(TARGET / "09-living-homepage-mobile.png"), full_page=True)
                mobile_fps = mobile.evaluate("""() => new Promise(resolve => {
                  let start = 0, frames = 0;
                  const sample = time => {
                    if (!start) start = time;
                    frames += 1;
                    if (time - start >= 1500) resolve(Math.round((frames - 1) * 1000 / (time - start)));
                    else requestAnimationFrame(sample);
                  };
                  requestAnimationFrame(sample);
                })""")
                performance["homepage_mobile_animation_fps"] = float(mobile_fps)
                if mobile.evaluate("document.documentElement.scrollWidth > window.innerWidth + 3"):
                    failures.append("cinematic [mobile] homepage overflows the viewport")
            except Exception as exc:
                failures.append(f"cinematic [mobile] interaction exception: {exc}")
            finally:
                mobile_context.close()

            reduced = browser.new_page(viewport={"width": 390, "height": 844}, reduced_motion="reduce")
            try:
                reduced.goto(origin + "/", wait_until="domcontentloaded", timeout=25000)
                reduced.locator(".pg-guide-panel").wait_for(state="visible", timeout=8000)
                if reduced.locator(".pg-campus-flight:not(.pg-campus-flight--ambient)").count():
                    failures.append("cinematic [reduced-motion] animated flight started automatically")
                reduced.screenshot(path=str(TARGET / "10-reduced-motion.png"), full_page=False)
            except Exception as exc:
                failures.append(f"cinematic [reduced-motion] interaction exception: {exc}")
            finally:
                reduced.close()

            fallback = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="no-preference")
            fallback.add_init_script("""
                (() => {
                  const original = HTMLCanvasElement.prototype.getContext;
                  HTMLCanvasElement.prototype.getContext = function(type, ...args) {
                    if (type === "webgl" || type === "webgl2" || type === "experimental-webgl") return null;
                    return original.call(this, type, ...args);
                  };
                })();
            """)
            try:
                fallback.goto(origin + "/", wait_until="domcontentloaded", timeout=25000)
                fallback.get_by_role("heading", name="Beyond the Map").wait_for(state="visible", timeout=12000)
                fallback.screenshot(path=str(TARGET / "11-webgl-fallback.png"), full_page=False)
            except Exception as exc:
                failures.append(f"cinematic [WebGL-fallback] interaction exception: {exc}")
            finally:
                fallback.close()

            browser.close()
    finally:
        server.shutdown()
        server.server_close()
    dom_loaded = sorted(int(item["dom_content_loaded_ms"]) for item in summary if item.get("dom_content_loaded_ms"))
    fcp = sorted(int(item["first_contentful_paint_ms"]) for item in summary if item.get("first_contentful_paint_ms"))
    if dom_loaded:
        performance["median_dom_content_loaded_ms"] = float(dom_loaded[len(dom_loaded) // 2])
    if fcp:
        performance["median_first_contentful_paint_ms"] = float(fcp[len(fcp) // 2])
    record = {
        "tested_commit": tested_commit,
        "routes": len(routes),
        "viewport_count": len(SIZES),
        "page_loads": page_count,
        "screenshots": sorted(x.name for x in TARGET.glob("*.png")),
        "failures": failures,
        "checks": summary,
        "performance": performance,
        "scope": "chromium static export smoke; not a Lighthouse audit or external link availability guarantee",
    }
    (TARGET / "audit.json").write_text(json.dumps(record, indent=2), encoding="utf-8")
    (TARGET / "TESTED_COMMIT.txt").write_text(tested_commit + "\n", encoding="utf-8")
    print(json.dumps({key: record[key] for key in ["tested_commit","routes","viewport_count","page_loads","screenshots","performance","failures"]}, indent=2))
    return 1 if failures else 0


if __name__ == "__main__":
    raise SystemExit(main())
