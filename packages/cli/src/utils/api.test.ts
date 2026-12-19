import { describe, it, afterEach, beforeEach } from 'node:test';
import * as assert from 'node:assert';
import { fetchIconList, fetchSvgContent, ApiError, __resetCachedRegistryForTest } from './api.js';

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
