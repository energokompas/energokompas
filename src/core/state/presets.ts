import type { AppStateV1 } from './schema.js';

export type PresetId =
  | 'xpon-12v-dc'
  | 'cable-pd-check'
  | 'tariff-night-recharge'
  | 'room-cooling'
  | 'solar-erb'
  | 'family-60plus-care'
  | 'osbb-share'
  | 'osbb-gen'
  | 'boiler-ups'
  | 'power-return-5m'
  | 'hydroaccumulator'
  | 'e10-storage';

const ALLOWED_PRESETS: ReadonlySet<string> = new Set<PresetId>([
  'xpon-12v-dc',
  'cable-pd-check',
  'tariff-night-recharge',
  'room-cooling',
  'solar-erb',
  'family-60plus-care',
  'osbb-share',
  'osbb-gen',
  'boiler-ups',
  'power-return-5m',
  'hydroaccumulator',
  'e10-storage',
]);

/**
 * Strictly parses ONLY URL hash fragments formatted as `#preset=<allowlisted-id>`.
 * Rejects query strings and unknown preset names to prevent server-log leakage and injection.
 */
export function parseHashPreset(hashFragment: string): PresetId | null {
  const trimmed = hashFragment.trim();
  if (!trimmed.startsWith('#preset=')) {
    return null;
  }
  const id = trimmed.slice('#preset='.length);
  if (!ALLOWED_PRESETS.has(id)) {
    return null;
  }
  return id as PresetId;
}

export function applyPresetToState(current: AppStateV1, presetId: PresetId): AppStateV1 {
  if (presetId === 'xpon-12v-dc') {
    return {
      ...current,
      activeTab: 'energy',
      uiMode: 'expert',
      energy: {
        ...current.energy,
        coeffMode: 'basic',
        chemistry: 'LiFePO4',
        capacityWh: 512,
        dod: 0.9,
        soh: 0.95,
        tempC: 20,
        acEff: 0.85,
        dcEff: 0.93,
        idleW: 15,
        dcIdleW: 4,
        acLoadW: 12,
        xponLoadW: 12,
      },
    };
  }

  if (presetId === 'cable-pd-check') {
    return {
      ...current,
      activeTab: 'energy',
      uiMode: 'expert',
      energy: {
        ...current.energy,
        cable: {
          ...current.energy.cable,
          sourceType: 'usb_c_pd',
          targetVoltageV: 12,
          deviceRequiredA: 1.5,
          supports12vPdo: false,
          ppsMaxV: 11,
          pdMaxW: 65,
          isMultiPort: true,
          cablePlug: '5.5x2.1',
          devicePlug: '5.5x2.1',
          cablePolarity: 'center_positive',
          devicePolarity: 'center_positive',
        },
      },
    };
  }

  if (presetId === 'room-cooling') {
    return {
      ...current,
      activeTab: 'resources',
      v2: {
        ...current.v2,
        roomBuildingType: 'panel_uninsulated',
        roomIndoorTempC: 19,
        roomOutdoorTempC: -12,
      },
    };
  }

  if (presetId === 'solar-erb') {
    return {
      ...current,
      activeTab: 'energy',
      uiMode: 'expert',
      v2: {
        ...current.v2,
        solarEnabled: true,
        solarRatedW: 200,
        solarSeason: 'winter',
        solarCloudCover: 'partly_cloudy',
        solarSunHoursWindow: 5,
      },
    };
  }

  if (presetId === 'family-60plus-care') {
    return {
      ...current,
      activeTab: 'energy',
      uiMode: 'simple',
      fontScale: 'lg',
      energy: {
        ...current.energy,
        coeffMode: 'basic',
        chemistry: 'LiFePO4',
        capacityWh: 512,
        dod: 0.9,
        soh: 0.95,
        tempC: 20,
        acEff: 0.85,
        dcEff: 0.93,
        idleW: 15,
        dcIdleW: 4,
        acLoadW: 45,
        xponLoadW: 15,
        offHours: 4,
        onHours: 2,
        erbDrawW: 60,
      },
      resources: {
        ...current.resources,
        waterPreset: 'kmu_261',
        adults: 2,
        childrenAndNursing: 0,
      },
    };
  }

  if (presetId === 'osbb-share' || presetId === 'osbb-gen') {
    return {
      ...current,
      activeTab: 'resources',
    };
  }

  if (presetId === 'boiler-ups') {
    return {
      ...current,
      activeTab: 'energy',
      uiMode: 'expert',
      energy: {
        ...current.energy,
        chemistry: 'LiFePO4',
        capacityWh: 1024,
        acLoadW: 150,
        inverterContinuousW: 1000,
        inverterSurgeW: 2000,
      },
    };
  }

  if (presetId === 'power-return-5m') {
    return {
      ...current,
      activeTab: 'energy',
    };
  }

  if (presetId === 'hydroaccumulator') {
    return {
      ...current,
      activeTab: 'resources',
      uiMode: 'expert',
    };
  }

  if (presetId === 'e10-storage') {
    return {
      ...current,
      activeTab: 'resources',
      uiMode: 'expert',
      v2: {
        ...current.v2,
        fuelType: 'E10',
      },
    };
  }

  // tariff-night-recharge
  return {
    ...current,
    activeTab: 'tariffs',
    energy: {
      ...current.energy,
      chemistry: 'LiFePO4',
      capacityWh: 1024,
      dod: 0.9,
      chargeEff: 0.88,
      acEff: 0.86,
    },
    tariffs: {
      ...current.tariffs,
      roundingMode: 'kmu_exact',
      synergy: {
        stationPriceUah: 25_000,
        ratedCycles: 3000,
        avgSoh: 0.9,
      },
    },
  };
}
