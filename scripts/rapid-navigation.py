"""Run against a locally served static export. No idle waits between route changes."""
import os
import sys
from playwright.sync_api import sync_playwright

ROUTES = ("", "creative/", "contact/", "projects/", "about/", "research/",
          "cv/", "projects/safecrossai/", "projects/diploma-thesis/", "projects/duth-campus-simulation/")
BASE = sys.argv[1].rstrip("/") + "/"
errors = []
with sync_playwright() as pw:
    for engine in (pw.chromium, pw.firefox, pw.webkit):
        options = {}
        if engine == pw.chromium and os.environ.get("CHROME_PATH"):
            options["executable_path"] = os.environ["CHROME_PATH"]
        browser = engine.launch(**options)
        for width in (360, 390, 768, 1024, 1440):
            page = browser.new_page(viewport={"width": width, "height": 844}, reduced_motion="reduce")
            page.on("pageerror", lambda error: errors.append((engine.name, width, str(error))))
            for route in ROUTES:
                response = page.goto(BASE + route, wait_until="load")
                if not response or response.status != 200 or page.locator("h1").count() != 1:
                    errors.append((engine.name, width, route, "missing route or title"))
                if page.evaluate("document.documentElement.scrollWidth > innerWidth"):
                    errors.append((engine.name, width, route, "overflow"))
            page.close()
        page = browser.new_page(viewport={"width": 390, "height": 844}, reduced_motion="reduce")
        page.on("pageerror", lambda error: errors.append((engine.name, "interaction", str(error))))
        page.goto(BASE + "?view=portfolio")
        page.wait_for_function("document.documentElement.dataset.cinematicIntroReady === 'true'")
        menu = page.locator(".folio-nav-menu")
        menu.click()
        page.locator('#mobile-nav:not([hidden])').wait_for()
        page.keyboard.press("Escape")
        page.locator("#mobile-nav[hidden]").wait_for(state="attached")
        if not menu.evaluate("el => el === document.activeElement"):
            errors.append((engine.name, "menu focus"))
        theme = page.locator(".theme-toggle").first
        old = theme.get_attribute("aria-pressed")
        theme.click()
        if theme.get_attribute("aria-pressed") == old:
            errors.append((engine.name, "theme did not change"))
        theme.click()
        menu.click()
        page.locator('#mobile-nav a[href$="/cv"],#mobile-nav a[href$="/cv/"]').first.click()
        page.wait_for_url("**/cv/**", timeout=8000)
        page.go_back()
        page.wait_for_url("**/?view=portfolio", timeout=8000)
        print(engine.name, browser.version, "45 route checks and menu, theme, CV, back", flush=True)
        browser.close()
if errors:
    raise SystemExit(str(errors))
