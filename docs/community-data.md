# Community data showcase

The eight JWebMP plugins supply build-time Java models, markup or asset declarations. The packaged application serves the generated model and locked browser assets on loopback. Chromium executes the client code. The core example covers linked-image packaging.

| Issue | Artifact in `com.jwebmp.plugins` | Source revision | Browser assertion |
| --- | --- | --- | --- |
| #17 | `agcharts` | `623cbf5b84d86845f28ad8db3dd7a48eb486524f` | Toggle the rendered bar series and compare its canvas. |
| #19 | `aggrid` | `25bc752a1f63caafb2adf88fa89be52647c6f721` | Sort units and filter the orders down to Pencil. |
| #26 | `c3` | `95251f54d497b431ebfb85ad2fe07e43d11f62ed` | Hide the Visitors series using its legend. |
| #27 | `chartjs` | `137a340824586d31088e0ced487ae8cad8ff7960` | Hide the sales series and compare the canvas. |
| #28 | `d3` | `f7433ce0894b2319cf8f5efa61b7e63cf83f3e34` | Match the three bars to the order names and quantities. |
| #31 | `easy-pie-chart` | `abd8c8fb98ed73b9e5f9ef99771b7e6a0912eced` | Render the 65% gauge and inspect its painted pixels. |
| #34 | `full-calendar` | `1c8160861fd1f7910eab3377aea986528b5a707d` | Select Stock count and read its event ID. |
| #38 | `jqplot` | `b14919a5710314b796bd039086929b7ce126b938` | Hover the first revenue point and read Revenue 12. |

Use the build dependencies and toolchain in the root README, then install each wrapper listed above at its source revision with `mvn -B -ntp -Dguiced.version=2.7.0-SNAPSHOT clean install`. Use the same local Maven repository for the Examples build. The wrapper version is `2.0.3-SNAPSHOT`.

```bash
./mvnw -B -ntp -Pcommunity-showcase -pl community-showcase clean package
(cd core-vertx/browser && npm ci --ignore-scripts --no-audit && ./node_modules/.bin/playwright install chromium --only-shell)
tools/build-showcase.sh /tmp/community-evidence
```

The verifier traces the JVM journey, builds the native executable, runs the same browser checks against it, checks the missing asset response and waits for Guice shutdown and release of each ephemeral port. The evidence directory contains the executable, process logs, and JAR and native SHA-256 hashes.
