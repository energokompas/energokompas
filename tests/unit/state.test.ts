import { describe, expect, it } from 'vitest';
import { getProgramExpiryStatus } from '../../src/core/config/programs.js';
import {
  applyPresetToState,
  createDefaultAppState,
  decodeSnapshotHash,
  encodeSnapshotHash,
  exportAppStateJson,
  formatParentViberMessage,
  importAppStateJson,
  parseHashPreset,
} from '../../src/core/state/index.js';

describe('State Hardening, JSON Import Security & #preset= Validation', () => {
  it('round-trips a valid AppStateV1 via export/import with v2Reserved untouched', () => {
    const initial = createDefaultAppState('2026-11-25');
    initial.energy.capacityWh = 1024;
    initial.tariffs.nightKwh = 420;

    const json = exportAppStateJson(initial);
    const result = importAppStateJson(json, '2026-11-25');

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.state.schemaVersion).toBe(1);
      expect(result.state.energy.capacityWh).toBe(1024);
      expect(result.state.tariffs.nightKwh).toBe(420);
      expect(result.state.v2Reserved).toBeUndefined();
    }
  });

  it('rejects payloads exceeding 100 KB UTF-8 limit', () => {
    const oversized = JSON.stringify({
      schemaVersion: 1,
      pad: 'а'.repeat(60_000), // 120,000 bytes in UTF-8
    });
    const res = importAppStateJson(oversized, '2026-11-25');
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.errorCode).toBe('TOO_LARGE');
    }
  });

  it('blocks __proto__, constructor, and prototype pollution attacks in JSON import', () => {
    const payloads = [
      '{"schemaVersion":1,"__proto__":{"polluted":true}}',
      '{"schemaVersion":1,"energy":{"constructor":{"prototype":{"polluted":true}}}}',
      '{"schemaVersion":1,"prototype":{"x":1}}',
    ];

    for (const raw of payloads) {
      const res = importAppStateJson(raw, '2026-11-25');
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.errorCode).toBe('FORBIDDEN_KEY');
      }
      expect(({} as Record<string, unknown>)['polluted']).toBeUndefined();
    }
  });

  it('clamps out-of-range numbers and falls back safely on invalid enums/NaN', () => {
    const weird = JSON.stringify({
      schemaVersion: 1,
      theme: 'unknown-theme',
      energy: {
        chemistry: 'NUCLEAR',
        capacityWh: 999_999_999,
        dod: -5,
        soh: 0.1,
        tempC: -999,
        acEff: 0.01,
        dcEff: 99,
        acLoadW: -25,
      },
      resources: {
        adults: -10,
        tapWaterAgeHours: 99999,
        storageStartDateIso: 'not-a-date',
      },
    });

    const res = importAppStateJson(weird, '2026-11-25');
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.state.theme).toBe('high-contrast-light');
      expect(res.state.energy.chemistry).toBe('LiFePO4');
      expect(res.state.energy.capacityWh).toBe(100_000);
      expect(res.state.energy.dod).toBe(0.1);
      expect(res.state.energy.soh).toBe(0.3);
      expect(res.state.energy.tempC).toBe(-30);
      expect(res.state.energy.acEff).toBe(0.5);
      expect(res.state.energy.dcEff).toBe(0.99);
      expect(res.state.energy.acLoadW).toBe(0);
      expect(res.state.resources.adults).toBe(0);
      expect(res.state.resources.tapWaterAgeHours).toBe(720);
      expect(res.state.resources.storageStartDateIso).toBe('2026-11-25');
    }
  });

  it('rejects invalid schemaVersion and malformed JSON', () => {
    expect(importAppStateJson('{bad json')).toEqual({ ok: false, errorCode: 'INVALID_JSON' });
    expect(importAppStateJson('{"schemaVersion":2}')).toEqual({
      ok: false,
      errorCode: 'INVALID_SCHEMA',
    });
  });

  it('strictly validates #preset= allowlist and rejects ?preset= query strings', () => {
    expect(parseHashPreset('#preset=xpon-12v-dc')).toBe('xpon-12v-dc');
    expect(parseHashPreset('#preset=cable-pd-check')).toBe('cable-pd-check');
    expect(parseHashPreset('#preset=tariff-night-recharge')).toBe('tariff-night-recharge');

    expect(parseHashPreset('?preset=xpon-12v-dc')).toBeNull();
    expect(parseHashPreset('#preset=unknown-evil')).toBeNull();
    expect(parseHashPreset('#preset=__proto__')).toBeNull();
    expect(parseHashPreset('')).toBeNull();

    const base = createDefaultAppState('2026-11-25');
    const applied = applyPresetToState(base, 'xpon-12v-dc');
    expect(applied.activeTab).toBe('energy');
    expect(applied.energy.capacityWh).toBe(512);
    expect(applied.energy.xponLoadW).toBe(12);

    // v5.6a expanded preset catalog (24 allowlisted presets)
    const v56Presets = [
      'solid-fuel-ups',
      'tco-compare',
      'house-credit-673',
      'boiler-window',
      'window-schedule',
      'septic-backup',
      'station-vs-inverter',
      'fda-fridge',
      'water-kmu-261',
      'lifepo4-winter',
      'svitlodim-2026',
      'voltage-relay-return',
      'summer-akb-storage',
      'cooking-wh-budget',
      'high-floor-water',
      'no-gas-prep',
      'tariff-post-apr2027',
      'summer-heat-blackout',
    ] as const;
    for (const id of v56Presets) {
      expect(parseHashPreset(`#preset=${id}`)).toBe(id);
      const next = applyPresetToState(base, id);
      expect(['energy', 'tariffs', 'resources']).toContain(next.activeTab);
    }
    expect(applyPresetToState(base, 'septic-backup').energy.inverterLoads.some((l) => l.id === 'aerator')).toBe(true);
    expect(applyPresetToState(base, 'water-kmu-261').resources.waterPreset).toBe('kmu_261');
    expect(applyPresetToState(base, 'lifepo4-winter').energy.tempC).toBe(-5);
    expect(applyPresetToState(base, 'summer-akb-storage').resources.ambientTempC).toBe(32);
    expect(applyPresetToState(base, 'cooking-wh-budget').v2.electricStoveOnly).toBe(true);
    expect(applyPresetToState(base, 'tariff-post-apr2027').tariffs.scenarioRateUah).toBe(5.5);
  });
});

describe('v2.3 Numeric-Only Stateless #s= Snapshot Hash', () => {
  it('encodes and decodes numeric snapshot round-trip with strict clamping', () => {
    const state = createDefaultAppState('2026-12-01');
    state.energy.capacityWh = 1024;
    state.energy.chemistry = 'LiFePO4';
    state.energy.acLoadW = 85;
    state.energy.onHours = 4;
    state.energy.offHours = 8;
    state.resources.adults = 3;
    state.resources.childrenAndNursing = 1;
    state.resources.ambientTempC = 21;
    state.resources.waterPreset = 'kmu_261';

    const hash = encodeSnapshotHash(state);
    expect(hash.startsWith('#s=v2/')).toBe(true);
    expect(hash).toMatch(/^#s=v2\/[\d./-]+$/);
    expect(hash).not.toContain(',');

    const decoded = decodeSnapshotHash(hash, createDefaultAppState('2026-12-01'));
    expect(decoded).not.toBeNull();
    expect(decoded?.energy.capacityWh).toBe(1024);
    expect(decoded?.energy.acLoadW).toBe(85);
    expect(decoded?.energy.onHours).toBe(4);
    expect(decoded?.energy.offHours).toBe(8);
    expect(decoded?.resources.adults).toBe(3);
    expect(decoded?.resources.childrenAndNursing).toBe(1);
    expect(decoded?.resources.waterPreset).toBe('kmu_261');

    expect(decodeSnapshotHash('#s=v1/alert(1)', state)).toBeNull();
    expect(decodeSnapshotHash('#s=v1,alert(1)', state)).toBeNull();
    expect(decodeSnapshotHash('#preset=xpon-12v-dc', state)).toBeNull();
  });

  it('v2.4: ignores brackets inside JSON strings when checking depth limit', () => {
    const state = createDefaultAppState('2026-12-09');
    state.v2.fifoItems = [
      {
        id: 'item-1',
        label: 'Вода {{{[[[ "quoted" ]]]}}} (20л)',
        quantity: '2',
        expiryDateIso: '2027-01-01',
      },
    ];
    const json = exportAppStateJson(state);
    const res = importAppStateJson(json, '2026-12-09');
    expect(res.ok).toBe(true);
  });

  it('v2.6: supports uiMode + fontScale in state, #preset=family-60plus-care, and 14-field / legacy 12-field #s= snapshots', () => {
    const def = createDefaultAppState('2026-12-11');
    expect(def.uiMode).toBe('simple');
    expect(def.fontScale).toBe('normal');

    // Legacy JSON without uiMode/fontScale defaults safely
    const legacyRaw = JSON.stringify({ schemaVersion: 1, activeTab: 'tariffs' });
    const legacyRes = importAppStateJson(legacyRaw, '2026-12-11');
    expect(legacyRes.ok).toBe(true);
    if (legacyRes.ok) {
      expect(legacyRes.state.uiMode).toBe('simple');
      expect(legacyRes.state.fontScale).toBe('normal');
    }

    // family-60plus-care preset turns on simple + lg font scale
    const care = applyPresetToState({ ...def, uiMode: 'expert', fontScale: 'normal' }, 'family-60plus-care');
    expect(care.uiMode).toBe('simple');
    expect(care.fontScale).toBe('lg');

    // 14-field snapshot encodes & decodes uiMode and fontScale
    const custom = { ...def, uiMode: 'expert' as const, fontScale: 'lg' as const };
    const snap14 = encodeSnapshotHash(custom);
    const decoded14 = decodeSnapshotHash(snap14, def);
    expect(decoded14?.uiMode).toBe('expert');
    expect(decoded14?.fontScale).toBe('lg');

    // Legacy 12-field and 14-field comma-separated snapshots still decode cleanly
    const legacy12 = '#s=v1,512,0,0.9,0.95,0.85,12,2,4,2,1,22,1';
    const decoded12 = decodeSnapshotHash(legacy12, def);
    expect(decoded12).not.toBeNull();
    expect(decoded12?.energy.capacityWh).toBe(512);
    expect(decoded12?.uiMode).toBe('simple');
    expect(decoded12?.fontScale).toBe('normal');

    const legacy14 = '#s=v1,1024,0,0.9,0.95,0.85,85,4,8,3,1,-10,0,1,1';
    const decodedLegacy14 = decodeSnapshotHash(legacy14, def);
    expect(decodedLegacy14).not.toBeNull();
    expect(decodedLegacy14?.resources.ambientTempC).toBe(-10);
    expect(decodedLegacy14?.uiMode).toBe('expert');
    expect(decodedLegacy14?.fontScale).toBe('lg');

    // Mixed delimiters are rejected
    expect(decodeSnapshotHash('#s=v1/512,0/0.9/0.95/0.85/12/2/4/2/1/22/1', def)).toBeNull();
  });

  it('v2.6: computes active, expiring_soon, and expired program statuses in programs.ts', () => {
    expect(getProgramExpiryStatus('svitlodim_2026_deadline', '2026-12-30')).toBe('active');
    expect(getProgramExpiryStatus('svitlodim_2026_deadline', '2027-06-15')).toBe('active');
    expect(getProgramExpiryStatus('svitlodim_2026_deadline', '2027-12-20')).toBe('expiring_soon');
    expect(getProgramExpiryStatus('svitlodim_2026_deadline', '2028-01-01')).toBe('expired');

    expect(getProgramExpiryStatus('dtek_veteran_discount', '2026-12-11')).toBe('active');
    expect(getProgramExpiryStatus('dtek_veteran_discount', '2026-12-20')).toBe('expiring_soon');
    expect(getProgramExpiryStatus('dtek_veteran_discount', '2027-01-01')).toBe('expired');

    expect(getProgramExpiryStatus('kmu_483_tariff', '2026-12-11')).toBe('active');
    expect(getProgramExpiryStatus('kmu_483_tariff', '2027-05-01')).toBe('expired');
  });

  it('v2.6.1: sanitizes and preserves session calculator fields in AppStateV1 across reloads/imports', () => {
    const weird = JSON.stringify({
      schemaVersion: 1,
      tariffs: {
        billInputMode: 'zones',
        nightSharePct: 99,
        heatingThresholdMode: 'cliff',
      },
      resources: {
        petsWeightKg: 999,
      },
      v2: {
        genRatedKw: -5,
        genLoadPct: 42,
        genFuelPrice: 1000,
        pd20v: 'yes',
        osbbPlanner: { heatW: 999999, waterW: -10, dutyPct: 200, ledW: 150, commsW: 50, hours: 0 },
      },
    });
    const res = importAppStateJson(weird, '2026-12-17');
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.state.tariffs.billInputMode).toBe('zones');
      expect(res.state.tariffs.nightSharePct).toBe(40);
      expect(res.state.tariffs.heatingThresholdMode).toBe('cliff');
      expect(res.state.resources.petsWeightKg).toBe(200);
      expect(res.state.v2.genRatedKw).toBe(0.5);
      expect(res.state.v2.genLoadPct).toBe(50);
      expect(res.state.v2.genFuelPrice).toBe(300);
      expect(res.state.v2.pd20v).toBe(true);
      expect(res.state.v2.osbbPlanner?.heatW).toBe(20_000);
      expect(res.state.v2.osbbPlanner?.waterW).toBe(0);
      expect(res.state.v2.osbbPlanner?.dutyPct).toBe(100);
      expect(res.state.v2.osbbPlanner?.hours).toBe(1);
    }
  });

  it('v3.1: sanitizes tapWaterFilledAtMs and formats Zero-Markdown Viber parent message forcing simple + lg', () => {
    const def = createDefaultAppState('2026-12-17');
    expect(def.resources.tapWaterFilledAtMs).toBeNull();

    const okJson = JSON.stringify({
      schemaVersion: 1,
      resources: { tapWaterFilledAtMs: 1765965600000.9 },
    });
    const okRes = importAppStateJson(okJson, '2026-12-17');
    expect(okRes.ok).toBe(true);
    if (okRes.ok) {
      expect(okRes.state.resources.tapWaterFilledAtMs).toBe(1765965600000);
    }

    const badJson = JSON.stringify({
      schemaVersion: 1,
      resources: { tapWaterFilledAtMs: -500 },
    });
    const badRes = importAppStateJson(badJson, '2026-12-17');
    expect(badRes.ok).toBe(true);
    if (badRes.ok) {
      expect(badRes.state.resources.tapWaterFilledAtMs).toBeNull();
    }

    const expertNormal = {
      ...def,
      uiMode: 'expert' as const,
      fontScale: 'normal' as const,
      resources: {
        ...def.resources,
        ambientTempC: -10,
        tapWaterFilledAtMs: 1765965600000,
      },
    };
    const msg = formatParentViberMessage({
      state: expertNormal,
      baseUrl: 'https://example.com/uk/',
      introText: 'Ось готові налаштування для нашого дому *важливо* ~тест~:',
      openInBrowserHint: 'Порада: натисніть _Меню_ -> Відкрити у браузері.',
    });
    expect(msg).not.toMatch(/[*_~`]/);
    expect(msg).toContain('https://example.com/uk/#s=v2/');
    expect(msg).not.toContain('#s=v1,');
    expect(msg).toContain('Відкрити у браузері.');
    const hashLine = msg.split('\n').find((line) => line.includes('#s=v2/')) ?? '';
    const hashPart = hashLine.slice(hashLine.indexOf('#s=v2/'));
    const decoded = decodeSnapshotHash(hashPart.trim(), expertNormal);
    expect(decoded?.uiMode).toBe('simple');
    expect(decoded?.fontScale).toBe('lg');
    expect(decoded?.resources.ambientTempC).toBe(-10);
    // Active local poured-water timer is preserved when applying a #s= snapshot
    expect(decoded?.resources.tapWaterFilledAtMs).toBe(1765965600000);
  });

  it('v5.4: defaults dcIdleW to 4W for stations >= 200Wh, supports #s=v2/... family fields, and keeps #s=v1/... backward compatibility', () => {
    const def = createDefaultAppState('2026-12-31');
    expect(def.energy.dcIdleW).toBe(4);
    expect(def.onboardingDismissed).toBe(false);

    def.energy.xponLoadW = 18;
    def.energy.dcIdleW = 0;
    def.resources.sealedBottledL = 64;
    def.resources.tapDrinkingL = 12;
    def.v2.electricStoveOnly = true;

    const v2Hash = encodeSnapshotHash(def);
    const decodedV2 = decodeSnapshotHash(v2Hash, createDefaultAppState('2026-12-31'));
    expect(decodedV2?.energy.xponLoadW).toBe(18);
    expect(decodedV2?.energy.dcIdleW).toBe(0);
    expect(decodedV2?.resources.sealedBottledL).toBe(64);
    expect(decodedV2?.resources.tapDrinkingL).toBe(12);
    expect(decodedV2?.v2.electricStoveOnly).toBe(true);

    const legacyV1 = '#s=v1/1024/0/0.9/0.95/0.85/85/4/8/3/1,-10/0/1/1';
    expect(decodeSnapshotHash(legacyV1, def)).toBeNull();
    const validV1 = '#s=v1/1024/0/0.9/0.95/0.85/85/4/8/3/1/-10/0/1/1';
    const decodedV1 = decodeSnapshotHash(validV1, createDefaultAppState('2026-12-31'));
    expect(decodedV1?.energy.capacityWh).toBe(1024);
    expect(decodedV1?.uiMode).toBe('expert');
  });

  it('v5.3.2: preserves acLoadW = 0 and sanitizes persisted osbbSite fields', () => {
    const def = createDefaultAppState('2026-12-30');
    def.energy.acLoadW = 0;
    def.v2.osbbSite = {
      groupTotalLiters: 90,
      spacingBetweenGensM: 1.8,
      distanceToWindowsDoorsM: 14,
      distanceToGarageStoreM: 9,
      garageFuelL: 25,
      garageOilKg: 4,
      dayDbA: 37,
      nightDbA: 27,
    };

    const roundTrip = importAppStateJson(exportAppStateJson(def), '2026-12-30');
    expect(roundTrip.ok).toBe(true);
    if (roundTrip.ok) {
      expect(roundTrip.state.energy.acLoadW).toBe(0);
      expect(roundTrip.state.v2.osbbSite).toEqual(def.v2.osbbSite);
    }

    const clamped = importAppStateJson(
      JSON.stringify({
        schemaVersion: 1,
        v2: {
          osbbSite: {
            groupTotalLiters: 9999,
            spacingBetweenGensM: -2,
            dayDbA: 5,
            nightDbA: 200,
          },
        },
      }),
      '2026-12-30',
    );
    expect(clamped.ok).toBe(true);
    if (clamped.ok) {
      expect(clamped.state.v2.osbbSite?.groupTotalLiters).toBe(500);
      expect(clamped.state.v2.osbbSite?.spacingBetweenGensM).toBe(0);
      expect(clamped.state.v2.osbbSite?.dayDbA).toBe(20);
      expect(clamped.state.v2.osbbSite?.nightDbA).toBe(110);
    }
  });
});
