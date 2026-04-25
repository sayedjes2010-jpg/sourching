/**
 * Self-restarting wrapper for the PSM Express server.
 * Spawns index.js and automatically restarts it if it crashes.
 * Run with: node run.js
 */
const { spawn } = require('child_process');
const path = require('path');

const SERVER = path.join(__dirname, 'index.js');
let restarts = 0;
let child = null;
let stopping = false;

function start() {
  if (stopping) return;

  if (restarts > 0) {
    const delay = Math.min(500 * restarts, 5000);
    console.log(`\n[Runner] Restarting server in ${delay}ms... (attempt #${restarts})`);
    setTimeout(launch, delay);
  } else {
    launch();
  }
}

function launch() {
  if (stopping) return;

  child = spawn(process.execPath, [SERVER], {
    stdio: 'inherit',
    env: { ...process.env, NODE_ENV: process.env.NODE_ENV || 'development' },
  });

  child.on('exit', (code, signal) => {
    if (stopping) return;
    if (signal === 'SIGINT') { process.exit(0); }
    restarts++;
    console.log(`\n[Runner] Server stopped (code=${code ?? '?'}, signal=${signal ?? 'none'}) — will restart`);
    start();
  });

  child.on('error', (err) => {
    console.error('[Runner] Failed to start server process:', err.message);
    restarts++;
    start();
  });
}

// Clean stop on Ctrl+C / termination
function shutdown() {
  stopping = true;
  if (child) child.kill('SIGTERM');
  setTimeout(() => process.exit(0), 500);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

start();
