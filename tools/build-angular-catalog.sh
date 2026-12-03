#!/usr/bin/env bash
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
target="$root/angular-catalog/target"
graal=${JAVA_HOME:?Set JAVA_HOME to the pinned GraalVM}
evidence=$(realpath -m "${1:?Pass an evidence directory}")
mkdir -p "$evidence"
scratch=$(mktemp -d)
trap 'rm -rf -- "$scratch"' EXIT
bundle="$scratch/bundle"
mkdir -p "$bundle" "$scratch/trace"
unzip -q "$target/angular-catalog.jar" 'webroot/*' -d "$bundle"
entries=("$target/angular-catalog.jar" "$target"/lib/*.jar)
classpath=$(IFS=:; echo "${entries[*]}")
mkdir "$scratch/client"
"$graal/bin/javac" -proc:none -cp "$classpath" -d "$scratch/client" "$root/angular-catalog/client/ProductBindingClient.java"
export CATALOG_CLIENT_CLASSPATH="$scratch/client:$classpath"
main=com.jwebmp.examples.catalog.CatalogServer
verify=(python3 "$root/tools/verify-web-app.py" "$root/core-vertx/browser/catalog.mjs")
"${verify[@]}" "$evidence/jvm.log" "$graal/bin/java" "-agentlib:native-image-agent=config-output-dir=$scratch/trace" \
    -cp "$classpath" "$main" "$bundle"
"$graal/bin/native-image" -Ob -march=compatibility --parallelism=4 -J-Xmx5g \
    --features=com.guicedee.nativeimage.GuiceNativeFeature \
    --initialize-at-build-time=io.github.classgraph.vfs.VfsFileSystemProvider --initialize-at-run-time=io.netty \
    "-H:ConfigurationFileDirectories=$scratch/trace" -cp "$classpath" -o "$bundle/catalog" "$main"
"${verify[@]}" "$evidence/native.log" "$bundle/catalog" "$bundle"
if grep -E 'MissingReflectionRegistrationError|Failed to build Angular routing module routes' "$evidence/"{jvm,native}.log; then
    exit 1
fi
tar -czf "$evidence/catalog-native.tar.gz" -C "$bundle" catalog webroot/catalog/dist
sha256sum "$target/angular-catalog.jar" "$bundle/catalog" "$evidence/catalog-native.tar.gz" > "$evidence/sha256.txt"
