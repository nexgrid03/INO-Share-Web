# INO Secure Share — Vercel Frontend

Production-ready **Next.js + TypeScript + Tailwind** frontend for INO's QR document
sharing. It renders the public share page at **`/share/[shareId]`** and talks to your
**existing Supabase document-sharing backend** — which is reused *exactly as-is*.

> This repo is the **frontend layer only**. It does not modify, replace, or
> re-implement any backend logic. Share records still live in `document_shares`,
> and files are still served through your existing Supabase file-proxy endpoints.

---

## Why this exists

`*.functions.supabase.co` can return JSON but restricts HTML rendering, so the
user-facing share page can't live there. This app moves **only the presentation
layer** to Vercel while keeping every backend responsibility in Supabase.

## Architecture — Backend-for-Frontend (BFF)

The browser **never** talks to Supabase directly. It only calls this app's own
same-origin API routes, which proxy to Supabase server-side:

```
                 ┌────────────────────────── Vercel (this app) ──────────────────────────┐
  Browser ─────► │  /share/[shareId]  (page, loading + states)                            │
   (QR link)     │        │ fetch                                                          │
                 │        ▼                                                                │
                 │  /api/share/[shareId]  ──► Supabase edge fn (metadata JSON)  ──► document_shares
                 │  /api/file/[shareId]/[documentId] ──► Supabase file-proxy fn ──► storage (signed, server-side)
                 │  /api/qr/[shareId]     ──► QR PNG/SVG → https://share.inoapp.in/share/{id}
                 └─────────────────────────────────────────────────────────────────────────┘
```

**Security guarantees this design gives you (structurally, not by convention):**

- ✅ **Supabase URL + anon key stay server-side** — read from non-`NEXT_PUBLIC` env
  vars, used only inside route handlers. They never ship in the client bundle.
- ✅ **Signed URLs are never exposed** — the file-proxy route *streams bytes*; the
  browser only ever sees a same-origin `/api/file/...` URL.
- ✅ **Bucket paths are never exposed** — the metadata normalizer whitelists only
  display-safe fields (id, name, type, size); anything else is dropped.
- ✅ Share pages are `noindex` + `Disallow`ed in `robots.txt`.

---

## Folder structure

```
ino-share-frontend/
├── app/
│   ├── layout.tsx                      # Root layout, fonts, metadata
│   ├── globals.css                     # Tailwind + brand background
│   ├── page.tsx                        # Branded landing page (root)
│   ├── not-found.tsx                   # Global 404
│   ├── share/
│   │   └── [shareId]/
│   │       ├── page.tsx                # Server entry (thin)
│   │       ├── ShareClient.tsx         # Client: fetch + loading/state routing
│   │       └── ActiveShare.tsx         # Active-share UI (branding, count, timer)
│   └── api/
│       ├── share/[shareId]/route.ts            # BFF: proxy share metadata
│       ├── file/[shareId]/[documentId]/route.ts# BFF: stream view/download
│       └── qr/[shareId]/route.ts               # QR generator → canonical URL
├── components/
│   ├── InoLogo.tsx                     # SVG wordmark (swap for real logo)
│   ├── CountdownTimer.tsx              # Live expiry countdown (client)
│   ├── DocumentList.tsx / DocumentCard.tsx
│   ├── StatusScreen.tsx                # expired / revoked / not-found / error
│   ├── Loading.tsx                     # Skeleton loading state
│   └── icons.tsx                       # Inline SVG icons (no icon lib)
├── lib/
│   ├── types.ts                        # Safe UI-facing types
│   ├── config.ts                       # Env config (public vs server)
│   ├── supabase.ts                     # ★ THE ONLY BACKEND ADAPTER ★
│   └── format.ts                       # bytes / dates / countdown helpers
├── public/
│   ├── favicon.svg
│   └── robots.txt
├── .env.example                        # Copy → .env.local
├── vercel.json
├── next.config.js  ·  tailwind.config.ts  ·  tsconfig.json  ·  postcss.config.js
└── package.json
```

---

## The one file you must map to your backend: `lib/supabase.ts`

Because the backend wasn't part of this repo, the adapter assumes a lenient,
common shape and **normalizes any field naming** (snake_case *or* camelCase). If
your edge function differs, edit **only** `normalizeShare()` / `buildFileProxyRequest()`.

**1. Metadata endpoint** (returns JSON) — assumed:

```
GET {SUPABASE_URL}/functions/v1/{SHARE_METADATA_FUNCTION}?shareId=<id>
Headers: apikey, Authorization: Bearer <anon key>
```

Expected (all field names matched leniently; a `404` ⇒ not found):

```jsonc
{
  "status": "active",              // or expired | revoked | not_found (optional*)
  "expiresAt": "2026-07-10T12:00:00Z",
  "createdAt": "2026-07-07T12:00:00Z",
  "revoked": false,                // optional flag
  "documents": [                   // or "files"
    { "id": "doc_123", "name": "Passport.pdf",
      "mimeType": "application/pdf", "size": 234112 }
  ]
}
```

\* If `status` is omitted, it's inferred from `revoked`/`revoked_at` and `expiresAt`.

**2. File-proxy endpoint** (streams bytes) — assumed:

```
GET {SUPABASE_URL}/functions/v1/{SHARE_FILE_FUNCTION}?shareId=<id>&documentId=<id>&download=<0|1>
Headers: apikey, Authorization: Bearer <anon key>
```

The proxy resolves the signed URL and streams the file — the frontend never sees it.

---

## Environment variables

Copy `.env.example` → `.env.local` (local) and set the same in Vercel.

| Variable | Exposed to browser? | Purpose |
|---|---|---|
| `SUPABASE_URL` | ❌ server-only | Supabase project URL (`https://xxxx.supabase.co`) |
| `SUPABASE_ANON_KEY` | ❌ server-only | Anon key, used server-side to call edge functions |
| `SHARE_METADATA_FUNCTION` | ❌ server-only | Edge function name returning share JSON (default `share-metadata`) |
| `SHARE_FILE_FUNCTION` | ❌ server-only | File-proxy edge function name (default `share-file`) |
| `NEXT_PUBLIC_SHARE_BASE_URL` | ✅ public | Canonical origin for QR targets (`https://share.inoapp.in`) |

---

## Run locally

```bash
npm install
cp .env.example .env.local      # then fill in the values
npm run dev                     # http://localhost:3000
```

Visit `http://localhost:3000/share/<a-real-shareId>` to test.
Typecheck / lint / production build:

```bash
npm run typecheck
npm run lint
npm run build
```

---

## Deploy to Vercel

1. **Push** this folder to a Git repo (GitHub/GitLab/Bitbucket).
2. In Vercel → **Add New… → Project** → import the repo.
   Framework auto-detects as **Next.js** (nothing to configure; `vercel.json`
   pins the `bom1`/Mumbai region — change if you prefer another).
3. **Settings → Environment Variables** → add all five from the table above
   (Production + Preview). Keep the Supabase ones **without** the `NEXT_PUBLIC_`
   prefix so they stay server-side.
4. **Deploy.**
5. **Add the custom domain** `share.inoapp.in`:
   - Vercel → Project → **Settings → Domains** → add `share.inoapp.in`.
   - At your DNS provider, add the CNAME Vercel shows
     (`share` → `cname.vercel-dns.com`). Wait for SSL to provision.
6. Verify: open `https://share.inoapp.in/share/<shareId>`.

### CLI alternative

```bash
npm i -g vercel
vercel            # link project (first run)
vercel env add SUPABASE_URL production        # repeat for each variable
vercel --prod     # deploy
```

---

## QR codes → `https://share.inoapp.in/share/{shareId}`

New QR codes must encode the canonical share URL. Two options:

- **Let this app render them:** `GET /api/qr/<shareId>` returns an SVG (or
  `?format=png`) QR encoding `https://share.inoapp.in/share/<shareId>`.
- **Generate them in your backend:** just build the same string — it's defined
  once in `lib/config.ts` as `shareUrl(shareId)`. Update
  `NEXT_PUBLIC_SHARE_BASE_URL` if the domain ever changes and every QR target
  follows automatically.

---

## States handled at `/share/[shareId]`

| State | Trigger | UI |
|---|---|---|
| **Loading** | While fetching metadata | Branded skeleton + spinner |
| **Active** | `status: active` | Branding, doc count, live countdown, document list with View/Download |
| **Expired** | `status: expired` (or `expiresAt` in the past) | Amber status screen |
| **Revoked** | `status: revoked` (or `revoked` flag) | Rose status screen |
| **Not found** | `404` / `status: not_found` | Neutral status screen |
| **Error** | Backend 5xx / network failure | Retryable error screen |

The countdown also flips the page to **Expired** live, the moment it hits zero —
no reload needed.

---

## What was intentionally NOT changed

- ❌ No backend redesign. Supabase edge functions, RLS, `document_shares`, and
  the storage/proxy layer are untouched.
- ❌ No new database access from the client.
- ❌ No signed-URL or bucket-path logic moved to the frontend.
