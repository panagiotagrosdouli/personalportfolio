"""Follow the live cooperative UI through a decision, terminal hold or timeout."""
import json
import os
import sys
import time
from playwright.sync_api import sync_playwright

TRACE = """
window.missionTrace={stages:[],result:null,execution:null,exit:null,frames:0};
window.addEventListener("pg-mission-result",e=>missionTrace.metrics=e.detail.metrics);
window.addEventListener("pg-slam-motion",e=>{
 const p=e.detail;
 missionTrace.firstMotion??={x:p.x,y:p.y};
 missionTrace.fromFirstMotionM=.012*Math.hypot(p.x-missionTrace.firstMotion.x,p.y-missionTrace.firstMotion.y);
});
for (const [event, field] of [['pg-mission-result','result'],['pg-humanoid-route-result','execution'],['pg-experience-closed','exit']]) {
 window.addEventListener(event,e=>{
   const d=e.detail;
   missionTrace[field]=field==='result'?{priorCells:d.priorCells,independent:d.independent,
     cooperative:d.cooperative,decision:d.decision}:d;
 });
}
window.addEventListener('pg-mission-stage-evidence',e=>missionTrace.stages.push(e.detail));
document.addEventListener('pg-rendered-frame',e=>{
 const d=e.target.dataset;
 const frame={at:performance.now()};
 for(const key of ['missionPhase','flightPhysicsSeconds','flightProgress','pilotActive','dronePosition',
 'aerialExplorationState','aerialExplorationReason','aerialExplorationCompletedGoals','aerialExplorationObservedColumns',
 'depthReconstructionReturns','lidarScanCount','aerialReadbackMode','asyncBatchesSubmitted','asyncBatchesPublished',
 'asyncBatchesDiscarded','asyncBatchWallMs','asyncReadWaitMs','asyncPublishWallMs','lidarCpuMs','mainRenderCpuMs','visualUpdates','visualPairsProcessed','rgbdVelocityUpdates',
 'landingTarget','landingUncertaintyM','landingClearance','landingHoldReason','landingRangeReturns','landingGear','supportFeet','supportSeconds','rotorSpeeds','landingHandoffReady',
 'humanoidExecutionVerified','humanoidPersonalSpace','humanoidRouteSteps','peakContactSpeed','frameMs','frameCpuMs','aerialSensorCpuMs','renderQuality','rasterRatio']){
  frame[key]=d[key];
 }
 missionTrace.last=frame;
 missionTrace.frames++;
});
"""
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROME_PATH"),
                                 args=["--enable-unsafe-swiftshader", "--use-angle=swiftshader"])
    replay = "--replay" in sys.argv[2:]
    page = browser.new_page(viewport={"width": int(os.getenv("PG_WIDTH", "640")), "height": int(os.getenv("PG_HEIGHT", "520"))})
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.add_init_script(TRACE)
    page.goto(sys.argv[1].rstrip("/") + "/?view=portfolio")
    page.locator("#world-replay" if replay else "#world-cooperative").click()
    start = time.monotonic()
    while time.monotonic() - start < 720:
        page.wait_for_timeout(2500)
        data = page.evaluate("missionTrace")
        last = data.get("last", {})
        data["errors"] = errors
        if last.get("pilotActive") == "true":
            data["notice"] = page.locator(".pg-campus-flight").inner_text()[-1400:]
        print(json.dumps(data), flush=True)
        if errors or data["exit"] or (data["execution"] and not replay) or data.get("notice"):
            break
    if replay:
        page.wait_for_timeout(500)
        print(json.dumps({"portfolio":page.locator("main").is_visible(),"overlay":page.locator(".pg-intro-overlay").count(),
                          "handoff":page.evaluate("document.documentElement.dataset.welcomeHandoff")}),flush=True)
    browser.close()
