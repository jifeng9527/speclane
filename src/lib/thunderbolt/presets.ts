import { DisplayConfig, ThunderboltInput } from './engine';
import { DscMode, MONITOR_MAP } from './data';

export interface ThunderboltPreset {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  tag: string;
  input: ThunderboltInput;
  engineeringNotes: string[];
  references: string[];
}

function mon(
  id: string,
  presetId: string,
  label: string,
  dscMode: DscMode = 'auto'
): DisplayConfig {
  const m = MONITOR_MAP[presetId];
  return {
    id,
    label,
    width: m.width,
    height: m.height,
    refreshHz: m.refreshHz,
    colorDepth: m.colorDepth,
    chroma: m.chroma,
    supportsDSC: m.supportsDSC,
    dscMode,
  };
}

export const THUNDERBOLT_PRESETS: ThunderboltPreset[] = [
  {
    slug: 'macbook-pro-m5-pro-triple-4k-144hz-tb5',
    title: 'MacBook Pro M5 Pro · Triple 4K 144Hz on One Thunderbolt 5 Cable',
    shortTitle: 'M5 Pro · Triple 4K 144Hz (TB5)',
    description:
      'Verify triple 4K@144Hz 10-bit displays over a single Thunderbolt 5 dock cable on Apple M5 Pro (3 displays per TB5 port per Apple Support 149461) with auto DSC and TB5 Bandwidth Boost.',
    tag: 'M5 Pro TB5',
    input: {
      hostId: 'mbp-m5-pro',
      dockId: 'tb5-dock',
      clamshellMode: false,
      displays: [
        mon('d1', '4k-144-10', 'Left 4K 144Hz'),
        mon('d2', '4k-144-10', 'Center 4K 144Hz'),
        mon('d3', '4k-144-10', 'Right 4K 144Hz'),
      ],
    },
    engineeringNotes: [
      'Apple M5 Pro lifts the M1–M4 two-display-per-port limit and supports up to 3 external displays over a single Thunderbolt 5 port via a compatible TB5 dock/hub or daisy chain (Apple Support 149461).',
      'Three uncompressed 4K@144Hz 10-bit 4:4:4 streams need ~117.56 Gbps raw, exceeding the 108 Gbps usable TB5 Bandwidth Boost ceiling. Auto DSC (~3:1) drops the total to ~39.19 Gbps across 3 independent DP tunnels.',
      'macOS still does not support DisplayPort MST extended desktops — all three screens must use native Thunderbolt display tunnels rather than an MST hub.',
    ],
    references: [
      'Apple Support 149461 (MacBook Pro M5 Pro / M5 Max display support)',
      'Intel Thunderbolt 5 Specification (80/120 Gbps)',
    ],
  },
  {
    slug: 'macbook-pro-m5-max-quad-display-tb5',
    title: 'MacBook Pro M5 Max · Quad 4K on One TB5 Port (3-Tunnel vs 4-Tunnel)',
    shortTitle: 'M5 Max · Quad 4K (1 TB5 Port)',
    description:
      'Model four 4K@60Hz 10-bit displays over a single Thunderbolt 5 port on Apple M5 Max using a 4-tunnel TB5 hub/daisy chain versus a standard 3-tunnel Barlow Ridge dock.',
    tag: 'M5 Max TB5',
    input: {
      hostId: 'mbp-m5-max',
      dockId: 'tb5-daisy-chain',
      clamshellMode: false,
      displays: [
        mon('d1', '4k-60-10', '4K Display 1'),
        mon('d2', '4k-60-10', '4K Display 2'),
        mon('d3', '4k-60-10', '4K Display 3'),
        mon('d4', '4k-60-10', '4K Display 4'),
      ],
    },
    engineeringNotes: [
      'Apple M5 Max supports up to 4 external displays over a single Thunderbolt 5 port via a supported TB5 hub or daisy chain (Apple Support 149461).',
      'Four uncompressed 4K@60Hz 10-bit 4:4:4 streams draw ~62.71 Gbps combined (~15.68 Gbps each), fitting inside the 72 Gbps symmetric TB5 video budget without needing DSC.',
      'Switch the dock selector to "TB5 Dock (Barlow Ridge · 3 tunnels)" to see the topology bottleneck: most single-chip TB5 docks only expose 3 independent display tunnels, so a 4th screen requires a 4-tunnel hub/daisy chain or a second Mac port.',
    ],
    references: [
      'Apple Support 149461 (MacBook Pro M5 Max single-port 4-display support)',
      'Thunderbolt 5 Hub / Daisy-Chain Topology',
    ],
  },
  {
    slug: 'macbook-pro-m4-dual-4k-144hz',
    title: 'MacBook Pro M4 Pro · Dual 4K 144Hz on Thunderbolt 5',
    shortTitle: 'M4 Pro · Dual 4K 144Hz (TB5)',
    description:
      'CVT-RB v2 bandwidth, on-demand DSC behavior, and TB5 80/120G bus headroom for dual 4K@144Hz 10-bit displays on MacBook Pro M4 Pro.',
    tag: 'TB5 Dual 4K',
    input: {
      hostId: 'mbp-m4-pro',
      dockId: 'tb5-dock',
      clamshellMode: false,
      displays: [
        mon('d1', '4k-144-10', 'Display 1 (4K 144Hz)'),
        mon('d2', '4k-144-10', 'Display 2 (4K 144Hz)'),
      ],
    },
    engineeringNotes: [
      'Each 4K@144Hz 10-bit 4:4:4 stream requires ~39.19 Gbps uncompressed, so two uncompressed streams (~78.37 Gbps) automatically trigger TB5 Bandwidth Boost (120G tx / 40G rx) without needing DSC.',
      'Requires an Intel-certified Thunderbolt 5 cable (80/120G); a 40G TB4 cable silently drops the link to TB4 speeds and forces DSC.',
      'M4 Pro silicon caps total native external displays at 2 regardless of TB5 bandwidth.',
    ],
    references: ['Apple Support HT202351', 'Intel Thunderbolt 5 Specification (80/120 Gbps)'],
  },
  {
    slug: 'macbook-air-m3-clamshell-dual-4k',
    title: 'MacBook Air M3 · Clamshell Dual 4K 60Hz vs Lid-Open Limit',
    shortTitle: 'MBA M3 · Clamshell Dual 4K',
    description:
      'Compare MacBook Air M3 with lid closed (clamshell = 2 external displays) versus lid open (1 external display cap) over a TB4 dock.',
    tag: 'macOS Limit',
    input: {
      hostId: 'mba-m3',
      dockId: 'tb4-dock',
      clamshellMode: true,
      displays: [
        mon('d1', '4k-60-8', 'Display 1 (4K 60Hz)'),
        mon('d2', '4k-60-8', 'Display 2 (4K 60Hz)'),
      ],
    },
    engineeringNotes: [
      'Toggle Clamshell Mode off above to see the lid-open hardware cap: base M3 only has 2 display engines total (internal + 1 external, or 2 external with lid closed).',
      'Because macOS does not support DisplayPort MST, both 4K monitors must run through a true Thunderbolt 4 dock (2 independent DP tunnels) or separate host ports.',
      'Two 4K@60Hz 8-bit displays consume ~25.09 Gbps total, leaving ~9.41 Gbps of shared TB4 bus budget for Ethernet and USB peripherals.',
    ],
    references: ['Apple Support HT202351 (MacBook Air M3 dual-display clamshell mode)'],
  },
  {
    slug: 'macos-mst-hub-dual-monitor-mirroring',
    title: 'macOS + USB-C MST Hub Dual Monitor Mirroring Trap',
    shortTitle: 'macOS + MST Mirror Trap',
    description:
      'Why generic USB-C dual-HDMI / dual-DP MST hubs mirror screens on macOS while extending normally on Windows.',
    tag: 'macOS MST Trap',
    input: {
      hostId: 'mac-m4-base',
      dockId: 'usbc-mst-4lane',
      clamshellMode: false,
      displays: [
        mon('d1', '4k-60-8', 'Display 1 (4K 60Hz)'),
        mon('d2', '4k-60-8', 'Display 2 (4K 60Hz)'),
      ],
    },
    engineeringNotes: [
      'Switch Host Computer from MacBook M4 to Windows DP 1.4 Alt Mode to see why the exact same hub extends properly on Windows.',
      'macOS expects separate DisplayPort tunnels encapsulated inside Thunderbolt rather than a single DP link split via MST.',
      '4-lane DP Alt Mode hubs dedicate all 4 SuperSpeed pairs to video, dropping USB ports on the hub to 480 Mbps USB 2.0.',
    ],
    references: ['VESA DisplayPort 1.4 MST Specification', 'macOS lack of DP MST support'],
  },
  {
    slug: 'macbook-pro-dual-5k-studio-display-tb4',
    title: 'Dual 5K Studio Display (5120×2880@60 10-bit) on One TB4 Dock',
    shortTitle: 'Dual 5K Studio on TB4',
    description:
      'Why a 5K@60Hz 10-bit display (~27.72 Gbps raw) exceeds a single 25.92 Gbps HBR3 tunnel and relies on DSC + DP 1.4 FEC over Thunderbolt 4.',
    tag: 'Creator 5K',
    input: {
      hostId: 'mbp-m1-m2-m3-pro',
      dockId: 'tb4-dock',
      clamshellMode: false,
      displays: [
        mon('d1', '5k-60-10', 'Studio Display 1'),
        mon('d2', '5k-60-10', 'Studio Display 2'),
      ],
    },
    engineeringNotes: [
      'Uncompressed 5120×2880@60Hz 10-bit 4:4:4 is ~27.72 Gbps, exceeding DP 1.4 HBR3 (25.92 Gbps raw / 25.30 Gbps after ~2.4% FEC).',
      'With DSC enabled, each stream compresses to ~9.24 Gbps so two 5K screens fit inside a single TB4 dock with ~16.02 Gbps left on the shared bus.',
      'Watch out for older DP 1.2 HBR2 TB3 docks (no DSC) — switch the dock selector to Legacy TB3 HBR2 to see the failure.',
    ],
    references: ['VESA CVT-RB v2', 'DP 1.4 HBR3 + ~2.4% FEC overhead'],
  },
  {
    slug: 'thunderbolt-5-triple-4k-144hz-windows-vs-macos',
    title: 'Triple 4K 144Hz on Thunderbolt 5: Per-Chip Single-Cable Limits',
    shortTitle: 'TB5 · Triple 4K 144Hz',
    description:
      'Compare running three 4K@144Hz 10-bit monitors over a single TB5 dock cable on Windows TB5 / Apple M5 Pro & Max (supported) vs M4 Max & earlier (capped at 2 per port).',
    tag: 'TB5 Limit',
    input: {
      hostId: 'win-tb5',
      dockId: 'tb5-dock',
      clamshellMode: false,
      displays: [
        mon('d1', '4k-144-10', 'Left 4K 144Hz'),
        mon('d2', '4k-144-10', 'Center 4K 144Hz'),
        mon('d3', '4k-144-10', 'Right 4K 144Hz'),
      ],
    },
    engineeringNotes: [
      'On Windows TB5 and Apple M5 Pro / M5 Max, three 4K@144Hz 10-bit streams exceed 108 Gbps uncompressed (~117.56 Gbps), so auto DSC compresses them to ~39.19 Gbps across 3 tunnels.',
      'Switch Host Computer to MacBook Pro M4 Max to see the M4-and-earlier per-port cap (2 displays per TB cable). M5 Pro unlocks 3 displays and M5 Max unlocks up to 4 displays over a single TB5 port (Apple Support 149461); macOS no-MST extend remains a separate limitation.',
    ],
    references: ['Apple Support 149461 (M5 Pro / M5 Max)', 'Thunderbolt 5 Bandwidth Boost Spec'],
  },
  {
    slug: 'thunderbolt-4-dual-4k-60hz-usb-headroom',
    title: 'Thunderbolt 4 · Dual 4K 60Hz + 2.5GbE & NVMe Headroom',
    shortTitle: 'TB4 · Dual 4K 60Hz Budget',
    description:
      'Exact 40 Gbps Thunderbolt 4 bus budget for dual 4K@60Hz 8-bit monitors after ~5.5 Gbps protocol overhead.',
    tag: 'Workstation',
    input: {
      hostId: 'mac-m4-base',
      dockId: 'tb4-dock',
      clamshellMode: false,
      displays: [
        mon('d1', '4k-60-8', '4K Primary (8-bit)'),
        mon('d2', '4k-60-8', '4K Secondary (8-bit)'),
      ],
    },
    engineeringNotes: [
      'Each 4K@60Hz 8-bit 4:4:4 display needs ~12.54 Gbps uncompressed (~25.09 Gbps combined), fitting comfortably without DSC.',
      'After ~5.5 Gbps of Thunderbolt protocol overhead, ~9.41 Gbps remains for 2.5GbE Ethernet and USB 3.2 SSDs — saturated 10G NVMe transfers will share this pool.',
    ],
    references: ['USB4 / Thunderbolt 4 40 Gbps tunneling overhead (~34.5 Gbps usable)'],
  },
  {
    slug: 'windows-tb4-dual-4k-120hz-dsc',
    title: 'Thunderbolt 4 · Dual 4K 120Hz 10-bit (DSC + FEC Check)',
    shortTitle: 'TB4 · Dual 4K 120Hz (DSC)',
    description:
      'Check DP 1.4 HBR3 + FEC (25.30 Gbps) tunnel caps and DSC compression for dual 4K@120Hz 10-bit displays on a TB4 dock.',
    tag: 'High Refresh',
    input: {
      hostId: 'win-tb4-usb4',
      dockId: 'tb4-dock',
      clamshellMode: false,
      displays: [
        mon('d1', '4k-120-10', '4K 120Hz Left'),
        mon('d2', '4k-120-10', '4K 120Hz Right'),
      ],
    },
    engineeringNotes: [
      'Uncompressed 4K@120Hz 10-bit is ~32.27 Gbps per display, exceeding HBR3. Auto-negotiated DSC brings each stream down to ~10.76 Gbps (~21.52 Gbps total).',
      'If one monitor drops to 60Hz in practice, verify DP 1.4 / DSC is enabled in monitor OSD and test plug order on JHL8440 docks.',
    ],
    references: ['VESA DSC 1.2a', 'Intel JHL8440 DP tunnel allocation'],
  },
  {
    slug: 'odyssey-g9-5120x1440-240hz-bandwidth',
    title: '49" Super-Ultrawide 5120×1440 @ 240Hz (CVT-RB v2 + DSC)',
    shortTitle: '49" 5120×1440 @ 240Hz',
    description:
      'Exact ultrawide CVT-RB v2 bandwidth (8-line V_SYNC) for 5120×1440@240Hz 10-bit over TB4 + DSC versus TB5 DP 2.1.',
    tag: 'Ultrawide',
    input: {
      hostId: 'mbp-m4-pro',
      dockId: 'tb5-dock',
      clamshellMode: false,
      displays: [mon('d1', 'dqhd-240', '49" 5120×1440 240Hz')],
    },
    engineeringNotes: [
      'Under VESA CVT-RB v2 (8-line fixed V_SYNC, 460 µs min VBI), 5120×1440@240Hz 10-bit requires ~60.62 Gbps uncompressed.',
      'Over TB5 (DP 2.1 UHBR20, 77.37 Gbps), 5120×1440@240Hz fits uncompressed without DSC and triggers TB5 120G Bandwidth Boost.',
      'Over TB4 (HBR3), DSC is mandatory (~20.21 Gbps compressed) and requires native DisplayPort 1.4 or HDMI 2.1 cabling.',
    ],
    references: ['VESA CVT-RB v2 (fixed 8-line V_SYNC, 460 µs min VBI)'],
  },
  {
    slug: '4k-240hz-oled-tb4-vs-tb5',
    title: '32" 4K 240Hz OLED Monitor · TB4 (DSC) vs TB5 (Uncompressed)',
    shortTitle: '4K 240Hz OLED · TB4 vs TB5',
    description:
      'Compare driving a 4K@240Hz 10-bit OLED monitor uncompressed over TB5 UHBR20 versus DSC-compressed over TB4 HBR3.',
    tag: 'High Refresh',
    input: {
      hostId: 'win-tb5',
      dockId: 'tb5-dock',
      clamshellMode: false,
      displays: [mon('d1', '4k-240-10', '4K 240Hz OLED')],
    },
    engineeringNotes: [
      '4K@240Hz 10-bit 4:4:4 requires ~68.56 Gbps uncompressed — it fits directly inside a single DP 2.1 UHBR20 tunnel (77.37 Gbps) with DSC off.',
      'Switch the dock to TB4 (HBR3) to see DSC kick in automatically (~22.85 Gbps compressed inside the 25.30 Gbps HBR3+FEC ceiling).',
    ],
    references: ['VESA DisplayPort 2.1 UHBR20 (77.37 Gbps payload)'],
  },
  {
    slug: 'usbc-dock-dual-1440p-144hz-2lane-dsc',
    title: 'Dual 1440p 144Hz on a Single USB-C 10G Dock (2-Lane DP 1.4 + DSC)',
    shortTitle: 'Dual 1440p 144Hz · USB-C Dock',
    description:
      'Why dual 1440p@144Hz monitors fail without DSC on a 10 Gbps USB-C DP 1.4 Alt Mode dock (2-lane 12.96 Gbps video), and how end-to-end DSC or a USB4/TB4 dock fixes it.',
    tag: 'Gaming Dock',
    input: {
      hostId: 'win-dp14-alt',
      dockId: 'usbc-mst-2lane',
      clamshellMode: false,
      displays: [
        mon('d1', '1440p-144', '1440p 144Hz Left'),
        mon('d2', '1440p-144', '1440p 144Hz Right'),
      ],
    },
    engineeringNotes: [
      'Each 1440p@144Hz 8-bit 4:4:4 display needs ~14.08 Gbps uncompressed (~28.16 Gbps dual) under CVT-RB v2. A USB-C 10G dock running USB 3.x data leaves only 2 DP 1.4 HBR3 lanes for video: 12.96 Gbps raw (~12.65 Gbps usable after ~2.4% FEC).',
      'Without monitor-side DSC, both monitors exceed the 2-lane link and drop refresh rate/resolution. Toggle DSC Support ON for both monitors to see auto DSC (~3:1) compress the pair to ~9.39 Gbps — inside the 12.65 Gbps HBR3+FEC budget.',
      'Even on 4-lane DP 1.4 Alt Mode (25.92 Gbps raw), uncompressed dual 1440p@144Hz (~28.16 Gbps) still slightly exceeds the link and requires DSC or a 40 Gbps USB4/TB4 dock (34.5 Gbps usable video).',
    ],
    references: [
      'USB Type-C Pin Assignment D (2-lane DP + USB 3.x)',
      'VESA CVT-RB v2 & DSC 1.2a (~2.4% DP 1.4 FEC overhead)',
    ],
  },
  {
    slug: 'budget-usbc-2lane-hub-4k-30hz-trap',
    title: 'Budget USB-C Hub (2-Lane DP 1.4 + USB 3.0) 4K 60Hz Bottleneck',
    shortTitle: '2-Lane Hub · 4K Trap',
    description:
      'Why cheap USB-C hubs with USB 3.0 ports leave only 2 lanes (12.96 Gbps) for video and cap uncompressed 4K@60Hz 10-bit.',
    tag: 'Hub Trap',
    input: {
      hostId: 'win-dp14-alt',
      dockId: 'usbc-mst-2lane',
      clamshellMode: false,
      displays: [mon('d1', '4k-60-10', '4K 60Hz HDR Monitor', 'off')],
    },
    engineeringNotes: [
      'A standard USB-C cable has 4 SuperSpeed pairs. Reserving 2 pairs for USB 3.0 (5G) halves DisplayPort 1.4 video capacity from 25.92 Gbps to 12.96 Gbps.',
      'Uncompressed 4K@60Hz 10-bit needs ~15.68 Gbps, forcing a drop to 30Hz, 8-bit SDR (~12.54 Gbps), or YCbCr 4:2:2 unless end-to-end DSC is active.',
    ],
    references: ['USB Type-C Pin Assignment D (2-lane DP + USB 3.0)'],
  },
  {
    slug: 'tb3-hbr2-dock-high-refresh-limit',
    title: 'Legacy TB3 HBR2 Dock (No DSC) · Why 4K 120Hz Fails',
    shortTitle: 'Legacy TB3 HBR2 Limit',
    description:
      'Calculate DP 1.2 HBR2 (17.28 Gbps) limits on older Thunderbolt 3 docks without DSC when paired with modern 4K 120Hz monitors.',
    tag: 'Legacy TB3',
    input: {
      hostId: 'mbp-m1-m2-m3-pro',
      dockId: 'tb4-dock-hbr2',
      clamshellMode: false,
      displays: [mon('d1', '4k-120-10', '4K 120Hz Monitor', 'auto')],
    },
    engineeringNotes: [
      'Older TB3 docks built on Alpine Ridge (DP 1.2 HBR2) cap each tunnel at 17.28 Gbps and cannot negotiate VESA DSC.',
      'Dual 4K@60Hz 10-bit (~15.68 Gbps each) still works fine, but any 4K@120Hz or 5K@60Hz 10-bit display overflows HBR2.',
    ],
    references: ['DisplayPort 1.2 HBR2 (17.28 Gbps effective payload after 8b/10b)'],
  },
  {
    slug: 'mac-mini-m4-pro-triple-6k-direct',
    title: 'Mac mini M4 Pro · Triple 6K Pro Display XDR (Direct Ports)',
    shortTitle: 'Mac mini M4 Pro · 3× 6K',
    description:
      'Verify direct multi-port 6016×3384@60Hz 10-bit bandwidth across Mac mini M4 Pro rear Thunderbolt 5 ports.',
    tag: 'Desktop Mac',
    input: {
      hostId: 'mac-mini-m4-pro',
      dockId: 'direct-ports',
      clamshellMode: false,
      displays: [
        mon('d1', '6k-60-10', '6K Display 1 (TB5)'),
        mon('d2', '6k-60-10', '6K Display 2 (TB5)'),
        mon('d3', '6k-60-10', '6K Display 3 (TB5)'),
      ],
    },
    engineeringNotes: [
      'Each 6016×3384@60Hz 10-bit display uses ~38.20 Gbps uncompressed — comfortably under a single DP 2.1 UHBR20 port (77.37 Gbps) without DSC.',
      'Using 3 separate host ports avoids the 2-display-per-port Thunderbolt restriction on M4-series and earlier Apple Silicon Macs.',
    ],
    references: ['Apple Mac mini (M4 Pro) Technical Specifications'],
  },
];

export const THUNDERBOLT_PRESET_MAP = Object.fromEntries(
  THUNDERBOLT_PRESETS.map((p) => [p.slug, p])
);
