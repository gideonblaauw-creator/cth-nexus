# P3-22 Colombia mapping — checker report (draft PR #126)

**Checker role:** read-only review of [draft PR #126](https://github.com/gideonblaauw-creator/cth-nexus/pull/126) (`cursor/p3-22-colombia-mapping-02d3`)  
**Reviewed at:** 2026-12-01 (UTC)  
**PR head:** `f413e24bc035bf637ab9578f66f8107872dc2207`  
**Checker branch:** `cursor/p3-22-checker-report` (this file only)

## Overall verdict: **FAIL**

Core data hygiene (no edits to existing rows, category floors, pins, Playwright, PII) is solid. The PR does not pass checker gates on **new-actor URL/source verification**, **duplicate funders (IDB Lab + FOMIN)**, **CSV quote sampling**, and **stale `FINISH_PLAN.md` snapshot numbers** versus the branch’s actual state.

---

## Duplicate verdict

| Pair | Verdict | Evidence |
| --- | --- | --- |
| **`co-idb-lab` vs `co-fomin-iadb`** | **DUPLICATE (same IADB innovation/equity lineage)** | FOMIN (Multilateral Investment Fund) was absorbed into **IDB Lab** (rebrand). Both are listed as separate `co-*` funders in the same PR. IADB institutional pages (e.g. legacy FOMIN URL) are blocked from automated fetch here (HTTP 403) but the naming and descriptions describe the same institution family. **Recommendation:** keep a single funder node (`co-idb-lab`), link the legacy FOMIN URL in notes/evidence if needed, drop `co-fomin-iadb`. |
| **New internationals vs existing CO BID row** | **Not duplicate** | `co-bid-colombia` remains the country IADB representation; new rows are bilateral agencies (JICA, GIZ, Swiss cooperation) — distinct entities. |
| **`co-innpulsa-fondo-innovacion` in `CANDIDATES.csv`** | **Overlap risk (not merged)** | Candidate notes iNNpulsa already on map as accelerator — funder split needs product call (flagged in `STATUS.md`). |

---

## Checklist

### 1. No existing actor row changed versus `main` — **PASS**

| Check | Result | Evidence |
| --- | --- | --- |
| `verify_colombia_v1_baseline.py` | Pass (exit 0) | Output: `existing ids differing from main: 0` for `actors.json`, `actors.raw.json`, `geocode-by-id.json`; `new rows with street text in public fields: 0`. |
| New ids only | 9 additions, 0 removals | `git diff origin/main...origin/cursor/p3-22-colombia-mapping-02d3 --stat` on `static/ecosystem/data/`: +162 `actors.json`, +198 `actors.raw.json` only. |
| New id set | Exactly the P3-22 nine | `co-bancamia`, `co-banco-caja-social`, `co-corficolombiana`, `co-fondo-accion`, `co-idb-lab`, `co-fomin-iadb`, `co-jica-colombia`, `co-giz-colombia`, `co-cooperacion-suiza-seco`. |

---

### 2. Nine new actors — websites, sources, HTTP 200, category support — **FAIL**

Reviewed against `ops/ecosystem/p3-22-new-actors.snapshot.json` and public `actors.json` on the PR branch.

| Actor | Website | Declared / effective source URL | HTTP (checker) | Category support | Notes |
| --- | --- | --- | --- | --- | --- |
| `co-bancamia` | `https://www.bancamia.com.co/` | `https://www.bancamia.com.co/bancamia/` (geo/notes) | 200 / 200 | Partial | Long verbatim quote in card not found on source page in automated HTML fetch (may be stale marketing copy). |
| `co-banco-caja-social` | `https://www.bancocajasocial.com/` | Same as website only | 200 | OK | No separate `geo.source_url` in snapshot. |
| `co-corficolombiana` | `https://www.corficolombiana.com/` | Same as website only | 200 | Weak | Page is JS-heavy; brand string not in initial HTML body (title/meta only). |
| `co-fondo-accion` | `https://fondoaccion.org/` | `https://fondoaccion.org/` | 200 | OK | Homepage quote (“territorios posibles”) found. |
| `co-idb-lab` | `https://www.idblab.org/` | Same as website only | 200 | OK | IDB Lab branding supports `funder`. |
| `co-fomin-iadb` | IADB FOMIN institutional URL | Same as website | **403** (curl + urllib, browser UA) | Unverified | WAF blocks checker; **duplicate org** with `co-idb-lab`. |
| `co-jica-colombia` | JICA Colombia country page | Same (geo `source_url`) | 200 | OK | Colombia cooperation content on page. |
| `co-giz-colombia` | `https://www.giz.de/en/html/index.html` | Global homepage only | 200 | Weak | No Colombia country page URL (Peru map uses `pe-giz` country office page). Colombia mention not in fetched homepage HTML. |
| `co-cooperacion-suiza-seco` | `https://www.eda.admin.ch/bogota` | Same as website | **403** (checker) | Unverified | Swiss FDFA WAF; cannot confirm 200/quote from this environment. |

**Fixes:** Drop or merge FOMIN with IDB Lab; add explicit `geo.source_url` for every new row (not only website); point GIZ/SECO at Colombia-specific official pages; re-harvest quotes where pages no longer contain text; document manual 200 proof if bots are blocked.

---

### 3. Category counts — **PASS**

Counts on PR branch `actors.json` (`co-*` only):

| Category | Count | ≥10? |
| --- | ---: | --- |
| finance | 12 | yes |
| funder | 10 | yes |
| international | 12 | yes |
| startup | **0** | n/a (absent, as required) |
| All other CO categories | 10 each | yes |

CO uses 11 categories (no `startup`); subset matches Peru taxonomy (`pe-*` also uses `startup`, which CO correctly omits).

**Evidence:** Python `Counter` over `id.startswith("co-")` on PR branch data; matches `STATUS.md` table.

---

### 4. No PII / secrets in changed files — **PASS**

| Scan | Result |
| --- | --- |
| `git diff origin/main...origin/cursor/p3-22-colombia-mapping-02d3` for LinkedIn, Drive, Canva, email, phone patterns | **No matches in diff hunks** |
| New nine rows in diff | No `linkedin_*`, street addresses in public `actors.json`, or personal emails in added JSON |

`CANDIDATES.csv` on the PR branch contains a **proposed** street line for Fondo Acción in notes only (not written into `actors.json`); acceptable for backlog CSV.

---

### 5. Pins — **PASS**

All nine new actors: `geo.precision: "country"`, no `geo.address` / top-level `address` in public bundle.

**Evidence:** `verify_colombia_v1_baseline.py` + per-id inspection on PR branch. City shown as actor metadata (`city: "Bogotá"`) but not street-level geo.

---

### 6. `PIN_UPGRADES.csv` & `CANDIDATES.csv` — sample 10 rows — **PARTIAL FAIL**

**`PIN_UPGRADES.csv` (10 rows with non-empty `address_source_url`):** **PASS**  
Sample: banco agrario, Bancóldex, cámaras (Barranquilla, Bucaramanga, Cali, Medellín), Conservation International, Dinero, E2050, FCP Bancóldex — all **HTTP 200**; address text or page content supports harvested `proposed_address` / official site.

**`CANDIDATES.csv` (first 10 data rows):** **FAIL** on quote fidelity / reachability

| Slug | Issue |
| --- | --- |
| `co-bancamia` | 200 but **verbatim quote not found** on `source_url` page body |
| `co-corficolombiana` | 200 but brand quote **not in initial HTML** |
| `co-banco-de-occidente` | **HTTP 403** from checker (site bot wall) |
| Others in sample | 200 + quote OK (e.g. Caja Social, Popular, Scotiabank Colpatria, AV Villas, Bancoomeva, Banco W, Confiar) |

**Fixes:** Re-quote from live pages; fix or drop 403-blocked candidate URLs; treat PIN rows without `address_source_url` as “no harvest yet” (expected) — not failures.

---

### 7. Playwright `eco-co-address` & `eco-d3`; `/ecosystem/` — **PASS**

| Test | Result |
| --- | --- |
| `GET http://127.0.0.1:8797/ecosystem/` | **200** (`python3 ops/geo/preview_server.py`) |
| `eco-co-address.spec.mjs` | **1 passed** |
| `eco-d3.spec.mjs` | **2 passed** |

**Evidence:** `npx playwright test eco-co-address.spec.mjs eco-d3.spec.mjs` after `npm install` + `npx playwright install chromium` in `static/ecosystem/tests/` (3/3 passed, ~27s).

---

### 8. `FINISH_PLAN.md` matches actual state + pushback — **FAIL**

| Requirement | Result |
| --- | --- |
| **Pushback on street-level CO pins** | **PASS** — Job 0 and “Pushback (scope / product)” section present and accurate vs `eco-co-address.spec.mjs`. |
| **Snapshot table matches branch reality** | **FAIL** — §1 table still lists Colombia as **105** actors, **finance 9**, **funder 7**, pre-floor counts. After PR: **114** actors, finance **12**, funder **10**, international **12** (`STATUS.md` is correct; `FINISH_PLAN.md` is stale). |
| **Execution order vs commits** | **PASS** — Deliverables on PR #126 align with §3 ordering (plan, CSVs, actors, STATUS). |

**Fix:** Update §1 comparison table and gap narrative on `FINISH_PLAN.md` to post-P3-22 counts or add “as of merge” column so the plan is not contradictory with `STATUS.md`.

---

## Summary of required fixes before merge

1. Remove **duplicate** `co-fomin-iadb` or merge into **`co-idb-lab`**; recalc funder count (still ≥10 if one removed? — currently 10; would need replacement if at floor).  
2. Complete **source URL + live quote** discipline for all nine actors; fix **GIZ** homepage-only URL; obtain reachable Swiss cooperation source.  
3. Refresh **`CANDIDATES.csv`** quotes where sampling failed (Bancamía, Corficolombiana; resolve Banco de Occidente 403).  
4. **Sync `FINISH_PLAN.md`** numbers with 114-actor / ≥10-category reality while keeping pushback text.

---

## Artifacts

- Review target: https://github.com/gideonblaauw-creator/cth-nexus/pull/126  
- Baseline script: `scripts/ecosystem/verify_colombia_v1_baseline.py`  
- Playwright: `static/ecosystem/tests/eco-co-address.spec.mjs`, `eco-d3.spec.mjs`