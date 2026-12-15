# The vendor dashboard, on its own

This is the operator screen of the Bravo Central registry: the four vendor pages, their shell,
and the transport that talks to the registry process. It contains **no** school office, student
desk, paper runner or exam code — that was the point of extracting it.

```
npm install
npm run build        # entry.jsx -> dist/dashboard.js + dist/dashboard.css (measured: 1.3 MB, 93 KB)
npm run serve        # http://127.0.0.1:4320, synthetic state, read-only
```

`npm run serve` is a **demo host** (`serve-dashboard.mjs`): it answers `/api/app` and
`/api/state` from memory with two synthetic schools, and refuses `/api/action` with
`403 "This demo host is read-only."` It exists so you can look at the screen without a registry
directory, a signing key or a merchant account. It is not the production listener — that is
`../licensing/src/issuer.mjs`, and the real dashboard bundle is served by the registry process as
`/app.js` (`src/service.mjs`, role `vendor`).

## What talks to what

| Call | Request | Answer |
|---|---|---|
| `GET /api/app` | — | `{role:'vendor', hostedIssuer?, liveRegistry?, ports:{vendor,school}, version}` |
| `POST /api/state` | `{}` + headers `X-Studio-Space`, `X-Registry-Operator` (both 48 hex) | `{tenants:[…], now}` |
| `POST /api/action` | the action body, same headers | the registry's reply for that action |

The operator header is the whole of the dashboard's authentication: a 48-hex value minted in the
browser and kept in `localStorage` (`web/connection.js`). It is a workspace key, **not** a person,
and it is not a credential you should expose to the internet. Put your own authentication in
front of this screen — see §6.4 of `docs/edumax-integration-answers.md`.

## What is deliberately different from the full application

- `web/registry-app.jsx` replaces `web/registry-entry.jsx` → `web/index.jsx`. The old vendor entry
  was the whole application with the vendor role switched on.
- There is no school session, sign-in form, session storage or per-school cache, because a vendor
  has none of those. The screens read state through the same `Desk` context and the same
  `web/ui.jsx` components the school office uses.
- The bundle is measured at **315 KB minified** in the repository build against **627 KB** for the
  full application, and no string from the exam product appears in it (a test in the repository
  asserts both facts).

## Files

```
entry.jsx                     mounts web/registry-app.jsx when the page has #root
index.html                    the page (loads /dashboard.js and /app.css)
web/registry-app.jsx          the dashboard: state object, loading, shell, routing
web/registry-shell.jsx        brand, navigation, modal frame (shared with the full application)
web/vendor.jsx                Overview, Directory, Tenant, RegistryAudit
web/billing.jsx               money, InvoiceReview, RenewalStatus
web/ui.jsx, web/icons.jsx     the component kit and the icon set
web/identity.jsx              the wordmark
web/identity.jsx, web/components/ui/{button,dialog}.jsx
web/connection.js             the transport: workspace + operator headers, timeouts
web/styles.css + web/styles/*.css   the stylesheet chain (13 files)
shared/{billing,license-plans}.mjs  plan maths and the checkout predicate
serve-dashboard.mjs           the loopback demo host described above
```

Copying this tree into a checkout of the repository at the commit in `../TRANSFER-MANIFEST.txt`
works too: the paths are the repository's own.
