#!/usr/bin/env node
// Chrome Web Store API v2 client for Tagwarden.
//
// Authentication uses gcloud service-account impersonation: no key file is
// stored anywhere. The local config (outside the repository) names the
// service account, the publisher and the item:
//
//   ~/.config/tagwarden/cws.json
//   {
//     "gcloudAccount": "you@example.com",
//     "serviceAccount": "name@project.iam.gserviceaccount.com",
//     "publisherId": "…",
//     "itemId": "…"
//   }
//
// Commands:
//   --status    read the item's published and submitted state (default)
//   --upload    upload dist/tagwarden-chrome-<version>.zip as a new draft
//   --publish   submit the uploaded draft for review (auto-publish on approval)
//
// See docs/cws/README.md.

import { execFile as execFileCallback } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

const execFile = promisify(execFileCallback);
const projectDir = path.resolve(import.meta.dirname, '..');
const configPath =
  process.env.CWS_CONFIG_FILE ||
  path.join(homedir(), '.config', 'tagwarden', 'cws.json');
const scope = 'https://www.googleapis.com/auth/chromewebstore';
const apiBase = 'https://chromewebstore.googleapis.com';

const command = process.argv[2] || '--status';
if (!new Set(['--status', '--upload', '--publish']).has(command)) {
  throw new Error('Expected --status, --upload, or --publish.');
}

const config = JSON.parse(await readFile(configPath, 'utf8'));
for (const key of ['serviceAccount', 'publisherId', 'itemId']) {
  if (typeof config[key] !== 'string' || !config[key]) {
    throw new Error(`Missing "${key}" in ${configPath}.`);
  }
}

const { version } = JSON.parse(
  await readFile(path.join(projectDir, 'package.json'), 'utf8')
);
const itemPath = `publishers/${config.publisherId}/items/${config.itemId}`;

async function accessToken() {
  const args = [
    'auth',
    'print-access-token',
    `--impersonate-service-account=${config.serviceAccount}`,
    `--scopes=${scope}`,
  ];
  if (config.gcloudAccount) args.push(`--account=${config.gcloudAccount}`);
  const { stdout } = await execFile('gcloud', args, {
    encoding: 'utf8',
    maxBuffer: 64 * 1024,
  });
  return stdout.trim();
}

async function api(url, init = {}) {
  const response = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${await accessToken()}`,
      ...init.headers,
    },
  });
  const text = await response.text();
  if (!response.ok) {
    throw new Error(`CWS API ${response.status}: ${text}`);
  }
  return text ? JSON.parse(text) : {};
}

const fetchStatus = () => api(`${apiBase}/v2/${itemPath}:fetchStatus`);

let result;
if (command === '--status') {
  result = await fetchStatus();
} else if (command === '--upload') {
  const zipPath = path.join(
    projectDir,
    'dist',
    `tagwarden-chrome-${version}.zip`
  );
  const body = await readFile(zipPath);
  result = await api(`${apiBase}/upload/v2/${itemPath}:upload`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/zip' },
    body,
  });
  for (let attempt = 0; result.uploadState === 'IN_PROGRESS' && attempt < 30; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, 5000));
    result = await fetchStatus();
  }
} else {
  result = await api(`${apiBase}/v2/${itemPath}:publish`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
}

console.log(JSON.stringify({ command, version, result }, null, 2));
