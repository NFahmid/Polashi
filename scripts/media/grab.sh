#!/usr/bin/env bash
# Usage: scripts/media/grab.sh <scene id> <version>
# Waits for a new Gemini image in ~/Downloads, files it under media/raw/stills
# and writes a 1600px review copy to $REVIEW_DIR (default /tmp).
set -euo pipefail
id="$1"; v="$2"
marker="media/raw/stills/.last"
touch -a "$marker"
for _ in $(seq 1 90); do
  f=$(ls -t "$HOME"/Downloads/Gemini_Generated_Image_*.jpeg 2>/dev/null | head -1 || true)
  if [[ -n "$f" && "$f" -nt "$marker" ]]; then break; fi
  f=""; sleep 1
done
[[ -n "$f" ]] || { echo "no new download"; exit 1; }
out="media/raw/stills/$id-v$v.jpg"
cp "$f" "$out"; touch "$marker"
ffmpeg -y -v error -i "$out" -vf scale=1600:-1 "${REVIEW_DIR:-/tmp}/$id-v$v.jpg"
echo "$out"
