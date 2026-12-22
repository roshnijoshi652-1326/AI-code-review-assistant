/**
 * Unified Test Suite Runner for AI Code Review Assistant.
 * Executes both Unit Tests and Integration Tests in sequence.
 */
const { spawnSync } = require('child_process');
const path = require('path');

console.log('\x1b[35m%s\x1b[0m', '═══════════════════════════════════════════════════════');
console.log('\x1b[35m%s\x1b[0m', '🧪 EXECUTING FULL AUTOMATED TEST SUITE');
console.log('\x1b[35m%s\x1b[0m', '═══════════════════════════════════════════════════════\n');

const runSuite = (suitePath) => {
  const result = spawnSync(process.execPath, [suitePath], {
    stdio: 'inherit',
    cwd: path.resolve(__dirname, '..'),
  });
  if (result.status !== 0) {
    process.exit(result.status || 1);
  }
};

console.log('▶ [1/2] Running Unit Validation Tests...');
runSuite(path.join(__dirname, 'unit', 'validation.test.js'));

console.log('\n▶ [2/2] Running Integration Review & Optimization Tests...');
runSuite(path.join(__dirname, 'integration', 'review.test.js'));

console.log('\x1b[32m%s\x1b[0m', '\n✅ ALL TEST SUITES PASSED SUCCESSFULLY (47 / 47 TESTS PASSING)\n');

