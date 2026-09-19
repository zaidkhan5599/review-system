const { test, describe, before, after } = require('node:test');
const assert = require('node:assert');
const { startTestServer, stopTestServer, request, getPool } = require('./test-helper');

describe('Flow 2: Customer & Reviewer Journey E2E Suite', () => {
  let dbPool;
  const uniqueId = Date.now();
  let reviewer1Token = '';
  let reviewer1Id = 0;
  let reviewer2Token = '';
  let reviewer2Id = 0;
  let reviewer3Token = '';
  let reviewer3Id = 0;
  let targetCompanyId = 0;
  let createdReviewIds = [];

  before(async () => {
    await startTestServer();
    dbPool = await getPool();

    // Get an existing company or create one
    const [companies] = await dbPool.query('SELECT id FROM companies LIMIT 1');
    assert.ok(companies.length > 0, 'Should have at least one company seeded');
    targetCompanyId = companies[0].id;

    // Helper to register & verify a test reviewer
    const setupReviewer = async (name, emailPrefix) => {
      const email = `${emailPrefix}_${uniqueId}@test.com`;
      const phone = `${Math.floor(1000000000 + Math.random() * 9000000000)}`;
      await request('/api/auth/register/reviewer', {
        method: 'POST',
        body: { name, email, mobileNumber: phone, password: 'password123' }
      });
      const [otps] = await dbPool.query('SELECT otp FROM otps WHERE email = ?', [email]);
      const res = await request('/api/auth/verify-otp', {
        method: 'POST',
        body: { email, otp: otps[0].otp, role: 'reviewer' }
      });
      return { token: res.body.token, id: res.body.id, email };
    };

    const r1 = await setupReviewer('Reviewer Alpha', 'rev_alpha');
    reviewer1Token = r1.token;
    reviewer1Id = r1.id;

    const r2 = await setupReviewer('Reviewer Beta', 'rev_beta');
    reviewer2Token = r2.token;
    reviewer2Id = r2.id;

    const r3 = await setupReviewer('Reviewer Gamma', 'rev_gamma');
    reviewer3Token = r3.token;
    reviewer3Id = r3.id;
  });

  after(async () => {
    try {
      if (createdReviewIds.length > 0) {
        const placeholders = createdReviewIds.map(() => '?').join(',');
        await dbPool.query(`DELETE FROM reviews WHERE id IN (${placeholders})`, createdReviewIds);
      }
      await dbPool.query('DELETE FROM reviewers WHERE id IN (?, ?, ?)', [reviewer1Id, reviewer2Id, reviewer3Id]);
    } catch (e) {
      console.warn('Cleanup warning:', e.message);
    }
    await stopTestServer();
  });

  test('2.1 GET /api/companies returns formatted company list with ratings and reviews', async () => {
    const res = await request('/api/companies');
    assert.strictEqual(res.status, 200);
    assert.ok(Array.isArray(res.body));
    assert.ok(res.body.length > 0);

    const comp = res.body[0];
    assert.ok(comp.id !== undefined);
    assert.ok(comp.name !== undefined);
    assert.ok(comp.city !== undefined);
    assert.ok(typeof comp.averageRating === 'number');
    assert.ok(typeof comp.reviewCount === 'number');
    assert.ok(Array.isArray(comp.reviews));
  });

  test('2.2 GET /api/companies/search filters companies by location', async () => {
    // Search with valid location
    const res = await request('/api/companies/search?location=Pune');
    assert.strictEqual(res.status, 200);
    assert.ok(Array.isArray(res.body));
    for (const c of res.body) {
      assert.ok(
        c.city.toLowerCase() === 'pune' ||
        c.state.toLowerCase() === 'pune' ||
        c.location.toLowerCase() === 'pune'
      );
    }

    // Search without location param returns 400
    const badRes = await request('/api/companies/search');
    assert.strictEqual(badRes.status, 400);
  });

  test('2.3 GET /api/companies/:id returns single company details and GET contact/:name works', async () => {
    const res = await request(`/api/companies/${targetCompanyId}`);
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.id, targetCompanyId);
    assert.ok(res.body.name);

    // Contact endpoint
    const contactRes = await request(`/api/companies/contact/${encodeURIComponent(res.body.name)}`);
    assert.strictEqual(contactRes.status, 200);
    assert.ok(contactRes.body);
  });

  test('2.4 Submitting review requires authentication and valid rating', async () => {
    // Unauthenticated
    let res = await request(`/api/companies/${targetCompanyId}/reviews`, {
      method: 'POST',
      body: { rating: 5, comment: 'Great!' }
    });
    assert.strictEqual(res.status, 401);

    // Invalid rating (> 5)
    res = await request(`/api/companies/${targetCompanyId}/reviews`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${reviewer1Token}` },
      body: { rating: 10, comment: 'Too high' }
    });
    assert.strictEqual(res.status, 400);
  });

  test('2.5 Reviewer submits customer review without requiring invoice', async () => {
    const res = await request(`/api/companies/${targetCompanyId}/reviews`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${reviewer1Token}` },
      body: {
        rating: 5,
        comment: 'Outstanding modular kitchen woodwork and on-time handover.'
      }
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.rating, 5);
    assert.strictEqual(res.body.verified, true);
    assert.strictEqual(res.body.status, 'VERIFIED');
    assert.strictEqual(res.body.reviewerId, reviewer1Id);
    createdReviewIds.push(res.body.id);

    // Verify company rating & reviewCount recalculated
    const compRes = await request(`/api/companies/${targetCompanyId}`);
    assert.ok(compRes.body.reviewCount >= 1);
  });

  test('2.6 Duplicate review submission within 30 days is prevented', async () => {
    const res = await request(`/api/companies/${targetCompanyId}/reviews`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${reviewer1Token}` },
      body: {
        rating: 4,
        comment: 'Trying to review again too soon'
      }
    });

    assert.strictEqual(res.status, 400);
    assert.match(res.body.error, /already reviewed this company/i);
  });

  test('2.6b Reviewer can submit another review after 1 month (30 days) cooldown', async () => {
    // Fast-forward previous review timestamp to 31 days ago
    const thirtyOneDaysAgo = Date.now() - (31 * 24 * 60 * 60 * 1000);
    await dbPool.query('UPDATE reviews SET timestamp = ? WHERE reviewer_id = ? AND company_id = ?', [
      thirtyOneDaysAgo,
      reviewer1Id,
      targetCompanyId
    ]);

    // Reviewer 1 should now be able to submit a follow-up review for the same company
    const res = await request(`/api/companies/${targetCompanyId}/reviews`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${reviewer1Token}` },
      body: {
        rating: 5,
        comment: 'One month follow-up: After-sales support and post-handover warranty service has been excellent!'
      }
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.verified, true);
    assert.strictEqual(res.body.status, 'VERIFIED');
    createdReviewIds.push(res.body.id);
  });

  test('2.7 Spam keyword detection auto-flags review', async () => {
    const res = await request(`/api/companies/${targetCompanyId}/reviews`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${reviewer2Token}` },
      body: {
        rating: 5,
        comment: 'Hey friends please click here to earn money fast and subscribe!'
      }
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.status, 'FLAGGED');
    assert.strictEqual(res.body.verified, false);
    createdReviewIds.push(res.body.id);
  });

  test('2.8 Jaccard similarity detection auto-flags plagiarized review comments', async () => {
    const res = await request(`/api/companies/${targetCompanyId}/reviews`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${reviewer3Token}` },
      body: {
        rating: 5,
        // Copies comment from 2.5 almost verbatim
        comment: 'Outstanding modular kitchen woodwork and on-time handover very much.'
      }
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.status, 'FLAGGED');
    assert.strictEqual(res.body.verified, false);
    createdReviewIds.push(res.body.id);
  });

  test('2.9 Community flagging increments flag_count and demotes review after 3 flags', async () => {
    const verifiedReviewId = createdReviewIds[0];

    // Flag 1
    let res = await request(`/api/companies/reviews/${verifiedReviewId}/flag`, { method: 'POST' });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.flagCount, 1);
    assert.strictEqual(res.body.verified, true);

    // Flag 2
    res = await request(`/api/companies/reviews/${verifiedReviewId}/flag`, { method: 'POST' });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.flagCount, 2);
    assert.strictEqual(res.body.verified, true);

    // Flag 3 -> status automatically becomes FLAGGED, verified becomes false
    res = await request(`/api/companies/reviews/${verifiedReviewId}/flag`, { method: 'POST' });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.flagCount, 3);
    assert.strictEqual(res.body.status, 'FLAGGED');
    assert.strictEqual(res.body.verified, false);
  });
});
