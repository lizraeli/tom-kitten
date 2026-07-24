#!/usr/bin/env bash
set -euo pipefail

# Usage: ./make-transparent.sh [input_dir] [output_dir]
INPUT_DIR="${1:-.}"
OUTPUT_DIR="${2:-transparent}"

mkdir -p "$OUTPUT_DIR"

shopt -s nullglob
for img in "$INPUT_DIR"/*.{jpg,jpeg,gif,JPG,JPEG,PNG,GIF}; do
  base="$(basename "$img")"
  out="${base%.*}.png"
  magick "$img" \
  -alpha set \
  -bordercolor white -border 1 \
  -fuzz 1% -fill none \
  -draw "color 0,0 floodfill" \
  -draw "color %[fx:w-1],0 floodfill" \
  -draw "color 0,%[fx:h-1] floodfill" \
  -draw "color %[fx:w-1],%[fx:h-1] floodfill" \
  -shave 1x1 \
  "$OUTPUT_DIR/$out"
  echo "Converted $img -> $OUTPUT_DIR/$out"
done