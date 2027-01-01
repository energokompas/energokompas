import type { Locale } from '../state/schema.js';
import type { OsbbGenCostInput, OsbbGenCostSuccess } from './osbbGeneratorCost.js';
import type { OsbbShareInput, OsbbShareSuccess } from './osbbShare.js';

const NBSP = '\u00A0';
const APPROX = '≈';
const SEP = '────────────────────────';

function fmtIntSpace(num: number): string {
  const s = String(Math.round(num));
  return s.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
}

function fmtMoneyFromKop(kop: number, unit: string, decimals = 2): string {
  if (decimals === 0) {
    return `${fmtIntSpace(Math.round(kop / 100))}${NBSP}${unit}`;
  }
  const whole = Math.floor(kop / 100);
  const frac = String(Math.abs(kop % 100)).padStart(2, '0');
  return `${fmtIntSpace(whole)},${frac}${NBSP}${unit}`;
}

export function formatShareChatText(
  input: OsbbShareInput,
  res: OsbbShareSuccess,
  locale: Locale,
): string {
  const cur = locale === 'en' ? 'UAH' : 'грн';
  const sq = locale === 'en' ? 'm²' : 'м²';
  const reserveVal = Math.round(res.reserveKop / 100);
  const grantVal = Math.round(res.grantKop / 100);

  if (locale === 'en') {
    const lines = [
      'ESTIMATE SUMMARY:',
      'BUILDING BACKUP POWER',
      SEP,
      'Budget breakdown:',
      `• Equip.: ${fmtIntSpace(input.equipUah)}${NBSP}${cur}`,
      `• Install: +${fmtIntSpace(input.ancillaryUah)}${NBSP}${cur}`,
      `• Grant: −${fmtIntSpace(grantVal)}${NBSP}${cur}`,
      `• Reserve: +${fmtIntSpace(reserveVal)}${NBSP}${cur}`,
      `> Target: ${fmtMoneyFromKop(res.targetKop, cur, 0)}`,
      res.mode === 'area' ? 'Basis (HOA Law Art. 20):' : 'Basis (per unit):',
      res.mode === 'area'
        ? `• Area: ${fmtIntSpace(res.totalAreaM2)}${NBSP}${sq}`
        : `• Units: ${input.unitsCount}`,
      res.mode === 'area'
        ? `• Rate: ${fmtMoneyFromKop(res.rateResKop, `${cur}/${sq}`)}`
        : `• Unit: ${fmtMoneyFromKop(res.perUnitKop, cur, 0)}`,
      'Estimated flat share:',
      `• 36${NBSP}${sq} (1-rm): ${APPROX}${fmtMoneyFromKop(res.share36Kop, cur, 0)}`,
      `• 54${NBSP}${sq} (2-rm): ${APPROX}${fmtMoneyFromKop(res.share54Kop, cur, 0)}`,
      `• 72${NBSP}${sq} (3-rm): ${APPROX}${fmtMoneyFromKop(res.share72Kop, cur, 0)}`,
      `• ${input.customFlatM2}${NBSP}${sq}: ${APPROX}${fmtMoneyFromKop(res.shareCustomKop, cur, 0)}`,
      '[!] Reference estimate only. Not an invoice, HOA minutes, or Law 996-XIV primary doc. Pay ONLY to official HOA IBAN approved by general meeting.',
    ];
    return lines.join('\n');
  }

  if (locale === 'ru') {
    const lines = [
      'ОРИЕНТИРОВОЧНЫЙ РАСЧЁТ:',
      'РЕЗЕРВНОЕ ПИТАНИЕ ДОМА',
      SEP,
      'Смета:',
      `• Оборуд.: ${fmtIntSpace(input.equipUah)}${NBSP}${cur}`,
      `• Монтаж: +${fmtIntSpace(input.ancillaryUah)}${NBSP}${cur}`,
      `• Грант: −${fmtIntSpace(grantVal)}${NBSP}${cur}`,
      `• Резерв: +${fmtIntSpace(reserveVal)}${NBSP}${cur}`,
      `> К сбору: ${fmtMoneyFromKop(res.targetKop, cur, 0)}`,
      res.mode === 'area' ? 'База (ст. 20 ЗУ «Про ОСББ»):' : 'База (поровну с квартиры):',
      res.mode === 'area'
        ? `• Площадь: ${fmtIntSpace(res.totalAreaM2)}${NBSP}${sq}`
        : `• Квартир: ${input.unitsCount}`,
      res.mode === 'area'
        ? `• Ставка: ${fmtMoneyFromKop(res.rateResKop, `${cur}/${sq}`)}`
        : `• С кв.: ${fmtMoneyFromKop(res.perUnitKop, cur, 0)}`,
      'Ориентировочный взнос:',
      `• 36${NBSP}${sq} (1-к): ${APPROX}${fmtMoneyFromKop(res.share36Kop, cur, 0)}`,
      `• 54${NBSP}${sq} (2-к): ${APPROX}${fmtMoneyFromKop(res.share54Kop, cur, 0)}`,
      `• 72${NBSP}${sq} (3-к): ${APPROX}${fmtMoneyFromKop(res.share72Kop, cur, 0)}`,
      `• ${input.customFlatM2}${NBSP}${sq}: ${APPROX}${fmtMoneyFromKop(res.shareCustomKop, cur, 0)}`,
      '[!] Справочный расчёт ОСМД. Не является счётом на оплату или первичкой (ЗУ 996-XIV). Оплата ТОЛЬКО на официальный IBAN ОСМД после собрания.',
    ];
    return lines.join('\n');
  }

  const lines = [
    'ОРІЄНТОВНИЙ РОЗРАХУНОК:',
    'РЕЗЕРВНЕ ЖИВЛЕННЯ БУДИНКУ',
    SEP,
    'Кошторис:',
    `• Обладн.: ${fmtIntSpace(input.equipUah)}${NBSP}${cur}`,
    `• Монтаж: +${fmtIntSpace(input.ancillaryUah)}${NBSP}${cur}`,
    `• Грант: −${fmtIntSpace(grantVal)}${NBSP}${cur}`,
    `• Резерв: +${fmtIntSpace(reserveVal)}${NBSP}${cur}`,
    `> До збору: ${fmtMoneyFromKop(res.targetKop, cur, 0)}`,
    res.mode === 'area' ? 'База (ст. 20 ЗУ «Про ОСББ»):' : 'База (порівну з квартири):',
    res.mode === 'area'
      ? `• Площа: ${fmtIntSpace(res.totalAreaM2)}${NBSP}${sq}`
      : `• Квартир: ${input.unitsCount}`,
    res.mode === 'area'
      ? `• Ставка: ${fmtMoneyFromKop(res.rateResKop, `${cur}/${sq}`)}`
      : `• З кв.: ${fmtMoneyFromKop(res.perUnitKop, cur, 0)}`,
    'Орієнтовний внесок:',
    `• 36${NBSP}${sq} (1-к): ${APPROX}${fmtMoneyFromKop(res.share36Kop, cur, 0)}`,
    `• 54${NBSP}${sq} (2-к): ${APPROX}${fmtMoneyFromKop(res.share54Kop, cur, 0)}`,
    `• 72${NBSP}${sq} (3-к): ${APPROX}${fmtMoneyFromKop(res.share72Kop, cur, 0)}`,
    `• ${input.customFlatM2}${NBSP}${sq}: ${APPROX}${fmtMoneyFromKop(res.shareCustomKop, cur, 0)}`,
    '[!] Довідковий розрахунок ОСББ. Не є рахунком на оплату або первинкою (ст. 9 ЗУ 996-XIV). Оплата ЛИШЕ на офіційний рахунок (IBAN) ОСББ.',
  ];
  return lines.join('\n');
}

export function formatGenChatText(
  input: OsbbGenCostInput,
  res: OsbbGenCostSuccess,
  locale: Locale,
): string {
  const cur = locale === 'en' ? 'UAH' : 'грн';
  const sq = locale === 'en' ? 'm²' : 'м²';
  const hr = locale === 'en' ? 'h' : locale === 'ru' ? 'ч' : 'год';
  const lit = locale === 'en' ? 'L' : 'л';
  const maintKop = res.maintKop + res.deliveryKop;

  if (locale === 'en') {
    const lines = [
      'GENERATOR COST REPORT',
      '(ESTIMATED OPERATING COST)',
      SEP,
      `Period: ${res.engineHours}${NBSP}eng-${hr}`,
      `• Fuel (${res.litersTotal.toFixed(0)}${NBSP}${lit}): ${fmtMoneyFromKop(res.fuelKop, cur, 0)}`,
      `• Oil/maint: ${fmtMoneyFromKop(maintKop, cur, 0)}`,
      `> Total OPEX: ${fmtMoneyFromKop(res.opexTotalKop, cur, 0)}`,
      `1 hour: ${fmtMoneyFromKop(res.opexCostPerHourKop, cur)}`,
      `• Fuel ${res.fuelSharePct}% / Maint ${res.maintAndDeliverySharePct}%`,
      ...(res.capexKop > 0
        ? [`• CAPEX: ${fmtMoneyFromKop(res.capexKop, cur, 0)}`]
        : ['(excludes purchase price)']),
      input.mode === 'area'
        ? `Share (${fmtIntSpace(input.effectiveAreaM2)}${NBSP}${sq}):`
        : `Share (${input.unitsCount} units):`,
      input.mode === 'area'
        ? `• Rate: ${fmtMoneyFromKop(res.ratePerM2Kop, `${cur}/${sq}`)}`
        : `• Unit: ${fmtMoneyFromKop(res.perUnitKop, cur, 0)}`,
      `• 36${NBSP}${sq} (1-rm): ${APPROX}${fmtMoneyFromKop(res.share36Kop, cur, 0)}`,
      `• 54${NBSP}${sq} (2-rm): ${APPROX}${fmtMoneyFromKop(res.share54Kop, cur, 0)}`,
      `• 72${NBSP}${sq} (3-rm): ${APPROX}${fmtMoneyFromKop(res.share72Kop, cur, 0)}`,
      '[!] Reference HOA OPEX memo. Not a Law 996-XIV primary document or IBAN invoice. Receipts are kept by the HOA board.',
    ];
    return lines.join('\n');
  }

  if (locale === 'ru') {
    const lines = [
      'ОТЧЁТ О РАБОТЕ ГЕНЕРАТОРА',
      '(ОЦЕНОЧНАЯ СЕБЕСТОИМОСТЬ)',
      SEP,
      `Период: ${res.engineHours}${NBSP}мото-${hr}`,
      `• Топливо (${res.litersTotal.toFixed(0)}${NBSP}${lit}): ${fmtMoneyFromKop(res.fuelKop, cur, 0)}`,
      `• Масло/ТО: ${fmtMoneyFromKop(maintKop, cur, 0)}`,
      `> Итого: ${fmtMoneyFromKop(res.opexTotalKop, cur, 0)}`,
      `1 час: ${fmtMoneyFromKop(res.opexCostPerHourKop, cur)}`,
      `• Топливо ${res.fuelSharePct}% / ТО ${res.maintAndDeliverySharePct}%`,
      ...(res.capexKop > 0
        ? [`• Износ: ${fmtMoneyFromKop(res.capexKop, cur, 0)}`]
        : ['(без стоимости покупки)']),
      input.mode === 'area'
        ? `Доля (${fmtIntSpace(input.effectiveAreaM2)}${NBSP}${sq}):`
        : `Доля (${input.unitsCount} кв.):`,
      input.mode === 'area'
        ? `• Ставка: ${fmtMoneyFromKop(res.ratePerM2Kop, `${cur}/${sq}`)}`
        : `• С кв.: ${fmtMoneyFromKop(res.perUnitKop, cur, 0)}`,
      `• 36${NBSP}${sq} (1-к): ${APPROX}${fmtMoneyFromKop(res.share36Kop, cur, 0)}`,
      `• 54${NBSP}${sq} (2-к): ${APPROX}${fmtMoneyFromKop(res.share54Kop, cur, 0)}`,
      `• 72${NBSP}${sq} (3-к): ${APPROX}${fmtMoneyFromKop(res.share72Kop, cur, 0)}`,
      '[!] Справочный расчёт ОСМД. Не является первичкой (ЗУ 996-XIV) или счётом с IBAN. Чеки хранятся у правления ОСМД.',
    ];
    return lines.join('\n');
  }

  const lines = [
    'ЗВІТ ПРО РОБОТУ ГЕНЕРАТОРА',
    '(ОЦІНОЧНА СОБІВАРТІСТЬ)',
    SEP,
    `Період: ${res.engineHours}${NBSP}мото-${hr}`,
    `• Пальне (${res.litersTotal.toFixed(0)}${NBSP}${lit}): ${fmtMoneyFromKop(res.fuelKop, cur, 0)}`,
    `• Олива/ТО: ${fmtMoneyFromKop(maintKop, cur, 0)}`,
    `> Разом: ${fmtMoneyFromKop(res.opexTotalKop, cur, 0)}`,
    `1 год: ${fmtMoneyFromKop(res.opexCostPerHourKop, cur)}`,
    `• Пальне ${res.fuelSharePct}% / ТО ${res.maintAndDeliverySharePct}%`,
    ...(res.capexKop > 0
      ? [`• Знос: ${fmtMoneyFromKop(res.capexKop, cur, 0)}`]
      : ['(без купівлі генератора)']),
    input.mode === 'area'
      ? `Частка (${fmtIntSpace(input.effectiveAreaM2)}${NBSP}${sq}):`
      : `Частка (${input.unitsCount} кв.):`,
    input.mode === 'area'
      ? `• Ставка: ${fmtMoneyFromKop(res.ratePerM2Kop, `${cur}/${sq}`)}`
      : `• З кв.: ${fmtMoneyFromKop(res.perUnitKop, cur, 0)}`,
    `• 36${NBSP}${sq} (1-к): ${APPROX}${fmtMoneyFromKop(res.share36Kop, cur, 0)}`,
    `• 54${NBSP}${sq} (2-к): ${APPROX}${fmtMoneyFromKop(res.share54Kop, cur, 0)}`,
    `• 72${NBSP}${sq} (3-к): ${APPROX}${fmtMoneyFromKop(res.share72Kop, cur, 0)}`,
    '[!] Довідковий розрахунок ОСББ. Не є первинкою (ЗУ 996-XIV) або рахунком з IBAN. Чеки зберігаються у правління та ревкомісії.',
  ];
  return lines.join('\n');
}

export function formatPostOutageMemoText(locale: Locale): string {
  if (locale === 'en') {
    return [
      'NEIGHBORS: FIRST 5 MINUTES AFTER POWER RETURNS',
      SEP,
      '1. Pause high-draw loads (boiler, washing machine, oven) for 5 minutes so building risers stabilize.',
      '2. Do not overload the elevator right away; wait 2 to 3 minutes while booster pumps refill upper floors.',
      '3. Voltage relays may delay apartment power for 30 to 180 seconds; avoid toggling breakers repeatedly.',
      '[!] Informational HOA memo only. Follow certified electrician instructions for building panels.',
    ].join('\n');
  }
  if (locale === 'ru') {
    return [
      'СОСЕДЯМ: ПЕРВЫЕ 5 МИНУТ ПОСЛЕ ВОЗВРАТА СВЕТА',
      SEP,
      '1. Подождите 5 минут перед включением бойлера, стиральной машины и духовок, чтобы не выбило общий автомат дома.',
      '2. Не нагружайте лифт сразу и дайте насосам подкачки 2-3 минуты, чтобы поднять воду на верхние этажи.',
      '3. Реле напряжения в квартирах задерживают старт на 30-180 сек; не щёлкайте автоматами без нужды.',
      '[!] Справочная памятка для домового чата. По вопросам щитовой обращайтесь к ответственному электрику ОСМД.',
    ].join('\n');
  }
  return [
    'СУСІДАМ: ПЕРШІ 5 ХВИЛИН ПІСЛЯ ПОВЕРНЕННЯ СВІТЛА',
    SEP,
    '1. Зачекайте 5 хвилин перед увімкненням бойлера, пральної машини та духовок, щоб не вибило загальний автомат підїзду.',
    '2. Не перевантажуйте ліфт одразу та дайте насосам підкачки 2-3 хвилини, щоб підняти тиск води на верхні поверхи.',
    '3. Реле напруги в квартирах дають затримку 30-180 сек; не перемикайте автомати зайвий раз.',
    '[!] Довідкова пам’ятка для чату будинку. З технічних питань звертайтеся до відповідального електрика ОСББ.',
  ].join('\n');
}
