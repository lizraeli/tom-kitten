set -euo pipefail

if [ "$#" -ne 2 ]; then
  echo "Usage: $0 <input-folder> <output-folder>"
  echo "Example: $0 public public/svg"
  exit 1
fi

input_dir="$1"
output_dir="$2"

if [ ! -d "$input_dir" ]; then
  echo "Error: input folder not found: $input_dir"
  exit 1
fi

mkdir -p "$output_dir"

# Find image files (case-insensitive extensions)
find "$input_dir" -maxdepth 1 -type f \( \
  -iname '*.jpg' -o \
  -iname '*.jpeg' -o \
  -iname '*.png' -o \
  -iname '*.gif' \
\) | while IFS= read -r input_file; do
  filename="$(basename "$input_file")"
  base="${filename%.*}"
  output_file="$output_dir/${base}.svg"

  echo "Converting $filename → $(basename "$output_file")"

  vtracer --input "$input_file" --output "$output_file" \
    --mode polygon --filter_speckle 0 --color_precision 8 --gradient_step 30
done

echo "Done."