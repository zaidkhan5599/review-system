const { test, describe, before, after } = require('node:test');
const assert = require('node:assert');
const { startTestServer, stopTestServer, request, getPool } = require('./test-helper');

describe('Flow 3: Designer & Company Portfolio E2E Suite', () => {
  let dbPool;
  const uniqueId = Date.now();
  let company1Token = '';
  let company1Id = 0;
  let company2Token = '';
  let company2Id = 0;
  let createdPortfolioItemId = 0;

  before(async () => {
    await startTestServer();
    dbPool = await getPool();

    // Helper to register & verify a company
    const setupCompany = async (name, prefix) => {
      const email = `${prefix}_${uniqueId}@studio.com`;
      const phone = `${Math.floor(1000000000 + Math.random() * 9000000000)}`;
      await request('/api/auth/register/company', {
        method: 'POST',
        body: {
          name,
          logo: 'https://example.com/logo.png',
          state: 'Maharashtra',
          city: 'Pune',
          location: 'Baner',
          localStreet: 'High Street Plaza',
          contactNumber: phone,
          email,
          password: 'studioPassword123'
        }
      });
      const [otps] = await dbPool.query('SELECT otp FROM otps WHERE email = ?', [email]);
      const res = await request('/api/auth/verify-otp', {
        method: 'POST',
        body: { email, otp: otps[0].otp, role: 'company' }
      });
      return { token: res.body.token, id: res.body.id, email };
    };

    const c1 = await setupCompany('Studio Lux Interior', 'studio_lux');
    company1Token = c1.token;
    company1Id = c1.id;

    const c2 = await setupCompany('Atelier Design Studio', 'atelier');
    company2Token = c2.token;
    company2Id = c2.id;
  });

  after(async () => {
    try {
      await dbPool.query('DELETE FROM portfolio_items WHERE company_id IN (?, ?)', [company1Id, company2Id]);
      await dbPool.query('DELETE FROM companies WHERE id IN (?, ?)', [company1Id, company2Id]);
    } catch (e) {
      console.warn('Cleanup warning:', e.message);
    }
    await stopTestServer();
  });

  test('3.1 Company updates showcase media, links, and marketing description', async () => {
    const res = await request(`/api/companies/${company1Id}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${company1Token}` },
      body: {
        name: 'Studio Lux Interior Renowned',
        whatsapp: 'https://wa.me/919999888877',
        youtube: 'https://youtube.com/@studiolux',
        promoVideo: 'https://example.com/promo.mp4',
        description: 'Bespoke contemporary luxury living spaces with European materials.'
      }
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.name, 'Studio Lux Interior Renowned');
    assert.strictEqual(res.body.whatsapp, 'https://wa.me/919999888877');
    assert.strictEqual(res.body.youtube, 'https://youtube.com/@studiolux');
    assert.strictEqual(res.body.description, 'Bespoke contemporary luxury living spaces with European materials.');

    // Confirm retrieval matches
    const getRes = await request(`/api/companies/${company1Id}`);
    assert.strictEqual(getRes.body.whatsapp, 'https://wa.me/919999888877');
    assert.strictEqual(getRes.body.description, 'Bespoke contemporary luxury living spaces with European materials.');
  });

  test('3.2 Company A is prevented from modifying Company B profile', async () => {
    const res = await request(`/api/companies/${company2Id}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${company1Token}` },
      body: {
        name: 'Hacked Name'
      }
    });

    assert.strictEqual(res.status, 403);
    assert.match(res.body.error, /access denied/i);
  });

  test('3.3 Company publishes new portfolio project showcase', async () => {
    const res = await request(`/api/companies/${company1Id}/portfolio`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${company1Token}` },
      body: {
        title: 'Villa Riviera Living Room',
        description: 'Warm oak paneling with custom recessed architectural illumination.',
        image: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=800&q=80',
        category: 'Living Room',
        budget: '₹12 - ₹15 Lakhs',
        area: '1,800 sq ft',
        year: '2026',
        tags: 'Oak Wood, Minimalist, Ambient Lighting, Luxury'
      }
    });

    assert.strictEqual(res.status, 200);
    assert.ok(res.body.id);
    assert.strictEqual(res.body.title, 'Villa Riviera Living Room');
    assert.strictEqual(res.body.category, 'Living Room');
    assert.strictEqual(res.body.budget, '₹12 - ₹15 Lakhs');
    createdPortfolioItemId = res.body.id;

    // Verify presence in company portfolio endpoint
    const listRes = await request(`/api/companies/${company1Id}/portfolio`);
    assert.strictEqual(listRes.status, 200);
    const found = listRes.body.find(i => i.id === createdPortfolioItemId);
    assert.ok(found, 'Created portfolio item must appear in portfolio list');
  });

  test('3.4 Company A cannot publish projects to Company B portfolio', async () => {
    const res = await request(`/api/companies/${company2Id}/portfolio`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${company1Token}` },
      body: {
        title: 'Unauthorized Project',
        category: 'Kitchen',
        image: 'https://example.com/kitchen.jpg'
      }
    });

    assert.strictEqual(res.status, 403);
    assert.match(res.body.error, /access denied/i);
  });

  test('3.5 Project appreciation and view metrics increment correctly', async () => {
    // Appreciate
    const appRes = await request(`/api/companies/portfolio/${createdPortfolioItemId}/appreciate`, {
      method: 'POST'
    });
    assert.strictEqual(appRes.status, 200);
    assert.strictEqual(appRes.body.appreciations, 1);

    // View
    const viewRes = await request(`/api/companies/portfolio/${createdPortfolioItemId}/view`, {
      method: 'POST'
    });
    assert.strictEqual(viewRes.status, 200);
    assert.strictEqual(viewRes.body.views, 1);
  });

  test('3.6 Cross-company portfolio item deletion is blocked', async () => {
    const res = await request(`/api/companies/portfolio/${createdPortfolioItemId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${company2Token}` }
    });

    assert.strictEqual(res.status, 403);
    assert.match(res.body.error, /access denied/i);
  });

  test('3.7 Studio owner can delete their own portfolio item', async () => {
    const res = await request(`/api/companies/portfolio/${createdPortfolioItemId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${company1Token}` }
    });

    assert.strictEqual(res.status, 200);
    assert.match(res.body.message, /deleted successfully/i);

    // Verify item no longer exists
    const listRes = await request(`/api/companies/${company1Id}/portfolio`);
    const found = listRes.body.find(i => i.id === createdPortfolioItemId);
    assert.strictEqual(found, undefined);
  });
});
