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
  'solid-fuel-boiler-boilover-ups': 'boiler',

  'water-reserve-kmu-261-and-24h-barrier': 'water',
  'borehole-pump-hydroaccumulator-blackout': 'water',
  'fridge-freezer-fda-4-24-48-cycles': 'water',
  'one-warm-room-frost-pipes': 'water',
  'one-warm-room-condensation-microclimate': 'water',
  'draining-heating-pipes-frost-private-house': 'water',
  'electric-boiler-emergency-water-drain': 'water',
  'high-floor-no-water-sewer-sanitary-protocol': 'water',
  'summer-heatwave-blackout-water-fridge-12v': 'water',

  'tariff-arbitrage-vs-night-recharge': 'tariff',
  'electric-heating-tariff-264-documents': 'tariff',
  '12v-dc-vs-230v-ac-xpon': 'tariff',
  'cable-9v-12v-pd-multimeter': 'tariff',
  'lifepo4-vs-nmc-vs-agm-winter': 'tariff',
  'blackout-kwh-tco-cost-comparison': 'tariff',
  'light-window-planner-washer-boiler-station': 'tariff',
  'portable-station-vs-inverter-external-battery': 'tariff',
  'summer-lifepo4-nmc-storage-bms-calibration': 'tariff',
  'induction-multicooker-kettle-wh-budget': 'tariff',
  'tariff-after-april-2027-two-zone-payback': 'tariff',

  'family-60plus-blackout-readiness': '60plus',
  'gas-stove-safety-and-tariff-heating-2000': '60plus',
  'comms-without-power-112': '60plus',
  'comms-blackout-xpon-vs-cell-towers': '60plus',
  'all-electric-apartment-tourist-burner-safety': '60plus',
  'hot-food-without-power-gas-thermos-soaking': '60plus',

  'generator-mia-67-e10-fuel-safety': 'generator',
  'spring-generator-conservation-e10-storage': 'generator',
  'septic-aerator-fecal-pump-backup': 'generator',

  'erb-recovery-cycles-and-portable-solar': 'solar',
  'balcony-solar-and-active-consumer-net-billing': 'solar',
  'house-energy-credit-673-compensation': 'solar',
};

export function ogClusterForGuide(slugKey: string): OgCluster {
  return SLUG_CLUSTER_MAP[slugKey] ?? 'tariff';
}
