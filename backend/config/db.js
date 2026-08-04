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
      ['HomeStyle', 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=200&h=200&q=80', 'Maharashtra', 'Pune', 'Katraj', '8765432109', 'homestyle@example.com', hashedPass, 'https://youtube.com', 'https://instagram.com', 'https://facebook.com', 'https://wa.me/919876543210', 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=800&h=500&q=80', 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=800&h=500&q=80'],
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
}

module.exports = {
  getPool,
  initDb,
};
