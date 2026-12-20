import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

process.env.NODE_ENV = 'test';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..');

const {
  DEFAULT_GIFTS,
  EXTENDED_GIFTS_V1,
  DEFAULT_GIFT_PROBABILITY,
  sanitizeGiftProbability,
  normalizeGiftRecord,
  normalizeLeadRecord,
  pickWeightedGift,
  isMissingColumnError,
  supabaseWriteWithOptionalColumns,
  computeExtendedGiftsSeed,
  ensureExtendedGiftsSeededSupabase,
  mapGiftRow,
  mapLeadRow,
  memoryGiftProbabilities,
  memoryLeadPromoStates,
} = await import('../server/index.js');

describe('Gift Probability Sanitization, Weighted Draw & Supabase Compatibility', () => {
  test('sanitizeGiftProbability handles defaults, clamping, rounding, and invalid inputs', () => {
    assert.strictEqual(DEFAULT_GIFT_PROBABILITY, 10);

    // Missing / invalid inputs fall back to default 10 (or provided fallback)
    for (const invalid of [undefined, null, '', '   ', true, false, {}, [], NaN, Infinity, -Infinity, 'abc']) {
      assert.strictEqual(
        sanitizeGiftProbability(invalid),
        10,
        `Expected default 10 for ${String(invalid)}`
      );
      assert.strictEqual(
        sanitizeGiftProbability(invalid, 11.1),
        11.1,
        `Expected custom fallback 11.1 for ${String(invalid)}`
      );
    }

    // Zero & negative clamping (must preserve +0, never -0)
    assert.ok(Object.is(sanitizeGiftProbability(0), 0));
    assert.ok(Object.is(sanitizeGiftProbability('0'), 0));
    assert.ok(Object.is(sanitizeGiftProbability(-0), 0));
    assert.ok(Object.is(sanitizeGiftProbability(-5), 0));
    assert.ok(Object.is(sanitizeGiftProbability('-0.01'), 0));

    // Decimal rounding to 2 decimal places and 100+ weights allowed
    assert.strictEqual(sanitizeGiftProbability(11.1), 11.1);
    assert.strictEqual(sanitizeGiftProbability(11.116), 11.12);
    assert.strictEqual(sanitizeGiftProbability(' 25.555 '), 25.56);
    assert.strictEqual(sanitizeGiftProbability(150), 150);
    assert.strictEqual(sanitizeGiftProbability(250.349), 250.35);
  });

  test('normalizeGiftRecord supplies fallback probability 10 for older records and sanitizes existing values', () => {
    const legacyGift = { id: 'legacy-1', name: 'Legacy Gift', active: true };
    const normalizedLegacy = normalizeGiftRecord(legacyGift);
    assert.strictEqual(normalizedLegacy.probability, 10);

    const zeroGift = { id: 'zero-1', name: 'Zero Weight Gift', active: true, probability: 0 };
    assert.strictEqual(normalizeGiftRecord(zeroGift).probability, 0);

    const negativeGift = { id: 'neg-1', name: 'Negative Gift', active: true, probability: -12.4 };
    assert.strictEqual(normalizeGiftRecord(negativeGift).probability, 0);

    const seededGift = { id: 'seed-1', name: 'Seed Gift', active: true, probability: 11.1 };
    assert.strictEqual(normalizeGiftRecord(seededGift).probability, 11.1);
  });

  test('pickWeightedGift strictly excludes 0-weight gifts when positive weights exist and falls back cleanly if all are 0', () => {
    assert.strictEqual(pickWeightedGift([]), null);

    const skewed = [
      { id: 'disabled-weight', probability: 0 },
      { id: 'only-eligible', probability: 50 },
      { id: 'also-zero', probability: -5 },
    ];
    for (let i = 0; i < 300; i += 1) {
      const picked = pickWeightedGift(skewed);
      assert.strictEqual(picked?.id, 'only-eligible');
    }

    const allZero = [
      { id: 'zero-a', probability: 0 },
      { id: 'zero-b', probability: 0 },
    ];
    const seen = new Set();
    for (let i = 0; i < 200; i += 1) {
      const picked = pickWeightedGift(allZero);
      assert.ok(picked && (picked.id === 'zero-a' || picked.id === 'zero-b'));
      seen.add(picked.id);
    }
    assert.strictEqual(seen.size, 2, 'All-zero fallback should uniformly draw across all gifts');

    const weighted = [
      { id: 'rare', probability: 5 },
      { id: 'common', probability: 95 },
    ];
    let commonCount = 0;
    for (let i = 0; i < 500; i += 1) {
      if (pickWeightedGift(weighted)?.id === 'common') {
        commonCount += 1;
      }
    }
    assert.ok(commonCount > 400, `Expected common gift to dominate weighted draws, got ${commonCount}/500`);
  });

  test('supabaseWriteWithOptionalColumns strips missing probability column gracefully on PostgREST/Postgres errors', async () => {
    // 1. PGRST204 schema cache error for probability only
    const calls1 = [];
    await supabaseWriteWithOptionalColumns(
      'gifts',
      'POST',
      { Prefer: 'return=minimal' },
      { id: 'g-1', name: 'Regalo', usage_tip: 'Tip', probability: 25 },
      ['usage_tip', 'probability'],
      async (_path, init) => {
        const body = JSON.parse(init.body);
        calls1.push(body);
        if ('probability' in body) {
          const err = new Error("Could not find the 'probability' column of 'gifts' in the schema cache");
          err.code = 'PGRST204';
          throw err;
        }
        return null;
      }
    );
    assert.strictEqual(calls1.length, 2);
    assert.strictEqual(calls1[0].probability, 25);
    assert.strictEqual('probability' in calls1[1], false);
    assert.strictEqual(calls1[1].usage_tip, 'Tip');

    // 2. Both probability (42703) and usage_tip (PGRST204) missing on array payload
    const calls2 = [];
    await supabaseWriteWithOptionalColumns(
      'gifts',
      'POST',
      { Prefer: 'resolution=merge-duplicates,return=minimal' },
      [{ id: 'g-2', name: 'Regalo 2', usage_tip: 'Tip 2', probability: 11.1 }],
      ['usage_tip', 'probability'],
      async (_path, init) => {
        const rows = JSON.parse(init.body);
        calls2.push(rows);
        if ('probability' in rows[0]) {
          const err = new Error('column "probability" of relation "gifts" does not exist');
          err.code = '42703';
          throw err;
        }
        if ('usage_tip' in rows[0]) {
          const err = new Error("Could not find the 'usage_tip' column of 'gifts' in the schema cache");
          err.code = 'PGRST204';
          throw err;
        }
        return null;
      }
    );
    assert.strictEqual(calls2.length, 3);
    assert.deepStrictEqual(Object.keys(calls2[2][0]).sort(), ['id', 'name']);

    // 3. Unrelated database error is NOT swallowed
    assert.strictEqual(
      isMissingColumnError({ code: '42501', message: 'permission denied for table gifts' }, ['probability']),
      false
    );
    await assert.rejects(
      () =>
        supabaseWriteWithOptionalColumns(
          'gifts',
          'PATCH',
          {},
          { name: 'Regalo', probability: 10 },
          ['usage_tip', 'probability'],
          async () => {
            const err = new Error('permission denied for table gifts');
            err.code = '42501';
            throw err;
          }
        ),
      /permission denied/
    );
  });

  test('mapGiftRow maps numeric/string probabilities and falls back cleanly when Supabase column is missing', () => {
    memoryGiftProbabilities.clear();

    assert.strictEqual(
      mapGiftRow({ id: 'g-num', name: 'Num', probability: 11.1, active: true }).probability,
      11.1
    );
    assert.strictEqual(
      mapGiftRow({ id: 'g-str', name: 'Str', probability: '22.256', active: true }).probability,
      22.26
    );
    assert.strictEqual(
      mapGiftRow({ id: 'g-zero', name: 'Zero', probability: '0', active: true }).probability,
      0
    );

    // Missing column without memory cache defaults to 10
    assert.strictEqual(
      mapGiftRow({ id: 'g-legacy', name: 'Legacy', active: true }).probability,
      10
    );

    // Missing column WITH memory fallback returns cached value
    memoryGiftProbabilities.set('g-cached', 37.5);
    assert.strictEqual(
      mapGiftRow({ id: 'g-cached', name: 'Cached', active: true }).probability,
      37.5
    );
    memoryGiftProbabilities.clear();
  });

  test('mapLeadRow, normalizeLeadRecord, and supabaseWriteWithOptionalColumns handle missing promo_code_invalidated columns cleanly', async () => {
    memoryLeadPromoStates.clear();

    const legacyCita = mapLeadRow({
      id: 'lead-legacy-cita',
      name: 'Legacy',
      phone: '555-0001',
      claim_code: 'OTN-1111',
      called: true,
      category: 'cita',
      qualification: { score: 80, tier: 'alto', cedeGoldenTicket: true },
      created_at: '2026-11-18T00:00:00.000Z',
    });
    assert.strictEqual(legacyCita.promoCodeInvalidated, true);
    assert.strictEqual(legacyCita.callOutcome, 'scheduled');
    assert.strictEqual(legacyCita.sellerLocked, false);
    assert.strictEqual(legacyCita.qualification?.cedeGoldenTicket, true);

    const legacyNone = mapLeadRow({
      id: 'lead-legacy-none',
      name: 'Legacy None',
      phone: '555-0002',
      claim_code: 'OTN-2222',
      called: false,
      category: 'none',
      created_at: '2026-11-18T00:00:00.000Z',
    });
    assert.strictEqual(legacyNone.promoCodeInvalidated, false);
    assert.strictEqual(legacyNone.promoCodeInvalidatedAt, null);
    assert.strictEqual(legacyNone.callOutcome, 'pending');

    memoryLeadPromoStates.set('lead-mem', {
      promoCodeInvalidated: true,
      promoCodeInvalidatedAt: '2026-11-18T12:00:00.000Z',
    });
    const memMapped = mapLeadRow({
      id: 'lead-mem',
      name: 'Mem Lead',
      phone: '555-0003',
      claim_code: 'OTN-3333',
      called: true,
      category: 'none',
      created_at: '2026-11-18T00:00:00.000Z',
    });
    assert.strictEqual(memMapped.promoCodeInvalidated, true);
    assert.strictEqual(memMapped.promoCodeInvalidatedAt, '2026-11-18T12:00:00.000Z');
    memoryLeadPromoStates.clear();

    const normalizedLocal = normalizeLeadRecord({
      id: 'local-1',
      name: 'Local',
      phone: '555-0004',
      category: 'demo',
      createdAt: '2026-11-18T00:00:00.000Z',
    });
    assert.strictEqual(normalizedLocal.promoCodeInvalidated, true);

    const patchCalls = [];
    await supabaseWriteWithOptionalColumns(
      'leads?id=eq.lead-1',
      'PATCH',
      { Prefer: 'return=minimal' },
      {
        name: 'Test',
        category: 'cita',
        promo_code_invalidated: true,
        promo_code_invalidated_at: '2026-11-18T12:00:00.000Z',
      },
      ['promo_code_invalidated', 'promo_code_invalidated_at'],
      async (_path, init) => {
        const body = JSON.parse(init.body);
        patchCalls.push(body);
        if ('promo_code_invalidated' in body) {
          const err = new Error(
            "Could not find the 'promo_code_invalidated' column of 'leads' in the schema cache"
          );
          err.code = 'PGRST204';
          throw err;
        }
        if ('promo_code_invalidated_at' in body) {
          const err = new Error('column "promo_code_invalidated_at" of relation "leads" does not exist');
          err.code = '42703';
          throw err;
        }
        return null;
      }
    );
    assert.strictEqual(patchCalls.length, 3);
    assert.deepStrictEqual(Object.keys(patchCalls[2]).sort(), ['category', 'name']);
  });

  test('defaultStore.json, DEFAULT_GIFTS, and supabase/schema.sql define 9 active original gifts + 4 inactive extended gifts, randomizeGifts true, and lead promo columns', () => {
    const EXPECTED_ORIGINAL_PROBABILITIES = {
      'gift-utensil-holder': 30,
      'gift-bowls-3': 30,
      'gift-utensils-6': 30,
      'gift-icecream-2': 30,
      'gift-mugs-2': 30,
      'gift-bamboo-large': 5,
      'gift-warmer-pro': 10,
      'gift-santoku-5': 5,
      'gift-cleaver-7': 3,
    };
    const EXPECTED_EXTENDED_IDS = [
      'gift-whistling-kettle',
      'gift-gourmet-skillet',
      'gift-kitchen-shears',
      'gift-steel-colander',
    ];

    const defaultStore = JSON.parse(
      fs.readFileSync(path.join(PROJECT_ROOT, 'src', 'shared', 'defaultStore.json'), 'utf8')
    );
    assert.strictEqual(defaultStore.settings.randomizeGifts, true);
    assert.strictEqual(defaultStore.gifts.length, 13);
    assert.strictEqual(DEFAULT_GIFTS.length, 13);
    assert.strictEqual(EXTENDED_GIFTS_V1.length, 4);
    assert.deepStrictEqual(
      EXTENDED_GIFTS_V1.map((g) => g.id),
      EXPECTED_EXTENDED_IDS
    );

    const activeOriginals = defaultStore.gifts.filter((g) => g.id in EXPECTED_ORIGINAL_PROBABILITIES);
    const extendedGifts = defaultStore.gifts.filter((g) => EXPECTED_EXTENDED_IDS.includes(g.id));
    assert.strictEqual(activeOriginals.length, 9);
    assert.strictEqual(extendedGifts.length, 4);

    for (const gift of activeOriginals) {
      assert.strictEqual(gift.active, true, `Original gift ${gift.id} must remain active`);
      assert.strictEqual(
        gift.probability,
        EXPECTED_ORIGINAL_PROBABILITIES[gift.id],
        `Seeded gift ${gift.id} must have probability ${EXPECTED_ORIGINAL_PROBABILITIES[gift.id]}`
      );
    }
    for (const gift of extendedGifts) {
      assert.strictEqual(gift.active, false, `Extended gift ${gift.id} must default to active: false`);
      assert.strictEqual(gift.probability, 0, `Extended gift ${gift.id} must default to probability: 0`);
      assert.match(gift.customImageUrl, /^\/sin%20fondo\/royal-[a-z-]+\.png$/);
    }

    // Verify server DEFAULT_GIFTS mirrors defaultStore.json 1:1
    assert.deepStrictEqual(
      DEFAULT_GIFTS.map((g) => ({
        id: g.id,
        name: g.name,
        customImageUrl: g.customImageUrl,
        active: g.active,
        probability: g.probability,
      })),
      defaultStore.gifts.map((g) => ({
        id: g.id,
        name: g.name,
        customImageUrl: g.customImageUrl,
        active: g.active,
        probability: g.probability,
      }))
    );

    const schemaSql = fs.readFileSync(path.join(PROJECT_ROOT, 'supabase', 'schema.sql'), 'utf8');
    assert.match(schemaSql, /probability\s+numeric\s+not\s+null\s+default\s+11\.1/i);
    assert.match(
      schemaSql,
      /alter\s+table\s+public\.gifts\s+add\s+column\s+if\s+not\s+exists\s+probability\s+numeric\s+not\s+null\s+default\s+11\.1/i
    );
    assert.match(schemaSql, /on\s+conflict\s*\(\s*id\s*\)\s*do\s+nothing/i);
    assert.match(schemaSql, /promo_code_invalidated\s+boolean\s+not\s+null\s+default\s+false/i);
    assert.match(schemaSql, /promo_code_invalidated_at\s+timestamptz/i);
    assert.match(
      schemaSql,
      /alter\s+table\s+public\.leads\s+add\s+column\s+if\s+not\s+exists\s+promo_code_invalidated\s+boolean\s+not\s+null\s+default\s+false/i
    );
    assert.match(
      schemaSql,
      /alter\s+table\s+public\.leads\s+add\s+column\s+if\s+not\s+exists\s+promo_code_invalidated_at\s+timestamptz/i
    );
    assert.match(schemaSql, /create\s+or\s+replace\s+function\s+public\.dsb_verify_admin_password/i);
  });

  test('computeExtendedGiftsSeed and ensureExtendedGiftsSeededSupabase perform one-time non-destructive seeding and respect deletions', async () => {
    const legacyGifts = DEFAULT_GIFTS.slice(0, 9).map((g, idx) => ({
      ...g,
      probability: idx === 0 ? 77.5 : g.probability,
    }));

    // 1. Legacy store without seededExtendedGiftsV1 gets all 4 missing gifts appended with active: false, probability: 0
    const first = computeExtendedGiftsSeed({
      settings: { processControls: { publicFormEnabled: true } },
      gifts: legacyGifts,
    });
    assert.strictEqual(first.seeded, true);
    assert.strictEqual(first.missingGifts.length, 4);
    assert.strictEqual(first.nextGifts.length, 13);
    assert.strictEqual(first.nextGifts[0].probability, 77.5, 'Existing gift probability must remain untouched');
    assert.strictEqual(first.nextProcessControls.seededExtendedGiftsV1, true);
    assert.strictEqual(first.nextProcessControls.publicFormEnabled, true);
    for (const added of first.missingGifts) {
      assert.strictEqual(added.active, false);
      assert.strictEqual(added.probability, 0);
    }

    // 2. Partial store (1 of the 4 already exists with custom edits) only appends the remaining 3
    const partialStore = {
      settings: { processControls: {} },
      gifts: [
        ...legacyGifts,
        {
          ...EXTENDED_GIFTS_V1[0],
          name: 'Tetera Personalizada',
          active: true,
          probability: 15,
        },
      ],
    };
    const partialSeed = computeExtendedGiftsSeed(partialStore);
    assert.strictEqual(partialSeed.seeded, true);
    assert.strictEqual(partialSeed.missingGifts.length, 3);
    assert.strictEqual(
      partialSeed.missingGifts.some((g) => g.id === 'gift-whistling-kettle'),
      false
    );
    assert.strictEqual(partialSeed.nextGifts.length, 13);
    const preservedKettle = partialSeed.nextGifts.find((g) => g.id === 'gift-whistling-kettle');
    assert.strictEqual(preservedKettle.name, 'Tetera Personalizada');
    assert.strictEqual(preservedKettle.active, true);
    assert.strictEqual(preservedKettle.probability, 15);

    // 3. Once seededExtendedGiftsV1 === true, deleting one of the 4 items must NOT resurrect it
    const afterAdminDelete = computeExtendedGiftsSeed({
      settings: { processControls: first.nextProcessControls },
      gifts: first.nextGifts.filter((g) => g.id !== 'gift-whistling-kettle'),
    });
    assert.strictEqual(afterAdminDelete.seeded, false);
    assert.strictEqual(afterAdminDelete.missingGifts.length, 0);
    assert.strictEqual(afterAdminDelete.nextGifts.length, 12);

    // 4. Supabase one-time seeding uses ignore-duplicates POST for missing gifts + PATCH app_settings.process_controls
    const supabaseCalls = [];
    const supabaseStore = {
      settings: { processControls: { publicFormEnabled: true } },
      gifts: legacyGifts.map((g) => ({ ...g })),
    };
    await ensureExtendedGiftsSeededSupabase(supabaseStore, {
      requestFn: async (restPath, init) => {
        supabaseCalls.push({
          restPath,
          method: init.method,
          headers: init.headers,
          body: JSON.parse(init.body),
        });
        return null;
      },
    });
    assert.strictEqual(supabaseCalls.length, 2);
    assert.strictEqual(supabaseCalls[0].restPath, 'gifts');
    assert.strictEqual(supabaseCalls[0].method, 'POST');
    assert.match(supabaseCalls[0].headers.Prefer, /resolution=ignore-duplicates/);
    assert.strictEqual(supabaseCalls[0].body.length, 4);
    assert.ok(supabaseCalls[0].body.every((row) => row.active === false && row.probability === 0));
    assert.strictEqual(supabaseCalls[1].restPath, 'app_settings?id=eq.default');
    assert.strictEqual(supabaseCalls[1].method, 'PATCH');
    assert.strictEqual(supabaseCalls[1].body.process_controls.seededExtendedGiftsV1, true);
    assert.strictEqual(supabaseStore.gifts.length, 13);
    assert.strictEqual(supabaseStore.settings.processControls.seededExtendedGiftsV1, true);

    // 5. Subsequent Supabase load after admin deletes a gift makes ZERO extra requests
    supabaseStore.gifts = supabaseStore.gifts.filter((g) => g.id !== 'gift-gourmet-skillet');
    await ensureExtendedGiftsSeededSupabase(supabaseStore, {
      requestFn: async () => {
        throw new Error('Should not perform any Supabase write after seededExtendedGiftsV1 is true');
      },
    });
    assert.strictEqual(supabaseStore.gifts.length, 12);
  });

  test('local JSON store auto-seeds missing extended gifts once on load without altering existing probabilities and stays deleted after removal', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'royal-extended-gifts-'));
    const storePath = path.join(tmpDir, 'store.json');
    const authPath = path.join(tmpDir, 'auth.json');
    try {
      const legacy9 = DEFAULT_GIFTS.slice(0, 9).map((g, idx) => ({
        ...g,
        probability: idx === 0 ? 42 : g.probability,
      }));
      fs.writeFileSync(
        storePath,
        JSON.stringify(
          {
            settings: {
              advisorName: 'Legacy Advisor',
              randomizeGifts: true,
              processControls: { publicFormEnabled: true },
            },
            gifts: legacy9,
            leads: [],
            qrHistory: [],
            referrers: [],
            visitLog: [],
          },
          null,
          2
        ),
        'utf8'
      );

      // Run a fresh isolated import of server/index.js pointing at our legacy store.json
      const { execFileSync } = await import('node:child_process');
      const serverUrl = new URL('../server/index.js', import.meta.url).href;
      const script = `
        import fs from 'node:fs';
        const mod = await import(${JSON.stringify(serverUrl)});
        const app = mod.default;
        const srv = app.listen(0);
        const port = srv.address().port;
        try {
          const res = await fetch('http://127.0.0.1:' + port + '/api/state');
          const data = await res.json();
          const saved = JSON.parse(fs.readFileSync(process.env.TEST_STORE_PATH, 'utf8'));
          // Simulate admin deleting one extended gift from persisted store, then re-fetching state
          saved.gifts = saved.gifts.filter((g) => g.id !== 'gift-steel-colander');
          fs.writeFileSync(process.env.TEST_STORE_PATH, JSON.stringify(saved, null, 2), 'utf8');
          const res2 = await fetch('http://127.0.0.1:' + port + '/api/state');
          const data2 = await res2.json();
          console.log(JSON.stringify({
            firstCount: data.gifts.length,
            firstProb0: data.gifts[0].probability,
            flagPersisted: saved.settings.processControls.seededExtendedGiftsV1,
            secondCount: data2.gifts.length,
            stillDeleted: !data2.gifts.some((g) => g.id === 'gift-steel-colander'),
          }));
        } finally {
          srv.close();
        }
      `;
      const stdout = execFileSync(process.execPath, ['--input-type=module', '-e', script], {
        env: {
          ...process.env,
          NODE_ENV: 'test',
          TEST_STORE_PATH: storePath,
          TEST_AUTH_PATH: authPath,
        },
        encoding: 'utf8',
      });
      const result = JSON.parse(stdout.trim());
      assert.strictEqual(result.firstCount, 13);
      assert.strictEqual(result.firstProb0, 42);
      assert.strictEqual(result.flagPersisted, true);
      assert.strictEqual(result.secondCount, 12);
      assert.strictEqual(result.stillDeleted, true);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
