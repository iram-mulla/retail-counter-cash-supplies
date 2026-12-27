import test from 'node:test';
import assert from 'node:assert/strict';

async function loadAdminSession(apiBase?: string) {
  const prev = process.env.NEXT_PUBLIC_API_URL;
  if (apiBase === undefined) delete process.env.NEXT_PUBLIC_API_URL;
  else process.env.NEXT_PUBLIC_API_URL = apiBase;
  const mod = require('../lib/adminSession');
  if (prev === undefined) delete process.env.NEXT_PUBLIC_API_URL;
  else process.env.NEXT_PUBLIC_API_URL = prev;
  return mod as typeof import('../lib/adminSession');
}

function fakeFetch(result: { ok: boolean; body?: unknown; throwError?: boolean }) {
  const calls: Array<{ url: string; init?: any }> = [];
  const impl = (async (url: any, init?: any) => {
    calls.push({ url: String(url), init });
    if (result.throwError) throw new Error('network down');
    return {
      ok: result.ok,
      json: async () => result.body,
    } as Response;
  }) as typeof fetch;
  return { impl, calls };
}

test('admin session stays fail-closed for missing, invalid, or customer sessions', async () => {
  const mod = await loadAdminSession('https://api.example.test/api');
  assert.equal((await mod.resolveAdminRequest(undefined, 'https://api.example.test/api')).allowed, false);
  assert.equal(await mod.verifyAdminSessionToken('', 'https://api.example.test/api'), false);
  assert.equal(await mod.verifyAdminSessionToken('admin.jwt', ''), false);
  assert.equal(await mod.verifyAdminSessionToken('admin.jwt', 'ftp://api.example.test/api'), false);

  const customer = fakeFetch({ ok: true, body: { success: true, user: { role: 'customer' } } });
  assert.equal(await mod.verifyAdminSessionToken('customer.jwt', 'https://api.example.test/api', customer.impl), false);
  assert.equal(customer.calls[0].init.headers.Authorization, 'Bearer customer.jwt');

  const unauthorized = fakeFetch({ ok: false, body: { success: false } });
  assert.equal(await mod.verifyAdminSessionToken('expired.jwt', 'https://api.example.test/api', unauthorized.impl), false);

  const offline = fakeFetch({ ok: false, throwError: true });
  assert.equal(await mod.verifyAdminSessionToken('admin.jwt', 'https://api.example.test/api', offline.impl), false);
});

test('admin session allows an authoritative admin response and sanitizes next paths', async () => {
  const mod = await loadAdminSession('https://api.example.test/api');
  const admin = fakeFetch({ ok: true, body: { success: true, user: { role: 'admin' } } });
  const decision = await mod.resolveAdminRequest('admin.jwt', 'https://api.example.test/api', admin.impl);
  assert.equal(decision.allowed, true);

  assert.equal(mod.sanitizeNextPath('/admin/products?search=till'), '/admin/products?search=till');
  assert.equal(mod.sanitizeNextPath('//evil.example.test'), '/');
  assert.equal(mod.sanitizeNextPath('https://evil.example.test'), '/');
  assert.equal(mod.sanitizeNextPath('/admin\\evil'), '/');
});
