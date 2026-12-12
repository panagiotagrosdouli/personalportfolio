"""Verify automatic flight continues past the real sensor milestone without a modal."""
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
          const sample={wall:performance.now(),time:+d.flightPhysicsSeconds,
            position:d.dronePosition,rgb:+d.downwardRgbSeconds,range:+d.lastRangeReturnSeconds,
            voxels:+d.pointCloudSamples,scans:+d.lidarScanCount,visualUpdates:+d.visualUpdates,
            paused:!!document.querySelector('.pg-flight-pause[open]') || d.flightPaused==='true'};
          samples.push(sample);
          queueMicrotask(()=>{
            sample.paused=sample.paused||!!document.querySelector('.pg-flight-pause[open]')||d.flightPaused==='true';
            if(document.documentElement.dataset.previewBudgetOutcome==='sensor-observed'&&!window.milestone){
              window.milestone=sample;window.originalView=target.querySelector('canvas');
            }
          });
        });""")
    page.goto(sys.argv[1])
    page.wait_for_function("document.documentElement.dataset.previewBudgetOutcome", timeout=65000)
    assert page.evaluate("document.documentElement.dataset.previewBudgetOutcome") == "sensor-observed", page.evaluate("[document.documentElement.dataset.previewBudgetOutcome,samples.at(-1)]")
    page.wait_for_function("!!window.milestone")
    before = page.evaluate("window.milestone")
    assert before['time'] >= 10 and before['voxels'] > 0 and before['scans'] >= 2
    assert 0 <= before['time'] - before['rgb'] <= 1.35
    assert 0 <= before['time'] - before['range'] <= .24
    page.wait_for_function("samples.at(-1).time > window.milestone.time+0.5 && samples.at(-1).position !== window.milestone.position", timeout=20000)
    after = page.evaluate("samples.at(-1)")
    assert page.evaluate("originalView && originalView===document.querySelector('.pg-campus-render canvas')")
    assert page.evaluate("!samples.some(s=>s.paused) && !document.querySelector('.pg-flight-pause[open]')")
    if len(sys.argv) > 2:
        page.screenshot(path=sys.argv[2])
    page.locator(".pg-campus-flight .pg-flight-skip").click()
    page.wait_for_function("!document.querySelector('.pg-campus-flight') && !document.querySelector('#main-content').inert")
    assert not errors, errors
    print(json.dumps(dict(browser=browser.version, milestone=before, continued=after,
                          exit=True, errors=errors)))
    browser.close()
