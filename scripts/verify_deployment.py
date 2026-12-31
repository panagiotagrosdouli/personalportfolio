#!/usr/bin/env python3
"""Verify the exact deployed revision; allow a bounded CDN propagation window."""
from verify_launch_metadata import verify_launch_metadata
import json
import os
import time
from urllib.request import urlopen,Request
base=os.environ["PAGE_URL"].rstrip("/")
sha=os.environ["GITHUB_SHA"]
last_error=None
for attempt in range(8):
    try:
        def read(path):
            with urlopen(Request(base+path+"?revision="+sha,headers={"Cache-Control":"no-cache","User-Agent":"PortfolioReleaseVerification"}),timeout=15) as response:
                return response.read()
        result=json.loads(read("/release-revision.json"))
        if result.get("commit")!=sha or result.get("release_audit")!="passed":
            raise ValueError(f"Expected {sha}, observed {result}")
        if not read("/media/Panagiota_Grosdouli_CV.pdf").startswith(b"%PDF"):
            raise ValueError("The live CV is not a PDF")
        page=read("/")
        if b"Panagiota Grosdouli" not in page:
            raise ValueError("Live homepage does not contain the profile")
        for path, expected in (
            ("/about/", b"Democritus University of Thrace"),
            ("/research/", b"View diploma thesis"),
            ("/research/lab/", b"Trajectory lab"),
            ("/projects/", b"Diploma thesis"),
            ("/projects/diploma-thesis/", b"Trajectory Prediction"),
            ("/projects/duth-campus-simulation/", b"DUTH Campus Mission"),
            ("/creative/", b"EYLO AI"),
            ("/cv/", b"Panagiota Grosdouli"),
            ("/contact/", b"Contact"),
        ):
            if expected not in read(path):
                raise ValueError(f"Live route missing expected content: {path}")
        verify_launch_metadata(base, read)
        print(f"Verified public deployment {sha}: all ten public routes, release marker, PDF and launch metadata.")
        break
    except Exception as exc:
        last_error=exc
        if attempt<7:time.sleep(10)
else:
    raise SystemExit(f"Public deployment verification failed: {last_error}")
