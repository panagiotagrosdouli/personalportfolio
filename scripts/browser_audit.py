Õø¥yÈZžãX§±êíŠ‰ìû^ÝzW­Š‰ì#!/usr/bin/env python3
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
SIZES = {"small-mobile": 320, "mobile": 390, "tablet": 768, "tablet-landscape": 1024, "laptop": 1280, "desktop": 1440, "wide": 1920}
PUBLIC_PROJECTS = {"safecrossai", "dynnav"}
EXCLUDED_PROJECTS = {
    "aegis-vio", "adaptive-multimodal-slam", "openuwoc-ai", "urban-segmentation-delivery-robot",
    "risk-aware-uav-return-to-home", "real-time-driving-scene-segmentation", "neuromorphic-robot-snn",
    "formula-1-race-simulation", "uncertainty-aware-navigation", "aether",
}
CAPTURE = {
    "/": "home",
    "/projects/": "projects",
    "/research/": "research",
    "/about/": "about",
    "/cv/": "cv",
    "/contact/": "contact",
    "/projects/safecrossai/": "safecrossai",
    "/projects/dynnav/": "dynnav",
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
    for excluded in EXCLUDED_PROJECTS:
        if (OUT / "projects" / excluded).exists():
            raise AssertionError(f"Excluded project route was emitted: /projects/{excluded}")
    generated_project_routes = {path.name for path in (OUT / "projects").iterdir() if path.is_dir()}
    if generated_project_routes != PUBLIC_PROJECTS | {"diploma-thesis"}:
        raise AssertionError(f"Unexpected generated project routes: {sorted(generated_project_routes)}")
    published_project_media = {path.name for path in (OUT / "project-media").glob("*")}
    if published_project_media != {"dynnav-routes.png", "dynnav-returnability.png"}:
        raise AssertionError(f"Unexpected project media in static export: {sorted(published_project_media)}")
    tested_commit = os.environ.get("TESTED_COMMIT", "local-unverified-commit")
    handler = partial(LocalHandler, directory=str(OUT))
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    origin = f"http://127.0.0.1:{server.server_port}/personalportfolio"
    routes = routes_from_sitemap()
    failures: list[str] = []
    summary: list[dict[str, object]] = []
    page_count = 0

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
                    errors: list[str] = []
                    page.on("pageerror", lambda exc: errors.append(str(exc)))
                    response = None
                    try:
                        response = page.goto(origin + route, wait_until="domcontentloaded", timeout=25000)
                        page.wait_for_timeout(170)
                        # Do not let an offscreen lazy image hold up the whole route matrix.
                        # Loaded images are decoded before capture; incomplete images are
                        # checked below and remain visible as browser-rendered placeholders.
                        page.locator("img").evaluate_all("(imgs) => Promise.all(imgs.filter(img => img.complete && img.naturalWidth > 0).map(img => img.decode().catch(() => undefined)))")
                        status = response.status if response else 0
                        h1 = page.locator("h1").count()
                        title = page.title()
                        if "the magic of panagiota" in page.locator("html").inner_html().lower():
                            failures.append(f"{route} [{width}] retired branding remains in page text or metadata")
                        rendered = page.locator("body").inner_text().lower()
                        for excluded in ("aegis-vio", "adaptive multi-modal slam", "uncertainty-aware navigation", "openuwoc-ai", "aether"):
                            if excluded in rendered or excluded in title.lower():
                                failures.append(f"{route} [{width}] excluded research content is visible: {excluded}")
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
                        if route == "/" and page.locator(".pg-campus-flight").count() != 0:
                            failures.append(f"{route} [{width}] robotics experience launched before visitor activation")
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
                        page.get_by_role("button", name="Search portfolio").click()
                        dialog.wait_for(state="visible")
                        dialog.get_by_role("textbox", name="Find a page").fill("DynNav")
                        if not dialog.get_by_role("link", name="DynNav", exact=True).is_visible():
                            failures.append(f"{route} [{width}] DynNav is missing from portfolio search")
                        page.keyboard.press("Escape")
                        dialog.wait_for(state="hidden")
                        page.get_by_role("button", name="Ask about this portfolio", exact=True).click()
                        dialog.wait_for(state="visible")
                        dialog.get_by_role("textbox", name="Ask a question").fill("thesis grade")
                        dialog.get_by_role("button", name="Ask", exact=True).click()
                        if not dialog.get_by_text("The diploma thesis was graded 10/10.", exact=True).is_visible():
                            failures.append(f"{route} [{width}] documented answer missing")
                        page.keyboard.press("Escape")
                        dialog.wait_for(state="hidden")
                        page.get_by_role("button", name="Search portfolio").click()
                        dialog.wait_for(state="visible")
                        dialog.get_by_role("textbox", name="Find a page").fill("AEGIS-VIO")
                        if dialog.get_by_role("link").count() != 0:
                            failures.append(f"{route} [{width}] search exposes an excluded project")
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
                        summary.append({"route": route, "viewport": width, "http": status, "h1": h1, "overflow_px": max(scroll_width-viewport_width,0), "page_errors": len(errors), "broken_images": len(broken_images)})
                        page_count += 1
                    except Exception as exc:
                        failures.append(f"{route} [{width}] browser exception: {exc}")
                    finally:
                        page.close()
            for route, label in (("/", "home"), ("/projects/dynnav/", "dynnav")):
                page = browser.new_page(viewport={"width": 844, "height": 390}, device_scale_factor=1, reduced_motion="reduce")
                try:
                    response = page.goto(origin + route, wait_until="domcontentloaded", timeout=25000)
                    if not response or response.status != 200:
                        failures.append(f"{route} [mobile landscape] HTTP {response.status if response else 0}")
                    width = page.evaluate("document.documentElement.scrollWidth")
                    if width > 847:
                        failures.append(f"{route} [mobile landscape] horizontal overflow: {width} > 844")
                    page.screenshot(path=str(TARGET / f"{label}-mobile-landscape.png"), full_page=True, animations="disabled")
                except Exception as exc:
                    failures.append(f"{route} [mobile landscape] browser exception: {exc}")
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
            # widths, then verify both its manual controls and the Rosie playback.
            for name, width in (("desktop", 1440), ("mobile", 390)):
                page = browser.new_page(viewport={"width": width, "height": 860}, device_scale_factor=1, reduced_motion="no-preference")
                errors: list[str] = []
                page.on("pageerror", lambda exc: errors.append(str(exc)))
                try:
                    response = page.goto(origin + "/", wait_until="domcontentloaded", timeout=25000)
                    if not response or response.status != 200:
                        failures.append(f"robotics [{name}] homepage did not return HTTP 200")
                    page.get_by_role("button", name="Explore my robotics world").click()
                    page.locator(".pg-campus-flight").wait_for(state="visible")
                    page.wait_for_timeout(700)
                    page.screenshot(path=str(TARGET / f"robotics-flight-1-{name}.png"), full_page=False, animations="disabled")
                    # The 3D model can finish its intro asynchronously while its
                    # assets load. Use synchronous DOM clicks and accept a flight
                    # that has already transitioned to the SLAM chapter.
                    pause_state = page.evaluate("""() => {
                      const button = document.querySelector('.pg-flight-pause');
                      if (!button) return 'ended';
                      button.click();
                      return 'clicked';
                    }""")
                    if pause_state == "clicked":
                        page.wait_for_timeout(120)
                        paused = page.evaluate("""() => {
                          const button = document.querySelector('.pg-flight-pause');
                          return !button || button.getAttribute('aria-pressed') === 'true';
                        }""")
                        if not paused:
                            failures.append(f"robotics [{name}] flight pause state did not update")
                        page.screenshot(path=str(TARGET / f"robotics-flight-paused-{name}.png"), full_page=False, animations="disabled")
                        page.evaluate("""() => {
                          const button = document.querySelector('.pg-flight-pause');
                          if (button && button.textContent.includes('Resume')) button.click();
                        }""")
                    page.wait_for_timeout(1900)
                    page.screenshot(path=str(TARGET / f"robotics-flight-3-{name}.png"), full_page=False, animations="disabled")
                    page.wait_for_timeout(1900)
                    page.screenshot(path=str(TARGET / f"robotics-flight-5-{name}.png"), full_page=False, animations="disabled")
                    page.locator(".pg-intro-overlay").wait_for(state="visible", timeout=12000)
                    page.get_by_role("heading", name="Beyond the Map").wait_for(state="visible", timeout=3000)
                    if not page.get_by_text("SYNTHETIC 2D SLAM", exact=False).is_visible():
                        failures.append(f"robotics [{name}] SLAM diagnostics are not visible")
                    page.screenshot(path=str(TARGET / f"robotics-slam-{name}.png"), full_page=False, animations="disabled")
                    # Keep the simulation open while checking its controls. The
                    # autonomous route can finish on its own on faster machines.
                    manual = page.evaluate("""() => {
                      const button = [...document.querySelectorAll('.pg-intro-bottom button')]
                        .find(candidate => candidate.textContent.includes('Drive simulation'));
                      if (!button) return false;
                      button.click();
                      return true;
                    }""")
                    if manual:
                        page.wait_for_function("""() => [...document.querySelectorAll('.pg-intro-bottom button')]
                          .some(button => button.textContent.includes('Autonomous demo'))""", timeout=3000)
                    if not manual or not page.get_by_role("button", name="Autonomous demo").is_visible():
                        failures.append(f"robotics [{name}] manual driving toggle failed")
                    opened = page.evaluate("""() => {
                      const button = document.querySelector('.pg-intro-top button');
                      if (!button) return false;
                      button.click();
                      return true;
                    }""")
                    if not opened:
                        failures.append(f"robotics [{name}] portfolio shortcut disappeared before activation")
                    page.get_by_role("button", name="Meet me").wait_for(state="visible")
                    mission = page.get_by_role("heading", name="Engineering, in motion.")
                    mission.scroll_into_view_if_needed()
                    play = page.get_by_role("button", name="Pause motion")
                    play.wait_for(state="visible", timeout=15000)
                    page.locator(".pg-model-status").wait_for(state="hidden", timeout=15000)
                    page.wait_for_timeout(1200)
                    page.screenshot(path=str(TARGET / f"robotics-arm-{name}.png"), full_page=False, animations="disabled")
                    page.get_by_role("button", name="Exit robotics experience").click()
                    page.wait_for_timeout(200)
                    if page.locator(".pg-campus-flight").count() != 0:
                        failures.append(f"robotics [{name}] exit did not dispose the optional 3D experience")
                    if errors:
                        failures.append(f"robotics [{name}] JavaScript errors: {errors[:2]}")
                except Exception as exc:
                    failures.append(f"robotics [{name}] interaction exception: {exc}")
                finally:
                    page.close()
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
    record = {
        "tested_commit": tested_commit,
        "routes": len(routes),
        "viewport_count": len(SIZES),
        "page_loads": page_count,
        "screenshots": sorted(x.name for x in TARGET.glob("*.png")),
        "failures": failures,
        "checks": summary,
        "scope": "chromium static export smoke; not a Lighthouse audit or external link availability guarantee",
    }
    (TARGET / "audit.json").write_text(json.dumps(record, indent=2), encoding="utf-8")
    (TARGET / "TESTED_COMMIT.txt").write_text(tested_commit + "\n", encoding="utf-8")
    print(json.dumps({key: record[key] for key in ["tested_commit","routes","viewport_count","page_loads","screenshots","failures"]}, indent=2))
    return 1 if failures else 0


if __name__ == "__main__":
    raise SystemExit(main())
