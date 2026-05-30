#!/usr/bin/env node
/**
 * Generates Legendary-Feet-Delivery-Report.pdf from client-delivery.html
 *
 * Usage:
 *   cd docs/delivery
 *   npm install --no-save puppeteer@24   # first time only
 *   node generate-pdf-runner.mjs
 *
 * Alternative: open client-delivery.html in Chrome → Print → Save as PDF
 */
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const runner = path.join(__dirname, 'generate-pdf-runner.mjs');

if (!fs.existsSync(runner)) {
  console.error('Missing generate-pdf-runner.mjs');
  process.exit(1);
}

const result = spawnSync(process.execPath, [runner], {
  cwd: __dirname,
  stdio: 'inherit',
});

process.exit(result.status ?? 1);
