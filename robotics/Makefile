# One command per stage. `make all` needs only Python and git access to github.com.
PY ?= python3
RAW := data/raw/evo-test-data/test/data
EXPERIMENTS := tum-rgbd-fr2-desk kitti-00-orb-vs-sptam

.PHONY: preprocess evaluate report test all
preprocess:            ## fetch pinned real trajectories and verify SHA-256 against datasets/manifest.json
	./scripts/fetch_validation_data.sh
evaluate: preprocess   ## run each experiment config -> outputs/<id>/report.json (+ csv, plots)
	for e in $(EXPERIMENTS); do $(PY) -m robotics_eval run configs/experiments/$$e.json --raw $(RAW) --out outputs/$$e; done
report: evaluate       ## export browser artifacts to ../public/research/<id>/ (report.json/md, csv, plots, redistributable trajectories)
	for e in $(EXPERIMENTS); do $(PY) -m robotics_eval export-web outputs/$$e --dest ../public/research/$$e; done
test:                  ## unit tests + cross-validation against evo on the pinned real data
	$(PY) -m pytest -q
all: test report
