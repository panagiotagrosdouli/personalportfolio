"""Verify automatic excerpt, pause, same-session resume and safe exit."""
import json
import os
import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROME_PATH"),
                                 args=["--enable-unsafe-swiftshader", "--use-angle=swiftshader"])
    page = browser.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.add_init_script("""window.samples = [];
        document.addEventListener('pg-rendered-frame', ({target})=>{
          const d=target.dataset;
          samples.push({wall:performance.now(),time:+d.flightPhysicsSeconds,
            position:d.dronePosition,rgb:+d.downwardRgbSeconds,range:+d.lastRangeReturnSeconds,
            voxels:+d.pointCloudSamples,scans:+d.lidarScanCount,visualUpdates:+d.visualUpdates});
        });""")
    page.goto(sys.argv[1])
    modal = page.locator(".pg-flight-pause[open]")
    page.wait_for_function("document.documentElement.dataset.previewBudgetOutcome", timeout=65000)
    assert page.evaluate("document.documentElement.dataset.previewBudgetOutcome") == "sensor-excerpt", page.evaluate("[document.documentElement.dataset.previewBudgetOutcome,samples.at(-1)]")
    modal.wait_for(timeout=3000)
    assert page.evaluate("document.documentElement.dataset.previewBudgetOutcome") == "sensor-excerpt"
    assert page.evaluate("document.activeElement.closest('dialog')?.open")
    before = page.evaluate("samples.at(-1)")
    assert before['time'] >= 10 and before['voxels'] > 0 and before['scans'] >= 2
    assert 0 <= before['time'] - before['rgb'] <= 1.35
    assert 0 <= before['time'] - before['range'] <= .24
    if len(sys.argv) > 2:
        page.screenshot(path=sys.argv[2])
    page.evaluate("window.originalView=document.querySelector('.pg-campus-render canvas')")
    page.wait_for_timeout(1500)
    assert page.evaluate("samples.at(-1)") == before
    modal.get_by_role("button", name="Resume flight").click()
    page.wait_for_function("samples.at(-1).time > " + str(before["time"]) + "+0.5")
    assert page.evaluate("originalView && originalView===document.querySelector('.pg-campus-render canvas')")
    after = page.evaluate("samples.find(s=>s.wall>" + str(before['wall']) + ")")
    assert after["time"] == before["time"] and after["position"] == before["position"]
    page.keyboard.press("Escape")
    page.wait_for_function("!document.querySelector('.pg-campus-flight') && !document.querySelector('#main-content').inert")
    assert not errors, errors
    print(json.dumps(dict(browser=browser.version, paused=before, resumed=after,
                          exit=True, errors=errors)))
    browser.close()
