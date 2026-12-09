# Community data showcase

The eight JWebMP plugins supply build-time Java models, markup or asset declarations. The packaged application serves the generated model and locked browser assets on loopback. Chromium executes the client code. The core example covers linked-image packaging.

| Issue | Artifact in `com.jwebmp.plugins` | Source revision | Browser assertion |
| --- | --- | --- | --- |
| #17 | `agcharts` | `0493e8daaf1ad15ac56eacbeb50deb7faf9eaec5` | Toggle the rendered bar series and compare its canvas. |
| #19 | `aggrid` | `be2bb40b6a37f0f4c4c13f94ee4c5f9db126e193` | Sort units and filter the orders down to Pencil. |
| #26 | `c3` | `53bcc3496bc388c32333e03a412377501441dc78` | Hide the Visitors series using its legend. |
| #27 | `chartjs` | `83202e13ed8105b785639f6d19b6518c5f3200ad` | Hide the sales series and compare the canvas. |
| #28 | `d3` | `640e62f69e90d74ce75e6b442b1f798b27ea7604` | Match the three bars to the order names and quantities. |
| #31 | `easy-pie-chart` | `884347d9c2ddb3ce5ed350a6c0b2d0649720b85d` | Render the 65% gauge and inspect its painted pixels. |
| #34 | `full-calendar` | `2c377f569f0f0e3b20131185e373848bce0c9050` | Select Stock count and read its event ID. |
| #38 | `jqplot` | `471568ec024009cfb0375d03dc56d11e80d51f24` | Hover the first revenue point and read Revenue 12. |

Use the build dependencies and toolchain in the root README, then install each wrapper listed above at its source revision with `mvn -B -ntp -Dguiced.version=2.7.0-SNAPSHOT clean install`. Use the same local Maven repository for the Examples build. The wrapper version is `2.0.3-SNAPSHOT`.

```bash
./mvnw -B -ntp -Pcommunity-showcase -pl community-showcase clean package
(cd core-vertx/browser && npm ci --ignore-scripts --no-audit && ./node_modules/.bin/playwright install chromium --only-shell)
tools/build-showcase.sh /tmp/community-evidence
```

The verifier traces the JVM journey, builds the native executable, runs the same browser checks against it, checks the missing asset response and waits for Guice shutdown and release of each ephemeral port. The evidence directory contains the executable, process logs, and JAR and native SHA-256 hashes.
