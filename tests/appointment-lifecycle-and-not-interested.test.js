import test, { describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const TEST_STORE_FILE = path.join(
  os.tmpdir(),
  `royal-appt-lifecycle-store-${process.pid}-${Date.now()}.json`
);
const TEST_AUTH_FILE = path.join(
  os.tmpdir(),
  `royal-appt-lifecycle-auth-${process.pid}-${Date.now()}.json`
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

const DIST1_PASS = 'DistAlpha2026@';
const DIST1_PIN = '2468';
const LIDER1_PASS = 'LiderBeta2026@';
const LIDER1_PIN = '1357';
const TELE_DIST1_PASS = 'TeleDist2026!';
const TELE_LIDER1_PASS = 'TeleLider2026!';
const VEND_DIST1_PASS = 'VendDist2026!';
const VEND_LIDER1_PASS = 'VendLider2026!';

function makeScrypt(secret) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(secret, salt, 64).toString('hex');
  return { salt, hash };
}

const dist1Pwd = makeScrypt(DIST1_PASS);
const dist1Pin = makeScrypt(DIST1_PIN);
const lider1Pwd = makeScrypt(LIDER1_PASS);
const lider1Pin = makeScrypt(LIDER1_PIN);
const teleDist1Pwd = makeScrypt(TELE_DIST1_PASS);
const teleLider1Pwd = makeScrypt(TELE_LIDER1_PASS);
const vendDist1Pwd = makeScrypt(VEND_DIST1_PASS);
const vendLider1Pwd = makeScrypt(VEND_LIDER1_PASS);

fs.writeFileSync(
  TEST_AUTH_FILE,
  JSON.stringify(
    {
      username: 'DistAlpha',
      role: 'admin',
      passwordSalt: dist1Pwd.salt,
      passwordHash: dist1Pwd.hash,
      pinSalt: dist1Pin.salt,
      pinHash: dist1Pin.hash,
      tokenSecret: crypto.randomBytes(32).toString('hex'),
      updatedAt: '2026-12-19T00:00:00.000Z',
      users: [
        {
          id: 'dist-alpha',
          username: 'DistAlpha',
          displayName: 'Distribuidor Alpha',
          role: 'admin',
          tag: 'DIST-ALPHA',
          active: true,
          passwordSalt: dist1Pwd.salt,
          passwordHash: dist1Pwd.hash,
          pinSalt: dist1Pin.salt,
          pinHash: dist1Pin.hash,
          tokenVersion: 1,
          createdAt: '2026-11-17T00:30:00.000Z',
          updatedAt: '2026-12-19T00:00:00.000Z',
        },
        {
          id: 'lider-beta',
          username: 'LiderBeta',
          displayName: 'Propietario Beta',
          role: 'lider',
          tag: 'LIDER-BETA',
          active: true,
          passwordSalt: lider1Pwd.salt,
          passwordHash: lider1Pwd.hash,
          pinSalt: lider1Pin.salt,
          pinHash: lider1Pin.hash,
          tokenVersion: 1,
          createdAt: '2026-11-17T00:30:00.000Z',
          updatedAt: '2026-12-19T00:00:00.000Z',
        },
        {
          id: 'tele-alpha',
          username: 'TeleAlpha',
          displayName: 'Laura Tele Alpha',
          role: 'telemarketing',
          tag: 'TELE-ALPHA',
          leaderAccountId: 'dist-alpha',
          active: true,
          passwordSalt: teleDist1Pwd.salt,
          passwordHash: teleDist1Pwd.hash,
          pinSalt: null,
          pinHash: null,
          tokenVersion: 1,
          createdAt: '2026-11-18T00:30:00.000Z',
          updatedAt: '2026-12-19T00:00:00.000Z',
        },
        {
          id: 'tele-beta',
          username: 'TeleBeta',
          displayName: 'Mateo Tele Beta',
          role: 'telemarketing',
          tag: 'TELE-BETA',
          leaderAccountId: 'lider-beta',
          active: true,
          passwordSalt: teleLider1Pwd.salt,
          passwordHash: teleLider1Pwd.hash,
          pinSalt: null,
          pinHash: null,
          tokenVersion: 1,
          createdAt: '2026-11-18T00:30:00.000Z',
          updatedAt: '2026-12-19T00:00:00.000Z',
        },
        {
          id: 'vend-alpha',
          username: 'VendAlpha',
          displayName: 'Carlos Vend Alpha',
          role: 'vendedor',
          tag: 'VEND-ALPHA',
          leaderAccountId: 'dist-alpha',
          active: true,
          passwordSalt: vendDist1Pwd.salt,
          passwordHash: vendDist1Pwd.hash,
          pinSalt: null,
          pinHash: null,
          tokenVersion: 1,
          createdAt: '2026-11-18T00:30:00.000Z',
          updatedAt: '2026-12-19T00:00:00.000Z',
        },
        {
          id: 'vend-beta',
          username: 'VendBeta',
          displayName: 'Diana Vend Beta',
          role: 'vendedor',
          tag: 'VEND-BETA',
          leaderAccountId: 'lider-beta',
          active: true,
          passwordSalt: vendLider1Pwd.salt,
          passwordHash: vendLider1Pwd.hash,
          pinSalt: null,
          pinHash: null,
          tokenVersion: 1,
          createdAt: '2026-11-18T00:30:00.000Z',
          updatedAt: '2026-12-19T00:00:00.000Z',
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
  formatCallOutcomeLabel,
  getBogotaTodayYmd,
  getAppointmentLifecycleStatus,
  isAppointmentExpiredForVendedor,
  sanitizeQualification,
  normalizeLeadRecord,
  mapLeadRow,
  resetFraudTrackers,
} = await import('../server/index.js');

function shiftYmd(baseYmd, deltaDays) {
  const [y, m, d] = baseYmd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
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
function nextPhone(prefix = '312') {
  phoneSeq += 1;
  return `${prefix}456${String(phoneSeq).padStart(4, '0')}`;
}

describe('Dynamic Appointment Lifecycle & Not Interested (Cliente no interesado) Suite', () => {
  let server;
  let baseUrl;
  let aiToken;
  let dist1Token;
  let lider1Token;
  let tele1Token;
  let tele2Token;
  let vend1Token;
  let vend2Token;

  const todayYmd = getBogotaTodayYmd();
  const yesterdayYmd = shiftYmd(todayYmd, -1);
  const tomorrowYmd = shiftYmd(todayYmd, 1);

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
    dist1Token = (await loginPin2FA(baseUrl, 'DistAlpha', DIST1_PASS, DIST1_PIN)).sessionToken;
    lider1Token = (await loginPin2FA(baseUrl, 'LiderBeta', LIDER1_PASS, LIDER1_PIN)).sessionToken;
    tele1Token = (await loginDirect(baseUrl, 'TeleAlpha', TELE_DIST1_PASS)).sessionToken;
    tele2Token = (await loginDirect(baseUrl, 'TeleBeta', TELE_LIDER1_PASS)).sessionToken;
    vend1Token = (await loginDirect(baseUrl, 'VendAlpha', VEND_DIST1_PASS)).sessionToken;
    vend2Token = (await loginDirect(baseUrl, 'VendBeta', VEND_LIDER1_PASS)).sessionToken;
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

  async function createLeadForVendedor(token, name, referralCode) {
    const res = await fetch(`${baseUrl}/api/leads`, {
      method: 'POST',
      headers: authJsonHeaders(token),
      body: JSON.stringify({
        name,
        phone: nextPhone(),
        address: 'Calle 100 # 15-20',
        acceptedTerms: true,
        referralCode,
      }),
    });
    assert.strictEqual(res.status, 201, `Expected 201 creating lead ${name}`);
    const data = await res.json();
    return data.lead;
  }

  describe('1. Pure Helpers, Labels & Normalization Contract', () => {
    test('getBogotaTodayYmd formats YYYY-MM-DD strictly in America/Bogota timezone', () => {
      // 2026-12-20 02:30 UTC is 2026-12-19 21:30 in America/Bogota (UTC-5)
      assert.strictEqual(getBogotaTodayYmd(new Date('2026-12-20T02:30:00.000Z')), '2026-12-19');
      // 2026-12-20 06:00 UTC is 2026-12-20 01:00 in America/Bogota (UTC-5)
      assert.strictEqual(getBogotaTodayYmd(new Date('2026-12-20T06:00:00.000Z')), '2026-12-20');
      assert.match(todayYmd, /^\d{4}-\d{2}-\d{2}$/);
    });

    test('formatCallOutcomeLabel maps all 4 call outcomes accurately', () => {
      assert.strictEqual(formatCallOutcomeLabel('pending'), 'Sin agendar');
      assert.strictEqual(formatCallOutcomeLabel('scheduled'), 'Agendada');
      assert.strictEqual(formatCallOutcomeLabel('not_scheduled'), 'En Reposo');
      assert.strictEqual(formatCallOutcomeLabel('not_interested'), 'No Interesado');
      assert.strictEqual(formatCallOutcomeLabel('unknown'), 'Sin agendar');
    });

    test('getAppointmentLifecycleStatus & isAppointmentExpiredForVendedor cover all lifecycle states', () => {
      const refToday = '2026-12-19';
      const refYesterday = '2026-12-18';
      const refTomorrow = '2026-12-20';

      // Unscheduled
      const pendingLead = { callOutcome: 'pending', hasDemo: false, hasOrder: false };
      assert.strictEqual(getAppointmentLifecycleStatus(pendingLead, refToday), 'unscheduled');
      assert.strictEqual(isAppointmentExpiredForVendedor(pendingLead, refToday), false);

      // Future scheduled
      const futureLead = {
        callOutcome: 'scheduled',
        appointmentDate: refTomorrow,
        hasDemo: false,
        hasOrder: false,
      };
      assert.strictEqual(getAppointmentLifecycleStatus(futureLead, refToday), 'scheduled');
      assert.strictEqual(isAppointmentExpiredForVendedor(futureLead, refToday), false);

      // Today scheduled
      const todayLead = {
        callOutcome: 'scheduled',
        appointmentDate: refToday,
        hasDemo: false,
        hasOrder: false,
      };
      assert.strictEqual(getAppointmentLifecycleStatus(todayLead, refToday), 'today');
      assert.strictEqual(isAppointmentExpiredForVendedor(todayLead, refToday), false);

      // Yesterday WITHOUT Demo/Orden -> expired
      const expiredLead = {
        callOutcome: 'scheduled',
        appointmentDate: refYesterday,
        hasDemo: false,
        hasOrder: false,
        category: 'cita',
      };
      assert.strictEqual(getAppointmentLifecycleStatus(expiredLead, refToday), 'expired');
      assert.strictEqual(isAppointmentExpiredForVendedor(expiredLead, refToday), true);

      // Yesterday WITH Demo -> preserved as scheduled (NOT expired)
      const pastDemoLead = {
        callOutcome: 'scheduled',
        appointmentDate: refYesterday,
        hasDemo: true,
        hasOrder: false,
        category: 'demo',
      };
      assert.strictEqual(getAppointmentLifecycleStatus(pastDemoLead, refToday), 'scheduled');
      assert.strictEqual(isAppointmentExpiredForVendedor(pastDemoLead, refToday), false);

      // Yesterday WITH Orden -> preserved as scheduled (NOT expired)
      const pastOrderLead = {
        callOutcome: 'scheduled',
        appointmentDate: refYesterday,
        hasDemo: false,
        hasOrder: true,
        category: 'orden',
      };
      assert.strictEqual(getAppointmentLifecycleStatus(pastOrderLead, refToday), 'scheduled');
      assert.strictEqual(isAppointmentExpiredForVendedor(pastOrderLead, refToday), false);

      // Yesterday WITH legacy category='ambas' only -> preserved as scheduled
      const pastAmbasLead = {
        callOutcome: 'scheduled',
        appointmentDate: refYesterday,
        category: 'ambas',
      };
      assert.strictEqual(getAppointmentLifecycleStatus(pastAmbasLead, refToday), 'scheduled');
      assert.strictEqual(isAppointmentExpiredForVendedor(pastAmbasLead, refToday), false);

      // Scheduled without date -> scheduled
      const noDateLead = { callOutcome: 'scheduled', appointmentDate: null };
      assert.strictEqual(getAppointmentLifecycleStatus(noDateLead, refToday), 'scheduled');
      assert.strictEqual(isAppointmentExpiredForVendedor(noDateLead, refToday), false);

      // Reposo
      const reposoLead = { callOutcome: 'not_scheduled' };
      assert.strictEqual(getAppointmentLifecycleStatus(reposoLead, refToday), 'reposo');
      assert.strictEqual(isAppointmentExpiredForVendedor(reposoLead, refToday), false);

      // Not Interested
      const notInterestedLead = { callOutcome: 'not_interested' };
      assert.strictEqual(getAppointmentLifecycleStatus(notInterestedLead, refToday), 'not_interested');
      assert.strictEqual(isAppointmentExpiredForVendedor(notInterestedLead, refToday), false);
    });

    test('sanitizeQualification, normalizeLeadRecord & mapLeadRow preserve notInterestedReason/At/By in JSONB & top-level', () => {
      const longReason = 'x'.repeat(600);
      const q = sanitizeQualification({
        notInterestedReason: `  ${longReason}  `,
        notInterestedAt: ' 2026-12-19T12:00:00.000Z ',
        notInterestedBy: '  Laura Tele Alpha  ',
      });
      assert.strictEqual(q.notInterestedReason.length, 500);
      assert.strictEqual(q.notInterestedAt, '2026-12-19T12:00:00.000Z');
      assert.strictEqual(q.notInterestedBy, 'Laura Tele Alpha');

      const norm = normalizeLeadRecord({
        id: 'lead-ni-unit',
        name: 'Cliente Test',
        phone: '3001112233',
        callOutcome: 'not_interested',
        qualification: {
          notInterestedReason: 'Ya tiene ollas similares',
          notInterestedAt: '2026-12-19T10:00:00.000Z',
          notInterestedBy: 'Laura Tele Alpha',
        },
      });
      assert.strictEqual(norm.callOutcome, 'not_interested');
      assert.strictEqual(norm.called, true);
      assert.strictEqual(norm.notInterestedReason, 'Ya tiene ollas similares');
      assert.strictEqual(norm.notInterestedAt, '2026-12-19T10:00:00.000Z');
      assert.strictEqual(norm.notInterestedBy, 'Laura Tele Alpha');
      assert.strictEqual(norm.qualification.notInterestedReason, 'Ya tiene ollas similares');

      const mapped = mapLeadRow({
        id: 'lead-ni-row',
        name: 'Cliente Row',
        phone: '3001112244',
        claim_code: 'ROY-NI1',
        call_outcome: 'not_interested',
        called: true,
        category: 'none',
        qualification: {
          notInterestedReason: 'No desea visitas en casa',
          notInterestedAt: '2026-12-19T11:00:00.000Z',
          notInterestedBy: 'Mateo Tele Beta',
        },
        created_at: '2026-12-19T09:00:00.000Z',
      });
      assert.strictEqual(mapped.callOutcome, 'not_interested');
      assert.strictEqual(mapped.notInterestedReason, 'No desea visitas en casa');
      assert.strictEqual(mapped.notInterestedAt, '2026-12-19T11:00:00.000Z');
      assert.strictEqual(mapped.notInterestedBy, 'Mateo Tele Beta');
    });
  });

  describe('2. Vendedor Expiration Guard (403 APPOINTMENT_EXPIRED) & Admin/Lider/AI Reschedule Unlock', () => {
    test('Vendedor is blocked with 403 APPOINTMENT_EXPIRED on yesterday cita without Demo/Orden, then unblocked after Distribuidor reschedules', async () => {
      const lead = await createLeadForVendedor(vend1Token, 'Prospecto Caducado Dist', 'VEND-ALPHA');

      // Telemarketing schedules for YESTERDAY
      const schedRes = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(tele1Token),
        body: JSON.stringify({
          callOutcome: 'scheduled',
          appointmentDate: yesterdayYmd,
          appointmentSlot: 'tarde',
          appointmentTime: '15:00',
          priorityLevel: 1,
        }),
      });
      assert.strictEqual(schedRes.status, 200);

      // Vendedor tries marking Demo -> 403 APPOINTMENT_EXPIRED
      const demoBlocked = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(vend1Token),
        body: JSON.stringify({ hasDemo: true }),
      });
      assert.strictEqual(demoBlocked.status, 403);
      const demoErr = await demoBlocked.json();
      assert.strictEqual(demoErr.code, 'APPOINTMENT_EXPIRED');

      // Vendedor tries marking Orden -> 403 APPOINTMENT_EXPIRED
      const orderBlocked = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(vend1Token),
        body: JSON.stringify({ hasOrder: true, orderAmount: 2500 }),
      });
      assert.strictEqual(orderBlocked.status, 403);
      const orderErr = await orderBlocked.json();
      assert.strictEqual(orderErr.code, 'APPOINTMENT_EXPIRED');

      // Distribuidor reschedules to TODAY -> immediately unblocked
      const reschedRes = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(dist1Token),
        body: JSON.stringify({
          callOutcome: 'scheduled',
          appointmentDate: todayYmd,
          appointmentSlot: 'noche',
          appointmentTime: '19:00',
        }),
      });
      assert.strictEqual(reschedRes.status, 200);
      const reschedData = await reschedRes.json();
      assert.strictEqual(getAppointmentLifecycleStatus(reschedData.lead, todayYmd), 'today');

      // Vendedor marks Demo -> 200 OK!
      const demoAllowed = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(vend1Token),
        body: JSON.stringify({ hasDemo: true }),
      });
      assert.strictEqual(demoAllowed.status, 200);
      const demoOkData = await demoAllowed.json();
      assert.strictEqual(demoOkData.lead.hasDemo, true);
      assert.strictEqual(demoOkData.lead.category, 'demo');
    });

    test('Propietario (lider) & AI Manager rescheduling expired citas unblock Vendedor; past cita WITH Demo stays active', async () => {
      // Lead under Propietario Beta
      const betaLead = await createLeadForVendedor(vend2Token, 'Prospecto Caducado Lider', 'VEND-BETA');
      const schedBeta = await fetch(`${baseUrl}/api/leads/${betaLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(tele2Token),
        body: JSON.stringify({
          callOutcome: 'scheduled',
          appointmentDate: yesterdayYmd,
          appointmentSlot: 'manana',
          priorityLevel: 2,
        }),
      });
      assert.strictEqual(schedBeta.status, 200);

      // Blocked for VendBeta
      const betaBlocked = await fetch(`${baseUrl}/api/leads/${betaLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(vend2Token),
        body: JSON.stringify({ hasDemo: true }),
      });
      assert.strictEqual(betaBlocked.status, 403);
      assert.strictEqual((await betaBlocked.json()).code, 'APPOINTMENT_EXPIRED');

      // Propietario reschedules to tomorrow -> unblocked
      const reschedBeta = await fetch(`${baseUrl}/api/leads/${betaLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(lider1Token),
        body: JSON.stringify({
          callOutcome: 'scheduled',
          appointmentDate: tomorrowYmd,
          appointmentSlot: 'tarde',
        }),
      });
      assert.strictEqual(reschedBeta.status, 200);

      const betaDemoOk = await fetch(`${baseUrl}/api/leads/${betaLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(vend2Token),
        body: JSON.stringify({ hasDemo: true }),
      });
      assert.strictEqual(betaDemoOk.status, 200);

      // AI Manager sets date back to yesterday while hasDemo === true -> STILL NOT expired, Vendedor can add Orden
      const aiSetPast = await fetch(`${baseUrl}/api/leads/${betaLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(aiToken),
        body: JSON.stringify({ appointmentDate: yesterdayYmd }),
      });
      assert.strictEqual(aiSetPast.status, 200);
      assert.strictEqual(isAppointmentExpiredForVendedor((await aiSetPast.json()).lead, todayYmd), false);

      const vendAddOrder = await fetch(`${baseUrl}/api/leads/${betaLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(vend2Token),
        body: JSON.stringify({ hasOrder: true, orderAmount: 3100 }),
      });
      assert.strictEqual(vendAddOrder.status, 200);
      assert.strictEqual((await vendAddOrder.json()).lead.category, 'ambas');

      // Separate expired lead rescheduled by AI Manager
      const aiLead = await createLeadForVendedor(vend1Token, 'Prospecto Caducado AI', 'VEND-ALPHA');
      await fetch(`${baseUrl}/api/leads/${aiLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(tele1Token),
        body: JSON.stringify({
          callOutcome: 'scheduled',
          appointmentDate: yesterdayYmd,
          appointmentSlot: 'tarde',
          priorityLevel: 1,
        }),
      });
      const aiBlocked = await fetch(`${baseUrl}/api/leads/${aiLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(vend1Token),
        body: JSON.stringify({ hasDemo: true }),
      });
      assert.strictEqual(aiBlocked.status, 403);

      const aiResched = await fetch(`${baseUrl}/api/leads/${aiLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(aiToken),
        body: JSON.stringify({
          callOutcome: 'scheduled',
          appointmentDate: tomorrowYmd,
          appointmentSlot: 'manana',
        }),
      });
      assert.strictEqual(aiResched.status, 200);

      const aiLeadUnblocked = await fetch(`${baseUrl}/api/leads/${aiLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(vend1Token),
        body: JSON.stringify({ hasDemo: true }),
      });
      assert.strictEqual(aiLeadUnblocked.status, 200);
    });
  });

  describe('3. Telemarketing «No Interesado», Role Visibility & Strict Hierarchical Isolation', () => {
    test('Telemarketing requires notInterestedReason (400 if missing/short), succeeds with reason, disappears from TM & Vendedor, isolated per org', async () => {
      const alphaLead = await createLeadForVendedor(vend1Token, 'Cliente No Interesado Alpha', 'VEND-ALPHA');
      const betaLead = await createLeadForVendedor(vend2Token, 'Cliente No Interesado Beta', 'VEND-BETA');

      // Missing reason -> 400 NOT_INTERESTED_REASON_REQUIRED
      const missingReason = await fetch(`${baseUrl}/api/leads/${alphaLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(tele1Token),
        body: JSON.stringify({ callOutcome: 'not_interested' }),
      });
      assert.strictEqual(missingReason.status, 400);
      assert.strictEqual((await missingReason.json()).code, 'NOT_INTERESTED_REASON_REQUIRED');

      // Too short (< 3 chars trimmed) -> 400 NOT_INTERESTED_REASON_REQUIRED
      const shortReason = await fetch(`${baseUrl}/api/leads/${alphaLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(tele1Token),
        body: JSON.stringify({ callOutcome: 'not_interested', notInterestedReason: '  no ' }),
      });
      assert.strictEqual(shortReason.status, 400);
      assert.strictEqual((await shortReason.json()).code, 'NOT_INTERESTED_REASON_REQUIRED');

      // Valid reason + optional TM metadata -> 200 OK
      const markNi = await fetch(`${baseUrl}/api/leads/${alphaLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(tele1Token),
        body: JSON.stringify({
          callOutcome: 'not_interested',
          notInterestedReason: 'Indicó que ya tiene batería de cocina nueva y no quiere demo.',
          telemarketingNote: 'Llamada amable, agradeció la invitación.',
          telemarketingRating: 2,
          whoCooks: 'ambos',
          householdWorkStatus: 'ambos',
          waterSource: 'compran',
        }),
      });
      assert.strictEqual(markNi.status, 200);
      const niData = await markNi.json();
      assert.strictEqual(niData.lead.callOutcome, 'not_interested');
      assert.strictEqual(niData.lead.called, true);
      assert.strictEqual(niData.lead.scheduledAt, null);
      assert.strictEqual(niData.lead.appointmentDate, null);
      assert.strictEqual(niData.lead.appointmentSlot, null);
      assert.strictEqual(niData.lead.appointmentTime, null);
      assert.strictEqual(niData.lead.category, 'none');
      assert.strictEqual(
        niData.lead.notInterestedReason,
        'Indicó que ya tiene batería de cocina nueva y no quiere demo.'
      );
      assert.ok(niData.lead.notInterestedAt);
      assert.strictEqual(niData.lead.notInterestedBy, 'Laura Tele Alpha');
      assert.strictEqual(
        niData.lead.qualification.notInterestedReason,
        'Indicó que ya tiene batería de cocina nueva y no quiere demo.'
      );
      assert.strictEqual(niData.lead.telemarketingRating, 2);
      assert.strictEqual(niData.lead.telemarketingNote, 'Llamada amable, agradeció la invitación.');
      assert.strictEqual(niData.lead.qualification.whoCooks, 'ambos');

      // Telemarketing cannot mutate an already not_interested lead -> 409
      const teleRetry = await fetch(`${baseUrl}/api/leads/${alphaLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(tele1Token),
        body: JSON.stringify({ callOutcome: 'not_scheduled', reposoReason: 'Intentar mover' }),
      });
      assert.strictEqual(teleRetry.status, 409);

      // Beta lead moved to Reposo FIRST, then marked not_interested from Reposo -> 200 OK
      const betaReposo = await fetch(`${baseUrl}/api/leads/${betaLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(tele2Token),
        body: JSON.stringify({ callOutcome: 'not_scheduled', reposoReason: 'No contestó primero' }),
      });
      assert.strictEqual(betaReposo.status, 200);
      const betaNi = await fetch(`${baseUrl}/api/leads/${betaLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(tele2Token),
        body: JSON.stringify({
          callOutcome: 'not_interested',
          notInterestedReason: 'Contestó y pidió no volver a contactar',
        }),
      });
      assert.strictEqual(betaNi.status, 200);

      // Visibility check: Telemarketing state MUST NOT include not_interested leads
      const tele1State = await (
        await fetch(`${baseUrl}/api/state`, { headers: { Authorization: `Bearer ${tele1Token}` } })
      ).json();
      assert.ok(!tele1State.leads.some((l) => l.id === alphaLead.id));

      // Visibility check: Vendedor state MUST NOT include not_interested leads
      const vend1State = await (
        await fetch(`${baseUrl}/api/state`, { headers: { Authorization: `Bearer ${vend1Token}` } })
      ).json();
      assert.ok(!vend1State.leads.some((l) => l.id === alphaLead.id));

      // Vendedor PATCH on not_interested lead -> 403
      const vendMutateNi = await fetch(`${baseUrl}/api/leads/${alphaLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(vend1Token),
        body: JSON.stringify({ hasDemo: true }),
      });
      assert.strictEqual(vendMutateNi.status, 403);

      // Visibility & Isolation: Distribuidor Alpha sees alphaLead, NOT betaLead
      const dist1State = await (
        await fetch(`${baseUrl}/api/state`, { headers: { Authorization: `Bearer ${dist1Token}` } })
      ).json();
      const foundAlphaInDist = dist1State.leads.find((l) => l.id === alphaLead.id);
      assert.ok(foundAlphaInDist);
      assert.strictEqual(foundAlphaInDist.callOutcome, 'not_interested');
      assert.strictEqual(foundAlphaInDist.scheduledAt, null);
      assert.strictEqual(foundAlphaInDist.hasDemo, false);
      assert.strictEqual(foundAlphaInDist.hasOrder, false);
      assert.strictEqual(foundAlphaInDist.category, 'none');
      assert.strictEqual(
        foundAlphaInDist.notInterestedReason,
        'Indicó que ya tiene batería de cocina nueva y no quiere demo.'
      );
      assert.ok(!dist1State.leads.some((l) => l.id === betaLead.id));

      // Propietario Beta sees betaLead, NOT alphaLead, and cannot PATCH/DELETE alphaLead
      const lider1State = await (
        await fetch(`${baseUrl}/api/state`, { headers: { Authorization: `Bearer ${lider1Token}` } })
      ).json();
      assert.ok(lider1State.leads.some((l) => l.id === betaLead.id && l.callOutcome === 'not_interested'));
      assert.ok(!lider1State.leads.some((l) => l.id === alphaLead.id));

      const crossPatch = await fetch(`${baseUrl}/api/leads/${alphaLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(lider1Token),
        body: JSON.stringify({ callOutcome: 'pending' }),
      });
      assert.strictEqual(crossPatch.status, 403);

      const crossDel = await fetch(`${baseUrl}/api/leads/${alphaLead.id}`, {
        method: 'DELETE',
        headers: authJsonHeaders(lider1Token),
        body: JSON.stringify({ adminPassword: LIDER1_PASS }),
      });
      assert.strictEqual(crossDel.status, 403);

      // AI Manager sees BOTH not_interested leads across orgs
      const aiState = await (
        await fetch(`${baseUrl}/api/state`, { headers: { Authorization: `Bearer ${aiToken}` } })
      ).json();
      assert.ok(aiState.leads.some((l) => l.id === alphaLead.id && l.callOutcome === 'not_interested'));
      assert.ok(aiState.leads.some((l) => l.id === betaLead.id && l.callOutcome === 'not_interested'));

      // Activity log captured telemarketing_called -> No Interesado
      const actData = await (
        await fetch(`${baseUrl}/api/activity`, { headers: { Authorization: `Bearer ${dist1Token}` } })
      ).json();
      const niLog = actData.logs.find(
        (e) => e.action === 'telemarketing_called' && e.targetId === alphaLead.id
      );
      assert.ok(niLog);
      assert.strictEqual(niLog.fromState, 'Sin agendar');
      assert.strictEqual(niLog.toState, 'No Interesado');
      assert.strictEqual(
        niLog.metadata.notInterestedReason,
        'Indicó que ya tiene batería de cocina nueva y no quiere demo.'
      );
    });
  });

  describe('4. Admin / Lider / AI Manager Recovery (Pending, Reposo, Scheduled) & Deletion Policy', () => {
    test('Distribuidor recovers not_interested -> pending (back to TM); Propietario moves -> reposo; AI Manager moves -> scheduled', async () => {
      const lPending = await createLeadForVendedor(vend1Token, 'Recuperar Pending', 'VEND-ALPHA');
      const lReposo = await createLeadForVendedor(vend2Token, 'Recuperar Reposo', 'VEND-BETA');
      const lSched = await createLeadForVendedor(vend1Token, 'Recuperar Cita', 'VEND-ALPHA');

      // Mark all 3 as not_interested via Telemarketing
      for (const [lead, tok] of [
        [lPending, tele1Token],
        [lReposo, tele2Token],
        [lSched, tele1Token],
      ]) {
        const res = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
          method: 'PATCH',
          headers: authJsonHeaders(tok),
          body: JSON.stringify({
            callOutcome: 'not_interested',
            notInterestedReason: 'Rechazo inicial de prueba',
          }),
        });
        assert.strictEqual(res.status, 200);
      }

      // 1. Distribuidor returns lPending -> pending (NO password needed, clears notInterested meta, back in TM)
      const toPending = await fetch(`${baseUrl}/api/leads/${lPending.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(dist1Token),
        body: JSON.stringify({ callOutcome: 'pending' }),
      });
      assert.strictEqual(toPending.status, 200);
      const pendingJson = await toPending.json();
      assert.strictEqual(pendingJson.lead.callOutcome, 'pending');
      assert.strictEqual(pendingJson.lead.called, false);
      assert.strictEqual(pendingJson.lead.notInterestedReason, null);
      assert.strictEqual(pendingJson.lead.notInterestedAt, null);
      assert.strictEqual(pendingJson.lead.notInterestedBy, null);

      const tele1State = await (
        await fetch(`${baseUrl}/api/state`, { headers: { Authorization: `Bearer ${tele1Token}` } })
      ).json();
      assert.ok(tele1State.leads.some((l) => l.id === lPending.id && l.callOutcome === 'pending'));

      // 2. Propietario moves lReposo -> not_scheduled (En Reposo)
      const toReposo = await fetch(`${baseUrl}/api/leads/${lReposo.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(lider1Token),
        body: JSON.stringify({
          callOutcome: 'not_scheduled',
          reposoReason: 'Reintentar llamada el próximo mes',
        }),
      });
      assert.strictEqual(toReposo.status, 200);
      const reposoJson = await toReposo.json();
      assert.strictEqual(reposoJson.lead.callOutcome, 'not_scheduled');
      assert.strictEqual(reposoJson.lead.reposoReason, 'Reintentar llamada el próximo mes');
      assert.strictEqual(reposoJson.lead.notInterestedReason, null);

      const tele2State = await (
        await fetch(`${baseUrl}/api/state`, { headers: { Authorization: `Bearer ${tele2Token}` } })
      ).json();
      assert.ok(tele2State.leads.some((l) => l.id === lReposo.id && l.callOutcome === 'not_scheduled'));

      // 3. AI Manager moves lSched -> scheduled directly with date/slot/time
      const toSched = await fetch(`${baseUrl}/api/leads/${lSched.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(aiToken),
        body: JSON.stringify({
          callOutcome: 'scheduled',
          appointmentDate: tomorrowYmd,
          appointmentSlot: 'manana',
          appointmentTime: '10:30',
        }),
      });
      assert.strictEqual(toSched.status, 200);
      const schedJson = await toSched.json();
      assert.strictEqual(schedJson.lead.callOutcome, 'scheduled');
      assert.strictEqual(schedJson.lead.category, 'cita');
      assert.strictEqual(schedJson.lead.appointmentDate, tomorrowYmd);
      assert.strictEqual(schedJson.lead.appointmentSlot, 'manana');
      assert.strictEqual(schedJson.lead.appointmentTime, '10:30');
      assert.strictEqual(schedJson.lead.notInterestedReason, null);

      // Visible again to Vendedor and Vendedor can mark Demo
      const vend1State = await (
        await fetch(`${baseUrl}/api/state`, { headers: { Authorization: `Bearer ${vend1Token}` } })
      ).json();
      assert.ok(vend1State.leads.some((l) => l.id === lSched.id && l.callOutcome === 'scheduled'));

      const vendDemo = await fetch(`${baseUrl}/api/leads/${lSched.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(vend1Token),
        body: JSON.stringify({ hasDemo: true }),
      });
      assert.strictEqual(vendDemo.status, 200);
    });

    test('Elevated roles can set not_interested directly; deletion enforces password for admin/lider and zero password for ai_manager', async () => {
      const distDelLead = await createLeadForVendedor(vend1Token, 'Eliminar Dist NI', 'VEND-ALPHA');
      const liderDelLead = await createLeadForVendedor(vend2Token, 'Eliminar Lider NI', 'VEND-BETA');
      const aiDelLead = await createLeadForVendedor(vend1Token, 'Eliminar AI NI', 'VEND-ALPHA');

      // Direct admin / lider / ai_manager marking as not_interested
      const dMark = await fetch(`${baseUrl}/api/leads/${distDelLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(dist1Token),
        body: JSON.stringify({
          callOutcome: 'not_interested',
          notInterestedReason: 'Descartado por distribuidor',
        }),
      });
      assert.strictEqual(dMark.status, 200);
      assert.strictEqual((await dMark.json()).lead.notInterestedReason, 'Descartado por distribuidor');

      const lMark = await fetch(`${baseUrl}/api/leads/${liderDelLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(lider1Token),
        body: JSON.stringify({ callOutcome: 'not_interested' }),
      });
      assert.strictEqual(lMark.status, 200);
      assert.ok((await lMark.json()).lead.notInterestedReason);

      const aMark = await fetch(`${baseUrl}/api/leads/${aiDelLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(aiToken),
        body: JSON.stringify({
          callOutcome: 'not_interested',
          notInterestedReason: 'Descartado por AI Manager',
        }),
      });
      assert.strictEqual(aMark.status, 200);

      // Distribuidor DELETE without password -> 403 ADMIN_PASSWORD_REQUIRED; with own password -> 200
      const distNoPwd = await fetch(`${baseUrl}/api/leads/${distDelLead.id}`, {
        method: 'DELETE',
        headers: authJsonHeaders(dist1Token),
        body: JSON.stringify({}),
      });
      assert.strictEqual(distNoPwd.status, 403);
      assert.strictEqual((await distNoPwd.json()).code, 'ADMIN_PASSWORD_REQUIRED');

      const distWithPwd = await fetch(`${baseUrl}/api/leads/${distDelLead.id}`, {
        method: 'DELETE',
        headers: authJsonHeaders(dist1Token),
        body: JSON.stringify({ adminPassword: DIST1_PASS }),
      });
      assert.strictEqual(distWithPwd.status, 200);
      assert.ok(!(await distWithPwd.json()).state.leads.some((l) => l.id === distDelLead.id));

      // Propietario DELETE without password -> 403; with own password -> 200
      const liderNoPwd = await fetch(`${baseUrl}/api/leads/${liderDelLead.id}`, {
        method: 'DELETE',
        headers: authJsonHeaders(lider1Token),
        body: JSON.stringify({}),
      });
      assert.strictEqual(liderNoPwd.status, 403);

      const liderWithPwd = await fetch(`${baseUrl}/api/leads/${liderDelLead.id}`, {
        method: 'DELETE',
        headers: authJsonHeaders(lider1Token),
        body: JSON.stringify({ adminPassword: LIDER1_PASS }),
      });
      assert.strictEqual(liderWithPwd.status, 200);
      assert.ok(!(await liderWithPwd.json()).state.leads.some((l) => l.id === liderDelLead.id));

      // AI Manager DELETE with ZERO password -> 200 OK
      const aiZeroPwd = await fetch(`${baseUrl}/api/leads/${aiDelLead.id}`, {
        method: 'DELETE',
        headers: authJsonHeaders(aiToken),
        body: JSON.stringify({}),
      });
      assert.strictEqual(aiZeroPwd.status, 200);
      assert.ok(!(await aiZeroPwd.json()).state.leads.some((l) => l.id === aiDelLead.id));
    });
  });
});
