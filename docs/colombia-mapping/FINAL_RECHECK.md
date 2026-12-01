# P3-22 Colombia mapping — final recheck (draft PR #126)

**Checker role:** read-only review (fresh checker, not the maker)  
**Reviewed:** 2026-12-01 (UTC)  
**Target:** [draft PR #126](https://github.com/gideonblaauw-creator/cth-nexus/pull/126) — branch `cursor/p3-22-colombia-mapping-02d3` @ `d8d7524cd23bd489e0398c1c4a524a5229911db8`  
**Prior checker docs:** [RECHECK_REPORT.md](./RECHECK_REPORT.md) (FAIL @ `b3bb798`; Mi Banco funder mis-map)  
**This report:** draft PR #127 — branch `cursor/p3-22-checker-report`

## Overall verdict: **PASS**

Fix 2 at `d8d7524` removes `co-mi-banco-bbva-microcredito`, ingests `co-inversor-colombia`, and documents Corficolombiana `quote_unverified`. All seven final-recheck criteria pass. No blocking fixes before merge review by Gideon (product pushbacks in `STATUS.md` remain informational).

---

## 1. Mi Banco mis-map removed; backlog row — **PASS**

| Check | Result | Evidence |
| --- | --- | --- |
| `co-mi-banco-bbva-microcredito` absent from data | **PASS** | `rg co-mi-banco-bbva-microcredito` under `static/`, `ops/`, snapshot: **no hits**. Only mentions: `STATUS.md`, `CANDIDATES.csv` row 20 note, `reapply_p3_22_colombia_actors.py` legacy drop list. |
| `p3_22_added` ids | **PASS** | `ops/ecosystem/colombia-v1-merge-report.json` → `co-inversor-colombia` present; Mi Banco id **not** in `added_ids` / `p3_22_added`. |
| CANDIDATES MiBanco backlog | **PASS** | Row 19: `co-mibanco-colombia`, **finance**, notes: *Backlog only — not FMBBVA (see co-bancamia); Credicorp microfinance bank; do not ingest in P3-22*. |

---

## 2. `co-inversor-colombia` — **PASS**

| Check | Result | Evidence |
| --- | --- | --- |
| `curl` / HTTP 200 | **PASS** | `GET https://www.inversor.org.co/` with `User-Agent: Mozilla/5.0 (compatible; CTH-Checker/1.0)` → **200**. |
| Verbatim quote in HTML | **PASS** | Full card quote (incl. site spelling *Inverisón*) found in response body at offset ~124429. |
| Entity & category | **PASS** | Actor: `category: funder`; `ecosystem_role` impact investment manager; Colombia pin. |
| No duplicate | **PASS** | Only `co-*` id/name match for `inversor` / *Fondos con Propósito*: **`co-inversor-colombia`** (no second CO actor for same fund). |

---

## 3. `co-corficolombiana` — **PASS**

| Check | Result | Evidence |
| --- | --- | --- |
| Source URL 200 | **PASS** | `https://www.corficolombiana.com/` → **200** (UA as above). |
| Empty description documented | **PASS** | `actors.json` / snapshot: `card.description: ""`; notes `quote_unverified`; `CANDIDATES.csv` row 9: *quote_unverified; ingested card quote empty; corficolombiana.com is JS-only*. |

---

## 4. All nine new P3-22 rows — **PASS**

Ids: `co-bancamia`, `co-banco-caja-social`, `co-corficolombiana`, `co-fondo-accion`, `co-idb-lab`, `co-inversor-colombia`, `co-jica-colombia`, `co-giz-colombia`, `co-cooperacion-suiza-seco`.

| Check | Result | Evidence |
| --- | --- | --- |
| Each `geo.source_url` HTTP 200 | **PASS** | Scripted GET for all nine → **200**. |
| Country-level pin | **PASS** | All nine: `geo.precision: "country"`; `city` set, no `geo.address` on new rows. |
| No street text in public bundle | **PASS** | `verify_colombia_v1_baseline.py`: *new rows with street text in public fields: 0*. |
| No PII / LinkedIn / Drive / Canva | **PASS** | `git diff origin/main...d8d7524` `+` hunks on `actors.json` / `actors.raw.json`: **no** `linkedin`, `drive.google`, `canva.com`, or email patterns. |

---

## 5. Category counts — **PASS**

Source: `actors.json`, all `co-*` @ `d8d7524`.

| Metric | Value | Required | |
| --- | ---: | --- | --- |
| **Total** | **114** | 114 | met |
| finance | 12 | 12 | met |
| funder | 10 | 10 | met |
| international | 12 | 12 | met |
| Other 8 categories | 10 each | ≥10 | met |
| startup | 0 | none | met |

---

## 6. Baseline script & Playwright — **PASS**

| Check | Result | Evidence |
| --- | --- | --- |
| `verify_colombia_v1_baseline.py` | **PASS** | Exit **0**: `existing ids differing from main: 0` (actors.json, actors.raw.json, geocode-by-id.json); `new rows with street text in public fields: 0`. |
| `eco-co-address.spec.mjs` | **PASS** | `static/ecosystem/tests/` + `npm ci`, `npx playwright install chromium`, `python3 ops/geo/preview_server.py` (8797) → **1 passed** (~10.2s). |
| `eco-d3.spec.mjs` | **PASS** | Same run → **2 passed** (~10.4s). **3/3** total (~21.0s). |

---

## 7. `FINISH_PLAN.md` & `STATUS.md` vs repo — **PASS**

| Doc claim | Actual @ `d8d7524` | Match |
| --- | --- | --- |
| 114 CO actors; finance 12, funder 10, international 12 | Count script above | yes |
| Fix 2: Mi Banco out, Inversor in | Merge report `p3_22_added` | yes |
| 9 net new rows; no `startup` | Diff adds 9 `co-*` ids; startup count 0 | yes |
| Geo: 26 address / 88 country pins | Computed: address **26**, country **88**, city **0** | yes |
| `PIN_UPGRADES.csv` 79 CO actors | 79 data rows (+ header) | yes |
| Tests / baseline cited | Re-run matches STATUS | yes |

---

## Remaining fixes

**None blocking** for P3-22 data integrity on PR #126.

Informational (already in STATUS / FINISH_PLAN — not failures):

- Street-pin product policy vs Peru (Job 0 pushback).
- Wiki / story / relations depth; Corficolombiana static quote if desired later.
- Optional future `co-mibanco-colombia` (finance / Credicorp) only after separate verification.

---

## Artifacts

- Review commit: `d8d7524` — *fix(P3-22): drop Mi Banco funder mis-map; add Inversor Colombia*
- Baseline: `python3 scripts/ecosystem/verify_colombia_v1_baseline.py`
- Playwright: `static/ecosystem/tests/eco-co-address.spec.mjs`, `eco-d3.spec.mjs`
- Prior FAIL: [RECHECK_REPORT.md](./RECHECK_REPORT.md) @ `b3bb798`

---

## Five-line summary for Gideon

1. **PASS** — PR #126 @ `d8d7524` clears the prior FAIL: invalid `co-mi-banco-bbva-microcredito` is gone; `co-inversor-colombia` is the replacement **funder** with HTTP 200 and a verbatim homepage quote.
2. **114** Colombia actors: every category ≥10; **finance 12**, **funder 10**, **international 12**; no `startup` category.
3. All **nine** P3-22 rows use **country-level** pins, living **`source_url` (200)**, and no street/PII/social links in the public bundle.
4. **Regression guard:** baseline script reports **0** edits to pre-existing `co-*` rows; Playwright **eco-co-address** + **eco-d3** **3/3** pass on this VM.
5. **Your call unchanged:** CO street redaction vs Peru, PR #124 pin batch, wiki/story depth, and optional Corficolombiana quote — documented in `STATUS.md`, not blockers for this draft.