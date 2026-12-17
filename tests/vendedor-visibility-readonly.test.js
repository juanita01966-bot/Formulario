import test, { describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const TEST_STORE_FILE = path.join(
  os.tmpdir(),
  `royal-vend-vis-store-${process.pid}-${Date.now()}.json`
);
const TEST_AUTH_FILE = path.join(
  os.tmpdir(),
  `royal-vend-vis-auth-${process.pid}-${Date.now()}.json`
);
process.env.NODE_ENV = 'test';
process.env.TEST_STORE_PATH = TEST_STORE_FILE;
process.env.TEST_AUTH_PATH = TEST_AUTH_FILE;

const AI_MGR_USER = 'JuanOrozco';
const AI_MGR_PASS = 'PoloNorte121966@';
const AI_SECURITY_ANSWERS = {
  'sq-test-1': 'resp-uno',
  'sq-test-2': '2099',
  'sq-test-3': 'clave-tres',
  'sq-test-4': 'codigo-cuatro',
  'sq-test-5': 'gusto-cinco',
};

const CIPRIAN_USER = 'AdminCiprian';
const CIPRIAN_PASS = 'AdminMaster2026@';
const CIPRIAN_PIN = '1966';

const KEVIN_USER = 'KevinyKaren';
const KEVIN_PASS = 'KevinKarenLeader2026!';
const KEVIN_PIN = '4821';

const EXPECTED_READONLY_ERROR =
  'Este prospecto aún está en gestión de Telemarketing. Solo estará visible hasta que se agende la cita para poder marcar Demo u Orden.';

const { default: app, resetFraudTrackers } = await import('../server/index.js');

async function loginAiManager(baseUrl) {
  const step1 = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: AI_MGR_USER, password: AI_MGR_PASS }),
  });
  assert.strictEqual(step1.status, 200);
  const d1 = await step1.json();
  const answer = AI_SECURITY_ANSWERS[d1.securityChallenge?.questionId];
  assert.ok(answer, `Missing answer for ${d1.securityChallenge?.questionId}`);
  const step2 = await fetch(`${baseUrl}/api/auth/verify-security-question`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ preAuthToken: d1.preAuthToken, answer }),
  });
  assert.strictEqual(step2.status, 200);
  return step2.json();
}

async function loginLeader2FA(baseUrl, username, password, pin) {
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

async function loginDirect1FA(baseUrl, username, password) {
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

describe('Vendedor Full Prospect Visibility & Strict Read-Only Lock While In Telemarketing', () => {
  let server;
  let baseUrl;

  let aiToken;
  let ciprianToken;
  let kevinToken;
  let teleCipToken;
  let vendAToken;
  let vendAId;
  let vendBToken;
  let vendKToken;

  let embACode;
  let directPendingLead;
  let embPendingLead;
  let reposoLead;
  let tmkScheduledLead;
  let hotScheduledLead;
  let siblingLead;
  let otherLeaderLead;

  before(async () => {
    resetFraudTrackers();
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });

    aiToken = (await loginAiManager(baseUrl)).sessionToken;
    ciprianToken = (await loginLeader2FA(baseUrl, CIPRIAN_USER, CIPRIAN_PASS, CIPRIAN_PIN)).sessionToken;

    // Create second leader KevinyKaren
    const createKevin = await fetch(`${baseUrl}/api/accounts`, {
      method: 'POST',
      headers: authJsonHeaders(aiToken),
      body: JSON.stringify({
        username: KEVIN_USER,
        displayName: 'Kevin y Karen',
        role: 'admin',
        tag: 'KEV-VIS',
        password: KEVIN_PASS,
        confirmPassword: KEVIN_PASS,
        pin: KEVIN_PIN,
      }),
    });
    assert.strictEqual(createKevin.status, 201);
    kevinToken = (await loginLeader2FA(baseUrl, KEVIN_USER, KEVIN_PASS, KEVIN_PIN)).sessionToken;

    // Create Vendedor A and Vendedor B under AdminCiprian
    const createVendA = await fetch(`${baseUrl}/api/accounts`, {
      method: 'POST',
      headers: authJsonHeaders(ciprianToken),
      body: JSON.stringify({
        adminPassword: CIPRIAN_PASS,
        username: 'vend_vis_a',
        displayName: 'Vendedor Visible A',
        role: 'vendedor',
        tag: 'VVISA-01',
        password: 'VendVisAPass2026!',
        confirmPassword: 'VendVisAPass2026!',
      }),
    });
    assert.strictEqual(createVendA.status, 201);
    vendAId = (await createVendA.json()).account.id;
    vendAToken = (await loginDirect1FA(baseUrl, 'vend_vis_a', 'VendVisAPass2026!')).sessionToken;

    const createVendB = await fetch(`${baseUrl}/api/accounts`, {
      method: 'POST',
      headers: authJsonHeaders(ciprianToken),
      body: JSON.stringify({
        adminPassword: CIPRIAN_PASS,
        username: 'vend_vis_b',
        displayName: 'Vendedor Hermano B',
        role: 'vendedor',
        tag: 'VVISB-02',
        password: 'VendVisBPass2026!',
        confirmPassword: 'VendVisBPass2026!',
      }),
    });
    assert.strictEqual(createVendB.status, 201);
    vendBToken = (await loginDirect1FA(baseUrl, 'vend_vis_b', 'VendVisBPass2026!')).sessionToken;

    // Create Telemarketing under AdminCiprian
    const createTele = await fetch(`${baseUrl}/api/accounts`, {
      method: 'POST',
      headers: authJsonHeaders(ciprianToken),
      body: JSON.stringify({
        adminPassword: CIPRIAN_PASS,
        username: 'tmk_vis_cip',
        displayName: 'Telemarketing Ciprian',
        role: 'telemarketing',
        tag: 'TMK-VIS',
        password: 'TmkVisPass2026!',
        confirmPassword: 'TmkVisPass2026!',
      }),
    });
    assert.strictEqual(createTele.status, 201);
    teleCipToken = (await loginDirect1FA(baseUrl, 'tmk_vis_cip', 'TmkVisPass2026!')).sessionToken;

    // Create Vendedor under KevinyKaren (other leader)
    const createVendK = await fetch(`${baseUrl}/api/accounts`, {
      method: 'POST',
      headers: authJsonHeaders(kevinToken),
      body: JSON.stringify({
        adminPassword: KEVIN_PASS,
        username: 'vend_vis_k',
        displayName: 'Vendedor Otro Lider',
        role: 'vendedor',
        tag: 'VVISK-01',
        password: 'VendVisKPass2026!',
        confirmPassword: 'VendVisKPass2026!',
      }),
    });
    assert.strictEqual(createVendK.status, 201);
    vendKToken = (await loginDirect1FA(baseUrl, 'vend_vis_k', 'VendVisKPass2026!')).sessionToken;

    // Create Embajador owned by Vendedor A
    const createEmbA = await fetch(`${baseUrl}/api/embajadores`, {
      method: 'POST',
      headers: authJsonHeaders(vendAToken),
      body: JSON.stringify({
        name: 'Embajador Aliado A',
        emoji: '🌟',
        ownerVendedorAccountId: vendAId,
      }),
    });
    assert.strictEqual(createEmbA.status, 201);
    embACode = (await createEmbA.json()).referrer.code;

    // Helper to create public leads
    const createPublicLead = async (name, phone, referralCode) => {
      const r = await fetch(`${baseUrl}/api/leads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          phone,
          address: 'Dallas, TX',
          acceptedTerms: true,
          referralCode,
        }),
      });
      assert.strictEqual(r.status, 201);
      return (await r.json()).lead;
    };

    // 1. Direct pending (neutro) lead for Vendedor A
    directPendingLead = await createPublicLead('Prospecto Neutro Directo', '469-555-0101', 'VVISA-01');
    // 2. Embajador pending (neutro) lead for Vendedor A
    embPendingLead = await createPublicLead('Prospecto Neutro Embajador', '469-555-0102', embACode);
    // 3. Lead for Vendedor A that Telemarketing moves to Reposo (not_scheduled)
    reposoLead = await createPublicLead('Prospecto Reposo Vis', '469-555-0103', 'VVISA-01');
    const markReposo = await fetch(`${baseUrl}/api/leads/${reposoLead.id}`, {
      method: 'PATCH',
      headers: authJsonHeaders(teleCipToken),
      body: JSON.stringify({
        callOutcome: 'not_scheduled',
        reposoReason: 'No contestó, volver a llamar mañana',
      }),
    });
    assert.strictEqual(markReposo.status, 200);
    reposoLead = (await markReposo.json()).lead;

    // 4. Lead for Vendedor A scheduled by Telemarketing
    tmkScheduledLead = await createPublicLead('Prospecto Agendado TMK', '469-555-0104', 'VVISA-01');
    const markSched = await fetch(`${baseUrl}/api/leads/${tmkScheduledLead.id}`, {
      method: 'PATCH',
      headers: authJsonHeaders(teleCipToken),
      body: JSON.stringify({
        callOutcome: 'scheduled',
        appointmentDate: '2026-12-28',
        appointmentSlot: 'tarde',
        appointmentTime: '15:30',
        priorityLevel: 1,
      }),
    });
    assert.strictEqual(markSched.status, 200);
    tmkScheduledLead = (await markSched.json()).lead;

    // 5. Hot-scheduled lead (scheduleNow: true) created by Vendedor A
    const hotRes = await fetch(`${baseUrl}/api/leads`, {
      method: 'POST',
      headers: authJsonHeaders(vendAToken),
      body: JSON.stringify({
        name: 'Prospecto En Caliente A',
        phone: '469-555-0105',
        address: 'Plano, TX',
        acceptedTerms: true,
        scheduleNow: true,
        appointmentDate: '2026-12-29',
        appointmentSlot: 'manana',
        appointmentTime: '10:15',
      }),
    });
    assert.strictEqual(hotRes.status, 201);
    hotScheduledLead = (await hotRes.json()).lead;

    // 6. Sibling vendedor's lead (same leader, different vendedor)
    siblingLead = await createPublicLead('Prospecto Hermano B', '469-555-0106', 'VVISB-02');
    // 7. Other leader's vendedor lead
    otherLeaderLead = await createPublicLead('Prospecto Otro Lider', '469-555-0107', 'VVISK-01');
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    for (const f of [TEST_STORE_FILE, TEST_AUTH_FILE]) {
      try {
        if (fs.existsSync(f)) fs.unlinkSync(f);
      } catch {
        // ignore cleanup error
      }
    }
  });

  test('GET /api/state returns ALL own leads (pending, embajador pending, reposo, scheduled, hot-scheduled) with full metadata while isolating other vendedores and leaders', async () => {
    const res = await fetch(`${baseUrl}/api/state`, {
      headers: { Authorization: `Bearer ${vendAToken}` },
    });
    assert.strictEqual(res.status, 200);
    const state = await res.json();
    assert.strictEqual(state.role, 'vendedor');

    const byId = new Map(state.leads.map((l) => [l.id, l]));

    // All 5 own leads must be visible
    const foundPending = byId.get(directPendingLead.id);
    const foundEmbPending = byId.get(embPendingLead.id);
    const foundReposo = byId.get(reposoLead.id);
    const foundSched = byId.get(tmkScheduledLead.id);
    const foundHot = byId.get(hotScheduledLead.id);

    assert.ok(foundPending, 'Direct pending lead must be visible in Vendedor GET /api/state');
    assert.strictEqual(foundPending.callOutcome, 'pending');
    assert.strictEqual(foundPending.category, 'none');
    assert.strictEqual(foundPending.reposoReason, null);
    assert.strictEqual(foundPending.appointmentDate, null);
    assert.strictEqual(foundPending.appointmentSlot, null);
    assert.strictEqual(foundPending.appointmentTime, null);
    assert.strictEqual(foundPending.scheduledInHot, false);

    assert.ok(foundEmbPending, 'Embajador pending lead must be visible in Vendedor GET /api/state');
    assert.strictEqual(foundEmbPending.callOutcome, 'pending');
    assert.strictEqual(foundEmbPending.category, 'none');

    assert.ok(foundReposo, 'Reposo (not_scheduled) lead must be visible in Vendedor GET /api/state');
    assert.strictEqual(foundReposo.callOutcome, 'not_scheduled');
    assert.strictEqual(foundReposo.category, 'none');
    assert.strictEqual(foundReposo.reposoReason, 'No contestó, volver a llamar mañana');

    assert.ok(foundSched, 'Telemarketing-scheduled lead must be visible in Vendedor GET /api/state');
    assert.strictEqual(foundSched.callOutcome, 'scheduled');
    assert.strictEqual(foundSched.category, 'cita');
    assert.strictEqual(foundSched.appointmentDate, '2026-12-28');
    assert.strictEqual(foundSched.appointmentSlot, 'tarde');
    assert.strictEqual(foundSched.appointmentTime, '15:30');
    assert.strictEqual(foundSched.scheduledInHot, false);

    assert.ok(foundHot, 'Hot-scheduled lead must be visible in Vendedor GET /api/state');
    assert.strictEqual(foundHot.callOutcome, 'scheduled');
    assert.strictEqual(foundHot.category, 'cita');
    assert.strictEqual(foundHot.appointmentDate, '2026-12-29');
    assert.strictEqual(foundHot.appointmentSlot, 'manana');
    assert.strictEqual(foundHot.appointmentTime, '10:15');
    assert.strictEqual(foundHot.scheduledInHot, true);

    // Cross-vendedor and cross-leader isolation strictly preserved
    assert.strictEqual(byId.has(siblingLead.id), false, 'Sibling vendedor lead must NOT appear');
    assert.strictEqual(byId.has(otherLeaderLead.id), false, 'Other leader lead must NOT appear');

    // Sanity check Vendedor B and Vendedor K only see their own leads
    const vendBState = await fetch(`${baseUrl}/api/state`, {
      headers: { Authorization: `Bearer ${vendBToken}` },
    }).then((r) => r.json());
    assert.deepStrictEqual(
      vendBState.leads.map((l) => l.id),
      [siblingLead.id]
    );

    const vendKState = await fetch(`${baseUrl}/api/state`, {
      headers: { Authorization: `Bearer ${vendKToken}` },
    }).then((r) => r.json());
    assert.deepStrictEqual(
      vendKState.leads.map((l) => l.id),
      [otherLeaderLead.id]
    );
  });

  test('PATCH /api/leads/:id returns HTTP 403 read-only lock on pending and not_scheduled leads for hasDemo, hasOrder, category, and notes WITHOUT creating high-severity fraud alerts', async () => {
    const alertsBefore = await fetch(`${baseUrl}/api/security/alerts`, {
      headers: { Authorization: `Bearer ${ciprianToken}` },
    }).then((r) => r.json());
    const highAlertsBeforeCount = (alertsBefore.alerts || []).filter(
      (a) => a.code === 'rbac_unauthorized_attempt'
    ).length;

    const payloads = [
      { hasDemo: true },
      { hasOrder: true, orderAmount: 2500 },
      { category: 'demo' },
      { notes: 'Intento de nota en prospecto en gestión de Telemarketing' },
    ];

    for (const targetLead of [directPendingLead, embPendingLead, reposoLead]) {
      for (const payload of payloads) {
        const res = await fetch(`${baseUrl}/api/leads/${targetLead.id}`, {
          method: 'PATCH',
          headers: authJsonHeaders(vendAToken),
          body: JSON.stringify(payload),
        });
        assert.strictEqual(
          res.status,
          403,
          `Expected 403 for ${targetLead.callOutcome} lead with payload ${JSON.stringify(payload)}`
        );
        const body = await res.json();
        assert.strictEqual(body.error, EXPECTED_READONLY_ERROR);
      }
    }

    // Verify no high-severity rbac_unauthorized_attempt alert was generated
    const alertsAfter = await fetch(`${baseUrl}/api/security/alerts`, {
      headers: { Authorization: `Bearer ${ciprianToken}` },
    }).then((r) => r.json());
    const highAlertsAfterCount = (alertsAfter.alerts || []).filter(
      (a) => a.code === 'rbac_unauthorized_attempt'
    ).length;
    assert.strictEqual(
      highAlertsAfterCount,
      highAlertsBeforeCount,
      'Normal read-only Telemarketing lock must NOT trigger high-severity fraud alerts'
    );

    // Verify leads were not mutated
    const state = await fetch(`${baseUrl}/api/state`, {
      headers: { Authorization: `Bearer ${vendAToken}` },
    }).then((r) => r.json());
    for (const id of [directPendingLead.id, embPendingLead.id, reposoLead.id]) {
      const lead = state.leads.find((l) => l.id === id);
      assert.strictEqual(lead.category, 'none');
      assert.strictEqual(lead.hasDemo, false);
      assert.strictEqual(lead.hasOrder, false);
      assert.strictEqual(lead.notes, '');
    }
  });

  test('PATCH /api/leads/:id succeeds immediately on hot-scheduled leads (scheduleNow: true) and retains Líder/AI Manager password requirement to uncheck hasOrder', async () => {
    // Verify hot-scheduled lead starts scheduled + cita
    assert.strictEqual(hotScheduledLead.callOutcome, 'scheduled');
    assert.strictEqual(hotScheduledLead.category, 'cita');
    assert.strictEqual(hotScheduledLead.scheduledInHot, true);

    // Mark Demo + notes immediately
    const demoRes = await fetch(`${baseUrl}/api/leads/${hotScheduledLead.id}`, {
      method: 'PATCH',
      headers: authJsonHeaders(vendAToken),
      body: JSON.stringify({ hasDemo: true, notes: 'Demo confirmada en caliente' }),
    });
    assert.strictEqual(demoRes.status, 200);
    const demoLead = (await demoRes.json()).lead;
    assert.strictEqual(demoLead.hasDemo, true);
    assert.strictEqual(demoLead.category, 'demo');
    assert.strictEqual(demoLead.notes, 'Demo confirmada en caliente');

    // Mark Orden immediately
    const orderRes = await fetch(`${baseUrl}/api/leads/${hotScheduledLead.id}`, {
      method: 'PATCH',
      headers: authJsonHeaders(vendAToken),
      body: JSON.stringify({ hasOrder: true, orderAmount: 3200 }),
    });
    assert.strictEqual(orderRes.status, 200);
    const orderLead = (await orderRes.json()).lead;
    assert.strictEqual(orderLead.hasOrder, true);
    assert.strictEqual(orderLead.category, 'ambas');
    assert.strictEqual(orderLead.orderAmount, 3200);

    // Unchecking hasOrder without Líder/AI password -> 403 ADMIN_PASSWORD_REQUIRED
    const uncheckBlocked = await fetch(`${baseUrl}/api/leads/${hotScheduledLead.id}`, {
      method: 'PATCH',
      headers: authJsonHeaders(vendAToken),
      body: JSON.stringify({ hasOrder: false }),
    });
    assert.strictEqual(uncheckBlocked.status, 403);
    assert.strictEqual((await uncheckBlocked.json()).code, 'ADMIN_PASSWORD_REQUIRED');

    // Unchecking hasOrder WITH own Líder password -> 200
    const uncheckOk = await fetch(`${baseUrl}/api/leads/${hotScheduledLead.id}`, {
      method: 'PATCH',
      headers: authJsonHeaders(vendAToken),
      body: JSON.stringify({ hasOrder: false, adminPassword: CIPRIAN_PASS }),
    });
    assert.strictEqual(uncheckOk.status, 200);
    assert.strictEqual((await uncheckOk.json()).lead.hasOrder, false);
  });

  test('PATCH /api/leads/:id succeeds once Telemarketing schedules previously pending or reposo leads', async () => {
    // 1. Telemarketing schedules directPendingLead
    const schedPending = await fetch(`${baseUrl}/api/leads/${directPendingLead.id}`, {
      method: 'PATCH',
      headers: authJsonHeaders(teleCipToken),
      body: JSON.stringify({
        callOutcome: 'scheduled',
        appointmentDate: '2026-12-30',
        appointmentSlot: 'noche',
        appointmentTime: '19:00',
        priorityLevel: 1,
      }),
    });
    assert.strictEqual(schedPending.status, 200);

    // Now Vendedor A can mark Demo, Notes, and Orden
    const markDemo = await fetch(`${baseUrl}/api/leads/${directPendingLead.id}`, {
      method: 'PATCH',
      headers: authJsonHeaders(vendAToken),
      body: JSON.stringify({ hasDemo: true, notes: 'Demo realizada tras cita TMK' }),
    });
    assert.strictEqual(markDemo.status, 200);
    const afterDemo = (await markDemo.json()).lead;
    assert.strictEqual(afterDemo.hasDemo, true);
    assert.strictEqual(afterDemo.category, 'demo');
    assert.strictEqual(afterDemo.notes, 'Demo realizada tras cita TMK');

    const markOrder = await fetch(`${baseUrl}/api/leads/${directPendingLead.id}`, {
      method: 'PATCH',
      headers: authJsonHeaders(vendAToken),
      body: JSON.stringify({ hasOrder: true, orderAmount: 2900 }),
    });
    assert.strictEqual(markOrder.status, 200);
    const afterOrder = (await markOrder.json()).lead;
    assert.strictEqual(afterOrder.hasOrder, true);
    assert.strictEqual(afterOrder.category, 'ambas');
    assert.strictEqual(afterOrder.orderAmount, 2900);

    // 2. Telemarketing schedules reposoLead (not_scheduled -> scheduled)
    const schedReposo = await fetch(`${baseUrl}/api/leads/${reposoLead.id}`, {
      method: 'PATCH',
      headers: authJsonHeaders(teleCipToken),
      body: JSON.stringify({
        callOutcome: 'scheduled',
        appointmentDate: '2026-12-31',
        appointmentSlot: 'manana',
        priorityLevel: 2,
      }),
    });
    assert.strictEqual(schedReposo.status, 200);

    // Now Vendedor A can mark Demo on the previously reposo lead
    const reposoNowDemo = await fetch(`${baseUrl}/api/leads/${reposoLead.id}`, {
      method: 'PATCH',
      headers: authJsonHeaders(vendAToken),
      body: JSON.stringify({ hasDemo: true }),
    });
    assert.strictEqual(reposoNowDemo.status, 200);
    assert.strictEqual((await reposoNowDemo.json()).lead.category, 'demo');
  });
});
