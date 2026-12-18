# P3-22 Colombia mapping — recheck report (draft PR #126)

**Checker role:** read-only review of [draft PR #126](https://github.com/gideonblaauw-creator/cth-nexus/pull/126) (`cursor/p3-22-colombia-mapping-02d3`)  
**Reviewed at:** 2026-12-01 (UTC)  
**PR head:** `b3bb79890971b83cf859685062a0d1e175dfe591`  
**Prior checker:** [CHECKER_REPORT.md](./CHECKER_REPORT.md) (draft PR #127, `cursor/p3-22-checker-report`)  
**Checker branch:** `cursor/p3-22-checker-report` (this file)

## Overall verdict: **FAIL**

The fixer cleared the original **FOMIN duplicate**, **GIZ/SECO source URLs**, **`FINISH_PLAN.md` staleness**, and **`verify_colombia_v1_baseline.py`** still passes. The PR **does not pass** because the FOMIN replacement row **`co-mi-banco-bbva-microcredito` conflates Mi Banco Colombia (Credicorp, `mibanco.com.co`) with Fundación Microfinanzas BBVA** — while **`co-bancamia`** already represents the FMBBVA entity in Colombia. That row is also a **commercial microfinance lender miscategorized as `funder`**.

---

## Checklist vs recheck brief

### 1. Each fix from `CHECKER_REPORT.md` resolved — **PARTIAL FAIL**

| Original failure | Status | Evidence |
| --- | --- | --- |
| Duplicate `co-fomin-iadb` vs `co-idb-lab` | **PASS** | `co-fomin-iadb` absent from `actors.json` / `actors.raw.json`; `reapply_p3_22_colombia_actors.py` drops legacy id. |
| Item 2: source URLs / GIZ / SECO / quotes | **PARTIAL** | All nine rows have `geo.source_url`; GIZ `…/worldwide/397.html` and SECO `seco-cooperation.admin.ch/en/colombia` return **200** with Colombia content. `co-corficolombiana` quote still **not** in fetched HTML (see item 3). |
| Item 6: `CANDIDATES.csv` quote sampling | **PARTIAL** | Bancamía uses FMBBVA entity URL + quote verified. Corficolombiana and Banco de Occidente marked `quote_unverified` in CSV (acceptable backlog discipline). Ingested `co-mi-banco-bbva-microcredito` row in CSV **repeats the identity error** (see item 2). |
| Item 8: `FINISH_PLAN.md` snapshot | **PASS** | §1 table: **114** actors; **finance 12**, **funder 10**, **international 12**; pushback section retained. |

**Remaining gap:** FOMIN replacement must be a **valid, distinct `funder`** — not `co-mi-banco-bbva-microcredito`.

---

### 2. `co-mi-banco-bbva-microcredito` entity identity & category — **FAIL**

| Check | Result | Evidence |
| --- | --- | --- |
| Name vs website | **FAIL** | Public name: `Mi Banco (Fundación Microfinanzas BBVA)`; `website` / `geo.source_url`: `https://www.mibanco.com.co/`. |
| Not FMBBVA / not Bancamía | **FAIL** | Homepage HTML (curl, Mozilla UA): **`credicorp` present**; **`bbva`**, **`microfinanzas`**, **`bancam`** absent. FMBBVA’s Colombia microfinance bank is **`co-bancamia`** (`finance`) with source `https://www.fundacionmicrofinanzasbbva.org/entidades/bancamia/`. |
| Category fit | **FAIL** | Actor is a **regulated commercial microfinance bank** (lender), same economic role as `co-bancamia` → belongs in **`finance`**, not grant/capital **`funder`**. |
| Funder floor if row removed | **At risk** | With this row, `co-*` **funder count = 10**. Removing it → **9** unless replaced (e.g. `co-capital-co`, `co-alternativa-colombia`, `co-green-matter-capital` from `CANDIDATES.csv` with verified quotes). |

**Exact fixes:**

1. **Remove** `co-mi-banco-bbva-microcredito` from `p3-22-new-actors.snapshot.json`, `actors.raw.json`, `actors.json`, and `colombia-v1-merge-report.json` `added_ids` / `p3_22_added`.
2. **Ingest one verified funder** from backlog (not FOMIN, not duplicate of `co-idb-lab`, not a commercial bank). Update `CANDIDATES.csv` row 19 to drop the FMBBVA/Mi Banco conflation.
3. Do **not** add `mibanco.com.co` as FMBBVA; optional future row: **MiBanco Colombia (Credicorp)** in **`finance`** only, with Credicorp-sourced quote.

---

### 3. HTTP 200 + category / Colombia support on new-row `source_url` — **FAIL**

Checker: `urllib` GET, `User-Agent: Mozilla/5.0 (compatible; CTH-Checker/1.0)`.

| Actor | `source_url` | HTTP | Quote on page | Colombia / category |
| --- | --- | ---: | --- | --- |
| `co-bancamia` | `…/entidades/bancamia/` | 200 | Yes | Colombia + FMBBVA → **finance** OK |
| `co-banco-caja-social` | bancocajasocial.com | 200 | Yes | Colombia + bank → **finance** OK |
| `co-corficolombiana` | grupoaval …/corficolombiana | 200 | **No** (aria/JS) | Colombia + finance entity → weak quote |
| `co-fondo-accion` | fondoaccion.org | 200 | Yes | Colombian foundation → **funder** OK |
| `co-idb-lab` | idblab.org | 200 | Yes | Innovation funder → **funder** OK |
| `co-mi-banco-bbva-microcredito` | mibanco.com.co | 200 | **No** (JS) | Credicorp bank page → **does not support FMBBVA funder** |
| `co-jica-colombia` | JICA Colombia office | 200 | Yes | **international** OK |
| `co-giz-colombia` | giz.de …/397.html | 200 | Yes | Colombia country page → **international** OK |
| `co-cooperacion-suiza-seco` | seco-cooperation …/colombia | 200 | Yes | **international** OK |

**Fixes:** Replace `co-mi-banco-bbva-microcredito`; optionally refresh Corficolombiana quote from a static HTML source or keep `quote_unverified` **only** in CSV (not in ingested card if quote cannot be verified).

---

### 4. Baseline + helper scripts (side effects) — **PASS**

| Check | Result | Evidence |
| --- | --- | --- |
| `verify_colombia_v1_baseline.py` | **PASS** | Exit 0: `existing ids differing from main: 0` (actors.json, actors.raw.json, geocode-by-id.json); `new rows with street text in public fields: 0`. |
| `preserve_main_existing_actors.py` | **PASS** | Rebuilds `actors.json` as ordered **main** rows + **only** `added_ids` from merge report; does not mutate pre-main ids. |
| `merge_geo_from_live.py` | **PASS** | `skip_p3_22` skips geo merge on `p3_22_added` ids — preserves country-level `source_url` from snapshot through builds. |
| `reapply_p3_22_colombia_actors.py` | **PASS** | Replaces P3-22 block in `actors.raw.json`, strips `co-fomin-iadb`, updates `added_ids` / `p3_22_added`. Scoped to new block only. |
| `build_public_data.py` | **PASS** | `normalize_geo` retains `source_url` (and `city`) on country-precision pins when sanitizing — supports fixer intent without widening street fields. |

---

### 5. PII / secrets / street pins on new rows — **PASS**

| Scan | Result |
| --- | --- |
| Added diff lines for LinkedIn, Drive, Canva, emails | **No matches** in `git diff origin/main...b3bb798` `+` hunks |
| New nine rows | All `geo.precision: "country"`; baseline script: **0** new street text in public fields |
| `CANDIDATES.csv` | Street line for Fondo Acción in **notes** only (not in public bundle) — same as prior checker |

---

### 6. Playwright `eco-co-address` & `eco-d3` — **PASS**

| Test | Result |
| --- | --- |
| `eco-co-address.spec.mjs` | **1 passed** |
| `eco-d3.spec.mjs` | **2 passed** |

**Evidence:** `npx playwright test eco-co-address.spec.mjs eco-d3.spec.mjs` at `b3bb798` with `python3 ops/geo/preview_server.py` — **3/3 passed** (~22s).

---

## Category counts (`co-*` at `b3bb798`)

| Category | Count | ≥10? |
| --- | ---: | --- |
| finance | 12 | yes |
| funder | 10 | yes (includes invalid `co-mi-banco-bbva-microcredito`) |
| international | 12 | yes |
| startup | 0 | n/a (absent, as required) |
| Other 8 categories | 10 each | yes |
| **Total CO** | **114** | |

---

## Summary of required fixes before merge

1. **Drop `co-mi-banco-bbva-microcredito`** and ingest a **real funder** (≥10 funders after change) with correct entity, `source_url`, and verbatim quote — e.g. from `CANDIDATES.csv` (`co-capital-co`, `co-alternativa-colombia`, `co-green-matter-capital`, …), verified via curl.
2. **Align naming:** never label `mibanco.com.co` as Fundación Microfinanzas BBVA; FMBBVA Colombia entity remains **`co-bancamia`**.
3. **Optional:** strengthen `co-corficolombiana` card quote or rely on CSV `quote_unverified` without asserting unverified text on the live card.

---

## Artifacts

- Review target: https://github.com/gideonblaauw-creator/cth-nexus/pull/126 @ `b3bb798`  
- Fixer PR body claims: duplicate removal, source URLs, FINISH_PLAN, Playwright — verified except funder replacement identity.  
- Baseline: `scripts/ecosystem/verify_colombia_v1_baseline.py`  
- Playwright: `static/ecosystem/tests/eco-co-address.spec.mjs`, `eco-d3.spec.mjs`