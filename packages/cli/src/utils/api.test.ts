import { describe, it, afterEach, beforeEach } from 'node:test';
import * as assert from 'node:assert';
import { fetchIcon, fetchIconList, fetchSvgContent, ApiError, __resetCachedRegistryForTest } from './api.js';

describe('fetchRegistry', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    // We need to reset the cache to force a fetch
    if (typeof __resetCachedRegistryForTest === 'function') {
      __resetCachedRegistryForTest();
    }
  });

  afterEach(() => {
    global.fetch = originalFetch;
    if (typeof __resetCachedRegistryForTest === 'function') {
      __resetCachedRegistryForTest();
    }
  });

  it('throws ApiError when fetch response is not ok', async () => {
    global.fetch = async () => {
      return {
        ok: false,
        status: 500,
        json: async () => ({}),
      } as Response;
    };

    // fetchRegistry is not exported directly, but fetchIconList calls it
    await assert.rejects(
      async () => {
        await fetchIconList();
      },
      (err: Error) => {
        assert.ok(err instanceof ApiError);
        assert.strictEqual(err.message, 'Failed to fetch registry: HTTP 500');
        assert.strictEqual((err as ApiError).statusCode, 500);
        return true;
      }
    );
  });

  it('preserves __proto__ as an own variant for both mapped and fallback paths', async () => {
    const icon = {
      slug: 'github', title: 'GitHub', aliases: [], categories: [],
      hex: '181717', license: 'MIT', variants: ['default', '__proto__'],
    };
    const mapped = { default: '/custom/default.svg', ['__proto__']: '/custom/proto.svg' };
    global.fetch = async (input) => String(input).endsWith('/api/icons-full.json')
      ? Response.json([{ slug: icon.slug, variants: mapped }])
      : Response.json({ total: 1, icons: [icon] });

    const { variants } = await fetchIcon(icon.slug);
    const { icons } = await fetchIconList();
    for (const record of [variants, icons[0].variants]) {
      assert.ok(Object.hasOwn(record, '__proto__'));
      assert.strictEqual(Object.getPrototypeOf(record), Object.prototype);
    }
    assert.deepStrictEqual(variants, mapped);
    assert.deepStrictEqual(icons[0].variants, {
      default: '/icons/github/default.svg',
      ['__proto__']: '/icons/github/__proto__.svg',
    });
  });

  it('ignores prototype keys when resolving mapped variant paths', async () => {
    const requestedUrls: string[] = [];
    global.fetch = (async (input: string | URL | Request) => {
      const url = String(input);
      requestedUrls.push(url);
      if (url.endsWith('/api/icons-full.json')) {
        return new Response(
          JSON.stringify([{ slug: 'github', variants: { default: '/icons/github/default.svg' } }]),
          { status: 200 }
        );
      }
      return new Response('', { status: 404 });
    }) as typeof fetch;

    await assert.rejects(
      fetchSvgContent('github', 'toString'),
      (err: unknown) => err instanceof ApiError && err.statusCode === 404
    );
    assert.strictEqual(
      requestedUrls.at(-1),
      'https://thesvg.org/icons/github/to-string.svg'
    );
  });
});
