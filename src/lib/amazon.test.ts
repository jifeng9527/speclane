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
