// Browser script for the two web pages (plain ES2017, no build step, no dependencies). Talks only to /v1 on the same
// origin; never stores the gift code or the phone number.
import { giftFaceDefault, giftFaces } from '@nano/design-tokens';

export const APP_JS = String.raw`(function () {
  // D-QA-05 colour faces, same as the app's GiftCard (WEB-01).
  var FACES = ${JSON.stringify(giftFaces)}, FACE_DEFAULT = ${JSON.stringify(giftFaceDefault)};
  var body = document.body;
  var $ = function (id) { return document.getElementById(id); };
  var show = function (id, on) { var el = $(id); if (el) el.hidden = on === false; };
  var hide = function (id) { show(id, false); };
  // D-QA-11: same rule as src/money.ts (no cents for whole dollars).
  var money = function (cents) { return new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 }).format(cents / 100).replace('CA$', '$'); };
  function api(path, payload) {
    return fetch(path, { method: payload ? 'POST' : 'GET', headers: payload ? { 'content-type': 'application/json' } : {}, body: payload ? JSON.stringify(payload) : undefined })
      .then(function (res) { return res.json().catch(function () { return {}; }).then(function (json) { return { ok: res.ok, status: res.status, json: json }; }); })
      .catch(function () { return { ok: false, status: 0, json: {} }; });
  }
  function errorText(r) {
    var codeId = r.json && r.json.error && r.json.error.code;
    // WEB-01 / WEB-03 error state: the board sentence, not the API's own wording.
    if (codeId === 'code_wrong') return 'That code doesn’t match. Try again or get a new code.';
    if (r.status === 0) return 'We couldn’t reach Nano Beauty. Check your connection and try again.';
    if (r.status === 429) {
      var wait = r.json && r.json.error && r.json.error.retryAfterSeconds;
      return wait ? 'Too many tries. Try again in ' + (wait > 90 ? Math.ceil(wait / 60) + ' minutes.' : wait + ' seconds.') : 'Too many tries. Wait a minute and try again.';
    }
    var m = r.json && r.json.error && r.json.error.message;
    return m || 'Something went wrong. Try again.';
  }
  function busy(form, on) { var b = form.querySelector('button'); if (b) b.disabled = on; }

  if (body.dataset.page === 'gift') {
    var code = body.dataset.code, challenge = null, phoneShown = '';
    api('/v1/gifts/lookup', { code: code }).then(function (r) {
      hide('loading');
      if (!r.ok && r.status !== 404) { $('trouble-text').textContent = errorText(r); return show('trouble'); }
      if (!r.ok || r.json.state === 'notfound') return show('gone');
      if (r.json.state === 'claimed') return show('taken');
      var g = r.json;
      $('gift-title').textContent = g.recipientName ? g.recipientName + ', you have a gift' : 'You have a gift';
      $('gift-face').style.background = (g.design && FACES[g.design]) || FACE_DEFAULT;
      // The message card only when there is a message; "From Leila" under it.
      if (g.message) {
        $('gift-message').textContent = '“' + g.message + '”';
        $('gift-from').textContent = g.fromName ? 'From ' + g.fromName : '';
        show('gift-note');
      }
      $('gift-amount').textContent = g.amountCents != null ? money(g.amountCents) : '';
      $('gift-ref').textContent = g.reference || '';
      body.dataset.ref = g.reference || '';
      body.dataset.amount = g.amountCents != null ? String(g.amountCents) : '';
      show('gift');
    });
    $('retry').addEventListener('click', function () { location.reload(); });
    $('newcode').addEventListener('click', function () { challenge = null; $('otp').value = ''; $('gift-error').textContent = ''; hide('claim-confirm'); show('claim-start'); $('phone').focus(); });
    $('claim-start').addEventListener('submit', function (e) {
      e.preventDefault(); var f = e.target; busy(f, true); $('gift-error').textContent = '';
      api('/v1/gifts/claim/start', { code: code, phone: $('phone').value }).then(function (r) {
        busy(f, false);
        if (!r.ok) return ($('gift-error').textContent = errorText(r));
        if (r.json.state !== 'valid') { hide('gift'); return show(r.json.state === 'claimed' ? 'taken' : 'gone'); }
        challenge = r.json.challenge.challengeId; phoneShown = r.json.challenge.sentTo;
        $('otp-sent').textContent = phoneShown ? 'Sent to ' + phoneShown : '';
        hide('claim-start'); show('claim-confirm'); $('otp').focus();
      });
    });
    $('claim-confirm').addEventListener('submit', function (e) {
      e.preventDefault(); var f = e.target; busy(f, true); $('gift-error').textContent = '';
      api('/v1/gifts/claim/confirm', { code: code, challengeId: challenge, otp: $('otp').value }).then(function (r) {
        busy(f, false);
        if (!r.ok) return ($('gift-error').textContent = errorText(r));
        var amount = body.dataset.amount ? money(Number(body.dataset.amount)) : 'Your gift card';
        $('claimed-ref').textContent = body.dataset.ref || '';
        if (!body.dataset.ref) hide('claimed-ref');
        $('claimed-text').textContent = amount + ' is ready to use at Nano Beauty. Show your code at the desk or sign in to the app with ' + phoneShown + '.';
        hide('gift'); show('claimed');
        api('/v1/settings').then(function (s) {
          if (!s.ok) return;
          var store = s.json.app && s.json.app.storeUrl;
          var safe = function (u) { return typeof u === 'string' && /^https:\/\//.test(u); };
          // Store buttons only once the store links exist (the card stays hidden until then).
          if (store && safe(store.ios)) { $('ios').href = store.ios; show('ios'); show('stores'); }
          if (store && safe(store.android)) { $('android').href = store.android; show('android'); show('stores'); }
          $('address').textContent = s.json.clinic ? s.json.clinic.address : '';
        });
      });
    });
    $('keep').addEventListener('click', function () { hide('gift'); show('kept'); });
  }

  if (body.dataset.page === 'delete') {
    var challengeId = null;
    $('del-start').addEventListener('submit', function (e) {
      e.preventDefault(); var f = e.target; busy(f, true); $('del-error').textContent = '';
      api('/v1/privacy/deletion/start', { phone: $('phone').value }).then(function (r) {
        busy(f, false);
        if (!r.ok) return ($('del-error').textContent = errorText(r));
        challengeId = r.json.challengeId;
        $('del-sent').textContent = r.json.sentTo ? 'Sent to ' + r.json.sentTo : '';
        hide('del-start'); show('del-confirm'); $('otp').focus();
      });
    });
    $('del-newcode').addEventListener('click', function () { $('del-error').textContent = ''; $('otp').value = ''; hide('del-confirm'); show('del-start'); $('phone').focus(); });
    $('del-confirm').addEventListener('submit', function (e) {
      e.preventDefault(); var f = e.target; busy(f, true); $('del-error').textContent = '';
      api('/v1/privacy/deletion/confirm', { challengeId: challengeId, code: $('otp').value }).then(function (r) {
        busy(f, false);
        if (!r.ok) {
          $('del-error').textContent = errorText(r);
          // No account for this number, or a dead code: back to the first step instead of a stuck form.
          if (r.status === 404 || (r.json.error && (r.json.error.code === 'code_expired' || r.json.error.code === 'rate_limited'))) { hide('del-confirm'); show('del-start'); }
          return;
        }
        $('reference').textContent = r.json.reference;
        $('done-text').textContent = 'We’ve received your request and sent a confirmation by text.';
        api('/v1/settings').then(function (s) {
          var days = s.ok ? s.json.settings.deletionGraceDays : null;
          if (!days) return;
          $('within').textContent = 'Within ' + days + ' days';
          $('grace').textContent = 'Changed your mind? Sign in within ' + days + ' days to cancel the request. The clinic confirms this period in its privacy policy.';
        });
        hide('ask'); show('done');
      });
    });
  }
})();`;
