#!/usr/bin/env bash
set -euo pipefail

# Normalize image filenames under docs/: remove spaces, '-', and '_' (keeping a
# leading '_' if present), prefix purely-numeric basenames, and lowercase extensions.
# Only targets source image files (skips *_lq.*, .json, .mdx, etc.).

while IFS= read -r -d '' file; do
  base="$(basename "$file")"
  if [[ "$base" == *"_lq."* ]]; then
    continue
  fi

  dir="$(dirname "$file")"

  if [[ "$base" == _* ]]; then
    stripped="_$(printf '%s' "${base:1}" | tr -d ' _-')"
    if [[ "${stripped:1}" =~ ^[0-9] ]]; then
      new_base="_IMGG${stripped:1}"
    else
      new_base="$stripped"
    fi
  else
    stripped="$(printf '%s' "$base" | tr -d ' _-')"
    if [[ "$stripped" =~ ^[0-9] ]]; then
      new_base="IMGG${stripped}"
    else
      new_base="$stripped"
    fi
  fi

  if [[ "$new_base" == *.* ]]; then
    name="${new_base%.*}"
    ext="$(printf '%s' "${new_base##*.}" | tr '[:upper:]' '[:lower:]')"
    new_base="${name}.${ext}"
  fi

  new_file="${dir}/${new_base}"
  if [[ "$file" != "$new_file" ]]; then
    mv -- "$file" "$new_file"
    git add -- "$new_file"
    echo "Renamed: '$file' to '$new_file'"
  fi
done < <(
  find docs -type f \
    \( -iname "*.jpg" -o -iname "*.jpeg" -o -iname "*.png" -o -iname "*.webp" -o -iname "*.gif" -o -iname "*.tif" -o -iname "*.tiff" -o -iname "*.heic" \) \
    -print0
)

echo "FILE RENAMING COMPLETED."
