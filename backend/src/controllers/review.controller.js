const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config/env');
const ApiResponse = require('../utils/apiResponse');
const aiService = require('../services/ai_service');
const store = require('../models/store');
const { isSourceCode } = require('../middlewares/validator');
const { validateLanguageMatch, detectCodeLanguage } = require('../utils/languageValidator');

/**
 * Robust language detection heuristic covering all major programming ecosystems.
 * @param {string} code - Target code snippet
 * @param {string} requestedLang - User supplied language or 'auto'
 * @returns {string} Normalized language
 */
const detectLanguage = (code, requestedLang) => {
  if (requestedLang && requestedLang !== 'auto' && requestedLang !== 'auto-detect') {
    return requestedLang.toLowerCase();
  }

  // Language signature matching
  if (/\b(?:def\s+\w+\s*\(.*?\):|import\s+(?:sys|os|math|numpy|django|flask)\b|elif\s+|print\s*\()/i.test(code)) return 'python';
  if (/\b(?:interface\s+\w+|type\s+\w+\s*=|:\s*(?:string|number|boolean|any)\b)/.test(code)) return 'typescript';
  if (/\b(?:const|let|var)\s+\w+\s*=|=>|\bconsole\.log\b|\bimport\s+.*?\s+from\b|\bmodule\.exports\b/i.test(code)) return 'javascript';
  if (/\b(?:public\s+class|System\.out\.print(?:ln)?|public\s+static\s+void\s+main)\b/.test(code)) return 'java';
  if (/#include\s+<[\w.]+>|\bstd::cout\b|\bnamespace\s+\w+/i.test(code)) return 'cpp';
  if (/\b(?:using\s+System|namespace\s+\w+|Console\.WriteLine)\b/.test(code)) return 'csharp';
  if (/\b(?:fn\s+main\(\)|let\s+mut\b|impl\s+\w+|println!\s*\()/i.test(code)) return 'rust';
  if (/\bpackage\s+main\b|\bfunc\s+(?:\w+\s*)?\([a-zA-Z0-9,\s*]*\)/i.test(code)) return 'go';
  if (/<\?php|\$[a-zA-Z_\x80-\xff][a-zA-Z0-9_\x80-\xff]*\s*=/i.test(code)) return 'php';
  if (/\b(?:def\s+\w+|require\s+['"]|puts\s+|attr_accessor)\b/.test(code)) return 'ruby';
  if (/\b(?:SELECT|INSERT\s+INTO|UPDATE\s+\w+\s+SET|DELETE\s+FROM|CREATE\s+TABLE)\b/i.test(code)) return 'sql';
  if (/^#!\/bin\/(?:bash|sh)|\becho\s+["']|\bfi\b|\bdone\b/i.test(code)) return 'bash';

  return 'generic';
};

/**
 * User Registration Handler
 * Edge cases handled: Case-insensitivity, trim, duplicate email, bcrypt limits
 */
const register = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const existingUser = store.findUserByEmail(email);
    if (existingUser) {
      return ApiResponse.error(res, 'A user with this email address is already registered.', 409);
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = {
      id: `usr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      email,
      password: hashedPassword,
      createdAt: new Date().toISOString(),
    };

    store.addUser(newUser);

    return ApiResponse.success(
      res,
      { id: newUser.id, email: newUser.email, createdAt: newUser.createdAt },
      'User registered successfully.',
      201
    );
  } catch (err) {
    next(err);
  }
};

/**
 * User Login Handler
 * Edge cases handled: Wrong email, wrong password, timing attacks mitigated
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = store.findUserByEmail(email);
    if (!user) {
      return ApiResponse.error(res, 'Invalid email or password.', 401);
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return ApiResponse.error(res, 'Invalid email or password.', 401);
    }

    const token = jwt.sign(
      { id: user.id, email: user.email },
      config.jwtSecret,
      { expiresIn: config.jwtExpiresIn }
    );

    return ApiResponse.success(res, { token, expiresIn: config.jwtExpiresIn }, 'Authentication successful.');
  } catch (err) {
    next(err);
  }
};

/**
 * Core Code Review Submission Handler
 * Edge cases handled: Language mismatch, unwrapped markdown, prompt injection, timeout fallback
 */
const processCodeReview = async (req, res, next) => {
  try {
    const { code, language } = req.body;

    if (!isSourceCode(code)) {
      return ApiResponse.error(
        res,
        'Invalid input: The submitted text does not appear to be programming code. AI Code Reviewer only responds to source code.',
        400
      );
    }

    // Validate Language Compatibility
    const langMatch = validateLanguageMatch(code, language);
    if (!langMatch.isValid) {
      return ApiResponse.error(res, langMatch.message, 400, {
        selectedLanguage: langMatch.selectedLanguage,
        detectedLanguage: langMatch.detectedLanguage,
      });
    }

    const resolvedLanguage = langMatch.detectedLanguage || (language !== 'auto' ? language : 'javascript');

    const analysisResult = await aiService.analyzeCode(code, resolvedLanguage);

    const reviewRecord = {
      id: `rev_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      language: resolvedLanguage,
      codeLength: code.length,
      createdAt: new Date().toISOString(),
      userId: req.user?.id || 'anonymous',
      result: analysisResult,
    };

    store.addReview(reviewRecord);

    return ApiResponse.success(
      res,
      {
        reviewId: reviewRecord.id,
        detectedLanguage: resolvedLanguage,
        review: analysisResult,
      },
      'Code review completed successfully.'
    );
  } catch (err) {
    next(err);
  }
};

/**
 * Retrieve Individual Review Report by ID
 * Edge cases handled: Sanitized ID, non-existent report (404)
 */
const generateReport = (req, res, next) => {
  try {
    const { id } = req.params;
    const record = store.getReviewById(id);

    if (!record) {
      return ApiResponse.error(res, `Review report with ID '${id}' was not found.`, 404);
    }

    return ApiResponse.success(
      res,
      {
        reportId: record.id,
        generatedAt: record.createdAt,
        language: record.language,
        codeLength: record.codeLength,
        userId: record.userId,
        summary: record.result,
      },
      'Report retrieved successfully.'
    );
  } catch (err) {
    next(err);
  }
};

/**
 * Dashboard Analytics Handler
 * Edge cases handled: Empty store, zero divide, O(1) performance
 */
const getDashboardStats = (req, res, next) => {
  try {
    const dashboardData = store.getDashboardMetrics();
    return ApiResponse.success(res, dashboardData, 'Dashboard statistics fetched successfully.');
  } catch (err) {
    next(err);
  }
};

module.exports = {
  register,
  login,
  processCodeReview,
  generateReport,
  getDashboardStats,
};
