import {build} from 'esbuild';
import {buildGallery} from "../gallery/build.mjs";
import {copyFile, readFile, readdir, writeFile} from 'node:fs/promises';
import {basename, join} from 'node:path';

const out = '../target/classes/showcase';
const plugins = JSON.parse(await readFile(join(out, 'plugin-assets.json'), 'utf8'));
for (const path of [plugins.d3, plugins.jqplot, plugins.jqplotStyle,
        'node_modules/jquery/dist/jquery.min.js', 'node_modules/updated-jqplot/dist/plugins/jqplot.highlighter.js']) {
    await copyFile(path, join(out, basename(path)));
}
await build({entryPoints: ['data.js'], outfile: join(out, 'data.js'), bundle: true, minify: true,
    loader: {'.woff2': 'dataurl', '.woff': 'dataurl', '.svg': 'dataurl', '.png': 'dataurl'}, legalComments: 'inline'});
await copyFile('index.html', join(out, 'index.html'));
await buildGallery(build, out);
await writeFile(join(out, 'assets.txt'), (await readdir(out)).filter(f => f !== 'assets.txt').sort().join('\n'));
