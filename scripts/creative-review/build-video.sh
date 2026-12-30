#!/usr/bin/env bash
# Builds web derivatives of the supplementary-pack aerial (AP-V03, Pixabay, Radds) from the PRIVATE original.
# Usage: scripts/creative-review/build-video.sh /path/to/ShiftUp_Additional_Cricket_Media_extracted
# Output: public/site/video/ground-aerial-{1080,720}.mp4 + poster WebPs. Audio removed, metadata stripped, faststart.
# The original 4K file is never copied into the repo. The film plays once and rests on its last frame (the drone moves too far for a clean loop).
set -euo pipefail
SRC="${1:-/home/claude/cr-assets/addpack}/video/V03-taunton-ground-aerial-4k-muted.mp4"
OUT="public/site/video"; mkdir -p "$OUT"
EXPECT=c079179a0124d01d68b1a20aad5213676009ba535b86962a58eb289c7734f0e8
GOT=$(sha256sum "$SRC" | cut -d' ' -f1)
[ "$GOT" = "$EXPECT" ] || { echo "SHA-256 mismatch: $GOT"; exit 1; }
for H in 1080 720; do
  W=$((H*16/9))
  ffmpeg -v error -y -i "$SRC" -vf "scale=${W}:${H}:flags=lanczos,fps=30,format=yuv420p" \
   -an -map_metadata -1 -c:v libx264 -profile:v high -preset slow -crf $([ $H = 1080 ] && echo 27 || echo 28) -maxrate $([ $H = 1080 ] && echo 3200k || echo 1600k) -bufsize 6M -movflags +faststart "$OUT/ground-aerial-$H.mp4"
done
# Posters: the first frame.
for W in 1920 960; do
  ffmpeg -v error -y -ss 0 -i "$SRC" -frames:v 1 -vf "scale=${W}:-1:flags=lanczos" -map_metadata -1 -c:v libwebp -quality 72 "$OUT/ground-aerial-poster-$W.webp"
done
ls -la "$OUT"
