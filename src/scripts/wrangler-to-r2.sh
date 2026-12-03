#!/bin/bash
set -u

if [ -f ./.env ]; then
  source ./.env
fi

BUCKET_NAME="alexgu-art"
failed=0

while IFS= read -r -d '' file; do
  OBJECT_KEY="${file}"
  echo "UPLOADING $file to $BUCKET_NAME/$OBJECT_KEY"

  if npx wrangler r2 object put "$BUCKET_NAME/$OBJECT_KEY" --file "$file"; then
    rm "$file"
    echo "UPLOADED and REMOVED: $file"
  else
    echo "FAILED TO UPLOAD: $file (keeping local copy)" >&2
    failed=1
  fi
done < <(find docs -type f ! -name "*_lq*" \( -iname "*.jpg" -o -iname "*.jpeg" \) -print0)

exit "$failed"
