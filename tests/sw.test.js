import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

// Carica sw.js in un ambiente finto e restituisce il gestore fetch.
function loadSw({ cached = {}, network = () => new Response('net') } = {}) {
  const handlers = {};
  const puts = [];
  const cache = {
    match: async (req) => cached[typeof req === 'string' ? req : req.url] ?? undefined,
    put: async (req) => { puts.push(req.url); },
    addAll: async () => {},
  };
  const self = { addEventListener: (t, fn) => { handlers[t] = fn; }, location: { origin: 'https://x.test' }, skipWaiting: () => {}, clients: { claim: () => {} } };
  const ctx = vm.createContext({ self, caches: { open: async () => cache, keys: async () => [] }, fetch: async (r) => network(r), location: self.location, URL, Response });
  vm.runInContext(readFileSync(new URL('../sw.js', import.meta.url), 'utf8'), ctx);
  const fire = async (url) => {
    let p;
    await handlers.fetch({ request: { url, method: 'GET' }, respondWith: (x) => { p = x; }, waitUntil: () => {} });
    return p;
  };
  return { fire, puts, ctx };
}

test('file in cache: servito dalla cache, senza scaricare né riscrivere', async () => {
  let netCalls = 0;
  const sw = loadSw({ cached: { 'https://x.test/js/app.js': new Response('cached') }, network: () => { netCalls++; return new Response('net'); } });
  const res = await sw.fire('https://x.test/js/app.js');
  assert.equal(await res.text(), 'cached');
  assert.equal(netCalls, 0);
  assert.deepEqual(sw.puts, []);
});

test('file fuori cache: dalla rete, senza mescolarlo nella cache versionata', async () => {
  const sw = loadSw();
  const res = await sw.fire('https://x.test/altro.txt');
  assert.equal(await res.text(), 'net');
  assert.deepEqual(sw.puts, []);
});

test('la versione della cache è cambiata per questo rilascio', () => {
  const src = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(src, /const VERSION = 'tipo-v2'/);
});
