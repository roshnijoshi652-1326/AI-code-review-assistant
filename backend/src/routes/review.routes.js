const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/review.controller');
const { validateAuth, validateReviewRequest, validateReportId } = require('../middlewares/validator');
const { optionalAuth } = require('../middlewares/authMiddleware');

// Authentication Routes
router.post('/auth/register', validateAuth, reviewController.register);
router.post('/auth/login', validateAuth, reviewController.login);

// Code Review & Analysis Route (supports optional JWT token)
router.post('/review', optionalAuth, validateReviewRequest, reviewController.processCodeReview);

// Reports & Analytics Routes
router.get('/report/:id', validateReportId, reviewController.generateReport);
router.get('/dashboard', reviewController.getDashboardStats);

module.exports = router;
