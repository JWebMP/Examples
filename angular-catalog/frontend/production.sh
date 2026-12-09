#!/usr/bin/env bash
set -euo pipefail
target=$(realpath "${1:?Pass the Maven target directory}")
frontend=$(cd "$(dirname "$0")" && pwd)
cd "$target/webroot/catalog"
cp "$frontend/package-lock.json" .
echo "--- generated package.json"; cat package.json; echo "--- end package.json"
npm ci --no-audit --no-fund
NG_CLI_ANALYTICS=false npm run build-prod
test -s dist/jwebmp/browser/index.html
mkdir -p "$target/classes/webroot/catalog/dist"
cp -R dist/jwebmp "$target/classes/webroot/catalog/dist/"
