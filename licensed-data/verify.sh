#!/usr/bin/env bash
set -euo pipefail
module=$(cd -- "$(dirname -- "$0")" && pwd)
root=$(dirname "$module")
output=$(realpath -m "${1:?Pass an evidence directory}")
: "${LICENSED_EXAMPLE_ENV:?Set LICENSED_EXAMPLE_ENV to the private runtime settings file}"
export LICENSED_EXAMPLE_ENV=$(realpath "$LICENSED_EXAMPLE_ENV")
graal=${JAVA_HOME:?Set JAVA_HOME to GraalVM JDK 25}
jar="$module/target/licensed-data.jar"
mkdir -p "$output"
npm ci --prefix "$module" --ignore-scripts --no-audit --no-fund
npm ci --prefix "$root/core-vertx/browser" --ignore-scripts --no-audit --no-fund
"$root/core-vertx/browser/node_modules/.bin/playwright" install chromium --only-shell
npm ls --prefix "$module" --depth=0 | tee "$output/packages.txt"
verify=(python3 "$root/tools/verify-web-app.py" --shutdown-marker 'Licensed data server stopped' "$root/core-vertx/browser/licensed-data.mjs")
main=com.jwebmp.examples.licenseddata.LicensedDataServer
"${verify[@]}" "$output/jvm.log" "$graal/bin/java" -cp "$jar" "$main" "$module/node_modules" | tee "$output/jvm-receipt.txt"
"$graal/bin/native-image" --no-fallback -Ob -march=compatibility --parallelism=4 -J-Xmx4g \
    '-H:IncludeResources=ordering/.*' -cp "$jar" -o "$output/licensed-data" "$main"
"${verify[@]}" "$output/native.log" "$output/licensed-data" "$module/node_modules" | tee "$output/native-receipt.txt"
sha256sum "$jar" "$output/licensed-data" > "$output/sha256.txt"
