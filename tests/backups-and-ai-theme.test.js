import test, { describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const TEST_STORE_FILE = path.join(
  os.tmpdir(),
  `royal-backups-store-${process.pid}-${Date.now()}.json`
);
const TEST_AUTH_FILE = path.join(
  os.tmpdir(),
  `royal-backups-auth-${process.pid}-${Date.now()}.json`
);
const TEST_BACKUPS_FILE = path.join(
  os.tmpdir(),
  `royal-backups-data-${process.pid}-${Date.now()}.json`
);

process.env.NODE_ENV = 'test';
process.env.TEST_STORE_PATH = TEST_STORE_FILE;
process.env.TEST_AUTH_PATH = TEST_AUTH_FILE;
process.env.TEST_BACKUPS_PATH = TEST_BACKUPS_FILE;

const AI_MGR_PASS = 'PoloNorte121966@';
const AI_SECURITY_ANSWERS = {
  'sq-test-1': 'resp-uno',
  'sq-test-2': '2099',
  'sq-test-3': 'clave-tres',
  'sq-test-4': 'codigo-cuatro',
  'sq-test-5': 'gusto-cinco',
};
const ADMIN_CIPRIAN_USER = 'AdminCiprian';
const ADMIN_CIPRIAN_PASS = 'AdminMaster2026@';
const ADMIN_CIPRIAN_PIN = '1966';

const {
  default: app,
  resetFraudTrackers,
  resetBackupRuntimeCache,
  getColombiaDateKey,
  normalizeAiManagerAccentColor,
} = await import('../server/index.js');

async function loginAiManager2FA(baseUrl) {
  const step1 = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'JuanOrozco', password: AI_MGR_PASS }),
  });
  assert.strictEqual(step1.status, 200);
  const d1 = await step1.json();
  const answer = AI_SECURITY_ANSWERS[d1.securityChallenge.questionId];
  const step2 = await fetch(`${baseUrl}/api/auth/verify-security-question`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ preAuthToken: d1.preAuthToken, answer }),
  });
  assert.strictEqual(step2.status, 200);
  return step2.json();
}

async function loginAdmin2FA(baseUrl, username, password, pin) {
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
  return step2.json();
}

async function loginSimpleUser(baseUrl, username, password) {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  assert.strictEqual(res.status, 200, `Expected 200 login for ${username}`);
  const data = await res.json();
  assert.ok(data.sessionToken, `Expected sessionToken for ${username}`);
  return data;
}

function collectForbiddenSecretKeys(obj, prefix = '', found = []) {
  if (!obj || typeof obj !== 'object') return found;
  if (Array.isArray(obj)) {
    obj.forEach((item, idx) => collectForbiddenSecretKeys(item, `${prefix}[${idx}]`, found));
    return found;
  }
  const forbidden = new Set([
    'passwordHash',
    'password_hash',
    'passwordSalt',
    'password_salt',
    'passwordEncrypted',
    'passwordVaultEnc',
    'password_vault_enc',
    'pinHash',
    'pin_hash',
    'pinSalt',
    'pin_salt',
    'masterHash',
    'master_hash',
  ]);
  for (const [k, v] of Object.entries(obj)) {
    const nextPath = prefix ? `${prefix}.${k}` : k;
    if (forbidden.has(k) && v !== undefined && v !== null && v !== '') {
      found.push(nextPath);
    }
    if (v && typeof v === 'object') {
      collectForbiddenSecretKeys(v, nextPath, found);
    }
  }
  return found;
}

describe('Automated Daily Backups, AI Manager Backups API & Exclusive AI Accent Color', () => {
  let server;
  let baseUrl;

  let aiManagerToken;
  let liderToken;
  let liderId;
  let adminToken;
  let vendedorToken;
  let vendedorId;
  let telemarketingToken;

  before(async () => {
    resetFraudTrackers();
    resetBackupRuntimeCache();

    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });

    const aiLogin = await loginAiManager2FA(baseUrl);
    aiManagerToken = aiLogin.sessionToken;

    const liderLogin = await loginAdmin2FA(
      baseUrl,
      ADMIN_CIPRIAN_USER,
      ADMIN_CIPRIAN_PASS,
      ADMIN_CIPRIAN_PIN
    );
    liderToken = liderLogin.sessionToken;
    liderId = liderLogin.userId;

    // Create 1 admin (Distribuidor), 1 vendedor (with large data-URI avatar), 1 telemarketing
    const createAdminRes = await fetch(`${baseUrl}/api/accounts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${aiManagerToken}`,
      },
      body: JSON.stringify({
        username: 'DistBackup01',
        displayName: 'Distribuidor Backup',
        role: 'admin',
        tag: 'DIST-BKP-01',
        password: 'DistPassword123!',
        confirmPassword: 'DistPassword123!',
        pin: '4321',
        leaderAccountId: liderId,
      }),
    });
    assert.strictEqual(createAdminRes.status, 201);
    const adminLogin = await loginAdmin2FA(baseUrl, 'DistBackup01', 'DistPassword123!', '4321');
    adminToken = adminLogin.sessionToken;

    const bigDataUriAvatar = `data:image/png;base64,${'A'.repeat(1200)}`;
    const createVendRes = await fetch(`${baseUrl}/api/accounts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${aiManagerToken}`,
      },
      body: JSON.stringify({
        username: 'VendBackup01',
        displayName: 'Vendedor Backup',
        role: 'vendedor',
        tag: 'VEN-BKP-01',
        password: 'VendPassword123!',
        confirmPassword: 'VendPassword123!',
        leaderAccountId: liderId,
        avatarUrl: bigDataUriAvatar,
      }),
    });
    assert.strictEqual(createVendRes.status, 201);
    const createdVend = await createVendRes.json();
    vendedorId = createdVend.account.id;
    const vendLogin = await loginSimpleUser(baseUrl, 'VendBackup01', 'VendPassword123!');
    vendedorToken = vendLogin.sessionToken;

    const createTeleRes = await fetch(`${baseUrl}/api/accounts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${aiManagerToken}`,
      },
      body: JSON.stringify({
        username: 'TeleBackup01',
        displayName: 'Tele Backup',
        role: 'telemarketing',
        tag: 'TELE-BKP-01',
        password: 'TelePassword123!',
        confirmPassword: 'TelePassword123!',
        leaderAccountId: liderId,
      }),
    });
    assert.strictEqual(createTeleRes.status, 201);
    const teleLogin = await loginSimpleUser(baseUrl, 'TeleBackup01', 'TelePassword123!');
    telemarketingToken = teleLogin.sessionToken;

    // Seed an Embajador, an Event, a QR, and Leads across statuses (pending, reposo, scheduled, demo, order)
    const createEmbRes = await fetch(`${baseUrl}/api/embajadores`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${aiManagerToken}`,
      },
      body: JSON.stringify({
        name: 'Embajador Prueba Backup',
        emoji: '👑',
        code: 'EMB-BKP-01',
        ownerVendedorAccountId: vendedorId,
      }),
    });
    assert.strictEqual(createEmbRes.status, 201);

    const createEventRes = await fetch(`${baseUrl}/api/events`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${aiManagerToken}`,
      },
      body: JSON.stringify({
        name: 'Feria Backup Royal',
        location: 'Bogotá',
        leaderAccountId: liderId,
      }),
    });
    assert.strictEqual(createEventRes.status, 201);

    const createQrRes = await fetch(`${baseUrl}/api/qr`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${aiManagerToken}`,
      },
      body: JSON.stringify({
        name: 'QR Campaña Backup',
        targetUrl: 'https://royal.example.com/?ref=VEN-BKP-01',
        accountId: vendedorId,
        referralCode: 'VEN-BKP-01',
      }),
    });
    assert.strictEqual(createQrRes.status, 201);

    // Lead 1: pending
    const l1Res = await fetch(`${baseUrl}/api/leads`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${aiManagerToken}`,
      },
      body: JSON.stringify({
        name: 'Lead Pendiente Uno',
        phone: '3001112233',
        address: 'Calle 1 # 2-3',
        acceptedTerms: true,
        referralCode: 'VEN-BKP-01',
        qualification: { decisionMaker: 'usted', cooksAtHome: true },
      }),
    });
    assert.strictEqual(l1Res.status, 201);

    // Lead 2: reposo (not_scheduled)
    const l2Res = await fetch(`${baseUrl}/api/leads`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${aiManagerToken}`,
      },
      body: JSON.stringify({
        name: 'Lead Reposo Dos',
        phone: '3004445566',
        address: 'Calle 2 # 4-5',
        acceptedTerms: true,
        referralCode: 'VEN-BKP-01',
      }),
    });
    assert.strictEqual(l2Res.status, 201);
    const l2 = (await l2Res.json()).lead;
    const reposoRes = await fetch(`${baseUrl}/api/leads/${l2.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${telemarketingToken}`,
      },
      body: JSON.stringify({
        callOutcome: 'not_scheduled',
        reposoReason: 'No contestó',
      }),
    });
    assert.strictEqual(reposoRes.status, 200);

    // Lead 3: scheduled + demo + order
    const l3Res = await fetch(`${baseUrl}/api/leads`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${aiManagerToken}`,
      },
      body: JSON.stringify({
        name: 'Lead Venta Tres',
        phone: '3007778899',
        address: 'Calle 3 # 6-7',
        acceptedTerms: true,
        referralCode: 'VEN-BKP-01',
      }),
    });
    assert.strictEqual(l3Res.status, 201);
    const l3 = (await l3Res.json()).lead;
    const schedRes = await fetch(`${baseUrl}/api/leads/${l3.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${aiManagerToken}`,
      },
      body: JSON.stringify({
        callOutcome: 'scheduled',
        appointmentDate: '2026-12-20',
        appointmentSlot: 'tarde',
      }),
    });
    assert.strictEqual(schedRes.status, 200);

    const demoRes = await fetch(`${baseUrl}/api/leads/${l3.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${aiManagerToken}`,
      },
      body: JSON.stringify({
        category: 'demo',
      }),
    });
    assert.strictEqual(demoRes.status, 200);

    const statusRes = await fetch(`${baseUrl}/api/leads/${l3.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${aiManagerToken}`,
      },
      body: JSON.stringify({
        category: 'ambas',
        orderAmount: 3500,
      }),
    });
    assert.strictEqual(statusRes.status, 200);
  });

  after(async () => {
    resetFraudTrackers();
    resetBackupRuntimeCache();
    delete process.env.CRON_SECRET;
    if (server) {
      if (typeof server.closeAllConnections === 'function') {
        server.closeAllConnections();
      }
      await new Promise((resolve) => server.close(resolve));
    }
    for (const file of [TEST_STORE_FILE, TEST_AUTH_FILE, TEST_BACKUPS_FILE]) {
      try {
        if (fs.existsSync(file)) fs.unlinkSync(file);
      } catch {
        // ignore cleanup error
      }
    }
  });

  describe('1. Cron Daily Auto-Backup Authorization & Idempotency', () => {
    test('Rejects unauthenticated (401) and non-ai_manager (403) on /api/cron/daily-backup', async () => {
      const unauthGet = await fetch(`${baseUrl}/api/cron/daily-backup`);
      assert.strictEqual(unauthGet.status, 401);

      const unauthPost = await fetch(`${baseUrl}/api/cron/daily-backup`, { method: 'POST' });
      assert.strictEqual(unauthPost.status, 401);

      for (const token of [liderToken, adminToken, vendedorToken, telemarketingToken]) {
        const res = await fetch(`${baseUrl}/api/cron/daily-backup`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        assert.strictEqual(res.status, 403);
      }
    });

    test('Allows x-vercel-cron header, CRON_SECRET Bearer, and ai_manager session with daily idempotency', async () => {
      resetBackupRuntimeCache();
      if (fs.existsSync(TEST_BACKUPS_FILE)) fs.unlinkSync(TEST_BACKUPS_FILE);

      const todayKey = getColombiaDateKey();

      // 1st call via x-vercel-cron creates today's auto backup
      const firstRes = await fetch(`${baseUrl}/api/cron/daily-backup`, {
        headers: { 'x-vercel-cron': '1' },
      });
      assert.strictEqual(firstRes.status, 200);
      const firstBody = await firstRes.json();
      assert.strictEqual(firstBody.ok, true);
      assert.strictEqual(firstBody.created, true);
      assert.strictEqual(firstBody.backup.id, `auto-${todayKey}`);
      assert.strictEqual(firstBody.backup.dateKey, todayKey);
      assert.strictEqual(firstBody.backup.trigger, 'auto');
      assert.strictEqual(firstBody.backup.createdBy, 'Sistema Automático');
      assert.ok(firstBody.backup.sizeBytes > 0);

      // 2nd call via CRON_SECRET is idempotent (created: false)
      process.env.CRON_SECRET = 'super-secret-cron-token-2026';
      const wrongSecretRes = await fetch(`${baseUrl}/api/cron/daily-backup`, {
        headers: { Authorization: 'Bearer wrong-secret' },
      });
      assert.strictEqual(wrongSecretRes.status, 401);

      const secondRes = await fetch(`${baseUrl}/api/cron/daily-backup`, {
        method: 'POST',
        headers: { Authorization: 'Bearer super-secret-cron-token-2026' },
      });
      assert.strictEqual(secondRes.status, 200);
      const secondBody = await secondRes.json();
      assert.strictEqual(secondBody.ok, true);
      assert.strictEqual(secondBody.created, false);
      assert.strictEqual(secondBody.backup.id, `auto-${todayKey}`);

      // 3rd call via ai_manager session is also authorized & idempotent
      const thirdRes = await fetch(`${baseUrl}/api/cron/daily-backup`, {
        headers: { Authorization: `Bearer ${aiManagerToken}` },
      });
      assert.strictEqual(thirdRes.status, 200);
      const thirdBody = await thirdRes.json();
      assert.strictEqual(thirdBody.ok, true);
      assert.strictEqual(thirdBody.created, false);
      delete process.env.CRON_SECRET;
    });

    test('Lazy daily fail-safe creates auto backup when authenticated GET /api/state runs', async () => {
      resetBackupRuntimeCache();
      if (fs.existsSync(TEST_BACKUPS_FILE)) fs.unlinkSync(TEST_BACKUPS_FILE);

      const stateRes = await fetch(`${baseUrl}/api/state`, {
        headers: { Authorization: `Bearer ${liderToken}` },
      });
      assert.strictEqual(stateRes.status, 200);

      // Wait briefly for non-blocking background backup write to settle
      await new Promise((r) => setTimeout(r, 150));

      assert.ok(fs.existsSync(TEST_BACKUPS_FILE), 'Expected backups file created lazily');
      const stored = JSON.parse(fs.readFileSync(TEST_BACKUPS_FILE, 'utf8'));
      const todayKey = getColombiaDateKey();
      assert.ok(
        stored.entries.some((e) => e.id === `auto-${todayKey}`),
        `Expected auto-${todayKey} in lazy backups`
      );
    });
  });

  describe('2. Strict RBAC on /api/ai-manager/backups*', () => {
    test('Rejects unauthenticated (401) and non-ai_manager roles (403) on all backup endpoints', async () => {
      const endpoints = [
        { method: 'GET', path: '/api/ai-manager/backups' },
        { method: 'POST', path: '/api/ai-manager/backups' },
        { method: 'GET', path: `/api/ai-manager/backups/auto-${getColombiaDateKey()}` },
        { method: 'DELETE', path: `/api/ai-manager/backups/auto-${getColombiaDateKey()}` },
      ];

      for (const ep of endpoints) {
        const unauth = await fetch(`${baseUrl}${ep.path}`, { method: ep.method });
        assert.strictEqual(unauth.status, 401, `Expected 401 unauth on ${ep.method} ${ep.path}`);

        for (const [roleName, token] of [
          ['lider', liderToken],
          ['admin', adminToken],
          ['vendedor', vendedorToken],
          ['telemarketing', telemarketingToken],
        ]) {
          const forbidden = await fetch(`${baseUrl}${ep.path}`, {
            method: ep.method,
            headers: { Authorization: `Bearer ${token}` },
          });
          assert.strictEqual(
            forbidden.status,
            403,
            `Expected 403 for ${roleName} on ${ep.method} ${ep.path}`
          );
        }
      }
    });
  });

  describe('3. AI Manager Backups CRUD, Accurate Counts, Sanitization & Retention', () => {
    let manualBackupId;

    test('Creates manual backup, lists with accurate counts, unpacks detail without secrets, and deletes cleanly', async () => {
      const createRes = await fetch(`${baseUrl}/api/ai-manager/backups`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${aiManagerToken}` },
      });
      assert.strictEqual(createRes.status, 201);
      const created = await createRes.json();
      assert.strictEqual(created.ok, true);
      assert.ok(created.backup.id.startsWith('manual-'));
      assert.strictEqual(created.backup.trigger, 'manual');
      assert.ok(created.backup.sizeBytes > 0);
      manualBackupId = created.backup.id;

      // Verify accurate counts
      const { counts } = created.backup;
      assert.strictEqual(counts.leadsTotal, 3);
      assert.strictEqual(counts.leadsPending, 1);
      assert.strictEqual(counts.leadsReposo, 1);
      assert.strictEqual(counts.leadsScheduled, 1);
      assert.strictEqual(counts.leadsDemo, 1);
      assert.strictEqual(counts.leadsOrder, 1);
      assert.ok(counts.accountsTotal >= 5);
      assert.ok(counts.accountsByRole.ai_manager >= 1);
      assert.ok(counts.accountsByRole.lider >= 1);
      assert.ok(counts.accountsByRole.admin >= 1);
      assert.ok(counts.accountsByRole.vendedor >= 1);
      assert.ok(counts.accountsByRole.telemarketing >= 1);
      assert.strictEqual(counts.embajadoresTotal, 1);
      assert.strictEqual(counts.eventsTotal, 1);
      assert.ok(counts.qrHistoryTotal >= 1);
      assert.ok(counts.giftsTotal >= 1);

      // List backups
      const listRes = await fetch(`${baseUrl}/api/ai-manager/backups`, {
        headers: { Authorization: `Bearer ${aiManagerToken}` },
      });
      assert.strictEqual(listRes.status, 200);
      const listBody = await listRes.json();
      assert.strictEqual(listBody.ok, true);
      assert.strictEqual(listBody.timezone, 'America/Bogota');
      assert.strictEqual(listBody.scheduleLabel, 'Diario automático · 00:00 COT');
      assert.strictEqual(listBody.todayDateKey, getColombiaDateKey());
      assert.strictEqual(listBody.todayCovered, true);
      assert.strictEqual(listBody.retentionDays, 35);
      assert.ok(listBody.lastBackupAt);
      assert.ok(listBody.backups.length >= 2);
      // Newest first
      assert.strictEqual(listBody.backups[0].id, manualBackupId);

      // Detail unpacking
      const detailRes = await fetch(`${baseUrl}/api/ai-manager/backups/${manualBackupId}`, {
        headers: { Authorization: `Bearer ${aiManagerToken}` },
      });
      assert.strictEqual(detailRes.status, 200);
      const detailBody = await detailRes.json();
      assert.strictEqual(detailBody.ok, true);
      assert.strictEqual(detailBody.backup.id, manualBackupId);
      assert.strictEqual(detailBody.data.leads.length, 3);
      const pendingLead = detailBody.data.leads.find((l) => l.name === 'Lead Pendiente Uno');
      assert.ok(pendingLead);
      assert.strictEqual(pendingLead.qualification?.decisionMaker, 'usted');

      // Sanitized accounts: zero password hashes/vaults, big data-URI avatar stripped with hasAvatar=true
      const forbiddenKeys = collectForbiddenSecretKeys(detailBody);
      assert.deepStrictEqual(forbiddenKeys, [], `Backup leaked secret keys: ${forbiddenKeys.join(', ')}`);
      const vendSnap = detailBody.data.accounts.find((a) => a.username === 'VendBackup01');
      assert.ok(vendSnap, 'Expected VendBackup01 in backup accounts');
      assert.strictEqual(vendSnap.hasAvatar, true);
      assert.strictEqual(vendSnap.avatarUrl, undefined, 'Large data-URI avatar must be omitted');
      assert.strictEqual(vendSnap.vendorCode, 'VEN-BKP-01');

      // Public/general settings snapshot present without secrets
      assert.ok(detailBody.data.settings.hostTitle);
      assert.strictEqual(detailBody.data.settings.pinCode, undefined);

      // Delete manual backup
      const delRes = await fetch(`${baseUrl}/api/ai-manager/backups/${manualBackupId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${aiManagerToken}` },
      });
      assert.strictEqual(delRes.status, 200);
      const delBody = await delRes.json();
      assert.strictEqual(delBody.ok, true);
      assert.strictEqual(delBody.deletedId, manualBackupId);

      // Fetching or deleting again returns 404
      const missingRes = await fetch(`${baseUrl}/api/ai-manager/backups/${manualBackupId}`, {
        headers: { Authorization: `Bearer ${aiManagerToken}` },
      });
      assert.strictEqual(missingRes.status, 404);

      const badIdRes = await fetch(`${baseUrl}/api/ai-manager/backups/..%2Fetc%2Fpasswd`, {
        headers: { Authorization: `Bearer ${aiManagerToken}` },
      });
      assert.strictEqual(badIdRes.status, 404);
    });

    test('Enforces 35-backup retention limit automatically', async () => {
      // Seed 36 older synthetic entries into TEST_BACKUPS_FILE then create 1 new manual backup -> trimmed to 35
      const syntheticEntries = [];
      const syntheticRecords = {};
      for (let i = 1; i <= 36; i++) {
        const id = `manual-2026-11-01T0000${String(i).padStart(2, '0')}Z-abc${String(i).padStart(2, '0')}`;
        const createdAt = `2026-11-01T00:00:${String(i).padStart(2, '0')}.000Z`;
        const meta = {
          id,
          dateKey: '2026-11-01',
          createdAt,
          trigger: 'manual',
          createdBy: 'Test',
          sizeBytes: 10,
          counts: {
            leadsTotal: 0,
            leadsPending: 0,
            leadsReposo: 0,
            leadsScheduled: 0,
            leadsDemo: 0,
            leadsOrder: 0,
            accountsTotal: 0,
            accountsByRole: { ai_manager: 0, lider: 0, admin: 0, vendedor: 0, telemarketing: 0 },
            embajadoresTotal: 0,
            eventsTotal: 0,
            qrHistoryTotal: 0,
            giftsTotal: 0,
          },
        };
        syntheticEntries.push(meta);
        syntheticRecords[id] = { meta, payloadGzipB64: '' };
      }
      fs.writeFileSync(
        TEST_BACKUPS_FILE,
        JSON.stringify({ entries: syntheticEntries, records: syntheticRecords }, null, 2),
        'utf8'
      );

      const res = await fetch(`${baseUrl}/api/ai-manager/backups`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${aiManagerToken}` },
      });
      assert.strictEqual(res.status, 201);

      const stored = JSON.parse(fs.readFileSync(TEST_BACKUPS_FILE, 'utf8'));
      assert.strictEqual(stored.entries.length, 35);
      assert.strictEqual(Object.keys(stored.records).length, 35);
      // Oldest two synthetic entries (i=1, i=2) should be pruned
      assert.strictEqual(
        stored.entries.some((e) => e.id === 'manual-2026-11-01T000001Z-abc01'),
        false
      );
      assert.strictEqual(
        stored.entries.some((e) => e.id === 'manual-2026-11-01T000002Z-abc02'),
        false
      );
    });
  });

  describe('4. Exclusive AI Manager Accent Color (aiManagerAccentColor) & Passwordless Settings Save', () => {
    test('Unit validation accepts strict #RRGGBB, rainbow (case-insensitive), null, empty string and rejects invalid formats', () => {
      assert.deepStrictEqual(normalizeAiManagerAccentColor('#2563eb'), { ok: true, value: '#2563EB' });
      assert.deepStrictEqual(normalizeAiManagerAccentColor('  #C81E2B  '), { ok: true, value: '#C81E2B' });
      assert.deepStrictEqual(normalizeAiManagerAccentColor('rainbow'), { ok: true, value: 'rainbow' });
      assert.deepStrictEqual(normalizeAiManagerAccentColor('RAINBOW'), { ok: true, value: 'rainbow' });
      assert.deepStrictEqual(normalizeAiManagerAccentColor('  Rainbow  '), { ok: true, value: 'rainbow' });
      assert.deepStrictEqual(normalizeAiManagerAccentColor(null), { ok: true, value: null });
      assert.deepStrictEqual(normalizeAiManagerAccentColor(''), { ok: true, value: null });
      assert.strictEqual(normalizeAiManagerAccentColor('#FFF').ok, false);
      assert.strictEqual(normalizeAiManagerAccentColor('red').ok, false);
      assert.strictEqual(normalizeAiManagerAccentColor('rainbows').ok, false);
      assert.strictEqual(normalizeAiManagerAccentColor('#GGGGGG').ok, false);
      assert.strictEqual(normalizeAiManagerAccentColor('2563EB').ok, false);
      assert.strictEqual(normalizeAiManagerAccentColor(123456).ok, false);
    });

    test('Validates, persists, resets aiManagerAccentColor and NEVER leaks it to non-ai_manager roles', async () => {
      // Invalid formats -> 400 on both /api/settings/process-controls and /api/ai-manager/process-controls
      for (const endpoint of ['/api/settings/process-controls', '/api/ai-manager/process-controls']) {
        for (const badColor of ['#FFF', 'blue', '#12345Z', 'C8962E', 999]) {
          const badRes = await fetch(`${baseUrl}${endpoint}`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${aiManagerToken}`,
            },
            body: JSON.stringify({ aiManagerAccentColor: badColor }),
          });
          assert.strictEqual(badRes.status, 400, `Expected 400 for ${badColor} on ${endpoint}`);
        }
      }

      // Non-ai_manager cannot update process controls -> 403
      for (const token of [liderToken, adminToken, vendedorToken, telemarketingToken]) {
        const denied = await fetch(`${baseUrl}/api/settings/process-controls`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ aiManagerAccentColor: '#2563EB' }),
        });
        assert.strictEqual(denied.status, 403);
      }

      // Valid save via /api/settings/process-controls
      const saveRes = await fetch(`${baseUrl}/api/settings/process-controls`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${aiManagerToken}`,
        },
        body: JSON.stringify({ aiManagerAccentColor: '#2563eb' }),
      });
      assert.strictEqual(saveRes.status, 200);
      const saved = await saveRes.json();
      assert.strictEqual(saved.ok, true);
      assert.strictEqual(saved.processControls.aiManagerAccentColor, '#2563EB');
      assert.strictEqual(saved.state.settings.processControls.aiManagerAccentColor, '#2563EB');

      // AI Manager receives aiManagerAccentColor in GET /api/state
      const aiStateRes = await fetch(`${baseUrl}/api/state`, {
        headers: { Authorization: `Bearer ${aiManagerToken}` },
      });
      assert.strictEqual(aiStateRes.status, 200);
      const aiState = await aiStateRes.json();
      assert.strictEqual(aiState.settings.processControls.aiManagerAccentColor, '#2563EB');

      // Public + all other roles NEVER receive aiManagerAccentColor
      const publicStateRes = await fetch(`${baseUrl}/api/state`);
      assert.strictEqual(publicStateRes.status, 200);
      const publicState = await publicStateRes.json();
      assert.strictEqual(
        Object.prototype.hasOwnProperty.call(publicState.settings.processControls, 'aiManagerAccentColor'),
        false
      );

      for (const [roleName, token] of [
        ['lider', liderToken],
        ['admin', adminToken],
        ['vendedor', vendedorToken],
        ['telemarketing', telemarketingToken],
      ]) {
        const roleStateRes = await fetch(`${baseUrl}/api/state`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        assert.strictEqual(roleStateRes.status, 200);
        const roleState = await roleStateRes.json();
        assert.strictEqual(
          Object.prototype.hasOwnProperty.call(roleState.settings.processControls, 'aiManagerAccentColor'),
          false,
          `aiManagerAccentColor leaked to ${roleName}`
        );
      }

      // Non-ai_manager (lider) updating general settings via PUT /api/settings preserves aiManagerAccentColor
      const liderSettingsRes = await fetch(`${baseUrl}/api/settings`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${liderToken}`,
        },
        body: JSON.stringify({
          hostTitle: 'QR Caliente Propietario',
          adminPassword: ADMIN_CIPRIAN_PASS,
          processControls: { aiManagerAccentColor: '#000000' },
        }),
      });
      assert.strictEqual(liderSettingsRes.status, 200);
      const liderSettingsBody = await liderSettingsRes.json();
      assert.strictEqual(liderSettingsBody.settings.hostTitle, 'QR Caliente Propietario');
      assert.strictEqual(
        Object.prototype.hasOwnProperty.call(
          liderSettingsBody.settings.processControls,
          'aiManagerAccentColor'
        ),
        false
      );

      // Verify AI Manager's #2563EB is still intact!
      const aiAfterLiderRes = await fetch(`${baseUrl}/api/state`, {
        headers: { Authorization: `Bearer ${aiManagerToken}` },
      });
      const aiAfterLider = await aiAfterLiderRes.json();
      assert.strictEqual(aiAfterLider.settings.processControls.aiManagerAccentColor, '#2563EB');

      // AI Manager saves general settings via BOTH PATCH & PUT /api/settings WITHOUT any password
      const aiPutRes = await fetch(`${baseUrl}/api/settings`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${aiManagerToken}`,
        },
        body: JSON.stringify({
          hostTitle: 'QR Caliente AI',
          brandSubtitle: 'Centro AI Royal Prestige',
          advisorName: 'Juan Orozco',
          defaultTicketAmount: 3200,
        }),
      });
      assert.strictEqual(aiPutRes.status, 200);
      const aiPutBody = await aiPutRes.json();
      assert.strictEqual(aiPutBody.settings.hostTitle, 'QR Caliente AI');
      assert.strictEqual(aiPutBody.settings.defaultTicketAmount, 3200);
      assert.strictEqual(aiPutBody.settings.processControls.aiManagerAccentColor, '#2563EB');

      // Reset to default (null) via empty string and via null
      const resetEmptyRes = await fetch(`${baseUrl}/api/ai-manager/process-controls`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${aiManagerToken}`,
        },
        body: JSON.stringify({ aiManagerAccentColor: '' }),
      });
      assert.strictEqual(resetEmptyRes.status, 200);
      const resetEmptyBody = await resetEmptyRes.json();
      assert.strictEqual(resetEmptyBody.processControls.aiManagerAccentColor, null);

      const setAgainRes = await fetch(`${baseUrl}/api/ai-manager/process-controls`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${aiManagerToken}`,
        },
        body: JSON.stringify({ aiManagerAccentColor: '#7C3AED' }),
      });
      assert.strictEqual(setAgainRes.status, 200);
      assert.strictEqual((await setAgainRes.json()).processControls.aiManagerAccentColor, '#7C3AED');

      const setRainbowRes = await fetch(`${baseUrl}/api/ai-manager/process-controls`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${aiManagerToken}`,
        },
        body: JSON.stringify({ aiManagerAccentColor: 'RAINBOW' }),
      });
      assert.strictEqual(setRainbowRes.status, 200);
      const savedRainbow = await setRainbowRes.json();
      assert.strictEqual(savedRainbow.ok, true);
      assert.strictEqual(savedRainbow.processControls.aiManagerAccentColor, 'rainbow');
      assert.strictEqual(savedRainbow.state.settings.processControls.aiManagerAccentColor, 'rainbow');

      // AI Manager receives 'rainbow' in GET /api/state
      const aiRainbowStateRes = await fetch(`${baseUrl}/api/state`, {
        headers: { Authorization: `Bearer ${aiManagerToken}` },
      });
      assert.strictEqual(aiRainbowStateRes.status, 200);
      const aiRainbowState = await aiRainbowStateRes.json();
      assert.strictEqual(aiRainbowState.settings.processControls.aiManagerAccentColor, 'rainbow');

      // Public + non-ai_manager roles NEVER receive 'rainbow'
      const publicRainbowStateRes = await fetch(`${baseUrl}/api/state`);
      assert.strictEqual(publicRainbowStateRes.status, 200);
      const publicRainbowState = await publicRainbowStateRes.json();
      assert.strictEqual(
        Object.prototype.hasOwnProperty.call(
          publicRainbowState.settings.processControls,
          'aiManagerAccentColor'
        ),
        false
      );

      for (const [roleName, token] of [
        ['lider', liderToken],
        ['admin', adminToken],
        ['vendedor', vendedorToken],
        ['telemarketing', telemarketingToken],
      ]) {
        const roleRainbowRes = await fetch(`${baseUrl}/api/state`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        assert.strictEqual(roleRainbowRes.status, 200);
        const roleRainbowState = await roleRainbowRes.json();
        assert.strictEqual(
          Object.prototype.hasOwnProperty.call(
            roleRainbowState.settings.processControls,
            'aiManagerAccentColor'
          ),
          false,
          `rainbow aiManagerAccentColor leaked to ${roleName}`
        );
      }

      const resetNullRes = await fetch(`${baseUrl}/api/settings/process-controls`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${aiManagerToken}`,
        },
        body: JSON.stringify({ aiManagerAccentColor: null }),
      });
      assert.strictEqual(resetNullRes.status, 200);
      assert.strictEqual((await resetNullRes.json()).processControls.aiManagerAccentColor, null);
    });
  });

  describe('5. Multi-Role Accent Colors (roleAccentColors) & Role-Scoped Projection', () => {
    test('Rejects unknown role keys, invalid color values, non-object payloads (400) and non-ai_manager mutations (403)', async () => {
      for (const endpoint of ['/api/ai-manager/process-controls', '/api/settings/process-controls']) {
        // Unknown role key -> 400
        const badRoleRes = await fetch(`${baseUrl}${endpoint}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${aiManagerToken}`,
          },
          body: JSON.stringify({ roleAccentColors: { superadmin: '#BE185D' } }),
        });
        assert.strictEqual(badRoleRes.status, 400, `Expected 400 for unknown role on ${endpoint}`);

        // Invalid color value -> 400
        for (const badColor of ['#FFF', 'purple', '#12345G', 42]) {
          const badColorRes = await fetch(`${baseUrl}${endpoint}`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${aiManagerToken}`,
            },
            body: JSON.stringify({ roleAccentColors: { lider: badColor } }),
          });
          assert.strictEqual(
            badColorRes.status,
            400,
            `Expected 400 for invalid color ${badColor} on ${endpoint}`
          );
        }

        // Non-object roleAccentColors -> 400
        for (const badPayload of [null, ['#BE185D'], '#BE185D', 123]) {
          const badTypeRes = await fetch(`${baseUrl}${endpoint}`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${aiManagerToken}`,
            },
            body: JSON.stringify({ roleAccentColors: badPayload }),
          });
          assert.strictEqual(badTypeRes.status, 400, `Expected 400 for non-object payload on ${endpoint}`);
        }

        // Non-ai_manager -> 403
        for (const [roleName, token] of [
          ['lider', liderToken],
          ['admin', adminToken],
          ['vendedor', vendedorToken],
          ['telemarketing', telemarketingToken],
        ]) {
          const deniedRes = await fetch(`${baseUrl}${endpoint}`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ roleAccentColors: { [roleName]: '#7C3AED' } }),
          });
          assert.strictEqual(
            deniedRes.status,
            403,
            `Expected 403 for ${roleName} on ${endpoint}`
          );
        }
      }
    });

    test('Persists all 5 roleAccentColors, syncs aiManagerAccentColor, scopes GET /api/state per role, preserves on general settings update, and resets cleanly', async () => {
      const fiveRolePalette = {
        ai_manager: '#be185d',
        lider: '#7c3aed',
        admin: '#dc2626',
        vendedor: '#15803d',
        telemarketing: 'RAINBOW',
      };
      const expectedNormalized = {
        ai_manager: '#BE185D',
        lider: '#7C3AED',
        admin: '#DC2626',
        vendedor: '#15803D',
        telemarketing: 'rainbow',
      };

      const setAllRes = await fetch(`${baseUrl}/api/ai-manager/process-controls`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${aiManagerToken}`,
        },
        body: JSON.stringify({ roleAccentColors: fiveRolePalette }),
      });
      assert.strictEqual(setAllRes.status, 200);
      const setAllBody = await setAllRes.json();
      assert.strictEqual(setAllBody.ok, true);
      assert.deepStrictEqual(setAllBody.processControls.roleAccentColors, expectedNormalized);
      assert.strictEqual(setAllBody.processControls.aiManagerAccentColor, '#BE185D');

      // AI Manager sees all 5 roles + aiManagerAccentColor in GET /api/state
      const aiStateRes = await fetch(`${baseUrl}/api/state`, {
        headers: { Authorization: `Bearer ${aiManagerToken}` },
      });
      assert.strictEqual(aiStateRes.status, 200);
      const aiState = await aiStateRes.json();
      assert.deepStrictEqual(aiState.settings.processControls.roleAccentColors, expectedNormalized);
      assert.strictEqual(aiState.settings.processControls.aiManagerAccentColor, '#BE185D');

      // Public / unauthenticated receives NEITHER aiManagerAccentColor NOR roleAccentColors
      const pubStateRes = await fetch(`${baseUrl}/api/state`);
      assert.strictEqual(pubStateRes.status, 200);
      const pubState = await pubStateRes.json();
      assert.strictEqual(
        Object.prototype.hasOwnProperty.call(pubState.settings.processControls, 'aiManagerAccentColor'),
        false
      );
      assert.strictEqual(
        Object.prototype.hasOwnProperty.call(pubState.settings.processControls, 'roleAccentColors'),
        false
      );

      // Each non-ai_manager role sees ONLY its own role's color and NEVER aiManagerAccentColor or other roles
      for (const [roleName, token, expectedColor] of [
        ['lider', liderToken, '#7C3AED'],
        ['admin', adminToken, '#DC2626'],
        ['vendedor', vendedorToken, '#15803D'],
        ['telemarketing', telemarketingToken, 'rainbow'],
      ]) {
        const roleStateRes = await fetch(`${baseUrl}/api/state`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        assert.strictEqual(roleStateRes.status, 200);
        const roleState = await roleStateRes.json();
        const pc = roleState.settings.processControls;
        assert.strictEqual(
          Object.prototype.hasOwnProperty.call(pc, 'aiManagerAccentColor'),
          false,
          `aiManagerAccentColor leaked to ${roleName}`
        );
        assert.deepStrictEqual(
          pc.roleAccentColors,
          { [roleName]: expectedColor },
          `Expected ${roleName} to receive ONLY its own color`
        );
      }

      // Lider updating general settings via PUT /api/settings preserves roleAccentColors & aiManagerAccentColor untouched
      const liderPutRes = await fetch(`${baseUrl}/api/settings`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${liderToken}`,
        },
        body: JSON.stringify({
          hostTitle: 'QR Caliente Lider Safe',
          adminPassword: ADMIN_CIPRIAN_PASS,
          processControls: {
            roleAccentColors: { lider: '#000000', admin: '#111111' },
            aiManagerAccentColor: '#222222',
          },
        }),
      });
      assert.strictEqual(liderPutRes.status, 200);
      const liderPutBody = await liderPutRes.json();
      assert.deepStrictEqual(liderPutBody.settings.processControls.roleAccentColors, {
        lider: '#7C3AED',
      });
      assert.strictEqual(
        Object.prototype.hasOwnProperty.call(
          liderPutBody.settings.processControls,
          'aiManagerAccentColor'
        ),
        false
      );

      // Verify all 5 remain intact for ai_manager
      const aiAfterLiderPut = await (
        await fetch(`${baseUrl}/api/state`, {
          headers: { Authorization: `Bearer ${aiManagerToken}` },
        })
      ).json();
      assert.deepStrictEqual(
        aiAfterLiderPut.settings.processControls.roleAccentColors,
        expectedNormalized
      );
      assert.strictEqual(aiAfterLiderPut.settings.processControls.aiManagerAccentColor, '#BE185D');

      // Reset a single role (vendedor) to null without affecting other roles
      const resetVendRes = await fetch(`${baseUrl}/api/settings/process-controls`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${aiManagerToken}`,
        },
        body: JSON.stringify({ roleAccentColors: { vendedor: null } }),
      });
      assert.strictEqual(resetVendRes.status, 200);
      const resetVendBody = await resetVendRes.json();
      assert.deepStrictEqual(resetVendBody.processControls.roleAccentColors, {
        ai_manager: '#BE185D',
        lider: '#7C3AED',
        admin: '#DC2626',
        telemarketing: 'rainbow',
      });
      assert.strictEqual(resetVendBody.processControls.aiManagerAccentColor, '#BE185D');

      // Vendedor now receives {} for roleAccentColors
      const vendAfterReset = await (
        await fetch(`${baseUrl}/api/state`, {
          headers: { Authorization: `Bearer ${vendedorToken}` },
        })
      ).json();
      assert.deepStrictEqual(vendAfterReset.settings.processControls.roleAccentColors, {});

      // Legacy aiManagerAccentColor update syncs BOTH aiManagerAccentColor and roleAccentColors.ai_manager
      const legacySyncRes = await fetch(`${baseUrl}/api/ai-manager/process-controls`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${aiManagerToken}`,
        },
        body: JSON.stringify({ aiManagerAccentColor: '#0EA5E9' }),
      });
      assert.strictEqual(legacySyncRes.status, 200);
      const legacySyncBody = await legacySyncRes.json();
      assert.strictEqual(legacySyncBody.processControls.aiManagerAccentColor, '#0EA5E9');
      assert.strictEqual(legacySyncBody.processControls.roleAccentColors.ai_manager, '#0EA5E9');
      assert.strictEqual(legacySyncBody.processControls.roleAccentColors.lider, '#7C3AED');

      // Resetting roleAccentColors.ai_manager to null syncs aiManagerAccentColor to null
      const resetAiRoleRes = await fetch(`${baseUrl}/api/ai-manager/process-controls`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${aiManagerToken}`,
        },
        body: JSON.stringify({ roleAccentColors: { ai_manager: null } }),
      });
      assert.strictEqual(resetAiRoleRes.status, 200);
      const resetAiRoleBody = await resetAiRoleRes.json();
      assert.strictEqual(resetAiRoleBody.processControls.aiManagerAccentColor, null);
      assert.strictEqual(
        Object.prototype.hasOwnProperty.call(
          resetAiRoleBody.processControls.roleAccentColors,
          'ai_manager'
        ),
        false
      );
      assert.strictEqual(resetAiRoleBody.processControls.roleAccentColors.lider, '#7C3AED');
    });
  });
});
