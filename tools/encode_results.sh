#!/usr/bin/env bash
# Re-encode the scene-viewer orbit videos for the web.
# Usage: [FFMPEG=/path/to/ffmpeg] tools/encode_results.sh /mnt/hdd1/TRANSFER_video/06_eight_views
# Writes static/videos/results/<scene>/{lit,decomposed,normals,gt}.mp4
#  - 1080x720, H.264 (plays everywhere incl. iOS), no audio
#  - keyframe every 0.5 s so switching modes (= seeking) is fast
#  - moov atom at the front so playback starts before the download finishes
set -euo pipefail
SRC="${1:?source dir}"
cd "$(dirname "$0")/.."
declare -A MODES=([pbr]=lit [decomp]=decomposed [normal]=normals [gt]=gt)
for f in "$SRC"/*_pbr.mp4; do
  scene="$(basename "$f" _pbr.mp4)"
  mkdir -p "static/videos/results/$scene"
  for src in "${!MODES[@]}"; do
    out="static/videos/results/$scene/${MODES[$src]}.mp4"
    rm -f "$out"   # may be a symlink to the original
    "${FFMPEG:-ffmpeg}" -nostdin -loglevel error -y -i "$SRC/${scene}_${src}.mp4" \
      -vf "scale=1080:-2" -c:v libx264 -preset slow -crf 26 -pix_fmt yuv420p \
      -g 15 -keyint_min 15 -sc_threshold 0 -movflags +faststart -an "$out"
    echo "$out  $(du -h "$out" | cut -f1)"
  done
done
