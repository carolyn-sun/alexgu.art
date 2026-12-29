#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
for env_file in "./.env" "${SCRIPT_DIR}/.env"; do
  if [ -f "$env_file" ]; then
    # shellcheck disable=SC1090
    source "$env_file"
  fi
done


backend="${1:?missing backend}"
work="$(mktemp -d)"
trap 'rm -f "$work/files" "$work/object" "$work/error"; rmdir "$work"' EXIT
find docs -mindepth 2 -maxdepth 2 -type f ! -path "*/.*" ! -name "*_lq.jpeg" \
    \( -iname "*.jpg" -o -iname "*.jpeg" -o -iname "*.gif" -o -iname "*.png" -o -iname "*.webp" -o -iname "*.tif" -o -iname "*.tiff" -o -iname "*.heic" \) \
    -print0 > "$work/files"

while IFS= read -r -d '' file; do
  key="alexgu-art/$file"
  case "$backend" in
    rclone)
      rclone copyto --ignore-existing "$file" "r2:$key"
      rclone cat "r2:$key" > "$work/object"
      ;;
    wrangler)
      # Refuse to overwrite an existing object or treat a network error as absence.
      if ! npx wrangler r2 object get "$key" --remote --pipe > "$work/object" 2>"$work/error"; then
        if ! grep -Fq 'The specified key does not exist.' "$work/error"; then
          cat "$work/error" >&2
          exit 1
        fi
        npx wrangler r2 object put "$key" --remote --file "$file"
        npx wrangler r2 object get "$key" --remote --pipe > "$work/object"
      fi
      ;;
    *) exit 2 ;;
  esac
  if ! cmp -s "$file" "$work/object"; then
    echo "Remote contents differ. Keeping $file" >&2
    exit 1
  fi
  rm -- "$file"
  echo "Verified and removed: $file"
done < "$work/files"
