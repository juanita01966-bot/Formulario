import test, { describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const TEST_STORE_FILE = path.join(
  os.tmpdir(),
  `royal-lider-rank-store-${process.pid}-${Date.now()}.json`
);
const TEST_AUTH_FILE = path.join(
  os.tmpdir(),
  `royal-lider-rank-auth-${process.pid}-${Date.now()}.json`
);
process.env.NODE_ENV = 'test';
process.env.TEST_STORE_PATH = TEST_STORE_FILE;
process.env.TEST_AUTH_PATH = TEST_AUTH_FILE;

const AI_MGR_PASS = 'PoloNorte121966@';
const AI_SECURITY_ANSWERS = {
  'sq-test-1': 'resp-uno',
  'sq-test-2': '2099',
  'sq-test-3': 'clave-tres',
  'sq-test-4': 'codigo-cuatro',
  'sq-test-5': 'gusto-cinco',
};

const CIPRIAN_PASS = 'AdminMaster2026@';
const CIPRIAN_PIN = '1966';
const KEVIN_PASS = 'KevinKaren2026!';
const KEVIN_PIN = '4321';
const DIST_PASS = 'Distribuidor2026!';
const DIST_PIN = '7788';

function makeScrypt(secret) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(secret, salt, 64).toString('hex');
  return { salt, hash };
}

// Pre-seed a LEGACY auth.json BEFORE importing server/index.js so we test real
// zero-data-loss auto-promotion ONLY for AdminCiprian and KevinyKaren while keeping
// other 'admin' accounts (DistribuidorOtro) strictly as 'admin'.
const kevinPwd = makeScrypt(KEVIN_PASS);
const kevinPin = makeScrypt(KEVIN_PIN);
const distPwd = makeScrypt(DIST_PASS);
const distPin = makeScrypt(DIST_PIN);

const LEGACY_CIPRIAN_AVATAR = 'https://example.com/avatars/ciprian-legacy.png';
const LEGACY_KEVIN_AVATAR = 'https://example.com/avatars/kevin-legacy.png';
const LEGACY_DIST_AVATAR = 'https://example.com/avatars/dist-legacy.png';

fs.writeFileSync(
  TEST_AUTH_FILE,
  JSON.stringify(
    {
      username: 'AdminCiprian',
      role: 'admin',
      passwordSalt: '706828bc554ed47d2bfdea5e1d9bed47',
      passwordHash:
        '28d55fb76c9a7bbb365c8d0f6d46e71da9e624e6ed256c5ed154d6364cfe435a9bf1456d2c8f02ece77d24ccd5ea7a33bff6d234deb71f2cddbf1b5b27b9177d',
      pinSalt: '999139caf854017c17a2375e1dd4a773',
      pinHash:
        '637ec0698dd4b843d8ae6dd8513f95fe8a8f8e15fb013f1e4b6ec89827182a162b7b5ac924a9d0bd872856ce6e2c587336a80dffe866215d0b63fc1be3982e21',
      tokenSecret: '930f2c9f007c19dababc724db5cf85b2f711681ab22dadb364aa0884e05ad15a',
      updatedAt: '2026-11-27T00:00:00.000Z',
      users: [
        {
          id: 'default',
          username: 'AdminCiprian',
          displayName: 'Administrador Ciprian',
          role: 'admin',
          tag: 'ADMIN-CIPRIAN',
          avatarUrl: LEGACY_CIPRIAN_AVATAR,
          active: true,
          passwordSalt: '706828bc554ed47d2bfdea5e1d9bed47',
          passwordHash:
            '28d55fb76c9a7bbb365c8d0f6d46e71da9e624e6ed256c5ed154d6364cfe435a9bf1456d2c8f02ece77d24ccd5ea7a33bff6d234deb71f2cddbf1b5b27b9177d',
          pinSalt: '999139caf854017c17a2375e1dd4a773',
          pinHash:
            '637ec0698dd4b843d8ae6dd8513f95fe8a8f8e15fb013f1e4b6ec89827182a162b7b5ac924a9d0bd872856ce6e2c587336a80dffe866215d0b63fc1be3982e21',
          tokenVersion: 1,
          createdAt: '2026-11-17T00:30:00.000Z',
          updatedAt: '2026-11-24T00:00:00.000Z',
        },
        {
          id: 'adm-kevin-legacy',
          username: 'KevinyKaren',
          displayName: 'Kevin y Karen',
          role: 'admin',
          tag: 'KEVIN-KAREN',
          avatarUrl: LEGACY_KEVIN_AVATAR,
          active: true,
          passwordSalt: kevinPwd.salt,
          passwordHash: kevinPwd.hash,
          pinSalt: kevinPin.salt,
          pinHash: kevinPin.hash,
          tokenVersion: 1,
          createdAt: '2026-11-18T00:30:00.000Z',
          updatedAt: '2026-11-24T00:00:00.000Z',
        },
        {
          id: 'adm-dist-legacy',
          username: 'DistribuidorOtro',
          displayName: 'Distribuidor Regular',
          role: 'admin',
          tag: 'DIST-OTRO',
          avatarUrl: LEGACY_DIST_AVATAR,
          active: true,
          passwordSalt: distPwd.salt,
          passwordHash: distPwd.hash,
          pinSalt: distPin.salt,
          pinHash: distPin.hash,
          tokenVersion: 1,
          createdAt: '2026-11-19T00:30:00.000Z',
          updatedAt: '2026-11-24T00:00:00.000Z',
        },
        {
          id: 'telemarketing',
          username: 'Telemarketing',
          displayName: 'Telemarketing',
          role: 'telemarketing',
          tag: 'TELEMARKETING',
          leaderAccountId: 'default',
          active: true,
          passwordSalt: '8c3924f3c05f778a4b6cfbe5f4885c3b',
          passwordHash:
            '4ccbf1f81acb767eece6110bcd5e8cfff064eb49d18617cd8414b6cda654e0823add072cbf632d82a32abadd37e0dc705ab02e2c17b2ccc05b317e00595eb73c',
          pinSalt: null,
          pinHash: null,
          tokenVersion: 1,
          createdAt: '2026-11-17T00:30:00.000Z',
          updatedAt: '2026-11-24T00:00:00.000Z',
        },
      ],
    },
    null,
    2
  ),
  'utf8'
);

const {
  default: app,
  resetFraudTrackers,
  isElevatedAdminRole,
  isLiderOrAbove,
  isPureLiderRole,
  getRoleDisplayLabelEs,
  normalizeAccountRecord,
  resolveDefaultLegacyLeaderId,
  sanitizeProcessControls,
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

async function loginPin2FA(baseUrl, username, password, pin) {
  const step1 = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  assert.strictEqual(step1.status, 200, `Expected 200 on login step1 for ${username}`);
  const d1 = await step1.json();
  assert.strictEqual(d1.requiresPin, true);

  const step2 = await fetch(`${baseUrl}/api/auth/verify-pin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ preAuthToken: d1.preAuthToken, pin }),
  });
  assert.strictEqual(step2.status, 200, `Expected 200 on verify-pin for ${username}`);
  return { step1: d1, step2: await step2.json() };
}

async function loginDirect1FA(baseUrl, username, password) {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  assert.strictEqual(res.status, 200, `Expected 200 on direct login for ${username}`);
  return res.json();
}

describe('Propietario Rank, Prospect Reassignment & Leader Creation Authorization Suite', () => {
  let server;
  let baseUrl;
  let aiToken;
  let ciprianToken;
  let kevinToken;
  let distToken;
  let teleToken;
  let vendC1;
  let vendC1Token;
  let vendC2;
  let vendK1;
  let vendD1;
  let embC1;
  let embK1;

  before(async () => {
    resetFraudTrackers();
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });

    const aiLogin = await loginAiManager2FA(baseUrl);
    aiToken = aiLogin.sessionToken;

    const cipLogin = await loginPin2FA(baseUrl, 'AdminCiprian', CIPRIAN_PASS, CIPRIAN_PIN);
    ciprianToken = cipLogin.step2.sessionToken;

    const kevLogin = await loginPin2FA(baseUrl, 'KevinyKaren', KEVIN_PASS, KEVIN_PIN);
    kevinToken = kevLogin.step2.sessionToken;

    const distLogin = await loginPin2FA(baseUrl, 'DistribuidorOtro', DIST_PASS, DIST_PIN);
    distToken = distLogin.step2.sessionToken;

    const teleLogin = await loginDirect1FA(baseUrl, 'Telemarketing', 'UsuCa2026@');
    teleToken = teleLogin.sessionToken;

    // Create vendedores under AdminCiprian (C1, C2), KevinyKaren (K1), and DistribuidorOtro (D1)
    const aiHeaders = {
      Authorization: `Bearer ${aiToken}`,
      'Content-Type': 'application/json',
    };

    const makeVendedor = async (username, displayName, tag, leaderAccountId) => {
      const res = await fetch(`${baseUrl}/api/accounts`, {
        method: 'POST',
        headers: aiHeaders,
        body: JSON.stringify({
          username,
          displayName,
          role: 'vendedor',
          tag,
          leaderAccountId,
          password: 'VendPassword2026!',
          confirmPassword: 'VendPassword2026!',
        }),
      });
      assert.strictEqual(res.status, 201, `Failed creating ${username}`);
      return (await res.json()).account;
    };

    vendC1 = await makeVendedor('vend_c1', 'Vendedor Ciprian 1', 'VEND-C1', 'default');
    vendC2 = await makeVendedor('vend_c2', 'Vendedor Ciprian 2', 'VEND-C2', 'default');
    vendK1 = await makeVendedor('vend_k1', 'Vendedor Kevin 1', 'VEND-K1', 'adm-kevin-legacy');
    vendD1 = await makeVendedor('vend_d1', 'Vendedor Dist 1', 'VEND-D1', 'adm-dist-legacy');

    vendC1Token = (await loginDirect1FA(baseUrl, 'vend_c1', 'VendPassword2026!')).sessionToken;

    // Create Embajador C1 (under vendC1) and Embajador K1 (under vendK1)
    const embC1Res = await fetch(`${baseUrl}/api/embajadores`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${ciprianToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: 'Embajador Ciprian Uno',
        code: 'EMB-C1',
        ownerVendedorAccountId: vendC1.id,
      }),
    });
    assert.strictEqual(embC1Res.status, 201);
    embC1 = (await embC1Res.json()).referrer;

    const embK1Res = await fetch(`${baseUrl}/api/embajadores`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${kevinToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: 'Embajador Kevin Uno',
        code: 'EMB-K1',
        ownerVendedorAccountId: vendK1.id,
      }),
    });
    assert.strictEqual(embK1Res.status, 201);
    embK1 = (await embK1Res.json()).referrer;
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

  describe('1. Zero-Data-Loss Auto-Promotion & Role Helpers', () => {
    test('Role helpers and Spanish labels reflect the new lider rank hierarchy', () => {
      assert.strictEqual(isElevatedAdminRole('ai_manager'), true);
      assert.strictEqual(isElevatedAdminRole('lider'), true);
      assert.strictEqual(isElevatedAdminRole('admin'), true);
      assert.strictEqual(isElevatedAdminRole('vendedor'), false);
      assert.strictEqual(isElevatedAdminRole('telemarketing'), false);

      assert.strictEqual(isLiderOrAbove('ai_manager'), true);
      assert.strictEqual(isLiderOrAbove('lider'), true);
      assert.strictEqual(isLiderOrAbove('admin'), false);

      assert.strictEqual(isPureLiderRole('lider'), true);
      assert.strictEqual(isPureLiderRole('admin'), false);
      assert.strictEqual(isPureLiderRole('ai_manager'), false);

      assert.strictEqual(getRoleDisplayLabelEs('lider'), 'Propietario');
      assert.strictEqual(getRoleDisplayLabelEs('admin'), 'Distribuidor');
      assert.strictEqual(getRoleDisplayLabelEs('ai_manager'), 'AI Manager');

      const pc = sanitizeProcessControls({ authorizedLeaderCreatorIds: [' default ', 'default', '', 42, 'adm-2'] });
      assert.deepStrictEqual(pc.authorizedLeaderCreatorIds, ['default', 'adm-2']);
    });

    test('ONLY AdminCiprian and KevinyKaren are auto-promoted to lider while other admin accounts remain admin with ZERO data loss', async () => {
      // Unit check on normalizeAccountRecord
      const normCiprian = normalizeAccountRecord({ id: 'default', username: 'AdminCiprian', role: 'admin', tag: 'ADMIN-CIPRIAN' });
      const normKevin = normalizeAccountRecord({ id: 'adm-k', username: 'KevinyKaren', role: 'admin', tag: 'KEVIN-KAREN' });
      const normOther = normalizeAccountRecord({ id: 'adm-o', username: 'DistribuidorOtro', role: 'admin', tag: 'DIST-OTRO' });
      assert.strictEqual(normCiprian.role, 'lider');
      assert.strictEqual(normKevin.role, 'lider');
      assert.strictEqual(normOther.role, 'admin');

      // Legacy default leader remains KevinyKaren even after promotion to lider
      assert.strictEqual(
        resolveDefaultLegacyLeaderId([normCiprian, normKevin, normOther]),
        'adm-k'
      );

      // Live API verification against pre-seeded legacy auth.json
      const accRes = await fetch(`${baseUrl}/api/accounts`, {
        headers: { Authorization: `Bearer ${aiToken}` },
      });
      assert.strictEqual(accRes.status, 200);
      const { accounts } = await accRes.json();

      const ciprian = accounts.find((a) => a.username === 'AdminCiprian');
      const kevin = accounts.find((a) => a.username === 'KevinyKaren');
      const otherDist = accounts.find((a) => a.username === 'DistribuidorOtro');

      assert.ok(ciprian && kevin && otherDist);
      assert.strictEqual(ciprian.id, 'default');
      assert.strictEqual(ciprian.role, 'lider');
      assert.strictEqual(ciprian.avatarUrl, LEGACY_CIPRIAN_AVATAR);
      assert.strictEqual(ciprian.tag, 'ADMIN-CIPRIAN');
      assert.strictEqual(ciprian.hasPin, true);
      assert.strictEqual(ciprian.canCreateLeaders, false);

      assert.strictEqual(kevin.id, 'adm-kevin-legacy');
      assert.strictEqual(kevin.role, 'lider');
      assert.strictEqual(kevin.avatarUrl, LEGACY_KEVIN_AVATAR);
      assert.strictEqual(kevin.tag, 'KEVIN-KAREN');
      assert.strictEqual(kevin.hasPin, true);
      assert.strictEqual(kevin.canCreateLeaders, false);

      assert.strictEqual(otherDist.id, 'adm-dist-legacy');
      assert.strictEqual(otherDist.role, 'admin');
      assert.strictEqual(otherDist.avatarUrl, LEGACY_DIST_AVATAR);
      assert.strictEqual(otherDist.tag, 'DIST-OTRO');
      assert.strictEqual(otherDist.hasPin, true);
      assert.strictEqual(otherDist.canCreateLeaders, false);

      // Session endpoints confirm live role & canCreateLeaders
      for (const ep of ['/api/auth/session', '/api/auth/me']) {
        const sRes = await fetch(`${baseUrl}${ep}`, {
          headers: { Authorization: `Bearer ${ciprianToken}` },
        });
        assert.strictEqual(sRes.status, 200);
        const sBody = await sRes.json();
        assert.strictEqual(sBody.role, 'lider');
        assert.strictEqual(sBody.canCreateLeaders, false);
      }

      // SQL migration & schema verification (zero-data-loss & idempotent)
      const migrationSql = fs.readFileSync(
        path.resolve('supabase/migrations/2026_12_lider_rank.sql'),
        'utf8'
      );
      assert.match(migrationSql, /lower\(trim\(username\)\)\s+in\s+\('adminciprian',\s*'kevinykaren'\)/i);
      assert.match(migrationSql, /in\s+\('admin',\s*'lider'\)/i);
      assert.match(migrationSql, /authorizedLeaderCreatorIds/);
    });
  });

  describe('2. Prospect Reassignment & Migration (POST /api/leads/:id/reassign)', () => {
    let ciprianLeadId;
    let kevinLeadId;

    before(async () => {
      // Create a rich lead under AdminCiprian -> vendC1
      const cLeadRes = await fetch(`${baseUrl}/api/leads`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${ciprianToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: 'Prospecto Reasignable Ciprian',
          phone: '555-801-1001',
          address: 'Miami, FL',
          acceptedTerms: true,
          referralCode: vendC1.tag,
          notes: 'Nota intacta importante',
          qualification: {
            married: true,
            householdRole: 'ambos',
            ownsHome: true,
            cookingFrequency: 'diario',
          },
        }),
      });
      assert.strictEqual(cLeadRes.status, 201);
      ciprianLeadId = (await cLeadRes.json()).lead.id;

      // Advance lead to cita + appointment to ensure reassignment preserves all fields
      const patchRes = await fetch(`${baseUrl}/api/leads/${ciprianLeadId}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${ciprianToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          callOutcome: 'scheduled',
          appointmentDate: '2026-12-28',
          appointmentSlot: 'tarde',
          category: 'cita',
          notes: 'Nota intacta importante',
        }),
      });
      assert.strictEqual(patchRes.status, 200);

      // Create a lead under KevinyKaren -> vendK1
      const kLeadRes = await fetch(`${baseUrl}/api/leads`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${kevinToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: 'Prospecto Ajeno Kevin',
          phone: '555-801-2002',
          address: 'Orlando, FL',
          acceptedTerms: true,
          referralCode: vendK1.tag,
        }),
      });
      assert.strictEqual(kLeadRes.status, 201);
      kevinLeadId = (await kLeadRes.json()).lead.id;
    });

    test('Distribuidor (admin), Vendedor, and Telemarketing ALWAYS get 403', async () => {
      for (const [label, tok] of [
        ['Distribuidor (admin)', distToken],
        ['Vendedor', vendC1Token],
        ['Telemarketing', teleToken],
      ]) {
        const res = await fetch(`${baseUrl}/api/leads/${ciprianLeadId}/reassign`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${tok}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            ownerVendedorAccountId: vendC2.id,
            adminPassword: DIST_PASS,
          }),
        });
        assert.strictEqual(res.status, 403, `Expected 403 for ${label}`);
      }
    });

    test('Propietario enforces password (own OR AI Manager) and strict org isolation on reassignment', async () => {
      const cipHeaders = {
        Authorization: `Bearer ${ciprianToken}`,
        'Content-Type': 'application/json',
      };

      // Missing password -> 401
      const noPwd = await fetch(`${baseUrl}/api/leads/${ciprianLeadId}/reassign`, {
        method: 'POST',
        headers: cipHeaders,
        body: JSON.stringify({ ownerVendedorAccountId: vendC2.id }),
      });
      assert.strictEqual(noPwd.status, 401);

      // Wrong password (or another Propietario's password) -> 403
      const wrongPwd = await fetch(`${baseUrl}/api/leads/${ciprianLeadId}/reassign`, {
        method: 'POST',
        headers: cipHeaders,
        body: JSON.stringify({
          ownerVendedorAccountId: vendC2.id,
          adminPassword: KEVIN_PASS,
        }),
      });
      assert.strictEqual(wrongPwd.status, 403);

      // Foreign-team lead (belongs to KevinyKaren) -> 403 even with valid password
      const foreignLead = await fetch(`${baseUrl}/api/leads/${kevinLeadId}/reassign`, {
        method: 'POST',
        headers: cipHeaders,
        body: JSON.stringify({
          ownerVendedorAccountId: vendC1.id,
          adminPassword: CIPRIAN_PASS,
        }),
      });
      assert.strictEqual(foreignLead.status, 403);

      // Own lead targeting foreign leaderAccountId -> 403
      const foreignLeader = await fetch(`${baseUrl}/api/leads/${ciprianLeadId}/reassign`, {
        method: 'POST',
        headers: cipHeaders,
        body: JSON.stringify({
          leaderAccountId: 'adm-kevin-legacy',
          adminPassword: CIPRIAN_PASS,
        }),
      });
      assert.strictEqual(foreignLeader.status, 403);

      // Own lead targeting foreign vendedor -> 403
      const foreignVend = await fetch(`${baseUrl}/api/leads/${ciprianLeadId}/reassign`, {
        method: 'POST',
        headers: cipHeaders,
        body: JSON.stringify({
          ownerVendedorAccountId: vendK1.id,
          adminPassword: CIPRIAN_PASS,
        }),
      });
      assert.strictEqual(foreignVend.status, 403);

      // Own lead targeting foreign embajador -> 403
      const foreignEmb = await fetch(`${baseUrl}/api/leads/${ciprianLeadId}/reassign`, {
        method: 'POST',
        headers: cipHeaders,
        body: JSON.stringify({
          referrerId: embK1.id,
          adminPassword: CIPRIAN_PASS,
        }),
      });
      assert.strictEqual(foreignEmb.status, 403);

      // 1) Reassign own lead to vendC2 using OWN Propietario password -> 200
      const okOwnPwd = await fetch(`${baseUrl}/api/leads/${ciprianLeadId}/reassign`, {
        method: 'POST',
        headers: cipHeaders,
        body: JSON.stringify({
          ownerVendedorAccountId: vendC2.id,
          adminPassword: CIPRIAN_PASS,
        }),
      });
      assert.strictEqual(okOwnPwd.status, 200);
      const body1 = await okOwnPwd.json();
      assert.strictEqual(body1.ok, true);
      assert.strictEqual(body1.lead.leaderAccountId, 'default');
      assert.strictEqual(body1.lead.ownerVendedorAccountId, vendC2.id);
      assert.strictEqual(body1.lead.referralCode, vendC2.tag);
      assert.strictEqual(body1.lead.referrerName, vendC2.displayName);
      // Preserves all other fields intact!
      assert.strictEqual(body1.lead.notes, 'Nota intacta importante');
      assert.strictEqual(body1.lead.appointmentDate, '2026-12-28');
      assert.strictEqual(body1.lead.category, 'cita');
      assert.strictEqual(body1.state.role, 'lider');

      // 2) Reassign own lead to Embajador C1 using AI Manager password -> 200
      const okAiPwd = await fetch(`${baseUrl}/api/leads/${ciprianLeadId}/reassign`, {
        method: 'POST',
        headers: cipHeaders,
        body: JSON.stringify({
          referrerId: embC1.id,
          adminPassword: AI_MGR_PASS,
        }),
      });
      assert.strictEqual(okAiPwd.status, 200);
      const body2 = await okAiPwd.json();
      assert.strictEqual(body2.lead.referrerId, embC1.id);
      assert.strictEqual(body2.lead.referralCode, embC1.code);
      assert.strictEqual(body2.lead.referrerName, embC1.name);
      assert.strictEqual(body2.lead.ownerVendedorAccountId, vendC1.id);
      assert.strictEqual(body2.lead.leaderAccountId, 'default');

      // 3) Reassign own lead to Directo (null vendedor & null embajador) -> 200
      const okDirecto = await fetch(`${baseUrl}/api/leads/${ciprianLeadId}/reassign`, {
        method: 'POST',
        headers: cipHeaders,
        body: JSON.stringify({
          ownerVendedorAccountId: null,
          referrerId: null,
          adminPassword: CIPRIAN_PASS,
        }),
      });
      assert.strictEqual(okDirecto.status, 200);
      const body3 = await okDirecto.json();
      assert.strictEqual(body3.lead.leaderAccountId, 'default');
      assert.strictEqual(body3.lead.ownerVendedorAccountId, null);
      assert.strictEqual(body3.lead.referrerId, null);
      assert.strictEqual(body3.lead.referralCode, null);
      assert.strictEqual(body3.lead.referrerName, null);
      assert.ok(
        body3.state.activityLogs.some((e) => e.action === 'lead_reassigned' && e.targetId === ciprianLeadId),
        'Expected lead_reassigned activity log entry'
      );
    });

    test('AI Manager migrates prospect across Propietario A -> Propietario B -> Distribuidor C with NO password', async () => {
      const aiHeaders = {
        Authorization: `Bearer ${aiToken}`,
        'Content-Type': 'application/json',
      };

      // Migrate ciprianLeadId from AdminCiprian -> KevinyKaren + vendK1 (NO password!)
      const toKevin = await fetch(`${baseUrl}/api/leads/${ciprianLeadId}/reassign`, {
        method: 'POST',
        headers: aiHeaders,
        body: JSON.stringify({
          leaderAccountId: 'adm-kevin-legacy',
          ownerVendedorAccountId: vendK1.id,
          referrerId: null,
        }),
      });
      assert.strictEqual(toKevin.status, 200);
      const b1 = await toKevin.json();
      assert.strictEqual(b1.lead.leaderAccountId, 'adm-kevin-legacy');
      assert.strictEqual(b1.lead.ownerVendedorAccountId, vendK1.id);
      assert.strictEqual(b1.lead.referralCode, vendK1.tag);

      // Migrate ciprianLeadId from KevinyKaren -> DistribuidorOtro + vendD1 (NO password!)
      const toDist = await fetch(`${baseUrl}/api/leads/${ciprianLeadId}/reassign`, {
        method: 'POST',
        headers: aiHeaders,
        body: JSON.stringify({
          leaderAccountId: 'adm-dist-legacy',
          ownerVendedorAccountId: vendD1.id,
          referrerId: null,
        }),
      });
      assert.strictEqual(toDist.status, 200);
      const b2 = await toDist.json();
      assert.strictEqual(b2.lead.leaderAccountId, 'adm-dist-legacy');
      assert.strictEqual(b2.lead.ownerVendedorAccountId, vendD1.id);
      assert.strictEqual(b2.lead.referralCode, vendD1.tag);
      assert.strictEqual(b2.lead.notes, 'Nota intacta importante');

      // Verify org isolation reflects migration immediately
      const [distState, kevState] = await Promise.all([
        fetch(`${baseUrl}/api/state`, { headers: { Authorization: `Bearer ${distToken}` } }).then((r) => r.json()),
        fetch(`${baseUrl}/api/state`, { headers: { Authorization: `Bearer ${kevinToken}` } }).then((r) => r.json()),
      ]);
      assert.ok(distState.leads.some((l) => l.id === ciprianLeadId));
      assert.strictEqual(kevState.leads.some((l) => l.id === ciprianLeadId), false);
    });
  });

  describe('3. AI Manager Authorization to Create Propietario Accounts', () => {
    test('PATCH /api/ai-manager/accounts/:id/leader-creation-auth enforces AI Manager-only RBAC and role=lider target', async () => {
      for (const [label, tok] of [
        ['Propietario', ciprianToken],
        ['Distribuidor (admin)', distToken],
        ['Vendedor', vendC1Token],
        ['Telemarketing', teleToken],
      ]) {
        const res = await fetch(`${baseUrl}/api/ai-manager/accounts/default/leader-creation-auth`, {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${tok}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ authorized: true }),
        });
        assert.strictEqual(res.status, 403, `Expected 403 for ${label}`);
      }

      // Target must be role === 'lider' (Distribuidor / Vendedor -> 400)
      const badTarget = await fetch(
        `${baseUrl}/api/ai-manager/accounts/adm-dist-legacy/leader-creation-auth`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${aiToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ authorized: true }),
        }
      );
      assert.strictEqual(badTarget.status, 400);
    });

    test('Unauthorized Propietario gets 403; Authorized Propietario requires own or AI Manager password -> 201; AI Manager creates Propietario with NO password', async () => {
      const cipHeaders = {
        Authorization: `Bearer ${ciprianToken}`,
        'Content-Type': 'application/json',
      };
      const aiHeaders = {
        Authorization: `Bearer ${aiToken}`,
        'Content-Type': 'application/json',
      };

      // 1) Unauthorized Propietario trying to create a Distribuidor -> 403
      const unauthAttempt = await fetch(`${baseUrl}/api/accounts`, {
        method: 'POST',
        headers: cipHeaders,
        body: JSON.stringify({
          adminPassword: CIPRIAN_PASS,
          username: 'DistBloqueado',
          displayName: 'Distribuidor Bloqueado',
          role: 'admin',
          tag: 'DST-BLK',
          password: 'LiderPassword2026!',
          confirmPassword: 'LiderPassword2026!',
          pin: '5566',
        }),
      });
      assert.strictEqual(unauthAttempt.status, 403);

      // Distribuidor (admin) trying to create a Propietario or Distribuidor -> 403
      const distAttempt = await fetch(`${baseUrl}/api/accounts`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${distToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          adminPassword: DIST_PASS,
          username: 'LiderDesdeDist',
          displayName: 'Propietario Desde Dist',
          role: 'lider',
          tag: 'LDR-DIST',
          password: 'LiderPassword2026!',
          confirmPassword: 'LiderPassword2026!',
          pin: '5566',
        }),
      });
      assert.strictEqual(distAttempt.status, 403);

      // 2) AI Manager authorizes AdminCiprian to create Distribuidores -> 200
      const grantRes = await fetch(
        `${baseUrl}/api/ai-manager/accounts/default/leader-creation-auth`,
        {
          method: 'PATCH',
          headers: aiHeaders,
          body: JSON.stringify({ authorized: true }),
        }
      );
      assert.strictEqual(grantRes.status, 200);
      const grantBody = await grantRes.json();
      assert.strictEqual(grantBody.ok, true);
      assert.strictEqual(grantBody.account.canCreateLeaders, true);
      assert.ok(grantBody.authorizedLeaderCreatorIds.includes('default'));
      assert.ok(
        grantBody.state.activityLogs.some((e) => e.action === 'leader_creation_auth_updated')
      );

      // Verify live session, /api/auth/me, /api/accounts, and /api/state all report canCreateLeaders: true
      for (const ep of ['/api/auth/session', '/api/auth/me']) {
        const s = await (
          await fetch(`${baseUrl}${ep}`, { headers: { Authorization: `Bearer ${ciprianToken}` } })
        ).json();
        assert.strictEqual(s.canCreateLeaders, true);
      }
      const cipState = await (
        await fetch(`${baseUrl}/api/state`, { headers: { Authorization: `Bearer ${ciprianToken}` } })
      ).json();
      assert.strictEqual(
        cipState.accounts.find((a) => a.id === 'default')?.canCreateLeaders,
        true
      );

      // 2b) Even when authorized, Propietario CANNOT create another Propietario (AI Manager exclusive) -> 403!
      const propCannotCreateProp = await fetch(`${baseUrl}/api/accounts`, {
        method: 'POST',
        headers: cipHeaders,
        body: JSON.stringify({
          adminPassword: CIPRIAN_PASS,
          username: 'PropietarioProhibido',
          displayName: 'Propietario Prohibido',
          role: 'lider',
          tag: 'LDR-NOPE',
          password: 'LiderPassword2026!',
          confirmPassword: 'LiderPassword2026!',
          pin: '5566',
        }),
      });
      assert.strictEqual(propCannotCreateProp.status, 403);

      // 3) Authorized Propietario creating Distribuidor WITHOUT password -> 401
      const missingPwd = await fetch(`${baseUrl}/api/accounts`, {
        method: 'POST',
        headers: cipHeaders,
        body: JSON.stringify({
          username: 'DistSinPass',
          displayName: 'Distribuidor Sin Pass',
          role: 'admin',
          tag: 'DST-NOPWD',
          password: 'LiderPassword2026!',
          confirmPassword: 'LiderPassword2026!',
          pin: '5566',
        }),
      });
      assert.strictEqual(missingPwd.status, 401);

      // 4) Authorized Propietario creating Distribuidor WITH wrong/other-propietario password -> 403
      const wrongPwd = await fetch(`${baseUrl}/api/accounts`, {
        method: 'POST',
        headers: cipHeaders,
        body: JSON.stringify({
          adminPassword: KEVIN_PASS,
          username: 'DistWrongPass',
          displayName: 'Distribuidor Wrong Pass',
          role: 'admin',
          tag: 'DST-WPWD',
          password: 'LiderPassword2026!',
          confirmPassword: 'LiderPassword2026!',
          pin: '5566',
        }),
      });
      assert.strictEqual(wrongPwd.status, 403);

      // 5) Authorized Propietario creating Distribuidor WITH own password -> 201 (linked under AdminCiprian!)
      const okOwn = await fetch(`${baseUrl}/api/accounts`, {
        method: 'POST',
        headers: cipHeaders,
        body: JSON.stringify({
          adminPassword: CIPRIAN_PASS,
          username: 'NuevoDistUno',
          displayName: 'Nuevo Distribuidor Uno',
          role: 'admin',
          tag: 'DST-UNO',
          password: 'NuevoLiderPass1!',
          confirmPassword: 'NuevoLiderPass1!',
          pin: '2580',
        }),
      });
      assert.strictEqual(okOwn.status, 201);
      const okOwnBody = await okOwn.json();
      assert.strictEqual(okOwnBody.account.role, 'admin');
      assert.strictEqual(okOwnBody.account.leaderAccountId, 'default');
      assert.strictEqual(okOwnBody.account.canCreateLeaders, false);

      // Newly created Distribuidor logs in with 2FA PIN cleanly as 'admin'
      const newDistLogin = await loginPin2FA(baseUrl, 'NuevoDistUno', 'NuevoLiderPass1!', '2580');
      assert.strictEqual(newDistLogin.step2.role, 'admin');
      assert.strictEqual(newDistLogin.step2.canCreateLeaders, false);

      // 6) Authorized Propietario creating Distribuidor WITH AI Manager password via /api/auth/accounts alias -> 201
      const okAi = await fetch(`${baseUrl}/api/auth/accounts`, {
        method: 'POST',
        headers: cipHeaders,
        body: JSON.stringify({
          adminPassword: AI_MGR_PASS,
          username: 'NuevoDistDos',
          displayName: 'Nuevo Distribuidor Dos',
          role: 'admin',
          tag: 'DST-DOS',
          password: 'NuevoLiderPass2!',
          confirmPassword: 'NuevoLiderPass2!',
          pin: '3690',
        }),
      });
      assert.strictEqual(okAi.status, 201);
      const okAiBody = await okAi.json();
      assert.strictEqual(okAiBody.account.role, 'admin');
      assert.strictEqual(okAiBody.account.leaderAccountId, 'default');

      // 7) AI Manager revokes authorization -> 200; Propietario is blocked again -> 403
      const revokeRes = await fetch(
        `${baseUrl}/api/ai-manager/accounts/default/leader-creation-auth`,
        {
          method: 'PATCH',
          headers: aiHeaders,
          body: JSON.stringify({ authorized: false }),
        }
      );
      assert.strictEqual(revokeRes.status, 200);
      assert.strictEqual((await revokeRes.json()).account.canCreateLeaders, false);

      const blockedAgain = await fetch(`${baseUrl}/api/accounts`, {
        method: 'POST',
        headers: cipHeaders,
        body: JSON.stringify({
          adminPassword: CIPRIAN_PASS,
          username: 'DistPostRevoke',
          displayName: 'Distribuidor Post Revoke',
          role: 'admin',
          tag: 'DST-REV',
          password: 'LiderPassword2026!',
          confirmPassword: 'LiderPassword2026!',
          pin: '5566',
        }),
      });
      assert.strictEqual(blockedAgain.status, 403);

      // 8) ONLY AI Manager creates a Propietario directly with NO password -> 201
      const aiCreateLider = await fetch(`${baseUrl}/api/accounts`, {
        method: 'POST',
        headers: aiHeaders,
        body: JSON.stringify({
          username: 'LiderPorAiMgr',
          displayName: 'Propietario Creado Por AI',
          role: 'lider',
          tag: 'LDR-AIMGR',
          password: 'LiderAiPass2026!',
          confirmPassword: 'LiderAiPass2026!',
          pin: '1470',
        }),
      });
      assert.strictEqual(aiCreateLider.status, 201);
      const aiCreatedBody = await aiCreateLider.json();
      assert.strictEqual(aiCreatedBody.account.role, 'lider');
      assert.strictEqual(aiCreatedBody.account.canCreateLeaders, false);
    });
  });

  describe('4. AI Manager Promote Distribuidor -> Propietario (PATCH /api/ai-manager/accounts/:id/role)', () => {
    test('Enforces AI Manager-only RBAC, promotes Distribuidor -> Propietario with zero data loss, and unlocks Propietario capabilities', async () => {
      const aiHeaders = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${aiToken}`,
      };

      // Non-AI-Manager roles get 403
      for (const [label, tok] of [
        ['Propietario', ciprianToken],
        ['Distribuidor', distToken],
        ['Vendedor', vendC1Token],
        ['Telemarketing', teleToken],
      ]) {
        const denied = await fetch(
          `${baseUrl}/api/ai-manager/accounts/${encodeURIComponent('adm-dist-legacy')}/role`,
          {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
            body: JSON.stringify({ role: 'lider' }),
          }
        );
        assert.strictEqual(denied.status, 403, `${label} must get 403 on role promotion`);
      }

      // Promoting a Vendedor or invalid role gets 400
      const badTarget = await fetch(
        `${baseUrl}/api/ai-manager/accounts/${encodeURIComponent(vendC1.id)}/role`,
        {
          method: 'PATCH',
          headers: aiHeaders,
          body: JSON.stringify({ role: 'lider' }),
        }
      );
      assert.strictEqual(badTarget.status, 400);

      const badRole = await fetch(
        `${baseUrl}/api/ai-manager/accounts/${encodeURIComponent('adm-dist-legacy')}/role`,
        {
          method: 'PATCH',
          headers: aiHeaders,
          body: JSON.stringify({ role: 'ai_manager' }),
        }
      );
      assert.strictEqual(badRole.status, 400);

      // AI Manager promotes DistribuidorOtro -> Propietario with ZERO password & zero data loss
      const promoRes = await fetch(
        `${baseUrl}/api/ai-manager/accounts/${encodeURIComponent('adm-dist-legacy')}/role`,
        {
          method: 'PATCH',
          headers: aiHeaders,
          body: JSON.stringify({ role: 'lider' }),
        }
      );
      assert.strictEqual(promoRes.status, 200);
      const promoBody = await promoRes.json();
      assert.strictEqual(promoBody.ok, true);
      assert.strictEqual(promoBody.account.id, 'adm-dist-legacy');
      assert.strictEqual(promoBody.account.role, 'lider');
      assert.strictEqual(promoBody.account.username, 'DistribuidorOtro');
      assert.strictEqual(promoBody.account.tag, 'DIST-OTRO');

      // Promoted Propietario logs in with their existing password + PIN and receives role='lider'
      const promotedLogin = await loginPin2FA(baseUrl, 'DistribuidorOtro', DIST_PASS, DIST_PIN);
      assert.strictEqual(promotedLogin.step2.role, 'lider');
      const promotedToken = promotedLogin.step2.sessionToken;

      // Promoted Propietario can now be granted leader-creation authorization by AI Manager
      const authGrant = await fetch(
        `${baseUrl}/api/ai-manager/accounts/${encodeURIComponent('adm-dist-legacy')}/leader-creation-auth`,
        {
          method: 'PATCH',
          headers: aiHeaders,
          body: JSON.stringify({ authorized: true }),
        }
      );
      assert.strictEqual(authGrant.status, 200);
      const authBody = await authGrant.json();
      assert.strictEqual(authBody.account.canCreateLeaders, true);

      // And promoted Propietario still sees their own leads cleanly
      const stateRes = await fetch(`${baseUrl}/api/state`, {
        headers: { Authorization: `Bearer ${promotedToken}` },
      });
      assert.strictEqual(stateRes.status, 200);
      const stateBody = await stateRes.json();
      assert.strictEqual(stateBody.role, 'lider');
      assert.ok(Array.isArray(stateBody.leads));
    });
  });

  describe('5. AI Manager Move Embajador Across Propietario/Distribuidor & Linked Vendedor', () => {
    test('AI Manager moves Embajador to another Propietario/Distribuidor directly OR to a linked Vendedor (cascading leads), and rejects mismatched leader+vendedor pairs', async () => {
      const aiHeaders = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${aiToken}`,
      };

      // Reject mismatched leader + vendedor pair (AdminCiprian leader + KevinyKaren vendedor)
      const mismatchRes = await fetch(
        `${baseUrl}/api/ai-manager/embajadores/${encodeURIComponent(embC1.id)}/reassign`,
        {
          method: 'POST',
          headers: aiHeaders,
          body: JSON.stringify({
            targetLeaderAccountId: 'default',
            targetVendedorAccountId: vendK1.id,
          }),
        }
      );
      assert.strictEqual(mismatchRes.status, 400);

      // 1) Move embC1 directly to another organization (adm-dist-legacy, no vendedor)
      const toDirectLeaderRes = await fetch(
        `${baseUrl}/api/ai-manager/embajadores/${encodeURIComponent(embC1.id)}/reassign`,
        {
          method: 'POST',
          headers: aiHeaders,
          body: JSON.stringify({
            targetLeaderAccountId: 'adm-dist-legacy',
            targetVendedorAccountId: null,
          }),
        }
      );
      assert.strictEqual(toDirectLeaderRes.status, 200);
      const directBody = await toDirectLeaderRes.json();
      assert.strictEqual(directBody.ok, true);
      assert.strictEqual(directBody.referrer.leaderAccountId, 'adm-dist-legacy');
      assert.strictEqual(directBody.referrer.ownerVendedorAccountId, null);

      // 2) Move embC1 to Vendedor K1 linked to KevinyKaren
      const toLinkedVendRes = await fetch(
        `${baseUrl}/api/ai-manager/embajadores/${encodeURIComponent(embC1.id)}/reassign`,
        {
          method: 'POST',
          headers: aiHeaders,
          body: JSON.stringify({
            targetLeaderAccountId: vendK1.leaderAccountId,
            targetVendedorAccountId: vendK1.id,
          }),
        }
      );
      assert.strictEqual(toLinkedVendRes.status, 200);
      const vendBody = await toLinkedVendRes.json();
      assert.strictEqual(vendBody.ok, true);
      assert.strictEqual(vendBody.referrer.ownerVendedorAccountId, vendK1.id);
      assert.strictEqual(vendBody.referrer.leaderAccountId, vendK1.leaderAccountId);
    });
  });

  describe('6. Demote Propietario -> Distribuidor (Sticky) & Propietario Audit/Forensic Visibility', () => {
    test('AI Manager demotes Propietario (including KevinyKaren) -> Distribuidor permanently without auto-re-promotion, and Propietario sees Distribuidor actions/deletions but NEVER other Propietarios or AI Manager', async () => {
      const aiHeaders = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${aiToken}`,
      };

      // A) Sub-test: Propietario A (AdminCiprian) vs Subordinate Distribuidor (NuevoDistUno) vs Propietario B (KevinyKaren) vs AI Manager
      const subDistLogin = await loginPin2FA(baseUrl, 'NuevoDistUno', 'NuevoLiderPass1!', '2580');
      const subDistToken = subDistLogin.step2.sessionToken;
      const subDistHeaders = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${subDistToken}`,
      };

      // Subordinate Distribuidor creates a manual lead and then deletes it (with own password)
      const subCreateLead = await fetch(`${baseUrl}/api/leads`, {
        method: 'POST',
        headers: subDistHeaders,
        body: JSON.stringify({
          name: 'Prospecto Borrado Por Dist',
          phone: '469-555-8899',
          address: 'Dallas, TX',
          acceptedTerms: true,
        }),
      });
      assert.strictEqual(subCreateLead.status, 201);
      const subLead = (await subCreateLead.json()).lead;

      const subDeleteLead = await fetch(`${baseUrl}/api/leads/${encodeURIComponent(subLead.id)}`, {
        method: 'DELETE',
        headers: subDistHeaders,
        body: JSON.stringify({ adminPassword: 'NuevoLiderPass1!' }),
      });
      assert.strictEqual(subDeleteLead.status, 200);

      // Propietario B (KevinyKaren) performs an action (creates a manual lead)
      const kevinCreateLead = await fetch(`${baseUrl}/api/leads`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${kevinToken}`,
        },
        body: JSON.stringify({
          name: 'Prospecto Secreto De Kevin',
          phone: '469-555-7711',
          address: 'Plano, TX',
          acceptedTerms: true,
        }),
      });
      assert.strictEqual(kevinCreateLead.status, 201);

      // AI Manager performs an action (updates process controls)
      const aiToggleRes = await fetch(`${baseUrl}/api/ai-manager/process-controls`, {
        method: 'PATCH',
        headers: aiHeaders,
        body: JSON.stringify({ clientGuardEnabled: true }),
      });
      assert.strictEqual(aiToggleRes.status, 200);

      // Check AdminCiprian (Propietario A) activity logs:
      const cipActivityRes = await fetch(`${baseUrl}/api/activity`, {
        headers: { Authorization: `Bearer ${ciprianToken}` },
      });
      assert.strictEqual(cipActivityRes.status, 200);
      const cipLogs = (await cipActivityRes.json()).logs || [];

      // 1) Propietario A SEES what subordinate Distribuidor did & deleted!
      assert.ok(
        cipLogs.some(
          (l) =>
            l.actorRole === 'admin' &&
            l.action === 'lead_deleted' &&
            String(l.summary || '').includes('Prospecto Borrado Por Dist')
        ),
        'Propietario must see lead deletion performed by subordinate Distribuidor'
      );

      // 2) Propietario A does NOT see actions made by Propietario B (KevinyKaren)!
      assert.strictEqual(
        cipLogs.some((l) => String(l.summary || '').includes('Prospecto Secreto De Kevin')),
        false,
        'Propietario A must NOT see actions made by Propietario B'
      );
      assert.strictEqual(
        cipLogs.some(
          (l) => l.actorRole === 'lider' && l.actorId && l.actorId !== 'default'
        ),
        false,
        'Propietario A must NEVER see other Propietarios activity logs'
      );

      // 3) Propietario A does NOT see actions made by AI Manager!
      assert.strictEqual(
        cipLogs.some((l) => l.actorRole === 'ai_manager'),
        false,
        'Propietario must NEVER see AI Manager activity logs'
      );

      // B) Demote KevinyKaren (auto-promoted Propietario) -> Distribuidor via AI Manager
      const demoteKevin = await fetch(
        `${baseUrl}/api/ai-manager/accounts/adm-kevin-legacy/role`,
        {
          method: 'PATCH',
          headers: aiHeaders,
          body: JSON.stringify({ role: 'admin' }),
        }
      );
      assert.strictEqual(demoteKevin.status, 200);
      const demoteBody = await demoteKevin.json();
      assert.strictEqual(demoteBody.account.role, 'admin');
      assert.strictEqual(demoteBody.account.canCreateLeaders, false);

      // Verify KevinyKaren stays 'admin' (Distribuidor) on fresh login & does NOT auto-re-promote!
      const kevinAfterDemote = await loginPin2FA(baseUrl, 'KevinyKaren', KEVIN_PASS, KEVIN_PIN);
      assert.strictEqual(kevinAfterDemote.step2.role, 'admin');

      // Re-promote KevinyKaren back to Propietario cleanly
      const rePromoteKevin = await fetch(
        `${baseUrl}/api/ai-manager/accounts/adm-kevin-legacy/role`,
        {
          method: 'PATCH',
          headers: aiHeaders,
          body: JSON.stringify({ role: 'lider' }),
        }
      );
      assert.strictEqual(rePromoteKevin.status, 200);
      assert.strictEqual((await rePromoteKevin.json()).account.role, 'lider');

      // C) Event assignment & removal inside POST /api/leads/:id/reassign
      const evCipRes = await fetch(`${baseUrl}/api/events`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ciprianToken}`,
        },
        body: JSON.stringify({
          name: 'Expo Royal Ciprian',
          eventDate: '2026-12-20',
          location: 'Dallas, TX',
        }),
      });
      assert.strictEqual(evCipRes.status, 201);
      const evCip = (await evCipRes.json()).event;

      const evKevRes = await fetch(`${baseUrl}/api/events`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${kevinToken}`,
        },
        body: JSON.stringify({
          name: 'Expo Royal Kevin',
          eventDate: '2026-12-22',
          location: 'Plano, TX',
        }),
      });
      assert.strictEqual(evKevRes.status, 201);
      const evKev = (await evKevRes.json()).event;

      const evLeadRes = await fetch(`${baseUrl}/api/leads`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ciprianToken}`,
        },
        body: JSON.stringify({
          name: 'Prospecto Para Reasignar Evento',
          phone: '469-555-9012',
          address: 'Dallas, TX',
          acceptedTerms: true,
        }),
      });
      assert.strictEqual(evLeadRes.status, 201);
      const evLead = (await evLeadRes.json()).lead;
      assert.strictEqual(evLead.leadSourceType, 'general');

      // Propietario CANNOT assign another Propietario's event -> 403
      const crossEventAttempt = await fetch(
        `${baseUrl}/api/leads/${encodeURIComponent(evLead.id)}/reassign`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${ciprianToken}`,
          },
          body: JSON.stringify({
            adminPassword: CIPRIAN_PASS,
            ownerVendedorAccountId: null,
            referrerId: null,
            eventId: evKev.id,
          }),
        }
      );
      assert.strictEqual(crossEventAttempt.status, 403);

      // Propietario assigns own event with password -> 200
      const assignEventRes = await fetch(
        `${baseUrl}/api/leads/${encodeURIComponent(evLead.id)}/reassign`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${ciprianToken}`,
          },
          body: JSON.stringify({
            adminPassword: CIPRIAN_PASS,
            ownerVendedorAccountId: null,
            referrerId: null,
            eventId: evCip.id,
          }),
        }
      );
      assert.strictEqual(assignEventRes.status, 200);
      const assignEventBody = await assignEventRes.json();
      assert.strictEqual(assignEventBody.lead.leadSourceType, 'event');
      assert.strictEqual(assignEventBody.lead.eventId, evCip.id);
      assert.strictEqual(assignEventBody.lead.eventName, 'Expo Royal Ciprian');

      // AI Manager removes event (eventId: null) with NO password -> 200 (back to general)
      const removeEventRes = await fetch(
        `${baseUrl}/api/leads/${encodeURIComponent(evLead.id)}/reassign`,
        {
          method: 'POST',
          headers: aiHeaders,
          body: JSON.stringify({
            leaderAccountId: 'default',
            ownerVendedorAccountId: null,
            referrerId: null,
            eventId: null,
          }),
        }
      );
      assert.strictEqual(removeEventRes.status, 200);
      const removeEventBody = await removeEventRes.json();
      assert.strictEqual(removeEventBody.lead.leadSourceType, 'general');
      assert.strictEqual(removeEventBody.lead.eventId, null);
      assert.strictEqual(removeEventBody.lead.eventName, null);
    });
  });

  describe('7. Feature 1: Propietario Edits Supervised Distribuidor Password Using Own Propietario Password', () => {
    test('Propietario sees supervised Distribuidores (never other Propietarios/AI Manager), rotates Distribuidor password with own password, and enforces strict RBAC blocks', async () => {
      const aiHeaders = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${aiToken}`,
      };
      const cipHeaders = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ciprianToken}`,
      };
      const kevHeaders = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${kevinToken}`,
      };

      // Setup: Find AdminCiprian's supervised Distribuidor (NuevoDistUno) and AI Manager account ID
      const aiAccList = (
        await (await fetch(`${baseUrl}/api/accounts`, { headers: aiHeaders })).json()
      ).accounts;
      const distUno = aiAccList.find((a) => a.username === 'NuevoDistUno');
      const distDos = aiAccList.find((a) => a.username === 'NuevoDistDos');
      const aiMgrAcc = aiAccList.find((a) => a.role === 'ai_manager');
      assert.ok(distUno && distUno.role === 'admin', 'NuevoDistUno must exist as Distribuidor');
      assert.ok(distDos && distDos.role === 'admin', 'NuevoDistDos must exist as Distribuidor');
      assert.ok(aiMgrAcc, 'AI Manager account must exist');

      // Authorize KevinyKaren temporarily to create a Distribuidor explicitly belonging to KevinyKaren
      const grantKev = await fetch(
        `${baseUrl}/api/ai-manager/accounts/adm-kevin-legacy/leader-creation-auth`,
        {
          method: 'PATCH',
          headers: aiHeaders,
          body: JSON.stringify({ authorized: true }),
        }
      );
      assert.strictEqual(grantKev.status, 200);

      const createKevDist = await fetch(`${baseUrl}/api/accounts`, {
        method: 'POST',
        headers: kevHeaders,
        body: JSON.stringify({
          adminPassword: KEVIN_PASS,
          username: 'DistDeKevin',
          displayName: 'Distribuidor De Kevin',
          role: 'admin',
          tag: 'DST-KEV',
          password: 'KevinDistPass1!',
          confirmPassword: 'KevinDistPass1!',
          pin: '5511',
        }),
      });
      assert.strictEqual(createKevDist.status, 201);
      const distDeKevin = (await createKevDist.json()).account;
      assert.strictEqual(distDeKevin.leaderAccountId, 'adm-kevin-legacy');

      // 0) When Distribuidor creation is DISABLED for AdminCiprian (default):
      //    - Supervised Distribuidores are HIDDEN from GET /api/accounts & GET /api/state (clean section removal)
      //    - Attempting to change a supervised Distribuidor's password returns 403 + critical security alert!
      const [cipAccDisabledRes, cipStateDisabledRes] = await Promise.all([
        fetch(`${baseUrl}/api/accounts`, { headers: cipHeaders }),
        fetch(`${baseUrl}/api/state`, { headers: cipHeaders }),
      ]);
      assert.strictEqual(cipAccDisabledRes.status, 200);
      assert.strictEqual(cipStateDisabledRes.status, 200);
      const cipAccsDisabled = (await cipAccDisabledRes.json()).accounts;
      const cipStateAccsDisabled = (await cipStateDisabledRes.json()).accounts;
      for (const [label, list] of [
        ['GET /api/accounts (disabled)', cipAccsDisabled],
        ['GET /api/state (disabled)', cipStateAccsDisabled],
      ]) {
        assert.strictEqual(
          list.some((a) => a.role === 'admin'),
          false,
          `${label}: Propietario must NOT see Distribuidores when Distribuidor creation is disabled`
        );
      }

      const pwdBlockedWhileDisabled = await fetch(
        `${baseUrl}/api/accounts/${encodeURIComponent(distUno.id)}/password`,
        {
          method: 'POST',
          headers: cipHeaders,
          body: JSON.stringify({
            adminPassword: CIPRIAN_PASS,
            newPassword: 'BlockedWhileDisabled1!',
            confirmNewPassword: 'BlockedWhileDisabled1!',
          }),
        }
      );
      assert.strictEqual(
        pwdBlockedWhileDisabled.status,
        403,
        'Propietario MUST get 403 trying to edit Distribuidor password when Distribuidor creation is disabled'
      );

      // Enable leader-creation-auth for AdminCiprian -> unlocks Distribuidor visibility & password editing
      const grantCipCreate = await fetch(
        `${baseUrl}/api/ai-manager/accounts/default/leader-creation-auth`,
        {
          method: 'PATCH',
          headers: aiHeaders,
          body: JSON.stringify({ authorized: true }),
        }
      );
      assert.strictEqual(grantCipCreate.status, 200);

      // 1) Visibility check in GET /api/accounts & GET /api/state for AdminCiprian (Propietario) once enabled
      const [cipAccRes, cipStateRes] = await Promise.all([
        fetch(`${baseUrl}/api/accounts`, { headers: cipHeaders }),
        fetch(`${baseUrl}/api/state`, { headers: cipHeaders }),
      ]);
      assert.strictEqual(cipAccRes.status, 200);
      assert.strictEqual(cipStateRes.status, 200);
      const cipAccs = (await cipAccRes.json()).accounts;
      const cipStateAccs = (await cipStateRes.json()).accounts;

      for (const [label, list] of [
        ['GET /api/accounts', cipAccs],
        ['GET /api/state', cipStateAccs],
      ]) {
        assert.ok(
          list.some((a) => a.id === distUno.id),
          `${label}: Propietario must see supervised Distribuidor NuevoDistUno`
        );
        assert.ok(
          list.some((a) => a.id === distDos.id),
          `${label}: Propietario must see supervised Distribuidor NuevoDistDos`
        );
        assert.strictEqual(
          list.some((a) => a.id === 'adm-kevin-legacy'),
          false,
          `${label}: Propietario must NEVER see another Propietario (KevinyKaren)`
        );
        assert.strictEqual(
          list.some((a) => a.id === distDeKevin.id),
          false,
          `${label}: Propietario must NEVER see another Propietario's subordinate Distribuidor`
        );
        assert.strictEqual(
          list.some((a) => a.role === 'ai_manager'),
          false,
          `${label}: Propietario must NEVER see AI Manager`
        );
      }

      // 2) Regular Distribuidor (NuevoDistUno) sees ONLY self + own team — NEVER NuevoDistDos, AdminCiprian, KevinyKaren, or AI Manager
      const distUnoLoginBefore = await loginPin2FA(baseUrl, 'NuevoDistUno', 'NuevoLiderPass1!', '2580');
      const distUnoOldToken = distUnoLoginBefore.step2.sessionToken;
      const distUnoAccsRes = await fetch(`${baseUrl}/api/accounts`, {
        headers: { Authorization: `Bearer ${distUnoOldToken}` },
      });
      assert.strictEqual(distUnoAccsRes.status, 200);
      const distUnoAccs = (await distUnoAccsRes.json()).accounts;
      assert.ok(distUnoAccs.some((a) => a.id === distUno.id));
      assert.strictEqual(
        distUnoAccs.some((a) => a.id === distDos.id || a.id === 'default' || a.role === 'lider' || a.role === 'ai_manager'),
        false,
        'Distribuidor must NEVER see other Distribuidores, Propietarios, or AI Manager'
      );

      // 3) Missing Propietario password -> 401 ADMIN_PASSWORD_REQUIRED
      const missingPwdRes = await fetch(`${baseUrl}/api/accounts/${encodeURIComponent(distUno.id)}/password`, {
        method: 'POST',
        headers: cipHeaders,
        body: JSON.stringify({
          newPassword: 'DistRotated2027!',
          confirmNewPassword: 'DistRotated2027!',
        }),
      });
      assert.strictEqual(missingPwdRes.status, 401);
      assert.strictEqual((await missingPwdRes.json()).code, 'ADMIN_PASSWORD_REQUIRED');

      // 4) Wrong Propietario password (or other Propietario's password KEVIN_PASS) -> 403 INVALID_ADMIN_PASSWORD
      const wrongPwdRes = await fetch(`${baseUrl}/api/accounts/${encodeURIComponent(distUno.id)}/password`, {
        method: 'POST',
        headers: cipHeaders,
        body: JSON.stringify({
          adminPassword: KEVIN_PASS,
          newPassword: 'DistRotated2027!',
          confirmNewPassword: 'DistRotated2027!',
        }),
      });
      assert.strictEqual(wrongPwdRes.status, 403);
      assert.strictEqual((await wrongPwdRes.json()).code, 'INVALID_ADMIN_PASSWORD');

      // 5) Propietario changes supervised Distribuidor's password using OWN Propietario password (WITHOUT old Distribuidor password) -> 200
      const NEW_DIST_UNO_PASS = 'DistRotatedByProp2027!';
      const okChangeRes = await fetch(`${baseUrl}/api/accounts/${encodeURIComponent(distUno.id)}/password`, {
        method: 'POST',
        headers: cipHeaders,
        body: JSON.stringify({
          adminPassword: CIPRIAN_PASS,
          newPassword: NEW_DIST_UNO_PASS,
          confirmNewPassword: NEW_DIST_UNO_PASS,
        }),
      });
      assert.strictEqual(okChangeRes.status, 200);
      const okChangeBody = await okChangeRes.json();
      assert.strictEqual(okChangeBody.ok, true);
      assert.strictEqual(okChangeBody.account.id, distUno.id);

      // Old Distribuidor session token is immediately invalidated (tokenVersion bumped)
      const oldSessionCheck = await fetch(`${baseUrl}/api/auth/session`, {
        headers: { Authorization: `Bearer ${distUnoOldToken}` },
      });
      assert.strictEqual(oldSessionCheck.status, 401);

      // New password works cleanly on full 2FA PIN login for Distribuidor
      const distUnoRelogin = await loginPin2FA(baseUrl, 'NuevoDistUno', NEW_DIST_UNO_PASS, '2580');
      assert.strictEqual(distUnoRelogin.step2.role, 'admin');
      const distUnoNewToken = distUnoRelogin.step2.sessionToken;

      // Activity log clearly states Propietario changed Distribuidor password
      const cipLogsRes = await fetch(`${baseUrl}/api/activity`, { headers: cipHeaders });
      assert.strictEqual(cipLogsRes.status, 200);
      const cipLogs = (await cipLogsRes.json()).logs || [];
      assert.ok(
        cipLogs.some(
          (l) =>
            l.action === 'password_changed' &&
            l.targetId === distUno.id &&
            String(l.summary || '').includes('cambió la contraseña del Distribuidor "Nuevo Distribuidor Uno"')
        ),
        'Activity log must record Propietario changing Distribuidor password'
      );

      // 6) STRICT BLOCKS (403 + critical security alert):
      // 6a) Propietario CANNOT edit another Propietario (KevinyKaren)
      const blockOtherProp = await fetch(`${baseUrl}/api/accounts/adm-kevin-legacy/password`, {
        method: 'POST',
        headers: cipHeaders,
        body: JSON.stringify({
          adminPassword: CIPRIAN_PASS,
          newPassword: 'ForbiddenPass2027!',
          confirmNewPassword: 'ForbiddenPass2027!',
        }),
      });
      assert.strictEqual(blockOtherProp.status, 403);

      // 6b) Propietario CANNOT edit AI Manager
      const blockAiMgr = await fetch(`${baseUrl}/api/accounts/${encodeURIComponent(aiMgrAcc.id)}/password`, {
        method: 'POST',
        headers: cipHeaders,
        body: JSON.stringify({
          adminPassword: CIPRIAN_PASS,
          newPassword: 'ForbiddenPass2027!',
          confirmNewPassword: 'ForbiddenPass2027!',
        }),
      });
      assert.strictEqual(blockAiMgr.status, 403);

      // 6c) Propietario CANNOT edit own password via /api/accounts/:id/password
      const blockSelfProp = await fetch(`${baseUrl}/api/accounts/default/password`, {
        method: 'POST',
        headers: cipHeaders,
        body: JSON.stringify({
          adminPassword: CIPRIAN_PASS,
          newPassword: 'ForbiddenPass2027!',
          confirmNewPassword: 'ForbiddenPass2027!',
        }),
      });
      assert.strictEqual(blockSelfProp.status, 403);

      // 6d) Propietario CANNOT edit a Distribuidor explicitly belonging to ANOTHER Propietario
      const blockOtherPropDist = await fetch(
        `${baseUrl}/api/accounts/${encodeURIComponent(distDeKevin.id)}/password`,
        {
          method: 'POST',
          headers: cipHeaders,
          body: JSON.stringify({
            adminPassword: CIPRIAN_PASS,
            newPassword: 'ForbiddenPass2027!',
            confirmNewPassword: 'ForbiddenPass2027!',
          }),
        }
      );
      assert.strictEqual(blockOtherPropDist.status, 403);

      // 6e) Distribuidor CANNOT edit another Distribuidor's password
      const blockDistToDist = await fetch(
        `${baseUrl}/api/accounts/${encodeURIComponent(distDos.id)}/password`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${distUnoNewToken}`,
          },
          body: JSON.stringify({
            adminPassword: NEW_DIST_UNO_PASS,
            currentPassword: NEW_DIST_UNO_PASS,
            newPassword: 'ForbiddenPass2027!',
            confirmNewPassword: 'ForbiddenPass2027!',
          }),
        }
      );
      assert.strictEqual(blockDistToDist.status, 403);

      // Verify critical rbac_unauthorized_attempt alerts were recorded for blocked attempts
      const aiStateAfterBlocks = await (
        await fetch(`${baseUrl}/api/state`, { headers: aiHeaders })
      ).json();
      const alerts = aiStateAfterBlocks.securityAlerts || [];
      assert.ok(
        alerts.some(
          (a) =>
            a.code === 'rbac_unauthorized_attempt' &&
            a.severity === 'critical' &&
            a.metadata?.targetAccountId === 'adm-kevin-legacy'
        ),
        'Expected critical security alert when Propietario attempts to change another Propietario password'
      );
      assert.ok(
        alerts.some(
          (a) =>
            a.code === 'rbac_unauthorized_attempt' &&
            a.severity === 'critical' &&
            a.metadata?.targetAccountId === aiMgrAcc.id
        ),
        'Expected critical security alert when Propietario attempts to change AI Manager password'
      );
      assert.ok(
        alerts.some(
          (a) =>
            a.code === 'rbac_unauthorized_attempt' &&
            a.severity === 'critical' &&
            a.metadata?.targetAccountId === distDos.id
        ),
        'Expected critical security alert when Distribuidor attempts to change another Distribuidor password'
      );

      // 7) Revoking leader-creation-auth immediately revokes Distribuidor password editing & hides Distribuidores again
      const revokeCipCreate = await fetch(
        `${baseUrl}/api/ai-manager/accounts/default/leader-creation-auth`,
        {
          method: 'PATCH',
          headers: aiHeaders,
          body: JSON.stringify({ authorized: false }),
        }
      );
      assert.strictEqual(revokeCipCreate.status, 200);

      const postRevokeAccs = (
        await (await fetch(`${baseUrl}/api/accounts`, { headers: cipHeaders })).json()
      ).accounts;
      assert.strictEqual(
        postRevokeAccs.some((a) => a.role === 'admin'),
        false,
        'Distribuidores must be hidden again after revoking Distribuidor creation permission'
      );

      const postRevokePwd = await fetch(
        `${baseUrl}/api/accounts/${encodeURIComponent(distUno.id)}/password`,
        {
          method: 'POST',
          headers: cipHeaders,
          body: JSON.stringify({
            adminPassword: CIPRIAN_PASS,
            newPassword: 'PostRevokeBlocked1!',
            confirmNewPassword: 'PostRevokeBlocked1!',
          }),
        }
      );
      assert.strictEqual(
        postRevokePwd.status,
        403,
        'Propietario must get 403 editing Distribuidor password after revoking permission'
      );
    });
  });

  describe('8. Feature 2: AI Manager Cross-Distribuidor Lead Transfer Toggle for Propietarios', () => {
    test('AI Manager toggles cross-distribuidor-transfer-auth (403 non-AI-Manager), scopes state & reassign cleanly when disabled vs enabled vs revoked, and isolates other Propietarios', async () => {
      const aiHeaders = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${aiToken}`,
      };
      const cipHeaders = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ciprianToken}`,
      };
      const kevHeaders = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${kevinToken}`,
      };

      const aiAccList = (
        await (await fetch(`${baseUrl}/api/accounts`, { headers: aiHeaders })).json()
      ).accounts;
      const distA = aiAccList.find((a) => a.username === 'NuevoDistUno');
      const distB = aiAccList.find((a) => a.username === 'NuevoDistDos');
      const distDeKevin = aiAccList.find((a) => a.username === 'DistDeKevin');
      assert.ok(distA && distB && distDeKevin);

      // Log in as Dist A and Dist B to create leads owned by each
      const distALogin = await loginPin2FA(baseUrl, 'NuevoDistUno', 'DistRotatedByProp2027!', '2580');
      const distAToken = distALogin.step2.sessionToken;
      const distBLogin = await loginPin2FA(baseUrl, 'NuevoDistDos', 'NuevoLiderPass2!', '3690');
      const distBToken = distBLogin.step2.sessionToken;

      // Create a vendedor under Dist B so we can also test reassigning into Dist B's vendedor
      const vendDistBRes = await fetch(`${baseUrl}/api/accounts`, {
        method: 'POST',
        headers: aiHeaders,
        body: JSON.stringify({
          username: 'vend_dist_b',
          displayName: 'Vendedor Dist B',
          role: 'vendedor',
          tag: 'VEND-DB',
          leaderAccountId: distB.id,
          password: 'VendDistBPass1!',
          confirmPassword: 'VendDistBPass1!',
        }),
      });
      assert.strictEqual(vendDistBRes.status, 201);
      const vendDistB = (await vendDistBRes.json()).account;

      // Create leads: one under Dist A, one under Propietario AdminCiprian, one under Propietario KevinyKaren
      const leadDistARes = await fetch(`${baseUrl}/api/leads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${distAToken}` },
        body: JSON.stringify({
          name: 'Lead De Dist A',
          phone: '469-555-3101',
          address: 'Dallas, TX',
          acceptedTerms: true,
        }),
      });
      assert.strictEqual(leadDistARes.status, 201);
      const leadDistA = (await leadDistARes.json()).lead;

      const leadPropRes = await fetch(`${baseUrl}/api/leads`, {
        method: 'POST',
        headers: cipHeaders,
        body: JSON.stringify({
          name: 'Lead De Propietario Ciprian',
          phone: '469-555-3102',
          address: 'Dallas, TX',
          acceptedTerms: true,
        }),
      });
      assert.strictEqual(leadPropRes.status, 201);
      const leadProp = (await leadPropRes.json()).lead;

      const leadKevinRes = await fetch(`${baseUrl}/api/leads`, {
        method: 'POST',
        headers: kevHeaders,
        body: JSON.stringify({
          name: 'Lead Privado De Kevin',
          phone: '469-555-3103',
          address: 'Plano, TX',
          acceptedTerms: true,
        }),
      });
      assert.strictEqual(leadKevinRes.status, 201);
      const leadKevin = (await leadKevinRes.json()).lead;

      // 1) Endpoint RBAC: non-AI-Manager roles get 403 on PATCH /api/ai-manager/accounts/:id/cross-distribuidor-transfer-auth
      for (const [label, tok] of [
        ['Propietario', ciprianToken],
        ['Distribuidor', distAToken],
        ['Vendedor', vendC1Token],
        ['Telemarketing', teleToken],
      ]) {
        const denied = await fetch(
          `${baseUrl}/api/ai-manager/accounts/default/cross-distribuidor-transfer-auth`,
          {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tok}` },
            body: JSON.stringify({ authorized: true }),
          }
        );
        assert.strictEqual(denied.status, 403, `${label} must get 403 on cross-distribuidor-transfer-auth`);
      }

      // Validation: non-boolean -> 400; non-Propietario target (Distribuidor) -> 400; missing id -> 404
      assert.strictEqual(
        (
          await fetch(`${baseUrl}/api/ai-manager/accounts/default/cross-distribuidor-transfer-auth`, {
            method: 'PATCH',
            headers: aiHeaders,
            body: JSON.stringify({ authorized: 'yes' }),
          })
        ).status,
        400
      );
      assert.strictEqual(
        (
          await fetch(`${baseUrl}/api/ai-manager/accounts/${encodeURIComponent(distA.id)}/cross-distribuidor-transfer-auth`, {
            method: 'PATCH',
            headers: aiHeaders,
            body: JSON.stringify({ authorized: true }),
          })
        ).status,
        400
      );
      assert.strictEqual(
        (
          await fetch(`${baseUrl}/api/ai-manager/accounts/nonexistent-id-999/cross-distribuidor-transfer-auth`, {
            method: 'PATCH',
            headers: aiHeaders,
            body: JSON.stringify({ authorized: true }),
          })
        ).status,
        404
      );

      // 2) DISABLED (default): canTransferBetweenDistribuidores === false, single-org state, and 403 on cross-dist reassign
      const sessDisabled = await (
        await fetch(`${baseUrl}/api/auth/session`, { headers: cipHeaders })
      ).json();
      assert.strictEqual(sessDisabled.canTransferBetweenDistribuidores, false);

      const stateDisabled = await (
        await fetch(`${baseUrl}/api/state`, { headers: cipHeaders })
      ).json();
      assert.strictEqual(
        stateDisabled.leads.some((l) => l.id === leadDistA.id),
        false,
        'Disabled Propietario must NOT see Distribuidor leads in GET /api/state'
      );

      // Propietario trying to move Dist A's lead -> 403
      const blockedFromDist = await fetch(
        `${baseUrl}/api/leads/${encodeURIComponent(leadDistA.id)}/reassign`,
        {
          method: 'POST',
          headers: cipHeaders,
          body: JSON.stringify({
            adminPassword: CIPRIAN_PASS,
            leaderAccountId: distB.id,
          }),
        }
      );
      assert.strictEqual(blockedFromDist.status, 403);

      // Propietario trying to move own lead to Dist B -> 403
      const blockedToDist = await fetch(
        `${baseUrl}/api/leads/${encodeURIComponent(leadProp.id)}/reassign`,
        {
          method: 'POST',
          headers: cipHeaders,
          body: JSON.stringify({
            adminPassword: CIPRIAN_PASS,
            leaderAccountId: distB.id,
          }),
        }
      );
      assert.strictEqual(blockedToDist.status, 403);

      // 3) ENABLED by AI Manager -> 200
      const enableRes = await fetch(
        `${baseUrl}/api/ai-manager/accounts/default/cross-distribuidor-transfer-auth`,
        {
          method: 'PATCH',
          headers: aiHeaders,
          body: JSON.stringify({ authorized: true }),
        }
      );
      assert.strictEqual(enableRes.status, 200);
      const enableBody = await enableRes.json();
      assert.strictEqual(enableBody.ok, true);
      assert.strictEqual(enableBody.account.canTransferBetweenDistribuidores, true);
      assert.ok(enableBody.authorizedCrossDistribuidorTransferIds.includes('default'));

      // Verify hydration on /api/auth/session, /api/auth/me, /api/auth/verify-pin, /api/accounts, /api/state
      const [sessEnabled, meEnabled, cipRelogin] = await Promise.all([
        (await fetch(`${baseUrl}/api/auth/session`, { headers: cipHeaders })).json(),
        (await fetch(`${baseUrl}/api/auth/me`, { headers: cipHeaders })).json(),
        loginPin2FA(baseUrl, 'AdminCiprian', CIPRIAN_PASS, CIPRIAN_PIN),
      ]);
      assert.strictEqual(sessEnabled.canTransferBetweenDistribuidores, true);
      assert.strictEqual(meEnabled.canTransferBetweenDistribuidores, true);
      assert.strictEqual(cipRelogin.step2.canTransferBetweenDistribuidores, true);

      const stateEnabled = await (
        await fetch(`${baseUrl}/api/state`, { headers: cipHeaders })
      ).json();
      assert.ok(
        stateEnabled.leads.some((l) => l.id === leadDistA.id),
        'Enabled Propietario MUST see supervised Distribuidor leads in GET /api/state'
      );
      assert.ok(
        stateEnabled.accounts.some((a) => a.id === vendDistB.id),
        'Enabled Propietario MUST see vendedores under supervised Distribuidores'
      );
      assert.strictEqual(
        stateEnabled.leads.some((l) => l.id === leadKevin.id),
        false,
        'Enabled Propietario must NEVER see another Propietario (KevinyKaren) leads'
      );
      assert.strictEqual(
        stateEnabled.accounts.some((a) => a.id === 'adm-kevin-legacy' || a.id === distDeKevin.id || a.role === 'ai_manager'),
        false,
        'Enabled Propietario must NEVER see another Propietario, their Distribuidores, or AI Manager'
      );

      // 4) Enabled Propietario STILL requires valid own password (missing -> 401, wrong -> 403)
      const missingPassMove = await fetch(
        `${baseUrl}/api/leads/${encodeURIComponent(leadDistA.id)}/reassign`,
        {
          method: 'POST',
          headers: cipHeaders,
          body: JSON.stringify({ leaderAccountId: distB.id }),
        }
      );
      assert.strictEqual(missingPassMove.status, 401);

      const wrongPassMove = await fetch(
        `${baseUrl}/api/leads/${encodeURIComponent(leadDistA.id)}/reassign`,
        {
          method: 'POST',
          headers: cipHeaders,
          body: JSON.stringify({ adminPassword: KEVIN_PASS, leaderAccountId: distB.id }),
        }
      );
      assert.strictEqual(wrongPassMove.status, 403);

      // 5) Enabled Propietario moves lead FROM Distribuidor A -> Distribuidor B (assigned to Dist B's vendedor) with own password -> 200
      const moveAtoBRes = await fetch(
        `${baseUrl}/api/leads/${encodeURIComponent(leadDistA.id)}/reassign`,
        {
          method: 'POST',
          headers: cipHeaders,
          body: JSON.stringify({
            adminPassword: CIPRIAN_PASS,
            leaderAccountId: distB.id,
            ownerVendedorAccountId: vendDistB.id,
          }),
        }
      );
      assert.strictEqual(moveAtoBRes.status, 200);
      const moveAtoBBody = await moveAtoBRes.json();
      assert.strictEqual(moveAtoBBody.ok, true);
      assert.strictEqual(moveAtoBBody.lead.leaderAccountId, distB.id);
      assert.strictEqual(moveAtoBBody.lead.ownerVendedorAccountId, vendDistB.id);

      // Verify Dist B now sees the transferred lead in their own GET /api/state
      const distBState = await (
        await fetch(`${baseUrl}/api/state`, { headers: { Authorization: `Bearer ${distBToken}` } })
      ).json();
      assert.ok(
        distBState.leads.some((l) => l.id === leadDistA.id),
        'Distribuidor B must immediately see the lead transferred from Distribuidor A'
      );

      // 6) Enabled Propietario moves lead FROM Propietario (default) -> Distribuidor A with own password -> 200
      const movePropToARes = await fetch(
        `${baseUrl}/api/leads/${encodeURIComponent(leadProp.id)}/reassign`,
        {
          method: 'POST',
          headers: cipHeaders,
          body: JSON.stringify({
            adminPassword: CIPRIAN_PASS,
            leaderAccountId: distA.id,
            ownerVendedorAccountId: null,
            referrerId: null,
          }),
        }
      );
      assert.strictEqual(movePropToARes.status, 200);
      assert.strictEqual((await movePropToARes.json()).lead.leaderAccountId, distA.id);

      // 7) Enabled Propietario STILL gets 403 trying to touch another Propietario (KevinyKaren) or KevinyKaren's Distribuidor!
      const touchKevinLead = await fetch(
        `${baseUrl}/api/leads/${encodeURIComponent(leadKevin.id)}/reassign`,
        {
          method: 'POST',
          headers: cipHeaders,
          body: JSON.stringify({
            adminPassword: CIPRIAN_PASS,
            leaderAccountId: distA.id,
          }),
        }
      );
      assert.strictEqual(touchKevinLead.status, 403);

      const moveToKevin = await fetch(
        `${baseUrl}/api/leads/${encodeURIComponent(leadProp.id)}/reassign`,
        {
          method: 'POST',
          headers: cipHeaders,
          body: JSON.stringify({
            adminPassword: CIPRIAN_PASS,
            leaderAccountId: 'adm-kevin-legacy',
          }),
        }
      );
      assert.strictEqual(moveToKevin.status, 403);

      const moveToKevinDist = await fetch(
        `${baseUrl}/api/leads/${encodeURIComponent(leadProp.id)}/reassign`,
        {
          method: 'POST',
          headers: cipHeaders,
          body: JSON.stringify({
            adminPassword: CIPRIAN_PASS,
            leaderAccountId: distDeKevin.id,
          }),
        }
      );
      assert.strictEqual(moveToKevinDist.status, 403);

      // 8) Demoting a Propietario -> Distribuidor clears authorizedCrossDistribuidorTransferIds automatically
      const liderAi = aiAccList.find((a) => a.username === 'LiderPorAiMgr');
      assert.ok(liderAi && liderAi.role === 'lider');
      const enableLiderAi = await fetch(
        `${baseUrl}/api/ai-manager/accounts/${encodeURIComponent(liderAi.id)}/cross-distribuidor-transfer-auth`,
        {
          method: 'PATCH',
          headers: aiHeaders,
          body: JSON.stringify({ authorized: true }),
        }
      );
      assert.strictEqual(enableLiderAi.status, 200);
      assert.strictEqual((await enableLiderAi.json()).account.canTransferBetweenDistribuidores, true);

      const demoteLiderAi = await fetch(
        `${baseUrl}/api/ai-manager/accounts/${encodeURIComponent(liderAi.id)}/role`,
        {
          method: 'PATCH',
          headers: aiHeaders,
          body: JSON.stringify({ role: 'admin' }),
        }
      );
      assert.strictEqual(demoteLiderAi.status, 200);
      const demoteLiderAiBody = await demoteLiderAi.json();
      assert.strictEqual(demoteLiderAiBody.account.canTransferBetweenDistribuidores, false);
      assert.strictEqual(
        (demoteLiderAiBody.state.settings.processControls.authorizedCrossDistribuidorTransferIds || []).includes(
          liderAi.id
        ),
        false,
        'Demoting Propietario -> Distribuidor must remove ID from authorizedCrossDistribuidorTransferIds'
      );

      // 9) REVOKED (disabled again by AI Manager): Propietario immediately gets 403 again and loses cross-dist state visibility
      const revokeRes = await fetch(
        `${baseUrl}/api/ai-manager/accounts/default/cross-distribuidor-transfer-auth`,
        {
          method: 'PATCH',
          headers: aiHeaders,
          body: JSON.stringify({ authorized: false }),
        }
      );
      assert.strictEqual(revokeRes.status, 200);
      const revokeBody = await revokeRes.json();
      assert.strictEqual(revokeBody.account.canTransferBetweenDistribuidores, false);
      assert.strictEqual(revokeBody.authorizedCrossDistribuidorTransferIds.includes('default'), false);

      const stateRevoked = await (
        await fetch(`${baseUrl}/api/state`, { headers: cipHeaders })
      ).json();
      assert.strictEqual(
        stateRevoked.leads.some((l) => l.id === leadDistA.id || l.id === leadProp.id),
        false,
        'Revoked Propietario must immediately return to strict single-org lead scoping'
      );

      const blockedAfterRevoke = await fetch(
        `${baseUrl}/api/leads/${encodeURIComponent(leadProp.id)}/reassign`,
        {
          method: 'POST',
          headers: cipHeaders,
          body: JSON.stringify({
            adminPassword: CIPRIAN_PASS,
            leaderAccountId: distB.id,
          }),
        }
      );
      assert.strictEqual(blockedAfterRevoke.status, 403);
    });
  });
});
