import type { EngineerDict } from './types.js';

export const engineerRu: EngineerDict = {
  septicAeratorBtn: '+ Септик (аэратор 80 Вт)',
  septicPumpBtn: '+ Фекальный/дренажный насос (750 Вт)',
  loadAerator: 'Аэратор септика (непрерывный)',
  loadFecalPump: 'Фекальный / дренажный насос',
  solidFuelTitle: 'Твердотопливный котёл: риск закипания и минимальный ИБП',
  solidFuelSubtitle: 'Время до 100 °C при остановке насоса и ёмкость АКБ на прогорание закладки',
  solidFuelJacketLabel: 'Объём водяной рубашки (л)',
  solidFuelWaterTempLabel: 'Текущая температура подачи (°C)',
  solidFuelHeatKwLabel: 'Остаточная тепловая мощность (кВт)',
  solidFuelPumpWLabel: 'Циркуляционный насос (Вт)',
  solidFuelBurnoutHLabel: 'Время прогорания закладки (ч)',
  solidFuelMinutesResult: 'Ориентировочное время до закипания (100 °C)',
  solidFuelUpsResult: 'Минимальная ёмкость ИБП на цикл',
  solidFuelRapidWarn:
    'Критически быстро (до 15 мин): без работающего циркуляционного насоса или естественной гравитационной циркуляции теплоноситель закипит до прогорания топлива.',
  solidFuelSafeHint:
    'Расчётный запас времени превышает 15 мин, однако насос должен питаться от ИБП с чистой синусоидой на весь период прогорания.',
  solidFuelDisclaimer:
    'Справочная термодинамика Q = m × c × ΔT. Группа безопасности, подрывной клапан и обвязка выполняются строго по паспорту котла сертифицированным монтажником.',
  lightWindowTitle: 'Планировщик окна света (стирка, бойлер, станция)',
  lightWindowSubtitle: 'Успеют ли бытовые дела за Y ч света без перегрузки линии',
  lightWindowOnHLabel: 'Окно света (ч)',
  lightWindowLineLimitLabel: 'Допустимый лимит розетки / линии (кВт)',
  lightWindowWasherHLabel: 'Цикл стирки (ч)',
  lightWindowWasherKwLabel: 'Стирка (пик кВт)',
  lightWindowBoilerLLabel: 'Объём бойлера (л, 0 = выкл.)',
  lightWindowBoilerKwLabel: 'ТЭН бойлера (кВт)',
  lightWindowDeltaTLabel: 'Нагрев воды ΔT (°C)',
  lightWindowStationHLabel: 'Заряд станции (ч)',
  lightWindowStationKwLabel: 'Заряд станции (кВт)',
  lightWindowBoilerTimeLabel: 'Нагрев бойлера',
  lightWindowSeqTotalLabel: 'Последовательное время всех дел',
  lightWindowFitsOk: 'Последовательно все задачи успевают в текущее окно света.',
  lightWindowFitsNo: 'Не хватает времени в одном окне: нужно разнести дела или запускать часть нагрузки на следующем включении.',
  lightWindowPeakKwLabel: 'Если включить всё одновременно',
  lightWindowLineOk: 'В пределах заданного вами лимита линии.',
  lightWindowLineOver:
    'Внимание: одновременный старт превышает введённый лимит! Включайте бойлер и стирку по очереди.',
  lightWindowNoPanelNote:
    'Ориентир только по введённому вами лимиту мощности; схемы щитка и сечение кабелей не моделируются.',
};
