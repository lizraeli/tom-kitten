#!/usr/bin/env bash
set -euo pipefail

if [ "$#" -lt 1 ] || [ "$#" -gt 2 ]; then
  echo "Usage: $0 <input-file>"
  echo "Example: $0 public/peter04.jpg"
  exit 1
fi

input="$1"
output="${2:-${input%.*}.svg}"


vtracer --input "$input" --output "$output" \
  --mode polygon --filter_speckle 0 --color_precision 8 --gradient_step 0

