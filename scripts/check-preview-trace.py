"""Check the recorded browser handoff independently of the React state machine."""
import csv
import sys
from pathlib import Path


def check(path):
    with Path(path).open() as source:
        frames = list(csv.DictReader(source))
    phases = []
    previous_time = -1
    previous_wall = -1
    ready = False
    for i, frame in enumerate(frames):
        phase = frame["missionPhase"]
        if not phases or phases[-1] != phase:
            phases.append(phase)
        time = float(frame["flightPhysicsSeconds"])
        wall = float(frame["atMs"])
        if not (wall > previous_wall and time >= previous_time):
            raise ValueError(f"Non-monotone clock at frame {i}")
        if i and time - previous_time > 8 / 60 + 1e-5:
            raise ValueError(f"Unbounded catch-up at frame {i}")
        previous_time, previous_wall = time, wall
        if phase == "ground-slam" and not ready:
            raise ValueError("Ground stage before observed handoff")
        if frame["landingHandoffReady"] == "true" and not ready:
            if not (phase == "landed" and frame["supportFeet"] == "4"
                    and float(frame["supportSeconds"]) >= 0.2
                    and frame["rotorSpeeds"] == "0,0,0,0"
                    and float(frame["flightProgress"]) == 1):
                raise ValueError("Unverified support or motor shutdown")
            ready = True
    if not ready or phases != ["aerial-survey", "landing", "landed", "ground-slam"]:
        raise ValueError(f"Incomplete browser trace {phases}")
    print(f"Observed handoff across {len(frames)} frames")


if __name__ == "__main__":
    check(sys.argv[1])
