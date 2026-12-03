#!/usr/bin/env bash
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
target="$root/community-showcase/target"
graal=${JAVA_HOME:?Set JAVA_HOME to the pinned GraalVM}
evidence=$(realpath -m "${1:?Pass an evidence directory}")
mkdir -p "$evidence"
scratch=$(mktemp -d)
trace="$scratch/trace"
mkdir "$trace"
trap 'rm -rf -- "$scratch"' EXIT
entries=("$target/community-showcase.jar" "$target"/lib/*.jar)
classpath=$(IFS=:; echo "${entries[*]}")
main=com.jwebmp.examples.showcase.Showcase
python3 "$root/tools/verify-web-app.py" "$root/core-vertx/browser/showcase.mjs" "$evidence/jvm.log" "$graal/bin/java" \
    "-agentlib:native-image-agent=config-output-dir=$trace" -cp "$classpath" "$main"
"$graal/bin/native-image" -Ob -march=compatibility --parallelism=4 -J-Xmx5g \
    --features=com.guicedee.nativeimage.GuiceNativeFeature \
    --initialize-at-build-time=io.github.classgraph.vfs.VfsFileSystemProvider --initialize-at-run-time=io.netty \
    "-H:ConfigurationFileDirectories=$trace" -cp "$classpath" -o "$evidence/showcase" "$main"
python3 "$root/tools/verify-web-app.py" "$root/core-vertx/browser/showcase.mjs" "$evidence/native.log" "$evidence/showcase"
sha256sum "$target/community-showcase.jar" "$evidence/showcase" > "$evidence/sha256.txt"
