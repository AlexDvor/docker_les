#!/usr/bin/env bash
set -euo pipefail

terraform_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
dist_dir="$terraform_dir/../frontend/dist"

if [[ -L "$dist_dir" || ! -s "$dist_dir/index.html" || -L "$dist_dir/index.html" ]]; then
  printf 'Готову збірку не знайдено. Потрібен frontend/dist/index.html.\n' >&2
  exit 1
fi

bucket="$(cd -- "$terraform_dir" && terraform output -raw frontend_bucket_name)"
if [[ -z "$bucket" ]]; then
  printf 'Terraform output frontend_bucket_name порожній.\n' >&2
  exit 1
fi

destination="s3://$bucket"

# Upload assets before switching the page that references them.
aws s3 sync "$dist_dir/" "$destination/" \
  --no-follow-symlinks \
  --exclude 'index.html' \
  --exclude '.*' \
  --exclude '*/.*'

aws s3 cp "$dist_dir/index.html" "$destination/index.html" \
  --content-type 'text/html; charset=utf-8' \
  --cache-control 'no-cache'
