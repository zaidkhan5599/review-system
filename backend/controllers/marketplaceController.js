const { getPool } = require('../config/db');

// GET /api/marketplace/floor-plans
const getFloorPlans = async (req, res) => {
  const dbPool = await getPool();
  try {
    const query = `
      SELECT pi.*, c.name as company_name, c.logo as company_logo 
      FROM portfolio_items pi
      JOIN companies c ON pi.company_id = c.id
      WHERE pi.society_name IS NOT NULL AND pi.society_name != ''
      ORDER BY pi.created_at DESC
    `;
    const [items] = await dbPool.query(query);
    
    // Map database properties (snake_case) to camelCase
    const formatted = items.map(item => ({
      id: item.id,
      companyId: item.company_id,
      companyName: item.company_name,
      companyLogo: item.company_logo,
      title: item.title,
      description: item.description,
      image: item.image,
      category: item.category,
      createdAt: Number(item.created_at),
      appreciations: item.appreciations || 0,
      views: item.views || 0,
      budget: item.budget,
      area: item.area,
      year: item.year,
      tags: item.tags,
      societyName: item.society_name,
      layoutType: item.layout_type,
      walkthrough3d: item.walkthrough_3d
    }));
    
    return res.json(formatted);
  } catch (error) {
    console.error('Error fetching floor plans:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// GET /api/marketplace/boards
const getIdeaBoards = async (req, res) => {
  if (!req.user || req.user.role !== 'REVIEWER') {
    return res.status(401).json({ error: 'Unauthorized. Reviewer account required.' });
  }
  
  const dbPool = await getPool();
  try {
    const [boards] = await dbPool.query(
      'SELECT * FROM idea_boards WHERE reviewer_id = ? ORDER BY created_at DESC',
      [req.user.id]
    );
    return res.json(boards.map(b => ({
      id: b.id,
      reviewerId: b.reviewer_id,
      title: b.title,
      createdAt: Number(b.created_at)
    })));
  } catch (error) {
    console.error('Error fetching idea boards:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// POST /api/marketplace/boards
const createIdeaBoard = async (req, res) => {
  if (!req.user || req.user.role !== 'REVIEWER') {
    return res.status(401).json({ error: 'Unauthorized. Reviewer account required.' });
  }
  
  const { title } = req.body;
  if (!title || !title.trim()) {
    return res.status(400).json({ error: 'Title is required' });
  }
  
  const dbPool = await getPool();
  try {
    const [result] = await dbPool.query(
      'INSERT INTO idea_boards (reviewer_id, title, created_at) VALUES (?, ?, ?)',
      [req.user.id, title.trim(), Date.now()]
    );
    
    return res.json({ id: result.insertId, title: title.trim(), reviewerId: req.user.id });
  } catch (error) {
    console.error('Error creating idea board:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// DELETE /api/marketplace/boards/:id
const deleteIdeaBoard = async (req, res) => {
  if (!req.user || req.user.role !== 'REVIEWER') {
    return res.status(401).json({ error: 'Unauthorized. Reviewer account required.' });
  }
  
  const { id } = req.params;
  const dbPool = await getPool();
  try {
    const [boards] = await dbPool.query(
      'SELECT id FROM idea_boards WHERE id = ? AND reviewer_id = ?',
      [id, req.user.id]
    );
    if (boards.length === 0) {
      return res.status(404).json({ error: 'Board not found or access denied.' });
    }
    
    await dbPool.query('DELETE FROM idea_boards WHERE id = ?', [id]);
    return res.json({ success: true, message: 'Idea board deleted successfully.' });
  } catch (error) {
    console.error('Error deleting idea board:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// GET /api/marketplace/boards/:id/items
const getBoardItems = async (req, res) => {
  const { id } = req.params;
  const dbPool = await getPool();
  try {
    const query = `
      SELECT ibi.id as board_item_id, pi.*, c.name as company_name, c.logo as company_logo
      FROM idea_board_items ibi
      JOIN portfolio_items pi ON ibi.portfolio_item_id = pi.id
      JOIN companies c ON pi.company_id = c.id
      WHERE ibi.idea_board_id = ?
      ORDER BY ibi.id DESC
    `;
    const [items] = await dbPool.query(query, [id]);
    
    const formatted = items.map(item => ({
      boardItemId: item.board_item_id,
      id: item.id,
      companyId: item.company_id,
      companyName: item.company_name,
      companyLogo: item.company_logo,
      title: item.title,
      description: item.description,
      image: item.image,
      category: item.category,
      createdAt: Number(item.created_at),
      budget: item.budget,
      area: item.area,
      year: item.year,
      tags: item.tags,
      societyName: item.society_name,
      layoutType: item.layout_type
    }));
    
    return res.json(formatted);
  } catch (error) {
    console.error('Error fetching board items:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// POST /api/marketplace/boards/:id/items
const addBoardItem = async (req, res) => {
  if (!req.user || req.user.role !== 'REVIEWER') {
    return res.status(401).json({ error: 'Unauthorized. Reviewer account required.' });
  }
  
  const { id } = req.params; // board_id
  const { portfolioItemId } = req.body;
  if (!portfolioItemId) {
    return res.status(400).json({ error: 'portfolioItemId is required' });
  }
  
  const dbPool = await getPool();
  try {
    // Verify board belongs to user
    const [boards] = await dbPool.query(
      'SELECT id FROM idea_boards WHERE id = ? AND reviewer_id = ?',
      [id, req.user.id]
    );
    if (boards.length === 0) {
      return res.status(404).json({ error: 'Board not found or access denied.' });
    }
    
    // Check if item is already in board
    const [existing] = await dbPool.query(
      'SELECT id FROM idea_board_items WHERE idea_board_id = ? AND portfolio_item_id = ?',
      [id, portfolioItemId]
    );
    if (existing.length > 0) {
      return res.status(400).json({ error: 'Portfolio item already exists in this idea board.' });
    }
    
    const [result] = await dbPool.query(
      'INSERT INTO idea_board_items (idea_board_id, portfolio_item_id) VALUES (?, ?)',
      [id, portfolioItemId]
    );
    
    return res.json({ id: result.insertId, ideaBoardId: Number(id), portfolioItemId });
  } catch (error) {
    console.error('Error adding item to idea board:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// DELETE /api/marketplace/boards/:id/items/:itemId
const removeBoardItem = async (req, res) => {
  if (!req.user || req.user.role !== 'REVIEWER') {
    return res.status(401).json({ error: 'Unauthorized. Reviewer account required.' });
  }
  
  const { id, itemId } = req.params; // board_id, board_item_id
  const dbPool = await getPool();
  try {
    // Verify board belongs to user
    const [boards] = await dbPool.query(
      'SELECT id FROM idea_boards WHERE id = ? AND reviewer_id = ?',
      [id, req.user.id]
    );
    if (boards.length === 0) {
      return res.status(404).json({ error: 'Board not found or access denied.' });
    }
    
    await dbPool.query(
      'DELETE FROM idea_board_items WHERE id = ? AND idea_board_id = ?',
      [itemId, id]
    );
    
    return res.json({ success: true, message: 'Item removed from board successfully.' });
  } catch (error) {
    console.error('Error removing item from idea board:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// GET /api/marketplace/rfqs
const getRFQs = async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Unauthorized. Authentication required.' });
  }
  
  const dbPool = await getPool();
  try {
    let query = '';
    let params = [];
    
    if (req.user.role === 'REVIEWER') {
      query = `
        SELECT rfq.*, c.name as company_name, c.logo as company_logo, ib.title as board_title 
        FROM rfqs rfq
        JOIN companies c ON rfq.company_id = c.id
        LEFT JOIN idea_boards ib ON rfq.idea_board_id = ib.id
        WHERE rfq.reviewer_id = ?
        ORDER BY rfq.created_at DESC
      `;
      params = [req.user.id];
    } else if (req.user.role === 'COMPANY') {
      query = `
        SELECT rfq.*, r.name as reviewer_name, r.email as reviewer_email, r.mobile_number as reviewer_mobile, ib.title as board_title 
        FROM rfqs rfq
        JOIN reviewers r ON rfq.reviewer_id = r.id
        LEFT JOIN idea_boards ib ON rfq.idea_board_id = ib.id
        WHERE rfq.company_id = ?
        ORDER BY rfq.created_at DESC
      `;
      params = [req.user.id];
    } else if (req.user.role === 'ADMIN') {
      query = `
        SELECT rfq.*, c.name as company_name, r.name as reviewer_name, ib.title as board_title
        FROM rfqs rfq
        JOIN companies c ON rfq.company_id = c.id
        JOIN reviewers r ON rfq.reviewer_id = r.id
        LEFT JOIN idea_boards ib ON rfq.idea_board_id = ib.id
        ORDER BY rfq.created_at DESC
      `;
      params = [];
    } else {
      return res.status(403).json({ error: 'Forbidden.' });
    }
    
    const [rfqs] = await dbPool.query(query, params);
    
    const formatted = rfqs.map(r => ({
      id: r.id,
      reviewerId: r.reviewer_id,
      reviewerName: r.reviewer_name || null,
      reviewerEmail: r.reviewer_email || null,
      reviewerMobile: r.reviewer_mobile || null,
      companyId: r.company_id,
      companyName: r.company_name || null,
      companyLogo: r.company_logo || null,
      ideaBoardId: r.idea_board_id,
      boardTitle: r.board_title || null,
      message: r.message,
      status: r.status,
      reply: r.reply,
      createdAt: Number(r.created_at)
    }));
    
    return res.json(formatted);
  } catch (error) {
    console.error('Error fetching RFQs:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// POST /api/marketplace/rfqs
const createRFQ = async (req, res) => {
  if (!req.user || req.user.role !== 'REVIEWER') {
    return res.status(401).json({ error: 'Unauthorized. Reviewer account required.' });
  }
  
  const { companyIds, ideaBoardId, message } = req.body;
  if (!companyIds || !Array.isArray(companyIds) || companyIds.length === 0) {
    return res.status(400).json({ error: 'companyIds must be a non-empty array' });
  }
  
  const dbPool = await getPool();
  try {
    // If ideaBoardId is provided, verify it belongs to the reviewer
    if (ideaBoardId) {
      const [boards] = await dbPool.query(
        'SELECT id FROM idea_boards WHERE id = ? AND reviewer_id = ?',
        [ideaBoardId, req.user.id]
      );
      if (boards.length === 0) {
        return res.status(404).json({ error: 'Idea board not found or access denied.' });
      }
    }
    
    const timestamp = Date.now();
    for (const cId of companyIds) {
      await dbPool.query(
        'INSERT INTO rfqs (reviewer_id, company_id, idea_board_id, message, status, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        [req.user.id, cId, ideaBoardId || null, message || '', 'PENDING', timestamp]
      );
    }
    
    return res.json({ success: true, message: 'Consultation requests sent successfully.' });
  } catch (error) {
    console.error('Error sending RFQs:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// PUT /api/marketplace/rfqs/:id
const respondRFQ = async (req, res) => {
  if (!req.user || req.user.role !== 'COMPANY') {
    return res.status(401).json({ error: 'Unauthorized. Designer account required.' });
  }
  
  const { id } = req.params;
  const { reply } = req.body;
  
  if (!reply || !reply.trim()) {
    return res.status(400).json({ error: 'Reply message/quote is required' });
  }
  
  const dbPool = await getPool();
  try {
    // Verify RFQ is sent to this company
    const [rfqs] = await dbPool.query(
      'SELECT id FROM rfqs WHERE id = ? AND company_id = ?',
      [id, req.user.id]
    );
    if (rfqs.length === 0) {
      return res.status(404).json({ error: 'Request not found or access denied.' });
    }
    
    await dbPool.query(
      "UPDATE rfqs SET reply = ?, status = 'RESPONDED' WHERE id = ?",
      [reply.trim(), id]
    );
    
    return res.json({ success: true, message: 'Reply submitted successfully.' });
  } catch (error) {
    console.error('Error replying to RFQ:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

// POST /api/marketplace/estimate
const calculateEstimate = async (req, res) => {
  const {
    kitchen,
    kitchenCountertop,
    wardrobe,
    wardrobeCount,
    livingTv,
    crockeryUnit,
    foyerCabinet,
    poojaUnit,
    falseCeiling,
    painting,
    accentWall,
    woodenFlooring,
    bathroomVanityCount
  } = req.body;

  const wCount = parseInt(wardrobeCount || '0', 10);
  const bCount = parseInt(bathroomVanityCount || '0', 10);
  
  const dbPool = await getPool();
  try {
    const [companies] = await dbPool.query(`
      SELECT id, name, logo, 
             price_kitchen_laminate, price_kitchen_acrylic, price_kitchen_pu, price_kitchen_countertop,
             price_wardrobe_laminate, price_wardrobe_sliding, price_wardrobe_glass,
             price_living_tv, price_crockery_unit, price_foyer_cabinet, price_pooja_unit,
             price_ceiling_living, price_ceiling_full,
             price_painting_royale, price_accent_wall,
             price_wooden_flooring, price_bathroom_vanity
      FROM companies
    `);
    
    const estimates = companies.map(company => {
      // 1. Kitchen & Utility
      let kitchenCost = 0;
      if (kitchen === 'laminate') {
        kitchenCost += company.price_kitchen_laminate || 120000;
      } else if (kitchen === 'acrylic') {
        kitchenCost += company.price_kitchen_acrylic || 180000;
      } else if (kitchen === 'pu') {
        kitchenCost += company.price_kitchen_pu || 250000;
      }
      if (kitchenCountertop) {
        kitchenCost += company.price_kitchen_countertop || 35000;
      }

      // 2. Wardrobes
      let wardrobeCost = 0;
      if (wardrobe === 'laminate') {
        wardrobeCost += (company.price_wardrobe_laminate || 50000) * wCount;
      } else if (wardrobe === 'sliding') {
        wardrobeCost += (company.price_wardrobe_sliding || 75000) * wCount;
      } else if (wardrobe === 'glass') {
        wardrobeCost += (company.price_wardrobe_glass || 110000) * wCount;
      }

      // 3. Living & Dining
      let livingDiningCost = 0;
      if (livingTv) {
        livingDiningCost += company.price_living_tv || 30000;
      }
      if (crockeryUnit) {
        livingDiningCost += company.price_crockery_unit || 35000;
      }
      if (foyerCabinet) {
        livingDiningCost += company.price_foyer_cabinet || 22000;
      }
      if (poojaUnit) {
        livingDiningCost += company.price_pooja_unit || 18000;
      }

      // 4. Ceilings & Lighting
      let ceilingCost = 0;
      if (falseCeiling === 'living') {
        ceilingCost += company.price_ceiling_living || 40000;
      } else if (falseCeiling === 'full') {
        ceilingCost += company.price_ceiling_full || 85000;
      }

      // 5. Walls & Painting
      let wallCost = 0;
      if (painting === 'royale') {
        wallCost += company.price_painting_royale || 48000;
      }
      if (accentWall) {
        wallCost += company.price_accent_wall || 16000;
      }

      // 6. Flooring
      let flooringCost = 0;
      if (woodenFlooring) {
        flooringCost += company.price_wooden_flooring || 32000;
      }

      // 7. Bathrooms
      let bathroomCost = 0;
      if (bCount > 0) {
        bathroomCost += (company.price_bathroom_vanity || 14000) * bCount;
      }

      const totalCost = kitchenCost + wardrobeCost + livingDiningCost + ceilingCost + wallCost + flooringCost + bathroomCost;

      return {
        companyId: company.id,
        name: company.name,
        logo: company.logo,
        estimatedCost: totalCost,
        breakdown: {
          kitchen: kitchenCost,
          wardrobes: wardrobeCost,
          livingDining: livingDiningCost,
          ceilings: ceilingCost,
          walls: wallCost,
          flooring: flooringCost,
          bathrooms: bathroomCost
        }
      };
    });
    
    // Sort estimates by cost ascending
    estimates.sort((a, b) => a.estimatedCost - b.estimatedCost);
    
    return res.json(estimates);
  } catch (error) {
    console.error('Error calculating estimate:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  getFloorPlans,
  getIdeaBoards,
  createIdeaBoard,
  deleteIdeaBoard,
  getBoardItems,
  addBoardItem,
  removeBoardItem,
  getRFQs,
  createRFQ,
  respondRFQ,
  calculateEstimate
};
