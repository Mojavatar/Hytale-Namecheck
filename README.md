# Hytale Names / Username Check

A tiny, stateless Hytale username checker with a monochrome Japanese-inspired UI.

No MongoDB, no Redis, no Postgres, no server process. The frontend is a Vite SPA and the API lives in two Vercel functions (`api/check.js`, `api/status.js`). Share links encode the searched names in the URL, so results are recomputed on every visit.

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

The Vite dev server mounts the same `/api/check` and `/api/status` handlers used on Vercel, so local behaviour matches production.

## Live checks

By default the site uses [Hytale Tracker's public name API](https://hytaletracker.org/names):

```text
GET https://hytaletracker.org/api/names/check?name=Melonfr
```

It needs no visitor login, no account, and no database. The UI shows `source: hytaletracker` so results are never confused with official Hytale data.

If you want to use Hytale's official reservation endpoint instead, set one environment variable:

```bash
HYTALE_SESSION_COOKIE=ory_kratos_session=...
```

How to get it:

1. Sign in at [accounts.hytale.com](https://accounts.hytale.com).
2. Open DevTools → Application → Cookies → `accounts.hytale.com`.
3. Copy the `ory_kratos_session` cookie value.
4. Add it as a Vercel environment variable (or in `.env` locally).

The raw cookie value also works without the `ory_kratos_session=` prefix. When it is configured, the UI switches to `source: session` / `LIVE / OFFICIAL`.

Email/password login is intentionally not used: Hytale's login flow changes often and cannot be kept reliably in a stateless serverless function.

## Checking without a visitor login

Visitors never log in. The server can get an answer in two ways:

- **Public API (default):** Hytale Tracker exposes unauthenticated name checks. No login and no database, but results are unofficial and depend on that service's uptime and rate limits.
- **Official endpoint (optional):** Hytale's availability API requires an authenticated session or token. Configure `HYTALE_SESSION_COOKIE` once on the server and every visitor gets official results without signing in.
- **Shared OAuth/device token:** Hytale supports a server OAuth device flow, but refresh tokens rotate. Keeping it automatic would require persistent token storage, which this stateless design intentionally avoids.

## Profile viewer

The **Profile** tab renders a Hytale character with Three.js through `@hytale-tools/skin-viewer`. All model data comes from the public [hytl.skin](https://hytl.skin/) API:

```text
GET https://api.hytl.skin/glb/{username}
GET https://api.hytl.skin/fullbody/{username}?size=256&rotation=-30
GET https://api.hytl.skin/headshot/{username}?size=256
```

The GLB endpoint feeds the 3D viewer; the fullbody endpoint supplies the static PNG fallback. Drag to rotate, scroll to zoom. The viewer plays a short wave and then loops an idle emote. Nothing is stored, and no login is needed. The default profile name is `Melonfr`. Clicking any result card opens that name in this tab.

For extra profile data such as name history, view counts and social links, see [hytale.tools](https://hytale.tools/). A direct search can be opened with:

```text
https://hytale.tools/search/?q={username}
```

`@hytale-tools/skin-viewer` is GPL-3.0; review its license before using it in a closed-source product.

## Deploy to Vercel

1. Import the repository into Vercel.
2. Framework preset: **Vite** (detected automatically via `vercel.json`).
3. Optionally add `HYTALE_SESSION_COOKIE` under Project Settings → Environment Variables to use the official endpoint. Without it, the public API is used.
4. Deploy.

`vercel.json` sets:

- build command: `npm run build`
- output directory: `dist/public`
- API functions: `api/**/*.js`

## API

### `POST /api/check`

```json
{ "names": ["Melonfr", "Notch", "my_name"] }
```

Response:

```json
{
  "mode": "live",
  "source": "hytaletracker",
  "results": [
    {
      "name": "Melonfr",
      "status": "available",
      "valid": true,
      "tier": "Uncommon",
      "points": 2,
      "checkedAt": "2026-11-27T12:00:00.000Z"
    }
  ],
  "checkedAt": "2026-11-27T12:00:00.000Z"
}
```

Statuses: `available`, `taken`, `reserved`, `invalid`, `error`, `rate_limited`, `unconfigured`.

### `GET /api/status`

Returns `{ mode, source, storage }`. `storage` is always `none`.

## Hytale username rules

- 3–16 characters
- Letters, numbers and underscores only
- No leading or trailing underscore

The Java `Player` component represents an in-world entity; the public identifier used by the account/profile services is the username paired with a UUID (`PlayerRef#getUsername`, `PlayerAuthentication#getUsername`). This site checks the account-level username reservation, not who is online on a server.

## Notes

- Not affiliated with Hypixel Studios or Hytale.
- `.env` is gitignored. Never commit session cookies.
