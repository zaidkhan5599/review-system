const { test, describe, before, after } = require('node:test');
const assert = require('node:assert');
const { startTestServer, stopTestServer, request } = require('./test-helper');

describe('Flow 6: Fullstack Production Serving & Routing E2E Suite', () => {
  before(async () => {
    await startTestServer();
  });

  after(async () => {
    await stopTestServer();
  });

  test('6.1 Root GET / serves compiled Angular SPA index.html', async () => {
    const res = await request('/');
    assert.strictEqual(res.status, 200);
    assert.ok(typeof res.body === 'string');
    assert.ok(res.body.includes('<app-root>'), 'Must render Angular root element');
    assert.ok(res.body.includes('<!doctype html>'), 'Must be valid HTML document');
  });

  test('6.2 SPA Client-side route wildcards resolve to index.html with 200', async () => {
    const routes = ['/companies', '/company/1', '/company/1/portfolio'];
    for (const route of routes) {
      const res = await request(route);
      assert.strictEqual(res.status, 200, `Route ${route} should serve index.html`);
      assert.ok(typeof res.body === 'string');
      assert.ok(res.body.includes('<app-root>'));
    }
  });

  test('6.3 Static media assets (hero image, favicon) are served properly', async () => {
    const heroRes = await request('/hero_interior.png');
    assert.strictEqual(heroRes.status, 200);
    assert.ok(heroRes.headers.get('content-type').includes('image/png'));

    const favRes = await request('/favicon.ico');
    assert.strictEqual(favRes.status, 200);
  });

  test('6.4 Unknown API endpoints return 404 JSON, not HTML wildcard', async () => {
    const res = await request('/api/non-existent-endpoint-xyz');
    assert.strictEqual(res.status, 404);
    assert.strictEqual(typeof res.body, 'object');
    assert.strictEqual(res.body.error, 'API endpoint not found');
  });
});
