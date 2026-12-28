import { PsuTier, RAID_MAP, RaidMode, UPS_MAP } from './data';

export interface HomelabRigConfig {
  label: string;
  upfrontCost: number;
  baseIdleW: number;
  baseLoadW: number;
  hddCount: number;
  hddCapacityTb: number;
  hddIdleW: number;
  hddActiveW: number;
  hddSpindownHoursPerDay?: number;
  nvmeCount: number;
  ramSticks: number;
  extraPcieW: number;
  cStateBlocked?: boolean;
  staggeredSpinup?: boolean;
  separateDasPower?: boolean;
  psuRatedW: number;
  psuTier: PsuTier;
  raidMode: RaidMode;
  loadDutyPct: number;
  upsId: string;
}

export interface HomelabEvaluation {
  label: string;
  dcIdleW: number;
  dcLoadW: number;
  idleLoadPct: number;
  loadLoadPct: number;
  idleEfficiency: number;
  loadEfficiency: number;
  wallIdleW: number;
  wallLoadW: number;
  avgWallW: number;
  /** Total system spin-up peak (DC) including external DAS brick if separate */
  spinupPeakW: number;
  /** Peak load seen specifically by the main host PSU (excludes external DAS drives) */
  psuSpinupLoadW: number;
  externalDasBrickRecW: number | null;
  spinupPeak12vAmps: number;
  recommendedPsuW: number;
  psuAdequate: boolean;
  staggeredSpinupRecommended: boolean;
  dailyKwh: number;
  monthlyKwh: number;
  yearlyKwh: number;
  monthlyCost: number;
  yearlyCost: number;
  threeYearElectricityCost: number;
  threeYearTco: number;
  co2KgPerYear: number;
  rawCapacityTb: number;
  zfsSlopGiB: number;
  usableCapacityTb: number;
  usableCapacityTiB: number;
  threeYearTcoPerTiB: number | null;
  upsName: string;
  upsMaxWatts: number;
  upsIdleRuntimeMin: number;
  upsLoadRuntimeMin: number;
  upsOverloaded: boolean;
  warnings: string[];
  mathTrace: string[];
}

export interface TcoPoint {
  month: number;
  costA: number;
  costB: number;
}

export interface HomelabComparison {
  rigA: HomelabEvaluation;
  rigB: HomelabEvaluation;
  series: TcoPoint[];
  /** Exact unrounded intersection for SVG plotting */
  breakEvenMonthExact: number | null;
  breakEvenCostExact: number | null;
  /** Rounded display month (0..36) */
  breakEvenMonth: number | null;
  cheaper3Year: 'A' | 'B' | 'tie';
  threeYearSavings: number;
  powerWinner: 'A' | 'B' | 'tie';
  wattsSaved: number;
  annualKwhSaved: number;
  capacityMismatchPct: number | null;
  capacityMismatchWarning: boolean;
  cheaperRigPsuUnsafe: boolean;
}

/**
 * Continuous piecewise-linear 80 PLUS efficiency curves aligned to official
 * certification points (e.g., Titanium 10%=90%, 20%=92%, 50%=94%, 100%=90%).
 */
const PSU_CURVES: Record<PsuTier, Array<[number, number]>> = {
  pico: [
    [0, 0.76],
    [5, 0.79],
    [10, 0.82],
    [20, 0.86],
    [50, 0.88],
    [100, 0.85],
  ],
  bronze: [
    [0, 0.62],
    [5, 0.68],
    [10, 0.74],
    [20, 0.82],
    [50, 0.85],
    [100, 0.82],
  ],
  gold: [
    [0, 0.69],
    [5, 0.75],
    [10, 0.81],
    [20, 0.87],
    [50, 0.90],
    [100, 0.87],
  ],
  platinum: [
    [0, 0.73],
    [5, 0.79],
    [10, 0.85],
    [20, 0.90],
    [50, 0.92],
    [100, 0.89],
  ],
  titanium: [
    [0, 0.79],
    [5, 0.85],
    [10, 0.90],
    [20, 0.92],
    [50, 0.94],
    [100, 0.90],
  ],
};

const HDD_SPINUP_12V_W = 20;
const HDD_SPINUP_5V_W = 4;
const HDD_SPINUP_TOTAL_W = HDD_SPINUP_12V_W + HDD_SPINUP_5V_W;
const HDD_STANDBY_W = 0.8;
const CSTATE_BLOCK_PENALTY_W = 12;
const NVME_IDLE_W = 1.2;
const NVME_ACTIVE_W = 4.0;
const RAM_IDLE_W = 2.5;
const RAM_ACTIVE_W = 4.0;
const DECIMAL_TB_TO_TIB = 1000 ** 4 / 1024 ** 4;
const ZFS_SLOP_RATIO = 1 / 32; // OpenZFS spa_slop_shift=5 (3.125%)
const ZFS_SLOP_MIN_TIB = 128 / (1024 * 1024); // 128 MiB in TiB
const ZFS_SLOP_MAX_TIB = 128 / 1024; // 128 GiB = 0.125 TiB
const UPS_PEUKERT_N = 1.15;
const UPS_INVERTER_TARE_W = 8;
const UPS_INVERTER_EFF = 0.88;

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function calculatePsuEfficiency(loadPct: number, tier: PsuTier): number {
  const curve = PSU_CURVES[tier];
  const pct = clamp(loadPct, 0, 100);
  for (let i = 1; i < curve.length; i++) {
    const [x0, y0] = curve[i - 1];
    const [x1, y1] = curve[i];
    if (pct <= x1) {
      const t = (pct - x0) / (x1 - x0);
      return y0 + t * (y1 - y0);
    }
  }
  return curve[curve.length - 1][1];
}

function estimateUpsRuntimeMin(nominalBatteryWh: number, wallDrawW: number): number {
  const acLoad = Math.max(1, wallDrawW);
  const dcDraw = acLoad / UPS_INVERTER_EFF + UPS_INVERTER_TARE_W;
  // Assume nominal Wh is rated at a 20-hour discharge (C/20)
  const ratedPower20h = nominalBatteryWh / 20;
  const effectiveCapacityFactor = Math.pow(ratedPower20h / Math.max(ratedPower20h, dcDraw), UPS_PEUKERT_N - 1);
  const usableWh = nominalBatteryWh * 0.85 * effectiveCapacityFactor;
  return Math.max(0, Math.round((usableWh / dcDraw) * 60));
}

export function evaluateHomelabRig(
  cfg: HomelabRigConfig,
  electricityRate: number,
  currency = '$',
  co2KgPerKwh = 0.35
): HomelabEvaluation {
  const safeCost = Math.max(0, Number.isFinite(cfg.upfrontCost) ? cfg.upfrontCost : 0);
  const safeRate = clamp(electricityRate, 0.001, 20);
  const safeBaseIdle = clamp(cfg.baseIdleW, 0, 3000);
  const safeBaseLoad = Math.max(safeBaseIdle, clamp(cfg.baseLoadW, 0, 5000));
  const safeHdd = Math.round(clamp(cfg.hddCount, 0, 48));
  const safeHddCap = clamp(cfg.hddCapacityTb, 0, 64);
  const safeHddIdle = clamp(cfg.hddIdleW, 0, 20);
  const safeHddActive = Math.max(safeHddIdle, clamp(cfg.hddActiveW, 0, 30));

  const safeNvme = Math.round(clamp(cfg.nvmeCount, 0, 24));
  const safeRam = Math.round(clamp(cfg.ramSticks, 0, 48));
  const safeExtraPcie = clamp(cfg.extraPcieW, 0, 1000);
  const safePsu = clamp(cfg.psuRatedW, 60, 3000);
  const duty = clamp(cfg.loadDutyPct, 0, 100) / 100;
  const cStatePenaltyW = cfg.cStateBlocked ? CSTATE_BLOCK_PENALTY_W : 0;

  // The active interval already counts every drive at its active power.
  const idleHours = 24 * (1 - duty);
  const spindownHrs = clamp(cfg.hddSpindownHoursPerDay ?? 0, 0, idleHours);
  const hddSpinFraction = idleHours > 0 ? 1 - spindownHrs / idleHours : 1;
  const effectiveHddIdleW = safeHddIdle * hddSpinFraction + HDD_STANDBY_W * (1 - hddSpinFraction);

  const hostDcIdleW =
    safeBaseIdle + cStatePenaltyW + safeNvme * NVME_IDLE_W + safeRam * RAM_IDLE_W + safeExtraPcie;
  const hostDcLoadW =
    safeBaseLoad + cStatePenaltyW + safeNvme * NVME_ACTIVE_W + safeRam * RAM_ACTIVE_W + safeExtraPcie;
  const hddDcIdleW = safeHdd * effectiveHddIdleW;
  const hddDcLoadW = safeHdd * safeHddActive;

  const dcIdleW = hostDcIdleW + hddDcIdleW;
  const dcLoadW = hostDcLoadW + hddDcLoadW;

  // Separate external DAS brick gets modeled at realistic 84% switching efficiency
  const dasEff = 0.84;
  const mainPsuIdleDc = cfg.separateDasPower ? hostDcIdleW : dcIdleW;
  const mainPsuLoadDc = cfg.separateDasPower ? hostDcLoadW : dcLoadW;

  const idleLoadPct = (mainPsuIdleDc / safePsu) * 100;
  const loadLoadPct = (mainPsuLoadDc / safePsu) * 100;

  const loadEfficiency = calculatePsuEfficiency(loadLoadPct, cfg.psuTier);

  // Average wall readings after conversion, since efficiency depends on load.
  function idleWall(driveW: number) {
    const dc = hostDcIdleW + (cfg.separateDasPower ? 0 : driveW);
    return dc / calculatePsuEfficiency(100 * dc / safePsu, cfg.psuTier)
      + (cfg.separateDasPower ? driveW / dasEff : 0);
  }
  const wallIdleW = hddSpinFraction * idleWall(safeHdd * safeHddIdle)
    + (1 - hddSpinFraction) * idleWall(safeHdd * HDD_STANDBY_W);
  const idlePsuInput = cfg.separateDasPower ? idleWall(0) : wallIdleW;
  const idleEfficiency = idlePsuInput > 0 ? mainPsuIdleDc / idlePsuInput : calculatePsuEfficiency(0, cfg.psuTier);
  const wallLoadW =
    mainPsuLoadDc / loadEfficiency + (cfg.separateDasPower ? hddDcLoadW / dasEff : 0);
  const avgWallW = wallIdleW * (1 - duty) + wallLoadW * duty;

  // Spin-up peak: staggered boot spins 1 drive at a time while others wait at idle ~5W
  const hddSpinupTotalW =
    safeHdd === 0
      ? 0
      : cfg.staggeredSpinup
      ? HDD_SPINUP_TOTAL_W + Math.max(0, safeHdd - 1) * safeHddIdle
      : safeHdd * HDD_SPINUP_TOTAL_W;

  const hddSpinup12vW =
    safeHdd === 0
      ? 0
      : cfg.staggeredSpinup
      ? HDD_SPINUP_12V_W + Math.max(0, safeHdd - 1) * (safeHddIdle * 0.8)
      : safeHdd * HDD_SPINUP_12V_W;

  const hostBootSurgeW =
    safeBaseLoad * 0.85 + cStatePenaltyW + safeNvme * 3 + safeRam * 2.5 + safeExtraPcie;
  const spinupPeakW = hostBootSurgeW + hddSpinupTotalW;
  const psuSpinupLoadW = cfg.separateDasPower ? hostBootSurgeW : spinupPeakW;
  const externalDasBrickRecW =
    cfg.separateDasPower && safeHdd > 0
      ? Math.ceil((Math.max(hddSpinupTotalW, hddDcLoadW) * 1.2) / 10) * 10
      : null;
  const spinupPeak12vAmps = cfg.separateDasPower
    ? (hostBootSurgeW * 0.8) / 12
    : (hddSpinup12vW + hostBootSurgeW * 0.8) / 12;

  // Unified 1.20x headroom threshold so psuAdequate and recommendedPsuW never disagree
  const sizingW = Math.max(psuSpinupLoadW, mainPsuLoadDc);
  const recommendedPsuW = Math.ceil((sizingW * 1.2) / 50) * 50;
  const psuAdequate = safePsu >= recommendedPsuW;
  const staggeredSpinupRecommended = safeHdd >= 8 && !cfg.staggeredSpinup;

  // Convert spin-up peak to AC using PSU efficiency AT spin-up load (not steady load)
  const spinupEff = calculatePsuEfficiency((psuSpinupLoadW / safePsu) * 100, cfg.psuTier);
  const wallSpinupPeakW =
    psuSpinupLoadW / spinupEff + (cfg.separateDasPower ? hddSpinupTotalW / dasEff : 0);

  const dailyKwh = (avgWallW * 24) / 1000;
  const yearlyKwh = (avgWallW * 24 * 365) / 1000;
  const monthlyKwh = yearlyKwh / 12;
  const monthlyCost = monthlyKwh * safeRate;
  const yearlyCost = yearlyKwh * safeRate;
  const threeYearElectricityCost = yearlyCost * 3;
  const threeYearTco = safeCost + threeYearElectricityCost;
  const co2KgPerYear = yearlyKwh * co2KgPerKwh;

  // Storage capacity & OpenZFS spa_slop_shift=5 (3.125%, clamped 128 MiB .. 128 GiB)
  const raid = RAID_MAP[cfg.raidMode];
  const rawCapacityTb = safeHdd * safeHddCap;
  let usableRawTb = rawCapacityTb;
  if (raid?.isMirror) {
    usableRawTb = Math.floor(safeHdd / 2) * safeHddCap;
  } else if (raid && raid.parityDrives > 0) {
    usableRawTb = Math.max(0, safeHdd - raid.parityDrives) * safeHddCap;
  }
  const usableRawTiB = usableRawTb * DECIMAL_TB_TO_TIB;
  const slopTiB =
    raid?.isZfs && usableRawTiB > 0
      ? clamp(usableRawTiB * ZFS_SLOP_RATIO, ZFS_SLOP_MIN_TIB, ZFS_SLOP_MAX_TIB)
      : 0;
  const zfsSlopGiB = slopTiB * 1024;
  const usableCapacityTiB = Math.max(0, usableRawTiB - slopTiB);
  const usableCapacityTb = usableCapacityTiB / DECIMAL_TB_TO_TIB;
  const threeYearTcoPerTiB = usableCapacityTiB > 0 ? threeYearTco / usableCapacityTiB : null;

  // UPS runtime with Peukert derating
  const ups = UPS_MAP[cfg.upsId] ?? UPS_MAP['ups-850va'];
  const upsOverloaded = Math.max(wallLoadW, wallSpinupPeakW) > ups.maxWatts;
  const upsIdleRuntimeMin = estimateUpsRuntimeMin(ups.nominalBatteryWh, wallIdleW);
  const upsLoadRuntimeMin = estimateUpsRuntimeMin(ups.nominalBatteryWh, wallLoadW);

  const warnings: string[] = [];
  if (idleLoadPct < 10 && cfg.psuTier !== 'pico' && cfg.psuTier !== 'titanium') {
    warnings.push(
      `Low-load PSU penalty: ${round1(idleLoadPct)}% load drops ${cfg.psuTier.toUpperCase()} efficiency to ${Math.round(idleEfficiency * 100)}%, losing ~${round1(mainPsuIdleDc / idleEfficiency - mainPsuIdleDc)}W as heat.`
    );
  }
  if (!psuAdequate) {
    warnings.push(
      `PSU margin low: ${round1(sizingW)}W peak requires ≥${recommendedPsuW}W (1.20× margin) vs ${safePsu}W installed.`
    );
  }
  if (staggeredSpinupRecommended) {
    warnings.push(
      `${safeHdd} HDDs spinning simultaneously pull ~${round1(hddSpinup12vW)}W on +12V. Enable staggered spin-up in HBA/BIOS.`
    );
  }
  if (upsOverloaded) {
    warnings.push(
      `UPS overload risk: AC peak (${round1(Math.max(wallLoadW, wallSpinupPeakW))}W) exceeds ${ups.name} (${ups.maxWatts}W max).`
    );
  }

  const mathTrace = [
    `DC Load: Idle=${round1(dcIdleW)}W (base ${safeBaseIdle}W + C-state ${cStatePenaltyW}W + HDD ${round1(hddDcIdleW)}W [${spindownHrs}h/d spindown] + ${safeNvme} NVMe + ${safeRam} DIMM + ${safeExtraPcie}W PCIe), Active=${round1(dcLoadW)}W.`,
    `PSU (${safePsu}W ${cfg.psuTier.toUpperCase()}${cfg.separateDasPower ? ', host only; external DAS brick @ 84%' : ''}): Idle ${round1(idleLoadPct)}% → ${Math.round(idleEfficiency * 100)}% eff → ${round1(wallIdleW)}W wall. Active ${round1(loadLoadPct)}% → ${Math.round(loadEfficiency * 100)}% eff → ${round1(wallLoadW)}W wall.`,
    `24/7 Avg (${cfg.loadDutyPct}% active): ${round1(avgWallW)}W → ${round1(monthlyKwh)} kWh/mo (${currency}${round2(monthlyCost)}/mo @ ${currency}${safeRate}/kWh).`,
    `Spin-Up (${cfg.staggeredSpinup ? 'staggered' : 'simultaneous'}): total ${round1(spinupPeakW)}W · host PSU ${round1(psuSpinupLoadW)}W (${round1(spinupPeak12vAmps)}A @ +12V${cfg.separateDasPower ? ' host only' : ''}) · host full load ${round1(mainPsuLoadDc)}W → rec. ≥${recommendedPsuW}W${externalDasBrickRecW ? ` + external DAS ≥${externalDasBrickRecW}W` : ''}.`,
    `Storage (${raid?.shortName ?? cfg.raidMode}): ${round1(rawCapacityTb)} TB raw → ${round1(usableCapacityTiB)} TiB usable${raid?.isZfs ? ` (OpenZFS slop deducted: ${round1(zfsSlopGiB)} GiB, capped at 128 GiB)` : ' (decimal TB→TiB, no ZFS slop)'}.`,
    `UPS (${ups.name}, Peukert n=${UPS_PEUKERT_N}): ~${upsIdleRuntimeMin}m @ idle, ~${upsLoadRuntimeMin}m @ load.`,
  ];

  return {
    label: cfg.label,
    dcIdleW: round1(dcIdleW),
    dcLoadW: round1(dcLoadW),
    idleLoadPct: round1(idleLoadPct),
    loadLoadPct: round1(loadLoadPct),
    idleEfficiency: round2(idleEfficiency),
    loadEfficiency: round2(loadEfficiency),
    wallIdleW: round1(wallIdleW),
    wallLoadW: round1(wallLoadW),
    avgWallW: round1(avgWallW),
    spinupPeakW: round1(spinupPeakW),
    psuSpinupLoadW: round1(psuSpinupLoadW),
    externalDasBrickRecW,
    spinupPeak12vAmps: round1(spinupPeak12vAmps),
    recommendedPsuW,
    psuAdequate,
    staggeredSpinupRecommended,
    dailyKwh: round2(dailyKwh),
    monthlyKwh: round1(monthlyKwh),
    yearlyKwh: round1(yearlyKwh),
    monthlyCost: round2(monthlyCost),
    yearlyCost: round2(yearlyCost),
    threeYearElectricityCost: round2(threeYearElectricityCost),
    threeYearTco: round2(threeYearTco),
    co2KgPerYear: round1(co2KgPerYear),
    rawCapacityTb: round1(rawCapacityTb),
    zfsSlopGiB: round1(zfsSlopGiB),
    usableCapacityTb: round1(usableCapacityTb),
    usableCapacityTiB: round1(usableCapacityTiB),
    threeYearTcoPerTiB: threeYearTcoPerTiB !== null ? round2(threeYearTcoPerTiB) : null,
    upsName: ups.name,
    upsMaxWatts: ups.maxWatts,
    upsIdleRuntimeMin,
    upsLoadRuntimeMin,
    upsOverloaded,
    warnings,
    mathTrace,
  };
}

export function compareHomelabRigs(
  cfgA: HomelabRigConfig,
  cfgB: HomelabRigConfig,
  electricityRate: number,
  currency = '$',
  co2KgPerKwh = 0.35
): HomelabComparison {
  const rigA = evaluateHomelabRig(cfgA, electricityRate, currency, co2KgPerKwh);
  const rigB = evaluateHomelabRig(cfgB, electricityRate, currency, co2KgPerKwh);
  const safeCostA = Math.max(0, Number.isFinite(cfgA.upfrontCost) ? cfgA.upfrontCost : 0);
  const safeCostB = Math.max(0, Number.isFinite(cfgB.upfrontCost) ? cfgB.upfrontCost : 0);

  const unroundedMonthlyA = (rigA.avgWallW * 24 * 365) / 12000 * Math.max(0.001, Math.min(20, electricityRate));
  const unroundedMonthlyB = (rigB.avgWallW * 24 * 365) / 12000 * Math.max(0.001, Math.min(20, electricityRate));
  const series: TcoPoint[] = [];
  for (let m = 0; m <= 36; m++) {
    series.push({
      month: m,
      costA: round2(safeCostA + unroundedMonthlyA * m),
      costB: round2(safeCostB + unroundedMonthlyB * m),
    });
  }

  let breakEvenMonthExact: number | null = null;
  let breakEvenCostExact: number | null = null;
  const upfrontDiff = safeCostB - safeCostA;
  const monthlyDiff = unroundedMonthlyA - unroundedMonthlyB;
  if (Math.abs(monthlyDiff) > 0.01) {
    const rawM = upfrontDiff / monthlyDiff;
    if (rawM > 0 && rawM <= 36) {
      breakEvenMonthExact = rawM;
      breakEvenCostExact = safeCostA + unroundedMonthlyA * rawM;
    }
  }

  const diff3Yr = rigA.threeYearTco - rigB.threeYearTco;
  const cheaper3Year = Math.abs(diff3Yr) < 1 ? 'tie' : diff3Yr < 0 ? 'A' : 'B';
  const threeYearSavings = round2(Math.abs(diff3Yr));
  const cheaperRigPsuUnsafe =
    (cheaper3Year === 'A' && !rigA.psuAdequate) ||
    (cheaper3Year === 'B' && !rigB.psuAdequate);

  const wDiff = rigA.avgWallW - rigB.avgWallW;
  const powerWinner = Math.abs(wDiff) < 0.5 ? 'tie' : wDiff < 0 ? 'A' : 'B';
  const wattsSaved = round1(Math.abs(wDiff));
  const annualKwhSaved = round1(Math.abs(rigA.yearlyKwh - rigB.yearlyKwh));

  let capacityMismatchPct: number | null = null;
  let capacityMismatchWarning = false;
  if (rigA.usableCapacityTiB > 0 && rigB.usableCapacityTiB > 0) {
    const maxCap = Math.max(rigA.usableCapacityTiB, rigB.usableCapacityTiB);
    capacityMismatchPct = round1(
      (Math.abs(rigA.usableCapacityTiB - rigB.usableCapacityTiB) / maxCap) * 100
    );
    capacityMismatchWarning = capacityMismatchPct > 10;
  }

  return {
    rigA,
    rigB,
    series,
    breakEvenMonthExact,
    breakEvenCostExact,
    breakEvenMonth: breakEvenMonthExact !== null ? round1(breakEvenMonthExact) : null,
    cheaper3Year,
    threeYearSavings,
    powerWinner,
    wattsSaved,
    annualKwhSaved,
    capacityMismatchPct,
    capacityMismatchWarning,
    cheaperRigPsuUnsafe,
  };
}
