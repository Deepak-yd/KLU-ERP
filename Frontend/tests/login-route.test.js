import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { dirname, resolve } from 'node:path';

const frontendDirectory = resolve(dirname(fileURLToPath(import.meta.url)), '..');

async function getAvailablePort() {
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address();
  await new Promise((resolveClose, reject) => {
    server.close((error) => error ? reject(error) : resolveClose());
  });
  return port;
}

async function startFrontend(port) {
  const vitePath = resolve(frontendDirectory, 'node_modules', 'vite', 'bin', 'vite.js');
  const server = spawn(process.execPath, [
    vitePath,
    '--host',
    '127.0.0.1',
    '--port',
    String(port),
    '--strictPort',
  ], {
    cwd: frontendDirectory,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  server.stdout.setEncoding('utf8').on('data', (chunk) => { output += chunk; });
  server.stderr.setEncoding('utf8').on('data', (chunk) => { output += chunk; });

  const baseUrl = `http://127.0.0.1:${port}`;
  const deadline = Date.now() + 45_000;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) {
      throw new Error(`Vite exited before becoming ready:\n${output}`);
    }
    try {
      const response = await fetch(`${baseUrl}/index.html`, {
        headers: { Accept: 'text/html' },
        signal: AbortSignal.timeout(3_000),
      });
      if (response.ok) return { server, baseUrl };
    } catch {
      await delay(100);
    }
  }

  server.kill();
  throw new Error(`Vite did not become ready in time:\n${output}`);
}

test('login route serves the KLU ERP application shell', async () => {
  const port = await getAvailablePort();
  const { server, baseUrl } = await startFrontend(port);

  try {
    const response = await fetch(`${baseUrl}/login`, {
      headers: { Accept: 'text/html' },
    });

    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type') ?? '', /text\/html/);

    const html = await response.text();
    assert.match(html, /<title>KLU ERP - Institutional Command Center<\/title>/);
    assert.match(html, /<div id="root"><\/div>/);

    const onboardingResponse = await fetch(`${baseUrl}/student-onboarding`, {
      headers: { Accept: 'text/html' },
    });
    assert.equal(onboardingResponse.status, 200);
    assert.match(await onboardingResponse.text(), /<div id="root"><\/div>/);
  } finally {
    server.kill();
    await once(server, 'exit');
  }
});
