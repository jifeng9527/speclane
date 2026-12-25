import { describe, expect, it } from 'vitest';
import { calculateCvtRbV2, evaluateThunderboltSetup } from './engine';
import { THUNDERBOLT_PRESET_MAP, THUNDERBOLT_PRESETS } from './presets';

describe('Thunderbolt CVT-RB v2 & Topology Engine', () => {
  it('computes exact CVT-RB v2 rate for 4K@60 8-bit 4:4:4 (~12.54 Gbps) with fixed 8-line V_SYNC', () => {
    const res = calculateCvtRbV2(3840, 2160, 60, 8, '4:4:4');
    expect(res.hTotal).toBe(3920);
    expect(res.vSyncLines).toBe(8);
    expect(res.vbiLines).toBe(62);
    expect(res.vTotal).toBe(2222);
    expect(res.rawGbps).toBeCloseTo(12.54, 1);
  });

  it('uses fixed 8-line V_SYNC (min 17 VBI) for 32:9 ultrawide 5120×1440@240Hz (~60.62 Gbps)', () => {
    const res = calculateCvtRbV2(5120, 1440, 240, 10, '4:4:4');
    expect(res.vSyncLines).toBe(8);
    expect(res.rawGbps).toBeCloseTo(60.62, 1);
  });

  it('does NOT force DSC when uncompressed stream already fits the tunnel', () => {
    const tb5 = evaluateThunderboltSetup({
      hostId: 'win-tb5',
      dockId: 'tb5-dock',
      clamshellMode: false,
      displays: [
        {
          id: 'd1',
          label: '4K 240Hz',
          width: 3840,
          height: 2160,
          refreshHz: 240,
          colorDepth: 10,
          chroma: '4:4:4',
          supportsDSC: true,
          dscMode: 'auto',
        },
      ],
    });
    expect(tb5.displays[0].dscActive).toBe(false);
    expect(tb5.displays[0].effectiveGbps).toBeCloseTo(68.56, 1);
    expect(tb5.bandwidthBoostActive).toBe(true);
    expect(tb5.status).not.toBe('fail');
  });

  it('applies ~2.4% DP 1.4 FEC overhead (25.30 Gbps cap) when DSC engages on HBR3', () => {
    const res = evaluateThunderboltSetup({
      hostId: 'mbp-m1-m2-m3-pro',
      dockId: 'tb4-dock',
      clamshellMode: false,
      displays: [
        {
          id: 'd1',
          label: '5K Studio',
          width: 5120,
          height: 2880,
          refreshHz: 60,
          colorDepth: 10,
          chroma: '4:4:4',
          supportsDSC: true,
          dscMode: 'auto',
        },
      ],
    });
    expect(res.displays[0].dscActive).toBe(true);
    expect(res.displays[0].fecApplied).toBe(true);
    expect(res.displays[0].singleTunnelLimitGbps).toBeCloseTo(25.3, 1);
  });

  it('blocks 3 external displays over a single TB5 dock cable on M4 Max (chip cap = 2)', () => {
    const res = evaluateThunderboltSetup({
      hostId: 'mbp-m4-max',
      dockId: 'tb5-dock',
      clamshellMode: false,
      displays: [
        { id: 'd1', label: 'D1', width: 3840, height: 2160, refreshHz: 144, colorDepth: 10, chroma: '4:4:4', supportsDSC: true, dscMode: 'auto' },
        { id: 'd2', label: 'D2', width: 3840, height: 2160, refreshHz: 144, colorDepth: 10, chroma: '4:4:4', supportsDSC: true, dscMode: 'auto' },
        { id: 'd3', label: 'D3', width: 3840, height: 2160, refreshHz: 144, colorDepth: 10, chroma: '4:4:4', supportsDSC: true, dscMode: 'auto' },
      ],
    });
    expect(res.status).toBe('fail');
    expect(res.maxDockTunnels).toBe(2);
    expect(res.diagnostics.some((d) => d.code === 'DOCK_TUNNEL_LIMIT')).toBe(true);
    expect(res.diagnostics.find((d) => d.code === 'DOCK_TUNNEL_LIMIT')?.detail).toContain('M5 Pro/Max');
  });

  it('allows 3 external 4K@144Hz displays over a single TB5 dock cable on M5 Pro', () => {
    const res = evaluateThunderboltSetup({
      hostId: 'mbp-m5-pro',
      dockId: 'tb5-dock',
      clamshellMode: false,
      displays: [
        { id: 'd1', label: 'D1', width: 3840, height: 2160, refreshHz: 144, colorDepth: 10, chroma: '4:4:4', supportsDSC: true, dscMode: 'auto' },
        { id: 'd2', label: 'D2', width: 3840, height: 2160, refreshHz: 144, colorDepth: 10, chroma: '4:4:4', supportsDSC: true, dscMode: 'auto' },
        { id: 'd3', label: 'D3', width: 3840, height: 2160, refreshHz: 144, colorDepth: 10, chroma: '4:4:4', supportsDSC: true, dscMode: 'auto' },
      ],
    });
    expect(res.maxDockTunnels).toBe(3);
    expect(res.status).not.toBe('fail');
    expect(res.diagnostics.some((d) => d.code === 'DOCK_TUNNEL_LIMIT')).toBe(false);
  });

  it('allows 4 external displays over a TB5 hub/daisy chain on M5 Max, and flags 3-tunnel dock cap', () => {
    const quad = [
      { id: 'd1', label: 'D1', width: 3840, height: 2160, refreshHz: 60, colorDepth: 10 as const, chroma: '4:4:4' as const, supportsDSC: true, dscMode: 'auto' as const },
      { id: 'd2', label: 'D2', width: 3840, height: 2160, refreshHz: 60, colorDepth: 10 as const, chroma: '4:4:4' as const, supportsDSC: true, dscMode: 'auto' as const },
      { id: 'd3', label: 'D3', width: 3840, height: 2160, refreshHz: 60, colorDepth: 10 as const, chroma: '4:4:4' as const, supportsDSC: true, dscMode: 'auto' as const },
      { id: 'd4', label: 'D4', width: 3840, height: 2160, refreshHz: 60, colorDepth: 10 as const, chroma: '4:4:4' as const, supportsDSC: true, dscMode: 'auto' as const },
    ];
    const hub = evaluateThunderboltSetup({
      hostId: 'mbp-m5-max',
      dockId: 'tb5-daisy-chain',
      clamshellMode: false,
      displays: quad,
    });
    expect(hub.maxDockTunnels).toBe(4);
    expect(hub.status).not.toBe('fail');

    const dock3 = evaluateThunderboltSetup({
      hostId: 'mbp-m5-max',
      dockId: 'tb5-dock',
      clamshellMode: false,
      displays: quad,
    });
    expect(dock3.maxDockTunnels).toBe(3);
    expect(dock3.status).toBe('fail');
    expect(dock3.diagnostics.some((d) => d.code === 'DOCK_TUNNEL_LIMIT')).toBe(true);
    expect(dock3.diagnostics.find((d) => d.code === 'DOCK_TUNNEL_LIMIT')?.detail).toContain('daisy-chain');
  });

  it('keeps macOS MST mirroring error independent on M5 Pro', () => {
    const res = evaluateThunderboltSetup({
      hostId: 'mbp-m5-pro',
      dockId: 'usbc-mst-4lane',
      clamshellMode: false,
      displays: [
        { id: 'd1', label: 'D1', width: 2560, height: 1440, refreshHz: 60, colorDepth: 8, chroma: '4:4:4', supportsDSC: true, dscMode: 'auto' },
        { id: 'd2', label: 'D2', width: 2560, height: 1440, refreshHz: 60, colorDepth: 8, chroma: '4:4:4', supportsDSC: true, dscMode: 'auto' },
      ],
    });
    expect(res.status).toBe('fail');
    expect(res.diagnostics.some((d) => d.code === 'MACOS_MST_MIRROR')).toBe(true);
  });

  it('allows 3 external 4K@144Hz displays over a single TB5 dock cable on Windows', () => {
    const preset = THUNDERBOLT_PRESETS.find((p) => p.slug === 'thunderbolt-5-triple-4k-144hz-windows-vs-macos')!;
    const res = evaluateThunderboltSetup(preset.input);
    expect(res.maxDockTunnels).toBe(3);
    expect(res.status).not.toBe('fail');
    expect(res.displays.every((d) => d.dscActive)).toBe(true);
  });

  it('flags macOS + MST hub + 2 monitors as mirroring failure', () => {
    const preset = THUNDERBOLT_PRESETS.find((p) => p.slug === 'macos-mst-hub-dual-monitor-mirroring')!;
    const res = evaluateThunderboltSetup(preset.input);
    expect(res.status).toBe('fail');
    expect(res.diagnostics.some((d) => d.code === 'MACOS_MST_MIRROR')).toBe(true);
  });

  it('enforces MacBook Air M3 clamshell mode for 2nd display', () => {
    const preset = THUNDERBOLT_PRESETS.find((p) => p.slug === 'macbook-air-m3-clamshell-dual-4k')!;
    const closed = evaluateThunderboltSetup({ ...preset.input, clamshellMode: true });
    const open = evaluateThunderboltSetup({ ...preset.input, clamshellMode: false });
    expect(closed.status).not.toBe('fail');
    expect(open.status).toBe('fail');
    expect(open.diagnostics.some((d) => d.code === 'HOST_DISPLAY_LIMIT')).toBe(true);
  });

  it('clamps extreme resolution inputs safely without NaN/Infinity', () => {
    const res = calculateCvtRbV2(9999999, -500, 9999, 10, '4:4:4');
    expect(Number.isFinite(res.rawGbps)).toBe(true);
    expect(res.hTotal).toBe(15360 + 80);
  });

  it('evaluates all 15 curated presets cleanly and verifies new M5 and USB-C dual 1440p@144Hz presets', () => {
    expect(THUNDERBOLT_PRESETS.length).toBe(15);
    for (const p of THUNDERBOLT_PRESETS) {
      const r = evaluateThunderboltSetup(p.input);
      expect(Number.isFinite(r.totalEffectiveVideoGbps)).toBe(true);
      expect(Number.isFinite(r.remainingDataGbps)).toBe(true);
      if (!r.dock.isDirectMultiPort && !r.dock.hasDedicatedDataLanes && r.dock.id !== 'usbc-mst-4lane') {
        expect(r.remainingDataGbps).toBeCloseTo(
          Math.max(0, r.usableVideoGbps - r.totalEffectiveVideoGbps),
          1
        );
      }
    }

    // M5 Pro triple 4K@144Hz over 1 TB5 dock cable (auto DSC across 3 tunnels)
    const m5Pro = evaluateThunderboltSetup(
      THUNDERBOLT_PRESET_MAP['macbook-pro-m5-pro-triple-4k-144hz-tb5'].input
    );
    expect(m5Pro.status).not.toBe('fail');
    expect(m5Pro.maxDockTunnels).toBe(3);
    expect(m5Pro.totalRawGbps).toBeCloseTo(117.56, 1);
    expect(m5Pro.totalEffectiveVideoGbps).toBeCloseTo(39.19, 1);
    expect(m5Pro.displays.every((d) => d.dscActive)).toBe(true);

    // M5 Max quad 4K@60Hz 10-bit uncompressed on 4-tunnel hub vs failing on 3-tunnel dock
    const m5MaxPreset = THUNDERBOLT_PRESET_MAP['macbook-pro-m5-max-quad-display-tb5'];
    const m5MaxHub = evaluateThunderboltSetup(m5MaxPreset.input);
    expect(m5MaxHub.status).not.toBe('fail');
    expect(m5MaxHub.maxDockTunnels).toBe(4);
    expect(m5MaxHub.totalRawGbps).toBeCloseTo(62.71, 1);
    expect(m5MaxHub.displays.every((d) => !d.dscActive)).toBe(true);

    const m5MaxDock3 = evaluateThunderboltSetup({
      ...m5MaxPreset.input,
      dockId: 'tb5-dock',
    });
    expect(m5MaxDock3.status).toBe('fail');
    expect(m5MaxDock3.diagnostics.some((d) => d.code === 'DOCK_TUNNEL_LIMIT')).toBe(true);

    // Dual 1440p@144Hz 8-bit on 2-lane USB-C 10G dock: fails without DSC, passes with DSC
    const dual1440Preset = THUNDERBOLT_PRESET_MAP['usbc-dock-dual-1440p-144hz-2lane-dsc'];
    const dualNoDsc = evaluateThunderboltSetup(dual1440Preset.input);
    expect(dualNoDsc.status).toBe('fail');
    expect(dualNoDsc.totalRawGbps).toBeCloseTo(28.16, 1);
    expect(dualNoDsc.displays[0].timing.rawGbps).toBeCloseTo(14.08, 1);

    const dualWithDsc = evaluateThunderboltSetup({
      ...dual1440Preset.input,
      displays: dual1440Preset.input.displays.map((d) => ({ ...d, supportsDSC: true })),
    });
    expect(dualWithDsc.status).not.toBe('fail');
    expect(dualWithDsc.displays.every((d) => d.dscActive)).toBe(true);
    expect(dualWithDsc.totalEffectiveVideoGbps).toBeCloseTo(9.39, 1);
  });
});
