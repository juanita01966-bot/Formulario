import assert from 'node:assert';
import { after, before, describe, test } from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import zlib from 'node:zlib';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'royal-bandwidth-opt-'));
process.env.TEST_STORE_PATH = path.join(tmpDir, 'store.json');
process.env.TEST_AUTH_PATH = path.join(tmpDir, 'auth.json');
process.env.NODE_ENV = 'test';

const { default: app } = await import('../server/index.js');

const ADMIN_DEFAULT_USERNAME = 'AdminCiprian';
const ADMIN_DEFAULT_PASSWORD = 'AdminMaster2026@';
const ADMIN_DEFAULT_PIN = '1966';

let server;
let baseUrl;
let adminToken;

async function loginAdmin() {
  const step1 = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: ADMIN_DEFAULT_USERNAME,
      password: ADMIN_DEFAULT_PASSWORD,
    }),
  });
  const s1 = await step1.json();
  assert.strictEqual(step1.status, 200);

  const step2 = await fetch(`${baseUrl}/api/auth/verify-pin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      preAuthToken: s1.preAuthToken,
      pin: ADMIN_DEFAULT_PIN,
    }),
  });
  const s2 = await step2.json();
  assert.strictEqual(step2.status, 200);
  return s2.sessionToken;
}

function rawHttpGet(urlStr, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = http.get(urlStr, { headers }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        resolve({
          status: res.statusCode,
          headers: res.headers,
          buffer: Buffer.concat(chunks),
        });
      });
    });
    req.on('error', reject);
  });
}

describe('Fast Origin Transfer & Bandwidth Optimization Suite (ETag/304, Gzip, Cached Avatar Proxy)', () => {
  before(async () => {
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
    adminToken = await loginAdmin();
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  test('GET /api/state returns ETag, responds 304 Not Modified (0 bytes) on matching If-None-Match, and rotates ETag after mutation', async () => {
    const res1 = await fetch(`${baseUrl}/api/state?compactAvatars=1`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(res1.status, 200);
    assert.match(res1.headers.get('cache-control') || '', /no-store/i);
    const etag1 = res1.headers.get('etag');
    assert.ok(etag1 && etag1.startsWith('"st-'), `Expected strong ETag, got ${etag1}`);

    // Re-request with If-None-Match -> 304 with empty body (0 bytes Fast Origin Transfer)
    const res304 = await fetch(`${baseUrl}/api/state?compactAvatars=1`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'If-None-Match': etag1,
      },
    });
    assert.strictEqual(res304.status, 304);
    assert.strictEqual(await res304.text(), '');

    // Mutate store (create lead) -> ETag rotates immediately -> 200 OK
    const createRes = await fetch(`${baseUrl}/api/leads`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: 'Cliente ETag Test',
        phone: '305-900-1122',
        address: 'Miami, FL',
        acceptedTerms: true,
      }),
    });
    assert.strictEqual(createRes.status, 201);

    const res2 = await fetch(`${baseUrl}/api/state?compactAvatars=1`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'If-None-Match': etag1,
      },
    });
    assert.strictEqual(res2.status, 200);
    const etag2 = res2.headers.get('etag');
    assert.ok(etag2 && etag2 !== etag1, 'ETag must rotate after store mutation');
  });

  test('GET /api/state compresses JSON with gzip when Accept-Encoding: gzip is present', async () => {
    const raw = await rawHttpGet(`${baseUrl}/api/state?compactAvatars=1`, {
      Authorization: `Bearer ${adminToken}`,
      'Accept-Encoding': 'gzip',
    });
    assert.strictEqual(raw.status, 200);
    assert.strictEqual(raw.headers['content-encoding'], 'gzip');
    const gunzipped = zlib.gunzipSync(raw.buffer).toString('utf8');
    const parsed = JSON.parse(gunzipped);
    assert.ok(Array.isArray(parsed.leads));
    assert.ok(raw.buffer.length < Buffer.byteLength(gunzipped, 'utf8'), 'Gzip buffer should be smaller than raw JSON');
  });

  test('GET /api/state?compactAvatars=1 replaces large base64 avatars with immutable /api/avatars URLs, serves binary bytes + 304, and preserves base64 on edits', async () => {
    // Build a >2.5 KB valid PNG data URI (PNG signature + padding bytes)
    const fakePngBytes = Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      Buffer.alloc(3200, 0x42),
    ]);
    const largePngDataUri = `data:image/png;base64,${fakePngBytes.toString('base64')}`;
    assert.ok(largePngDataUri.length > 4000);

    // Upload avatar to AdminCiprian via PATCH /api/auth/me/avatar
    const setRes = await fetch(`${baseUrl}/api/auth/me/avatar`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ avatarUrl: largePngDataUri }),
    });
    assert.strictEqual(setRes.status, 200);

    // 1) Compact state replaces large data URI with tiny /api/avatars/account/... URL
    const compactRes = await fetch(`${baseUrl}/api/state?compactAvatars=1`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(compactRes.status, 200);
    const compactState = await compactRes.json();
    const selfAccCompact = compactState.accounts.find((a) => a.id === 'default');
    assert.ok(selfAccCompact);
    assert.match(
      selfAccCompact.avatarUrl,
      /^\/api\/avatars\/account\/default\?v=[a-zA-Z0-9_-]+$/,
      `Expected compact proxy URL, got ${selfAccCompact.avatarUrl}`
    );

    // 2) Legacy /api/state without compactAvatars=1 remains backward-compatible
    const legacyRes = await fetch(`${baseUrl}/api/state`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(legacyRes.status, 200);
    const legacyState = await legacyRes.json();
    assert.strictEqual(
      legacyState.accounts.find((a) => a.id === 'default')?.avatarUrl,
      largePngDataUri
    );

    // 3) GET /api/avatars/account/default?v=... serves exact PNG binary with immutable Cache-Control + 304
    const imgRes = await rawHttpGet(`${baseUrl}${selfAccCompact.avatarUrl}`);
    assert.strictEqual(imgRes.status, 200);
    assert.strictEqual(imgRes.headers['content-type'], 'image/png');
    assert.strictEqual(imgRes.headers['cache-control'], 'public, max-age=31536000, immutable');
    assert.strictEqual(imgRes.headers['x-content-type-options'], 'nosniff');
    assert.ok(imgRes.buffer.equals(fakePngBytes), 'Served binary bytes must match uploaded PNG exactly');
    const imgEtag = imgRes.headers.etag;
    assert.ok(imgEtag);

    const img304 = await rawHttpGet(`${baseUrl}${selfAccCompact.avatarUrl}`, {
      'If-None-Match': imgEtag,
    });
    assert.strictEqual(img304.status, 304);
    assert.strictEqual(img304.buffer.length, 0);

    // 4) Submitting the proxy URL back to PATCH /api/auth/me/avatar preserves original base64 photo intact
    const keepRes = await fetch(`${baseUrl}/api/auth/me/avatar`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ avatarUrl: selfAccCompact.avatarUrl }),
    });
    assert.strictEqual(keepRes.status, 200);
    const keepBody = await keepRes.json();
    assert.strictEqual(keepBody.user.avatarUrl, largePngDataUri);

    // 5) SVG avatar proxy sets strict sandbox CSP header
    const largeSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="#C88A2B"/><g>${' '.repeat(2200)}</g></svg>`;
    const largeSvgDataUri = `data:image/svg+xml;base64,${Buffer.from(largeSvg, 'utf8').toString('base64')}`;
    const setSvgRes = await fetch(`${baseUrl}/api/auth/me/avatar`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ avatarUrl: largeSvgDataUri }),
    });
    assert.strictEqual(setSvgRes.status, 200);

    const compactSvgState = await (
      await fetch(`${baseUrl}/api/state?compactAvatars=1`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      })
    ).json();
    const svgProxyUrl = compactSvgState.accounts.find((a) => a.id === 'default')?.avatarUrl;
    assert.match(svgProxyUrl, /^\/api\/avatars\/account\/default\?v=/);
    const svgImgRes = await rawHttpGet(`${baseUrl}${svgProxyUrl}`);
    assert.strictEqual(svgImgRes.status, 200);
    assert.strictEqual(svgImgRes.headers['content-type'], 'image/svg+xml');
    assert.match(svgImgRes.headers['content-security-policy'] || '', /sandbox/i);
  });
});
