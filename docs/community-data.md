# Community data showcase

The eight JWebMP plugins supply build-time Java models, markup or asset declarations. The packaged application serves the generated model and locked browser assets on loopback. Chromium executes the client code. The core example covers linked-image packaging.

| Issue | Artifact in `com.jwebmp.plugins` | Source revision | Browser assertion |
| --- | --- | --- | --- |
| #17 | `agcharts` | `23b87bdfd16cc85cd0f30d1aadd39baa56c5685b` | Toggle the rendered bar series and compare its canvas. |
| #19 | `aggrid` | `bafa912e4eff2f5e13b54f1ea1149d31ace0bb93` | Sort units and filter the orders down to Pencil. |
| #26 | `c3` | `53bcc3496bc388c32333e03a412377501441dc78` | Hide the Visitors series using its legend. |
| #27 | `chartjs` | `d71d98fe5b39f95480c127f707fd788d5e698805` | Hide the sales series and compare the canvas. |
| #28 | `d3` | `1d683892684960de2fd67ab0f74387d28d505477` | Match the three bars to the order names and quantities. |
| #31 | `easy-pie-chart` | `27287a4e864a5554785adef046e495e2c3b1c19d` | Render the 65% gauge and inspect its painted pixels. |
| #34 | `full-calendar` | `ad0db76d28133bff473abaf4d84464619635ff6a` | Select Stock count and read its event ID. |
| #38 | `jqplot` | `1ecc92a273ead0b1cee635e23d10bdc8420a1a85` | Hover the first revenue point and read Revenue 12. |

Use the build dependencies and toolchain in the root README, then install each wrapper listed above at its source revision with `mvn -B -ntp -Dguiced.version=2.7.0-SNAPSHOT clean install`. Use the same local Maven repository for the Examples build. The wrapper version is `2.0.3-SNAPSHOT`.

```bash
./mvnw -B -ntp -Pcommunity-showcase -pl community-showcase clean package
(cd core-vertx/browser && npm ci --ignore-scripts --no-audit && ./node_modules/.bin/playwright install chromium --only-shell)
tools/build-showcase.sh /tmp/community-evidence
```

The verifier traces the JVM journey, builds the native executable, runs the same browser checks against it, checks the missing asset response and waits for Guice shutdown and release of each ephemeral port. The evidence directory contains the executable, process logs, and JAR and native SHA-256 hashes.
