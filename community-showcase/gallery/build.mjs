import {access, copyFile, readFile, writeFile} from 'node:fs/promises';
import {dirname, resolve, join} from 'node:path';
import {fileURLToPath} from 'node:url';

export async function buildGallery(build, destination) {
    const root = dirname(fileURLToPath(import.meta.url));
    const out = resolve(destination);
    const manifest = JSON.parse(await readFile(join(out, 'gallery-assets.json'), 'utf8'));
    const vendor = path => resolve(root, 'node_modules', path.replace(/^node_modules\//, ''));
    for (const declaration of Object.values(manifest)) {
        for (const path of [...declaration.scripts, ...declaration.styles]) await access(vendor(path));
    }
    const declared = (name, kind) => manifest[name + 'PageConfigurator'][kind].map(vendor);
    const scripts = [
        ...declared('JQuery', 'scripts'), ...declared('JQUI', 'scripts'), ...declared('JQEasing', 'scripts'),
        ...declared('PlusAsTab', 'scripts'), ...declared('Skycon', 'scripts'), ...declared('Prettify', 'scripts'), ...declared('Toastr', 'scripts'),
        ...declared('WavesEffect', 'scripts'), ...declared('WayPoints', 'scripts'),
        ...['@popperjs/core/dist/umd/popper.js', 'bootstrap/dist/js/bootstrap.js', 'datatables.net/js/dataTables.js',
            'cldrjs/dist/cldr.js', 'cldrjs/dist/cldr/event.js', 'cldrjs/dist/cldr/supplemental.js',
            'globalize/dist/globalize.js', 'globalize/dist/globalize/number.js'].map(vendor)
    ];
    const code = await Promise.all(scripts.map(path => readFile(path, 'utf8')));
    await writeFile(join(out, 'gallery-vendor.js'), code.join('\n;\n'));
    const css = ['Glyphicons', 'MaterialDesignIcons', 'MaterialIcons', 'WeatherIcons', 'JQUI', 'Prettify', 'Toastr']
            .flatMap(name => declared(name, 'styles'))
            .concat(['@fortawesome/fontawesome-free/css/all.min.css', 'bootstrap/dist/css/bootstrap.min.css',
                'node-waves/dist/waves.min.css', 'prismjs/themes/prism.css',
                '@awesome.me/webawesome/dist/styles/webawesome.css'].map(vendor));
    await build({stdin: {resolveDir: root, contents: css.map(path => '@import ' + JSON.stringify(path) + ';').join('\n'), loader: 'css'},
        outfile: join(out, 'gallery.css'), bundle: true, minify: true, assetNames: 'gallery-[name]-[hash]',
        loader: Object.fromEntries(['.woff2','.woff','.ttf','.svg','.eot','.png','.gif'].map(ext => [ext, 'file']))});
    await build({entryPoints: [join(root, 'gallery.js')], outfile: join(out, 'gallery.js'), bundle: true, minify: true,
        format: 'esm', legalComments: 'inline'});
    await copyFile(join(root, 'gallery.html'), join(out, 'gallery.html'));
}
