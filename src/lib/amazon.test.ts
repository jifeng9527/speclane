import { expect, it } from 'vitest';
import { amazonLink } from './amazon';

it('keeps missing or mismatched product tiers hidden', () => {
  expect(amazonLink(undefined,'16')).toBeNull();
  expect(amazonLink('{','16')).toBeNull();
  expect(amazonLink('{}','16')).toBeNull();
});
it('only accepts full tagged US product URLs', () => {
  const link = 'https://www.amazon.com/dp/B000000000?tag=example-20';
  const parse = (url: string) => amazonLink(JSON.stringify({16:url}),'16');
  expect(parse(link)).toBe(link);
  expect(parse(link.replace('.com','.com.invalid'))).toBeNull();
  expect(parse(link.split('?')[0])).toBeNull();
  expect(parse(link+'&tag=second-20')).toBeNull();
});

import { gpuCatalog, gpuLink, upgradeTier } from './amazon';
it('routes all reviewed cards directly to the SpecLane US store tag', () => {
  expect(new Set(gpuCatalog.map(c => c.asin)).size).toBe(5);
  for (const card of gpuCatalog) {
    expect(gpuLink(card.gb)).toBe('https://www.amazon.com/dp/'+card.asin+'/ref=nosim?tag=speclane-20');
  }
  expect(gpuLink(20)).toBeNull();
});
it('only suggests a fitting listed card when memory is insufficient', () => {
  expect(upgradeTier(8,8)).toBeUndefined();
  expect(upgradeTier(7,8)).toBeUndefined();
  expect(upgradeTier(16.1,16)).toBe(24);
  expect(upgradeTier(49,32)).toBeUndefined();
});
