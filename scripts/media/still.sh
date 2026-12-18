#!/usr/bin/env bash
# Usage: scripts/media/still.sh <source image> <scene id>
# Makes public/stills/<id>.webp: 1920 wide, about 200-350 KB.
set -euo pipefail
src="$1"; id="$2"
out="public/stills/$id.webp"
ffmpeg -y -v error -i "$src" -vf "scale=1600:-2:flags=lanczos" -c:v libwebp -quality 72 -compression_level 6 "$out"
echo "$out $(du -h "$out" | cut -f1)"
