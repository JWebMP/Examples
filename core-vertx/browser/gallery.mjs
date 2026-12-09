import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const base = process.argv[2];
const browser = await chromium.launch();
try {
    const context = await browser.newContext();
    const page = await context.newPage();
    page.setDefaultTimeout(4500);
    const errors = [];
    page.on('pageerror', error => {errors.push(error.message); console.error(error.message);});
    const fontLoads = [];
    page.on('response', r => {if (r.request().resourceType() === 'font') fontLoads.push([r.status(), r.url()]);});
    const url = base + '/showcase/gallery.html';
    assert.equal((await page.goto(url)).status(), 200);
    await page.waitForFunction(() => document.querySelector('#identity').value.includes(' / '), undefined, {timeout: 8000});
    const identity = await page.locator('#identity').innerText();
    await page.reload();
    await page.getByText(identity, {exact:true}).waitFor();
    const second = await context.newPage();
    await second.goto(url);
    await second.waitForFunction(() => document.querySelector('#identity').value.includes(' / '));
    const [otherDevice, otherTab] = (await second.locator('#identity').innerText()).split(' / ');
    const [device, tab] = identity.split(' / ');
    assert.equal(device, otherDevice);
    assert.notEqual(tab, otherTab);
    assert.match(device, /^[a-f0-9-]{36}$/); assert.match(otherTab, /^[a-f0-9-]{36}$/);
    await second.close();
    const isolated = await browser.newContext();
    try {
        const fresh = await isolated.newPage();
        await fresh.goto(url);
        await fresh.waitForFunction(() => document.querySelector('#identity').value.includes(' / '));
        const [freshDevice, freshTab] = (await fresh.locator('#identity').innerText()).split(' / ');
        assert.notEqual(freshDevice, device);
        assert.notEqual(freshTab, tab);
    } finally {
        await isolated.close();
    }
    await page.getByRole('button', {name: 'Reset device identifier'}).click();
    await page.waitForFunction(previous => {
        const ids = document.querySelector('#identity')?.value.split(' / ');
        return ids?.length === 2 && ids[0] !== previous;
    }, device);
    const [resetDevice, sameTab] = (await page.locator('#identity').innerText()).split(' / ');
    assert.match(resetDevice, /^[a-f0-9-]{36}$/);
    assert.equal(sameTab, tab);
    assert.equal((await page.request.post(base + '/showcase/identity', {data: {device:'invalid',tab}})).status(), 400);
    console.log('Named Guice providers returned the stored device and tab IDs across reload and a separate tab.');

    const columns = page.locator('#order-summary > section');
    for (const [width, sideBySide] of [[390, false], [1024, true]]) {
        await page.setViewportSize({width, height: 800});
        const [first, next] = await columns.evaluateAll(sections =>
            sections.map(section => section.getBoundingClientRect().toJSON()));
        if (sideBySide) {
            assert.equal(first.top, next.top);
            assert.ok(next.left >= first.right - 1);
        } else {
            assert.equal(first.left, next.left);
            assert.ok(next.top >= first.bottom);
        }
    }
    await page.getByRole('button',{name:'Order actions'}).click();
    await page.getByRole('button',{name:'Pack notebook'}).click();
    assert.equal(await page.locator('#packed').innerText(),'Notebook packed');
    const units = page.locator('#stock thead th').nth(1);
    await units.click();
    await page.waitForFunction(()=>document.querySelector('#stock th:nth-child(2)').hasAttribute('aria-sort'));
    if (await units.getAttribute('aria-sort') === 'descending') await units.click();
    await page.waitForFunction(()=>document.querySelector('#stock tbody tr td').textContent === 'Ruler');
    assert.deepEqual(await page.locator('#stock tbody tr td:first-child').allTextContents(), ['Ruler','Pencil','Notebook']);
    await page.getByRole('searchbox').fill('Notebook');
    await page.waitForFunction(()=>document.querySelectorAll('#stock tbody tr').length === 1);
    assert.deepEqual(await page.locator('#stock tbody tr td:first-child').allTextContents(), ['Notebook']);
    const prepare = page.getByRole('tab', {name: 'Prepare'});
    const dispatch = page.getByRole('tab', {name: 'Dispatch'});
    await prepare.focus();
    await page.keyboard.press('ArrowDown');
    assert.equal(await dispatch.evaluate(el => el === document.activeElement), true);
    await page.keyboard.press('Enter');
    await page.getByText('Label the parcel').waitFor({state:'visible'});
    await page.getByText('Count the pages').waitFor({state:'hidden'});
    await page.getByText('Flag for review').click();
    assert.equal(await page.locator('#flag').evaluate(e=>e.classList.contains('packed')),true);
    await page.getByText('Move parcel').click();
    await page.waitForFunction(()=>document.getElementById('parcel').style.transform === 'translateX(100px)');
    assert.equal(await page.locator('#price').innerText(),'12,345.67');
    await page.getByLabel('Locale').selectOption('de');
    assert.equal(await page.locator('#price').innerText(),'12.345,67');
    await page.getByRole('heading',{name:'Packing guide'}).waitFor();
    assert.equal(await page.getByRole('link',{name:'order details'}).getAttribute('href'),'#orders');
    assert.match(await page.locator('#help').innerText(), /Supplier note/);
    assert.equal(await page.locator('#help small').count(), 0);
    assert.equal(await page.getByText('external reference', {exact: true}).getAttribute('href'), null);
    await page.locator('#pretty .kwd').waitFor();
    await page.locator('#prism .token.keyword').waitFor();
    for (const key of ['Enter', 'NumpadAdd']) {
        await page.getByLabel('First code').focus();
        await page.keyboard.press(key);
        assert.equal(await page.locator('#second').evaluate(el => el === document.activeElement), true, key);
    }

    await page.evaluate(()=>document.fonts.ready);
    for (const selector of ['.fa-utensils','.glyphicon-home','.material-icons-outlined','.mdi-home','.wi-day-sunny']) {
        const glyph = page.locator('#icons ' + selector);
        const state = await glyph.evaluate(async el => {
            const style = getComputedStyle(el, el.classList.contains('material-icons-outlined') ? null : '::before');
            const text = el.textContent || style.content.split(' / ')[0].replaceAll('"','');
            const faces = await document.fonts.load(style.fontWeight + ' 24px ' + style.fontFamily, text);
            return [style.fontFamily, style.content, faces.some(face=>face.status === 'loaded'), el.getBoundingClientRect().width];
        });
        assert.ok(state[2] && state[3]>0, selector + ': ' + state);
        if(selector === '.material-icons-outlined') assert.equal(state[0].replaceAll('"',''), 'Material Icons Outlined');
        else assert.ok(!['none','normal','""'].includes(state[1]), selector);
    }
    assert.ok(fontLoads.filter(x=>x[0]===200).length >= 5);
    await page.waitForFunction(()=>{
        const c=document.querySelector('#weather-canvas');
        return c && c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3 && v);
    });
    await page.locator('#open-details').click();
    const dialog = page.getByRole('dialog');
    await dialog.waitFor(); await page.keyboard.press('Escape'); await dialog.waitFor({state:'hidden'});
    await page.getByText('Notify packer').click();
    await page.getByText('Notebook ready to pack').waitFor();
    assert.equal(await page.locator('.toast').getAttribute('aria-live'), 'polite');
    await page.locator('.toast-close-button').click(); await page.locator('.toast').waitFor({state:'hidden'});
    const wave = page.locator('#wave');
    await wave.hover(); await page.mouse.down(); await wave.locator('.waves-ripple').waitFor();
    await page.mouse.up(); await wave.locator('.waves-ripple').waitFor({state:'detached'});
    await page.locator('#marker').scrollIntoViewIfNeeded();
    await page.waitForFunction(()=>document.querySelector('#visits').value==='1');
    await page.evaluate(()=>scrollTo(0,0)); await page.locator('#marker').scrollIntoViewIfNeeded();
    assert.equal(await page.locator('#visits').innerText(),'1');
    assert.deepEqual(errors, []);
    console.log('Public gallery verified Bootstrap, DataTables, easing, five icon fonts, Globalize, jQuery, jQuery UI, Markdown, PlusAsTab, Prettify, Prism, Skycons, Toastr, Waves, Waypoints and the Web Awesome dialog.');
} finally {
    await browser.close();
}
