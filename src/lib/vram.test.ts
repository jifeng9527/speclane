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
