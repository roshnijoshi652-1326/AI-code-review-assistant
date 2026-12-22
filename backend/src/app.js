const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const apiRoutes = require('./routes');
const errorHandler = require('./middlewares/errorHandler');
const ApiResponse = require('./utils/apiResponse');

const app = express();

const frontendDir = path.join(__dirname, '../../frontend');
if (fs.existsSync(frontendDir)) {
  app.use(express.static(frontendDir));
}

// Global Request Middlewares
app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// Root Welcome Endpoint & API Discovery (or serve frontend if browser requests HTML)
app.get('/', (req, res) => {
  if (req.accepts('html') && fs.existsSync(path.join(frontendDir, 'index.html'))) {
    return res.sendFile(path.join(frontendDir, 'index.html'));
  }
  return ApiResponse.success(
    res,
    {
      service: 'AI Code Review Assistant API',
      version: '1.0.0',
      documentation: {
        health: 'GET  /api/v1/health',
        register: 'POST /api/v1/auth/register',
        login: 'POST /api/v1/auth/login',
        review: 'POST /api/v1/review',
        report: 'GET  /api/v1/report/:id',
        dashboard: 'GET  /api/v1/dashboard',
      },
    },
    'Welcome to the AI Code Review Assistant API'
  );
});

// Mount modular API v1 routes
app.use('/api/v1', apiRoutes);

// Catch-all 404 Handler
app.use((req, res) => {
  return ApiResponse.error(res, `Endpoint '${req.method} ${req.originalUrl}' not found.`, 404);
});

// Global Centralized Error Handler (must be last)
app.use(errorHandler);

module.exports = app;
