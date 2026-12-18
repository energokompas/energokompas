import { describe, expect, it } from 'vitest';
import {
  calculate24hAbstractPlan,
  calculateColdVocV,
  calculateFuelAndGeneratorPlan,
  estimateOsbbBackupNeeds,
  estimatePortableSolarWh,
  estimateRoomCoolingHours,
  evaluateFifoStock,
  evaluateFridgeOutage,
} from '../../src/core/v2/index.js';

describe('Module D — Green Zone v2.0 (E10 Fuel & Generator, 24h Planner, FIFO Tracker)', () => {
  it('computes 90-day E10 vs 180-day E0/Diesel fuel rotation and generator oil-change intervals', () => {
    const e10 = calculateFuelAndGeneratorPlan({
      fuelType: 'E10',
      storageDateIso: '2026-07-01',
      currentDateIso: '2026-10-01',
      fuelLiters: 20,
      engineHoursTotal: 112,
      lastOilChangeHours: 60,
      oilIntervalHours: 50,
    });

    expect(e10.maxStorageDays).toBe(90);
    expect(e10.rotateByDateIso).toBe('2026-09-29');
    expect(e10.daysUntilRotation).toBe(-2);
    expect(e10.rotationDue).toBe(true);
    expect(e10.hoursSinceOilChange).toBe(52);
    expect(e10.hoursUntilOilChange).toBe(-2);
    expect(e10.oilChangeDue).toBe(true);

    const a98 = calculateFuelAndGeneratorPlan({
      fuelType: 'E0_A98',
      storageDateIso: '2026-10-01',
      currentDateIso: '2026-11-25',
      fuelLiters: 10,
      engineHoursTotal: 25,
      lastOilChangeHours: 0,
      oilIntervalHours: 50,
    });
    expect(a98.maxStorageDays).toBe(180);
    expect(a98.rotateByDateIso).toBe('2027-03-30');
    expect(a98.rotationDue).toBe(false);
    expect(a98.oilChangeDue).toBe(false);
  });

  it('simulates abstract 24-hour outage slots without geo/OPSEC fields and flags deficits', () => {
    // 16h off (slots 0..7 and 12..19), 8h on
    const offSlots = Array.from({ length: 24 }, (_, h) => (h >= 0 && h < 8) || (h >= 12 && h < 20));
    const plan = calculate24hAbstractPlan({
      offSlots,
      usableWh: 1000,
      offLoadDrawW: 150, // 8h * 150W = 1200Wh > 1000Wh -> deficit!
      chargePerHourWh: 300,
      startSocPct: 100,
    });

    expect(plan.totalOffHours).toBe(16);
    expect(plan.totalOnHours).toBe(8);
    expect(plan.deficitSlotsCount).toBeGreaterThan(0);
    expect(plan.minSocPct).toBe(0);
    expect(plan.slotSocPct).toHaveLength(24);
  });

  it('sorts generic FIFO stock items by expiry date ascending and classifies EXPIRED / SOON / OK', () => {
    const res = evaluateFifoStock(
      [
        { id: 'c', label: 'Canned beans', quantity: '4', expiryDateIso: '2027-06-01' },
        { id: 'a', label: 'Bottled water 5L', quantity: '6', expiryDateIso: '2026-11-20' },
        { id: 'b', label: 'Crackers', quantity: '2', expiryDateIso: '2026-12-10' },
      ],
      '2026-11-25',
    );

    expect(res.items.map((i) => i.id)).toEqual(['a', 'b', 'c']);
    expect(res.items[0]!.status).toBe('EXPIRED');
    expect(res.items[0]!.daysRemaining).toBe(-5);
    expect(res.items[1]!.status).toBe('SOON');
    expect(res.items[1]!.daysRemaining).toBe(15);
    expect(res.items[2]!.status).toBe('OK');
    expect(res.expiredCount).toBe(1);
    expect(res.soonCount).toBe(1);
  });

  it('v2.1B-C: evaluates FDA/USDA 4/24/48h fridge outage timer with >2h >+4C rule and insulin exclusion', () => {
    const safe = evaluateFridgeOutage({
      elapsedHours: 3.5,
      fridgeDoorOpened: false,
      freezerLoad: 'full',
      above4CHours: 0,
    });
    expect(safe.fridgeStatus).toBe('SAFE');
    expect(safe.fridgeRemainingHours).toBeCloseTo(0.5, 4);
    expect(safe.freezerLimitHours).toBe(48);
    expect(safe.freezerStatus).toBe('SAFE');
    expect(safe.insulinExcluded).toBe(true);

    const risky = evaluateFridgeOutage({
      elapsedHours: 3.0,
      fridgeDoorOpened: true,
      freezerLoad: 'half',
      above4CHours: 2.5,
    });
    expect(risky.fridgeStatus).toBe('DISCARD_RISK');
    expect(risky.freezerLimitHours).toBe(24);
    expect(risky.insulinExcluded).toBe(true);
  });

  it('v2.1B-D: estimates winter room cooling range to +5°C and 0°C by building envelope', () => {
    const cooling = estimateRoomCoolingHours({
      buildingType: 'brick_standard',
      indoorTempC: 20,
      outdoorTempC: -10,
    });
    expect(cooling.hoursTo5C).not.toBeNull();
    expect(cooling.hoursTo5C!.minHours).toBeCloseTo(13.86, 2);
    expect(cooling.hoursTo5C!.maxHours).toBeCloseTo(20.79, 2);
    expect(cooling.hoursTo0C!.minHours).toBeCloseTo(21.97, 2);
    expect(cooling.hoursTo0C!.maxHours).toBeCloseTo(32.96, 2);

    const mild = estimateRoomCoolingHours({
      buildingType: 'modern_insulated',
      indoorTempC: 20,
      outdoorTempC: 6,
    });
    expect(mild.hoursTo5C).toBeNull();
    expect(mild.hoursTo0C).toBeNull();

    const occupiedCorner = estimateRoomCoolingHours({
      buildingType: 'brick_standard',
      indoorTempC: 20,
      outdoorTempC: -10,
      peopleCount: 3,
      cornerRoom: true,
    });
    // 3 people * 1.5°C * 0.80 (cornerRoom UA scaling) = +3.6°C => asymptoticTempC = -6.4°C; cornerRoom => 0.80 * tau
    expect(occupiedCorner.asymptoticTempC).toBeCloseTo(-6.4, 2);
    expect(occupiedCorner.tauMinHours).toBeCloseTo(16, 2);
    expect(occupiedCorner.hoursTo5C).not.toBeNull();
    expect(occupiedCorner.hoursTo0C).not.toBeNull();
  });

  it('v2.1B-E: estimates seasonal portable solar panel DC yield (48-50° N)', () => {
    const solar = estimatePortableSolarWh({
      ratedPanelW: 100,
      season: 'winter',
      cloudCover: 'partly_cloudy',
      sunHoursWindow: 5,
      mpptEfficiency: 0.85,
    });
    expect(solar.conservativeWh).toBeCloseTo(41.44, 2);
    expect(solar.realisticWh).toBeCloseTo(82.88, 2);
    expect(solar.avgSolarChargeW).toBeCloseTo(16.575, 3);
  });

  it('v2.3-A: applies 1h FDA summer fridge limit when ambientTempC > 32 °C', () => {
    const hot = evaluateFridgeOutage({
      elapsedHours: 1.5,
      fridgeDoorOpened: false,
      freezerLoad: 'full',
      ambientTempC: 34,
    });
    expect(hot.fridgeLimitHours).toBe(1);
    expect(hot.ambientHotLimitApplied).toBe(true);
    expect(hot.fridgeStatus).toBe('DISCARD_RISK');

    const mild = evaluateFridgeOutage({
      elapsedHours: 1.5,
      fridgeDoorOpened: false,
      freezerLoad: 'full',
      ambientTempC: 25,
    });
    expect(mild.fridgeLimitHours).toBe(4);
    expect(mild.ambientHotLimitApplied).toBe(false);
    expect(mild.fridgeStatus).toBe('SAFE');
  });

  it('v2.3-B: calculates cold-weather solar Voc and flags MPPT overvoltage', () => {
    const coldOver = calculateColdVocV({
      vocStcV: 48,
      tempC: -15,
      tempCoeffPctPerC: -0.32,
      mpptMaxV: 50,
    });
    // 48 * (1 + (-0.32 / 100) * (-15 - 25)) = 48 * (1 + 0.128) = 54.144 V
    expect(coldOver.vocColdV).toBeCloseTo(54.144, 2);
    expect(coldOver.exceedsMppt).toBe(true);

    const coldOk = calculateColdVocV({
      vocStcV: 22,
      tempC: -15,
      mpptMaxV: 50,
    });
    // Default conservative coeff -0.35%/°C: 22 * (1 + (-0.35/100)*(-40)) = 25.08 V
    expect(coldOk.vocColdV).toBeCloseTo(25.08, 2);
    expect(coldOk.exceedsMppt).toBe(false);
  });

  it('v2.4-A: scales tau by 0.80 even for an empty corner room (peopleCount = 0)', () => {
    const center = estimateRoomCoolingHours({
      buildingType: 'brick_standard',
      indoorTempC: 20,
      outdoorTempC: -10,
      peopleCount: 0,
      cornerRoom: false,
    });
    const corner = estimateRoomCoolingHours({
      buildingType: 'brick_standard',
      indoorTempC: 20,
      outdoorTempC: -10,
      peopleCount: 0,
      cornerRoom: true,
    });
    expect(corner.tauMinHours).toBeCloseTo(center.tauMinHours * 0.8, 3);
    expect(corner.hoursTo5C!.minHours).toBeCloseTo(center.hoursTo5C!.minHours * 0.8, 2);
  });

  it('v2.4-B: estimates rough OSBB daily backup energy without 230V wiring advice', () => {
    const osbb = estimateOsbbBackupNeeds({
      heatingPumpW: 350,
      waterPumpW: 1100,
      waterPumpDutyPct: 25,
      stairwellLedW: 120,
      commsW: 40,
      outageHoursPerDay: 12,
    });
    // avg W = 350 + 1100*0.25 + 120 + 40 = 785 W => 12h = 9.42 kWh
    expect(osbb.avgLoadW).toBeCloseTo(785, 1);
    expect(osbb.dailyEnergyKwh).toBeCloseTo(9.42, 2);
    expect(osbb.suggestedBatteryKwh).toBeGreaterThan(11);
  });
});
