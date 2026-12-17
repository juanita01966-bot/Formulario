import test, { describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const TEST_STORE_FILE = path.join(
  os.tmpdir(),
  `royal-qual-tm-rating-store-${process.pid}-${Date.now()}.json`
);
const TEST_AUTH_FILE = path.join(
  os.tmpdir(),
  `royal-qual-tm-rating-auth-${process.pid}-${Date.now()}.json`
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
const TELE_PASS = 'TeleQual2026!';
const VEND_PASS = 'VendQual2026!';

function makeScrypt(secret) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(secret, salt, 64).toString('hex');
  return { salt, hash };
}

const telePwd = makeScrypt(TELE_PASS);
const vendPwd = makeScrypt(VEND_PASS);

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
      updatedAt: '2026-12-17T00:00:00.000Z',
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
          updatedAt: '2026-12-17T00:00:00.000Z',
        },
        {
          id: 'tele-qual-1',
          username: 'TeleQual',
          displayName: 'Sofia Telemarketing',
          role: 'telemarketing',
          tag: 'TELE-QUAL',
          leaderAccountId: 'default',
          active: true,
          passwordSalt: telePwd.salt,
          passwordHash: telePwd.hash,
          pinSalt: null,
          pinHash: null,
          tokenVersion: 1,
          createdAt: '2026-11-18T00:30:00.000Z',
          updatedAt: '2026-12-17T00:00:00.000Z',
        },
        {
          id: 'vend-qual-1',
          username: 'VendQual',
          displayName: 'Carlos Vendedor',
          role: 'vendedor',
          tag: 'VEND-QUAL',
          leaderAccountId: 'default',
          active: true,
          passwordSalt: vendPwd.salt,
          passwordHash: vendPwd.hash,
          pinSalt: null,
          pinHash: null,
          tokenVersion: 1,
          createdAt: '2026-11-18T00:30:00.000Z',
          updatedAt: '2026-12-17T00:00:00.000Z',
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
  sanitizeQualification,
  sanitizeTelemarketingRating,
  normalizeLeadRecord,
  mapLeadRow,
  buildGoogleCalendarEventPayload,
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

let phoneSeq = 100;
function nextPhone(prefix = '305') {
  phoneSeq += 1;
  return `${prefix}789${String(phoneSeq).padStart(4, '0')}`;
}

describe('Prospect Qualification Questions & Optional Telemarketing Rating', () => {
  let server;
  let baseUrl;
  let aiToken;
  let adminToken;
  let teleToken;
  let vendToken;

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

    const adminLogin = await loginPin2FA(baseUrl, 'AdminCiprian', CIPRIAN_PASS, CIPRIAN_PIN);
    adminToken = adminLogin.sessionToken;

    const teleLogin = await loginDirect(baseUrl, 'TeleQual', TELE_PASS);
    teleToken = teleLogin.sessionToken;

    const vendLogin = await loginDirect(baseUrl, 'VendQual', VEND_PASS);
    vendToken = vendLogin.sessionToken;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    for (const file of [TEST_STORE_FILE, TEST_AUTH_FILE]) {
      try {
        if (fs.existsSync(file)) fs.unlinkSync(file);
      } catch {
        // ignore cleanup errors
      }
    }
  });

  test('1. Unit: sanitizeQualification, sanitizeTelemarketingRating, normalizeLeadRecord, mapLeadRow & GCal builder', () => {
    // sanitizeTelemarketingRating
    assert.strictEqual(sanitizeTelemarketingRating(1), 1);
    assert.strictEqual(sanitizeTelemarketingRating(5), 5);
    assert.strictEqual(sanitizeTelemarketingRating('4'), 4);
    assert.strictEqual(sanitizeTelemarketingRating(0), null);
    assert.strictEqual(sanitizeTelemarketingRating(6), null);
    assert.strictEqual(sanitizeTelemarketingRating(3.5), null);
    assert.strictEqual(sanitizeTelemarketingRating('abc'), null);
    assert.strictEqual(sanitizeTelemarketingRating(null), null);
    assert.strictEqual(sanitizeTelemarketingRating(true), null);

    // sanitizeQualification preserves new fields & legacy decisionMaker
    const clean = sanitizeQualification({
      whoCooks: '  AMBOS ',
      householdWorkStatus: ' UNO_SOLO ',
      waterSource: ' COMPRAN ',
      decisionMaker: 'pareja',
      telemarketingRating: 4,
      telemarketingRatedBy: 'Sofia Telemarketing',
      telemarketingRatedAt: '2026-12-17T10:00:00.000Z',
    });
    assert.strictEqual(clean.whoCooks, 'ambos');
    assert.strictEqual(clean.householdWorkStatus, 'uno_solo');
    assert.strictEqual(clean.waterSource, 'compran');
    assert.strictEqual(clean.decisionMaker, 'pareja');
    assert.strictEqual(clean.telemarketingRating, 4);
    assert.strictEqual(clean.telemarketingRatedBy, 'Sofia Telemarketing');
    assert.strictEqual(clean.telemarketingRatedAt, '2026-12-17T10:00:00.000Z');

    // Invalid enum values sanitize to null
    const bad = sanitizeQualification({
      householdWorkStatus: 'ninguno',
      waterSource: 'pozo',
      telemarketingRating: 9,
      telemarketingRatedBy: 'Ghost',
      telemarketingRatedAt: '2026-12-17T10:00:00.000Z',
    });
    assert.strictEqual(bad.householdWorkStatus, null);
    assert.strictEqual(bad.waterSource, null);
    assert.strictEqual(bad.telemarketingRating, null);
    assert.strictEqual(bad.telemarketingRatedBy, null);
    assert.strictEqual(bad.telemarketingRatedAt, null);

    // normalizeLeadRecord & mapLeadRow surface top-level rating from qualification JSONB
    const normalized = normalizeLeadRecord({
      id: 'lead-unit-1',
      name: 'Legacy Lead',
      phone: '3055551111',
      qualification: {
        whoCooks: 'usted',
        householdWorkStatus: 'ambos',
        waterSource: 'llave',
        decisionMaker: 'ambos',
        telemarketingRating: 4,
        telemarketingRatedBy: 'Sofia Telemarketing',
        telemarketingRatedAt: '2026-12-17T10:00:00.000Z',
      },
    });
    assert.strictEqual(normalized.telemarketingRating, 4);
    assert.strictEqual(normalized.telemarketingRatedBy, 'Sofia Telemarketing');
    assert.strictEqual(normalized.telemarketingRatedAt, '2026-12-17T10:00:00.000Z');
    assert.strictEqual(normalized.qualification.decisionMaker, 'ambos');
    assert.strictEqual(normalized.qualification.householdWorkStatus, 'ambos');
    assert.strictEqual(normalized.qualification.waterSource, 'llave');

    const mapped = mapLeadRow({
      id: 'lead-row-1',
      name: 'Supabase Row',
      phone: '3055552222',
      claim_code: 'RP-ROW1',
      qualification: {
        whoCooks: 'pareja',
        householdWorkStatus: 'uno_solo',
        waterSource: 'compran',
        telemarketingRating: 5,
        telemarketingRatedBy: 'Sofia Telemarketing',
        telemarketingRatedAt: '2026-12-17T11:00:00.000Z',
      },
      created_at: '2026-12-17T10:00:00.000Z',
    });
    assert.strictEqual(mapped.telemarketingRating, 5);
    assert.strictEqual(mapped.telemarketingRatedBy, 'Sofia Telemarketing');
    assert.strictEqual(mapped.qualification.householdWorkStatus, 'uno_solo');
    assert.strictEqual(mapped.qualification.waterSource, 'compran');

    // Google Calendar payload formats Trabajo hogar, Agua, and Calificación TM
    const gcal = buildGoogleCalendarEventPayload(
      {
        ...normalized,
        appointmentDate: '2026-12-20',
        appointmentSlot: 'tarde',
        appointmentTime: '15:00',
        priorityLevel: 1,
      },
      { calendarId: 'cal-1', reminderMinutes: 30 },
      [],
      []
    );
    assert.ok(gcal.description.includes('Trabajo hogar: Trabajan los dos'));
    assert.ok(gcal.description.includes('Agua: Llave / grifo / sink / plumilla'));
    assert.ok(gcal.description.includes('Calificación TM: ★ 4/5'));
    assert.ok(gcal.description.includes('Decisiones: ambos'));

    const gcalCompran = buildGoogleCalendarEventPayload(
      {
        ...mapped,
        appointmentDate: '2026-12-21',
        appointmentSlot: 'manana',
        priorityLevel: 2,
      },
      { calendarId: 'cal-1', reminderMinutes: 30 },
      [],
      []
    );
    assert.ok(gcalCompran.description.includes('Trabajo hogar: Trabaja uno solo'));
    assert.ok(gcalCompran.description.includes('Agua: Compran agua'));
    assert.ok(gcalCompran.description.includes('Calificación TM: ★ 5/5'));
  });

  test('2. Public QR lead + quiz PATCH saves whoCooks, householdWorkStatus, waterSource while preserving addressCoords & captureChannel', async () => {
    // Reject forged top-level telemarketingRating on public POST
    const forgedRes = await fetch(`${baseUrl}/api/leads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Public Forger',
        phone: nextPhone(),
        address: '100 Biscayne Blvd',
        acceptedTerms: true,
        telemarketingRating: 5,
      }),
    });
    assert.strictEqual(forgedRes.status, 403);

    // Public QR creation with addressCoords + spoofed qualification.telemarketingRating (must be stripped)
    const createRes = await fetch(`${baseUrl}/api/leads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Maria QR Cliente',
        phone: nextPhone(),
        address: '2500 Brickell Ave, Miami, FL',
        acceptedTerms: true,
        referralCode: 'VEND-QUAL',
        qualification: {
          addressCoords: { lat: 25.758, lng: -80.193 },
          telemarketingRating: 5,
          telemarketingRatedBy: 'Fake',
        },
      }),
    });
    assert.strictEqual(createRes.status, 201);
    const created = await createRes.json();
    const leadId = created.lead.id;
    assert.strictEqual(created.lead.captureChannel, 'qr');
    assert.deepStrictEqual(created.lead.qualification.addressCoords, { lat: 25.758, lng: -80.193 });
    assert.strictEqual(created.lead.telemarketingRating, null);
    assert.strictEqual(created.lead.qualification.telemarketingRating, undefined);

    // Public quiz PATCH adds whoCooks, householdWorkStatus, waterSource (and tries to spoof telemarketingRating)
    const quizRes = await fetch(`${baseUrl}/api/leads/${leadId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        qualification: {
          whoCooks: 'ambos',
          householdWorkStatus: 'ambos',
          waterSource: 'compran',
          telemarketingRating: 5,
        },
      }),
    });
    assert.strictEqual(quizRes.status, 200);
    const quizData = await quizRes.json();
    assert.strictEqual(quizData.lead.qualification.whoCooks, 'ambos');
    assert.strictEqual(quizData.lead.qualification.householdWorkStatus, 'ambos');
    assert.strictEqual(quizData.lead.qualification.waterSource, 'compran');
    assert.deepStrictEqual(quizData.lead.qualification.addressCoords, { lat: 25.758, lng: -80.193 });
    assert.strictEqual(quizData.lead.qualification.captureChannel, 'qr');
    assert.strictEqual(quizData.lead.qualification.telemarketingRating, undefined);
  });

  test('3. Manual lead creation (authenticated POST /api/leads) & editing (PATCH /api/leads/:id/details) validate householdWorkStatus & waterSource', async () => {
    // Reject invalid householdWorkStatus on manual creation
    const badWorkCreate = await fetch(`${baseUrl}/api/leads`, {
      method: 'POST',
      headers: authJsonHeaders(adminToken),
      body: JSON.stringify({
        name: 'Invalid Work Lead',
        phone: nextPhone(),
        address: '123 Main St',
        acceptedTerms: true,
        qualification: {
          householdWorkStatus: 'invalido',
        },
      }),
    });
    assert.strictEqual(badWorkCreate.status, 400);

    // Reject invalid waterSource on manual creation
    const badWaterCreate = await fetch(`${baseUrl}/api/leads`, {
      method: 'POST',
      headers: authJsonHeaders(adminToken),
      body: JSON.stringify({
        name: 'Invalid Water Lead',
        phone: nextPhone(),
        address: '123 Main St',
        acceptedTerms: true,
        qualification: {
          waterSource: 'embotellada_rara',
        },
      }),
    });
    assert.strictEqual(badWaterCreate.status, 400);

    // Valid manual creation with new qualification fields
    const createRes = await fetch(`${baseUrl}/api/leads`, {
      method: 'POST',
      headers: authJsonHeaders(adminToken),
      body: JSON.stringify({
        name: 'Pedro Manual',
        phone: nextPhone(),
        address: '456 Coral Way',
        acceptedTerms: true,
        referralCode: 'VEND-QUAL',
        qualification: {
          whoCooks: 'pareja',
          householdWorkStatus: 'uno_solo',
          waterSource: 'llave',
        },
      }),
    });
    assert.strictEqual(createRes.status, 201);
    const { lead } = await createRes.json();
    assert.strictEqual(lead.captureChannel, 'manual');
    assert.strictEqual(lead.qualification.whoCooks, 'pareja');
    assert.strictEqual(lead.qualification.householdWorkStatus, 'uno_solo');
    assert.strictEqual(lead.qualification.waterSource, 'llave');

    // Telemarketing stamps rating=4 on this lead before /details edit
    const rateRes = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
      method: 'PATCH',
      headers: authJsonHeaders(teleToken),
      body: JSON.stringify({ telemarketingRating: 4 }),
    });
    assert.strictEqual(rateRes.status, 200);
    const rated = await rateRes.json();
    assert.strictEqual(rated.lead.telemarketingRating, 4);
    assert.strictEqual(rated.lead.telemarketingRatedBy, 'Sofia Telemarketing');
    assert.ok(rated.lead.telemarketingRatedAt);

    // /details rejects invalid householdWorkStatus
    const badEditWork = await fetch(`${baseUrl}/api/leads/${lead.id}/details`, {
      method: 'PATCH',
      headers: authJsonHeaders(adminToken),
      body: JSON.stringify({
        name: 'Pedro Manual',
        phone: lead.phone,
        qualification: { householdWorkStatus: 'nadie' },
      }),
    });
    assert.strictEqual(badEditWork.status, 400);

    // /details rejects invalid waterSource
    const badEditWater = await fetch(`${baseUrl}/api/leads/${lead.id}/details`, {
      method: 'PATCH',
      headers: authJsonHeaders(adminToken),
      body: JSON.stringify({
        name: 'Pedro Manual',
        phone: lead.phone,
        qualification: { waterSource: 'rio' },
      }),
    });
    assert.strictEqual(badEditWater.status, 400);

    // /details rejects invalid telemarketingRating
    const badEditRating = await fetch(`${baseUrl}/api/leads/${lead.id}/details`, {
      method: 'PATCH',
      headers: authJsonHeaders(adminToken),
      body: JSON.stringify({
        name: 'Pedro Manual',
        phone: lead.phone,
        qualification: { telemarketingRating: 7 },
      }),
    });
    assert.strictEqual(badEditRating.status, 400);

    // Valid /details edit updates householdWorkStatus & waterSource while preserving telemarketingRating metadata
    const editRes = await fetch(`${baseUrl}/api/leads/${lead.id}/details`, {
      method: 'PATCH',
      headers: authJsonHeaders(adminToken),
      body: JSON.stringify({
        name: 'Pedro Manual Editado',
        phone: lead.phone,
        qualification: {
          whoCooks: 'ambos',
          householdWorkStatus: 'ambos',
          waterSource: 'compran',
        },
      }),
    });
    assert.strictEqual(editRes.status, 200);
    const edited = await editRes.json();
    assert.strictEqual(edited.lead.qualification.whoCooks, 'ambos');
    assert.strictEqual(edited.lead.qualification.householdWorkStatus, 'ambos');
    assert.strictEqual(edited.lead.qualification.waterSource, 'compran');
    assert.strictEqual(edited.lead.telemarketingRating, 4);
    assert.strictEqual(edited.lead.telemarketingRatedBy, 'Sofia Telemarketing');
    assert.strictEqual(edited.lead.qualification.telemarketingRating, 4);
    assert.strictEqual(edited.lead.qualification.telemarketingRatedBy, 'Sofia Telemarketing');
    assert.strictEqual(edited.lead.qualification.telemarketingRatedAt, rated.lead.telemarketingRatedAt);

    // Explicit clear of telemarketingRating via /details clears both top-level and qualification
    const clearDetailsRes = await fetch(`${baseUrl}/api/leads/${lead.id}/details`, {
      method: 'PATCH',
      headers: authJsonHeaders(adminToken),
      body: JSON.stringify({
        name: 'Pedro Manual Editado',
        phone: lead.phone,
        qualification: { telemarketingRating: null },
      }),
    });
    assert.strictEqual(clearDetailsRes.status, 200);
    const clearedDetails = await clearDetailsRes.json();
    assert.strictEqual(clearedDetails.lead.telemarketingRating, null);
    assert.strictEqual(clearedDetails.lead.telemarketingRatedBy, null);
    assert.strictEqual(clearedDetails.lead.telemarketingRatedAt, null);
    assert.strictEqual(clearedDetails.lead.qualification.telemarketingRating, null);
  });

  test('4. Telemarketing scheduling: priorityLevel required, telemarketingRating strictly OPTIONAL', async () => {
    const createRes = await fetch(`${baseUrl}/api/leads`, {
      method: 'POST',
      headers: authJsonHeaders(adminToken),
      body: JSON.stringify({
        name: 'Laura Sin Estrellas',
        phone: nextPhone(),
        address: '800 Flagler St',
        acceptedTerms: true,
        referralCode: 'VEND-QUAL',
      }),
    });
    assert.strictEqual(createRes.status, 201);
    const { lead } = await createRes.json();

    // Missing priorityLevel still fails with 400 PRIORITY_LEVEL_REQUIRED
    const noPrioRes = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
      method: 'PATCH',
      headers: authJsonHeaders(teleToken),
      body: JSON.stringify({
        callOutcome: 'scheduled',
        appointmentDate: '2026-12-22',
        appointmentSlot: 'tarde',
      }),
    });
    assert.strictEqual(noPrioRes.status, 400);
    const noPrioData = await noPrioRes.json();
    assert.strictEqual(noPrioData.code, 'PRIORITY_LEVEL_REQUIRED');

    // Scheduling WITH priorityLevel=1 and WITHOUT telemarketingRating succeeds
    const schedRes = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
      method: 'PATCH',
      headers: authJsonHeaders(teleToken),
      body: JSON.stringify({
        callOutcome: 'scheduled',
        appointmentDate: '2026-12-22',
        appointmentSlot: 'tarde',
        appointmentTime: '15:30',
        priorityLevel: 1,
      }),
    });
    assert.strictEqual(schedRes.status, 200);
    const schedData = await schedRes.json();
    assert.strictEqual(schedData.lead.callOutcome, 'scheduled');
    assert.strictEqual(schedData.lead.priorityLevel, 1);
    assert.strictEqual(schedData.lead.telemarketingRating, null);
    assert.strictEqual(schedData.lead.telemarketingRatedBy, null);
    assert.strictEqual(schedData.lead.telemarketingRatedAt, null);
  });

  test('5. Telemarketing scheduling WITH priorityLevel=1, telemarketingRating=5 & optional householdWorkStatus/waterSource saves all and exposes to Vendedor', async () => {
    const createRes = await fetch(`${baseUrl}/api/leads`, {
      method: 'POST',
      headers: authJsonHeaders(adminToken),
      body: JSON.stringify({
        name: 'Roberto VIP',
        phone: nextPhone(),
        address: '900 Brickell Bay Dr',
        acceptedTerms: true,
        referralCode: 'VEND-QUAL',
        qualification: {
          addressCoords: { lat: 25.761, lng: -80.191 },
        },
      }),
    });
    assert.strictEqual(createRes.status, 201);
    const { lead } = await createRes.json();

    const schedRes = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
      method: 'PATCH',
      headers: authJsonHeaders(teleToken),
      body: JSON.stringify({
        callOutcome: 'scheduled',
        appointmentDate: '2026-12-23',
        appointmentSlot: 'noche',
        appointmentTime: '19:00',
        priorityLevel: 1,
        telemarketingRating: 5,
        whoCooks: 'ambos',
        householdWorkStatus: 'ambos',
        waterSource: 'compran',
        telemarketingNote: 'Muy interesados en sistema de agua y batería',
      }),
    });
    assert.strictEqual(schedRes.status, 200);
    const schedData = await schedRes.json();
    assert.strictEqual(schedData.lead.callOutcome, 'scheduled');
    assert.strictEqual(schedData.lead.priorityLevel, 1);
    assert.strictEqual(schedData.lead.telemarketingRating, 5);
    assert.strictEqual(schedData.lead.telemarketingRatedBy, 'Sofia Telemarketing');
    assert.ok(typeof schedData.lead.telemarketingRatedAt === 'string');
    assert.strictEqual(schedData.lead.qualification.telemarketingRating, 5);
    assert.strictEqual(schedData.lead.qualification.telemarketingRatedBy, 'Sofia Telemarketing');
    assert.strictEqual(schedData.lead.qualification.whoCooks, 'ambos');
    assert.strictEqual(schedData.lead.qualification.householdWorkStatus, 'ambos');
    assert.strictEqual(schedData.lead.qualification.waterSource, 'compran');
    assert.deepStrictEqual(schedData.lead.qualification.addressCoords, { lat: 25.761, lng: -80.191 });

    // Verify Vendedor sees the rating & qualification on GET /api/state
    const vendStateRes = await fetch(`${baseUrl}/api/state`, {
      headers: { Authorization: `Bearer ${vendToken}` },
    });
    assert.strictEqual(vendStateRes.status, 200);
    const vendState = await vendStateRes.json();
    const vendLead = vendState.leads.find((l) => l.id === lead.id);
    assert.ok(vendLead, 'Vendedor should see scheduled lead');
    assert.strictEqual(vendLead.telemarketingRating, 5);
    assert.strictEqual(vendLead.telemarketingRatedBy, 'Sofia Telemarketing');
    assert.strictEqual(vendLead.qualification.householdWorkStatus, 'ambos');
    assert.strictEqual(vendLead.qualification.waterSource, 'compran');
  });

  test('6. Telemarketing standalone rating update/clear, reposo with rating, validation 400s & RBAC 403 on forbidden qualification keys', async () => {
    const createRes = await fetch(`${baseUrl}/api/leads`, {
      method: 'POST',
      headers: authJsonHeaders(adminToken),
      body: JSON.stringify({
        name: 'Elena Standalone',
        phone: nextPhone(),
        address: '1200 Collins Ave',
        acceptedTerms: true,
        referralCode: 'VEND-QUAL',
      }),
    });
    assert.strictEqual(createRes.status, 201);
    const { lead } = await createRes.json();

    // Invalid ratings return 400
    for (const badRating of [0, 6, -1, 3.5, 'abc', '', true]) {
      const r = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(teleToken),
        body: JSON.stringify({ telemarketingRating: badRating }),
      });
      assert.strictEqual(r.status, 400, `Expected 400 for invalid telemarketingRating=${JSON.stringify(badRating)}`);
    }

    // Invalid enum values return 400
    const badWork = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
      method: 'PATCH',
      headers: authJsonHeaders(teleToken),
      body: JSON.stringify({ householdWorkStatus: 'jubilado' }),
    });
    assert.strictEqual(badWork.status, 400);

    const badWater = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
      method: 'PATCH',
      headers: authJsonHeaders(teleToken),
      body: JSON.stringify({ waterSource: 'manantial' }),
    });
    assert.strictEqual(badWater.status, 400);

    // Forbidden key inside qualification returns 403 for telemarketing
    const forbiddenQual = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
      method: 'PATCH',
      headers: authJsonHeaders(teleToken),
      body: JSON.stringify({
        qualification: { usCreditScore: 800 },
      }),
    });
    assert.strictEqual(forbiddenQual.status, 403);

    // Standalone set rating=3 + qualification via nested qualification object without changing callOutcome
    const setRes = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
      method: 'PATCH',
      headers: authJsonHeaders(teleToken),
      body: JSON.stringify({
        telemarketingRating: 3,
        qualification: {
          whoCooks: 'usted',
          householdWorkStatus: 'uno_solo',
          waterSource: 'llave',
        },
      }),
    });
    assert.strictEqual(setRes.status, 200);
    const setJson = await setRes.json();
    assert.strictEqual(setJson.lead.callOutcome, 'pending');
    assert.strictEqual(setJson.lead.telemarketingRating, 3);
    assert.strictEqual(setJson.lead.telemarketingRatedBy, 'Sofia Telemarketing');
    assert.ok(setJson.lead.telemarketingRatedAt);
    assert.strictEqual(setJson.lead.qualification.whoCooks, 'usted');
    assert.strictEqual(setJson.lead.qualification.householdWorkStatus, 'uno_solo');
    assert.strictEqual(setJson.lead.qualification.waterSource, 'llave');

    // Standalone clear rating=null without changing callOutcome
    const clearRes = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
      method: 'PATCH',
      headers: authJsonHeaders(teleToken),
      body: JSON.stringify({ telemarketingRating: null }),
    });
    assert.strictEqual(clearRes.status, 200);
    const clearJson = await clearRes.json();
    assert.strictEqual(clearJson.lead.callOutcome, 'pending');
    assert.strictEqual(clearJson.lead.telemarketingRating, null);
    assert.strictEqual(clearJson.lead.telemarketingRatedBy, null);
    assert.strictEqual(clearJson.lead.telemarketingRatedAt, null);
    assert.strictEqual(clearJson.lead.qualification.telemarketingRating, null);
    // Preserves previously captured household qualification
    assert.strictEqual(clearJson.lead.qualification.householdWorkStatus, 'uno_solo');
    assert.strictEqual(clearJson.lead.qualification.waterSource, 'llave');

    // Reposo (callOutcome: 'not_scheduled') with optional rating=2
    const reposoRes = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
      method: 'PATCH',
      headers: authJsonHeaders(teleToken),
      body: JSON.stringify({
        callOutcome: 'not_scheduled',
        reposoReason: 'Pidió llamar la próxima semana',
        telemarketingRating: 2,
      }),
    });
    assert.strictEqual(reposoRes.status, 200);
    const reposoJson = await reposoRes.json();
    assert.strictEqual(reposoJson.lead.callOutcome, 'not_scheduled');
    assert.strictEqual(reposoJson.lead.telemarketingRating, 2);
    assert.strictEqual(reposoJson.lead.telemarketingRatedBy, 'Sofia Telemarketing');
    assert.strictEqual(reposoJson.lead.qualification.telemarketingRating, 2);
  });

  test('7. Legacy leads with decisionMaker remain intact across Telemarketing, Admin PATCH & /details edits', async () => {
    const createRes = await fetch(`${baseUrl}/api/leads`, {
      method: 'POST',
      headers: authJsonHeaders(adminToken),
      body: JSON.stringify({
        name: 'Cliente Historico Legacy',
        phone: nextPhone(),
        address: '500 Miracle Mile',
        acceptedTerms: true,
        referralCode: 'VEND-QUAL',
        qualification: {
          whoCooks: 'usted',
          decisionMaker: 'pareja',
        },
      }),
    });
    assert.strictEqual(createRes.status, 201);
    const { lead } = await createRes.json();
    assert.strictEqual(lead.qualification.decisionMaker, 'pareja');

    // Telemarketing adds new qualification fields + rating
    const teleRes = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
      method: 'PATCH',
      headers: authJsonHeaders(teleToken),
      body: JSON.stringify({
        telemarketingRating: 4,
        householdWorkStatus: 'ambos',
        waterSource: 'compran',
      }),
    });
    assert.strictEqual(teleRes.status, 200);
    const teleJson = await teleRes.json();
    assert.strictEqual(teleJson.lead.qualification.decisionMaker, 'pareja');
    assert.strictEqual(teleJson.lead.qualification.whoCooks, 'usted');
    assert.strictEqual(teleJson.lead.qualification.householdWorkStatus, 'ambos');
    assert.strictEqual(teleJson.lead.qualification.waterSource, 'compran');
    assert.strictEqual(teleJson.lead.telemarketingRating, 4);

    // Admin PATCH standalone rating update preserves decisionMaker & new fields
    const aiRes = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
      method: 'PATCH',
      headers: authJsonHeaders(aiToken),
      body: JSON.stringify({
        telemarketingRating: 5,
        waterSource: 'llave',
      }),
    });
    assert.strictEqual(aiRes.status, 200);
    const aiJson = await aiRes.json();
    assert.strictEqual(aiJson.lead.telemarketingRating, 5);
    assert.strictEqual(aiJson.lead.qualification.waterSource, 'llave');
    assert.strictEqual(aiJson.lead.qualification.householdWorkStatus, 'ambos');
    assert.strictEqual(aiJson.lead.qualification.decisionMaker, 'pareja');

    // /details edit preserves legacy decisionMaker & rating
    const detailsRes = await fetch(`${baseUrl}/api/leads/${lead.id}/details`, {
      method: 'PATCH',
      headers: authJsonHeaders(adminToken),
      body: JSON.stringify({
        name: 'Cliente Historico Legacy',
        phone: lead.phone,
        qualification: {
          householdWorkStatus: 'uno_solo',
        },
      }),
    });
    assert.strictEqual(detailsRes.status, 200);
    const detailsJson = await detailsRes.json();
    assert.strictEqual(detailsJson.lead.qualification.decisionMaker, 'pareja');
    assert.strictEqual(detailsJson.lead.qualification.householdWorkStatus, 'uno_solo');
    assert.strictEqual(detailsJson.lead.qualification.waterSource, 'llave');
    assert.strictEqual(detailsJson.lead.telemarketingRating, 5);
  });
});
