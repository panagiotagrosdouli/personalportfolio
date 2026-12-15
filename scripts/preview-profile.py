"""Measure the automatic preview on a served export. Requires Python Playwright."""
import json
import os
import sys
from urllib.parse import urlsplit, urlunsplit, parse_qsl, urlencode
from playwright.sync_api import sync_playwright

TRACE = """
window.profile = {frames: [], tasks: [], webgl: {}};
new PerformanceObserver(list => {
  for (const task of list.getEntries()) profile.tasks.push([task.startTime, task.duration]);
}).observe({type:'longtask', buffered:true});
const proto = WebGL2RenderingContext.prototype;
for (const name of Object.getOwnPropertyNames(proto)) {
  const fn = Object.getOwnPropertyDescriptor(proto, name).value;
  if (name === 'constructor' || typeof fn !== 'function') continue;
  proto[name] = function(...args) {
    const start = performance.now();
    const result = fn.apply(this, args);
    const duration = performance.now() - start;
    const entry = profile.webgl[name] ??= {count:0, totalMs:0, maxMs:0};
    entry.count++;
    entry.totalMs += duration;
    entry.maxMs = Math.max(entry.maxMs, duration);
    return result;
  };
}
document.addEventListener('pg-rendered-frame', event => {
  const frame = {atMs: performance.now()};
  for (const key of ['frameMs','frameCpuMs','mainRenderCpuMs','aerialSensorCpuMs',
    'lidarCpuMs','flightPhysicsSeconds','renderQuality','rasterRatio','finalRenderCalls',
    'finalRenderTriangles','missionPhase','supportFeet','supportSeconds','rotorAngularVelocity',
    'flightProgress','surveyLengthM','surveyTargetSeconds','landingGear','peakContactSpeed','rotorSpeeds','landingHandoffReady','effectiveSurveyScale','programPreparationMs']) {
    frame[key] = event.target.dataset[key];
  }
  profile.frames.push(frame);
});
"""

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROME_PATH"),
                                 args=["--enable-unsafe-swiftshader", "--use-angle=swiftshader"])
    page = browser.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script(TRACE)
    url = urlsplit(sys.argv[1])
    query = dict(parse_qsl(url.query))
    query["view"] = "portfolio" if "--replay" in sys.argv else "preview"
    page.goto(urlunsplit(url._replace(query=urlencode(query), fragment="")))
    replay = "--replay" in sys.argv
    if replay:
        page.wait_for_load_state("networkidle")
        page.evaluate("window.dispatchEvent(new Event('pg-replay-intro'))")
    for _ in range(420 if replay else 140):
        page.wait_for_timeout(500)
        outcome = page.evaluate("""document.documentElement.dataset.previewBudgetOutcome ||
          (profile.frames.some(f => f.landingHandoffReady === 'true') && 'handoff-ready')""")
        if outcome:
            break
    data = page.evaluate("profile")
    data.update(browser=browser.version, outcome=outcome or "observation-ended", errors=errors)
    print(json.dumps(data))
    browser.close()
    if errors or not data["frames"]:
        sys.exit(1)
