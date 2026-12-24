import test, { describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const TEST_STORE_FILE = path.join(
  os.tmpdir(),
  `royal-prio-clear-store-${process.pid}-${Date.now()}.json`
);
const TEST_AUTH_FILE = path.join(
  os.tmpdir(),
  `royal-prio-clear-auth-${process.pid}-${Date.now()}.json`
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

const DIST_PASS = 'DistPrio2026@';
const DIST_PIN = '2468';
const TELE_PASS = 'TelePrio2026!';
const VEND_PASS = 'VendPrio2026!';

function makeScrypt(secret) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(secret, salt, 64).toString('hex');
  return { salt, hash };
}

const distPwd = makeScrypt(DIST_PASS);
const distPin = makeScrypt(DIST_PIN);
const telePwd = makeScrypt(TELE_PASS);
const vendPwd = makeScrypt(VEND_PASS);

fs.writeFileSync(
  TEST_AUTH_FILE,
  JSON.stringify(
    {
      username: 'DistPrio',
      role: 'admin',
      passwordSalt: distPwd.salt,
      passwordHash: distPwd.hash,
      pinSalt: distPin.salt,
      pinHash: distPin.hash,
      tokenSecret: crypto.randomBytes(32).toString('hex'),
      updatedAt: '2026-12-20T00:00:00.000Z',
      users: [
        {
          id: 'dist-prio',
          username: 'DistPrio',
          displayName: 'Distribuidor Prio',
          role: 'admin',
          tag: 'DIST-PRIO',
          active: true,
          passwordSalt: distPwd.salt,
          passwordHash: distPwd.hash,
          pinSalt: distPin.salt,
          pinHash: distPin.hash,
          tokenVersion: 1,
          createdAt: '2026-11-17T00:30:00.000Z',
          updatedAt: '2026-12-20T00:00:00.000Z',
        },
        {
          id: 'tele-prio',
          username: 'TelePrio',
          displayName: 'Laura Tele Prio',
          role: 'telemarketing',
          tag: 'TELE-PRIO',
          leaderAccountId: 'dist-prio',
          active: true,
          passwordSalt: telePwd.salt,
          passwordHash: telePwd.hash,
          pinSalt: null,
          pinHash: null,
          tokenVersion: 1,
          createdAt: '2026-11-18T00:30:00.000Z',
          updatedAt: '2026-12-20T00:00:00.000Z',
        },
        {
          id: 'vend-prio',
          username: 'VendPrio',
          displayName: 'Carlos Vend Prio',
          role: 'vendedor',
          tag: 'VEND-PRIO',
          leaderAccountId: 'dist-prio',
          active: true,
          passwordSalt: vendPwd.salt,
          passwordHash: vendPwd.hash,
          pinSalt: null,
          pinHash: null,
          tokenVersion: 1,
          createdAt: '2026-11-18T00:30:00.000Z',
          updatedAt: '2026-12-20T00:00:00.000Z',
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
  normalizeLeadRecord,
  mapLeadRow,
  getBogotaTodayYmd,
  resetFraudTrackers,
} = await import('../server/index.js');

function shiftYmd(baseYmd, deltaDays) {
  const [y, m, d] = baseYmd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(
    dt.getUTCDate()
  ).padStart(2, '0')}`;
}

async function loginAiManager2FA(baseUrl) {
  const step1 = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'JuanOrozco', password: AI_MGR_PASS }),
  });
  assert.strictEqual(step1.status, 200);
  const d1 = await step1.json();
  const answer = AI_SECURITY_ANSWERS[d1.securityChallenge.questionId];
  assert.ok(answer);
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
  assert.strictEqual(step1.status, 200);
  const d1 = await step1.json();
  const step2 = await fetch(`${baseUrl}/api/auth/verify-pin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ preAuthToken: d1.preAuthToken, pin }),
  });
  assert.strictEqual(step2.status, 200);
  return step2.json();
}

async function loginDirect(baseUrl, username, password) {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  assert.strictEqual(res.status, 200);
  return res.json();
}

function authJsonHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
}

let phoneSeq = 1000;
function nextPhone() {
  phoneSeq += 1;
  return `318555${String(phoneSeq).padStart(4, '0')}`;
}

describe('Priority Level Clearing on Demo / Order', () => {
  describe('1. Unit tests — normalizeLeadRecord & mapLeadRow', () => {
    test('normalizeLeadRecord clears priorityLevel when hasDemo or hasOrder is true (or category is demo/orden/ambas)', () => {
      const demoLead = normalizeLeadRecord({
        id: 'lead-u-demo',
        name: 'Demo Historical',
        phone: '3001112233',
        callOutcome: 'scheduled',
        category: 'demo',
        hasDemo: true,
        hasOrder: false,
        priorityLevel: 1,
        qualification: { priorityLevel: 1, captureChannel: 'qr' },
      });
      assert.strictEqual(demoLead.priorityLevel, null);
      assert.strictEqual(demoLead.qualification.priorityLevel, undefined);
      assert.strictEqual(Object.prototype.hasOwnProperty.call(demoLead.qualification, 'priorityLevel'), false);
      assert.strictEqual(demoLead.qualification.captureChannel, 'qr');

      const orderLead = normalizeLeadRecord({
        id: 'lead-u-order',
        name: 'Order Historical',
        phone: '3001112234',
        callOutcome: 'scheduled',
        category: 'orden',
        hasDemo: false,
        hasOrder: true,
        priority_level: 2,
        qualification: { priorityLevel: 2, score: 85 },
      });
      assert.strictEqual(orderLead.priorityLevel, null);
      assert.strictEqual(orderLead.qualification.priorityLevel, undefined);
      assert.strictEqual(orderLead.qualification.score, 85);

      const ambasLead = normalizeLeadRecord({
        id: 'lead-u-ambas',
        name: 'Ambas Historical',
        phone: '3001112235',
        callOutcome: 'scheduled',
        category: 'ambas',
        priorityLevel: 1,
        qualification: { priorityLevel: 1 },
      });
      assert.strictEqual(ambasLead.hasDemo, true);
      assert.strictEqual(ambasLead.hasOrder, true);
      assert.strictEqual(ambasLead.priorityLevel, null);
      assert.strictEqual(ambasLead.qualification.priorityLevel, undefined);
    });

    test('normalizeLeadRecord preserves priorityLevel for pending, scheduled (cita), and reposo leads', () => {
      const pendingLead = normalizeLeadRecord({
        id: 'lead-u-pend',
        name: 'Pending Lead',
        phone: '3001112240',
        callOutcome: 'pending',
        category: 'none',
        priorityLevel: 1,
        qualification: { priorityLevel: 1 },
      });
      assert.strictEqual(pendingLead.priorityLevel, 1);
      assert.strictEqual(pendingLead.qualification.priorityLevel, 1);

      const citaLead = normalizeLeadRecord({
        id: 'lead-u-cita',
        name: 'Cita Lead',
        phone: '3001112241',
        callOutcome: 'scheduled',
        category: 'cita',
        hasDemo: false,
        hasOrder: false,
        priorityLevel: 2,
        qualification: { priorityLevel: 2 },
      });
      assert.strictEqual(citaLead.priorityLevel, 2);
      assert.strictEqual(citaLead.qualification.priorityLevel, 2);

      const reposoLead = normalizeLeadRecord({
        id: 'lead-u-reposo',
        name: 'Reposo Lead',
        phone: '3001112242',
        callOutcome: 'not_scheduled',
        category: 'none',
        priorityLevel: 1,
        qualification: { priorityLevel: 1 },
      });
      assert.strictEqual(reposoLead.priorityLevel, 1);
      assert.strictEqual(reposoLead.qualification.priorityLevel, 1);
    });

    test('mapLeadRow treats historical Supabase Demo/Order rows as priorityLevel null without SQL migration', () => {
      const demoRow = mapLeadRow({
        id: 'supa-demo',
        name: 'Supa Demo',
        phone: '3002223344',
        claim_code: 'RP-D001',
        called: true,
        call_outcome: 'scheduled',
        category: 'demo',
        has_demo: true,
        has_order: false,
        priority_level: 1,
        qualification: { priorityLevel: 1, captureChannel: 'qr' },
        created_at: '2026-12-01T10:00:00.000Z',
      });
      assert.strictEqual(demoRow.hasDemo, true);
      assert.strictEqual(demoRow.priorityLevel, null);
      assert.strictEqual(demoRow.qualification.priorityLevel, undefined);
      assert.strictEqual(Object.prototype.hasOwnProperty.call(demoRow.qualification, 'priorityLevel'), false);
      assert.strictEqual(demoRow.qualification.captureChannel, 'qr');

      const orderRow = mapLeadRow({
        id: 'supa-order',
        name: 'Supa Order',
        phone: '3002223345',
        claim_code: 'RP-O001',
        called: true,
        call_outcome: 'scheduled',
        category: 'orden',
        priority_level: 2,
        qualification: { priorityLevel: 2 },
        created_at: '2026-12-01T10:00:00.000Z',
      });
      assert.strictEqual(orderRow.hasOrder, true);
      assert.strictEqual(orderRow.priorityLevel, null);
      assert.strictEqual(orderRow.qualification.priorityLevel, undefined);

      const citaRow = mapLeadRow({
        id: 'supa-cita',
        name: 'Supa Cita',
        phone: '3002223346',
        claim_code: 'RP-C001',
        called: true,
        call_outcome: 'scheduled',
        category: 'cita',
        has_demo: false,
        has_order: false,
        priority_level: 2,
        qualification: { priorityLevel: 2 },
        created_at: '2026-12-01T10:00:00.000Z',
      });
      assert.strictEqual(citaRow.priorityLevel, 2);
      assert.strictEqual(citaRow.qualification.priorityLevel, 2);
    });
  });

  describe('2. Integration tests — API mutations, guards & persistence', () => {
    let server;
    let baseUrl;
    let aiToken;
    let distToken;
    let teleToken;
    let vendToken;
    let tomorrowYmd;

    before(async () => {
      resetFraudTrackers();
      tomorrowYmd = shiftYmd(getBogotaTodayYmd(), 1);
      server = app.listen(0);
      await new Promise((resolve) => server.once('listening', resolve));
      baseUrl = `http://127.0.0.1:${server.address().port}`;

      const [aiAuth, distAuth, teleAuth, vendAuth] = await Promise.all([
        loginAiManager2FA(baseUrl),
        loginPin2FA(baseUrl, 'DistPrio', DIST_PASS, DIST_PIN),
        loginDirect(baseUrl, 'TelePrio', TELE_PASS),
        loginDirect(baseUrl, 'VendPrio', VEND_PASS),
      ]);
      aiToken = aiAuth.sessionToken;
      distToken = distAuth.sessionToken;
      teleToken = teleAuth.sessionToken;
      vendToken = vendAuth.sessionToken;
    });

    after(async () => {
      if (server) {
        await new Promise((resolve) => server.close(resolve));
      }
      for (const f of [TEST_STORE_FILE, TEST_AUTH_FILE]) {
        try {
          if (fs.existsSync(f)) fs.unlinkSync(f);
        } catch {
          // ignore cleanup errors
        }
      }
    });

    async function createScheduledLeadWithPriority(name, priorityLevel, creatorToken = vendToken) {
      const createRes = await fetch(`${baseUrl}/api/leads`, {
        method: 'POST',
        headers: authJsonHeaders(creatorToken),
        body: JSON.stringify({
          name,
          phone: nextPhone(),
          address: 'Calle 100 #15-20',
          acceptedTerms: true,
        }),
      });
      assert.strictEqual(createRes.status, 201);
      const { lead } = await createRes.json();

      const schedRes = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(teleToken),
        body: JSON.stringify({
          callOutcome: 'scheduled',
          appointmentDate: tomorrowYmd,
          appointmentSlot: 'tarde',
          priorityLevel,
        }),
      });
      assert.strictEqual(schedRes.status, 200);
      const schedData = await schedRes.json();
      assert.strictEqual(schedData.lead.priorityLevel, priorityLevel);
      assert.strictEqual(schedData.lead.qualification.priorityLevel, priorityLevel);
      return schedData.lead;
    }

    test('Vendedor marking hasDemo: true clears priorityLevel from top-level, qualification, and persisted store', async () => {
      const lead = await createScheduledLeadWithPriority('Prospecto Demo Clear', 1);

      const demoRes = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(vendToken),
        body: JSON.stringify({ hasDemo: true }),
      });
      assert.strictEqual(demoRes.status, 200);
      const demoData = await demoRes.json();
      assert.strictEqual(demoData.lead.hasDemo, true);
      assert.strictEqual(demoData.lead.priorityLevel, null);
      assert.strictEqual(demoData.lead.qualification?.priorityLevel, undefined);
      assert.strictEqual(
        Object.prototype.hasOwnProperty.call(demoData.lead.qualification || {}, 'priorityLevel'),
        false
      );

      // Verify persisted in local store JSON
      const rawStore = JSON.parse(fs.readFileSync(TEST_STORE_FILE, 'utf8'));
      const saved = rawStore.leads.find((l) => l.id === lead.id);
      assert.ok(saved);
      assert.strictEqual(saved.priorityLevel, null);
      assert.strictEqual(saved.qualification?.priorityLevel, undefined);
    });

    test('Vendedor marking hasOrder: true clears priorityLevel from top-level and qualification', async () => {
      const lead = await createScheduledLeadWithPriority('Prospecto Order Clear', 2);

      const orderRes = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(vendToken),
        body: JSON.stringify({ hasOrder: true, orderAmount: 1800 }),
      });
      assert.strictEqual(orderRes.status, 200);
      const orderData = await orderRes.json();
      assert.strictEqual(orderData.lead.hasOrder, true);
      assert.strictEqual(orderData.lead.priorityLevel, null);
      assert.strictEqual(orderData.lead.qualification?.priorityLevel, undefined);
    });

    test('Admin marking Demo or Order clears priorityLevel, and setting priorityLevel 1 or 2 on a Demo/Order lead is rejected (400)', async () => {
      const lead = await createScheduledLeadWithPriority('Prospecto Admin Guard', 1);

      // Admin marks Demo -> priorityLevel cleared
      const demoRes = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(distToken),
        body: JSON.stringify({ hasDemo: true }),
      });
      assert.strictEqual(demoRes.status, 200);
      const demoData = await demoRes.json();
      assert.strictEqual(demoData.lead.hasDemo, true);
      assert.strictEqual(demoData.lead.priorityLevel, null);
      assert.strictEqual(demoData.lead.qualification?.priorityLevel, undefined);

      // Attempt to set top-level priorityLevel: 1 on Demo lead -> 400
      const badTopRes = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(distToken),
        body: JSON.stringify({ priorityLevel: 1 }),
      });
      assert.strictEqual(badTopRes.status, 400);
      const badTopBody = await badTopRes.json();
      assert.strictEqual(badTopBody.code, 'PRIORITY_NOT_ALLOWED_FOR_DEMO_OR_ORDER');

      // Attempt to set nested qualification.priorityLevel: 2 on Demo lead -> 400
      const badQualRes = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(distToken),
        body: JSON.stringify({ qualification: { priorityLevel: 2 } }),
      });
      assert.strictEqual(badQualRes.status, 400);
      const badQualBody = await badQualRes.json();
      assert.strictEqual(badQualBody.code, 'PRIORITY_NOT_ALLOWED_FOR_DEMO_OR_ORDER');

      // PATCH /api/leads/:id/details on Demo lead keeps priorityLevel null
      const detailsRes = await fetch(`${baseUrl}/api/leads/${lead.id}/details`, {
        method: 'PATCH',
        headers: authJsonHeaders(aiToken),
        body: JSON.stringify({
          name: lead.name,
          phone: lead.phone,
          notes: 'Edit after demo',
        }),
      });
      assert.strictEqual(detailsRes.status, 200);
      const detailsData = await detailsRes.json();
      assert.strictEqual(detailsData.lead.priorityLevel, null);
      assert.strictEqual(detailsData.lead.qualification?.priorityLevel, undefined);

      // Unchecking Demo back to cita allows assigning priorityLevel: 2 again
      const revertRes = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(distToken),
        body: JSON.stringify({ hasDemo: false, priorityLevel: 2 }),
      });
      assert.strictEqual(revertRes.status, 200);
      const revertData = await revertRes.json();
      assert.strictEqual(revertData.lead.hasDemo, false);
      assert.strictEqual(revertData.lead.priorityLevel, 2);
      assert.strictEqual(revertData.lead.qualification?.priorityLevel, 2);
    });

    test('AI Manager cannot simultaneously set hasDemo/hasOrder and priorityLevel 1/2, and category="orden" clears priorityLevel', async () => {
      const lead = await createScheduledLeadWithPriority('Prospecto AI Guard', 1);

      // Simultaneous hasDemo: true + priorityLevel: 2 -> 400
      const comboRes = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(aiToken),
        body: JSON.stringify({ hasDemo: true, priorityLevel: 2 }),
      });
      assert.strictEqual(comboRes.status, 400);
      const comboBody = await comboRes.json();
      assert.strictEqual(comboBody.code, 'PRIORITY_NOT_ALLOWED_FOR_DEMO_OR_ORDER');

      // Setting category: 'orden' clears priorityLevel
      const ordRes = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(aiToken),
        body: JSON.stringify({ category: 'orden', orderAmount: 2200 }),
      });
      assert.strictEqual(ordRes.status, 200);
      const ordData = await ordRes.json();
      assert.strictEqual(ordData.lead.hasOrder, true);
      assert.strictEqual(ordData.lead.priorityLevel, null);
      assert.strictEqual(ordData.lead.qualification?.priorityLevel, undefined);
    });

    test('Priority level remains intact for non-Demo/non-Order leads (pending, scheduled, reposo)', async () => {
      const createRes = await fetch(`${baseUrl}/api/leads`, {
        method: 'POST',
        headers: authJsonHeaders(distToken),
        body: JSON.stringify({
          name: 'Prospecto No Demo Order',
          phone: nextPhone(),
          address: 'Av Principal 12',
          acceptedTerms: true,
        }),
      });
      assert.strictEqual(createRes.status, 201);
      const { lead } = await createRes.json();

      // Pending lead can receive priorityLevel 1
      const pendPrioRes = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(distToken),
        body: JSON.stringify({ priorityLevel: 1 }),
      });
      assert.strictEqual(pendPrioRes.status, 200);
      assert.strictEqual((await pendPrioRes.json()).lead.priorityLevel, 1);

      // Moving to reposo (not_scheduled) keeps priorityLevel intact
      const reposoRes = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(distToken),
        body: JSON.stringify({
          callOutcome: 'not_scheduled',
          reposoReason: 'No contestó la primera llamada',
        }),
      });
      assert.strictEqual(reposoRes.status, 200);
      const reposoData = await reposoRes.json();
      assert.strictEqual(reposoData.lead.callOutcome, 'not_scheduled');
      assert.strictEqual(reposoData.lead.priorityLevel, 1);

      // Scheduling with priorityLevel 2 keeps priorityLevel 2 intact
      const schedRes = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(teleToken),
        body: JSON.stringify({
          callOutcome: 'scheduled',
          appointmentDate: tomorrowYmd,
          appointmentSlot: 'manana',
          priorityLevel: 2,
        }),
      });
      assert.strictEqual(schedRes.status, 200);
      const schedData = await schedRes.json();
      assert.strictEqual(schedData.lead.priorityLevel, 2);
      assert.strictEqual(schedData.lead.qualification.priorityLevel, 2);
    });
  });
});
