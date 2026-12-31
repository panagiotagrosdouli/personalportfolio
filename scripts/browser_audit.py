#!/usr/bin/env python3
"""Real Chromium smoke audit of Next.js static export; no fake screenshots.

The script serves out/ through a local HTTP server and checks all sitemap URLs at
320, 390, 768, 1280 and 1440 CSS pixels. It only records the build actually tested.
"""
from __future__ import annotations

import math
import hashlib
import struct

import json
import os
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse, unquote
import xml.etree.ElementTree as ET

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "out"
TARGET = ROOT / "docs" / "screenshots"
SIZES = {"small-mobile": 320, "mobile": 390, "tablet": 768, "laptop": 1280, "desktop": 1440}
# Independent acceptance snapshot of owner-selected 748b5ad (2026-12-10).
# Do not generate this from the runtime data; change only against confirmed copy.
EXPECTED_FLIGHT_NARRATIVE = [
  {
    "label": "01 / THE BEGINNING",
    "title": "Every journey begins somewhere.",
    "text": "Mine began at Democritus University of Thrace (DUTH), where I studied Electrical and Computer Engineering at the Kimmeria campus in Xanthi, Greece."
  },
  {
    "label": "02 / DISCOVERY",
    "title": "Learning to understand the world.",
    "text": "During my studies, I discovered how mathematics, software and artificial intelligence can help machines perceive and interpret their surroundings."
  },
  {
    "label": "03 / FROM THEORY TO PRACTICE",
    "title": "Taking engineering into industry.",
    "text": "In 2025, my robotics and computer vision internship at OZZIE Robotics brought academic knowledge into an industrial setting."
  },
  {
    "label": "04 / A NEW CHAPTER",
    "title": "From university to engineering.",
    "text": "In 2026, I completed my five-year Integrated MEng and diploma thesis on vulnerable road-user trajectory prediction."
  },
  {
    "label": "05 / PERCEPTION INTO ACTION",
    "title": "The curiosity continues.",
    "text": "The aerial survey returns to its launch point and lands. A ground robot then begins local mapping with its own LiDAR and odometry."
  }
]
CAPTURE = {
    "/": "home",
    "/projects/": "projects",
    "/research/": "research",
    "/research/lab/": "trajectory-lab",
    "/about/": "about",
    "/cv/": "cv",
    "/contact/": "contact",
    "/projects/diploma-thesis/": "diploma-thesis",
    "/projects/duth-campus-simulation/": "duth-campus-simulation",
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


def assert_scene_clear(page, stage: str, failures: list[str]) -> None:
    host = page.locator(".pg-campus-render")
    drone = host.get_attribute("data-drone-collision")
    camera = host.get_attribute("data-camera-collision")
    frames = host.get_attribute("data-collision-frames")
    if drone is None or camera is None or frames is None:
        failures.append(f"cinematic [{stage}] collision telemetry is missing")
        return
    if drone != "none":
        failures.append(f"cinematic [{stage}] drone intersects {drone}")
    if camera != "none":
        failures.append(f"cinematic [{stage}] camera intersects {camera}")
    if int(frames) != 0:
        failures.append(f"cinematic [{stage}] observed {frames} collision frames")


def dismiss_initial_intro(page) -> None:
    """Dismiss the first-visit experience before checking professional content."""
    page.wait_for_function("() => document.documentElement.dataset.cinematicIntroReady === 'true'", timeout=10000)
    if page.locator("html[data-cinematic-auto-started=true]").count():
        page.locator(".pg-campus-flight .pg-flight-skip:visible, .pg-experience-loading .pg-loading-skip:visible, .pg-intro-top .pg-experience-exit:visible, [data-preview-dismiss=true]:visible").first.click(timeout=25000)
    elif page.get_by_role("dialog", name="A journey through robotics").is_visible():
        page.get_by_role("button", name="Continue to portfolio").click()
    elif page.locator(".pg-campus-flight .pg-flight-skip, .pg-experience-loading .pg-loading-skip").count():
        page.locator(".pg-campus-flight .pg-flight-skip, .pg-experience-loading .pg-loading-skip").last.click(timeout=15000)
    elif page.locator(".pg-intro-overlay").count():
        page.get_by_role("button", name="Continue to portfolio").click()
    page.get_by_role("heading", name="Panagiota Grosdouli", exact=True).wait_for(state="visible", timeout=10000)
    page.wait_for_function("() => !document.querySelector('.pg-experience-loading,.pg-campus-render,.pg-intro-overlay,.pg-reduced-summary')", timeout=10000)


def wait_for_automatic_preview(page) -> str:
    """The first-visit preview is deliberately interruptible on slow hardware.

    Do not hold a locator to a canvas that the load guard is allowed to remove.
    A full rendering test is performed separately via the explicit launch.
    """
    state = page.wait_for_function("""() => {
      const host = document.querySelector('.pg-campus-flight .pg-campus-render');
      const outcome = document.documentElement.dataset.previewBudgetOutcome;
      if (host?.dataset.simulationTimeScale === '1.5' && host.dataset.frameMs !== undefined
          && host.querySelector('canvas')?.isConnected) return 'rendered';
      if (document.querySelector('.pg-reduced-summary') &&
          ['partial-time-budget', 'partial-slow-renderer'].includes(outcome) &&
          !document.querySelector('.pg-campus-render,.pg-campus-flight,.pg-intro-overlay'))
        return outcome;
      return false;
    }""", timeout=75000).json_value()
    return state


def read_campus_clarity(page) -> dict:
    """Snapshot canvas and its live ancestors in one browser execution."""
    return page.wait_for_function("""() => {
      const host = document.querySelector('.pg-campus-flight .pg-campus-render');
      const canvas = host?.querySelector('canvas');
      if (!canvas?.isConnected || host.dataset.frameMs === undefined ||
          host.dataset.simulationTimeScale !== '1.5') return false;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return false;
      const layers = [];
      for (let el = canvas; el; el = el.parentElement) {
        const s = getComputedStyle(el);
        layers.push({filter:s.filter,backdropFilter:s.backdropFilter});
      }
      const gl=canvas.getContext('webgl2');
      return {width:canvas.width,height:canvas.height,cssWidth:rect.width,
        cssHeight:rect.height,ratio:Number(host.dataset.rasterRatio),dpr:devicePixelRatio,
        drawingBufferWidth:gl?.drawingBufferWidth??null,drawingBufferHeight:gl?.drawingBufferHeight??null,
        sampling:host.dataset.displaySampling,limitWidth:Number(host.dataset.rasterLimitWidth),limitHeight:Number(host.dataset.rasterLimitHeight),
        clarity:host.dataset.campusClarity,effects:host.dataset.cinematicEffects,layers};
    }""", timeout=30000).json_value()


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
                    print(f"[route] {route} {name} ({width}px)", flush=True)
                    page = browser.new_page(viewport={"width": width, "height": 860}, device_scale_factor=1, reduced_motion="reduce")
                    # The route matrix measures page controls, not the first-visit
                    # onboarding overlay. Dedicated tests below cover that flow.
                    errors: list[str] = []
                    page.on("pageerror", lambda exc: errors.append(str(exc)))
                    response = None
                    try:
                        response = page.goto(origin + route, wait_until="domcontentloaded", timeout=25000)
                        if route == "/":
                            dismiss_initial_intro(page)
                        page.wait_for_timeout(170)
                        if route == "/":
                            portrait = page.locator(".pg-profile-portrait img")
                            portrait.evaluate("img => img.decode()")
                            portrait_timing = page.evaluate("""() => {
                              const img=document.querySelector('.pg-profile-portrait img');
                              const source=img.closest('picture').querySelector('source');
                              const hint=document.querySelector('link[rel=preload][as=image][imagesrcset]');
                              const entries=performance.getEntriesByType('resource').filter(e=>/\\/profile-\\d+\\.webp(?:$|\\?)/.test(e.name));
                              return {src:img.currentSrc,srcset:source.srcset,sizes:source.sizes,
                                preload:hint?.getAttribute('imagesrcset')===source.getAttribute('srcset')&&hint?.getAttribute('imagesizes')===source.getAttribute('sizes'),
                                resources:entries.map(e=>({url:e.name,startMs:e.startTime,endMs:e.responseEnd,transferBytes:e.transferSize,initiator:e.initiatorType}))};
                            }""")
                            if not portrait_timing["preload"]:
                                failures.append(f"portrait [{width}]: missing matching responsive preload")
                            if not portrait_timing["resources"] or any(e["url"] != portrait_timing["src"] for e in portrait_timing["resources"]):
                                failures.append(f"portrait [{width}]: duplicate or missing responsive resource {portrait_timing}")
                            performance[f"portrait_resource_{width}"]=portrait_timing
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
                        if route == "/research/":
                            if page.locator("#main-content canvas, #main-content input, #main-content table, #robotics-lab, .pg-lab-grid").count():
                                failures.append(f"{route} [{width}] unexpected interactive Research content is rendered")
                            notes = page.locator("section[aria-labelledby=robotics-notes] details")
                            if notes.count()!=1 or notes.evaluate("el => el.open"):
                                failures.append(f"{route} [{width}] approved Research notes missing or not collapsed")
                            if not page.get_by_role("link", name="View diploma thesis", exact=False).is_visible():
                                failures.append(f"{route} [{width}] missing diploma thesis link")
                            if page.locator("#main-content a[href*='/research/lab']").count():
                                failures.append(f"{route} [{width}] removed trajectory lab link remains")
                        if route == "/projects/" and page.locator("#vision-title").count():
                            failures.append(f"{route} [{width}] removed Computer Vision Playground is still rendered")
                        scroll_width = page.evaluate("document.documentElement.scrollWidth")
                        viewport_width = page.evaluate("window.innerWidth")
                        broken_images = page.locator("img").evaluate_all(
                            "(els) => els.filter(img => img.complete && img.naturalWidth === 0).map(img => img.currentSrc || img.src)"
                        )
                        # Check the emitted static files, not merely the content registry.
                        for href in page.locator("a[href]").evaluate_all("(links) => links.map(a => a.href)"):
                            parsed = urlparse(href)
                            if parsed.netloc != urlparse(origin).netloc or not parsed.path.startswith("/personalportfolio/"):
                                continue
                            relative = unquote(parsed.path[len("/personalportfolio/"):])
                            candidate = OUT / relative
                            if not (candidate.is_file() or (candidate / "index.html").is_file() or candidate.with_suffix(".html").is_file()):
                                failures.append(f"{route} [{width}] missing internal target: {parsed.path}")
                        if status != 200: failures.append(f"{route} [{width}] HTTP {status}")
                        if h1 != 1: failures.append(f"{route} [{width}] expected one h1, got {h1}")
                        if not title: failures.append(f"{route} [{width}] missing document title")
                        if scroll_width > viewport_width + 3: failures.append(f"{route} [{width}] horizontal overflow: {scroll_width} > {viewport_width}")
                        if broken_images: failures.append(f"{route} [{width}] image load failures: {broken_images[:3]}")
                        if errors: failures.append(f"{route} [{width}] JavaScript errors: {errors[:2]}")
                        if name in ("mobile", "desktop"):
                            slug = route.strip("/").replace("/", "-") or "home"
                            page.screenshot(path=str(TARGET / f"visual-{slug}-{name}-initial.png"), full_page=True, animations="disabled")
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
                        if name in ("mobile", "desktop"):
                            slug = route.strip("/").replace("/", "-") or "home"
                            page.screenshot(path=str(TARGET / f"visual-{slug}-{name}-alternate.png"), full_page=True, animations="disabled")
                        search = page.get_by_role("button", name="Search portfolio")
                        search.click()
                        dialog = page.get_by_role("dialog")
                        dialog.wait_for(state="visible")
                        dialog.get_by_role("textbox", name="Find a page").fill("thesis")
                        if not dialog.get_by_role("link", name="Diploma thesis").is_visible():
                            failures.append(f"{route} [{width}] portfolio search failed")
                        page.keyboard.press("Escape")
                        dialog.wait_for(state="hidden")
                        if page.get_by_role("button", name="Ask my portfolio", exact=True).count():
                            failures.append("Unnecessary assistant still visible")
                        page.keyboard.press("Control+k")
                        dialog.wait_for(state="visible")
                        page.keyboard.press("Escape")
                        dialog.wait_for(state="hidden")
                        if route == "/":
                            if not page.locator("#world-story").is_visible() or page.locator(".pg-story-advanced").evaluate("el => el.open"):
                                failures.append(f"home [{width}]: story launch or collapsed technical modes missing")
                            headings = ["My journey", "Diploma thesis", "Explore my journey in 3D"]
                            for heading in headings:
                                if not page.get_by_role("heading", name=heading, exact=True).is_visible():
                                    failures.append(f"home [{width}]: missing compact section {heading}")
                            milestones = page.get_by_role("list", name="Career milestones")
                            if milestones.get_by_role("listitem").count() != 2 or not milestones.is_visible():
                                failures.append(f"home [{width}]: expected two visible career milestones")
                            if page.locator("[data-personal-chapter]").count() or page.locator(".pg-footer-invitation").count():
                                failures.append(f"home [{width}]: long narrative or footer slogan returned")
                            if page.locator("#world-story").count() != 1:
                                failures.append(f"home [{width}]: expected one primary 3D launch")
                            page.keyboard.press("Tab")
                            if not page.evaluate("Boolean(document.activeElement && (document.activeElement.matches('a,button,input')))"):
                                failures.append(f"{route} [{width}] first keyboard focus is not interactive")
                        summary.append({"route": route, "viewport": width, "http": status, "h1": h1, "overflow_px": max(scroll_width-viewport_width,0), "page_errors": len(errors), "broken_images": len(broken_images), **navigation_metrics})
                        page_count += 1
                    except Exception as exc:
                        failures.append(f"{route} [{width}] browser exception: {exc}")
                    finally:
                        page.close()
            # The visitor-first launch must use the live flight, not a decorative mock.
            page = browser.new_page(viewport={"width": 1280, "height": 860}, device_scale_factor=1)
            errors = []
            page.on("pageerror", lambda exc: errors.append(str(exc)))
            try:
                page.goto(origin + "/?view=portfolio", wait_until="domcontentloaded", timeout=25000)
                page.locator("#world-story").click(timeout=20000)
                flight = page.locator('.pg-campus-flight[data-story-view="true"]')
                flight.wait_for(state="visible", timeout=30000)
                page.wait_for_function("() => document.querySelector('.pg-campus-flight .pg-campus-render')?.dataset.firstFrameReady === 'true'", timeout=45000)
                flight.get_by_role("button", name="Technical view", exact=True).wait_for(state="visible", timeout=30000)
                sensor = page.get_by_role("complementary", name="Live simulated aerial sensors", include_hidden=True)
                if flight.locator(".pg-story-act-rail [aria-current=step]").inner_text().strip().split()[-1] != "Perceive":
                    failures.append("story experience: aerial chapter indicator incorrect")
                if sensor.is_visible() or not flight.locator(".pg-campus-caption > p").is_visible():
                    failures.append("story experience: personal captions or quiet sensor presentation incorrect")
                page.screenshot(path=str(TARGET / "blue-story-flight.png"))
                flight.get_by_role("button", name="Technical view", exact=True).click()
                sensor.wait_for(state="visible", timeout=10000)
                page.locator(".pg-campus-flight .pg-flight-skip").click()
                page.locator(".pg-campus-flight").wait_for(state="hidden", timeout=10000)
                if errors:
                    failures.append(f"story experience: {errors}")
            except Exception as exc:
                failures.append(f"story experience: {exc}")
            finally:
                page.close()
            # Exercise the actual opt-in campus lab rather than a static mockup.
            # Use explicit ground-only mode so this is a bounded integration
            # smoke check, not an assertion of full cooperative completion.
            for width in (390, 1280):
                page = browser.new_page(viewport={"width": width, "height": 860}, device_scale_factor=1, reduced_motion="reduce", accept_downloads=True)
                errors: list[str] = []
                page.on("pageerror", lambda exc: errors.append(str(exc)))
                try:
                    page.goto(origin + "/", wait_until="domcontentloaded", timeout=25000)
                    if not page.locator(".pg-story-advanced").evaluate("el => el.open"):
                        page.locator(".pg-story-advanced > summary").click()
                    page.locator("#world-campus-scale").click()
                    dialog = page.get_by_role("dialog", name="Campus-scale robotics laboratory")
                    lab = dialog.locator("[data-campus-lab]")
                    page.wait_for_function("document.querySelector('[data-campus-lab]')?.dataset.campusStage === 'uav'", timeout=45000)
                    dialog.get_by_label("Campus mission mode").select_option("ground")
                    dialog.get_by_label("Simulation speed").select_option("1")
                    dialog.get_by_role("button", name="Run mission").click()
                    page.wait_for_function("Number(document.querySelector('[data-campus-lab]')?.dataset.campusMapRevision || 0) >= 3", timeout=45000)
                    dialog.get_by_role("button", name="Pause").click()
                    page.wait_for_timeout(500)
                    stopped = float(lab.get_attribute("data-campus-seconds") or 0)
                    page.wait_for_timeout(500)
                    if float(lab.get_attribute("data-campus-seconds") or 0) != stopped:
                        failures.append(f"campus lab [{width}]: simulation advanced while paused")
                    if not dialog.locator("[aria-label='3D campus geometry and robot motion'] canvas").count():
                        failures.append(f"campus lab [{width}]: WebGL plant view unavailable")
                    dialog.screenshot(path=str(TARGET / f"campus-exterior-{width}.png"))
                    with page.expect_download() as downloaded:
                        dialog.get_by_role("button", name="Export evidence JSON").click()
                    data = json.loads(Path(downloaded.value.path()).read_text())
                    if data.get("schema") != "pg-campus-exterior/1" or data.get("mode") != "ground" or data.get("groundScans", 0) < 3 or data.get("groundFreeCells", 0) <= 0 or data.get("aerialVerified"):
                        failures.append(f"campus lab [{width}]: missing/invalid ground-only observation evidence")
                    (TARGET / f"campus-exterior-{width}.json").write_text(json.dumps(data, indent=2))
                    dialog.get_by_role("button", name="Restart").click()
                    if lab.get_attribute("data-campus-map-revision") != "0":
                        failures.append(f"campus lab [{width}]: restart retained prior map")
                    page.keyboard.press("Escape")
                    dialog.wait_for(state="hidden")
                    if page.evaluate("document.activeElement?.id") != "world-campus-scale":
                        failures.append(f"campus lab [{width}]: focus not restored")
                    if errors:
                        failures.append(f"campus lab [{width}]: JavaScript errors {errors[:2]}")
                except Exception as exc:
                    failures.append(f"campus lab [{width}]: browser exception {exc}")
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
                page.on("pageerror", lambda exc: errors.append(str(exc)))
                try:
                    response = page.goto(origin + "/?view=portfolio", wait_until="domcontentloaded", timeout=25000)
                    dismiss_initial_intro(page)
                    page.wait_for_function("() => document.documentElement.dataset.cinematicIntroReady === 'true'", timeout=10000)
                    if not response or response.status != 200:
                        failures.append(f"robotics [{name}] homepage did not return HTTP 200")
                    if page.get_by_role("button",name="Open SLAM simulator",exact=False).count():
                        failures.append("standalone SLAM launch still visible in profile")
                    # Internal diagnostic harness only; the public entry is the complete intro.
                    page.evaluate("window.dispatchEvent(new Event('pg-open-slam'))")
                    page.get_by_role("heading", name="Mapping the unseen").wait_for(state="visible")
                    page.wait_for_function("() => document.querySelector('.pg-campus-render')?.dataset.cameraSubject === 'turtlebot3'", timeout=30000)
                    for mode in ("Top", "Front", "Left", "Right", "Rear", "Follow", "Orbit"):
                        print(f"[robotics {name}] camera {mode}", flush=True)
                        camera_button = page.get_by_role("button", name=mode, exact=True)
                        camera_button.click(timeout=30000, no_wait_after=True)
                        page.wait_for_function("(mode) => document.querySelector('.pg-campus-render')?.dataset.slamCamera === mode", arg=mode.lower(), timeout=30000)
                        page.wait_for_function("() => {const d=document.querySelector('.pg-campus-render')?.dataset;return d?.slamLineOfSight==='true'&&d?.slamRobotInFrame==='true'}", timeout=15000)
                        page.wait_for_function("""() => {
                            const r=document.querySelector('.pg-campus-render'),m=document.querySelector('.pg-live-map'),s=document.querySelector('.pg-slam-view-window');
                            if(!r||!m||!s||r.dataset.slamViewport!=='separate')return false;
                            const a=r.getBoundingClientRect(),b=m.getBoundingClientRect(),c=s.getBoundingClientRect();
                            return Math.abs(a.left-c.left)<3&&Math.abs(a.top-c.top)<3&&Math.abs(a.width-c.width)<3&&Math.abs(a.height-c.height)<3&&
                                (a.right<=b.left+1||b.right<=a.left+1||a.bottom<=b.top+1||b.bottom<=a.top+1);
                        }""", timeout=15000)
                        if camera_button.get_attribute("aria-pressed") != "true":
                            failures.append(f"robotics [{name}] camera mode did not activate: {mode}")
                    page.wait_for_function("() => Number(document.querySelector('.pg-campus-render')?.dataset.slamHitCount)>0",timeout=15000)
                    if not page.get_by_text("SYNTHETIC 2D SLAM", exact=False).is_visible():
                        failures.append(f"robotics [{name}] SLAM diagnostics are not visible")
                    engineering = page.get_by_role("button", name="Engineering details", exact=True)
                    engineering.wait_for(state="visible", timeout=10000)
                    engineering.evaluate("el => el.click()")
                    expanded = page.get_by_role("button", name="Hide engineering details", exact=True)
                    expanded.wait_for(state="visible", timeout=10000)
                    if expanded.get_attribute("aria-expanded") != "true":
                        failures.append(f"robotics [{name}] engineering detail toggle failed to open")
                    exit_button = page.get_by_role("button", name="Exit SLAM", exact=False)
                    exit_button.wait_for(state="visible", timeout=10000)
                    # Scroll to the bottom of the engineering panel and verify the exit
                    # remains within the viewport and actually receives pointer hits.
                    original_scroll = page.locator(".pg-intro-overlay").evaluate("el => { const old=el.scrollTop; el.scrollTop=el.scrollHeight; return old; }")
                    page.wait_for_function("""() => {
                        const b=document.querySelector('.pg-experience-exit');
                        if(!b)return false;
                        const r=b.getBoundingClientRect();
                        return r.top>=0&&r.left>=0&&r.bottom<=innerHeight+1&&r.right<=innerWidth+1&&b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
                    }""", timeout=10000)
                    page.locator(".pg-intro-overlay").evaluate("(el, y) => { el.scrollTop=y; }", original_scroll)
                    page.screenshot(path=str(TARGET / f"robotics-engineering-{name}.png"), full_page=False, animations="disabled")
                    expanded.evaluate("el => el.click()")
                    engineering.wait_for(state="visible", timeout=10000)
                    if engineering.get_attribute("aria-expanded") != "false":
                        failures.append(f"robotics [{name}] engineering detail toggle failed to close")
                    # Direct SLAM starts in manual mode; assert each visible mode transition before the next click.
                    page.get_by_role("button", name="Autonomous demo", exact=True).click(timeout=30000, force=True, no_wait_after=True)
                    page.get_by_text("Autonomous demo · WASD / arrows", exact=True).wait_for(state="visible", timeout=30000)
                    drive_toggle = page.get_by_role("button", name="Drive simulation", exact=True)
                    drive_toggle.wait_for(state="visible", timeout=30000)
                    drive_toggle.click(timeout=30000, force=True, no_wait_after=True)
                    page.get_by_text("Manual mode · WASD / arrows", exact=True).wait_for(state="visible", timeout=30000)
                    page.get_by_role("button", name="Autonomous demo", exact=True).wait_for(state="visible", timeout=30000)
                    page.screenshot(path=str(TARGET / f"robotics-slam-{name}.png"), full_page=False, animations="disabled")
                    page.get_by_role("button", name="Exit SLAM", exact=False).click(timeout=30000, no_wait_after=True)
                    page.locator(".pg-intro-overlay").wait_for(state="hidden", timeout=30000)
                    page.wait_for_function("() => !document.querySelector('.pg-campus-render')", timeout=30000)
                    if not page.get_by_role("heading", name="Panagiota Grosdouli").is_visible():
                        failures.append(f"cinematic [{name}] portfolio handoff hid the professional identity")
                    if page.locator(".pg-campus-flight, .pg-intro-overlay, .pg-live-map").count():
                        failures.append(f"cinematic [{name}] left the campus world or map behind on the professional homepage")
                    if page.locator(".pg-robot-slot,.pg-robot-companion,canvas").count():
                        failures.append(f"robotics [{name}] unexpected persistent 3D companion")
                    page.screenshot(path=str(TARGET / f"robotics-homepage-{name}.png"), full_page=False, animations="disabled")
                    # Reopen the real WebGL SLAM session after a complete handoff.
                    page.evaluate("window.dispatchEvent(new Event('pg-open-slam'))")
                    page.wait_for_function("() => {const d=document.querySelector('.pg-campus-render')?.dataset;return d?.slamLineOfSight==='true'&&d?.slamRobotInFrame==='true'}",timeout=30000)
                    page.locator(".pg-campus-render canvas").dispatch_event("webglcontextlost",{"cancelable":True})
                    page.get_by_role("status").filter(has_text="3D rendering is unavailable").wait_for(state="visible",timeout=10000)
                    page.locator(".pg-live-map canvas").wait_for(state="visible")
                    page.get_by_role("button",name="Continue to portfolio",exact=False).click(timeout=15000)
                    page.wait_for_function("() => !document.querySelector('.pg-campus-render,.pg-intro-overlay')",timeout=30000)
                    if page.locator(".pg-campus-render canvas").count():
                        failures.append(f"robotics [{name}] WebGL session persisted after relaunch")
                    if errors:
                        failures.append(f"robotics [{name}] JavaScript errors: {errors[:2]}")
                except Exception as exc:
                    state = page.evaluate("() => ({render: {...document.querySelector('.pg-campus-render')?.dataset}, overlay: {...document.querySelector('.pg-intro-overlay')?.dataset}})")
                    failures.append(f"robotics [{name}] interaction exception: {exc}; state: {state}; page errors: {errors[:3]}")
                    page.screenshot(path=str(TARGET / f"robotics-failure-{name}.png"), full_page=False)
                finally:
                    page.close()
            # Verify that replay remounts the full experience and Skip unmounts it.
            controls = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="no-preference")
            controls.add_init_script('try{if(!sessionStorage.getItem("pg-intro-audit-reset")){localStorage.removeItem("pg-cinematic-intro-v2");sessionStorage.setItem("pg-intro-audit-reset","1")}}catch{}')
            try:
                controls.goto(origin + "/?view=experience", wait_until="domcontentloaded", timeout=25000)
                controls.wait_for_function("() => document.documentElement.dataset.cinematicIntroReady === 'true'", timeout=10000)
                if controls.locator("html[data-cinematic-auto-started=true]").count()!=1:
                    failures.append("first visit: automatic simulation did not start")
                # First-visit rendering or an honest partial fallback are both
                # valid; explicit replay below must always mount the real scene.
                initial_state = wait_for_automatic_preview(controls)
                (TARGET / "automatic-preview-lifecycle.json").write_text(json.dumps({"outcome": initial_state}, indent=2))
                dismiss_initial_intro(controls)
                controls.reload(wait_until="domcontentloaded", timeout=25000)
                controls.wait_for_function("() => document.documentElement.dataset.cinematicIntroReady === 'true'", timeout=10000)
                if controls.locator(".pg-experience-loading,.pg-campus-flight,.pg-campus-render,.pg-intro-overlay,.pg-reduced-summary").count():
                    failures.append("professional mode: refreshed homepage opened simulation without consent")
                controls.get_by_role("heading",name="Panagiota Grosdouli",exact=True).wait_for(state="visible")
                if not controls.locator('.pg-professional-actions a[href$="Panagiota_Grosdouli_CV.pdf"], .pg-professional-actions a[href$="/cv"], .pg-professional-actions a[href$="/cv/"]').first.is_visible():
                    failures.append("professional mode: CV unavailable after skip/reload")
                if not controls.locator(".pg-story-advanced").evaluate("el => el.open"):
                    controls.locator(".pg-story-advanced > summary").click()
                controls.locator("#world-replay").wait_for(state="visible", timeout=5000)
                for replay in range(2):
                    if not controls.locator(".pg-story-advanced").evaluate("el => el.open"):
                        controls.locator(".pg-story-advanced > summary").click()
                    controls.locator("#world-replay").click(timeout=20000)
                    controls.locator(".pg-campus-flight .pg-flight-skip").wait_for(state="visible", timeout=25000)
                    controls.wait_for_function("() => document.querySelector('.pg-campus-flight .pg-campus-render canvas')?.isConnected && document.querySelector('.pg-campus-render')?.dataset.simulationTimeScale === '1.5'", timeout=30000)
                    if replay == 0:
                        controls.get_by_role("button", name="Flight controls", exact=True).click(timeout=25000)
                        controls.get_by_role("button", name="Explore campus · Fly the drone").click(timeout=25000)
                        controls.get_by_role("button", name="Enable position hold").click(timeout=10000)
                        controls.get_by_role("combobox", name="Aerial test scenario").select_option("gnss-outage")
                        controls.wait_for_function("""() => {
                            const d=document.querySelector('.pg-campus-render')?.dataset;
                            return d?.manualControlHz==='60' && Number(d.manualGuidanceTicks)>0 && d.aerialScenario==='gnss-outage' && d.gnssAvailable==='false';
                        }""",timeout=60000)
                        before = controls.locator(".pg-campus-render").evaluate("el=>({ticks:Number(el.dataset.manualGuidanceTicks),gnss:Number(el.dataset.gnssUpdates)})")
                        controls.wait_for_function("""before => {
                            const d=document.querySelector('.pg-campus-render')?.dataset;
                            return d?.gnssAvailable==='false' && Number(d.manualGuidanceTicks)>=before.ticks+30;
                        }""",arg=before,timeout=30000)
                        if int(controls.locator(".pg-campus-render").get_attribute("data-gnss-updates"))!=before["gnss"]:
                            failures.append("aerial fault injection: GNSS updates continued during the outage")
                        controls.get_by_role("combobox", name="Aerial test scenario").select_option("nominal")
                        controls.wait_for_function("() => document.querySelector('.pg-campus-render')?.dataset.gnssAvailable==='true'",timeout=15000)
                        controls.screenshot(path=str(TARGET/"manual-flight-assist.png"),full_page=False)
                    else:
                        controls.get_by_role("button", name="Flight controls", exact=True).click(timeout=25000)
                        controls.get_by_role("button", name="Enable moving obstacle experiment").click(timeout=25000)
                        controls.wait_for_function("""() => {
                            const d=document.querySelector('.pg-campus-render')?.dataset;
                            return !!d?.crossingObstaclePosition && ['advance','hold','detour-left','detour-right'].includes(d.localAvoidance) && JSON.parse(d.avoidanceClearances||'[]').length===3;
                        }""",timeout=90000)
                        before = controls.locator(".pg-campus-render").evaluate("el=>({scan:Number(el.dataset.avoidanceScanSeconds),position:el.dataset.crossingObstaclePosition})")
                        controls.wait_for_function("""before => {
                            const d=document.querySelector('.pg-campus-render')?.dataset;
                            return !!d?.crossingObstaclePosition && d.crossingObstaclePosition!==before.position && Number(d.avoidanceScanSeconds)>before.scan;
                        }""",arg=before,timeout=30000)
                        controls.screenshot(path=str(TARGET/"dynamic-obstacle-experiment.png"),full_page=False)
                        controls.get_by_role("checkbox",name="Experimental motion tracking and prediction").check(timeout=15000)
                        controls.wait_for_function("""() => {
                            const d=document.querySelector('.pg-campus-render')?.dataset;
                            return ['hold-unreliable-estimate','hold-predicted-conflict','no-confirmed-conflict'].includes(d?.predictionDecision) && !!d.dynamicTracks && Number(d.trackingScanSeconds)>=0;
                        }""",timeout=60000)
                        track_time = float(controls.locator(".pg-campus-render").get_attribute("data-tracking-scan-seconds"))
                        controls.wait_for_function("before => Number(document.querySelector('.pg-campus-render')?.dataset.trackingScanSeconds)>before",arg=track_time,timeout=30000)
                        tracking = controls.locator(".pg-campus-render").evaluate("el=>({decision:el.dataset.predictionDecision,tracks:JSON.parse(el.dataset.dynamicTracks),returns:Number(el.dataset.trackingReturnCount),moving:Number(el.dataset.dynamicTrackCount),conflict:JSON.parse(el.dataset.predictedConflict||'null')})")
                        if tracking["decision"]=="hold-predicted-conflict" and not tracking["conflict"]:
                            failures.append("prediction: conflict decision missing numerical evidence")
                        (TARGET/"aerial-motion-tracking.json").write_text(json.dumps(tracking,indent=2))
                        controls.screenshot(path=str(TARGET/"aerial-motion-tracking.png"),full_page=False)
                        controls.get_by_role("checkbox",name="Experimental motion tracking and prediction").uncheck(timeout=15000)
                        controls.get_by_role("checkbox",name="Experimental 3D occupancy A* planning").check(timeout=15000)
                        controls.wait_for_function("""() => {
                            const d=document.querySelector('.pg-campus-render')?.dataset;
                            return ['goal','frontier','hold'].includes(d?.voxelPlan) && Number(d.voxelFreeCells)>0 && Number(d.voxelPlanExpanded)>=0;
                        }""",timeout=60000)
                        voxel = controls.locator(".pg-campus-render").evaluate("el=>({decision:el.dataset.voxelPlan,path:JSON.parse(el.dataset.voxelPlanPath),free:Number(el.dataset.voxelFreeCells),occupied:Number(el.dataset.voxelOccupiedCells),expanded:Number(el.dataset.voxelPlanExpanded)})")
                        if voxel["decision"]!="hold" and len(voxel["path"])<2:
                            failures.append("voxel planning: non-hold decision missing a path")
                        (TARGET/"aerial-voxel-planning.json").write_text(json.dumps(voxel,indent=2))
                        controls.screenshot(path=str(TARGET/"aerial-voxel-planning.png"),full_page=False)
                        controls.get_by_role("button", name="Disable moving obstacle experiment").click(timeout=15000)
                        controls.wait_for_function("() => !document.querySelector('.pg-campus-render')?.dataset.crossingObstaclePosition",timeout=15000)
                    controls.locator(".pg-campus-flight .pg-flight-skip").evaluate("el => el.click()")
                    controls.wait_for_function("() => !document.querySelector('.pg-experience-loading,.pg-campus-flight,.pg-campus-render,.pg-intro-overlay,.pg-reduced-summary') && !document.querySelector('#main-content')?.inert", timeout=20000)
            except Exception as exc:
                state = controls.evaluate("""() => {
                  return {flight: Boolean(document.querySelector('.pg-flight-skip')),
                    renderers: document.querySelectorAll('.pg-campus-render').length,
                    stage: document.querySelector('.pg-intro-overlay')?.dataset.stage || 'none'};
                }""")
                failures.append(f"cinematic [skip-replay] interaction exception: {exc}; state: {state}")
            finally:
                controls.close()

            # Start the WebGL-heavy tour in a fresh Chromium process.
            # Route and control coverage above opens many canvases and can exhaust
            # software-renderer resources even after every page has been closed.
            browser.close()
            browser = pw.chromium.launch(
                headless=True,
                executable_path=os.environ.get("CHROMIUM_EXECUTABLE_PATH"),
                args=["--no-sandbox", "--disable-dev-shm-usage"],
            )

            # Capture each connected opt-in scene, the clean profile handoff,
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
            cinematic_context.add_init_script('try{localStorage.removeItem("pg-cinematic-intro-v2");sessionStorage.setItem("pg-auto-preview-v11","started")}catch{}')
            # Record actual rendered states in the page, independently of slow CI
            # screenshots and Playwright round trips. Each checkpoint is retained.
            cinematic_context.add_init_script("""(() => {
              const evidence = window.__auditScenes = {narrativeChapters:{}, narrativeOrder:[], rotorSamples:[], flightSamples:[], slamVisibility:{frames:0,occluded:0,clipped:0,overlap:0,examples:[]}};
              let previousFlightTimestamp = null;
              let startedAt;
              let previousRotorPhase = null;
              const visible = el => {
                if (!el || !el.getClientRects().length) return false;
                for (let node = el; node; node = node.parentElement) {
                  const style = getComputedStyle(node);
                  if (style.visibility === 'hidden' || style.display === 'none' || Number(style.opacity) === 0) return false;
                }
                return true;
              };
              const capture = (event) => {
                const host = document.querySelector('.pg-campus-render');
                if (!host) return;
                const d = host.dataset;
                if(event?.type==='pg-rendered-frame'&&Number.isFinite(Number(d.frameCpuMs))){const p=evidence.cpuProfile??={frames:0,frameMs:0,aerialSensorMs:0,headSensorMs:0,mainRenderMs:0};p.frames++;p.frameMs+=Number(d.frameCpuMs);p.aerialSensorMs+=Number(d.aerialSensorCpuMs);p.headSensorMs+=Number(d.headSensorCpuMs);p.mainRenderMs+=Number(d.mainRenderCpuMs);p.lidarMs=(p.lidarMs??0)+Number(d.lidarCpuMs??0);p.lidarCandidates=(p.lidarCandidates??0)+Number(d.frameLidarCandidates??0);p.lidarPotential=(p.lidarPotential??0)+Number(d.frameLidarPotential??0);p.lidarBoundsTests=(p.lidarBoundsTests??0)+Number(d.frameLidarBoundsTests??0);p.aerialRenderCalls=(p.aerialRenderCalls??0)+Number(d.aerialRenderCalls??0);p.aerialRenderTriangles=(p.aerialRenderTriangles??0)+Number(d.aerialRenderTriangles??0);p.displayRenderCalls=(p.displayRenderCalls??0)+Number(d.finalRenderCalls??0);p.displayRenderTriangles=(p.displayRenderTriangles??0)+Number(d.finalRenderTriangles??0);p.facadeSpatialBatches=Number(d.facadeSpatialBatches??0);p.facadeInstances=Number(d.facadeInstances??0);p.retiredFallbackRoots=Number(d.retiredFallbackRoots??0);p.frozenCampusTransforms=Number(d.frozenCampusTransforms??0);p.rasterResizes=Number(d.rasterResizes??0);p.startupWaitFrames=Number(d.startupWaitFrames??0);p.startupAssetReadyMs=Number(d.startupAssetReadyMs??0);p.airframeMeshesBefore=Number(d.airframeMeshesBefore??0);p.airframeMeshesAfter=Number(d.airframeMeshesAfter??0);p.asyncBatchesSubmitted=Math.max(p.asyncBatchesSubmitted??0,Number(d.asyncBatchesSubmitted??0));p.asyncBatchesPublished=Math.max(p.asyncBatchesPublished??0,Number(d.asyncBatchesPublished??0));p.asyncBatchesDiscarded=Math.max(p.asyncBatchesDiscarded??0,Number(d.asyncBatchesDiscarded??0));}
                if (Number(d.rotorCount) === 4 && Number.isFinite(Number(d.rotorAngle)) && Number.isFinite(Number(d.rotorAngularVelocity))) {
                  const phase = Number(d.rotorAngle);
                  if (previousRotorPhase === null || Math.abs(phase - previousRotorPhase) > 0.02) {
                    evidence.rotorSamples.push({elapsed:(performance.now() - (startedAt ?? performance.now())) / 1000, phase, angularVelocity:Number(d.rotorAngularVelocity)});
                    if (evidence.rotorSamples.length > 240) evidence.rotorSamples.shift();
                  }
                  previousRotorPhase = phase;
                }
                const skip = document.querySelector('.pg-flight-skip');
                if (startedAt === undefined && host.closest('.pg-campus-flight')) startedAt = performance.now();
                if (startedAt === undefined) return;
                if (event?.type === 'pg-rendered-frame' && host.closest('.pg-campus-flight') && d.droneReady === 'true') {
                  const position = (d.dronePosition || '').split(',').map(Number);
                  const progress = Number(d.flightProgress);
                  const timestamp = performance.now();
                  if (position.length === 3 && position.every(Number.isFinite) && Number.isFinite(progress) && timestamp !== previousFlightTimestamp) {
                    const vector = (value, size) => {
                      const parts = (value || '').split(',').map(Number);
                      return parts.length === size && parts.every(Number.isFinite) ? parts : null;
                    };
                    evidence.flightSamples.push({elapsed:(timestamp-startedAt)/1000, position, progress, waypoint:d.surveyWaypoint, camera:d.flightCamera, droneInFrame:d.droneInFrame, droneLineOfSight:d.droneLineOfSight, quality:d.renderQuality, frameMs:Number(d.frameMs), cameraPosition:vector(d.cameraPosition,3), cameraQuaternion:vector(d.cameraQuaternion,4), droneQuaternion:vector(d.droneQuaternion,4), cameraMotionBounded:d.cameraMotionBounded, guidanceStepHz:Number(d.guidanceStepHz), physicsSeconds:Number(d.flightPhysicsSeconds), cameraTranslationStepM:Number(d.cameraTranslationStepM), cameraRotationStepDeg:Number(d.cameraRotationStepDeg)});
                    previousFlightTimestamp = timestamp;
                  }
                }
                if(event?.type==='pg-rendered-frame'&&d.storyScene==='slam'&&d.turtlebotReady==='true'&&d.slamPose&&d.slamViewport==='separate'){
                  const v=evidence.slamVisibility;
                  const map=document.querySelector('.pg-live-map');
                  const a=host.getBoundingClientRect(),b=map?.getBoundingClientRect();
                  const overlap=Boolean(b&&a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1);
                  const occluded=d.slamLineOfSight!=='true',clipped=d.slamRobotInFrame!=='true';
                  v.frames++;v.occluded+=Number(occluded);v.clipped+=Number(clipped);v.overlap+=Number(overlap);
                  if((occluded||clipped||overlap)&&v.examples.length<12)v.examples.push({pose:d.slamPose,camera:d.slamCamera,view:d.slamViewFallback,occluded,clipped,overlap});
                }
                const save = key => {
                  if (!evidence[key]) evidence[key] = {...d, ...document.querySelector(".pg-intro-overlay")?.dataset, elapsed: (performance.now() - startedAt) / 1000};
                };
                const missionMap=document.querySelector('canvas[data-live-observations]');
                if(visible(missionMap)&&missionMap.dataset.estimatedPose==='available'&&Number(missionMap.dataset.liveObservations)>0)evidence.liveMissionMap={returns:Number(missionMap.dataset.liveObservations),estimatedPose:true};
                const sensorFrame=document.querySelector('canvas[aria-label="Simulated downward-facing camera"]');
                const forwardSensor=document.querySelector('canvas[aria-label="Simulated body-fixed forward camera"]');
                if(forwardSensor?.dataset.sensorFrame==='available')evidence.forwardCameraReadback=true;
                evidence.visualPairsProcessed=Math.max(evidence.visualPairsProcessed??0,Number(d.visualPairsProcessed??0));
                evidence.visualMatchedPairs=Math.max(evidence.visualMatchedPairs??0,Number(d.visualMatchedPairs??0));
                evidence.visualUpdates=Math.max(evidence.visualUpdates??0,Number(d.visualUpdates??0));
                for(const key of ["visualLate","visualInnovationRejected","visualInvalid","rgbdTranslationPairs","rgbdVelocityUpdates"])evidence[key]=Math.max(evidence[key]??0,Number(d[key]??0));
                if(d.visualLastObservation){const o=JSON.parse(d.visualLastObservation);evidence.visualObservations??=[];if(evidence.visualObservations.at(-1)?.time!==o.time&&evidence.visualObservations.length<256)evidence.visualObservations.push(o);}
                if(d.aerialLocalizationEvaluation){const evaluation=JSON.parse(d.aerialLocalizationEvaluation);if(evaluation.samples>(evidence.localizationEvaluation?.samples??0))evidence.localizationEvaluation=evaluation;}
                evidence.depthReconstructionReturns=Math.max(evidence.depthReconstructionReturns??0,Number(d.depthReconstructionReturns??0));
                const aerialDepth=document.querySelector('canvas[aria-label="Downward dense simulated axial depth"]');
                if(Number(aerialDepth?.dataset.depthPixels)>0)evidence.aerialDepthPixels=Math.max(evidence.aerialDepthPixels??0,Number(aerialDepth.dataset.depthPixels));
                const headDepth=document.querySelector('canvas[aria-label="Humanoid simulated axial depth or sparse range fallback"]');
                if(Number(headDepth?.dataset.depthPixels)>0)evidence.headDepthPixels=Math.max(evidence.headDepthPixels??0,Number(headDepth.dataset.depthPixels));
                if(Number(d.humanoidMarkerPixels)>0)evidence.visitorMarkerPixels=Math.max(evidence.visitorMarkerPixels??0,Number(d.humanoidMarkerPixels));
                if(d.humanoidMarkerTrack){const m=JSON.parse(d.humanoidMarkerTrack);evidence.markerTrackFrames??=[];const previous=evidence.markerTrackFrames.at(-1);if(evidence.markerTrackFrames.length<256&&(!previous||previous.observedFrames!==m.observedFrames||previous.rejectedFrames!==m.rejectedFrames||previous.state!==m.state))evidence.markerTrackFrames.push(m);}
                if(sensorFrame?.dataset.sensorFrame==='available')evidence.sensorCameraReadback=true;
                const rangeRaster=document.querySelector('canvas[aria-label="Measured LiDAR ranges in four interleaved acquisition channels"]');
                if(visible(rangeRaster)&&Number(rangeRaster.dataset.validReturns)>0)evidence.aerialRangeReadback=true;
                const headSensor=document.querySelector('canvas[aria-label="Actual simulated humanoid head camera"]');
                if(visible(headSensor)&&headSensor.dataset.sensorFrame==='available')evidence.humanoidSensorReadback=true;
                const photo = document.querySelector('.pg-campus-real-photo');
                const image = photo?.querySelector('img');
                if (photo?.dataset.visible === 'true' && visible(photo) && image?.complete && image.naturalWidth > 0 && !evidence.photo) {
                  evidence.photo = {src: image.currentSrc, width: image.naturalWidth, height: image.naturalHeight, elapsed:(performance.now()-startedAt)/1000};
                }
                const caption = host.closest('.pg-campus-flight')?.querySelector('.pg-campus-caption p');
                const chapterBox = caption?.closest('.pg-campus-caption');
                const chapterLabel = chapterBox?.querySelector(':scope > span');
                const chapterTitle = chapterBox?.querySelector(':scope > strong');
                const chapterNumber = d.narrativeChapter;
                if (event?.type === 'pg-rendered-frame' && chapterNumber &&
                    visible(chapterLabel) && visible(chapterTitle) && visible(caption)) {
                  const rendered = {label:chapterLabel.textContent, title:chapterTitle.textContent, text:caption.textContent};
                  if (!evidence.narrativeChapters[chapterNumber]) {
                    evidence.narrativeChapters[chapterNumber] = [];
                    evidence.narrativeOrder.push(chapterNumber);
                  }
                  const versions = evidence.narrativeChapters[chapterNumber];
                  if (!versions.some(v => JSON.stringify(v) === JSON.stringify(rendered))) versions.push(rendered);
                }
                if (d.storyScene === 'takeoff' && visible(skip) && visible(caption) &&
                    caption.textContent.includes('Democritus University of Thrace')) save('caption');
                if (d.campusGeometryError) evidence.campusGeometryError = d.campusGeometryError;
                if (d.surveyActualSeconds) save("touchdown");
                if (d.landingHandoffReady==="true" && d.missionPhase==="landed") save("landing-settled");
                if (d.storyScene === 'takeoff' && d.droneReady === 'true' &&
                    d.environmentReady === 'true' && d.takeoffPosition &&
                    Number(d.rotorCount) === 4 && Number(d.rotorAngle) > 0) save('takeoff');
                if (d.flightCamera === 'campus-low-lap' && Number(d.flightProgress) > .20 && d.campusGeometry === 'osm-footprint-assumed-height') save('campus-low-lap');
                if (d.storyScene === 'perception' && d.perceptionPosition &&
                    Number(d.pointCloudSamples) > 0 && Number(d.architectureHits) > 0) save('perception');
                if (d.storyScene === 'slam' && d.turtlebotReady === 'true' &&
                    d.cameraSubject === 'turtlebot3' && ['0','1','2'].includes(d.storyStage) &&
                    d.slamPose && d.slamLineOfSight==='true' && d.slamRobotInFrame==='true' && d.slamViewport==='separate' && visible(document.querySelector('.pg-intro-overlay'))) save('slam');
                const bridge=document.querySelector('.pg-scientific-bridge');
                const owner=document.querySelector(".pg-flight-timescale .pg-mission-owner");
                if(d.storyScene==="takeoff"&&visible(owner)&&owner.textContent.trim()==="Panagiota Grosdouli")evidence.flightIdentity=true;
                if(d.storyScene==="slam"&&visible(bridge?.querySelector(".pg-mission-personal-note")))evidence.mappingIdentity=true;
                if(d.storyScene==="humanoid"&&visible(document.querySelector(".pg-finale-caption .pg-finale-vision")))evidence.finaleIdentity=true;
                if(d.storyScene==="slam"&&d.handoffShot==="air-to-ground"&&visible(bridge?.querySelector(".pg-handoff-line")))evidence.airGroundRelay=true;
                if(d.storyScene==="humanoid"&&d.handoffShot==="map-to-motion"&&visible(document.querySelector(".pg-finale-caption .pg-handoff-line")))evidence.mapMotionRelay=true;
                if (d.storyScene === 'slam' && visible(bridge) && bridge.dataset.missionExplanation !== 'complete' && !evidence.scientificHandoff) {
                  const overlay=bridge.closest('.pg-intro-overlay');
                  evidence.scientificHandoff={source:overlay.dataset.mappingSource,priorCells:Number(overlay.dataset.aerialPriorCells),accounting:JSON.parse(overlay.dataset.aerialTransferAccounting||'null'),registration:overlay.dataset.localRegistration,text:bridge.querySelector('p').textContent,scope:bridge.querySelector('small').textContent,elapsed:(performance.now()-startedAt)/1000};
                }
                const survey=document.querySelector(".pg-campus-survey-map canvas");
                if (d.storyScene==="slam" && visible(survey) && Number(survey.dataset.observedCells)>0 && document.querySelector(".pg-intro-overlay")?.dataset.campusSurvey==="osm-468190902") save("campus-survey");
                const finishedMap=document.querySelector('.pg-intro-overlay[data-map-completed="true"]');
                const completion=finishedMap?.querySelector(".pg-intro-scan-label");
                if (d.storyScene==="slam" && d.slamRayCount==="0" && visible(completion) && completion.textContent.includes("Local map completed")) save("map-complete");
                const title = document.querySelector('.pg-intro-top .pg-chapter-kicker');
                if (d.storyStage === '3' && d.icubReady === 'true' &&
                    d.cameraSubject === 'humanoid' && d.humanoidGreeting === 'true' &&
                    visible(title) && title.textContent.trim() === '03 / 03 · WELCOME') save('humanoid');
                if(d.storyScene==="humanoid"&&d.humanoidGreetingComplete==="true") save("humanoid-complete");
              };
              // Capture after actual WebGL frames, not every attribute write.
              // Installed before hydration, including for an explicit first launch.
              document.addEventListener('pg-rendered-frame',capture);
              // Capture the visible opening text even while WebGL assets initialize.
              const captionObserver=new MutationObserver(()=>{if(!evidence.caption)capture();else captionObserver.disconnect();});
              captionObserver.observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['class','style','data-story-scene']});
              window.addEventListener('DOMContentLoaded',capture,{once:true});
            })();""")
            cinematic = cinematic_context.new_page()
            cinematic_errors: list[str] = []
            cinematic_asset_responses: list[tuple[str, int, str]] = []
            cinematic_request_failures: list[str] = []
            cinematic.on("pageerror", lambda exc: cinematic_errors.append(str(exc)))
            cinematic.on("requestfailed", lambda request: cinematic_request_failures.append(f"{request.url}: {request.failure}"))
            cinematic.on("response", lambda response: cinematic_asset_responses.append((response.url, response.status, response.headers.get("content-type", ""))) if "/models/" in response.url or response.url.endswith("university_workshop_1k.hdr") else None)
            video = cinematic.video
            key = "initial-load"
            try:
                response = cinematic.goto(origin + "/", wait_until="domcontentloaded", timeout=25000)
                if not response or response.status != 200:
                    failures.append("cinematic [desktop] homepage did not return HTTP 200")
                # Preserve the full-mission continuity audit at the original 1× scale.
                if not cinematic.locator(".pg-story-advanced").evaluate("el => el.open"):
                    cinematic.locator(".pg-story-advanced > summary").click()
                cinematic.locator("#world-research").click(timeout=20000)
                cinematic.locator(".pg-campus-flight .pg-flight-skip").wait_for(state="visible", timeout=25000)
                cinematic.locator(".pg-campus-flight .pg-campus-caption p").wait_for(state="visible", timeout=30000)
                # Independent user-visible checkpoint; do not infer caption from a later scene.
                cinematic.wait_for_function("""() => {
                    const el=document.querySelector('.pg-campus-flight .pg-campus-caption p');
                    if(!el || !el.getClientRects().length || !el.textContent.includes('Democritus University of Thrace')) return false;
                    for(let n=el;n;n=n.parentElement){const s=getComputedStyle(n);if(s.display==='none'||s.visibility==='hidden'||Number(s.opacity)===0)return false;}
                    window.__auditScenes.caption ??= {text:el.textContent, source:'visible-opening-caption'};
                    return true;
                }""", timeout=30000)
                opening = cinematic.locator(".pg-campus-flight .pg-campus-caption").evaluate("""el => ({
                    label:el.querySelector(':scope > span').textContent,
                    title:el.querySelector(':scope > strong').textContent,
                    text:el.querySelector(':scope > p').textContent
                })""")
                if opening != EXPECTED_FLIGHT_NARRATIVE[0]:
                    failures.append(f"cinematic [opening] exact historical caption mismatch: {opening!r}")
                cinematic.screenshot(path=str(TARGET / "00-opt-in-introduction.png"), full_page=False)
                # The authentic photo now lives in a reference dialog, not the animation.
                cinematic.get_by_role("button", name="Environment references").click(timeout=25000)
                reference = cinematic.get_by_role("dialog", name="Electrical and Computer Engineering · Xanthi")
                reference.wait_for(state="visible")
                image = reference.get_by_role("img", name="Kimmeria campus aerial photograph, with Electrical and Computer Engineering in the right background")
                image.wait_for(state="visible")
                image.evaluate("el => el.decode()")
                photo = image.evaluate("el => ({src:el.currentSrc,width:el.naturalWidth,height:el.naturalHeight})")
                if not photo["src"].endswith("/media/duth-campus-2026.jpg") or photo["width"] != 3829:
                    failures.append(f"cinematic [photo] verified local photograph did not render: {photo}")
                cinematic.screenshot(path=str(TARGET / "00-campus-reference.png"), full_page=False)
                reference.get_by_role("button", name="Return to simulation").click()
                # Inspect actual simulated telemetry; close it again before capture.
                cinematic.get_by_role("button", name="Mission control", exact=True).click(timeout=25000)
                cinematic.get_by_role("region", name="Drone mission control").get_by_text("Rotor 1", exact=True).wait_for(timeout=15000)
                cinematic.get_by_role("button", name="Hide mission control", exact=True).click(timeout=25000)
                # Retained checkpoints cannot be missed while a screenshot is encoding.
                # The full mission runs at 1x simulated time. On software-rendered CI,
                # a frame can take 0.65–0.83 s while physics advances at most 0.2 s.
                # Allow the real landing and subsequent SLAM mission to finish without
                # speeding up physics, skipping scenes or relaxing geometry checks.
                # Each checkpoint still has a finite wall-clock deadline, and the
                # workflow has an independent 45-minute overall timeout.
                for key, filename, timeout_ms in (
                    ("takeoff", "01-duth-takeoff.png", 180_000),
                    ("campus-low-lap", "02-campus-low-lap.png", 300_000),
                    ("perception", "02-aerial-perception.png", 300_000),
                    ("slam", "03-mobile-slam.png", 600_000),
                    ("humanoid", "04-humanoid-greeting.png", 300_000),
                ):
                    cinematic.wait_for_function(
                        "(key) => Boolean(window.__auditScenes?.[key] || (key==='campus-low-lap' && window.__auditScenes?.takeoff?.campusGeometry==='illustrative-fallback'))", arg=key, timeout=timeout_ms
                    )
                    if key == "campus-low-lap" and not cinematic.evaluate("Boolean(window.__auditScenes?.['campus-low-lap'])"):
                        details = cinematic.evaluate("({takeoff:window.__auditScenes.takeoff,error:window.__auditScenes.campusGeometryError})")
                        raise RuntimeError(f"Mapped campus unavailable: {details}")
                    checkpoint = cinematic.evaluate("(key) => window.__auditScenes[key]", key)
                    for field in ("droneCollision", "cameraCollision", "collisionFrames"):
                        expected = "0" if field == "collisionFrames" else "none"
                        if checkpoint.get(field) != expected:
                            failures.append(f"cinematic [{key}] {field}: {checkpoint.get(field)}")
                    # Do not mislabel a later scene as an earlier screenshot.
                    # The complete video is retained even if a still is missed.
                    scene_is_current = cinematic.evaluate(
                        "(key) => {const d=document.querySelector('.pg-campus-render')?.dataset;return key==='campus-low-lap'?d?.flightCamera==='campus-low-lap':d?.storyScene===key;}",
                        key,
                    )
                    if scene_is_current:
                        cinematic.screenshot(path=str(TARGET / filename), full_page=False)
                        if not cinematic.evaluate(
                            "(key) => {const d=document.querySelector('.pg-campus-render')?.dataset;return key==='campus-low-lap'?d?.flightCamera==='campus-low-lap':d?.storyScene===key;}",
                            key,
                        ):
                            (TARGET / filename).unlink(missing_ok=True)
                evidence = cinematic.evaluate("window.__auditScenes")
                (TARGET / "cinematic-checkpoints.json").write_text(json.dumps(evidence, indent=2), encoding="utf-8")
                if "caption" not in evidence:
                    failures.append("cinematic [scene 1] DUTH introduction caption is missing")
                expected_order = [str(i) for i in range(1, len(EXPECTED_FLIGHT_NARRATIVE) + 1)]
                if evidence.get("narrativeOrder") != expected_order:
                    failures.append(f"cinematic [narrative] expected all five ordered chapters: {evidence.get('narrativeOrder')}")
                for chapter, expected in zip(expected_order, EXPECTED_FLIGHT_NARRATIVE):
                    actual = evidence.get("narrativeChapters", {}).get(chapter, [])
                    if actual != [expected]:
                        failures.append(f"cinematic [narrative {chapter}] exact rendered text differs or is missing: {actual!r}; expected {expected!r}")
                takeoff_position = evidence["takeoff"]["takeoffPosition"]
                flight_position = evidence["perception"]["perceptionPosition"]
                takeoff=evidence["takeoff"]
                if takeoff.get("surveyGeometry") != "mapped-low-perimeter-lap":
                    failures.append("cinematic [flight] mapped low perimeter route not active")
                terrain_asset = OUT / "media/duth-ece-terrain.json"
                terrain_state = takeoff.get("terrainGeometry")
                if terrain_asset.is_file() and terrain_state != "eudem25m-regional-local-flat":
                    failures.append(f"cinematic [terrain] retained DEM did not load before takeoff: {terrain_state}")
                if terrain_state not in ("eudem25m-regional-local-flat", "unavailable"):
                    failures.append(f"cinematic [terrain] unresolved terrain state at takeoff: {terrain_state}")
                if takeoff.get("droneDetail")!="survey-payload-and-landing-runners":
                    failures.append("cinematic [airframe] survey payload detail missing")
                if takeoff.get("droneModel")!="engineered-quadcopter":
                    failures.append(f"cinematic [rotors] engineered quadcopter did not initialize: {takeoff.get('droneModel')}")
                if takeoff.get("rotorAxes")!="zzzz" or takeoff.get("rotorDirections") not in ("+--+","-++-"):
                    failures.append(
                        f"cinematic [rotors] expected four local-Z pivots with alternating rotation: "
                        f"axes={takeoff.get('rotorAxes')} directions={takeoff.get('rotorDirections')}"
                    )
                perception=evidence["perception"]
                if perception.get("aerialLocalization")!="synthetic-imu-gnss-barometer" or int(perception.get("aerialGnssUpdates","0"))<1:
                    failures.append("cinematic [aerial localization] independent sensor updates were absent")
                try:
                    pose_error=float(perception["aerialPoseError"])
                    performance["aerial_perception_pose_error_scene_units"]=pose_error
                    if not math.isfinite(pose_error) or pose_error>1.0:
                        failures.append(f"cinematic [aerial localization] invalid estimated pose error: {pose_error}")
                except (KeyError,ValueError):
                    failures.append("cinematic [aerial localization] missing pose diagnostics")
                if takeoff_position == flight_position:
                    failures.append(f"cinematic [aerial] drone did not move from takeoff: {takeoff_position} -> {flight_position}")
                elapsed = evidence["humanoid"]["elapsed"]
                portrait = evidence["humanoid"]
                height_pct = float(portrait.get("humanoidFrameHeightPct", "0"))
                performance["humanoid_initial_frame_height_pct"] = height_pct
                if portrait.get("humanoidFullyInFrame") != "true" or not 42 <= height_pct <= 88:
                    failures.append(f"cinematic [humanoid] initial portrait not clearly and fully framed: {height_pct:.1f}%")
                performance["research_tour_wall_seconds_including_interactions"] = float(elapsed)
                final = evidence["humanoid"]
                decision=final.get("finaleDecision")
                if decision not in ("candidate","hold") or final.get("humanoidMotionDecision")!=decision:
                    failures.append(f"cinematic [finale] humanoid did not use frozen-map decision: {decision}")
                if decision=="candidate" and (abs(float(final.get("finaleDistance","0"))-.54)>1e-6 or float(final.get("finaleClearance","0"))<.42 or int(final.get("finaleKnownCells","0"))<=0):
                    failures.append("cinematic [finale] candidate lacks metric observed-cell support")
                if decision=="hold" and float(final.get("finaleDistance","0"))!=0:
                    failures.append("cinematic [finale] hold must not authorize approach")
                if not evidence.get("liveMissionMap"):
                    failures.append("cinematic [flight] no visible live survey map with estimated pose and reconstructed observations")
                performance["live_mission_map"]=evidence.get("liveMissionMap")
                performance["sensor_camera_readback_available"]=bool(evidence.get("sensorCameraReadback"))
                if not evidence.get("sensorCameraReadback"):
                    failures.append("cinematic [flight] no real simulated downward-camera readback")
                performance["forward_camera_readback_available"]=bool(evidence.get("forwardCameraReadback"))
                if not evidence.get("forwardCameraReadback"):
                    failures.append("cinematic [flight] no real simulated forward-camera readback")
                performance["cpu_profile_ms_totals"]=evidence.get("cpuProfile",{})
                performance["aerial_depth_pixels"]=evidence.get("aerialDepthPixels",0)
                performance["visual_pairs_processed"]=evidence.get("visualPairsProcessed",0)
                performance["visual_matched_pairs"]=evidence.get("visualMatchedPairs",0)
                performance["visual_fusion_updates"]=evidence.get("visualUpdates",0)
                performance["aerial_localization_evaluation"]=evidence.get("localizationEvaluation")
                (TARGET / "cinematic-visual-observations.json").write_text(json.dumps(evidence.get("visualObservations",[]),indent=2))
                for key in ("visualLate","visualInnovationRejected","visualInvalid","rgbdTranslationPairs","rgbdVelocityUpdates"):
                    performance[key]=evidence.get(key,0)
                if not evidence.get("visualUpdates"):
                    failures.append("cinematic [flight] no accepted image-derived velocity observation in rendered campus benchmark")
                if not evidence.get("visualMatchedPairs"):
                    failures.append("cinematic [flight] no consistent optical-flow tracks in the rendered campus benchmark")
                performance["depth_reconstruction_returns"]=evidence.get("depthReconstructionReturns",0)
                if evidence.get("aerialDepthPixels") and not evidence.get("depthReconstructionReturns"):
                    failures.append("cinematic [flight] depth readback produced no reconstructed observations")
                if not evidence.get("aerialDepthPixels"):
                    failures.append("cinematic [flight] no real dense depth readback")
                performance["humanoid_map_decision"]=decision
                performance["humanoid_map_known_cells"]=int(final.get("finaleKnownCells","0"))
                visibility=evidence.get("slamVisibility",{})
                performance["slam_rendered_visibility"]=visibility
                if visibility.get("frames",0)<10:
                    failures.append("cinematic [SLAM] insufficient full-route rendered visibility evidence")
                if any(visibility.get(k,0) for k in ("occluded","clipped","overlap")):
                    failures.append(f"cinematic [SLAM] robot view obstructed or clipped: {visibility}")
                rotor_samples = evidence.get("rotorSamples", [])
                rotor_phases = {f"{float(sample['phase']):.2f}" for sample in rotor_samples}
                rotor_peak = max((float(sample["angularVelocity"]) for sample in rotor_samples), default=0.0)
                performance["rotor_peak_angular_velocity_rad_s"] = rotor_peak
                flight_samples = evidence.get("flightSamples", [])
                touchdown = evidence.get("touchdown", {})
                if touchdown.get("surveyActualSeconds"):
                    performance["aerial_flight_simulated_seconds"] = float(touchdown["surveyActualSeconds"])
                    performance["aerial_route_length_m"] = float(touchdown["surveyLengthM"])
                    performance["aerial_target_seconds"] = float(touchdown["surveyTargetSeconds"])
                else:
                    failures.append("cinematic [landing] missing actual timed touchdown evidence")
                # A rendered touchdown must visibly settle before the ground mission.
                settled = evidence.get("landing-settled", {})
                if not settled or float(settled.get("touchdownHoldSeconds", "0")) < .85 or float(settled.get("rotorAngularVelocity", "inf")) > 5:
                    failures.append("cinematic [landing] missing settled aircraft and rotor rundown before SLAM")
                if not evidence.get("airGroundRelay") or not evidence.get("mapMotionRelay"):
                    failures.append("cinematic handoff: missing rendered subject transition or visible evidence caption")
                if not all(evidence.get(key) for key in ("flightIdentity","mappingIdentity","finaleIdentity")):
                    failures.append("cinematic identity: author or personal story missing from one of the three acts")
                handoff = evidence.get("scientificHandoff", {})
                if not handoff or handoff.get("elapsed", -1) <= settled.get("elapsed", float("inf")):
                    failures.append("cinematic [handoff] visible scientific explanation did not follow settled landing")
                if handoff.get("source") != "aerial-prior" or handoff.get("priorCells", 0) <= 0 or handoff.get("registration") != "launch-area-schematic":
                    failures.append(f"cinematic [handoff] mapped flight did not supply a nonempty local prior: {handoff}")
                accounting = handoff.get("accounting") or {}
                exclusion_keys = ("excludedUnknownCells", "excludedAmbiguousCells", "excludedElevatedCells", "excludedClearanceCells")
                counts = [accounting.get(key) for key in ("rawPriorCells", "transferredPriorCells", "weakPriorCells", "excludedPriorCells", *exclusion_keys)]
                if not (
                    accounting.get("inputShapeValid") is True
                    and all(type(value) is int and value >= 0 for value in counts)
                    and accounting["rawPriorCells"] == int(settled.get("retainedLocalPriorCells", "0"))
                    and handoff.get("priorCells") == accounting["transferredPriorCells"] == accounting["weakPriorCells"]
                    and accounting["rawPriorCells"] == accounting["transferredPriorCells"] + accounting["excludedPriorCells"]
                    and accounting["excludedPriorCells"] == sum(accounting[key] for key in exclusion_keys)
                ):
                    failures.append(f"cinematic [handoff] raw/filtered/receiver counts or exclusion accounting inconsistent: {handoff}")
                if "LiDAR and wheel odometry" not in handoff.get("text", "") or "not hardware-validated research" not in handoff.get("scope", ""):
                    failures.append("cinematic [handoff] scientific explanation or simulation scope is missing")
                # Validate one actual horizontal circuit, independent of waypoint counters.
                if takeoff.get("groundSurface") not in ("single-dem", "single-flat"):
                    failures.append("cinematic [terrain] expected exactly one visible ground surface")
                if takeoff.get("terrainGeometry") == "eudem25m-regional-local-flat" and takeoff.get("groundSurface") != "single-dem":
                    failures.append("cinematic [terrain] DEM and fallback plane not mutually exclusive")
                center = [float(v) for v in takeoff.get("lapCenter", "").split(",") if v]
                if len(center) != 2 or not flight_samples:
                    failures.append("cinematic [lap] missing center or rendered trajectory")
                else:
                    cx, cz = center
                    positions = [s["position"] for s in flight_samples]
                    bearings = [math.atan2(p[2]-cz,p[0]-cx) for p in positions]
                    deltas = [math.atan2(math.sin(b-a),math.cos(b-a)) for a,b in zip(bearings,bearings[1:])]
                    winding = abs(sum(deltas))/(2*math.pi)
                    closure = math.hypot(positions[-1][0]-positions[0][0], positions[-1][2]-positions[0][2])
                    performance["flight_perimeter_turns"] = round(winding,4)
                    performance["flight_horizontal_closure_scene_units"] = round(closure,4)
                    if not .95 <= winding <= 1.05 or closure > 3:
                        failures.append(f"cinematic [lap] expected one closed circuit; turns={winding:.3f}, closure={closure:.2f}")
                    if any(s.get("camera") == "campus-overview" for s in flight_samples):
                        failures.append("cinematic [lap] automatic overhead camera returned")

                flight_steps = [sum((b-a)**2 for a,b in zip(previous["position"], current["position"]))**0.5 for previous,current in zip(flight_samples, flight_samples[1:])]
                performance["flight_rendered_samples"] = len(flight_samples)
                # Automatic external camera must actually retain the aircraft,
                # not just report that the mesh was initialized.
                external_samples = [sample for sample in flight_samples if sample.get("camera") in ("cinematic-follow", "campus-low-lap")]
                if len(external_samples) < 10:
                    failures.append("cinematic [aerial visibility] insufficient external camera evidence")
                else:
                    for field in ("droneInFrame", "droneLineOfSight"):
                        fraction = sum(sample.get(field) == "true" for sample in external_samples) / len(external_samples)
                        performance["flight_" + field + "_fraction"] = round(fraction, 4)
                        if fraction < .95:
                            failures.append(f"cinematic [aerial visibility] {field} only {fraction:.1%} of rendered frames")

                performance["flight_max_rendered_displacement_scene_units"] = max(flight_steps, default=0.0)
                # Compare orientations using the shortest quaternion arc;
                # q and -q represent the same orientation.
                def angular_steps(field):
                    angles = []
                    for previous, current in zip(flight_samples, flight_samples[1:]):
                        a, b = previous.get(field), current.get(field)
                        if not a or not b:
                            continue
                        norm = (sum(v*v for v in a)*sum(v*v for v in b))**0.5
                        if norm > 0:
                            dot = min(1.0, abs(sum(u*v for u,v in zip(a,b)))/norm)
                            angles.append(math.degrees(2*math.acos(dot)))
                    return angles
                for field in ("cameraQuaternion", "droneQuaternion"):
                    angles = angular_steps(field)
                    performance[f"{field}_max_step_deg"] = max(angles, default=0.0)
                    performance[f"{field}_samples"] = len(angles)
                    if len(angles) < 2:
                        failures.append(f"cinematic [pose] insufficient {field} telemetry")
                camera_steps = [sum((b-a)**2 for a,b in zip(previous["cameraPosition"], current["cameraPosition"]))**0.5
                                for previous,current in zip(flight_samples, flight_samples[1:])
                                if previous.get("cameraPosition") and current.get("cameraPosition")]
                performance["camera_max_rendered_displacement_scene_units"] = max(camera_steps, default=0.0)
                bounded_samples = [s for s in external_samples if s.get("cameraMotionBounded")=="true"]
                performance["flight_bounded_camera_samples"] = len(bounded_samples)
                performance["flight_guidance_60hz_fraction"] = sum(s.get("guidanceStepHz")==60 for s in external_samples)/max(1,len(external_samples))
                if len(bounded_samples)<10 or performance["flight_guidance_60hz_fraction"]!=1:
                    failures.append("cinematic [flight] missing fixed guidance or bounded camera evidence")
                for sample in bounded_samples:
                    dt=min(.2,max(0,sample["frameMs"]/1000))
                    if not math.isfinite(sample["cameraTranslationStepM"]) or sample["cameraTranslationStepM"]>24*dt+.003 or not math.isfinite(sample["cameraRotationStepDeg"]) or sample["cameraRotationStepDeg"]>70*dt+.01:
                        failures.append("cinematic [camera] final recovery exceeded rate bounds")
                        break
                # Regression limits include a small numerical tolerance around the
                # cinematic controller's 15 degree / 12 scene-unit frame caps.
                if len(camera_steps) < 2:
                    failures.append("cinematic [camera] insufficient position telemetry")
                if performance["cameraQuaternion_max_step_deg"] > 15.5:
                    failures.append(f"cinematic [camera] angular discontinuity: {performance['cameraQuaternion_max_step_deg']:.3f} degrees")
                if max(camera_steps, default=0.0) > 12.5:
                    failures.append(f"cinematic [camera] positional discontinuity: {max(camera_steps):.3f} scene units")
                max_drone_height=max((sample["position"][1] for sample in flight_samples),default=0)
                max_camera_height=max((sample["cameraPosition"][1] for sample in flight_samples if sample.get("cameraPosition")),default=0)
                # Measure the actual rendered body-up direction, not the commanded attitude.
                tilt_samples=[]
                for sample in flight_samples:
                    q=sample.get("droneQuaternion")
                    if q and len(q)==4:
                        norm2=sum(v*v for v in q)
                        if norm2>0:
                            cos_tilt=1-2*(q[0]**2+q[2]**2)/norm2
                            tilt_samples.append(math.degrees(math.acos(max(-1,min(1,cos_tilt)))))
                performance["flight_max_rendered_tilt_deg"]=max(tilt_samples,default=0)
                if len(tilt_samples)<3 or max(tilt_samples,default=0)>19.5:
                    failures.append(f"cinematic [flight] missing or excessive rendered tilt: {max(tilt_samples,default=0):.3f} degrees")
                performance["flight_max_altitude_scene_units"]=max_drone_height
                performance["flight_max_camera_height_scene_units"]=max_camera_height
                if max_drone_height>6.5 or max_camera_height>12:
                    failures.append(f"cinematic [flight] excessive height: drone={max_drone_height}, camera={max_camera_height}")
                if len(flight_samples) < 3:
                    failures.append("cinematic [flight] insufficient rendered position samples")
                # Guard the observed 26-unit late-map teleport. The current
                # survey is speed-limited with a maximum integrated frame of 0.2 s.
                if max(flight_steps, default=0.0) > 2.5:
                    failures.append(f"cinematic [flight] rendered trajectory discontinuity: {max(flight_steps):.3f} scene units")
                if len(rotor_samples) < 3 or len(rotor_phases) < 3 or rotor_peak < 40:
                    failures.append(
                        f"cinematic [rotors] four independently articulated propellers did not show continuous spin-up: "
                        f"{len(rotor_samples)} samples, {len(rotor_phases)} phases, peak {rotor_peak:.1f} rad/s"
                    )
                if not evidence.get("campus-survey"):
                    failures.append("cinematic [campus] missing visible OSM-referenced retained observations after flight")
                completed_map=evidence.get("map-complete")
                if not completed_map or completed_map.get("simTime")!=final.get("simTime") or completed_map.get("elapsed",float("inf"))>=final.get("elapsed",-1):
                    failures.append("cinematic [SLAM] final map was not visibly completed with frozen simulated time and cleared rays before humanoid")
                if final.get("routeComplete") != "true" or final.get("blockedSteps") != "0":
                    failures.append(f"cinematic [preview] full autonomous mapping demonstration did not finish safely: {final}")
                sim_time = float(final.get("simTime", "0"))
                performance["courtyard_simulated_seconds"] = sim_time
                route_time = float(final.get("routeBenchmarkSeconds","0"))
                frontier_time = float(final.get("frontierSeconds","-1"))
                settle_time = float(final.get("frontierSettleSeconds","-1"))
                frontier_end = final.get("frontierEnd")
                performance["route_benchmark_seconds"] = route_time
                performance["frontier_exploration_seconds"] = frontier_time
                performance["frontier_settle_seconds"] = settle_time
                # Preserve the original benchmark bound, independently of the new phase.
                if not 14 <= route_time <= 25:
                    failures.append(f"cinematic [simulation duration] full route took {route_time:.1f}s")
                if not 0 <= frontier_time <= 12.25 or frontier_end not in ("budget", "no-eligible-frontier"):
                    failures.append(f"cinematic [frontier] invalid exploration termination: {frontier_time}, {frontier_end}")
                if not 0 <= settle_time <= 3 or abs(sim_time-route_time-frontier_time-settle_time) > .03:
                    failures.append(f"cinematic [frontier] invalid settling/time accounting: {final}")
                if frontier_end == "budget" and frontier_time < 12:
                    failures.append("cinematic [frontier] budget termination reported early")
                # The first-visit tour wall time includes reference-dialog
                # inspection and software-rendered CI. Keep the simulated-time
                # bound above and the bounded checkpoint waits as correctness gates.\n                # Full-loop safety remains independently checked by slamFullRoute.test.ts.
                # The welcome must close itself only after a completed approach and wave.
                cinematic.wait_for_function("() => document.documentElement.dataset.welcomeHandoff === 'greeting-complete'", timeout=45000)
                cinematic.wait_for_function("() => !document.querySelector('.pg-campus-render,.pg-intro-overlay')", timeout=30000)
                final_motion=cinematic.evaluate("window.__auditScenes['humanoid-complete'] || {}")
                displacement=float(final_motion.get("humanoidApproachDisplacementM","-1"))
                performance["humanoid_actual_approach_m"]=displacement
                if not final_motion or final_motion.get("humanoidMotionDecision")!=decision or (decision=="candidate" and abs(displacement-.54)>.015) or (decision=="hold" and abs(displacement)>.015):
                    failures.append(f"cinematic [finale] actual root displacement disagrees with map decision: {decision}, {displacement}")
                if decision=="candidate":
                    try:
                        goal=[float(v) for v in final_motion["humanoidMapGoal"].split(",")]
                        root=[float(v) for v in final_motion["humanoidPosition"].split(",")]
                        if len(goal)!=2 or len(root)!=3 or ((root[0]-goal[0])**2+(root[2]-goal[1])**2)**.5>.025:
                            failures.append("cinematic [finale] actual humanoid position does not reach selected map goal")
                    except (KeyError,ValueError):
                        failures.append("cinematic [finale] missing map-command evidence")
                if not cinematic.get_by_role("heading", name="Panagiota Grosdouli").is_visible():
                    failures.append("cinematic [handoff] professional name missing after automatic welcome")
                if not cinematic.locator(".pg-profile-portrait img").is_visible():
                    failures.append("cinematic [handoff] authentic portrait missing")
                if cinematic.locator(".pg-campus-flight,.pg-live-map,.pg-intro-overlay,.pg-robot-slot,.pg-robot-companion").count():
                    failures.append("cinematic [handoff] unexpected persistent simulation or companion")
                cinematic.screenshot(path=str(TARGET / "05-professional-homepage.png"), full_page=False)
                performance["humanoid_depth_pixels"]=evidence.get("headDepthPixels",0)
                performance["humanoid_visitor_marker_pixels"]=evidence.get("visitorMarkerPixels",0)
                marker_frames=evidence.get("markerTrackFrames",[])
                (TARGET / "humanoid-marker-tracking.json").write_text(json.dumps(marker_frames,indent=2))
                performance["humanoid_marker_observations"]=max((m["observedFrames"] for m in marker_frames),default=0)
                if performance["humanoid_marker_observations"] < 2 or not any(m.get("prediction") for m in marker_frames):
                    failures.append("cinematic [humanoid] no repeated RGB-D marker observations with bounded prediction")
                if not evidence.get("headDepthPixels"):
                    failures.append("cinematic [humanoid] no real dense depth readback")
                if not evidence.get("aerialRangeReadback") or not evidence.get("humanoidSensorReadback"):
                    failures.append("cinematic [sensors] missing live aerial range raster or humanoid camera readback")
                assistant = cinematic.get_by_role("complementary", name="Research assistant")
                assistant.wait_for(state="visible",timeout=10000)
                assistant.get_by_role("button",name="Research assistant · Inspect results").click()
                assistant.get_by_label("Frozen SLAM occupancy and estimated trajectory").wait_for(state="visible")
                for label in ("Explore my diploma thesis", "Explore my research interests", "View my CV", "Explore robotics projects"):
                    link=assistant.get_by_role("link",name=label,exact=False)
                    if not link.is_visible() or not link.get_attribute("href"):
                        failures.append(f"cinematic [assistant] missing navigation action: {label}")
                with cinematic.expect_download() as downloaded:
                    assistant.get_by_role("button",name="Export recorded mission JSON").click()
                mission_file = TARGET / "07-mission-export.json"
                downloaded.value.save_as(str(mission_file))
                exported = json.loads(mission_file.read_text(encoding="utf-8"))
                if exported.get("schema")!="pg-robotics-mission/1" or len(exported.get("map",[]))!=18000 or not exported.get("metrics"):
                    failures.append("cinematic [assistant] incomplete versioned mission export")
                # Retain actual numerical evidence from the downloaded browser export.
                # This is not a hardware test or a synthetic replacement for missing values.
                aerial = exported.get("aerial") or {}
                flight = aerial.get("flight") or {}
                ground = exported.get("metrics") or {}
                landing_error = aerial.get("landingEndpointErrorM")
                if flight.get("contactVerified") is not True or not flight.get("samples"):
                    failures.append("cinematic [assistant] missing physical flight/contact evidence")
                if not isinstance(landing_error,(int,float)) or not math.isfinite(landing_error) or not 0 <= landing_error <= .10:
                    failures.append(f"cinematic [assistant] invalid measured horizontal landing error: {landing_error}")
                performance["mission_export_metrics"] = {
                    "scope": "single rendered simulated mission; no hardware validation",
                    "uav": {**flight,"landingEndpointErrorM":landing_error},
                    "vision": {k:aerial.get(k) for k in ("visualPairsProcessed","visualMatchedPairs","visualUpdates","rgbdTranslationPairs","rgbdVelocityUpdates","localizationEvaluation")},
                    "ugv": {**ground,"positionRmseM":exported.get("rmse"),"observedCells":exported.get("observedCells"),"priorCells":exported.get("priorCells"),"loopClosures":exported.get("loops"),"explorationEnd":exported.get("explorationEnd")},
                    "humanoid": {"decision":exported.get("decision"),"cooperative":exported.get("cooperative"),"renderedApproachM":performance.get("humanoid_actual_approach_m")},
                }
                cinematic.screenshot(path=str(TARGET / "06-research-assistant.png"),full_page=False)
                assistant.get_by_role("button",name="Dismiss research assistant").click()
                assistant.wait_for(state="hidden")
                if cinematic_errors:
                    failures.append(f"cinematic [desktop] JavaScript errors: {cinematic_errors[:3]}")
            except Exception as exc:
                partial_evidence = cinematic.evaluate("window.__auditScenes || {}")
                (TARGET / "cinematic-checkpoints.json").write_text(json.dumps(partial_evidence, indent=2), encoding="utf-8")
                state = cinematic.evaluate("""() => {
                  const host = document.querySelector('.pg-campus-render');
                  return {flight: Boolean(document.querySelector('.pg-flight-skip')),
                    intro: Boolean(document.querySelector('.pg-intro-overlay')),
                    drone: host?.dataset.droneReady || 'missing', humanoid: host?.dataset.icubReady || 'missing',
                    greeting: host?.dataset.humanoidGreeting || 'missing',
                    scene: host?.dataset.storyScene || 'none', stage: host?.dataset.storyStage || 'none',
                    environment: host?.dataset.environmentReady || 'missing', telemetry: host ? {...host.dataset} : null, storage: localStorage.getItem('pg-cinematic-intro-v2')};
                }""")
                failures.append(f"cinematic [desktop] checkpoint {key} interaction exception: {exc}; captured: {list(partial_evidence)}; state: {state}; assets: {cinematic_asset_responses}; failed requests: {cinematic_request_failures[:12]}; errors: {cinematic_errors[:2]}")
            finally:
                cinematic.close()
                if video:
                    try:
                        video.save_as(str(TARGET / "intro-sequence.webm"))
                    except Exception as exc:
                        failures.append(f"cinematic [video] recording could not be saved: {exc}")
                cinematic_context.close()

            # Exercise the entire accelerated experience independently of the 1x research audit.
            preview_page = browser.new_page(viewport={"width": 1280, "height": 800}, reduced_motion="no-preference")
            preview_errors = []
            preview_page.on("pageerror", lambda exc: preview_errors.append(str(exc)))
            preview_page.add_init_script("""(() => {
              const evidence=window.__previewAudit={chapters:{},order:[],started:0,settled:0,mapping:0,mapComplete:0,humanoid:0,greeting:0,scale:null,visualPairsProcessed:0,visualMatchedPairs:0,visualUpdates:0,depthReconstructionReturns:0,visualLate:0,visualInnovationRejected:0,visualInvalid:0,rgbdTranslationPairs:0,rgbdVelocityUpdates:0};
              document.addEventListener('pg-rendered-frame',event=>{
                const host=event.target;
                if(!host?.classList?.contains('pg-campus-render'))return;
                const d=host.dataset,now=performance.now();
                for(const key of ["visualPairsProcessed","visualMatchedPairs","visualUpdates","depthReconstructionReturns","visualLate","visualInnovationRejected","visualInvalid","rgbdTranslationPairs","rgbdVelocityUpdates"])evidence[key]=Math.max(evidence[key],Number(d[key]??0));
                if(d.visualLastObservation){const o=JSON.parse(d.visualLastObservation);evidence.visualObservations??=[];if(evidence.visualObservations.at(-1)?.time!==o.time&&evidence.visualObservations.length<256)evidence.visualObservations.push(o);}
                if(d.aerialLocalizationEvaluation){const evaluation=JSON.parse(d.aerialLocalizationEvaluation);if(evaluation.samples>(evidence.localizationEvaluation?.samples??0))evidence.localizationEvaluation=evaluation;}
                if(d.narrativeChapter && host.closest('.pg-campus-flight')){
                  if(!evidence.started)evidence.started=now;
                  evidence.scale=d.simulationTimeScale;
                  const box=host.closest('.pg-campus-flight').querySelector('.pg-campus-caption');
                  if(box?.getClientRects().length){
                    const n=d.narrativeChapter;
                    if(!evidence.chapters[n])evidence.order.push(n);
                    evidence.chapters[n]={label:box.querySelector(':scope > span').textContent,title:box.querySelector(':scope > strong').textContent,text:box.querySelector(':scope > p').textContent};
                  }
                }
                if(d.landingHandoffReady==='true'&&d.missionPhase==='landed'&&!evidence.settled)evidence.settled=now;
                const overlay=document.querySelector('.pg-intro-overlay');
                if(overlay?.querySelector('.pg-scientific-bridge')?.dataset.cooperative==='true')evidence.cooperativePreview=true;
                if(d.storyScene==='slam'&&overlay&&!evidence.mapping)evidence.mapping=now;
                if(d.storyScene==='slam'&&overlay?.dataset.mapCompleted==='true'&&d.slamRayCount==='0'&&!evidence.mapComplete)evidence.mapComplete=now;
                if(d.storyScene==='humanoid'&&!evidence.humanoid)evidence.humanoid=now;
                if(d.storyScene==='humanoid'&&d.humanoidGreetingComplete==='true'&&!evidence.greeting)evidence.greeting=now;
              });
            })();""")
            try:
                preview_page.goto(origin + "/?view=portfolio", wait_until="domcontentloaded", timeout=25000)
                preview_page.wait_for_function("() => document.documentElement.dataset.cinematicIntroReady === 'true'", timeout=15000)
                # Full numerical mission remains a mandatory independent test without the first-visit time budget.
                if not preview_page.locator(".pg-story-advanced").evaluate("el => el.open"):
                    preview_page.locator(".pg-story-advanced > summary").click()
                preview_page.locator("#world-replay").click(timeout=20000)
                sensor_panel = preview_page.get_by_role("complementary", name="Live simulated aerial sensors")
                sensor_panel.wait_for(state="visible", timeout=25000)
                sensor_bottom = sensor_panel.evaluate("el => el.getBoundingClientRect().bottom")
                caption_top = preview_page.locator(".pg-campus-flight .pg-campus-caption > span").evaluate("el => el.getBoundingClientRect().top")
                if sensor_bottom > caption_top + 1:
                    failures.append("accelerated preview: aerial sensor panel overlaps the chapter caption")
                preview_page.wait_for_function("() => document.documentElement.dataset.welcomeHandoff === 'greeting-complete'", timeout=600000)
                preview_page.wait_for_function("() => !document.querySelector('.pg-campus-render,.pg-intro-overlay')", timeout=30000)
                preview_evidence = preview_page.evaluate("window.__previewAudit")
                if preview_evidence.get("cooperativePreview"):
                    failures.append("accelerated preview: experimental cooperative exploration must not replace the ordinary cinematic SLAM route")
                if preview_evidence.get("scale") != "1.5" or preview_evidence.get("order") != ["1","2","3","4","5"]:
                    failures.append(f"accelerated preview: missing scale or ordered narrative {preview_evidence}")
                if [preview_evidence["chapters"].get(str(i)) for i in range(1,6)] != EXPECTED_FLIGHT_NARRATIVE:
                    failures.append("accelerated preview: historical narrative differs")
                if not 0 < preview_evidence["started"] < preview_evidence["settled"] < preview_evidence["mapping"] < preview_evidence["mapComplete"] < preview_evidence["humanoid"] < preview_evidence["greeting"]:
                    failures.append(f"accelerated preview: incomplete or unordered mission {preview_evidence}")
                performance["accelerated_preview_wall_seconds"] = (preview_evidence["greeting"] - preview_evidence["started"])/1000
                performance["accelerated_preview_visual_pairs"] = preview_evidence["visualPairsProcessed"]
                performance["accelerated_preview_matched_pairs"] = preview_evidence["visualMatchedPairs"]
                performance["accelerated_preview_visual_fusion_updates"] = preview_evidence["visualUpdates"]
                performance["accelerated_aerial_localization_evaluation"]=preview_evidence.get("localizationEvaluation")
                (TARGET / "accelerated-visual-observations.json").write_text(json.dumps(preview_evidence.get("visualObservations",[]),indent=2))
                for key in ("visualLate","visualInnovationRejected","visualInvalid","rgbdTranslationPairs","rgbdVelocityUpdates"):
                    performance["accelerated_preview_"+key]=preview_evidence[key]
                if not preview_evidence["visualUpdates"]:
                    failures.append("accelerated preview: no accepted image-derived velocity observation")
                performance["accelerated_preview_depth_returns"] = preview_evidence["depthReconstructionReturns"]
                if not preview_evidence["visualMatchedPairs"]:
                    failures.append("accelerated preview: no consistent optical-flow tracks in rendered camera frames")
                if not preview_evidence["depthReconstructionReturns"]:
                    failures.append("accelerated preview: no reconstructed depth observations")
                if not preview_page.get_by_role("heading",name="Panagiota Grosdouli",exact=True).is_visible() or preview_errors:
                    failures.append(f"accelerated preview: professional handoff or JS error {preview_errors[:3]}")
                (TARGET / "accelerated-preview-checkpoints.json").write_text(json.dumps(preview_evidence, indent=2))
                preview_page.screenshot(path=str(TARGET / "accelerated-preview-home.png"), full_page=False)
            except Exception as exc:
                failures.append(f"accelerated preview: {exc}; evidence: {preview_page.evaluate('window.__previewAudit || {}')}")
            finally:
                preview_page.close()

            # Independent cooperative exploration gate: a planned target alone
            # is insufficient. Require a reached observed inspection goal.
            cooperative_page = browser.new_page(viewport={"width":1280,"height":800}, reduced_motion="no-preference")
            cooperative_errors = []
            cooperative_page.on("pageerror", lambda exc: cooperative_errors.append(str(exc)))
            cooperative_page.add_init_script("""(() => {
              const evidence=window.__cooperativeExplorationAudit={states:[],completed:0,selected:0,observedColumns:0,depthReturns:0,rangeScans:0,last:{},stages:[],result:null,execution:null,exit:null};
              window.addEventListener('pg-mission-stage-evidence',event=>evidence.stages.push(event.detail));
              window.addEventListener('pg-aerial-prior-evidence',event=>{window.__acceptedAerialPrior=event.detail;});
              window.addEventListener('pg-mission-result',event=>{const r=event.detail;evidence.result={cooperative:r.cooperative??null,independent:r.independent??null,decision:r.decision,priorCells:r.priorCells,scans:r.scans,groundMetrics:r.metrics??null,contactVerified:r.aerial?.flight?.contactVerified??false,landingExecuted:r.aerial?.landingExecuted??false};});
              window.addEventListener('pg-humanoid-route-result',event=>{evidence.execution=event.detail;});
              window.addEventListener('pg-experience-closed',event=>{evidence.exit=event.detail?.reason??'unknown';});
              document.addEventListener('pg-rendered-frame',event=>{
                const host=event.target;
                if(!host?.classList?.contains('pg-campus-render'))return;
                const d=host.dataset,state=d.aerialExplorationState;
                if(state&&evidence.states.at(-1)!==state)evidence.states.push(state);
                evidence.completed=Math.max(evidence.completed,Number(d.aerialExplorationCompletedGoals??0));
                evidence.selected=Math.max(evidence.selected,Number(d.aerialExplorationGoals??0));
                evidence.observedColumns=Math.max(evidence.observedColumns,Number(d.aerialExplorationObservedColumns??0));
                evidence.depthReturns=Math.max(evidence.depthReturns,Number(d.depthReconstructionReturns??0));
                evidence.rangeScans=Math.max(evidence.rangeScans,Number(d.lidarScanCount??0));
                evidence.last={state,reason:d.aerialExplorationReason,pose:d.dronePosition,simulationScale:d.simulationTimeScale,flightProgress:d.flightProgress,landing:JSON.parse(d.landingDiagnostics||'null'),pilotActive:d.pilotActive,landingHoldReason:d.landingHoldReason,footprintScan:JSON.parse(d.landingFootprintScan||'null')};if(d.landingHold&&!evidence.hold)evidence.hold=JSON.parse(d.landingHold);if(d.landingRejection&&!evidence.rejection)evidence.rejection=JSON.parse(d.landingRejection);
              });
            })();""")
            try:
                cooperative_page.goto(origin + "/?view=portfolio",wait_until="domcontentloaded",timeout=25000)
                cooperative_page.wait_for_function("() => document.documentElement.dataset.cinematicIntroReady === 'true'",timeout=15000)
                if not cooperative_page.locator(".pg-story-advanced").evaluate("el => el.open"):
                    cooperative_page.locator(".pg-story-advanced > summary").click()
                cooperative_page.locator("#world-cooperative").click(timeout=20000)
                cooperative_page.wait_for_function("() => window.__cooperativeExplorationAudit.completed > 0",timeout=180000)
                evidence=cooperative_page.evaluate("window.__cooperativeExplorationAudit")
                if not evidence["observedColumns"] or not evidence["rangeScans"] or not evidence["depthReturns"] or "inspect" not in evidence["states"] or evidence["last"].get("simulationScale")!="1":
                    failures.append(f"cooperative exploration: missing actual observations or inspection evidence {evidence}")
                # Do not stop at the first inspected goal. A nominal end-to-end
                # mission must authorize the actual prior, return and execute.
                cooperative_page.wait_for_function("() => window.__cooperativeExplorationAudit.result !== null || window.__cooperativeExplorationAudit.exit !== null || !!window.__cooperativeExplorationAudit.rejection",timeout=600000)
                terminal=cooperative_page.evaluate("window.__cooperativeExplorationAudit")
                result=terminal.get("result") or {}
                plan=result.get("cooperative") or {}
                aerial=next((e for e in reversed(terminal["stages"]) if e.get("robot")=="uav" and e.get("transition")=="aerial-handoff"),{})
                reached=(result.get("independent") or {}).get("frontiersReached",0)
                if aerial.get("outcome")!="accepted" or not result.get("contactVerified") or not result.get("landingExecuted") or plan.get("aerial")!="accepted" or not result.get("priorCells") or plan.get("ground")!="returned" or not isinstance(reached,int) or isinstance(reached,bool) or reached<=0 or plan.get("humanoid")!="planned":
                    failures.append(f"cooperative full mission: nominal handoff or plan unverified {terminal}")
                else:
                    cooperative_page.wait_for_function("() => window.__cooperativeExplorationAudit.execution !== null || window.__cooperativeExplorationAudit.exit !== null",timeout=120000)
                    terminal=cooperative_page.evaluate("window.__cooperativeExplorationAudit")
                    execution=terminal.get("execution") or {}
                    if not (execution.get("steps")==plan.get("steps") and isinstance(execution.get("endpointErrorM"),(int,float)) and 0<=execution["endpointErrorM"]<=.025 and isinstance(execution.get("maxAnkleErrorM"),(int,float)) and 0<=execution["maxAnkleErrorM"]<=.01 and isinstance(execution.get("maxStanceErrorM"),(int,float)) and 0<=execution["maxStanceErrorM"]<=.01 and isinstance(execution.get("maxSoleErrorM"),(int,float)) and 0<=execution["maxSoleErrorM"]<=.01 and execution.get("elapsed",0)>=plan.get("plannedDuration",math.inf) and execution.get("observedStepIndices")==plan.get("steps",0)+1 and execution.get("samples",0)>plan.get("steps",0)):
                        failures.append(f"cooperative full mission: execution missing or outside acceptance limits {terminal}")
                if cooperative_errors:
                    failures.append(f"cooperative exploration: JS errors {cooperative_errors[:3]}")
            except Exception as exc:
                failures.append(f"cooperative end-to-end mission: required checkpoint timed out or failed: {exc}")
            finally:
                evidence=cooperative_page.evaluate("window.__cooperativeExplorationAudit || {}")
                (TARGET / "cooperative-exploration-checkpoints.json").write_text(json.dumps(evidence,indent=2))
                prior = cooperative_page.evaluate("window.__acceptedAerialPrior || null")
                if prior is not None:
                    values = prior.get("values", [])
                    if (prior.get("schema") != "pg-aerial-prior-evidence/1" or prior.get("cols") != 180 or prior.get("rows") != 100 or prior.get("cellSizeUnits") != 5 or prior.get("metersPerUnit") != .012 or len(values) != 18000 or not all(isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v) and -.180001 <= v <= 0 for v in values) or sum(v < 0 for v in values) != prior.get("priorCells")):
                        failures.append("cooperative prior capture: invalid raster")
                    else:
                        prior["testedCommit"] = tested_commit
                        prior["sha256Float32LE"] = hashlib.sha256(struct.pack("<18000f", *values)).hexdigest()
                        (TARGET / "cooperative-aerial-prior.json").write_text(json.dumps(prior, separators=(",", ":")))
                        performance["cooperative_prior_capture"] = {"priorCells": prior["priorCells"], "sha256Float32LE": prior["sha256Float32LE"]}
                performance["cooperative_inspection_goals_reached"]=evidence.get("completed",0)
                performance["cooperative_observed_columns"]=evidence.get("observedColumns",0)
                performance["cooperative_terminal_evidence"]={k:evidence.get(k) for k in ("stages","result","execution","exit","last","rejection")}
                try:
                    cooperative_page.screenshot(path=str(TARGET / "cooperative-exploration.png"),full_page=False,timeout=15000)
                except Exception as exc:
                    failures.append(f"cooperative exploration screenshot: {exc}")
                cooperative_page.close()

            chapters = browser.new_page(viewport={"width": 1440, "height": 900}, reduced_motion="reduce")
            try:
                chapters.goto(origin + "/", wait_until="domcontentloaded", timeout=25000)
                dismiss_initial_intro(chapters)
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

            # Only this targeted loading-cancellation test extends the existing
            # cancellation grace; Lighthouse uses normal production timing.
            opening = browser.new_page(viewport={"width":390,"height":860}, reduced_motion="no-preference")
            opening.add_init_script("""(() => {
              const timeout=window.setTimeout.bind(window);
              window.setTimeout=(fn,ms,...args)=>timeout(fn,ms===450?4000:ms,...args);
            })();""")
            try:
                opening.goto(origin + "/?view=experience",wait_until="domcontentloaded",timeout=25000)
                loading=opening.locator("[data-experience-loading=pending]")
                loading.wait_for(state="visible",timeout=10000)
                if opening.locator(".pg-opening-cover,.pg-mission-opening").count() or not opening.get_by_role("heading",name="Panagiota Grosdouli",exact=True).is_visible() or not opening.get_by_role("img",name="Portrait of Panagiota Grosdouli").is_visible() or opening.locator("#main-content").evaluate("el=>el.inert") or not opening.locator('.pg-professional-actions a[href$="Panagiota_Grosdouli_CV.pdf"], .pg-professional-actions a[href$="/cv"], .pg-professional-actions a[href$="/cv/"]').first.is_visible():
                    failures.append("direct opening: portrait, name and CV must remain available while preparing the scene, without the rejected splash")
                opening.screenshot(path=str(TARGET/"opening-showcase-mobile.png"),full_page=False)
                loading.get_by_role("button",name="Skip to portfolio",exact=False).click(timeout=5000)
                opening.wait_for_function("() => !document.querySelector('.pg-experience-loading,.pg-campus-render,.pg-intro-overlay') && !document.querySelector('#main-content')?.inert",timeout=10000)
                if not opening.get_by_role("heading",name="Panagiota Grosdouli",exact=True).is_visible():
                    failures.append("opening showcase: professional handoff unavailable")
            except Exception as exc:
                failures.append(f"opening showcase: {exc}")
            finally:
                opening.close()

            # Keep the professional page usable even after the WebGL host has
            # mounted, but before its first display render. Delay only the
            # real campus asset in this isolated startup regression.
            pending_scene = browser.new_page(viewport={"width":390,"height":860}, reduced_motion="no-preference")
            pending_scene.add_init_script("""(() => {
              const fetchAsset=window.fetch.bind(window);
              window.fetch=(input,init)=>{
                const url=typeof input==='string'?input:input instanceof URL?input.href:input.url;
                if(url.endsWith('/media/duth-ece-footprint.geojson'))
                  return new Promise((resolve,reject)=>setTimeout(()=>fetchAsset(input,init).then(resolve,reject),12000));
                return fetchAsset(input,init);
              };
            })();""")
            try:
                pending_scene.goto(origin + "/?view=experience",wait_until="domcontentloaded",timeout=25000)
                pending_scene.locator(".pg-campus-flight[data-first-visit] .pg-campus-render").wait_for(state="attached",timeout=25000)
                pending_scene.wait_for_function("""() => {
                  const flight=document.querySelector('.pg-campus-flight[data-first-visit]');
                  const host=flight?.querySelector('.pg-campus-render');
                  return host?.dataset.startupState==='awaiting-campus-assets' && host.dataset.firstFrameReady!=='true';
                }""",timeout=10000)
                if pending_scene.locator(".pg-campus-flight").is_visible() or pending_scene.locator("#main-content").evaluate("el=>el.inert") or not pending_scene.get_by_role("heading",name="Panagiota Grosdouli",exact=True).is_visible():
                    failures.append("first-frame startup: empty flight overlay obscures or locks portfolio")
                pending_scene.locator(".pg-experience-loading .pg-loading-skip").click(timeout=5000)
                pending_scene.wait_for_function("() => !document.querySelector('.pg-campus-flight,.pg-campus-render,.pg-experience-loading,.pg-intro-overlay') && !document.querySelector('#main-content')?.inert",timeout=15000)
            except Exception as exc:
                failures.append(f"first-frame startup regression: {exc}")
            finally:
                pending_scene.close()

            # Test the explicit profile and the shareable guided preview on desktop and mobile, then verify resource cleanup.
            for name, width in (("desktop", 1440), ("mobile", 390)):
                page = browser.new_page(viewport={"width": width, "height": 860}, device_scale_factor=2 if name=="mobile" else 1, reduced_motion="no-preference")
                page_errors = []
                page.on("pageerror", lambda exc: page_errors.append(str(exc)))
                try:
                    # The explicit professional URL must remain interactive without 3D.
                    page.goto(origin + "/?view=portfolio", wait_until="domcontentloaded", timeout=25000)
                    page.wait_for_function("() => document.documentElement.dataset.cinematicIntroReady === 'true'", timeout=10000)
                    page.wait_for_timeout(1500)
                    if page.locator("html[data-cinematic-auto-started=true],.pg-experience-loading,.pg-campus-render,.pg-intro-overlay,.pg-reduced-summary").count() or page.locator("#main-content").evaluate("el=>el.inert"):
                        failures.append(f"{name} professional entry: unsolicited simulation or inert portfolio")
                    if not page.locator('.pg-professional-actions a[href$="Panagiota_Grosdouli_CV.pdf"], .pg-professional-actions a[href$="/cv"], .pg-professional-actions a[href$="/cv/"]').first.is_visible() or not page.locator("#world-story").is_enabled():
                        failures.append(f"{name} professional entry: CV or simulation choice unavailable")
                    premature_assets=page.evaluate("""() => performance.getEntriesByType('resource').filter(e=>/\\/(models|env)\\//.test(new URL(e.name).pathname)).map(e=>e.name)""")
                    if premature_assets:
                        failures.append(f"{name} professional entry: unsolicited 3D assets {premature_assets}")
                    if page.locator("link[data-mission-styles]").count() or page.evaluate("() => performance.getEntriesByType('resource').some(e=>e.name.includes('/mission-scene-'))"):
                        failures.append(f"{name} professional entry: scene CSS loaded before launch")
                    page.screenshot(path=str(TARGET / f"professional-entry-{name}.png"),full_page=False)
                    # The explicit guided URL launches the simulation; the ordinary homepage remains profile-first.
                    page.goto(origin + "/?view=experience", wait_until="domcontentloaded", timeout=25000)
                    page.wait_for_function("() => document.documentElement.dataset.cinematicIntroReady === 'true'", timeout=10000)
                    if page.locator("html[data-cinematic-auto-started=true]").count()!=1:
                        failures.append(f"{name} first visit: automatic simulation missing")
                    initial_state = wait_for_automatic_preview(page)
                    (TARGET / f"first-visit-outcome-{name}.json").write_text(json.dumps({"outcome": initial_state}, indent=2))
                    if initial_state == "rendered":
                        page.wait_for_function("() => document.querySelector('.pg-campus-flight .pg-campus-render')?.dataset.firstFrameReady==='true' && document.querySelector('#main-content')?.inert",timeout=5000)
                    dismiss_initial_intro(page)
                    page.reload(wait_until="domcontentloaded", timeout=25000)
                    page.wait_for_function("() => document.documentElement.dataset.cinematicIntroReady === 'true'", timeout=10000)
                    if page.locator("html[data-cinematic-auto-started=true],.pg-experience-loading,.pg-campus-render,.pg-intro-overlay,.pg-reduced-summary").count():
                        failures.append(f"{name} first visit: intro reopened after dismissal and reload")
                    # Explicit replay is not subject to the automatic time/load
                    # budget. Require real WebGL raster evidence on every device.
                    if not page.locator(".pg-story-advanced").evaluate("el => el.open"):
                        page.locator(".pg-story-advanced > summary").click()
                    page.locator("#world-replay").click(timeout=20000)
                    page.locator(".pg-campus-flight .pg-flight-skip").wait_for(state="visible",timeout=25000)
                    if not page.locator("link[data-mission-styles]").evaluate("el=>!!el.sheet"):
                        failures.append(f"{name} explicit launch: scene CSS missing")
                    clarity = read_campus_clarity(page)
                    (TARGET / f"campus-raster-{name}.json").write_text(json.dumps(clarity,indent=2))
                    floor=min(1.5,max(1,clarity["dpr"]))
                    if clarity["width"]+1 < clarity["cssWidth"]*floor or clarity["height"]+1 < clarity["cssHeight"]*floor or clarity["ratio"]+0.001<floor:
                        failures.append(f"{name} campus: undersampled display raster {clarity}")
                    native=max(1,clarity["dpr"])
                    if clarity["limitWidth"]>0 and clarity["limitHeight"]>0:
                        native=min(native,clarity["limitWidth"]/clarity["cssWidth"],clarity["limitHeight"]/clarity["cssHeight"])
                    # Keep the original floor gate above; independently require actual
                    # native/hardware-bounded backing pixels, not just a declared DPR.
                    tolerance=max(2,clarity["dpr"]+1)
                    if clarity["drawingBufferWidth"] is None or clarity["drawingBufferHeight"] is None or clarity["drawingBufferWidth"]+tolerance < clarity["cssWidth"]*native or clarity["drawingBufferHeight"]+tolerance < clarity["cssHeight"]*native or clarity["ratio"]+0.001<native:
                        failures.append(f"{name} campus: native drawing buffer mismatch {clarity}")
                    if clarity["clarity"]!="sharp-no-fog-no-defocus" or "depth of field" in (clarity["effects"] or "") or any("blur(" in layer["filter"] or "blur(" in layer["backdropFilter"] for layer in clarity["layers"]):
                        failures.append(f"{name} campus: unintended scene blur {clarity}")
                    page.screenshot(path=str(TARGET / f"explicit-preview-simulation-{name}.png"), full_page=False)
                    page.locator(".pg-campus-flight .pg-flight-skip").evaluate("el => el.click()")
                    page.wait_for_function("() => !document.querySelector('.pg-experience-loading,.pg-campus-flight,.pg-campus-render,.pg-intro-overlay,.pg-reduced-summary') && !document.querySelector('#main-content')?.inert", timeout=20000)
                    if not page.locator('.pg-professional-actions a[href$="Panagiota_Grosdouli_CV.pdf"], .pg-professional-actions a[href$="/cv"], .pg-professional-actions a[href$="/cv/"]').first.is_visible():
                        failures.append(f"{name} first visit: CV action unavailable after skip")
                    page.get_by_role("heading", name="Panagiota Grosdouli").wait_for(state="visible")
                    page.locator(".pg-profile-portrait img").wait_for(state="visible")
                    if page.locator(".pg-campus-flight,.pg-campus-render,.pg-live-map,.pg-intro-overlay,.pg-robot-slot,.pg-robot-companion,canvas").count():
                        failures.append(f"portfolio [{name}] unnecessary simulation persisted")
                    if not page.get_by_text("Electrical & Computer Engineer", exact=True).is_visible():
                        failures.append(f"portfolio [{name}] professional title is missing")
                    page.screenshot(path=str(TARGET / f"portfolio-home-{name}.png"), full_page=False, animations="disabled")
                    if page_errors:
                        failures.append(f"portfolio [{name}] JavaScript errors: {page_errors[:2]}")
                except Exception as exc:
                    failures.append(f"portfolio [{name}] interaction exception: {exc}")
                finally:
                    page.close()

            # Accelerate only the onboarding deadline for a focused lifecycle regression.
            # The full mission and its physics are tested independently above.
            budget_page = browser.new_page(viewport={"width":1280,"height":800}, reduced_motion="no-preference")
            budget_page.add_init_script("""(() => {
              const timeout=window.setTimeout.bind(window);
              window.setTimeout=(fn,ms,...args)=>timeout(fn,ms===60000?1000:ms,...args);
            })();""")
            try:
                budget_page.goto(origin + "/?view=experience",wait_until="domcontentloaded",timeout=25000)
                budget_page.wait_for_function("() => document.documentElement.dataset.previewBudgetOutcome === 'partial-time-budget'",timeout=25000)
                budget_page.get_by_role("dialog",name="A journey through robotics").wait_for(state="visible",timeout=10000)
                if budget_page.locator(".pg-campus-render,.pg-campus-flight,.pg-intro-overlay").count():
                    failures.append("preview deadline: renderer not removed")
                if budget_page.locator("html[data-welcome-handoff=greeting-complete]").count():
                    failures.append("preview deadline: interrupted mission reported as completed")
                budget_page.get_by_role("button",name="Continue to portfolio").click()
                budget_page.get_by_role("heading",name="Panagiota Grosdouli",exact=True).wait_for(state="visible")
                if budget_page.locator("#main-content").evaluate("el=>el.inert"):
                    failures.append("preview deadline: portfolio remained inert")
            except Exception as exc:
                failures.append(f"preview deadline: {exc}")
            finally:
                budget_page.close()

            # A fresh visitor may explicitly bypass autoplay, e.g. from a CV link.
            direct = browser.new_page(viewport={"width":1280,"height":800}, reduced_motion="no-preference")
            try:
                direct.goto(origin + "/?view=portfolio",wait_until="domcontentloaded",timeout=25000)
                direct.wait_for_function("() => document.documentElement.dataset.cinematicIntroReady === 'true'",timeout=10000)
                if direct.locator("html[data-cinematic-auto-started=true],.pg-experience-loading,.pg-campus-flight,.pg-intro-overlay").count():
                    failures.append("direct professional link unexpectedly launched simulation")
                if not direct.locator('.pg-professional-actions a[href$="Panagiota_Grosdouli_CV.pdf"], .pg-professional-actions a[href$="/cv"], .pg-professional-actions a[href$="/cv/"]').first.is_visible():
                    failures.append("direct professional link: CV unavailable")
            finally:
                direct.close()

            # A reduced-motion visitor sees an accessible text summary rather than
            # being forced through moving 3D scenes. Replay can open the same summary.
            reduced = browser.new_page(viewport={"width": 390, "height": 844}, reduced_motion="reduce")
            try:
                reduced.goto(origin + "/?view=experience", wait_until="domcontentloaded", timeout=25000)
                reduced.wait_for_function("() => document.documentElement.dataset.cinematicIntroReady === 'true'", timeout=10000)
                if reduced.locator(".pg-campus-flight,.pg-reduced-summary").count():
                    failures.append("professional mode: reduced-motion homepage opened an unsolicited modal")
                if not reduced.locator(".pg-story-advanced").evaluate("el => el.open"):
                    reduced.locator(".pg-story-advanced > summary").click()
                reduced.locator("#world-replay").click()
                reduced.get_by_role("dialog", name="A journey through robotics").wait_for(state="visible", timeout=8000)
                if reduced.locator(".pg-campus-render, .pg-campus-flight").count():
                    failures.append("cinematic [reduced-motion] 3D renderer started despite reduced-motion preference")
                transcript = reduced.locator(".pg-reduced-summary li").evaluate_all("""items => items.map(item => ({
                    label:item.querySelector('.pg-transcript-label').textContent,
                    title:item.querySelector('strong').textContent,
                    text:item.querySelector('p').textContent
                }))""")
                if transcript != EXPECTED_FLIGHT_NARRATIVE:
                    failures.append(f"cinematic [reduced-motion] exact transcript mismatch: {transcript!r}")
                # Goal changes must change the links, not start a renderer.
                intent_picker = reduced.get_by_role("dialog", name="A journey through robotics").get_by_role("combobox", name="Your portfolio interest")
                intent_picker.select_option("engineering")
                guided_link = reduced.get_by_role("dialog", name="A journey through robotics").get_by_role("link", name="See my industry experience", exact=False)
                if not guided_link.is_visible() or not (guided_link.get_attribute("href") or "").endswith("/about#industry-heading") and not (guided_link.get_attribute("href") or "").endswith("/about/#industry-heading"):
                    failures.append("visitor guidance: engineering destination missing after changing interest")
                if reduced.locator(".pg-campus-render,.pg-campus-flight").count():
                    failures.append("visitor guidance: changing interest unexpectedly started graphics")
                intent_picker.select_option("recruitment")
                if not reduced.get_by_role("dialog", name="A journey through robotics").get_by_role("link", name="View my CV", exact=False).is_visible():
                    failures.append("visitor guidance: CV destination missing after changing interest")
                transcript_panel = reduced.locator(".pg-reduced-summary > div")
                if not transcript_panel.evaluate("el => el.scrollWidth <= el.clientWidth + 3"):
                    failures.append("cinematic [reduced-motion] transcript horizontally overflows")
                reduced.get_by_role("button", name="Continue to portfolio").scroll_into_view_if_needed()
                if not reduced.get_by_role("button", name="Continue to portfolio").is_visible():
                    failures.append("cinematic [reduced-motion] continuation is not visible")
                transcript_panel.evaluate("el => {el.scrollTop=0}")
                reduced.screenshot(path=str(TARGET / "06-reduced-motion-introduction.png"), full_page=False)
                reduced.get_by_role("button", name="Continue to portfolio").click()
                reduced.get_by_role("dialog", name="A journey through robotics").wait_for(state="hidden")
                if not reduced.locator(".pg-story-advanced").evaluate("el => el.open"):
                    reduced.locator(".pg-story-advanced > summary").click()
                reduced.locator("#world-replay").click()
                reduced.get_by_role("dialog", name="A journey through robotics").wait_for(state="visible")
            except Exception as exc:
                failures.append(f"cinematic [reduced-motion] interaction exception: {exc}")
            finally:
                reduced.close()

            # When WebGL is denied, the 2D computational SLAM story remains usable
            # and the professional homepage remains available without WebGL.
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
                fallback.goto(origin + "/?view=experience", wait_until="domcontentloaded", timeout=25000)
                fallback.wait_for_function("() => document.documentElement.dataset.cinematicIntroReady === 'true'", timeout=15000)
                if fallback.locator("html[data-cinematic-auto-started=true]").count()!=1:
                    failures.append("WebGL fallback: first visit did not launch automatically")
                fallback.get_by_role("heading", name="Mapping the unseen").wait_for(state="visible", timeout=25000)
                fallback.get_by_role("status").filter(has_text="3D rendering is unavailable").wait_for(state="visible",timeout=10000)
                fallback.locator(".pg-live-map canvas").wait_for(state="visible")
                fallback.screenshot(path=str(TARGET / "07-webgl-fallback.png"), full_page=False)
                fallback.get_by_role("button", name="Continue to portfolio").click()
                fallback.wait_for_function("() => !document.querySelector('.pg-campus-render')", timeout=5000)
                fallback.get_by_role("heading", name="Panagiota Grosdouli").wait_for(state="visible")
                if fallback.locator(".pg-robot-companion,.pg-robot-slot,canvas").count():
                    failures.append("WebGL fallback left unnecessary graphics on homepage")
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
