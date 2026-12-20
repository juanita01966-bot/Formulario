import test, { describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const TEST_STORE_FILE = path.join(
  os.tmpdir(),
  `royal-cal-vol-ni-store-${process.pid}-${Date.now()}.json`
);
const TEST_AUTH_FILE = path.join(
  os.tmpdir(),
  `royal-cal-vol-ni-auth-${process.pid}-${Date.now()}.json`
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
      updatedAt: '2026-12-20T00:00:00.000Z',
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
          updatedAt: '2026-12-20T00:00:00.000Z',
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
          updatedAt: '2026-12-20T00:00:00.000Z',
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
          updatedAt: '2026-12-20T00:00:00.000Z',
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
          updatedAt: '2026-12-20T00:00:00.000Z',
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
          updatedAt: '2026-12-20T00:00:00.000Z',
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
  getBogotaTodayYmd,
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

let phoneSeq = 5000;
function nextPhone(prefix = '315') {
  phoneSeq += 1;
  return `${prefix}789${String(phoneSeq).padStart(4, '0')}`;
}

describe('Vendedor & Elevated «No Interesado» Workflow, Irreversible Vendedor Lock & Isolation Suite', () => {
  let server;
  let baseUrl;
  let aiToken;
  let dist1Token;
  let lider1Token;
  let tele1Token;
  let vend1Token;
  let vend2Token;
  let todayYmd;
  let yesterdayYmd;
  let tomorrowYmd;

  before(async () => {
    resetFraudTrackers();
    todayYmd = getBogotaTodayYmd();
    yesterdayYmd = shiftYmd(todayYmd, -1);
    tomorrowYmd = shiftYmd(todayYmd, 1);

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
    vend1Token = (await loginDirect(baseUrl, 'VendAlpha', VEND_DIST1_PASS)).sessionToken;
    vend2Token = (await loginDirect(baseUrl, 'VendBeta', VEND_LIDER1_PASS)).sessionToken;
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    try {
      if (fs.existsSync(TEST_STORE_FILE)) fs.unlinkSync(TEST_STORE_FILE);
    } catch {
      // ignore
    }
    try {
      if (fs.existsSync(TEST_AUTH_FILE)) fs.unlinkSync(TEST_AUTH_FILE);
    } catch {
      // ignore
    }
  });

  async function createLeadForVendedor(vendToken, name, referralCode) {
    const res = await fetch(`${baseUrl}/api/leads`, {
      method: 'POST',
      headers: authJsonHeaders(vendToken),
      body: JSON.stringify({
        name,
        phone: nextPhone(),
        address: 'Calle 45 #12-34',
        acceptedTerms: true,
        referralCode,
      }),
    });
    assert.strictEqual(res.status, 201);
    const data = await res.json();
    return data.lead;
  }

  async function scheduleLead(leaderToken, leadId, appointmentDate, appointmentSlot = 'tarde', appointmentTime = '15:00') {
    const res = await fetch(`${baseUrl}/api/leads/${leadId}`, {
      method: 'PATCH',
      headers: authJsonHeaders(leaderToken),
      body: JSON.stringify({
        callOutcome: 'scheduled',
        appointmentDate,
        appointmentSlot,
        appointmentTime,
        priorityLevel: 1,
      }),
    });
    assert.strictEqual(res.status, 200);
    return (await res.json()).lead;
  }

  describe('1. Vendedor «No Interesado» Flow, Reason Validation & Visibility/Isolation', () => {
    test('Vendedor missing or short notInterestedReason returns 400 NOT_INTERESTED_REASON_REQUIRED', async () => {
      const lead = await createLeadForVendedor(vend1Token, 'Cliente Razon Corta', 'VEND-ALPHA');
      await scheduleLead(dist1Token, lead.id, tomorrowYmd);

      for (const payload of [
        { callOutcome: 'not_interested' },
        { callOutcome: 'not_interested', notInterestedReason: '' },
        { callOutcome: 'not_interested', notInterestedReason: '  no ' },
        { callOutcome: 'not_interested', notInterestedReason: null },
      ]) {
        const res = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
          method: 'PATCH',
          headers: authJsonHeaders(vend1Token),
          body: JSON.stringify(payload),
        });
        assert.strictEqual(res.status, 400, `Expected 400 for payload ${JSON.stringify(payload)}`);
        const body = await res.json();
        assert.strictEqual(body.code, 'NOT_INTERESTED_REASON_REQUIRED');
      }
    });

    test('Vendedor marks assigned scheduled lead (including expired past cita & unlocked Demo) as not_interested -> 200, disappears from Vendedor state, visible ONLY to owning Distribuidor/Propietario/AI Manager', async () => {
      const alphaFuture = await createLeadForVendedor(vend1Token, 'Vendedor Descarta Futura', 'VEND-ALPHA');
      await scheduleLead(dist1Token, alphaFuture.id, tomorrowYmd, 'tarde', '16:30');

      // Mark Demo (unlocked) first to verify Demo/appointment fields are wiped cleanly
      const demoRes = await fetch(`${baseUrl}/api/leads/${alphaFuture.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(vend1Token),
        body: JSON.stringify({ hasDemo: true }),
      });
      assert.strictEqual(demoRes.status, 200);

      // Also test an EXPIRED appointment (yesterday) — must succeed even though appointment is expired!
      const alphaExpired = await createLeadForVendedor(vend1Token, 'Vendedor Descarta Caducada', 'VEND-ALPHA');
      await scheduleLead(dist1Token, alphaExpired.id, yesterdayYmd, 'manana', '09:00');

      // And a Beta vendedor lead to test Propietario visibility + cross-leader isolation
      const betaLead = await createLeadForVendedor(vend2Token, 'Vendedor Beta Descarta', 'VEND-BETA');
      await scheduleLead(lider1Token, betaLead.id, tomorrowYmd, 'noche', '19:00');

      const niAlphaRes = await fetch(`${baseUrl}/api/leads/${alphaFuture.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(vend1Token),
        body: JSON.stringify({
          callOutcome: 'not_interested',
          notInterestedReason: 'Cliente indicó que ya tiene equipo similar y no desea visita.',
        }),
      });
      assert.strictEqual(niAlphaRes.status, 200);
      const niAlphaData = await niAlphaRes.json();
      assert.strictEqual(niAlphaData.lead.callOutcome, 'not_interested');
      assert.strictEqual(niAlphaData.lead.called, true);
      assert.ok(niAlphaData.lead.calledAt);
      assert.strictEqual(niAlphaData.lead.calledBy, 'Carlos Vend Alpha');
      assert.strictEqual(niAlphaData.lead.scheduledAt, null);
      assert.strictEqual(niAlphaData.lead.appointmentDate, null);
      assert.strictEqual(niAlphaData.lead.appointmentSlot, null);
      assert.strictEqual(niAlphaData.lead.appointmentTime, null);
      assert.strictEqual(niAlphaData.lead.hasDemo, false);
      assert.strictEqual(niAlphaData.lead.hasOrder, false);
      assert.strictEqual(niAlphaData.lead.category, 'none');
      assert.strictEqual(niAlphaData.lead.sellerLocked, false);
      assert.strictEqual(
        niAlphaData.lead.notInterestedReason,
        'Cliente indicó que ya tiene equipo similar y no desea visita.'
      );
      assert.ok(niAlphaData.lead.notInterestedAt);
      assert.strictEqual(niAlphaData.lead.notInterestedBy, 'Carlos Vend Alpha (Vendedor)');
      // Returned state for Vendedor must already exclude it
      assert.ok(!niAlphaData.state.leads.some((l) => l.id === alphaFuture.id));

      // Expired cita can also be marked not_interested by Vendedor (runs BEFORE expired guard)
      const niExpiredRes = await fetch(`${baseUrl}/api/leads/${alphaExpired.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(vend1Token),
        body: JSON.stringify({
          callOutcome: 'not_interested',
          notInterestedReason: 'Cita vencida y cliente pidió no ser contactado',
        }),
      });
      assert.strictEqual(niExpiredRes.status, 200);
      const niExpiredData = await niExpiredRes.json();
      assert.strictEqual(niExpiredData.lead.callOutcome, 'not_interested');
      assert.strictEqual(niExpiredData.lead.appointmentDate, null);
      assert.strictEqual(niExpiredData.lead.notInterestedBy, 'Carlos Vend Alpha (Vendedor)');

      // Beta vendedor marks betaLead as not_interested
      const niBetaRes = await fetch(`${baseUrl}/api/leads/${betaLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(vend2Token),
        body: JSON.stringify({
          callOutcome: 'not_interested',
          notInterestedReason: 'No le interesa la demostración en este momento',
        }),
      });
      assert.strictEqual(niBetaRes.status, 200);
      assert.strictEqual((await niBetaRes.json()).lead.notInterestedBy, 'Diana Vend Beta (Vendedor)');

      // Vendedor GET /api/state excludes not_interested leads
      const vend1State = await (
        await fetch(`${baseUrl}/api/state`, { headers: { Authorization: `Bearer ${vend1Token}` } })
      ).json();
      assert.ok(!vend1State.leads.some((l) => l.id === alphaFuture.id));
      assert.ok(!vend1State.leads.some((l) => l.id === alphaExpired.id));

      // Telemarketing GET /api/state also excludes not_interested leads
      const tele1State = await (
        await fetch(`${baseUrl}/api/state`, { headers: { Authorization: `Bearer ${tele1Token}` } })
      ).json();
      assert.ok(!tele1State.leads.some((l) => l.id === alphaFuture.id));
      assert.ok(!tele1State.leads.some((l) => l.id === alphaExpired.id));

      // Owning Distribuidor Alpha sees Alpha's not_interested leads, NOT Beta's
      const dist1State = await (
        await fetch(`${baseUrl}/api/state`, { headers: { Authorization: `Bearer ${dist1Token}` } })
      ).json();
      assert.ok(dist1State.leads.some((l) => l.id === alphaFuture.id && l.callOutcome === 'not_interested'));
      assert.ok(dist1State.leads.some((l) => l.id === alphaExpired.id && l.callOutcome === 'not_interested'));
      assert.ok(!dist1State.leads.some((l) => l.id === betaLead.id));

      // Owning Propietario Beta sees Beta's not_interested lead, NOT Alpha's
      const lider1State = await (
        await fetch(`${baseUrl}/api/state`, { headers: { Authorization: `Bearer ${lider1Token}` } })
      ).json();
      assert.ok(lider1State.leads.some((l) => l.id === betaLead.id && l.callOutcome === 'not_interested'));
      assert.ok(!lider1State.leads.some((l) => l.id === alphaFuture.id));
      assert.ok(!lider1State.leads.some((l) => l.id === alphaExpired.id));

      // AI Manager sees ALL not_interested leads across orgs
      const aiState = await (
        await fetch(`${baseUrl}/api/state`, { headers: { Authorization: `Bearer ${aiToken}` } })
      ).json();
      assert.ok(aiState.leads.some((l) => l.id === alphaFuture.id && l.callOutcome === 'not_interested'));
      assert.ok(aiState.leads.some((l) => l.id === alphaExpired.id && l.callOutcome === 'not_interested'));
      assert.ok(aiState.leads.some((l) => l.id === betaLead.id && l.callOutcome === 'not_interested'));

      // Activity log captured Vendedor -> No Interesado transition
      const actRes = await fetch(`${baseUrl}/api/activity`, {
        headers: { Authorization: `Bearer ${dist1Token}` },
      });
      assert.strictEqual(actRes.status, 200);
      const actData = await actRes.json();
      const vendNiLog = (actData.logs || []).find(
        (log) => log.targetId === alphaFuture.id && log.toState === 'No Interesado'
      );
      assert.ok(vendNiLog, 'Expected activity log entry with toState="No Interesado"');
      assert.strictEqual(vendNiLog.fromState, 'Agendada');
      assert.strictEqual(vendNiLog.actorRole, 'vendedor');
    });
  });

  describe('2. Irreversible Vendedor Lock, Forbidden callOutcomes & Locked Order Protection', () => {
    test('Vendedor cannot revert/edit a not_interested lead OR send other callOutcomes like pending/scheduled/not_scheduled -> 403', async () => {
      const lead = await createLeadForVendedor(vend1Token, 'Cliente Bloqueado NI', 'VEND-ALPHA');
      await scheduleLead(dist1Token, lead.id, tomorrowYmd);

      // Before marking not_interested: attempting to send non-not_interested callOutcomes or standalone notInterestedReason -> 403
      for (const badPayload of [
        { callOutcome: 'pending' },
        { callOutcome: 'scheduled' },
        { callOutcome: 'not_scheduled' },
        { notInterestedReason: 'Intento sin callOutcome' },
        { callOutcome: 'not_interested', notInterestedReason: 'Motivo valido', notes: 'campo extra prohibido' },
      ]) {
        const res = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
          method: 'PATCH',
          headers: authJsonHeaders(vend1Token),
          body: JSON.stringify(badPayload),
        });
        assert.strictEqual(res.status, 403, `Expected 403 for payload ${JSON.stringify(badPayload)}`);
      }

      // Now Vendedor marks it not_interested -> 200
      const markRes = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(vend1Token),
        body: JSON.stringify({
          callOutcome: 'not_interested',
          notInterestedReason: 'No desea continuar con el proceso',
        }),
      });
      assert.strictEqual(markRes.status, 200);

      // Irreversible for Vendedor: ANY further PATCH attempt returns 403!
      for (const retryPayload of [
        { callOutcome: 'pending' },
        { callOutcome: 'scheduled' },
        { callOutcome: 'not_scheduled' },
        { callOutcome: 'not_interested', notInterestedReason: 'Intentando cambiar motivo' },
        { hasDemo: true },
        { hasOrder: true, orderAmount: 3000 },
        { notes: 'Intentando editar notas' },
      ]) {
        const res = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
          method: 'PATCH',
          headers: authJsonHeaders(vend1Token),
          body: JSON.stringify(retryPayload),
        });
        assert.strictEqual(
          res.status,
          403,
          `Expected 403 on already not_interested lead for payload ${JSON.stringify(retryPayload)}`
        );
      }
    });

    test('Vendedor attempting to mark a lead with locked closed Orden (sellerLocked && hasOrder) as not_interested -> 403', async () => {
      const orderLead = await createLeadForVendedor(vend1Token, 'Cliente Con Orden Cerrada', 'VEND-ALPHA');
      await scheduleLead(dist1Token, orderLead.id, tomorrowYmd);

      // Vendedor closes an Orden -> sets sellerLocked: true & hasOrder: true
      const closeRes = await fetch(`${baseUrl}/api/leads/${orderLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(vend1Token),
        body: JSON.stringify({ hasOrder: true, orderAmount: 3200 }),
      });
      assert.strictEqual(closeRes.status, 200);
      const closedLead = (await closeRes.json()).lead;
      assert.strictEqual(closedLead.hasOrder, true);
      assert.strictEqual(closedLead.sellerLocked, true);

      // Vendedor tries to mark this locked Orden lead as not_interested -> 403!
      const discardRes = await fetch(`${baseUrl}/api/leads/${orderLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(vend1Token),
        body: JSON.stringify({
          callOutcome: 'not_interested',
          notInterestedReason: 'Intentando descartar orden bloqueada',
        }),
      });
      assert.strictEqual(discardRes.status, 403);
      const discardBody = await discardRes.json();
      assert.match(discardBody.error, /Orden registrada y bloqueada/i);

      // Verify lead remains intact in Vendedor state
      const vendState = await (
        await fetch(`${baseUrl}/api/state`, { headers: { Authorization: `Bearer ${vend1Token}` } })
      ).json();
      const stillThere = vendState.leads.find((l) => l.id === orderLead.id);
      assert.ok(stillThere);
      assert.strictEqual(stillThere.hasOrder, true);
      assert.strictEqual(stillThere.callOutcome, 'scheduled');
    });

    test('Vendedor cannot mark another vendedor lead as not_interested -> 403', async () => {
      const betaLead = await createLeadForVendedor(vend2Token, 'Prospecto Ajeno Beta', 'VEND-BETA');
      await scheduleLead(lider1Token, betaLead.id, tomorrowYmd);

      const crossRes = await fetch(`${baseUrl}/api/leads/${betaLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(vend1Token),
        body: JSON.stringify({
          callOutcome: 'not_interested',
          notInterestedReason: 'Intento de otro vendedor',
        }),
      });
      assert.strictEqual(crossRes.status, 403);
    });
  });

  describe('3. Elevated Roles (Distribuidor, Propietario, AI Manager) Mark, Validate, Recover & Delete', () => {
    test('Admin, Lider & AI Manager validate explicit short reason -> 400, default when omitted -> 200, clear appointment/demo fields & log activity', async () => {
      const distLead = await createLeadForVendedor(vend1Token, 'Admin Marca NI', 'VEND-ALPHA');
      const liderLead = await createLeadForVendedor(vend2Token, 'Lider Marca NI', 'VEND-BETA');
      const aiLead = await createLeadForVendedor(vend1Token, 'AI Marca NI', 'VEND-ALPHA');

      await scheduleLead(dist1Token, distLead.id, tomorrowYmd, 'manana', '10:30');
      await scheduleLead(lider1Token, liderLead.id, tomorrowYmd, 'tarde', '14:00');
      await scheduleLead(aiToken, aiLead.id, tomorrowYmd, 'noche', '18:45');

      // Short/empty reason when explicitly supplied -> 400 NOT_INTERESTED_REASON_REQUIRED
      for (const [token, leadId] of [
        [dist1Token, distLead.id],
        [lider1Token, liderLead.id],
        [aiToken, aiLead.id],
      ]) {
        const badRes = await fetch(`${baseUrl}/api/leads/${leadId}`, {
          method: 'PATCH',
          headers: authJsonHeaders(token),
          body: JSON.stringify({ callOutcome: 'not_interested', notInterestedReason: '  no ' }),
        });
        assert.strictEqual(badRes.status, 400);
        assert.strictEqual((await badRes.json()).code, 'NOT_INTERESTED_REASON_REQUIRED');
      }

      // Distribuidor marks with explicit valid reason -> 200
      const distOk = await fetch(`${baseUrl}/api/leads/${distLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(dist1Token),
        body: JSON.stringify({
          callOutcome: 'not_interested',
          notInterestedReason: 'Distribuidor confirmó que no desea seguimiento',
        }),
      });
      assert.strictEqual(distOk.status, 200);
      const distOkLead = (await distOk.json()).lead;
      assert.strictEqual(distOkLead.callOutcome, 'not_interested');
      assert.strictEqual(distOkLead.appointmentDate, null);
      assert.strictEqual(distOkLead.appointmentSlot, null);
      assert.strictEqual(distOkLead.appointmentTime, null);
      assert.strictEqual(distOkLead.scheduledAt, null);
      assert.strictEqual(distOkLead.hasDemo, false);
      assert.strictEqual(distOkLead.hasOrder, false);
      assert.strictEqual(distOkLead.category, 'none');
      assert.strictEqual(distOkLead.sellerLocked, false);
      assert.strictEqual(distOkLead.notInterestedReason, 'Distribuidor confirmó que no desea seguimiento');
      assert.ok(distOkLead.notInterestedAt);
      assert.strictEqual(distOkLead.notInterestedBy, 'Distribuidor Alpha');

      // Propietario omits notInterestedReason -> 200 with sensible default 'Marcado como no interesado'
      const liderOk = await fetch(`${baseUrl}/api/leads/${liderLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(lider1Token),
        body: JSON.stringify({ callOutcome: 'not_interested' }),
      });
      assert.strictEqual(liderOk.status, 200);
      const liderOkLead = (await liderOk.json()).lead;
      assert.strictEqual(liderOkLead.callOutcome, 'not_interested');
      assert.strictEqual(liderOkLead.notInterestedReason, 'Marcado como no interesado');
      assert.strictEqual(liderOkLead.appointmentDate, null);
      assert.strictEqual(liderOkLead.notInterestedBy, 'Propietario Beta');

      // AI Manager marks with explicit reason -> 200
      const aiOk = await fetch(`${baseUrl}/api/leads/${aiLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(aiToken),
        body: JSON.stringify({
          callOutcome: 'not_interested',
          notInterestedReason: 'Depurado por AI Manager',
        }),
      });
      assert.strictEqual(aiOk.status, 200);
      const aiOkLead = (await aiOk.json()).lead;
      assert.strictEqual(aiOkLead.callOutcome, 'not_interested');
      assert.strictEqual(aiOkLead.appointmentDate, null);
      assert.strictEqual(aiOkLead.notInterestedReason, 'Depurado por AI Manager');

      // Verify elevated activity log recorded toState = 'No Interesado' even from 'scheduled' (cita)
      const actRes = await fetch(`${baseUrl}/api/activity`, {
        headers: { Authorization: `Bearer ${dist1Token}` },
      });
      const actLogs = (await actRes.json()).logs || [];
      const distLog = actLogs.find((l) => l.targetId === distLead.id && l.toState === 'No Interesado');
      assert.ok(distLog, 'Expected elevated activity log with toState="No Interesado"');
      assert.strictEqual(distLog.fromState, 'Agendada');
    });

    test('Owning Distribuidor, Propietario & AI Manager can recover and delete leads marked not_interested by Vendedor (with strict cross-leader isolation)', async () => {
      const leadRecoverDist = await createLeadForVendedor(vend1Token, 'Recuperar Dist', 'VEND-ALPHA');
      const leadDeleteDist = await createLeadForVendedor(vend1Token, 'Borrar Dist', 'VEND-ALPHA');
      const leadRecoverLider = await createLeadForVendedor(vend2Token, 'Recuperar Lider', 'VEND-BETA');
      const leadDeleteLider = await createLeadForVendedor(vend2Token, 'Borrar Lider', 'VEND-BETA');
      const leadRecoverAi = await createLeadForVendedor(vend1Token, 'Recuperar AI', 'VEND-ALPHA');
      const leadDeleteAi = await createLeadForVendedor(vend2Token, 'Borrar AI', 'VEND-BETA');

      // Vendedores mark all 6 as not_interested
      for (const [token, lead] of [
        [vend1Token, leadRecoverDist],
        [vend1Token, leadDeleteDist],
        [vend2Token, leadRecoverLider],
        [vend2Token, leadDeleteLider],
        [vend1Token, leadRecoverAi],
        [vend2Token, leadDeleteAi],
      ]) {
        const res = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
          method: 'PATCH',
          headers: authJsonHeaders(token),
          body: JSON.stringify({
            callOutcome: 'not_interested',
            notInterestedReason: 'Cliente rechazó la invitación',
          }),
        });
        assert.strictEqual(res.status, 200);
      }

      // Cross-leader isolation: Distribuidor Alpha CANNOT recover or delete Lider Beta's lead
      const crossPatch = await fetch(`${baseUrl}/api/leads/${leadRecoverLider.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(dist1Token),
        body: JSON.stringify({ callOutcome: 'pending' }),
      });
      assert.strictEqual(crossPatch.status, 403);

      const crossDel = await fetch(`${baseUrl}/api/leads/${leadDeleteLider.id}`, {
        method: 'DELETE',
        headers: authJsonHeaders(dist1Token),
        body: JSON.stringify({ adminPassword: DIST1_PASS }),
      });
      assert.strictEqual(crossDel.status, 403);

      // 1) Distribuidor recovers leadRecoverDist -> scheduled (reappears for VendAlpha!)
      const distRecover = await fetch(`${baseUrl}/api/leads/${leadRecoverDist.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(dist1Token),
        body: JSON.stringify({
          callOutcome: 'scheduled',
          appointmentDate: tomorrowYmd,
          appointmentSlot: 'tarde',
          appointmentTime: '15:30',
        }),
      });
      assert.strictEqual(distRecover.status, 200);
      const recoveredDistLead = (await distRecover.json()).lead;
      assert.strictEqual(recoveredDistLead.callOutcome, 'scheduled');
      assert.strictEqual(recoveredDistLead.notInterestedReason, null);
      assert.strictEqual(recoveredDistLead.notInterestedAt, null);
      assert.strictEqual(recoveredDistLead.notInterestedBy, null);

      // VendAlpha sees recovered lead again and can mark Demo
      const vend1StateAfter = await (
        await fetch(`${baseUrl}/api/state`, { headers: { Authorization: `Bearer ${vend1Token}` } })
      ).json();
      assert.ok(vend1StateAfter.leads.some((l) => l.id === leadRecoverDist.id));
      const vendDemoAgain = await fetch(`${baseUrl}/api/leads/${leadRecoverDist.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(vend1Token),
        body: JSON.stringify({ hasDemo: true }),
      });
      assert.strictEqual(vendDemoAgain.status, 200);

      // 2) Propietario recovers leadRecoverLider -> not_scheduled (En Reposo)
      const liderRecover = await fetch(`${baseUrl}/api/leads/${leadRecoverLider.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(lider1Token),
        body: JSON.stringify({
          callOutcome: 'not_scheduled',
          reposoReason: 'Reevaluar el próximo mes',
        }),
      });
      assert.strictEqual(liderRecover.status, 200);
      const recoveredLiderLead = (await liderRecover.json()).lead;
      assert.strictEqual(recoveredLiderLead.callOutcome, 'not_scheduled');
      assert.strictEqual(recoveredLiderLead.notInterestedReason, null);

      // 3) AI Manager recovers leadRecoverAi -> pending (Sin agendar)
      const aiRecover = await fetch(`${baseUrl}/api/leads/${leadRecoverAi.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(aiToken),
        body: JSON.stringify({ callOutcome: 'pending' }),
      });
      assert.strictEqual(aiRecover.status, 200);
      const recoveredAiLead = (await aiRecover.json()).lead;
      assert.strictEqual(recoveredAiLead.callOutcome, 'pending');
      assert.strictEqual(recoveredAiLead.notInterestedReason, null);

      // 4) Deletions: Distribuidor & Propietario require own password; AI Manager deletes with zero password
      const distDelFail = await fetch(`${baseUrl}/api/leads/${leadDeleteDist.id}`, {
        method: 'DELETE',
        headers: authJsonHeaders(dist1Token),
        body: JSON.stringify({}),
      });
      assert.strictEqual(distDelFail.status, 403);

      const distDelOk = await fetch(`${baseUrl}/api/leads/${leadDeleteDist.id}`, {
        method: 'DELETE',
        headers: authJsonHeaders(dist1Token),
        body: JSON.stringify({ adminPassword: DIST1_PASS }),
      });
      assert.strictEqual(distDelOk.status, 200);
      assert.ok(!(await distDelOk.json()).state.leads.some((l) => l.id === leadDeleteDist.id));

      const liderDelOk = await fetch(`${baseUrl}/api/leads/${leadDeleteLider.id}`, {
        method: 'DELETE',
        headers: authJsonHeaders(lider1Token),
        body: JSON.stringify({ adminPassword: LIDER1_PASS }),
      });
      assert.strictEqual(liderDelOk.status, 200);
      assert.ok(!(await liderDelOk.json()).state.leads.some((l) => l.id === leadDeleteLider.id));

      const aiDelOk = await fetch(`${baseUrl}/api/leads/${leadDeleteAi.id}`, {
        method: 'DELETE',
        headers: authJsonHeaders(aiToken),
        body: JSON.stringify({}),
      });
      assert.strictEqual(aiDelOk.status, 200);
      assert.ok(!(await aiDelOk.json()).state.leads.some((l) => l.id === leadDeleteAi.id));
    });
  });
});
