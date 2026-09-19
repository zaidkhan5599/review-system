const { test, describe, before, after } = require('node:test');
const assert = require('node:assert');
const { startTestServer, stopTestServer, request, getPool } = require('./test-helper');

describe('Flow 4: Admin Management & Moderation E2E Suite', () => {
  let dbPool;
  const uniqueId = Date.now();
  let adminToken = '';
  let reviewerToken = '';
  let testReviewerId = 0;
  let testCompanyId = 0;
  let testReviewId = 0;

  before(async () => {
    await startTestServer();
    dbPool = await getPool();

    // 1. Admin login
    const adminLoginRes = await request('/api/auth/login', {
      method: 'POST',
      body: { identifier: 'admin@genuinereviews.com', password: 'adminpassword' }
    });
    adminToken = adminLoginRes.body.token;

    // 2. Setup a test reviewer
    const revEmail = `admin_target_rev_${uniqueId}@example.com`;
    const revPhone = `${Math.floor(1000000000 + Math.random() * 9000000000)}`;
    await request('/api/auth/register/reviewer', {
      method: 'POST',
      body: { name: 'Target Reviewer', email: revEmail, mobileNumber: revPhone, password: 'password123' }
    });
    const [otps] = await dbPool.query('SELECT otp FROM otps WHERE email = ?', [revEmail]);
    const revVerify = await request('/api/auth/verify-otp', {
      method: 'POST',
      body: { email: revEmail, otp: otps[0].otp, role: 'reviewer' }
    });
    reviewerToken = revVerify.body.token;
    testReviewerId = revVerify.body.id;

    // 3. Setup a test company
    const [compResult] = await dbPool.query(
      'INSERT INTO companies (name, logo, state, city, location, contact_number, email, local_street, verified) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      ['Admin Test Studio', '', 'Delhi', 'New Delhi', 'Connaught Place', '9123456780', `admin_comp_${uniqueId}@test.com`, 'Janpath Road', true]
    );
    testCompanyId = compResult.insertId;

    // 4. Setup a test review
    const [revResult] = await dbPool.query(
      'INSERT INTO reviews (reviewer_name, rating, comment, timestamp, email, flag_count, verified, status, company_id, reviewer_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      ['Target Reviewer', 3, 'Average preliminary consultation.', Date.now(), revEmail, 0, false, 'UNVERIFIED', testCompanyId, testReviewerId]
    );
    testReviewId = revResult.insertId;
  });

  after(async () => {
    try {
      await dbPool.query('DELETE FROM reviews WHERE company_id = ?', [testCompanyId]);
      await dbPool.query('DELETE FROM companies WHERE id = ?', [testCompanyId]);
      await dbPool.query('DELETE FROM reviewers WHERE id = ?', [testReviewerId]);
    } catch (e) {
      console.warn('Cleanup warning:', e.message);
    }
    await stopTestServer();
  });

  test('4.1 Non-admin is rejected with 403 on admin-only reviewer routes', async () => {
    const res = await request('/api/reviewers', {
      headers: { Authorization: `Bearer ${reviewerToken}` }
    });
    assert.strictEqual(res.status, 403);
    assert.match(res.body.error, /admin role required/i);
  });

  test('4.2 Admin can fetch all registered reviewers and fetch reviewer by ID', async () => {
    // List all
    const listRes = await request('/api/reviewers', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.strictEqual(listRes.status, 200);
    assert.ok(Array.isArray(listRes.body));
    const target = listRes.body.find(r => r.id === testReviewerId);
    assert.ok(target, 'Target reviewer must be present in admin list');

    // Get single
    const singleRes = await request(`/api/reviewers/${testReviewerId}`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.strictEqual(singleRes.status, 200);
    assert.strictEqual(singleRes.body.name, 'Target Reviewer');
  });

  test('4.3 Admin updates reviewer profile details', async () => {
    const newPhone = `${Math.floor(1000000000 + Math.random() * 9000000000)}`;
    const res = await request(`/api/reviewers/${testReviewerId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        name: 'Target Reviewer Moderated',
        email: `admin_target_rev_${uniqueId}@example.com`,
        mobileNumber: newPhone
      }
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.reviewer.name, 'Target Reviewer Moderated');
    assert.strictEqual(res.body.reviewer.mobileNumber, newPhone);
  });

  test('4.4 Admin creates and updates design company profiles', async () => {
    // Create company
    const newCompName = `Corporate Interiors ${uniqueId}`;
    const addRes = await request('/api/management/companies', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        name: newCompName,
        state: 'Karnataka',
        city: 'Bangalore',
        location: 'Whitefield',
        localStreet: 'ITPL Main Rd',
        contactNumber: '9988776655'
      }
    });
    assert.strictEqual(addRes.status, 200);
    assert.match(addRes.body.message, /company added successfully/i);

    // Update company
    const updateRes = await request(`/api/companies/${testCompanyId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        name: 'Admin Test Studio Luxury Renovation',
        city: 'Gurugram'
      }
    });
    assert.strictEqual(updateRes.status, 200);
    assert.strictEqual(updateRes.body.name, 'Admin Test Studio Luxury Renovation');
    assert.strictEqual(updateRes.body.city, 'Gurugram');

    // Clean up created company
    await dbPool.query('DELETE FROM companies WHERE name = ?', [newCompName]);
  });

  test('4.5 Admin verifies an unverified customer review', async () => {
    const res = await request(`/api/companies/reviews/${testReviewId}/verify`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` }
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.id, testReviewId);
    assert.strictEqual(res.body.verified, true);
    assert.strictEqual(res.body.status, 'VERIFIED');
  });

  test('4.6 Admin updates review rating and comment (validates PUT /api/companies/reviews/:id routing)', async () => {
    const res = await request(`/api/companies/reviews/${testReviewId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        rating: 4,
        comment: 'Moderated comment: Quality of execution was satisfactory after site revisions.',
        verified: true,
        status: 'VERIFIED'
      }
    });

    assert.strictEqual(res.status, 200, 'PUT /api/companies/reviews/:id must succeed (not shadowed by /:id)');
    assert.strictEqual(res.body.id, testReviewId);
    assert.strictEqual(res.body.rating, 4);
    assert.strictEqual(res.body.comment, 'Moderated comment: Quality of execution was satisfactory after site revisions.');
  });

  test('4.7 Admin deletes review', async () => {
    const res = await request(`/api/companies/reviews/${testReviewId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` }
    });

    assert.strictEqual(res.status, 200);
    assert.match(res.body.message, /review deleted successfully/i);

    // Confirm deleted in DB
    const [rows] = await dbPool.query('SELECT * FROM reviews WHERE id = ?', [testReviewId]);
    assert.strictEqual(rows.length, 0);
  });

  test('4.8 Admin deletes reviewer account', async () => {
    const res = await request(`/api/reviewers/${testReviewerId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` }
    });

    assert.strictEqual(res.status, 200);
    assert.match(res.body.message, /reviewer deleted successfully/i);

    const [rows] = await dbPool.query('SELECT * FROM reviewers WHERE id = ?', [testReviewerId]);
    assert.strictEqual(rows.length, 0);
  });
});
