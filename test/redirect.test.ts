import assert from 'node:assert/strict';
import { test } from 'node:test';
import redirect from '../src/redirect.ts';

const env = { ASSETS: { fetch: async () => new Response('the game') } };
const open = (url: string) => redirect.fetch(new Request(url), env);

test('the old address forwards to the new one, keeping the path and query', async () => {
  for (const scheme of ['https', 'http']) {
    const r = await open(`${scheme}://golden-katana.kraswerk.cz/index.html?a=1`);
    assert.equal(r.status, 301);
    assert.equal(r.headers.get('location'), 'https://golden-katana.tricoder.cz/index.html?a=1');
  }
});

test('the new address serves the game', async () => {
  const r = await open('https://golden-katana.tricoder.cz/');
  assert.equal(r.status, 200);
  assert.equal(await r.text(), 'the game');
});
