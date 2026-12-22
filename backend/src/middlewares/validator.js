const ApiResponse = require('../utils/apiResponse');
const { validateLanguageMatch } = require('../utils/languageValidator');

const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
const MAX_CODE_LENGTH = 50000; // 50KB character limit for optimal LLM context & DoS prevention
const MAX_PASSWORD_LENGTH = 72; // Bcrypt truncates silently at 72 bytes; enforce strict boundary
const REPORT_ID_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;

/**
 * Detects whether a string is actual programming source code rather than generic natural language/prose.
 * Rejects conversational greetings, plain text sentences, questions, etc.
 *
 * @param {string} input - Text to inspect
 * @returns {boolean} True if input contains programming code structures
 */
const isSourceCode = (input) => {
  if (!input || typeof input !== 'string') return false;
  const text = input.trim();
  if (text.length === 0) return false;

  // Single word or conversational greetings/prose
  const conversationalRegex = /^(?:hello|hi|hey|howdy|hola|how are you|how are u|good (?:morning|evening|afternoon)|greetings|what is this|who are you|can you help|test|testing|sample|asdf|qwerty|foo bar)[\s.?!]*$/i;
  if (conversationalRegex.test(text)) {
    return false;
  }

  // Pure natural language sentences without code tokens or keywords
  const pureSentenceRegex = /^[a-zA-Z\s,.'?!]+$/;
  if (pureSentenceRegex.test(text)) {
    const keywords = /\b(function|def|class|const|let|var|val|import|from|export|return|public|private|protected|static|void|int|float|double|char|boolean|bool|string|interface|type|struct|enum|fn|mut|impl|async|await|try|catch|finally|throw|if|else|elif|for|while|do|switch|case|select|where|insert|delete|echo|print|println|System|console)\b/i;
    if (!keywords.test(text)) {
      return false;
    }
  }

  // Strong code indicators
  const codePatterns = [
    /\b(function|def|class|const|let|var|val|import|from|export|return|public|private|protected|static|void|int|float|double|char|boolean|bool|interface|type|struct|enum|fn|mut|impl|async|await|try|catch|finally|throw|switch|case)\b/,
    /\b(SELECT|INSERT\s+INTO|UPDATE\s+\w+\s+SET|DELETE\s+FROM|CREATE\s+TABLE|ALTER\s+TABLE|DROP\s+TABLE)\b/i,
    /<\/?[a-z][a-z0-9]*(?:\s+[^>]*)?>/i,
    /[{}];/,
    /=>|->|::|\+\+|--|===|!==|&&|\|\|/,
    /\b[a-zA-Z_]\w*\s*=\s*[^=]/,
    /\b(print|println|printf|console\.(?:log|warn|error)|System\.out\.println|echo|fetch|require)\s*\(/,
    /\b[a-zA-Z_]\w*\s*\([^)]*\)\s*\{?/,
    /\b(if|while|for)\s*\(.*?\)/,
    /\b(def|class|if|elif|else|for|while|try|except|with)\s+.*?:/,
    /^(?:\/\/|#|\/\*).*?\n/
  ];

  return codePatterns.some((pattern) => pattern.test(text));
};

/**
 * Validates authentication requests (Registration & Login)
 */
const validateAuth = (req, res, next) => {
  const body = req.body || {};
  let { email, password } = body;

  if (!email || typeof email !== 'string') {
    return ApiResponse.error(res, 'Field "email" is required and must be a string.', 400);
  }

  email = email.trim().toLowerCase();
  if (email.length > 254 || !EMAIL_REGEX.test(email)) {
    return ApiResponse.error(res, 'A valid email address (max 254 characters) is required.', 400);
  }

  if (!password || typeof password !== 'string') {
    return ApiResponse.error(res, 'Field "password" is required and must be a string.', 400);
  }

  if (password.length < 6) {
    return ApiResponse.error(res, 'Password must be at least 6 characters long.', 400);
  }

  if (Buffer.byteLength(password, 'utf8') > MAX_PASSWORD_LENGTH) {
    return ApiResponse.error(
      res,
      `Password exceeds maximum allowable security limit of ${MAX_PASSWORD_LENGTH} bytes.`,
      400
    );
  }

  // Sanitize normalized email back to request body
  req.body.email = email;
  req.body.password = password;

  next();
};

/**
 * Validates and normalizes code review submission requests
 */
const validateReviewRequest = (req, res, next) => {
  const body = req.body || {};
  let { code, language } = body;

  // Edge Case: Code is missing or wrong type
  if (code === undefined || code === null || typeof code !== 'string') {
    return ApiResponse.error(res, 'Field "code" is required and must be a string.', 400);
  }

  // Edge Case: Empty or whitespace-only code
  const trimmedCode = code.trim();
  if (trimmedCode.length === 0) {
    return ApiResponse.error(res, 'Source code cannot be empty or only whitespace.', 400);
  }

  // Edge Case: Binary or non-printable garbage submitted
  // Checks for control characters except standard tabs, newlines, carriage returns
  if (/[\x00-\x08\x0B\x0C\x0E-\x1F]/.test(code)) {
    return ApiResponse.error(
      res,
      'Invalid payload: Binary or non-printable control characters detected in source code.',
      400
    );
  }

  // Edge Case: Code exceeds safe size limit
  if (trimmedCode.length > MAX_CODE_LENGTH) {
    return ApiResponse.error(
      res,
      `Code length (${trimmedCode.length} chars) exceeds the maximum allowed limit of ${MAX_CODE_LENGTH} characters.`,
      413
    );
  }

  // Edge Case: Code wrapped in markdown backticks by the user
  let normalizedCode = trimmedCode;
  const markdownMatch = normalizedCode.match(/^```([a-zA-Z0-9#+-]*)\r?\n([\s\S]*?)\r?\n```$/);
  if (markdownMatch) {
    // If the markdown code fence specified a language and user didn't, adopt it
    if (markdownMatch[1] && (!language || language === 'auto')) {
      language = markdownMatch[1];
    }
    normalizedCode = markdownMatch[2].trim();
  }

  // Edge Case: Code is purely comment slashes or single characters
  if (/^(?:\/\/[^\r\n]*|#[^\r\n]*|\/\*[\s\S]*?\*\/|\s*)*$/.test(normalizedCode)) {
    return ApiResponse.error(
      res,
      'Source code must contain executable logic, not just comments or whitespace.',
      400
    );
  }

  // Edge Case: Text is generic natural language, greeting, or conversational prose, not code
  if (!isSourceCode(normalizedCode)) {
    return ApiResponse.error(
      res,
      'Invalid input: The submitted text does not appear to be programming code. AI Code Reviewer only responds to source code.',
      400
    );
  }

  // Edge Case: Language parameter sanitization
  if (typeof language === 'string' && language.trim()) {
    const cleanLang = language.trim().toLowerCase().slice(0, 30);
    req.body.language = /^[a-zA-Z0-9#+.-]+$/.test(cleanLang) ? cleanLang : 'auto';
  } else {
    req.body.language = 'auto';
  }

  // Cross-Language Mismatch Validation
  const langMatch = validateLanguageMatch(normalizedCode, req.body.language);
  if (!langMatch.isValid) {
    return ApiResponse.error(res, langMatch.message, 400, {
      selectedLanguage: langMatch.selectedLanguage,
      detectedLanguage: langMatch.detectedLanguage,
    });
  }

  req.body.detectedLanguage = langMatch.detectedLanguage;
  req.body.code = normalizedCode;
  next();
};

/**
 * Validates report ID parameters to prevent path traversal & injection
 */
const validateReportId = (req, res, next) => {
  const { id } = req.params;

  if (!id || typeof id !== 'string' || !REPORT_ID_REGEX.test(id.trim())) {
    return ApiResponse.error(
      res,
      'Invalid report ID format. Report ID must be alphanumeric and up to 64 characters.',
      400
    );
  }

  req.params.id = id.trim();
  next();
};

module.exports = {
  validateAuth,
  validateReviewRequest,
  validateReportId,
  isSourceCode,
};
