#!/usr/bin/env bash
# Fetch the real third-party trajectories used to validate the evaluation layer, pinned by commit
# and verified by SHA-256 against datasets/manifest.json. Needs only git access to github.com.
set -euo pipefail
cd "$(dirname "$0")/.."
COMMIT="$(python3 -c "import json;print(json.load(open('datasets/manifest.json'))['validation_data']['evo_commit'])")"
DEST="data/raw/evo-test-data"
mkdir -p "$DEST" && cd "$DEST"
if [ ! -d .git ]; then git init -q && git remote add origin https://github.com/MichaelGrupp/evo; fi
GIT_LFS_SKIP_SMUDGE=1 git fetch -q --depth 1 origin "$COMMIT"
GIT_LFS_SKIP_SMUDGE=1 git checkout -q FETCH_HEAD -- test/data
cd - >/dev/null
python3 -m robotics_eval verify-data "$DEST/test/data"
