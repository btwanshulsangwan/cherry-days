# Optional account service

**Experimental. Use in an isolated test environment with synthetic content.** The working default is the local browser planner. No identity provider, client registration, TLS proxy, database, accounts or secrets are supplied. No live sign-in or public hosting was tested.

## Trust model

The browser is an untrusted client. The server selects one book using the verified issuer and subject pair from an OpenID Connect sign-in. This gives application-level isolation in one SQLite database. There is no separate database role or encryption key per person. Administrators, a compromised host, an unsafe proxy, malicious same-origin code or someone using an unlocked session can access sensitive material. This is unsuitable for a promise of strictly private journals against the operator.

## Request flow

1. The Node process serves a built shell in account mode. A missing session leads to a real provider sign-in link. An unavailable service fails closed. No account data is mirrored into IndexedDB.
2. The server discovers the configured HTTPS issuer, checks the issuer identity and uses the authorization code flow with S256 PKCE, a random state and nonce. A single-use five-minute flow record is tied to a Secure, HttpOnly, SameSite=Lax host cookie.
3. The callback uses `openid-client` to redeem the code with a confidential client, verify the signed ID token and check state, nonce and client binding. The server also checks issuer, authorized party and subject. It keeps the issuer and subject in an opaque server-side session. No email matching, account linking, token storage in the browser or direct password handling is implemented.
4. A new login rotates the browser's session. The session lasts up to eight hours. The server retains sessions and pending flows in memory, up to 2,048 of each. A restart signs everyone out. The planner uses a per-session request token even on book reads, plus exact Origin on writes. Account responses use no-store. No CORS access is configured.
5. A single parameterized query uses both identity columns. A first write uses a unique insert. Updates also match the revision. A stale client receives HTTP 409. The body can specify only the book and revision. The server validates record shapes and rejects remote image URLs. All entries, pins and images are in the same document.
6. Logout invalidates that session and expires the local cookie. Other tabs on the same origin receive a logout signal where supported. Visibility changes trigger rechecks and the visible app polls session validity every 30 seconds. These checks cannot remove an already visible copy instantly or lock a disconnected device. Sign out of the identity provider separately on a shared device.

## Private evaluation setup

Use a dedicated test origin with trusted HTTPS. Never reuse a production origin, client, database or service account. Run one process under a restricted OS account. Keep the database directory private, outside public assets and the checkout, and free of symlinks. Restrict the DB directory to its owner and use a protected volume.

After a reviewer has a trusted OIDC provider, configure a confidential web client with an exact HTTPS callback of the application origin plus `/callback`. Configure code flow, the openid scope, S256 PKCE, RS256 ID tokens, a published JWKS and client_secret_post. Check support for the select_account prompt. The provider retains responsibility for passwords, MFA, recovery and access policy. Restrict account admission at the provider for testing. Anyone the configured client accepts can otherwise start a book.

Pass all five values through a **server-only** secret manager or protected process environment. Never prefix them with VITE_, put them in browser code or check them in.

| Variable           | Required value                                                               |
| ------------------ | ---------------------------------------------------------------------------- |
| APP_ORIGIN         | Exact HTTPS application origin without a path or trailing slash              |
| OIDC_ISSUER        | Provider issuer URL matching the trusted discovery document and signed token |
| OIDC_CLIENT_ID     | Confidential web client identifier                                           |
| OIDC_CLIENT_SECRET | Client secret from the trusted registration                                  |
| BOOK_DB            | Absolute path to a SQLite file in the protected directory                    |

1. Build in a separate, credential-free environment with `npm ci`, `npm test` and `npm run build`.
2. With those settings on the server, run `npm run account`. The service binds to loopback port 4781. Invalid configuration should stop startup.
3. Terminate TLS at a trusted reverse proxy on the same host. Enforce the expected Host, preserve it upstream, reject other origins and forward all requests to this process. Disable response caching, request body logging, callback query logging and cookie logging. Enforce HSTS, rate limits, timeouts and upload limits at the proxy. Keep the loopback port inaccessible externally.
4. Serve the root document through Node. A proxy that serves the static index directly bypasses account mode and opens local storage. Verify that the first visit requires sign-in. Use separate clean browser profiles to test two identities and a third signed-out client. Verify reads, edits, photo access, deletion, concurrent saves, sign-out, account switching, session expiry, provider error and restart. Exercise restore on disposable data.

## What the tests establish

`npm test` runs offline tests for the OIDC library using ephemeral signing keys and intercepted provider responses. Other tests exercise HTTP cookie rotation, session invalidation, query and body restrictions, per-session request tokens, SQLite isolation across two subjects and two issuers, and stale revisions. HTTP tests use loopback with synthetic headers. They do not prove real TLS, browser cookie enforcement, the provider's configuration or production safety.

## Roadmap before public multi-user use

1. **Integrate one real provider privately.** Test a Google web client against its [OpenID Connect guide](https://developers.google.com/identity/openid-connect/openid-connect) or use a trusted self-hosted OIDC provider for username and password. Do not collect passwords in the planner. Review subject stability and account recovery before changing clients. Never merge identities by email.
2. **Review the full session lifecycle.** Independently review the callback, provider configuration, proxy, cross-tab behavior, secure headers and denial-of-service controls. Add idle timeout, reauthentication, session revocation across devices and key rotation procedures. Review against [OWASP session guidance](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) and the library's [grant checks](https://github.com/panva/openid-client/blob/main/docs/interfaces/AuthorizationCodeGrantChecks.md).
3. **Strengthen storage.** Add tested schema migrations, per-user quotas, durable session persistence where needed, transaction-safe account erasure, restore drills, private encrypted backups and retention controls. Separate large media from documents with the same authorization on every read and write. Test limits, content decoding, concurrency and multi-process operation.
4. **Define privacy guarantees.** Decide whether operator access is acceptable. If journals must be unreadable by the host, require a separate reviewed end-to-end encryption and recovery design with a realistic threat model for client delivery, device loss and metadata. Publish accurate privacy, deletion, export and incident-response policies.
5. **Hold release for independent review.** Finish provider and browser testing, dependency review, accessibility testing and security assessment. Keep project and upstream license terms current. No automated test alone establishes production security.
