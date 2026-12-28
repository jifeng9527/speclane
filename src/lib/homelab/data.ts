export type PsuTier = 'pico' | 'bronze' | 'gold' | 'platinum' | 'titanium';
export type RaidMode =
  | 'jbod'
  | 'raid1'
  | 'raid5'
  | 'zfs_mirror'
  | 'raidz1'
  | 'raidz2'
  | 'unraid1'
  | 'unraid2';

export interface RigPreset {
  id: string;
  name: string;
  category: 'Mini-PC' | 'DIY NAS' | 'Appliance NAS' | 'Used Rack Server';
  upfrontCostUsd: number;
  /** Bare CPU + motherboard + chipset + fans ONLY (RAM/NVMe/HDD/PCIe added separately) */
  baseIdleW: number;
  baseLoadW: number;
  hddCount: number;
  hddCapacityTb: number;
  hddIdleW: number;
  hddActiveW: number;
  hddSpindownHoursPerDay: number;
  nvmeCount: number;
  ramSticks: number;
  extraPcieW: number;
  cStateBlocked: boolean;
  staggeredSpinup: boolean;
  separateDasPower: boolean;
  psuRatedW: number;
  psuTier: PsuTier;
  raidMode: RaidMode;
  loadDutyPct: number;
  upsId: string;
  notes: string;
}

export interface ElectricityPreset {
  id: string;
  label: string;
  region: string;
  rate: number;
  currency: string;
  co2KgPerKwh: number;
  fxFromUsd: number;
}

export interface RaidModeSpec {
  id: RaidMode;
  name: string;
  shortName: string;
  parityDrives: number;
  isMirror: boolean;
  isZfs: boolean;
  description: string;
}

export interface UpsPreset {
  id: string;
  name: string;
  va: number;
  maxWatts: number;
  /** Nominal battery energy (Wh) before Peukert derating */
  nominalBatteryWh: number;
}

export interface HomelabSpecNote {
  id: string;
  category: string;
  requirement: string;
  why: string;
  examples: string;
}

export const RIG_PRESETS: RigPreset[] = [
  {
    id: 'n100-mini-pc',
    name: 'Intel N100 Mini-PC + 4-Bay DAS',
    category: 'Mini-PC',
    upfrontCostUsd: 340,
    baseIdleW: 8,
    baseLoadW: 24,
    hddCount: 4,
    hddCapacityTb: 16,
    hddIdleW: 5,
    hddActiveW: 9,
    hddSpindownHoursPerDay: 0,
    nvmeCount: 1,
    ramSticks: 1,
    extraPcieW: 3,
    cStateBlocked: false,
    staggeredSpinup: false,
    separateDasPower: true,
    psuRatedW: 65,
    psuTier: 'pico',
    raidMode: 'raidz1',
    loadDutyPct: 12,
    upsId: 'ups-600va',
    notes:
      'Bare host ~8W idle on its own brick; 4-bay USB/SATA DAS runs on a separate 12V brick (total ~35–42W wall idle with 4 spinning HDDs).',
  },
  {
    id: 'i3-14100-diy-nas',
    name: 'Intel Core i3-14100 DIY NAS',
    category: 'DIY NAS',
    upfrontCostUsd: 520,
    baseIdleW: 15,
    baseLoadW: 62,
    hddCount: 4,
    hddCapacityTb: 16,
    hddIdleW: 5,
    hddActiveW: 9,
    hddSpindownHoursPerDay: 0,
    nvmeCount: 2,
    ramSticks: 2,
    extraPcieW: 4,
    cStateBlocked: false,
    staggeredSpinup: false,
    separateDasPower: false,
    psuRatedW: 550,
    psuTier: 'gold',
    raidMode: 'raidz1',
    loadDutyPct: 15,
    upsId: 'ups-850va',
    notes:
      'Monolithic Intel desktop silicon hits deep C8/C10 states (~15W base + drives) when not blocked by add-in HBA/10GbE cards.',
  },
  {
    id: 'mac-mini-m4',
    name: 'Apple Mac mini (M4) Base',
    category: 'Mini-PC',
    upfrontCostUsd: 599,
    baseIdleW: 5,
    baseLoadW: 36,
    hddCount: 0,
    hddCapacityTb: 16,
    hddIdleW: 5,
    hddActiveW: 9,
    hddSpindownHoursPerDay: 0,
    nvmeCount: 0,
    ramSticks: 0,
    extraPcieW: 0,
    cStateBlocked: false,
    staggeredSpinup: false,
    separateDasPower: false,
    psuRatedW: 155,
    psuTier: 'platinum',
    raidMode: 'jbod',
    loadDutyPct: 15,
    upsId: 'ups-600va',
    notes:
      'Unified memory & internal SSD are included in the ~5W base idle (~57 kWh/yr pure idle; ~101 kWh/yr at 15% active duty). Add HDDs if attaching an external enclosure.',
  },
  {
    id: 'synology-ds923',
    name: 'Synology DS923+ (4-Bay, SHR/RAID5)',
    category: 'Appliance NAS',
    upfrontCostUsd: 599,
    baseIdleW: 11,
    baseLoadW: 32,
    hddCount: 4,
    hddCapacityTb: 16,
    hddIdleW: 5,
    hddActiveW: 9,
    hddSpindownHoursPerDay: 0,
    nvmeCount: 2,
    ramSticks: 2,
    extraPcieW: 0,
    cStateBlocked: false,
    staggeredSpinup: true,
    separateDasPower: false,
    psuRatedW: 100,
    psuTier: 'gold',
    raidMode: 'raid5',
    loadDutyPct: 12,
    upsId: 'ups-600va',
    notes:
      'Uses Synology DSM (Btrfs/SHR/mdadm RAID5, not ZFS). Ships with a 100W external brick and sequential staggered drive spin-up.',
  },
  {
    id: 'dell-r730',
    name: 'Used Dell PowerEdge R730 (Dual Xeon)',
    category: 'Used Rack Server',
    upfrontCostUsd: 240,
    baseIdleW: 78,
    baseLoadW: 235,
    hddCount: 4,
    hddCapacityTb: 16,
    hddIdleW: 6,
    hddActiveW: 10,
    hddSpindownHoursPerDay: 0,
    nvmeCount: 0,
    ramSticks: 8,
    extraPcieW: 12,
    cStateBlocked: false,
    staggeredSpinup: true,
    separateDasPower: false,
    psuRatedW: 750,
    psuTier: 'platinum',
    raidMode: 'raidz1',
    loadDutyPct: 15,
    upsId: 'ups-1500va',
    notes:
      'Typical measured wall idle is ~130–160W with dual Xeons, 8 RDIMMs, iDRAC, PERC HBA, and 4 spinning HDDs. Removing one CPU can save ~25–35W.',
  },
  {
    id: 'hp-dl380-g9',
    name: 'Used HP ProLiant DL380 Gen9',
    category: 'Used Rack Server',
    upfrontCostUsd: 260,
    baseIdleW: 84,
    baseLoadW: 255,
    hddCount: 4,
    hddCapacityTb: 16,
    hddIdleW: 6,
    hddActiveW: 10,
    hddSpindownHoursPerDay: 0,
    nvmeCount: 0,
    ramSticks: 8,
    extraPcieW: 14,
    cStateBlocked: false,
    staggeredSpinup: true,
    separateDasPower: false,
    psuRatedW: 800,
    psuTier: 'platinum',
    raidMode: 'raidz1',
    loadDutyPct: 15,
    upsId: 'ups-1500va',
    notes:
      '2U enterprise server; great RAM/PCIe density, typical ~145–175W wall idle depending on Smart Array card and fan speed overrides.',
  },
  {
    id: 'ryzen-5600g-homelab',
    name: 'AMD Ryzen 5 5600G Homelab',
    category: 'DIY NAS',
    upfrontCostUsd: 460,
    baseIdleW: 26,
    baseLoadW: 82,
    hddCount: 4,
    hddCapacityTb: 16,
    hddIdleW: 5,
    hddActiveW: 9,
    hddSpindownHoursPerDay: 0,
    nvmeCount: 2,
    ramSticks: 2,
    extraPcieW: 6,
    cStateBlocked: false,
    staggeredSpinup: false,
    separateDasPower: false,
    psuRatedW: 550,
    psuTier: 'gold',
    raidMode: 'raidz1',
    loadDutyPct: 15,
    upsId: 'ups-850va',
    notes:
      'Strong multi-core efficiency; note that consumer Ryzen 5 5600G (Cezanne APU) does NOT enable ECC memory (use Ryzen PRO 5650G or non-APU Vermeer for ECC).',
  },
  {
    id: '8bay-truenas-raidz2',
    name: '8-Bay TrueNAS Storage Server (RAIDZ2)',
    category: 'DIY NAS',
    upfrontCostUsd: 780,
    baseIdleW: 24,
    baseLoadW: 88,
    hddCount: 8,
    hddCapacityTb: 18,
    hddIdleW: 5.5,
    hddActiveW: 9.5,
    hddSpindownHoursPerDay: 0,
    nvmeCount: 2,
    ramSticks: 2,
    extraPcieW: 12,
    cStateBlocked: true,
    staggeredSpinup: false,
    separateDasPower: false,
    psuRatedW: 650,
    psuTier: 'gold',
    raidMode: 'raidz2',
    loadDutyPct: 18,
    upsId: 'ups-1500va',
    notes:
      'LSI SAS HBA cards typically block deep CPU C-states (+12W idle modeled) and simultaneous 8-drive boot surges draw ~192W across drives alone.',
  },
];

export const ELECTRICITY_PRESETS: ElectricityPreset[] = [
  { id: 'us-avg', label: 'US Average ($0.16/kWh)', region: 'US', rate: 0.16, currency: '$', co2KgPerKwh: 0.39, fxFromUsd: 1 },
  { id: 'us-ca', label: 'California ($0.32/kWh)', region: 'US-CA', rate: 0.32, currency: '$', co2KgPerKwh: 0.23, fxFromUsd: 1 },
  { id: 'eu-de', label: 'Germany (€0.38/kWh)', region: 'DE', rate: 0.38, currency: '€', co2KgPerKwh: 0.35, fxFromUsd: 0.92 },
  { id: 'uk', label: 'UK (£0.28/kWh)', region: 'UK', rate: 0.28, currency: '£', co2KgPerKwh: 0.21, fxFromUsd: 0.79 },
  { id: 'eu-avg', label: 'EU Average (€0.29/kWh)', region: 'EU', rate: 0.29, currency: '€', co2KgPerKwh: 0.27, fxFromUsd: 0.92 },
  { id: 'au', label: 'Australia (A$0.33/kWh)', region: 'AU', rate: 0.33, currency: 'A$', co2KgPerKwh: 0.55, fxFromUsd: 1.54 },
  { id: 'cn', label: 'China Residential (¥0.55/kWh)', region: 'CN', rate: 0.55, currency: '¥', co2KgPerKwh: 0.54, fxFromUsd: 7.25 },
];

export const RAID_MODES: RaidModeSpec[] = [
  {
    id: 'jbod',
    name: 'JBOD / Single Pool (0 Parity)',
    shortName: 'JBOD',
    parityDrives: 0,
    isMirror: false,
    isZfs: false,
    description: '100% raw capacity, zero redundancy.',
  },
  {
    id: 'raid1',
    name: 'RAID 1 (mdadm / Non-ZFS Mirror)',
    shortName: 'RAID 1',
    parityDrives: 0,
    isMirror: true,
    isZfs: false,
    description: '50% raw mirrored capacity without ZFS slop reserve.',
  },
  {
    id: 'raid5',
    name: 'RAID 5 / Synology SHR (Non-ZFS, 1 Parity)',
    shortName: 'RAID 5 / SHR',
    parityDrives: 1,
    isMirror: false,
    isZfs: false,
    description: '1-drive parity for mdadm/Btrfs/SHR arrays (no ZFS slop reserve).',
  },
  {
    id: 'zfs_mirror',
    name: 'ZFS Mirror (50% usable + slop)',
    shortName: 'ZFS Mirror',
    parityDrives: 0,
    isMirror: true,
    isZfs: true,
    description: 'Half of total disks mirrored plus OpenZFS slop reserve (max 128 GiB).',
  },
  {
    id: 'raidz1',
    name: 'ZFS RAIDZ1 (1 Parity + slop)',
    shortName: 'RAIDZ1',
    parityDrives: 1,
    isMirror: false,
    isZfs: true,
    description: 'Survives 1 disk failure; includes OpenZFS slop (3.125%, capped at 128 GiB).',
  },
  {
    id: 'raidz2',
    name: 'ZFS RAIDZ2 (2 Parity + slop)',
    shortName: 'RAIDZ2',
    parityDrives: 2,
    isMirror: false,
    isZfs: true,
    description: 'Survives 2 disk failures; includes OpenZFS slop (3.125%, capped at 128 GiB).',
  },
  {
    id: 'unraid1',
    name: 'Unraid Single Parity (1 Parity)',
    shortName: 'Unraid 1P',
    parityDrives: 1,
    isMirror: false,
    isZfs: false,
    description: 'Individual drive spindown support with 1 parity disk.',
  },
  {
    id: 'unraid2',
    name: 'Unraid Dual Parity (2 Parity)',
    shortName: 'Unraid 2P',
    parityDrives: 2,
    isMirror: false,
    isZfs: false,
    description: 'Individual drive spindown support with 2 parity disks.',
  },
];

export const UPS_PRESETS: UpsPreset[] = [
  { id: 'ups-600va', name: '600VA / 330W Compact UPS', va: 600, maxWatts: 330, nominalBatteryWh: 72 },
  { id: 'ups-850va', name: '850VA / 510W Mid UPS', va: 850, maxWatts: 510, nominalBatteryWh: 108 },
  { id: 'ups-1000va', name: '1000VA / 600W Line-Interactive', va: 1000, maxWatts: 600, nominalBatteryWh: 168 },
  { id: 'ups-1500va', name: '1500VA / 900W Pure Sinewave', va: 1500, maxWatts: 900, nominalBatteryWh: 216 },
];

export const HOMELAB_SPEC_CHECKLIST: HomelabSpecNote[] = [
  {
    id: 'hl-measure',
    category: 'Measurement',
    requirement: 'Meter real wall idle with a power-monitoring plug before buying upgrades',
    why: 'BIOS ASPM settings, C-state blocks, and HBA firmware easily shift idle draw by 15–30W.',
    examples: 'Kill A Watt, Shelly Plus Plug, TP-Link Tapo P110 (Home Assistant local API)',
  },
  {
    id: 'hl-psu',
    category: 'PSU Sizing',
    requirement: 'Size for 1.20× the higher of cold start and sustained load with strong +12V rail (avoid extreme oversizing)',
    why: 'Each spinning 3.5" HDD draws ~20W on +12V and ~4W on +5V at startup, while idling under 10% load hurts efficiency.',
    examples: '550–650W 80+ Gold ATX for 4–8 bays, or staggered spin-up on HBA/BIOS',
  },
  {
    id: 'hl-ups',
    category: 'UPS Compatibility',
    requirement: 'Pure sinewave output for Active PFC PSUs + USB/NUT automated shutdown',
    why: 'Stepped sinewave UPS units can trip modern high-efficiency PSUs during switchover under load.',
    examples: 'CyberPower CP1500PFCLCD, APC Smart-UPS SMT/BR series + Network UPS Tools (NUT)',
  },
];

export const RIG_MAP = Object.fromEntries(RIG_PRESETS.map((r) => [r.id, r]));
export const ELECTRICITY_MAP = Object.fromEntries(ELECTRICITY_PRESETS.map((e) => [e.id, e]));
export const RAID_MAP = Object.fromEntries(RAID_MODES.map((r) => [r.id, r]));
export const UPS_MAP = Object.fromEntries(UPS_PRESETS.map((u) => [u.id, u]));
