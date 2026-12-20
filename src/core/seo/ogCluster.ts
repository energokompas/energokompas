export type OgCluster =
  | 'osbb'
  | 'boiler'
  | 'water'
  | 'tariff'
  | '60plus'
  | 'generator'
  | 'solar';

const SLUG_CLUSTER_MAP: Record<string, OgCluster> = {
  'apartment-building-svitlodim-osbb': 'osbb',
  'osbb-generator-opex-taxes-and-accounting': 'osbb',
  'osbb-energy-financing-2027-eopora-credits': 'osbb',
  'generator-noise-rules-moz-463-osbb-neighbors': 'osbb',

  'gas-boiler-it-grid-floating-neutral': 'boiler',
  'gas-boiler-phase-neutral': 'boiler',
  'inverter-surge-fridge-boiler-pump': 'boiler',
  'charging-station-ups-eps-mode-10ms-20ms': 'boiler',
  'voltage-relay-settings-after-blackout': 'boiler',
  'power-return-surge-protection-checklist': 'boiler',

  'water-reserve-kmu-261-and-24h-barrier': 'water',
  'borehole-pump-hydroaccumulator-blackout': 'water',
  'fridge-freezer-fda-4-24-48-cycles': 'water',
  'one-warm-room-frost-pipes': 'water',
  'one-warm-room-condensation-microclimate': 'water',
  'draining-heating-pipes-frost-private-house': 'water',

  'tariff-arbitrage-vs-night-recharge': 'tariff',
  'electric-heating-tariff-264-documents': 'tariff',
  'gas-stove-safety-and-tariff-heating-2000': 'tariff',
  '12v-dc-vs-230v-ac-xpon': 'tariff',
  'cable-9v-12v-pd-multimeter': 'tariff',
  'lifepo4-vs-nmc-vs-agm-winter': 'tariff',

  'family-60plus-blackout-readiness': '60plus',
  'comms-without-power-112': '60plus',
  'comms-blackout-xpon-vs-cell-towers': '60plus',
  'all-electric-apartment-tourist-burner-safety': '60plus',

  'generator-mia-67-e10-fuel-safety': 'generator',
  'spring-generator-conservation-e10-storage': 'generator',

  'erb-recovery-cycles-and-portable-solar': 'solar',
  'balcony-solar-and-active-consumer-net-billing': 'solar',
};

export function ogClusterForGuide(slugKey: string): OgCluster {
  return SLUG_CLUSTER_MAP[slugKey] ?? 'tariff';
}
