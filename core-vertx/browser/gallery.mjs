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
    assert.equal((await page.request.post(base + '/showcase/identity', {data: {device:'invalid',tab}})).status(), 400);
    console.log('Named Guice providers returned the stored device and tab IDs across reload and a separate tab.');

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
    await page.getByText('Dispatch',{exact:true}).click();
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
    await page.locator('#pretty .kwd').waitFor();
    await page.locator('#prism .token.keyword').waitFor();
    await page.getByLabel('First code').focus();
    await page.keyboard.press('NumpadAdd');
    assert.equal(await page.locator('#second').evaluate(e=>e === document.activeElement),true);

    await page.evaluate(()=>document.fonts.ready);
    for (const selector of ['.fa-utensils','.glyphicon-home','.material-icons','.mdi-home','.ti-home','.wi-day-sunny']) {
        const glyph = page.locator('#icons ' + selector);
        const state = await glyph.evaluate(async el => {
            const style = getComputedStyle(el, el.classList.contains('material-icons') ? null : '::before');
            const text = el.textContent || style.content.split(' / ')[0].replaceAll('"','');
            const faces = await document.fonts.load(style.fontWeight + ' 24px ' + style.fontFamily, text);
            return [style.fontFamily, style.content, faces.some(face=>face.status === 'loaded'), el.getBoundingClientRect().width];
        });
        assert.ok(state[2] && state[3]>0, selector + ': ' + state);
        if(selector === '.material-icons') assert.equal(state[0].replaceAll('"',''), 'Material Icons Outlined');
        else assert.ok(!['none','normal','""'].includes(state[1]), selector);
    }
    assert.ok(fontLoads.filter(x=>x[0]===200).length >= 6);
    await page.waitForFunction(()=>{
        const c=document.querySelector('#weather-canvas');
        return c && c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3 && v);
    });
    await page.locator('#open-details').click();
    const dialog = page.getByRole('dialog');
    await dialog.waitFor(); await page.keyboard.press('Escape'); await dialog.waitFor({state:'hidden'});
    await page.getByText('Notify packer').click();
    await page.getByText('Notebook ready to pack').waitFor();
    await page.locator('.toast-close-button').click(); await page.locator('.toast').waitFor({state:'hidden'});
    const wave = page.locator('#wave');
    await wave.hover(); await page.mouse.down(); await wave.locator('.waves-ripple').waitFor();
    await page.mouse.up(); await wave.locator('.waves-ripple').waitFor({state:'detached'});
    await page.locator('#marker').scrollIntoViewIfNeeded();
    await page.waitForFunction(()=>document.querySelector('#visits').value==='1');
    await page.evaluate(()=>scrollTo(0,0)); await page.locator('#marker').scrollIntoViewIfNeeded();
    assert.equal(await page.locator('#visits').innerText(),'1');
    assert.deepEqual(errors, []);
    console.log('Public gallery verified Bootstrap, DataTables, easing, six icon fonts, Globalize, jQuery, jQuery UI, Markdown, PlusAsTab, Prettify, Prism, Skycons, Toastr, Waves, Waypoints and the Web Awesome dialog.');
} finally {
    await browser.close();
}
