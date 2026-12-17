"""Verify automatic flight continues past the real sensor milestone without a modal."""
import json
import math
import statistics
import os
import sys
from playwright.sync_api import sync_playwright
from urllib.parse import urlsplit, urlunsplit, parse_qsl, urlencode

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROME_PATH"),
                                 args=["--enable-unsafe-swiftshader", "--use-angle=swiftshader"])
    page = browser.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
    # Paired benchmark only: the control uses the same built application,
    # same viewport and renderer, changing just the full cinematic WebGL context's
    # antialias request before creation. No production query/override hook.
    expected_aa = os.getenv("PG_PREVIEW_EXPECT_AA")
    if expected_aa not in (None, "true", "false"):
        raise ValueError("Invalid expected antialias state")
    force_aa = os.getenv("PG_PREVIEW_CONTROL_AA") == "1"
    # Three may normalize alpha before requesting the browser context.
    # Match the cinematic renderer's AA and power request instead, then verify
    # the overridden canvas is the actual flight canvas, not another renderer.
    page.add_init_script("""(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      const requests = [];
      const overridden = new WeakSet();
      window.previewAAOverrides = 0;
      window.previewContextRequests = requests;
      window.previewCanvasOverridden = canvas => !!canvas && overridden.has(canvas);
      const force = FORCE_AA;
      HTMLCanvasElement.prototype.getContext = function(type, options, ...rest) {
        if (type !== 'webgl2' && type !== 'webgl' && type !== 'experimental-webgl')
          return original.call(this, type, options, ...rest);
        const change = force && options?.antialias === true && options?.powerPreference === 'high-performance';
        const ctx = original.call(this, type, change ? {...options, antialias:false} : options, ...rest);
        if (change && ctx && !overridden.has(this)) {
          overridden.add(this);
          window.previewAAOverrides++;
        }
        if (requests.length < 20) requests.push({
          type, requestedAA:options?.antialias??null, requestedAlpha:options?.alpha??null,
          powerPreference:options?.powerPreference??null, changed:!!change,
          actualAA:ctx?.getContextAttributes()?.antialias??null
        });
        return ctx;
      };
    })();""".replace("FORCE_AA", "true" if force_aa else "false"))
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.add_init_script("""window.samples = [];
        document.addEventListener('pg-rendered-frame', ({target})=>{
          const d=target.dataset;
          const sample={wall:performance.now(),time:+d.flightPhysicsSeconds,
            position:d.dronePosition,scale:+d.simulationTimeScale,frameMs:+d.frameMs,
            antialias:d.displayContextAntialias,camera:d.cameraPosition,cameraStep:+d.cameraTranslationStepM,
            cameraRotation:+d.cameraRotationStepDeg,cameraBounded:d.cameraMotionBounded==='true',
            inFrame:d.droneInFrame==='true',lineOfSight:d.droneLineOfSight==='true',
            droneCollision:d.droneCollision,cameraCollision:d.cameraCollision,
            mainRenderCpuMs:+d.mainRenderCpuMs,lidarCpuMs:+d.lidarCpuMs,aerialSensorCpuMs:+d.aerialSensorCpuMs,
            mappingRgbdOnly:+d.mappingRgbdOnly,mappingRangeOnly:+d.mappingRangeOnly,mappingMixed:+d.mappingMixed,mappingUnknown:+d.mappingUnknown,mappingEvictions:+d.mappingEvictions,
            mappingNormalSamples:+d.mappingNormalSamples,mappingMeanSlopeDeg:+d.mappingMeanSlopeDeg,mappingMeanPixelFootprintM:+d.mappingMeanPixelFootprintM,
            gpuQueueStatus:d.gpuQueueStatus??null,gpuQueueSkipped:+d.gpuQueueSkipped,gpuQueueCompleted:+d.gpuQueueCompleted,gpuQueueWaitMs:+d.gpuQueueWaitMs,
            gpuTimingStatus:d.gpuTimingStatus??null,gpuDisplayMs:d.displayGpuMs===undefined?null:+d.displayGpuMs,
            rasterRatio:+d.rasterRatio,rasterPolicy:d.rasterPolicy??null,displayLodHiddenBatches:+d.displayLodHiddenBatches,
            asyncReadWaitMs:d.asyncReadWaitMs===undefined?null:+d.asyncReadWaitMs,
            rgb:+d.downwardRgbSeconds,range:+d.lastRangeReturnSeconds,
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
    stage = "navigation"
    try:
        stage = "navigation"
        url = urlsplit(sys.argv[1])
        query = dict(parse_qsl(url.query, keep_blank_values=True))
        query['view'] = 'experience'
        page.goto(urlunsplit((url.scheme, url.netloc, url.path, urlencode(query), '')))
        stage = "sensor-milestone"
        page.wait_for_function("document.documentElement.dataset.previewBudgetOutcome", timeout=65000)
        assert page.evaluate("document.documentElement.dataset.previewBudgetOutcome") == "sensor-observed", page.evaluate("[document.documentElement.dataset.previewBudgetOutcome,samples.at(-1)]")
        page.wait_for_function("!!window.milestone")
        before = page.evaluate("window.milestone")
        assert before['time'] >= 10 and before['voxels'] > 0 and before['scans'] >= 2
        assert 0 <= before['time'] - before['rgb'] <= 1.35
        assert 0 <= before['time'] - before['range'] <= .24
        stage = "continuity"
        page.wait_for_function("samples.at(-1).time > window.milestone.time+0.5 && samples.at(-1).position !== window.milestone.position", timeout=20000)
        after = page.evaluate("samples.at(-1)")
        assert page.evaluate("originalView && originalView===document.querySelector('.pg-campus-render canvas')")
        assert page.evaluate("!samples.some(s=>s.paused) && !document.querySelector('.pg-flight-pause[open]')")
        # Retain actual rendered-frame evidence, including slow software-rendered
        # runs; the requested 1.5x aerial scale is not proof of achieved playback speed.
        stage = "cadence-window"
        page.wait_for_function("samples.at(-1).wall >= window.milestone.wall+5000 || samples.at(-1).time >= window.milestone.time+12", timeout=25000)
        frames = page.evaluate("samples.filter(s => s.wall >= window.milestone.wall && Number.isFinite(s.time) && Number.isFinite(s.frameMs))")
        assert len(frames) >= 2 and all(s["scale"] == 1.5 for s in frames), frames[-1] if frames else "No valid rendered frames"
        assert not any(s["paused"] for s in frames)
        stage = "context-validation"
        if expected_aa is not None:
            assert all(s.get("antialias") == expected_aa for s in frames), "Actual context AA does not match arm"
        overrides = page.evaluate("window.previewAAOverrides || 0")
        context_requests = page.evaluate("window.previewContextRequests || []")
        canvas_overridden = page.evaluate("window.previewCanvasOverridden(window.originalView)")
        if force_aa:
            assert overrides == 1 and canvas_overridden, f"Expected exactly one override on the flight canvas, got {overrides}, flight={canvas_overridden}"
        else:
            assert overrides == 0 and not canvas_overridden
        stage = "cadence-summary"
        intervals = [b["wall"]-a["wall"] for a,b in zip(frames,frames[1:]) if b["wall"]>a["wall"]]
        wall = (frames[-1]["wall"]-frames[0]["wall"])/1000
        sim = frames[-1]["time"]-frames[0]["time"]
        def p95(values):
            values = sorted(v for v in values if isinstance(v,(int,float)) and math.isfinite(v))
            return values[math.ceil(.95*len(values))-1] if values else None
        motion = [s for s in frames if s["cameraBounded"]]
        evidence = dict(contextAntialias=frames[-1].get("antialias"),controlOverrides=overrides,flightCanvasOverridden=canvas_overridden,contextRequests=context_requests,renderedFrames=len(frames),wallSeconds=wall,simulatedSeconds=sim,
                        achievedScale=sim/wall if wall>0 else None,
                        averageFps=len(intervals)/wall if wall>0 else None,
                        medianFrameMs=statistics.median(intervals) if intervals else None,
                        p95FrameMs=p95(intervals),
                        over40msFraction=sum(v>40 for v in intervals)/len(intervals) if intervals else None,
                        cameraBoundedFrames=len(motion),
                        cameraTranslationStepP95M=p95([s["cameraStep"] for s in motion]),
                        cameraRotationStepP95Deg=p95([s["cameraRotation"] for s in motion]),
                        inFrameFraction=sum(s["inFrame"] for s in frames)/len(frames),
                        lineOfSightFraction=sum(s["lineOfSight"] for s in frames)/len(frames),
                        collisionFrames=sum(s["droneCollision"]!="none" or s["cameraCollision"]!="none" for s in frames),
                        mainRenderCpuP95Ms=p95([s["mainRenderCpuMs"] for s in frames]),
                        lidarCpuP95Ms=p95([s["lidarCpuMs"] for s in frames]),
                        opticalCpuP95Ms=p95([s["aerialSensorCpuMs"] for s in frames]),
                        gpuQueueWaitP95Ms=p95([s["gpuQueueWaitMs"] for s in frames]),
                        gpuQueueSkipped=frames[-1]["gpuQueueSkipped"],gpuQueueCompleted=frames[-1]["gpuQueueCompleted"],
                        gpuDisplayP95Ms=p95([s["gpuDisplayMs"] for s in frames]),
                        asyncReadWaitP95Ms=p95([s["asyncReadWaitMs"] for s in frames]),
                        rasterPolicy=frames[-1]["rasterPolicy"],rasterRatio=frames[-1]["rasterRatio"])
        stage = "screenshot"
        if len(sys.argv) > 2:
            page.screenshot(path=sys.argv[2])
        stage = "accessible-exit"
        page.locator(".pg-campus-flight .pg-flight-skip").click()
        page.wait_for_function("!document.querySelector('.pg-campus-flight') && !document.querySelector('#main-content').inert")
        assert not errors, errors
        print(json.dumps(dict(browser=browser.version, milestone=before, continued=after,
                              exit=True, errors=errors, flightPresentation=evidence, frames=frames)))
    except Exception as exc:
        # Keep the original assertion/exit status. Partial telemetry is not
        # a measured arm and must never enter a matched comparison.
        diagnostic = {"stage":stage,"exceptionType":type(exc).__name__,"message":str(exc)[:1500],
                      "expectedAA":expected_aa,"forcedAA":force_aa,"pageErrors":errors[-10:]}
        try:
            diagnostic.update(page.evaluate("""() => ({
              previewBudgetOutcome:document.documentElement.dataset.previewBudgetOutcome??null,
              overrides:window.previewAAOverrides??0,
              contextRequests:window.previewContextRequests??[],
              flightCanvasOverridden:window.previewCanvasOverridden?.(window.originalView)??false,
              sampleCount:window.samples?.length??0,
              milestone:window.milestone??null,
              lastFrame:window.samples?.at(-1)??null,
              canvasPresent:!!document.querySelector('.pg-campus-render canvas')
            })"""))
        except Exception as probe_error:
            diagnostic["probeError"]=str(probe_error)[:500]
        def finite_json(value):
            if isinstance(value, float) and not math.isfinite(value):
                return None
            if isinstance(value, dict):
                return {k: finite_json(v) for k,v in value.items()}
            if isinstance(value, list):
                return [finite_json(v) for v in value]
            return value
        print("PG_PREVIEW_FAILURE "+json.dumps(finite_json(diagnostic),allow_nan=False),file=sys.stderr,flush=True)
        if len(sys.argv)>2:
            try:
                page.screenshot(path=sys.argv[2]+".incomplete.png",timeout=5000)
            except Exception:
                pass
        raise
    finally:
        browser.close()
