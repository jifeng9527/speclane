import { ELECTRICITY_MAP, RIG_MAP } from './data';
import { HomelabRigConfig } from './engine';

export interface HomelabPreset {
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  tag: string;
  electricityPresetId: string;
  rigA: HomelabRigConfig;
  rigB: HomelabRigConfig;
  engineeringNotes: string[];
  references: string[];
}

function rigFromPreset(presetId: string, override: Partial<HomelabRigConfig> = {}): HomelabRigConfig {
  const p = RIG_MAP[presetId];
  return {
    label: p.name,
    upfrontCost: p.upfrontCostUsd,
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
    ...override,
  };
}

function mkPreset(
  slug: string,
  title: string,
  shortTitle: string,
  description: string,
  tag: string,
  electricityPresetId: string,
  rigA: HomelabRigConfig,
  rigB: HomelabRigConfig,
  engineeringNotes: string[],
  references: string[]
): HomelabPreset {
  const fx = ELECTRICITY_MAP[electricityPresetId]?.fxFromUsd ?? 1;
  const scaledA = { ...rigA, upfrontCost: Math.round((rigA.upfrontCost * fx) / 5) * 5 };
  const scaledB = { ...rigB, upfrontCost: Math.round((rigB.upfrontCost * fx) / 5) * 5 };
  return {
    slug,
    title,
    shortTitle,
    description,
    tag,
    electricityPresetId,
    rigA: scaledA,
    rigB: scaledB,
    engineeringNotes,
    references,
  };
}

/**
 * 12 distinct, high-signal presets (regional duplicates merged into the region switcher
 * on the main Dell R730 vs N100 page to avoid doorway clones).
 */
export const HOMELAB_PRESETS: HomelabPreset[] = [
  mkPreset(
    'dell-r730-vs-n100-3-year-tco',
    'Used Dell PowerEdge R730 vs Intel N100 + DAS · 3-Year TCO',
    'Dell R730 vs N100 + DAS',
    'Compare a cheap used dual-Xeon Dell R730 against an Intel N100 + 4-bay DAS across EU, US, UK, AU, and CN electricity rates with automatic FX scaling.',
    'Classic Tradeoff',
    'eu-de',
    rigFromPreset('dell-r730', { label: 'Used Dell R730' }),
    rigFromPreset('n100-mini-pc', { label: 'Intel N100 + DAS' }),
    [
      'Switch the Electricity Region dropdown to toggle US ($0.16), California ($0.32), Germany (€0.38), UK (£0.28), or China (¥0.55) — upfront hardware budgets scale automatically by FX ratio.',
      'R730 models bare chassis/CPU/iDRAC/fans separately from 8 RDIMMs, HBA/NIC, and 4 HDDs (~145–155W wall idle typical in community Kill A Watt logs).',
      'Removing a second Xeon CPU on an R730 typically trims 25–35W idle if you do not need extra PCIe lanes or cores.',
    ],
    ['Community r/homelab PowerEdge R730 measured idle logs', '80 PLUS Platinum/Gold efficiency points']
  ),
  mkPreset(
    'hp-dl380-vs-i3-14100-diy-nas',
    'Used HP ProLiant DL380 Gen9 vs Intel i3-14100 DIY NAS',
    'DL380 G9 vs i3-14100',
    'Compare 3-year hardware plus electricity cost between a 2U HP DL380 Gen9 rack server and a low-idle Intel Core i3-14100 desktop build.',
    'Rack vs DIY',
    'uk',
    rigFromPreset('hp-dl380-g9', { label: 'HP DL380 Gen9' }),
    rigFromPreset('i3-14100-diy-nas', { label: 'i3-14100 DIY NAS' }),
    [
      'Both configs carry identical 4×16TB RAIDZ1 storage pools (~43.5 TiB usable) for a clean apples-to-apples TCO comparison.',
      'Avoid installing unverified add-in cards on the i3-14100 build if aiming for package C8/C10; toggle "HBA blocks C-states" to test the +12W impact.',
    ],
    ['Intel 14th Gen desktop C-state idle measurements', 'UK residential tariff baseline (£0.28/kWh)']
  ),
  mkPreset(
    'mac-mini-m4-vs-dell-r730-efficiency',
    'Apple Mac mini (M4) vs Used Dell R730 · Idle Power & 3-Year Cost',
    'Mac mini M4 vs R730',
    'Compare a standalone ~5W base idle Mac mini M4 against a dual-Xeon Dell R730 (both diskless compute nodes) over 36 months.',
    'Efficiency',
    'eu-avg',
    rigFromPreset('dell-r730', { label: 'Dell R730 (Compute Node)', hddCount: 0, upfrontCost: 240 }),
    rigFromPreset('mac-mini-m4', { label: 'Mac mini M4 (Standalone)', hddCount: 0 }),
    [
      'Diskless compute comparison: unified memory and internal SSD are included inside the Mac mini M4 ~5W base idle (~57 kWh/yr pure idle; ~101 kWh/yr at 15% duty).',
      'For heavy virtualized labs requiring >64 GB ECC RAM or multiple PCIe slots, rack servers still win on RAM-per-dollar.',
    ],
    ['Apple Mac mini (M4) power consumption datasheet (idle ~4–6W)']
  ),
  mkPreset(
    'synology-ds923-vs-diy-n100-nas',
    'Synology DS923+ (SHR/RAID5) vs DIY Intel N100 4-Bay NAS',
    'DS923+ vs N100 DIY',
    'Apples-to-apples 4×16TB comparison between a turnkey Synology DS923+ (RAID5/SHR, staggered spin-up) and a DIY N100 + DAS.',
    'NAS Comparison',
    'us-avg',
    rigFromPreset('synology-ds923', { label: 'Synology DS923+' }),
    rigFromPreset('n100-mini-pc', { label: 'DIY N100 + DAS' }),
    [
      'Synology DS923+ uses Btrfs/SHR/mdadm RAID5 (no OpenZFS slop reserve) and sequential staggered spin-up in this model. The 84W load fits the 100W adapter but falls just short of our 20% headroom target.',
      'Power consumption is within a few watts; the real decision is upfront cost and flexibility vs turnkey DSM maintenance.',
    ],
    ['Synology DS923+ Hardware Spec Sheet (100W adapter, 4 bays)']
  ),
  mkPreset(
    '8-bay-zfs-raidz2-spinup-psu-sizing',
    '8-Bay TrueNAS RAIDZ2 · Simultaneous vs Staggered Spin-Up PSU Sizing',
    '8-Bay ZFS Spin-Up Peak',
    'Compare simultaneous cold spin-up (~192W across 8 HDDs alone) against HBA staggered spin-up on an 8×18TB TrueNAS RAIDZ2 server.',
    'PSU & Spin-Up',
    'us-avg',
    rigFromPreset('8bay-truenas-raidz2', { label: 'Simultaneous Spin-Up (650W)', staggeredSpinup: false, psuRatedW: 650 }),
    rigFromPreset('8bay-truenas-raidz2', { label: 'Undersized PSU (300W)', staggeredSpinup: false, psuRatedW: 300, upfrontCost: 710 }),
    [
      'At boot, 8 mechanical 3.5" drives draw ~20W each on +12V plus ~4W on +5V (~192W drives alone) before CPU and HBA startup surges.',
      'Toggle Staggered Spin-Up on Config B to see how sequential boot cuts drive peak load dramatically when supported by your HBA/BIOS.',
    ],
    ['Enterprise 3.5" HDD datasheets (Seagate Exos / WD Ultrastar startup current)']
  ),
  mkPreset(
    'i3-14100-vs-ryzen-5600g-homelab-power',
    'Intel Core i3-14100 vs AMD Ryzen 5 5600G Homelab Idle Power',
    'i3-14100 vs Ryzen 5600G',
    'Compare desktop idle wattage, QuickSync media efficiency, and 3-year cost between monolithic Intel i3-14100 and AMD Ryzen 5 5600G.',
    'CPU Showdown',
    'eu-de',
    rigFromPreset('ryzen-5600g-homelab', { label: 'Ryzen 5 5600G (Non-ECC)' }),
    rigFromPreset('i3-14100-diy-nas', { label: 'Intel i3-14100' }),
    [
      'Consumer Ryzen 5 5600G (Cezanne APU) does not enable ECC; use Ryzen PRO 5650G or non-APU Vermeer parts if ECC is required.',
      'Although 5600G is monolithic (unlike chiplet Vermeer parts), its typical desktop platform idles ~10–15W higher than tuned Intel desktop builds with deep C8/C10 states.',
    ],
    ['AMD Ryzen Cezanne ECC limitation documentation']
  ),
  mkPreset(
    'unraid-spindown-vs-zfs-always-on',
    'Unraid HDD Spindown (20h/day) vs Always-On ZFS RAIDZ2',
    'Unraid Spindown vs ZFS',
    'Quantify kWh and electricity savings from spinning down 6 idle HDDs 20 hours/day in Unraid versus always-spinning ZFS RAIDZ2.',
    'Storage OS',
    'eu-de',
    rigFromPreset('8bay-truenas-raidz2', { label: 'ZFS Always-On (6 HDD)', hddCount: 6, loadDutyPct: 15, hddSpindownHoursPerDay: 0, raidMode: 'raidz2' }),
    rigFromPreset('8bay-truenas-raidz2', { label: 'Unraid Spindown (20h/d)', hddCount: 6, loadDutyPct: 15, hddSpindownHoursPerDay: 20, raidMode: 'unraid2' }),
    [
      'Both systems run at 15% active duty, leaving 20.4 hours idle per day. Each spun-down HDD drops from ~5.5W to ~0.8W standby, cutting continuous drive draw across 6 disks markedly on high EU electricity rates.',
      'Notice ZFS RAIDZ2 also deducts OpenZFS slop (capped at 128 GiB), whereas Unraid dual parity does not.',
    ],
    ['OpenZFS spa_slop_shift=5 (1/32, clamped 128 MiB .. 128 GiB)']
  ),
  mkPreset(
    'consolidate-8x4tb-to-2x18tb-hdd',
    'Consolidating 8×4TB RAIDZ2 vs 2×18TB ZFS Mirror (Storage + Power)',
    '8×4TB vs 2×18TB Drives',
    'See how replacing eight small 4TB drives with two modern 18TB CMR disks cuts idle watts, spin-up surge, and noise.',
    'Drive Sizing',
    'eu-de',
    rigFromPreset('i3-14100-diy-nas', { label: '8×4TB RAIDZ2 (~21.7 TiB)', hddCount: 8, hddCapacityTb: 4, raidMode: 'raidz2', upfrontCost: 560, psuRatedW: 550 }),
    rigFromPreset('i3-14100-diy-nas', { label: '2×18TB Mirror (~16.2 TiB)', hddCount: 2, hddCapacityTb: 18, raidMode: 'zfs_mirror', upfrontCost: 820, psuRatedW: 550 }),
    [
      'Note the capacity difference flag above: 8×4TB RAIDZ2 gives ~21.7 TiB vs ~16.2 TiB on 2×18TB Mirror — compare the $/TiB metric alongside total 3-year cost.',
      'Dropping from 8 to 2 disks cuts ~30.0W DC idle (~33.4W wall idle; ~37.2W avg blended) and ~144W from cold spin-up peak.',
    ],
    ['r/DataHoarder large-drive consolidation benchmarks']
  ),
  mkPreset(
    'oversized-1000w-bronze-vs-550w-gold-psu',
    'Oversized 1000W 80+ Bronze vs Sized 550W 80+ Gold PSU Idle Loss',
    '1000W vs 550W Idle Loss',
    'Visualize how continuous low-load efficiency curves penalize oversized Bronze PSUs idling under 10% rated capacity.',
    'PSU & Spin-Up',
    'eu-de',
    rigFromPreset('i3-14100-diy-nas', { label: 'Oversized 1000W Bronze', psuRatedW: 1000, psuTier: 'bronze' }),
    rigFromPreset('i3-14100-diy-nas', { label: 'Sized 550W Gold', psuRatedW: 550, psuTier: 'gold' }),
    [
      'At ~46.4W DC idle, an oversized 1000W Bronze PSU sits at just 4.6% load where efficiency plunges below 68%, wasting ~22.3W as heat.',
      'Use the continuous PSU curve inspector in Show Math to verify exact efficiency percentages at both idle and active load.',
    ],
    ['80 PLUS Bronze / Gold / Platinum / Titanium specification curves']
  ),
  mkPreset(
    'three-n100-proxmox-cluster-vs-r730',
    '3× Intel N100 Proxmox HA Cluster vs Single Dell R730 (Diskless)',
    '3× N100 Cluster vs R730',
    'Compare a quiet 3-node Intel N100 Proxmox quorum cluster against one dual-Xeon Dell PowerEdge R730 over 36 months.',
    'Proxmox Lab',
    'eu-de',
    rigFromPreset('dell-r730', { label: '1× Dell R730 (Diskless)', hddCount: 0, upfrontCost: 240 }),
    rigFromPreset('n100-mini-pc', { label: '3× N100 HA Cluster', baseIdleW: 24, baseLoadW: 72, hddCount: 0, nvmeCount: 3, ramSticks: 3, separateDasPower: false, psuRatedW: 195, upfrontCost: 540 }),
    [
      'Three N100 nodes draw roughly one-third to one-quarter of a single dual-Xeon rack server at idle while giving real HA quorum failover.',
      'Tradeoff: each N100 caps out at single-channel SODIMM RAM and limited PCIe expansion.',
    ],
    ['Proxmox 3-node quorum architecture recommendations']
  ),
  mkPreset(
    'nvme-only-vs-4bay-hdd-nas',
    'All-NVMe Silent NAS (4×4TB) vs 4-Bay HDD NAS Power Draw',
    'All-NVMe vs 4× HDD NAS',
    'Compare continuous wall idle, zero spin-up surge, and 3-year cost of an all-flash NVMe server against a 4-bay 3.5-inch HDD build.',
    'Efficiency',
    'us-ca',
    rigFromPreset('n100-mini-pc', { label: '4× HDD N100 + DAS', hddCount: 4, hddCapacityTb: 4, raidMode: 'raidz1', nvmeCount: 1, upfrontCost: 340 }),
    rigFromPreset('n100-mini-pc', { label: '4× NVMe Silent Node', hddCount: 0, nvmeCount: 4, extraPcieW: 0, separateDasPower: false, psuRatedW: 65, upfrontCost: 640 }),
    [
      'Removing 4 mechanical HDDs eliminates ~19.4W DC idle (~23.2W wall idle; ~24.2W avg blended), ~90.0W cold spin-up peak delta (after +3 NVMe), and acoustic vibration.',
      'Note: calculator models spinning HDD array capacity only (NVMe capacity is excluded from $/TiB, and hardware upfront budgets exclude drive purchase prices).',
    ],
    ['NVMe idle (~1.2W) vs 3.5" CMR HDD idle (~5W) typical measurements']
  ),
  mkPreset(
    '12-bay-raidz2-openzfs-slop-cap',
    '12-Bay 18TB RAIDZ2 · OpenZFS 128 GiB Slop Cap & Upsized PSU Check',
    '12-Bay ZFS Slop & 12V',
    'Verify the OpenZFS 128 GiB slop cap (vs naive 3.125% over-deduction) and staggered vs simultaneous 12-drive cold spin-up current.',
    'DataHoarder',
    'us-avg',
    rigFromPreset('8bay-truenas-raidz2', { label: '12×18TB Simultaneous', hddCount: 12, hddCapacityTb: 18, staggeredSpinup: false, psuRatedW: 650 }),
    rigFromPreset('8bay-truenas-raidz2', { label: '12×18TB Staggered', hddCount: 12, hddCapacityTb: 18, staggeredSpinup: true, psuRatedW: 650 }),
    [
      'On 10 data disks × 18 TB (~163.7 TiB), naive 3.125% slop would subtract 5.1 TiB. OpenZFS caps spa_slop_shift=5 at 128 GiB (0.125 TiB).',
      'Simultaneous 12-HDD startup pulls ~288W (~240W on +12V / 20A) in drive motors alone before CPU and HBA surges.',
    ],
    ['OpenZFS spa_slop_shift=5 (MAX 128 GiB / MIN 128 MiB)']
  ),
];

export const HOMELAB_PRESET_MAP = Object.fromEntries(HOMELAB_PRESETS.map((p) => [p.slug, p]));
