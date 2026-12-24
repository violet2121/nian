# Yi Nian Zhi Jian

> A one-person cultivation game for breaking a bad habit — or keeping a good one.

**Yi Nian Zhi Jian** is a lightweight habit tracker. Every urge you resist is a *demon* subdued;
every goal you finish is *cultivation* gained. There are no leaderboards and no social feed — it is
a private practice journal meant to be compared only with your own past.

One codebase, three targets: **H5 / Android App / WeChat Mini Program**.

---

## Features

| Module | What it does |
| --- | --- |
| **Home** | Realm title, consecutive practice days, and goal / demon orbs: tap “+1” for cultivation, tap a demon to log a lapse |
| **Goals & Demons** | Define habits to build and urges to resist, control how many appear on the home screen, built-in templates, long-press to reorder |
| **Practice Log** | Review every +1 / −1 by day, filter by type and name, export as JSON |
| **Monthly Report** | Monthly cultivation and demon counts, longest goal / demon streak, CSV export |
| **Weekly Report** | Seven-day comparison bars, cultivation vs. demon share ring, 24-hour distribution, week paging, and per-week suggestions |
| **Mantras** | Save short reminders to yourself, with custom colors and a reset to built-in ones |
| **Advanced Settings** | Customize realm thresholds and demon tiers; applies to titles and progress immediately after saving |
| **Me / Settings** | Profile and stats, two themes (warm / white-gold), demo mode, cloud backup and sync, full data export / import, feedback, privacy policy and terms |

Demo mode loads sample data for display only — it never touches real records.

---

## Tech Stack

- uni-app + Vue 3 + TypeScript + Pinia
- CSS-variable theme tokens (injected at runtime, so themes are swappable) plus Tailwind utilities
- Charts drawn directly on canvas (bars, ring, 24-hour distribution) — no chart library
- Conditional compilation per platform instead of runtime UA detection
- Local-first storage (records are chunked when large); an optional account adds cloud backup for multi-device sync

---

## Project Layout

```
src/
├─ pages/          thin page shells (routing + theme injection)
├─ components/     feature components; ui/ for shared bits and charts
├─ stores/         Pinia stores: settings / goals / history / cultivation / quotes / theme / auth
├─ logic/          pure logic: realms, reports, demo data, privacy, updates
├─ theme/          skins and CSS-variable injection
├─ utils/          backup, file import/export, canvas, desktop framing
├─ styles/         global styles (page skeleton: n-page / n-header / n-body)
└─ static/         assets shipped with the bundle
design-assets/     design sources excluded from bundling
```

---

## Getting Started

Requires **Node ≥ 22.12**.

```bash
npm ci            # dependencies are locked; prefer ci over install
npm run dev       # H5
npm run dev:app   # App (run on a device via HBuilderX)
npm run dev:mp-weixin
```

Build and checks:

```bash
npm run type-check      # required before committing
npm run build           # H5      → dist/build/h5
npm run build:app       # App     → dist/build/app
npm run build:mp-weixin # Mini Program → dist/build/mp-weixin
```

- H5 output is a static site that can be served by any static host.
- Mini Program output can be imported into WeChat DevTools for preview; publishing and cloud-related
  steps are best done from HBuilderX.
- App output is opened in HBuilderX, cloud-packed, then installed on an Android device.

### Configuration (local)

No real accounts, addresses or keys are stored in the repository — only an empty template, `.env.example`:

```bash
cp .env.example .env.local   # then fill in real values; .env.local is git-ignored
```

`.env.local` holds the contact email, the grayscale allow-list, and the H5 website-app AppID / callback URL.
**Empty values never break the build** — related UI degrades gracefully (e.g. with no contact email, the privacy
page points users to the in-app feedback form instead).

Cloud function keys bypass the frontend entirely and are read from cloud function environment variables
(template: `uniCloud-alipay/cloudfunctions/login/wx.local.example.js`):
`WX_MP_APPID / WX_MP_SECRET`, `WX_APP_APPID / WX_APP_SECRET`, `WX_H5_APPID / WX_H5_SECRET`, `ALLOW_ACCOUNTS`.
In production, configure them in the uniCloud console only; the local `wx.local.js` is for debugging.

> `VITE_*` variables are inlined into frontend bundles (H5 JS, Mini Program package, App assets),
> so they may only hold public-but-uncommitted values. **Never put secrets such as AppSecret there.**

---

## Data & Privacy

- **Local first**: goals, progress, records and settings live on the device and are never uploaded.
- **Backups**: “Export data” produces a single JSON file (goals, progress, settings and records) that
  “Import data” can restore in full; the practice log and monthly report also support plain-text export.
- **Chunked storage**: records are split into chunks past a threshold so a large history cannot exceed
  single-entry storage limits; the app still presents them as one continuous log.
- **Optional account**: signing in is only needed for cloud backup and multi-device sync. Passwords are
  stored as salted hashes, never in plain text.
- Privacy policy and terms of service are available inside the app.

---

## Platform Notes

| Platform | Differences |
| --- | --- |
| **H5** | Uses native document scrolling; on desktop it emulates a centered phone-width viewport tinted with the theme color |
| **App** | File import/export goes through the system file picker (SAF); QR codes can be long-pressed and saved to the gallery |
| **Mini Program** | Charts use `canvas type="2d"` (same-layer rendering so they scroll with the page); avatar and nickname require the privacy authorization flow |

---

## Conventions

- Branch by conditional compilation only (`#ifdef APP-PLUS` / `#ifdef H5` / `#ifdef MP-WEIXIN`).
- Always take colors from theme CSS variables (`--n-accent`, `--n-text`, `--n-secondary`, …).
- All charts go through `getChartCtx()` in `utils/canvas.ts`, which hides per-platform canvas differences.
- Page skeleton is always `.n-page > .n-header + .n-body`, styled in `styles/common.css`.
- Before committing: `npm run type-check` plus all three builds.

---

## License

[AGPL-3.0](./LICENSE): distributing a modified version requires open source, and so does running it as a network service (including the H5 build).
