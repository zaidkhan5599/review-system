const express = require('express');
const cors = require('cors');
const path = require('path');
const { initDb } = require('./config/db');
require('dotenv').config();

const authRoutes = require('./routes/authRoutes');
const companyRoutes = require('./routes/companyRoutes');
const reviewerRoutes = require('./routes/reviewerRoutes');
const marketplaceRoutes = require('./routes/marketplaceRoutes');
const companyController = require('./controllers/companyController');
const { authMiddleware } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 9090;

// Setup CORS middleware allowing local and production origins
app.use(
  cors({
    origin: (origin, callback) => callback(null, true),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Auto-initialize DB schema (creates tables and seeds data on first request if not already done)
let dbInitialized = false;
app.use(async (req, res, next) => {
  if (!dbInitialized && req.path.startsWith('/api')) {
    try {
      await initDb();
      dbInitialized = true;
    } catch (err) {
      console.error('Database auto-initialization error:', err);
    }
  }
  next();
});

// Serve static files from compiled Angular application (dist/frontend/browser)
app.use(express.static(path.join(__dirname, '../dist/frontend/browser')));

// Mount API routes
app.use('/api/auth', authRoutes);
app.use('/api/companies', companyRoutes);
app.use('/api/reviewers', reviewerRoutes);
app.use('/api/marketplace', marketplaceRoutes);

// Management endpoints matching Spring Boot
app.post('/api/management/companies', authMiddleware, companyController.addCompany);
app.get('/api/management/companies', companyController.getAllCompanies);

// Wildcard routing to serve Angular's index.html for any frontend SPA navigation
app.get('*', (req, res) => {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ error: 'API endpoint not found' });
  }
  const indexPath = path.join(__dirname, '../dist/frontend/browser/index.html');
  res.sendFile(indexPath, err => {
    if (err && !res.headersSent) {
      res.status(404).send('Not found');
    }
  });
});

// If run directly via "node server.js"
if (require.main === module) {
  const startServer = async () => {
    try {
      console.log('Initializing database schema and checking tables...');
      await initDb();
      dbInitialized = true;
      
      app.listen(PORT, () => {
        console.log(`Node.js Express backend server is running on http://localhost:${PORT}`);
      });
    } catch (error) {
      console.error('Failed to initialize database or start server:', error);
      process.exit(1);
    }
  };
  
  startServer();
}

module.exports = app;
