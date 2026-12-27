import test from 'node:test';
import assert from 'node:assert/strict';

async function loadAnalytics(envGaId?: string) {
  const prev = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  if (envGaId === undefined) delete process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  else process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = envGaId;
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const mod = require('../lib/analytics');
  if (prev === undefined) delete process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  else process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = prev;
  return mod as typeof import('../lib/analytics');
}

test('GA4 is disabled when measurement ID is missing or invalid', async () => {
  delete process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  const mod = await loadAnalytics(undefined);
  const calls: any[] = [];
  (globalThis as any).window = { gtag: (...args: any[]) => calls.push(args) };
  assert.equal(mod.isAnalyticsEnabled(), false);
  mod.trackEvent('sign_up', { method: 'password' });
  mod.trackPageView('/register');
  assert.deepEqual(calls, []);
  delete (globalThis as any).window;

  process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = 'not-a-ga4-id';
  const invalidMod = await loadAnalytics('not-a-ga4-id');
  assert.equal(invalidMod.isAnalyticsEnabled(), false);
  invalidMod.trackPageView('/products');
  assert.deepEqual(calls, []);
  delete process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
});

test('GA4 does not send when gtag is unavailable or window missing', async () => {
  process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = 'G-TEST123456';
  const mod = await loadAnalytics('G-TEST123456');
  delete (globalThis as any).window;
  assert.doesNotThrow(() => mod.trackEvent('sign_up', { method: 'password' }));
  (globalThis as any).window = {};
  assert.doesNotThrow(() => mod.trackPageView('/'));
  delete (globalThis as any).window;
  delete process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
});

test('successful actions trigger safe events and strip PII-like values', async () => {
  process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = 'G-TEST123456';
  const mod = await loadAnalytics('G-TEST123456');
  const calls: any[] = [];
  (globalThis as any).window = {
    location: { origin: 'https://shop.example.test' },
    gtag: (...args: any[]) => calls.push(args),
  };

  mod.trackPageView('/products?cat=1');
  mod.trackEvent('sign_up', { method: 'password', page: '/register', email: 'person@example.test', phone: '9876543210', customer_name: 'Jane' } as any);
  mod.trackEvent('generate_lead', { form: 'enquiry', page: '/enquiry', has_product: true, name: 'John Doe 9999999999' });
  mod.trackEvent('feedback_submit', { page: '/enquiry', message: 'hello@example.test' } as any);

  assert.equal(calls.length, 4);
  assert.deepEqual(calls[0], [
    'config',
    'G-TEST123456',
    {
      page_path: '/products',
      page_location: 'https://shop.example.test/products',
      anonymize_ip: true,
    },
  ]);
  assert.deepEqual(calls[1], ['event', 'sign_up', { method: 'password', page: '/register' }]);
  assert.deepEqual(calls[2], ['event', 'generate_lead', { form: 'enquiry', page: '/enquiry', has_product: true }]);
  assert.deepEqual(calls[3], ['event', 'feedback_submit', { page: '/enquiry' }]);

  delete (globalThis as any).window;
  delete process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
});

test('analytics never transmits tokens, emails, phone numbers, or auth callback URLs', async () => {
  process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = 'G-TEST123456';
  const mod = await loadAnalytics('G-TEST123456');
  const calls: any[] = [];
  (globalThis as any).window = {
    location: { origin: 'https://shop.example.test' },
    gtag: (...args: any[]) => calls.push(args),
  };

  mod.trackPageView('/verify-email?token=one-time-secret&email=person@example.test');
  mod.trackPageView('/reset-password?token=one-time-secret#token=hash-secret');
  mod.trackPageView('/admin/enquiries?status=pending&id=123');
  assert.equal(calls.length, 0, 'private and auth callback pages are not tracked');

  mod.trackPageView('/products?token=abc&email=person@example.test&phone=9876543210#frag');
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0], [
    'config',
    'G-TEST123456',
    {
      page_path: '/products',
      page_location: 'https://shop.example.test/products',
      anonymize_ip: true,
    },
  ]);

  const payload = JSON.stringify(calls);
  mod.trackEvent('generate_lead', {
    form: 'enquiry',
    has_product: true,
    page: '/enquiry?token=abc',
    email: 'person@example.test',
    phone: '9876543210',
    phone_number: 9876543210,
    callback_url: 'retailcashsupplies:///auth/reset-password?token=one-time-secret',
    return_url: 'https://shop.example.test/verify-email?token=one-time-secret',
    customer_name: 'Jane Doe',
  } as any);

  assert.equal(calls.length, 2);
  assert.deepEqual(calls[1], ['event', 'generate_lead', { form: 'enquiry', has_product: true }]);
  assert.equal(/one-time-secret|person@example\.test|9876543210|retailcashsupplies/i.test(payload + JSON.stringify(calls[1])), false);

  delete (globalThis as any).window;
  delete process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
});
