#!/usr/bin/env bash
set -euo pipefail
mkdir -p public/media
target=public/media/duth-campus-2026.jpg
sha=be33ef5aac499b5dc4c17269bea11b22f085c47d
if test -f "$target" && printf '%s  %s\n' "$sha" "$target" | sha1sum -c -; then
  echo "Verified existing aerial photograph"
else
tmp="$(mktemp public/media/duth-campus-XXXXXX)"
trap 'rm -f "$tmp"' EXIT
curl --fail --location --retry 3 --retry-all-errors --connect-timeout 15 --max-time 60 \
  --user-agent 'PanagiotaPortfolio/1.0 (CC0 campus reference; https://github.com/panagiotagrosdouli/personalportfolio)' \
  'https://upload.wikimedia.org/wikipedia/commons/3/3f/Democritus_University_of_Thrace_buildings_in_Xanthi.jpg' -o "$tmp"
printf '%s  %s\n' "$sha" "$tmp" | sha1sum -c -
mv "$tmp" "$target"
fi

# Preserve original CC BY-SA campus landscape locally; no generative edits.
landscape=public/media/duth-campus-landscape.jpg
tmp="$(mktemp public/media/duth-landscape-XXXXXX)"
trap 'rm -f "$tmp"' EXIT
curl --fail --location --retry 3 --connect-timeout 15 --max-time 60 \
  --user-agent 'PanagiotaPortfolio/1.0 (licensed campus reference)' \
  'https://upload.wikimedia.org/wikipedia/commons/c/cc/Xanthi_university_campus.jpg' -o "$tmp"
python3 - "$tmp" <<'PY'
import sys
from pathlib import Path
b=Path(sys.argv[1]).read_bytes()
assert b.startswith(bytes.fromhex("ffd8")) and b.endswith(bytes.fromhex("ffd9")), "Expected original JPEG"
assert len(b)>100000, "Unexpectedly small image"
PY
mv "$tmp" "$landscape"
