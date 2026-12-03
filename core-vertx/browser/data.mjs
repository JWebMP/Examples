import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const base = process.argv[2];
const browser = await chromium.launch();
try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => { errors.push(error.message); console.error(error.message); });
    const response = await page.goto(base + '/showcase/');
    assert.equal(response.status(), 200);
    const rows = page.locator('#grid [role="row"][row-index] [col-id="item"]');
    await rows.first().waitFor();
    assert.deepEqual(await rows.allTextContents(), ['Notebook', 'Pencil', 'Ruler']);
    await page.locator('#grid [role="columnheader"][col-id="units"]').click();
    await page.waitForFunction(() => document.querySelector('#grid [row-index="0"] [col-id="item"]').textContent === 'Ruler');
    await page.getByLabel('Filter orders').fill('Pencil');
    await page.waitForFunction(() => document.querySelectorAll('#grid [row-index]').length === 1);
    assert.equal(await rows.innerText(), 'Pencil');
    await page.locator('#bars canvas').first().waitFor();
    const before = await page.locator('#bars').screenshot();
    await page.getByRole('button', {name: 'Hide units'}).click();
    await page.getByRole('button', {name: 'Show units'}).waitFor();
    assert.notDeepEqual(await page.locator('#bars').screenshot(), before);
    await page.getByText('Stock count', {exact: true}).click();
    assert.equal(await page.locator('#selected').innerText(), 'stocktake');
    const sales = await page.locator('#sales').screenshot();
    await page.getByRole('button', {name: 'Hide sales'}).click();
    await page.getByRole('button', {name: 'Show sales'}).waitFor();
    assert.notDeepEqual(await page.locator('#sales').screenshot(), sales);
    await page.frameLocator('iframe').locator('.c3-legend-item-Visitors').click();
    await page.frameLocator('iframe').locator('.c3-legend-item-Visitors.c3-legend-item-hidden').waitFor();
    assert.deepEqual(await page.locator('#sizes rect title').allTextContents(), ['Notebook: 12', 'Pencil: 8', 'Ruler: 4']);
    assert.equal(await page.locator('#gauge').innerText(), '65%');
    await page.locator('#gauge canvas').waitFor();
    assert.equal(await page.locator('#gauge canvas').evaluate(canvas => {
        const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
        return pixels.some((byte, i) => i % 4 === 3 && byte > 0);
    }), true);
    const revenue = page.locator('#revenue .jqplot-event-canvas');
    await revenue.scrollIntoViewIfNeeded();
    const position = await page.locator('#revenue').evaluate(element => {
        const plot = window.jQuery(element).data('jqplot');
        return plot.series[0].gridData[0];
    });
    await revenue.hover({position: {x: position[0], y: position[1]}});
    await page.getByText('Revenue 12', {exact: true}).waitFor();
    assert.equal((await page.request.get(base + '/showcase/unknown.js')).status(), 404);
    assert.deepEqual(errors, []);
    console.log('Community grid sort/filter, AG Charts, calendar selection, Chart.js and C3 legends, D3 bars, gauge, and jqPlot point passed.');
} finally {
    await browser.close();
}
