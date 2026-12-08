import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const base = process.argv[2];
const browser = await chromium.launch();
try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const exchanges = [];
    page.on('websocket', socket => {
        const exchange = {sent: [], received: []};
        exchanges.push(exchange);
        socket.on('framesent', frame => exchange.sent.push(JSON.parse(frame.payload)));
        socket.on('framereceived', frame => exchange.received.push(frame.payload));
    });
    const greetings = new Set();
    for (let visit = 0; visit < 2; visit++) {
        const asset = page.waitForResponse(response => response.url() === base + '/assets/hello.js');
        const response = await page.goto(base + '/hello');
        assert.equal(response.status(), 200);
        assert.equal((await asset).status(), 200);
        await page.waitForSelector('#greeting[data-deliveries="1"]', { timeout: 8000 });
        const greeting = await page.locator('#greeting').innerText();
        assert.match(greeting, /^Hello [0-9a-f-]{36}$/);
        greetings.add(greeting);
        console.log('Rendered page, loaded asset and received correlated reply:', greeting);
    }
    assert.equal(greetings.size, 2);
    assert.equal((await page.request.get(base + '/hello-unknown')).status(), 404);
    const invalid = {componentId: 'greeting', parameters: {correlation: 'x'.repeat(65)}};
    const rejection = await page.evaluate(event => new Promise(resolve => {
        const socket = new WebSocket(new URL('/events', location.href.replace(/^http/, 'ws')));
        socket.addEventListener('open', () => socket.send(JSON.stringify(event)));
        socket.addEventListener('close', ({code, reason}) => resolve({code, reason}));
    }), invalid);
    assert.deepEqual(rejection, {code: 1008, reason: 'Invalid greeting event'});
    await page.close();
    assert.equal(exchanges.length, 3);
    for (const {sent, received} of exchanges.slice(0, 2)) {
        assert.equal(sent.length, 1);
        assert.equal(sent[0].componentId, 'greeting');
        assert.deepEqual(received, ['Hello ' + sent[0].parameters.correlation]);
    }
    assert.deepEqual(exchanges[2], {sent: [invalid], received: []});
    assert.deepEqual(errors, []);
    console.log('Core Vert.x contract: 2 page loads, 2 bundled asset loads, 2 correlated WebSocket replies, '
        + '1 HTTP 404, 1 WebSocket policy rejection, 0 page errors.');
} finally {
    await browser.close();
}
