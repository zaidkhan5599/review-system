const mysql = require('mysql2/promise');
const { Pool: PgPool } = require('pg');
const bcrypt = require('bcryptjs');
require('dotenv').config();

let dbAdapter;

async function getPool() {
  if (dbAdapter) return dbAdapter;

  const postgresUrl = process.env.REVIEW_SYSTEM_POSTGRES_URL || process.env.SUPABASE_DATABASE_URL || process.env.SUPABASE_DB_URL || process.env.POSTGRES_URL || process.env.DATABASE_URL;
  const postgresHost = process.env.REVIEW_SYSTEM_POSTGRES_HOST || process.env.POSTGRES_HOST;

  if (postgresUrl || postgresHost) {
    console.log('Connecting to PostgreSQL / Supabase database...');
    
    let cleanUrl = postgresUrl;
    if (cleanUrl && !cleanUrl.includes('uselibpqcompat=')) {
      cleanUrl += (cleanUrl.includes('?') ? '&' : '?') + 'uselibpqcompat=true';
    }

    const pgConfig = cleanUrl ? {
      connectionString: cleanUrl,
      ssl: { rejectUnauthorized: false },
      connectionTimeoutMillis: 10000,
      idleTimeoutMillis: 30000,
      max: process.env.VERCEL ? 2 : 10,
    } : {
      host: postgresHost,
      user: process.env.REVIEW_SYSTEM_POSTGRES_USER || process.env.POSTGRES_USER || 'postgres',
      password: process.env.REVIEW_SYSTEM_POSTGRES_PASSWORD || process.env.POSTGRES_PASSWORD,
      database: process.env.REVIEW_SYSTEM_POSTGRES_DATABASE || process.env.POSTGRES_DATABASE || 'postgres',
      port: parseInt(process.env.REVIEW_SYSTEM_POSTGRES_PORT || process.env.POSTGRES_PORT || '6543', 10),
      ssl: { rejectUnauthorized: false },
      connectionTimeoutMillis: 10000,
      idleTimeoutMillis: 30000,
      max: process.env.VERCEL ? 2 : 10,
    };

    const pgPool = new PgPool(pgConfig);

    dbAdapter = {
      isPg: true,
      async query(sql, params = []) {
        // Flatten params array if passed as nested array e.g. [ [a, b] ]
        const flatParams = params.length === 1 && Array.isArray(params[0]) ? params[0] : params;
        
        let paramIndex = 1;
        let pgSql = sql.replace(/\?/g, () => `$${paramIndex++}`);

        if (pgSql.trim().toUpperCase().startsWith('INSERT') && !pgSql.toUpperCase().includes('RETURNING')) {
          pgSql += ' RETURNING id';
        }

        const res = await pgPool.query(pgSql, flatParams);
        
        if (pgSql.trim().toUpperCase().startsWith('INSERT')) {
          const insertId = res.rows.length > 0 ? res.rows[0].id : null;
          return [{ insertId }, res.rows];
        }

        // Return rows matching mysql2 [rows, fields] array destructuring
        return [res.rows, res.fields];
      },
      async close() {
        await pgPool.end();
        dbAdapter = null;
      }
    };
  } else {
    console.log('Connecting to MySQL database...');
    // Create temporary connection to ensure the database exists
    try {
      const tempConnection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || 'admin',
      });

      await tempConnection.query(`CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME || 'postgres'}\``);
      await tempConnection.end();
    } catch (err) {
      console.warn('MySQL database creation check warning:', err.message);
    }

    const mysqlPool = mysql.createPool({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || 'admin',
      database: process.env.DB_NAME || 'postgres',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });

    dbAdapter = {
      isPg: false,
      async query(sql, params = []) {
        return await mysqlPool.query(sql, params);
      },
      async close() {
        await mysqlPool.end();
        dbAdapter = null;
      }
    };
  }

  return dbAdapter;
}

async function initDb() {
  const dbPool = await getPool();

  if (dbPool.isPg) {
    // 1. Create Reviewers Table in Postgres
    await dbPool.query(`
      CREATE TABLE IF NOT EXISTS reviewers (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL UNIQUE,
        mobile_number VARCHAR(255) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL
      )
    `);

    // 2. Create Companies Table in Postgres
    await dbPool.query(`
      CREATE TABLE IF NOT EXISTS companies (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        logo TEXT,
        state VARCHAR(255) NOT NULL,
        city VARCHAR(255) NOT NULL,
        location VARCHAR(255) NOT NULL,
        contact_number VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE,
        password VARCHAR(255),
        local_street VARCHAR(255),
        youtube VARCHAR(255),
        instagram VARCHAR(255),
        facebook VARCHAR(255),
        whatsapp VARCHAR(255),
        before_image TEXT,
        after_image TEXT,
        promo_video TEXT
      )
    `);

    // 3. Create Reviews Table in Postgres
    await dbPool.query(`
      CREATE TABLE IF NOT EXISTS reviews (
        id SERIAL PRIMARY KEY,
        reviewer_name VARCHAR(255) NOT NULL,
        rating INT NOT NULL,
        comment TEXT,
        timestamp BIGINT NOT NULL,
        email VARCHAR(255),
        uploaded_invoice_name VARCHAR(255),
        invoice_number VARCHAR(255),
        flag_count INT NOT NULL DEFAULT 0,
        verified BOOLEAN NOT NULL DEFAULT FALSE,
        status VARCHAR(255) NOT NULL DEFAULT 'UNVERIFIED',
        company_id INT NOT NULL,
        reviewer_id INT,
        FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
        FOREIGN KEY (reviewer_id) REFERENCES reviewers(id) ON DELETE SET NULL
      )
    `);

    // 4. Create OTPs Table in Postgres
    await dbPool.query(`
      CREATE TABLE IF NOT EXISTS otps (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255) NOT NULL,
        otp VARCHAR(6) NOT NULL,
        purpose VARCHAR(50) NOT NULL,
        expires_at BIGINT NOT NULL
      )
    `);

    // 5. Create Portfolio Items Table in Postgres
    await dbPool.query(`
      CREATE TABLE IF NOT EXISTS portfolio_items (
        id SERIAL PRIMARY KEY,
        company_id INT NOT NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        image TEXT,
        category VARCHAR(100) NOT NULL,
        created_at BIGINT NOT NULL,
        appreciations INT DEFAULT 0,
        views INT DEFAULT 0,
        budget VARCHAR(100),
        area VARCHAR(100),
        year VARCHAR(10),
        tags TEXT,
        FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
      )
    `);
  } else {
    // 1. Create Reviewers Table in MySQL
    await dbPool.query(`
      CREATE TABLE IF NOT EXISTS reviewers (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL UNIQUE,
        mobile_number VARCHAR(255) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL
      )
    `);

    // 2. Create Companies Table in MySQL
    await dbPool.query(`
      CREATE TABLE IF NOT EXISTS companies (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        logo LONGTEXT,
        state VARCHAR(255) NOT NULL,
        city VARCHAR(255) NOT NULL,
        location VARCHAR(255) NOT NULL,
        contact_number VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE,
        password VARCHAR(255),
        local_street VARCHAR(255),
        youtube VARCHAR(255),
        instagram VARCHAR(255),
        facebook VARCHAR(255),
        whatsapp VARCHAR(255),
        before_image LONGTEXT,
        after_image LONGTEXT,
        promo_video LONGTEXT
      )
    `);

    // 3. Create Reviews Table in MySQL
    await dbPool.query(`
      CREATE TABLE IF NOT EXISTS reviews (
        id INT AUTO_INCREMENT PRIMARY KEY,
        reviewer_name VARCHAR(255) NOT NULL,
        rating INT NOT NULL,
        comment TEXT,
        timestamp BIGINT NOT NULL,
        email VARCHAR(255),
        uploaded_invoice_name VARCHAR(255),
        invoice_number VARCHAR(255),
        flag_count INT NOT NULL DEFAULT 0,
        verified BOOLEAN NOT NULL DEFAULT FALSE,
        status VARCHAR(255) NOT NULL DEFAULT 'UNVERIFIED',
        company_id INT NOT NULL,
        reviewer_id INT,
        FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
        FOREIGN KEY (reviewer_id) REFERENCES reviewers(id) ON DELETE SET NULL
      )
    `);

    // 4. Create OTPs Table in MySQL
    await dbPool.query(`
      CREATE TABLE IF NOT EXISTS otps (
        id INT AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(255) NOT NULL,
        otp VARCHAR(6) NOT NULL,
        purpose VARCHAR(50) NOT NULL,
        expires_at BIGINT NOT NULL
      )
    `);

    // 5. Create Portfolio Items Table in MySQL
    await dbPool.query(`
      CREATE TABLE IF NOT EXISTS portfolio_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        company_id INT NOT NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        image LONGTEXT,
        category VARCHAR(100) NOT NULL,
        created_at BIGINT NOT NULL,
        appreciations INT DEFAULT 0,
        views INT DEFAULT 0,
        budget VARCHAR(100),
        area VARCHAR(100),
        year VARCHAR(10),
        tags TEXT,
        FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
      )
    `);
  }

  // Schema Migration: Add verified column (to preserve existing data and add it as default FALSE for future registrations)
  try {
    let revHasVerified = false;
    if (dbPool.isPg) {
      const [cols] = await dbPool.query(`
        SELECT column_name FROM information_schema.columns 
        WHERE table_name = 'reviewers' AND column_name = 'verified'
      `);
      revHasVerified = cols.length > 0;
    } else {
      const [cols] = await dbPool.query(`
        SELECT column_name FROM information_schema.columns 
        WHERE table_schema = DATABASE() AND table_name = 'reviewers' AND column_name = 'verified'
      `);
      revHasVerified = cols.length > 0;
    }

    if (!revHasVerified) {
      await dbPool.query(`ALTER TABLE reviewers ADD COLUMN verified BOOLEAN DEFAULT FALSE`);
      await dbPool.query(`UPDATE reviewers SET verified = TRUE`);
      console.log('Successfully added verified column to reviewers table and verified existing records.');
    }

    let compHasVerified = false;
    if (dbPool.isPg) {
      const [cols] = await dbPool.query(`
        SELECT column_name FROM information_schema.columns 
        WHERE table_name = 'companies' AND column_name = 'verified'
      `);
      compHasVerified = cols.length > 0;
    } else {
      const [cols] = await dbPool.query(`
        SELECT column_name FROM information_schema.columns 
        WHERE table_schema = DATABASE() AND table_name = 'companies' AND column_name = 'verified'
      `);
      compHasVerified = cols.length > 0;
    }

    if (!compHasVerified) {
      await dbPool.query(`ALTER TABLE companies ADD COLUMN verified BOOLEAN DEFAULT FALSE`);
      await dbPool.query(`UPDATE companies SET verified = TRUE`);
      console.log('Successfully added verified column to companies table and verified existing records.');
    }
  } catch (verErr) {
    console.warn('Database schema migration warning (verified column):', verErr.message);
  }

  // Schema Migration: Add local_street, social, and before/after image columns if not exists
  const targetColumns = ['local_street', 'youtube', 'instagram', 'facebook', 'whatsapp', 'before_image', 'after_image', 'promo_video', 'description', 'extra_video_1', 'extra_video_2', 'extra_video_3'];
  try {
    for (const col of targetColumns) {
      if (dbPool.isPg) {
        await dbPool.query(`ALTER TABLE companies ADD COLUMN IF NOT EXISTS ${col} TEXT`);
      } else {
        const [columns] = await dbPool.query(`
          SELECT column_name 
          FROM information_schema.columns 
          WHERE table_schema = DATABASE() 
            AND table_name = 'companies' 
            AND column_name = ?
        `, [col]);
        if (columns.length === 0) {
          await dbPool.query(`ALTER TABLE companies ADD COLUMN ${col} LONGTEXT`);
          console.log(`Successfully added ${col} column to companies table in MySQL.`);
        }
      }
    }

    // Alter existing column types to support base64 long text
    if (dbPool.isPg) {
      await dbPool.query(`ALTER TABLE companies ALTER COLUMN before_image TYPE TEXT`);
      await dbPool.query(`ALTER TABLE companies ALTER COLUMN after_image TYPE TEXT`);
      await dbPool.query(`ALTER TABLE companies ALTER COLUMN promo_video TYPE TEXT`);
    } else {
      await dbPool.query(`ALTER TABLE companies MODIFY COLUMN before_image LONGTEXT`);
      await dbPool.query(`ALTER TABLE companies MODIFY COLUMN after_image LONGTEXT`);
      await dbPool.query(`ALTER TABLE companies MODIFY COLUMN promo_video LONGTEXT`);
    }
  } catch (migErr) {
    console.warn('Database schema migration warning (columns):', migErr.message);
  }

  // Schema Migration: Add Behance columns to portfolio_items table if not exists
  const portfolioTargetColumns = [
    { name: 'appreciations', typePg: 'INT DEFAULT 0', typeMysql: 'INT DEFAULT 0' },
    { name: 'views', typePg: 'INT DEFAULT 0', typeMysql: 'INT DEFAULT 0' },
    { name: 'budget', typePg: 'TEXT', typeMysql: 'VARCHAR(100)' },
    { name: 'area', typePg: 'TEXT', typeMysql: 'VARCHAR(100)' },
    { name: 'year', typePg: 'TEXT', typeMysql: 'VARCHAR(10)' },
    { name: 'tags', typePg: 'TEXT', typeMysql: 'TEXT' }
  ];
  try {
    for (const col of portfolioTargetColumns) {
      if (dbPool.isPg) {
        await dbPool.query(`ALTER TABLE portfolio_items ADD COLUMN IF NOT EXISTS ${col.name} ${col.typePg}`);
      } else {
        const [columns] = await dbPool.query(`
          SELECT column_name 
          FROM information_schema.columns 
          WHERE table_schema = DATABASE() 
            AND table_name = 'portfolio_items' 
            AND column_name = ?
        `, [col.name]);
        if (columns.length === 0) {
          await dbPool.query(`ALTER TABLE portfolio_items ADD COLUMN ${col.name} ${col.typeMysql}`);
          console.log(`Successfully added ${col.name} column to portfolio_items table in MySQL.`);
        }
      }
    }
  } catch (migErr) {
    console.warn('Database schema migration warning (portfolio_items columns):', migErr.message);
  }

  // 6. Custom Marketplace migrations (Floor Plan, Estimator, Idea Boards & RFQs)
  try {
    // Columns for portfolio_items (Floor Plan Matcher)
    const pfCols = [
      { name: 'society_name', typePg: 'VARCHAR(255)', typeMysql: 'VARCHAR(255)' },
      { name: 'layout_type', typePg: 'VARCHAR(100)', typeMysql: 'VARCHAR(100)' },
      { name: 'walkthrough_3d', typePg: 'TEXT', typeMysql: 'TEXT' }
    ];
    for (const col of pfCols) {
      if (dbPool.isPg) {
        await dbPool.query(`ALTER TABLE portfolio_items ADD COLUMN IF NOT EXISTS ${col.name} ${col.typePg}`);
      } else {
        const [columns] = await dbPool.query(`
          SELECT column_name FROM information_schema.columns 
          WHERE table_schema = DATABASE() AND table_name = 'portfolio_items' AND column_name = ?
        `, [col.name]);
        if (columns.length === 0) {
          await dbPool.query(`ALTER TABLE portfolio_items ADD COLUMN ${col.name} ${col.typeMysql}`);
        }
      }
    }

    // Columns for companies (BoQ Estimator rates)
    const compEstCols = [
      { name: 'price_kitchen_laminate', typePg: 'INT DEFAULT 120000', typeMysql: 'INT DEFAULT 120000' },
      { name: 'price_kitchen_acrylic', typePg: 'INT DEFAULT 180000', typeMysql: 'INT DEFAULT 180000' },
      { name: 'price_kitchen_pu', typePg: 'INT DEFAULT 250000', typeMysql: 'INT DEFAULT 250000' },
      { name: 'price_kitchen_countertop', typePg: 'INT DEFAULT 35000', typeMysql: 'INT DEFAULT 35000' },
      { name: 'price_wardrobe_laminate', typePg: 'INT DEFAULT 50000', typeMysql: 'INT DEFAULT 50000' },
      { name: 'price_wardrobe_sliding', typePg: 'INT DEFAULT 75000', typeMysql: 'INT DEFAULT 75000' },
      { name: 'price_wardrobe_glass', typePg: 'INT DEFAULT 110000', typeMysql: 'INT DEFAULT 110000' },
      { name: 'price_living_tv', typePg: 'INT DEFAULT 30000', typeMysql: 'INT DEFAULT 30000' },
      { name: 'price_crockery_unit', typePg: 'INT DEFAULT 35000', typeMysql: 'INT DEFAULT 35000' },
      { name: 'price_foyer_cabinet', typePg: 'INT DEFAULT 22000', typeMysql: 'INT DEFAULT 22000' },
      { name: 'price_pooja_unit', typePg: 'INT DEFAULT 18000', typeMysql: 'INT DEFAULT 18000' },
      { name: 'price_ceiling_living', typePg: 'INT DEFAULT 40000', typeMysql: 'INT DEFAULT 40000' },
      { name: 'price_ceiling_full', typePg: 'INT DEFAULT 85000', typeMysql: 'INT DEFAULT 85000' },
      { name: 'price_painting_royale', typePg: 'INT DEFAULT 48000', typeMysql: 'INT DEFAULT 48000' },
      { name: 'price_accent_wall', typePg: 'INT DEFAULT 16000', typeMysql: 'INT DEFAULT 16000' },
      { name: 'price_wooden_flooring', typePg: 'INT DEFAULT 32000', typeMysql: 'INT DEFAULT 32000' },
      { name: 'price_bathroom_vanity', typePg: 'INT DEFAULT 14000', typeMysql: 'INT DEFAULT 14000' }
    ];
    for (const col of compEstCols) {
      if (dbPool.isPg) {
        await dbPool.query(`ALTER TABLE companies ADD COLUMN IF NOT EXISTS ${col.name} ${col.typePg}`);
      } else {
        const [columns] = await dbPool.query(`
          SELECT column_name FROM information_schema.columns 
          WHERE table_schema = DATABASE() AND table_name = 'companies' AND column_name = ?
        `, [col.name]);
        if (columns.length === 0) {
          await dbPool.query(`ALTER TABLE companies ADD COLUMN ${col.name} ${col.typeMysql}`);
        }
      }
    }

    // Backfill any NULL company pricing to baseline defaults
    await dbPool.query(`
      UPDATE companies 
      SET price_kitchen_laminate = COALESCE(price_kitchen_laminate, 120000),
          price_kitchen_acrylic = COALESCE(price_kitchen_acrylic, 180000),
          price_kitchen_pu = COALESCE(price_kitchen_pu, 250000),
          price_kitchen_countertop = COALESCE(price_kitchen_countertop, 35000),
          price_wardrobe_laminate = COALESCE(price_wardrobe_laminate, 50000),
          price_wardrobe_sliding = COALESCE(price_wardrobe_sliding, 75000),
          price_wardrobe_glass = COALESCE(price_wardrobe_glass, 110000),
          price_living_tv = COALESCE(price_living_tv, 30000),
          price_crockery_unit = COALESCE(price_crockery_unit, 35000),
          price_foyer_cabinet = COALESCE(price_foyer_cabinet, 22000),
          price_pooja_unit = COALESCE(price_pooja_unit, 18000),
          price_ceiling_living = COALESCE(price_ceiling_living, 40000),
          price_ceiling_full = COALESCE(price_ceiling_full, 85000),
          price_painting_royale = COALESCE(price_painting_royale, 48000),
          price_accent_wall = COALESCE(price_accent_wall, 16000),
          price_wooden_flooring = COALESCE(price_wooden_flooring, 32000),
          price_bathroom_vanity = COALESCE(price_bathroom_vanity, 14000)
    `);

    // Backfill society name and layouts for existing portfolio items
    await dbPool.query(`
      UPDATE portfolio_items 
      SET society_name = COALESCE(society_name, 'Amanora Park Town'),
          layout_type = COALESCE(layout_type, '2 BHK - Type A'),
          walkthrough_3d = COALESCE(walkthrough_3d, 'https://my.matterport.com/show/?m=JGPnGqyZ6zo')
      WHERE society_name IS NULL
    `);

    // Tables for Idea Boards & RFQs
    if (dbPool.isPg) {
      await dbPool.query(`
        CREATE TABLE IF NOT EXISTS idea_boards (
          id SERIAL PRIMARY KEY,
          reviewer_id INT NOT NULL,
          title VARCHAR(255) NOT NULL,
          created_at BIGINT NOT NULL,
          FOREIGN KEY (reviewer_id) REFERENCES reviewers(id) ON DELETE CASCADE
        )
      `);
      await dbPool.query(`
        CREATE TABLE IF NOT EXISTS idea_board_items (
          id SERIAL PRIMARY KEY,
          idea_board_id INT NOT NULL,
          portfolio_item_id INT NOT NULL,
          FOREIGN KEY (idea_board_id) REFERENCES idea_boards(id) ON DELETE CASCADE,
          FOREIGN KEY (portfolio_item_id) REFERENCES portfolio_items(id) ON DELETE CASCADE
        )
      `);
      await dbPool.query(`
        CREATE TABLE IF NOT EXISTS rfqs (
          id SERIAL PRIMARY KEY,
          reviewer_id INT NOT NULL,
          company_id INT NOT NULL,
          idea_board_id INT,
          message TEXT,
          status VARCHAR(50) DEFAULT 'PENDING',
          reply TEXT,
          created_at BIGINT NOT NULL,
          FOREIGN KEY (reviewer_id) REFERENCES reviewers(id) ON DELETE CASCADE,
          FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
          FOREIGN KEY (idea_board_id) REFERENCES idea_boards(id) ON DELETE SET NULL
        )
      `);
    } else {
      await dbPool.query(`
        CREATE TABLE IF NOT EXISTS idea_boards (
          id INT AUTO_INCREMENT PRIMARY KEY,
          reviewer_id INT NOT NULL,
          title VARCHAR(255) NOT NULL,
          created_at BIGINT NOT NULL,
          FOREIGN KEY (reviewer_id) REFERENCES reviewers(id) ON DELETE CASCADE
        )
      `);
      await dbPool.query(`
        CREATE TABLE IF NOT EXISTS idea_board_items (
          id INT AUTO_INCREMENT PRIMARY KEY,
          idea_board_id INT NOT NULL,
          portfolio_item_id INT NOT NULL,
          FOREIGN KEY (idea_board_id) REFERENCES idea_boards(id) ON DELETE CASCADE,
          FOREIGN KEY (portfolio_item_id) REFERENCES portfolio_items(id) ON DELETE CASCADE
        )
      `);
      await dbPool.query(`
        CREATE TABLE IF NOT EXISTS rfqs (
          id INT AUTO_INCREMENT PRIMARY KEY,
          reviewer_id INT NOT NULL,
          company_id INT NOT NULL,
          idea_board_id INT,
          message TEXT,
          status VARCHAR(50) DEFAULT 'PENDING',
          reply TEXT,
          created_at BIGINT NOT NULL,
          FOREIGN KEY (reviewer_id) REFERENCES reviewers(id) ON DELETE CASCADE,
          FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
          FOREIGN KEY (idea_board_id) REFERENCES idea_boards(id) ON DELETE SET NULL
        )
      `);
    }
    console.log('Successfully applied database migrations for Floor Plan, Estimator, and Idea Boards.');
  } catch (estErr) {
    console.warn('Database schema migration warning (marketplace features):', estErr.message);
  }

  // Update existing companies to have demo social links & before/after images if empty (for demonstration)
  try {
    await dbPool.query(`
      UPDATE companies 
      SET youtube = COALESCE(NULLIF(youtube, ''), 'https://youtube.com'),
          instagram = COALESCE(NULLIF(instagram, ''), 'https://instagram.com'),
          facebook = COALESCE(NULLIF(facebook, ''), 'https://facebook.com'),
          whatsapp = COALESCE(NULLIF(whatsapp, ''), 'https://wa.me/919876543210'),
          before_image = COALESCE(NULLIF(before_image, ''), 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=800&h=500&q=80'),
          after_image = COALESCE(NULLIF(after_image, ''), 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=800&h=500&q=80'),
          promo_video = COALESCE(NULLIF(promo_video, ''), 'https://assets.mixkit.co/videos/preview/mixkit-kitchen-interior-design-with-wooden-details-42036-large.mp4')
      WHERE before_image IS NULL OR before_image = ''
         OR after_image IS NULL OR after_image = ''
         OR promo_video IS NULL OR promo_video = ''
    `);

    // Upgrade legacy HTTP Unsplash URLs to secure HTTPS (fixes mixed-content broken images on Vercel)
    await dbPool.query(`
      UPDATE companies 
      SET logo = REPLACE(logo, 'http://images.unsplash.com', 'https://images.unsplash.com'),
          before_image = REPLACE(before_image, 'http://images.unsplash.com', 'https://images.unsplash.com'),
          after_image = REPLACE(after_image, 'http://images.unsplash.com', 'https://images.unsplash.com')
      WHERE logo LIKE 'http://images.unsplash.com%'
         OR before_image LIKE 'http://images.unsplash.com%'
         OR after_image LIKE 'http://images.unsplash.com%'
    `);

    // Seed default descriptions and extra videos if empty
    await dbPool.query(`
      UPDATE companies 
      SET description = CASE 
        WHEN name = 'DesignCo' THEN 'Creating functional and beautiful spaces tailored to you.'
        WHEN name = 'HomeStyle' THEN 'Minimal design. Maximum impact. Spaces that feel like home.'
        WHEN name = 'Elite Spaces' THEN 'Luxury interiors for modern living. Thoughtful. Timeless. You.'
        WHEN name = 'Luxe Living' THEN 'Elevating everyday living with custom interior solutions.'
        WHEN name = 'Modern Nest' THEN 'Modern aesthetics meets functional design for urban homes.'
        WHEN name = 'Pixel Interiors' THEN 'Bringing virtual dreams to reality with precision.'
        WHEN name = 'Connaught Decors' THEN 'Classic luxury and heritage designs for modern offices.'
        ELSE 'Premium interior design services tailored to your lifestyle.'
      END,
      extra_video_1 = COALESCE(NULLIF(extra_video_1, ''), 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'),
      extra_video_2 = COALESCE(NULLIF(extra_video_2, ''), 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'),
      extra_video_3 = COALESCE(NULLIF(extra_video_3, ''), 'https://www.youtube.com/watch?v=dQw4w9WgXcQ')
      WHERE description IS NULL OR description = ''
    `);
  } catch (updErr) {
    console.warn('Could not update demo links and images or run SSL migration:', updErr.message);
  }

  // Seed sample data if database is empty
  const [rows] = await dbPool.query('SELECT COUNT(*) as count FROM companies');
  const count = parseInt(rows[0].count, 10);
  if (count === 0) {
    console.log('Seeding initial sample data into database...');
    const hashedPass = await bcrypt.hash('password123', 10);

    const companies = [
      ['DesignCo', 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=200&h=200&q=80', 'Maharashtra', 'Pune', 'Baner', '9876543210', 'designco@example.com', hashedPass, 'https://youtube.com', 'https://instagram.com', 'https://facebook.com', 'https://wa.me/919876543210', 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=800&h=500&q=80', 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=800&h=500&q=80'],
      ['HomeStyle', 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=200&h=200&q=80', 'Maharashtra', 'Pune', 'Kondhwa', '8765432109', 'homestyle@example.com', hashedPass, 'https://youtube.com', 'https://instagram.com', 'https://facebook.com', 'https://wa.me/919876543210', 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=800&h=500&q=80', 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=800&h=500&q=80'],
      ['Elite Spaces', 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=200&h=200&q=80', 'Maharashtra', 'Mumbai', 'Bandra', '7654321098', 'elitespaces@example.com', hashedPass, 'https://youtube.com', 'https://instagram.com', 'https://facebook.com', 'https://wa.me/919876543210', 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=800&h=500&q=80', 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=800&h=500&q=80'],
      ['Luxe Living', 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=200&h=200&q=80', 'Maharashtra', 'Mumbai', 'Andheri', '6543210987', 'luxeliving@example.com', hashedPass, 'https://youtube.com', 'https://instagram.com', 'https://facebook.com', 'https://wa.me/919876543210', 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=800&h=500&q=80', 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=800&h=500&q=80'],
      ['Modern Nest', 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=200&h=200&q=80', 'Karnataka', 'Bangalore', 'Indiranagar', '5432109876', 'modernnest@example.com', hashedPass, 'https://youtube.com', 'https://instagram.com', 'https://facebook.com', 'https://wa.me/919876543210', 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=800&h=500&q=80', 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=800&h=500&q=80'],
      ['Pixel Interiors', 'https://images.unsplash.com/photo-1617806118233-18e1db207f62?auto=format&fit=crop&w=200&h=200&q=80', 'Karnataka', 'Bangalore', 'Whitefield', '4321098765', 'pixelinteriors@example.com', hashedPass, 'https://youtube.com', 'https://instagram.com', 'https://facebook.com', 'https://wa.me/919876543210', 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=800&h=500&q=80', 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=800&h=500&q=80'],
      ['Connaught Decors', 'https://images.unsplash.com/photo-1616046229478-9901c5536a45?auto=format&fit=crop&w=200&h=200&q=80', 'Delhi', 'New Delhi', 'Connaught Place', '3210987654', 'connaught@example.com', hashedPass, 'https://youtube.com', 'https://instagram.com', 'https://facebook.com', 'https://wa.me/919876543210', 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=800&h=500&q=80', 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=800&h=500&q=80'],
    ];

    const insertedCompanies = [];
    for (const c of companies) {
      const [result] = await dbPool.query(
        'INSERT INTO companies (name, logo, state, city, location, contact_number, email, password, youtube, instagram, facebook, whatsapp, before_image, after_image) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        c
      );
      insertedCompanies.push({ id: result.insertId, name: c[0] });
    }

    const c1Id = insertedCompanies.find(c => c.name === 'DesignCo').id;
    const c2Id = insertedCompanies.find(c => c.name === 'HomeStyle').id;
    const c3Id = insertedCompanies.find(c => c.name === 'Elite Spaces').id;
    const c5Id = insertedCompanies.find(c => c.name === 'Modern Nest').id;

    const timestamp = Date.now();
    const reviews = [
      ['John Doe', 5, 'Great service and extremely professional team! Loved their design ideas.', timestamp, 'john.doe@example.com', null, null, 0, true, 'VERIFIED', c1Id],
      ['Aishwarya R.', 4, 'Very creative designs. Execution was timely. Highly recommended.', timestamp, 'aishwarya@example.com', null, null, 0, true, 'VERIFIED', c1Id],
      ['Ramesh Kumar', 3, 'Decent work but communication could be improved. Overall average.', timestamp, 'ramesh@example.com', null, null, 0, true, 'VERIFIED', c1Id],
      ['Neha Sharma', 5, 'Excellent style! They understood exactly what we wanted for our home.', timestamp, 'neha@example.com', null, null, 0, true, 'VERIFIED', c2Id],
      ['Sanjay G.', 5, 'Mind-blowing designs. Complete transformation of my living room!', timestamp, 'sanjay@example.com', null, null, 0, true, 'VERIFIED', c2Id],
      ['Rahul Mehta', 4, 'Very premium designs, but slightly on the expensive side.', timestamp, 'rahul@example.com', null, null, 0, true, 'VERIFIED', c3Id],
      ['Karthik S.', 5, 'Outstanding execution! The project finished 10 days ahead of schedule.', timestamp, 'karthik@example.com', null, null, 0, true, 'VERIFIED', c5Id],
    ];

    for (const r of reviews) {
      await dbPool.query(
        'INSERT INTO reviews (reviewer_name, rating, comment, timestamp, email, uploaded_invoice_name, invoice_number, flag_count, verified, status, company_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        r
      );
    }
    console.log('Sample data seeded successfully.');
  }

  // Seed sample portfolio items if empty
  try {
    const [portRows] = await dbPool.query('SELECT COUNT(*) as count FROM portfolio_items');
    const portCount = parseInt(portRows[0].count, 10);
    if (portCount === 0) {
      console.log('Seeding initial sample portfolio items...');
      const [dbCompanies] = await dbPool.query('SELECT id, name FROM companies');
      const sampleImages = {
        'Living Room': 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=800&q=80',
        'Kitchen': 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=800&q=80',
        'Bedroom': 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=800&q=80',
        'Office': 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=800&q=80',
        'Dining Room': 'https://images.unsplash.com/photo-1617806118233-18e1db207f62?auto=format&fit=crop&w=800&q=80',
        'Commercial': 'https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=800&q=80'
      };
      
      const timestamp = Date.now();
      for (const comp of dbCompanies) {
        const projects = [
          [
            `${comp.name} Modern Living Space`, 
            `A minimalist yet warm living room design emphasizing clean lines, natural wood elements, and bespoke ambient lighting for a relaxing home environment.`, 
            sampleImages['Living Room'], 
            'Living Room', 
            timestamp,
            78, // appreciations
            345, // views
            "₹6 - ₹8 Lakhs", // budget
            "1,200 sq ft", // area
            "2026", // year
            "Minimalist, Natural Wood, Cozy, Ambient Lighting" // tags
          ],
          [
            `${comp.name} Contemporary Kitchen`, 
            `An open-layout modular kitchen featuring premium soft-close cabinets, quartz countertops, and smart integrated appliances with a sage green color theme.`, 
            sampleImages['Kitchen'], 
            'Kitchen', 
            timestamp,
            92, // appreciations
            412, // views
            "₹5 - ₹7 Lakhs", // budget
            "350 sq ft", // area
            "2025", // year
            "Modular, Sage Green, Quartz Countertops, Smart Kitchen" // tags
          ],
          [
            `${comp.name} Serene Master Bedroom`, 
            `A luxurious bedroom designed with custom headboard upholstery, warm lighting schemes, walk-in wardrobe storage, and cozy organic textures.`, 
            sampleImages['Bedroom'], 
            'Bedroom', 
            timestamp,
            64, // appreciations
            290, // views
            "₹4 - ₹6 Lakhs", // budget
            "450 sq ft", // area
            "2026", // year
            "Serene, Luxury Headboard, Warm Lights, Organic Textures" // tags
          ],
          [
            `${comp.name} Ergonomic Home Office`, 
            `A productive workspace featuring built-in bookshelves, an adjustable height desk, clutter-free wire management, and comfortable acoustic panels.`, 
            sampleImages['Office'], 
            'Office', 
            timestamp,
            51, // appreciations
            210, // views
            "₹3 - ₹5 Lakhs", // budget
            "250 sq ft", // area
            "2026", // year
            "Productive, Ergonomic Desk, Bookshelves, Wire Management" // tags
          ],
          [
            `${comp.name} Elegant Dining Suite`, 
            `A luxury dining room layout featuring a custom solid oak table, plush velvet chairs, statement gold pendant lighting, and a mirror feature wall.`, 
            sampleImages['Dining Room'], 
            'Dining Room', 
            timestamp,
            88, // appreciations
            390, // views
            "₹5 - ₹8 Lakhs", // budget
            "320 sq ft", // area
            "2025", // year
            "Luxury, Solid Oak Table, Velvet Chairs, Gold Accent, Mirror Wall" // tags
          ],
          [
            `${comp.name} Premium Corporate Headquarters`, 
            `A high-end corporate office design prioritizing open collaborations, sleek conference glass partitions, ergonomic pods, and architectural green walls.`, 
            sampleImages['Commercial'], 
            'Commercial', 
            timestamp,
            120, // appreciations
            580, // views
            "₹25 - ₹35 Lakhs", // budget
            "3,500 sq ft", // area
            "2026", // year
            "Corporate, Open Workspace, Glass Partition, Vertical Garden, Ergonomic" // tags
          ]
        ];
        
        for (const proj of projects) {
          await dbPool.query(
            'INSERT INTO portfolio_items (company_id, title, description, image, category, created_at, appreciations, views, budget, area, year, tags) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [comp.id, proj[0], proj[1], proj[2], proj[3], proj[4], proj[5], proj[6], proj[7], proj[8], proj[9], proj[10]]
          );
        }
      }
      console.log('Sample portfolio items seeded successfully.');
    }
  } catch (portErr) {
    console.warn('Could not seed portfolio items:', portErr.message);
  }
}

async function closeDb() {
  if (dbAdapter && dbAdapter.close) {
    await dbAdapter.close();
    dbAdapter = null;
  }
}

module.exports = {
  getPool,
  initDb,
  closeDb,
};
