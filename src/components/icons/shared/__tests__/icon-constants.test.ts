import { describe, it, expect } from 'vitest';
import { getJsDelivrUrl } from '../icon-constants';

const ORIGIN = 'https://cdn.jsdelivr.net/gh/glincker/thesvg@main/public';

describe('getJsDelivrUrl', () => {
  it('uses the mapped file path when a variants map is given', () => {
    const variants = { default: '/icons/antgroup/color.svg', wordmarkDark: '/icons/glinr/wordmark-dark.svg' };
    expect(getJsDelivrUrl('antgroup', 'default', variants)).toBe(`${ORIGIN}/icons/antgroup/color.svg`);
    expect(getJsDelivrUrl('glinr', 'wordmarkDark', variants)).toBe(`${ORIGIN}/icons/glinr/wordmark-dark.svg`);
  });

  it('falls back to a kebab-case guess without a map', () => {
    expect(getJsDelivrUrl('github', 'default')).toBe(`${ORIGIN}/icons/github/default.svg`);
    expect(getJsDelivrUrl('nextjs', 'wordmarkLight')).toBe(`${ORIGIN}/icons/nextjs/wordmark-light.svg`);
  });
});
