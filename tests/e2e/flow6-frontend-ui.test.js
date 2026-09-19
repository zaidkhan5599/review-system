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

  test('6.5 Angular compiled bundle serves Privacy Policy, DPDP Act 2023, and PII consent assets', async () => {
    const fs = require('fs');
    const path = require('path');
    const browserDist = path.join(__dirname, '../../dist/frontend/browser');
    const files = fs.readdirSync(browserDist);
    const mainJs = files.find(f => f.startsWith('main-') && f.endsWith('.js'));
    assert.ok(mainJs, 'main-*.js must exist in build output');

    const content = fs.readFileSync(path.join(browserDist, mainJs), 'utf8');
    assert.ok(content.includes('DPDP Act 2023'), 'Compiled bundle must reference DPDP Act 2023');
    assert.ok(content.includes('privacy@genuinereviews.com') || content.includes('privacy&#64;genuinereviews.com'), 'Bundle must reference grievance email');
    assert.ok(content.includes('PII & Data Held'), 'Bundle must include PII tabs');
  });
});
