import {
  ChromaSubsampling,
  ColorDepth,
  DOCK_MAP,
  DscMode,
  HOST_MAP,
  HostPreset,
  DockPreset,
  SpecRequirement,
} from './data';

export interface DisplayConfig {
  id: string;
  label: string;
  width: number;
  height: number;
  refreshHz: number;
  colorDepth: ColorDepth;
  chroma: ChromaSubsampling;
  supportsDSC: boolean;
  /** 'auto' negotiates DSC only if needed; 'force' always applies DSC when supported; 'off' disables DSC */
  dscMode?: DscMode;
  /** Legacy boolean kept optional for backward compatibility */
  dscEnabled?: boolean;
}

export interface ThunderboltInput {
  hostId: string;
  dockId: string;
  clamshellMode: boolean;
  displays: DisplayConfig[];
}

export interface CvtTimingResult {
  hTotal: number;
  vTotal: number;
  vSyncLines: number;
  vbiLines: number;
  pixelClockMHz: number;
  rawBpp: number;
  rawGbps: number;
}

export interface DisplayEvaluation {
  id: string;
  label: string;
  resolutionText: string;
  timing: CvtTimingResult;
  dscModeResolved: DscMode;
  dscCapableChain: boolean;
  dscActive: boolean;
  dscTargetBpp: number | null;
  effectiveGbps: number;
  singleTunnelLimitGbps: number;
  fecApplied: boolean;
  requiredLinkTier: string;
  tunnelUtilizationPct: number;
  fitsSingleTunnel: boolean;
  tunnelStatus: 'ok' | 'dsc_required' | 'exceeds';
}

export type DiagnosticSeverity = 'pass' | 'warning' | 'fail';

export interface DiagnosticItem {
  code: string;
  severity: DiagnosticSeverity;
  title: string;
  detail: string;
}

export interface ThunderboltEvaluation {
  status: DiagnosticSeverity;
  host: HostPreset;
  dock: DockPreset;
  maxAllowedDisplays: number;
  maxDockTunnels: number;
  displays: DisplayEvaluation[];
  totalRawGbps: number;
  totalEffectiveVideoGbps: number;
  busCapacityGbps: number;
  usableVideoGbps: number;
  protocolOverheadGbps: number;
  bandwidthBoostActive: boolean;
  remainingDataGbps: number;
  tunnelCountUsed: number;
  diagnostics: DiagnosticItem[];
  specChecklist: SpecRequirement[];
  mathTrace: string[];
}

const CHROMA_FACTOR: Record<ChromaSubsampling, number> = {
  '4:4:4': 1.0,
  '4:2:2': 2 / 3,
  '4:2:0': 0.5,
};

/** DP 1.4 HBR3 FEC consumes ~2.4% of link bandwidth when DSC is enabled */
const DP14_FEC_FACTOR = 0.976;

/** VESA CVT-RB v2 fixes V_SYNC_RND at 8 lines across all aspect ratios (min VBI = 17 lines). */
const CVT_RB_V2_VSYNC_LINES = 8;
const CVT_RB_V2_MIN_VBI_LINES = CVT_RB_V2_VSYNC_LINES + 6 + 3; // 17

/**
 * Computes VESA CVT-RB v2 (Coordinated Video Timings - Reduced Blanking v2)
 * pixel clock (1 kHz floor step) and uncompressed video stream data rate (Gbps).
 */
export function calculateCvtRbV2(
  width: number,
  height: number,
  refreshHz: number,
  colorDepth: ColorDepth,
  chroma: ChromaSubsampling
): CvtTimingResult {
  const safeW = Math.max(640, Math.min(15360, Math.round(Number.isFinite(width) ? width : 3840)));
  const safeH = Math.max(480, Math.min(8640, Math.round(Number.isFinite(height) ? height : 2160)));
  const safeHz = Math.max(24, Math.min(500, Number.isFinite(refreshHz) ? refreshHz : 60));

  const hBlank = 80;
  const hTotal = safeW + hBlank;
  const vSyncLines = CVT_RB_V2_VSYNC_LINES;
  const minVbiLines = CVT_RB_V2_MIN_VBI_LINES;

  const minVbiTimeSec = 460e-6;
  const hPeriodEst = (1 / safeHz - minVbiTimeSec) / safeH;
  const vbiLines = Math.max(Math.floor(minVbiTimeSec / hPeriodEst) + 1, minVbiLines);
  const vTotal = safeH + vbiLines;

  // VESA CVT-RB v2 specifies a 0.001 MHz (1 kHz) clock step
  const rawPixelClockMHz = (hTotal * vTotal * safeHz) / 1e6;
  const pixelClockMHz = Math.floor(rawPixelClockMHz * 1000) / 1000;

  const rawBpp = 3 * colorDepth * CHROMA_FACTOR[chroma];
  const rawGbps = (pixelClockMHz * rawBpp) / 1000;

  return {
    hTotal,
    vTotal,
    vSyncLines,
    vbiLines,
    pixelClockMHz,
    rawBpp,
    rawGbps,
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function resolveDscMode(d: DisplayConfig): DscMode {
  if (d.dscMode) return d.dscMode;
  if (d.dscEnabled === false) return 'off';
  return 'auto';
}

function classifyLinkTier(gbps: number): string {
  if (gbps <= 8.64) return 'HBR1 (8.64G)';
  if (gbps <= 12.96) return '2-Lane HBR3 (12.96G)';
  if (gbps <= 17.28) return 'DP 1.2 HBR2 (17.28G)';
  if (gbps <= 25.92) return 'DP 1.4 HBR3 (25.92G)';
  if (gbps <= 38.69) return 'DP 2.1 UHBR10 (38.69G)';
  if (gbps <= 52.22) return 'DP 2.1 UHBR13.5 (52.22G)';
  return 'DP 2.1 UHBR20 (77.37G)';
}

export function evaluateThunderboltSetup(input: ThunderboltInput): ThunderboltEvaluation {
  const host = HOST_MAP[input.hostId] ?? HOST_MAP['mac-m4-base'];
  const dock = DOCK_MAP[input.dockId] ?? DOCK_MAP['tb4-dock'];

  const maxAllowedDisplays =
    host.maxExternalDisplays + (input.clamshellMode ? host.clamshellBonus : 0);

  const maxDockTunnels = dock.isDirectMultiPort
    ? maxAllowedDisplays
    : dock.usesMST
    ? host.supportsMST
      ? Math.min(dock.maxTunnels, host.maxDisplaysPerPort)
      : 1
    : Math.min(dock.maxTunnels, host.maxDisplaysPerPort);

  // Per-tunnel baseline ceiling (before DP 1.4 FEC)
  const baseSingleTunnelLimit = dock.isDirectMultiPort
    ? host.maxTunnelGbps
    : Math.min(host.maxTunnelGbps, dock.maxSingleTunnelGbps);

  // Determine symmetric vs TB5-capable bus ceilings first
  const isTb5Pair =
    !dock.isDirectMultiPort &&
    host.protocol === 'tb5' &&
    dock.protocol === 'tb5' &&
    Boolean(dock.bandwidthBoostGbps);

  let baseBusCapacity = dock.totalBusGbps;
  let baseUsableVideo = dock.maxVideoGbps;
  if (!dock.isDirectMultiPort && dock.protocol === 'tb5' && host.protocol !== 'tb5') {
    baseBusCapacity = 40;
    baseUsableVideo = 34.5;
  }

  // Pass 1: compute raw CVT-RB v2 rates for every display
  const rawItems = input.displays.map((d) => {
    const timing = calculateCvtRbV2(d.width, d.height, d.refreshHz, d.colorDepth, d.chroma);
    const dscModeResolved = resolveDscMode(d);
    // DP 1.2 HBR2 (<=17.28G) does not carry VESA DSC
    const linkSupportsDsc = baseSingleTunnelLimit > 17.28 || dock.usesMST;
    const dscCapableChain =
      host.supportsDSC && dock.supportsDSC && d.supportsDSC && linkSupportsDsc;
    const dscTargetBpp = d.colorDepth === 10 ? 10 : 8;
    const compressedGbps = (timing.pixelClockMHz * Math.min(timing.rawBpp, dscTargetBpp)) / 1000;
    return { d, timing, dscModeResolved, dscCapableChain, dscTargetBpp, compressedGbps };
  });

  const totalRawGbps = round2(rawItems.reduce((acc, x) => acc + x.timing.rawGbps, 0));

  // Decide whether combined uncompressed video exceeds dock's non-boost video ceiling
  const aggregateNeedsDsc =
    !dock.isDirectMultiPort &&
    totalRawGbps > (isTb5Pair && dock.maxVideoBoostGbps ? dock.maxVideoBoostGbps : baseUsableVideo);

  // Pass 2: activate DSC ONLY when needed (tunnel or aggregate overflow) or explicitly forced
  const evalItems = rawItems.map((item) => {
    const needsDscForTunnel = item.timing.rawGbps > baseSingleTunnelLimit;
    const dscActive =
      item.dscCapableChain &&
      item.dscModeResolved !== 'off' &&
      (item.dscModeResolved === 'force' || needsDscForTunnel || aggregateNeedsDsc);

    // DP 1.4 HBR3 requires ~2.4% FEC overhead whenever DSC is active (25.92 -> 25.30 Gbps).
    // DP 2.1 UHBR20 (128b/132b) already incorporates FEC in its 77.37 Gbps payload ceiling.
    const fecApplied = dscActive && baseSingleTunnelLimit <= 25.93;
    const effectiveTunnelCap = fecApplied
      ? round2(baseSingleTunnelLimit * DP14_FEC_FACTOR)
      : round2(baseSingleTunnelLimit);

    const effectiveGbps = dscActive ? item.compressedGbps : item.timing.rawGbps;
    const fitsSingleTunnel = effectiveGbps <= effectiveTunnelCap + 0.01;
    let tunnelStatus: DisplayEvaluation['tunnelStatus'] = 'ok';
    if (!fitsSingleTunnel) {
      tunnelStatus = 'exceeds';
    } else if (dscActive && (needsDscForTunnel || aggregateNeedsDsc)) {
      tunnelStatus = 'dsc_required';
    }

    return {
      ...item,
      dscActive,
      fecApplied,
      effectiveTunnelCap,
      effectiveGbps,
      fitsSingleTunnel,
      tunnelStatus,
    };
  });

  const totalEffectiveVideoGbps = round2(evalItems.reduce((acc, x) => acc + x.effectiveGbps, 0));

  // TB5 Bandwidth Boost engages strictly when effective video > 40 Gbps symmetric threshold
  let busCapacityGbps = baseBusCapacity;
  let usableVideoGbps = baseUsableVideo;
  let bandwidthBoostActive = false;

  if (dock.isDirectMultiPort) {
    busCapacityGbps = round2(Math.max(1, input.displays.length) * host.maxTunnelGbps);
    usableVideoGbps = busCapacityGbps;
  } else if (isTb5Pair && dock.bandwidthBoostGbps && dock.maxVideoBoostGbps) {
    if (totalEffectiveVideoGbps > 40) {
      bandwidthBoostActive = true;
      busCapacityGbps = dock.bandwidthBoostGbps;
      usableVideoGbps = dock.maxVideoBoostGbps;
    }
  }

  const protocolOverheadGbps = dock.isDirectMultiPort
    ? 0
    : round2(Math.max(0, busCapacityGbps - usableVideoGbps));

  // Remaining usable data bandwidth on the shared bus (excludes protocol overhead so numbers match SVG!)
  let remainingDataGbps: number;
  if (dock.isDirectMultiPort) {
    remainingDataGbps = host.protocol === 'tb5' ? 40 : 10;
  } else if (dock.hasDedicatedDataLanes) {
    remainingDataGbps = 5; // 2 dedicated USB 3.0 lanes independent of the 2 DP lanes
  } else if (dock.id === 'usbc-mst-4lane') {
    remainingDataGbps = 0.48; // USB 2.0 only
  } else {
    remainingDataGbps = round2(Math.max(0, usableVideoGbps - totalEffectiveVideoGbps));
  }

  const displays: DisplayEvaluation[] = evalItems.map((item) => ({
    id: item.d.id,
    label: item.d.label,
    resolutionText: `${item.d.width}×${item.d.height}@${item.d.refreshHz}Hz ${item.d.colorDepth}-bit ${item.d.chroma}`,
    timing: {
      ...item.timing,
      pixelClockMHz: round2(item.timing.pixelClockMHz),
      rawGbps: round2(item.timing.rawGbps),
    },
    dscModeResolved: item.dscModeResolved,
    dscCapableChain: item.dscCapableChain,
    dscActive: item.dscActive,
    dscTargetBpp: item.dscActive ? item.dscTargetBpp : null,
    effectiveGbps: round2(item.effectiveGbps),
    singleTunnelLimitGbps: item.effectiveTunnelCap,
    fecApplied: item.fecApplied,
    requiredLinkTier: classifyLinkTier(item.effectiveGbps),
    tunnelUtilizationPct: round2((item.effectiveGbps / item.effectiveTunnelCap) * 100),
    fitsSingleTunnel: item.fitsSingleTunnel,
    tunnelStatus: item.tunnelStatus,
  }));

  const diagnostics: DiagnosticItem[] = [];
  const mathTrace: string[] = [];

  mathTrace.push(
    `Host: ${host.name} (${host.os.toUpperCase()}, ${host.protocolLabel}, max ${maxAllowedDisplays} external displays${input.clamshellMode && host.clamshellBonus > 0 ? ' [clamshell active]' : ''}).`
  );
  mathTrace.push(
    `Topology: ${dock.name} · Bus ${round2(busCapacityGbps)}G (${protocolOverheadGbps}G protocol overhead → ${round2(usableVideoGbps)}G usable shared budget) · Max ${maxDockTunnels} display tunnel(s) (${host.name} per-port cap ${host.maxDisplaysPerPort}, dock ${dock.maxTunnels}).`
  );
  for (const d of displays) {
    mathTrace.push(
      `[${d.label}] CVT-RB v2: hTotal=${d.timing.hTotal}, vTotal=${d.timing.vTotal} (vSync=${d.timing.vSyncLines}, vbi=${d.timing.vbiLines}) → ${d.timing.pixelClockMHz} MHz × ${round2(d.timing.rawBpp)} bpp = ${d.timing.rawGbps} Gbps raw${d.dscActive ? ` → DSC (~${d.dscTargetBpp} bpp) = ${d.effectiveGbps} Gbps` : ' (uncompressed)'} · Tunnel cap ${d.singleTunnelLimitGbps}G${d.fecApplied ? ' (incl. ~2.4% DP 1.4 FEC)' : ''}.`
    );
  }
  mathTrace.push(
    `Aggregate video: ${totalEffectiveVideoGbps} Gbps effective (${totalRawGbps} Gbps raw). Remaining shared USB/PCIe data budget: ${remainingDataGbps} Gbps.`
  );

  // Rule 1: Host native display count limit
  if (displays.length > maxAllowedDisplays) {
    const clamshellHint =
      !input.clamshellMode && host.clamshellBonus > 0
        ? ' Closing the laptop lid (Clamshell Mode) unlocks a 2nd native display on this chip.'
        : '';
    diagnostics.push({
      code: 'HOST_DISPLAY_LIMIT',
      severity: 'fail',
      title: `Exceeds host display limit (${displays.length} > ${maxAllowedDisplays})`,
      detail: `${host.name} natively drives up to ${maxAllowedDisplays} external display(s) in this lid state.${clamshellHint}`,
    });
  } else if (displays.length > 0) {
    diagnostics.push({
      code: 'HOST_DISPLAY_OK',
      severity: 'pass',
      title: `Host display count OK (${displays.length} / ${maxAllowedDisplays})`,
      detail: `${host.name} natively supports ${displays.length} external display(s)${input.clamshellMode && host.clamshellBonus > 0 ? ' in clamshell mode' : ''}.`,
    });
  }

  // Rule 2: macOS + MST Hub mirroring trap
  if (host.os === 'macos' && dock.usesMST && displays.length >= 2) {
    diagnostics.push({
      code: 'MACOS_MST_MIRROR',
      severity: 'fail',
      title: 'macOS does not support DisplayPort MST',
      detail:
        'An MST USB-C hub with 2+ displays on macOS mirrors both screens instead of extending them. Use a Thunderbolt 4/5 dock (independent DP tunnels) or separate host ports.',
    });
  }

  // Rule 3: TB5 dock on non-TB5 host fallback notice
  if (dock.protocol === 'tb5' && host.protocol !== 'tb5') {
    diagnostics.push({
      code: 'TB5_FALLBACK_TB4',
      severity: 'warning',
      title: 'Thunderbolt 5 dock negotiates at 40 Gbps TB4/USB4 speed',
      detail: `${host.name} uses ${host.protocolLabel}, so the dock falls back to 40 Gbps bidirectional (34.5 Gbps usable shared budget, HBR3 per tunnel).`,
    });
  }

  // Rule 4: Single-cable dock tunnel count cap (depends on chip per-port cap AND dock hardware tunnels)
  const tunnelCountUsed = displays.length;
  if (!dock.isDirectMultiPort && !dock.usesMST && displays.length > maxDockTunnels) {
    const isChipLimited = host.maxDisplaysPerPort < dock.maxTunnels;
    const detail = isChipLimited
      ? `${host.name} caps single-port output at ${host.maxDisplaysPerPort} external display(s)${
          host.os === 'macos' && dock.protocol === 'tb5'
            ? ' (Apple M5 Pro/Max unlocks 3–4 displays per TB5 port)'
            : ''
        }. Connect the extra display directly to another host port.`
      : `${dock.shortName} supports at most ${dock.maxTunnels} independent display tunnel(s) over one cable. ${
          host.maxDisplaysPerPort > dock.maxTunnels
            ? 'Use a TB5 hub / daisy-chain topology (up to 4 tunnels) or connect the extra display to another host port.'
            : 'Connect the extra display directly to another host port.'
        }`;
    diagnostics.push({
      code: 'DOCK_TUNNEL_LIMIT',
      severity: 'fail',
      title: `Exceeds single-cable DisplayPort tunnels (${displays.length} > ${maxDockTunnels})`,
      detail,
    });
  }

  // Rule 5: Per-display tunnel ceiling & DSC status
  for (const d of displays) {
    if (!d.fitsSingleTunnel) {
      diagnostics.push({
        code: `TUNNEL_OVERFLOW_${d.id}`,
        severity: 'fail',
        title: `${d.label} exceeds per-tunnel cap (${d.effectiveGbps} > ${d.singleTunnelLimitGbps} Gbps)`,
        detail: d.dscCapableChain
          ? `Even with DSC enabled, payload exceeds the ${d.singleTunnelLimitGbps} Gbps tunnel cap. Reduce refresh rate or color depth.`
          : `Uncompressed ${d.timing.rawGbps} Gbps exceeds the ${d.singleTunnelLimitGbps} Gbps link. Enable DSC across host/dock/monitor, lower refresh rate, or switch to 8-bit / 4:2:2.`,
      });
    } else if (d.tunnelStatus === 'dsc_required') {
      diagnostics.push({
        code: `DSC_REQUIRED_${d.id}`,
        severity: 'warning',
        title: `${d.label} requires DSC compression (${d.timing.rawGbps}G raw → ~${d.effectiveGbps}G)`,
        detail: `Raw rate exceeds the ${d.singleTunnelLimitGbps} Gbps link${d.fecApplied ? ' (after ~2.4% DP 1.4 FEC overhead)' : ''}. Confirm DSC is enabled in your monitor OSD and avoid passive HDMI 2.0 adapters.`,
      });
    }
  }

  // Rule 6: Total dock video pipeline ceiling
  if (!dock.isDirectMultiPort && totalEffectiveVideoGbps > usableVideoGbps) {
    diagnostics.push({
      code: 'TOTAL_VIDEO_OVERFLOW',
      severity: 'fail',
      title: `Total video exceeds usable dock budget (${totalEffectiveVideoGbps} > ${round2(usableVideoGbps)} Gbps)`,
      detail: `After ~${protocolOverheadGbps} Gbps protocol overhead, ${dock.shortName} sustains ~${round2(usableVideoGbps)} Gbps. Expect forced fallback to 60Hz, YCbCr 4:2:2, or a blank display.`,
    });
  } else if (bandwidthBoostActive) {
    diagnostics.push({
      code: 'TB5_BOOST_ACTIVE',
      severity: 'pass',
      title: 'Thunderbolt 5 Bandwidth Boost active (120 Gbps tx / 40 Gbps rx)',
      detail: `Effective video (${totalEffectiveVideoGbps} Gbps) exceeds the 40 Gbps symmetric display threshold, triggering asymmetric 120 Gbps downstream allocation (~108 Gbps usable).`,
    });
  }

  // Rule 7: Data headroom & HDMI 2.0 adapter warnings
  if (!dock.isDirectMultiPort && totalEffectiveVideoGbps <= usableVideoGbps) {
    if (dock.id === 'usbc-mst-4lane') {
      diagnostics.push({
        code: 'USB2_ONLY_HUB',
        severity: 'warning',
        title: '4-lane DP Alt Mode restricts hub USB to 480 Mbps (USB 2.0)',
        detail: 'All four high-speed lanes carry display traffic; external SSDs and Ethernet on this hub are capped at USB 2.0 speed.',
      });
    } else if (!dock.hasDedicatedDataLanes && remainingDataGbps < 8) {
      diagnostics.push({
        code: 'LOW_DATA_HEADROOM',
        severity: 'warning',
        title: `Tight USB / Ethernet headroom (${remainingDataGbps} Gbps left)`,
        detail: `After protocol overhead and displays, only ${remainingDataGbps} Gbps remains on the shared bus. 10 Gbps NVMe enclosures or 2.5GbE/10GbE transfers may throttle.`,
      });
    }
  }

  if (
    displays.some((d) => d.timing.rawGbps > 14.4) &&
    (dock.usesMST || host.protocol === 'dp14_alt' || host.builtInHdmiSpec?.includes('HDMI 2.0'))
  ) {
    diagnostics.push({
      code: 'HDMI20_CAVEAT',
      severity: 'warning',
      title: 'Cable note: avoid HDMI 2.0 ports/adapters (>14.4 Gbps stream)',
      detail:
        'Streams above 4K@60Hz 8-bit exceed HDMI 2.0 (14.4 Gbps payload). Use native DisplayPort 1.4/2.1, USB-C DP Alt Mode, or an active DP-to-HDMI 2.1 (48G FRL) adapter.',
    });
  }

  const hasFail = diagnostics.some((i) => i.severity === 'fail');
  const hasWarn = diagnostics.some((i) => i.severity === 'warning');
  const status: DiagnosticSeverity = hasFail ? 'fail' : hasWarn ? 'warning' : 'pass';

  // Pure technical spec checklist (zero affiliate URLs, zero marketing badges)
  const specChecklist: SpecRequirement[] = [];
  if (isTb5Pair || (host.protocol === 'tb5' && totalEffectiveVideoGbps > 34.5)) {
    specChecklist.push({
      id: 'req-tb5-dock',
      category: 'Dock Controller',
      requirement: 'Thunderbolt 5 (Intel Barlow Ridge) · 80/120G · DP 2.1 UHBR20',
      why: 'Required for >34.5 Gbps single-cable video or uncompressed high-refresh 4K/5K/6K streams.',
      examples: 'CalDigit TS5 / TS5 Plus, OWC Thunderbolt 5 Hub, Anker Prime TB5 Dock',
    });
  } else if (host.os === 'macos' && displays.length >= 2) {
    specChecklist.push({
      id: 'req-tb4-dock',
      category: 'Dock Controller',
      requirement: 'True Thunderbolt 4 (Intel JHL8440 / Goshen Ridge) · 2× DP 1.4 w/ DSC',
      why: 'macOS ignores MST; a true Thunderbolt controller splits two independent DisplayPort tunnels over one cable.',
      examples: 'CalDigit TS4, OWC Thunderbolt Dock, Dell WD22TB4 (TB ports), HP Thunderbolt G4',
    });
  } else {
    specChecklist.push({
      id: 'req-dp14-dock',
      category: 'Dock / Hub Spec',
      requirement: 'DP 1.4 HBR3 (25.92G) with DSC 1.2a passthrough',
      why: 'Avoids legacy DP 1.2 HBR2 (17.28G) or 2-lane USB-C hubs (12.96G) that force 30Hz/60Hz drops.',
      examples: 'TB4 docks (CalDigit TS4, Plugable TBT4-UDZ, Lenovo TB4) or Windows 4-lane MST hubs',
    });
  }

  specChecklist.push({
    id: 'req-cable',
    category: 'Host Cable',
    requirement:
      host.protocol === 'tb5' && dock.protocol === 'tb5'
        ? 'Intel-certified Thunderbolt 5 cable (80G/120G, ≤1.0m passive)'
        : 'Intel-certified Thunderbolt 4 / USB4 40Gbps cable (≤0.8m passive or 2m active)',
    why: 'Uncertified 10G/20G USB-C cables silently drop link training to HBR2 or disable DSC handshakes.',
    examples: 'Certified TB4/TB5 cables (Cable Matters, Apple Thunderbolt Pro, Anker, Plugable)',
  });

  if (displays.some((d) => d.dscActive)) {
    specChecklist.push({
      id: 'req-dsc-osd',
      category: 'Display OSD & Cables',
      requirement: 'Verify DSC is enabled in monitor OSD + use DP 1.4 / HDMI 2.1 cable',
      why: 'Several 4K 144Hz monitors ship with DSC or DP 1.4 mode disabled in OSD settings by default.',
      examples: 'Check OSD → Input → DisplayPort Version: 1.4 (DSC On)',
    });
  }

  return {
    status,
    host,
    dock,
    maxAllowedDisplays,
    maxDockTunnels,
    displays,
    totalRawGbps,
    totalEffectiveVideoGbps,
    busCapacityGbps: round2(busCapacityGbps),
    usableVideoGbps: round2(usableVideoGbps),
    protocolOverheadGbps,
    bandwidthBoostActive,
    remainingDataGbps,
    tunnelCountUsed,
    diagnostics,
    specChecklist,
    mathTrace,
  };
}
