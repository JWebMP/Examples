# JWebMP Examples

Runnable JWebMP examples and native-image verification fixtures.

The [component and plugin inventory](docs/inventory.md) maps the pinned JWebMP
artifacts to planned examples, observable results and required fixtures.
[The reactor work](https://github.com/JWebMP/Examples/issues/2) establishes the
build and launch commands for the runnable examples.

## Build and verify the examples reactor

The Maven 4 wrapper uses JDK 25 and imports the JWebMP and Guiced BOMs. The initial `reactor-smoke` project uses JWebMP's `Div` to render a static HTML fixture. Maven generates and packages the asset as `frontend/index.html`. The fixture carries its own Native Image metadata for the ClassGraph NIO provider and Netty initialization. The [Core and Vert.x examples](https://github.com/JWebMP/Examples/issues/3) add the application and server lifecycles.

On Linux x86-64, set `JAVA_HOME` to GraalVM Community JDK 25.0.5.1 and install Git, Bash, GCC, the libc and zlib development headers, unzip and GNU coreutils. From a standalone Examples checkout, run:

```sh
tools/verify-reactor.sh "$(mktemp -d)"
```

The verifier bootstraps the required public Guiced and JWebMP projects from the [pinned DevelopmentSuite revision](tools/candidate.txt) into an empty temporary Maven repository. It builds the examples with Maven Wrapper 4.0.0-rc-7, compares the JVM asset and the native executable's output with the packaged asset, and records the commands, versions, artifact hashes and cleanup. [Verify examples reactor](.github/workflows/verify-reactor.yml) runs the same command on Ubuntu 24.04 and uploads the evidence.

After verification, run the generated fixture from the repository root. The JAR and its dependencies remain in the ignored Maven output directory. Set `evidence` to the directory supplied to the verifier.

```sh
"$JAVA_HOME/bin/java" -cp 'reactor-smoke/target/reactor-smoke.jar:reactor-smoke/target/lib/*' \
  com.jwebmp.examples.smoke.RenderFixture /tmp/jwebmp-jvm.html

"$evidence/reactor-smoke" /tmp/jwebmp-native.html
cmp /tmp/jwebmp-jvm.html /tmp/jwebmp-native.html
```

DevelopmentSuite tracks this repository at `JWebMP/examples`. Use `git submodule update --init --recursive` in a clean DevelopmentSuite checkout with access to its submodules, then compare `git ls-tree HEAD JWebMP/examples` with `git -C JWebMP/examples rev-parse HEAD`. Running the verifier inside the pinned submodule automatically uses the enclosing DevelopmentSuite revision and its dependency gitlinks. Run both `tools/verify-reactor.sh /tmp/jwebmp-reactor reactor` and `tools/verify-reactor.sh /tmp/jwebmp-community community`. Each run records the enclosing revision, the Examples revision, recursive dependency pins and artifact hashes. The licensed fixture receipts and runner instructions are in [Licensed browser examples](docs/licensed-browser.md).

## Core and Vert.x

The `core-vertx` app serves an annotated JWebMP page at `/hello`. Its packaged JavaScript opens a WebSocket and sends an `AjaxCall` with a correlation ID. The injected JWebMP Vert.x bridge publishes the reply to a group unique to that connection. Reloading the page opens a fresh connection.

The clean verifier above also requires Python 3, Node 22 or newer, npm and the Playwright Chromium system libraries. It checks out the [Vert.x page routing fix](https://github.com/JWebMP/VertX/pull/1) at the exact revision in `tools/vertx-candidate.txt` on top of the DevSuite candidate. It builds the dependencies and both examples, installs the locked browser harness, and runs the same page, asset, socket frame, reconnection, unknown-route and shutdown checks against three launchers. JVM tracing of the exercised journey supplies GraalVM reachability metadata. The native binary and the fully application-linked archive are in the evidence directory under `hello/`.

With the candidate dependencies installed, the shorter verification command is:

```sh
./mvnw -pl core-vertx -am clean package
(cd core-vertx/browser && npm ci && npx playwright install chromium --only-shell)
tools/build-core-vertx.sh "$(mktemp -d)"
```

To open the app manually, run the following command and visit `http://127.0.0.1:8080/hello`.

```sh
HTTP_PORT=8080 java -cp 'core-vertx/target/core-vertx.jar:core-vertx/target/lib/*' com.jwebmp.examples.hello.HelloApplication
```

## Angular product catalog

The `angular-catalog` Maven module generates the Angular app from its Java components. The production build uses Node 24.22.1 and the checked-in npm lockfile. The JAR contains the generated JavaScript, styles and index. The packaged backend uses JWebMP Angular's HTTP hosting and route discovery. Angular's optional TypeScript generation on server startup is disabled.

The browser opens the notebook product from the catalog and reloads the deep link. On the product page it expands the Material specifications panel, changes the quantity signal, corrects an invalid email, and checks availability through the generated Apollo service. A second query for a missing product exercises its error state. The fixture executes both queries against a local GraphQL schema.

The clean reactor verifier runs the production build and drives the JVM and native server against assets unpacked from the JAR. From its evidence directory, extract the native bundle and launch the server. Open `http://127.0.0.1:8080`.

```sh
tar -xzf catalog/catalog-native.tar.gz
HTTP_PORT=8080 ./catalog .
```

### Generated product card

The catalog also links to `/generated/products/notebook`. Maven invokes the JavaSourceExporter service on the bundled notebook.json, compiles its generated NotebookCard factory into the application and serves the reconstructed component. The read-only route `/generated/source/NotebookCard.java` runs the same export on demand using that fixed fixture. Chromium checks the two product fields and the unknown-SKU response. It compares the runtime export byte for byte with the source Maven compiled.

The Java generator runs at build time and in the explicit runtime export. Its client supplies the export SPI in both modes. The TypeScript client supplies the catalog’s compiled query declarations and quantity signal. The JavaScript executes in the browser. The native distribution contains the HTTP application and the compiled Angular assets. The core example exercises the linked-image launcher separately.

The catalog verifier also compiles `angular-catalog/client/ProductBindingClient.java` against the packaged dependencies. This JVM consumer loads the generated notebook binding, uses its SKU to fetch the product, compares the rendered markup and exported Java source, and checks the missing-product response against each server. The Java Generator Client supplies the exporter contract at build time and at server runtime. The sample uses JDK HTTP for transport. The TypeScript Client supplies the annotations and data type for the generated Angular stock query. Its compiled browser client verifies the GraphQL success and error responses and updates the visible stock and quantity. The thin, module-path starter has a separate jlink check. These catalog checks use the JVM and native distributions with the production frontend assets.

### RabbitMQ order feed

The rabbit-events application serves a browser at `/orders`. Each accepted order goes through the injected RabbitComms publisher and a temporary broker queue. The consumer sends the delivered message through the JWebMP WebSocket bridge. The browser displays the delivered UUID. Maven packages the HTML in the application JAR.

The verifier requires Docker and runs the pinned DevelopmentSuite RabbitMQ fixture twice. Each fixture supplies a loopback port and disposable credentials. It verifies the same user action on JVM and native, malformed input, an unavailable broker, and broker cleanup. The standalone command after packaging is `tools/build-orders.sh /tmp/order-evidence /path/to/DevelopmentSuite/tools/native-fixtures/fixture.py`.

### Public component gallery

Open `/showcase/gallery.html` in the community showcase. Its Java fixtures produce the markup and options for the component samples. The browser build checks the script and stylesheet paths declared by the plugins against the locked npm installation. The native server serves the bundled scripts, fonts and styles locally. The storage sample calls the local and session plugins’ named Guice UUID providers on each request.

Run `JAVA_HOME=/path/to/graalvm tools/verify-reactor.sh /tmp/community-evidence community` with the toolchain above. The verifier checks out the revisions in `tools/community-pins.txt`, installs the Maven dependencies into an empty repository and runs Chromium against both the JVM and native server. Its evidence includes the dependency tree, source revisions, browser results, executable and JAR hashes, and shutdown checks.

The gallery covers Bootstrap dropdowns, DataTables sorting and search, jQuery and jQuery UI, eased motion, locale formatting, six icon fonts, Markdown, keyboard navigation, Prettify and Prism, an animated weather canvas, toast dismissal, a Waves ripple, a once-only waypoint and a Web Awesome dialog. The storage checks compare the identifiers returned by the server after reload and from a separate tab.

The [licensed order examples](docs/licensed-browser.md#packaged-enterprise-grid-heatmap-and-resource-timeline) cover AG Grid Enterprise grouping, AG Charts Enterprise heatmaps and FullCalendar Premium resource bookings through the packaged JVM and native servers.
