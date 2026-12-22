/**
 * Zero-dependency unified launcher for Backend & Frontend.
 * Runs concurrently with colored terminal output and graceful shutdown.
 */
const { spawn } = require('child_process');
const path = require('path');

console.log('\x1b[36m%s\x1b[0m', '═══════════════════════════════════════════════════════');
console.log('\x1b[36m%s\x1b[0m', '🚀 STARTING AI CODE REVIEW ASSISTANT (FULL STACK)');
console.log('\x1b[36m%s\x1b[0m', '   ● Backend API:  http://localhost:5000/api/v1');
console.log('\x1b[36m%s\x1b[0m', '   ● Frontend UI:  http://localhost:3000');
console.log('\x1b[36m%s\x1b[0m', '   ● Health Probe: http://localhost:5000/api/v1/health');
console.log('\x1b[36m%s\x1b[0m', '═══════════════════════════════════════════════════════\n');

const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';

const backend = spawn(process.execPath, [path.join(__dirname, 'backend', 'src', 'server.js')], {
  cwd: path.join(__dirname, 'backend'),
  stdio: 'inherit',
});

const frontend = spawn(process.execPath, [path.join(__dirname, 'frontend', 'server.js')], {
  cwd: path.join(__dirname, 'frontend'),
  stdio: 'inherit',
});

const cleanup = () => {
  try {
    if (backend && !backend.killed) backend.kill();
  } catch (_) {}
  try {
    if (frontend && !frontend.killed) frontend.kill();
  } catch (_) {}
  process.exit();
};

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);
process.on('exit', cleanup);
