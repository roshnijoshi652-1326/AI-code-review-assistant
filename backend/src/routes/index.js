const express = require('express');
const router = express.Router();

const healthRoutes = require('./health.routes');
const reviewRoutes = require('./review.routes');

// Mount sub-routers under /api/v1
router.use('/health', healthRoutes);
router.use('/', reviewRoutes);

module.exports = router;
