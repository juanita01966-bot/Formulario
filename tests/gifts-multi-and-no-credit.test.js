import test, { describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const TEST_STORE_FILE = path.join(
  os.tmpdir(),
  `royal-gifts-multi-store-${process.pid}-${Date.now()}.json`
);
const TEST_AUTH_FILE = path.join(
  os.tmpdir(),
  `royal-gifts-multi-auth-${process.pid}-${Date.now()}.json`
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
const LIDER_PASS = 'LiderMulti2026!';
const LIDER_PIN = '2468';
const TELE_PASS = 'TeleMulti2026!';
const VEND_PASS = 'VendMulti2026!';

function makeScrypt(secret) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(secret, salt, 64).toString('hex');
  return { salt, hash };
}

const liderPwd = makeScrypt(LIDER_PASS);
const liderPin = makeScrypt(LIDER_PIN);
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
      updatedAt: '2026-12-18T00:00:00.000Z',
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
          updatedAt: '2026-12-18T00:00:00.000Z',
        },
        {
          id: 'lider-multi-1',
          username: 'LiderMulti',
          displayName: 'Elena Propietaria',
          role: 'lider',
          tag: 'LIDER-MULTI',
          active: true,
          passwordSalt: liderPwd.salt,
          passwordHash: liderPwd.hash,
          pinSalt: liderPin.salt,
          pinHash: liderPin.hash,
          tokenVersion: 1,
          createdAt: '2026-11-18T00:30:00.000Z',
          updatedAt: '2026-12-18T00:00:00.000Z',
        },
        {
          id: 'tele-multi-1',
          username: 'TeleMulti',
          displayName: 'Sofia Telemarketing',
          role: 'telemarketing',
          tag: 'TELE-MULTI',
          leaderAccountId: 'default',
          active: true,
          passwordSalt: telePwd.salt,
          passwordHash: telePwd.hash,
          pinSalt: null,
          pinHash: null,
          tokenVersion: 1,
          createdAt: '2026-11-18T00:30:00.000Z',
          updatedAt: '2026-12-18T00:00:00.000Z',
        },
        {
          id: 'vend-multi-1',
          username: 'VendMulti',
          displayName: 'Carlos Vendedor',
          role: 'vendedor',
          tag: 'VEND-MULTI',
          leaderAccountId: 'default',
          active: true,
          passwordSalt: vendPwd.salt,
          passwordHash: vendPwd.hash,
          pinSalt: null,
          pinHash: null,
          tokenVersion: 1,
          createdAt: '2026-11-18T00:30:00.000Z',
          updatedAt: '2026-12-18T00:00:00.000Z',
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
  sanitizeSelectedGifts,
  sanitizeQualification,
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

let phoneSeq = 200;
function nextPhone(prefix = '305') {
  phoneSeq += 1;
  return `${prefix}612${String(phoneSeq).padStart(4, '0')}`;
}

describe('Multi-Gift Assignment & Zero Credit Google Calendar Descriptions', () => {
  let server;
  let baseUrl;
  let aiToken;
  let adminToken;
  let liderToken;
  let teleToken;
  let vendToken;
  let storeGifts = [];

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
    adminToken = (await loginPin2FA(baseUrl, 'AdminCiprian', CIPRIAN_PASS, CIPRIAN_PIN)).sessionToken;
    liderToken = (await loginPin2FA(baseUrl, 'LiderMulti', LIDER_PASS, LIDER_PIN)).sessionToken;
    teleToken = (await loginDirect(baseUrl, 'TeleMulti', TELE_PASS)).sessionToken;
    vendToken = (await loginDirect(baseUrl, 'VendMulti', VEND_PASS)).sessionToken;

    const stateRes = await fetch(`${baseUrl}/api/state`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(stateRes.status, 200);
    const stateData = await stateRes.json();
    storeGifts = (stateData.gifts || []).filter((g) => g.active);
    assert.ok(storeGifts.length >= 3, `Expected at least 3 default active gifts, got ${storeGifts.length}`);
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

  test('1. Unit: sanitizeSelectedGifts, sanitizeQualification, normalizeLeadRecord & mapLeadRow', () => {
    const catalog = [
      {
        id: 'g-1',
        name: 'Juego de Cuchillos Precision',
        visualKey: 'knife',
        subtitle: 'Acero quirúrgico alemán',
        customImageUrl: 'https://cdn.example.com/knife.jpg',
        active: true,
      },
      {
        id: 'g-2',
        name: 'Tazones Mezcladores',
        visualKey: 'bowls',
        subtitle: 'Set de 3 piezas',
        customImageUrl: null,
        active: true,
      },
      {
        id: 'g-3',
        name: 'Tabla de Bambú',
        visualKey: 'bamboo',
        subtitle: 'Madera orgánica',
        customImageUrl: '/uploads/bamboo.png',
        active: true,
      },
    ];

    // Resolves string IDs + objects, official catalog wins, deduplicates by id
    const sanitized = sanitizeSelectedGifts(
      [
        'g-2',
        { id: 'g-1', name: 'Spoofed Name', visualKey: 'pot', subtitle: 'Fake', customImageUrl: 'javascript:alert(1)' },
        'g-2',
        'unknown-id',
        { id: 'g-legacy', name: 'Regalo Legacy', visualKey: 'thermo', subtitle: 'Histórico', customImageUrl: 'javascript:alert(2)' },
        'g-3',
      ],
      catalog
    );
    assert.strictEqual(sanitized.length, 4);
    assert.deepStrictEqual(sanitized[0], {
      id: 'g-2',
      name: 'Tazones Mezcladores',
      visualKey: 'bowls',
      subtitle: 'Set de 3 piezas',
      customImageUrl: null,
    });
    assert.deepStrictEqual(sanitized[1], {
      id: 'g-1',
      name: 'Juego de Cuchillos Precision',
      visualKey: 'knife',
      subtitle: 'Acero quirúrgico alemán',
      customImageUrl: 'https://cdn.example.com/knife.jpg',
    });
    assert.deepStrictEqual(sanitized[2], {
      id: 'g-legacy',
      name: 'Regalo Legacy',
      visualKey: 'thermo',
      subtitle: 'Histórico',
      customImageUrl: null,
    });
    assert.deepStrictEqual(sanitized[3], {
      id: 'g-3',
      name: 'Tabla de Bambú',
      visualKey: 'bamboo',
      subtitle: 'Madera orgánica',
      customImageUrl: '/uploads/bamboo.png',
    });

    // Caps at 10 items max
    const fifteenItems = Array.from({ length: 15 }, (_, idx) => ({
      id: `cap-${idx}`,
      name: `Gift ${idx}`,
      visualKey: 'cutlery',
      subtitle: `Sub ${idx}`,
      customImageUrl: null,
    }));
    assert.strictEqual(sanitizeSelectedGifts(fifteenItems).length, 10);

    // sanitizeQualification preserves selectedGifts safely
    const cleanedQual = sanitizeQualification({
      whoCooks: 'ambos',
      selectedGifts: sanitized.slice(0, 2),
    });
    assert.strictEqual(cleanedQual.whoCooks, 'ambos');
    assert.strictEqual(cleanedQual.selectedGifts.length, 2);
    assert.strictEqual(cleanedQual.selectedGifts[0].id, 'g-2');

    // normalizeLeadRecord mirrors qualification.selectedGifts to top-level selectedGifts
    const normalizedMulti = normalizeLeadRecord({
      id: 'lead-u1',
      name: 'Multi Test',
      phone: '3051112222',
      giftId: 'g-2',
      giftName: 'Tazones Mezcladores',
      giftVisualKey: 'bowls',
      qualification: { selectedGifts: sanitized.slice(0, 2) },
    });
    assert.strictEqual(normalizedMulti.selectedGifts.length, 2);
    assert.strictEqual(normalizedMulti.qualification.selectedGifts.length, 2);

    // Legacy single-gift lead stays 100% backward-compatible
    const normalizedLegacy = normalizeLeadRecord({
      id: 'lead-legacy',
      name: 'Legacy Lead',
      phone: '3051113333',
      giftId: 'g-1',
      giftName: 'Juego de Cuchillos Precision',
      giftVisualKey: 'knife',
      qualification: { whoCooks: 'usted' },
    });
    assert.strictEqual(normalizedLegacy.selectedGifts, null);
    assert.strictEqual(normalizedLegacy.giftId, 'g-1');
    assert.strictEqual(normalizedLegacy.giftName, 'Juego de Cuchillos Precision');
    assert.strictEqual(normalizedLegacy.giftVisualKey, 'knife');

    // mapLeadRow mirrors qualification.selectedGifts
    const mapped = mapLeadRow({
      id: 'lead-row-1',
      name: 'Row Multi',
      phone: '3051114444',
      address: 'Miami',
      accepted_terms: true,
      gift_id: 'g-2',
      gift_name: 'Tazones Mezcladores',
      gift_visual_key: 'bowls',
      claim_code: 'RP-1001',
      qualification: {
        whoCooks: 'pareja',
        selectedGifts: sanitized.slice(0, 2),
      },
      created_at: '2026-12-18T10:00:00.000Z',
    });
    assert.strictEqual(mapped.selectedGifts.length, 2);
    assert.strictEqual(mapped.selectedGifts[1].id, 'g-1');
    assert.strictEqual(mapped.qualification.selectedGifts.length, 2);
  });

  test('2. POST /api/leads manual creation with 3 selectedGiftIds (deduplicated) sets primary gift to #1 and persists all 3', async () => {
    const [g1, g2, g3] = storeGifts;
    const res = await fetch(`${baseUrl}/api/leads`, {
      method: 'POST',
      headers: authJsonHeaders(vendToken),
      body: JSON.stringify({
        name: 'Maria Multi Regalos',
        phone: nextPhone(),
        address: '1200 Brickell Ave, Miami, FL',
        acceptedTerms: true,
        selectedGiftIds: [g2.id, g1.id, g2.id, g3.id],
        qualification: {
          whoCooks: 'ambos',
          householdWorkStatus: 'ambos',
          waterSource: 'compran',
        },
      }),
    });
    assert.strictEqual(res.status, 201);
    const data = await res.json();
    const lead = data.lead;

    // Primary gift fields synced to #1 selected gift (g2)
    assert.strictEqual(lead.giftId, g2.id);
    assert.strictEqual(lead.giftName, g2.name);
    assert.strictEqual(lead.giftVisualKey, g2.visualKey);

    // Full deduplicated array persisted in BOTH lead.selectedGifts and lead.qualification.selectedGifts
    assert.ok(Array.isArray(lead.selectedGifts));
    assert.strictEqual(lead.selectedGifts.length, 3);
    assert.deepStrictEqual(
      lead.selectedGifts.map((g) => g.id),
      [g2.id, g1.id, g3.id]
    );
    assert.deepStrictEqual(
      lead.selectedGifts.map((g) => g.name),
      [g2.name, g1.name, g3.name]
    );
    assert.deepStrictEqual(lead.qualification.selectedGifts, lead.selectedGifts);
  });

  test('3. POST /api/leads manual creation with 1 gift (selectedGiftIds AND legacy single giftId) works seamlessly', async () => {
    const [g1, g2] = storeGifts;

    // 3a. Single selectedGiftIds
    const resSingleArr = await fetch(`${baseUrl}/api/leads`, {
      method: 'POST',
      headers: authJsonHeaders(adminToken),
      body: JSON.stringify({
        name: 'Pedro Un Regalo Array',
        phone: nextPhone(),
        address: 'Miami Beach, FL',
        acceptedTerms: true,
        selectedGiftIds: [g1.id],
      }),
    });
    assert.strictEqual(resSingleArr.status, 201);
    const leadArr = (await resSingleArr.json()).lead;
    assert.strictEqual(leadArr.giftId, g1.id);
    assert.strictEqual(leadArr.giftName, g1.name);
    assert.strictEqual(leadArr.selectedGifts.length, 1);
    assert.strictEqual(leadArr.selectedGifts[0].id, g1.id);
    assert.strictEqual(leadArr.qualification.selectedGifts.length, 1);

    // 3b. Legacy single giftId only
    const resLegacyId = await fetch(`${baseUrl}/api/leads`, {
      method: 'POST',
      headers: authJsonHeaders(adminToken),
      body: JSON.stringify({
        name: 'Laura Un Regalo Legacy',
        phone: nextPhone(),
        address: 'Coral Gables, FL',
        acceptedTerms: true,
        giftId: g2.id,
      }),
    });
    assert.strictEqual(resLegacyId.status, 201);
    const leadLegacy = (await resLegacyId.json()).lead;
    assert.strictEqual(leadLegacy.giftId, g2.id);
    assert.strictEqual(leadLegacy.giftName, g2.name);
    assert.strictEqual(leadLegacy.selectedGifts.length, 1);
    assert.strictEqual(leadLegacy.selectedGifts[0].id, g2.id);
    assert.strictEqual(leadLegacy.qualification.selectedGifts[0].id, g2.id);

    // 3c. Explicit empty selectedGiftIds: [] (0 gifts selected)
    const resZero = await fetch(`${baseUrl}/api/leads`, {
      method: 'POST',
      headers: authJsonHeaders(adminToken),
      body: JSON.stringify({
        name: 'Diego Sin Regalo',
        phone: nextPhone(),
        address: 'Doral, FL',
        acceptedTerms: true,
        selectedGiftIds: [],
      }),
    });
    assert.strictEqual(resZero.status, 201);
    const leadZero = (await resZero.json()).lead;
    assert.strictEqual(leadZero.giftId, null);
    assert.strictEqual(leadZero.giftName, null);
    assert.strictEqual(leadZero.selectedGifts, null);
  });

  test('4. PATCH /api/leads/:id/details adds, changes, preserves when omitted, and clears multiple gifts', async () => {
    const [g1, g2, g3] = storeGifts;
    const phone = nextPhone();

    // Create initial lead with 1 gift
    const createRes = await fetch(`${baseUrl}/api/leads`, {
      method: 'POST',
      headers: authJsonHeaders(adminToken),
      body: JSON.stringify({
        name: 'Edit Multi Gift',
        phone,
        address: '100 Main St',
        acceptedTerms: true,
        selectedGiftIds: [g1.id],
        qualification: { whoCooks: 'usted' },
      }),
    });
    assert.strictEqual(createRes.status, 201);
    const createdLead = (await createRes.json()).lead;
    assert.strictEqual(createdLead.selectedGifts.length, 1);

    // 4a. Add 2nd & 3rd gifts and reorder (g3 becomes primary!)
    const editMultiRes = await fetch(`${baseUrl}/api/leads/${createdLead.id}/details`, {
      method: 'PATCH',
      headers: authJsonHeaders(adminToken),
      body: JSON.stringify({
        name: 'Edit Multi Gift',
        phone,
        address: '100 Main St',
        selectedGiftIds: [g3.id, g1.id, g2.id, g3.id],
      }),
    });
    assert.strictEqual(editMultiRes.status, 200);
    const editedMulti = (await editMultiRes.json()).lead;
    assert.strictEqual(editedMulti.giftId, g3.id);
    assert.strictEqual(editedMulti.giftName, g3.name);
    assert.strictEqual(editedMulti.giftVisualKey, g3.visualKey);
    assert.deepStrictEqual(
      editedMulti.selectedGifts.map((g) => g.id),
      [g3.id, g1.id, g2.id]
    );
    assert.deepStrictEqual(
      editedMulti.qualification.selectedGifts.map((g) => g.id),
      [g3.id, g1.id, g2.id]
    );

    // 4b. Edit other fields while OMITTING gift fields -> preserves existing selectedGifts!
    const editOmitRes = await fetch(`${baseUrl}/api/leads/${createdLead.id}/details`, {
      method: 'PATCH',
      headers: authJsonHeaders(adminToken),
      body: JSON.stringify({
        name: 'Edit Multi Gift Renombrado',
        phone,
        address: '200 Updated Ave',
        qualification: { whoCooks: 'ambos' },
      }),
    });
    assert.strictEqual(editOmitRes.status, 200);
    const editedOmit = (await editOmitRes.json()).lead;
    assert.strictEqual(editedOmit.name, 'Edit Multi Gift Renombrado');
    assert.strictEqual(editedOmit.qualification.whoCooks, 'ambos');
    assert.strictEqual(editedOmit.giftId, g3.id);
    assert.deepStrictEqual(
      editedOmit.selectedGifts.map((g) => g.id),
      [g3.id, g1.id, g2.id]
    );
    assert.deepStrictEqual(
      editedOmit.qualification.selectedGifts.map((g) => g.id),
      [g3.id, g1.id, g2.id]
    );

    // 4c. Public quiz PATCH on this lead NEVER strips selectedGifts!
    const quizPatchRes = await fetch(`${baseUrl}/api/leads/${createdLead.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        qualification: {
          whoCooks: 'pareja',
          waterSource: 'llave',
        },
      }),
    });
    assert.strictEqual(quizPatchRes.status, 200);
    const quizPatched = (await quizPatchRes.json()).lead;
    assert.strictEqual(quizPatched.qualification.waterSource, 'llave');
    assert.deepStrictEqual(
      quizPatched.selectedGifts.map((g) => g.id),
      [g3.id, g1.id, g2.id]
    );
    assert.deepStrictEqual(
      quizPatched.qualification.selectedGifts.map((g) => g.id),
      [g3.id, g1.id, g2.id]
    );

    // 4d. Clear all gifts explicitly via selectedGiftIds: []
    const clearRes = await fetch(`${baseUrl}/api/leads/${createdLead.id}/details`, {
      method: 'PATCH',
      headers: authJsonHeaders(adminToken),
      body: JSON.stringify({
        name: 'Edit Multi Gift Renombrado',
        phone,
        address: '200 Updated Ave',
        selectedGiftIds: [],
      }),
    });
    assert.strictEqual(clearRes.status, 200);
    const cleared = (await clearRes.json()).lead;
    assert.strictEqual(cleared.giftId, null);
    assert.strictEqual(cleared.giftName, null);
    assert.strictEqual(cleared.giftVisualKey, null);
    assert.strictEqual(cleared.selectedGifts, null);
    assert.strictEqual(cleared.qualification.selectedGifts, null);
  });

  test('5. GET /api/state visibility across all 5 roles (vendedor, telemarketing, admin, lider, ai_manager) returns selectedGifts', async () => {
    const [g1, g2, g3] = storeGifts;

    // Lead created by vendedor (under leader 'default') with 3 gifts -> visible to vendedor, telemarketing, admin, ai_manager
    const vendLeadRes = await fetch(`${baseUrl}/api/leads`, {
      method: 'POST',
      headers: authJsonHeaders(vendToken),
      body: JSON.stringify({
        name: 'Visibilidad Roles Multi',
        phone: nextPhone(),
        address: 'Miami Gardens, FL',
        acceptedTerms: true,
        selectedGiftIds: [g1.id, g2.id, g3.id],
      }),
    });
    assert.strictEqual(vendLeadRes.status, 201);
    const vendLead = (await vendLeadRes.json()).lead;

    // Lead created by lider ('lider-multi-1') with 2 gifts -> visible to lider & ai_manager
    const liderLeadRes = await fetch(`${baseUrl}/api/leads`, {
      method: 'POST',
      headers: authJsonHeaders(liderToken),
      body: JSON.stringify({
        name: 'Visibilidad Lider Multi',
        phone: nextPhone(),
        address: 'Kendall, FL',
        acceptedTerms: true,
        selectedGiftIds: [g2.id, g3.id],
      }),
    });
    assert.strictEqual(liderLeadRes.status, 201);
    const liderLead = (await liderLeadRes.json()).lead;

    const checks = [
      { role: 'vendedor', token: vendToken, targetId: vendLead.id, expectedIds: [g1.id, g2.id, g3.id] },
      { role: 'telemarketing', token: teleToken, targetId: vendLead.id, expectedIds: [g1.id, g2.id, g3.id] },
      { role: 'admin', token: adminToken, targetId: vendLead.id, expectedIds: [g1.id, g2.id, g3.id] },
      { role: 'lider', token: liderToken, targetId: liderLead.id, expectedIds: [g2.id, g3.id] },
      { role: 'ai_manager', token: aiToken, targetId: vendLead.id, expectedIds: [g1.id, g2.id, g3.id] },
    ];

    for (const check of checks) {
      const stateRes = await fetch(`${baseUrl}/api/state`, {
        headers: { Authorization: `Bearer ${check.token}` },
      });
      assert.strictEqual(stateRes.status, 200, `Expected 200 for role ${check.role}`);
      const state = await stateRes.json();
      const found = (state.leads || []).find((l) => l.id === check.targetId);
      assert.ok(found, `Expected lead ${check.targetId} to be visible for role ${check.role}`);
      assert.ok(
        Array.isArray(found.selectedGifts),
        `Expected selectedGifts array for role ${check.role}`
      );
      assert.deepStrictEqual(
        found.selectedGifts.map((g) => g.id),
        check.expectedIds,
        `Mismatch selectedGifts for role ${check.role}`
      );
      assert.deepStrictEqual(
        found.qualification?.selectedGifts?.map((g) => g.id),
        check.expectedIds,
        `Mismatch qualification.selectedGifts for role ${check.role}`
      );
    }
  });

  test('6. buildGoogleCalendarEventPayload lists all assigned gifts and contains ZERO Crédito text even with legacy DB credit fields', () => {
    const multiPayload = buildGoogleCalendarEventPayload(
      {
        id: 'lead-gcal-multi',
        name: 'Ana GCal Multi',
        phone: '305-555-8899',
        address: '450 Alton Rd, Miami Beach, FL',
        claimCode: 'RP-9988',
        giftId: 'g-1',
        giftName: 'Juego de Cuchillos Precision',
        selectedGifts: [
          {
            id: 'g-1',
            name: 'Juego de Cuchillos Precision',
            visualKey: 'knife',
            subtitle: 'Acero alemán',
            customImageUrl: null,
          },
          {
            id: 'g-2',
            name: 'Tazones Mezcladores',
            visualKey: 'bowls',
            subtitle: 'Set 3 piezas',
            customImageUrl: null,
          },
          {
            id: 'g-3',
            name: 'Tabla de Bambú',
            visualKey: 'bamboo',
            subtitle: 'Orgánica',
            customImageUrl: null,
          },
        ],
        appointmentDate: '2026-12-22',
        appointmentSlot: 'tarde',
        appointmentTime: '16:30',
        priorityLevel: 1,
        qualification: {
          whoCooks: 'ambos',
          householdWorkStatus: 'ambos',
          waterSource: 'compran',
          // Legacy DB fields preserved in storage (zero data loss) — must NEVER appear in GCal description
          usCreditEstablished: 'yes',
          usCreditLabel: 'Sí, crédito establecido en EE. UU.',
          usCreditScore: 780,
          telemarketingRating: 5,
        },
      },
      { calendarId: 'cal-primary', reminderMinutes: 30 },
      [],
      []
    );

    assert.ok(
      multiPayload.description.includes(
        'Regalo(s): Juego de Cuchillos Precision, Tazones Mezcladores, Tabla de Bambú'
      ),
      `Expected all 3 gifts in GCal description, got:\n${multiPayload.description}`
    );
    assert.ok(
      !/cr[eé]dito/i.test(multiPayload.description),
      `GCal description must NOT contain any Crédito text, got:\n${multiPayload.description}`
    );
    assert.ok(
      !multiPayload.description.includes('Score:'),
      `GCal description must NOT contain credit Score line, got:\n${multiPayload.description}`
    );
    assert.ok(
      !multiPayload.description.includes('780'),
      `GCal description must NOT leak legacy usCreditScore, got:\n${multiPayload.description}`
    );
    // Operational qualification fields remain intact
    assert.ok(multiPayload.description.includes('Cocina: ambos'));
    assert.ok(multiPayload.description.includes('Trabajo hogar: Trabajan los dos'));
    assert.ok(multiPayload.description.includes('Agua: Compran agua'));
    assert.ok(multiPayload.description.includes('Calificación TM: ★ 5/5'));

    // Legacy single-gift lead fallback (no selectedGifts, only giftName)
    const legacyPayload = buildGoogleCalendarEventPayload(
      {
        id: 'lead-gcal-legacy',
        name: 'Roberto Legacy Gift',
        phone: '305-555-1122',
        address: 'Doral, FL',
        giftId: 'g-legacy',
        giftName: 'Set de Ollas Clásico',
        selectedGifts: null,
        appointmentDate: '2026-12-23',
        appointmentSlot: 'manana',
        qualification: {
          usCreditLabel: 'Sin historial de crédito en EE. UU.',
          usCreditScore: 620,
        },
      },
      { calendarId: 'cal-primary', reminderMinutes: 30 },
      [],
      []
    );
    assert.ok(
      legacyPayload.description.includes('Regalo(s): Set de Ollas Clásico'),
      `Expected fallback giftName in GCal description, got:\n${legacyPayload.description}`
    );
    assert.ok(!/cr[eé]dito/i.test(legacyPayload.description));
    assert.ok(!legacyPayload.description.includes('Score:'));
  });
});
