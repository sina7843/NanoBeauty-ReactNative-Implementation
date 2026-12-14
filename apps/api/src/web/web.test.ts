import { afterEach, describe, expect, it } from 'vitest';
import { buildApp } from '../app';
import { openDb } from '../db';
import { createDevIntegrations } from '../integrations';
import { migrate } from '../migrate';

let close: (() => Promise<unknown>) | undefined;
afterEach(async () => {
  await close?.();
  close = undefined;
});

async function setup() {
  const db = await openDb(process.env.TEST_DATABASE_URL);
  await migrate(db);
  const dev = createDevIntegrations();
  const app = buildApp({ config: { NODE_ENV: 'test', LOG_LEVEL: 'silent' }, db, integrations: dev.integrations });
  close = () => app.close();
  return app;
}

describe('web surfaces (WEB-01–04)', () => {
  it('the gift page is a locked-down shell that carries the code only to its own script', async () => {
    const app = await setup();
    const res = await app.inject('/gift/ABCD-EFGH-JK23');
    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toContain('text/html');
    expect(res.headers['content-security-policy']).toContain("script-src 'self'");
    expect(res.headers['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.body).toContain('data-code="ABCD-EFGH-JK23"');
    expect(res.body).toContain('Send me a code');
    expect(res.body).not.toMatch(/<script>(?!<\/script>)/); // no inline script
  });

  it('a malformed gift link is a plain 404 (no reflection)', async () => {
    const app = await setup();
    const res = await app.inject('/gift/%3Cscript%3Ealert(1)%3C%2Fscript%3E');
    expect(res.statusCode).toBe(404);
    expect(res.body).not.toContain('<script>alert');
  });

  it('the account-deletion page (Google Play URL) and its assets are served', async () => {
    const app = await setup();
    const page = await app.inject('/delete');
    expect(page.statusCode).toBe(200);
    expect(page.body).toContain('Delete your account');
    expect(page.body).toContain('Request deletion');
    const js = await app.inject('/web/app.js');
    expect(js.headers['content-type']).toContain('text/javascript');
    expect(() => new Function(js.body)).not.toThrow(); // valid script
    const css = await app.inject('/web/app.css');
    expect(css.body).toContain('--primary:');
  });

  it('NANO-12 (WEB-1…4): valid button font, error and retry paths, and the designed content', async () => {
    const app = await setup();
    const css = (await app.inject('/web/app.css')).body;
    expect(css).not.toMatch(/font:[^;}]*\sinherit/); // a shorthand with `inherit` is dropped by browsers (WEB-1)
    expect(css).toContain('font-family:inherit');
    const gift = (await app.inject('/gift/ABCD-EFGH-JK23')).body;
    expect(gift).toContain('id="trouble"'); // rate limits and outages aren't "not found" (WEB-2)
    expect(gift).toContain('id="otp-resend"'); // a way to get a new code (WEB-3; "Resend code", NG-API-7)
    expect(gift).toContain('Gift card claimed'); // WEB-02 title (WEB-4)
    const del = (await app.inject('/delete')).body;
    expect(del).toContain('What we delete');
    expect(del).toContain('class="destructive"');
    expect(del).not.toContain('Use a different number');
    const js = (await app.inject('/web/app.js')).body;
    expect(js).toContain('.catch(function () { return { ok: false, status: 0'); // a network failure never leaves the page stuck (WEB-3)
  });

  it('NG-API-7: logo, brand fonts, gift face colours and the WEB-01..04 board copy', async () => {
    const app = await setup();
    const gift = await app.inject('/gift/ABCD-EFGH-JK23');
    expect(gift.body).toMatch(/<svg viewBox="100 880 2390 830" role="img" aria-label="Nano Beauty">/); // the logo, not a text wordmark
    expect(gift.body).not.toContain('class="brand"');
    expect(gift.headers['content-security-policy']).toContain("font-src 'self'");
    expect(gift.body).toContain('Your mobile number');
    expect(gift.body).toContain('We’ll text a code to add it to your account');
    expect(gift.body).toContain('id="gift-note" hidden'); // the message card shows only with a message
    expect(gift.body).toMatch(/<button class="tertiary" id="keep"/);
    const css = (await app.inject('/web/app.css')).body;
    expect(css).toContain("@font-face{font-family:'Sora'");
    expect(css).toContain("@font-face{font-family:'Fraunces'");
    expect(css).not.toMatch(/Georgia|-apple-system|Roboto/); // D-QA-02: no system fonts
    const font = await app.inject('/web/fonts/Sora-Regular.ttf');
    expect(font.statusCode).toBe(200);
    expect(font.headers['content-type']).toBe('font/ttf');
    expect((await app.inject('/web/fonts/..%2F..%2Fpackage.json')).statusCode).toBe(404);
    const js = (await app.inject('/web/app.js')).body;
    expect(js).toContain('#65568A'); // birthday face colour from the shared tokens
    expect(js).toContain('That code doesn’t match. Try again or get a new code.');
    expect(js).toContain("'Sent to '");
    const del = (await app.inject('/delete')).body;
    expect(del).toContain('What we delete');
    expect(del).toContain('What we must keep');
    expect(del).toContain('Mobile number on your account');
    expect(del).toContain('Kept by law');
    expect(del).toContain('The clinic confirms this period in its privacy policy.');
    expect(del).toContain('class="badge-sample">Sample');
  });

  it('NG-API-7 / R4-ACC-3: OTPInput cells with a resend countdown, the GiftCard face, and token typography', async () => {
    const app = await setup();
    const gift = (await app.inject('/gift/NB7K2Q94')).body;
    expect(gift).toContain('Verification code');
    expect(gift.match(/class="otp-cell"/g)).toHaveLength(6);
    expect(gift).toContain('id="otp-resend"');
    expect(gift).toContain('>Balance<');
    expect(gift).toContain('id="gift-code"');
    expect(gift).toContain('id="gift-for"');
    expect(gift).toContain('>Sent<');
    for (const gone of ['Send a new code', 'Code from the text', 'Nano Beauty gift card']) expect(gift).not.toContain(gone);
    const del = (await app.inject('/delete')).body;
    expect(del).toContain('Verification code');
    expect(del).not.toContain('Use a different number');
    const js = (await app.inject('/web/app.js')).body;
    expect(() => new Function(js)).not.toThrow(); // the page script still parses
    expect(js).toContain("'Resend code in '");
    expect(js).toContain("'•••• '");
    const css = (await app.inject('/web/app.css')).body;
    expect(css).toContain('url(/web/fonts/Sora-Medium.ttf)');
    expect(css).toContain('url(/web/fonts/Fraunces-Light.ttf)');
    expect(css).toContain("font:500 14px/18px 'Sora', sans-serif"); // label = Sora-Medium
    expect(css).toContain('letter-spacing:-0.26px'); // titleLg
    expect(css).toContain('font-variant-numeric:tabular-nums'); // amount
    const medium = await app.inject('/web/fonts/Sora-Medium.ttf');
    expect(medium.statusCode).toBe(200);
    expect(medium.headers['content-type']).toBe('font/ttf');
  });

  it('R5-WEB-1 / R5-WEB-2: the gift message card leaves with the ready state; "Just keep the code" keeps its own state', async () => {
    const app = await setup();
    const js = (await app.inject('/web/app.js')).body;
    // Opening the code step (WEB-01 state=code, and state=error after it) hides the message card.
    expect(js).toContain("hide('claim-start'); hide('gift-note'); show('claim-confirm');");
    // The note is only ever shown from the lookup (state=ready).
    expect(js.match(/show\('gift-note'\)/g)).toHaveLength(1);
    const gift = (await app.inject('/gift/NB7K2Q94')).body;
    expect(gift).toContain('<section id="kept" hidden><h1>Keep this text</h1>');
  });
});
