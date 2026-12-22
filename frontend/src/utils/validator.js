/**
 * Code Validation and Snippet Utilities
 * Enforces strict code-only inputs and provides curated real-world samples.
 */

export {
  validateLanguageMatch,
  detectCodeLanguage,
  getLanguageDisplayName,
} from './languageValidator.js';

export const SAMPLE_SNIPPETS = {
  sql: `async function getUserProfile(req, res) {
  const userId = req.query.id;
  
  // Potential SQL Injection: unparameterized string concatenation
  const query = "SELECT * FROM users WHERE id = '" + userId + "'";
  const user = await db.query(query);
  
  return res.status(200).json(user);
}`,
  perf: `// Quadratic O(N^2) Lookup with memory thrashing
function findDuplicates(items) {
  const duplicates = [];
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      if (items[i] === items[j] && !duplicates.includes(items[i])) {
        duplicates.push(items[i]);
      }
    }
  }
  return duplicates;
}`,
  clear: ``
};

/**
 * Escapes unsafe characters for HTML rendering
 */
export const escapeHTML = (str) =>
  String(str ?? '').replace(/[&<>'"]/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;',
  }[char]));

/**
 * Client-side heuristic to verify input represents programming source code.
 * Rejects conversational text, generic questions, greetings, or plain natural prose.
 */
export const isSourceCode = (input) => {
  if (!input || typeof input !== 'string') return false;
  const text = input.trim();
  if (text.length === 0) return false;

  // 1. Strict conversational rejection
  const conversationalRegex = /^(?:hello|hi|hey|howdy|hola|how are you|how are u|good (?:morning|evening|afternoon)|greetings|what is this|who are you|can you help|test|testing|sample|asdf|qwerty|foo bar)[\s.?!]*$/i;
  if (conversationalRegex.test(text)) return false;

  // 2. Reject pure natural English sentences that lack code keywords
  const pureSentenceRegex = /^[a-zA-Z\s,.'?!]+$/;
  if (pureSentenceRegex.test(text)) {
    const keywords = /\b(function|def|class|const|let|var|val|import|from|export|return|public|private|protected|static|void|int|float|double|char|boolean|bool|string|interface|type|struct|enum|fn|mut|impl|async|await|try|catch|finally|throw|if|else|elif|for|while|do|switch|case|select|where|insert|delete|echo|print|println|System|console)\b/i;
    if (!keywords.test(text)) return false;
  }

  // 3. Positive code construct signatures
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

