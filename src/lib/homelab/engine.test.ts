import { describe, expect, it } from 'vitest';
import { calculatePsuEfficiency, compareHomelabRigs, evaluateHomelabRig } from './engine';
import { HOMELAB_PRESETS } from './presets';
import { ELECTRICITY_MAP, RIG_MAP } from './data';

describe('Homelab Power, Spin-Up, OpenZFS Slop & TCO Engine', () => {
  it('models continuous 80 PLUS PSU curves with no step discontinuities and Titanium 10%=90%', () => {
    expect(calculatePsuEfficiency(10, 'titanium')).toBeCloseTo(0.9, 3);
    expect(calculatePsuEfficiency(50, 'titanium')).toBeCloseTo(0.94, 3);
    expect(calculatePsuEfficiency(20, 'gold')).toBeCloseTo(0.87, 3);
    for (const tier of ['pico', 'bronze', 'gold', 'platinum', 'titanium'] as const) {
      for (let pct = 1; pct <= 100; pct++) {
        const diff = Math.abs(
          calculatePsuEfficiency(pct, tier) - calculatePsuEfficiency(pct - 1, tier)
        );
        expect(diff).toBeLessThanOrEqual(0.016);
      }
    }
  });

  it('caps OpenZFS spa_slop_shift=5 reserve at 128 GiB on large 12×18TB RAIDZ2 pools', () => {
    const p = RIG_MAP['8bay-truenas-raidz2'];
    const res = evaluateHomelabRig(
      {
        label: '12×18TB Z2',
        upfrontCost: p.upfrontCostUsd,
        baseIdleW: p.baseIdleW,
        baseLoadW: p.baseLoadW,
        hddCount: 12,
        hddCapacityTb: 18,
        hddIdleW: 5.5,
        hddActiveW: 9.5,
        nvmeCount: 2,
        ramSticks: 2,
        extraPcieW: 12,
        psuRatedW: 650,
        psuTier: 'gold',
        raidMode: 'raidz2',
        loadDutyPct: 15,
        upsId: 'ups-1500va',
      },
      0.16,
      '$'
    );
    expect(res.zfsSlopGiB).toBeCloseTo(128, 1);
    expect(res.usableCapacityTiB).toBeCloseTo(163.58, 0);
  });

  it('does NOT deduct ZFS slop on non-ZFS RAID 5 / Synology SHR arrays', () => {
    const p = RIG_MAP['synology-ds923'];
    const res = evaluateHomelabRig(
      {
        label: 'DS923+',
        upfrontCost: p.upfrontCostUsd,
        baseIdleW: p.baseIdleW,
        baseLoadW: p.baseLoadW,
        hddCount: p.hddCount,
        hddCapacityTb: p.hddCapacityTb,
        hddIdleW: p.hddIdleW,
        hddActiveW: p.hddActiveW,
        nvmeCount: p.nvmeCount,
        ramSticks: p.ramSticks,
        extraPcieW: p.extraPcieW,
        staggeredSpinup: p.staggeredSpinup,
        psuRatedW: p.psuRatedW,
        psuTier: p.psuTier,
        raidMode: p.raidMode,
        loadDutyPct: p.loadDutyPct,
        upsId: p.upsId,
      },
      0.16,
      '$'
    );
    expect(res.zfsSlopGiB).toBe(0);
    // 84W × 1.2 = 100.8W, rounded up to 50W steps.
    expect(res.dcLoadW).toBe(84);
    expect(res.recommendedPsuW).toBe(150);
    expect(res.psuAdequate).toBe(false);
  });

  it('passes PSU adequacy cleanly for default Intel N100 + separate DAS brick', () => {
    const p = RIG_MAP['n100-mini-pc'];
    const res = evaluateHomelabRig(
      {
        label: p.name,
        upfrontCost: p.upfrontCostUsd,
        baseIdleW: p.baseIdleW,
        baseLoadW: p.baseLoadW,
        hddCount: p.hddCount,
        hddCapacityTb: p.hddCapacityTb,
        hddIdleW: p.hddIdleW,
        hddActiveW: p.hddActiveW,
        nvmeCount: p.nvmeCount,
        ramSticks: p.ramSticks,
        extraPcieW: p.extraPcieW,
        separateDasPower: p.separateDasPower,
        psuRatedW: p.psuRatedW,
        psuTier: p.psuTier,
        raidMode: p.raidMode,
        loadDutyPct: p.loadDutyPct,
        upsId: p.upsId,
      },
      0.38,
      '€'
    );
    expect(res.psuAdequate).toBe(true);
    expect(res.externalDasBrickRecW).toBeGreaterThanOrEqual(110);
  });

  it('models HDD spindown savings, C-state block (+12W), and staggered spin-up reduction', () => {
    const base = {
      label: 'Test',
      upfrontCost: 400,
      baseIdleW: 20,
      baseLoadW: 60,
      hddCount: 6,
      hddCapacityTb: 16,
      hddIdleW: 5,
      hddActiveW: 9,
      nvmeCount: 1,
      ramSticks: 2,
      extraPcieW: 4,
      psuRatedW: 550,
      psuTier: 'gold' as const,
      raidMode: 'raidz2' as const,
      loadDutyPct: 10,
      upsId: 'ups-850va',
    };
    const alwaysOn = evaluateHomelabRig(base, 0.2, '$');
    const spunDown = evaluateHomelabRig({ ...base, hddSpindownHoursPerDay: 20 }, 0.2, '$');
    const cBlocked = evaluateHomelabRig({ ...base, cStateBlocked: true }, 0.2, '$');
    const staggered = evaluateHomelabRig({ ...base, staggeredSpinup: true }, 0.2, '$');
    expect(spunDown.dcIdleW).toBeLessThan(alwaysOn.dcIdleW - 15);
    expect(cBlocked.dcIdleW).toBeCloseTo(alwaysOn.dcIdleW + 12, 1);
    expect(staggered.spinupPeakW).toBeLessThan(alwaysOn.spinupPeakW - 80);
  });

  it('clamps negative inputs safely without negative wattage or costs', () => {
    const res = evaluateHomelabRig(
      {
        label: 'Negative',
        upfrontCost: -500,
        baseIdleW: -20,
        baseLoadW: -10,
        hddCount: -5,
        hddCapacityTb: -16,
        hddIdleW: -5,
        hddActiveW: -9,
        nvmeCount: -2,
        ramSticks: -4,
        extraPcieW: -10,
        psuRatedW: 10,
        psuTier: 'gold',
        raidMode: 'raidz1',
        loadDutyPct: -50,
        upsId: 'ups-600va',
      },
      -0.5,
      '$'
    );
    expect(res.dcIdleW).toBeGreaterThanOrEqual(0);
    expect(res.threeYearTco).toBeGreaterThanOrEqual(0);
    expect(res.monthlyCost).toBeGreaterThanOrEqual(0);
  });

  it('evaluates all 12 Homelab presets consistently with exact break-even math', () => {
    expect(HOMELAB_PRESETS.length).toBe(12);
    for (const p of HOMELAB_PRESETS) {
      const e = ELECTRICITY_MAP[p.electricityPresetId];
      const cmp = compareHomelabRigs(p.rigA, p.rigB, e.rate, e.currency, e.co2KgPerKwh);
      expect(cmp.series.length).toBe(37);
      expect(Number.isFinite(cmp.rigA.threeYearTco)).toBe(true);
      expect(Number.isFinite(cmp.rigB.threeYearTco)).toBe(true);
      // psuAdequate must strictly match recommendedPsuW
      expect(cmp.rigA.psuAdequate).toBe(p.rigA.psuRatedW >= cmp.rigA.recommendedPsuW);
      expect(cmp.rigB.psuAdequate).toBe(p.rigB.psuRatedW >= cmp.rigB.recommendedPsuW);
    }
  });
});

describe('Power sizing and daily HDD schedule', () => {
  const base = {
    ...HOMELAB_PRESETS[0].rigA, baseIdleW: 20, baseLoadW: 100, ramSticks: 16,
    nvmeCount: 0, extraPcieW: 0, hddCount: 0, cStateBlocked: false,
    separateDasPower: false, psuRatedW: 150, loadDutyPct: 50, hddIdleW: 6, hddActiveW: 9,
  };
  it('rejects a 150W supply when sustained demand exceeds the boot peak', () => {
    const r = evaluateHomelabRig(base, 0.2, '$');
    expect(r.psuSpinupLoadW).toBe(125);
    expect(r.dcLoadW).toBe(164);
    expect(r.recommendedPsuW).toBe(200);
    expect(r.psuAdequate).toBe(false);
  });
  it('sizes the external brick independently for sustained demand', () => {
    const r = evaluateHomelabRig({ ...base, separateDasPower: true, staggeredSpinup: true,
      hddCount: 8, hddActiveW: 12 }, 0.2, '$');
    expect(r.externalDasBrickRecW).toBe(120);
    expect(r.recommendedPsuW).toBe(200);
  });
  const run = (hours: number, duty = 50) => evaluateHomelabRig({
    ...base, hddCount: 4, hddSpindownHoursPerDay: hours, loadDutyPct: duty,
  }, 0.2, '$');
  it('counts all 12 idle hours as standby and caps excess hours', () => {
    expect(run(12).dcIdleW).toBe(63.2);
    expect(run(24).avgWallW).toBe(run(12).avgWallW);
    expect(run(24, 100).avgWallW).toBe(run(0, 100).wallLoadW);
    expect(run(24, 0).dcIdleW).toBe(63.2);
  });
  it('weights converted energy by hours even across PSU curve segments', () => {
    expect(run(6).yearlyKwh).toBeCloseTo((run(0).yearlyKwh + run(12).yearlyKwh) / 2, 0);
  });
});

it('keeps preset sleep schedules within available idle hours', () => {
  for (const { rigA, rigB, slug } of HOMELAB_PRESETS) {
    for (const rig of [rigA, rigB]) {
      expect(rig.hddSpindownHoursPerDay ?? 0, slug).toBeLessThanOrEqual(24 * (1 - rig.loadDutyPct / 100));
    }
  }
});
