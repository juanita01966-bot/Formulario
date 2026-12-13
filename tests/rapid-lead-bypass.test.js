import test, { describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const TEST_STORE_FILE = path.join(
  os.tmpdir(),
  `royal-rapid-lead-bypass-store-${process.pid}-${Date.now()}.json`
);
const TEST_AUTH_FILE = path.join(
  os.tmpdir(),
  `royal-rapid-lead-bypass-auth-${process.pid}-${Date.now()}.json`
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
const ADMIN_CIPRIAN_PASS = 'AdminMaster2026@';
const ADMIN_CIPRIAN_PIN = '1966';

const {
  default: app,
  DEFAULT_PROCESS_CONTROLS,
  sanitizeProcessControls,
  sanitizeProcessControlsForRole,
  isDefaultRapidLeadBypassVendedorAccount,
  isVendedorRapidLeadBypassEnabled,
  resolveRapidLeadBypassVendedor,
  isRapidLeadBypassHiddenAlert,
  filterSecurityAlertsForRole,
  resetFraudTrackers,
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
  assert.ok(answer, `Missing test answer for ${d1.securityChallenge.questionId}`);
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
  assert.strictEqual(step1.status, 200, `Expected 200 step1 for ${username}`);
  const d1 = await step1.json();
  assert.strictEqual(d1.requiresPin, true);
  const step2 = await fetch(`${baseUrl}/api/auth/verify-pin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ preAuthToken: d1.preAuthToken, pin }),
  });
  assert.strictEqual(step2.status, 200, `Expected 200 step2 PIN for ${username}`);
  return step2.json();
}

async function loginDirect(baseUrl, username, password) {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  assert.strictEqual(res.status, 200, `Expected 200 direct login for ${username}`);
  return res.json();
}

let phoneSeq = 1000;
function nextUniquePhone(prefix = '555') {
  phoneSeq += 1;
  return `${prefix}382${String(phoneSeq).padStart(4, '0')}`;
}

async function createLeadRequest(baseUrl, { token = null, ip, visitorId, body }) {
  const headers = {
    'Content-Type': 'application/json',
    'x-forwarded-for': ip,
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return fetch(`${baseUrl}/api/leads`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      address: 'Calle Prueba 123',
      acceptedTerms: true,
      visitorId,
      ...body,
    }),
  });
}

describe('Rapid-Lead Alert Bypass (Kevin & Karen default + AI Manager configurable)', () => {
  let server;
  let baseUrl;
  let aiToken;
  let adminCiprianToken;
  let adminCiprianId;
  let kevinLiderToken;
  let kevinLiderId;
  let subDistToken;
  let subDistId;
  let kevinVendedor;
  let kevinVendedorToken;
  let karenVendedor;
  let karenVendedorToken;
  let waniaVendedor;
  let waniaVendedorToken;
  let distRegularVendedor;
  let distRegularVendedorToken;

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

    const ciprianLogin = await loginAdmin2FA(
      baseUrl,
      'AdminCiprian',
      ADMIN_CIPRIAN_PASS,
      ADMIN_CIPRIAN_PIN
    );
    adminCiprianToken = ciprianLogin.sessionToken;
    adminCiprianId = ciprianLogin.userId;

    // Create Propietario KevinyKaren (role: lider — MUST NEVER be auto-bypassed as vendedor!)
    const createLiderRes = await fetch(`${baseUrl}/api/accounts`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${aiToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        username: 'KevinyKaren',
        displayName: 'Kevin y Karen Propietario',
        role: 'lider',
        tag: 'KEVINYKAREN-PROP',
        password: 'KevinLiderPass2026!',
        confirmPassword: 'KevinLiderPass2026!',
        pin: '4821',
      }),
    });
    assert.strictEqual(createLiderRes.status, 201);
    const createdLider = (await createLiderRes.json()).account;
    kevinLiderId = createdLider.id;
    kevinLiderToken = (
      await loginAdmin2FA(baseUrl, 'KevinyKaren', 'KevinLiderPass2026!', '4821')
    ).sessionToken;

    // Create subordinate Distribuidor under KevinyKaren
    const createDistRes = await fetch(`${baseUrl}/api/accounts`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${aiToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        username: 'DistSubBypass',
        displayName: 'Distribuidor Subordinado',
        role: 'admin',
        tag: 'DIST-SUB-BYPASS',
        leaderAccountId: kevinLiderId,
        password: 'DistSubPass2026!',
        confirmPassword: 'DistSubPass2026!',
        pin: '5511',
      }),
    });
    assert.strictEqual(createDistRes.status, 201);
    const createdDist = (await createDistRes.json()).account;
    subDistId = createdDist.id;
    subDistToken = (
      await loginAdmin2FA(baseUrl, 'DistSubBypass', 'DistSubPass2026!', '5511')
    ).sessionToken;

    // Create Kevin Vendedor under KevinyKaren Propietario
    const createKevinRes = await fetch(`${baseUrl}/api/accounts`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${aiToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        username: 'kevin_ventas',
        displayName: 'Kevin Ventas',
        role: 'vendedor',
        tag: 'VEND-KEVIN',
        leaderAccountId: kevinLiderId,
        password: 'KevinVendPass2026!',
        confirmPassword: 'KevinVendPass2026!',
      }),
    });
    assert.strictEqual(createKevinRes.status, 201);
    kevinVendedor = (await createKevinRes.json()).account;
    kevinVendedorToken = (
      await loginDirect(baseUrl, 'kevin_ventas', 'KevinVendPass2026!')
    ).sessionToken;

    // Create Karen Vendedor under subordinate Distribuidor DistSubBypass (under KevinyKaren!)
    const createKarenRes = await fetch(`${baseUrl}/api/accounts`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${aiToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        username: 'karen_ciprian',
        displayName: 'Káren Ciprian',
        role: 'vendedor',
        tag: 'KAREN01',
        leaderAccountId: subDistId,
        password: 'KarenVendPass2026!',
        confirmPassword: 'KarenVendPass2026!',
      }),
    });
    assert.strictEqual(createKarenRes.status, 201);
    karenVendedor = (await createKarenRes.json()).account;
    karenVendedorToken = (
      await loginDirect(baseUrl, 'karen_ciprian', 'KarenVendPass2026!')
    ).sessionToken;

    // Create regular Vendedor Wania under AdminCiprian
    const createWaniaRes = await fetch(`${baseUrl}/api/accounts`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${aiToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        username: 'wania_ventas',
        displayName: 'Wania Asesora',
        role: 'vendedor',
        tag: 'WANIA',
        leaderAccountId: adminCiprianId,
        password: 'WaniaVendPass2026!',
        confirmPassword: 'WaniaVendPass2026!',
      }),
    });
    assert.strictEqual(createWaniaRes.status, 201);
    waniaVendedor = (await createWaniaRes.json()).account;
    waniaVendedorToken = (
      await loginDirect(baseUrl, 'wania_ventas', 'WaniaVendPass2026!')
    ).sessionToken;

    // Create regular Vendedor under DistSubBypass to prove normal subordinate alerts DO reach DistSub & KevinyKaren
    const createDistRegRes = await fetch(`${baseUrl}/api/accounts`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${aiToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        username: 'carlos_sub',
        displayName: 'Carlos Sub',
        role: 'vendedor',
        tag: 'CARLOS-SUB',
        leaderAccountId: subDistId,
        password: 'CarlosSubPass2026!',
        confirmPassword: 'CarlosSubPass2026!',
      }),
    });
    assert.strictEqual(createDistRegRes.status, 201);
    distRegularVendedor = (await createDistRegRes.json()).account;
    distRegularVendedorToken = (
      await loginDirect(baseUrl, 'carlos_sub', 'CarlosSubPass2026!')
    ).sessionToken;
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
        // Ignore cleanup errors
      }
    }
  });

  describe('1. Unit helpers, matching rules, role sanitization & retroactive filtering', () => {
    test('isDefaultRapidLeadBypassVendedorAccount matches ONLY vendedor accounts matching Kevin or Karen', () => {
      assert.strictEqual(
        isDefaultRapidLeadBypassVendedorAccount({
          id: 'v1',
          role: 'vendedor',
          username: 'kevin',
          displayName: 'Asesor 1',
          tag: 'A1',
        }),
        true
      );
      assert.strictEqual(
        isDefaultRapidLeadBypassVendedorAccount({
          id: 'v2',
          role: 'vendedor',
          username: 'user2',
          displayName: 'Káren Ciprian',
          tag: 'C2',
        }),
        true
      );
      assert.strictEqual(
        isDefaultRapidLeadBypassVendedorAccount({
          id: 'v3',
          role: 'vendedor',
          username: 'asesor3',
          displayName: 'Asesor 3',
          tag: 'VEND-KEVIN',
        }),
        true
      );
      assert.strictEqual(
        isDefaultRapidLeadBypassVendedorAccount({
          id: 'v4',
          role: 'vendedor',
          username: 'asesor4',
          displayName: 'Asesor 4',
          tag: 'KAREN01',
        }),
        true
      );

      // Non-vendedor roles MUST NEVER match (even KevinyKaren lider!)
      for (const role of ['lider', 'admin', 'telemarketing', 'ai_manager']) {
        assert.strictEqual(
          isDefaultRapidLeadBypassVendedorAccount({
            id: `non-v-${role}`,
            role,
            username: 'KevinyKaren',
            displayName: 'Kevin y Karen',
            tag: 'KEVIN-KAREN',
          }),
          false,
          `Role ${role} must never match default vendedor bypass`
        );
      }

      // Unrelated vendedores MUST NOT match
      assert.strictEqual(
        isDefaultRapidLeadBypassVendedorAccount({
          id: 'v-wania',
          role: 'vendedor',
          username: 'wania',
          displayName: 'Wania Ventas',
          tag: 'WANIA',
        }),
        false
      );
    });

    test('isVendedorRapidLeadBypassEnabled respects disabled/enabled overrides and role checks', () => {
      const kevinAcc = { id: 'v-kevin', role: 'vendedor', username: 'kevin', displayName: 'Kevin', tag: 'KEVIN' };
      const waniaAcc = { id: 'v-wania', role: 'vendedor', username: 'wania', displayName: 'Wania', tag: 'WANIA' };
      const liderAcc = { id: 'l-kk', role: 'lider', username: 'KevinyKaren', displayName: 'Kevin y Karen', tag: 'KK' };

      assert.strictEqual(isVendedorRapidLeadBypassEnabled(kevinAcc, DEFAULT_PROCESS_CONTROLS), true);
      assert.strictEqual(isVendedorRapidLeadBypassEnabled(waniaAcc, DEFAULT_PROCESS_CONTROLS), false);
      assert.strictEqual(
        isVendedorRapidLeadBypassEnabled(liderAcc, {
          rapidLeadBypassAccountIds: ['l-kk'],
          rapidLeadBypassDisabledAccountIds: [],
        }),
        false
      );
      assert.strictEqual(
        isVendedorRapidLeadBypassEnabled(kevinAcc, {
          rapidLeadBypassAccountIds: ['v-kevin'],
          rapidLeadBypassDisabledAccountIds: ['v-kevin'],
        }),
        false,
        'Disabled list must override enabled list and default'
      );
      assert.strictEqual(
        isVendedorRapidLeadBypassEnabled(waniaAcc, {
          rapidLeadBypassAccountIds: ['v-wania'],
          rapidLeadBypassDisabledAccountIds: [],
        }),
        true
      );
    });

    test('sanitizeProcessControlsForRole exposes bypass arrays ONLY to ai_manager', () => {
      const fullControls = sanitizeProcessControls({
        rapidLeadBypassAccountIds: ['v-1', 'v-2'],
        rapidLeadBypassDisabledAccountIds: ['v-3'],
      });
      assert.deepStrictEqual(fullControls.rapidLeadBypassAccountIds, ['v-1', 'v-2']);
      assert.deepStrictEqual(fullControls.rapidLeadBypassDisabledAccountIds, ['v-3']);

      const forAi = sanitizeProcessControlsForRole(fullControls, { role: 'ai_manager', userId: 'ai-manager-juan' });
      assert.deepStrictEqual(forAi.rapidLeadBypassAccountIds, ['v-1', 'v-2']);
      assert.deepStrictEqual(forAi.rapidLeadBypassDisabledAccountIds, ['v-3']);

      for (const sess of [
        { role: 'lider', userId: 'lider-1' },
        { role: 'admin', userId: 'admin-1' },
        { role: 'vendedor', userId: 'v-1' },
        { role: 'telemarketing', userId: 't-1' },
        null,
      ]) {
        const scoped = sanitizeProcessControlsForRole(fullControls, sess);
        assert.deepStrictEqual(scoped.rapidLeadBypassAccountIds, []);
        assert.deepStrictEqual(scoped.rapidLeadBypassDisabledAccountIds, []);
      }
    });

    test('resolveRapidLeadBypassVendedor checks session -> matchedVendedor -> resolvedOwnerVendedorAccountId', () => {
      const accounts = [kevinVendedor, waniaVendedor];
      const bySession = resolveRapidLeadBypassVendedor({
        session: { role: 'vendedor', userId: kevinVendedor.id },
        accounts,
        processControls: DEFAULT_PROCESS_CONTROLS,
      });
      assert.strictEqual(bySession?.id, kevinVendedor.id);

      const byOwner = resolveRapidLeadBypassVendedor({
        session: null,
        matchedVendedor: null,
        resolvedOwnerVendedorAccountId: kevinVendedor.id,
        accounts,
        processControls: DEFAULT_PROCESS_CONTROLS,
      });
      assert.strictEqual(byOwner?.id, kevinVendedor.id);

      const nonBypass = resolveRapidLeadBypassVendedor({
        session: { role: 'vendedor', userId: waniaVendedor.id },
        accounts,
        processControls: DEFAULT_PROCESS_CONTROLS,
      });
      assert.strictEqual(nonBypass, null);
    });

    test('filterSecurityAlertsForRole retroactively hides pre-deploy rapid-lead alerts of Kevin/Karen from Propietario & Distribuidor while keeping them visible to AI Manager', () => {
      const preDeployAlert = {
        id: 'sec-predeploy-karen',
        code: 'velocity_ip_burst',
        severity: 'critical',
        category: 'qr_abuse',
        title: 'Pre-deploy velocity burst',
        description: 'Legacy alert without metadata.rapidLeadBypass',
        actorRole: 'public',
        actorName: 'Prospecto Predeploy',
        actorTag: 'KAREN01',
        referralCode: 'KAREN01',
        leaderAccountId: subDistId,
        metadata: { leadsIn30m: 3 },
      };
      const fakeStore = {
        settings: { processControls: DEFAULT_PROCESS_CONTROLS },
        leads: [],
        referrers: [],
      };
      const accounts = [
        { id: kevinLiderId, role: 'lider', username: 'KevinyKaren', displayName: 'Kevin y Karen' },
        { id: subDistId, role: 'admin', username: 'DistSubBypass', leaderAccountId: kevinLiderId },
        karenVendedor,
      ];

      assert.strictEqual(isRapidLeadBypassHiddenAlert(preDeployAlert, accounts, fakeStore), true);

      const aiVisible = filterSecurityAlertsForRole(
        [preDeployAlert],
        { role: 'ai_manager', userId: 'ai-manager-juan' },
        accounts,
        fakeStore
      );
      assert.strictEqual(aiVisible.length, 1);

      const propVisible = filterSecurityAlertsForRole(
        [preDeployAlert],
        { role: 'lider', userId: kevinLiderId },
        accounts,
        fakeStore
      );
      assert.strictEqual(propVisible.length, 0);

      const distVisible = filterSecurityAlertsForRole(
        [preDeployAlert],
        { role: 'admin', userId: subDistId },
        accounts,
        fakeStore
      );
      assert.strictEqual(distVisible.length, 0);
    });
  });

  describe('2. Kevin (manual) & Karen (QR/referral under subordinate Distribuidor) silent bypass', () => {
    let kevinRapidAlertIds = [];
    let karenRapidAlertIds = [];

    test('Kevin manual rapid leads fire BOTH same_device_multi_lead & velocity_ip_burst for AI Manager ONLY; ZERO visible to Propietarios/Distribuidor', async () => {
      const ip = '198.51.100.21';
      const visitorId = 'vis-kevin-manual-01';

      for (let i = 1; i <= 3; i += 1) {
        const res = await createLeadRequest(baseUrl, {
          token: kevinVendedorToken,
          ip,
          visitorId,
          body: {
            name: `Prospecto Kevin Manual ${i}`,
            phone: nextUniquePhone('551'),
          },
        });
        assert.strictEqual(res.status, 201, `Expected 201 for Kevin manual lead ${i}`);
      }

      // AI Manager MUST see BOTH same_device_multi_lead and velocity_ip_burst with rapidLeadBypass metadata
      const [aiAlertsRes, aiStateRes] = await Promise.all([
        fetch(`${baseUrl}/api/security/alerts`, { headers: { Authorization: `Bearer ${aiToken}` } }),
        fetch(`${baseUrl}/api/state`, { headers: { Authorization: `Bearer ${aiToken}` } }),
      ]);
      assert.strictEqual(aiAlertsRes.status, 200);
      assert.strictEqual(aiStateRes.status, 200);
      const aiAlerts = (await aiAlertsRes.json()).alerts;
      const aiStateAlerts = (await aiStateRes.json()).securityAlerts;

      const kevinDeviceAlerts = aiAlerts.filter(
        (a) => a.code === 'same_device_multi_lead' && a.metadata?.visitorId === visitorId
      );
      const kevinVelocityAlerts = aiAlerts.filter(
        (a) => a.code === 'velocity_ip_burst' && a.metadata?.visitorId === visitorId
      );
      assert.ok(kevinDeviceAlerts.length >= 1, 'AI Manager must see Kevin same_device_multi_lead');
      assert.ok(kevinVelocityAlerts.length >= 1, 'AI Manager must see Kevin velocity_ip_burst');
      for (const a of [...kevinDeviceAlerts, ...kevinVelocityAlerts]) {
        assert.strictEqual(a.metadata?.rapidLeadBypass, true);
        assert.strictEqual(a.metadata?.hiddenFromLeader, true);
        assert.strictEqual(a.metadata?.bypassVendedorId, kevinVendedor.id);
        assert.strictEqual(a.leaderAccountId, kevinLiderId);
        assert.ok(aiStateAlerts.some((sa) => sa.id === a.id), 'Alert must also appear in AI Manager GET /api/state');
      }
      kevinRapidAlertIds = [...kevinDeviceAlerts, ...kevinVelocityAlerts].map((a) => a.id);

      // Propietarios (KevinyKaren AND AdminCiprian) & Distribuidor see ZERO of Kevin's rapid-lead alerts
      for (const [label, tok] of [
        ['KevinyKaren', kevinLiderToken],
        ['AdminCiprian', adminCiprianToken],
        ['DistSubBypass', subDistToken],
      ]) {
        const [aRes, sRes] = await Promise.all([
          fetch(`${baseUrl}/api/security/alerts`, { headers: { Authorization: `Bearer ${tok}` } }),
          fetch(`${baseUrl}/api/state`, { headers: { Authorization: `Bearer ${tok}` } }),
        ]);
        assert.strictEqual(aRes.status, 200);
        assert.strictEqual(sRes.status, 200);
        const listA = (await aRes.json()).alerts;
        const listS = (await sRes.json()).securityAlerts;
        assert.strictEqual(
          listA.filter((a) => kevinRapidAlertIds.includes(a.id)).length,
          0,
          `${label} must see ZERO of Kevin rapid-lead alerts in /api/security/alerts`
        );
        assert.strictEqual(
          listS.filter((a) => kevinRapidAlertIds.includes(a.id)).length,
          0,
          `${label} must see ZERO of Kevin rapid-lead alerts in /api/state`
        );
      }

      // Direct PATCH on bypassed alert ID by Propietario must return 404
      const probePatch = await fetch(`${baseUrl}/api/security/alerts/${kevinRapidAlertIds[0]}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${kevinLiderToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'reviewed' }),
      });
      assert.strictEqual(probePatch.status, 404);
    });

    test('Karen QR/referral public rapid leads (under subordinate Distribuidor) fire BOTH alerts for AI Manager ONLY; ZERO visible to Distribuidor AND supervising Propietario', async () => {
      const ip = '198.51.100.22';
      const visitorId = 'vis-karen-qr-01';

      for (let i = 1; i <= 3; i += 1) {
        const res = await createLeadRequest(baseUrl, {
          token: null,
          ip,
          visitorId,
          body: {
            name: `Prospecto Karen QR ${i}`,
            phone: nextUniquePhone('552'),
            referralCode: 'KAREN01',
          },
        });
        assert.strictEqual(res.status, 201, `Expected 201 for Karen QR lead ${i}`);
      }

      const [aiAlertsRes, aiStateRes] = await Promise.all([
        fetch(`${baseUrl}/api/security/alerts`, { headers: { Authorization: `Bearer ${aiToken}` } }),
        fetch(`${baseUrl}/api/state`, { headers: { Authorization: `Bearer ${aiToken}` } }),
      ]);
      const aiAlerts = (await aiAlertsRes.json()).alerts;
      const aiStateAlerts = (await aiStateRes.json()).securityAlerts;

      const karenDeviceAlerts = aiAlerts.filter(
        (a) => a.code === 'same_device_multi_lead' && a.metadata?.visitorId === visitorId
      );
      const karenVelocityAlerts = aiAlerts.filter(
        (a) => a.code === 'velocity_ip_burst' && a.metadata?.visitorId === visitorId
      );
      assert.ok(karenDeviceAlerts.length >= 1, 'AI Manager must see Karen same_device_multi_lead');
      assert.ok(karenVelocityAlerts.length >= 1, 'AI Manager must see Karen velocity_ip_burst');
      for (const a of [...karenDeviceAlerts, ...karenVelocityAlerts]) {
        assert.strictEqual(a.metadata?.rapidLeadBypass, true);
        assert.strictEqual(a.metadata?.hiddenFromLeader, true);
        assert.strictEqual(a.metadata?.bypassVendedorId, karenVendedor.id);
        assert.strictEqual(a.leaderAccountId, subDistId);
        assert.ok(aiStateAlerts.some((sa) => sa.id === a.id));
      }
      karenRapidAlertIds = [...karenDeviceAlerts, ...karenVelocityAlerts].map((a) => a.id);

      // Even though KevinyKaren supervises DistSubBypass (forensic supervision), Karen's bypassed rapid-lead alerts MUST NOT appear!
      for (const [label, tok] of [
        ['DistSubBypass (direct Distribuidor)', subDistToken],
        ['KevinyKaren (supervising Propietario)', kevinLiderToken],
        ['AdminCiprian (other Propietario)', adminCiprianToken],
      ]) {
        const [aRes, sRes] = await Promise.all([
          fetch(`${baseUrl}/api/security/alerts`, { headers: { Authorization: `Bearer ${tok}` } }),
          fetch(`${baseUrl}/api/state`, { headers: { Authorization: `Bearer ${tok}` } }),
        ]);
        const listA = (await aRes.json()).alerts;
        const listS = (await sRes.json()).securityAlerts;
        assert.strictEqual(
          listA.filter((a) => karenRapidAlertIds.includes(a.id)).length,
          0,
          `${label} must see ZERO of Karen rapid-lead alerts in /api/security/alerts`
        );
        assert.strictEqual(
          listS.filter((a) => karenRapidAlertIds.includes(a.id)).length,
          0,
          `${label} must see ZERO of Karen rapid-lead alerts in /api/state`
        );
      }
    });
  });

  describe('3. Regular non-bypassed vendedores DO notify Propietario, Distribuidor & AI Manager', () => {
    test('Wania rapid leads notify AdminCiprian & AI Manager; Carlos (under DistSubBypass) notifies DistSubBypass, KevinyKaren & AI Manager', async () => {
      // Wania under AdminCiprian
      const waniaIp = '198.51.100.31';
      const waniaVisitor = 'vis-wania-regular-01';
      for (let i = 1; i <= 3; i += 1) {
        const res = await createLeadRequest(baseUrl, {
          token: waniaVendedorToken,
          ip: waniaIp,
          visitorId: waniaVisitor,
          body: {
            name: `Prospecto Wania ${i}`,
            phone: nextUniquePhone('553'),
          },
        });
        assert.strictEqual(res.status, 201);
      }

      const [ciprianAlertsRes, ciprianStateRes, aiAlertsRes] = await Promise.all([
        fetch(`${baseUrl}/api/security/alerts`, { headers: { Authorization: `Bearer ${adminCiprianToken}` } }),
        fetch(`${baseUrl}/api/state`, { headers: { Authorization: `Bearer ${adminCiprianToken}` } }),
        fetch(`${baseUrl}/api/security/alerts`, { headers: { Authorization: `Bearer ${aiToken}` } }),
      ]);
      const ciprianAlerts = (await ciprianAlertsRes.json()).alerts;
      const ciprianStateAlerts = (await ciprianStateRes.json()).securityAlerts;
      const aiAlerts = (await aiAlertsRes.json()).alerts;

      for (const code of ['same_device_multi_lead', 'velocity_ip_burst']) {
        assert.ok(
          ciprianAlerts.some((a) => a.code === code && a.metadata?.visitorId === waniaVisitor),
          `AdminCiprian must see Wania ${code} in /api/security/alerts`
        );
        assert.ok(
          ciprianStateAlerts.some((a) => a.code === code && a.metadata?.visitorId === waniaVisitor),
          `AdminCiprian must see Wania ${code} in /api/state`
        );
        const aiMatch = aiAlerts.find((a) => a.code === code && a.metadata?.visitorId === waniaVisitor);
        assert.ok(aiMatch, `AI Manager must see Wania ${code}`);
        assert.notStrictEqual(aiMatch.metadata?.rapidLeadBypass, true);
      }

      // Carlos under DistSubBypass -> visible to DistSubBypass, supervising KevinyKaren, AND AI Manager
      const carlosIp = '198.51.100.32';
      const carlosVisitor = 'vis-carlos-sub-01';
      for (let i = 1; i <= 3; i += 1) {
        const res = await createLeadRequest(baseUrl, {
          token: distRegularVendedorToken,
          ip: carlosIp,
          visitorId: carlosVisitor,
          body: {
            name: `Prospecto Carlos Sub ${i}`,
            phone: nextUniquePhone('554'),
          },
        });
        assert.strictEqual(res.status, 201);
      }

      for (const [label, tok] of [
        ['DistSubBypass', subDistToken],
        ['KevinyKaren', kevinLiderToken],
        ['AI Manager', aiToken],
      ]) {
        const aRes = await fetch(`${baseUrl}/api/security/alerts`, {
          headers: { Authorization: `Bearer ${tok}` },
        });
        const list = (await aRes.json()).alerts;
        assert.ok(
          list.some((a) => a.code === 'same_device_multi_lead' && a.metadata?.visitorId === carlosVisitor),
          `${label} must see Carlos same_device_multi_lead`
        );
        assert.ok(
          list.some((a) => a.code === 'velocity_ip_burst' && a.metadata?.visitorId === carlosVisitor),
          `${label} must see Carlos velocity_ip_burst`
        );
      }
    });
  });

  describe('4. Non-velocity fraud alerts (duplicate_phone_attempt) are NEVER bypassed on Kevin/Karen', () => {
    test('duplicate_phone_attempt on Kevin and Karen remains visible to Propietario, Distribuidor & AI Manager', async () => {
      const kevinDupPhone = nextUniquePhone('556');
      const r1 = await createLeadRequest(baseUrl, {
        token: kevinVendedorToken,
        ip: '198.51.100.41',
        visitorId: 'vis-kevin-dup-1',
        body: { name: 'Cliente Kevin Orig', phone: kevinDupPhone },
      });
      assert.strictEqual(r1.status, 201);

      const r2 = await createLeadRequest(baseUrl, {
        token: kevinVendedorToken,
        ip: '198.51.100.42',
        visitorId: 'vis-kevin-dup-2',
        body: { name: 'Cliente Kevin Dup', phone: kevinDupPhone },
      });
      assert.strictEqual(r2.status, 409);

      const karenDupPhone = nextUniquePhone('557');
      const k1 = await createLeadRequest(baseUrl, {
        token: null,
        ip: '198.51.100.43',
        visitorId: 'vis-karen-dup-1',
        body: { name: 'Cliente Karen Orig', phone: karenDupPhone, referralCode: 'KAREN01' },
      });
      assert.strictEqual(k1.status, 201);

      const k2 = await createLeadRequest(baseUrl, {
        token: null,
        ip: '198.51.100.44',
        visitorId: 'vis-karen-dup-2',
        body: { name: 'Cliente Karen Dup', phone: karenDupPhone, referralCode: 'KAREN01' },
      });
      assert.strictEqual(k2.status, 409);

      const [propAlerts, distAlerts, aiAlerts] = await Promise.all([
        fetch(`${baseUrl}/api/security/alerts`, { headers: { Authorization: `Bearer ${kevinLiderToken}` } }).then((r) => r.json()),
        fetch(`${baseUrl}/api/security/alerts`, { headers: { Authorization: `Bearer ${subDistToken}` } }).then((r) => r.json()),
        fetch(`${baseUrl}/api/security/alerts`, { headers: { Authorization: `Bearer ${aiToken}` } }).then((r) => r.json()),
      ]);

      const kevinDupProp = propAlerts.alerts.find(
        (a) => a.code === 'duplicate_phone_attempt' && a.metadata?.attemptedName === 'Cliente Kevin Dup'
      );
      const karenDupProp = propAlerts.alerts.find(
        (a) => a.code === 'duplicate_phone_attempt' && a.metadata?.attemptedName === 'Cliente Karen Dup'
      );
      const karenDupDist = distAlerts.alerts.find(
        (a) => a.code === 'duplicate_phone_attempt' && a.metadata?.attemptedName === 'Cliente Karen Dup'
      );
      const kevinDupAi = aiAlerts.alerts.find(
        (a) => a.code === 'duplicate_phone_attempt' && a.metadata?.attemptedName === 'Cliente Kevin Dup'
      );

      assert.ok(kevinDupProp, 'Propietario KevinyKaren MUST see Kevin duplicate_phone_attempt');
      assert.ok(karenDupProp, 'Propietario KevinyKaren MUST see Karen duplicate_phone_attempt');
      assert.ok(karenDupDist, 'Distribuidor DistSubBypass MUST see Karen duplicate_phone_attempt');
      assert.ok(kevinDupAi, 'AI Manager MUST see Kevin duplicate_phone_attempt');
      assert.notStrictEqual(kevinDupAi.metadata?.rapidLeadBypass, true);
    });
  });

  describe('5. PATCH /api/ai-manager/accounts/:id/rapid-lead-bypass & live toggle behavior', () => {
    test('Enforces 401/403 RBAC, 400 validation, and 404 unknown account', async () => {
      // Unauthenticated -> 401
      const unauth = await fetch(`${baseUrl}/api/ai-manager/accounts/${kevinVendedor.id}/rapid-lead-bypass`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: false }),
      });
      assert.strictEqual(unauth.status, 401);

      // Non-AI-Manager roles -> 403
      for (const tok of [kevinLiderToken, adminCiprianToken, subDistToken, kevinVendedorToken]) {
        const res = await fetch(`${baseUrl}/api/ai-manager/accounts/${kevinVendedor.id}/rapid-lead-bypass`, {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${tok}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ enabled: false }),
        });
        assert.strictEqual(res.status, 403);
      }

      // Non-boolean body -> 400
      const badBody = await fetch(`${baseUrl}/api/ai-manager/accounts/${kevinVendedor.id}/rapid-lead-bypass`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${aiToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ enabled: 'yes' }),
      });
      assert.strictEqual(badBody.status, 400);

      // Nonexistent account -> 404
      const notFound = await fetch(`${baseUrl}/api/ai-manager/accounts/acc-does-not-exist/rapid-lead-bypass`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${aiToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ enabled: true }),
      });
      assert.strictEqual(notFound.status, 404);

      // Non-vendedor target (Propietario & Distribuidor) -> 400
      for (const nonVendId of [kevinLiderId, subDistId]) {
        const nonVendRes = await fetch(`${baseUrl}/api/ai-manager/accounts/${nonVendId}/rapid-lead-bypass`, {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${aiToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ enabled: true }),
        });
        assert.strictEqual(nonVendRes.status, 400);
      }
    });

    test('Turning OFF Kevin default bypass restores Propietario visibility; turning ON Wania activates silent bypass', async () => {
      // Turn OFF Kevin's default bypass
      const disableKevinRes = await fetch(
        `${baseUrl}/api/ai-manager/accounts/${kevinVendedor.id}/rapid-lead-bypass`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${aiToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ enabled: false }),
        }
      );
      assert.strictEqual(disableKevinRes.status, 200);
      const disableKevinJson = await disableKevinRes.json();
      assert.strictEqual(disableKevinJson.ok, true);
      assert.strictEqual(disableKevinJson.account.rapidLeadAlertBypass, false);
      assert.ok(disableKevinJson.rapidLeadBypassDisabledAccountIds.includes(kevinVendedor.id));
      assert.ok(!disableKevinJson.rapidLeadBypassAccountIds.includes(kevinVendedor.id));

      // Now Kevin creates 3 rapid leads -> Propietario KevinyKaren MUST see them!
      const kevinOffIp = '198.51.100.61';
      const kevinOffVisitor = 'vis-kevin-bypass-off-01';
      for (let i = 1; i <= 3; i += 1) {
        const res = await createLeadRequest(baseUrl, {
          token: kevinVendedorToken,
          ip: kevinOffIp,
          visitorId: kevinOffVisitor,
          body: {
            name: `Prospecto Kevin Off ${i}`,
            phone: nextUniquePhone('558'),
          },
        });
        assert.strictEqual(res.status, 201);
      }

      const propAfterOff = (
        await (
          await fetch(`${baseUrl}/api/security/alerts`, {
            headers: { Authorization: `Bearer ${kevinLiderToken}` },
          })
        ).json()
      ).alerts;
      assert.ok(
        propAfterOff.some((a) => a.code === 'same_device_multi_lead' && a.metadata?.visitorId === kevinOffVisitor),
        'Turning OFF Kevin bypass must restore Propietario visibility of same_device_multi_lead'
      );
      assert.ok(
        propAfterOff.some((a) => a.code === 'velocity_ip_burst' && a.metadata?.visitorId === kevinOffVisitor),
        'Turning OFF Kevin bypass must restore Propietario visibility of velocity_ip_burst'
      );

      // Re-enable Kevin's bypass -> restores silent mode (and retroactively hides kevinOffVisitor alerts)
      const reenableKevinRes = await fetch(
        `${baseUrl}/api/ai-manager/accounts/${kevinVendedor.id}/rapid-lead-bypass`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${aiToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ enabled: true }),
        }
      );
      assert.strictEqual(reenableKevinRes.status, 200);
      const reenableKevinJson = await reenableKevinRes.json();
      assert.strictEqual(reenableKevinJson.account.rapidLeadAlertBypass, true);
      assert.ok(!reenableKevinJson.rapidLeadBypassDisabledAccountIds.includes(kevinVendedor.id));

      const propAfterReenable = (
        await (
          await fetch(`${baseUrl}/api/security/alerts`, {
            headers: { Authorization: `Bearer ${kevinLiderToken}` },
          })
        ).json()
      ).alerts;
      assert.strictEqual(
        propAfterReenable.filter((a) => a.metadata?.visitorId === kevinOffVisitor).length,
        0,
        'Re-enabling Kevin bypass must retroactively hide Kevin rapid-lead alerts from Propietario'
      );

      // Turn ON Wania's bypass
      const enableWaniaRes = await fetch(
        `${baseUrl}/api/ai-manager/accounts/${waniaVendedor.id}/rapid-lead-bypass`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${aiToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ enabled: true }),
        }
      );
      assert.strictEqual(enableWaniaRes.status, 200);
      const enableWaniaJson = await enableWaniaRes.json();
      assert.strictEqual(enableWaniaJson.account.rapidLeadAlertBypass, true);
      assert.ok(enableWaniaJson.rapidLeadBypassAccountIds.includes(waniaVendedor.id));

      // Wania submits 3 new rapid leads -> silently recorded for AI Manager ONLY; AdminCiprian sees ZERO!
      const waniaOnIp = '198.51.100.62';
      const waniaOnVisitor = 'vis-wania-bypass-on-01';
      for (let i = 1; i <= 3; i += 1) {
        const res = await createLeadRequest(baseUrl, {
          token: waniaVendedorToken,
          ip: waniaOnIp,
          visitorId: waniaOnVisitor,
          body: {
            name: `Prospecto Wania Bypass ${i}`,
            phone: nextUniquePhone('559'),
          },
        });
        assert.strictEqual(res.status, 201);
      }

      const [ciprianAfterWaniaOn, aiAfterWaniaOn] = await Promise.all([
        fetch(`${baseUrl}/api/security/alerts`, { headers: { Authorization: `Bearer ${adminCiprianToken}` } }).then((r) => r.json()),
        fetch(`${baseUrl}/api/security/alerts`, { headers: { Authorization: `Bearer ${aiToken}` } }).then((r) => r.json()),
      ]);
      assert.strictEqual(
        ciprianAfterWaniaOn.alerts.filter((a) => a.metadata?.visitorId === waniaOnVisitor).length,
        0,
        'AdminCiprian must see ZERO of Wania rapid-lead alerts once bypass is enabled'
      );
      assert.ok(
        aiAfterWaniaOn.alerts.some(
          (a) =>
            a.code === 'same_device_multi_lead' &&
            a.metadata?.visitorId === waniaOnVisitor &&
            a.metadata?.rapidLeadBypass === true
        ),
        'AI Manager must see Wania bypassed same_device_multi_lead'
      );
      assert.ok(
        aiAfterWaniaOn.alerts.some(
          (a) =>
            a.code === 'velocity_ip_burst' &&
            a.metadata?.visitorId === waniaOnVisitor &&
            a.metadata?.rapidLeadBypass === true
        ),
        'AI Manager must see Wania bypassed velocity_ip_burst'
      );
    });
  });

  describe('6. Zero leakage of rapidLeadAlertBypass, processControls lists & activity logs to non-AI-Manager roles', () => {
    test('AI Manager sees hydrated flags & lists; Propietario, Distribuidor, Vendedor & public see ZERO leakage', async () => {
      // AI Manager GET /api/state & GET /api/accounts MUST contain hydrated flags and processControls lists
      const [aiState, aiAccounts] = await Promise.all([
        fetch(`${baseUrl}/api/state`, { headers: { Authorization: `Bearer ${aiToken}` } }).then((r) => r.json()),
        fetch(`${baseUrl}/api/accounts`, { headers: { Authorization: `Bearer ${aiToken}` } }).then((r) => r.json()),
      ]);
      assert.ok(aiState.settings.processControls.rapidLeadBypassAccountIds.includes(waniaVendedor.id));
      const aiKevinInState = aiState.accounts.find((a) => a.id === kevinVendedor.id);
      const aiKarenInAccounts = aiAccounts.accounts.find((a) => a.id === karenVendedor.id);
      const aiLiderInState = aiState.accounts.find((a) => a.id === kevinLiderId);
      assert.strictEqual(aiKevinInState?.rapidLeadAlertBypass, true);
      assert.strictEqual(aiKarenInAccounts?.rapidLeadAlertBypass, true);
      assert.strictEqual(aiLiderInState?.rapidLeadAlertBypass, false);
      assert.ok(
        aiState.activityLogs.some((log) => log.action === 'rapid_lead_bypass_updated'),
        'AI Manager must see rapid_lead_bypass_updated activity logs'
      );

      // Non-AI-Manager roles: ZERO leakage in /api/state, /api/accounts, /api/auth/session
      for (const [label, tok, canListAccounts] of [
        ['KevinyKaren (lider)', kevinLiderToken, true],
        ['AdminCiprian (lider)', adminCiprianToken, true],
        ['DistSubBypass (admin)', subDistToken, true],
        ['kevin_ventas (vendedor)', kevinVendedorToken, false],
        ['wania_ventas (vendedor)', waniaVendedorToken, false],
      ]) {
        const stateRes = await fetch(`${baseUrl}/api/state`, {
          headers: { Authorization: `Bearer ${tok}` },
        });
        assert.strictEqual(stateRes.status, 200);
        const state = await stateRes.json();
        assert.deepStrictEqual(
          state.settings.processControls.rapidLeadBypassAccountIds,
          [],
          `${label} must not see rapidLeadBypassAccountIds in /api/state`
        );
        assert.deepStrictEqual(
          state.settings.processControls.rapidLeadBypassDisabledAccountIds,
          [],
          `${label} must not see rapidLeadBypassDisabledAccountIds in /api/state`
        );
        for (const acc of state.accounts || []) {
          assert.strictEqual(
            'rapidLeadAlertBypass' in acc,
            false,
            `${label} must not receive rapidLeadAlertBypass on account ${acc.id} in /api/state`
          );
        }
        for (const log of state.activityLogs || []) {
          assert.notStrictEqual(
            log.action,
            'rapid_lead_bypass_updated',
            `${label} must not see rapid_lead_bypass_updated activity logs`
          );
        }

        const sessRes = await fetch(`${baseUrl}/api/auth/session`, {
          headers: { Authorization: `Bearer ${tok}` },
        });
        assert.strictEqual(sessRes.status, 200);
        const sess = await sessRes.json();
        assert.strictEqual('rapidLeadAlertBypass' in sess, false);

        if (canListAccounts) {
          const accRes = await fetch(`${baseUrl}/api/accounts`, {
            headers: { Authorization: `Bearer ${tok}` },
          });
          assert.strictEqual(accRes.status, 200);
          const accJson = await accRes.json();
          for (const acc of accJson.accounts || []) {
            assert.strictEqual(
              'rapidLeadAlertBypass' in acc,
              false,
              `${label} must not receive rapidLeadAlertBypass on account ${acc.id} in /api/accounts`
            );
          }
        }
      }

      // Public GET /api/state: ZERO leakage
      const pubState = await (await fetch(`${baseUrl}/api/state`)).json();
      assert.deepStrictEqual(pubState.settings.processControls.rapidLeadBypassAccountIds, []);
      assert.deepStrictEqual(pubState.settings.processControls.rapidLeadBypassDisabledAccountIds, []);
    });
  });
});
