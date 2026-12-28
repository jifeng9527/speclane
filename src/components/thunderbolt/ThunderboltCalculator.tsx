'use client';
import { DisplayAnswer } from '@/components/QuickAnswer';


import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  AlertTriangle,
  CheckCircle2,
  Laptop,
  Monitor,
  Plus,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  ChromaSubsampling,
  ColorDepth,
  DOCK_MAP,
  DOCK_PRESETS,
  DscMode,
  HOST_MAP,
  HOST_PRESETS,
  MONITOR_MAP,
  MONITOR_PRESETS,
} from '@/lib/thunderbolt/data';
import {
  DisplayConfig,
  evaluateThunderboltSetup,
  ThunderboltInput,
} from '@/lib/thunderbolt/engine';
import { THUNDERBOLT_PRESETS } from '@/lib/thunderbolt/presets';
import { decodeState, encodeState, numOr } from '@/lib/urlState';
import { CopyShareButton } from '@/components/CopyShareButton';
import { MathTransparencyPanel } from '@/components/MathTransparencyPanel';
import { SpecChecklist } from '@/components/SpecChecklist';
import { AssumptionsPanel } from '@/components/AssumptionsPanel';
import {
  TB_ASSUMPTIONS_ZH,
  TB_DOCK_DATA_LABEL_ZH,
  TB_DOCK_NOTES_ZH,
  TB_FORMULA_NOTE_ZH,
  TB_HOST_NOTES_ZH,
  localizeTbDiagnostic,
  localizeTbSpecChecklist,
  useLocale,
} from '@/lib/i18n';

interface CompactTbState {
  h: string;
  k: string;
  l: 0 | 1;
  d: Array<{
    n: string;
    w: number;
    hg: number;
    r: number;
    b: ColorDepth;
    c: ChromaSubsampling;
    sc: 0 | 1;
    m: DscMode;
  }>;
}

function sanitizeDisplays(raw: unknown): DisplayConfig[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 4) return null;
  const seen = new Set<string>();
  return raw.map((item, idx) => {
    const o = (item ?? {}) as Record<string, unknown>;
    let id = typeof o.id === 'string' && o.id ? o.id : `d${idx + 1}`;
    if (seen.has(id)) id = `d${idx + 1}-${id}`;
    seen.add(id);
    const modeRaw = o.m ?? o.dscMode;
    const dscMode: DscMode =
      modeRaw === 'force' || modeRaw === 'off' || modeRaw === 'auto'
        ? modeRaw
        : o.dscEnabled === false
        ? 'off'
        : 'auto';
    const bVal = o.b ?? o.colorDepth;
    const cVal = o.c ?? o.chroma;
    const scRaw = o.sc ?? o.supportsDSC;
    return {
      id,
      label: typeof (o.n ?? o.label) === 'string' ? String(o.n ?? o.label) : `Display ${idx + 1}`,
      width: numOr(o.w ?? o.width, 3840, 640, 15360),
      height: numOr(o.hg ?? o.height, 2160, 480, 8640),
      refreshHz: numOr(o.r ?? o.refreshHz, 60, 24, 500),
      colorDepth: bVal === 10 || bVal === '10' ? 10 : 8,
      chroma: cVal === '4:2:2' || cVal === '4:2:0' ? cVal : '4:4:4',
      supportsDSC: scRaw === undefined ? true : Boolean(scRaw),
      dscMode,
    };
  });
}

const DEFAULT_INPUT: ThunderboltInput = {
  hostId: 'mac-m4-base',
  dockId: 'tb4-dock',
  clamshellMode: false,
  displays: [
    {
      ...MONITOR_MAP['4k-120-10'],
      id: 'd1',
      label: 'Display 1 (4K 120Hz)',
      dscMode: 'auto',
    },
    {
      ...MONITOR_MAP['4k-60-8'],
      id: 'd2',
      label: 'Display 2 (4K 60Hz)',
      dscMode: 'auto',
    },
  ],
};

const TB_ASSUMPTIONS = [
  'Pixel clocks use VESA CVT-RB v2 (fixed 8-line V_SYNC_RND, 460 µs min VBI, 1 kHz step). Real monitors using CVT-RB v1, CTA-861, or custom EDID timings can vary by 1–4%.',
  'DSC defaults to Auto and engages only when a stream exceeds the single-tunnel cap or combined streams exceed the usable dock budget. Real VESA DSC 1.2a negotiates in 1/16 bpp steps (commonly 8–12 bpp); this tool models conservative 8 bpp (8-bit) / 10 bpp (10-bit) targets.',
  'DP 1.4 HBR3 deducts ~2.4% FEC overhead (25.92 → 25.30 Gbps) whenever DSC is active. DP 2.1 UHBR20 (77.37 Gbps) already accounts for 128b/132b encoding and FEC.',
  'Single-cable display limits depend on both the dock controller and the host chip: M1–M4 Apple Silicon chips cap a single Thunderbolt port at 2 external displays, while M5 Pro supports up to 3 and M5 Max up to 4 over one TB5 port (Apple Support 149461). Lack of DisplayPort MST on macOS is a separate limitation and still applies.',
];

interface Props {
  initialInput?: ThunderboltInput;
}

export function ThunderboltCalculator({ initialInput }: Props) {
  const { locale } = useLocale();
  const isZh = locale === 'zh';
  const searchParams = useSearchParams();
  const base = initialInput ?? DEFAULT_INPUT;

  const decodedCompact = useMemo(() => {
    const s = searchParams?.get('s');
    return decodeState<CompactTbState>(s ?? null);
  }, [searchParams]);

  const [hostId, setHostId] = useState<string>(() => {
    if (decodedCompact?.h && HOST_MAP[decodedCompact.h]) return decodedCompact.h;
    const legacy = searchParams?.get('host');
    if (legacy && HOST_MAP[legacy]) return legacy;
    return base.hostId;
  });

  const [dockId, setDockId] = useState<string>(() => {
    if (decodedCompact?.k && DOCK_MAP[decodedCompact.k]) return decodedCompact.k;
    const legacy = searchParams?.get('dock');
    if (legacy && DOCK_MAP[legacy]) return legacy;
    return base.dockId;
  });

  const [clamshellMode, setClamshellMode] = useState<boolean>(() => {
    if (decodedCompact && (decodedCompact.l === 0 || decodedCompact.l === 1)) {
      return decodedCompact.l === 1;
    }
    const q = searchParams?.get('lid');
    if (q === 'closed') return true;
    if (q === 'open') return false;
    return base.clamshellMode;
  });

  const [displays, setDisplays] = useState<DisplayConfig[]>(() => {
    if (decodedCompact?.d) {
      const cleaned = sanitizeDisplays(decodedCompact.d);
      if (cleaned) return cleaned;
    }
    const legacyD = searchParams?.get('d');
    if (legacyD) {
      try {
        const cleaned = sanitizeDisplays(JSON.parse(legacyD));
        if (cleaned) return cleaned;
      } catch {
        // ignore invalid legacy param
      }
    }
    return base.displays;
  });

  const compactToken = useMemo(() => {
    const payload: CompactTbState = {
      h: hostId,
      k: dockId,
      l: clamshellMode ? 1 : 0,
      d: displays.map((d) => ({
        n: d.label,
        w: d.width,
        hg: d.height,
        r: d.refreshHz,
        b: d.colorDepth,
        c: d.chroma,
        sc: d.supportsDSC ? 1 : 0,
        m: d.dscMode ?? (d.dscEnabled === false ? 'off' : 'auto'),
      })),
    };
    return encodeState(payload);
  }, [hostId, dockId, clamshellMode, displays]);

  useEffect(() => {
    if (typeof window === 'undefined' || !compactToken) return;
    const url = new URL(window.location.href);
    url.searchParams.delete('host');
    url.searchParams.delete('dock');
    url.searchParams.delete('lid');
    url.searchParams.delete('d');
    url.searchParams.set('s', compactToken);
    window.history.replaceState(null, '', url.toString());
  }, [compactToken]);

  const result = useMemo(
    () => evaluateThunderboltSetup({ hostId, dockId, clamshellMode, displays }),
    [hostId, dockId, clamshellMode, displays]
  );

  function addDisplay() {
    if (displays.length >= 4) return;
    const p = MONITOR_MAP['4k-60-8'];
    setDisplays((prev) => [
      ...prev,
      {
        id: `d${Date.now().toString(36)}-${prev.length + 1}`,
        label: `Display ${prev.length + 1}`,
        width: p.width,
        height: p.height,
        refreshHz: p.refreshHz,
        colorDepth: p.colorDepth,
        chroma: p.chroma,
        supportsDSC: p.supportsDSC,
        dscMode: 'auto',
      },
    ]);
  }

  function removeDisplay(id: string) {
    if (displays.length <= 1) return;
    setDisplays((prev) => prev.filter((d) => d.id !== id));
  }

  function updateDisplay(id: string, patch: Partial<DisplayConfig>) {
    setDisplays((prev) => prev.map((d) => (d.id === id ? { ...d, ...patch } : d)));
  }

  function applyMonitorPreset(id: string, presetId: string) {
    const p = MONITOR_MAP[presetId];
    if (!p) return;
    updateDisplay(id, {
      width: p.width,
      height: p.height,
      refreshHz: p.refreshHz,
      colorDepth: p.colorDepth,
      chroma: p.chroma,
      supportsDSC: p.supportsDSC,
      dscMode: 'auto',
      label: p.name.split(' (')[0],
    });
  }

  const busMax = result.dock.isDirectMultiPort
    ? Math.max(result.totalEffectiveVideoGbps, 40)
    : result.busCapacityGbps;
  const chartScale = 600 / Math.max(busMax, 1);
  const segColors = ['#22d3ee', '#38bdf8', '#818cf8', '#a78bfa'];

  const statusMeta =
    result.status === 'pass'
      ? {
          badge: isZh ? '兼容可用 (PASS)' : 'COMPATIBLE',
          cls: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
          icon: CheckCircle2,
        }
      : result.status === 'warning'
      ? {
          badge: isZh ? '可用（需注意）' : 'PASSES WITH CAVEATS',
          cls: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
          icon: AlertTriangle,
        }
      : {
          badge: isZh ? '不兼容 / 有瓶颈' : 'INCOMPATIBLE / BOTTLENECK',
          cls: 'border-rose-500/40 bg-rose-500/10 text-rose-300',
          icon: XCircle,
        };
  const StatusIcon = statusMeta.icon;

  const usableX = !result.dock.isDirectMultiPort
    ? Math.min(600, result.usableVideoGbps * chartScale)
    : 600;
  const hasSeparateOverhead = !result.dock.isDirectMultiPort && result.protocolOverheadGbps > 0.5;
  const pillX = Math.max(66, Math.min(534, usableX));

  return (
    <div className="space-y-6">
      <DisplayAnswer result={result} />
      {/* Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/90 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold ${statusMeta.cls}`}
          >
            <StatusIcon className="h-3.5 w-3.5" />
            {statusMeta.badge}
          </div>
          <div className="text-sm text-slate-300">
            <span className="metric-val font-semibold text-white">
              {result.totalEffectiveVideoGbps.toFixed(1)} Gbps
            </span>{' '}
            {isZh ? '实际视频带宽' : 'effective video'}{' '}
            {result.totalRawGbps > result.totalEffectiveVideoGbps + 0.2 && (
              <span className="text-xs text-slate-500">
                {isZh
                  ? `（压缩前原始 ${result.totalRawGbps.toFixed(1)} Gbps）`
                  : `(raw ${result.totalRawGbps.toFixed(1)} Gbps before DSC)`}
              </span>
            )}
          </div>
        </div>
        <CopyShareButton basePath="/thunderbolt-bandwidth" queryParams={{ s: compactToken }} />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Controls */}
        <div className="space-y-4 lg:col-span-5">
          <div className="panel">
            <div className="panel-header flex items-center gap-2">
              <Laptop className="h-3.5 w-3.5 text-cyan-400" />
              {isZh ? '1. 主机与扩展坞拓扑' : '1. Host & Dock Topology'}
            </div>
            <div className="space-y-4 p-4">
              <div>
                <label className="label-ctrl" htmlFor="tb-host">
                  {isZh ? '主机电脑' : 'Host Computer'}
                </label>
                <select
                  id="tb-host"
                  value={hostId}
                  onChange={(e) => setHostId(e.target.value)}
                  className="input-ctrl"
                >
                  {HOST_PRESETS.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name} ({h.protocolLabel})
                    </option>
                  ))}
                </select>
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
                  {isZh ? (TB_HOST_NOTES_ZH[result.host.id] ?? result.host.notes) : result.host.notes}
                </p>
                {result.host.builtInHdmiSpec && (
                  <p className="mt-1 font-mono text-[10px] text-slate-400">
                    {isZh ? '机身自带 HDMI：' : 'Built-in HDMI: '}
                    {result.host.builtInHdmiSpec}
                  </p>
                )}
              </div>

              {result.host.category === 'Laptop' && (
                <label
                  htmlFor="tb-clamshell"
                  className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-xs"
                >
                  <span className="text-slate-300">
                    {isZh ? '合盖模式（合上笔记本盖子）' : 'Clamshell Mode (laptop lid closed)'}
                    {result.host.clamshellBonus > 0 && (
                      <span className="ml-1.5 rounded bg-cyan-500/15 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
                        {isZh
                          ? `+${result.host.clamshellBonus} 台屏幕`
                          : `+${result.host.clamshellBonus} display`}
                      </span>
                    )}
                  </span>
                  <input
                    id="tb-clamshell"
                    type="checkbox"
                    checked={clamshellMode}
                    onChange={(e) => setClamshellMode(e.target.checked)}
                    className="h-4 w-4 accent-cyan-400"
                  />
                </label>
              )}

              <div>
                <label className="label-ctrl" htmlFor="tb-dock">
                  {isZh ? '扩展坞 / Hub / 连接方式' : 'Dock / Hub / Cabling Topology'}
                </label>
                <select
                  id="tb-dock"
                  value={dockId}
                  onChange={(e) => setDockId(e.target.value)}
                  className="input-ctrl"
                >
                  {DOCK_PRESETS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
                  {isZh ? (TB_DOCK_NOTES_ZH[result.dock.id] ?? result.dock.notes) : result.dock.notes}
                </p>
              </div>
            </div>
          </div>

          <div className="panel">
            <div className="flex items-center justify-between border-b border-slate-800/80 px-4 py-3">
              <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                <Monitor className="h-3.5 w-3.5 text-cyan-400" />
                {isZh ? `2. 已连接显示器 (${displays.length}/4)` : `2. Connected Displays (${displays.length}/4)`}
              </span>
              <button
                type="button"
                onClick={addDisplay}
                disabled={displays.length >= 4}
                className="inline-flex items-center gap-1 rounded-md border border-cyan-500/40 bg-cyan-500/10 px-2 py-1 text-xs font-medium text-cyan-300 transition hover:bg-cyan-500/20 disabled:opacity-40"
              >
                <Plus className="h-3 w-3" /> {isZh ? '添加显示器' : 'Add Monitor'}
              </button>
            </div>
            <div className="space-y-3 p-4">
              {displays.map((d, idx) => {
                const mode = d.dscMode ?? (d.dscEnabled === false ? 'off' : 'auto');
                return (
                  <div
                    key={d.id}
                    className="space-y-2.5 rounded-lg border border-slate-800 bg-slate-950/70 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: segColors[idx % segColors.length] }}
                        />
                        <span className="text-xs font-semibold text-slate-200">
                          {isZh ? `显示器 ${idx + 1}` : `Monitor ${idx + 1}`}
                        </span>
                      </div>
                      {displays.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeDisplay(d.id)}
                          className="text-slate-500 transition hover:text-rose-400"
                          aria-label={`Remove monitor ${idx + 1}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>

                    <select
                      aria-label={`Quick preset for monitor ${idx + 1}`}
                      value=""
                      onChange={(e) => applyMonitorPreset(d.id, e.target.value)}
                      className="input-ctrl text-xs"
                    >
                      <option value="" disabled>
                        {isZh ? '快速套用显示器预设...' : 'Load display preset...'}
                      </option>
                      {MONITOR_PRESETS.map((mp) => (
                        <option key={mp.id} value={mp.id}>
                          {mp.name} — {mp.exampleModel}
                        </option>
                      ))}
                    </select>

                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label htmlFor={`tb-w-${d.id}`} className="text-[10px] text-slate-500">
                          {isZh ? '宽度 (px)' : 'Width (px)'}
                        </label>
                        <input
                          id={`tb-w-${d.id}`}
                          type="number"
                          min={640}
                          max={15360}
                          value={d.width}
                          onChange={(e) => updateDisplay(d.id, { width: Number(e.target.value) })}
                          className="input-ctrl px-2 py-1.5 font-mono text-xs"
                        />
                      </div>
                      <div>
                        <label htmlFor={`tb-h-${d.id}`} className="text-[10px] text-slate-500">
                          {isZh ? '高度 (px)' : 'Height (px)'}
                        </label>
                        <input
                          id={`tb-h-${d.id}`}
                          type="number"
                          min={480}
                          max={8640}
                          value={d.height}
                          onChange={(e) => updateDisplay(d.id, { height: Number(e.target.value) })}
                          className="input-ctrl px-2 py-1.5 font-mono text-xs"
                        />
                      </div>
                      <div>
                        <label htmlFor={`tb-hz-${d.id}`} className="text-[10px] text-slate-500">
                          {isZh ? '刷新率 (Hz)' : 'Refresh (Hz)'}
                        </label>
                        <input
                          id={`tb-hz-${d.id}`}
                          type="number"
                          min={24}
                          max={500}
                          value={d.refreshHz}
                          onChange={(e) =>
                            updateDisplay(d.id, { refreshHz: Number(e.target.value) })
                          }
                          className="input-ctrl px-2 py-1.5 font-mono text-xs"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label htmlFor={`tb-bpc-${d.id}`} className="text-[10px] text-slate-500">
                          {isZh ? '色深' : 'Color Depth'}
                        </label>
                        <select
                          id={`tb-bpc-${d.id}`}
                          value={d.colorDepth}
                          onChange={(e) =>
                            updateDisplay(d.id, { colorDepth: Number(e.target.value) as ColorDepth })
                          }
                          className="input-ctrl px-2 py-1.5 font-mono text-xs"
                        >
                          <option value={8}>{isZh ? '8-bit SDR' : '8-bit SDR'}</option>
                          <option value={10}>{isZh ? '10-bit HDR' : '10-bit HDR'}</option>
                        </select>
                      </div>
                      <div>
                        <label htmlFor={`tb-ch-${d.id}`} className="text-[10px] text-slate-500">
                          {isZh ? '色度采样' : 'Chroma'}
                        </label>
                        <select
                          id={`tb-ch-${d.id}`}
                          value={d.chroma}
                          onChange={(e) =>
                            updateDisplay(d.id, { chroma: e.target.value as ChromaSubsampling })
                          }
                          className="input-ctrl px-2 py-1.5 font-mono text-xs"
                        >
                          <option value="4:4:4">4:4:4 RGB</option>
                          <option value="4:2:2">4:2:2</option>
                          <option value="4:2:0">4:2:0</option>
                        </select>
                      </div>
                      <div>
                        <label htmlFor={`tb-dsc-${d.id}`} className="text-[10px] text-slate-500">
                          {isZh ? 'DSC 模式' : 'DSC Mode'}
                        </label>
                        <select
                          id={`tb-dsc-${d.id}`}
                          value={mode}
                          onChange={(e) =>
                            updateDisplay(d.id, {
                              dscMode: e.target.value as DscMode,
                            })
                          }
                          className="input-ctrl px-2 py-1.5 font-mono text-xs"
                        >
                          <option value="auto">{isZh ? '自动（按需开启）' : 'Auto (on demand)'}</option>
                          <option value="force">{isZh ? '强制开启' : 'Force On'}</option>
                          <option value="off">{isZh ? '禁用' : 'Disabled'}</option>
                        </select>
                      </div>
                    </div>
                    <label
                      htmlFor={`tb-dsc-cap-${d.id}`}
                      className="flex cursor-pointer items-center gap-1.5 text-[11px] text-slate-400"
                    >
                      <input
                        id={`tb-dsc-cap-${d.id}`}
                        type="checkbox"
                        checked={d.supportsDSC}
                        onChange={(e) => updateDisplay(d.id, { supportsDSC: e.target.checked })}
                        className="h-3 w-3 accent-cyan-400"
                      />
                      {isZh ? '显示器硬件支持 DSC 1.2a' : 'Monitor hardware supports DSC 1.2a'}
                    </label>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Visualizer & Diagnostics */}
        <div className="space-y-4 lg:col-span-7">
          <div className="panel p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-white">
                  {result.dock.isDirectMultiPort
                    ? isZh
                      ? '独立多口 DisplayPort 带宽'
                      : 'Dedicated Per-Port DisplayPort Bandwidth'
                    : isZh
                    ? `${result.busCapacityGbps.toFixed(result.busCapacityGbps % 1 ? 1 : 0)} Gbps 共享线缆通道${result.bandwidthBoostActive ? '（TB5 带宽增强）' : ''}`
                    : `${result.busCapacityGbps.toFixed(result.busCapacityGbps % 1 ? 1 : 0)} Gbps Shared Cable Pipeline${result.bandwidthBoostActive ? ' (TB5 Boost)' : ''}`}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {isZh
                    ? (TB_DOCK_DATA_LABEL_ZH[result.dock.id] ?? result.dock.dataPortLabel)
                    : result.dock.dataPortLabel}
                </p>
              </div>
              <div className="text-right font-mono text-xs">
                <span className="text-slate-400">{isZh ? '可用视频预算：' : 'Usable budget: '}</span>
                <span className="font-semibold text-slate-100">
                  {result.usableVideoGbps.toFixed(1)} Gbps
                </span>
              </div>
            </div>

            {/* Non-overlapping SVG Pipeline */}
            <div className="mt-4">
              <svg
                viewBox="0 0 600 84"
                className="w-full"
                role="img"
                aria-label="Thunderbolt bandwidth pipeline bar"
              >
                {/* Top pill indicator for usable ceiling when distinct from total bus */}
                {hasSeparateOverhead && (
                  <g>
                    <rect
                      x={pillX - 64}
                      y="2"
                      width="128"
                      height="18"
                      rx="4"
                      fill="#1e293b"
                      stroke="#fbbf24"
                      strokeWidth="0.7"
                    />
                    <text
                      x={pillX}
                      y="14"
                      textAnchor="middle"
                      fontSize="9.5"
                      fontFamily="monospace"
                      fill="#fde68a"
                    >
                      {isZh
                        ? `可用上限 ${result.usableVideoGbps.toFixed(1)}G`
                        : `Usable cap ${result.usableVideoGbps.toFixed(1)}G`}
                    </text>
                  </g>
                )}

                <rect x="0" y="28" width="600" height="30" rx="7" fill="#0f172a" stroke="#1e293b" />

                {/* Protocol overhead block at far right */}
                {hasSeparateOverhead && (
                  <rect
                    x={usableX}
                    y="29"
                    width={Math.max(0, 600 - usableX)}
                    height="28"
                    rx="3"
                    fill="#334155"
                    opacity={0.75}
                  />
                )}

                {/* Display segments clamped inside [0, usableX] */}
                {(() => {
                  const maxDraw = hasSeparateOverhead ? usableX : 600;
                  let xCursor = 0;
                  return result.displays.map((d, i) => {
                    const rawW = d.effectiveGbps * chartScale;
                    const x = xCursor;
                    const available = Math.max(0, maxDraw - x);
                    const w = Math.min(rawW, available);
                    xCursor += w;
                    if (w <= 0) return null;
                    return (
                      <g key={d.id}>
                        <rect
                          x={x}
                          y="29"
                          width={Math.max(1.5, w - 1)}
                          height="28"
                          rx={i === 0 ? 5 : 2}
                          fill={
                            !d.fitsSingleTunnel || rawW > available + 0.5
                              ? '#f43f5e'
                              : segColors[i % segColors.length]
                          }
                          opacity={0.92}
                        />
                        {w > 48 && (
                          <text
                            x={x + w / 2}
                            y="47"
                            textAnchor="middle"
                            fontSize="10"
                            fontFamily="monospace"
                            fontWeight="700"
                            fill="#070b14"
                          >
                            {d.effectiveGbps.toFixed(1)}G
                          </text>
                        )}
                      </g>
                    );
                  });
                })()}

                {/* Dashed ceiling marker */}
                {hasSeparateOverhead && (
                  <line
                    x1={usableX}
                    y1="21"
                    x2={usableX}
                    y2="61"
                    stroke="#fbbf24"
                    strokeWidth="1.5"
                    strokeDasharray="3 2"
                  />
                )}

                <text x="0" y="75" fontSize="10" fontFamily="monospace" fill="#94a3b8">
                  0 Gbps
                </text>
                {hasSeparateOverhead && 600 - usableX >= 36 && (
                  <text
                    x={(usableX + 600) / 2}
                    y="46"
                    textAnchor="middle"
                    fontSize="9"
                    fontFamily="monospace"
                    fill="#94a3b8"
                  >
                    OH
                  </text>
                )}
                <text x="600" y="75" textAnchor="end" fontSize="10" fontFamily="monospace" fill="#64748b">
                  {isZh
                    ? `总带宽 ${busMax.toFixed(busMax % 1 ? 1 : 0)}G`
                    : `${busMax.toFixed(busMax % 1 ? 1 : 0)}G total`}
                </text>
              </svg>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
                <div className="text-[11px] text-slate-500">{isZh ? '实际视频带宽' : 'Effective Video'}</div>
                <div className="metric-val mt-0.5 text-lg font-bold text-cyan-300">
                  {result.totalEffectiveVideoGbps.toFixed(1)}G
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
                <div className="text-[11px] text-slate-500">{isZh ? '原始未压缩' : 'Raw Uncompressed'}</div>
                <div className="metric-val mt-0.5 text-lg font-bold text-slate-200">
                  {result.totalRawGbps.toFixed(1)}G
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
                <div className="text-[11px] text-slate-500">{isZh ? '剩余数据带宽' : 'Data Headroom'}</div>
                <div
                  className={`metric-val mt-0.5 text-lg font-bold ${
                    result.remainingDataGbps < 8 ? 'text-amber-300' : 'text-emerald-300'
                  }`}
                >
                  {result.remainingDataGbps.toFixed(1)}G
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
                <div className="text-[11px] text-slate-500">{isZh ? '主机 / 坞站上限' : 'Host / Dock Cap'}</div>
                {(() => {
                  const effectiveCap = result.dock.isDirectMultiPort
                    ? result.maxAllowedDisplays
                    : Math.min(result.maxAllowedDisplays, result.maxDockTunnels);
                  return (
                    <div
                      className={`metric-val mt-0.5 text-lg font-bold ${
                        displays.length > effectiveCap ? 'text-rose-400' : 'text-emerald-300'
                      }`}
                    >
                      {displays.length}/{effectiveCap}
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>

          <div className="panel overflow-hidden">
            <div className="panel-header">
              {isZh ? '各显示器带宽与隧道分配明细' : 'Per-Display Stream & Tunnel Allocation'}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 bg-slate-950/50 text-[11px] text-slate-400">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">{isZh ? '显示器' : 'Display'}</th>
                    <th className="px-3 py-2.5 font-medium">{isZh ? '像素时钟' : 'Pixel Clock'}</th>
                    <th className="px-3 py-2.5 font-medium">{isZh ? '原始速率' : 'Raw'}</th>
                    <th className="px-3 py-2.5 font-medium">{isZh ? '实际占用' : 'Effective'}</th>
                    <th className="px-4 py-2.5 font-medium">{isZh ? '通道状态' : 'Tunnel Status'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 font-mono">
                  {result.displays.map((d, i) => (
                    <tr key={d.id} className="hover:bg-slate-800/25">
                      <td className="px-4 py-3 font-sans">
                        <div className="flex items-center gap-2 font-medium text-slate-200">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: segColors[i % segColors.length] }}
                          />
                          {d.label}
                        </div>
                        <div className="mt-0.5 font-mono text-[10px] text-slate-500">
                          {d.resolutionText} · {isZh ? '最低需 ' : 'min '}
                          {d.requiredLinkTier}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-slate-300">{d.timing.pixelClockMHz} MHz</td>
                      <td className="px-3 py-3 text-slate-400">{d.timing.rawGbps.toFixed(2)}G</td>
                      <td className="px-3 py-3 font-semibold text-white">
                        {d.effectiveGbps.toFixed(2)}G
                        {d.dscActive && (
                          <span className="ml-1 rounded bg-cyan-500/15 px-1 py-0.5 text-[10px] text-cyan-300">
                            DSC
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-sans">
                        {d.tunnelStatus === 'ok' && (
                          <span className="inline-flex items-center gap-1 rounded bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                            {isZh
                              ? `正常 (${d.tunnelUtilizationPct.toFixed(0)}%)`
                              : `Fits (${d.tunnelUtilizationPct.toFixed(0)}%)`}
                          </span>
                        )}
                        {d.tunnelStatus === 'dsc_required' && (
                          <span className="inline-flex items-center gap-1 rounded bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-300">
                            {isZh
                              ? `需开 DSC (${d.tunnelUtilizationPct.toFixed(0)}%)`
                              : `DSC req. (${d.tunnelUtilizationPct.toFixed(0)}%)`}
                          </span>
                        )}
                        {d.tunnelStatus === 'exceeds' && (
                          <span className="inline-flex items-center gap-1 rounded bg-rose-500/10 px-2 py-0.5 text-[11px] font-medium text-rose-300">
                            {isZh
                              ? `超出 ${d.singleTunnelLimitGbps.toFixed(2)}G`
                              : `Over ${d.singleTunnelLimitGbps.toFixed(2)}G`}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-2.5">
            {result.diagnostics.map((diag) => {
              const cls =
                diag.severity === 'pass'
                  ? 'border-emerald-500/30 bg-emerald-500/5 text-emerald-200'
                  : diag.severity === 'warning'
                  ? 'border-amber-500/30 bg-amber-500/5 text-amber-200'
                  : 'border-rose-500/30 bg-rose-500/5 text-rose-200';
              const Icon =
                diag.severity === 'pass'
                  ? CheckCircle2
                  : diag.severity === 'warning'
                  ? AlertTriangle
                  : XCircle;
              const loc = localizeTbDiagnostic(diag, result, locale);
              return (
                <div key={diag.code} className={`flex items-start gap-3 rounded-xl border p-3.5 ${cls}`}>
                  <Icon className="mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <h4 className="text-sm font-semibold">{loc.title}</h4>
                    <p className="mt-0.5 text-xs leading-relaxed opacity-90">{loc.detail}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <MathTransparencyPanel
            lines={result.mathTrace}
            formulaNote={
              isZh
                ? TB_FORMULA_NOTE_ZH
                : 'Pixel clock follows VESA CVT-RB v2 (80 px horizontal blanking, 460 µs minimum VBI, fixed 8-line V_SYNC_RND, 1 kHz step). Raw bitrate = PixelClock × 3 × ColorDepth × ChromaFactor. On-demand DSC engages only when exceeding tunnel or dock budget.'
            }
          />

          <AssumptionsPanel items={isZh ? TB_ASSUMPTIONS_ZH : TB_ASSUMPTIONS} />
        </div>
      </div>

      <SpecChecklist
        title={isZh ? '最低硬件规格核对清单' : 'Minimum Hardware Spec Checklist'}
        subtitle={
          isZh
            ? '跑满上述配置所需的硬性技术指标（纯技术参考，不含任何商业推广链接）。'
            : 'Technical specifications required for the configuration above (no commercial or affiliate links).'
        }
        items={localizeTbSpecChecklist(result.specChecklist, locale)}
      />

      <section className="panel p-5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          {isZh ? '常见多屏场景预设' : 'Common Multi-Monitor Scenarios'}
        </h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {THUNDERBOLT_PRESETS.slice(0, 6).map((p) => (
            <Link
              key={p.slug}
              href={`/thunderbolt-bandwidth/${p.slug}`}
              className="rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1.5 text-xs text-slate-300 transition hover:border-cyan-500/40 hover:text-cyan-200"
            >
              {p.shortTitle}
            </Link>
          ))}
        </div>
        {THUNDERBOLT_PRESETS.length > 6 && (
          <details className="mt-3">
            <summary className="cursor-pointer text-xs text-slate-400 hover:text-cyan-300">
              {isZh
                ? `展开其余 ${THUNDERBOLT_PRESETS.length - 6} 个场景`
                : `Show ${THUNDERBOLT_PRESETS.length - 6} more scenarios`}
            </summary>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {THUNDERBOLT_PRESETS.slice(6).map((p) => (
                <Link
                  key={p.slug}
                  href={`/thunderbolt-bandwidth/${p.slug}`}
                  className="rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1.5 text-xs text-slate-300 transition hover:border-cyan-500/40 hover:text-cyan-200"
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
