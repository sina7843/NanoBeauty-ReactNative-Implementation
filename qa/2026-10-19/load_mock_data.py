"""Load Nano Beauty mock data into the local Docker stack through the app's own API.

Run:  py -3 load_mock_data.py        (stack must be up: docker compose -f compose.docker.yaml up -d)

Development only. Everything goes through the real API and ledger, so balances reconcile. The only direct
database writes are the three staff role grants (the app has no way to create the first Owner) and giving
the sample gift card a known code (codes are normally only sent by text). Safe to run again: each step
checks first and skips what already exists.

Creates:
  Maria Chen  (604) 555-0123  customer: $40 clinic credit, $95 gift card from Leila, laser package with
                               3 of 6 sessions left, a scheduled $50 gift she sent to Sara, sample Fresha visits.
  Leila Karimi (604) 555-0160  customer who sent Maria the gift card.
  Staff: (778) 555-0111 Owner, (778) 555-0112 Editor, (778) 555-0113 Front desk.
Clinic phone, hours and the Fresha link come from DEV_SAMPLE_CLINIC (already on in compose.docker.yaml).
"""
import datetime as dt
import hashlib
import json
import subprocess
import sys
import time
import urllib.error
import urllib.request
import uuid

API = 'http://localhost:4000'
GIFT_CODE = 'NB95GFTCARD5'  # 12 characters from the app's gift-code alphabet; shown as NB95-GFTC-ARD5

PEOPLE = {
    'maria': ('6045550123', 'Maria', 'Chen'),
    'leila': ('6045550160', 'Leila', 'Karimi'),
    'owner': ('7785550111', 'Olivia', 'Owner (sample)'),
    'editor': ('7785550112', 'Ethan', 'Editor (sample)'),
    'desk': ('7785550113', 'Farah', 'Front desk (sample)'),
}
ROLES = {'owner': 'Owner', 'editor': 'Editor', 'desk': 'Front desk'}


def call(method, path, body=None, token=None, ok=(200, 201, 204)):
    req = urllib.request.Request(API + path, method=method, data=None if body is None else json.dumps(body).encode())
    req.add_header('content-type', 'application/json')
    if token:
        req.add_header('authorization', f'Bearer {token}')
    try:
        with urllib.request.urlopen(req, timeout=30) as res:
            raw = res.read()
            return res.status, (json.loads(raw) if raw else None)
    except urllib.error.HTTPError as e:
        raw = e.read()
        data = json.loads(raw) if raw else None
        if e.code in ok:
            return e.code, data
        raise RuntimeError(f'{method} {path} -> {e.code} {raw[:300]!r}') from None


def key():
    return 'mock-' + uuid.uuid4().hex[:24]


def psql(sql):
    out = subprocess.run(['docker', 'exec', 'nano-beauty-postgres-1', 'psql', '-U', 'nano', '-d', 'nano', '-tAc', sql],
                         capture_output=True, text=True)
    if out.returncode:
        raise RuntimeError(out.stderr.strip())
    return out.stdout.strip()


def sign_in(phone):
    for attempt in range(4):
        try:
            _, start = call('POST', '/v1/auth/otp/start', {'phone': phone})
            break
        except RuntimeError as e:
            if '429' not in str(e) or attempt == 3:
                raise
            print(f'  waiting for the resend timer on {phone}…')
            time.sleep(32)
    _, code = call('GET', f'/v1/dev/otp?phone={phone}')
    _, session = call('POST', '/v1/auth/otp/verify', {'challengeId': start['challengeId'], 'code': code['code']})
    return session['accessToken']


def onboard(token, first, last, decision):
    me = call('GET', '/v1/me', token=token)[1]
    if me.get('next') == 'consents':
        call('POST', '/v1/me/consents', {'terms': True, 'transactional': True, 'marketing': False}, token)
        me = call('GET', '/v1/me', token=token)[1]
    if me.get('next') == 'profile' or me['customer'].get('firstName') != first:
        call('PUT', '/v1/me/profile', {'firstName': first, 'lastName': last, 'email': None}, token)
        me = call('GET', '/v1/me', token=token)[1]
    if me.get('next') == 'match':
        call('POST', '/v1/me/legacy-match', {}, token)
        call('POST', '/v1/me/legacy-match/decision', {'decision': decision}, token)
        me = call('GET', '/v1/me', token=token)[1]
    return me


def pay(token, order_body):
    _, order = call('POST', '/v1/orders', order_body, token)
    _, attempt = call('POST', f"/v1/orders/{order['id']}/attempts", {'method': 'card', 'idempotencyKey': key()}, token)
    call('POST', f"/v1/payments/attempts/{attempt['id']}/confirm", {'paymentToken': 'tok_visa'}, token)
    for _ in range(10):
        _, current = call('GET', f"/v1/orders/{order['id']}", token=token)
        if current['status'] == 'paid':
            return current
        time.sleep(1)
    raise RuntimeError(f"order {order['reference']} did not become paid")


def wallet(token):
    return call('GET', '/v1/wallet', token=token)[1]['instruments']


def main():
    call('GET', '/health/ready')
    tokens, ids = {}, {}
    print('People')
    for who, (phone, first, last) in PEOPLE.items():
        tokens[who] = sign_in(phone)
        me = onboard(tokens[who], first, last, 'looks_right' if who == 'maria' else 'new_client')
        ids[who] = me['customer']['id']
        print(f'  {first} {last} ({phone}) ready, next={me.get("next")}')

    print('Staff roles')
    for who, role in ROLES.items():
        psql(f"INSERT INTO staff_roles (customer_id, role) VALUES ('{ids[who]}', '{role}') ON CONFLICT DO NOTHING")
        print(f'  {PEOPLE[who][1]}: {role}')

    m = tokens['maria']
    held = [i for i in wallet(m) if i.get('role', 'holder') != 'sender']

    print('Clinic credit')
    if not any(i['kind'] == 'credit' and i.get('balanceCents', 0) > 0 for i in held):
        call('POST', '/v1/staff/adjustments', {'customerId': ids['maria'], 'amountCents': 4000, 'label': 'Late cancellation credit',
                                               'reason': 'Sample data: credit from a late cancellation', 'idempotencyKey': key()}, tokens['owner'])
        print('  $40 added')
    else:
        print('  already there')

    print('Laser package')
    pkg = next((i for i in held if i['kind'] == 'package'), None)
    if not pkg:
        pay(m, {'kind': 'package', 'packageId': 'pkg_laser_underarms_6', 'idempotencyKey': key()})
        pkg = next(i for i in wallet(m) if i['kind'] == 'package')
        for n in range(3):
            call('POST', '/v1/staff/redemptions', {'instrumentId': pkg['id'], 'sessions': 1, 'reference': f'NB-1987{7 + n}',
                                                   'idempotencyKey': key()}, tokens['desk'])
        print('  bought, 3 of 6 sessions used at the desk')
    else:
        print('  already there')

    print('Gift card from Leila')
    if not any(i['kind'] == 'gift_card' for i in held):
        order = pay(tokens['leila'], {'kind': 'gift', 'idempotencyKey': key(), 'gift': {
            'design': 'birthday', 'amountCents': 9500, 'recipientName': 'Maria', 'recipientPhone': '6045550123',
            'message': 'Happy birthday, Maria! Treat yourself.', 'sendAt': None}})
        code_hash = hashlib.sha256(GIFT_CODE.encode()).hexdigest()
        for _ in range(10):
            changed = psql(f"UPDATE wallet_instruments SET code_hash = '{code_hash}', code_last4 = '{GIFT_CODE[-4:]}' "
                           f"WHERE order_id = '{order['id']}' AND claimed_at IS NULL AND delivery = 'sent' RETURNING id")
            if changed:
                break
            time.sleep(1)
        else:
            raise RuntimeError('the gift was not delivered')
        call('POST', '/v1/gifts/claim', {'code': GIFT_CODE}, m)
        print(f'  $95 claimed by Maria (code {GIFT_CODE[:4]}-{GIFT_CODE[4:8]}-{GIFT_CODE[8:]})')
    else:
        print('  already there')

    print('Scheduled gift Maria sent to Sara')
    if not any(i.get('role') == 'sender' for i in wallet(m)):
        send_at = (dt.datetime.now(dt.timezone.utc) + dt.timedelta(days=5)).replace(hour=17, minute=0, second=0, microsecond=0)
        pay(m, {'kind': 'gift', 'idempotencyKey': key(), 'gift': {
            'design': 'thanks', 'amountCents': 5000, 'recipientName': 'Sara', 'recipientPhone': '6045550157',
            'message': 'Thank you for everything!', 'sendAt': send_at.isoformat().replace('+00:00', 'Z')}})
        print(f'  $50 to Sara, sends {send_at:%d %b %H:%M} UTC')
    else:
        print('  already there')

    print('\nMaria\'s wallet now:')
    for i in wallet(m):
        print('  ', i['kind'], i.get('role', ''), i.get('label', ''), i.get('balanceCents', ''), i.get('sessions', ''))
    _, visits = call('GET', '/v1/visits', token=m)
    print('Visits:', ', '.join(v['serviceName'] for v in visits.get('upcoming', []) + visits.get('past', [])) if isinstance(visits, dict) else visits)
    print('\nDone. Sign-in codes: http://localhost:4000/v1/dev/otp?phone=<10 digits>')


if __name__ == '__main__':
    try:
        main()
    except RuntimeError as e:
        sys.exit(f'Failed: {e}')
