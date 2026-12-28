'use client';
import { CostAnswer } from '@/components/QuickAnswer';


import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  AlertTriangle,
  BatteryCharging,
  HardDrive,
  Server,
  TrendingDown,
  Zap,
} from 'lucide-react';
import {
  ELECTRICITY_MAP,
  ELECTRICITY_PRESETS,
  HOMELAB_SPEC_CHECKLIST,
  PsuTier,
  RAID_MODES,
  RIG_MAP,
  RIG_PRESETS,
  RaidMode,
  UPS_MAP,
  UPS_PRESETS,
} from '@/lib/homelab/data';
import { compareHomelabRigs, HomelabRigConfig } from '@/lib/homelab/engine';
import { HOMELAB_PRESETS } from '@/lib/homelab/presets';
import { decodeState, encodeState, formatCompactCurrency, numOr } from '@/lib/urlState';
import { CopyShareButton } from '@/components/CopyShareButton';
import { MathTransparencyPanel } from '@/components/MathTransparencyPanel';
import { SpecChecklist } from '@/components/SpecChecklist';
import { AssumptionsPanel } from '@/components/AssumptionsPanel';
import {
  HL_ASSUMPTIONS_ZH,
  HL_FORMULA_NOTE_ZH,
  localizeHomelabSpecChecklist,
  localizeHomelabWarning,
  useLocale,
} from '@/lib/i18n';

const VALID_PSU: PsuTier[] = ['pico', 'bronze', 'gold', 'platinum', 'titanium'];
const VALID_RAID: RaidMode[] = [
  'jbod',
  'raid1',
  'raid5',
  'zfs_mirror',
  'raidz1',
  'raidz2',
  'unraid1',
  'unraid2',
];
const VALID_CURRENCIES = ['$', '€', '£', 'A$', '¥'];

function fromPresetId(id: string, fxFromUsd = 1): HomelabRigConfig {
  const p = RIG_MAP[id] ?? RIG_PRESETS[0];
  return {
    label: p.name,
    upfrontCost: Math.round((p.upfrontCostUsd * fxFromUsd) / 5) * 5,
    baseIdleW: p.baseIdleW,
    baseLoadW: p.baseLoadW,
    hddCount: p.hddCount,
    hddCapacityTb: p.hddCapacityTb,
    hddIdleW: p.hddIdleW,
    hddActiveW: p.hddActiveW,
    hddSpindownHoursPerDay: p.hddSpindownHoursPerDay,
    nvmeCount: p.nvmeCount,
    ramSticks: p.ramSticks,
    extraPcieW: p.extraPcieW,
    cStateBlocked: p.cStateBlocked,
    staggeredSpinup: p.staggeredSpinup,
    separateDasPower: p.separateDasPower,
    psuRatedW: p.psuRatedW,
    psuTier: p.psuTier,
    raidMode: p.raidMode,
    loadDutyPct: p.loadDutyPct,
    upsId: p.upsId,
  };
}

function sanitizeRig(raw: unknown, fallback: HomelabRigConfig): HomelabRigConfig {
  if (!raw || typeof raw !== 'object') return fallback;
  const o = raw as Record<string, unknown>;
  const psuRaw = o.psuTier as PsuTier;
  const raidRaw = o.raidMode as RaidMode;
  const upsRaw = typeof o.upsId === 'string' && UPS_MAP[o.upsId] ? o.upsId : fallback.upsId;
  return {
    label: typeof o.label === 'string' && o.label.trim() ? o.label.slice(0, 48) : fallback.label,
    upfrontCost: numOr(o.upfrontCost, fallback.upfrontCost, 0, 1e6),
    baseIdleW: numOr(o.baseIdleW, fallback.baseIdleW, 0, 3000),
    baseLoadW: numOr(o.baseLoadW, fallback.baseLoadW, 0, 5000),
    hddCount: Math.round(numOr(o.hddCount, fallback.hddCount, 0, 48)),
    hddCapacityTb: numOr(o.hddCapacityTb, fallback.hddCapacityTb, 0, 64),
    hddIdleW: numOr(o.hddIdleW, fallback.hddIdleW, 0, 20),
    hddActiveW: numOr(o.hddActiveW, fallback.hddActiveW, 0, 30),
    hddSpindownHoursPerDay: numOr(o.hddSpindownHoursPerDay, fallback.hddSpindownHoursPerDay ?? 0, 0, 24),
    nvmeCount: Math.round(numOr(o.nvmeCount, fallback.nvmeCount, 0, 24)),
    ramSticks: Math.round(numOr(o.ramSticks, fallback.ramSticks, 0, 48)),
    extraPcieW: numOr(o.extraPcieW, fallback.extraPcieW, 0, 1000),
    cStateBlocked: Boolean(o.cStateBlocked ?? fallback.cStateBlocked),
    staggeredSpinup: Boolean(o.staggeredSpinup ?? fallback.staggeredSpinup),
    separateDasPower: Boolean(o.separateDasPower ?? fallback.separateDasPower),
    psuRatedW: numOr(o.psuRatedW, fallback.psuRatedW, 60, 3000),
    psuTier: VALID_PSU.includes(psuRaw) ? psuRaw : fallback.psuTier,
    raidMode: VALID_RAID.includes(raidRaw) ? raidRaw : fallback.raidMode,
    loadDutyPct: numOr(o.loadDutyPct, fallback.loadDutyPct, 0, 100),
    upsId: upsRaw,
  };
}

interface UrlHlState {
  e: string;
  r: number;
  c: string;
  cmp: 0 | 1;
  a: HomelabRigConfig;
  b: HomelabRigConfig;
}

const HL_ASSUMPTIONS = [
  'Base idle watts cover bare CPU, motherboard, chipset, and chassis fans only; RAM DIMMs (~2.5W idle), NVMe SSDs (~1.2W), HDDs, and add-in PCIe cards are added separately to prevent double counting.',
  'PSU efficiency uses continuous piecewise-linear curves aligned to 80 PLUS certification points (e.g., Titanium 10%=90%, 20%=92%, 50%=94%). Specific models vary by 1–3 percentage points between 115V and 230V mains.',
  'OpenZFS slop reserve follows spa_slop_shift=5 (3.125%, clamped between 128 MiB and 128 GiB). Non-ZFS modes (RAID 1, RAID 5/SHR, Unraid) deduct zero ZFS slop. RAIDZ parity padding varies by ashift/recordsize and is excluded here.',
  'UPS runtime models a Peukert discharge exponent (n=1.15), 88% inverter efficiency, and 8W tare loss for healthy VRLA batteries. Aging cells deliver significantly less runtime.',
  'Actual wall power varies heavily with BIOS C-states, ASPM, fan curves, and ambient temperature. Compare smart-plug readings with wall power estimates. Base inputs use DC power before PSU losses and exclude separately listed components.',
];

interface Props {
  initialElectricityPresetId?: string;
  initialRigA?: HomelabRigConfig;
  initialRigB?: HomelabRigConfig;
}

export function HomelabCalculator({
  initialElectricityPresetId = 'eu-de',
  initialRigA,
  initialRigB,
}: Props) {
  const { locale } = useLocale();
  const isZh = locale === 'zh';
  const searchParams = useSearchParams();

  const decoded = useMemo(
    () => decodeState<UrlHlState>(searchParams?.get('s') ?? null),
    [searchParams]
  );

  const initialElec = useMemo(() => {
    const id = decoded?.e || searchParams?.get('elec') || initialElectricityPresetId;
    return ELECTRICITY_MAP[id] ?? ELECTRICITY_MAP['eu-de'];
  }, [decoded, searchParams, initialElectricityPresetId]);

  const defaultA = useMemo(
    () => initialRigA ?? fromPresetId('dell-r730', initialElec.fxFromUsd),
    [initialRigA, initialElec.fxFromUsd]
  );
  const defaultB = useMemo(
    () => initialRigB ?? fromPresetId('n100-mini-pc', initialElec.fxFromUsd),
    [initialRigB, initialElec.fxFromUsd]
  );

  const [elecId, setElecId] = useState(initialElec.id);
  const [rateText, setRateText] = useState<string>(() => {
    const r = decoded?.r ?? searchParams?.get('rate');
    const parsed = numOr(r, initialElec.rate, 0.001, 20);
    return String(parsed);
  });
  const [currency, setCurrency] = useState<string>(() => {
    const cur = decoded?.c || searchParams?.get('cur');
    return cur && VALID_CURRENCIES.includes(cur) ? cur : initialElec.currency;
  });
  const [showCompare, setShowCompare] = useState<boolean>(() => {
    if (decoded && (decoded.cmp === 0 || decoded.cmp === 1)) return decoded.cmp === 1;
    return true;
  });
  const [rigA, setRigA] = useState<HomelabRigConfig>(() =>
    decoded?.a ? sanitizeRig(decoded.a, defaultA) : defaultA
  );
  const [rigB, setRigB] = useState<HomelabRigConfig>(() =>
    decoded?.b ? sanitizeRig(decoded.b, defaultB) : defaultB
  );

  const rate = numOr(rateText, initialElec.rate, 0.001, 20);
  const co2Factor = ELECTRICITY_MAP[elecId]?.co2KgPerKwh ?? 0.35;

  const compactToken = useMemo(
    () =>
      encodeState({
        e: elecId,
        r: rate,
        c: currency,
        cmp: showCompare ? 1 : 0,
        a: rigA,
        b: rigB,
      } satisfies UrlHlState),
    [elecId, rate, currency, showCompare, rigA, rigB]
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !compactToken) return;
    const url = new URL(window.location.href);
    url.searchParams.delete('elec');
    url.searchParams.delete('rate');
    url.searchParams.delete('cur');
    url.searchParams.delete('a');
    url.searchParams.delete('b');
    url.searchParams.set('s', compactToken);
    window.history.replaceState(null, '', url.toString());
  }, [compactToken]);

  const cmp = useMemo(
    () => compareHomelabRigs(rigA, rigB, rate, currency, co2Factor),
    [rigA, rigB, rate, currency, co2Factor]
  );

  /** Automatically scales upfront hardware costs when switching currency regions */
  function selectElectricity(nextId: string) {
    const prev = ELECTRICITY_MAP[elecId] ?? ELECTRICITY_MAP['us-avg'];
    const next = ELECTRICITY_MAP[nextId];
    if (!next) return;
    const fxRatio = next.fxFromUsd / prev.fxFromUsd;
    if (Math.abs(fxRatio - 1) > 0.005) {
      setRigA((r) => ({ ...r, upfrontCost: Math.round((r.upfrontCost * fxRatio) / 5) * 5 }));
      setRigB((r) => ({ ...r, upfrontCost: Math.round((r.upfrontCost * fxRatio) / 5) * 5 }));
    }
    setElecId(next.id);
    setRateText(String(next.rate));
    setCurrency(next.currency);
  }

  function renderRigForm(
    keyPrefix: string,
    title: string,
    accentClass: string,
    rig: HomelabRigConfig,
    setRig: (r: HomelabRigConfig) => void
  ) {
    const fx = ELECTRICITY_MAP[elecId]?.fxFromUsd ?? 1;
    return (
      <div className="panel overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-800/80 px-4 py-3">
          <span className={`flex items-center gap-2 text-xs font-semibold uppercase tracking-wider ${accentClass}`}>
            <Server className="h-3.5 w-3.5" />
            {title}
          </span>
          <select
            aria-label={`Load preset for ${title}`}
            value=""
            onChange={(e) => setRig(fromPresetId(e.target.value, fx))}
            className="rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-300 outline-none focus:border-emerald-400"
          >
            <option value="" disabled>
              {isZh ? '套用预设配置...' : 'Load preset...'}
            </option>
            {RIG_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-3 p-4">
          <div className="grid grid-cols-2 gap-2.5">
            <div className="col-span-2 sm:col-span-1">
              <label htmlFor={`${keyPrefix}-label`} className="text-[11px] text-slate-500">
                {isZh ? '方案名称' : 'Build Label'}
              </label>
              <input
                id={`${keyPrefix}-label`}
                type="text"
                value={rig.label}
                onChange={(e) => setRig({ ...rig, label: e.target.value })}
                className="input-ctrl px-2.5 py-1.5 text-xs"
              />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label htmlFor={`${keyPrefix}-cost`} className="text-[11px] text-slate-500">
                {isZh ? `前期硬件成本 (${currency})` : `Upfront Hardware (${currency})`}
              </label>
              <input
                id={`${keyPrefix}-cost`}
                type="number"
                min={0}
                value={rig.upfrontCost}
                onChange={(e) => setRig({ ...rig, upfrontCost: Math.max(0, Number(e.target.value) || 0) })}
                className="input-ctrl px-2.5 py-1.5 font-mono text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label htmlFor={`${keyPrefix}-bi`} className="text-[10px] text-slate-500">
                {isZh ? '基础待机 (W)' : 'Base Idle (W)'}
              </label>
              <input
                aria-describedby={`${keyPrefix}-base-help`}
                id={`${keyPrefix}-bi`}
                type="number"
                min={0}
                value={rig.baseIdleW}
                onChange={(e) => setRig({ ...rig, baseIdleW: Math.max(0, Number(e.target.value) || 0) })}
                className="input-ctrl px-2 py-1.5 font-mono text-xs"
              />
            </div>
            <div>
              <label htmlFor={`${keyPrefix}-bl`} className="text-[10px] text-slate-500">
                {isZh ? '基础满载 (W)' : 'Base Load (W)'}
              </label>
              <input
                aria-describedby={`${keyPrefix}-base-help`}
                id={`${keyPrefix}-bl`}
                type="number"
                min={0}
                value={rig.baseLoadW}
                onChange={(e) => setRig({ ...rig, baseLoadW: Math.max(0, Number(e.target.value) || 0) })}
                className="input-ctrl px-2 py-1.5 font-mono text-xs"
              />
            </div>
            <div>
              <label htmlFor={`${keyPrefix}-duty`} className="text-[10px] text-slate-500">
                {isZh ? '高负载占比 (%)' : 'Active Duty (%)'}
              </label>
              <input
                id={`${keyPrefix}-duty`}
                type="number"
                min={0}
                max={100}
                value={rig.loadDutyPct}
                onChange={(e) =>
                  setRig({ ...rig, loadDutyPct: Math.max(0, Math.min(100, Number(e.target.value) || 0)) })
                }
                className="input-ctrl px-2 py-1.5 font-mono text-xs"
              />
            </div>
          </div>
          <p id={`${keyPrefix}-base-help`} className="text-xs text-slate-400">
            {isZh ? '基础功耗只计 CPU、主板和风扇的直流功耗。插座读数用于核对整机墙面功耗。'
              : 'Base watts cover CPU, board and fans only (DC). Compare smart-plug readings with wall power.'}
          </p>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label htmlFor={`${keyPrefix}-hdd`} className="text-[10px] text-slate-500">
                {isZh ? '机械盘数量' : 'HDD Count'}
              </label>
              <input
                id={`${keyPrefix}-hdd`}
                type="number"
                min={0}
                max={48}
                value={rig.hddCount}
                onChange={(e) => setRig({ ...rig, hddCount: Math.max(0, Number(e.target.value) || 0) })}
                className="input-ctrl px-2 py-1.5 font-mono text-xs"
              />
            </div>
            <div>
              <label htmlFor={`${keyPrefix}-tb`} className="text-[10px] text-slate-500">
                {isZh ? '单盘容量 (TB)' : 'TB / HDD'}
              </label>
              <input
                id={`${keyPrefix}-tb`}
                type="number"
                min={0}
                max={64}
                value={rig.hddCapacityTb}
                onChange={(e) =>
                  setRig({ ...rig, hddCapacityTb: Math.max(0, Number(e.target.value) || 0) })
                }
                className="input-ctrl px-2 py-1.5 font-mono text-xs"
              />
            </div>
            <div>
              <label htmlFor={`${keyPrefix}-raid`} className="text-[10px] text-slate-500">
                {isZh ? '阵列 / 文件系统' : 'RAID / FS'}
              </label>
              <select
                id={`${keyPrefix}-raid`}
                value={rig.raidMode}
                onChange={(e) => setRig({ ...rig, raidMode: e.target.value as RaidMode })}
                className="input-ctrl px-2 py-1.5 text-xs"
              >
                {RAID_MODES.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.shortName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label htmlFor={`${keyPrefix}-psu`} className="text-[10px] text-slate-500">
                {isZh ? '电源额定 (W)' : 'PSU Rated (W)'}
              </label>
              <input
                id={`${keyPrefix}-psu`}
                type="number"
                min={60}
                max={3000}
                step={50}
                value={rig.psuRatedW}
                onChange={(e) => setRig({ ...rig, psuRatedW: Math.max(60, Number(e.target.value) || 60) })}
                className="input-ctrl px-2 py-1.5 font-mono text-xs"
              />
            </div>
            <div>
              <label htmlFor={`${keyPrefix}-tier`} className="text-[10px] text-slate-500">
                {isZh ? '电源效率等级' : 'PSU Tier'}
              </label>
              <select
                id={`${keyPrefix}-tier`}
                value={rig.psuTier}
                onChange={(e) => setRig({ ...rig, psuTier: e.target.value as PsuTier })}
                className="input-ctrl px-2 py-1.5 text-xs"
              >
                <option value="pico">{isZh ? 'PicoPSU / 外置适配器' : 'PicoPSU / Brick'}</option>
                <option value="bronze">{isZh ? '80+ 铜牌' : '80+ Bronze'}</option>
                <option value="gold">{isZh ? '80+ 金牌' : '80+ Gold'}</option>
                <option value="platinum">{isZh ? '80+ 白金' : '80+ Platinum'}</option>
                <option value="titanium">{isZh ? '80+ 钛金' : '80+ Titanium'}</option>
              </select>
            </div>
            <div>
              <label htmlFor={`${keyPrefix}-ups`} className="text-[10px] text-slate-500">
                {isZh ? 'UPS 型号' : 'UPS Model'}
              </label>
              <select
                id={`${keyPrefix}-ups`}
                value={rig.upsId}
                onChange={(e) => setRig({ ...rig, upsId: e.target.value })}
                className="input-ctrl px-2 py-1.5 text-xs"
              >
                {UPS_PRESETS.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.va}VA
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div>
              <label htmlFor={`${keyPrefix}-spin`} className="text-[10px] text-slate-500">
                {isZh ? '每日休眠 (h)' : 'Spindown h/d'}
              </label>
              <input
                id={`${keyPrefix}-spin`}
                type="number"
                min={0}
                max={24}
                value={rig.hddSpindownHoursPerDay ?? 0}
                onChange={(e) =>
                  setRig({
                    ...rig,
                    hddSpindownHoursPerDay: Math.max(0, Math.min(24, Number(e.target.value) || 0)),
                  })
                }
                className="input-ctrl px-2 py-1.5 font-mono text-xs"
              />
              <p className="text-[10px] text-slate-400">
                {isZh ? '仅计待机时段，上限 ' : 'Idle only, max '}
                {+(24 * (1 - rig.loadDutyPct / 100)).toFixed(2)} h
              </p>
            </div>
            <div>
              <label htmlFor={`${keyPrefix}-nvme`} className="text-[10px] text-slate-500">
                {isZh ? 'NVMe 数量' : 'NVMe #'}
              </label>
              <input
                id={`${keyPrefix}-nvme`}
                type="number"
                min={0}
                max={24}
                value={rig.nvmeCount}
                onChange={(e) => setRig({ ...rig, nvmeCount: Math.max(0, Number(e.target.value) || 0) })}
                className="input-ctrl px-2 py-1.5 font-mono text-xs"
              />
            </div>
            <div>
              <label htmlFor={`${keyPrefix}-ram`} className="text-[10px] text-slate-500">
                {isZh ? '内存条数' : 'RAM DIMMs'}
              </label>
              <input
                id={`${keyPrefix}-ram`}
                type="number"
                min={0}
                max={48}
                value={rig.ramSticks}
                onChange={(e) => setRig({ ...rig, ramSticks: Math.max(0, Number(e.target.value) || 0) })}
                className="input-ctrl px-2 py-1.5 font-mono text-xs"
              />
            </div>
            <div>
              <label htmlFor={`${keyPrefix}-pcie`} className="text-[10px] text-slate-500">
                {isZh ? 'PCIe/HBA 功耗 (W)' : 'PCIe/HBA W'}
              </label>
              <input
                id={`${keyPrefix}-pcie`}
                type="number"
                min={0}
                value={rig.extraPcieW}
                onChange={(e) => setRig({ ...rig, extraPcieW: Math.max(0, Number(e.target.value) || 0) })}
                className="input-ctrl px-2 py-1.5 font-mono text-xs"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1 text-[11px]">
            <label className="flex cursor-pointer items-center gap-1.5 rounded border border-slate-800 bg-slate-950/60 px-2 py-1 text-slate-300">
              <input
                type="checkbox"
                checked={Boolean(rig.cStateBlocked)}
                onChange={(e) => setRig({ ...rig, cStateBlocked: e.target.checked })}
                className="h-3 w-3 accent-amber-400"
              />
              {isZh ? 'HBA 阻断 CPU 休眠 (+12W)' : 'HBA blocks C-states (+12W)'}
            </label>
            <label className="flex cursor-pointer items-center gap-1.5 rounded border border-slate-800 bg-slate-950/60 px-2 py-1 text-slate-300">
              <input
                type="checkbox"
                checked={Boolean(rig.staggeredSpinup)}
                onChange={(e) => setRig({ ...rig, staggeredSpinup: e.target.checked })}
                className="h-3 w-3 accent-emerald-400"
              />
              {isZh ? '开启错峰启动' : 'Staggered spin-up'}
            </label>
            <label className="flex cursor-pointer items-center gap-1.5 rounded border border-slate-800 bg-slate-950/60 px-2 py-1 text-slate-300">
              <input
                type="checkbox"
                checked={Boolean(rig.separateDasPower)}
                onChange={(e) => setRig({ ...rig, separateDasPower: e.target.checked })}
                className="h-3 w-3 accent-cyan-400"
              />
              {isZh ? '外接独立硬盘柜电源' : 'Separate DAS brick'}
            </label>
          </div>
        </div>
      </div>
    );
  }

  // Responsive SVG Crossover Chart (no forced min-width horizontal scroll)
  const chartW = 680;
  const chartH = 264;
  const padL = 74;
  const padR = 20;
  const padT = 26;
  const padB = 34;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;
  const maxCost =
    Math.max(100, ...cmp.series.map((pt) => Math.max(pt.costA, pt.costB))) * 1.08;
  const sx = (m: number) => padL + (m / 36) * innerW;
  const sy = (c: number) => padT + innerH - (c / maxCost) * innerH;
  const pathA = cmp.series
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${sx(pt.month).toFixed(1)} ${sy(pt.costA).toFixed(1)}`)
    .join(' ');
  const pathB = cmp.series
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${sx(pt.month).toFixed(1)} ${sy(pt.costB).toFixed(1)}`)
    .join(' ');

  const beX = cmp.breakEvenMonthExact !== null ? sx(cmp.breakEvenMonthExact) : null;
  const beY = cmp.breakEvenCostExact !== null ? sy(cmp.breakEvenCostExact) : null;
  const pillW = 132;
  const pillX = beX !== null ? Math.min(chartW - padR - pillW, Math.max(padL + 6, beX - pillW / 2)) : 0;

  return (
    <div className="space-y-6">
      <CostAnswer cmp={cmp} currency={currency} rate={rate} compare={showCompare} />
      {/* Top Bar */}
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/90 p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="label-ctrl" htmlFor="hl-elec">
              {isZh ? '电价地区（自动按汇率换算成本）' : 'Electricity Region (auto-scales FX)'}
            </label>
            <select
              id="hl-elec"
              value={elecId}
              onChange={(e) => selectElectricity(e.target.value)}
              className="input-ctrl min-w-[205px] py-1.5 text-xs"
            >
              {ELECTRICITY_PRESETS.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.label}
                </option>
              ))}
            </select>
          </div>
          <div className="w-28">
            <label className="label-ctrl" htmlFor="hl-rate">
              {isZh ? `电价 (${currency}/度)` : `Rate (${currency}/kWh)`}
            </label>
            <input
              id="hl-rate"
              type="text"
              inputMode="decimal"
              value={rateText}
              onChange={(e) => setRateText(e.target.value)}
              className="input-ctrl py-1.5 font-mono text-xs"
            />
          </div>
          <label
            htmlFor="hl-compare"
            className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-1.5 text-xs text-slate-300"
          >
            <input
              id="hl-compare"
              type="checkbox"
              checked={showCompare}
              onChange={(e) => setShowCompare(e.target.checked)}
              className="h-3.5 w-3.5 accent-emerald-400"
            />
            {isZh ? '对比方案 A vs B' : 'Compare A vs B'}
          </label>
        </div>
        <CopyShareButton basePath="/homelab-power-tco" queryParams={{ s: compactToken }} />
      </div>

      {/* Headline Verdict */}
      {showCompare && (
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-4">
              <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-300">
                <TrendingDown className="h-3.5 w-3.5" />
                {isZh ? '3 年总成本差额' : '3-Year Total Difference'}
              </div>
              <div className="metric-val mt-1 text-2xl font-bold text-white">
                {currency}
                {cmp.threeYearSavings.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </div>
              <p className="mt-0.5 text-xs text-emerald-200/80">
                {cmp.cheaper3Year === 'tie'
                  ? isZh
                    ? '36 个月基本持平'
                    : 'Essentially tied over 36 months'
                  : isZh
                  ? `${cmp.cheaper3Year === 'A' ? rigA.label : rigB.label} 总成本更低`
                  : `${cmp.cheaper3Year === 'A' ? rigA.label : rigB.label} lower TCO`}
                {cmp.cheaperRigPsuUnsafe && (
                  <span className="ml-1.5 rounded bg-rose-500/20 px-1.5 py-0.5 font-mono text-[10px] text-rose-300">
                    {isZh ? '电源余量不足' : 'Low PSU headroom'}
                  </span>
                )}
              </p>
            </div>
            <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/5 p-4">
              <div className="text-xs font-medium text-cyan-300">
                {isZh ? '电费回本周期' : 'Break-Even Crossover'}
              </div>
              <div className="metric-val mt-1 text-2xl font-bold text-white">
                {cmp.breakEvenMonth !== null
                  ? isZh
                    ? `第 ${cmp.breakEvenMonth} 个月`
                    : `Month ${cmp.breakEvenMonth}`
                  : isZh
                  ? '无交叉点'
                  : 'No crossover'}
              </div>
              <p className="mt-0.5 text-xs text-slate-400">
                {cmp.breakEvenMonth !== null
                  ? isZh
                    ? '省下的电费追平前期差价的时间点'
                    : 'When lower wattage overtakes upfront price'
                  : isZh
                  ? '0–36 个月内全程由同一套方案更省钱'
                  : 'Same cost leader from Month 0 to 36'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-4">
              <div className="flex items-center gap-1.5 text-xs font-medium text-amber-300">
                <Zap className="h-3.5 w-3.5" />
                {isZh ? '功耗与碳排差距' : 'Power & Carbon Gap'}
              </div>
              <div className="metric-val mt-1 text-2xl font-bold text-white">
                {isZh ? `平均省 ${cmp.wattsSaved}W` : `${cmp.wattsSaved}W avg`}
              </div>
              <p className="mt-0.5 text-xs text-slate-400">
                {isZh
                  ? `约 ${cmp.annualKwhSaved} 度/年 · 约 ${Math.round(Math.abs(cmp.rigA.co2KgPerYear - cmp.rigB.co2KgPerYear))} kg CO₂/年`
                  : `~${cmp.annualKwhSaved} kWh/yr · ~${Math.round(Math.abs(cmp.rigA.co2KgPerYear - cmp.rigB.co2KgPerYear))} kg CO₂/yr`}
              </p>
            </div>
          </div>

          {cmp.capacityMismatchWarning && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/5 px-3.5 py-2.5 text-xs text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              {isZh ? (
                <span>
                  容量不对等（相差 {cmp.capacityMismatchPct}%）：方案 A 可用{' '}
                  <strong>{cmp.rigA.usableCapacityTiB} TiB</strong> vs 方案 B 可用{' '}
                  <strong>{cmp.rigB.usableCapacityTiB} TiB</strong>。建议结合下方的 3 年{' '}
                  <strong>{currency}/TiB</strong> 单价一并对比。
                </span>
              ) : (
                <span>
                  Capacity mismatch ({cmp.capacityMismatchPct}% difference): Config A has{' '}
                  <strong>{cmp.rigA.usableCapacityTiB} TiB</strong> vs Config B{' '}
                  <strong>{cmp.rigB.usableCapacityTiB} TiB</strong> usable. Compare the 3-year{' '}
                  <strong>{currency}/TiB</strong> figures below alongside total cost.
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* 36-Month SVG Crossover Chart */}
      {showCompare && (
        <div className="panel p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-white">
                {isZh
                  ? '36 个月累计总成本（硬件 + 电费）'
                  : '36-Month Cumulative Total Cost (Hardware + Electricity)'}
              </h2>
              <p className="text-xs text-slate-500">
                {isZh
                  ? `连续 80 PLUS 电源效率曲线 · ${currency}${rate}/度`
                  : `Continuous 80 PLUS PSU curve at ${currency}${rate}/kWh`}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5 text-amber-300">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                A: {rigA.label}
              </span>
              <span className="flex items-center gap-1.5 text-emerald-300">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                B: {rigB.label}
              </span>
            </div>
          </div>

          <div className="mt-3">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full"
              role="img"
              aria-label="36-month cumulative TCO crossover chart"
            >
              {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                const y = padT + innerH - t * innerH;
                const val = t * maxCost;
                return (
                  <g key={t}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={chartW - padR}
                      y2={y}
                      stroke="#1e293b"
                      strokeDasharray="3 3"
                    />
                    <text
                      x={padL - 8}
                      y={y + 4}
                      textAnchor="end"
                      fontSize="10.5"
                      fontFamily="monospace"
                      fill="#64748b"
                    >
                      {formatCompactCurrency(currency, val)}
                    </text>
                  </g>
                );
              })}

              {[0, 6, 12, 18, 24, 30, 36].map((m) => (
                <text
                  key={m}
                  x={sx(m)}
                  y={chartH - 10}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontFamily="monospace"
                  fill="#64748b"
                >
                  {isZh ? `${m}月` : `Mo ${m}`}
                </text>
              ))}

              <path d={pathA} fill="none" stroke="#fbbf24" strokeWidth="2.5" strokeLinecap="round" />
              <path d={pathB} fill="none" stroke="#34d399" strokeWidth="2.5" strokeLinecap="round" />

              {beX !== null && beY !== null && cmp.breakEvenMonth !== null && (
                <g>
                  <line
                    x1={beX}
                    y1={padT}
                    x2={beX}
                    y2={padT + innerH}
                    stroke="#22d3ee"
                    strokeDasharray="4 4"
                    opacity={0.7}
                  />
                  <circle cx={beX} cy={beY} r={5} fill="#22d3ee" stroke="#070b14" strokeWidth={2} />
                  <rect
                    x={pillX}
                    y={3}
                    width={pillW}
                    height="19"
                    rx="4"
                    fill="#083344"
                    stroke="#22d3ee"
                    strokeWidth="0.7"
                  />
                  <text
                    x={pillX + pillW / 2}
                    y="16"
                    textAnchor="middle"
                    fontSize="10"
                    fontFamily="monospace"
                    fill="#a5f3fc"
                  >
                    {isZh
                      ? `第 ${cmp.breakEvenMonth} 月回本`
                      : `Break-even Mo ${cmp.breakEvenMonth}`}
                  </text>
                </g>
              )}
            </svg>
          </div>
        </div>
      )}

      {/* Inputs */}
      <div className={`grid gap-5 ${showCompare ? 'lg:grid-cols-2' : 'lg:grid-cols-1'}`}>
        {renderRigForm('hl-a', isZh ? '方案 A' : 'Config A', 'text-amber-300', rigA, setRigA)}
        {showCompare && renderRigForm('hl-b', isZh ? '方案 B' : 'Config B', 'text-emerald-300', rigB, setRigB)}
      </div>

      {/* Metrics */}
      <div className={`grid gap-5 ${showCompare ? 'lg:grid-cols-2' : 'lg:grid-cols-1'}`}>
        {(showCompare
          ? [
              { ev: cmp.rigA, installedPsu: rigA.psuRatedW, accent: 'text-amber-300', badge: 'A' },
              { ev: cmp.rigB, installedPsu: rigB.psuRatedW, accent: 'text-emerald-300', badge: 'B' },
            ]
          : [{ ev: cmp.rigA, installedPsu: rigA.psuRatedW, accent: 'text-amber-300', badge: 'A' }]
        ).map(({ ev, installedPsu, accent, badge }) => (
          <div key={badge} className="panel space-y-4 p-5">
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
              <div>
                <span className={`font-mono text-xs font-bold ${accent}`}>
                  {isZh ? `方案 ${badge}` : `CONFIG ${badge}`}
                </span>
                <h3 className="text-base font-semibold text-white">{ev.label}</h3>
              </div>
              <div className="text-right">
                <div className="text-[11px] text-slate-500">{isZh ? '3 年总成本' : '3-Year TCO'}</div>
                <div className="metric-val text-xl font-bold text-white">
                  {currency}
                  {Math.round(ev.threeYearTco).toLocaleString()}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-2.5">
                <div className="text-[10px] text-slate-500">{isZh ? '插座待机功耗' : 'Wall Idle'}</div>
                <div className="metric-val mt-0.5 text-sm font-bold text-slate-100">{ev.wallIdleW}W</div>
                <div className="font-mono text-[10px] text-slate-500">
                  {isZh
                    ? `主机电源效率 ${Math.round(ev.idleEfficiency * 100)}%`
                    : `${Math.round(ev.idleEfficiency * 100)}% host eff`}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-2.5">
                <div className="text-[10px] text-slate-500">{isZh ? '年电费' : 'Yearly Power'}</div>
                <div className="metric-val mt-0.5 text-sm font-bold text-slate-100">
                  {currency}
                  {Math.round(ev.yearlyCost)}
                </div>
                <div className="font-mono text-[10px] text-slate-500">
                  {isZh ? `${ev.yearlyKwh} 度/年` : `${ev.yearlyKwh} kWh/yr`}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-2.5">
                <div className="flex items-center gap-1 text-[10px] text-slate-500">
                  <HardDrive className="h-3 w-3" /> {isZh ? '实际可用容量' : 'Usable TiB'}
                </div>
                <div className="metric-val mt-0.5 text-sm font-bold text-cyan-300">
                  {ev.usableCapacityTiB} TiB
                </div>
                <div className="font-mono text-[10px] text-slate-500">
                  {ev.threeYearTcoPerTiB !== null
                    ? `${currency}${ev.threeYearTcoPerTiB}/TiB`
                    : isZh
                    ? '仅计算节点'
                    : 'Compute only'}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-2.5">
                <div className="flex items-center gap-1 text-[10px] text-slate-500">
                  <BatteryCharging className="h-3 w-3" /> {isZh ? 'UPS 待机续航' : 'UPS Idle'}
                </div>
                <div
                  className={`metric-val mt-0.5 text-sm font-bold ${
                    ev.upsOverloaded ? 'text-rose-400' : 'text-emerald-300'
                  }`}
                >
                  {isZh ? `${ev.upsIdleRuntimeMin} 分钟` : `${ev.upsIdleRuntimeMin} min`}
                </div>
                <div className="font-mono text-[10px] text-slate-500">
                  {isZh ? `满载 ${ev.upsLoadRuntimeMin}m` : `${ev.upsLoadRuntimeMin}m @ load`}
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-medium text-slate-300">
                  {isZh ? '主机电源冷启动峰值：' : 'Host PSU Spin-Up Load: '}
                  <span className="metric-val font-bold text-white">
                    {ev.psuSpinupLoadW}W
                  </span>
                  <span className="ml-1.5 text-[11px] text-slate-500">
                    {isZh
                      ? `（整机 ${ev.spinupPeakW}W · 主机 ${ev.spinupPeak12vAmps}A @ +12V）`
                      : `(system ${ev.spinupPeakW}W · host ${ev.spinupPeak12vAmps}A @ +12V)`}
                  </span>
                </span>
                <span
                  className={`font-mono text-[11px] font-semibold ${
                    ev.psuAdequate ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {isZh
                    ? `已配 ${installedPsu}W · 建议 ≥ ${ev.recommendedPsuW}W`
                    : `Installed ${installedPsu}W · Rec. ≥ ${ev.recommendedPsuW}W`}
                  {ev.externalDasBrickRecW
                    ? isZh
                      ? ` + ${ev.externalDasBrickRecW}W 硬盘柜`
                      : ` + ${ev.externalDasBrickRecW}W DAS`
                    : ''}
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all ${
                    ev.psuAdequate ? 'bg-emerald-400' : 'bg-rose-500'
                  }`}
                  style={{
                    width: `${Math.min(100, (ev.psuSpinupLoadW / Math.max(installedPsu, 1)) * 100)}%`,
                  }}
                />
              </div>
            </div>

            {ev.warnings.length > 0 && (
              <div className="space-y-1.5">
                {ev.warnings.map((w, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-xs text-amber-200"
                  >
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{localizeHomelabWarning(w, locale)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <MathTransparencyPanel
        lines={[
          isZh ? '--- 方案 A ---' : '--- CONFIG A ---',
          ...cmp.rigA.mathTrace,
          ...(showCompare ? [isZh ? '--- 方案 B ---' : '--- CONFIG B ---', ...cmp.rigB.mathTrace] : []),
        ]}
        formulaNote={
          isZh
            ? HL_FORMULA_NOTE_ZH
            : 'Models continuous 80 PLUS PSU curves, separate DAS brick efficiency (84%), +12V/+5V HDD spin-up peaks, staggered vs simultaneous boot, OpenZFS spa_slop_shift=5 (capped 128 GiB), and Peukert VRLA UPS runtime (n=1.15 + 8W inverter tare).'
        }
      />

      <AssumptionsPanel items={isZh ? HL_ASSUMPTIONS_ZH : HL_ASSUMPTIONS} />

      <SpecChecklist
        title={isZh ? '实测与电源保护核对清单' : 'Measurement & Protection Checklist'}
        subtitle={
          isZh
            ? '用于验证真实墙面功耗与硬盘冷启动安全性的硬件选型参考（零商业推广链接）。'
            : 'Non-commercial hardware criteria for validating real-world draw and cold spin-up safety.'
        }
        items={localizeHomelabSpecChecklist(HOMELAB_SPEC_CHECKLIST, locale)}
      />

      <section className="panel p-5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          {isZh ? '常见 Homelab 与 NAS 对比预设' : 'Common Homelab & NAS Comparisons'}
        </h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {HOMELAB_PRESETS.slice(0, 6).map((p) => (
            <Link
              key={p.slug}
              href={`/homelab-power-tco/${p.slug}`}
              className="rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1.5 text-xs text-slate-300 transition hover:border-emerald-500/40 hover:text-emerald-200"
            >
              {p.shortTitle}
            </Link>
          ))}
        </div>
        {HOMELAB_PRESETS.length > 6 && (
          <details className="mt-3">
            <summary className="cursor-pointer text-xs text-slate-400 hover:text-emerald-300">
              {isZh
                ? `展开其余 ${HOMELAB_PRESETS.length - 6} 组对比`
                : `Show ${HOMELAB_PRESETS.length - 6} more comparisons`}
            </summary>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {HOMELAB_PRESETS.slice(6).map((p) => (
                <Link
                  key={p.slug}
                  href={`/homelab-power-tco/${p.slug}`}
                  className="rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1.5 text-xs text-slate-300 transition hover:border-emerald-500/40 hover:text-emerald-200"
                >
                  {p.shortTitle}
                </Link>
              ))}
            </div>
          </details>
        )}
      </section>
    </div>
  );
}
