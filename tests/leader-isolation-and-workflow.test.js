import test, { describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..');

const TEST_STORE_FILE = path.join(
  os.tmpdir(),
  `royal-leader-iso-store-${process.pid}-${Date.now()}.json`
);
const TEST_AUTH_FILE = path.join(
  os.tmpdir(),
  `royal-leader-iso-auth-${process.pid}-${Date.now()}.json`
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

const {
  default: app,
  resetFraudTrackers,
  resolveDefaultLegacyLeaderId,
  getEffectiveAccountLeaderId,
  getEffectiveReferrerLeaderId,
  getEffectiveLeadLeaderId,
  normalizeEventRecord,
} = await import('../server/index.js');

async function loginAiManager(baseUrl) {
  const step1 = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: AI_MGR_USER, password: AI_MGR_PASS }),
  });
  assert.strictEqual(step1.status, 200, 'Expected 200 on AI Manager step 1 login');
  const d1 = await step1.json();
  assert.strictEqual(d1.requiresSecurityQuestion, true);
  const answer = AI_SECURITY_ANSWERS[d1.securityChallenge?.questionId];
  assert.ok(answer, `Missing answer for ${d1.securityChallenge?.questionId}`);
  const step2 = await fetch(`${baseUrl}/api/auth/verify-security-question`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ preAuthToken: d1.preAuthToken, answer }),
  });
  assert.strictEqual(step2.status, 200, 'Expected 200 on AI Manager step 2 login');
  return step2.json();
}

async function loginLeader2FA(baseUrl, username, password, pin) {
  const step1 = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  assert.strictEqual(step1.status, 200, `Expected 200 on step 1 login for ${username}`);
  const d1 = await step1.json();
  assert.strictEqual(d1.requiresPin, true);

  const step2 = await fetch(`${baseUrl}/api/auth/verify-pin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ preAuthToken: d1.preAuthToken, pin }),
  });
  assert.strictEqual(step2.status, 200, `Expected 200 on step 2 PIN verify for ${username}`);
  return step2.json();
}

async function loginDirect1FA(baseUrl, username, password) {
  const res = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  assert.strictEqual(res.status, 200, `Expected 200 on 1FA login for ${username}`);
  return res.json();
}

function authJsonHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
}

describe('Multi-Leader Isolation, Events RBAC, Manual Prospects, Telemarketing & Vendedor Workflow Suite', () => {
  let server;
  let baseUrl;

  let aiToken;
  let ciprianId;
  let ciprianToken;
  let kevinId;
  let kevinToken;

  let vendCiprian;
  let vendCiprianToken;
  let vendKevin;
  let vendKevinToken;

  let teleCiprian;
  let teleCiprianToken;
  let teleKevin;
  let teleKevinToken;
  let teleGlobal;
  let teleGlobalToken;

  let embCiprian;
  let embKevin;
  let qrCiprianId;
  let qrKevinId;

  let eventCiprian;
  let eventKevin;

  before(async () => {
    resetFraudTrackers();
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });

    // 1. Login AI Manager & AdminCiprian
    const aiLogin = await loginAiManager(baseUrl);
    aiToken = aiLogin.sessionToken;

    const cipLogin = await loginLeader2FA(baseUrl, CIPRIAN_USER, CIPRIAN_PASS, CIPRIAN_PIN);
    ciprianId = cipLogin.userId;
    ciprianToken = cipLogin.sessionToken;

    // 2. Create second Líder: KevinyKaren via AI Manager (zero password)
    const createKevin = await fetch(`${baseUrl}/api/accounts`, {
      method: 'POST',
      headers: authJsonHeaders(aiToken),
      body: JSON.stringify({
        username: KEVIN_USER,
        displayName: 'Kevin y Karen',
        role: 'admin',
        tag: 'KEVIN-KAREN',
        password: KEVIN_PASS,
        confirmPassword: KEVIN_PASS,
        pin: KEVIN_PIN,
      }),
    });
    assert.strictEqual(createKevin.status, 201);
    kevinId = (await createKevin.json()).account.id;

    const kevLogin = await loginLeader2FA(baseUrl, KEVIN_USER, KEVIN_PASS, KEVIN_PIN);
    kevinToken = kevLogin.sessionToken;
    assert.strictEqual(kevLogin.userId, kevinId);

    // 3. Create Vendedor under AdminCiprian (created by AdminCiprian -> auto-linked to AdminCiprian)
    const createVendCip = await fetch(`${baseUrl}/api/accounts`, {
      method: 'POST',
      headers: authJsonHeaders(ciprianToken),
      body: JSON.stringify({
        adminPassword: CIPRIAN_PASS,
        username: 'vend_ciprian_01',
        displayName: 'Vendedor Ciprian 1',
        role: 'vendedor',
        tag: 'VCIP-01',
        password: 'VendCipPass2026!',
        confirmPassword: 'VendCipPass2026!',
      }),
    });
    assert.strictEqual(createVendCip.status, 201);
    vendCiprian = (await createVendCip.json()).account;
    assert.strictEqual(vendCiprian.leaderAccountId, ciprianId);
    vendCiprianToken = (await loginDirect1FA(baseUrl, 'vend_ciprian_01', 'VendCipPass2026!')).sessionToken;

    // 4. Create Vendedor under KevinyKaren (created by KevinyKaren -> auto-linked to KevinyKaren)
    const createVendKev = await fetch(`${baseUrl}/api/accounts`, {
      method: 'POST',
      headers: authJsonHeaders(kevinToken),
      body: JSON.stringify({
        adminPassword: KEVIN_PASS,
        username: 'vend_kevin_01',
        displayName: 'Vendedor Kevin 1',
        role: 'vendedor',
        tag: 'VKEV-01',
        password: 'VendKevPass2026!',
        confirmPassword: 'VendKevPass2026!',
      }),
    });
    assert.strictEqual(createVendKev.status, 201);
    vendKevin = (await createVendKev.json()).account;
    assert.strictEqual(vendKevin.leaderAccountId, kevinId);
    vendKevinToken = (await loginDirect1FA(baseUrl, 'vend_kevin_01', 'VendKevPass2026!')).sessionToken;

    // 5. Create Telemarketing scoped to AdminCiprian, scoped to KevinyKaren, and Global (AI Manager)
    const createTeleCip = await fetch(`${baseUrl}/api/accounts`, {
      method: 'POST',
      headers: authJsonHeaders(ciprianToken),
      body: JSON.stringify({
        adminPassword: CIPRIAN_PASS,
        username: 'tmk_ciprian',
        displayName: 'TMK Ciprian',
        role: 'telemarketing',
        tag: 'TMK-CIP',
        password: 'TmkCipPass2026!',
        confirmPassword: 'TmkCipPass2026!',
      }),
    });
    assert.strictEqual(createTeleCip.status, 201);
    teleCiprian = (await createTeleCip.json()).account;
    assert.strictEqual(teleCiprian.leaderAccountId, ciprianId);
    teleCiprianToken = (await loginDirect1FA(baseUrl, 'tmk_ciprian', 'TmkCipPass2026!')).sessionToken;

    const createTeleKev = await fetch(`${baseUrl}/api/accounts`, {
      method: 'POST',
      headers: authJsonHeaders(kevinToken),
      body: JSON.stringify({
        adminPassword: KEVIN_PASS,
        username: 'tmk_kevin',
        displayName: 'TMK Kevin',
        role: 'telemarketing',
        tag: 'TMK-KEV',
        password: 'TmkKevPass2026!',
        confirmPassword: 'TmkKevPass2026!',
      }),
    });
    assert.strictEqual(createTeleKev.status, 201);
    teleKevin = (await createTeleKev.json()).account;
    assert.strictEqual(teleKevin.leaderAccountId, kevinId);
    teleKevinToken = (await loginDirect1FA(baseUrl, 'tmk_kevin', 'TmkKevPass2026!')).sessionToken;

    const createTeleGlobal = await fetch(`${baseUrl}/api/accounts`, {
      method: 'POST',
      headers: authJsonHeaders(aiToken),
      body: JSON.stringify({
        username: 'tmk_global_ai',
        displayName: 'TMK Global',
        role: 'telemarketing',
        tag: 'TMK-GLOB',
        leaderAccountId: null,
        password: 'TmkGlobPass2026!',
        confirmPassword: 'TmkGlobPass2026!',
      }),
    });
    assert.strictEqual(createTeleGlobal.status, 201);
    teleGlobal = (await createTeleGlobal.json()).account;
    assert.strictEqual(teleGlobal.leaderAccountId, null);
    teleGlobalToken = (await loginDirect1FA(baseUrl, 'tmk_global_ai', 'TmkGlobPass2026!')).sessionToken;

    // 6. Create Embajadores + QRs for each Líder's Vendedor
    const createEmbCip = await fetch(`${baseUrl}/api/embajadores`, {
      method: 'POST',
      headers: authJsonHeaders(vendCiprianToken),
      body: JSON.stringify({
        name: 'Embajador Ciprian',
        emoji: '🏆',
        code: 'EMB-CIP-01',
        targetUrl: 'https://ciprian.example.com/',
        createQr: true,
      }),
    });
    assert.strictEqual(createEmbCip.status, 201);
    const embCipBody = await createEmbCip.json();
    embCiprian = embCipBody.referrer;
    qrCiprianId = embCipBody.qr?.id;
    assert.ok(qrCiprianId);

    const createEmbKev = await fetch(`${baseUrl}/api/embajadores`, {
      method: 'POST',
      headers: authJsonHeaders(vendKevinToken),
      body: JSON.stringify({
        name: 'Embajador Kevin',
        emoji: '💎',
        code: 'EMB-KEV-01',
        targetUrl: 'https://kevin.example.com/',
        createQr: true,
      }),
    });
    assert.strictEqual(createEmbKev.status, 201);
    const embKevBody = await createEmbKev.json();
    embKevin = embKevBody.referrer;
    qrKevinId = embKevBody.qr?.id;
    assert.ok(qrKevinId);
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

  describe('1. Zero-Data-Loss Legacy Ownership Defaults & Migration Contract', () => {
    test('Legacy records without leaderAccountId default to KevinyKaren (never dropped or orphaned)', () => {
      const sampleAccounts = [
        { id: 'admin-default', username: 'AdminCiprian', role: 'admin', active: true },
        { id: 'admin-kevin', username: 'KevinyKaren', role: 'admin', active: true },
        { id: 'vend-legacy', username: 'legacy_v', role: 'vendedor', tag: 'LEG-01', active: true },
        { id: 'tmk-global', username: 'global_tmk', role: 'telemarketing', active: true, leaderAccountId: null },
      ];

      assert.strictEqual(resolveDefaultLegacyLeaderId(sampleAccounts), 'admin-kevin');
      assert.strictEqual(getEffectiveAccountLeaderId(sampleAccounts[2], sampleAccounts), 'admin-kevin');
      assert.strictEqual(getEffectiveAccountLeaderId(sampleAccounts[3], sampleAccounts), null);

      const legacyEmb = { id: 'ref-old', partnerType: 'embajador', name: 'Viejo Emb', code: 'VIEJO' };
      assert.strictEqual(getEffectiveReferrerLeaderId(legacyEmb, sampleAccounts), 'admin-kevin');

      const legacyLead = { id: 'lead-old', name: 'Viejo Prospecto', phone: '555-000-1111' };
      assert.strictEqual(getEffectiveLeadLeaderId(legacyLead, sampleAccounts, []), 'admin-kevin');

      // Fallback when KevinyKaren is not present -> first active admin
      const withoutKevin = sampleAccounts.filter((a) => a.id !== 'admin-kevin');
      assert.strictEqual(resolveDefaultLegacyLeaderId(withoutKevin), 'admin-default');
    });

    test('Migration SQL 2026_12_crm_upgrades.sql is 100% additive, idempotent, and backfills ONLY NULL leader_account_id to KevinyKaren', () => {
      const migrationPath = path.join(PROJECT_ROOT, 'supabase', 'migrations', '2026_12_crm_upgrades.sql');
      assert.ok(fs.existsSync(migrationPath), 'Expected supabase/migrations/2026_12_crm_upgrades.sql');
      const sql = fs.readFileSync(migrationPath, 'utf8');

      assert.match(sql, /create\s+table\s+if\s+not\s+exists\s+public\.events/i);
      assert.match(sql, /add\s+column\s+if\s+not\s+exists\s+leader_account_id/i);
      assert.match(sql, /add\s+column\s+if\s+not\s+exists\s+appointment_date/i);
      assert.match(sql, /add\s+column\s+if\s+not\s+exists\s+appointment_slot/i);
      assert.match(sql, /add\s+column\s+if\s+not\s+exists\s+order_verification_status/i);
      assert.match(sql, /kevinykaren/i);
      assert.match(sql, /leader_account_id\s+is\s+null/i);
      assert.doesNotMatch(sql, /\bdrop\s+table\b/i);
      assert.doesNotMatch(sql, /\btruncate\b/i);
      assert.doesNotMatch(sql, /\bpassword_hash\s*=/i);
    });

    test('Legacy account created without explicit leaderAccountId via AI Manager defaults to KevinyKaren and is invisible to AdminCiprian', async () => {
      const legacyCreate = await fetch(`${baseUrl}/api/accounts`, {
        method: 'POST',
        headers: authJsonHeaders(aiToken),
        body: JSON.stringify({
          username: 'vend_legacy_default',
          displayName: 'Vendedor Legacy Default',
          role: 'vendedor',
          tag: 'VLEG-01',
          password: 'VendLegPass2026!',
          confirmPassword: 'VendLegPass2026!',
        }),
      });
      assert.strictEqual(legacyCreate.status, 201);
      const legacyVend = (await legacyCreate.json()).account;
      assert.strictEqual(legacyVend.leaderAccountId, kevinId);

      const [cipState, kevState, aiState] = await Promise.all([
        fetch(`${baseUrl}/api/state`, { headers: { Authorization: `Bearer ${ciprianToken}` } }).then((r) => r.json()),
        fetch(`${baseUrl}/api/state`, { headers: { Authorization: `Bearer ${kevinToken}` } }).then((r) => r.json()),
        fetch(`${baseUrl}/api/state`, { headers: { Authorization: `Bearer ${aiToken}` } }).then((r) => r.json()),
      ]);

      assert.strictEqual(cipState.accounts.some((a) => a.id === legacyVend.id), false);
      assert.strictEqual(kevState.accounts.some((a) => a.id === legacyVend.id), true);
      assert.strictEqual(aiState.accounts.some((a) => a.id === legacyVend.id), true);
    });
  });

  describe('2. Events RBAC & Manual Prospects Entering Telemarketing Queue', () => {
    let manualEventLead;
    let manualGeneralLead;

    test('Líder creates events (201); Vendedor & Telemarketing are blocked (403); Líderes cannot see or edit each other events', async () => {
      // Vendedor blocked from POST /api/events -> 403
      const vendEvt = await fetch(`${baseUrl}/api/events`, {
        method: 'POST',
        headers: authJsonHeaders(vendCiprianToken),
        body: JSON.stringify({ name: 'Evento Ilegal Vendedor', eventDate: '2026-12-25' }),
      });
      assert.strictEqual(vendEvt.status, 403);

      // Telemarketing blocked from POST /api/events -> 403
      const tmkEvt = await fetch(`${baseUrl}/api/events`, {
        method: 'POST',
        headers: authJsonHeaders(teleCiprianToken),
        body: JSON.stringify({ name: 'Evento Ilegal TMK', eventDate: '2026-12-25' }),
      });
      assert.strictEqual(tmkEvt.status, 403);

      // AdminCiprian creates an event -> 201
      const cipEvtRes = await fetch(`${baseUrl}/api/events`, {
        method: 'POST',
        headers: authJsonHeaders(ciprianToken),
        body: JSON.stringify({
          name: 'Feria Cocina Dallas',
          eventDate: '2026-12-28',
          location: 'Dallas Convention Center',
          description: 'Show especial de invierno',
        }),
      });
      assert.strictEqual(cipEvtRes.status, 201);
      eventCiprian = (await cipEvtRes.json()).event;
      assert.strictEqual(eventCiprian.leaderAccountId, ciprianId);
      assert.strictEqual(eventCiprian.name, 'Feria Cocina Dallas');
      assert.ok(normalizeEventRecord(eventCiprian));

      // KevinyKaren creates an event -> 201
      const kevEvtRes = await fetch(`${baseUrl}/api/events`, {
        method: 'POST',
        headers: authJsonHeaders(kevinToken),
        body: JSON.stringify({
          name: 'Expo Familia Houston',
          eventDate: '2026-12-29',
          location: 'Houston Galleria',
        }),
      });
      assert.strictEqual(kevEvtRes.status, 201);
      eventKevin = (await kevEvtRes.json()).event;
      assert.strictEqual(eventKevin.leaderAccountId, kevinId);

      // Cross-leader isolation on GET / PATCH / DELETE /api/events
      const [cipEvents, kevEvents, vendCipEvents, aiEvents] = await Promise.all([
        fetch(`${baseUrl}/api/events`, { headers: { Authorization: `Bearer ${ciprianToken}` } }).then((r) => r.json()),
        fetch(`${baseUrl}/api/events`, { headers: { Authorization: `Bearer ${kevinToken}` } }).then((r) => r.json()),
        fetch(`${baseUrl}/api/events`, { headers: { Authorization: `Bearer ${vendCiprianToken}` } }).then((r) => r.json()),
        fetch(`${baseUrl}/api/events`, { headers: { Authorization: `Bearer ${aiToken}` } }).then((r) => r.json()),
      ]);

      assert.strictEqual(cipEvents.events.some((e) => e.id === eventCiprian.id), true);
      assert.strictEqual(cipEvents.events.some((e) => e.id === eventKevin.id), false);

      assert.strictEqual(kevEvents.events.some((e) => e.id === eventKevin.id), true);
      assert.strictEqual(kevEvents.events.some((e) => e.id === eventCiprian.id), false);

      assert.strictEqual(vendCipEvents.events.some((e) => e.id === eventCiprian.id), true);
      assert.strictEqual(vendCipEvents.events.some((e) => e.id === eventKevin.id), false);

      assert.strictEqual(aiEvents.events.some((e) => e.id === eventCiprian.id), true);
      assert.strictEqual(aiEvents.events.some((e) => e.id === eventKevin.id), true);

      // KevinyKaren cannot edit or delete AdminCiprian's event -> 403
      const kevEditCipEvt = await fetch(`${baseUrl}/api/events/${eventCiprian.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(kevinToken),
        body: JSON.stringify({ name: 'Hijacked Event' }),
      });
      assert.strictEqual(kevEditCipEvt.status, 403);

      const kevDelCipEvt = await fetch(`${baseUrl}/api/events/${eventCiprian.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${kevinToken}` },
      });
      assert.strictEqual(kevDelCipEvt.status, 403);
    });

    test('Vendedor creates manual prospect with own Líder event + full optional qualification + notes -> enters Telemarketing queue; foreign Líder event rejected (403)', async () => {
      // Vendedor Ciprian CANNOT attach KevinyKaren's event -> 403
      const foreignEvtLead = await fetch(`${baseUrl}/api/leads`, {
        method: 'POST',
        headers: authJsonHeaders(vendCiprianToken),
        body: JSON.stringify({
          name: 'Prospecto Evento Ajeno',
          phone: '555-810-9000',
          address: '100 Main St, Dallas, TX',
          acceptedTerms: true,
          leadSourceType: 'event',
          eventId: eventKevin.id,
        }),
      });
      assert.strictEqual(foreignEvtLead.status, 403);

      // Vendedor Ciprian creates manual prospect WITH own Líder's event + optional qualification + notes
      const createManualEvt = await fetch(`${baseUrl}/api/leads`, {
        method: 'POST',
        headers: authJsonHeaders(vendCiprianToken),
        body: JSON.stringify({
          name: 'Ana Prospecto Feria',
          phone: '555-810-1001',
          address: '450 Oak Lawn Ave, Dallas, TX 75219',
          acceptedTerms: true,
          leadSourceType: 'event',
          eventId: eventCiprian.id,
          notes: 'Interesada en sartén paellera, llamar después de las 5pm',
          qualification: {
            whoCooks: 'usted',
            preferredTimeSlot: 'tarde',
            decisionMaker: 'ambos',
            usesGoldenTicket: true,
            goldenTicketArticle: 'Sartén de 10 pulgadas ($899)',
          },
        }),
      });
      assert.strictEqual(createManualEvt.status, 201);
      manualEventLead = (await createManualEvt.json()).lead;
      assert.strictEqual(manualEventLead.callOutcome, 'pending');
      assert.strictEqual(manualEventLead.called, false);
      assert.strictEqual(manualEventLead.leadSourceType, 'event');
      assert.strictEqual(manualEventLead.eventId, eventCiprian.id);
      assert.strictEqual(manualEventLead.eventName, 'Feria Cocina Dallas');
      assert.strictEqual(manualEventLead.leaderAccountId, ciprianId);
      assert.strictEqual(manualEventLead.notes, 'Interesada en sartén paellera, llamar después de las 5pm');
      assert.strictEqual(manualEventLead.qualification.whoCooks, 'usted');
      assert.strictEqual(manualEventLead.qualification.preferredTimeSlot, 'tarde');
      assert.strictEqual(manualEventLead.qualification.decisionMaker, 'ambos');
      assert.strictEqual(manualEventLead.qualification.usesGoldenTicket, true);
      assert.strictEqual(manualEventLead.qualification.goldenTicketArticle, 'Sartén de 10 pulgadas ($899)');

      // Vendedor Kevin creates a manual general prospect -> enters Kevin's Telemarketing queue
      const createManualGen = await fetch(`${baseUrl}/api/leads`, {
        method: 'POST',
        headers: authJsonHeaders(vendKevinToken),
        body: JSON.stringify({
          name: 'Roberto General Kevin',
          phone: '555-810-2001',
          address: '900 Westheimer Rd, Houston, TX',
          acceptedTerms: true,
          leadSourceType: 'general',
          notes: 'Referido en persona por vecino',
          qualification: {
            whoCooks: 'ambos',
            preferredTimeSlot: 'noche',
            decisionMaker: 'pareja',
            usesGoldenTicket: false,
          },
        }),
      });
      assert.strictEqual(createManualGen.status, 201);
      manualGeneralLead = (await createManualGen.json()).lead;
      assert.strictEqual(manualGeneralLead.callOutcome, 'pending');
      assert.strictEqual(manualGeneralLead.called, false);
      assert.strictEqual(manualGeneralLead.leadSourceType, 'general');
      assert.strictEqual(manualGeneralLead.leaderAccountId, kevinId);

      // Verify Telemarketing queue scoping:
      // - TMK Ciprian sees ONLY Ciprian's lead with all qualification + notes
      // - TMK Kevin sees ONLY Kevin's lead
      // - Global TMK sees BOTH
      const [tmkCipState, tmkKevState, tmkGlobState] = await Promise.all([
        fetch(`${baseUrl}/api/state`, { headers: { Authorization: `Bearer ${teleCiprianToken}` } }).then((r) => r.json()),
        fetch(`${baseUrl}/api/state`, { headers: { Authorization: `Bearer ${teleKevinToken}` } }).then((r) => r.json()),
        fetch(`${baseUrl}/api/state`, { headers: { Authorization: `Bearer ${teleGlobalToken}` } }).then((r) => r.json()),
      ]);

      const tmkLead = tmkCipState.leads.find((l) => l.id === manualEventLead.id);
      assert.ok(tmkLead, 'TMK Ciprian must see manual prospect from Ciprian vendedor');
      assert.strictEqual(tmkLead.eventName, 'Feria Cocina Dallas');
      assert.strictEqual(tmkLead.notes, 'Interesada en sartén paellera, llamar después de las 5pm');
      assert.strictEqual(tmkLead.qualification.whoCooks, 'usted');
      assert.strictEqual(tmkLead.qualification.preferredTimeSlot, 'tarde');
      assert.strictEqual(tmkLead.qualification.decisionMaker, 'ambos');
      assert.strictEqual(tmkLead.qualification.usesGoldenTicket, true);
      assert.strictEqual(tmkLead.qualification.goldenTicketArticle, 'Sartén de 10 pulgadas ($899)');

      assert.strictEqual(tmkCipState.leads.some((l) => l.id === manualGeneralLead.id), false);
      assert.strictEqual(tmkKevState.leads.some((l) => l.id === manualGeneralLead.id), true);
      assert.strictEqual(tmkKevState.leads.some((l) => l.id === manualEventLead.id), false);

      assert.strictEqual(tmkGlobState.leads.some((l) => l.id === manualEventLead.id), true);
      assert.strictEqual(tmkGlobState.leads.some((l) => l.id === manualGeneralLead.id), true);

      // TMK Ciprian cannot mutate TMK Kevin's lead -> 403
      const crossTmk = await fetch(`${baseUrl}/api/leads/${manualGeneralLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(teleCiprianToken),
        body: JSON.stringify({ callOutcome: 'not_scheduled', reposoReason: 'No contestó la llamada' }),
      });
      assert.strictEqual(crossTmk.status, 403);
    });

    test('Telemarketing Flow: Reposo stays visible, scheduled requires appointmentDate + appointmentSlot (400 without), scheduling sets category=cita and hands off to Vendedor', async () => {
      // 1. Mark Reposo (not_scheduled) -> STAYS visible in Telemarketing's GET /api/state
      const reposoRes = await fetch(`${baseUrl}/api/leads/${manualEventLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(teleCiprianToken),
        body: JSON.stringify({ callOutcome: 'not_scheduled', reposoReason: 'No contestó la llamada' }),
      });
      assert.strictEqual(reposoRes.status, 200);
      const reposoBody = await reposoRes.json();
      assert.strictEqual(reposoBody.lead.callOutcome, 'not_scheduled');
      assert.strictEqual(
        reposoBody.state.leads.some((l) => l.id === manualEventLead.id && l.callOutcome === 'not_scheduled'),
        true,
        'Reposo lead MUST stay visible in Telemarketing state'
      );

      // Double-check fresh GET /api/state for Telemarketing still includes the Reposo lead
      const tmkFresh = await fetch(`${baseUrl}/api/state`, {
        headers: { Authorization: `Bearer ${teleCiprianToken}` },
      }).then((r) => r.json());
      assert.strictEqual(
        tmkFresh.leads.some((l) => l.id === manualEventLead.id && l.callOutcome === 'not_scheduled'),
        true
      );

      // 2. Trying to schedule WITHOUT appointmentDate or appointmentSlot -> 400
      const noDateSlot = await fetch(`${baseUrl}/api/leads/${manualEventLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(teleCiprianToken),
        body: JSON.stringify({ callOutcome: 'scheduled' }),
      });
      assert.strictEqual(noDateSlot.status, 400);

      const missingSlot = await fetch(`${baseUrl}/api/leads/${manualEventLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(teleCiprianToken),
        body: JSON.stringify({ callOutcome: 'scheduled', appointmentDate: '2026-12-30' }),
      });
      assert.strictEqual(missingSlot.status, 400);

      const missingDate = await fetch(`${baseUrl}/api/leads/${manualEventLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(teleCiprianToken),
        body: JSON.stringify({ callOutcome: 'scheduled', appointmentSlot: 'tarde' }),
      });
      assert.strictEqual(missingDate.status, 400);

      const invalidSlot = await fetch(`${baseUrl}/api/leads/${manualEventLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(teleCiprianToken),
        body: JSON.stringify({
          callOutcome: 'scheduled',
          appointmentDate: '2026-12-30',
          appointmentSlot: 'madrugada',
        }),
      });
      assert.strictEqual(invalidSlot.status, 400);

      // 3. Schedule WITH valid appointmentDate + appointmentSlot -> disappears from TMK, category='cita', visible in Vendedor
      const schedOk = await fetch(`${baseUrl}/api/leads/${manualEventLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(teleCiprianToken),
        body: JSON.stringify({
          callOutcome: 'scheduled',
          appointmentDate: '2026-12-30',
          appointmentSlot: 'tarde',
          priorityLevel: 1,
        }),
      });
      assert.strictEqual(schedOk.status, 200);
      const schedBody = await schedOk.json();
      assert.strictEqual(schedBody.lead.callOutcome, 'scheduled');
      assert.strictEqual(schedBody.lead.category, 'cita');
      assert.strictEqual(schedBody.lead.appointmentDate, '2026-12-30');
      assert.strictEqual(schedBody.lead.appointmentSlot, 'tarde');
      assert.strictEqual(
        schedBody.state.leads.some((l) => l.id === manualEventLead.id),
        false,
        'Scheduled lead must disappear from Telemarketing queue'
      );

      // Verify Vendedor Ciprian sees the scheduled lead with appointmentDate, appointmentSlot, qualification, eventName, notes
      const vendState = await fetch(`${baseUrl}/api/state`, {
        headers: { Authorization: `Bearer ${vendCiprianToken}` },
      }).then((r) => r.json());
      const vLead = vendState.leads.find((l) => l.id === manualEventLead.id);
      assert.ok(vLead, 'Vendedor must see scheduled lead');
      assert.strictEqual(vLead.callOutcome, 'scheduled');
      assert.strictEqual(vLead.category, 'cita');
      assert.strictEqual(vLead.appointmentDate, '2026-12-30');
      assert.strictEqual(vLead.appointmentSlot, 'tarde');
      assert.strictEqual(vLead.eventName, 'Feria Cocina Dallas');
      assert.strictEqual(vLead.qualification.goldenTicketArticle, 'Sartén de 10 pulgadas ($899)');

      // Also schedule manualGeneralLead for Kevin's flow tests
      const schedKev = await fetch(`${baseUrl}/api/leads/${manualGeneralLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(teleKevinToken),
        body: JSON.stringify({
          callOutcome: 'scheduled',
          appointmentDate: '2026-12-31',
          appointmentSlot: 'noche',
          priorityLevel: 2,
        }),
      });
      assert.strictEqual(schedKev.status, 200);
    });

    test('AI Manager explicit leaderAccountId on manual lead creation (direct + vendedor + event validation, strict isolation)', async () => {
      // 1. Invalid / non-existent leaderAccountId -> 400
      const invalidLeaderRes = await fetch(`${baseUrl}/api/leads`, {
        method: 'POST',
        headers: authJsonHeaders(aiToken),
        body: JSON.stringify({
          name: 'Prospecto Lider Invalido',
          phone: '555-815-9901',
          address: 'Dallas, TX',
          acceptedTerms: true,
          leaderAccountId: 'non-existent-leader-id',
        }),
      });
      assert.strictEqual(invalidLeaderRes.status, 400);

      // 2. Mismatched leaderAccountId (AdminCiprian) with KevinyKaren's vendedor referralCode -> 400
      const mismatchedRefRes = await fetch(`${baseUrl}/api/leads`, {
        method: 'POST',
        headers: authJsonHeaders(aiToken),
        body: JSON.stringify({
          name: 'Prospecto Ref Cruzado',
          phone: '555-815-9902',
          address: 'Dallas, TX',
          acceptedTerms: true,
          leaderAccountId: ciprianId,
          referralCode: 'VKEV-01',
        }),
      });
      assert.strictEqual(mismatchedRefRes.status, 400);

      // 3. Mismatched leaderAccountId (AdminCiprian) with KevinyKaren's event -> 400
      const mismatchedEventRes = await fetch(`${baseUrl}/api/leads`, {
        method: 'POST',
        headers: authJsonHeaders(aiToken),
        body: JSON.stringify({
          name: 'Prospecto Evento Cruzado',
          phone: '555-815-9903',
          address: 'Dallas, TX',
          acceptedTerms: true,
          leaderAccountId: ciprianId,
          leadSourceType: 'event',
          eventId: eventKevin.id,
        }),
      });
      assert.strictEqual(mismatchedEventRes.status, 400);

      // 4. AI Manager creates manual lead explicitly assigned to AdminCiprian (direct / Líder Directo)
      const aiDirectCipRes = await fetch(`${baseUrl}/api/leads`, {
        method: 'POST',
        headers: authJsonHeaders(aiToken),
        body: JSON.stringify({
          name: 'Lucia Directo Ciprian AI',
          phone: '555-815-1001',
          address: '1200 Elm St, Dallas, TX',
          acceptedTerms: true,
          leaderAccountId: ciprianId,
        }),
      });
      assert.strictEqual(aiDirectCipRes.status, 201);
      const aiDirectCipLead = (await aiDirectCipRes.json()).lead;
      assert.strictEqual(aiDirectCipLead.leaderAccountId, ciprianId);
      assert.strictEqual(aiDirectCipLead.referralCode, null);

      // 5. AI Manager creates manual lead explicitly assigned to AdminCiprian via AdminCiprian's vendedor + event
      const aiVendCipRes = await fetch(`${baseUrl}/api/leads`, {
        method: 'POST',
        headers: authJsonHeaders(aiToken),
        body: JSON.stringify({
          name: 'Mateo Vendedor Ciprian AI',
          phone: '555-815-1002',
          address: '1300 Main St, Dallas, TX',
          acceptedTerms: true,
          leaderAccountId: ciprianId,
          referralCode: 'VCIP-01',
          leadSourceType: 'event',
          eventId: eventCiprian.id,
        }),
      });
      assert.strictEqual(aiVendCipRes.status, 201);
      const aiVendCipLead = (await aiVendCipRes.json()).lead;
      assert.strictEqual(aiVendCipLead.leaderAccountId, ciprianId);
      assert.strictEqual(aiVendCipLead.referralCode, 'VCIP-01');
      assert.strictEqual(aiVendCipLead.eventId, eventCiprian.id);

      // 6. Strict isolation: AdminCiprian sees BOTH leads; KevinyKaren NEVER sees either!
      const [cipState, kevState] = await Promise.all([
        fetch(`${baseUrl}/api/state`, { headers: { Authorization: `Bearer ${ciprianToken}` } }).then((r) => r.json()),
        fetch(`${baseUrl}/api/state`, { headers: { Authorization: `Bearer ${kevinToken}` } }).then((r) => r.json()),
      ]);
      assert.strictEqual(cipState.leads.some((l) => l.id === aiDirectCipLead.id), true);
      assert.strictEqual(cipState.leads.some((l) => l.id === aiVendCipLead.id), true);
      assert.strictEqual(kevState.leads.some((l) => l.id === aiDirectCipLead.id), false);
      assert.strictEqual(kevState.leads.some((l) => l.id === aiVendCipLead.id), false);
    });

    test('Vendedor & Líder Independent Demo/Orden Checkboxes + Own-Líder OR AI Manager Uncheck Password + Reposo/Cita Switching', async () => {
      // 1. Vendedor checks Demo (hasDemo: true) -> category='demo', unlocked
      const checkDemo = await fetch(`${baseUrl}/api/leads/${manualEventLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(vendCiprianToken),
        body: JSON.stringify({ hasDemo: true, notes: 'Demo exitosa en cocina' }),
      });
      assert.strictEqual(checkDemo.status, 200);
      const demoLead = (await checkDemo.json()).lead;
      assert.strictEqual(demoLead.category, 'demo');
      assert.strictEqual(demoLead.hasDemo, true);
      assert.strictEqual(demoLead.hasOrder, false);
      assert.strictEqual(demoLead.sellerLocked, false);
      assert.strictEqual(demoLead.orderVerificationStatus, 'none');

      // 2. Vendedor unchecks Demo (hasDemo: false) FREELY with ZERO password -> category='cita'
      const uncheckDemoFree = await fetch(`${baseUrl}/api/leads/${manualEventLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(vendCiprianToken),
        body: JSON.stringify({ hasDemo: false }),
      });
      assert.strictEqual(uncheckDemoFree.status, 200);
      const citaAgainLead = (await uncheckDemoFree.json()).lead;
      assert.strictEqual(citaAgainLead.category, 'cita');
      assert.strictEqual(citaAgainLead.hasDemo, false);
      assert.strictEqual(citaAgainLead.hasOrder, false);
      assert.strictEqual(citaAgainLead.sellerLocked, false);

      // 3. Vendedor checks Orden (hasOrder: true, orderAmount: 1500) -> category='orden', locked, pending verification
      const checkOrder = await fetch(`${baseUrl}/api/leads/${manualEventLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(vendCiprianToken),
        body: JSON.stringify({ hasOrder: true, orderAmount: 1500 }),
      });
      assert.strictEqual(checkOrder.status, 200);
      const orderOnlyLead = (await checkOrder.json()).lead;
      assert.strictEqual(orderOnlyLead.category, 'orden');
      assert.strictEqual(orderOnlyLead.hasDemo, false);
      assert.strictEqual(orderOnlyLead.hasOrder, true);
      assert.strictEqual(orderOnlyLead.orderAmount, 1500);
      assert.strictEqual(orderOnlyLead.sellerLocked, true);
      assert.strictEqual(orderOnlyLead.orderVerificationStatus, 'pending');

      // 4. WHILE Orden is checked (sellerLocked: true), Vendedor checks Demo (hasDemo: true) WITHOUT password -> 200 ('ambas')!
      const checkDemoWhileOrdered = await fetch(`${baseUrl}/api/leads/${manualEventLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(vendCiprianToken),
        body: JSON.stringify({ hasDemo: true }),
      });
      assert.strictEqual(checkDemoWhileOrdered.status, 200);
      const ambasWhileLocked = (await checkDemoWhileOrdered.json()).lead;
      assert.strictEqual(ambasWhileLocked.category, 'ambas');
      assert.strictEqual(ambasWhileLocked.hasDemo, true);
      assert.strictEqual(ambasWhileLocked.hasOrder, true);
      assert.strictEqual(ambasWhileLocked.orderAmount, 1500);
      assert.strictEqual(ambasWhileLocked.sellerLocked, true);

      // 5. WHILE Orden is checked (sellerLocked: true), Vendedor unchecks Demo (hasDemo: false) WITHOUT password -> 200 ('orden')!
      const uncheckDemoWhileOrdered = await fetch(`${baseUrl}/api/leads/${manualEventLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(vendCiprianToken),
        body: JSON.stringify({ hasDemo: false }),
      });
      assert.strictEqual(uncheckDemoWhileOrdered.status, 200);
      const backToOrderOnly = (await uncheckDemoWhileOrdered.json()).lead;
      assert.strictEqual(backToOrderOnly.category, 'orden');
      assert.strictEqual(backToOrderOnly.hasDemo, false);
      assert.strictEqual(backToOrderOnly.hasOrder, true);
      assert.strictEqual(backToOrderOnly.orderAmount, 1500);
      assert.strictEqual(backToOrderOnly.sellerLocked, true);

      // 6. Vendedor attempting to edit orderAmount/notes on locked Orden without password -> 403 ADMIN_PASSWORD_REQUIRED
      const editLocked = await fetch(`${baseUrl}/api/leads/${manualEventLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(vendCiprianToken),
        body: JSON.stringify({ orderAmount: 5200, notes: 'Intento post-bloqueo' }),
      });
      assert.strictEqual(editLocked.status, 403);
      assert.strictEqual((await editLocked.json()).code, 'ADMIN_PASSWORD_REQUIRED');

      // 7. Vendedor attempting to uncheck Orden (hasOrder: false) WITHOUT password -> 403 ADMIN_PASSWORD_REQUIRED
      const uncheckOrderNoPwd = await fetch(`${baseUrl}/api/leads/${manualEventLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(vendCiprianToken),
        body: JSON.stringify({ hasOrder: false }),
      });
      assert.strictEqual(uncheckOrderNoPwd.status, 403);
      assert.strictEqual((await uncheckOrderNoPwd.json()).code, 'ADMIN_PASSWORD_REQUIRED');

      // 8. Vendedor attempting to uncheck Orden with WRONG Líder's password (KevinyKaren) -> 403 ADMIN_PASSWORD_REQUIRED
      const uncheckOrderWrongLeader = await fetch(`${baseUrl}/api/leads/${manualEventLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(vendCiprianToken),
        body: JSON.stringify({ hasOrder: false, adminPassword: KEVIN_PASS }),
      });
      assert.strictEqual(uncheckOrderWrongLeader.status, 403);
      assert.strictEqual((await uncheckOrderWrongLeader.json()).code, 'ADMIN_PASSWORD_REQUIRED');

      // 9. Vendedor unchecking Orden with OWN Líder's password (AdminCiprian) -> 200!
      const uncheckOrderOwnLeader = await fetch(`${baseUrl}/api/leads/${manualEventLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(vendCiprianToken),
        body: JSON.stringify({ hasOrder: false, adminPassword: CIPRIAN_PASS }),
      });
      assert.strictEqual(uncheckOrderOwnLeader.status, 200);
      const afterOwnUncheck = (await uncheckOrderOwnLeader.json()).lead;
      assert.strictEqual(afterOwnUncheck.category, 'cita');
      assert.strictEqual(afterOwnUncheck.hasOrder, false);
      assert.strictEqual(afterOwnUncheck.orderAmount, null);
      assert.strictEqual(afterOwnUncheck.sellerLocked, false);
      assert.strictEqual(afterOwnUncheck.orderVerificationStatus, 'none');

      // 10. Vendedor re-checks Orden (orderAmount: 2400) and unchecks Orden with AI Manager's password -> 200!
      const recheckOrder = await fetch(`${baseUrl}/api/leads/${manualEventLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(vendCiprianToken),
        body: JSON.stringify({ hasOrder: true, orderAmount: 2400 }),
      });
      assert.strictEqual(recheckOrder.status, 200);

      const uncheckOrderAiPwd = await fetch(`${baseUrl}/api/leads/${manualEventLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(vendCiprianToken),
        body: JSON.stringify({ hasOrder: false, adminPassword: AI_MGR_PASS }),
      });
      assert.strictEqual(uncheckOrderAiPwd.status, 200);
      const afterAiUncheck = (await uncheckOrderAiPwd.json()).lead;
      assert.strictEqual(afterAiUncheck.category, 'cita');
      assert.strictEqual(afterAiUncheck.hasOrder, false);
      assert.strictEqual(afterAiUncheck.orderAmount, null);
      assert.strictEqual(afterAiUncheck.sellerLocked, false);

      // 11. Líder (AdminCiprian) switches non-ordered lead Reposo <-> Cita freely without password
      const leaderToReposo = await fetch(`${baseUrl}/api/leads/${manualEventLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(ciprianToken),
        body: JSON.stringify({ callOutcome: 'not_scheduled' }),
      });
      assert.strictEqual(leaderToReposo.status, 200);
      const reposoLead = (await leaderToReposo.json()).lead;
      assert.strictEqual(reposoLead.callOutcome, 'not_scheduled');
      assert.strictEqual(reposoLead.category, 'none');

      const leaderBackToCita = await fetch(`${baseUrl}/api/leads/${manualEventLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(ciprianToken),
        body: JSON.stringify({
          callOutcome: 'scheduled',
          appointmentDate: '2026-12-30',
          appointmentSlot: 'tarde',
          priorityLevel: 1,
        }),
      });
      assert.strictEqual(leaderBackToCita.status, 200);
      const backCitaLead = (await leaderBackToCita.json()).lead;
      assert.strictEqual(backCitaLead.callOutcome, 'scheduled');
      assert.strictEqual(backCitaLead.category, 'cita');

      // 12. Vendedor sets Demo + Orden ('ambas', orderAmount: 4850); moving ordered lead to Reposo by Líder requires password
      const toAmbas = await fetch(`${baseUrl}/api/leads/${manualEventLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(vendCiprianToken),
        body: JSON.stringify({ hasDemo: true, hasOrder: true, orderAmount: 4850, notes: 'Demo + Orden cerrada' }),
      });
      assert.strictEqual(toAmbas.status, 200);
      const ambasLead = (await toAmbas.json()).lead;
      assert.strictEqual(ambasLead.category, 'ambas');
      assert.strictEqual(ambasLead.hasDemo, true);
      assert.strictEqual(ambasLead.hasOrder, true);
      assert.strictEqual(ambasLead.orderAmount, 4850);
      assert.strictEqual(ambasLead.sellerLocked, true);
      assert.strictEqual(ambasLead.orderVerificationStatus, 'pending');

      const orderedToReposoBlocked = await fetch(`${baseUrl}/api/leads/${manualEventLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(ciprianToken),
        body: JSON.stringify({ callOutcome: 'not_scheduled' }),
      });
      assert.strictEqual(orderedToReposoBlocked.status, 403);
      assert.strictEqual((await orderedToReposoBlocked.json()).code, 'ADMIN_PASSWORD_REQUIRED');

      // 13. Other Líder (KevinyKaren) attempting to verify AdminCiprian's order -> 403
      const foreignVerify = await fetch(`${baseUrl}/api/leads/${manualEventLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(kevinToken),
        body: JSON.stringify({ verifyOrder: true }),
      });
      assert.strictEqual(foreignVerify.status, 403);

      // 14. Owning Líder (AdminCiprian) verifies order -> 200, orderVerificationStatus='verified'
      const ownVerify = await fetch(`${baseUrl}/api/leads/${manualEventLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(ciprianToken),
        body: JSON.stringify({ verifyOrder: true }),
      });
      assert.strictEqual(ownVerify.status, 200);
      const verifiedLead = (await ownVerify.json()).lead;
      assert.strictEqual(verifiedLead.orderVerificationStatus, 'verified');
      assert.ok(verifiedLead.orderVerifiedAt);
      assert.ok(verifiedLead.orderVerifiedBy);

      // 15. Also test direct 'orden' lock on Kevin's lead + verify by KevinyKaren
      const kevOrder = await fetch(`${baseUrl}/api/leads/${manualGeneralLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(vendKevinToken),
        body: JSON.stringify({ hasOrder: true, orderAmount: 3200 }),
      });
      assert.strictEqual(kevOrder.status, 200);
      const kevOrderLead = (await kevOrder.json()).lead;
      assert.strictEqual(kevOrderLead.category, 'orden');
      assert.strictEqual(kevOrderLead.hasOrder, true);
      assert.strictEqual(kevOrderLead.sellerLocked, true);
      assert.strictEqual(kevOrderLead.orderVerificationStatus, 'pending');

      const cipVerifyKev = await fetch(`${baseUrl}/api/leads/${manualGeneralLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(ciprianToken),
        body: JSON.stringify({ verifyOrder: true }),
      });
      assert.strictEqual(cipVerifyKev.status, 403);

      const kevVerifyOwn = await fetch(`${baseUrl}/api/leads/${manualGeneralLead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(kevinToken),
        body: JSON.stringify({ verifyOrder: true }),
      });
      assert.strictEqual(kevVerifyOwn.status, 200);
      assert.strictEqual((await kevVerifyOwn.json()).lead.orderVerificationStatus, 'verified');
    });
  });

  describe('3. Complete Multi-Leader Isolation Across All Resources & Scoped Reset', () => {
    test('KevinyKaren and AdminCiprian have zero cross-visibility or mutation access on accounts, embajadores, leads, QRs, activity logs, security alerts, and reset-all', async () => {
      const [cipState, kevState, aiState] = await Promise.all([
        fetch(`${baseUrl}/api/state`, { headers: { Authorization: `Bearer ${ciprianToken}` } }).then((r) => r.json()),
        fetch(`${baseUrl}/api/state`, { headers: { Authorization: `Bearer ${kevinToken}` } }).then((r) => r.json()),
        fetch(`${baseUrl}/api/state`, { headers: { Authorization: `Bearer ${aiToken}` } }).then((r) => r.json()),
      ]);

      // Accounts isolation
      assert.strictEqual(cipState.accounts.some((a) => a.id === vendCiprian.id), true);
      assert.strictEqual(cipState.accounts.some((a) => a.id === vendKevin.id || a.id === teleKevin.id || a.id === kevinId), false);
      assert.strictEqual(kevState.accounts.some((a) => a.id === vendKevin.id && a.role === 'vendedor'), true);
      assert.strictEqual(kevState.accounts.some((a) => a.id === vendCiprian.id || a.id === teleCiprian.id || a.id === ciprianId), false);

      // Embajadores isolation
      assert.strictEqual(cipState.referrers.some((r) => r.id === embCiprian.id), true);
      assert.strictEqual(cipState.referrers.some((r) => r.id === embKevin.id), false);
      assert.strictEqual(kevState.referrers.some((r) => r.id === embKevin.id), true);
      assert.strictEqual(kevState.referrers.some((r) => r.id === embCiprian.id), false);

      // QRs isolation
      assert.strictEqual(cipState.qrHistory.some((q) => q.id === qrCiprianId), true);
      assert.strictEqual(cipState.qrHistory.some((q) => q.id === qrKevinId), false);
      assert.strictEqual(kevState.qrHistory.some((q) => q.id === qrKevinId), true);
      assert.strictEqual(kevState.qrHistory.some((q) => q.id === qrCiprianId), false);

      // Leads isolation
      assert.strictEqual(cipState.leads.some((l) => l.name === 'Ana Prospecto Feria'), true);
      assert.strictEqual(cipState.leads.some((l) => l.name === 'Roberto General Kevin'), false);
      assert.strictEqual(kevState.leads.some((l) => l.name === 'Roberto General Kevin'), true);
      assert.strictEqual(kevState.leads.some((l) => l.name === 'Ana Prospecto Feria'), false);

      // AI Manager sees EVERYTHING across both Líderes
      assert.strictEqual(aiState.accounts.some((a) => a.id === ciprianId), true);
      assert.strictEqual(aiState.accounts.some((a) => a.id === kevinId), true);
      assert.strictEqual(aiState.accounts.some((a) => a.id === vendCiprian.id), true);
      assert.strictEqual(aiState.accounts.some((a) => a.id === vendKevin.id), true);
      assert.strictEqual(aiState.referrers.some((r) => r.id === embCiprian.id), true);
      assert.strictEqual(aiState.referrers.some((r) => r.id === embKevin.id), true);
      assert.strictEqual(aiState.qrHistory.some((q) => q.id === qrCiprianId), true);
      assert.strictEqual(aiState.qrHistory.some((q) => q.id === qrKevinId), true);
      assert.strictEqual(aiState.leads.some((l) => l.name === 'Ana Prospecto Feria'), true);
      assert.strictEqual(aiState.leads.some((l) => l.name === 'Roberto General Kevin'), true);

      // Cross-leader mutation blocks (accounts, embajadores, QRs)
      const kevEditCipVend = await fetch(`${baseUrl}/api/accounts/${vendCiprian.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(kevinToken),
        body: JSON.stringify({ displayName: 'Tampered', adminPassword: KEVIN_PASS }),
      });
      assert.strictEqual(kevEditCipVend.status, 403);

      const kevEditCipEmb = await fetch(`${baseUrl}/api/embajadores/${embCiprian.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(kevinToken),
        body: JSON.stringify({ name: 'Tampered Emb' }),
      });
      assert.strictEqual(kevEditCipEmb.status, 403);

      const kevDelCipQr = await fetch(`${baseUrl}/api/qr/${qrCiprianId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${kevinToken}` },
      });
      assert.strictEqual(kevDelCipQr.status, 403);

      // Activity logs isolation: Ciprian sees Ciprian's order_verified, NOT Kevin's event_created
      const [cipAct, kevAct] = await Promise.all([
        fetch(`${baseUrl}/api/activity`, { headers: { Authorization: `Bearer ${ciprianToken}` } }).then((r) => r.json()),
        fetch(`${baseUrl}/api/activity`, { headers: { Authorization: `Bearer ${kevinToken}` } }).then((r) => r.json()),
      ]);
      assert.strictEqual(cipAct.logs.some((e) => e.targetId === eventKevin.id), false);
      assert.strictEqual(kevAct.logs.some((e) => e.targetId === eventCiprian.id), false);
      assert.strictEqual(cipAct.logs.some((e) => e.action === 'order_verified'), true);

      // Security alerts isolation: Ciprian alerts never leak into Kevin's alerts (and cannot be bulk-modified)
      const [cipAlerts, kevAlerts] = await Promise.all([
        fetch(`${baseUrl}/api/security/alerts`, { headers: { Authorization: `Bearer ${ciprianToken}` } }).then((r) => r.json()),
        fetch(`${baseUrl}/api/security/alerts`, { headers: { Authorization: `Bearer ${kevinToken}` } }).then((r) => r.json()),
      ]);
      const cipAlertIds = new Set(cipAlerts.alerts.map((a) => a.id));
      for (const ka of kevAlerts.alerts) {
        assert.strictEqual(cipAlertIds.has(ka.id), false, `Alert ${ka.id} leaked across Líderes`);
      }
      if (cipAlerts.alerts.length > 0) {
        const targetAlertId = cipAlerts.alerts[0].id;
        const crossAlertPatch = await fetch(`${baseUrl}/api/security/alerts/${targetAlertId}`, {
          method: 'PATCH',
          headers: authJsonHeaders(kevinToken),
          body: JSON.stringify({ status: 'dismissed' }),
        });
        assert.ok(
          crossAlertPatch.status === 403 || crossAlertPatch.status === 404,
          `Expected 403 or 404 on cross-leader security alert edit, got ${crossAlertPatch.status}`
        );
        const cipAlertsCheck = await fetch(`${baseUrl}/api/security/alerts`, {
          headers: { Authorization: `Bearer ${ciprianToken}` },
        }).then((r) => r.json());
        const untouched = cipAlertsCheck.alerts.find((a) => a.id === targetAlertId);
        assert.ok(untouched && untouched.status !== 'dismissed', 'Foreign leader alert must remain untouched');
      }

      // Scoped Master Reset: KevinyKaren resetting deletes ONLY KevinyKaren's leads/QRs, leaving AdminCiprian's intact!
      const kevReset = await fetch(`${baseUrl}/api/admin/reset-all`, {
        method: 'POST',
        headers: authJsonHeaders(kevinToken),
        body: JSON.stringify({ adminPassword: KEVIN_PASS, resetCatalogAndSettings: false }),
      });
      assert.strictEqual(kevReset.status, 200);

      const [kevAfterReset, cipAfterKevReset] = await Promise.all([
        fetch(`${baseUrl}/api/state`, { headers: { Authorization: `Bearer ${kevinToken}` } }).then((r) => r.json()),
        fetch(`${baseUrl}/api/state`, { headers: { Authorization: `Bearer ${ciprianToken}` } }).then((r) => r.json()),
      ]);
      assert.strictEqual(kevAfterReset.leads.length, 0, 'KevinyKaren leads should be cleared');
      assert.strictEqual(kevAfterReset.qrHistory.length, 0, 'KevinyKaren QRs should be cleared');
      assert.strictEqual(
        cipAfterKevReset.leads.some((l) => l.name === 'Ana Prospecto Feria'),
        true,
        'AdminCiprian leads MUST survive KevinyKaren reset!'
      );
      assert.strictEqual(
        cipAfterKevReset.qrHistory.some((q) => q.id === qrCiprianId),
        true,
        'AdminCiprian QRs MUST survive KevinyKaren reset!'
      );
    });
  });

  describe('4. AI Manager Leader Reassignment (Account Cascade & Individual Lead)', () => {
    test('AI Manager reassigns Vendedor (with cascade to Embajadores/Leads/QRs) & Telemarketing & Individual Lead between Líderes; non-AI roles get 403', async () => {
      // Non-AI roles blocked (403)
      const cipAttempt = await fetch(`${baseUrl}/api/ai-manager/accounts/${vendCiprian.id}/leader`, {
        method: 'PATCH',
        headers: authJsonHeaders(ciprianToken),
        body: JSON.stringify({ leaderAccountId: kevinId }),
      });
      assert.strictEqual(cipAttempt.status, 403);

      // Reassign vendCiprian from AdminCiprian -> KevinyKaren with cascade=true
      const reassignVend = await fetch(`${baseUrl}/api/ai-manager/accounts/${vendCiprian.id}/leader`, {
        method: 'PATCH',
        headers: authJsonHeaders(aiToken),
        body: JSON.stringify({ leaderAccountId: kevinId, cascade: true }),
      });
      assert.strictEqual(reassignVend.status, 200);
      const reassignBody = await reassignVend.json();
      assert.strictEqual(reassignBody.ok, true);
      assert.strictEqual(reassignBody.account.leaderAccountId, kevinId);
      assert.ok(reassignBody.movedReferrersCount >= 2, 'Expected vendedor referrer + embajador cascaded');
      assert.ok(reassignBody.movedLeadsCount >= 1, 'Expected vendedor leads cascaded');
      assert.ok(reassignBody.movedQrsCount >= 1, 'Expected vendedor QRs cascaded');

      // Immediately after cascade: AdminCiprian sees 0 of vendCiprian's assets, KevinyKaren sees ALL of them
      const [cipAfter, kevAfter] = await Promise.all([
        fetch(`${baseUrl}/api/state`, { headers: { Authorization: `Bearer ${ciprianToken}` } }).then((r) => r.json()),
        fetch(`${baseUrl}/api/state`, { headers: { Authorization: `Bearer ${kevinToken}` } }).then((r) => r.json()),
      ]);

      assert.strictEqual(cipAfter.accounts.some((a) => a.id === vendCiprian.id), false);
      assert.strictEqual(cipAfter.referrers.some((r) => r.id === embCiprian.id), false);
      assert.strictEqual(cipAfter.qrHistory.some((q) => q.id === qrCiprianId), false);
      assert.strictEqual(cipAfter.leads.some((l) => l.name === 'Ana Prospecto Feria'), false);

      assert.strictEqual(kevAfter.accounts.some((a) => a.id === vendCiprian.id), true);
      assert.strictEqual(kevAfter.referrers.some((r) => r.id === embCiprian.id), true);
      assert.strictEqual(kevAfter.qrHistory.some((q) => q.id === qrCiprianId), true);
      const movedLead = kevAfter.leads.find((l) => l.name === 'Ana Prospecto Feria');
      assert.ok(movedLead, 'Cascaded lead must now appear in KevinyKaren state');

      // Reassign Telemarketing from AdminCiprian -> Global (null) and then to KevinyKaren
      const tmkToGlobal = await fetch(`${baseUrl}/api/ai-manager/accounts/${teleCiprian.id}/leader`, {
        method: 'PATCH',
        headers: authJsonHeaders(aiToken),
        body: JSON.stringify({ leaderAccountId: null }),
      });
      assert.strictEqual(tmkToGlobal.status, 200);
      assert.strictEqual((await tmkToGlobal.json()).account.leaderAccountId, null);

      const tmkToKevin = await fetch(`${baseUrl}/api/ai-manager/accounts/${teleCiprian.id}/leader`, {
        method: 'PATCH',
        headers: authJsonHeaders(aiToken),
        body: JSON.stringify({ leaderAccountId: kevinId }),
      });
      assert.strictEqual(tmkToKevin.status, 200);
      assert.strictEqual((await tmkToKevin.json()).account.leaderAccountId, kevinId);

      // Reassign individual lead back from KevinyKaren -> AdminCiprian via PATCH /api/ai-manager/leads/:id/leader
      const leadReassignDenied = await fetch(`${baseUrl}/api/ai-manager/leads/${movedLead.id}/leader`, {
        method: 'PATCH',
        headers: authJsonHeaders(kevinToken),
        body: JSON.stringify({ leaderAccountId: ciprianId }),
      });
      assert.strictEqual(leadReassignDenied.status, 403);

      const leadReassignOk = await fetch(`${baseUrl}/api/ai-manager/leads/${movedLead.id}/leader`, {
        method: 'PATCH',
        headers: authJsonHeaders(aiToken),
        body: JSON.stringify({ leaderAccountId: ciprianId }),
      });
      assert.strictEqual(leadReassignOk.status, 200);
      assert.strictEqual((await leadReassignOk.json()).lead.leaderAccountId, ciprianId);

      const [cipFinal, kevFinal] = await Promise.all([
        fetch(`${baseUrl}/api/state`, { headers: { Authorization: `Bearer ${ciprianToken}` } }).then((r) => r.json()),
        fetch(`${baseUrl}/api/state`, { headers: { Authorization: `Bearer ${kevinToken}` } }).then((r) => r.json()),
      ]);
      assert.strictEqual(cipFinal.leads.some((l) => l.id === movedLead.id), true);
      assert.strictEqual(kevFinal.leads.some((l) => l.id === movedLead.id), false);
    });
  });

  describe('5. Profile Photo & Custom SVG Avatar Persistence + Strict Hierarchical RBAC', () => {
    const samplePng =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==';
    const encodeSvg = (svg) => `data:image/svg+xml;base64,${Buffer.from(svg, 'utf8').toString('base64')}`;
    const safeSvgAvatar = encodeSvg(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><circle cx="64" cy="64" r="60" fill="#1F1711"/><circle cx="64" cy="50" r="20" fill="#C88A2B"/><path d="M28 106c6-20 22-30 36-30s30 10 36 30" fill="#C88A2B"/></svg>'
    );

    test('Líder & AI Manager update own avatar (raster PNG + safe SVG + clear) via PATCH /api/auth/me/avatar and GET /api/auth/session reflects it', async () => {
      // 1. Líder (AdminCiprian) sets raster PNG avatar
      const cipPngRes = await fetch(`${baseUrl}/api/auth/me/avatar`, {
        method: 'PATCH',
        headers: authJsonHeaders(ciprianToken),
        body: JSON.stringify({ avatarUrl: samplePng }),
      });
      assert.strictEqual(cipPngRes.status, 200);
      const cipPngBody = await cipPngRes.json();
      assert.strictEqual(cipPngBody.ok, true);
      assert.strictEqual(cipPngBody.user.id, ciprianId);
      assert.strictEqual(cipPngBody.user.avatarUrl, samplePng);

      const cipSessPng = await fetch(`${baseUrl}/api/auth/session`, {
        headers: { Authorization: `Bearer ${ciprianToken}` },
      }).then((r) => r.json());
      assert.strictEqual(cipSessPng.avatarUrl, samplePng);

      // 2. Líder (AdminCiprian) switches to safe custom SVG avatar
      const cipSvgRes = await fetch(`${baseUrl}/api/auth/me/avatar`, {
        method: 'PATCH',
        headers: authJsonHeaders(ciprianToken),
        body: JSON.stringify({ avatarUrl: safeSvgAvatar }),
      });
      assert.strictEqual(cipSvgRes.status, 200);
      const cipSvgBody = await cipSvgRes.json();
      assert.strictEqual(cipSvgBody.ok, true);
      assert.strictEqual(cipSvgBody.user.avatarUrl, safeSvgAvatar);

      const cipSessSvg = await fetch(`${baseUrl}/api/auth/session`, {
        headers: { Authorization: `Bearer ${ciprianToken}` },
      }).then((r) => r.json());
      assert.strictEqual(cipSessSvg.avatarUrl, safeSvgAvatar);

      // 3. AI Manager sets safe SVG avatar, then raster PNG, then verifies GET /api/auth/session
      const aiSvgRes = await fetch(`${baseUrl}/api/auth/me/avatar`, {
        method: 'PATCH',
        headers: authJsonHeaders(aiToken),
        body: JSON.stringify({ avatarUrl: safeSvgAvatar }),
      });
      assert.strictEqual(aiSvgRes.status, 200);
      const aiSvgBody = await aiSvgRes.json();
      assert.strictEqual(aiSvgBody.ok, true);
      assert.strictEqual(aiSvgBody.user.role, 'ai_manager');
      assert.strictEqual(aiSvgBody.user.avatarUrl, safeSvgAvatar);

      const aiSessSvg = await fetch(`${baseUrl}/api/auth/session`, {
        headers: { Authorization: `Bearer ${aiToken}` },
      }).then((r) => r.json());
      assert.strictEqual(aiSessSvg.avatarUrl, safeSvgAvatar);

      // 4. Clearing avatar with null persists null
      const aiClearRes = await fetch(`${baseUrl}/api/auth/me/avatar`, {
        method: 'PATCH',
        headers: authJsonHeaders(aiToken),
        body: JSON.stringify({ avatarUrl: null }),
      });
      assert.strictEqual(aiClearRes.status, 200);
      assert.strictEqual((await aiClearRes.json()).user.avatarUrl, null);

      const aiSessCleared = await fetch(`${baseUrl}/api/auth/session`, {
        headers: { Authorization: `Bearer ${aiToken}` },
      }).then((r) => r.json());
      assert.strictEqual(aiSessCleared.avatarUrl, null);
    });

    test('Malicious SVG payloads (<script>, onload=, javascript:, <foreignObject>, <iframe>, <object>, <embed>) are rejected with 400', async () => {
      const maliciousSvgs = [
        encodeSvg('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script><circle cx="10" cy="10" r="5"/></svg>'),
        encodeSvg('<svg xmlns="http://www.w3.org/2000/svg"><circle cx="10" cy="10" r="5" onload="alert(1)"/></svg>'),
        encodeSvg('<svg xmlns="http://www.w3.org/2000/svg"><a href="javascript:alert(1)"><circle cx="10" cy="10" r="5"/></a></svg>'),
        encodeSvg('<svg xmlns="http://www.w3.org/2000/svg"><foreignObject width="50" height="50"><div>xss</div></foreignObject></svg>'),
        encodeSvg('<svg xmlns="http://www.w3.org/2000/svg"><iframe src="https://evil.example"></iframe></svg>'),
        encodeSvg('<svg xmlns="http://www.w3.org/2000/svg"><object data="https://evil.example"></object></svg>'),
        encodeSvg('<svg xmlns="http://www.w3.org/2000/svg"><embed src="https://evil.example"/></svg>'),
      ];

      for (const badSvg of maliciousSvgs) {
        const res = await fetch(`${baseUrl}/api/auth/me/avatar`, {
          method: 'PATCH',
          headers: authJsonHeaders(ciprianToken),
          body: JSON.stringify({ avatarUrl: badSvg }),
        });
        assert.strictEqual(res.status, 400, 'Expected 400 for malicious SVG on /api/auth/me/avatar');
      }
    });

    test('Vendedor & Telemarketing receive 403 on PATCH /api/auth/me/avatar', async () => {
      for (const [label, token] of [
        ['Vendedor', vendKevinToken],
        ['Telemarketing', teleKevinToken],
      ]) {
        const res = await fetch(`${baseUrl}/api/auth/me/avatar`, {
          method: 'PATCH',
          headers: authJsonHeaders(token),
          body: JSON.stringify({ avatarUrl: safeSvgAvatar }),
        });
        assert.strictEqual(res.status, 403, `Expected 403 for ${label} on PATCH /api/auth/me/avatar`);
        const body = await res.json();
        assert.strictEqual(
          body.error,
          'Solo los Distribuidores y AI Manager pueden editar fotos o avatares de perfil.'
        );
      }
    });

    test('Líder updates own Vendedor avatarUrl (safe SVG) via PATCH /api/accounts/:id; another Líder gets 403', async () => {
      // KevinyKaren (owner Líder of vendKevin) succeeds with safe SVG
      const ownLeaderRes = await fetch(`${baseUrl}/api/accounts/${vendKevin.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(kevinToken),
        body: JSON.stringify({ adminPassword: KEVIN_PASS, avatarUrl: safeSvgAvatar }),
      });
      assert.strictEqual(ownLeaderRes.status, 200);
      const ownLeaderBody = await ownLeaderRes.json();
      assert.strictEqual(ownLeaderBody.account.avatarUrl, safeSvgAvatar);

      // Verify vendKevin's GET /api/auth/session reflects the updated avatarUrl
      const vendSess = await fetch(`${baseUrl}/api/auth/session`, {
        headers: { Authorization: `Bearer ${vendKevinToken}` },
      }).then((r) => r.json());
      assert.strictEqual(vendSess.avatarUrl, safeSvgAvatar);

      // AdminCiprian (another Líder) trying to edit vendKevin -> 403
      const foreignLeaderRes = await fetch(`${baseUrl}/api/accounts/${vendKevin.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(ciprianToken),
        body: JSON.stringify({ adminPassword: CIPRIAN_PASS, avatarUrl: samplePng }),
      });
      assert.strictEqual(foreignLeaderRes.status, 403);

      // Vendedor trying to edit own account via PATCH /api/accounts/:id -> 403
      const vendSelfRes = await fetch(`${baseUrl}/api/accounts/${vendKevin.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(vendKevinToken),
        body: JSON.stringify({ avatarUrl: samplePng }),
      });
      assert.strictEqual(vendSelfRes.status, 403);
    });
  });

  describe('Credit Score, Golden Ticket Multi-Article (max 2), & Mandatory Reposo Reason', () => {
    let reposoTestLeadId;

    test('POST /api/leads persists valid usCreditScore (300-850), rejects out-of-range as null, and caps goldenTicketArticles at 2 while syncing goldenTicketArticle', async () => {
      const createRes = await fetch(`${baseUrl}/api/leads`, {
        method: 'POST',
        headers: authJsonHeaders(vendKevinToken),
        body: JSON.stringify({
          name: 'Lucia Credito Y Ticket',
          phone: '555-820-9001',
          address: '1200 Main St, Dallas, TX',
          acceptedTerms: true,
          qualification: {
            usCreditEstablished: 'yes',
            usCreditScore: 740,
            usesGoldenTicket: true,
            goldenTicketArticles: [
              'Sartén de 10 pulgadas',
              'Olla de 6 cuartos',
              'Tercer artículo extra que debe descartarse',
            ],
          },
        }),
      });
      assert.strictEqual(createRes.status, 201);
      const { lead } = await createRes.json();
      reposoTestLeadId = lead.id;

      assert.strictEqual(lead.qualification.usCreditScore, 740);
      assert.deepStrictEqual(lead.qualification.goldenTicketArticles, [
        'Sartén de 10 pulgadas',
        'Olla de 6 cuartos',
      ]);
      assert.strictEqual(
        lead.qualification.goldenTicketArticle,
        'Sartén de 10 pulgadas + Olla de 6 cuartos'
      );

      // Out-of-range credit score -> sanitized to null; duplicate articles deduplicated
      const invalidScoreRes = await fetch(`${baseUrl}/api/leads`, {
        method: 'POST',
        headers: authJsonHeaders(vendKevinToken),
        body: JSON.stringify({
          name: 'Mateo Score Invalido',
          phone: '555-820-9002',
          address: '1201 Main St, Dallas, TX',
          acceptedTerms: true,
          qualification: {
            usCreditScore: 950,
            goldenTicketArticles: ['  Licuadora Power  ', 'licuadora power', 'Extractor Max', 'Sartén Extra'],
          },
        }),
      });
      assert.strictEqual(invalidScoreRes.status, 201);
      const { lead: invalidLead } = await invalidScoreRes.json();
      assert.strictEqual(invalidLead.qualification.usCreditScore, null);
      assert.deepStrictEqual(invalidLead.qualification.goldenTicketArticles, [
        'Licuadora Power',
        'Extractor Max',
      ]);
      assert.strictEqual(
        invalidLead.qualification.goldenTicketArticle,
        'Licuadora Power + Extractor Max'
      );
    });

    test('Telemarketing not_scheduled WITHOUT reposoReason returns 400; WITH reposoReason returns 200, persists reposoReason + reposoHistory, and logs exact reason in GET /api/activity', async () => {
      // 1. Missing reposoReason -> 400
      const missingRes = await fetch(`${baseUrl}/api/leads/${reposoTestLeadId}`, {
        method: 'PATCH',
        headers: authJsonHeaders(teleKevinToken),
        body: JSON.stringify({ callOutcome: 'not_scheduled' }),
      });
      assert.strictEqual(missingRes.status, 400);
      const missingBody = await missingRes.json();
      assert.strictEqual(
        missingBody.error,
        'Debes escribir el motivo por el cual pones este prospecto en reposo (mínimo 3 caracteres).'
      );

      // 2. Too-short reposoReason (< 3 chars) -> 400
      const shortRes = await fetch(`${baseUrl}/api/leads/${reposoTestLeadId}`, {
        method: 'PATCH',
        headers: authJsonHeaders(teleKevinToken),
        body: JSON.stringify({ callOutcome: 'not_scheduled', reposoReason: '  no  ' }),
      });
      assert.strictEqual(shortRes.status, 400);

      // 3. Valid reposoReason -> 200, persisted on top-level & qualification + reposoHistory + GET /api/activity
      const exactReason = 'Cliente de viaje hasta el próximo lunes, pidió volver a llamar';
      const okRes = await fetch(`${baseUrl}/api/leads/${reposoTestLeadId}`, {
        method: 'PATCH',
        headers: authJsonHeaders(teleKevinToken),
        body: JSON.stringify({ callOutcome: 'not_scheduled', reposoReason: exactReason }),
      });
      assert.strictEqual(okRes.status, 200);
      const okBody = await okRes.json();
      assert.strictEqual(okBody.lead.callOutcome, 'not_scheduled');
      assert.strictEqual(okBody.lead.reposoReason, exactReason);
      assert.strictEqual(okBody.lead.qualification.reposoReason, exactReason);
      assert.strictEqual(Array.isArray(okBody.lead.reposoHistory), true);
      assert.strictEqual(okBody.lead.reposoHistory.length, 1);
      assert.strictEqual(okBody.lead.reposoHistory[0].reason, exactReason);
      assert.ok(okBody.lead.reposoHistory[0].by);
      assert.ok(okBody.lead.reposoHistory[0].at);

      // Verify state hydration in Líder GET /api/state
      const kevState = await fetch(`${baseUrl}/api/state`, {
        headers: { Authorization: `Bearer ${kevinToken}` },
      }).then((r) => r.json());
      const storedLead = kevState.leads.find((l) => l.id === reposoTestLeadId);
      assert.ok(storedLead);
      assert.strictEqual(storedLead.reposoReason, exactReason);
      assert.strictEqual(storedLead.reposoHistory.length, 1);
      assert.strictEqual(storedLead.reposoHistory[0].reason, exactReason);

      // Verify exact reason is logged in GET /api/activity
      const actRes = await fetch(`${baseUrl}/api/activity`, {
        headers: { Authorization: `Bearer ${kevinToken}` },
      });
      assert.strictEqual(actRes.status, 200);
      const { logs } = await actRes.json();
      const reposoLog = logs.find(
        (e) => e.action === 'telemarketing_called' && e.targetId === reposoTestLeadId
      );
      assert.ok(reposoLog, 'Expected telemarketing_called activity log');
      assert.strictEqual(reposoLog.toState, 'En Reposo');
      assert.ok(
        reposoLog.summary.includes(exactReason),
        `Expected activity summary to include exact reposoReason, got: ${reposoLog.summary}`
      );
      assert.strictEqual(reposoLog.metadata?.reposoReason, exactReason);

      // 4. Líder can also record a second reposoReason entry -> appends to reposoHistory & logs in GET /api/activity
      const leaderReason = 'Confirmado por Líder: reactivar en campaña de enero';
      const leaderReposoRes = await fetch(`${baseUrl}/api/leads/${reposoTestLeadId}`, {
        method: 'PATCH',
        headers: authJsonHeaders(kevinToken),
        body: JSON.stringify({ callOutcome: 'not_scheduled', reposoReason: leaderReason }),
      });
      assert.strictEqual(leaderReposoRes.status, 200);
      const leaderReposoBody = await leaderReposoRes.json();
      assert.strictEqual(leaderReposoBody.lead.reposoReason, leaderReason);
      assert.strictEqual(leaderReposoBody.lead.reposoHistory.length, 2);
      assert.strictEqual(leaderReposoBody.lead.reposoHistory[0].reason, exactReason);
      assert.strictEqual(leaderReposoBody.lead.reposoHistory[1].reason, leaderReason);

      const actRes2 = await fetch(`${baseUrl}/api/activity`, {
        headers: { Authorization: `Bearer ${kevinToken}` },
      });
      const { logs: logs2 } = await actRes2.json();
      const leaderLog = logs2.find(
        (e) => e.targetId === reposoTestLeadId && e.metadata?.reposoReason === leaderReason
      );
      assert.ok(leaderLog, 'Expected Líder reposoReason to be logged in GET /api/activity');
      assert.ok(leaderLog.summary.includes(leaderReason));
    });
  });

  // =========================================================================
  // 10. HOT CITA ("Agendar en Caliente"), NEUTRAL DEFAULT & APPOINTMENT TIME
  // =========================================================================
  describe('10. Agendar en Caliente, Neutral Default & Specific Appointment Time', () => {
    test('Public QR & normal manual leads enter strictly in neutral state (pending, called: false, category: none)', async () => {
      // Public QR submission
      const qrRes = await fetch(`${baseUrl}/api/leads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Lead Neutral QR',
          phone: '7865559101',
          acceptedTerms: true,
          referralCode: 'VKEV-01',
        }),
      });
      assert.strictEqual(qrRes.status, 201);
      const { lead: qrLead } = await qrRes.json();
      assert.strictEqual(qrLead.callOutcome, 'pending');
      assert.strictEqual(qrLead.called, false);
      assert.strictEqual(qrLead.category, 'none');
      assert.strictEqual(qrLead.appointmentDate, null);
      assert.strictEqual(qrLead.appointmentSlot, null);
      assert.strictEqual(qrLead.appointmentTime, null);
      assert.strictEqual(qrLead.scheduledInHot, false);

      // Normal manual prospect (scheduleNow falsy) by Vendedor
      const manualRes = await fetch(`${baseUrl}/api/leads`, {
        method: 'POST',
        headers: authJsonHeaders(vendKevinToken),
        body: JSON.stringify({
          name: 'Lead Neutral Manual',
          phone: '7865559102',
          acceptedTerms: true,
          scheduleNow: false,
          appointmentDate: '2026-12-20',
          appointmentSlot: 'tarde',
          appointmentTime: '14:30',
        }),
      });
      assert.strictEqual(manualRes.status, 201);
      const { lead: manualLead } = await manualRes.json();
      assert.strictEqual(manualLead.callOutcome, 'pending');
      assert.strictEqual(manualLead.called, false);
      assert.strictEqual(manualLead.category, 'none');
      assert.strictEqual(manualLead.appointmentDate, null);
      assert.strictEqual(manualLead.appointmentSlot, null);
      assert.strictEqual(manualLead.appointmentTime, null);
      assert.strictEqual(manualLead.scheduledInHot, false);
    });

    test('Public POST /api/leads attempting forged scheduleNow / appointmentTime / appointmentDate / appointmentSlot gets 403', async () => {
      for (const forgedPayload of [
        { scheduleNow: true, appointmentDate: '2026-12-20', appointmentSlot: 'tarde' },
        { appointmentDate: '2026-12-20' },
        { appointmentSlot: 'manana' },
        { appointmentTime: '14:30' },
        { scheduledInHot: true },
      ]) {
        const res = await fetch(`${baseUrl}/api/leads`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: 'Public Forged Hot Lead',
            phone: '7865559103',
            acceptedTerms: true,
            ...forgedPayload,
          }),
        });
        assert.strictEqual(
          res.status,
          403,
          `Expected 403 for forged public fields ${Object.keys(forgedPayload).join(', ')}`
        );
      }
    });

    test('Vendedor / Líder / AI Manager scheduleNow: true validates date/slot/time (400) and on valid payload returns 201, bypasses TMK, appears in Vendedor state, and logs Cita en caliente', async () => {
      // 1. Missing date/slot -> 400
      const missingRes = await fetch(`${baseUrl}/api/leads`, {
        method: 'POST',
        headers: authJsonHeaders(vendKevinToken),
        body: JSON.stringify({
          name: 'Hot Lead Missing Date',
          phone: '7865559110',
          acceptedTerms: true,
          scheduleNow: true,
        }),
      });
      assert.strictEqual(missingRes.status, 400);
      const missingBody = await missingRes.json();
      assert.strictEqual(
        missingBody.error,
        'Para agendar en caliente debes indicar fecha y franja horaria de la cita.'
      );

      // 2. Invalid appointmentTime -> 400
      const badTimeRes = await fetch(`${baseUrl}/api/leads`, {
        method: 'POST',
        headers: authJsonHeaders(vendKevinToken),
        body: JSON.stringify({
          name: 'Hot Lead Bad Time',
          phone: '7865559111',
          acceptedTerms: true,
          scheduleNow: true,
          appointmentDate: '2026-12-22',
          appointmentSlot: 'tarde',
          appointmentTime: '25:99',
        }),
      });
      assert.strictEqual(badTimeRes.status, 400);

      // 3. Valid Vendedor Hot Cita -> 201
      const vendHotRes = await fetch(`${baseUrl}/api/leads`, {
        method: 'POST',
        headers: authJsonHeaders(vendKevinToken),
        body: JSON.stringify({
          name: 'Cliente En Caliente Vendedor',
          phone: '7865559112',
          acceptedTerms: true,
          scheduleNow: true,
          appointmentDate: '2026-12-22',
          appointmentSlot: 'tarde',
          appointmentTime: '14:30',
        }),
      });
      assert.strictEqual(vendHotRes.status, 201);
      const { lead: vendHotLead } = await vendHotRes.json();
      assert.strictEqual(vendHotLead.callOutcome, 'scheduled');
      assert.strictEqual(vendHotLead.called, true);
      assert.ok(vendHotLead.calledAt);
      assert.ok(vendHotLead.calledBy);
      assert.ok(vendHotLead.scheduledAt);
      assert.strictEqual(vendHotLead.category, 'cita');
      assert.strictEqual(vendHotLead.appointmentDate, '2026-12-22');
      assert.strictEqual(vendHotLead.appointmentSlot, 'tarde');
      assert.strictEqual(vendHotLead.appointmentTime, '14:30');
      assert.strictEqual(vendHotLead.scheduledInHot, true);
      assert.strictEqual(vendHotLead.qualification?.appointmentTime, '14:30');
      assert.strictEqual(vendHotLead.qualification?.scheduledInHot, true);

      // Must bypass Telemarketing queue completely
      const tmkState = await fetch(`${baseUrl}/api/state`, {
        headers: { Authorization: `Bearer ${teleKevinToken}` },
      }).then((r) => r.json());
      assert.strictEqual(
        tmkState.leads.some((l) => l.id === vendHotLead.id),
        false,
        'Hot-scheduled lead must NOT appear in Telemarketing queue'
      );

      // Must appear immediately in Vendedor GET /api/state
      const vendState = await fetch(`${baseUrl}/api/state`, {
        headers: { Authorization: `Bearer ${vendKevinToken}` },
      }).then((r) => r.json());
      const foundInVend = vendState.leads.find((l) => l.id === vendHotLead.id);
      assert.ok(foundInVend, 'Hot-scheduled lead must appear immediately in Vendedor state');
      assert.strictEqual(foundInVend.category, 'cita');
      assert.strictEqual(foundInVend.scheduledInHot, true);
      assert.strictEqual(foundInVend.appointmentTime, '14:30');

      // 4. Valid Líder Hot Cita (without optional time) -> 201
      const leaderHotRes = await fetch(`${baseUrl}/api/leads`, {
        method: 'POST',
        headers: authJsonHeaders(kevinToken),
        body: JSON.stringify({
          name: 'Cliente En Caliente Lider',
          phone: '7865559113',
          acceptedTerms: true,
          referralCode: 'VKEV-01',
          scheduleNow: true,
          appointmentDate: '2026-12-23',
          appointmentSlot: 'manana',
        }),
      });
      assert.strictEqual(leaderHotRes.status, 201);
      const { lead: leaderHotLead } = await leaderHotRes.json();
      assert.strictEqual(leaderHotLead.category, 'cita');
      assert.strictEqual(leaderHotLead.scheduledInHot, true);
      assert.strictEqual(leaderHotLead.appointmentTime, null);

      // 5. Valid AI Manager Hot Cita -> 201
      const aiHotRes = await fetch(`${baseUrl}/api/leads`, {
        method: 'POST',
        headers: authJsonHeaders(aiToken),
        body: JSON.stringify({
          name: 'Cliente En Caliente AI',
          phone: '7865559114',
          acceptedTerms: true,
          leaderAccountId: kevinId,
          referralCode: 'VKEV-01',
          scheduleNow: true,
          appointmentDate: '2026-12-24',
          appointmentSlot: 'noche',
          appointmentTime: '19:15',
        }),
      });
      assert.strictEqual(aiHotRes.status, 201);
      const { lead: aiHotLead } = await aiHotRes.json();
      assert.strictEqual(aiHotLead.category, 'cita');
      assert.strictEqual(aiHotLead.scheduledInHot, true);
      assert.strictEqual(aiHotLead.appointmentTime, '19:15');
      assert.strictEqual(aiHotLead.qualification?.appointmentTime, '19:15');

      // Activity log records toState: 'Cita en caliente' with date, slot, and formatted time
      const actRes = await fetch(`${baseUrl}/api/activity`, {
        headers: { Authorization: `Bearer ${kevinToken}` },
      });
      assert.strictEqual(actRes.status, 200);
      const { logs } = await actRes.json();
      const hotLog = logs.find((e) => e.targetId === vendHotLead.id);
      assert.ok(hotLog, 'Expected activity log for hot-scheduled lead');
      assert.strictEqual(hotLog.toState, 'Cita en caliente');
      assert.ok(hotLog.summary.includes('2026-12-22'));
      assert.ok(hotLog.summary.includes('tarde'));
      assert.ok(hotLog.summary.includes('2:30 PM'));
      assert.strictEqual(hotLog.metadata?.appointmentTime, '14:30');
      assert.strictEqual(hotLog.metadata?.scheduledInHot, true);
    });

    test('Telemarketing & Líder PATCH /api/leads/:id persists appointmentTime, logs formatted time, and clears it on Reposo', async () => {
      // Create neutral prospect under KevinyKaren
      const createRes = await fetch(`${baseUrl}/api/leads`, {
        method: 'POST',
        headers: authJsonHeaders(kevinToken),
        body: JSON.stringify({
          name: 'Prospecto Hora Especifica',
          phone: '7865559120',
          acceptedTerms: true,
          referralCode: 'VKEV-01',
        }),
      });
      assert.strictEqual(createRes.status, 201);
      const { lead } = await createRes.json();

      // 1. Telemarketing malformed appointmentTime -> 400
      const tmkBadTime = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(teleKevinToken),
        body: JSON.stringify({
          callOutcome: 'scheduled',
          appointmentDate: '2026-12-26',
          appointmentSlot: 'manana',
          appointmentTime: '9am',
        }),
      });
      assert.strictEqual(tmkBadTime.status, 400);

      // 2. Telemarketing schedules with appointmentTime '09:30' -> 200
      const tmkSched = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(teleKevinToken),
        body: JSON.stringify({
          callOutcome: 'scheduled',
          appointmentDate: '2026-12-26',
          appointmentSlot: 'manana',
          appointmentTime: '09:30',
          priorityLevel: 1,
        }),
      });
      assert.strictEqual(tmkSched.status, 200);
      const tmkSchedBody = await tmkSched.json();
      assert.strictEqual(tmkSchedBody.lead.appointmentTime, '09:30');
      assert.strictEqual(tmkSchedBody.lead.qualification?.appointmentTime, '09:30');

      // Verify TMK activity log includes formatted time '9:30 AM'
      const tmkActLogs = await fetch(`${baseUrl}/api/activity`, {
        headers: { Authorization: `Bearer ${kevinToken}` },
      }).then((r) => r.json());
      const tmkLog = tmkActLogs.logs.find(
        (e) => e.action === 'telemarketing_called' && e.targetId === lead.id
      );
      assert.ok(tmkLog, 'Expected telemarketing_called log');
      assert.ok(tmkLog.summary.includes('9:30 AM'), `Expected 9:30 AM in summary, got: ${tmkLog.summary}`);
      assert.strictEqual(tmkLog.metadata?.appointmentTime, '09:30');

      // 3. Líder reschedules with new appointmentTime '18:15' -> 200
      const leaderResched = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(kevinToken),
        body: JSON.stringify({
          appointmentDate: '2026-12-27',
          appointmentSlot: 'noche',
          appointmentTime: '18:15',
        }),
      });
      assert.strictEqual(leaderResched.status, 200);
      const leaderReschedBody = await leaderResched.json();
      assert.strictEqual(leaderReschedBody.lead.appointmentTime, '18:15');
      assert.strictEqual(leaderReschedBody.lead.qualification?.appointmentTime, '18:15');

      const leaderActLogs = await fetch(`${baseUrl}/api/activity`, {
        headers: { Authorization: `Bearer ${kevinToken}` },
      }).then((r) => r.json());
      const reschedLog = leaderActLogs.logs.find(
        (e) => e.targetId === lead.id && e.metadata?.appointmentTime === '18:15'
      );
      assert.ok(reschedLog, 'Expected Líder reschedule activity log');
      assert.ok(
        reschedLog.summary.includes('6:15 PM'),
        `Expected 6:15 PM in summary, got: ${reschedLog.summary}`
      );

      // 4. Líder moves lead to Reposo (not_scheduled) -> clears appointmentTime on top-level & qualification
      const reposoRes = await fetch(`${baseUrl}/api/leads/${lead.id}`, {
        method: 'PATCH',
        headers: authJsonHeaders(kevinToken),
        body: JSON.stringify({
          callOutcome: 'not_scheduled',
          reposoReason: 'Reprogramará en enero tras regresar de viaje',
          adminPassword: KEVIN_PASS,
        }),
      });
      assert.strictEqual(reposoRes.status, 200);
      const reposoBody = await reposoRes.json();
      assert.strictEqual(reposoBody.lead.callOutcome, 'not_scheduled');
      assert.strictEqual(reposoBody.lead.appointmentDate, null);
      assert.strictEqual(reposoBody.lead.appointmentSlot, null);
      assert.strictEqual(reposoBody.lead.appointmentTime, null);
      assert.strictEqual(reposoBody.lead.qualification?.appointmentTime, null);
    });
  });

  describe('11. Lead Deletion RBAC: Líder (Own Team + Own/AI Password) vs AI Manager (Unrestricted)', () => {
    test('Líder requires own or AI Manager password to delete own leads (even locked orders), cannot delete cross-leader; AI Manager deletes any lead without password; Vendedor/TMK 403', async () => {
      // Create 3 hot-scheduled leads (locked-stage cita/orden) under KevinyKaren and 1 under AdminCiprian
      const createLeadFor = async (token, name, phone) => {
        const res = await fetch(`${baseUrl}/api/leads`, {
          method: 'POST',
          headers: authJsonHeaders(token),
          body: JSON.stringify({
            name,
            phone,
            address: '100 Test St, Orlando, FL',
            acceptedTerms: true,
            scheduleNow: true,
            appointmentDate: '2026-12-22',
            appointmentSlot: 'tarde',
            appointmentTime: '14:00',
          }),
        });
        assert.strictEqual(res.status, 201);
        return (await res.json()).lead;
      };

      const kkLead1 = await createLeadFor(kevinToken, 'Borrar KK Own Pass', '305-911-2201');
      const kkLead2 = await createLeadFor(kevinToken, 'Borrar KK AI Pass', '305-911-2202');
      const kkLead3 = await createLeadFor(kevinToken, 'Borrar AI Directo', '305-911-2203');
      const cipLead = await createLeadFor(ciprianToken, 'Borrar Ciprian Protegido', '305-911-2204');

      // 1. Vendedor & Telemarketing rejected with 403
      const vendDel = await fetch(`${baseUrl}/api/leads/${kkLead1.id}`, {
        method: 'DELETE',
        headers: authJsonHeaders(vendKevinToken),
        body: JSON.stringify({ adminPassword: KEVIN_PASS }),
      });
      assert.strictEqual(vendDel.status, 403);

      const tmkDel = await fetch(`${baseUrl}/api/leads/${kkLead1.id}`, {
        method: 'DELETE',
        headers: authJsonHeaders(teleKevinToken),
        body: JSON.stringify({ adminPassword: KEVIN_PASS }),
      });
      assert.strictEqual(tmkDel.status, 403);

      // 2. Líder without password -> 403 ADMIN_PASSWORD_REQUIRED
      const noPassRes = await fetch(`${baseUrl}/api/leads/${kkLead1.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${kevinToken}` },
      });
      assert.strictEqual(noPassRes.status, 403);
      assert.strictEqual((await noPassRes.json()).code, 'ADMIN_PASSWORD_REQUIRED');

      // 3. Líder with ANOTHER Líder's password (Ciprian's password on KevinyKaren's session) -> 403
      const wrongLeaderPassRes = await fetch(`${baseUrl}/api/leads/${kkLead1.id}`, {
        method: 'DELETE',
        headers: authJsonHeaders(kevinToken),
        body: JSON.stringify({ adminPassword: CIPRIAN_PASS }),
      });
      assert.strictEqual(wrongLeaderPassRes.status, 403);

      // 4. Líder trying to delete ANOTHER Líder's lead even with AI Manager password -> 403
      const crossLeaderRes = await fetch(`${baseUrl}/api/leads/${cipLead.id}`, {
        method: 'DELETE',
        headers: authJsonHeaders(kevinToken),
        body: JSON.stringify({ adminPassword: AI_MGR_PASS }),
      });
      assert.strictEqual(crossLeaderRes.status, 403);

      // 5. Líder deletes own lead WITH own Líder password -> 200
      const ownPassDel = await fetch(`${baseUrl}/api/leads/${kkLead1.id}`, {
        method: 'DELETE',
        headers: authJsonHeaders(kevinToken),
        body: JSON.stringify({ adminPassword: KEVIN_PASS }),
      });
      assert.strictEqual(ownPassDel.status, 200);

      // 6. Líder deletes own lead WITH AI Manager password -> 200
      const aiPassDel = await fetch(`${baseUrl}/api/leads/${kkLead2.id}`, {
        method: 'DELETE',
        headers: authJsonHeaders(kevinToken),
        body: JSON.stringify({ adminPassword: AI_MGR_PASS }),
      });
      assert.strictEqual(aiPassDel.status, 200);

      // 7. AI Manager deletes ANY lead (both KevinyKaren's and AdminCiprian's) WITHOUT any password -> 200
      const aiDirectDel1 = await fetch(`${baseUrl}/api/leads/${kkLead3.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${aiToken}` },
      });
      assert.strictEqual(aiDirectDel1.status, 200);

      const aiDirectDel2 = await fetch(`${baseUrl}/api/leads/${cipLead.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${aiToken}` },
      });
      assert.strictEqual(aiDirectDel2.status, 200);
    });
  });
});
