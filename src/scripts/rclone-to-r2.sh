#!/bin/bash
set -u

if [ -f ./.env ]; then
  source ./.env
fi

if ! command -v rclone >/dev/null 2>&1; then
  echo "rclone is not installed." >&2
  exit 1
fi

REMOTE="r2:alexgu-art"
failed=0

while IFS= read -r -d '' file; do
  echo "UPLOADING $file to $REMOTE/${file}"
  if rclone copyto --progress --ignore-existing "$file" "$REMOTE/${file}"; then
    rm "$file"
    echo "UPLOADED and REMOVED: $file"
  else
    echo "FAILED TO UPLOAD: $file (keeping local copy)" >&2
    failed=1
  fi
done < <(find docs -type f ! -name "*_lq*" \( -iname "*.jpg" -o -iname "*.jpeg" \) -print0)

exit "$failed"