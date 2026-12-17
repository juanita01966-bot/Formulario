import test, { describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..');

const TEST_STORE_FILE = path.join(
  os.tmpdir(),
  `royal-sec-audit-store-${process.pid}-${Date.now()}.json`
);
const TEST_AUTH_FILE = path.join(
  os.tmpdir(),
  `royal-sec-audit-auth-${process.pid}-${Date.now()}.json`
);

process.env.NODE_ENV = 'test';
process.env.TEST_STORE_PATH = TEST_STORE_FILE;
process.env.TEST_AUTH_PATH = TEST_AUTH_FILE;

const MASTER_KEY = 'PoloNorte121966@';
const ADMIN_DEFAULT_PASSWORD = 'AdminMaster2026@';

const {
  default: app,
  resetFraudTrackers,
  signToken,
  verifyToken,
  sanitizeAvatarUrl,
  sanitizeGiftImageUrl,
  sanitizeQualification,
  sanitizeProcessControlsForRole,
  stripDangerousKeys,
  isValidQrTargetUrl,
  normalizeGiftRecord,
  buildLookupIndex,
  getEffectiveLeadLeaderId,
  getEffectiveReferrerLeaderId,
} = await import('../server/index.js');

const SENSITIVE_ACCOUNT_KEYS = [
  'passwordHash',
  'passwordSalt',
  'passwordVaultEnc',
  'pinHash',
  'pinSalt',
  'securityQuestions',
  'answerHash',
];

function assertNoSensitiveFieldsRecursive(obj, pathPrefix = 'root') {
  if (!obj || typeof obj !== 'object') return;
  if (Array.isArray(obj)) {
    for (let i = 0; i < obj.length; i += 1) {
      assertNoSensitiveFieldsRecursive(obj[i], `${pathPrefix}[${i}]`);
    }
    return;
  }
  for (const key of Object.keys(obj)) {
    assert.strictEqual(
      SENSITIVE_ACCOUNT_KEYS.includes(key),
      false,
      `Sensitive field "${key}" leaked at ${pathPrefix}.${key}`
    );
    assertNoSensitiveFieldsRecursive(obj[key], `${pathPrefix}.${key}`);
  }
}

async function loginAdmin(baseUrl, username = 'AdminCiprian', password = ADMIN_DEFAULT_PASSWORD, pin = '1966') {
  const step1 = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  assert.strictEqual(step1.status, 200);
  const d1 = await step1.json();
  assert.strictEqual(d1.requiresPin, true);

  const step2 = await fetch(`${baseUrl}/api/auth/verify-pin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ preAuthToken: d1.preAuthToken, pin }),
  });
  assert.strictEqual(step2.status, 200);
  return (await step2.json()).sessionToken;
}

async function loginAiManager(baseUrl) {
  const step1 = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'JuanOrozco', password: MASTER_KEY }),
  });
  assert.strictEqual(step1.status, 200);
  const d1 = await step1.json();
  const answers = {
    'sq-test-1': 'resp-uno',
    'sq-test-2': '2099',
    'sq-test-3': 'clave-tres',
    'sq-test-4': 'codigo-cuatro',
    'sq-test-5': 'gusto-cinco',
  };
  const step2 = await fetch(`${baseUrl}/api/auth/verify-security-question`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      preAuthToken: d1.preAuthToken,
      answer: answers[d1.securityChallenge.questionId],
    }),
  });
  assert.strictEqual(step2.status, 200);
  return (await step2.json()).sessionToken;
}

async function loginDirect(baseUrl, username, password) {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  assert.strictEqual(res.status, 200);
  return (await res.json()).sessionToken;
}

describe('Security Hardening & Backend Performance Audit Regression Suite', () => {
  let server;
  let baseUrl;
  let aiToken;
  let liderAToken;
  let distBToken;
  let distBId;
  let teleToken;
  let vendAToken;
  let vendAAccount;
  let vendBAccount;

  before(async () => {
    resetFraudTrackers();
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });

    aiToken = await loginAiManager(baseUrl);
    liderAToken = await loginAdmin(baseUrl, 'AdminCiprian', ADMIN_DEFAULT_PASSWORD, '1966');
    teleToken = await loginDirect(baseUrl, 'Telemarketing', 'UsuCa2026@');

    // Provision a second isolated Distribuidor (Org B) via AI Manager
    const createDistB = await fetch(`${baseUrl}/api/accounts`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${aiToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        username: 'dist_audit_b',
        displayName: 'Distribuidor Audit B',
        role: 'admin',
        tag: 'DIST-AUDIT-B',
        password: 'DistAuditPass2026!',
        confirmPassword: 'DistAuditPass2026!',
        pin: '4321',
      }),
    });
    assert.strictEqual(createDistB.status, 201);
    distBId = (await createDistB.json()).account.id;
    distBToken = await loginAdmin(baseUrl, 'dist_audit_b', 'DistAuditPass2026!', '4321');

    // Provision Vendedor A under AdminCiprian and Vendedor B under Distribuidor B
    const createVendA = await fetch(`${baseUrl}/api/accounts`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${liderAToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        adminPassword: ADMIN_DEFAULT_PASSWORD,
        username: 'vend_audit_a',
        displayName: 'Vendedor Audit A',
        role: 'vendedor',
        tag: 'VEND-AUDIT-A',
        password: 'VendAuditA2026!',
        confirmPassword: 'VendAuditA2026!',
      }),
    });
    assert.strictEqual(createVendA.status, 201);
    vendAAccount = (await createVendA.json()).account;
    vendAToken = await loginDirect(baseUrl, 'vend_audit_a', 'VendAuditA2026!');

    const createVendB = await fetch(`${baseUrl}/api/accounts`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${distBToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        adminPassword: 'DistAuditPass2026!',
        username: 'vend_audit_b',
        displayName: 'Vendedor Audit B',
        role: 'vendedor',
        tag: 'VEND-AUDIT-B',
        password: 'VendAuditB2026!',
        confirmPassword: 'VendAuditB2026!',
      }),
    });
    assert.strictEqual(createVendB.status, 201);
    vendBAccount = (await createVendB.json()).account;
  });

  after(async () => {
    resetFraudTrackers();
    if (server) {
      if (typeof server.closeAllConnections === 'function') {
        server.closeAllConnections();
      }
      await new Promise((resolve) => server.close(resolve));
    }
    for (const file of [TEST_STORE_FILE, TEST_AUTH_FILE]) {
      try {
        if (fs.existsSync(file)) fs.unlinkSync(file);
      } catch {
        // Ignore cleanup failure
      }
    }
  });

  describe('1. Constant-Time Token & Secret Verification', () => {
    test('verifyToken accepts valid tokens and rejects tampered, truncated, extra-segment, wrong-scope, expired, and oversized tokens', () => {
      const secret = 'audit-hmac-secret-test-key-2026';
      const validToken = signToken(
        { scope: 'dsb_session', userId: 'u1', exp: Date.now() + 60_000 },
        secret
      );
      const parsed = verifyToken(validToken, secret, 'dsb_session');
      assert.strictEqual(parsed?.userId, 'u1');

      // Tamper 1 char in signature
      const [payloadPart, sigPart] = validToken.split('.');
      const flippedChar = sigPart[0] === 'A' ? 'B' : 'A';
      const tamperedSig = `${payloadPart}.${flippedChar}${sigPart.slice(1)}`;
      assert.strictEqual(verifyToken(tamperedSig, secret, 'dsb_session'), null);

      // Truncated signature
      assert.strictEqual(verifyToken(`${payloadPart}.${sigPart.slice(0, 10)}`, secret, 'dsb_session'), null);

      // Extra dot segment injection
      assert.strictEqual(verifyToken(`${validToken}.extra`, secret, 'dsb_session'), null);

      // Wrong scope
      assert.strictEqual(verifyToken(validToken, secret, 'pre_pin'), null);

      // Expired token
      const expiredToken = signToken(
        { scope: 'dsb_session', userId: 'u1', exp: Date.now() - 1000 },
        secret
      );
      assert.strictEqual(verifyToken(expiredToken, secret, 'dsb_session'), null);

      // Oversized token (> 4096 bytes)
      assert.strictEqual(verifyToken(`${'a'.repeat(4100)}.${sigPart}`, secret, 'dsb_session'), null);
    });

    test('Tampered Bearer session token is rejected with 401 on authenticated API endpoints', async () => {
      const [p, s] = liderAToken.split('.');
      const tampered = `${p}.${s[0] === 'x' ? 'y' : 'x'}${s.slice(1)}`;
      const res = await fetch(`${baseUrl}/api/accounts`, {
        headers: { Authorization: `Bearer ${tampered}` },
      });
      assert.strictEqual(res.status, 401);
    });
  });

  describe('2. URL, Avatar, Gift Image & QR Target Sanitization (XSS & Open-Redirect Defense)', () => {
    const encodeSvg = (svg) =>
      `data:image/svg+xml;base64,${Buffer.from(svg, 'utf8').toString('base64')}`;
    const safeSvg = encodeSvg(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="28" fill="#C88A2B"/></svg>'
    );
    const safePng =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==';

    test('sanitizeAvatarUrl blocks javascript:, vbscript:, data:text/html, credential URLs, and advanced SVG XSS vectors while allowing safe assets', () => {
      const unsafeInputs = [
        'javascript:alert(1)',
        'JAVASCRIPT:alert(document.cookie)',
        'vbscript:msgbox(1)',
        'data:text/html,<script>alert(1)</script>',
        'data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==',
        'https://user:pass@evil.example/a.png',
        'https://evil.example/a.png\r\nX-Injected: 1',
        encodeSvg('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'),
        encodeSvg('<svg xmlns="http://www.w3.org/2000/svg"><image onerror="alert(1)" href="x"/></svg>'),
        encodeSvg('<svg xmlns="http://www.w3.org/2000/svg"><animate onbegin="alert(1)" attributeName="x"/></svg>'),
        encodeSvg('<svg xmlns="http://www.w3.org/2000/svg"><set attributeName="onmouseover" to="alert(1)"/></svg>'),
        encodeSvg('<svg xmlns="http://www.w3.org/2000/svg"><use xlink:href="https://evil.example/x.svg#a"/></svg>'),
        encodeSvg('<svg xmlns="http://www.w3.org/2000/svg"><style>@import url(https://evil.example)</style><rect width="10" height="10"/></svg>'),
        encodeSvg('<svg xmlns="http://www.w3.org/2000/svg"><a href="&#x6a;avascript:alert(1)"><rect width="10" height="10"/></a></svg>'),
      ];
      for (const bad of unsafeInputs) {
        assert.strictEqual(sanitizeAvatarUrl(bad).ok, false, `Expected reject for avatar: ${bad.slice(0, 60)}`);
      }

      assert.strictEqual(sanitizeAvatarUrl('https://cdn.example.com/avatar.png').ok, true);
      assert.strictEqual(sanitizeAvatarUrl('http://cdn.example.com/avatar.jpg').ok, true);
      assert.strictEqual(sanitizeAvatarUrl(safePng).ok, true);
      assert.strictEqual(sanitizeAvatarUrl(safeSvg).ok, true);
      assert.strictEqual(sanitizeAvatarUrl(null).value, null);
    });

    test('POST/PATCH /api/gifts rejects unsafe customImageUrl (javascript:, data:text/html, SVG XSS, //evil, /\\evil, ../) and preserves safe relative/https/data:image URLs', async () => {
      const badGiftUrls = [
        'javascript:alert(1)',
        'vbscript:msgbox(1)',
        'data:text/html,<script>alert(1)</script>',
        encodeSvg('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'),
        '//evil.example/pic.png',
        '/\\evil.example/pic.png',
        '/sin%20fondo/../../etc/passwd',
        'https://user:pass@evil.example/gift.png',
      ];
      for (const badUrl of badGiftUrls) {
        const res = await fetch(`${baseUrl}/api/gifts`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${aiToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name: 'Regalo Malicioso',
            customImageUrl: badUrl,
          }),
        });
        assert.strictEqual(res.status, 400, `Expected 400 on POST /api/gifts for ${badUrl}`);
      }

      // Valid relative path + https + safe data:image succeed
      const okCreate = await fetch(`${baseUrl}/api/gifts`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${aiToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: 'Regalo Seguro Relativo',
          customImageUrl: '/sin%20fondo/safe-gift.png',
          accentColor: '#C88A2B',
        }),
      });
      assert.strictEqual(okCreate.status, 201);
      const createdGift = (await okCreate.json()).gift;
      assert.strictEqual(createdGift.customImageUrl, '/sin%20fondo/safe-gift.png');

      // PATCH /api/gifts/:id rejects javascript: and accepts safe https
      const badPatch = await fetch(`${baseUrl}/api/gifts/${createdGift.id}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${aiToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ customImageUrl: 'javascript:alert(99)' }),
      });
      assert.strictEqual(badPatch.status, 400);

      const okPatch = await fetch(`${baseUrl}/api/gifts/${createdGift.id}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${aiToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ customImageUrl: safePng, accentColor: 'not-a-color' }),
      });
      assert.strictEqual(okPatch.status, 200);
      const patchedGift = (await okPatch.json()).gift;
      assert.strictEqual(patchedGift.customImageUrl, safePng);
      assert.strictEqual(patchedGift.accentColor, '#C88A2B');

      // normalizeGiftRecord strips legacy unsafe customImageUrl
      const normalizedBad = normalizeGiftRecord({
        id: 'g-bad',
        name: 'Bad',
        customImageUrl: 'javascript:alert(1)',
        accentColor: 'url(javascript:alert(1))',
      });
      assert.strictEqual(normalizedBad.customImageUrl, undefined);
      assert.strictEqual(normalizedBad.accentColor, '#C88A2B');
      assert.strictEqual(sanitizeGiftImageUrl('/sin%20fondo/test.png').ok, true);
    });

    test('isValidQrTargetUrl & POST /api/qr block javascript:, vbscript:, data:text/html, //evil, /\\evil, and credential URLs while allowing valid targets', async () => {
      const badQrUrls = [
        'javascript:alert(1)',
        'vbscript:msgbox(1)',
        'data:text/html,<script>alert(1)</script>',
        '//evil.example/phish',
        '/\\evil.example/phish',
        'https://admin:secret@evil.example/',
        '/safe\r\nSet-Cookie: a=b',
      ];
      for (const bad of badQrUrls) {
        assert.strictEqual(isValidQrTargetUrl(bad), false, `Expected invalid QR target: ${bad}`);
        const res = await fetch(`${baseUrl}/api/qr`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${liderAToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name: 'QR Invalido',
            targetUrl: bad,
            accountId: vendAAccount.id,
          }),
        });
        assert.strictEqual(res.status, 400, `Expected 400 on POST /api/qr for ${bad}`);
      }

      assert.strictEqual(isValidQrTargetUrl('https://royal.example.com/show'), true);
      assert.strictEqual(isValidQrTargetUrl('http://localhost:5173/'), true);
      assert.strictEqual(isValidQrTargetUrl('/?campaign=otono'), true);
    });
  });

  describe('3. Prototype-Pollution & Mass-Assignment Defense', () => {
    test('stripDangerousKeys & Express middleware strip __proto__, constructor, prototype from nested payloads without polluting Object.prototype', async () => {
      const rawJson =
        '{"name":"Proto Tester","phone":"555-911-0001","address":"Dallas, TX","acceptedTerms":true,"__proto__":{"pollutedGlobal":true},"qualification":{"__proto__":{"pollutedQual":true},"constructor":{"prototype":{"pollutedCtor":true}},"creditProfile":"Excelente","evilMassAssign":"should-not-persist","score":90}}';

      const createRes = await fetch(`${baseUrl}/api/leads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: rawJson,
      });
      assert.strictEqual(createRes.status, 201);
      const created = (await createRes.json()).lead;

      // Global Object.prototype must remain pristine
      assert.strictEqual(({}).pollutedGlobal, undefined);
      assert.strictEqual(({}).pollutedQual, undefined);
      assert.strictEqual(({}).pollutedCtor, undefined);

      // Mass-assigned unknown keys stripped from qualification, valid fields preserved
      assert.strictEqual(created.qualification?.creditProfile, 'Excelente');
      assert.strictEqual(created.qualification?.score, 90);
      assert.strictEqual(created.qualification?.evilMassAssign, undefined);
      assert.strictEqual(Object.prototype.hasOwnProperty.call(created.qualification, '__proto__'), false);

      // Public PATCH cannot inject reposoReason/reposoHistory or unknown keys into qualification
      const patchRes = await fetch(`${baseUrl}/api/leads/${created.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          qualification: {
            whoCooks: 'ambos',
            reposoReason: 'Forged public reposo',
            reposoHistory: [{ reason: 'Forged', by: 'Hacker', at: new Date().toISOString() }],
            appointmentTime: '15:00',
            scheduledInHot: true,
            forgedKey: 'nope',
          },
        }),
      });
      assert.strictEqual(patchRes.status, 200);
      const patched = (await patchRes.json()).lead;
      assert.strictEqual(patched.qualification?.whoCooks, 'ambos');
      assert.strictEqual(patched.qualification?.reposoReason, undefined);
      assert.strictEqual(patched.qualification?.reposoHistory, undefined);
      assert.strictEqual(patched.qualification?.appointmentTime, undefined);
      assert.strictEqual(patched.qualification?.scheduledInHot, undefined);
      assert.strictEqual(patched.qualification?.forgedKey, undefined);

      // Unit check on stripDangerousKeys and sanitizeQualification
      const parsedPayload = JSON.parse('{"__proto__":{"x":1},"constructor":{"y":2},"prototype":{"z":3},"safe":42}');
      const stripped = stripDangerousKeys(parsedPayload);
      assert.deepStrictEqual(stripped, { safe: 42 });
      const qual = sanitizeQualification({
        whoCooks: 'usted',
        addressCoords: { lat: 32.7767, lng: -96.797, extra: 'drop' },
        arbitraryUntrusted: 'drop',
      });
      assert.deepStrictEqual(qual, {
        whoCooks: 'usted',
        addressCoords: { lat: 32.7767, lng: -96.797 },
      });
    });
  });

  describe('4. IDOR / Cross-Org Isolation & Zero Sensitive Field Leakage', () => {
    test('Cross-org isolation blocks Org B from mutating Org A events, QRs, referrers, and embajadores (403)', async () => {
      // Org A creates Event, QR, and Embajador
      const evtRes = await fetch(`${baseUrl}/api/events`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${liderAToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Evento Exclusivo Org A', eventDate: '2026-12-20' }),
      });
      assert.strictEqual(evtRes.status, 201);
      const eventA = (await evtRes.json()).event;

      const qrRes = await fetch(`${baseUrl}/api/qr`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${liderAToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'QR Org A',
          targetUrl: 'https://royal.example.com/',
          accountId: vendAAccount.id,
        }),
      });
      assert.strictEqual(qrRes.status, 201);
      const qrA = (await qrRes.json()).qr;

      const embRes = await fetch(`${baseUrl}/api/embajadores`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${liderAToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Embajador Org A',
          ownerVendedorAccountId: vendAAccount.id,
        }),
      });
      assert.strictEqual(embRes.status, 201);
      const embA = (await embRes.json()).referrer;

      // Org B attempts to PATCH/DELETE Org A's Event -> 403
      const patchEvtB = await fetch(`${baseUrl}/api/events/${eventA.id}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${distBToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Hijacked Event' }),
      });
      assert.strictEqual(patchEvtB.status, 403);

      const delEvtB = await fetch(`${baseUrl}/api/events/${eventA.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${distBToken}` },
      });
      assert.strictEqual(delEvtB.status, 403);

      // Org B attempts to DELETE Org A's QR -> 403
      const delQrB = await fetch(`${baseUrl}/api/qr/${qrA.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${distBToken}` },
      });
      assert.strictEqual(delQrB.status, 403);

      // Org B attempts to create QR for Org A's Vendedor -> 403
      const hijackQrB = await fetch(`${baseUrl}/api/qr`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${distBToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Hijack QR',
          targetUrl: 'https://royal.example.com/',
          accountId: vendAAccount.id,
        }),
      });
      assert.strictEqual(hijackQrB.status, 403);

      // Org B attempts to PATCH/DELETE Org A's Referrer/Embajador -> 403
      const patchRefB = await fetch(`${baseUrl}/api/referrals/${embA.id}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${distBToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminPassword: 'DistAuditPass2026!', name: 'Hijacked' }),
      });
      assert.strictEqual(patchRefB.status, 403);

      const delEmbB = await fetch(`${baseUrl}/api/embajadores/${embA.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${distBToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminPassword: 'DistAuditPass2026!' }),
      });
      assert.strictEqual(delEmbB.status, 403);

      // Org B GET /api/events and GET /api/referrals must NOT include Org A's items
      const eventsB = (
        await (await fetch(`${baseUrl}/api/events`, { headers: { Authorization: `Bearer ${distBToken}` } })).json()
      ).events;
      assert.strictEqual(eventsB.some((e) => e.id === eventA.id), false);

      const refsB = (
        await (await fetch(`${baseUrl}/api/referrals`, { headers: { Authorization: `Bearer ${distBToken}` } })).json()
      ).referrers;
      assert.strictEqual(refsB.some((r) => r.id === embA.id), false);
    });

    test('Zero sensitive field leakage in GET /api/state (all roles), GET /api/accounts, and processControls role scoping', async () => {
      // Authorize AdminCiprian as leader creator so processControls has internal IDs populated
      const authGrant = await fetch(`${baseUrl}/api/ai-manager/accounts/default/leader-creation-auth`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${aiToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ authorized: true }),
      });
      assert.strictEqual(authGrant.status, 200);

      // Inspect GET /api/state for every role + unauthenticated
      const stateChecks = [
        ['public', null],
        ['telemarketing', teleToken],
        ['vendedor', vendAToken],
        ['lider', liderAToken],
        ['admin', distBToken],
        ['ai_manager', aiToken],
      ];
      for (const [label, token] of stateChecks) {
        const res = await fetch(`${baseUrl}/api/state`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        assert.strictEqual(res.status, 200, `Expected 200 on /api/state for ${label}`);
        const body = await res.json();
        assertNoSensitiveFieldsRecursive(body, `state(${label})`);
        assert.strictEqual(body.settings?.pinCode, '');

        // Public, telemarketing, vendedor, and unrelated admin B must NOT see AdminCiprian's internal ID
        if (label === 'public' || label === 'telemarketing' || label === 'vendedor' || label === 'admin') {
          assert.deepStrictEqual(
            body.settings?.processControls?.authorizedLeaderCreatorIds,
            [],
            `${label} should not see other leaders' authorizedLeaderCreatorIds`
          );
          assert.deepStrictEqual(
            body.settings?.processControls?.demotedFromLiderIds,
            [],
            `${label} should not see demotedFromLiderIds`
          );
        } else if (label === 'lider') {
          assert.deepStrictEqual(body.settings?.processControls?.authorizedLeaderCreatorIds, ['default']);
          assert.deepStrictEqual(body.settings?.processControls?.demotedFromLiderIds, []);
        } else if (label === 'ai_manager') {
          assert.ok(body.settings?.processControls?.authorizedLeaderCreatorIds.includes('default'));
        }
      }

      // GET /api/accounts never leaks sensitive fields
      for (const [label, token] of [
        ['ai_manager', aiToken],
        ['lider', liderAToken],
        ['admin', distBToken],
      ]) {
        const res = await fetch(`${baseUrl}/api/accounts`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        assert.strictEqual(res.status, 200);
        const data = await res.json();
        assertNoSensitiveFieldsRecursive(data, `accounts(${label})`);
      }

      // Direct unit check on sanitizeProcessControlsForRole
      const rawControls = {
        publicFormEnabled: true,
        publicFormDisabledTitle: 'Paused',
        publicFormDisabledMessage: 'Back soon',
        welcomeVideoEnabled: true,
        qualificationQuizEnabled: true,
        giftRevealEnabled: true,
        clientGuardEnabled: true,
        authorizedLeaderCreatorIds: ['default', 'other-lider'],
        authorizedCrossDistribuidorTransferIds: ['default'],
        demotedFromLiderIds: ['old-lider'],
      };
      const scopedForPublic = sanitizeProcessControlsForRole(rawControls, null);
      assert.deepStrictEqual(scopedForPublic.authorizedLeaderCreatorIds, []);
      assert.deepStrictEqual(scopedForPublic.demotedFromLiderIds, []);
      const scopedForOther = sanitizeProcessControlsForRole(rawControls, { role: 'lider', userId: 'other-lider' });
      assert.deepStrictEqual(scopedForOther.authorizedLeaderCreatorIds, ['other-lider']);
      assert.deepStrictEqual(scopedForOther.authorizedCrossDistribuidorTransferIds, []);
    });
  });

  describe('5. Rate Limiting, Payload Bounds & Tightened Security Headers', () => {
    test('DELETE /api/leads/:id enforces 429 lockout after 5 wrong adminPassword attempts from same IP', async () => {
      const leadRes = await fetch(`${baseUrl}/api/leads`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${liderAToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Lead Rate Limit Test',
          phone: '555-911-4400',
          address: 'Dallas, TX',
          acceptedTerms: true,
        }),
      });
      assert.strictEqual(leadRes.status, 201);
      const leadId = (await leadRes.json()).lead.id;

      const attackerIp = '198.51.100.222';
      for (let i = 0; i < 4; i += 1) {
        const bad = await fetch(`${baseUrl}/api/leads/${leadId}`, {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${liderAToken}`,
            'Content-Type': 'application/json',
            'x-test-ip': attackerIp,
          },
          body: JSON.stringify({ adminPassword: 'WrongPassword123!' }),
        });
        assert.strictEqual(bad.status, 403, `Attempt ${i + 1} should return 403`);
      }

      // 5th failed attempt locks with 429
      const fifth = await fetch(`${baseUrl}/api/leads/${leadId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${liderAToken}`,
          'Content-Type': 'application/json',
          'x-test-ip': attackerIp,
        },
        body: JSON.stringify({ adminPassword: 'WrongPassword123!' }),
      });
      assert.strictEqual(fifth.status, 429);
    });

    test('Oversized JSON body (>2MB) returns clean JSON 413 PAYLOAD_TOO_LARGE and invalid JSON returns 400 INVALID_JSON', async () => {
      const oversizedPayload = JSON.stringify({ padding: 'x'.repeat(2_200_000) });
      const res413 = await fetch(`${baseUrl}/api/leads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: oversizedPayload,
      });
      assert.strictEqual(res413.status, 413);
      const body413 = await res413.json();
      assert.strictEqual(body413.code, 'PAYLOAD_TOO_LARGE');

      const res400 = await fetch(`${baseUrl}/api/leads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{"broken":',
      });
      assert.strictEqual(res400.status, 400);
      const body400 = await res400.json();
      assert.strictEqual(body400.code, 'INVALID_JSON');
    });

    test('vercel.json & Express enforce HSTS, CSP, X-Content-Type-Options, X-Frame-Options, Referrer-Policy, and Permissions-Policy safely', async () => {
      const vercelCfg = JSON.parse(
        fs.readFileSync(path.join(PROJECT_ROOT, 'vercel.json'), 'utf8')
      );
      const headerMap = new Map(
        vercelCfg.headers[0].headers.map((h) => [String(h.key).toLowerCase(), h.value])
      );
      assert.match(headerMap.get('strict-transport-security') || '', /max-age=63072000; includeSubDomains/);
      assert.strictEqual(headerMap.get('x-content-type-options'), 'nosniff');
      assert.strictEqual(headerMap.get('x-frame-options'), 'DENY');
      assert.strictEqual(headerMap.get('referrer-policy'), 'no-referrer');
      assert.strictEqual(
        headerMap.get('permissions-policy'),
        'camera=(), microphone=(), geolocation=(self), payment=()'
      );
      const csp = headerMap.get('content-security-policy') || '';
      assert.match(csp, /upgrade-insecure-requests/);
      assert.match(csp, /https:\/\/fonts\.googleapis\.com/);
      assert.match(csp, /https:\/\/fonts\.gstatic\.com/);
      assert.match(csp, /img-src [^;]*data:/);
      assert.match(csp, /connect-src [^;]*https:/);

      // Express adds HSTS when behind HTTPS proxy
      const httpsRes = await fetch(`${baseUrl}/api/health`, {
        headers: { 'x-forwarded-proto': 'https' },
      });
      assert.strictEqual(httpsRes.status, 200);
      assert.strictEqual(httpsRes.headers.get('x-powered-by'), null);
      assert.match(
        httpsRes.headers.get('strict-transport-security') || '',
        /max-age=63072000; includeSubDomains/
      );
    });
  });

  describe('6. O(1) Lookup Index Performance & Exact Parity', () => {
    test('buildLookupIndex resolves leader ownership identically to linear scans across large datasets in O(N)', () => {
      const accounts = [
        { id: 'leader-1', username: 'LeaderOne', displayName: 'Leader One', role: 'lider', tag: 'LDR-1', active: true },
        { id: 'leader-2', username: 'LeaderTwo', displayName: 'Leader Two', role: 'admin', tag: 'LDR-2', active: true },
      ];
      const referrers = [];
      for (let i = 0; i < 60; i += 1) {
        const leaderId = i % 2 === 0 ? 'leader-1' : 'leader-2';
        const vendId = `vend-${i}`;
        const tag = `VEND-${i}`;
        accounts.push({
          id: vendId,
          username: `vend_${i}`,
          displayName: `Vendedor ${i}`,
          role: 'vendedor',
          tag,
          leaderAccountId: leaderId,
          active: true,
        });
        referrers.push({
          id: `ref-${i}`,
          accountId: vendId,
          partnerType: 'vendedor',
          code: tag,
          name: `Vendedor ${i}`,
          active: true,
        });
      }
      const leads = [];
      for (let i = 0; i < 400; i += 1) {
        const refIdx = i % 60;
        leads.push({
          id: `lead-${i}`,
          referrerId: `ref-${refIdx}`,
          referralCode: `VEND-${refIdx}`,
        });
      }

      const idx = buildLookupIndex({ accounts, referrers, leads });
      assert.strictEqual(idx.accountsById.size, accounts.length);
      assert.strictEqual(idx.referrersById.size, referrers.length);
      assert.strictEqual(idx.leadsById.size, leads.length);

      const t0 = performance.now();
      for (const lead of leads) {
        const fast = getEffectiveLeadLeaderId(lead, accounts, referrers, idx);
        const linear = getEffectiveLeadLeaderId(lead, accounts, referrers);
        assert.strictEqual(fast, linear);
      }
      for (const ref of referrers) {
        const fast = getEffectiveReferrerLeaderId(ref, accounts, idx);
        const linear = getEffectiveReferrerLeaderId(ref, accounts);
        assert.strictEqual(fast, linear);
      }
      const elapsedMs = performance.now() - t0;
      assert.ok(elapsedMs < 250, `Expected indexed lookups to complete rapidly, took ${elapsedMs.toFixed(1)}ms`);
    });
  });
});
