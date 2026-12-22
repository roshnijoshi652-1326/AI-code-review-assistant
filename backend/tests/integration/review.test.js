/**
 * Integration Test Suite: Algorithmic complexity, AI analysis & zero-defect verification.
 */
const aiService = require('../../src/services/ai_service');

const TESTCASES = [
  // --- A. CORRECT & OPTIMIZED ALGORITHMS (Should have 0 suggestions, 10/10 score) ---
  {
    category: 'Optimal Algorithm',
    name: 'Binary Search O(log N)',
    language: 'javascript',
    code: `function binarySearch(arr, target) {
  let left = 0, right = arr.length - 1;
  while (left <= right) {
    const mid = Math.floor((left + right) / 2);
    if (arr[mid] === target) return mid;
    if (arr[mid] < target) left = mid + 1;
    else right = mid - 1;
  }
  return -1;
}`,
    expected: {
      minScore: 9,
      expectedTime: 'O(log N)',
      expectedSpace: 'O(1)',
      maxSuggestions: 0,
      maxVulns: 0,
      syntaxValid: true,
    }
  },
  {
    category: 'Optimal Algorithm',
    name: 'Two Sum Optimal O(N) Hash Map',
    language: 'javascript',
    code: `function twoSum(nums, target) {
  const map = new Map();
  for (let i = 0; i < nums.length; i++) {
    const complement = target - nums[i];
    if (map.has(complement)) {
      return [map.get(complement), i];
    }
    map.set(nums[i], i);
  }
  return [];
}`,
    expected: {
      minScore: 9,
      expectedTime: 'O(N)',
      expectedSpace: 'O(N)',
      maxSuggestions: 0,
      maxVulns: 0,
      syntaxValid: true,
    }
  },
  {
    category: 'Clean Utility',
    name: 'Simple Arithmetic add(a, b)',
    language: 'javascript',
    code: `function add(a, b) {
  return a + b;
}`,
    expected: {
      minScore: 9,
      expectedTime: 'O(1)',
      expectedSpace: 'O(1)',
      maxSuggestions: 0,
      maxVulns: 0,
      syntaxValid: true,
    }
  },
  {
    category: 'Optimal Algorithm',
    name: 'Two-Pointer Palindrome Check O(N)',
    language: 'javascript',
    code: `function isPalindrome(str) {
  let l = 0, r = str.length - 1;
  while (l < r) {
    if (str[l] !== str[r]) return false;
    l++;
    r--;
  }
  return true;
}`,
    expected: {
      minScore: 9,
      expectedTime: 'O(N)',
      expectedSpace: 'O(1)',
      maxSuggestions: 0,
      maxVulns: 0,
      syntaxValid: true,
    }
  },
  {
    category: 'Optimal Algorithm',
    name: 'Fibonacci with Dynamic Memoization',
    language: 'javascript',
    code: `function fib(n, memo = {}) {
  if (n in memo) return memo[n];
  if (n <= 1) return n;
  return memo[n] = fib(n - 1, memo) + fib(n - 2, memo);
}`,
    expected: {
      minScore: 9,
      maxSuggestions: 0,
      maxVulns: 0,
      syntaxValid: true,
    }
  },
  {
    category: 'Secure Architecture',
    name: 'Parameterized SQL Query (No Injection)',
    language: 'javascript',
    code: `async function getUserById(db, userId) {
  const query = 'SELECT id, email, created_at FROM users WHERE id = $1 LIMIT 1;';
  const result = await db.query(query, [userId]);
  return result.rows ? result.rows[0] : null;
}`,
    expected: {
      minScore: 9,
      maxSuggestions: 0,
      maxVulns: 0,
      syntaxValid: true,
    }
  },

  // --- B. CODE WITH ISSUES (Must produce genuine actionable diffs) ---
  {
    category: 'Security Defect',
    name: 'SQL Injection via string concatenation',
    language: 'javascript',
    code: `async function findUser(req, res) {
  const query = "SELECT * FROM users WHERE id = " + req.params.id;
  return await db.query(query);
}`,
    expected: {
      maxScore: 6,
      minVulns: 1,
      syntaxValid: true,
    }
  },
  {
    category: 'Security Defect',
    name: 'Arbitrary Code Execution via eval()',
    language: 'javascript',
    code: `function runScript(userCode) {
  return eval(userCode);
}`,
    expected: {
      maxScore: 4,
      minVulns: 1,
      syntaxValid: true,
    }
  },
  {
    category: 'Performance Defect',
    name: 'Quadratic O(N^2) Nested Loop',
    language: 'javascript',
    code: `function findDuplicates(items) {
  const duplicates = [];
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      if (items[i] === items[j]) {
        duplicates.push(items[i]);
      }
    }
  }
  return duplicates;
}`,
    expected: {
      expectedTime: 'O(N^2)',
      syntaxValid: true,
    }
  },
  {
    category: 'Syntax Defect',
    name: 'Mismatched Curly Braces',
    language: 'javascript',
    code: `function broken() {
  if (true) {
    console.log("missing close brace");
}`,
    expected: {
      syntaxValid: false,
    }
  }
];

async function runTests() {
  console.log('====================================================');
  console.log('🧪 RUNNING INTEGRATION TESTS: REVIEW & OPTIMIZATION AUDIT');
  console.log('====================================================\n');

  let passed = 0;
  let failed = 0;

  for (const tc of TESTCASES) {
    try {
      const res = await aiService.analyzeCode(tc.code, tc.language);
      const score = res.codeQuality?.score ?? 0;
      const vulns = (res.securityVulnerabilities || []).length;
      const suggestions = (res.aiSuggestions || []).length;
      const timeComp = res.performanceAnalysis?.timeComplexity || '';
      const spaceComp = res.performanceAnalysis?.spaceComplexity || '';
      const syntaxValid = res.syntaxAnalysis?.isValid !== false;

      let ok = true;
      const errors = [];

      if (tc.expected.minScore !== undefined && score < tc.expected.minScore) {
        ok = false;
        errors.push(`Score ${score} < minimum expected ${tc.expected.minScore}`);
      }
      if (tc.expected.maxScore !== undefined && score > tc.expected.maxScore) {
        ok = false;
        errors.push(`Score ${score} > maximum allowable ${tc.expected.maxScore}`);
      }
      if (tc.expected.maxSuggestions !== undefined && suggestions > tc.expected.maxSuggestions) {
        ok = false;
        errors.push(`Expected 0 suggestions for optimal code, got ${suggestions}`);
      }
      if (tc.expected.maxVulns !== undefined && vulns > tc.expected.maxVulns) {
        ok = false;
        errors.push(`Expected 0 vulnerabilities, got ${vulns}`);
      }
      if (tc.expected.minVulns !== undefined && vulns < tc.expected.minVulns) {
        ok = false;
        errors.push(`Expected at least ${tc.expected.minVulns} vulnerability, got ${vulns}`);
      }
      if (tc.expected.expectedTime && timeComp !== tc.expected.expectedTime) {
        ok = false;
        errors.push(`Expected Time Complexity ${tc.expected.expectedTime}, got ${timeComp}`);
      }
      if (tc.expected.expectedSpace && spaceComp !== tc.expected.expectedSpace) {
        ok = false;
        errors.push(`Expected Space Complexity ${tc.expected.expectedSpace}, got ${spaceComp}`);
      }
      if (tc.expected.syntaxValid !== undefined && syntaxValid !== tc.expected.syntaxValid) {
        ok = false;
        errors.push(`Expected syntax.isValid to be ${tc.expected.syntaxValid}, got ${syntaxValid}`);
      }

      // Check for identical "same result" defect
      if (Array.isArray(res.aiSuggestions)) {
        for (const sug of res.aiSuggestions) {
          const prob = (sug.problemSnippet || '').trim();
          const fix = (sug.improvedSnippet || '').trim();
          if (prob && fix && prob === fix) {
            ok = false;
            errors.push(`Defect detected: AI suggestion has identical problem & improved snippet ("same result")`);
          }
        }
      }

      if (ok) {
        console.log(`  ✓ PASS [${tc.category}]: ${tc.name}`);
        console.log(`    Score: ${score}/10 | Complexity: ${timeComp} / ${spaceComp} | Vulns: ${vulns} | Suggestions: ${suggestions}`);
        passed++;
      } else {
        console.error(`  ✗ FAIL [${tc.category}]: ${tc.name}`);
        errors.forEach(e => console.error(`    - ${e}`));
        failed++;
      }
    } catch (err) {
      console.error(`  ✗ ERROR [${tc.category}]: ${tc.name} -> ${err.message}`);
      failed++;
    }
  }

  // --- C. ROUND-TRIP IDEMPOTENCE (Pasting Corrected Code MUST Score 10/10) ---
  console.log('\n--- 3. Testing Round-Trip Self-Consistency: Pasted Fix Must Score 10/10 ---');
  const roundTripSamples = [
    {
      name: 'Refactored Quadratic Duplicates -> Set O(N)',
      code: `function findDuplicates(items) {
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
    },
    {
      name: 'Remediated SQL Injection -> Parameterized Query',
      code: `async function findUser(req, res) {
  const query = "SELECT * FROM users WHERE id = " + req.params.id;
  return await db.query(query);
}`,
    },
  ];

  for (const sample of roundTripSamples) {
    try {
      // 1. First Pass: Suboptimal code review
      const firstPass = await aiService.analyzeCode(sample.code, 'javascript');
      const correctedCode = firstPass.correctedFullCode;

      if (!correctedCode || correctedCode.trim() === sample.code.trim()) {
        console.error(`  ✗ FAIL [Round-Trip]: ${sample.name} -> correctedFullCode was not synthesized or identical to broken code`);
        failed++;
        continue;
      }

      // 2. Second Pass: User copies and pastes the corrected code back into the studio
      const secondPass = await aiService.analyzeCode(correctedCode, 'javascript');
      const score2 = secondPass.codeQuality?.score;
      const vulns2 = (secondPass.securityVulnerabilities || []).length;
      const sug2 = (secondPass.aiSuggestions || []).length;
      const syntax2 = secondPass.syntaxAnalysis?.isValid !== false;

      if (score2 === 10 && vulns2 === 0 && sug2 === 0 && syntax2) {
        console.log(`  ✓ PASS [Round-Trip Convergence]: ${sample.name}`);
        console.log(`    Pasted Corrected Code Score: ${score2}/10 | Vulns: ${vulns2} | Suggestions: ${sug2}`);
        passed++;
      } else {
        console.error(`  ✗ FAIL [Round-Trip Convergence]: ${sample.name}`);
        console.error(`    Pasted code scored ${score2}/10 (expected 10), vulns: ${vulns2}, suggestions: ${sug2}`);
        failed++;
      }
    } catch (err) {
      console.error(`  ✗ ERROR [Round-Trip]: ${sample.name} -> ${err.message}`);
      failed++;
    }
  }

  console.log('\n====================================================');
  console.log(`RESULTS: ${passed} / ${passed + failed} integration tests passed.`);
  console.log('====================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests();

