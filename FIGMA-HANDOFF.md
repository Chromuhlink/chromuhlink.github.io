# Figma → `figmog` MCP Handoff Guide (`chromuhlink.github.io`)

This repo is intentionally set up so you can redesign the page freely in **Figma**, sync it, and hand the Figma file URL/name straight back to Tachikoma/Hermes via **`figmog` MCP** (`figmog_open`, `figmog_vars`, `figmog_styles`, `figmog_tree`, `figmog_node`, `figmog_images`) for a clean 1:1 implementation.

---

## 1. Recommended Figma Page & Frame Setup

Create a single Figma page named **`v2-index`** (or whatever you want — just tell me the page name) with these top-level frames:

| Top-Level Frame | Width | Purpose |
|---|---|---|
| `Desktop / 1440` | `1440px` | Main desktop layout (default idle state) |
| `Desktop / Hover State` | `1440px` | Exact styling of an active `[data-super-hover-active]` row (plus any floating preview card / image panel / background shift you want on hover) |
| `Mobile / 390` | `390px` | Phone stacking + spacing |
| `Components` *(optional)* | any | Reusable `WorkRow / Default` & `WorkRow / Active` variants |

> **Tip for `figmog` speed:** Use **Auto Layout** for stacks/rows and name your top frames cleanly (`Header`, `WorkList`, `WorkRow`, `HoverPreview`, `Footer`). `figmog_tree` reads your exact frame hierarchy and Auto Layout padding/gaps directly into CSS Grid/Flexbox.

---

## 2. Figma Variables → CSS Tokens (1:1 Mapping)

If you set up Figma Variables (optional, or just style directly — `figmog_styles` + `figmog_vars` read both), matching these names makes CSS swaps automatic:

| Figma Variable | Current CSS Var | Current Value |
|---|---|---|
| `color/bg` | `--color-bg` | `#f5f4ef` |
| `color/ink` | `--color-ink` | `#0d0d0d` |
| `color/muted` | `--color-muted` | `#585752` |
| `color/rule` | `--color-rule` | `rgba(13,13,13,0.18)` |
| `color/active-bg` | `--color-active-bg` | `#0d0d0d` |
| `color/active-ink` | `--color-active-ink` | `#f5f4ef` |
| `color/active-muted` | `--color-active-muted` | `rgba(245,244,239,0.72)` |

**Typography:** If you use a custom Google Font or self-hosted font in Figma (e.g., Neue Haas, Inter, IBM Plex Mono, Space Mono, Instrument Serif), just use real Text Styles (`Display`, `RowTitle`, `RowDesc`, `MonoMeta`) — `figmog_styles` pulls exact font family, size, weight, tracking, and line-height.

---

## 3. Interaction Hook (`super-hover` v0.2.2, Vendored Locally)

`./super-hover.js` is already vendored right next to `index.html` (zero build step, zero CDN dependency). Any element with `data-super-hover` automatically gets:

- **`[data-super-hover-active]`** attribute toggled on swept hit-test (`sweptHitTest: true` — tracks every row even during fast sweeps or scroll)
- **`superhoverenter` / `superhoverleave`** custom events on `document.body`

So in Figma, if you design:
- **Row inversion / color shift** → show it in `WorkRow / Active`
- **Floating / pinned media preview on hover** → place a frame named `HoverPreview` in `Desktop / Hover State` showing where the preview image/video/caption sits when row `01` is active (we'll wire `superhoverenter` to swap previews per row!)
- **Custom transition feel** → drop a tiny annotation note in Figma (e.g. `"instant snap on enter, 250ms fade on leave"` or `"hard cut 0ms"`)

---

## 4. Current Content Inventory (Easy to Add/Swap)

### Live Items Currently on the Page (`index.html`)
1. **`the equation`** · `2026` · `https://the-equation-cc.netlify.app` — Audio-reactive 3D poster for AceMo + Swami Sound (Fall/Winter 26 Tour)
2. **`glyph-rain`** · `2026` · `https://glyph-rain.netlify.app` — PlayCanvas 3D Gaussian-splat shader effect with live controls & presets
3. **`VID SYNTH`** · `2025` · `https://vid-synth-webapp.vercel.app` — Browser camera theremin and real-time chord synthesizer
4. **`Make It Snap`** · `2025` · `https://make-it-snap.vercel.app` — Timed browser camera game and daily winners gallery

### Other Repo Candidates Ready Whenever You Want to Add Them
- `Overprinter` (dither & grain tool — GitHub repo, needs live deploy URL if you want it interactive)
- `schematic-forge` (schematic drawing generator — GitHub repo)
- `twitter-bookmarks-grid` (infinite pannable masonry grid — GitHub repo)
- `VoiceModulate` (`https://voicemodulator.vercel.app` — live, held off list for now)
- `HyperMedia` (held off until cleaned up)

### Footer Links (Locked to Your Handles)
- X: `https://x.com/0xchromuh`
- Instagram: `https://instagram.com/0xchromuh`
- Are.na: `https://www.are.na/amir-g-aka-chromuh`

---

## 5. How to Hand It Back to Me

When your Figma design is ready:
1. Sync/open the file in Figma (so `figmog` sees the latest revision).
2. Message me: **"Pull the new chromuhlink.github.io design from Figma file `<file name or URL>` (`v2-index` page) via figmog and ship it."**
3. I'll run `figmog_sync` → `figmog_vars` + `figmog_styles` + `figmog_tree` + `figmog_images` (for any thumbnails/assets), rebuild `index.html`, verify desktop + mobile visually, and push straight to `origin/main`.
