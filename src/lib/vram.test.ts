import { expect, it } from 'vitest';
import { models, setup, estimate } from './vram';
it('uses KV heads, both K and V, and binary GiB', () => {
  const s = setup(models[4].slug);
  expect(estimate(s).cache).toBe(1);
  expect(estimate({...s,kv:'1',streams:'4'}).cache).toBe(2);
  expect(estimate({...s,bits:'16'}).weights).toBeCloseTo(16e9 / 2**30);
});
it('rejects malformed share parameters and round trips every preset', () => {
  for (const m of models) {
    const s = setup(m.slug);
    expect(setup('', new URLSearchParams(s).toString())).toEqual(s);
    expect(setup(m.slug,'?gpu=Infinity&ctx=-1&model=constructor&bits=0')).toEqual(s);
  }
});
it('finds the last fitting token and handles a model too large for every listed tier', () => {
  const s = setup(models[1].slug);
  const { max } = estimate(s);
  expect(estimate({...s,ctx:String(max)}).free).toBeGreaterThanOrEqual(0);
  expect(estimate({...s,ctx:String(max+1)}).free).toBeLessThan(0);
  const huge = estimate({...setup(models[7].slug),gpu:'4',bits:'16',streams:'8',ctx:'131072'});
  expect(huge.max).toBe(0);
  expect(huge.tier).toBeUndefined();
});

it('counts all Qwen4 modules and only ten sparse KV layers', () => {
  const r = estimate(setup('qwen4-35b-a3b'));
  expect(r.weights).toBeCloseTo(57e9 * 0.6 / 2**30);
  expect(r.globalLayers).toBe(10);
  expect(r.cache - r.state).toBeCloseTo(0.15625);
});
it('caps local cache but continues growing global cache on Muse', () => {
  const s = setup('muse-glimmer-1.5-30b');
  const r = estimate(s);
  expect(r.windowLayers).toBe(39);
  expect(r.cache).toBeCloseTo((13*8192 + 39*2048) * 1024 / 2**30);
});
it('respects memory limits on hybrid models', () => {
  for (const m of models.slice(8)) {
    const s = setup(m.slug);
    const {max} = estimate(s);
    expect(estimate({...s,ctx:String(max)}).free).toBeGreaterThanOrEqual(0);
    expect(estimate({...s,ctx:String(max+1)}).free).toBeLessThan(0);
  }
});
