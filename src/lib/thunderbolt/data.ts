export type OsPlatform = 'macos' | 'windows';
export type LinkProtocol = 'dp14_alt' | 'usb4_tb3' | 'tb4' | 'tb5';
export type ChromaSubsampling = '4:4:4' | '4:2:2' | '4:2:0';
export type ColorDepth = 8 | 10;
export type DscMode = 'auto' | 'force' | 'off';

export interface HostPreset {
  id: string;
  name: string;
  vendor: 'Apple' | 'Windows';
  category: 'Laptop' | 'Desktop';
  os: OsPlatform;
  protocol: LinkProtocol;
  protocolLabel: string;
  maxExternalDisplays: number;
  /** Max independent displays supported over a single Thunderbolt/USB-C port on this chip */
  maxDisplaysPerPort: number;
  /** Additional displays supported ONLY when laptop lid is closed (e.g., MacBook Air M3) */
  clamshellBonus: number;
  supportsMST: boolean;
  supportsDSC: boolean;
  maxTunnelGbps: number;
  builtInHdmiSpec?: string;
  notes: string;
}

export interface DockPreset {
  id: string;
  name: string;
  shortName: string;
  protocol: LinkProtocol | 'direct';
  /** Raw bidirectional bus bandwidth (symmetric mode) */
  totalBusGbps: number;
  /** Optional TB5 asymmetric video boost ceiling (120 Gbps tx / 40 Gbps rx) */
  bandwidthBoostGbps?: number;
  /** Usable video ceiling after PCIe/USB/protocol overhead (symmetric mode) */
  maxVideoGbps: number;
  /** Usable video ceiling when TB5 asymmetric Bandwidth Boost engages */
  maxVideoBoostGbps?: number;
  /** Max concurrent independent DP tunnels the dock/hub topology exposes over one cable */
  maxTunnels: number;
  /** Max payload rate of a single DP tunnel before FEC (HBR2 17.28, HBR3 25.92, UHBR20 77.37) */
  maxSingleTunnelGbps: number;
  usesMST: boolean;
  supportsDSC: boolean;
  isDirectMultiPort?: boolean;
  /** True when USB 3.0 data rides on separate physical lanes (e.g., 2-lane DP + 2-lane USB 3.0 hub) */
  hasDedicatedDataLanes?: boolean;
  dataPortLabel: string;
  notes: string;
}

export interface MonitorPreset {
  id: string;
  name: string;
  width: number;
  height: number;
  refreshHz: number;
  colorDepth: ColorDepth;
  chroma: ChromaSubsampling;
  supportsDSC: boolean;
  exampleModel: string;
}

export interface SpecRequirement {
  id: string;
  category: string;
  requirement: string;
  why: string;
  examples: string;
}

export const HOST_PRESETS: HostPreset[] = [
  {
    id: 'mba-m1-m2',
    name: 'MacBook Air (M1 / M2)',
    vendor: 'Apple',
    category: 'Laptop',
    os: 'macos',
    protocol: 'usb4_tb3',
    protocolLabel: 'TB / USB4 (40G)',
    maxExternalDisplays: 1,
    maxDisplaysPerPort: 2,
    clamshellBonus: 0,
    supportsMST: false,
    supportsDSC: true,
    maxTunnelGbps: 25.92,
    notes:
      'Hardware capped at 1 native external display (even in clamshell mode) per Apple Support HT202351 unless using DisplayLink.',
  },
  {
    id: 'mba-m3',
    name: 'MacBook Air (M3)',
    vendor: 'Apple',
    category: 'Laptop',
    os: 'macos',
    protocol: 'usb4_tb3',
    protocolLabel: 'TB / USB4 (40G)',
    maxExternalDisplays: 1,
    maxDisplaysPerPort: 2,
    clamshellBonus: 1,
    supportsMST: false,
    supportsDSC: true,
    maxTunnelGbps: 25.92,
    notes:
      'Supports 1 external display with lid open, or 2 external displays (up to 6K + 5K) when the laptop lid is closed.',
  },
  {
    id: 'mbp-m3-base',
    name: 'MacBook Pro 14" (M3 Base)',
    vendor: 'Apple',
    category: 'Laptop',
    os: 'macos',
    protocol: 'usb4_tb3',
    protocolLabel: 'TB / USB4 (40G)',
    maxExternalDisplays: 1,
    maxDisplaysPerPort: 2,
    clamshellBonus: 1,
    supportsMST: false,
    supportsDSC: true,
    maxTunnelGbps: 25.92,
    builtInHdmiSpec: 'HDMI 2.0 (18 Gbps TMDS)',
    notes:
      'Base M3 supports 1 external display lid open, or 2 in clamshell mode after macOS 14.6+ update.',
  },
  {
    id: 'mac-m4-base',
    name: 'MacBook Air / Pro (M4 Base)',
    vendor: 'Apple',
    category: 'Laptop',
    os: 'macos',
    protocol: 'tb4',
    protocolLabel: 'Thunderbolt 4 (40G)',
    maxExternalDisplays: 2,
    maxDisplaysPerPort: 2,
    clamshellBonus: 0,
    supportsMST: false,
    supportsDSC: true,
    maxTunnelGbps: 25.92,
    builtInHdmiSpec: 'HDMI 2.1 (MBP 14" M4)',
    notes:
      'M4 base silicon supports 2 external displays simultaneously even with the built-in display open.',
  },
  {
    id: 'mbp-m1-m2-m3-pro',
    name: 'MacBook Pro (M1 / M2 / M3 Pro)',
    vendor: 'Apple',
    category: 'Laptop',
    os: 'macos',
    protocol: 'tb4',
    protocolLabel: 'Thunderbolt 4 (40G)',
    maxExternalDisplays: 2,
    maxDisplaysPerPort: 2,
    clamshellBonus: 0,
    supportsMST: false,
    supportsDSC: true,
    maxTunnelGbps: 25.92,
    builtInHdmiSpec: 'HDMI 2.0 (M1 Pro) / HDMI 2.1 (M2–M3 Pro)',
    notes: 'Up to 2 external displays natively via Thunderbolt 4 (DP 1.4 HBR3 + DSC, no MST).',
  },
  {
    id: 'mbp-m4-pro',
    name: 'MacBook Pro (M4 Pro)',
    vendor: 'Apple',
    category: 'Laptop',
    os: 'macos',
    protocol: 'tb5',
    protocolLabel: 'Thunderbolt 5 (80/120G)',
    maxExternalDisplays: 2,
    maxDisplaysPerPort: 2,
    clamshellBonus: 0,
    supportsMST: false,
    supportsDSC: true,
    maxTunnelGbps: 77.37,
    builtInHdmiSpec: 'HDMI 2.1 (48 Gbps FRL)',
    notes:
      'Thunderbolt 5 (DP 2.1 UHBR20) with a hard cap of 2 external displays natively.',
  },
  {
    id: 'mbp-m1-max',
    name: 'MacBook Pro (M1 Max)',
    vendor: 'Apple',
    category: 'Laptop',
    os: 'macos',
    protocol: 'tb4',
    protocolLabel: 'Thunderbolt 4 (40G)',
    maxExternalDisplays: 4,
    maxDisplaysPerPort: 2,
    clamshellBonus: 0,
    supportsMST: false,
    supportsDSC: true,
    maxTunnelGbps: 25.92,
    builtInHdmiSpec: 'HDMI 2.0 (4K@60 max)',
    notes:
      'Up to 4 external displays (3 via TB4 + 1 via built-in HDMI 2.0 capped at 4K@60Hz). Max 2 displays per TB4 cable.',
  },
  {
    id: 'mbp-m2-m3-max',
    name: 'MacBook Pro (M2 / M3 Max)',
    vendor: 'Apple',
    category: 'Laptop',
    os: 'macos',
    protocol: 'tb4',
    protocolLabel: 'Thunderbolt 4 (40G)',
    maxExternalDisplays: 4,
    maxDisplaysPerPort: 2,
    clamshellBonus: 0,
    supportsMST: false,
    supportsDSC: true,
    maxTunnelGbps: 25.92,
    builtInHdmiSpec: 'HDMI 2.1 (48 Gbps FRL, up to 4K@240 / 8K@60)',
    notes:
      'Up to 4 external displays across TB4 ports and built-in HDMI 2.1. Max 2 displays per single TB4 cable.',
  },
  {
    id: 'mbp-m4-max',
    name: 'MacBook Pro (M4 Max)',
    vendor: 'Apple',
    category: 'Laptop',
    os: 'macos',
    protocol: 'tb5',
    protocolLabel: 'Thunderbolt 5 (80/120G)',
    maxExternalDisplays: 4,
    maxDisplaysPerPort: 2,
    clamshellBonus: 0,
    supportsMST: false,
    supportsDSC: true,
    maxTunnelGbps: 77.37,
    builtInHdmiSpec: 'HDMI 2.1 (48 Gbps FRL)',
    notes:
      'Up to 4 external displays total. On M4 Max (and earlier Apple Silicon), a single Thunderbolt port caps at 2 displays — plug 3rd/4th directly into other Mac ports. M5 Pro/Max unlocks 3–4 per TB5 port.',
  },
  {
    id: 'mbp-m5-pro',
    name: 'MacBook Pro (M5 Pro)',
    vendor: 'Apple',
    category: 'Laptop',
    os: 'macos',
    protocol: 'tb5',
    protocolLabel: 'Thunderbolt 5 (80/120G)',
    maxExternalDisplays: 3,
    maxDisplaysPerPort: 3,
    clamshellBonus: 0,
    supportsMST: false,
    supportsDSC: true,
    maxTunnelGbps: 77.37,
    builtInHdmiSpec: 'HDMI 2.1 (48 Gbps FRL)',
    notes:
      'Up to 3 external displays total — and up to 3 over a single Thunderbolt 5 port via a supported TB5 dock/hub or daisy chain (Apple Support 149461). macOS still does not support DisplayPort MST.',
  },
  {
    id: 'mbp-m5-max',
    name: 'MacBook Pro (M5 Max)',
    vendor: 'Apple',
    category: 'Laptop',
    os: 'macos',
    protocol: 'tb5',
    protocolLabel: 'Thunderbolt 5 (80/120G)',
    maxExternalDisplays: 4,
    maxDisplaysPerPort: 4,
    clamshellBonus: 0,
    supportsMST: false,
    supportsDSC: true,
    maxTunnelGbps: 77.37,
    builtInHdmiSpec: 'HDMI 2.1 (48 Gbps FRL)',
    notes:
      'Up to 4 external displays total — and up to 4 over a single Thunderbolt 5 port via a supported TB5 hub/daisy chain (Apple Support 149461). Most single-chip Barlow Ridge docks expose 3 tunnels; use a TB5 hub/daisy chain or a second port for a 4th display. macOS still does not support DP MST.',
  },
  {
    id: 'mac-mini-m4',
    name: 'Mac mini (M4)',
    vendor: 'Apple',
    category: 'Desktop',
    os: 'macos',
    protocol: 'tb4',
    protocolLabel: 'Thunderbolt 4 (40G)',
    maxExternalDisplays: 3,
    maxDisplaysPerPort: 2,
    clamshellBonus: 0,
    supportsMST: false,
    supportsDSC: true,
    maxTunnelGbps: 25.92,
    builtInHdmiSpec: 'HDMI 2.1 (48 Gbps FRL)',
    notes:
      'Up to 3 external displays across rear TB4 ports + built-in HDMI 2.1 (max 2 displays per single TB4 cable).',
  },
  {
    id: 'mac-mini-m4-pro',
    name: 'Mac mini (M4 Pro)',
    vendor: 'Apple',
    category: 'Desktop',
    os: 'macos',
    protocol: 'tb5',
    protocolLabel: 'Thunderbolt 5 (80/120G)',
    maxExternalDisplays: 3,
    maxDisplaysPerPort: 2,
    clamshellBonus: 0,
    supportsMST: false,
    supportsDSC: true,
    maxTunnelGbps: 77.37,
    builtInHdmiSpec: 'HDMI 2.1 (48 Gbps FRL)',
    notes:
      'Up to 3 × 6K@60Hz displays across rear TB5 ports and HDMI 2.1. On M4-series and earlier chips, each single TB5 cable caps at 2 displays (M5 Pro/Max unlocks 3–4 per port).',
  },
  {
    id: 'win-tb4-usb4',
    name: 'Windows Laptop (Thunderbolt 4 / USB4)',
    vendor: 'Windows',
    category: 'Laptop',
    os: 'windows',
    protocol: 'tb4',
    protocolLabel: 'TB4 / USB4 (40G)',
    maxExternalDisplays: 4,
    maxDisplaysPerPort: 4,
    clamshellBonus: 0,
    supportsMST: true,
    supportsDSC: true,
    maxTunnelGbps: 25.92,
    notes:
      'Supports Thunderbolt tunneling and DisplayPort MST daisy-chaining (actual total display count depends on GPU pipeline limit, typically 3–4).',
  },
  {
    id: 'win-tb5',
    name: 'Windows Laptop (Thunderbolt 5)',
    vendor: 'Windows',
    category: 'Laptop',
    os: 'windows',
    protocol: 'tb5',
    protocolLabel: 'Thunderbolt 5 (80/120G)',
    maxExternalDisplays: 4,
    maxDisplaysPerPort: 4,
    clamshellBonus: 0,
    supportsMST: true,
    supportsDSC: true,
    maxTunnelGbps: 77.37,
    notes:
      'Supports TB5 80/120 Gbps asymmetric Bandwidth Boost, DP 2.1 UHBR20, and up to 3–4 external displays over a single TB5 dock/hub cable on Windows.',
  },
  {
    id: 'win-dp14-alt',
    name: 'Windows Laptop (USB-C DP 1.4 Alt Mode)',
    vendor: 'Windows',
    category: 'Laptop',
    os: 'windows',
    protocol: 'dp14_alt',
    protocolLabel: 'DP 1.4 Alt Mode',
    maxExternalDisplays: 3,
    maxDisplaysPerPort: 3,
    clamshellBonus: 0,
    supportsMST: true,
    supportsDSC: true,
    maxTunnelGbps: 25.92,
    notes:
      'Non-Thunderbolt USB-C port relying on DP 1.4 Alt Mode + MST. Hubs with USB 3.0 reserve 2 of 4 lanes, halving video to 12.96 Gbps.',
  },
];

export const DOCK_PRESETS: DockPreset[] = [
  {
    id: 'tb4-dock',
    name: 'Thunderbolt 4 Dock (JHL8440 / Goshen Ridge)',
    shortName: 'TB4 Dock (40G)',
    protocol: 'tb4',
    totalBusGbps: 40,
    maxVideoGbps: 34.5,
    maxTunnels: 2,
    maxSingleTunnelGbps: 25.92,
    usesMST: false,
    supportsDSC: true,
    dataPortLabel: 'Shares 34.5G usable bus w/ 2.5GbE + USB 10G',
    notes:
      'Carries 2 independent DP 1.4 HBR3 tunnels over 40 Gbps (~5.5G protocol overhead; ~34.5G usable shared between video and PCIe/USB data).',
  },
  {
    id: 'tb4-dock-hbr2',
    name: 'Legacy Thunderbolt 3 HBR2 Dock (Alpine Ridge JHL6540 / JHL6340)',
    shortName: 'TB3 HBR2 Dock',
    protocol: 'usb4_tb3',
    totalBusGbps: 40,
    maxVideoGbps: 34.5,
    maxTunnels: 2,
    maxSingleTunnelGbps: 17.28,
    usesMST: false,
    supportsDSC: false,
    dataPortLabel: '1GbE + USB 3.1 (5–10G)',
    notes:
      'DP 1.2 HBR2 (17.28 Gbps) per tunnel without DSC passthrough (e.g., older CalDigit TS3 Plus). Note: Titan Ridge (JHL7440) docks support DP 1.4 HBR3. Fine for dual 4K@60Hz; fails on high-refresh 4K.',
  },
  {
    id: 'tb5-dock',
    name: 'Thunderbolt 5 Dock (Barlow Ridge · 80/120G)',
    shortName: 'TB5 Dock (80/120G)',
    protocol: 'tb5',
    totalBusGbps: 80,
    bandwidthBoostGbps: 120,
    maxVideoGbps: 72,
    maxVideoBoostGbps: 108,
    maxTunnels: 3,
    maxSingleTunnelGbps: 77.37,
    usesMST: false,
    supportsDSC: true,
    dataPortLabel: '80G symmetric / 120G tx + 40G rx Boost',
    notes:
      'Exposes up to 3 independent display tunnels over one TB5 cable: supported on Windows TB5 and Apple M5 Pro / M5 Max. M4 and earlier Apple Silicon chips cap a single Thunderbolt port at 2 displays.',
  },
  {
    id: 'tb5-daisy-chain',
    name: 'Thunderbolt 5 Hub / Daisy Chain (80/120G · Up to 4 Tunnels)',
    shortName: 'TB5 Hub / Daisy Chain',
    protocol: 'tb5',
    totalBusGbps: 80,
    bandwidthBoostGbps: 120,
    maxVideoGbps: 72,
    maxVideoBoostGbps: 108,
    maxTunnels: 4,
    maxSingleTunnelGbps: 77.37,
    usesMST: false,
    supportsDSC: true,
    dataPortLabel: '80G symmetric / 120G tx + 40G rx Boost',
    notes:
      'Models a multi-display Thunderbolt 5 hub or daisy-chain topology carrying up to 4 independent display streams over one TB5 port (e.g., Apple M5 Max or Windows TB5).',
  },
  {
    id: 'tb4-dock-nodsc',
    name: 'Thunderbolt 4 Dock (DSC Blocked / Legacy Adapter)',
    shortName: 'TB4 Dock (No DSC)',
    protocol: 'tb4',
    totalBusGbps: 40,
    maxVideoGbps: 34.5,
    maxTunnels: 2,
    maxSingleTunnelGbps: 25.92,
    usesMST: false,
    supportsDSC: false,
    dataPortLabel: 'Shared 34.5G usable bus',
    notes: 'Models a TB4 chain where a monitor OSD, cable adapter, or dock firmware disables DSC.',
  },
  {
    id: 'usbc-mst-4lane',
    name: 'USB-C DP 1.4 MST Hub (4-Lane Video + USB 2.0)',
    shortName: 'MST Hub (4-Lane)',
    protocol: 'dp14_alt',
    totalBusGbps: 25.92,
    maxVideoGbps: 25.92,
    maxTunnels: 4,
    maxSingleTunnelGbps: 25.92,
    usesMST: true,
    supportsDSC: true,
    dataPortLabel: 'USB 2.0 (480 Mbps only)',
    notes:
      'Dedicates all 4 high-speed lanes to DP 1.4 HBR3. Works well with MST on Windows; forces mirrored screens on macOS.',
  },
  {
    id: 'usbc-mst-2lane',
    name: 'USB-C DP 1.4 MST Hub (2-Lane Video + USB 3.0 5G)',
    shortName: 'MST Hub (2-Lane)',
    protocol: 'dp14_alt',
    totalBusGbps: 12.96,
    maxVideoGbps: 12.96,
    maxTunnels: 4,
    maxSingleTunnelGbps: 12.96,
    usesMST: true,
    supportsDSC: true,
    hasDedicatedDataLanes: true,
    dataPortLabel: '2 dedicated lanes USB 3.0 (5G) + 1GbE',
    notes:
      'Budget hub trap: 2 lanes go to USB 3.0, leaving only 2 lanes (12.96 Gbps) for video — barely one 4K@60 8-bit without DSC.',
  },
  {
    id: 'direct-ports',
    name: 'Direct Multi-Port Connection (1 Cable per Monitor)',
    shortName: 'Direct Multi-Port',
    protocol: 'direct',
    totalBusGbps: 999,
    maxVideoGbps: 999,
    maxTunnels: 4,
    maxSingleTunnelGbps: 77.37,
    usesMST: false,
    supportsDSC: true,
    isDirectMultiPort: true,
    dataPortLabel: 'Separate host ports (incl. built-in HDMI 2.1 where present)',
    notes:
      'Each display uses its own host port, avoiding single-cable dock bottlenecks. Actual per-port cap follows host DP/TB or built-in HDMI 2.1.',
  },
];

export const MONITOR_PRESETS: MonitorPreset[] = [
  {
    id: '1080p-60',
    name: '1080p @ 60Hz (8-bit)',
    width: 1920,
    height: 1080,
    refreshHz: 60,
    colorDepth: 8,
    chroma: '4:4:4',
    supportsDSC: false,
    exampleModel: 'Standard Office FHD',
  },
  {
    id: '1440p-144',
    name: '1440p @ 144Hz (8-bit)',
    width: 2560,
    height: 1440,
    refreshHz: 144,
    colorDepth: 8,
    chroma: '4:4:4',
    supportsDSC: false,
    exampleModel: '27" QHD IPS',
  },
  {
    id: '1440p-240',
    name: '1440p @ 240Hz (10-bit)',
    width: 2560,
    height: 1440,
    refreshHz: 240,
    colorDepth: 10,
    chroma: '4:4:4',
    supportsDSC: true,
    exampleModel: '27" QHD OLED 240Hz',
  },
  {
    id: 'uw1440p-144',
    name: '3440×1440 @ 144Hz (10-bit)',
    width: 3440,
    height: 1440,
    refreshHz: 144,
    colorDepth: 10,
    chroma: '4:4:4',
    supportsDSC: true,
    exampleModel: '34" Ultrawide WQHD',
  },
  {
    id: 'dqhd-120',
    name: '5120×1440 @ 120Hz (10-bit)',
    width: 5120,
    height: 1440,
    refreshHz: 120,
    colorDepth: 10,
    chroma: '4:4:4',
    supportsDSC: true,
    exampleModel: '49" Super Ultrawide',
  },
  {
    id: 'dqhd-240',
    name: '5120×1440 @ 240Hz (10-bit)',
    width: 5120,
    height: 1440,
    refreshHz: 240,
    colorDepth: 10,
    chroma: '4:4:4',
    supportsDSC: true,
    exampleModel: '49" 240Hz OLED (e.g., G9)',
  },
  {
    id: '4k-60-8',
    name: '4K @ 60Hz (8-bit)',
    width: 3840,
    height: 2160,
    refreshHz: 60,
    colorDepth: 8,
    chroma: '4:4:4',
    supportsDSC: false,
    exampleModel: 'Standard 4K 60Hz SDR',
  },
  {
    id: '4k-60-10',
    name: '4K @ 60Hz (10-bit HDR)',
    width: 3840,
    height: 2160,
    refreshHz: 60,
    colorDepth: 10,
    chroma: '4:4:4',
    supportsDSC: true,
    exampleModel: '4K 60Hz HDR Creator',
  },
  {
    id: '4k-120-10',
    name: '4K @ 120Hz (10-bit)',
    width: 3840,
    height: 2160,
    refreshHz: 120,
    colorDepth: 10,
    chroma: '4:4:4',
    supportsDSC: true,
    exampleModel: '4K 120Hz IPS / OLED',
  },
  {
    id: '4k-144-10',
    name: '4K @ 144Hz (10-bit)',
    width: 3840,
    height: 2160,
    refreshHz: 144,
    colorDepth: 10,
    chroma: '4:4:4',
    supportsDSC: true,
    exampleModel: '4K 144Hz Gaming / Creator',
  },
  {
    id: '4k-240-10',
    name: '4K @ 240Hz (10-bit)',
    width: 3840,
    height: 2160,
    refreshHz: 240,
    colorDepth: 10,
    chroma: '4:4:4',
    supportsDSC: true,
    exampleModel: '32" 4K 240Hz QD-OLED',
  },
  {
    id: '5k-60-10',
    name: '5K @ 60Hz (10-bit)',
    width: 5120,
    height: 2880,
    refreshHz: 60,
    colorDepth: 10,
    chroma: '4:4:4',
    supportsDSC: true,
    exampleModel: '27" 5K (e.g., Studio Display)',
  },
  {
    id: '6k-60-10',
    name: '6K @ 60Hz (10-bit)',
    width: 6016,
    height: 3384,
    refreshHz: 60,
    colorDepth: 10,
    chroma: '4:4:4',
    supportsDSC: true,
    exampleModel: '32" 6K (e.g., Pro Display XDR)',
  },
];

export const HOST_MAP = Object.fromEntries(HOST_PRESETS.map((h) => [h.id, h]));
export const DOCK_MAP = Object.fromEntries(DOCK_PRESETS.map((d) => [d.id, d]));
export const MONITOR_MAP = Object.fromEntries(MONITOR_PRESETS.map((m) => [m.id, m]));
