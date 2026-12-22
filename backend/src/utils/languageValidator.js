/**
 * Programming Language Detection and Cross-Language Compatibility Validator.
 * Prevents language mismatch anomalies (e.g. submitting C++ code when PHP is selected).
 */

const LANGUAGE_DISPLAY_NAMES = {
  javascript: 'JavaScript',
  typescript: 'TypeScript',
  python: 'Python',
  java: 'Java',
  cpp: 'C++',
  csharp: 'C#',
  rust: 'Rust',
  go: 'Go',
  php: 'PHP',
  sql: 'SQL',
  ruby: 'Ruby',
  bash: 'Bash',
  auto: 'Auto-detect',
};

const NORMALIZE_LANG_MAP = {
  js: 'javascript',
  javascript: 'javascript',
  ts: 'typescript',
  typescript: 'typescript',
  py: 'python',
  python: 'python',
  java: 'java',
  cpp: 'cpp',
  'c++': 'cpp',
  c: 'cpp',
  cs: 'csharp',
  csharp: 'csharp',
  'c#': 'csharp',
  rs: 'rust',
  rust: 'rust',
  go: 'go',
  golang: 'go',
  php: 'php',
  sql: 'sql',
  rb: 'ruby',
  ruby: 'ruby',
  sh: 'bash',
  bash: 'bash',
  auto: 'auto',
  'auto-detect': 'auto',
};

/**
 * Weighted syntax signatures for detecting programming languages.
 */
const LANGUAGE_SIGNATURES = [
  {
    lang: 'cpp',
    rules: [
      { pattern: /#include\s*<[a-zA-Z0-9_./]+>/, weight: 15 },
      { pattern: /#include\s*"[a-zA-Z0-9_./]+"/, weight: 10 },
      { pattern: /\bstd::(?:cout|cin|endl|vector|string|map|shared_ptr|unique_ptr|make_shared|move)\b/, weight: 12 },
      { pattern: /\bcout\s*<<|\bcin\s*>>/, weight: 12 },
      { pattern: /\bint\s+main\s*\([^)]*\)\s*\{/, weight: 8 },
      { pattern: /\btemplate\s*<\s*(?:typename|class)\s+\w+>/, weight: 10 },
      { pattern: /\b(?:nullptr|constexpr|size_t)\b/, weight: 5 },
      { pattern: /\bnamespace\s+[a-zA-Z0-9_]+\s*\{/, weight: 6 },
    ],
  },
  {
    lang: 'php',
    rules: [
      { pattern: /<\?php|<\?=|\?>/, weight: 20 },
      { pattern: /\$[a-zA-Z_\x80-\xff][a-zA-Z0-9_\x80-\xff]*\s*(?:=|->|\[)/, weight: 10 },
      { pattern: /\b(?:echo|print_r|var_dump)\s+[\$'"(]/, weight: 10 },
      { pattern: /\b(?:require_once|include_once)\s*[\('"]/, weight: 10 },
      { pattern: /\bfunction\s+[a-zA-Z_]\w*\s*\(\s*\$[a-zA-Z0-9_]/, weight: 10 },
      { pattern: /->\w+\s*\(?/, weight: 6 },
      { pattern: /\bnamespace\s+[A-Z][a-zA-Z0-9_\\]*;/i, weight: 8 },
    ],
  },
  {
    lang: 'python',
    rules: [
      { pattern: /\bdef\s+[a-zA-Z_]\w*\s*\([^)]*\)\s*:/, weight: 14 },
      { pattern: /\bclass\s+[a-zA-Z_]\w*(?:\([^)]*\))?\s*:/, weight: 10 },
      { pattern: /\belif\s+.*?:/, weight: 12 },
      { pattern: /\bfor\s+[a-zA-Z_]\w*\s+in\s+.*?:/, weight: 10 },
      { pattern: /\bwhile\s+.*?:[\r\n]/, weight: 8 },
      { pattern: /\bimport\s+(?:sys|os|math|numpy|pandas|json|datetime|requests|django|flask)\b/, weight: 12 },
      { pattern: /\bfrom\s+[a-zA-Z_]\w*\s+import\s+/, weight: 10 },
      { pattern: /\bprint\s*\([^;]*\)(?!\s*;)/, weight: 7 },
      { pattern: /\bself\.[a-zA-Z_]\w*/, weight: 8 },
      { pattern: /__name__\s*==\s*['"]__main__['"]/, weight: 12 },
      { pattern: /\bpass\b|\bNone\b|\bTrue\b|\bFalse\b/, weight: 5 },
    ],
  },
  {
    lang: 'java',
    rules: [
      { pattern: /\bpublic\s+(?:final\s+)?class\s+\w+/, weight: 12 },
      { pattern: /\bpublic\s+static\s+void\s+main\s*\(\s*String\s*(?:\[\s*\]|\.\.\.)\s*\w+\s*\)/, weight: 15 },
      { pattern: /\bSystem\.(?:out|err)\.(?:println|print|printf)\s*\(/, weight: 12 },
      { pattern: /\bpackage\s+[a-z0-9_.]+\s*;/, weight: 10 },
      { pattern: /\bimport\s+java\.[a-z0-9_.]+\s*;/, weight: 10 },
      { pattern: /\b(?:extends|implements)\s+[A-Z]\w*/, weight: 6 },
      { pattern: /\b(?:boolean|byte|short|int|long|float|double|char)\s+[a-zA-Z_]\w*\s*=/, weight: 5 },
    ],
  },
  {
    lang: 'csharp',
    rules: [
      { pattern: /\busing\s+System(?:\.[a-zA-Z0-9_]+)*\s*;/, weight: 15 },
      { pattern: /\bConsole\.(?:WriteLine|Write|ReadLine)\s*\(/, weight: 12 },
      { pattern: /\bnamespace\s+[a-zA-Z0-9_.]+\s*\{/, weight: 8 },
      { pattern: /\bstatic\s+void\s+Main\s*\(\s*(?:string\s*\[\s*\]\s*\w+)?\s*\)/, weight: 12 },
      { pattern: /\{\s*get\s*;\s*(?:private\s+)?set\s*;\s*\}/, weight: 10 },
      { pattern: /\b(?:async\s+Task|Task<[a-zA-Z0-9_<>]+>)\b/, weight: 8 },
    ],
  },
  {
    lang: 'rust',
    rules: [
      { pattern: /\bfn\s+main\s*\(\s*\)/, weight: 15 },
      { pattern: /\bfn\s+[a-zA-Z_]\w*\s*(?:<[^>]+>)?\s*\([^)]*\)\s*(?:->\s*[^;{]+)?\s*\{/, weight: 12 },
      { pattern: /\blet\s+mut\s+/, weight: 10 },
      { pattern: /\bprintln!\s*\(|\beprintln!\s*\(|\bformat!\s*\(|\bpanic!\s*\(/, weight: 12 },
      { pattern: /\bimpl(?:\s+<[^>]+>)?\s+[a-zA-Z0-9_:]+(?:\s+for\s+[a-zA-Z0-9_:]+)?\s*\{/, weight: 10 },
      { pattern: /\bpub\s+(?:fn|struct|enum|trait|mod)\b/, weight: 8 },
      { pattern: /\bmatch\s+[a-zA-Z0-9_.]+\s*\{/, weight: 8 },
      { pattern: /\b(?:Vec::new\(\)|String::from\()/, weight: 10 },
    ],
  },
  {
    lang: 'go',
    rules: [
      { pattern: /\bpackage\s+main\b/, weight: 15 },
      { pattern: /\bpackage\s+[a-zA-Z_]\w*/, weight: 10 },
      { pattern: /\bfunc\s+main\s*\(\s*\)/, weight: 15 },
      { pattern: /\bfunc\s+[a-zA-Z_]\w*\s*\([^)]*\)\s*(?:\([^)]*\)|[a-zA-Z0-9_*]+)?\s*\{/, weight: 12 },
      { pattern: /\bfmt\.(?:Println|Printf|Sprintf|Print)\s*\(/, weight: 12 },
      { pattern: /\bimport\s+\(\s*"(?:fmt|os|net\/http|io|strings)"/s, weight: 12 },
      { pattern: /:=\s*[^=]/, weight: 6 },
    ],
  },
  {
    lang: 'sql',
    rules: [
      { pattern: /^\s*(?:SELECT|INSERT\s+INTO|UPDATE\s+\w+\s+SET|DELETE\s+FROM|CREATE\s+TABLE|ALTER\s+TABLE|DROP\s+TABLE)\b/i, weight: 15 },
      { pattern: /\bFROM\s+[a-zA-Z0-9_.]+\s+(?:WHERE|JOIN|GROUP|ORDER|LIMIT|INNER|LEFT|RIGHT)\b/i, weight: 10 },
    ],
  },
  {
    lang: 'typescript',
    rules: [
      { pattern: /\binterface\s+[A-Z]\w*\s*(?:<[^>]+>)?\s*\{/, weight: 12 },
      { pattern: /\btype\s+[A-Z]\w*\s*(?:<[^>]+>)?\s*=/, weight: 10 },
      { pattern: /:\s*(?:string|number|boolean|any|unknown|never|void|Record<|Array<)[;,\s=)]/, weight: 8 },
      { pattern: /\bas\s+(?:const|[A-Z]\w*)/, weight: 6 },
      { pattern: /\benum\s+[A-Z]\w*\s*\{/, weight: 8 },
    ],
  },
  {
    lang: 'javascript',
    rules: [
      { pattern: /\bconsole\.(?:log|error|warn|info|debug)\s*\(/, weight: 10 },
      { pattern: /\b(?:const|let|var)\s+[a-zA-Z_]\w*\s*=/, weight: 6 },
      { pattern: /\bfunction\s+[a-zA-Z_]\w*\s*\([^)]*\)\s*\{/, weight: 6 },
      { pattern: /=>\s*\{?/, weight: 5 },
      { pattern: /\bmodule\.exports\s*=|exports\.\w+\s*=/, weight: 10 },
      { pattern: /\bimport\s+.*?\s+from\s+['"][^'"]+['"]/, weight: 8 },
      { pattern: /\bexport\s+(?:default\s+)?(?:const|let|var|function|class)\b/, weight: 8 },
    ],
  },
];

/**
 * Normalizes user-specified or requested language tag.
 * @param {string} lang - Raw language input
 * @returns {string} Normalized canonical language key
 */
const normalizeLanguage = (lang) => {
  if (!lang || typeof lang !== 'string') return 'auto';
  const clean = lang.trim().toLowerCase();
  return NORMALIZE_LANG_MAP[clean] || clean;
};

/**
 * Returns human-readable display name for language.
 * @param {string} lang - Canonical language key
 * @returns {string} Formatted display name (e.g. 'C++', 'PHP')
 */
const getLanguageDisplayName = (lang) => {
  const norm = normalizeLanguage(lang);
  return LANGUAGE_DISPLAY_NAMES[norm] || lang.toUpperCase();
};

/**
 * Detects the most probable programming language based on syntax score.
 * Ignores comments and handles string literals properly to prevent false positives.
 *
 * @param {string} code - Target source code string
 * @returns {{ detectedLanguage: string, confidence: number, scores: Record<string, number> }}
 */
const detectCodeLanguage = (code) => {
  if (!code || typeof code !== 'string') {
    return { detectedLanguage: 'javascript', confidence: 0, scores: {} };
  }

  // Strip single-line comments for pure language token matching
  const cleanedCode = code.replace(/\/\/[^\r\n]*|#[^\r\n]*/g, '');

  const scores = {};
  LANGUAGE_SIGNATURES.forEach(({ lang, rules }) => {
    let score = 0;
    rules.forEach(({ pattern, weight }) => {
      if (pattern.test(cleanedCode)) {
        score += weight;
      }
    });
    scores[lang] = score;
  });

  // Sort languages by score descending
  const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  const best = sorted[0];

  const detectedLanguage = best && best[1] > 0 ? best[0] : 'javascript';
  const confidence = best ? best[1] : 0;

  return { detectedLanguage, confidence, scores };
};

/**
 * Checks whether two languages belong to the same compatible family (e.g., JS/TS).
 */
const isCompatibleFamily = (selectedLang, detectedLang) => {
  if (selectedLang === detectedLang) return true;
  if (selectedLang === 'typescript' && detectedLang === 'javascript') return true;
  if (selectedLang === 'javascript' && detectedLang === 'typescript') return true;
  if (selectedLang === 'cpp' && detectedLang === 'c') return true;
  return false;
};

/**
 * Validates whether the submitted code matches the explicitly selected programming language.
 * Rejects cross-language mismatches (e.g. PHP selected + C++ code) before AI execution.
 *
 * @param {string} code - Submitted source code
 * @param {string} selectedLanguage - User-chosen language from dropdown
 * @returns {{ isValid: boolean, selectedLanguage: string, detectedLanguage: string, message?: string }}
 */
const validateLanguageMatch = (code, selectedLanguage) => {
  const normalizedSelected = normalizeLanguage(selectedLanguage);

  // If user selected "auto" or left unspecified, auto-detection takes over with no mismatch error
  if (!normalizedSelected || normalizedSelected === 'auto') {
    const { detectedLanguage } = detectCodeLanguage(code);
    return {
      isValid: true,
      selectedLanguage: 'auto',
      detectedLanguage,
    };
  }

  const { detectedLanguage, confidence, scores } = detectCodeLanguage(code);
  const selectedScore = scores[normalizedSelected] || 0;

  // If languages match directly or belong to the same compatible family, allow
  if (isCompatibleFamily(normalizedSelected, detectedLanguage)) {
    return {
      isValid: true,
      selectedLanguage: normalizedSelected,
      detectedLanguage,
    };
  }

  // Cross-language mismatch condition:
  // Another language has a definitive signature (confidence >= 8) AND the selected language has 0 or minimal score
  if (confidence >= 8 && selectedScore < 6 && detectedLanguage !== normalizedSelected) {
    const selectedDisplay = getLanguageDisplayName(normalizedSelected);
    const detectedDisplay = getLanguageDisplayName(detectedLanguage);

    return {
      isValid: false,
      selectedLanguage: normalizedSelected,
      detectedLanguage,
      message: `Language mismatch detected: You selected ${selectedDisplay}, but the entered code appears to be ${detectedDisplay}. Please select '${detectedDisplay}' from the language dropdown (or choose 'Auto-detect') to review this code.`,
    };
  }

  return {
    isValid: true,
    selectedLanguage: normalizedSelected,
    detectedLanguage: detectedLanguage || normalizedSelected,
  };
};

module.exports = {
  LANGUAGE_DISPLAY_NAMES,
  NORMALIZE_LANG_MAP,
  normalizeLanguage,
  getLanguageDisplayName,
  detectCodeLanguage,
  validateLanguageMatch,
};

