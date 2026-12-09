#!/usr/bin/env bash
set -euo pipefail

root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
mkdir -p "${1:?Pass an evidence directory}"
evidence=$(cd -- "$1" && pwd)
scratch=$(mktemp -d)
cleanup() {
    local status=$?
    if rm -rf -- "$scratch" && [[ ! -e "$scratch" ]]; then
        printf 'Temporary sources and Maven repositories removed. Exit status %s.\n' "$status" > "$evidence/cleanup.txt"
    else
        printf 'Temporary sources or Maven repositories could not be removed.\n' > "$evidence/cleanup.txt"
        status=1
    fi
    exit "$status"
}
trap cleanup EXIT

run() {
    printf '+ '
    printf '%q ' "$@"
    printf '\n'
    "$@"
}

: "${JAVA_HOME:?Set JAVA_HOME to GraalVM JDK 25}"
export PATH="$JAVA_HOME/bin:$PATH"
export MAVEN_USER_HOME="$scratch/wrapper"
export MAVEN_SKIP_RC=1
unset MAVEN_OPTS MAVEN_ARGS MVNW_REPOURL MVNW_USERNAME MVNW_PASSWORD JAVA_TOOL_OPTIONS JDK_JAVA_OPTIONS _JAVA_OPTIONS
mkdir "$scratch/maven"

candidate=$(<"$root/tools/candidate.txt")
candidate_url=https://github.com/GuicedEE/DevelopmentSuite.git
parent=$(git -C "$root" rev-parse --show-superproject-working-tree)
if [[ -n $parent && $(git -C "$parent" config -f .gitmodules --get submodule.JWebMP/examples.path) == JWebMP/examples ]]; then
    candidate=$(git -C "$parent" rev-parse HEAD)
    if [[ $(git -C "$parent" rev-parse HEAD:JWebMP/examples) != "$(git -C "$root" rev-parse HEAD)" ]]; then
        echo "Examples checkout differs from the DevelopmentSuite gitlink" >&2
        exit 1
    fi
    candidate_url=$parent
else
    parent=
fi
suite="$scratch/candidate"
main_class=com.jwebmp.examples.smoke.RenderFixture
settings="$root/tools/central-settings.xml"
submodules=(
    GuicedEE/bom GuicedEE/parent GuicedEE/services GuicedEE/client GuicedEE/vertx GuicedEE/inject
    JWebMP/plugins/{tsclient,weather-icons,angular,angular-forms,angular-graphql,angular-material}
    GuicedEE/rabbitmq JWebMP/rabbitcomms GuicedEE/web GuicedEE/representations JWebMP/bom JWebMP/parent JWebMP/client JWebMP/testlib JWebMP/core JWebMP/vertx
)
mode=${2:-reactor}
case "$mode" in
    reactor) ;;
    community)
        while read -r module revision; do
            [[ $module == JWebMP/plugins/weather-icons ]] || submodules+=("$module")
        done < "$root/tools/community-pins.txt"
        ;;
    licensed-data)
        : "${LICENSED_EXAMPLE_ENV:?Set LICENSED_EXAMPLE_ENV to the entitled runner settings file}"
        export LICENSED_EXAMPLE_ENV=$(realpath "$LICENSED_EXAMPLE_ENV")
        submodules+=(JWebMP/plugins/{agcharts,agcharts-enterprise,aggrid,aggrid-enterprise,fullcalendar,fullcalendar-pro})
        ;;
    *) echo "Expected reactor, community or licensed-data" >&2; exit 2 ;;
esac
maven=("$root/mvnw" -B -ntp -s "$settings" -is "$settings" "-Dmaven.repo.local=$scratch/maven")

{
    printf 'Examples %s\n' "$(git -C "$root" rev-parse HEAD)"
    printf 'DevSuite candidate %s\n' "$candidate"
    if [[ -n ${GITHUB_RUN_ID:-} ]]; then
        printf 'Run %s/%s/actions/runs/%s (attempt %s)\n' "$GITHUB_SERVER_URL" "$GITHUB_REPOSITORY" "$GITHUB_RUN_ID" "$GITHUB_RUN_ATTEMPT"
    else
        printf 'Local run %s\n' "$(date -u +%Y%m%dT%H%M%SZ)"
    fi
    run uname -srm
    run java -version
    run native-image --version
    run gcc --version
    run "$root/mvnw" --version
} 2>&1 | tee "$evidence/toolchain.log"

{
    run git clone --no-checkout --filter=blob:none "$candidate_url" "$suite"
    run git -C "$suite" checkout --detach "$candidate"
    run git -C "$suite" submodule update --init --checkout --recursive --jobs 8 -- "${submodules[@]}"
    git -C "$suite" submodule status --recursive -- "${submodules[@]}" | tee "$evidence/candidate-pins.txt"
    if grep -qE '^[-+U]' "$evidence/candidate-pins.txt"; then
        printf 'The dependency submodules must match the pinned candidate.\n' >&2
        exit 1
    fi
    use_revision() {
        local module=$1 revision=$2
        if [[ -n $parent ]]; then
            # Acceptance always builds the revision recorded by the superproject.
            git -C "$suite/$module" merge-base --is-ancestor "$revision" HEAD || {
                echo "The $module gitlink does not include $revision" >&2
                return 1
            }
        elif [[ $(git -C "$suite/$module" rev-parse HEAD) != "$revision" ]]; then
            run git -C "$suite/$module" fetch --depth=1 origin "$revision"
            run git -C "$suite/$module" checkout --detach "$revision"
        fi
    }
    for module in vertx rabbitcomms; do
        revision=$(<"$root/tools/$module-candidate.txt")
        use_revision "JWebMP/$module" "$revision"
        git -C "$suite/JWebMP/$module" rev-parse HEAD > "$evidence/jwebmp-$module.txt"
    done
    if [[ -f "$root/tools/$mode-pins.txt" ]]; then
        while read -r module revision; do
            use_revision "$module" "$revision"
            printf '%s %s\n' "$module" "$(git -C "$suite/$module" rev-parse HEAD)"
        done < "$root/tools/$mode-pins.txt" | tee "$evidence/$mode-sources.log"
    fi
    fixture_revision=8f1435221b9abd3792027f28fa60eee371af850e
    git -C "$suite" show "$fixture_revision:tools/native-fixtures/fixture.py" > "$scratch/fixture.py"
} 2>&1 | tee "$evidence/candidate-sources.log"

(
    cd "$suite"
    cp "$root/tools/dependency-reactor.xml" .jwebmp-examples-dependencies.xml
    dependencies=(-Dmaven.test.skip=true -Dmaven.javadoc.skip=true -Dgpg.skip=true -Dspotless.skip=true)
    run "${maven[@]}" "${dependencies[@]}" -f GuicedEE/services/Maven/flatten-maven-plugin/pom.xml install
    run "${maven[@]}" "${dependencies[@]}" -Pguicedee-boms,jwebmp-boms install
    if [[ $mode != reactor ]]; then
        modules=(GuicedEE/native-image)
        while read -r module revision; do
            modules+=("$module")
            if ! grep -Fq "<subproject>$module</subproject>" .jwebmp-examples-dependencies.xml; then
                sed -i "\|</subprojects>|i\        <subproject>$module</subproject>" .jwebmp-examples-dependencies.xml
            fi
        done < "$root/tools/$mode-pins.txt"
        if [[ $mode == licensed-data ]]; then
            modules+=(GuicedEE/services/Libraries/mapstruct)
            sed -i '\|</subprojects>|i\        <subproject>GuicedEE/services/Libraries/mapstruct</subproject>' .jwebmp-examples-dependencies.xml
        fi
        projects=$(IFS=,; echo "${modules[*]}")
        run "${maven[@]}" "${dependencies[@]}" -f .jwebmp-examples-dependencies.xml -pl "$projects" -am -T 4 install
        if [[ $mode == licensed-data ]]; then
            for module in JWebMP/client JWebMP/plugins/{aggrid-enterprise,agcharts-enterprise,fullcalendar,fullcalendar-pro}; do
                run "${maven[@]}" -Dguiced.version=2.7.0-SNAPSHOT -Dmaven.javadoc.skip=true -Dgpg.skip=true -f "$module/pom.xml" clean install
            done
        fi
        exit
    fi
    while read -r artifact snapshot jar_sha pom_sha; do
        prefix="https://maven.guiced.net/snapshots/com/jwebmp/plugins/$artifact/2.0.3-SNAPSHOT/$artifact-$snapshot"
        run curl --fail --silent --show-error --location "$prefix.jar" --output "$scratch/$artifact.jar"
        run curl --fail --silent --show-error --location "$prefix.pom" --output "$scratch/$artifact.pom"
        printf '%s  %s\n' "$jar_sha" "$scratch/$artifact.jar" "$pom_sha" "$scratch/$artifact.pom" | sha256sum --check
        run "${maven[@]}" -N org.apache.maven.plugins:maven-install-plugin:3.1.4:install-file \
            "-Dfile=$scratch/$artifact.jar" "-DpomFile=$scratch/$artifact.pom"
    done < "$root/tools/generator-snapshots.txt"
    run "${maven[@]}" "${dependencies[@]}" -f .jwebmp-examples-dependencies.xml -pl JWebMP/plugins/angular-maven-plugin,JWebMP/plugins/angular-forms,JWebMP/plugins/angular-graphql,JWebMP/plugins/angular-material,GuicedEE/native-image -am -T 4 install
    for module in GuicedEE/services/Libraries/rabbitmq-client GuicedEE/services/Vert.x/vertx-rabbitmq GuicedEE/rabbitmq JWebMP/rabbitcomms; do
        run "${maven[@]}" "${dependencies[@]}" "-Dmaven.reactor.outputRepository=$scratch/outputs/${module##*/}" -f "$module/pom.xml" install
    done
) 2>&1 | tee "$evidence/candidate-build.log"

if [[ $mode == licensed-data ]]; then
    (
        cd "$root"
        run "${maven[@]}" -Plicensed-data -pl licensed-data clean package
        run "${maven[@]}" -Plicensed-data -pl licensed-data dependency:tree
        run "$root/licensed-data/verify.sh" "$evidence/licensed-data"
    ) 2>&1 | tee "$evidence/licensed-data.log"
    exit
fi

if [[ $mode == community ]]; then
    (
        cd "$root"
        HTTP_ENABLED=false HTTPS_ENABLED=false run "${maven[@]}" -Pcommunity-showcase -pl community-showcase -am clean package
        run "${maven[@]}" -Pcommunity-showcase -pl community-showcase dependency:tree
        cd core-vertx/browser
        run npm ci --ignore-scripts --no-fund --no-audit
        run ./node_modules/.bin/playwright install chromium --only-shell
        run "$root/tools/build-showcase.sh" "$evidence/showcase"
    ) 2>&1 | tee "$evidence/showcase.log"
    exit
fi

(
    cd "$root"
    HTTP_ENABLED=false HTTPS_ENABLED=false run "${maven[@]}" clean verify
    run "${maven[@]}" -pl reactor-smoke dependency:tree -Dincludes=com.jwebmp.core:testlib
    test -s "$root/reactor-smoke/target/surefire-reports/com.jwebmp.examples.smoke.tests.RenderFixtureTest.txt"
) 2>&1 | tee "$evidence/reactor.log"

target="$root/reactor-smoke/target"
jar="$target/reactor-smoke.jar"
jar tf "$jar" > "$evidence/reactor-jar.txt"
if compgen -G "$target/lib/testlib-*.jar" > /dev/null || grep -Eq 'smoke/tests/|ITestInstanceInitializerService' "$evidence/reactor-jar.txt"; then
    echo 'Test fixtures leaked into the runtime distribution' >&2
    exit 1
fi
classpath_entries=("$jar" "$target/lib/"*.jar)
classpath=$(IFS=:; printf '%s' "${classpath_entries[*]}")
native="$evidence/reactor-smoke"
cd "$scratch"
{
    run timeout 30s java -cp "$classpath" "$main_class" "$evidence/jvm.html"
    run timeout 30s java -cp "$classpath" "$main_class" "$scratch/jvm-repeat.html"
    run cmp "$evidence/jvm.html" "$scratch/jvm-repeat.html"
    run grep -F 'id="reactor-smoke"' "$evidence/jvm.html"
    run grep -F 'JWebMP reactor smoke' "$evidence/jvm.html"
    run cmp "$evidence/jvm.html" "$target/classes/frontend/index.html"
    run jar tf "$jar" | grep -x 'frontend/index.html'
} 2>&1 | tee "$evidence/jvm.log"

{
    run timeout 10m native-image -Ob -march=compatibility --parallelism=2 -J-Xmx4g -cp "$classpath" -o "$native" "$main_class"
    run timeout 30s "$native" "$evidence/native.html"
    run cmp "$evidence/jvm.html" "$evidence/native.html"
} 2>&1 | tee "$evidence/native.log"

cp "$jar" "$evidence/"
(
    cd "$evidence"
    sha256sum reactor-smoke.jar reactor-smoke jvm.html native.html > sha256.txt
)

(
    cd "$root/core-vertx/browser"
    run node --version
    run npm --version
    run npm ci --ignore-scripts --no-fund --no-audit
    run ./node_modules/.bin/playwright install chromium --only-shell
    run "$root/tools/build-core-vertx.sh" "$evidence/hello"
    run "$root/tools/build-angular-catalog.sh" "$evidence/catalog"
    run "$root/tools/build-orders.sh" "$evidence/orders" "$scratch/fixture.py"
) 2>&1 | tee "$evidence/core-vertx.log"
