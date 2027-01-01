import type { EngineerDict } from './types.js';

export const engineerUk: EngineerDict = {
  septicAeratorBtn: '+ Септик (аератор 80 Вт)',
  septicPumpBtn: '+ Фекальний/дренажний насос (750 Вт)',
  loadAerator: 'Аератор септика (безперервний)',
  loadFecalPump: 'Фекальний / дренажний насос',
  solidFuelTitle: 'Твердопаливний котел: ризик закипання та мінімальний ДБЖ',
  solidFuelSubtitle: 'Час до 100 °C при зупинці насоса та ємність АКБ на вигоряння закладки',
  solidFuelJacketLabel: 'Об’єм водяної сорочки (л)',
  solidFuelWaterTempLabel: 'Поточна температура подачі (°C)',
  solidFuelHeatKwLabel: 'Залишкова теплова потужність (кВт)',
  solidFuelPumpWLabel: 'Циркуляційний насос (Вт)',
  solidFuelBurnoutHLabel: 'Час прогоряння закладки (год)',
  solidFuelMinutesResult: 'Орієнтовний час до закипання (100 °C)',
  solidFuelUpsResult: 'Мінімальна ємність ДБЖ на цикл',
  solidFuelRapidWarn:
    'Критично швидко (до 15 хв): без працюючого циркуляційного насоса або природної гравітаційної циркуляції теплоносій закипить до вигоряння палива.',
  solidFuelSafeHint:
    'Орієнтовний запас часу до кипіння перевищує 15 хв, проте насос має бути підключений через ДБЖ із чистою синусоїдою на весь цикл прогоряння.',
  solidFuelDisclaimer:
    'Довідкова термодинаміка Q = m × c × ΔT. Група безпеки, підривний клапан та обв’язка встановлюються виключно за паспортом котла сертифікованим монтажником.',
  lightWindowTitle: 'Планувальник вікна світла (прання, бойлер, станція)',
  lightWindowSubtitle: 'Чи встигнуть побутові справи за Y год світла без перевантаження лінії',
  lightWindowOnHLabel: 'Вікно світла за графіком (год)',
  lightWindowLineLimitLabel: 'Допустима межа розетки / лінії (кВт)',
  lightWindowWasherHLabel: 'Цикл прання (год)',
  lightWindowWasherKwLabel: 'Прання (пік кВт)',
  lightWindowBoilerLLabel: 'Об’єм бойлера (л, 0 = вимк.)',
  lightWindowBoilerKwLabel: 'ТЕН бойлера (кВт)',
  lightWindowDeltaTLabel: 'Нагрів води ΔT (°C)',
  lightWindowStationHLabel: 'Заряд станції (год)',
  lightWindowStationKwLabel: 'Заряд станції (кВт)',
  lightWindowBoilerTimeLabel: 'Нагрів бойлера',
  lightWindowSeqTotalLabel: 'Послідовний час усіх справ',
  lightWindowFitsOk: 'Послідовно все встигає в поточне вікно світла.',
  lightWindowFitsNo: 'Не вистачає часу в одному вікні: доведеться поєднувати задачі або переносити частину на наступне включення.',
  lightWindowPeakKwLabel: 'Якщо увімкнути все одночасно',
  lightWindowLineOk: 'В межах вказаного вами ліміту лінії.',
  lightWindowLineOver:
    'Увага: одночасний старт перевищує введений ліміт! Вмикайте бойлер і прання по черзі.',
  lightWindowNoPanelNote:
    'Орієнтир лише за введеним вами лімітом потужності; схеми щитка та переріз кабелів не моделюються.',
};
