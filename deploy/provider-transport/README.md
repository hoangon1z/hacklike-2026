# SubVietnam transport

Production: NestJS → Python transport → SubVietnam. Python gets clearance cookies and
the browser User-Agent from FlareSolverr, then sends the documented JSON POST. This
avoids the challenge observed with Node fetch on this EC2. Local development keeps
direct requests unless `SMM_PROVIDER_TRANSPORT_URL` is configured.

The transport has a fixed SubVietnam destination and requires `SMM_TRANSPORT_TOKEN`.
Neither service publishes a host port. The provider key goes to the transport and
SubVietnam, never to FlareSolverr. Logs contain action names, HTTP status and submission correlation tokens.
Cookies remain in memory, expire after at most 10 minutes, and are invalidated when
a challenge returns. Refreshes are serialized to avoid concurrent browser starts.

There are **no automatic upstream retries**, including add/refill. A timed-out order
may already exist upstream; existing order reconciliation remains authoritative.
Changing Cloudflare behavior can still break this workaround. A failed solver or
challenge is reported as unavailable rather than a healthy connection.

Generate `SMM_TRANSPORT_TOKEN` with `openssl rand -hex 32` and store it only in
`.env.production`. Deploy with the same TLS overlay as the existing website:

```sh
sudo docker compose --env-file .env.production -f docker-compose.production.yml -f docker-compose.tls.yml up -d --build
sudo docker compose --env-file .env.production -f docker-compose.production.yml -f docker-compose.tls.yml exec web nginx -t
sudo docker compose --env-file .env.production -f docker-compose.production.yml -f docker-compose.tls.yml exec web nginx -s reload
```

FlareSolverr uses a pinned image, up to 1.5 GiB RAM and one CPU. The Python transport
uses the same tested Python environment, with a 256 MiB memory limit. The API allows
50 seconds per transport request; the health-check transaction allows 60 seconds.

Verification:

```sh
python3 -m unittest discover -s deploy/provider-transport -v
sudo docker compose --env-file .env.production -f docker-compose.production.yml -f docker-compose.tls.yml exec -T api node --test apps/api/scripts/test-provider-transport.cjs
```

References: [FlareSolverr](https://github.com/FlareSolverr/FlareSolverr),
provider contract in `tailieu.txt`.

## Submission receipts and recovery

`add` requests from the API carry an `X-Submission-Token` header. The transport
commits a SQLite claim **before** forwarding the request and saves the HTTP status
and JSON response before replying. A repeated token never forwards another request;
it returns the saved result or an unresolved result. The request fingerprint binds
the token to the exact payload and provider key without storing that payload/key.
The `provider_receipts` Docker volume must survive container recreation and should
be included in backups. Do not remove it to resolve a stuck order. This store is
for the single transport deployment; independent replicas must not use separate
stores for the same tokens.

`POST /v1/receipts` with the same authenticated payload and token reads the receipt
without contacting the provider. The separate path is intentional: an old transport
returns 404 instead of accidentally treating a lookup as an `add`. Deploy the
transport before the API. No database migration is required for this change.

Every recovery pass checks up to 20 due submissions, starting with the oldest.
A saved provider ID lets the API finish wallet accounting without resubmission.
A saved transport response lets it restore an ID lost during an API/database outage.
Clearance failures known to occur before dispatch can retry safely; explicit JSON
validation errors (HTTP 400/422) go to manual review, with a sanitized reason and
HTTP status in the attempt log. Admin cancellation is permitted for manual review
only when the latest attempt records an explicit rejection and has no provider ID.

A missing receipt or pending claim alone is **not** proof that the provider rejected an
order. Neither is an upstream timeout, 5xx, malformed response, or process crash
between upstream acceptance and receipt persistence. These require the account-history recovery checks below before any automatic resubmission. The provider contract in `tailieu.txt` has no
lookup by client reference or upstream idempotency key, so it cannot eliminate that
last ambiguity. Changing the provider key also prevents replay of receipts bound to the old key.

Regression checks (API tests require a current build):

```sh
python3 -m unittest discover -s deploy/provider-transport -v
npm run build -w @svn/api
node --test apps/api/tests/submission-recovery.test.cjs apps/api/tests/admin-management.test.cjs
```

## Automatic account-history reconciliation

The provider's read-only `status_v2` action was verified against production using
only the configured API key. No login cookie or browser credentials are stored.
The transport permits this action; the API requests up to 1,000 history rows once
per recovery pass. History records use `id` as the API order ID (`id2` is the
provider's display ID and must not be used for API status calls).

After a receipt lookup cannot resolve an order, the worker compares service, exact
link, quantity, comments, and submission time. A unique unassigned source record
within -5/+120 seconds is verified with the normal status API, attached, captured
once, and synchronized. Competing local attempts and ambiguous source rows block
automation. A Pending source order has already been accepted and is never resent.

For an absent submission, the system waits at least 15 minutes from the original
attempt. A valid nonempty history must cover that timestamp and contain an existing
local provider ID to establish the account. Two independently fetched snapshots
must show absence at least five minutes apart. The observations and retries are
stored in AuditLog and survive restarts. The existing reservation is retained;
the normal submit worker creates a new token and checks balance/price before
sending. At most two automatic history-based retries are permitted per order;
after that, history reconciliation continues every 30 minutes without resending.
Explicit pre-dispatch failures and insufficient provider funds use the existing
retry path. Explicit temporary rejections (overload/rate limits/server busy or
`Order creation failed`) retry at 3, 6, 12, 24, then 30 minutes, at most five times
per order, recorded in AuditLog. Exhausted temporary retries and explicit input
validation rejections require review. A timeout or bare 5xx never qualifies as an
explicit temporary rejection.

This is a bounded retry policy authorized for absent source-history records, not
an upstream idempotency guarantee. Delayed or omitted provider history can still
hide an accepted order. Invalid/empty history, wrong-account history, auth errors,
and history truncated before an attempt never authorize retries. Older submissions
outside the latest 1,000 records require independent reconciliation or a future
history pagination integration.
