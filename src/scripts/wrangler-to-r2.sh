#!/usr/bin/env bash
set -u

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
for env_file in "./.env" "${SCRIPT_DIR}/.env"; do
  if [ -f "$env_file" ]; then
    # shellcheck disable=SC1090
    source "$env_file"
  fi
done

BUCKET_NAME="alexgu-art"
failed=0

while IFS= read -r -d '' file; do
  OBJECT_KEY="${file}"
  echo "UPLOADING $file to $BUCKET_NAME/$OBJECT_KEY"

  if npx wrangler r2 object put "$BUCKET_NAME/$OBJECT_KEY" --file "$file"; then
    rm -- "$file"
    echo "UPLOADED and REMOVED: $file"
  else
    echo "FAILED TO UPLOAD: $file (keeping local copy)" >&2
    failed=1
  fi
done < <(
  find docs -type f ! -name "*_lq*" \
    \( -iname "*.jpg" -o -iname "*.jpeg" -o -iname "*.png" -o -iname "*.webp" -o -iname "*.tif" -o -iname "*.tiff" -o -iname "*.heic" \) \
    -print0
)

exit "$failed"
