# Licensed browser fixtures

The release maintainer approved a local Windows runner with the licensed Grid, Charts and Calendar packages installed by the UWE project. Both icon and component kits come from the GuicedEE website. Supply their values in the Examples checkout's ignored `.env.licensed-examples.local`. The runner opens a fresh Chromium browser context per product. The three installed packages run locally. The two kits load on the `http://localhost` origin from their respective vendor CDNs.

| Variable | Approved source | Browser assertion |
| --- | --- | --- |
| `AG_GRID_LICENSE_KEY` | UWE combined Enterprise license | Expand the grouped data and verify the leaf and group rows. |
| `AG_CHARTS_LICENSE_KEY` | UWE combined Enterprise license | Render an Enterprise heatmap and export a PNG. |
| `FULLCALENDAR_SCHEDULER_LICENSE_KEY` | UWE scheduling calendar | Render a named resource and event in the premium timeline. |
| `FONT_AWESOME_PRO_KIT` | GuicedEE website Font Awesome kit | Load the light-style house icon. |
| `WEB_AWESOME_PRO_KIT` | GuicedEE website Web Awesome kit | Upgrade a Pro date picker, render its controls and read its selected date. |

The grid and chart probes inspect the vendor license verdict, and the calendar probe checks for a license warning. Set up Playwright for Python and its matching Chromium, then run from the Examples checkout with the existing entitled package installation:

```powershell
git check-ignore -v .env.licensed-examples.local
python tools/verify-licensed-browser.py --node-modules "$env:ENTITLED_NODE_MODULES" --env-file .env.licensed-examples.local
```

The JSON receipt records package versions, Chromium, CDN loader digests and the result of each assertion. Any failure yields a nonzero process exit. The browser closes its contexts and exits after the checks.

## Packaged Java gallery

On Linux x86-64, use Maven 4, GraalVM Community JDK 25, Python Playwright and its Chromium headless shell. Install the candidate Font Awesome Pro and Web Awesome Pro Java wrappers in the Maven repository used for verification. Check that Git ignores the local settings file before supplying the two kit variables above.

```bash
git check-ignore .env.licensed-examples.local
licensed-gallery/verify.sh .env.licensed-examples.local /tmp/licensed-gallery-evidence
```

The script compiles the JPMS application, traces the JVM journey and builds the native executable. Each launcher binds a disposable loopback port. Chromium checks the light house icon, selects Durban in the Pro combobox, requests an unknown route and verifies that the listener closes. The evidence directory contains the JVM and native receipts, the native executable and the hashes of the application and resolved runtime modules. The kits load in Chromium from their approved CDNs. This fixture covers JVM and native packaging.

## Packaged Enterprise grid, heatmap and resource timeline

The `licensed-data` profile uses the public JWebMP Enterprise and Pro wrappers to generate the order models at Maven build time. Both launchers serve those models and the page from the application JAR or native image. They serve eight allowlisted scripts from the locally installed npm packages on the same loopback origin. The executable, JAR, Git tree and receipts contain no license keys. The package lock pins AG Grid Enterprise 35.3.1, AG Charts Enterprise 13.3.1 and FullCalendar Premium 6.1.21.

On the entitled runner, provide the existing private settings file with `AG_GRID_LICENSE_KEY`, `AG_CHARTS_LICENSE_KEY` and `FULLCALENDAR_SCHEDULER_LICENSE_KEY`. The browser enters those values in password fields. With GraalVM CE JDK 25.0.5.1, Node 24.22.1 and Chromium's system dependencies installed, run from the pinned Examples checkout:

```bash
export LICENSED_EXAMPLE_ENV=/path/to/private/entitled.env
tools/verify-reactor.sh /tmp/jwebmp-licensed-evidence licensed-data
```

The verifier builds and tests the pinned wrappers in a fresh Maven repository. On both JVM and native, Chromium expands South to reveal the two orders, exports a heatmap PNG with two distinct colored cells, and selects the booking on Dispatch bay. It checks both AG license verdicts, the premium calendar warning against an invalid control, the unknown-asset response and listener shutdown. The receipts, package versions and binary hashes are under `licensed-data/` in the evidence directory. The core example supplies the separate jlink receipt for the catalog.

To explore the same application after verification, run `/tmp/jwebmp-licensed-evidence/licensed-data/licensed-data "$PWD/licensed-data/node_modules"` and open the printed port at `http://127.0.0.1`. The keys are cleared from the form after submission.
