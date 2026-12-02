# Air4U compact profile — checker report (PR #128)

**Target PR:** [gideonblaauw-creator/cth-nexus#128](https://github.com/gideonblaauw-creator/cth-nexus/pull/128)  
**Branch under review:** `cursor/air4u-compact-profile-197a`  
**Checker:** read-only Cloud Agent (2 Dec 2026)  
**Evidence branch:** `cursor/air4u-checker-f2a5` (this file + Playwright screenshots only)

## Method

- Reviewed PR diff (4 files, all under `onepagers/sites/air4u/`).
- Served locally at `http://127.0.0.1:8765/s/air4u/index.html` with assets under `/s/air4u/assets/`.
- Playwright (Chromium): EN/ES toggle, console errors, asset HTTP status, layout metrics, full-page screenshots.
- Founder fields cross-checked against [https://air4u.co/sobre-nosotros/](https://air4u.co/sobre-nosotros/) (fetched 2 Dec 2026).

## Criteria (Gideon asks — 2 Dec 2026)

| # | Criterion | Result | Notes |
|---|-----------|--------|-------|
| 1 | Exactly one hero image, top, modest height (~280–340 px desktop); no other large images | **PASS** | Single `.hero-img` (`hero.jpg`); rendered hero height **310 px** at 1280×800. Logo (64 px) and founder avatar (72 px) only; no section background images. |
| 2 | Compact: ~≤1.5 screens at 1280×800; no `[P]`, `[PENDIENTE]`, `pending`, `Portfolio source` filler | **PASS** | `scrollHeight` **1095 px** (EN) / **1086 px** (ES) → **~1.36–1.37×** viewport at 1280×800. Grep on reviewed HTML: no filler tokens. |
| 3 | Air4U logo readable (light card, ≥64 px); CleantechHUB header logo readable | **PASS** | Logo on white `.hero-logo-card`; measured height **64 px**. Header `CleantechHUB` on white `.brand-chip` (12 px, high contrast). |
| 4 | Founder card with photo; name/role/photo from public air4u.co; no personal email/phone/address/Drive/Canva on page | **PASS** | See [Founder verification](#founder-verification). No `mailto:`, phone, Drive, or Canva links in page HTML. LinkedIn public URL only. |
| 5 | EN/ES toggle both ways (Playwright click); no mojibake | **PASS** | ES → EN → ES: headings show Spanish/English content; no `Ã` or `??` in body text. Spanish diacritics render correctly (e.g. *Solución*, *microbiológica*). |
| 6 | Diff only `onepagers/sites/air4u/` (+ PR body); no shared template, other slug, Caddy, secrets | **PASS** | PR files: `index.html` + 3 assets under `onepagers/sites/air4u/`. |
| 7 | No console errors; local assets HTTP 200 | **PASS** | Console errors: **0**. Local assets: `hero.jpg`, `logo-air4u.png`, `team/miguel.png` all **200**. |

## Founder verification

**Source URL:** [https://air4u.co/sobre-nosotros/](https://air4u.co/sobre-nosotros/) — section *Nuestro Equipo*.

**Quoted line (team copy):**

> ¡Hola! Soy Miguel, y me encargo de la **gestión estratégica, administrativa y financiera** de Air4U.

| Field on page | PR value | Verified |
|---------------|----------|----------|
| Name | Miguel Ángel Rozo | **Yes** — heading *Miguel Ángel Rozo* on same page |
| Role (ES) | Fundador · gestión estratégica, administrativa y financiera | **Yes** — matches team copy (founder label added; site does not say “CEO”) |
| Role (EN) | Founder · strategic, administrative & financial leadership | **Yes** — faithful translation of same line |
| Photo | `/s/air4u/assets/team/miguel.png` | **Yes** — SHA-256 identical to `https://air4u.co/wp-content/uploads/2023/04/Miguel-small.png` (`40317d61ade2c5d0b8018caa7579bcade3e6560ff49224f058e4629a0edf38c7`) |

**Privacy:** The public Air4U site footer lists `contacto@air4u.co` and a phone number; **neither appears** on the Nexus one-pager.

## Playwright screenshots (checker-run)

### Desktop 1280×800

| Language | Screenshot |
|----------|------------|
| EN | ![Desktop EN](checker-screenshots/desktop-1280x800-en.png) |
| ES | ![Desktop ES](checker-screenshots/desktop-1280x800-es.png) |

### Mobile 390×844

| Language | Screenshot |
|----------|------------|
| EN | ![Mobile EN](checker-screenshots/mobile-390x844-en.png) |
| ES | ![Mobile ES](checker-screenshots/mobile-390x844-es.png) |

## Automated metrics (local serve)

```json
{
  "desktop_1280x800": {
    "hero_height_px": 310,
    "logo_height_px": 64,
    "scroll_height_px": 1095,
    "viewport_ratio": 1.37
  },
  "toggle_es_en_es": {
    "es_first": "EL PROBLEMA",
    "en_mid": "THE PROBLEM",
    "es_return": "EL PROBLEMA"
  },
  "local_assets": {
    "hero.jpg": 200,
    "logo-air4u.png": 200,
    "team/miguel.png": 200
  },
  "console_errors": 0
}
```

*Note:* Section headings use CSS `text-transform: uppercase`, so Playwright text is uppercase; content toggles correctly.

## Files read (budget)

1. PR diff (via GitHub API)  
2. `onepagers/sites/air4u/index.html` (on PR branch)  
3. This report (new)

No other repo files opened beyond PR metadata.

---

## Overall verdict: **PASS**

PR #128 meets Gideon's compact-profile acceptance lines for the Air4U pilot. Safe to merge from a checker perspective (no deploy performed by this agent).

### Fix list (optional / non-blocking)

- None required for acceptance.
- **Nice-to-have:** At 390×844, `scrollHeight` is ~**1.53–1.55×** viewport (desktop target was ≤1.5× at 1280×800 only).
- **Nice-to-have:** Add trailing newline at end of `index.html` (diff shows `\ No newline at end of file`).