import test, { describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const TEST_STORE_FILE = path.join(
  os.tmpdir(),
  `royal-edit-lead-store-${process.pid}-${Date.now()}.json`
);
const TEST_AUTH_FILE = path.join(
  os.tmpdir(),
  `royal-edit-lead-auth-${process.pid}-${Date.now()}.json`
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

const kevinPwd = makeScrypt(KEVIN_PASS);
const kevinPin = makeScrypt(KEVIN_PIN);
const distPwd = makeScrypt(DIST_PASS);
const distPin = makeScrypt(DIST_PIN);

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
          id: 'adm-dist-sup',
          username: 'DistribuidorSup',
          displayName: 'Distribuidor Supervisado',
          role: 'admin',
          tag: 'DIST-SUP',
          leaderAccountId: 'default',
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

const { default: app, resetFraudTrackers, isLeadInNullState } = await import('../server/index.js');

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
  const step2 = await fetch(`${baseUrl}/api/auth/verify-pin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ preAuthToken: d1.preAuthToken, pin }),
  });
  assert.strictEqual(step2.status, 200, `Expected 200 on verify-pin for ${username}`);
  return step2.json();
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

function authHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
}

describe('Edit Prospect (PATCH /api/leads/:id/details) Suite', () => {
  let server;
  let baseUrl;
  let aiToken;
  let ciprianToken; // lider ('default')
  let kevinToken; // lider ('adm-kevin-legacy')
  let distToken; // admin ('adm-dist-sup', supervised by 'default')
  let teleToken;
  let vendToken;

  let ciprianEvent;
  let distEvent;
  let kevinEvent;

  before(async () => {
    resetFraudTrackers();
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });

    aiToken = (await loginAiManager2FA(baseUrl)).sessionToken;
    ciprianToken = (await loginPin2FA(baseUrl, 'AdminCiprian', CIPRIAN_PASS, CIPRIAN_PIN))
      .sessionToken;
    kevinToken = (await loginPin2FA(baseUrl, 'KevinyKaren', KEVIN_PASS, KEVIN_PIN)).sessionToken;
    distToken = (await loginPin2FA(baseUrl, 'DistribuidorSup', DIST_PASS, DIST_PIN)).sessionToken;
    teleToken = (await loginDirect1FA(baseUrl, 'Telemarketing', 'UsuCa2026@')).sessionToken;

    // Create a vendedor under AdminCiprian
    const vendRes = await fetch(`${baseUrl}/api/accounts`, {
      method: 'POST',
      headers: authHeaders(aiToken),
      body: JSON.stringify({
        username: 'vend_edit_test',
        displayName: 'Vendedor Edit Test',
        role: 'vendedor',
        tag: 'VEND-EDIT',
        leaderAccountId: 'default',
        password: 'VendPassword2026!',
        confirmPassword: 'VendPassword2026!',
      }),
    });
    assert.strictEqual(vendRes.status, 201);
    vendToken = (await loginDirect1FA(baseUrl, 'vend_edit_test', 'VendPassword2026!')).sessionToken;

    // Create events for each org
    const createEvent = async (token, name) => {
      const res = await fetch(`${baseUrl}/api/events`, {
        method: 'POST',
        headers: authHeaders(token),
        body: JSON.stringify({ name, description: `Desc ${name}` }),
      });
      assert.strictEqual(res.status, 201, `Failed creating event ${name}`);
      return (await res.json()).event;
    };
    ciprianEvent = await createEvent(ciprianToken, 'Expo Ciprian 2026');
    distEvent = await createEvent(distToken, 'Feria Distribuidor 2026');
    kevinEvent = await createEvent(kevinToken, 'Evento Kevin 2026');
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

  async function createLead(token, payload) {
    const res = await fetch(`${baseUrl}/api/leads`, {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    });
    assert.strictEqual(res.status, 201, `Expected 201 creating lead, got ${res.status}`);
    const data = await res.json();
    return data.lead;
  }

  async function patchLeadDetails(token, leadId, payload) {
    const headers = token
      ? authHeaders(token)
      : { 'Content-Type': 'application/json' };
    const res = await fetch(`${baseUrl}/api/leads/${encodeURIComponent(leadId)}/details`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify(payload),
    });
    const body = await res.json();
    return { status: res.status, body };
  }

  test('isLeadInNullState helper accurately distinguishes null vs workflow states', () => {
    assert.strictEqual(
      isLeadInNullState({
        callOutcome: 'pending',
        category: 'none',
        hasDemo: false,
        hasOrder: false,
        appointmentDate: null,
      }),
      true
    );
    assert.strictEqual(isLeadInNullState({}), true);
    assert.strictEqual(isLeadInNullState(null), false);
    assert.strictEqual(
      isLeadInNullState({ callOutcome: 'not_scheduled', category: 'none' }),
      false
    );
    assert.strictEqual(
      isLeadInNullState({
        callOutcome: 'scheduled',
        category: 'cita',
        appointmentDate: '2026-12-20',
      }),
      false
    );
    assert.strictEqual(
      isLeadInNullState({ callOutcome: 'pending', category: 'none', hasDemo: true }),
      false
    );
    assert.strictEqual(
      isLeadInNullState({ callOutcome: 'pending', category: 'none', hasOrder: true }),
      false
    );
    assert.strictEqual(
      isLeadInNullState({
        callOutcome: 'pending',
        category: 'none',
        appointmentDate: '2026-12-25',
      }),
      false
    );
  });

  test('Unauthenticated (401), vendedor (403), telemarketing (403), and missing lead (404)', async () => {
    const lead = await createLead(ciprianToken, {
      name: 'Prospecto Auth Check',
      phone: '305-200-0001',
      address: '100 Main St',
    });

    const unauth = await patchLeadDetails(null, lead.id, {
      name: 'Nuevo Nombre',
      phone: '305-200-0001',
    });
    assert.strictEqual(unauth.status, 401);

    const vendRes = await patchLeadDetails(vendToken, lead.id, {
      name: 'Intento Vendedor',
      phone: '305-200-0001',
    });
    assert.strictEqual(vendRes.status, 403);

    const teleRes = await patchLeadDetails(teleToken, lead.id, {
      name: 'Intento Tele',
      phone: '305-200-0001',
    });
    assert.strictEqual(teleRes.status, 403);

    const notFound = await patchLeadDetails(ciprianToken, 'lead-does-not-exist', {
      name: 'No Existe',
      phone: '305-200-9999',
    });
    assert.strictEqual(notFound.status, 404);
  });

  test('Distribuidor (admin) & Propietario (lider) edit own null-state leads with full fields, safe qualification merge, immutable protection & activity log', async () => {
    // Seed a null-state lead for Distribuidor with pre-existing scoring keys in qualification
    const distLead = await createLead(distToken, {
      name: 'Maria Inicial',
      phone: '305-300-0001',
      address: '200 Old Ave, Miami FL',
      notes: 'Nota inicial',
      qualification: {
        score: 88,
        tier: 'A',
        creditProfile: 'prime',
        housingStatus: 'owner',
        investmentPriority: 'high',
        whoCooks: 'usted',
      },
    });

    const editRes = await patchLeadDetails(distToken, distLead.id, {
      name: 'Maria Actualizada',
      phone: '+1 (305) 300-0099',
      address: '500 Brickell Ave, Miami FL',
      notes: 'Cliente interesada en demostración',
      leadSourceType: 'event',
      eventId: distEvent.id,
      qualification: {
        whoCooks: 'ambos',
        preferredTimeSlot: 'tarde',
        decisionMaker: 'pareja',
        usCreditEstablished: 'yes',
        usCreditScore: 765,
        usesGoldenTicket: true,
        goldenTicketArticles: ['Sartén Gourmet 10.5"', 'Juego de Ollas Royal'],
        addressCoords: { lat: 25.7617, lng: -80.1918 },
        // Attempt to tamper with scoring/workflow keys inside qualification
        score: 1,
        tier: 'D',
        reposoReason: 'hacked',
      },
      // Attempt to tamper with immutable/workflow top-level fields
      claimCode: 'HACK-9999',
      callOutcome: 'scheduled',
      category: 'orden',
      hasDemo: true,
      hasOrder: true,
      orderAmount: 99999,
      leaderAccountId: 'adm-kevin-legacy',
      createdAt: '2000-01-01T00:00:00.000Z',
    });

    assert.strictEqual(editRes.status, 200);
    assert.strictEqual(editRes.body.ok, true);
    assert.ok(editRes.body.state && Array.isArray(editRes.body.state.leads));

    const updated = editRes.body.lead;
    assert.strictEqual(updated.name, 'Maria Actualizada');
    assert.strictEqual(updated.phone, '+1 (305) 300-0099');
    assert.strictEqual(updated.address, '500 Brickell Ave, Miami FL');
    assert.strictEqual(updated.notes, 'Cliente interesada en demostración');
    assert.strictEqual(updated.leadSourceType, 'event');
    assert.strictEqual(updated.eventId, distEvent.id);
    assert.strictEqual(updated.eventName, distEvent.name);

    // Qualification updated fields + synced labels
    assert.strictEqual(updated.qualification.whoCooks, 'ambos');
    assert.strictEqual(updated.qualification.preferredTimeSlot, 'tarde');
    assert.strictEqual(updated.qualification.decisionMaker, 'pareja');
    assert.strictEqual(updated.qualification.usCreditEstablished, 'yes');
    assert.strictEqual(
      updated.qualification.usCreditLabel,
      'Sí, crédito establecido en EE. UU.'
    );
    assert.strictEqual(updated.qualification.usCreditScore, 765);
    assert.strictEqual(updated.qualification.usesGoldenTicket, true);
    assert.deepStrictEqual(updated.qualification.goldenTicketArticles, [
      'Sartén Gourmet 10.5"',
      'Juego de Ollas Royal',
    ]);
    assert.strictEqual(updated.qualification.goldenTicketArticle, 'Sartén Gourmet 10.5"');
    assert.deepStrictEqual(updated.qualification.addressCoords, {
      lat: 25.7617,
      lng: -80.1918,
    });

    // Existing scoring/workflow keys preserved!
    assert.strictEqual(updated.qualification.score, 88);
    assert.strictEqual(updated.qualification.tier, 'A');
    assert.strictEqual(updated.qualification.creditProfile, 'prime');
    assert.strictEqual(updated.qualification.housingStatus, 'owner');
    assert.strictEqual(updated.qualification.investmentPriority, 'high');
    assert.strictEqual(updated.qualification.reposoReason, undefined);

    // Immutable & workflow fields untouched!
    assert.strictEqual(updated.id, distLead.id);
    assert.strictEqual(updated.claimCode, distLead.claimCode);
    assert.strictEqual(updated.callOutcome, 'pending');
    assert.strictEqual(updated.category, 'none');
    assert.strictEqual(updated.hasDemo, false);
    assert.strictEqual(updated.hasOrder, false);
    assert.strictEqual(updated.orderAmount, null);
    assert.strictEqual(updated.leaderAccountId, 'adm-dist-sup');
    assert.strictEqual(updated.createdAt, distLead.createdAt);

    // Verify activity log 'lead_edited' recorded with changed fields
    const editLog = (editRes.body.state.activityLogs || []).find(
      (a) => a.action === 'lead_edited' && a.targetId === distLead.id
    );
    assert.ok(editLog, 'Expected lead_edited activity log entry');
    assert.strictEqual(editLog.category, 'leads');
    assert.strictEqual(editLog.leaderAccountId, 'adm-dist-sup');
    assert.match(editLog.summary, /nombre/);
    assert.match(editLog.summary, /teléfono/);
    assert.match(editLog.summary, /dirección/);
    assert.match(editLog.summary, /origen\/evento/);
    assert.match(editLog.summary, /cualificación/);
    assert.match(editLog.summary, /notas/);

    // Switch back from event -> general and disable golden ticket
    const revertSourceRes = await patchLeadDetails(distToken, distLead.id, {
      name: 'Maria Actualizada',
      phone: '305-300-0099', // same canonical phone reformatted -> MUST succeed
      leadSourceType: 'general',
      qualification: {
        usesGoldenTicket: false,
      },
    });
    assert.strictEqual(revertSourceRes.status, 200);
    assert.strictEqual(revertSourceRes.body.lead.leadSourceType, 'general');
    assert.strictEqual(revertSourceRes.body.lead.eventId, null);
    assert.strictEqual(revertSourceRes.body.lead.eventName, null);
    assert.strictEqual(revertSourceRes.body.lead.qualification.usesGoldenTicket, false);
    assert.strictEqual(revertSourceRes.body.lead.qualification.goldenTicketArticles, null);
    assert.strictEqual(revertSourceRes.body.lead.qualification.goldenTicketArticle, null);

    // Propietario (lider) editing own null-state lead
    const propLead = await createLead(ciprianToken, {
      name: 'Carlos Propietario',
      phone: '305-301-0001',
    });
    const propEdit = await patchLeadDetails(ciprianToken, propLead.id, {
      name: 'Carlos Editado',
      phone: '305-301-0002',
      address: '777 Coral Way',
      leadSourceType: 'event',
      eventId: ciprianEvent.id,
      qualification: {
        usCreditEstablished: 'building',
        usCreditScore: 640,
      },
    });
    assert.strictEqual(propEdit.status, 200);
    assert.strictEqual(propEdit.body.lead.name, 'Carlos Editado');
    assert.strictEqual(propEdit.body.lead.eventId, ciprianEvent.id);
    assert.strictEqual(
      propEdit.body.lead.qualification.usCreditLabel,
      'En proceso de construir crédito'
    );
  });

  test('Distribuidor & Propietario are blocked (403 LEAD_EDIT_LOCKED_STATE) in Reposo, Agendado/Cita, Demo, and Orden', async () => {
    // 1. Reposo (not_scheduled)
    const reposoLead = await createLead(ciprianToken, {
      name: 'Lead Reposo',
      phone: '305-400-0001',
    });
    const toReposo = await fetch(`${baseUrl}/api/leads/${reposoLead.id}`, {
      method: 'PATCH',
      headers: authHeaders(teleToken),
      body: JSON.stringify({ callOutcome: 'not_scheduled', reposoReason: 'No contestó' }),
    });
    assert.strictEqual(toReposo.status, 200);

    const blockedReposo = await patchLeadDetails(ciprianToken, reposoLead.id, {
      name: 'No Permitido',
      phone: '305-400-0001',
    });
    assert.strictEqual(blockedReposo.status, 403);
    assert.strictEqual(blockedReposo.body.code, 'LEAD_EDIT_LOCKED_STATE');

    // 2. Agendado / Cita (scheduled)
    const citaLead = await createLead(distToken, {
      name: 'Lead Cita',
      phone: '305-400-0002',
      scheduleNow: true,
      appointmentDate: '2026-12-28',
      appointmentSlot: 'tarde',
      appointmentTime: '15:30',
    });
    const blockedCita = await patchLeadDetails(distToken, citaLead.id, {
      name: 'No Permitido Cita',
      phone: '305-400-0002',
    });
    assert.strictEqual(blockedCita.status, 403);
    assert.strictEqual(blockedCita.body.code, 'LEAD_EDIT_LOCKED_STATE');

    // 3. Demo
    const demoLead = await createLead(distToken, {
      name: 'Lead Demo',
      phone: '305-400-0003',
      scheduleNow: true,
      appointmentDate: '2026-12-29',
      appointmentSlot: 'manana',
    });
    const toDemo = await fetch(`${baseUrl}/api/leads/${demoLead.id}`, {
      method: 'PATCH',
      headers: authHeaders(distToken),
      body: JSON.stringify({ category: 'demo' }),
    });
    assert.strictEqual(toDemo.status, 200);

    const blockedDemo = await patchLeadDetails(distToken, demoLead.id, {
      name: 'No Permitido Demo',
      phone: '305-400-0003',
    });
    assert.strictEqual(blockedDemo.status, 403);
    assert.strictEqual(blockedDemo.body.code, 'LEAD_EDIT_LOCKED_STATE');

    // 4. Orden
    const ordenLead = await createLead(ciprianToken, {
      name: 'Lead Orden',
      phone: '305-400-0004',
      scheduleNow: true,
      appointmentDate: '2026-12-30',
      appointmentSlot: 'noche',
    });
    const toOrden = await fetch(`${baseUrl}/api/leads/${ordenLead.id}`, {
      method: 'PATCH',
      headers: authHeaders(ciprianToken),
      body: JSON.stringify({ category: 'orden', orderAmount: 3250 }),
    });
    assert.strictEqual(toOrden.status, 200);

    const blockedOrden = await patchLeadDetails(ciprianToken, ordenLead.id, {
      name: 'No Permitido Orden',
      phone: '305-400-0004',
    });
    assert.strictEqual(blockedOrden.status, 403);
    assert.strictEqual(blockedOrden.body.code, 'LEAD_EDIT_LOCKED_STATE');
  });

  test('AI Manager edits ANY lead across ANY org in nulo, Reposo, Agendado/Cita, Demo, and Orden (NO password) preserving workflow & history intact', async () => {
    // 1. Nulo (Kevin's org)
    const nullLead = await createLead(kevinToken, {
      name: 'Kevin Nulo',
      phone: '305-500-0001',
      qualification: { score: 77, tier: 'B' },
    });
    const resNull = await patchLeadDetails(aiToken, nullLead.id, {
      name: 'Kevin Nulo Editado AI',
      phone: '305-500-0011',
      notes: 'Editado por AI en nulo',
    });
    assert.strictEqual(resNull.status, 200);
    assert.strictEqual(resNull.body.lead.name, 'Kevin Nulo Editado AI');
    assert.strictEqual(resNull.body.lead.leaderAccountId, 'adm-kevin-legacy');
    assert.strictEqual(resNull.body.lead.qualification.score, 77);

    // 2. Reposo (Ciprian's org) — preserve reposoReason & reposoHistory
    const reposoLead = await createLead(ciprianToken, {
      name: 'Ciprian Reposo AI',
      phone: '305-500-0002',
    });
    const rPatch = await fetch(`${baseUrl}/api/leads/${reposoLead.id}`, {
      method: 'PATCH',
      headers: authHeaders(teleToken),
      body: JSON.stringify({ callOutcome: 'not_scheduled', reposoReason: 'Viajando esta semana' }),
    });
    assert.strictEqual(rPatch.status, 200);
    const beforeReposo = (await rPatch.json()).lead;

    const resReposo = await patchLeadDetails(aiToken, reposoLead.id, {
      name: 'Ciprian Reposo Corregido',
      phone: '305-500-0022',
      address: '900 Ocean Dr',
      qualification: { whoCooks: 'pareja' },
    });
    assert.strictEqual(resReposo.status, 200);
    assert.strictEqual(resReposo.body.lead.name, 'Ciprian Reposo Corregido');
    assert.strictEqual(resReposo.body.lead.callOutcome, 'not_scheduled');
    assert.strictEqual(resReposo.body.lead.reposoReason, 'Viajando esta semana');
    assert.strictEqual(
      resReposo.body.lead.reposoHistory.length,
      beforeReposo.reposoHistory.length
    );
    assert.ok(resReposo.body.lead.reposoHistory.length >= 1);
    assert.strictEqual(resReposo.body.lead.qualification.whoCooks, 'pareja');

    // 3. Agendado / Cita (Distribuidor's org) — preserve appointmentDate, appointmentSlot, appointmentTime, scheduledInHot
    const citaLead = await createLead(distToken, {
      name: 'Dist Cita AI',
      phone: '305-500-0003',
      scheduleNow: true,
      appointmentDate: '2026-12-27',
      appointmentSlot: 'tarde',
      appointmentTime: '16:15',
    });
    const resCita = await patchLeadDetails(aiToken, citaLead.id, {
      name: 'Dist Cita Corregida',
      phone: '305-500-0033',
      notes: 'Corregido teléfono antes de cita',
      qualification: { preferredTimeSlot: 'tarde', usCreditScore: 720 },
    });
    assert.strictEqual(resCita.status, 200);
    assert.strictEqual(resCita.body.lead.name, 'Dist Cita Corregida');
    assert.strictEqual(resCita.body.lead.callOutcome, 'scheduled');
    assert.strictEqual(resCita.body.lead.category, 'cita');
    assert.strictEqual(resCita.body.lead.appointmentDate, '2026-12-27');
    assert.strictEqual(resCita.body.lead.appointmentSlot, 'tarde');
    assert.strictEqual(resCita.body.lead.appointmentTime, '16:15');
    assert.strictEqual(resCita.body.lead.scheduledInHot, true);
    assert.strictEqual(resCita.body.lead.qualification.usCreditScore, 720);

    // 4. Demo (Distribuidor's org) — preserve hasDemo
    const demoLead = await createLead(distToken, {
      name: 'Dist Demo AI',
      phone: '305-500-0004',
      scheduleNow: true,
      appointmentDate: '2026-12-26',
      appointmentSlot: 'manana',
    });
    await fetch(`${baseUrl}/api/leads/${demoLead.id}`, {
      method: 'PATCH',
      headers: authHeaders(distToken),
      body: JSON.stringify({ category: 'demo' }),
    });
    const resDemo = await patchLeadDetails(aiToken, demoLead.id, {
      name: 'Dist Demo Corregida',
      phone: '305-500-0044',
    });
    assert.strictEqual(resDemo.status, 200);
    assert.strictEqual(resDemo.body.lead.hasDemo, true);
    assert.strictEqual(resDemo.body.lead.category, 'demo');

    // 5. Orden (Ciprian's org) — preserve hasOrder, orderAmount, orderVerificationStatus
    const ordenLead = await createLead(ciprianToken, {
      name: 'Ciprian Orden AI',
      phone: '305-500-0005',
      scheduleNow: true,
      appointmentDate: '2026-12-25',
      appointmentSlot: 'noche',
      appointmentTime: '19:00',
    });
    const toOrden = await fetch(`${baseUrl}/api/leads/${ordenLead.id}`, {
      method: 'PATCH',
      headers: authHeaders(ciprianToken),
      body: JSON.stringify({ category: 'ambas', orderAmount: 4850 }),
    });
    assert.strictEqual(toOrden.status, 200);

    // Verify order via AI Manager so we also test verified Orden preservation
    const verifyOrderRes = await fetch(`${baseUrl}/api/leads/${ordenLead.id}`, {
      method: 'PATCH',
      headers: authHeaders(aiToken),
      body: JSON.stringify({ verifyOrder: true }),
    });
    assert.strictEqual(verifyOrderRes.status, 200);

    const resOrden = await patchLeadDetails(aiToken, ordenLead.id, {
      name: 'Ciprian Orden Corregida',
      phone: '305-500-0055',
      address: '1234 Collins Ave',
      notes: 'Dirección corregida para entrega',
    });
    assert.strictEqual(resOrden.status, 200);
    assert.strictEqual(resOrden.body.lead.name, 'Ciprian Orden Corregida');
    assert.strictEqual(resOrden.body.lead.hasDemo, true);
    assert.strictEqual(resOrden.body.lead.hasOrder, true);
    assert.strictEqual(resOrden.body.lead.orderAmount, 4850);
    assert.strictEqual(resOrden.body.lead.orderVerificationStatus, 'verified');
    assert.ok(resOrden.body.lead.orderVerifiedAt);
    assert.strictEqual(resOrden.body.lead.category, 'ambas');
    assert.strictEqual(resOrden.body.lead.appointmentDate, '2026-12-25');
    assert.strictEqual(resOrden.body.lead.appointmentSlot, 'noche');
    assert.strictEqual(resOrden.body.lead.appointmentTime, '19:00');
  });

  test('Cross-org isolation & Propietario cross-Distribuidor authorization gate', async () => {
    const ciprianLead = await createLead(ciprianToken, {
      name: 'Lead Solo Ciprian',
      phone: '305-600-0001',
    });
    const kevinLead = await createLead(kevinToken, {
      name: 'Lead Solo Kevin',
      phone: '305-600-0002',
    });
    const distLead = await createLead(distToken, {
      name: 'Lead Solo Dist Sup',
      phone: '305-600-0003',
    });

    // Distribuidor CANNOT edit Ciprian's or Kevin's null-state leads -> 403 + alert
    const distHitsCiprian = await patchLeadDetails(distToken, ciprianLead.id, {
      name: 'Cross Org Fail',
      phone: '305-600-0001',
    });
    assert.strictEqual(distHitsCiprian.status, 403);

    // Propietario Ciprian CANNOT edit Propietario Kevin's null-state lead -> 403 + alert
    const cipHitsKevin = await patchLeadDetails(ciprianToken, kevinLead.id, {
      name: 'Cross Prop Fail',
      phone: '305-600-0002',
    });
    assert.strictEqual(cipHitsKevin.status, 403);

    // Propietario Ciprian CANNOT edit supervised Distribuidor's lead BEFORE AI Manager authorizes cross-dist
    const cipHitsDistBefore = await patchLeadDetails(ciprianToken, distLead.id, {
      name: 'Before Auth Fail',
      phone: '305-600-0003',
    });
    assert.strictEqual(cipHitsDistBefore.status, 403);

    // Verify rbac_unauthorized_attempt alerts were recorded
    const aiStateBefore = await (
      await fetch(`${baseUrl}/api/state`, { headers: authHeaders(aiToken) })
    ).json();
    const crossOrgAlerts = (aiStateBefore.securityAlerts || []).filter(
      (a) =>
        a.code === 'rbac_unauthorized_attempt' &&
        a.metadata?.reason === 'cross_org_lead_edit_denied'
    );
    assert.ok(crossOrgAlerts.length >= 3, 'Expected rbac_unauthorized_attempt alerts for cross-org edit attempts');

    // AI Manager enables cross-Distribuidor authorization for AdminCiprian ('default')
    const authToggle = await fetch(
      `${baseUrl}/api/ai-manager/accounts/default/cross-distribuidor-transfer-auth`,
      {
        method: 'PATCH',
        headers: authHeaders(aiToken),
        body: JSON.stringify({ authorized: true }),
      }
    );
    assert.strictEqual(authToggle.status, 200);

    // Now Propietario Ciprian CAN edit supervised Distribuidor's null-state lead
    const cipHitsDistAfter = await patchLeadDetails(ciprianToken, distLead.id, {
      name: 'Lead Dist Editado Por Prop',
      phone: '305-600-0003',
      leadSourceType: 'event',
      eventId: distEvent.id,
    });
    assert.strictEqual(cipHitsDistAfter.status, 200);
    assert.strictEqual(cipHitsDistAfter.body.lead.name, 'Lead Dist Editado Por Prop');
    assert.strictEqual(cipHitsDistAfter.body.lead.leaderAccountId, 'adm-dist-sup');
    assert.strictEqual(cipHitsDistAfter.body.lead.eventId, distEvent.id);

    // Even WITH cross-Distribuidor auth, Propietario Ciprian can NEVER edit another Propietario's (Kevin's) lead!
    const cipStillBlockedOnKevin = await patchLeadDetails(ciprianToken, kevinLead.id, {
      name: 'Still Blocked On Kevin',
      phone: '305-600-0002',
    });
    assert.strictEqual(cipStillBlockedOnKevin.status, 403);

    // Cross-org event assignment must be rejected
    const badEvent = await patchLeadDetails(ciprianToken, ciprianLead.id, {
      name: 'Lead Solo Ciprian',
      phone: '305-600-0001',
      leadSourceType: 'event',
      eventId: kevinEvent.id,
    });
    assert.strictEqual(badEvent.status, 403);
  });

  test('Validation errors (400 bad name/phone/qualification, 409 duplicate canonical phone, 200 keeping own phone)', async () => {
    const leadA = await createLead(ciprianToken, {
      name: 'Lead Validacion A',
      phone: '(305) 700-1111',
    });
    const leadB = await createLead(ciprianToken, {
      name: 'Lead Validacion B',
      phone: '305-700-2222',
    });

    // Bad name (too short)
    const badNameShort = await patchLeadDetails(ciprianToken, leadA.id, {
      name: 'A',
      phone: '305-700-1111',
    });
    assert.strictEqual(badNameShort.status, 400);

    // Bad name (too long > 140)
    const badNameLong = await patchLeadDetails(ciprianToken, leadA.id, {
      name: 'X'.repeat(141),
      phone: '305-700-1111',
    });
    assert.strictEqual(badNameLong.status, 400);

    // Bad phone
    const badPhone = await patchLeadDetails(ciprianToken, leadA.id, {
      name: 'Lead Validacion A',
      phone: '123',
    });
    assert.strictEqual(badPhone.status, 400);

    // Bad credit score
    const badScore = await patchLeadDetails(ciprianToken, leadA.id, {
      name: 'Lead Validacion A',
      phone: '305-700-1111',
      qualification: { usCreditScore: 250 },
    });
    assert.strictEqual(badScore.status, 400);

    // Bad coordinates
    const badCoords = await patchLeadDetails(ciprianToken, leadA.id, {
      name: 'Lead Validacion A',
      phone: '305-700-1111',
      qualification: { addressCoords: { lat: 120, lng: -80 } },
    });
    assert.strictEqual(badCoords.status, 400);

    // Duplicate canonical phone colliding with leadB -> 409
    const dupPhone = await patchLeadDetails(ciprianToken, leadA.id, {
      name: 'Lead Validacion A',
      phone: '+1 (305) 700-2222',
    });
    assert.strictEqual(dupPhone.status, 409);
    assert.strictEqual(dupPhone.body.code, 'DUPLICATE_PHONE');

    // Keeping leadA's OWN phone (even reformatted) -> 200
    const samePhone = await patchLeadDetails(ciprianToken, leadA.id, {
      name: 'Lead Validacion A Renovado',
      phone: '+1 305-700-1111',
      notes: 'Mismo teléfono permitido',
    });
    assert.strictEqual(samePhone.status, 200);
    assert.strictEqual(samePhone.body.lead.name, 'Lead Validacion A Renovado');
    assert.strictEqual(samePhone.body.lead.phone, '+1 305-700-1111');
    assert.strictEqual(leadB.phone, '305-700-2222');
  });

  test('AI Manager-exclusive Lead Reset (POST /api/ai-manager/leads/:id/reset) restores neutral state, enforces RBAC, preserves identity/qualification, and re-enables Propietario/Distribuidor edit', async () => {
    const resetTarget = await createLead(ciprianToken, {
      name: 'Lead Para Resetear',
      phone: '305-800-9999',
      address: '900 Brickell Ave',
      notes: 'Cliente interesado en extractor',
      leadSourceType: 'event',
      eventId: ciprianEvent.id,
      qualification: {
        whoCooks: 'ambos',
        preferredTimeSlot: 'tarde',
        decisionMaker: 'usted',
        usCreditEstablished: 'yes',
        usCreditScore: 745,
        usesGoldenTicket: true,
        goldenTicketArticles: ['Purificador de agua'],
      },
      scheduleNow: true,
      appointmentDate: '2026-12-28',
      appointmentSlot: 'tarde',
      appointmentTime: '15:30',
    });

    // Advance to verified Orden + Demo
    const toOrden = await fetch(`${baseUrl}/api/leads/${resetTarget.id}`, {
      method: 'PATCH',
      headers: authHeaders(ciprianToken),
      body: JSON.stringify({ category: 'ambas', orderAmount: 5200 }),
    });
    assert.strictEqual(toOrden.status, 200);

    // Unauthenticated -> 401
    const unauth = await fetch(`${baseUrl}/api/ai-manager/leads/${resetTarget.id}/reset`, {
      method: 'POST',
    });
    assert.strictEqual(unauth.status, 401);

    // Non-AI Manager roles (Propietario, Distribuidor, Vendedor, Telemarketing) -> 403
    for (const [label, tok] of [
      ['Propietario', ciprianToken],
      ['Distribuidor', distToken],
      ['Vendedor', vendToken],
      ['Telemarketing', teleToken],
    ]) {
      const denied = await fetch(`${baseUrl}/api/ai-manager/leads/${resetTarget.id}/reset`, {
        method: 'POST',
        headers: authHeaders(tok),
      });
      assert.strictEqual(denied.status, 403, `${label} must get 403 on AI Manager lead reset`);
    }

    // Nonexistent lead -> 404
    const notFound = await fetch(`${baseUrl}/api/ai-manager/leads/nonexistent-reset-id/reset`, {
      method: 'POST',
      headers: authHeaders(aiToken),
    });
    assert.strictEqual(notFound.status, 404);

    // Before reset, Propietario CANNOT edit this lead (locked state)
    const editBeforeReset = await patchLeadDetails(ciprianToken, resetTarget.id, {
      name: 'Intento Antes Reset',
      phone: '305-800-9999',
    });
    assert.strictEqual(editBeforeReset.status, 403);
    assert.strictEqual(editBeforeReset.body.code, 'LEAD_EDIT_LOCKED_STATE');

    // AI Manager resets lead -> 200 without password
    const resetRes = await fetch(`${baseUrl}/api/ai-manager/leads/${resetTarget.id}/reset`, {
      method: 'POST',
      headers: authHeaders(aiToken),
    });
    assert.strictEqual(resetRes.status, 200);
    const resetBody = await resetRes.json();
    assert.strictEqual(resetBody.ok, true);
    const l = resetBody.lead;

    // Workflow completely neutral
    assert.strictEqual(isLeadInNullState(l), true);
    assert.strictEqual(l.called, false);
    assert.strictEqual(l.callOutcome, 'pending');
    assert.strictEqual(l.category, 'none');
    assert.strictEqual(l.hasDemo, false);
    assert.strictEqual(l.hasOrder, false);
    assert.strictEqual(l.orderAmount, null);
    assert.strictEqual(l.orderVerificationStatus, 'none');
    assert.strictEqual(l.appointmentDate, null);
    assert.strictEqual(l.appointmentSlot, null);
    assert.strictEqual(l.appointmentTime, null);
    assert.strictEqual(l.sellerLocked, false);
    assert.strictEqual(l.promoCodeInvalidated, false);
    assert.strictEqual(l.reposoReason, null);

    // Identity, event, notes, and customer qualification answers preserved intact
    assert.strictEqual(l.name, 'Lead Para Resetear');
    assert.strictEqual(l.phone, '305-800-9999');
    assert.strictEqual(l.address, '900 Brickell Ave');
    assert.strictEqual(l.notes, 'Cliente interesado en extractor');
    assert.strictEqual(l.eventId, ciprianEvent.id);
    assert.strictEqual(l.qualification.whoCooks, 'ambos');
    assert.strictEqual(l.qualification.usCreditScore, 745);
    assert.deepStrictEqual(l.qualification.goldenTicketArticles, ['Purificador de agua']);

    // Activity log records lead_reset
    assert.ok(
      (resetBody.state.activityLogs || []).some(
        (entry) => entry.action === 'lead_reset' && entry.targetId === resetTarget.id
      ),
      'Expected lead_reset activity log entry'
    );

    // Once reset back to null state, Propietario CAN edit the lead again!
    const editAfterReset = await patchLeadDetails(ciprianToken, resetTarget.id, {
      name: 'Lead Editado Tras Reset',
      phone: '305-800-9999',
    });
    assert.strictEqual(editAfterReset.status, 200);
    assert.strictEqual(editAfterReset.body.lead.name, 'Lead Editado Tras Reset');
  });
});
