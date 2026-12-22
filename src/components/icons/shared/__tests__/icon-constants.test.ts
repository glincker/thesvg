import { describe, it, expect } from 'vitest';
import { getJsDelivrUrl } from '../icon-constants';

const ORIGIN = 'https://cdn.jsdelivr.net/npm/@thesvg/static@latest/dist/svg';

describe('getJsDelivrUrl', () => {
  it('uses the mapped file path when a variants map is given', () => {
    const variants = { default: '/icons/antgroup/color.svg', wordmarkDark: '/icons/glinr/wordmark-dark.svg' };
    expect(getJsDelivrUrl('antgroup', 'default', variants)).toBe(`${ORIGIN}/antgroup/color.svg`);
    expect(getJsDelivrUrl('glinr', 'wordmarkDark', variants)).toBe(`${ORIGIN}/glinr/wordmark-dark.svg`);
  });

  it('routes flag files to the flags package', () => {
    const flags = 'https://cdn.jsdelivr.net/npm/@thesvg/flags@latest/dist/svg';
    expect(getJsDelivrUrl('flag-us', 'default')).toBe(`${flags}/4x3/us.svg`);
    expect(getJsDelivrUrl('flag-gb-eng', 'square')).toBe(`${flags}/1x1/gb-eng.svg`);
    expect(getJsDelivrUrl('flag-ls', 'circle')).toBe(`${flags}/circle/ls.svg`);
  });

  it('falls back to a kebab-case guess without a map', () => {
    expect(getJsDelivrUrl('github', 'default')).toBe(`${ORIGIN}/github/default.svg`);
    expect(getJsDelivrUrl('nextjs', 'wordmarkLight')).toBe(`${ORIGIN}/nextjs/wordmark-light.svg`);
  });
});
