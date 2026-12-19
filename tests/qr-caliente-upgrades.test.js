import test, { describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const TEST_STORE_FILE = path.join(
  os.tmpdir(),
  `royal-qr-caliente-upgrades-store-${process.pid}-${Date.now()}.json`
);
const TEST_AUTH_FILE = path.join(
  os.tmpdir(),
  `royal-qr-caliente-upgrades-auth-${process.pid}-${Date.now()}.json`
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
const KEVIN_PASS = 'KevinyKaren2026@';
const KEVIN_PIN = '1966';

const {
  default: app,
  DEFAULT_PROCESS_CONTROLS,
  sanitizeProcessControls,
  sanitizeProcessControlsForRole,
  sanitizeQualification,
  sanitizePriorityLevel,
  sanitizeCaptureChannel,
  normalizeLeadRecord,
  getTelemarketingScopedOrgIds,
  resetGoogleCalendarTokenCache,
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

function authJsonHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
}

let phoneSeq = 2000;
function nextPhone(prefix = '305') {
  phoneSeq += 1;
  return `${prefix}491${String(phoneSeq).padStart(4, '0')}`;
}

describe('QR Caliente Upgrades — Priority 1/2, TM Notes, QR Routing, Embajador/QR Edit & Google Calendar', () => {
  let server;
  let baseUrl;
  let aiToken;
  let ciprianToken;
  let ciprianId;
  let kevinToken;
  let kevinId;

  // Subordinate accounts under AdminCiprian
  let distNoTeleId;
  let distNoTeleToken;
  let distWithTeleId;
  let distWithTeleToken;
  let teleCiprianToken;
  let teleDistWithTeleToken;
  let vendCiprianId;
  let vendCiprianToken;
  let vendDistNoTeleId;
  let vendDistNoTeleToken;
  let vendKevinId;
  let vendKevinToken;
  let teleKevinToken;

  before(async () => {
    server = app.listen(0, '127.0.0.1');
    await new Promise((resolve) => server.once('listening', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;

    // Login AI Manager directly (NODE_ENV=test seeds sq-test-1..5)
    aiToken = (await loginAiManager2FA(baseUrl)).sessionToken;

    // Login AdminCiprian
    const cipLogin = await loginAdmin2FA(baseUrl, 'AdminCiprian', ADMIN_CIPRIAN_PASS, ADMIN_CIPRIAN_PIN);
    ciprianToken = cipLogin.sessionToken;
    ciprianId = cipLogin.userId;

    // Login or create KevinyKaren (role: lider)
    const kevTry = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'KevinyKaren', password: KEVIN_PASS }),
    });
    if (kevTry.status === 200) {
      const kd1 = await kevTry.json();
      const kd2 = await fetch(`${baseUrl}/api/auth/verify-pin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ preAuthToken: kd1.preAuthToken, pin: KEVIN_PIN }),
      }).then((r) => r.json());
      kevinToken = kd2.sessionToken;
      kevinId = kd2.userId;
    } else {
      const mkKev = await fetch(`${baseUrl}/api/accounts`, {
        method: 'POST',
        headers: authJsonHeaders(aiToken),
        body: JSON.stringify({
          username: 'KevinyKaren',
          password: KEVIN_PASS,
          confirmPassword: KEVIN_PASS,
          displayName: 'Kevin y Karen',
          role: 'lider',
          tag: 'KEVINYKAREN-PROP',
          pin: KEVIN_PIN,
        }),
      });
      assert.strictEqual(mkKev.status, 201);
      const kevLogin = await loginAdmin2FA(baseUrl, 'KevinyKaren', KEVIN_PASS, KEVIN_PIN);
      kevinToken = kevLogin.sessionToken;
      kevinId = kevLogin.userId;
    }

    // Create dedicated Telemarketing for AdminCiprian
    const mkTeleCip = await fetch(`${baseUrl}/api/accounts`, {
      method: 'POST',
      headers: authJsonHeaders(aiToken),
      body: JSON.stringify({
        username: 'TeleCipCaliente',
        password: 'TeleCip2026@',
        confirmPassword: 'TeleCip2026@',
        displayName: 'Tele Ciprian Caliente',
        role: 'telemarketing',
        tag: 'TELE-CIP-CAL',
        leaderAccountId: ciprianId,
      }),
    });
    assert.strictEqual(mkTeleCip.status, 201);
    teleCiprianToken = (await loginDirect(baseUrl, 'TeleCipCaliente', 'TeleCip2026@')).sessionToken;

    // Create dedicated Telemarketing for KevinyKaren
    const mkTeleKev = await fetch(`${baseUrl}/api/accounts`, {
      method: 'POST',
      headers: authJsonHeaders(aiToken),
      body: JSON.stringify({
        username: 'TeleKevCaliente',
        password: 'TeleKev2026@',
        confirmPassword: 'TeleKev2026@',
        displayName: 'Tele Kevin Caliente',
        role: 'telemarketing',
        tag: 'TELE-KEV-CAL',
        leaderAccountId: kevinId,
      }),
    });
    assert.strictEqual(mkTeleKev.status, 201);
    teleKevinToken = (await loginDirect(baseUrl, 'TeleKevCaliente', 'TeleKev2026@')).sessionToken;

    // Create subordinate Distribuidor 1 under AdminCiprian (NO own telemarketing)
    const mkDist1 = await fetch(`${baseUrl}/api/accounts`, {
      method: 'POST',
      headers: authJsonHeaders(aiToken),
      body: JSON.stringify({
        username: 'DistSinTele',
        password: 'DistSinTele2026@',
        confirmPassword: 'DistSinTele2026@',
        displayName: 'Distribuidor Sin Tele',
        role: 'admin',
        tag: 'DIST-SINT',
        pin: '2468',
        leaderAccountId: ciprianId,
      }),
    });
    assert.strictEqual(mkDist1.status, 201);
    distNoTeleId = (await mkDist1.json()).account.id;
    distNoTeleToken = (await loginAdmin2FA(baseUrl, 'DistSinTele', 'DistSinTele2026@', '2468')).sessionToken;

    // Create subordinate Distribuidor 2 under AdminCiprian (WITH own dedicated telemarketing)
    const mkDist2 = await fetch(`${baseUrl}/api/accounts`, {
      method: 'POST',
      headers: authJsonHeaders(aiToken),
      body: JSON.stringify({
        username: 'DistConTele',
        password: 'DistConTele2026@',
        confirmPassword: 'DistConTele2026@',
        displayName: 'Distribuidor Con Tele',
        role: 'admin',
        tag: 'DIST-CONT',
        pin: '1357',
        leaderAccountId: ciprianId,
      }),
    });
    assert.strictEqual(mkDist2.status, 201);
    distWithTeleId = (await mkDist2.json()).account.id;
    distWithTeleToken = (await loginAdmin2FA(baseUrl, 'DistConTele', 'DistConTele2026@', '1357')).sessionToken;

    const mkTeleDist2 = await fetch(`${baseUrl}/api/accounts`, {
      method: 'POST',
      headers: authJsonHeaders(aiToken),
      body: JSON.stringify({
        username: 'TeleDistPropio',
        password: 'TeleDist2026@',
        confirmPassword: 'TeleDist2026@',
        displayName: 'Tele Propio Dist2',
        role: 'telemarketing',
        tag: 'TELE-D2',
        leaderAccountId: distWithTeleId,
      }),
    });
    assert.strictEqual(mkTeleDist2.status, 201);
    teleDistWithTeleToken = (await loginDirect(baseUrl, 'TeleDistPropio', 'TeleDist2026@')).sessionToken;

    // Vendedores
    const mkVendCip = await fetch(`${baseUrl}/api/accounts`, {
      method: 'POST',
      headers: authJsonHeaders(aiToken),
      body: JSON.stringify({
        username: 'VendCipCal',
        password: 'VendCip2026@',
        confirmPassword: 'VendCip2026@',
        displayName: 'Vendedor Ciprian Caliente',
        role: 'vendedor',
        tag: 'VCIP-CAL',
        leaderAccountId: ciprianId,
      }),
    });
    assert.strictEqual(mkVendCip.status, 201);
    vendCiprianId = (await mkVendCip.json()).account.id;
    vendCiprianToken = (await loginDirect(baseUrl, 'VendCipCal', 'VendCip2026@')).sessionToken;

    const mkVendDist1 = await fetch(`${baseUrl}/api/accounts`, {
      method: 'POST',
      headers: authJsonHeaders(aiToken),
      body: JSON.stringify({
        username: 'VendDist1Cal',
        password: 'VendDist12026@',
        confirmPassword: 'VendDist12026@',
        displayName: 'Vendedor Dist1 Caliente',
        role: 'vendedor',
        tag: 'VDIST1-CAL',
        leaderAccountId: distNoTeleId,
      }),
    });
    assert.strictEqual(mkVendDist1.status, 201);
    vendDistNoTeleId = (await mkVendDist1.json()).account.id;
    vendDistNoTeleToken = (await loginDirect(baseUrl, 'VendDist1Cal', 'VendDist12026@')).sessionToken;

    const mkVendKev = await fetch(`${baseUrl}/api/accounts`, {
      method: 'POST',
      headers: authJsonHeaders(aiToken),
      body: JSON.stringify({
        username: 'VendKevCal',
        password: 'VendKev2026@',
        confirmPassword: 'VendKev2026@',
        displayName: 'Vendedor Kevin Caliente',
        role: 'vendedor',
        tag: 'VKEV-CAL',
        leaderAccountId: kevinId,
      }),
    });
    assert.strictEqual(mkVendKev.status, 201);
    vendKevinId = (await mkVendKev.json()).account.id;
    vendKevinToken = (await loginDirect(baseUrl, 'VendKevCal', 'VendKev2026@')).sessionToken;

    resetFraudTrackers();
  });

  after(async () => {
    delete globalThis.__GOOGLE_CALENDAR_FETCH_OVERRIDE__;
    delete process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
    delete process.env.GOOGLE_CLIENT_EMAIL;
    delete process.env.GOOGLE_PRIVATE_KEY;
    resetGoogleCalendarTokenCache();
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    for (const file of [TEST_STORE_FILE, TEST_AUTH_FILE]) {
      try {
        if (fs.existsSync(file)) fs.unlinkSync(file);
      } catch {
        // ignore cleanup
      }
    }
  });

  describe('1. Unit helpers — priorityLevel, captureChannel, qualification, processControls, telemarketing scope', () => {
    test('sanitizePriorityLevel & sanitizeCaptureChannel validate strictly', () => {
      assert.strictEqual(sanitizePriorityLevel(1), 1);
      assert.strictEqual(sanitizePriorityLevel('1'), 1);
      assert.strictEqual(sanitizePriorityLevel(2), 2);
      assert.strictEqual(sanitizePriorityLevel('2'), 2);
      assert.strictEqual(sanitizePriorityLevel(3), null);
      assert.strictEqual(sanitizePriorityLevel(0), null);
      assert.strictEqual(sanitizePriorityLevel('alta'), null);
      assert.strictEqual(sanitizePriorityLevel(null), null);

      assert.strictEqual(sanitizeCaptureChannel('qr'), 'qr');
      assert.strictEqual(sanitizeCaptureChannel('WEB'), 'web');
      assert.strictEqual(sanitizeCaptureChannel(' manual '), 'manual');
      assert.strictEqual(sanitizeCaptureChannel('sms'), null);
    });

    test('sanitizeQualification & normalizeLeadRecord preserve new metadata fields with truncation limits', () => {
      const longNote = 'A'.repeat(950);
      const q = sanitizeQualification({
        priorityLevel: '2',
        telemarketingNote: longNote,
        telemarketingNoteBy: 'Operador TM',
        telemarketingNoteAt: '2026-12-20T15:00:00.000Z',
        captureChannel: 'QR',
        googleCalendarEventId: 'gcal-evt-999',
      });
      assert.strictEqual(q.priorityLevel, 2);
      assert.strictEqual(q.telemarketingNote.length, 800);
      assert.strictEqual(q.telemarketingNoteBy, 'Operador TM');
      assert.strictEqual(q.captureChannel, 'qr');
      assert.strictEqual(q.googleCalendarEventId, 'gcal-evt-999');

      const norm = normalizeLeadRecord({ id: 'lead-x', name: 'Test', phone: '5551234567', qualification: q });
      assert.strictEqual(norm.priorityLevel, 2);
      assert.strictEqual(norm.telemarketingNote.length, 800);
      assert.strictEqual(norm.telemarketingNoteBy, 'Operador TM');
      assert.strictEqual(norm.telemarketingNoteAt, '2026-12-20T15:00:00.000Z');
      assert.strictEqual(norm.captureChannel, 'qr');
      assert.strictEqual(norm.googleCalendarEventId, 'gcal-evt-999');
    });

    test('sanitizeProcessControlsForRole hides googleCalendarLinks from all non-ai_manager roles', () => {
      const controls = sanitizeProcessControls(
        {
          googleCalendarLinks: {
            'adm-kevin-legacy': {
              calendarId: 'kevinykaren@gmail.com',
              label: 'Kevin y Karen',
              enabled: true,
              reminderMinutes: 45,
            },
          },
        },
        DEFAULT_PROCESS_CONTROLS
      );
      assert.strictEqual(controls.googleCalendarLinks['adm-kevin-legacy'].calendarId, 'kevinykaren@gmail.com');
      assert.strictEqual(
        sanitizeProcessControlsForRole(controls, { role: 'ai_manager' }).googleCalendarLinks['adm-kevin-legacy'].calendarId,
        'kevinykaren@gmail.com'
      );
      for (const session of [
        { role: 'lider', userId: 'adm-kevin-legacy' },
        { role: 'admin', userId: 'dist-1' },
        { role: 'vendedor', userId: 'vend-1' },
        { role: 'telemarketing', userId: 'tele-1' },
        null,
      ]) {
        assert.deepStrictEqual(sanitizeProcessControlsForRole(controls, session).googleCalendarLinks, {});
      }
    });

    test('getTelemarketingScopedOrgIds includes subordinate Distribuidores without dedicated TM only', () => {
      const mockAccounts = [
        { id: 'lider-a', role: 'lider', active: true },
        { id: 'lider-b', role: 'lider', active: true },
        { id: 'dist-a1', role: 'admin', leaderAccountId: 'lider-a', active: true },
        { id: 'dist-a2', role: 'admin', leaderAccountId: 'lider-a', active: true },
        { id: 'tele-a2', role: 'telemarketing', leaderAccountId: 'dist-a2', active: true },
        { id: 'dist-b1', role: 'admin', leaderAccountId: 'lider-b', active: true },
      ];
      const setA = getTelemarketingScopedOrgIds({ role: 'telemarketing', leaderAccountId: 'lider-a' }, mockAccounts);
      assert.strictEqual(setA.has('lider-a'), true);
      assert.strictEqual(setA.has('dist-a1'), true);
      assert.strictEqual(setA.has('dist-a2'), false, 'dist-a2 has its own dedicated TM');
      assert.strictEqual(setA.has('lider-b'), false);
      assert.strictEqual(setA.has('dist-b1'), false);

      const globalScope = getTelemarketingScopedOrgIds({ role: 'telemarketing', leaderAccountId: null }, mockAccounts);
      assert.strictEqual(globalScope, null);
    });
  });

  describe('2. Telemarketing Mandatory Priority Level (1 or 2), Optional Observation Note & Public Guards', () => {
    test('Public POST/PATCH block or strip protected priority/note/channel/gcal fields', async () => {
      for (const forbidden of [
        { priorityLevel: 1 },
        { telemarketingNote: 'hacked' },
        { telemarketingNoteBy: 'hacker' },
        { telemarketingNoteAt: '2026-12-20T00:00:00Z' },
        { captureChannel: 'manual' },
        { googleCalendarEventId: 'evt-fake' },
      ]) {
        const res = await fetch(`${baseUrl}/api/leads`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: 'Intento Publico',
            phone: nextPhone(),
            address: 'Miami, FL',
            acceptedTerms: true,
            ...forbidden,
          }),
        });
        assert.strictEqual(res.status, 403, `Expected 403 for public field ${Object.keys(forbidden)[0]}`);
      }

      // Smuggled inside qualification on public POST -> stripped cleanly
      const smuggleCreate = await fetch(`${baseUrl}/api/leads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Cliente Limpio',
          phone: nextPhone(),
          address: 'Miami, FL',
          acceptedTerms: true,
          referralCode: 'VCIP-CAL',
          qualification: {
            addressCoords: { lat: 25.7617, lng: -80.1918 },
            priorityLevel: 1,
            telemarketingNote: 'Inyectado',
            captureChannel: 'manual',
            googleCalendarEventId: 'fake-id',
          },
        }),
      });
      assert.strictEqual(smuggleCreate.status, 201);
      const { lead } = await smuggleCreate.json();
      assert.strictEqual(lead.priorityLevel, null);
      assert.strictEqual(lead.telemarketingNote, null);
      assert.strictEqual(lead.googleCalendarEventId, null);
      assert.strictEqual(lead.captureChannel, 'qr');
      assert.deepStrictEqual(lead.qualification.addressCoords, { lat: 25.7617, lng: -80.1918 });

      // Public PATCH top-level priorityLevel/telemarketingNote -> 401
      const patchTopLevel = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ priorityLevel: 1 }),
      });
      assert.strictEqual(patchTopLevel.status, 401);

      // Public PATCH quiz answers (without addressCoords) preserves addressCoords + captureChannel and strips forged fields
      const quizPatch = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          qualification: {
            whoCooks: 'ambos',
            usCreditScore: 730,
            priorityLevel: 1,
            telemarketingNote: 'Spoofed via quiz',
            captureChannel: 'web',
          },
        }),
      });
      assert.strictEqual(quizPatch.status, 200);
      const quizData = await quizPatch.json();
      assert.deepStrictEqual(quizData.lead.qualification.addressCoords, { lat: 25.7617, lng: -80.1918 });
      assert.strictEqual(quizData.lead.qualification.captureChannel, 'qr');
      assert.strictEqual(quizData.lead.qualification.whoCooks, 'ambos');
      assert.strictEqual(quizData.lead.qualification.usCreditScore, 730);
      assert.strictEqual(quizData.lead.qualification.priorityLevel, undefined);
      assert.strictEqual(quizData.lead.qualification.telemarketingNote, undefined);
    });

    test('Telemarketing scheduling requires priorityLevel 1 or 2 (400 PRIORITY_LEVEL_REQUIRED), supports optional note standalone/reposo/schedule, visible to all higher roles, and /details & /reset preserve metadata', async () => {
      const createRes = await fetch(`${baseUrl}/api/leads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Maria Prioridad',
          phone: nextPhone(),
          address: '123 Brickell Ave, Miami, FL',
          acceptedTerms: true,
          referralCode: 'VCIP-CAL',
          qualification: { addressCoords: { lat: 25.76, lng: -80.19 } },
        }),
      });
      assert.strictEqual(createRes.status, 201);
      const lead = (await createRes.json()).lead;
      assert.strictEqual(lead.callOutcome, 'pending');
      assert.strictEqual(lead.called, false);
      assert.strictEqual(lead.category, 'none');
      assert.strictEqual(lead.captureChannel, 'qr');

      // 1. Standalone telemarketing note on pending lead -> 200 + activity log
      const noteOnly = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(teleCiprianToken),
        body: JSON.stringify({ telemarketingNote: 'Contestó su esposo, volver a marcar a las 5pm' }),
      });
      assert.strictEqual(noteOnly.status, 200);
      const noteData = await noteOnly.json();
      assert.strictEqual(noteData.lead.callOutcome, 'pending');
      assert.strictEqual(noteData.lead.telemarketingNote, 'Contestó su esposo, volver a marcar a las 5pm');
      assert.strictEqual(noteData.lead.telemarketingNoteBy, 'Tele Ciprian Caliente');
      assert.ok(noteData.lead.telemarketingNoteAt);
      const tmQueueItem = noteData.state.leads.find((l) => l.id === lead.id);
      assert.strictEqual(tmQueueItem.telemarketingNote, 'Contestó su esposo, volver a marcar a las 5pm');
      assert.strictEqual(tmQueueItem.captureChannel, 'qr');

      // 2. Standalone clear note -> clears all 3 fields
      const clearNote = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(teleCiprianToken),
        body: JSON.stringify({ telemarketingNote: '' }),
      });
      assert.strictEqual(clearNote.status, 200);
      const cleared = (await clearNote.json()).lead;
      assert.strictEqual(cleared.telemarketingNote, null);
      assert.strictEqual(cleared.telemarketingNoteBy, null);
      assert.strictEqual(cleared.telemarketingNoteAt, null);

      // 3. Reposo WITH optional telemarketingNote -> saves both
      const reposoRes = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(teleCiprianToken),
        body: JSON.stringify({
          callOutcome: 'not_scheduled',
          reposoReason: 'Pidió llamar mañana',
          telemarketingNote: 'Muy amable, interesada en ollas de acero',
        }),
      });
      assert.strictEqual(reposoRes.status, 200);
      const reposoLead = (await reposoRes.json()).lead;
      assert.strictEqual(reposoLead.callOutcome, 'not_scheduled');
      assert.strictEqual(reposoLead.reposoReason, 'Pidió llamar mañana');
      assert.strictEqual(reposoLead.telemarketingNote, 'Muy amable, interesada en ollas de acero');

      // 4. Scheduling WITHOUT priorityLevel -> 400 PRIORITY_LEVEL_REQUIRED
      const missingPrio = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(teleCiprianToken),
        body: JSON.stringify({
          callOutcome: 'scheduled',
          appointmentDate: '2026-12-28',
          appointmentSlot: 'tarde',
        }),
      });
      assert.strictEqual(missingPrio.status, 400);
      const missingPrioBody = await missingPrio.json();
      assert.strictEqual(missingPrioBody.code, 'PRIORITY_LEVEL_REQUIRED');

      // 5. Invalid priorityLevel (3) -> 400 PRIORITY_LEVEL_REQUIRED
      const badPrio = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(teleCiprianToken),
        body: JSON.stringify({
          callOutcome: 'scheduled',
          appointmentDate: '2026-12-28',
          appointmentSlot: 'tarde',
          priorityLevel: 3,
        }),
      });
      assert.strictEqual(badPrio.status, 400);
      assert.strictEqual((await badPrio.json()).code, 'PRIORITY_LEVEL_REQUIRED');

      // 6. Valid priorityLevel 1 + updated telemarketingNote -> 200
      const schedOk = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(teleCiprianToken),
        body: JSON.stringify({
          callOutcome: 'scheduled',
          appointmentDate: '2026-12-28',
          appointmentSlot: 'tarde',
          appointmentTime: '15:00',
          priorityLevel: 1,
          telemarketingNote: 'Cliente caliente, quiere demostración con su pareja',
        }),
      });
      assert.strictEqual(schedOk.status, 200);
      const schedLead = (await schedOk.json()).lead;
      assert.strictEqual(schedLead.priorityLevel, 1);
      assert.strictEqual(schedLead.qualification.priorityLevel, 1);
      assert.strictEqual(schedLead.telemarketingNote, 'Cliente caliente, quiere demostración con su pareja');
      assert.strictEqual(schedLead.qualification.telemarketingNote, 'Cliente caliente, quiere demostración con su pareja');

      // 7. Visible to Vendedor, Propietario, and AI Manager in GET /api/state
      for (const token of [vendCiprianToken, ciprianToken, aiToken]) {
        const st = await fetch(`${baseUrl}/api/state`, {
          headers: { Authorization: `Bearer ${token}` },
        }).then((r) => r.json());
        const found = st.leads.find((l) => l.id === lead.id);
        assert.ok(found, 'Lead must be visible to higher role');
        assert.strictEqual(found.priorityLevel, 1);
        assert.strictEqual(found.telemarketingNote, 'Cliente caliente, quiere demostración con su pareja');
        assert.strictEqual(found.captureChannel, 'qr');
      }

      // 8. Activity log contains 'Prioridad Nivel 1' AND standalone note 'lead_updated'
      const actRes = await fetch(`${baseUrl}/api/activity`, {
        headers: { Authorization: `Bearer ${ciprianToken}` },
      }).then((r) => r.json());
      const schedLog = actRes.logs.find((e) => e.action === 'telemarketing_called' && e.targetId === lead.id && e.toState === 'Agendada');
      assert.ok(schedLog, 'Expected telemarketing_called log');
      assert.match(schedLog.summary, /Prioridad Nivel 1/);
      const noteLog = actRes.logs.find((e) => e.action === 'lead_updated' && e.targetId === lead.id);
      assert.ok(noteLog, 'Expected lead_updated activity log for standalone note');

      // 9. Propietario/Admin can update priorityLevel to 2 in PATCH /api/leads/:id
      const adminUpdatePrio = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(ciprianToken),
        body: JSON.stringify({ priorityLevel: 2 }),
      });
      assert.strictEqual(adminUpdatePrio.status, 200);
      assert.strictEqual((await adminUpdatePrio.json()).lead.priorityLevel, 2);

      // 10. AI Manager PATCH /api/leads/:id/details preserves priorityLevel, telemarketingNote, captureChannel & addressCoords
      const detailsRes = await fetch(`${baseUrl}/api/leads/${lead.id}/details`, {
        method: 'PATCH',
        headers: authJsonHeaders(aiToken),
        body: JSON.stringify({
          name: 'Maria Prioridad Editada',
          phone: lead.phone,
          address: '456 Coral Way, Miami, FL',
          qualification: { whoCooks: 'usted' },
        }),
      });
      assert.strictEqual(detailsRes.status, 200);
      const detLead = (await detailsRes.json()).lead;
      assert.strictEqual(detLead.priorityLevel, 2);
      assert.strictEqual(detLead.telemarketingNote, 'Cliente caliente, quiere demostración con su pareja');
      assert.strictEqual(detLead.captureChannel, 'qr');
      assert.deepStrictEqual(detLead.qualification.addressCoords, { lat: 25.76, lng: -80.19 });

      // 11. AI Manager reset clears priorityLevel while KEEPING captureChannel and addressCoords
      const resetRes = await fetch(`${baseUrl}/api/ai-manager/leads/${lead.id}/reset`, {
        method: 'POST',
        headers: authJsonHeaders(aiToken),
      });
      assert.strictEqual(resetRes.status, 200);
      const resetLead = (await resetRes.json()).lead;
      assert.strictEqual(resetLead.priorityLevel, null);
      assert.strictEqual(resetLead.captureChannel, 'qr');
      assert.deepStrictEqual(resetLead.qualification.addressCoords, { lat: 25.76, lng: -80.19 });
    });
  });

  describe('3. Telemarketing Subordinate Distribuidor Routing & Strict Cross-Propietario Isolation', () => {
    test('Propietario TM sees subordinate Distribuidor WITHOUT dedicated TM, does NOT see Distribuidor WITH dedicated TM or other Propietario', async () => {
      // Create lead for DistSinTele (under AdminCiprian, NO own TM)
      const leadDist1Res = await fetch(`${baseUrl}/api/leads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Lead Dist Sin Tele',
          phone: nextPhone(),
          address: 'Orlando, FL',
          acceptedTerms: true,
          referralCode: 'VDIST1-CAL',
        }),
      });
      assert.strictEqual(leadDist1Res.status, 201);
      const leadDist1 = (await leadDist1Res.json()).lead;
      assert.strictEqual(leadDist1.leaderAccountId, distNoTeleId);

      // Create manual lead for DistConTele (under AdminCiprian, WITH own TM)
      const leadDist2Res = await fetch(`${baseUrl}/api/leads`, {
        method: 'POST',
        headers: authJsonHeaders(distWithTeleToken),
        body: JSON.stringify({
          name: 'Lead Dist Con Tele',
          phone: nextPhone(),
          address: 'Tampa, FL',
          acceptedTerms: true,
        }),
      });
      assert.strictEqual(leadDist2Res.status, 201);
      const leadDist2 = (await leadDist2Res.json()).lead;
      assert.strictEqual(leadDist2.captureChannel, 'manual');

      // Create lead for KevinyKaren (other Propietario)
      const leadKevRes = await fetch(`${baseUrl}/api/leads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Lead Otro Propietario',
          phone: nextPhone(),
          address: 'Dallas, TX',
          acceptedTerms: true,
          referralCode: 'VKEV-CAL',
        }),
      });
      assert.strictEqual(leadKevRes.status, 201);
      const leadKev = (await leadKevRes.json()).lead;

      // AdminCiprian's TM GET /api/state:
      const teleCipState = await fetch(`${baseUrl}/api/state`, {
        headers: { Authorization: `Bearer ${teleCiprianToken}` },
      }).then((r) => r.json());
      assert.strictEqual(teleCipState.leads.some((l) => l.id === leadDist1.id), true, 'Must see subordinate DistSinTele lead');
      assert.strictEqual(teleCipState.leads.some((l) => l.id === leadDist2.id), false, 'Must NOT see DistConTele lead');
      assert.strictEqual(teleCipState.leads.some((l) => l.id === leadKev.id), false, 'Must NOT see KevinyKaren lead');

      // AdminCiprian's TM CAN schedule leadDist1 (200)
      const schedDist1 = await fetch(`${baseUrl}/api/leads/${leadDist1.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(teleCiprianToken),
        body: JSON.stringify({
          callOutcome: 'scheduled',
          appointmentDate: '2026-12-29',
          appointmentSlot: 'manana',
          priorityLevel: 2,
        }),
      });
      assert.strictEqual(schedDist1.status, 200);

      // AdminCiprian's TM CANNOT schedule leadDist2 (403) or leadKev (403)
      const denyDist2 = await fetch(`${baseUrl}/api/leads/${leadDist2.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(teleCiprianToken),
        body: JSON.stringify({
          callOutcome: 'scheduled',
          appointmentDate: '2026-12-29',
          appointmentSlot: 'manana',
          priorityLevel: 1,
        }),
      });
      assert.strictEqual(denyDist2.status, 403);

      const denyKev = await fetch(`${baseUrl}/api/leads/${leadKev.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(teleCiprianToken),
        body: JSON.stringify({
          callOutcome: 'scheduled',
          appointmentDate: '2026-12-29',
          appointmentSlot: 'manana',
          priorityLevel: 1,
        }),
      });
      assert.strictEqual(denyKev.status, 403);

      // DistConTele's dedicated TM sees and CAN schedule leadDist2
      const teleDist2State = await fetch(`${baseUrl}/api/state`, {
        headers: { Authorization: `Bearer ${teleDistWithTeleToken}` },
      }).then((r) => r.json());
      assert.strictEqual(teleDist2State.leads.some((l) => l.id === leadDist2.id), true);
      assert.strictEqual(teleDist2State.leads.some((l) => l.id === leadDist1.id), false);
      const schedDist2Ok = await fetch(`${baseUrl}/api/leads/${leadDist2.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(teleDistWithTeleToken),
        body: JSON.stringify({
          callOutcome: 'scheduled',
          appointmentDate: '2026-12-29',
          appointmentSlot: 'noche',
          priorityLevel: 1,
        }),
      });
      assert.strictEqual(schedDist2Ok.status, 200);
    });
  });

  describe('4. Editing Embajador QRs & Linked Owner (PATCH /api/embajadores/:id & PATCH /api/qr/:id)', () => {
    let embCipId;
    let qrEmbId;
    let embLeadId;
    let embKevId;
    let qrKevId;

    before(async () => {
      // Create an Embajador under AdminCiprian -> VendCipCal
      const mkEmb = await fetch(`${baseUrl}/api/embajadores`, {
        method: 'POST',
        headers: authJsonHeaders(ciprianToken),
        body: JSON.stringify({
          name: 'Embajador Caliente 1',
          code: 'EMBCAL-01',
          phone: '3055551111',
          ownerVendedorAccountId: vendCiprianId,
          qrStyleId: 'classic-gold',
        }),
      });
      assert.strictEqual(mkEmb.status, 201);
      embCipId = (await mkEmb.json()).referrer.id;

      // Create a saved QR for that Embajador
      const mkQr = await fetch(`${baseUrl}/api/qr`, {
        method: 'POST',
        headers: authJsonHeaders(ciprianToken),
        body: JSON.stringify({
          name: 'QR Embajador Caliente 1',
          targetUrl: 'https://qrcaliente.com/?ref=EMBCAL-01',
          styleId: 'classic-gold',
          dotShape: 'rounded',
          foregroundColor: '#22150E',
          backgroundColor: '#FFFDF9',
          includeLogo: true,
          frameText: 'Escanea aquí',
          referrerId: embCipId,
        }),
      });
      assert.strictEqual(mkQr.status, 201);
      qrEmbId = (await mkQr.json()).qr.id;

      // Create a public QR lead attributed to that Embajador
      const mkLead = await fetch(`${baseUrl}/api/leads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Lead De Embajador',
          phone: nextPhone(),
          address: 'Miami Beach, FL',
          acceptedTerms: true,
          referralCode: 'EMBCAL-01',
        }),
      });
      assert.strictEqual(mkLead.status, 201);
      embLeadId = (await mkLead.json()).lead.id;

      // Create an Embajador + QR under KevinyKaren (other Propietario)
      const mkEmbKev = await fetch(`${baseUrl}/api/embajadores`, {
        method: 'POST',
        headers: authJsonHeaders(kevinToken),
        body: JSON.stringify({
          name: 'Embajador Kevin',
          code: 'EMBKEV-01',
          ownerVendedorAccountId: vendKevinId,
        }),
      });
      assert.strictEqual(mkEmbKev.status, 201);
      embKevId = (await mkEmbKev.json()).referrer.id;

      const mkQrKev = await fetch(`${baseUrl}/api/qr`, {
        method: 'POST',
        headers: authJsonHeaders(kevinToken),
        body: JSON.stringify({
          name: 'QR Embajador Kevin',
          targetUrl: 'https://qrcaliente.com/?ref=EMBKEV-01',
          referrerId: embKevId,
        }),
      });
      assert.strictEqual(mkQrKev.status, 201);
      qrKevId = (await mkQrKev.json()).qr.id;
    });

    test('PATCH /api/embajadores/:id: Propietario re-links to supervised Distribuidor + Vendedor with password, cascades to QR & leads; blocks cross-Propietario & non-privileged roles', async () => {
      // Vendedor blocked from changing leaderAccountId or ownerVendedorAccountId
      const vendDeny = await fetch(`${baseUrl}/api/embajadores/${embCipId}`, {
        method: 'PATCH',
        headers: authJsonHeaders(vendCiprianToken),
        body: JSON.stringify({ leaderAccountId: distNoTeleId }),
      });
      assert.strictEqual(vendDeny.status, 403);

      // Propietario trying to re-link to ANOTHER Propietario (KevinyKaren) -> 403
      const crossPropDeny = await fetch(`${baseUrl}/api/embajadores/${embCipId}`, {
        method: 'PATCH',
        headers: authJsonHeaders(ciprianToken),
        body: JSON.stringify({
          leaderAccountId: kevinId,
          adminPassword: ADMIN_CIPRIAN_PASS,
        }),
      });
      assert.strictEqual(crossPropDeny.status, 403);

      // Propietario missing password when changing leaderAccountId -> 401
      const missingPass = await fetch(`${baseUrl}/api/embajadores/${embCipId}`, {
        method: 'PATCH',
        headers: authJsonHeaders(ciprianToken),
        body: JSON.stringify({
          leaderAccountId: distNoTeleId,
          ownerVendedorAccountId: vendDistNoTeleId,
        }),
      });
      assert.strictEqual(missingPass.status, 401);

      // Propietario wrong password -> 403
      const wrongPass = await fetch(`${baseUrl}/api/embajadores/${embCipId}`, {
        method: 'PATCH',
        headers: authJsonHeaders(ciprianToken),
        body: JSON.stringify({
          leaderAccountId: distNoTeleId,
          ownerVendedorAccountId: vendDistNoTeleId,
          adminPassword: 'WrongPassword123!',
        }),
      });
      assert.strictEqual(wrongPass.status, 403);

      // Propietario valid password -> 200 + cascades code/name/style/leader/owner to QR & lead!
      const okRelink = await fetch(`${baseUrl}/api/embajadores/${embCipId}`, {
        method: 'PATCH',
        headers: authJsonHeaders(ciprianToken),
        body: JSON.stringify({
          name: 'Embajador Reenlazado',
          code: 'EMBCAL-02',
          qrStyleId: 'ruby-atelier',
          leaderAccountId: distNoTeleId,
          ownerVendedorAccountId: vendDistNoTeleId,
          adminPassword: ADMIN_CIPRIAN_PASS,
        }),
      });
      assert.strictEqual(okRelink.status, 200);
      const relinkBody = await okRelink.json();
      assert.strictEqual(relinkBody.referrer.leaderAccountId, distNoTeleId);
      assert.strictEqual(relinkBody.referrer.ownerVendedorAccountId, vendDistNoTeleId);
      assert.strictEqual(relinkBody.referrer.code, 'EMBCAL-02');

      // Inspect AI Manager global state to verify cascades on QR & Lead
      const aiState = await fetch(`${baseUrl}/api/state`, {
        headers: { Authorization: `Bearer ${aiToken}` },
      }).then((r) => r.json());
      const updatedQr = aiState.qrHistory.find((q) => q.id === qrEmbId);
      assert.ok(updatedQr);
      assert.strictEqual(updatedQr.referralCode, 'EMBCAL-02');
      assert.ok(updatedQr.targetUrl.includes('ref=EMBCAL-02'));
      assert.strictEqual(updatedQr.name, 'Embajador Reenlazado');
      assert.strictEqual(updatedQr.styleId, 'ruby-atelier');
      assert.strictEqual(updatedQr.leaderAccountId, distNoTeleId);
      assert.strictEqual(updatedQr.accountId, vendDistNoTeleId);

      const updatedLead = aiState.leads.find((l) => l.id === embLeadId);
      assert.ok(updatedLead);
      assert.strictEqual(updatedLead.referralCode, 'EMBCAL-02');
      assert.strictEqual(updatedLead.referrerName, 'Embajador Reenlazado');
      assert.strictEqual(updatedLead.leaderAccountId, distNoTeleId);
      assert.strictEqual(updatedLead.ownerVendedorAccountId, vendDistNoTeleId);

      // Regular Distribuidor (admin) CANNOT re-link Embajador to another org -> 403
      const distDeny = await fetch(`${baseUrl}/api/embajadores/${embCipId}`, {
        method: 'PATCH',
        headers: authJsonHeaders(distNoTeleToken),
        body: JSON.stringify({ leaderAccountId: ciprianId }),
      });
      assert.strictEqual(distDeny.status, 403);
    });

    test('PATCH /api/qr/:id: RBAC (403 for admin/vendedor/telemarketing), Propietario password + cross-org block, AI Manager zero-password global edit & cascade', async () => {
      // RBAC: Distribuidor (admin), Vendedor, and Telemarketing ALL get 403
      for (const token of [distNoTeleToken, vendDistNoTeleToken, teleCiprianToken]) {
        const denyRes = await fetch(`${baseUrl}/api/qr/${qrEmbId}`, {
          method: 'PATCH',
          headers: authJsonHeaders(token),
          body: JSON.stringify({ name: 'Hacked QR' }),
        });
        assert.strictEqual(denyRes.status, 403);
      }

      // Propietario cross-Propietario QR -> 403
      const crossQrDeny = await fetch(`${baseUrl}/api/qr/${qrKevId}`, {
        method: 'PATCH',
        headers: authJsonHeaders(ciprianToken),
        body: JSON.stringify({ name: 'Tampered Kevin QR', adminPassword: ADMIN_CIPRIAN_PASS }),
      });
      assert.strictEqual(crossQrDeny.status, 403);

      // Propietario missing password -> 401
      const qrNoPass = await fetch(`${baseUrl}/api/qr/${qrEmbId}`, {
        method: 'PATCH',
        headers: authJsonHeaders(ciprianToken),
        body: JSON.stringify({ name: 'QR Editado Sin Pass' }),
      });
      assert.strictEqual(qrNoPass.status, 401);

      // Propietario invalid hex color -> 400
      const qrBadHex = await fetch(`${baseUrl}/api/qr/${qrEmbId}`, {
        method: 'PATCH',
        headers: authJsonHeaders(ciprianToken),
        body: JSON.stringify({
          foregroundColor: 'not-a-hex',
          adminPassword: ADMIN_CIPRIAN_PASS,
        }),
      });
      assert.strictEqual(qrBadHex.status, 400);

      // Propietario edits QR visuals AND re-links back to AdminCiprian Directo (ownerVendedorAccountId: null)
      const qrPropOk = await fetch(`${baseUrl}/api/qr/${qrEmbId}`, {
        method: 'PATCH',
        headers: authJsonHeaders(ciprianToken),
        body: JSON.stringify({
          name: 'QR Caliente Dorado VIP',
          frameText: 'Regalo Royal Prestige',
          styleId: 'obsidian-dots',
          dotShape: 'dots',
          foregroundColor: '#111111',
          backgroundColor: '#FAF5EB',
          includeLogo: true,
          leaderAccountId: ciprianId,
          ownerVendedorAccountId: null,
          adminPassword: ADMIN_CIPRIAN_PASS,
        }),
      });
      assert.strictEqual(qrPropOk.status, 200);
      const qrPropBody = await qrPropOk.json();
      assert.strictEqual(qrPropBody.ok, true);
      assert.strictEqual(qrPropBody.qr.name, 'QR Caliente Dorado VIP');
      assert.strictEqual(qrPropBody.qr.frameText, 'Regalo Royal Prestige');
      assert.strictEqual(qrPropBody.qr.dotShape, 'dots');
      assert.strictEqual(qrPropBody.qr.leaderAccountId, ciprianId);
      assert.strictEqual(qrPropBody.qr.accountId, null);
      assert.strictEqual(qrPropBody.referrer.leaderAccountId, ciprianId);
      assert.strictEqual(qrPropBody.referrer.ownerVendedorAccountId, null);

      // AI Manager edits Kevin's QR with ZERO password and re-links to AdminCiprian + VendCipCal
      const aiQrOk = await fetch(`${baseUrl}/api/qr/${qrKevId}`, {
        method: 'PATCH',
        headers: authJsonHeaders(aiToken),
        body: JSON.stringify({
          name: 'QR Reasignado por AI',
          styleId: 'emerald-heritage',
          leaderAccountId: ciprianId,
          ownerVendedorAccountId: vendCiprianId,
        }),
      });
      assert.strictEqual(aiQrOk.status, 200);
      const aiQrBody = await aiQrOk.json();
      assert.strictEqual(aiQrBody.qr.name, 'QR Reasignado por AI');
      assert.strictEqual(aiQrBody.qr.leaderAccountId, ciprianId);
      assert.strictEqual(aiQrBody.qr.accountId, vendCiprianId);
      assert.strictEqual(aiQrBody.referrer.leaderAccountId, ciprianId);
      assert.strictEqual(aiQrBody.referrer.ownerVendedorAccountId, vendCiprianId);

      // Verify 'qr_updated' activity log recorded
      const aiLogs = await fetch(`${baseUrl}/api/activity`, {
        headers: { Authorization: `Bearer ${aiToken}` },
      }).then((r) => r.json());
      assert.strictEqual(
        aiLogs.logs.some((e) => e.action === 'qr_updated' && e.targetId === qrEmbId),
        true
      );
    });

    test('Propietario Embajador/QR scoping parity: sees explicitly subordinate Distribuidor before/after re-link (even with canCrossDist=false), and gets 403 on independent (leaderAccountId=null) Distribuidor Embajador/QR', async () => {
      // 1. Re-link embCipId to subordinate DistSinTele + VendDist1Cal -> STILL visible in AdminCiprian's GET /api/state (referrers & qrHistory) even when canCrossDist=false!
      const relinkSub = await fetch(`${baseUrl}/api/embajadores/${embCipId}`, {
        method: 'PATCH',
        headers: authJsonHeaders(ciprianToken),
        body: JSON.stringify({
          leaderAccountId: distNoTeleId,
          ownerVendedorAccountId: vendDistNoTeleId,
          adminPassword: ADMIN_CIPRIAN_PASS,
        }),
      });
      assert.strictEqual(relinkSub.status, 200);
      const cipStateAfter = (await relinkSub.json()).state;
      assert.strictEqual(
        cipStateAfter.referrers.some((r) => r.id === embCipId && r.leaderAccountId === distNoTeleId),
        true,
        'Re-linked Embajador under subordinate Distribuidor must remain visible in Propietario state'
      );
      assert.strictEqual(
        cipStateAfter.qrHistory.some((q) => q.id === qrEmbId && q.leaderAccountId === distNoTeleId),
        true,
        'Re-linked QR under subordinate Distribuidor must remain visible in Propietario state'
      );

      // When AI Manager enables leader-creation-auth (Distribuidor management) for AdminCiprian, accounts exposes subordinate Distribuidor & its Vendedores too
      const enableDistMgmt = await fetch(
        `${baseUrl}/api/ai-manager/accounts/${encodeURIComponent(ciprianId)}/leader-creation-auth`,
        {
          method: 'PATCH',
          headers: authJsonHeaders(aiToken),
          body: JSON.stringify({ authorized: true }),
        }
      );
      assert.strictEqual(enableDistMgmt.status, 200);
      const cipStateManaged = await fetch(`${baseUrl}/api/state`, {
        headers: { Authorization: `Bearer ${ciprianToken}` },
      }).then((r) => r.json());
      assert.strictEqual(
        cipStateManaged.accounts.some((a) => a.id === distNoTeleId),
        true,
        'Authorized Propietario must see explicitly subordinate Distribuidor account'
      );
      assert.strictEqual(
        cipStateManaged.accounts.some((a) => a.id === vendDistNoTeleId),
        true,
        'Authorized Propietario must see explicitly subordinate Distribuidor vendedor account'
      );

      // 2. Create an independent Distribuidor (leaderAccountId: null) + Embajador + QR
      const mkIndepDist = await fetch(`${baseUrl}/api/accounts`, {
        method: 'POST',
        headers: authJsonHeaders(aiToken),
        body: JSON.stringify({
          username: 'DistIndepCal',
          password: 'DistIndep2026@',
          confirmPassword: 'DistIndep2026@',
          displayName: 'Distribuidor Independiente',
          role: 'admin',
          tag: 'DIST-INDEP',
          pin: '7890',
        }),
      });
      assert.strictEqual(mkIndepDist.status, 201);
      const indepDistId = (await mkIndepDist.json()).account.id;
      const indepDistToken = (
        await loginAdmin2FA(baseUrl, 'DistIndepCal', 'DistIndep2026@', '7890')
      ).sessionToken;

      const mkIndepEmb = await fetch(`${baseUrl}/api/embajadores`, {
        method: 'POST',
        headers: authJsonHeaders(indepDistToken),
        body: JSON.stringify({
          name: 'Embajador Independiente',
          code: 'EMBIND-01',
        }),
      });
      assert.strictEqual(mkIndepEmb.status, 201);
      const indepEmbId = (await mkIndepEmb.json()).referrer.id;

      const mkIndepQr = await fetch(`${baseUrl}/api/qr`, {
        method: 'POST',
        headers: authJsonHeaders(indepDistToken),
        body: JSON.stringify({
          name: 'QR Independiente',
          targetUrl: 'https://qrcaliente.com/?ref=EMBIND-01',
          referrerId: indepEmbId,
        }),
      });
      assert.strictEqual(mkIndepQr.status, 201);
      const indepQrId = (await mkIndepQr.json()).qr.id;

      // Unauthorized Propietario (canCrossDist=false) must NOT see independent Distribuidor's Embajador/QR in GET /api/state
      const cipStateCheck = await fetch(`${baseUrl}/api/state`, {
        headers: { Authorization: `Bearer ${ciprianToken}` },
      }).then((r) => r.json());
      assert.strictEqual(cipStateCheck.referrers.some((r) => r.id === indepEmbId), false);
      assert.strictEqual(cipStateCheck.qrHistory.some((q) => q.id === indepQrId), false);

      // Unauthorized Propietario gets 403 trying to edit independent Distribuidor's Embajador or QR, or re-link own Embajador into it
      const denyIndepEmb = await fetch(`${baseUrl}/api/embajadores/${indepEmbId}`, {
        method: 'PATCH',
        headers: authJsonHeaders(ciprianToken),
        body: JSON.stringify({ name: 'Hijack Attempt', adminPassword: ADMIN_CIPRIAN_PASS }),
      });
      assert.strictEqual(denyIndepEmb.status, 403);

      const denyIndepQr = await fetch(`${baseUrl}/api/qr/${indepQrId}`, {
        method: 'PATCH',
        headers: authJsonHeaders(ciprianToken),
        body: JSON.stringify({ name: 'Hijack QR Attempt', adminPassword: ADMIN_CIPRIAN_PASS }),
      });
      assert.strictEqual(denyIndepQr.status, 403);

      const denyRelinkToIndep = await fetch(`${baseUrl}/api/embajadores/${embCipId}`, {
        method: 'PATCH',
        headers: authJsonHeaders(ciprianToken),
        body: JSON.stringify({
          leaderAccountId: indepDistId,
          adminPassword: ADMIN_CIPRIAN_PASS,
        }),
      });
      assert.strictEqual(denyRelinkToIndep.status, 403);
    });
  });

  describe('5. Google Calendar Integration Engine (AI Manager-Exclusive, Pure crypto JWT + Mocked Fetch)', () => {
    const gcalRequests = [];
    let forceGoogleApiError = false;

    test('RBAC: non-AI roles get 403 on all Google Calendar endpoints; unconfigured status & sync behave cleanly', async () => {
      for (const token of [ciprianToken, kevinToken, distNoTeleToken, vendCiprianToken, teleCiprianToken]) {
        const sRes = await fetch(`${baseUrl}/api/ai-manager/google-calendar/status`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        assert.strictEqual(sRes.status, 403);

        const pRes = await fetch(`${baseUrl}/api/ai-manager/accounts/${kevinId}/google-calendar`, {
          method: 'PATCH',
          headers: authJsonHeaders(token),
          body: JSON.stringify({ calendarId: 'evil@gmail.com', enabled: true }),
        });
        assert.strictEqual(pRes.status, 403);

        const syncRes = await fetch(`${baseUrl}/api/ai-manager/accounts/${kevinId}/google-calendar/sync`, {
          method: 'POST',
          headers: authJsonHeaders(token),
          body: JSON.stringify({}),
        });
        assert.strictEqual(syncRes.status, 403);
      }

      // Unconfigured credentials
      delete process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
      delete process.env.GOOGLE_CLIENT_EMAIL;
      delete process.env.GOOGLE_PRIVATE_KEY;
      resetGoogleCalendarTokenCache();

      const unconfStatus = await fetch(`${baseUrl}/api/ai-manager/google-calendar/status`, {
        headers: { Authorization: `Bearer ${aiToken}` },
      });
      assert.strictEqual(unconfStatus.status, 200);
      const unconfBody = await unconfStatus.json();
      assert.strictEqual(unconfBody.ok, true);
      assert.strictEqual(unconfBody.configured, false);
      assert.strictEqual(unconfBody.serviceAccountEmail, null);

      const unconfSync = await fetch(`${baseUrl}/api/ai-manager/accounts/${kevinId}/google-calendar/sync`, {
        method: 'POST',
        headers: authJsonHeaders(aiToken),
        body: JSON.stringify({}),
      });
      assert.strictEqual(unconfSync.status, 200);
      const unconfSyncBody = await unconfSync.json();
      assert.strictEqual(unconfSyncBody.ok, false);
      assert.strictEqual(unconfSyncBody.configured, false);
      assert.match(unconfSyncBody.error, /GOOGLE_SERVICE_ACCOUNT_JSON/);
    });

    test('Configured Service Account: link KevinyKaren, zero key/non-AI leakage, auto POST/PATCH/DELETE on CRM events, test event, batch sync, and best-effort error resilience', async () => {
      // Generate ephemeral RSA keypair for real RS256 JWT signing test!
      const { privateKey } = crypto.generateKeyPairSync('rsa', {
        modulusLength: 2048,
        privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
        publicKeyEncoding: { type: 'spki', format: 'pem' },
      });
      const saEmail = 'qr-caliente-bot@royal-test.iam.gserviceaccount.com';
      process.env.GOOGLE_SERVICE_ACCOUNT_JSON = JSON.stringify({
        client_email: saEmail,
        private_key: privateKey,
      });
      resetGoogleCalendarTokenCache();

      let evtCounter = 100;
      globalThis.__GOOGLE_CALENDAR_FETCH_OVERRIDE__ = async (url, init = {}) => {
        const urlStr = String(url);
        const method = String(init.method || 'GET').toUpperCase();
        const bodyText = typeof init.body === 'string' ? init.body : '';
        gcalRequests.push({ url: urlStr, method, bodyText });

        if (urlStr === 'https://oauth2.googleapis.com/token') {
          assert.ok(bodyText.includes('grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer'));
          return new Response(JSON.stringify({ access_token: 'mock-gcal-access-token', expires_in: 3600 }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        if (forceGoogleApiError) {
          return new Response(JSON.stringify({ error: { message: 'Simulated Google 500' } }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        if (method === 'POST') {
          evtCounter += 1;
          return new Response(JSON.stringify({ id: `gcal-evt-${evtCounter}` }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        if (method === 'PATCH') {
          const match = urlStr.match(/\/events\/([^/?]+)$/);
          return new Response(JSON.stringify({ id: match ? decodeURIComponent(match[1]) : 'gcal-evt-patched' }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        if (method === 'DELETE') {
          return new Response('', { status: 204 });
        }
        return new Response('{}', { status: 200 });
      };

      // 1. GET status -> configured: true, NEVER exposes private key!
      const statusRes = await fetch(`${baseUrl}/api/ai-manager/google-calendar/status`, {
        headers: { Authorization: `Bearer ${aiToken}` },
      });
      assert.strictEqual(statusRes.status, 200);
      const statusText = await statusRes.text();
      assert.strictEqual(statusText.includes('PRIVATE KEY'), false);
      const statusBody = JSON.parse(statusText);
      assert.strictEqual(statusBody.configured, true);
      assert.strictEqual(statusBody.serviceAccountEmail, saEmail);

      // 2. Link KevinyKaren -> kevinykaren@gmail.com
      const linkRes = await fetch(`${baseUrl}/api/ai-manager/accounts/${kevinId}/google-calendar`, {
        method: 'PATCH',
        headers: authJsonHeaders(aiToken),
        body: JSON.stringify({
          calendarId: 'kevinykaren@gmail.com',
          label: 'Agenda Kevin y Karen',
          enabled: true,
          reminderMinutes: 30,
        }),
      });
      assert.strictEqual(linkRes.status, 200);
      const linkBody = await linkRes.json();
      assert.strictEqual(linkBody.ok, true);
      assert.strictEqual(linkBody.link.calendarId, 'kevinykaren@gmail.com');
      assert.strictEqual(linkBody.link.enabled, true);
      assert.strictEqual(linkBody.link.reminderMinutes, 30);

      // Non-AI roles NEVER see googleCalendarLinks in GET /api/state!
      const kevinState = await fetch(`${baseUrl}/api/state`, {
        headers: { Authorization: `Bearer ${kevinToken}` },
      }).then((r) => r.json());
      assert.deepStrictEqual(kevinState.settings.processControls.googleCalendarLinks, {});

      // 3. Create & schedule a KevinyKaren lead via Telemarketing -> auto POST to Google Calendar!
      const kevLeadCreate = await fetch(`${baseUrl}/api/leads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Sofia Calendario',
          phone: nextPhone(),
          address: '789 Biscayne Blvd, Miami, FL',
          acceptedTerms: true,
          referralCode: 'VKEV-CAL',
          qualification: { addressCoords: { lat: 25.78, lng: -80.18 } },
        }),
      });
      assert.strictEqual(kevLeadCreate.status, 201);
      const sofia = (await kevLeadCreate.json()).lead;

      const schedSofia = await fetch(`${baseUrl}/api/leads/${sofia.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(teleKevinToken),
        body: JSON.stringify({
          callOutcome: 'scheduled',
          appointmentDate: '2026-12-30',
          appointmentSlot: 'tarde',
          appointmentTime: '14:30',
          priorityLevel: 1,
          telemarketingNote: 'Confirmar 1 hora antes por WhatsApp',
        }),
      });
      assert.strictEqual(schedSofia.status, 200);

      const aiAfterSched = await fetch(`${baseUrl}/api/state`, {
        headers: { Authorization: `Bearer ${aiToken}` },
      }).then((r) => r.json());
      const sofiaAfter = aiAfterSched.leads.find((l) => l.id === sofia.id);
      assert.ok(sofiaAfter.googleCalendarEventId, 'Expected googleCalendarEventId saved on lead');
      const postCall = gcalRequests.find(
        (r) => r.method === 'POST' && r.url.includes('kevinykaren%40gmail.com/events')
      );
      assert.ok(postCall, 'Expected POST to kevinykaren@gmail.com calendar');
      const sentPayload = JSON.parse(postCall.bodyText);
      assert.strictEqual(sentPayload.start.timeZone, 'America/New_York');
      assert.strictEqual(sentPayload.start.dateTime, '2026-12-30T14:30:00');
      assert.strictEqual(sentPayload.end.dateTime, '2026-12-30T15:30:00');
      assert.deepStrictEqual(sentPayload.reminders.overrides, [
        { method: 'popup', minutes: 30 },
        { method: 'popup', minutes: 10 },
      ]);
      assert.match(sentPayload.description, /Nivel 1/);
      assert.match(sentPayload.description, /Confirmar 1 hora antes por WhatsApp/);
      assert.match(sentPayload.description, /google\.com\/maps/);

      // 4. Update appointment -> triggers PATCH on existing eventId
      const updateAppt = await fetch(`${baseUrl}/api/leads/${sofia.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(kevinToken),
        body: JSON.stringify({ appointmentTime: '16:00' }),
      });
      assert.strictEqual(updateAppt.status, 200);
      assert.ok(
        gcalRequests.some(
          (r) => r.method === 'PATCH' && r.url.includes(encodeURIComponent(sofiaAfter.googleCalendarEventId))
        ),
        'Expected PATCH to existing Google Calendar event'
      );

      // 5. AI Manager reset -> triggers DELETE and clears googleCalendarEventId
      const resetSofia = await fetch(`${baseUrl}/api/ai-manager/leads/${sofia.id}/reset`, {
        method: 'POST',
        headers: authJsonHeaders(aiToken),
      });
      assert.strictEqual(resetSofia.status, 200);
      assert.strictEqual((await resetSofia.json()).lead.googleCalendarEventId, null);
      assert.ok(
        gcalRequests.some(
          (r) => r.method === 'DELETE' && r.url.includes(encodeURIComponent(sofiaAfter.googleCalendarEventId))
        ),
        'Expected DELETE to Google Calendar on lead reset'
      );

      // 6. Hot-scheduled lead (scheduleNow: true) triggers POST, and DELETE /api/leads/:id triggers DELETE!
      const hotCreate = await fetch(`${baseUrl}/api/leads`, {
        method: 'POST',
        headers: authJsonHeaders(kevinToken),
        body: JSON.stringify({
          name: 'Cliente Hot GCal',
          phone: nextPhone(),
          address: 'Miami, FL',
          acceptedTerms: true,
          scheduleNow: true,
          appointmentDate: '2026-12-31',
          appointmentSlot: 'noche',
        }),
      });
      assert.strictEqual(hotCreate.status, 201);
      const hotLead = (await hotCreate.json()).lead;
      assert.ok(hotLead.googleCalendarEventId);

      // Manual batch sync & test event
      const testEvtRes = await fetch(`${baseUrl}/api/ai-manager/accounts/${kevinId}/google-calendar/sync`, {
        method: 'POST',
        headers: authJsonHeaders(aiToken),
        body: JSON.stringify({ sendTestEvent: true }),
      });
      assert.strictEqual(testEvtRes.status, 200);
      const testEvtBody = await testEvtRes.json();
      assert.strictEqual(testEvtBody.ok, true);
      assert.strictEqual(testEvtBody.syncedCount, 1);

      const batchSyncRes = await fetch(`${baseUrl}/api/ai-manager/accounts/${kevinId}/google-calendar/sync`, {
        method: 'POST',
        headers: authJsonHeaders(aiToken),
        body: JSON.stringify({}),
      });
      assert.strictEqual(batchSyncRes.status, 200);
      const batchSyncBody = await batchSyncRes.json();
      assert.strictEqual(batchSyncBody.ok, true);
      assert.ok(batchSyncBody.syncedCount >= 1);

      const delHotRes = await fetch(`${baseUrl}/api/leads/${hotLead.id}`, {
        method: 'DELETE',
        headers: authJsonHeaders(aiToken),
      });
      assert.strictEqual(delHotRes.status, 200);
      assert.ok(
        gcalRequests.some(
          (r) => r.method === 'DELETE' && r.url.includes(encodeURIComponent(hotLead.googleCalendarEventId))
        )
      );

      // 7. Best-effort resilience: Google API 500 NEVER breaks CRM scheduling!
      forceGoogleApiError = true;
      const resilientSched = await fetch(`${baseUrl}/api/leads/${sofia.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(teleKevinToken),
        body: JSON.stringify({
          callOutcome: 'scheduled',
          appointmentDate: '2027-01-05',
          appointmentSlot: 'manana',
          priorityLevel: 2,
        }),
      });
      assert.strictEqual(resilientSched.status, 200, 'CRM mutation must still succeed even if Google API fails');
      const statusAfterErr = await fetch(`${baseUrl}/api/ai-manager/google-calendar/status`, {
        headers: { Authorization: `Bearer ${aiToken}` },
      }).then((r) => r.json());
      assert.strictEqual(statusAfterErr.links[kevinId].lastSyncStatus, 'error');
      assert.match(statusAfterErr.links[kevinId].lastSyncError, /Simulated Google 500/);
      forceGoogleApiError = false;
    });
  });
});
