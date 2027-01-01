import type { Locale } from '../state/schema.js';

export interface TranslationDict {
  readonly locale: Locale;
  readonly htmlLang: string;
  readonly ogLocale: string;
  readonly siteName: string;
  readonly siteTagline: string;
  readonly skipToContent: string;

  // Navigation & Global Chrome
  readonly navCalculator: string;
  readonly navPrivacy: string;
  readonly navAbout: string;
  readonly langLabel: string;
  readonly themeLabel: string;
  readonly themeDark: string;
  readonly themeLight: string;
  readonly offlineBadge: string;
  readonly onlineBadge: string;
  readonly menuOpenLabel: string;
  readonly menuCloseLabel: string;
  readonly settingsOpen: string;
  readonly settingsClose: string;

  // AS IS Simulator Banner
  readonly asIsBadge: string;
  readonly asIsDisclaimer: string;

  // Tabs
  readonly tabEnergy: string;
  readonly tabTariffs: string;
  readonly tabResources: string;
  readonly tabGuides: string;

  // Bottleneck Strip
  readonly bottleneckTitle: string;
  readonly bottleneckElectricity: string;
  readonly bottleneckConnectivity: string;
  readonly bottleneckWater: string;
  readonly bottleneckUnitHours: string;
  readonly bottleneckUnitDays: string;
  readonly bottleneckLimiting: string;

  // Common UI controls
  readonly formulaToggleLabel: string;
  readonly resetDefaults: string;
  readonly customDeviationBadge: string;
  readonly statusOk: string;
  readonly statusWarning: string;
  readonly statusDanger: string;
  readonly statusIncompatible: string;
  readonly statusCompatible: string;
  readonly conservativeLabel: string;
  readonly pwaUpdateReady: string;
  readonly pwaUpdateReload: string;
  readonly headerUpdateShort: string;
  readonly headerUpdateBadge: string;
  readonly headerStaleBadge: string;
  readonly presetAppliedBanner: string;

  // Settings / Local Data
  readonly settingsTitle: string;
  readonly settingsStorageNote: string;
  readonly exportJsonBtn: string;
  readonly importJsonLabel: string;
  readonly clearAllDataBtn: string;
  readonly clearAllConfirm: string;
  readonly cancelAction: string;
  readonly summaryHeroTitle: string;
  readonly advancedToolsHeading: string;
  readonly advancedToolsHint: string;
  readonly importSuccess: string;
  readonly importErrTooLarge: string;
  readonly importErrInvalidJson: string;
  readonly importErrForbiddenKey: string;
  readonly importErrInvalidSchema: string;
  readonly dataClearedNotice: string;

  // Module A: Energy
  readonly whUnit: string;
  readonly minutesUnit: string;
  readonly forLoadPrefix: string;
  readonly jumpChangeLoad: string;
  readonly jumpCheckFridge: string;
  readonly jumpCheckCable: string;
  readonly energyTitle: string;
  readonly energyIntro: string;
  readonly quickPresetsLabel: string;
  readonly presetStationSmall: string;
  readonly presetStationMedium: string;
  readonly presetStationLarge: string;
  readonly presetBatteryAgm: string;
  readonly presetLoadRouter: string;
  readonly presetLoadXpon: string;
  readonly presetLoadLightPhone: string;
  readonly presetLoadLaptop: string;
  readonly presetLoadTvLight: string;
  readonly presetLoadFridgeBoiler: string;
  readonly lessThanOneCycle: string;
  readonly presetCycle42: string;
  readonly presetCycle44: string;
  readonly presetCycle62: string;
  readonly chemLfpOption: string;
  readonly chemNmcOption: string;
  readonly chemAgmOption: string;
  readonly capacityHint: string;
  readonly tempHint: string;
  readonly xponHint: string;
  readonly acVsDcSubtitle: string;
  readonly powerbankSubtitle: string;
  readonly inverterSubtitle: string;
  readonly erbSubtitle: string;
  readonly cableSubtitle: string;
  readonly wattsUnit: string;
  readonly surgeMultShort: string;
  readonly rangeHint: string;
  readonly modeBasic: string;
  readonly modeStrict: string;
  readonly modeCustom: string;
  readonly stationSectionTitle: string;
  readonly chemistryLabel: string;
  readonly capacityWhLabel: string;
  readonly tempCLabel: string;
  readonly selfHeatingLabel: string;
  readonly dodLabel: string;
  readonly sohLabel: string;
  readonly acEffLabel: string;
  readonly dcEffLabel: string;
  readonly idleWLabel: string;
  readonly peukertLabel: string;
  readonly dcIdleLabel: string;
  readonly dcIdleMiniUps: string;
  readonly dcIdleStation: string;
  readonly fridgeInverterToggle: string;
  readonly fridgeDutyNote: string;
  readonly labelWattsHelper: string;
  readonly fullChargeTimeLabel: string;
  readonly usableEnergyLabel: string;
  readonly coldChargeBlockedAlert: string;
  readonly coldChargeCautionAlert: string;
  readonly coldChargeSoftWarningAlert: string;
  readonly agmFreezeAlert: string;
  readonly highTempWarningAlert: string;
  readonly acVsDcTitle: string;
  readonly acLoadLabel: string;
  readonly xponLoadLabel: string;
  readonly acRuntimeLabel: string;
  readonly dcRuntimeLabel: string;
  readonly powerbankTitle: string;
  readonly powerbankMahLabel: string;
  readonly powerbankCellVLabel: string;
  readonly powerbankEffLabel: string;
  readonly powerbankSohLabel: string;
  readonly powerbankNominalLabel: string;
  readonly powerbankUsableLabel: string;
  readonly inverterTitle: string;
  readonly inverterRatedContLabel: string;
  readonly inverterRatedSurgeLabel: string;
  readonly inverterContTotalLabel: string;
  readonly inverterSurgeWorstLabel: string;
  readonly inverterNoAveragingNote: string;
  readonly loadBoiler: string;
  readonly loadPump: string;
  readonly loadFridge: string;
  readonly loadCustom: string;
  readonly erbTitle: string;
  readonly offHoursLabel: string;
  readonly onHoursLabel: string;
  readonly erbDrawLabel: string;
  readonly chargeModeLabel: string;
  readonly chargeModeAc: string;
  readonly chargeModeDc: string;
  readonly acChargeWLabel: string;
  readonly dcChargeWLabel: string;
  readonly chargeEffLabel: string;
  readonly erbIndexLabel: string;
  readonly recoveryRatioLabel: string;
  readonly survivableOutagesLabel: string;
  readonly survivableSustainable: string;
  readonly cableTitle: string;
  readonly cableSourceLabel: string;
  readonly cableSourceUsbABoost: string;
  readonly cableSourceUsbCPd: string;
  readonly cableSourceDcDirect: string;
  readonly cableTargetVLabel: string;
  readonly cableRequiredALabel: string;
  readonly cableUsbAMaxALabel: string;
  readonly cableSupports12vPdoLabel: string;
  readonly cablePps11vNote: string;
  readonly cablePdMaxWLabel: string;
  readonly cableMultiPortLabel: string;
  readonly cablePlugLabel: string;
  readonly devicePlugLabel: string;
  readonly cablePolarityLabel: string;
  readonly devicePolarityLabel: string;
  readonly polarityCenterPos: string;
  readonly polarityCenterNeg: string;
  readonly cableMaxOutLabel: string;
  readonly cableMultimeterAlert: string;
  readonly cableErrUsbAOvercurrent: string;
  readonly cableErrPdNo12vPdo: string;
  readonly cableErrPdPower: string;
  readonly cableWarnMultiport: string;
  readonly cableWarnLowLoad: string;
  readonly cableErrPlugMismatch: string;
  readonly cableErrReversePolarity: string;
  readonly boilerChecklistTitle: string;
  readonly boilerItemSine: string;
  readonly boilerItemNeutral: string;
  readonly boilerItemSurge: string;

  // Module B: Tariffs
  readonly billInputModeLabel: string;
  readonly billModeSimple: string;
  readonly billModeZones: string;
  readonly totalBillKwhLabel: string;
  readonly nightShareLabel: string;
  readonly nightShareLow: string;
  readonly nightShareMed: string;
  readonly nightShareHigh: string;
  readonly dayNightSplitSummary: string;
  readonly nightSplitSummary: string;
  readonly monthlyTotalBadge: string;
  readonly linkedStationLabel: string;
  readonly editInEnergyBtn: string;
  readonly customRateBase: string;
  readonly customRateNight2: string;
  readonly customRatePeak3: string;
  readonly customRateNight3: string;
  readonly customRateHeating: string;
  readonly tariffsTitle: string;
  readonly tariffsIntro: string;
  readonly tariffResolutionNote: string;
  readonly tariffExpiredAlert: string;
  readonly roundingKmuExact: string;
  readonly roundingSupplier: string;
  readonly roundingCustom: string;
  readonly heatingSeasonLabel: string;
  readonly electricHeatingLabel: string;
  readonly electricHeatingNote: string;
  readonly peakKwhLabel: string;
  readonly halfPeakKwhLabel: string;
  readonly nightKwhLabel: string;
  readonly singleZoneLabel: string;
  readonly twoZoneLabel: string;
  readonly threeZoneLabel: string;
  readonly monthlySavingLabel: string;
  readonly threeVsTwoRuleLabel: string;
  readonly threeVsTwoCheaper: string;
  readonly threeVsTwoNotCheaper: string;
  readonly paybackTitle: string;
  readonly meterCostLabel: string;
  readonly veteranDiscountLabel: string;
  readonly paybackResultLabel: string;
  readonly paybackMonthsUnit: string;
  readonly paybackImmediate: string;
  readonly paybackNever: string;
  readonly presetInvestProgram: string;
  readonly presetParam: string;
  readonly presetDtek1ph: string;
  readonly presetDtek3ph: string;
  readonly presetYasno1ph: string;
  readonly presetYasno3phExpert: string;
  readonly presetYasno1phGsm: string;
  readonly presetYasno3ph: string;
  readonly synergyTitle: string;
  readonly stationPriceLabel: string;
  readonly ratedCyclesLabel: string;
  readonly avgSohLabel: string;
  readonly roundTripEffLabel: string;
  readonly degradationCostLabel: string;
  readonly arbitrageGrossLabel: string;
  readonly arbitrageNetLabel: string;
  readonly nightRechargeSavingLabel: string;
  readonly synergyTakeaway: string;
  readonly uahUnit: string;
  readonly uahPerKwhUnit: string;
  readonly kwhUnit: string;

  // Module C: Resources
  readonly inMonthsPrefix: string;
  readonly waterNormCaption: string;
  readonly waterScopeCaption: string;
  readonly waterTotalStockLabel: string;
  readonly resourcesTitle: string;
  readonly resourcesIntro: string;
  readonly storageSubtitle: string;
  readonly waterSubtitle: string;
  readonly storageTitle: string;
  readonly storageLinkedChemistry: string;
  readonly storageTargetRange: string;
  readonly storageTempRange: string;
  readonly storageStartSocLabel: string;
  readonly storageSelfDischargeLabel: string;
  readonly storageStartDateLabel: string;
  readonly storageProjectedSocLabel: string;
  readonly storageNextCheckLabel: string;
  readonly storageBmsMemo: string;
  readonly storageOffHint: string;
  readonly waterTitle: string;
  readonly waterPresetKmu261: string;
  readonly waterPresetHousehold: string;
  readonly waterViewDrinking: string;
  readonly waterViewCooking: string;
  readonly waterViewFull: string;
  readonly waterAdultsLabel: string;
  readonly waterChildrenLabel: string;
  readonly waterTempLabel: string;
  readonly waterHeatMultiplierActive: string;
  readonly waterSealedLabel: string;
  readonly waterTapLabel: string;
  readonly waterTapAgeLabel: string;
  readonly waterTechnicalLabel: string;
  readonly waterExpired24hAlert: string;
  readonly waterNear20hAlert: string;
  readonly water24hSafetyNote: string;
  readonly waterSafeDrinkingLabel: string;
  readonly waterDailyNeedLabel: string;
  readonly waterReserveDaysLabel: string;
  readonly litersUnit: string;
  readonly litersPerDayUnit: string;
  readonly icsExportBtn: string;
  readonly icsExportDone: string;
  readonly icsEventSummaryPrefix: string;
  readonly fdaFridgeTitle: string;
  readonly fdaFridgeBody: string;
  readonly fridgeCardTitle: string;
  readonly fridgeCardSubtitle: string;
  readonly fridgeCardPrintBtn: string;
  readonly fridgeCardCopyBtn: string;
  readonly fridgeCardCopied: string;
  readonly fridgeCardPhonesLabel: string;

  // Green Zone v2.0
  readonly plan24Title: string;
  readonly plan24Subtitle: string;
  readonly plan24Hint: string;
  readonly plan24OffHoursLabel: string;
  readonly plan24MinSocLabel: string;
  readonly plan24DeficitAlert: string;
  readonly plan24OkLabel: string;
  readonly genFuelTitle: string;
  readonly genFuelSubtitle: string;
  readonly fuelTypeLabel: string;
  readonly fuelTypeE10: string;
  readonly fuelTypeA98: string;
  readonly fuelTypeDiesel: string;
  readonly fuelStorageDateLabel: string;
  readonly fuelRotateByLabel: string;
  readonly fuelRotationDueAlert: string;
  readonly fuelE10LawNote: string;
  readonly genHoursLabel: string;
  readonly genLastOilLabel: string;
  readonly genOilIntervalLabel: string;
  readonly genOilDueAlert: string;
  readonly genIcsBtn: string;
  readonly fifoTitle: string;
  readonly fifoSubtitle: string;
  readonly fifoNameLabel: string;
  readonly fifoQtyLabel: string;
  readonly fifoExpiryLabel: string;
  readonly fifoAddBtn: string;
  readonly fifoEmptyHint: string;
  readonly fifoExpiredBadge: string;
  readonly fifoSoonBadge: string;
  readonly fifoOkBadge: string;
  readonly fifoRemoveBtn: string;
  readonly officialSourcesTitle: string;

  // Green Zone v2.1B (C, D, E)
  readonly fridgeTimerTitle: string;
  readonly fridgeElapsedLabel: string;
  readonly fridgeDoorOpenedLabel: string;
  readonly fridgeFreezerLoadLabel: string;
  readonly fridgeFreezerFull: string;
  readonly fridgeFreezerHalf: string;
  readonly fridgeAbove4CLabel: string;
  readonly fridgeStatusSafe: string;
  readonly fridgeStatusCaution: string;
  readonly fridgeStatusDiscard: string;
  readonly fridgeFreezerLeftLabel: string;
  readonly roomCoolingTitle: string;
  readonly roomCoolingSubtitle: string;
  readonly roomBuildingLabel: string;
  readonly roomBuildingPanel: string;
  readonly roomBuildingBrick: string;
  readonly roomBuildingModern: string;
  readonly roomIndoorTempLabel: string;
  readonly roomOutdoorTempLabel: string;
  readonly roomTimeTo5CLabel: string;
  readonly roomTimeTo0CLabel: string;
  readonly roomNoFreezeLabel: string;
  readonly solarTitle: string;
  readonly solarEnableLabel: string;
  readonly solarRatedWLabel: string;
  readonly solarSeasonLabel: string;
  readonly solarSeasonWinter: string;
  readonly solarSeasonShoulder: string;
  readonly solarSeasonSummer: string;
  readonly solarCloudLabel: string;
  readonly solarCloudClear: string;
  readonly solarCloudPartly: string;
  readonly solarCloudOvercast: string;
  readonly solarYieldRangeLabel: string;

  // Guides Tab & Pages
  readonly guidesTitle: string;
  readonly guidesSubtitle: string;
  readonly guidesSaveOfflineBtn: string;
  readonly guidesSavingOffline: string;
  readonly guidesSavedOffline: string;
  readonly guidesOpenCta: string;
  readonly guidesCalcPresetCta: string;
  readonly guidesBackToApp: string;
  readonly guidesSourcesTitle: string;
  readonly guidesSafetyHeading: string;
  readonly guideOfflineCtaTitle: string;
  readonly guideOfflineCtaBody: string;
  readonly guideOfflineCtaBtn: string;

  // Safety & Compliance Blocks
  readonly dsnsTitle: string;
  readonly dsnsBody: string;
  readonly miaGasTitle: string;
  readonly miaGasBody: string;
  readonly humanitarianTitle: string;
  readonly humanitarianBody: string;
  readonly humanitarianU24Medical: string;
  readonly humanitarianU24Demining: string;
  readonly humanitarianRedCross: string;
  readonly footerLicenseLine: string;

  // Privacy Page (Art. 13 GDPR)
  readonly privacyPageTitle: string;
  readonly privacyMetaDesc: string;
  readonly privacyControllerHeading: string;
  readonly privacyControllerBodyPrefix: string;
  readonly privacyControllerBodySuffix: string;
  readonly privacyZeroCollectionHeading: string;
  readonly privacyZeroCollectionBody: string;
  readonly privacyCloudflareHeading: string;
  readonly privacyCloudflareBody: string;
  readonly privacyRightsHeading: string;
  readonly privacyRightsBody: string;
  readonly privacyAepdLinkLabel: string;

  // About Page
  readonly aboutPageTitle: string;
  readonly aboutMetaDesc: string;
  readonly aboutMissionHeading: string;
  readonly aboutMissionBody: string;
  readonly aboutMethodologyHeading: string;
  readonly aboutMethodologyBody: string;
  readonly aboutScopeHeading: string;
  readonly aboutScopeBody: string;
  readonly aboutLicenseHeading: string;
  readonly aboutLicenseBody: string;

  // 404 Page
  readonly notFoundTitle: string;
  readonly notFoundBody: string;
  readonly notFoundBackHome: string;
  readonly externalNewTab: string;

  // Resilience & iOS ITP Shield
  readonly iosItpTitle: string;
  readonly iosItpBody: string;
  readonly iosItpDismiss: string;
  readonly lazyErrorTitle: string;
  readonly lazyErrorRetry: string;

  // v2.2 Refinements & Family Profile 60+
  readonly fridgeCyclicWarn: string;
  readonly fridgeDiscardHint: string;
  readonly roomPeopleLabel: string;
  readonly roomCornerLabel: string;
  readonly roomRangeNote: string;
  readonly solarColdStationWarn: string;
  readonly schedulePresetsNote: string;
  readonly powerReturnTitle: string;
  readonly powerReturnBody: string;
  readonly familyProfileTitle: string;
  readonly familyProfileBtn: string;
  readonly familyProfileCopyLink: string;
  readonly familyProfileCopied: string;
  readonly copySnapshotBtn: string;
  readonly snapshotCopiedNote: string;
  readonly synergyProfilePortableBtn: string;
  readonly synergyProfileStationaryBtn: string;
  readonly loadBuilderLedChip: string;
  readonly loadBuilderLaptopChip: string;
  readonly loadBuilderBoilerChip: string;
  readonly loadBuilderClearChip: string;
  readonly solarVocCheckTitle: string;
  readonly solarVocStcLabel: string;
  readonly solarMpptMaxLabel: string;
  readonly solarColdTempLabel: string;
  readonly solarVocSafeMsg: string;
  readonly solarVocDangerMsg: string;
  readonly erbChartTitle: string;
  readonly boilerItGridNote: string;
  readonly waterPetsWeightLabel: string;
  readonly waterPetsNote: string;
  readonly waterContainersLabel: string;
  readonly waterTruckClarityNote: string;
  readonly fridgeAmbientHotLabel: string;
  readonly fridgeHotLimitBadge: string;
  readonly genCalcTitle: string;
  readonly genRatedKwLabel: string;
  readonly genLoadPctLabel: string;
  readonly genFuelPriceLabel: string;
  readonly genTankLitersLabel: string;
  readonly genGroupLitersLabel: string;
  readonly genBurnRateLabel: string;
  readonly genMia67Warn: string;
  readonly genMia1417GarageWarn: string;
  readonly roomChartTitle: string;
  readonly kgUnit: string;
  readonly roomChartWarmLabel: string;
  readonly roomChartColdLabel: string;
  readonly synergyPreviewBadge: string;
  readonly heatingModeMarginalBtn: string;
  readonly heatingModeCliffBtn: string;
  readonly heatingDocsNote: string;
  readonly threeZonePeakHint: string;
  readonly veteranExpiredNote: string;
  readonly pdCalcTitle: string;
  readonly pdMahLabel: string;
  readonly pdMaxWLabel: string;
  readonly pd20vLabel: string;
  readonly pd12vLabel: string;
  readonly pdLaptopWLabel: string;
  readonly pdRouterWLabel: string;
  readonly pdOkLabel: string;
  readonly pdNoLabel: string;
  readonly osbbTitle: string;
  readonly osbbSubtitle: string;
  readonly hybridTitle: string;
  readonly hybridDirectLoadLabel: string;
  readonly hybridDirectCostLabel: string;
  readonly hybridCycleCostLabel: string;
  readonly hybridSavingLabel: string;
  readonly coTitle: string;
  readonly coBody: string;
  readonly coIcsBtn: string;
  readonly coIcsSummary: string;
  readonly coIcsDesc: string;
  readonly genLimitsBreakdown: string;
  readonly waterPetsHeatHint: string;
  readonly alertBadgeDanger: string;
  readonly alertBadgeWarn: string;
  readonly alertBadgeInfo: string;
  readonly legalDetailsToggle: string;
  readonly asIsSimpleBadge: string;
  readonly scenarioApartmentBtn: string;
  readonly scenarioParents60Btn: string;
  readonly scenarioOsbbBtn: string;
  readonly uiModeSimpleBtn: string;
  readonly uiModeExpertBtn: string;
  readonly fontScaleBtnLabel: string;
  readonly emergencyCardOpenBtn: string;
  readonly emergencyCardCloseBtn: string;
  readonly emergencyCardTitle: string;
  readonly sohSimpleLabel: string;
  readonly sohNewBtn: string;
  readonly sohMidBtn: string;
  readonly sohOldBtn: string;
  readonly showExpertToolsBtn: string;
  readonly preOutageTitle: string;
  readonly preOutageBody: string;
  readonly resGroupWaterFridge: string;
  readonly resGroupSafetyWarmth: string;
  readonly resGroupGenFuel: string;
  readonly chartPointsToggle: string;
  readonly iosPrintBlockedHint: string;
  readonly copySnapshotSafariBtn: string;
  readonly programExpiringSoonNote: string;
  readonly programExpiredBanner: string;
  readonly uiModeGroupLabel: string;
  readonly clearCacheAlsoLabel: string;
  readonly storageQuotaWarn: string;
  readonly storageEstimatedLabel: string;
  readonly loadingSectionLabel: string;
  readonly aboutA11yHeading: string;
  readonly aboutA11yBody: string;
  readonly tapWaterTimerTitle: string;
  readonly tapWaterTimerStartBtn: string;
  readonly tapWaterTimerResetBtn: string;
  readonly tapWaterTimerIdle: string;
  readonly tapWaterTimerFresh: string;
  readonly tapWaterTimerWarn: string;
  readonly tapWaterTimerExpired: string;
  readonly tapWaterTimerConditionsHint: string;
  readonly simplePresetGroupLabel: string;
  readonly simplePresetRouterPhone: string;
  readonly simplePresetFridgeBoiler: string;
  readonly simplePresetWorkday: string;
  readonly simplePresetHouse: string;
  readonly sendParentsViberBtn: string;
  readonly sendParentsViberCopied: string;
  readonly sendParentsViberIntro: string;
  readonly sendParentsOpenBrowserHint: string;
  readonly inAppBrowserTitle: string;
  readonly inAppBrowserBody: string;
  readonly inAppBrowserDismiss: string;
  readonly webViewPrintBlockedHint: string;
  readonly fridgeQrCaption: string;
  readonly resMoreToolsAccordionTitle: string;
  readonly powerReturnTimerBtn: string;
  readonly powerReturnTimerReset: string;
  readonly powerReturnTimerActive: string;
  readonly powerReturnTimerDone: string;
  readonly boreholePresetBtn: string;
  readonly boreholeSoftStartLabel: string;
  readonly dewTitle: string;
  readonly dewIndoorTempLabel: string;
  readonly dewRhLabel: string;
  readonly dewSurfTempLabel: string;
  readonly dewPointOutLabel: string;
  readonly dewSurfRhLabel: string;
  readonly dewPanelPresetBtn: string;
  readonly dewSafeStatus: string;
  readonly dewCautionStatus: string;
  readonly dewMoldStatus: string;
  readonly dewCondStatus: string;
  readonly dewVentHint: string;
  readonly electricStoveToggleLabel: string;
  readonly electricStoveTitle: string;
  readonly electricStoveBody: string;
  readonly hydroTitle: string;
  readonly hydroTankLabel: string;
  readonly hydroPrechargeLabel: string;
  readonly hydroCutInLabel: string;
  readonly hydroCutOutLabel: string;
  readonly hydroUsableLabel: string;
  readonly hydroFlatBladderWarn: string;
  readonly hydroOverPreWarn: string;
  readonly e10SpringModeLabel: string;
  readonly e10StabilizedLabel: string;
  readonly e10SpringSeasonWarn: string;
  readonly e10SpringChecklist: string;
  readonly e10SpringIcsBtn: string;
  readonly e10SpringIcsSummary: string;
  readonly tariffScenarioLabel: string;
  readonly tariffScenarioHint: string;
  readonly tariffScenarioResetBtn: string;
  readonly nightCalcToggleLabel: string;
  readonly nightCalcBoilerLabel: string;
  readonly nightCalcLaundryLabel: string;
  readonly nightCalcDishLabel: string;
  readonly nightCalcStationLabel: string;
  readonly nightCalcApplyBtn: string;
  readonly heating3PtTitle: string;
  readonly heating3PtItems: string;
  readonly seniorCardEditBtn: string;
  readonly seniorCardDoneBtn: string;
  readonly seniorCardAllModesBtn: string;
  readonly offlineLangUnavailable: string;

  // Print Pack & About Card (StaticOnly, zero client scripts)
  readonly aboutPrintPackTitle: string;
  readonly aboutPrintPackBody: string;
  readonly aboutPrintPackBtn: string;
  readonly printPackPageTitle: string;
  readonly printPackMetaDesc: string;
  readonly printPackHeading: string;
  readonly printPackSubtitle: string;
  readonly printPackBackAbout: string;
  readonly printPackPrintHint: string;
  readonly printPackPage1Heading: string;
  readonly printPackContactsBlank: string;
  readonly printPackWaterHeading: string;
  readonly printPackWaterBody: string;
  readonly printPackFridgeHeading: string;
  readonly printPackFridgeBody: string;
  readonly printPackPage2Heading: string;
  readonly printPackBurnerHeading: string;
  readonly printPackBurnerItems: string;
  readonly printPackReturnHeading: string;
  readonly printPackReturnItems: string;
  readonly printPackHandoffHeading: string;
  readonly printPackHandoffBlank: string;
  readonly printPackFooterNote: string;

  // v4.1 Header Navigation, Guides Hub & Resources Sub-tabs
  readonly navGuidesShort: string;
  readonly navPrintPack: string;
  readonly guidesAllCta: string;
  readonly guidesOfflineStripTitle: string;
  readonly resSubtabWater: string;
  readonly resSubtabGenHome: string;
  readonly resSubtabOsbb: string;
  readonly guidesHubAllClusters: string;
  readonly guidesHubSubtitle: string;
  readonly clusterOsbb: string;
  readonly clusterBoiler: string;
  readonly clusterWater: string;
  readonly clusterTariff: string;
  readonly cluster60plus: string;
  readonly clusterGenerator: string;
  readonly clusterSolar: string;

  // v5.1 Blog layout, pagination, local search & Hero water vital
  readonly heroWaterToResourcesBtn: string;
  readonly blogCategoriesTitle: string;
  readonly blogAllPosts: string;
  readonly blogQuickScenariosTitle: string;
  readonly blogFeaturedBadge: string;
  readonly blogSearchLabel: string;
  readonly blogSearchPlaceholder: string;
  readonly blogSearchClear: string;
  readonly blogSearchEmpty: string;
  readonly blogPrevPage: string;
  readonly blogNextPage: string;
  readonly blogPageLabel: string;
  readonly blogMobileSidebarSummary: string;
  readonly blogPrintCtaCardTitle: string;
  readonly blogScenario12v: string;
  readonly blogScenarioBoiler: string;
  readonly blogScenarioWater: string;
  readonly blogScenarioOsbb: string;
  readonly tariffsInputTitle: string;
  readonly presetUndoBtn: string;
  readonly presetAppliedToast: string;
  readonly hydroRangeLabel: string;
  readonly hybridCvNote: string;
  readonly resContextGenLabel: string;
  readonly resContextOsbbLabel: string;
  readonly riskLowLabel: string;
  readonly riskMediumLabel: string;
  readonly riskHighLabel: string;
  readonly guidesLastReviewedLabel: string;
  readonly guidesRelatedTitle: string;
  readonly blogNoscriptSearch: string;
  readonly blogSearchResultsTitle: string;
  readonly clusterOsbbDesc: string;
  readonly clusterBoilerDesc: string;
  readonly clusterWaterDesc: string;
  readonly clusterTariffDesc: string;
  readonly cluster60plusDesc: string;
  readonly clusterGeneratorDesc: string;
  readonly clusterSolarDesc: string;
  readonly footerNavLabel: string;
  readonly genBurnCostShortLabel: string;
  readonly genHoursPerTankLabel: string;
  readonly tapWaterTimerZeroVolHint: string;
  readonly combinedRuntimeLabel: string;
  readonly heroCombinedHint: string;
  readonly bottleneckSharedStationNote: string;
  readonly deviceClassProxyLabel: string;
  readonly deviceClassMiniUps: string;
  readonly deviceClassSmallStation: string;
  readonly deviceClassMidStation: string;
  readonly deviceClassHomeInverter: string;
  readonly erbVerdictOk: string;
  readonly erbVerdictDeficit: string;
  readonly erbVerdictBlocked: string;
  readonly erbSyncFromLoadLabel: string;
  readonly emergencyChecklistTitle: string;
  readonly emergencyChecklistItems: string;
  readonly emergencyWaterStockLabel: string;
  readonly emergencyPrintPackBtn: string;
  readonly offlineShieldAppReady: string;
  readonly offlineShieldGuidesStatus: string;
  readonly offlineShieldDownloadBtn: string;
  readonly offlineShieldInstallBtn: string;
  readonly scenarioHouseBtn: string;
  readonly wizardTitle: string;
  readonly wizardSubtitle: string;
  readonly wizardSkipBtn: string;
  readonly wizardStep1Label: string;
  readonly wizardOptAptGas: string;
  readonly wizardOptAptNoGas: string;
  readonly wizardOptHouse: string;
  readonly wizardOptOsbb: string;
  readonly wizardStep2Label: string;
  readonly wizardLoadInternet: string;
  readonly wizardLoadBoiler: string;
  readonly wizardLoadFridge: string;
  readonly wizardLoadPump: string;
  readonly wizardLoadCare60: string;
  readonly wizardStep3Label: string;
  readonly wizardGearPowerbank: string;
  readonly wizardGearStation500: string;
  readonly wizardGearStation1000: string;
  readonly wizardGearStation2000: string;
  readonly wizardGearInverter5000: string;
  readonly wizardGearPlanning: string;
  readonly wizardApplyBtn: string;
  readonly powerbankUnifiedTitle: string;
  readonly powerbankUnifiedSubtitle: string;
  readonly powerbankStep1Label: string;
  readonly powerbankStep2Label: string;
  readonly powerbankStep3Label: string;
  readonly dewProxyDryBtn: string;
  readonly dewProxyColdCornerBtn: string;
  readonly dewProxyCondBtn: string;
  readonly hydroUncheckedAirLabel: string;
  readonly resRareToolsSummary: string;
  readonly tcoTitle: string;
  readonly tcoSubtitle: string;
  readonly tcoStationCol: string;
  readonly tcoInverterCol: string;
  readonly tcoGeneratorCol: string;
  readonly tcoHybridCol: string;
  readonly tcoInvPriceLabel: string;
  readonly tcoInvCapLabel: string;
  readonly tcoInvCyclesLabel: string;
  readonly tcoFuelPriceLabel: string;
  readonly tcoGenBurnLabel: string;
  readonly tcoGenMaintLabel: string;
  readonly tcoGenLoadKwLabel: string;
  readonly tcoGenToBattKwLabel: string;
  readonly tcoGridDayResult: string;
  readonly tcoGridNightResult: string;
  readonly tcoStationResult: string;
  readonly tcoInverterResult: string;
  readonly tcoGenDirectResult: string;
  readonly tcoHybridResult: string;
  readonly tcoDisclaimer: string;
  readonly credit673Title: string;
  readonly credit673Subtitle: string;
  readonly creditPrincipalLabel: string;
  readonly creditTermLabel: string;
  readonly creditRateLabel: string;
  readonly creditAreaLabel: string;
  readonly creditNoGreenLabel: string;
  readonly creditTierLabel: string;
  readonly creditTierNone: string;
  readonly creditTierGen: string;
  readonly creditTierSolar: string;
  readonly creditTierHybrid: string;
  readonly creditGrantResult: string;
  readonly creditNetResult: string;
  readonly creditMonthlyResult: string;
  readonly creditTotalResult: string;
  readonly creditEligibleOk: string;
  readonly creditWarnArea: string;
  readonly creditWarnGreen: string;
  readonly creditWarnPrincipal: string;
  readonly storageAmbientTempLabel: string;
  readonly storageSummerWarn: string;
  readonly storageBmsBalanceBtn: string;
  readonly boilerDrainTitle: string;
  readonly boilerDrainVolumeLabel: string;
  readonly boilerDrainConfirm1Label: string;
  readonly boilerDrainConfirm2Label: string;
  readonly boilerDrainReadyNote: string;
  readonly boilerDrainBlockedWarn: string;
  readonly inductionTitle: string;
  readonly inductionBody: string;
  readonly inductionKettleNote: string;
  readonly roomHeatingChecklistTitle: string;
  readonly roomHeatingChecklistBody: string;
}

export type StaticOnlyKeys =
  | 'htmlLang'
  | 'ogLocale'
  | 'siteTagline'
  | 'skipToContent'
  | 'themeLabel'
  | 'tabGuides'
  | 'presetAppliedBanner'
  | 'osbbTitle'
  | 'osbbSubtitle'
  | 'resMoreToolsAccordionTitle'
  | 'seniorCardAllModesBtn'
  | 'guidesTitle'
  | 'guidesSubtitle'
  | 'guidesOpenCta'
  | 'guidesCalcPresetCta'
  | 'guidesBackToApp'
  | 'guidesSourcesTitle'
  | 'guidesSafetyHeading'
  | 'guideOfflineCtaTitle'
  | 'guideOfflineCtaBody'
  | 'guideOfflineCtaBtn'
  | 'externalNewTab'
  | 'humanitarianTitle'
  | 'humanitarianBody'
  | 'humanitarianU24Medical'
  | 'humanitarianU24Demining'
  | 'humanitarianRedCross'
  | 'footerLicenseLine'
  | 'privacyPageTitle'
  | 'privacyMetaDesc'
  | 'privacyControllerHeading'
  | 'privacyControllerBodyPrefix'
  | 'privacyControllerBodySuffix'
  | 'privacyZeroCollectionHeading'
  | 'privacyZeroCollectionBody'
  | 'privacyCloudflareHeading'
  | 'privacyCloudflareBody'
  | 'privacyRightsHeading'
  | 'privacyRightsBody'
  | 'privacyAepdLinkLabel'
  | 'aboutPageTitle'
  | 'aboutMetaDesc'
  | 'aboutMissionHeading'
  | 'aboutMissionBody'
  | 'aboutMethodologyHeading'
  | 'aboutMethodologyBody'
  | 'aboutScopeHeading'
  | 'aboutScopeBody'
  | 'aboutLicenseHeading'
  | 'aboutLicenseBody'
  | 'aboutA11yHeading'
  | 'aboutA11yBody'
  | 'notFoundTitle'
  | 'notFoundBody'
  | 'notFoundBackHome'
  | 'aboutPrintPackTitle'
  | 'aboutPrintPackBody'
  | 'aboutPrintPackBtn'
  | 'printPackPageTitle'
  | 'printPackMetaDesc'
  | 'printPackHeading'
  | 'printPackSubtitle'
  | 'printPackBackAbout'
  | 'printPackPrintHint'
  | 'printPackPage1Heading'
  | 'printPackContactsBlank'
  | 'printPackWaterHeading'
  | 'printPackWaterBody'
  | 'printPackFridgeHeading'
  | 'printPackFridgeBody'
  | 'printPackPage2Heading'
  | 'printPackBurnerHeading'
  | 'printPackBurnerItems'
  | 'printPackReturnHeading'
  | 'printPackReturnItems'
  | 'printPackHandoffHeading'
  | 'printPackHandoffBlank'
  | 'printPackFooterNote'
  | 'guidesHubAllClusters'
  | 'guidesHubSubtitle'
  | 'clusterOsbb'
  | 'clusterBoiler'
  | 'clusterWater'
  | 'clusterTariff'
  | 'cluster60plus'
  | 'clusterGenerator'
  | 'clusterSolar'
  | 'blogCategoriesTitle'
  | 'blogAllPosts'
  | 'blogQuickScenariosTitle'
  | 'blogFeaturedBadge'
  | 'blogSearchLabel'
  | 'blogSearchPlaceholder'
  | 'blogSearchClear'
  | 'blogSearchEmpty'
  | 'blogPrevPage'
  | 'blogNextPage'
  | 'blogPageLabel'
  | 'blogMobileSidebarSummary'
  | 'blogPrintCtaCardTitle'
  | 'blogScenario12v'
  | 'blogScenarioBoiler'
  | 'blogScenarioWater'
  | 'blogScenarioOsbb'
  | 'guidesLastReviewedLabel'
  | 'guidesRelatedTitle'
  | 'blogNoscriptSearch'
  | 'blogSearchResultsTitle'
  | 'clusterOsbbDesc'
  | 'clusterBoilerDesc'
  | 'clusterWaterDesc'
  | 'clusterTariffDesc'
  | 'cluster60plusDesc'
  | 'clusterGeneratorDesc'
  | 'clusterSolarDesc'
  | 'footerNavLabel';

export type TariffsDictKey =
  | 'billInputModeLabel'
  | 'billModeSimple'
  | 'billModeZones'
  | 'totalBillKwhLabel'
  | 'nightShareLabel'
  | 'nightShareLow'
  | 'nightShareMed'
  | 'nightShareHigh'
  | 'dayNightSplitSummary'
  | 'nightSplitSummary'
  | 'monthlyTotalBadge'
  | 'linkedStationLabel'
  | 'customRateBase'
  | 'customRateNight2'
  | 'customRatePeak3'
  | 'customRateNight3'
  | 'customRateHeating'
  | 'tariffsTitle'
  | 'tariffsIntro'
  | 'tariffResolutionNote'
  | 'roundingKmuExact'
  | 'roundingSupplier'
  | 'roundingCustom'
  | 'heatingSeasonLabel'
  | 'electricHeatingLabel'
  | 'electricHeatingNote'
  | 'peakKwhLabel'
  | 'halfPeakKwhLabel'
  | 'nightKwhLabel'
  | 'singleZoneLabel'
  | 'twoZoneLabel'
  | 'threeZoneLabel'
  | 'monthlySavingLabel'
  | 'threeVsTwoRuleLabel'
  | 'threeVsTwoCheaper'
  | 'threeVsTwoNotCheaper'
  | 'paybackTitle'
  | 'meterCostLabel'
  | 'veteranDiscountLabel'
  | 'paybackResultLabel'
  | 'paybackImmediate'
  | 'paybackNever'
  | 'presetInvestProgram'
  | 'presetParam'
  | 'presetDtek1ph'
  | 'presetDtek3ph'
  | 'presetYasno1ph'
  | 'presetYasno3phExpert'
  | 'presetYasno1phGsm'
  | 'presetYasno3ph'
  | 'synergyTitle'
  | 'stationPriceLabel'
  | 'ratedCyclesLabel'
  | 'avgSohLabel'
  | 'roundTripEffLabel'
  | 'degradationCostLabel'
  | 'arbitrageGrossLabel'
  | 'arbitrageNetLabel'
  | 'nightRechargeSavingLabel'
  | 'synergyTakeaway'
  | 'kwhUnit'
  | 'synergyProfilePortableBtn'
  | 'synergyProfileStationaryBtn'
  | 'synergyPreviewBadge'
  | 'heatingModeMarginalBtn'
  | 'heatingModeCliffBtn'
  | 'heatingDocsNote'
  | 'threeZonePeakHint'
  | 'veteranExpiredNote'
  | 'tariffScenarioLabel'
  | 'tariffScenarioHint'
  | 'tariffScenarioResetBtn'
  | 'nightCalcToggleLabel'
  | 'nightCalcBoilerLabel'
  | 'nightCalcLaundryLabel'
  | 'nightCalcDishLabel'
  | 'nightCalcStationLabel'
  | 'nightCalcApplyBtn'
  | 'heating3PtTitle'
  | 'heating3PtItems'
  | 'tariffsInputTitle'
  | 'tcoTitle'
  | 'tcoSubtitle'
  | 'tcoStationCol'
  | 'tcoInverterCol'
  | 'tcoGeneratorCol'
  | 'tcoHybridCol'
  | 'tcoInvPriceLabel'
  | 'tcoInvCapLabel'
  | 'tcoInvCyclesLabel'
  | 'tcoFuelPriceLabel'
  | 'tcoGenBurnLabel'
  | 'tcoGenMaintLabel'
  | 'tcoGenLoadKwLabel'
  | 'tcoGenToBattKwLabel'
  | 'tcoGridDayResult'
  | 'tcoGridNightResult'
  | 'tcoStationResult'
  | 'tcoInverterResult'
  | 'tcoGenDirectResult'
  | 'tcoHybridResult'
  | 'tcoDisclaimer'
  | 'credit673Title'
  | 'credit673Subtitle'
  | 'creditPrincipalLabel'
  | 'creditTermLabel'
  | 'creditRateLabel'
  | 'creditAreaLabel'
  | 'creditNoGreenLabel'
  | 'creditTierLabel'
  | 'creditTierNone'
  | 'creditTierGen'
  | 'creditTierSolar'
  | 'creditTierHybrid'
  | 'creditGrantResult'
  | 'creditNetResult'
  | 'creditMonthlyResult'
  | 'creditTotalResult'
  | 'creditEligibleOk'
  | 'creditWarnArea'
  | 'creditWarnGreen'
  | 'creditWarnPrincipal';

export type ResourcesDictKey =
  | 'inMonthsPrefix'
  | 'waterNormCaption'
  | 'waterScopeCaption'
  | 'waterTotalStockLabel'
  | 'resourcesTitle'
  | 'resourcesIntro'
  | 'storageSubtitle'
  | 'waterSubtitle'
  | 'storageLinkedChemistry'
  | 'storageTargetRange'
  | 'storageTempRange'
  | 'storageStartSocLabel'
  | 'storageSelfDischargeLabel'
  | 'storageStartDateLabel'
  | 'storageProjectedSocLabel'
  | 'storageNextCheckLabel'
  | 'storageBmsMemo'
  | 'storageOffHint'
  | 'waterTitle'
  | 'waterPresetKmu261'
  | 'waterPresetHousehold'
  | 'waterViewDrinking'
  | 'waterViewCooking'
  | 'waterViewFull'
  | 'waterAdultsLabel'
  | 'waterChildrenLabel'
  | 'waterTempLabel'
  | 'waterHeatMultiplierActive'
  | 'waterSealedLabel'
  | 'waterTapLabel'
  | 'waterTapAgeLabel'
  | 'waterTechnicalLabel'
  | 'waterExpired24hAlert'
  | 'waterNear20hAlert'
  | 'water24hSafetyNote'
  | 'waterDailyNeedLabel'
  | 'litersPerDayUnit'
  | 'icsExportBtn'
  | 'icsExportDone'
  | 'icsEventSummaryPrefix'
  | 'fdaFridgeTitle'
  | 'fdaFridgeBody'
  | 'fridgeCardSubtitle'
  | 'fridgeCardCopyBtn'
  | 'fridgeCardCopied'
  | 'genFuelTitle'
  | 'genFuelSubtitle'
  | 'fuelTypeLabel'
  | 'fuelTypeE10'
  | 'fuelTypeA98'
  | 'fuelTypeDiesel'
  | 'fuelStorageDateLabel'
  | 'fuelRotateByLabel'
  | 'fuelRotationDueAlert'
  | 'fuelE10LawNote'
  | 'genLastOilLabel'
  | 'genOilIntervalLabel'
  | 'genOilDueAlert'
  | 'genIcsBtn'
  | 'fifoTitle'
  | 'fifoSubtitle'
  | 'fifoNameLabel'
  | 'fifoQtyLabel'
  | 'fifoExpiryLabel'
  | 'fifoAddBtn'
  | 'fifoEmptyHint'
  | 'fifoExpiredBadge'
  | 'fifoSoonBadge'
  | 'fifoOkBadge'
  | 'fifoRemoveBtn'
  | 'officialSourcesTitle'
  | 'fridgeElapsedLabel'
  | 'fridgeDoorOpenedLabel'
  | 'fridgeFreezerLoadLabel'
  | 'fridgeFreezerFull'
  | 'fridgeFreezerHalf'
  | 'fridgeAbove4CLabel'
  | 'roomCoolingTitle'
  | 'roomCoolingSubtitle'
  | 'roomBuildingLabel'
  | 'roomBuildingPanel'
  | 'roomBuildingBrick'
  | 'roomBuildingModern'
  | 'roomIndoorTempLabel'
  | 'roomOutdoorTempLabel'
  | 'roomTimeTo5CLabel'
  | 'roomTimeTo0CLabel'
  | 'roomNoFreezeLabel'
  | 'fridgeCyclicWarn'
  | 'fridgeDiscardHint'
  | 'roomPeopleLabel'
  | 'roomCornerLabel'
  | 'roomRangeNote'
  | 'waterPetsWeightLabel'
  | 'waterPetsNote'
  | 'waterContainersLabel'
  | 'waterTruckClarityNote'
  | 'fridgeAmbientHotLabel'
  | 'fridgeHotLimitBadge'
  | 'genCalcTitle'
  | 'genRatedKwLabel'
  | 'genLoadPctLabel'
  | 'genTankLitersLabel'
  | 'genGroupLitersLabel'
  | 'genBurnRateLabel'
  | 'genMia67Warn'
  | 'genMia1417GarageWarn'
  | 'roomChartTitle'
  | 'kgUnit'
  | 'roomChartWarmLabel'
  | 'roomChartColdLabel'
  | 'hybridTitle'
  | 'hybridDirectLoadLabel'
  | 'hybridDirectCostLabel'
  | 'hybridCycleCostLabel'
  | 'hybridSavingLabel'
  | 'coTitle'
  | 'coBody'
  | 'coIcsBtn'
  | 'coIcsSummary'
  | 'coIcsDesc'
  | 'genLimitsBreakdown'
  | 'waterPetsHeatHint'
  | 'resGroupWaterFridge'
  | 'resGroupSafetyWarmth'
  | 'resGroupGenFuel'
  | 'dewTitle'
  | 'dewIndoorTempLabel'
  | 'dewRhLabel'
  | 'dewSurfTempLabel'
  | 'dewPointOutLabel'
  | 'dewSurfRhLabel'
  | 'dewPanelPresetBtn'
  | 'dewSafeStatus'
  | 'dewCautionStatus'
  | 'dewMoldStatus'
  | 'dewCondStatus'
  | 'dewVentHint'
  | 'electricStoveToggleLabel'
  | 'hydroTitle'
  | 'hydroTankLabel'
  | 'hydroPrechargeLabel'
  | 'hydroCutInLabel'
  | 'hydroCutOutLabel'
  | 'hydroUsableLabel'
  | 'hydroFlatBladderWarn'
  | 'hydroOverPreWarn'
  | 'e10SpringModeLabel'
  | 'e10StabilizedLabel'
  | 'e10SpringSeasonWarn'
  | 'e10SpringChecklist'
  | 'e10SpringIcsBtn'
  | 'e10SpringIcsSummary'
  | 'resSubtabWater'
  | 'resSubtabGenHome'
  | 'resSubtabOsbb'
  | 'hydroRangeLabel'
  | 'hybridCvNote'
  | 'resContextGenLabel'
  | 'resContextOsbbLabel'
  | 'riskLowLabel'
  | 'riskMediumLabel'
  | 'riskHighLabel'
  | 'genBurnCostShortLabel'
  | 'genHoursPerTankLabel'
  | 'tapWaterTimerZeroVolHint'
  | 'dewProxyDryBtn'
  | 'dewProxyColdCornerBtn'
  | 'dewProxyCondBtn'
  | 'hydroUncheckedAirLabel'
  | 'resRareToolsSummary'
  | 'storageAmbientTempLabel'
  | 'storageSummerWarn'
  | 'storageBmsBalanceBtn'
  | 'boilerDrainTitle'
  | 'boilerDrainVolumeLabel'
  | 'boilerDrainConfirm1Label'
  | 'boilerDrainConfirm2Label'
  | 'boilerDrainReadyNote'
  | 'boilerDrainBlockedWarn'
  | 'inductionTitle'
  | 'inductionBody'
  | 'inductionKettleNote'
  | 'roomHeatingChecklistTitle'
  | 'roomHeatingChecklistBody';

export type TariffsDict = Pick<TranslationDict, TariffsDictKey>;
export type ResourcesDict = Pick<TranslationDict, ResourcesDictKey>;
export type AppDict = Omit<TranslationDict, StaticOnlyKeys | TariffsDictKey | ResourcesDictKey>;

