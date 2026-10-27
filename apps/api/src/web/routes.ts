import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dark, LOGO_PATHS, light, typography } from '@nano/design-tokens';
import type { FastifyInstance, FastifyReply } from 'fastify';
import { z } from 'zod';
import { APP_JS } from './app-js';

// The two allowed web surfaces (handover routes): WEB-01/02 gift claim at /gift/<code> and WEB-03/04 account deletion
// at /delete (Google Play's account-deletion URL). Server-rendered shells + one script that calls the existing public
// API on the same origin. No third-party scripts, fonts or trackers; strict CSP; nothing cached for gift links.

const CSP =
  "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self'; font-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'";
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

// D-QA-02 brand fonts: the owner-supplied TTFs the app ships (apps/mobile/assets/fonts), served from our own origin.
const FONT_FILES = ['Fraunces-Light.ttf', 'Fraunces-Regular.ttf', 'Fraunces-Italic.ttf', 'Sora-Regular.ttf', 'Sora-Medium.ttf', 'Sora-SemiBold.ttf'] as const;
const FONT_DIR = ['../../../mobile/assets/fonts/', '../../mobile/assets/fonts/'] // src/web (tsx, vitest) · dist (bundle)
  .map((rel) => fileURLToPath(new URL(rel, import.meta.url)))
  .find((dir) => existsSync(`${dir}${FONT_FILES[0]}`));
const fonts = new Map<string, Buffer>();
const font = (file: string): Buffer | null => {
  if (!FONT_DIR || !(FONT_FILES as readonly string[]).includes(file)) return null;
  if (!fonts.has(file)) fonts.set(file, readFileSync(`${FONT_DIR}${file}`));
  return fonts.get(file)!;
};

const tokens = (t: typeof light) =>
  `--bg:${t.bg};--surface:${t.surface};--surface-muted:${t.surfaceMuted};--ink:${t.ink};--ink-display:${t.inkDisplay};--muted:${t.inkMuted};--primary:${t.primary};--on-primary:${t.onPrimary};--line:${t.line};--line-strong:${t.lineStrong};--danger:${t.danger};--on-danger:${t.onDanger};--success:${t.success};--success-soft:${t.successSoft};--focus:${t.focus};--on-brand:${t.onBrand}`;
// R4-ACC-3: every text style comes from the typography token (family, weight, size, line height, letter-spacing),
// with a generic family keyword after the brand font.
const FACE = {
  'Fraunces-Light': ['Fraunces', 300, 'normal'],
  'Fraunces-Regular': ['Fraunces', 400, 'normal'],
  'Fraunces-Italic': ['Fraunces', 400, 'italic'],
  'Sora-Regular': ['Sora', 400, 'normal'],
  'Sora-Medium': ['Sora', 500, 'normal'],
  'Sora-SemiBold': ['Sora', 600, 'normal'],
} as const;
const ty = (k: keyof typeof typography) => {
  const s = typography[k];
  const [fam, w, st] = FACE[s.fontFamily];
  // Generic keyword only, no named system font (D-QA-02; asked as Q-R4-1).
  const stack = fam === 'Fraunces' ? `'Fraunces', serif` : `'Sora', sans-serif`;
  return `font:${st === 'italic' ? 'italic ' : ''}${w} ${s.fontSize}px/${s.lineHeight}px ${stack};letter-spacing:${s.letterSpacing}px${'textTransform' in s ? ';text-transform:uppercase' : ''}${'fontVariant' in s ? ';font-variant-numeric:tabular-nums' : ''}`;
};
const face = (family: string, file: string, weight: number, style = 'normal') =>
  `@font-face{font-family:'${family}';src:url(/web/fonts/${file}) format('truetype');font-weight:${weight};font-style:${style};font-display:swap}`;
const CSS = `${face('Fraunces', 'Fraunces-Light.ttf', 300)}${face('Fraunces', 'Fraunces-Regular.ttf', 400)}${face('Fraunces', 'Fraunces-Italic.ttf', 400, 'italic')}${face('Sora', 'Sora-Regular.ttf', 400)}${face('Sora', 'Sora-Medium.ttf', 500)}${face('Sora', 'Sora-SemiBold.ttf', 600)}
:root{${tokens(light)}}@media (prefers-color-scheme:dark){:root{${tokens(dark as unknown as typeof light)}}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);${ty('body')}}
main{max-width:440px;margin:0 auto;padding:24px 20px 32px;display:flex;flex-direction:column;gap:12px}section{display:flex;flex-direction:column;gap:12px}
h1{${ty('titleLg')};color:var(--ink-display);margin:0}.center{text-align:center}p{margin:0}
.headline{${ty('headline')}}.caption{${ty('caption')}}.overline{${ty('overline')}}.muted{color:var(--muted)}.accent{${ty('accentItalic')}}
.logo{display:flex;justify-content:center;padding:8px 0 4px;color:var(--ink-display)}.logo svg{height:34px;width:auto}
.card{background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:14px 16px;display:flex;flex-direction:column;gap:10px}
.rows{background:var(--surface);border:1px solid var(--line);border-radius:16px;overflow:hidden}.row{display:flex;gap:12px;align-items:center;padding:12px 16px}.row+.row{border-top:1px solid var(--line)}
.row .ic{width:36px;height:36px;border-radius:50%;background:var(--surface-muted);display:grid;place-items:center;flex:none}.row b{display:block;font-weight:600}
svg.i{width:20px;height:20px;fill:currentColor;flex:none}
label,.label{display:block;${ty('label')};margin:4px 0 6px}.helper{${ty('caption')};color:var(--muted);margin-top:6px}
input{width:100%;font-family:inherit;font-size:16px;padding:12px 14px;border:1.5px solid var(--line-strong);border-radius:12px;background:var(--surface);color:var(--ink);min-height:48px}
button,a.btn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:52px;margin-top:8px;border:0;border-radius:999px;${ty('labelLg')};background:var(--primary);color:var(--on-primary);cursor:pointer;text-decoration:none}
button.secondary,a.btn.secondary{background:var(--surface);color:var(--primary);border:1.5px solid var(--line-strong);min-height:48px}button.tertiary{background:transparent;color:var(--primary);min-height:44px}
button.destructive{background:var(--danger);color:var(--on-danger)}button:disabled{opacity:.6}
.gift{display:flex;flex-direction:column;gap:10px}
.gc{position:relative;border-radius:20px;padding:20px;aspect-ratio:1.6;display:grid;align-content:space-between;overflow:hidden;color:var(--on-brand);background:#463E55}
.gc::after{content:'';position:absolute;right:-40px;bottom:-60px;width:180px;height:180px;border-radius:999px;border:1px solid currentColor;opacity:.25}
.gc-logo svg{height:30px;width:auto}.gc-code{position:absolute;top:20px;right:20px;letter-spacing:.08em}.gc-lbl{opacity:.85}.amount{${ty('amount')}}
.gift-foot{display:flex;justify-content:space-between;align-items:center;padding:0 4px}.badges{display:flex;gap:6px}
.badge-success{background:var(--success-soft);color:var(--success);border-radius:999px;padding:2px 10px;${ty('caption')};font-weight:600}
.otp-wrap{position:relative}.otp-input{position:absolute;inset:0;opacity:0;font-size:16px}
.otp-cells{display:grid;grid-template-columns:repeat(6,1fr);gap:8px;margin:4px 0}
.otp-cell{height:56px;border:1.5px solid var(--line-strong);border-radius:12px;display:grid;place-items:center;${ty('amount')}}
.otp-cell.is-active{border-color:var(--focus);box-shadow:0 0 0 1px var(--focus)}.otp.is-error .otp-cell{border-color:var(--danger);border-width:2px}
button.textlink{display:inline;width:auto;min-height:44px;margin:0;padding:0;background:transparent;color:var(--primary)}
.status{display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;padding:8px 0}.status .badge{width:56px;height:56px;border-radius:50%;background:var(--success-soft);color:var(--success);display:grid;place-items:center}.status .badge svg{width:28px;height:28px;fill:currentColor}
.ref{display:inline-block;background:var(--surface-muted);border-radius:8px;padding:2px 8px;font-weight:600;font-variant-numeric:tabular-nums;letter-spacing:.04em}
.steps{list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:14px}.steps li{padding-left:28px;position:relative}.steps li::before{content:'';position:absolute;left:2px;top:4px;width:12px;height:12px;border-radius:50%;border:2px solid var(--line-strong)}.steps li.done::before{background:var(--success);border-color:var(--success)}.steps .when{${ty('overline')};color:var(--muted)}
.sample{display:flex;gap:8px;align-items:flex-start}.badge-sample{flex:none;background:var(--surface-muted);color:var(--ink);border-radius:999px;padding:2px 10px;${ty('caption')};font-weight:600}
.error{color:var(--danger);${ty('caption')};margin-top:6px}[hidden]{display:none!important}a{color:var(--primary)}footer{margin-top:16px}
:focus-visible{outline:3px solid var(--primary);outline-offset:2px}`;

// Phosphor "regular" glyphs (the app's icon set), inline so no icon font or image is fetched.
const ICONS = {
  check: 'M173.66 98.34a8 8 0 0 1 0 11.32l-56 56a8 8 0 0 1-11.32 0l-24-24a8 8 0 0 1 11.32-11.32L112 148.69l50.34-50.35a8 8 0 0 1 11.32 0M232 128A104 104 0 1 1 128 24a104.11 104.11 0 0 1 104 104m-16 0a88 88 0 1 0-88 88 88.1 88.1 0 0 0 88-88',
  trash: 'M216 48h-40v-8a24 24 0 0 0-24-24h-48a24 24 0 0 0-24 24v8H40a8 8 0 0 0 0 16h8v144a16 16 0 0 0 16 16h128a16 16 0 0 0 16-16V64h8a8 8 0 0 0 0-16M96 40a8 8 0 0 1 8-8h48a8 8 0 0 1 8 8v8H96Zm96 168H64V64h128Zm-80-104v64a8 8 0 0 1-16 0v-64a8 8 0 0 1 16 0m48 0v64a8 8 0 0 1-16 0v-64a8 8 0 0 1 16 0',
  receipt:
    'M72 104a8 8 0 0 1 8-8h96a8 8 0 0 1 0 16H80a8 8 0 0 1-8-8m8 40h96a8 8 0 0 0 0-16H80a8 8 0 0 0 0 16m152-88v152a8 8 0 0 1-11.58 7.15L192 200.94l-28.42 14.21a8 8 0 0 1-7.16 0L128 200.94l-28.42 14.21a8 8 0 0 1-7.16 0L64 200.94l-28.42 14.21A8 8 0 0 1 24 208V56a16 16 0 0 1 16-16h176a16 16 0 0 1 16 16m-16 0H40v139.06l20.42-10.22a8 8 0 0 1 7.16 0L96 199.06l28.42-14.22a8 8 0 0 1 7.16 0L160 199.06l28.42-14.22a8 8 0 0 1 7.16 0L216 195.06Z',
  apple:
    'M223.3 169.59a8.07 8.07 0 0 0-2.8-3.4C203.53 154.53 200 134.64 200 120c0-17.67 13.47-33.06 21.5-40.67a8 8 0 0 0 0-11.62C208.82 55.74 187.82 48 168 48a72.2 72.2 0 0 0-40 12.13 71.56 71.56 0 0 0-90.71 9.09A74.63 74.63 0 0 0 16 123.4a127.06 127.06 0 0 0 40.14 89.73A39.8 39.8 0 0 0 83.59 224h87.68a39.84 39.84 0 0 0 29.12-12.57 125 125 0 0 0 17.82-24.6c7.02-12.83 6.12-14.83 5.09-17.24m-34.63 30.94a23.76 23.76 0 0 1-17.4 7.47H83.59a23.82 23.82 0 0 1-16.44-6.51A111.14 111.14 0 0 1 32 123a58.5 58.5 0 0 1 16.65-42.53A54.8 54.8 0 0 1 88 64h.78A55.45 55.45 0 0 1 123 76.28a8 8 0 0 0 10 0A55.44 55.44 0 0 1 168 64a70.64 70.64 0 0 1 36 10.35c-13 14.52-20 30.47-20 45.65 0 23.77 7.64 42.73 22.18 55.3a105.8 105.8 0 0 1-17.51 25.23M128.23 30A40 40 0 0 1 167 0h1a8 8 0 0 1 0 16h-1a24 24 0 0 0-23.24 18 8 8 0 1 1-15.5-4Z',
  google: 'M224 128a96 96 0 1 1-21.95-61.09 8 8 0 1 1-12.33 10.18A80 80 0 1 0 207.6 136H128a8 8 0 0 1 0-16h88a8 8 0 0 1 8 8',
} as const;
const icon = (name: keyof typeof ICONS) => `<svg class="i" viewBox="0 0 256 256" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`;

/** The complete "nano BEAUTY" lockup (master artwork paths, height 34), never a text wordmark (NG-API-7). */
const LOGO_SVG = `<svg viewBox="100 880 2390 830" role="img" aria-label="Nano Beauty"><g fill="currentColor">${LOGO_PATHS.map((d) => `<path d="${d}"/>`).join('')}</g></svg>`;
const LOGO = `<div class="logo">${LOGO_SVG}</div>`;

/** AsyncStatus success (WEB-02, WEB-04): check badge, title, reference chip, body. */
const statusBlock = (title: string, textId: string, refId: string) =>
  `<div class="status" role="status"><span class="badge"><svg viewBox="0 0 256 256" aria-hidden="true"><path d="${ICONS.check}"/></svg></span><h1>${title}</h1><p><span class="ref" id="${refId}"></span></p><p class="muted" id="${textId}"></p></div>`;

function page(reply: FastifyReply, title: string, body: string, data: Record<string, string> = {}) {
  const attrs = Object.entries(data)
    .map(([k, v]) => ` data-${k}="${esc(v)}"`)
    .join('');
  return reply
    .header('content-type', 'text/html; charset=utf-8')
    .header('content-security-policy', CSP)
    .header('cache-control', 'no-store')
    .send(
      `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">` +
        `<title>${esc(title)} · Nano Beauty</title><link rel="stylesheet" href="/web/app.css"></head><body${attrs}><main>${LOGO}${body}</main>` +
        `<script src="/web/app.js"></script></body></html>`,
    );
}

export function registerWebRoutes(app: FastifyInstance) {
  app.get('/web/app.css', async (_request, reply) => reply.header('content-type', 'text/css; charset=utf-8').header('cache-control', 'public, max-age=3600').send(CSS));
  app.get('/web/app.js', async (_request, reply) => reply.header('content-type', 'text/javascript; charset=utf-8').header('cache-control', 'public, max-age=3600').send(APP_JS));
  app.get('/web/fonts/:file', async (request, reply) => {
    const data = font(String((request.params as { file?: string }).file ?? ''));
    if (!data) return reply.status(404).send();
    return reply.header('content-type', 'font/ttf').header('cache-control', 'public, max-age=86400').send(data);
  });

  // WEB-01 / WEB-02. The code is only ever sent to our own API; the page shows nothing until the API answers.
  app.get('/gift/:code', async (request, reply) => {
    const parsed = z.object({ code: z.string().regex(/^[A-Za-z0-9-]{6,40}$/) }).safeParse(request.params);
    if (!parsed.success) return reply.status(404).header('content-type', 'text/html; charset=utf-8').header('cache-control', 'no-store').send(notFoundHtml);
    return page(
      reply,
      'Your gift',
      `<div id="loading" class="muted center" aria-live="polite">Opening your gift…</div>
<section id="gone" hidden><h1>We couldn’t find this gift card</h1><p class="muted">Check the link in your text, or contact the clinic.</p></section>
<section id="taken" hidden><h1>This gift card is already in a Wallet</h1><p class="muted">If that wasn’t you, contact the clinic.</p></section>
<section id="trouble" hidden><h1>We couldn’t open your gift just now</h1><p class="muted" id="trouble-text"></p><button type="button" id="retry">Try again</button></section>
<section id="gift" hidden><h1 class="center" id="gift-title"></h1><article class="gift" aria-label="Gift card"><div class="gc" id="gift-face"><div class="gc-logo">${LOGO_SVG}</div><span class="gc-code caption" id="gift-code"></span><div><p class="overline gc-lbl">Balance</p><p class="amount" id="gift-amount"></p></div></div><div class="gift-foot"><span class="caption muted" id="gift-for"></span><span class="badges"><span class="badge-sample" id="gift-sample" hidden>Sample</span><span class="badge-success">Sent</span></span></div></article>
<div class="card" id="gift-note" hidden><p class="accent" id="gift-message"></p><p class="caption muted" id="gift-from"></p></div>
<form id="claim-start"><label for="phone">Your mobile number</label><input id="phone" name="phone" type="tel" autocomplete="tel" inputmode="tel" required aria-describedby="phone-help"><p class="helper" id="phone-help">We’ll text a code to add it to your account</p><button type="submit">Send me a code</button></form>
<form id="claim-confirm" hidden><div class="otp" role="group" aria-labelledby="otp-label"><p class="label" id="otp-label">Verification code</p><p class="caption muted" id="otp-sent"></p><div class="otp-wrap"><input id="otp" name="otp" class="otp-input" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required aria-labelledby="otp-label"><div class="otp-cells" aria-hidden="true"><span class="otp-cell"></span><span class="otp-cell"></span><span class="otp-cell"></span><span class="otp-cell"></span><span class="otp-cell"></span><span class="otp-cell"></span></div></div><p class="error" id="otp-error" role="alert"></p><p class="caption muted" id="otp-resend"></p></div><button type="submit">Claim gift card</button></form>
<button class="tertiary" id="keep" type="button">Just keep the code</button><p class="error" id="gift-error" role="alert"></p></section>
<section id="claimed" hidden>${statusBlock('Gift card claimed', 'claimed-text', 'claimed-ref')}
<div class="card" id="stores" hidden><p class="headline">Book and track it in the app</p><a class="btn secondary" id="ios" href="#" hidden>${icon('apple')}Get the app for iPhone</a><a class="btn secondary" id="android" href="#" hidden>${icon('google')}Get the app for Android</a></div>
<p class="caption muted center" id="address"></p></section>
<section id="kept" hidden><h1>Keep this text</h1><p class="muted">Show the code at the desk when you visit, or claim it in the app later.</p></section>`,
      { page: 'gift', code: parsed.data.code },
    );
  });

  // WEB-03 / WEB-04: Google Play's "delete your account" URL. A code to the number proves it's theirs.
  app.get('/delete', async (_request, reply) =>
    page(
      reply,
      'Delete your account',
      `<section id="ask"><h1>Delete your account</h1><p class="muted">Use this page if you can’t open the app. We’ll confirm it’s you with a code by text.</p>
<div class="rows"><div class="row"><span class="ic">${icon('trash')}</span><span><b>What we delete</b><span class="caption muted">Your profile, sign-in, saved details and messages</span></span></div><div class="row"><span class="ic">${icon('receipt')}</span><span><b>What we must keep</b><span class="caption muted">Receipts and treatment records, as the law requires</span></span></div></div>
<form id="del-start"><label for="phone">Mobile number on your account</label><input id="phone" name="phone" type="tel" autocomplete="tel" inputmode="tel" required><button type="submit">Send me a code</button></form>
<form id="del-confirm" hidden><div class="otp" role="group" aria-labelledby="otp-label"><p class="label" id="otp-label">Verification code</p><p class="caption muted" id="otp-sent"></p><div class="otp-wrap"><input id="otp" name="otp" class="otp-input" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required aria-labelledby="otp-label"><div class="otp-cells" aria-hidden="true"><span class="otp-cell"></span><span class="otp-cell"></span><span class="otp-cell"></span><span class="otp-cell"></span><span class="otp-cell"></span><span class="otp-cell"></span></div></div><p class="error" id="otp-error" role="alert"></p><p class="caption muted" id="otp-resend"></p></div><button class="destructive" type="submit">Request deletion</button></form>
<p class="error" id="del-error" role="alert"></p></section>
<section id="done" hidden>${statusBlock('Deletion requested', 'done-text', 'reference')}
<ol class="steps" aria-label="What happens next"><li class="done"><span class="when">Today</span><br><b>Request received</b></li><li><span class="when" id="within">Within 30 days</span><br><b>Account and personal details deleted</b><br><span class="caption muted">You’ll get a text when it’s done</span></li><li><span class="when">Kept by law</span><br><b>Receipts and treatment records</b><br><span class="caption muted">Stored securely, not used for marketing</span></li></ol>
<div class="sample"><span class="badge-sample">Sample</span><p class="caption muted" id="grace">Changed your mind? Sign in within 30 days to cancel the request. The clinic confirms this period in its privacy policy.</p></div></section>`,
      { page: 'delete' },
    ),
  );
}

const notFoundHtml = '<!doctype html><html lang="en"><meta charset="utf-8"><title>Not found</title><p>This link isn’t valid.</p></html>';
