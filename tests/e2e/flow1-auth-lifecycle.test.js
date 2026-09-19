const { test, describe, before, after } = require('node:test');
const assert = require('node:assert');
const { startTestServer, stopTestServer, request, getPool } = require('./test-helper');

describe('Flow 1: Authentication & User Lifecycle E2E Suite', () => {
  let dbPool;
  const uniqueId = Date.now();
  const testReviewerEmail = `e2e_rev_${uniqueId}@example.com`;
  const testReviewerPhone = `${Math.floor(1000000000 + Math.random() * 9000000000)}`;
  const testCompanyEmail = `e2e_comp_${uniqueId}@example.com`;
  const testCompanyPhone = `${Math.floor(1000000000 + Math.random() * 9000000000)}`;
  
  let reviewerToken = '';
  let reviewerId = 0;
  let companyToken = '';
  let companyId = 0;
  let adminToken = '';

  before(async () => {
    await startTestServer();
    dbPool = await getPool();
  });

  after(async () => {
    // Clean up created test records
    try {
      await dbPool.query('DELETE FROM otps WHERE email IN (?, ?)', [testReviewerEmail, testCompanyEmail]);
      await dbPool.query('DELETE FROM reviewers WHERE email = ?', [testReviewerEmail]);
      await dbPool.query('DELETE FROM companies WHERE email = ?', [testCompanyEmail]);
    } catch (e) {
      console.warn('Cleanup warning:', e.message);
    }
    await stopTestServer();
  });

  test('1.1 Admin login with master credentials succeeds', async () => {
    const res = await request('/api/auth/login', {
      method: 'POST',
      body: {
        identifier: 'admin@genuinereviews.com',
        password: 'adminpassword'
      }
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.role, 'ADMIN');
    assert.strictEqual(res.body.email, 'admin@genuinereviews.com');
    assert.ok(res.body.token, 'Token should be returned for admin');
    adminToken = res.body.token;
  });

  test('1.2 Login with invalid credentials returns 401', async () => {
    const res = await request('/api/auth/login', {
      method: 'POST',
      body: {
        identifier: 'admin@genuinereviews.com',
        password: 'wrong_password_123'
      }
    });

    assert.strictEqual(res.status, 401);
    assert.ok(res.body.error, 'Error message expected for invalid credentials');
  });

  test('1.3 Reviewer registration rejects invalid email or phone', async () => {
    // Bad email
    let res = await request('/api/auth/register/reviewer', {
      method: 'POST',
      body: {
        name: 'Test Reviewer',
        email: 'invalid-email',
        mobileNumber: testReviewerPhone,
        password: 'password123'
      }
    });
    assert.strictEqual(res.status, 400);

    // Bad phone (less than 10 digits)
    res = await request('/api/auth/register/reviewer', {
      method: 'POST',
      body: {
        name: 'Test Reviewer',
        email: testReviewerEmail,
        mobileNumber: '12345',
        password: 'password123'
      }
    });
    assert.strictEqual(res.status, 400);

    // Short password
    res = await request('/api/auth/register/reviewer', {
      method: 'POST',
      body: {
        name: 'Test Reviewer',
        email: testReviewerEmail,
        mobileNumber: testReviewerPhone,
        password: '123'
      }
    });
    assert.strictEqual(res.status, 400);
  });

  test('1.4 Reviewer registration creates unverified record and generates OTP', async () => {
    const res = await request('/api/auth/register/reviewer', {
      method: 'POST',
      body: {
        name: 'Test E2E Reviewer',
        email: testReviewerEmail,
        mobileNumber: testReviewerPhone,
        password: 'secretPassword123'
      }
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.email, testReviewerEmail.toLowerCase());
    assert.strictEqual(res.body.role, 'reviewer');

    // Confirm DB record exists and is unverified
    const [revs] = await dbPool.query('SELECT * FROM reviewers WHERE email = ?', [testReviewerEmail.toLowerCase()]);
    assert.strictEqual(revs.length, 1);
    assert.strictEqual(revs[0].name, 'Test E2E Reviewer');
    assert.strictEqual(!!revs[0].verified, false);
    reviewerId = revs[0].id;

    // Confirm OTP record exists
    const [otps] = await dbPool.query('SELECT * FROM otps WHERE email = ? AND purpose = ?', [testReviewerEmail.toLowerCase(), 'SIGNUP_VERIFICATION']);
    assert.strictEqual(otps.length, 1);
    assert.strictEqual(otps[0].otp.length, 6);
  });

  test('1.5 Duplicate reviewer registration is prevented', async () => {
    const res = await request('/api/auth/register/reviewer', {
      method: 'POST',
      body: {
        name: 'Duplicate Reviewer',
        email: testReviewerEmail,
        mobileNumber: testReviewerPhone,
        password: 'secretPassword123'
      }
    });

    assert.strictEqual(res.status, 400);
    assert.match(res.body.error, /already registered/i);
  });

  test('1.6 OTP verification fails with invalid code', async () => {
    const res = await request('/api/auth/verify-otp', {
      method: 'POST',
      body: {
        email: testReviewerEmail,
        otp: '000000',
        role: 'reviewer'
      }
    });

    assert.strictEqual(res.status, 400);
    assert.match(res.body.error, /invalid otp/i);
  });

  test('1.7 OTP verification succeeds with valid code, auto-logs in and deletes OTP', async () => {
    const [otps] = await dbPool.query('SELECT otp FROM otps WHERE email = ? AND purpose = ?', [testReviewerEmail.toLowerCase(), 'SIGNUP_VERIFICATION']);
    const validOtp = otps[0].otp;

    const res = await request('/api/auth/verify-otp', {
      method: 'POST',
      body: {
        email: testReviewerEmail,
        otp: validOtp,
        role: 'reviewer'
      }
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.role, 'REVIEWER');
    assert.ok(res.body.token, 'Token returned after OTP verification');
    reviewerToken = res.body.token;

    // Reviewer in DB is now verified
    const [revs] = await dbPool.query('SELECT verified FROM reviewers WHERE email = ?', [testReviewerEmail.toLowerCase()]);
    assert.strictEqual(!!revs[0].verified, true);

    // OTP record deleted
    const [remainingOtps] = await dbPool.query('SELECT * FROM otps WHERE email = ? AND purpose = ?', [testReviewerEmail.toLowerCase(), 'SIGNUP_VERIFICATION']);
    assert.strictEqual(remainingOtps.length, 0);
  });

  test('1.8 Verified Reviewer login succeeds', async () => {
    const res = await request('/api/auth/login', {
      method: 'POST',
      body: {
        identifier: testReviewerEmail,
        password: 'secretPassword123'
      }
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.role, 'REVIEWER');
    assert.strictEqual(res.body.id, reviewerId);
  });

  test('1.9 GET /api/auth/me verifies session token', async () => {
    const res = await request('/api/auth/me', {
      headers: {
        Authorization: `Bearer ${reviewerToken}`
      }
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.email, testReviewerEmail.toLowerCase());
    assert.strictEqual(res.body.role, 'REVIEWER');
  });

  test('1.10 Reviewer profile update succeeds and enforces email immutability', async () => {
    const updatedPhone = `${Math.floor(1000000000 + Math.random() * 9000000000)}`;
    const res = await request('/api/auth/profile', {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${reviewerToken}`
      },
      body: {
        name: 'Updated Reviewer Name',
        mobileNumber: updatedPhone,
        password: 'newSecretPassword123'
      }
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.name, 'Updated Reviewer Name');
    assert.strictEqual(res.body.mobileNumber, updatedPhone);
    assert.strictEqual(res.body.email, testReviewerEmail.toLowerCase(), 'Email must remain unchanged');

    // Confirm new password works
    const loginRes = await request('/api/auth/login', {
      method: 'POST',
      body: {
        identifier: testReviewerEmail,
        password: 'newSecretPassword123'
      }
    });
    assert.strictEqual(loginRes.status, 200);
    reviewerToken = loginRes.body.token;
  });

  test('1.11 Company registration creates unverified account and login triggers auto-OTP', async () => {
    const res = await request('/api/auth/register/company', {
      method: 'POST',
      body: {
        name: 'E2E Design Studio',
        logo: 'https://example.com/logo.jpg',
        state: 'Maharashtra',
        city: 'Pune',
        location: 'Kothrud',
        localStreet: 'MG Road 404',
        contactNumber: testCompanyPhone,
        email: testCompanyEmail,
        password: 'companyPassword123'
      }
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.role, 'company');

    const [comp] = await dbPool.query('SELECT * FROM companies WHERE email = ?', [testCompanyEmail.toLowerCase()]);
    assert.strictEqual(comp.length, 1);
    assert.strictEqual(!!comp[0].verified, false);
    companyId = comp[0].id;

    // Attempting login while unverified returns 403 and automatically refreshes OTP
    const unverifiedLogin = await request('/api/auth/login', {
      method: 'POST',
      body: {
        identifier: testCompanyEmail,
        password: 'companyPassword123'
      }
    });

    assert.strictEqual(unverifiedLogin.status, 403);
    assert.strictEqual(unverifiedLogin.body.unverified, true);

    // Verify company with OTP
    const [compOtps] = await dbPool.query('SELECT otp FROM otps WHERE email = ? AND purpose = ?', [testCompanyEmail.toLowerCase(), 'SIGNUP_VERIFICATION']);
    assert.ok(compOtps.length > 0);

    const verifyCompRes = await request('/api/auth/verify-otp', {
      method: 'POST',
      body: {
        email: testCompanyEmail,
        otp: compOtps[0].otp,
        role: 'company'
      }
    });

    assert.strictEqual(verifyCompRes.status, 200);
    assert.strictEqual(verifyCompRes.body.role, 'COMPANY');
    companyToken = verifyCompRes.body.token;
  });

  test('1.12 Forgot password and reset password flow via OTP', async () => {
    // 1. Request forgot password
    const forgotRes = await request('/api/auth/forgot-password', {
      method: 'POST',
      body: { email: testReviewerEmail }
    });

    assert.strictEqual(forgotRes.status, 200);

    // Check reset OTP
    const [resetOtps] = await dbPool.query('SELECT otp FROM otps WHERE email = ? AND purpose = ?', [testReviewerEmail.toLowerCase(), 'PASSWORD_RESET']);
    assert.strictEqual(resetOtps.length, 1);
    const resetOtp = resetOtps[0].otp;

    // 2. Submit reset with new password
    const resetRes = await request('/api/auth/reset-password', {
      method: 'POST',
      body: {
        email: testReviewerEmail,
        otp: resetOtp,
        newPassword: 'brandNewPassword999'
      }
    });

    assert.strictEqual(resetRes.status, 200);

    // 3. Login with newly reset password succeeds
    const loginRes = await request('/api/auth/login', {
      method: 'POST',
      body: {
        identifier: testReviewerEmail,
        password: 'brandNewPassword999'
      }
    });
    assert.strictEqual(loginRes.status, 200);

    // 4. Old password fails
    const oldLoginRes = await request('/api/auth/login', {
      method: 'POST',
      body: {
        identifier: testReviewerEmail,
        password: 'newSecretPassword123'
      }
    });
    assert.strictEqual(oldLoginRes.status, 401);
  });

  test('1.13 Logout endpoint responds cleanly', async () => {
    const res = await request('/api/auth/logout', { method: 'POST' });
    assert.strictEqual(res.status, 200);
  });
});
