import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright';

const base = process.argv[2];
execFileSync(process.env.JAVA_HOME + '/bin/java', [...(process.env.CATALOG_CLIENT_JAVA_OPTIONS ? JSON.parse(process.env.CATALOG_CLIENT_JAVA_OPTIONS) : ['-cp', process.env.CATALOG_CLIENT_CLASSPATH]), 'ProductBindingClient', base],
    {stdio: 'inherit', timeout: 20000, env: {...process.env, HTTP_ENABLED: 'false', HTTPS_ENABLED: 'false'}});
const browser = await chromium.launch();
try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const first = await page.goto(base);
    assert.equal(first.status(), 200);
    await page.getByRole('link', {name: 'Field notebook'}).click();
    assert.equal(new URL(page.url()).pathname, '/products/notebook');
    assert.equal((await page.reload()).status(), 200);

    const panel = page.getByRole('button', {name: 'Notebook specifications'});
    await panel.click();
    await page.locator('mat-expansion-panel-header[aria-expanded="true"]').waitFor();
    await page.getByText('48 numbered pages').waitFor({state: 'visible'});

    assert.equal(await page.locator('#quantity').innerText(), '1');
    await page.getByRole('button', {name: 'Add another notebook'}).click();
    await page.locator('#quantity', {hasText: '2'}).waitFor();

    const email = page.getByRole('textbox', {name: 'Email address'});
    await email.fill('invalid');
    await email.blur();
    const validation = page.getByText('Enter a valid email address');
    await validation.waitFor({state: 'visible'});
    await email.fill('reader@example.org');
    await email.blur();
    await validation.waitFor({state: 'hidden'});

    for (const [button, id, expected] of [
        ['Check stock', 'notebook', '12 notebooks available'],
        ['Check unavailable stock', 'missing', 'Stock unavailable'],
    ]) {
        const [response] = await Promise.all([
            page.waitForResponse(r => r.url() === base + '/graphql'),
            page.getByRole('button', {name: button, exact: true}).click(),
        ]);
        assert.equal(response.request().postDataJSON().variables.id, id);
        assert.equal(response.status(), 200);
        const result = await response.json();
        if (id === 'notebook') {
            assert.equal(result.data.availability, expected);
            assert.equal(result.errors, undefined);
        } else {
            assert.equal(result.data, null);
            assert.deepEqual(result.errors[0].path, ['availability']);
        }
        await page.locator('#stock-result', {hasText: expected}).waitFor({state: 'visible'});
    }
    await page.getByRole('link', {name: 'Generated product card'}).click();
    const card = page.locator('[data-sku="notebook"]');
    await card.waitFor();
    assert.deepEqual(await card.locator('p').allTextContents(), ['Field notebook', '48 numbered pages']);
    assert.equal((await page.request.get(base + '/generated/products/missing')).status(), 404);
    const source = await page.request.get(base + '/generated/source/NotebookCard.java');
    assert.equal(source.status(), 200);
    const binding = new URL('../../angular-catalog/target/generated-sources/product/com/jwebmp/examples/catalog/generated/NotebookCard.java', import.meta.url);
    assert.equal(await source.text(), await readFile(binding, 'utf8'));
    console.log('Compiled product binding rendered both fields, unknown SKU returned 404, and runtime export matched the compiled source byte for byte.');
    assert.deepEqual(errors, []);
    console.log('Catalog navigation, deep link, Material panel, email validation and GraphQL success/error passed.');
} finally {
    await browser.close();
}
