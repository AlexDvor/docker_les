#!/usr/bin/env bash
set -euo pipefail

if [[ "$(node -p 'process.platform + "/" + process.arch')" != "linux/x64" ]]; then
  printf 'Для збірки потрібні Linux x86_64 і Node.js 22.12 або новіший.\n' >&2
  exit 1
fi

terraform_dir="$(cd -- "$(dirname -- "$0")" && pwd)"
backend_dir="$terraform_dir/../backend"
artifact_dir="$terraform_dir/artifacts"

mkdir -p -- "$artifact_dir"
build_dir="$(mktemp -d)"
archive_dir=""
cleanup() {
  rm -rf -- "$build_dir"
  if [[ -n "$archive_dir" ]]; then
    rm -rf -- "$archive_dir"
  fi
}
trap cleanup EXIT
archive_dir="$(mktemp -d "$artifact_dir/.backend-build.XXXXXX")"

cp -- "$backend_dir/package.json" "$backend_dir/package-lock.json" \
  "$backend_dir/tsconfig.json" "$build_dir/"
cp -R -- "$backend_dir/src" "$build_dir/src"

mkdir -p -- "$build_dir/certs"
curl --fail --silent --show-error \
  --output "$build_dir/certs/global-bundle.pem" \
  https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem

cat > "$build_dir/run.sh" <<'EOF'
#!/usr/bin/env bash
cd /var/task || exit 1
exec node dist/index.js
EOF
chmod 755 "$build_dir/run.sh"

(
  cd -- "$build_dir"
  npm ci --include=dev
  npm run build
  npm prune --omit=dev
  test -s dist/index.js
  test -s certs/global-bundle.pem
  zip -q -r "$archive_dir/backend.zip" package.json dist node_modules run.sh certs
  cp -- "$terraform_dir/migration/index.mjs" "$terraform_dir/../database/init.sql" .
  zip -q -r "$archive_dir/migration.zip" index.mjs init.sql node_modules certs
)

mv -f -- "$archive_dir/backend.zip" "$artifact_dir/backend.zip"
mv -f -- "$archive_dir/migration.zip" "$artifact_dir/migration.zip"
printf 'Готові ZIP: %s\n' "$artifact_dir/backend.zip" "$artifact_dir/migration.zip"
