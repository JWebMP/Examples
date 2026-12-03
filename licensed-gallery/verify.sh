#!/usr/bin/env bash
set -euo pipefail
module=$(cd -- "$(dirname -- "$0")" && pwd)
env_file=$(realpath "${1:?Pass the ignored local fixture file}")
output=$(realpath -m "${2:?Pass the evidence directory}")
mkdir -p "$output"
cd "$module"
scratch=$(mktemp -d)
trap 'rm -rf -- "$scratch"' EXIT
mvn -B -ntp clean package org.apache.maven.plugins:maven-dependency-plugin:3.11.0:copy-dependencies \
    -DincludeScope=runtime "-DoutputDirectory=$scratch/lib"
jar=target/licensed-gallery-1.0.0-SNAPSHOT.jar
entries=("$jar" "$scratch/lib/"*.jar)
modulepath=$(IFS=:; echo "${entries[*]}")
entry=com.jwebmp.examples.gallery/com.jwebmp.examples.gallery.Gallery
python3 verify.py --env-file "$env_file" -- "$JAVA_HOME/bin/java" \
    "-agentlib:native-image-agent=config-output-dir=$scratch/metadata" -p "$modulepath" -m "$entry" | tee "$output/jvm.json"
"$JAVA_HOME/bin/native-image" --features=com.guicedee.nativeimage.GuiceNativeFeature \
    --initialize-at-build-time=io.github.classgraph.vfs.VfsFileSystemProvider --initialize-at-run-time=io.netty -Ob -march=compatibility --parallelism=4 -J-Xmx5g \
    "-H:ConfigurationFileDirectories=$scratch/metadata" -p "$modulepath" -m "$entry" -o "$output/gallery"
python3 verify.py --env-file "$env_file" -- "$output/gallery" | tee "$output/native.json"
sha256sum "$jar" "$output/gallery" "$scratch/lib/"*.jar > "$output/sha256.txt"
