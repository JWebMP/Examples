import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseEnv} from 'node:util';
import {chromium} from 'playwright';

const base = process.argv[2];
const keys = parseEnv(await readFile(process.env.LICENSED_EXAMPLE_ENV, 'utf8'));
for (const name of ['AG_GRID_LICENSE_KEY', 'AG_CHARTS_LICENSE_KEY', 'FULLCALENDAR_SCHEDULER_LICENSE_KEY']) {
    if (!keys[name]) throw new Error('Missing ' + name);
}
const browser = await chromium.launch();
try {
    const context = await browser.newContext({timezoneId: 'UTC'});
    const external = [];
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === base) return route.continue();
        external.push(url.hostname);
        return route.abort();
    });
    const page = await context.newPage();
    const errors = [];
    const scripts = new Set();
    page.on('pageerror', err => errors.push(err.name));
    page.on('response', response => {
        if (response.ok() && new URL(response.url()).pathname.startsWith('/vendor/')) {
            scripts.add(new URL(response.url()).pathname);
        }
    });
    page.setDefaultTimeout(10000);
    assert.equal((await page.goto(base)).status(), 200);
    // Pass values as browser arguments so Playwright action diagnostics never echo the keys.
    await page.evaluate(([grid, chart, calendar]) => {
        document.querySelector('#grid-key').value = grid;
        document.querySelector('#chart-key').value = chart;
        document.querySelector('#calendar-key').value = calendar;
        document.querySelector('form').requestSubmit();
    }, [keys.AG_GRID_LICENSE_KEY, keys.AG_CHARTS_LICENSE_KEY, keys.FULLCALENDAR_SCHEDULER_LICENSE_KEY]);
    await page.getByText('Order examples ready.', {exact: true}).waitFor();
    const group = page.locator('#grid [role=row]').filter({hasText: 'South'});
    assert.equal(await group.getAttribute('aria-expanded'), 'false');
    await group.locator('.ag-group-contracted').click();
    assert.equal(await group.getAttribute('aria-expanded'), 'true');
    await page.locator('#grid').getByText('Field notebook', {exact: true}).waitFor();
    await page.locator('#grid').getByText('Pencil', {exact: true}).waitFor();
    await page.getByRole('button', {name: 'Export heatmap'}).click();
    const png = page.getByRole('link', {name: 'Download PNG'});
    await png.waitFor();
    const pixels = await png.evaluate(async link => {
        const bitmap = await createImageBitmap(await (await fetch(link.href)).blob());
        const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(bitmap, 0, 0);
        const data = ctx.getImageData(0, 0, bitmap.width, bitmap.height).data;
        const fills = new Map();
        for (let i = 0; i < data.length; i += 4) {
            const [r, g, b] = data.subarray(i, i + 3);
            if (Math.max(r,g,b) - Math.min(r,g,b) > 20) {
                const color = (r << 16) | (g << 8) | b;
                fills.set(color, (fills.get(color) ?? 0) + 1);
            }
        }
        return [...fills.values()].filter(n => n > 100).length;
    });
    assert.ok(pixels >= 2, 'Expected two colored heatmap cells in the exported PNG');
    await page.locator('#calendar .fc-resource-timeline').waitFor();
    await page.getByText('Dispatch bay', {exact: true}).waitFor();
    await page.getByText('Notebook delivery', {exact: true}).click();
    assert.equal(await page.locator('#booking').innerText(), 'delivery-12 — Dispatch bay');
    assert.equal(await page.locator('#calendar .fc-license-message').count(), 0);
    // Confirm the vendor checks this origin and package version with a non-secret negative control.
    await page.evaluate(() => {
        const host = document.createElement('div');
        host.id = 'calendar-control';
        document.body.append(host);
        new FullCalendar.Calendar(host, {initialView: 'resourceTimelineDay', schedulerLicenseKey: 'invalid'}).render();
    });
    await page.locator('#calendar-control .fc-license-message').waitFor();
    assert.equal(scripts.size, 8);
    assert.deepEqual(errors, []);
    assert.deepEqual(external, []);
    assert.equal((await page.request.get(base + '/vendor/missing.js')).status(), 404);
    console.log(JSON.stringify({chromium: browser.version(), grid: 'South expanded to Field notebook and Pencil',
        heatmap: 'two colored cells exported to PNG', calendar: 'delivery-12 selected on Dispatch bay',
        agLicenses: 'accepted', calendarLicense: 'accepted with negative control',
        vendorScriptsFromServer: scripts.size, unknownAsset: 404}));
} finally {
    await browser.close();
}
