#!/usr/bin/env python3
"""Real Chromium smoke audit of Next.js static export; no fake screenshots.

The script serves out/ through a local HTTP server and checks all sitemap URLs at
320, 390, 768, 1280 and 1440 CSS pixels. It only records the build actually tested.
"""
from __future__ import annotations

import json
import os
import subprocess
import threading
import time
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
    performance: dict[str, object] = {}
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
                    page.add_init_script('try{localStorage.setItem("pg-cinematic-intro-v1","done")}catch{}')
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

            # Exercise the cinematic SLAM controls at desktop and mobile widths.
            # The renderer and simulation must be removed after portfolio handoff.
            for name, width in (("desktop", 1440), ("mobile", 390)):
                page = browser.new_page(viewport={"width": width, "height": 860}, device_scale_factor=1, reduced_motion="no-preference")
                errors: list[str] = []
                page.add_init_script('try{localStorage.setItem("pg-cinematic-intro-v1","done")}catch{}')
                page.on("pageerror", lambda exc: errors.append(str(exc)))
                try:
                    response = page.goto(origin + "/", wait_until="domcontentloaded", timeout=25000)
                    if not response or response.status != 200:
                        failures.append(f"robotics [{name}] homepage did not return HTTP 200")
                    page.get_by_role("button", name="Replay the cinematic experience").click()
                    # Wait for the real control, then click it once. Polling code that
                    # clicks inside wait_for_function can race React's state commit on
                    # mobile and briefly toggle back to autonomous mode.
                    drive = page.get_by_role("button", name="Drive simulation", exact=True)
                    drive.wait_for(state="visible", timeout=22000)
                    drive.click(timeout=2000)
                    page.wait_for_function("() => [...document.querySelectorAll('.pg-intro-bottom button')].some(el => el.textContent.trim() === 'Autonomous demo')", timeout=3000)
                    if not page.get_by_text("SYNTHETIC 2D SLAM", exact=False).is_visible():
                        failures.append(f"robotics [{name}] SLAM diagnostics are not visible")
                    engineering = page.get_by_role("button", name="Engineering details", exact=True)
                    engineering.evaluate("el => el.click()")
                    if page.get_by_role("button", name="Hide engineering details", exact=True).get_attribute("aria-expanded") != "true":
                        failures.append(f"robotics [{name}] engineering detail toggle failed to open")
                    page.screenshot(path=str(TARGET / f"robotics-engineering-{name}.png"), full_page=False, animations="disabled")
                    page.get_by_role("button", name="Hide engineering details", exact=True).evaluate("el => el.click()")
                    page.wait_for_function("() => document.querySelector('.pg-intro-bottom button[aria-expanded]')?.getAttribute('aria-expanded') === 'false'")
                    page.screenshot(path=str(TARGET / f"robotics-slam-{name}.png"), full_page=False, animations="disabled")
                    page.get_by_role("button", name="Continue to portfolio").evaluate("el => el.click()")
                    page.locator(".pg-intro-overlay").wait_for(state="hidden", timeout=5000)
                    page.wait_for_function("() => !document.querySelector('.pg-campus-render')", timeout=5000)
                    if not page.get_by_role("heading", name="Panagiota Grosdouli").is_visible():
                        failures.append(f"cinematic [{name}] portfolio handoff hid the professional identity")
                    if page.locator(".pg-campus-flight, .pg-intro-overlay, .pg-live-map").count():
                        failures.append(f"cinematic [{name}] left the campus world or map behind on the professional homepage")
                    page.locator(".pg-robot-canvas canvas").wait_for(state="visible", timeout=10000)
                    page.mouse.move(20, 430)
                    page.wait_for_timeout(300)
                    eyes_left = page.locator(".pg-robot-canvas").get_attribute("data-eye-gaze")
                    page.mouse.move(width - 20, 430)
                    page.wait_for_timeout(300)
                    eyes_right = page.locator(".pg-robot-canvas").get_attribute("data-eye-gaze")
                    if not eyes_left or eyes_left == eyes_right:
                        failures.append(f"robot [{name}] pupils did not follow the cursor: {eyes_left} -> {eyes_right}")
                    page.screenshot(path=str(TARGET / f"robotics-homepage-{name}.png"), full_page=False, animations="disabled")
                    if errors:
                        failures.append(f"robotics [{name}] JavaScript errors: {errors[:2]}")
                except Exception as exc:
                    failures.append(f"robotics [{name}] interaction exception: {exc}")
                finally:
                    page.close()
            # Verify that replay remounts the full experience and Skip unmounts it.
            controls = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="no-preference")
            controls.add_init_script('try{localStorage.setItem("pg-cinematic-intro-v1","done")}catch{}')
            try:
                controls.goto(origin + "/", wait_until="domcontentloaded", timeout=25000)
                if controls.locator(".pg-campus-render").count():
                    failures.append("cinematic [handoff] renderer remained mounted on the normal first page")
                controls.locator("#world-replay").evaluate("el => el.click()")
                controls.locator(".pg-flight-skip").wait_for(state="visible", timeout=10000)
                controls.locator(".pg-flight-skip").evaluate("el => el.click()")
                controls.wait_for_function("() => !document.querySelector('.pg-campus-render')", timeout=5000)
                controls.locator("#world-replay").evaluate("el => el.click()")
                controls.locator(".pg-flight-skip").wait_for(state="visible", timeout=10000)
                controls.locator(".pg-flight-skip").evaluate("el => el.click()")
                controls.wait_for_function("() => !document.querySelector('.pg-campus-render')", timeout=5000)
            except Exception as exc:
                state = controls.evaluate("""() => {
                  return {flight: Boolean(document.querySelector('.pg-flight-skip')),
                    renderers: document.querySelectorAll('.pg-campus-render').length,
                    stage: document.querySelector('.pg-intro-overlay')?.dataset.stage || 'none'};
                }""")
                failures.append(f"cinematic [skip-replay] interaction exception: {exc}; state: {state}")
            finally:
                controls.close()

            # Capture each connected first-visit scene, the clean profile handoff,
            # and the full introduction in real Chromium.
            video_dir = TARGET / "recording"
            video_dir.mkdir(parents=True, exist_ok=True)
            cinematic_context = browser.new_context(
                viewport={"width": 1440, "height": 900},
                device_scale_factor=1,
                reduced_motion="no-preference",
                record_video_dir=str(video_dir),
                record_video_size={"width": 1280, "height": 720},
            )
            cinematic_context.add_init_script('try{localStorage.removeItem("pg-cinematic-intro-v1")}catch{}')
            cinematic = cinematic_context.new_page()
            cinematic_errors: list[str] = []
            cinematic_asset_responses: list[tuple[str, int, str]] = []
            cinematic_request_failures: list[str] = []
            cinematic.on("pageerror", lambda exc: cinematic_errors.append(str(exc)))
            cinematic.on("requestfailed", lambda request: cinematic_request_failures.append(f"{request.url}: {request.failure}"))
            cinematic.on("response", lambda response: cinematic_asset_responses.append((response.url, response.status, response.headers.get("content-type", ""))) if "/models/" in response.url or response.url.endswith("university_workshop_1k.hdr") else None)
            video = cinematic.video
            recording_started = time.monotonic()
            scene_times: dict[str, float] = {}
            observed: dict[str, dict[str, object]] = {}
            try:
                response = cinematic.goto(origin + "/", wait_until="domcontentloaded", timeout=25000)
                if not response or response.status != 200:
                    failures.append("cinematic [desktop] homepage did not return HTTP 200")
                cinematic.locator(".pg-flight-loading").wait_for(state="visible", timeout=6000)
                cinematic.locator(".pg-flight-skip").wait_for(state="visible", timeout=12000)
                cinematic.wait_for_function("() => document.querySelector('.pg-campus-render')?.dataset.timelineStart", timeout=20000)
                render_host = cinematic.locator(".pg-campus-render")
                takeoff_position = ""
                handoff = False
                deadline = time.monotonic() + 30
                while time.monotonic() < deadline:
                    state = cinematic.evaluate("""() => {
                      const host=document.querySelector('.pg-campus-render');
                      const overlay=document.querySelector('.pg-intro-overlay');
                      return {host:Boolean(host), started:Number(host?.dataset.timelineStart||0), rendererStarted:Number(host?.dataset.rendererStartedAt||0), droneLoaded:Number(host?.dataset.droneLoadedAt||0), scene:host?.dataset.storyScene||'',
                        subject:host?.dataset.cameraSubject||'', progress:Number(host?.dataset.flightProgress||0), drone:host?.dataset.droneReady||'',
                        droneMeshes:Number(host?.dataset.droneMeshCount||0), dronePosition:host?.dataset.dronePosition||'',
                        environment:host?.dataset.environmentReady||'', title:document.querySelector('.pg-campus-caption strong')?.textContent||'',
                        introCaption:document.querySelector('.pg-campus-caption p')?.textContent||'',
                        samples:Number(host?.dataset.pointCloudSamples||0), architectureHits:Number(host?.dataset.architectureHits||0),
                        turtlebot:host?.dataset.turtlebotReady||'', turtlebotVisible:host?.dataset.turtlebotVisible==='true',
                        turtlebotMeshes:Number(host?.dataset.turtlebotMeshCount||0), turtlebotLoaded:Number(host?.dataset.turtlebotLoadedAt||0), slamPose:host?.dataset.slamPose||'',
                        turtlebotInFrame:host?.dataset.turtlebotInFrame==='true', turtlebotScreenArea:Number(host?.dataset.turtlebotScreenArea||0),
                        turtlebotScreenHeight:Number(host?.dataset.turtlebotScreenHeight||0),
                        humanoid:host?.dataset.icubReady||'', humanoidVisible:host?.dataset.humanoidVisible==='true',
                        humanoidGreeting:host?.dataset.humanoidGreeting==='true', humanoidMeshes:Number(host?.dataset.icubMeshCount||0), humanoidLoaded:Number(host?.dataset.icubLoadedAt||0),
                        humanoidInFrame:host?.dataset.humanoidInFrame==='true', humanoidScreenArea:Number(host?.dataset.humanoidScreenArea||0),
                        humanoidScreenHeight:Number(host?.dataset.humanoidScreenHeight||0),
                        stage:Number(host?.dataset.storyStage||0), scans:Number(overlay?.dataset.scans||0),
                        cells:Number(overlay?.dataset.observedCells||0), welcome:document.querySelector('.pg-narration-caption')?.textContent||'',
                        intro:Boolean(overlay), profile:document.querySelector('.pg-profile-portrait img')?.complete||false,
                        done:localStorage.getItem('pg-cinematic-intro-v1')==='done'};
                    }""")
                    now = time.monotonic()
                    scene = state["scene"]
                    if scene == "takeoff" and state["drone"] == "true" and "takeoff" not in observed:
                        observed["takeoff"] = state
                        scene_times["takeoff"] = now
                        takeoff_position = str(state["dronePosition"])
                    elif scene == "perception" and state["samples"] > 0 and state["architectureHits"] > 0 and "perception" not in observed:
                        observed["perception"] = state
                        scene_times["perception"] = now
                    elif scene == "slam" and state["subject"] == "turtlebot3" and state["turtlebotVisible"] and state["slamPose"] and state["stage"] in (1, 2) and "slam" not in observed:
                        observed["slam"] = state
                        scene_times["slam"] = now
                    elif scene == "humanoid" and state["subject"] == "humanoid" and state["humanoidVisible"] and state["humanoidGreeting"] and "humanoid" not in observed:
                        observed["humanoid"] = state
                        scene_times["humanoid"] = now
                    if not state["host"] and state["done"] and not state["intro"]:
                        handoff = True
                        break
                    cinematic.wait_for_timeout(100)
                if observed.get("takeoff", {}).get("droneMeshes", 0) < 1:
                    failures.append("cinematic [scene 1] licensed drone model has no rendered mesh")
                if "Where it all began." not in str(observed.get("takeoff", {}).get("introCaption", "")):
                    failures.append("cinematic [scene 1] university-inspired introduction caption is missing")
                if observed.get("takeoff", {}).get("environment") != "true":
                    failures.append(f"cinematic [scene 1] licensed HDRI environment failed to load; asset responses: {cinematic_asset_responses}")
                if observed.get("perception", {}).get("subject") != "drone":
                    failures.append("cinematic [scene 2] drone camera phase was not observed")
                if observed.get("perception", {}).get("title") != "PERCEIVE":
                    failures.append("cinematic [scene 2] PERCEIVE title was not visible")
                if observed.get("perception", {}).get("samples", 0) <= 0 or observed.get("perception", {}).get("architectureHits", 0) <= 0:
                    failures.append("cinematic [scene 2] point cloud did not receive computed architectural ray hits")
                if observed.get("perception", {}).get("dronePosition") == takeoff_position:
                    failures.append("cinematic [scene 2] drone did not move from its takeoff position")
                if observed.get("slam", {}).get("turtlebotMeshes", 0) < 1:
                    failures.append("cinematic [scene 3] TurtleBot3 has no rendered mesh in the SLAM view")
                if not observed.get("slam", {}).get("turtlebotInFrame") or observed.get("slam", {}).get("turtlebotScreenArea", 0) < 0.003 or observed.get("slam", {}).get("turtlebotScreenHeight", 0) < 0.06:
                    failures.append(f"cinematic [scene 3] TurtleBot3 is not clearly framed on screen: {observed.get('slam', {})}")
                if not observed.get("slam", {}).get("slamPose"):
                    failures.append("cinematic [scene 3] mobile robot received no estimated SLAM pose")
                if observed.get("slam", {}).get("scans", 0) <= 0 or observed.get("slam", {}).get("cells", 0) <= 0:
                    failures.append("cinematic [scene 3] LiDAR observations did not construct an occupancy map")
                if observed.get("humanoid", {}).get("humanoidMeshes", 0) < 1:
                    failures.append("cinematic [scene 4] articulated iCub has no rendered mesh in the greeting view")
                if not observed.get("humanoid", {}).get("humanoidInFrame") or observed.get("humanoid", {}).get("humanoidScreenArea", 0) < 0.015 or observed.get("humanoid", {}).get("humanoidScreenHeight", 0) < 0.22:
                    failures.append(f"cinematic [scene 4] iCub is not clearly framed on screen: {observed.get('humanoid', {})}")
                if not observed.get("humanoid", {}).get("humanoidGreeting"):
                    failures.append("cinematic [scene 4] iCub greeting animation did not start")
                if "Meet Panagiota Grosdouli" not in str(observed.get("humanoid", {}).get("welcome", "")):
                    failures.append("cinematic [scene 4] welcome narration caption was missing")
                if len(scene_times) == 4:
                    # Extract these frames from the recorded Chromium video after it
                    # closes, so screenshot work cannot stall the live scene clock.
                    performance["verified_cinematic_scenes"] = 4
                    performance["scene_states"] = observed
                    performance["scene_recording_seconds"] = {label: round(value - recording_started, 2) for label, value in scene_times.items()}
                    performance["asset_timings_ms"] = {
                        "renderer_mount_to_drone_loaded": round(observed["takeoff"]["droneLoaded"] - observed["takeoff"]["rendererStarted"], 1),
                        "drone_loaded_to_timeline_start": round(observed["takeoff"]["started"] - observed["takeoff"]["droneLoaded"], 1),
                        "turtlebot_loaded_at": observed.get("slam", {}).get("turtlebotLoaded", 0),
                        "icub_loaded_at": observed.get("humanoid", {}).get("humanoidLoaded", 0),
                    }
                else:
                    failures.append(f"cinematic [sequence] observed {len(scene_times)}/4 live scene states: {list(scene_times)}")
                if not handoff:
                    failures.append("cinematic [handoff] renderer did not unmount and reveal the professional homepage")
                if handoff:
                    # The story host is removed at handoff; calculate duration from
                    # the observed scene start and the recorder's monotonic clock.
                    elapsed = time.monotonic() - recording_started
                    performance["first_visit_intro_seconds"] = float(elapsed)
                    if not 12 <= elapsed <= 22:
                        failures.append(f"cinematic [duration] first-visit experience lasted {elapsed:.1f}s (expected 12–22s)")
                if not cinematic.get_by_role("heading", name="Panagiota Grosdouli").is_visible():
                    failures.append("cinematic [handoff] professional name was not visible after the experience")
                if not cinematic.locator(".pg-profile-portrait img").is_visible() or not cinematic.locator(".pg-robot-canvas canvas").is_visible():
                    failures.append("cinematic [handoff] authentic portrait or persistent robot was missing")
                if cinematic.locator(".pg-campus-flight, .pg-live-map, .pg-intro-overlay").count():
                    failures.append("cinematic [handoff] campus, SLAM map or cinematic overlay remained on the portfolio")
                cinematic.screenshot(path=str(TARGET / "05-professional-homepage.png"), full_page=False, animations="disabled", timeout=5000)
                if cinematic_errors:
                    failures.append(f"cinematic [desktop] JavaScript errors: {cinematic_errors[:3]}")
            except Exception as exc:
                state = cinematic.evaluate("""() => {
                  const host = document.querySelector('.pg-campus-render');
                  return {flight: Boolean(document.querySelector('.pg-flight-skip')),
                    intro: Boolean(document.querySelector('.pg-intro-overlay')),
                    drone: host?.dataset.droneReady || 'missing', humanoid: host?.dataset.icubReady || 'missing',
                    scene: host?.dataset.storyScene || 'none', stage: host?.dataset.storyStage || 'none',
                    environment: host?.dataset.environmentReady || 'missing', storage: localStorage.getItem('pg-cinematic-intro-v1')};
                }""")
                failures.append(f"cinematic [desktop] interaction exception: {exc}; state: {state}; assets: {cinematic_asset_responses}; failed requests: {cinematic_request_failures[:12]}; errors: {cinematic_errors[:2]}")
            finally:
                cinematic.close()
                if video:
                    try:
                        video.save_as(str(TARGET / "intro-sequence.webm"))
                        if scene_times:
                            for label, observed_at in scene_times.items():
                                timestamp = max(0.1, observed_at - recording_started + 0.8)
                                subprocess.run([
                                    "ffmpeg", "-loglevel", "error", "-ss", f"{timestamp:.3f}",
                                    "-i", str(TARGET / "intro-sequence.webm"), "-frames:v", "1", "-update", "1",
                                    str(TARGET / f"cinematic-{label}.png"), "-y",
                                ], check=True, timeout=20)
                    except Exception as exc:
                        failures.append(f"cinematic [video] recording/frame extraction failed: {exc}")
                cinematic_context.close()

            chapters = browser.new_page(viewport={"width": 1440, "height": 900}, reduced_motion="reduce")
            chapters.add_init_script('try{localStorage.setItem("pg-cinematic-intro-v1","done")}catch{}')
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

            # The normal homepage keeps its original portfolio content and one
            # cursor-aware companion. The cinematic renderer must not persist.
            for name, width in (("desktop", 1440), ("mobile", 390)):
                page = browser.new_page(viewport={"width": width, "height": 860}, reduced_motion="no-preference")
                page.add_init_script('try{localStorage.setItem("pg-cinematic-intro-v1","done")}catch{}')
                page_errors: list[str] = []
                page.on("pageerror", lambda exc: page_errors.append(str(exc)))
                try:
                    page.goto(origin + "/", wait_until="domcontentloaded", timeout=25000)
                    page.get_by_role("heading", name="Panagiota Grosdouli").wait_for(state="visible")
                    page.wait_for_function("() => !document.querySelector('.pg-campus-render')", timeout=5000)
                    page.locator(".pg-robot-canvas canvas").wait_for(state="visible", timeout=10000)
                    page.locator(".pg-profile-portrait img").wait_for(state="visible")
                    if page.locator(".pg-campus-flight, .pg-campus-render, .pg-live-map, .pg-intro-overlay").count():
                        failures.append(f"portfolio [{name}] cinematic world persisted on the homepage")
                    if not page.get_by_text("Electrical & Computer Engineer", exact=True).is_visible():
                        failures.append(f"portfolio [{name}] professional title is missing")
                    if page.locator(".pg-robot-slot").evaluate("el => el.getBoundingClientRect().width") < 90:
                        failures.append(f"portfolio [{name}] interactive robot area is too small")
                    page.mouse.move(5, 430)
                    page.wait_for_timeout(350)
                    gaze_left = page.locator(".pg-robot-canvas").get_attribute("data-eye-gaze")
                    page.mouse.move(width - 5, 430)
                    page.wait_for_timeout(350)
                    gaze_right = page.locator(".pg-robot-canvas").get_attribute("data-eye-gaze")
                    if not gaze_left or gaze_left == gaze_right:
                        failures.append(f"portfolio [{name}] robot pupils did not independently follow cursor: {gaze_left} -> {gaze_right}")
                    page.screenshot(path=str(TARGET / f"portfolio-home-{name}.png"), full_page=False, animations="disabled")
                    if page_errors:
                        failures.append(f"portfolio [{name}] JavaScript errors: {page_errors[:2]}")
                except Exception as exc:
                    failures.append(f"portfolio [{name}] interaction exception: {exc}")
                finally:
                    page.close()

            # A reduced-motion visitor sees an accessible text summary rather than
            # being forced through moving 3D scenes. Replay can open the same summary.
            reduced = browser.new_page(viewport={"width": 390, "height": 844}, reduced_motion="reduce")
            try:
                reduced.goto(origin + "/", wait_until="domcontentloaded", timeout=25000)
                reduced.get_by_role("dialog", name="A journey through robotics").wait_for(state="visible", timeout=8000)
                if reduced.locator(".pg-campus-render, .pg-campus-flight").count():
                    failures.append("cinematic [reduced-motion] 3D renderer started despite reduced-motion preference")
                reduced.screenshot(path=str(TARGET / "06-reduced-motion-introduction.png"), full_page=False)
                reduced.get_by_role("button", name="Continue to portfolio").click()
                reduced.get_by_role("dialog", name="A journey through robotics").wait_for(state="hidden")
                reduced.locator("#world-replay").click()
                reduced.get_by_role("dialog", name="A journey through robotics").wait_for(state="visible")
            except Exception as exc:
                failures.append(f"cinematic [reduced-motion] interaction exception: {exc}")
            finally:
                reduced.close()

            # When WebGL is denied, the 2D computational SLAM story remains usable
            # and the persistent homepage companion exposes a text fallback.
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
            fallback.add_init_script('try{localStorage.setItem("pg-cinematic-intro-v1","done")}catch{}')
            try:
                fallback.goto(origin + "/", wait_until="domcontentloaded", timeout=25000)
                fallback.get_by_text("Interactive 3D is unavailable in this browser.").wait_for(state="visible", timeout=8000)
                fallback.locator("#world-replay").click()
                fallback.get_by_role("heading", name="Understanding the world").wait_for(state="visible", timeout=12000)
                fallback.screenshot(path=str(TARGET / "07-webgl-fallback.png"), full_page=False)
                fallback.get_by_role("button", name="Continue to portfolio").click()
                fallback.wait_for_function("() => !document.querySelector('.pg-campus-render')", timeout=5000)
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
