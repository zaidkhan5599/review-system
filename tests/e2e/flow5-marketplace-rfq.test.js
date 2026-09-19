const { test, describe, before, after } = require('node:test');
const assert = require('node:assert');
const { startTestServer, stopTestServer, request, getPool } = require('./test-helper');

describe('Flow 5: Discovery & Marketplace E2E Suite (Floor Plans, Estimator, Idea Boards, RFQ)', () => {
  let dbPool;
  const uniqueId = Date.now();
  let reviewerToken = '';
  let reviewerId = 0;
  let companyToken = '';
  let companyId = 0;
  let adminToken = '';
  let samplePortfolioItemId = 0;
  let createdBoardId = 0;
  let createdBoardItemId = 0;
  let createdRfqId = 0;

  before(async () => {
    await startTestServer();
    dbPool = await getPool();

    // 1. Admin token
    const adminLogin = await request('/api/auth/login', {
      method: 'POST',
      body: { identifier: 'admin@genuinereviews.com', password: 'adminpassword' }
    });
    adminToken = adminLogin.body.token;

    // 2. Setup a reviewer
    const revEmail = `market_rev_${uniqueId}@test.com`;
    const revPhone = `${Math.floor(1000000000 + Math.random() * 9000000000)}`;
    await request('/api/auth/register/reviewer', {
      method: 'POST',
      body: { name: 'Market Reviewer', email: revEmail, mobileNumber: revPhone, password: 'password123' }
    });
    const [revOtps] = await dbPool.query('SELECT otp FROM otps WHERE email = ?', [revEmail]);
    const revVerify = await request('/api/auth/verify-otp', {
      method: 'POST',
      body: { email: revEmail, otp: revOtps[0].otp, role: 'reviewer' }
    });
    reviewerToken = revVerify.body.token;
    reviewerId = revVerify.body.id;

    // 3. Setup a company
    const compEmail = `market_comp_${uniqueId}@test.com`;
    const compPhone = `${Math.floor(1000000000 + Math.random() * 9000000000)}`;
    await request('/api/auth/register/company', {
      method: 'POST',
      body: {
        name: `Studio Marketplace ${uniqueId}`,
        state: 'Maharashtra',
        city: 'Pune',
        location: 'Kalyani Nagar',
        localStreet: 'Waterfront Ave',
        contactNumber: compPhone,
        email: compEmail,
        password: 'password123'
      }
    });
    const [compOtps] = await dbPool.query('SELECT otp FROM otps WHERE email = ?', [compEmail]);
    const compVerify = await request('/api/auth/verify-otp', {
      method: 'POST',
      body: { email: compEmail, otp: compOtps[0].otp, role: 'company' }
    });
    companyToken = compVerify.body.token;
    companyId = compVerify.body.id;

    // 4. Create a sample portfolio item with layout & society details for Floor Plans
    const [pItem] = await dbPool.query(
      'INSERT INTO portfolio_items (company_id, title, description, image, category, created_at, society_name, layout_type, walkthrough_3d) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [companyId, 'Amanora Modern 2BHK', 'Minimalist open kitchen plan', 'https://example.com/plan.jpg', 'Living Room', Date.now(), 'Amanora Park Town', '2 BHK - Type A', 'https://my.matterport.com/show/?m=demo']
    );
    samplePortfolioItemId = pItem.insertId;
  });

  after(async () => {
    try {
      await dbPool.query('DELETE FROM rfqs WHERE company_id = ? OR reviewer_id = ?', [companyId, reviewerId]);
      await dbPool.query('DELETE FROM idea_boards WHERE reviewer_id = ?', [reviewerId]);
      await dbPool.query('DELETE FROM portfolio_items WHERE id = ?', [samplePortfolioItemId]);
      await dbPool.query('DELETE FROM companies WHERE id = ?', [companyId]);
      await dbPool.query('DELETE FROM reviewers WHERE id = ?', [reviewerId]);
    } catch (e) {
      console.warn('Cleanup warning:', e.message);
    }
    await stopTestServer();
  });

  test('5.1 GET /api/marketplace/floor-plans returns projects with society, layout, and 3D walkthrough', async () => {
    const res = await request('/api/marketplace/floor-plans');
    assert.strictEqual(res.status, 200);
    assert.ok(Array.isArray(res.body));
    const target = res.body.find(item => item.id === samplePortfolioItemId);
    assert.ok(target, 'Target floor plan item must exist');
    assert.strictEqual(target.societyName, 'Amanora Park Town');
    assert.strictEqual(target.layoutType, '2 BHK - Type A');
    assert.ok(target.walkthrough3d.includes('matterport.com'));
    assert.ok(target.companyName);
  });

  test('5.2 POST /api/marketplace/estimate calculates accurate BoQ costs across companies', async () => {
    const res = await request('/api/marketplace/estimate', {
      method: 'POST',
      body: {
        kitchen: 'acrylic',
        wardrobe: 'sliding',
        wardrobeCount: 2,
        livingTv: true
      }
    });

    assert.strictEqual(res.status, 200);
    assert.ok(Array.isArray(res.body));
    assert.ok(res.body.length > 0);

    // Verify sorted ascending by cost
    for (let i = 0; i < res.body.length - 1; i++) {
      assert.ok(
        res.body[i].estimatedCost <= res.body[i + 1].estimatedCost,
        'Estimates should be sorted ascending by cost'
      );
    }

    // Cost verification: acrylic kitchen (180,000) + 2 sliding wardrobes (2 * 75,000 = 150,000) + TV unit (30,000) = 360,000 baseline
    const target = res.body.find(e => e.companyId === companyId);
    assert.ok(target);
    assert.strictEqual(target.estimatedCost, 360000);
    assert.ok(target.breakdown, 'Target estimate must include itemized breakdown');
    assert.strictEqual(target.breakdown.kitchen, 180000);
    assert.strictEqual(target.breakdown.wardrobes, 150000);
    assert.strictEqual(target.breakdown.livingDining, 30000);
  });

  test('5.3 POST /api/marketplace/estimate calculates comprehensive multi-room scope with itemized breakdown', async () => {
    const res = await request('/api/marketplace/estimate', {
      method: 'POST',
      body: {
        kitchen: 'pu',
        kitchenCountertop: true,
        wardrobe: 'glass',
        wardrobeCount: 2,
        livingTv: true,
        crockeryUnit: true,
        foyerCabinet: true,
        poojaUnit: true,
        falseCeiling: 'full',
        painting: 'royale',
        accentWall: true,
        woodenFlooring: true,
        bathroomVanityCount: 2
      }
    });

    assert.strictEqual(res.status, 200);
    assert.ok(Array.isArray(res.body));
    const target = res.body.find(e => e.companyId === companyId);
    assert.ok(target);
    // Calculation:
    // Kitchen: PU (250,000) + Countertop (35,000) = 285,000
    // Wardrobes: 2 * Glass (110,000) = 220,000
    // Living/Dining: TV (30,000) + Crockery (35,000) + Foyer (22,000) + Pooja (18,000) = 105,000
    // Ceilings: Full Home (85,000)
    // Walls: Royale (48,000) + Accent Wall (16,000) = 64,000
    // Flooring: Wooden (32,000)
    // Bathrooms: 2 * Vanity (14,000) = 28,000
    // Total = 285,000 + 220,000 + 105,000 + 85,000 + 64,000 + 32,000 + 28,000 = 819,000
    assert.strictEqual(target.breakdown.kitchen, 285000);
    assert.strictEqual(target.breakdown.wardrobes, 220000);
    assert.strictEqual(target.breakdown.livingDining, 105000);
    assert.strictEqual(target.breakdown.ceilings, 85000);
    assert.strictEqual(target.breakdown.walls, 64000);
    assert.strictEqual(target.breakdown.flooring, 32000);
    assert.strictEqual(target.breakdown.bathrooms, 28000);
    assert.strictEqual(target.estimatedCost, 819000);
  });

  test('5.4 Idea Boards lifecycle: create board, add item, prevent duplicate, and list items', async () => {
    // 1. Create board
    const createRes = await request('/api/marketplace/boards', {
      method: 'POST',
      headers: { Authorization: `Bearer ${reviewerToken}` },
      body: { title: 'Scandinavian Minimalist Vision' }
    });
    assert.strictEqual(createRes.status, 200);
    assert.strictEqual(createRes.body.title, 'Scandinavian Minimalist Vision');
    assert.strictEqual(createRes.body.reviewerId, reviewerId);
    createdBoardId = createRes.body.id;

    // 2. Fetch boards
    const listBoardsRes = await request('/api/marketplace/boards', {
      headers: { Authorization: `Bearer ${reviewerToken}` }
    });
    assert.strictEqual(listBoardsRes.status, 200);
    const foundBoard = listBoardsRes.body.find(b => b.id === createdBoardId);
    assert.ok(foundBoard);

    // 3. Add portfolio item to idea board
    const addItemRes = await request(`/api/marketplace/boards/${createdBoardId}/items`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${reviewerToken}` },
      body: { portfolioItemId: samplePortfolioItemId }
    });
    assert.strictEqual(addItemRes.status, 200);
    assert.strictEqual(addItemRes.body.portfolioItemId, samplePortfolioItemId);
    createdBoardItemId = addItemRes.body.id;

    // 4. Adding same item again returns 400 (duplicate prevention)
    const dupRes = await request(`/api/marketplace/boards/${createdBoardId}/items`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${reviewerToken}` },
      body: { portfolioItemId: samplePortfolioItemId }
    });
    assert.strictEqual(dupRes.status, 400);
    assert.match(dupRes.body.error, /already exists/i);

    // 5. Fetch items of the board
    const getItemsRes = await request(`/api/marketplace/boards/${createdBoardId}/items`);
    assert.strictEqual(getItemsRes.status, 200);
    assert.strictEqual(getItemsRes.body.length, 1);
    assert.strictEqual(getItemsRes.body[0].id, samplePortfolioItemId);
  });

  test('5.5 RFQ / Consultation Flow: Reviewer creates RFQ, Company responds, Admin inspects', async () => {
    // 1. Reviewer sends RFQ with idea board attached
    const sendRfqRes = await request('/api/marketplace/rfqs', {
      method: 'POST',
      headers: { Authorization: `Bearer ${reviewerToken}` },
      body: {
        companyIds: [companyId],
        ideaBoardId: createdBoardId,
        message: 'Looking for a comprehensive 2BHK interior redesign with handover in 60 days.'
      }
    });
    assert.strictEqual(sendRfqRes.status, 200);
    assert.match(sendRfqRes.body.message, /consultation requests sent/i);

    // 2. Company views received RFQs
    const compRfqList = await request('/api/marketplace/rfqs', {
      headers: { Authorization: `Bearer ${companyToken}` }
    });
    assert.strictEqual(compRfqList.status, 200);
    assert.ok(compRfqList.body.length > 0);
    const rfq = compRfqList.body.find(r => r.companyId === companyId);
    assert.ok(rfq);
    assert.strictEqual(rfq.status, 'PENDING');
    assert.strictEqual(rfq.boardTitle, 'Scandinavian Minimalist Vision');
    createdRfqId = rfq.id;

    // 3. Company responds to RFQ with quotation
    const replyRes = await request(`/api/marketplace/rfqs/${createdRfqId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${companyToken}` },
      body: {
        reply: 'We reviewed your board! We can execute this design within ₹8-10 Lakhs. Site visit scheduled.'
      }
    });
    assert.strictEqual(replyRes.status, 200);
    assert.match(replyRes.body.message, /reply submitted successfully/i);

    // 4. Reviewer checks RFQ and sees company response
    const revRfqList = await request('/api/marketplace/rfqs', {
      headers: { Authorization: `Bearer ${reviewerToken}` }
    });
    assert.strictEqual(revRfqList.status, 200);
    const updatedRfq = revRfqList.body.find(r => r.id === createdRfqId);
    assert.strictEqual(updatedRfq.status, 'RESPONDED');
    assert.ok(updatedRfq.reply.includes('Site visit scheduled'));

    // 5. Admin can view all RFQs
    const adminRfqList = await request('/api/marketplace/rfqs', {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.strictEqual(adminRfqList.status, 200);
    const adminTarget = adminRfqList.body.find(r => r.id === createdRfqId);
    assert.ok(adminTarget);
    assert.strictEqual(adminTarget.companyName, `Studio Marketplace ${uniqueId}`);
  });

  test('5.6 Board item removal and idea board deletion', async () => {
    // 1. Remove item from board
    const removeItemRes = await request(`/api/marketplace/boards/${createdBoardId}/items/${createdBoardItemId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${reviewerToken}` }
    });
    assert.strictEqual(removeItemRes.status, 200);

    // Verify empty
    const itemsRes = await request(`/api/marketplace/boards/${createdBoardId}/items`);
    assert.strictEqual(itemsRes.body.length, 0);

    // 2. Delete idea board
    const delBoardRes = await request(`/api/marketplace/boards/${createdBoardId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${reviewerToken}` }
    });
    assert.strictEqual(delBoardRes.status, 200);
  });
});
