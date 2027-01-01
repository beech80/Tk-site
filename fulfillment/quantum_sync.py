#!/usr/bin/env python3
"""Shopify -> Quantum Production connector for TESTAMENTS hardcovers.

Runs on a schedule (see .github/workflows/quantum.yml). Each run:
  1. Finds paid, unfulfilled Shopify orders containing a print SKU that haven't been sent yet,
     places them with Quantum, and tags the Shopify order `quantum-sent` + `qp:<quantum order id>`.
  2. Checks every sent-but-unshipped order with Quantum. Once Quantum has shipped it, marks the
     print items fulfilled in Shopify with the tracking number (Shopify emails the customer).

Secrets (GitHub repo settings -> Secrets and variables -> Actions):
  SHOPIFY_CLIENT_ID, SHOPIFY_CLIENT_SECRET  - from the Dev Dashboard app installed on the store
  QUANTUM_KEY                               - qp_test_... (sandbox) or qp_live_...
Standard library only.
"""
import json, os, sys, time, urllib.request, urllib.error, urllib.parse

STORE = os.environ.get('SHOPIFY_STORE', 'njhh4f-b2.myshopify.com')
API_VERSION = '2025-10'
QUANTUM = 'https://api.quantum-production.com/v1'
ADVANCE = os.environ.get('SANDBOX_ADVANCE', '').lower() in ('1', 'true', 'yes')
DRY = os.environ.get('DRY_RUN', '').lower() in ('1', 'true', 'yes')
LOW_BALANCE_CENTS = 4000   # about two books

# Shopify SKU -> the Quantum product (its SKU code in the Quantum dashboard) and the print files.
PRINT = {
    'TESTAMENTS-CH1-HC': {
        'quantum_sku': 'TESTAMENTS-HC-8X11-MATTE',   # plain hardcover 8x11 (not side-sewn)
        'page_count': 40,   # the 40-page INTERIOR file, shrunk 5.7% to 8x11 with black top/bottom
        'interior_url': 'https://cdn.shopify.com/s/files/1/1036/6225/6442/files/testaments-ch1-interior-8x11.pdf?v=1797771942',
        'cover_url': 'https://cdn.shopify.com/s/files/1/1036/6225/6442/files/testaments-ch1-cover-8x11-v2.pdf?v=1798826643',
    },
}

def http(method, url, headers=None, body=None, form=False):
    data = None
    headers = dict(headers or {})
    if body is not None:
        if form:
            data = urllib.parse.urlencode(body).encode()
            headers['Content-Type'] = 'application/x-www-form-urlencoded'
        else:
            data = json.dumps(body).encode()
            headers['Content-Type'] = 'application/json'
    for attempt in range(5):
        req = urllib.request.Request(url, data=data, method=method, headers=headers)
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.status, json.loads(r.read() or b'{}')
        except urllib.error.HTTPError as e:
            raw = e.read()
            try: payload = json.loads(raw or b'{}')
            except ValueError: payload = {'raw': raw.decode(errors='replace')[:500]}
            if e.code == 429 or e.code >= 500:
                time.sleep(int(e.headers.get('Retry-After') or 2 ** attempt))
                continue
            return e.code, payload
        except urllib.error.URLError:
            time.sleep(2 ** attempt)
    raise RuntimeError(f'{method} {url} kept failing')

# ---------- Shopify ----------
def shopify_token():
    st, r = http('POST', f'https://{STORE}/admin/oauth/access_token', body={
        'grant_type': 'client_credentials',
        'client_id': os.environ['SHOPIFY_CLIENT_ID'],
        'client_secret': os.environ['SHOPIFY_CLIENT_SECRET']}, form=True)
    if st != 200 or 'access_token' not in r:
        sys.exit(f'Shopify token request failed ({st}): {r}')
    return r['access_token']

TOKEN = None
def gql(query, variables=None):
    st, r = http('POST', f'https://{STORE}/admin/api/{API_VERSION}/graphql.json',
                 headers={'X-Shopify-Access-Token': TOKEN}, body={'query': query, 'variables': variables or {}})
    if st != 200 or r.get('errors'):
        raise RuntimeError(f'Shopify GraphQL error ({st}): {r.get("errors") or r}')
    return r['data']

ORDERS = '''query($q:String!,$after:String){ orders(first:50, after:$after, query:$q, sortKey:CREATED_AT){
  pageInfo{ hasNextPage endCursor }
  nodes{ id legacyResourceId name tags
    shippingLine{ title }
    shippingAddress{ name company address1 address2 city provinceCode zip countryCodeV2 }
    lineItems(first:50){ nodes{ sku quantity } }
    fulfillmentOrders(first:10){ nodes{ id status lineItems(first:50){ nodes{ id remainingQuantity lineItem{ sku } } } } } } } }'''

def orders(q):
    after = None
    while True:
        d = gql(ORDERS, {'q': q, 'after': after})['orders']
        yield from d['nodes']
        if not d['pageInfo']['hasNextPage']: return
        after = d['pageInfo']['endCursor']

def add_tags(oid, tags):
    if DRY: print('   [dry run] would tag', tags); return
    r = gql('mutation($id:ID!,$t:[String!]!){ tagsAdd(id:$id, tags:$t){ userErrors{ field message } } }', {'id': oid, 't': tags})
    if r['tagsAdd']['userErrors']: raise RuntimeError(r['tagsAdd']['userErrors'])

# ---------- Quantum ----------
def quantum(method, path, body=None, idem=None):
    h = {'Authorization': 'Bearer ' + os.environ['QUANTUM_KEY']}
    if idem: h['Idempotency-Key'] = idem
    return http(method, QUANTUM + path, headers=h, body=body)

def print_items(o):
    qty = {}
    for li in o['lineItems']['nodes']:
        if li['sku'] in PRINT: qty[li['sku']] = qty.get(li['sku'], 0) + li['quantity']
    return qty

def qitem(s, n):
    p = PRINT[s]
    return {'sku': p['quantum_sku'], 'quantity': n, 'page_count': p['page_count'],
            'interior_url': p['interior_url'], 'cover_url': p['cover_url']}

def send(o):
    qty = print_items(o)
    a = o['shippingAddress']
    if not a:
        print(f' ! {o["name"]}: no shipping address'); add_tags(o['id'], ['quantum-error']); return False
    ship_to = {k: v for k, v in {
        'name': a['name'], 'company': a.get('company'), 'line1': a['address1'], 'line2': a.get('address2'),
        'city': a['city'], 'state': a.get('provinceCode'), 'postal_code': a['zip'],
        'country': a['countryCodeV2']}.items() if v}
    title = ((o.get('shippingLine') or {}).get('title') or '').lower()
    body = {'external_id': o['name'][:50],
            'shipping_method': 'overnight' if 'overnight' in title else 'express' if 'express' in title else 'standard',
            'ship_to': ship_to,
            'items': [qitem(s, n) for s, n in qty.items()]}
    if DRY:
        st, r = quantum('POST', '/orders/estimate', body)
        print(f'   [dry run] estimate {st}: {json.dumps(r.get("charges", r))[:400]}'); return st == 200
    st, r = quantum('POST', '/orders', body, idem=f'shopify-{o["legacyResourceId"]}')
    if st in (200, 201) and r.get('id'):
        add_tags(o['id'], ['quantum-sent', 'qp:' + r['id']])
        print(f' + {o["name"]} -> Quantum order {r["id"]} ({r.get("status")})')
        return True
    print(f' ! {o["name"]}: Quantum refused ({st}): {json.dumps(r)[:600]}')
    if st in (400, 422): add_tags(o['id'], ['quantum-error'])
    return False

def track(o):
    qid = next((t[3:] for t in o['tags'] if t.startswith('qp:')), None)
    if not qid: return True
    if ADVANCE and os.environ['QUANTUM_KEY'].startswith('qp_test_'):
        quantum('POST', f'/orders/{qid}/approve')  # end the review window for the practice order
        st, r = quantum('POST', f'/sandbox/orders/{qid}/advance', {'to': 'shipped'})
        print(f'   sandbox advance to shipped ({st}): {r.get("status") or r.get("error") or r}')
    st, r = quantum('GET', f'/orders/{qid}')
    if st != 200:
        print(f' ! {o["name"]}: could not read Quantum order ({st})'); return False
    status = r.get('status')
    if status in ('needs_attention', 'cancelled', 'rejected'):
        print(f' ! {o["name"]}: Quantum status {status}: {r.get("status_reason")}')
        if 'quantum-attention' not in o['tags']: add_tags(o['id'], ['quantum-attention'])
        return False
    if status != 'shipped': return True
    sh = r.get('shipping') or {}
    nums = sh.get('tracking_numbers') or []
    groups = []
    for fo in o['fulfillmentOrders']['nodes']:
        if fo['status'] not in ('OPEN', 'IN_PROGRESS'): continue
        items = [{'id': li['id'], 'quantity': li['remainingQuantity']} for li in fo['lineItems']['nodes']
                 if li['lineItem']['sku'] in PRINT and li['remainingQuantity'] > 0]
        if items: groups.append({'fulfillmentOrderId': fo['id'], 'fulfillmentOrderLineItems': items})
    if groups and not DRY:
        res = gql('''mutation($f:FulfillmentInput!){ fulfillmentCreate(fulfillment:$f){ fulfillment{ id } userErrors{ field message } } }''',
                  {'f': {'lineItemsByFulfillmentOrder': groups, 'notifyCustomer': True,
                         'trackingInfo': {'company': sh.get('carrier'), 'numbers': nums}}})['fulfillmentCreate']
        if res['userErrors']:
            print(f' ! {o["name"]}: Shopify fulfillment failed: {res["userErrors"]}'); return False
    add_tags(o['id'], ['quantum-shipped'])
    print(f' ✓ {o["name"]} shipped via {sh.get("carrier")} {", ".join(nums)}')
    return True

def report_balance():
    """Tells the workflow whether the print balance is low, so it can open or close the top-up reminder."""
    st, b = quantum('GET', '/balance')
    cents = ((b or {}).get('available') or {}).get('amount')
    if st != 200 or not isinstance(cents, (int, float)): print(f' ! balance check failed ({st})'); return
    low = cents < LOW_BALANCE_CENTS
    print('Print balance is', 'LOW: top it up on the Quantum Billing page.' if low else 'fine.')
    if os.environ.get('GITHUB_OUTPUT'):
        with open(os.environ['GITHUB_OUTPUT'], 'a') as f: f.write(f'low={"yes" if low else "no"}\n')

def main():
    global TOKEN
    for k in ('SHOPIFY_CLIENT_ID', 'SHOPIFY_CLIENT_SECRET', 'QUANTUM_KEY'):
        if not os.environ.get(k):
            print(f'Not set up yet: missing secret {k}. Add it in GitHub: Settings -> Secrets and variables -> Actions.')
            return  # quiet until the keys are added
    TOKEN = shopify_token()
    mode = 'SANDBOX' if os.environ['QUANTUM_KEY'].startswith('qp_test_') else 'LIVE'
    print(f'Quantum sync ({mode}{", dry run" if DRY else ""}) for {STORE}')
    ok = True
    st, r = quantum('GET', '/products')
    if st != 200:
        print(f' ! Quantum key check failed ({st}): {json.dumps(r)[:300]}'); sys.exit(1)
    have = {p.get('sku'): p for p in r.get('data', [])}
    for s in (p['quantum_sku'] for p in PRINT.values()):
        if s in have: print(f'Quantum product {s}: {have[s].get("name")} ({have[s].get("status")})')
        else: print(f' ! Quantum has no product with SKU {s}. Add it under Products in the Quantum dashboard.'); print('   Products this key can see:', [(p.get('sku'), p.get('name'), p.get('status')) for p in r.get('data', [])] or 'none')
    if DRY:  # list everything this key can see, to pick or change the print product
        for p in r.get('data', []):
            print('  product:', json.dumps({k: p.get(k) for k in p if k not in ('created_at', 'updated_at')})[:600])
    st, b = quantum('GET', '/balance')
    if st == 200: print('Quantum balance:', json.dumps(b)[:200])
    if DRY:  # price a sample order so the SKU, files and shipping are checked end to end
        st, e = quantum('POST', '/orders/estimate', {'external_id': 'test', 'shipping_method': 'standard',
            'ship_to': {'name': 'Test Customer', 'line1': '1 Market St', 'city': 'Philadelphia', 'state': 'PA', 'postal_code': '19106', 'country': 'US'},
            'items': [qitem(s, 1) for s in PRINT]})
        print(f'Sample estimate ({st}):', json.dumps(e.get('charges', e))[:500])
        if st != 200: ok = False
    sku_q = ' OR '.join(f'sku:{s}' for s in PRINT)
    # A sandbox key never prints, so only practice orders (tagged test-order) may use it.
    # Real customer orders wait untouched until the live key is in place.
    only = ' tag:test-order' if mode == 'SANDBOX' else ''
    if only: print('Sandbox key: only orders tagged test-order are handled; real orders wait for the live key.')
    print('Sending new orders...')
    for o in orders(f'financial_status:paid fulfillment_status:unfulfilled -tag:quantum-sent -tag:quantum-error{only} ({sku_q})'):
        if print_items(o): ok = send(o) and ok
    print('Checking shipments...')
    for o in orders('tag:quantum-sent -tag:quantum-shipped' + only):
        ok = track(o) and ok
    if mode != 'SANDBOX' and not DRY: report_balance()
    print('Done.')
    if not ok: sys.exit(1)  # a failed run makes GitHub email you

if __name__ == '__main__':
    main()
