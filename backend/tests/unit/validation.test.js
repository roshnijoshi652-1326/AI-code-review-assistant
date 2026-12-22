/**
 * Unit Test Suite: Code-Only Input Validation Heuristics & Middleware Rejections
 */
const assert = require('assert');
const { validateReviewRequest, isSourceCode } = require('../../src/middlewares/validator');

console.log('====================================================');
console.log('🧪 RUNNING UNIT TESTS: CODE-ONLY VALIDATION');
console.log('====================================================');

const nonCodeInputs = [
  'hello',
  'how are you',
  'how are u',
  'hello there how are you today',
  'can you review my code please?',
  'what is this project',
  'test',
  'just some random text without code',
  'tell me about python and javascript',
  'good morning',
  'how is the weather today?'
];

const validCodeInputs = [
  'function add(a, b) { return a + b; }',
  'const x = 10;',
  'let total = 0;\ntotal += 5;',
  'def calculate(n):\n    return n * 2',
  'SELECT id, name FROM users WHERE active = 1;',
  'print("hello world")',
  'console.log("hello")',
  '<div><h1>Title</h1></div>',
  'class Calculator { public int add(int a, int b) { return a + b; } }',
  'x = 5\ny = 10\nprint(x + y)'
];

let passedTests = 0;
let totalTests = 0;

// Test 1: Non-code rejection
console.log('\n--- 1. Testing Non-Code Inputs (Must be rejected) ---');
nonCodeInputs.forEach((input) => {
  totalTests++;
  const detected = isSourceCode(input);
  if (!detected) {
    console.log(`  ✓ REJECTED (Expected): "${input}"`);
    passedTests++;
  } else {
    console.error(`  ✗ FAILED: "${input}" was falsely recognized as code!`);
  }
});

// Test 2: Valid code acceptance
console.log('\n--- 2. Testing Valid Code Inputs (Must be accepted) ---');
validCodeInputs.forEach((input) => {
  totalTests++;
  const detected = isSourceCode(input);
  if (detected) {
    console.log(`  ✓ ACCEPTED (Expected): "${input.split('\n')[0]}..."`);
    passedTests++;
  } else {
    console.error(`  ✗ FAILED: "${input.split('\n')[0]}..." was falsely rejected!`);
  }
});

// Test 3: Middleware validation
console.log('\n--- 3. Testing validateReviewRequest Middleware ---');
const testMiddleware = (code) => {
  totalTests++;
  let statusCode = 200;
  let responseData = null;

  const req = { body: { code, language: 'javascript' } };
  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(data) {
      responseData = data;
      return this;
    }
  };
  let nextCalled = false;
  const next = () => { nextCalled = true; };

  validateReviewRequest(req, res, next);

  if (statusCode === 400 && responseData && !responseData.success) {
    const errorMsg = responseData.message || responseData.error?.message || 'Invalid input';
    console.log(`  ✓ Middleware returned 400 for "${code}": ${errorMsg}`);
    passedTests++;
  } else {
    console.error(`  ✗ Middleware failed to reject "${code}". Status: ${statusCode}, Next called: ${nextCalled}`);
  }
};

testMiddleware('hello');
testMiddleware('how are you');
testMiddleware('how are u');

// Test 4: Cross-Language Mismatch Detection & Validation
console.log('\n--- 4. Testing Cross-Language Mismatch Detection ---');
const testLanguageMismatch = ({ selectedLang, code, expectReject, description }) => {
  totalTests++;
  let statusCode = 200;
  let responseData = null;

  const req = { body: { code, language: selectedLang } };
  const res = {
    status(c) {
      statusCode = c;
      return this;
    },
    json(data) {
      responseData = data;
      return this;
    }
  };
  let nextCalled = false;
  const next = () => { nextCalled = true; };

  validateReviewRequest(req, res, next);

  if (expectReject) {
    if (statusCode === 400 && responseData && !responseData.success && responseData.message?.includes('Language mismatch detected')) {
      console.log(`  ✓ REJECTED (Expected): ${description} -> ${responseData.message.slice(0, 75)}...`);
      passedTests++;
    } else {
      console.error(`  ✗ FAILED: Expected language mismatch 400 for ${description}, got status ${statusCode}, next: ${nextCalled}`);
    }
  } else {
    if (nextCalled && statusCode === 200) {
      console.log(`  ✓ ACCEPTED (Expected): ${description}`);
      passedTests++;
    } else {
      console.error(`  ✗ FAILED: Expected success for ${description}, got status ${statusCode}`);
    }
  }
};

// 4A. Incompatible Mismatches (Must be rejected)
testLanguageMismatch({
  selectedLang: 'php',
  code: '#include <iostream>\nint main() {\n  std::cout << "Hello World" << std::endl;\n  return 0;\n}',
  expectReject: true,
  description: 'Selected PHP with C++ code (#include, std::cout)',
});

testLanguageMismatch({
  selectedLang: 'cpp',
  code: '<?php\n$userId = $_GET["id"];\necho "User: " . $userId;\n?>',
  expectReject: true,
  description: 'Selected C++ with PHP code (<?php, $userId, echo)',
});

testLanguageMismatch({
  selectedLang: 'python',
  code: 'public class Solution {\n  public static void main(String[] args) {\n    System.out.println("Hello");\n  }\n}',
  expectReject: true,
  description: 'Selected Python with Java code (public class, System.out.println)',
});

testLanguageMismatch({
  selectedLang: 'java',
  code: 'def calculate_metrics(items):\n    return [x * 2 for x in items]',
  expectReject: true,
  description: 'Selected Java with Python code (def, list comprehension)',
});

testLanguageMismatch({
  selectedLang: 'rust',
  code: 'package main\nimport "fmt"\nfunc main() {\n    fmt.Println("Hello from Go")\n}',
  expectReject: true,
  description: 'Selected Rust with Go code (package main, func main, fmt.Println)',
});

testLanguageMismatch({
  selectedLang: 'go',
  code: 'fn main() {\n    let mut total = 0;\n    println!("Total: {}", total);\n}',
  expectReject: true,
  description: 'Selected Go with Rust code (fn main, let mut, println!)',
});

testLanguageMismatch({
  selectedLang: 'sql',
  code: 'function computeSum(a, b) {\n  console.log("computing");\n  return a + b;\n}',
  expectReject: true,
  description: 'Selected SQL with JavaScript code (function, console.log)',
});

// 4B. Compatible / Matching Pairs (Must be accepted)
testLanguageMismatch({
  selectedLang: 'auto',
  code: '#include <iostream>\nint main() { return 0; }',
  expectReject: false,
  description: 'Auto-detect mode with C++ code',
});

testLanguageMismatch({
  selectedLang: 'php',
  code: '<?php\nfunction add($a, $b) {\n  return $a + $b;\n}',
  expectReject: false,
  description: 'Selected PHP with valid PHP code',
});

testLanguageMismatch({
  selectedLang: 'cpp',
  code: '#include <vector>\nint sum(std::vector<int> v) {\n  return 0;\n}',
  expectReject: false,
  description: 'Selected C++ with valid C++ code',
});

testLanguageMismatch({
  selectedLang: 'typescript',
  code: 'function greet(name: string): string {\n  return "Hello " + name;\n}',
  expectReject: false,
  description: 'Selected TypeScript with valid TypeScript code',
});

console.log('\n====================================================');
console.log(`RESULTS: ${passedTests} / ${totalTests} unit tests passed.`);
console.log('====================================================');

if (passedTests !== totalTests) {
  process.exit(1);
}

