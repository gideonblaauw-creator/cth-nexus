# P3-22 Colombia mapping — status (1 Dec 2026)

**Branch:** `cursor/p3-22-colombia-mapping-02d3`  
**Draft PR:** #126 (keep draft)

## Fix 2 (recheck 1 Dec 2026)

| Change | Detail |
| --- | --- |
| Removed | `co-mi-banco-bbva-microcredito` — `mibanco.com.co` is MiBanco Colombia (Credicorp), not FMBBVA (`co-bancamia` is the FMBBVA entity). |
| Added | `co-inversor-colombia` — impact investment funder; `source_url` https://www.inversor.org.co/ (HTTP 200); verbatim quote verified in HTML. |
| Corficolombiana | `geo.source_url` → https://www.corficolombiana.com/; card `description` empty (**quote_unverified** — homepage is JS-only, no crawlable quote). |
| CANDIDATES.csv | Row 19 → `co-mibanco-colombia` backlog (finance/Credicorp, do not ingest); `co-inversor-colombia` marked ingested. |
| Tests | `verify_colombia_v1_baseline.py` exit 0; Playwright `eco-co-address` + `eco-d3` — 3/3 passed. |

## Done on this branch

| Step | Artifact / change | Commit |
| --- | --- | --- |
| 1 | `FINISH_PLAN.md` — Peru vs CO gap list, 10 jobs + pushback on street pins | yes |
| 2 | `CANDIDATES.csv` — 12 finance + 12 funder proposals with source quotes | yes |
| 3 | `PIN_UPGRADES.csv` — 79 country-level CO actors; 11 marked `deferred_pr124` | yes |
| 4 | Nine new `co-*` rows in `actors.raw.json` / `actors.json` (no edits to existing ids; dropped duplicate `co-fomin-iadb`; added `co-inversor-colombia`) | yes |
| 5 | `append_p3_22_colombia_actors.py` + `p3-22-new-actors.snapshot.json` | yes |
| 6 | Build slice: spliced public `actors.json` without `merge_geo_from_live` (preserves main geo) | yes |
| 7 | `verify_colombia_v1_baseline.py` — 0 existing diffs; 0 new street text in public fields | yes |
| 8 | Playwright `eco-co-address.spec.mjs`, `eco-d3.spec.mjs` — pass with `ops/geo/preview_server.py` | yes |

## Per-category counts (`co-*` in `actors.json`)

| Category | Before (`main`) | After (this branch) | ≥10 rule |
| --- | ---: | ---: | --- |
| finance | 9 | **12** | met |
| funder | 7 | **10** | met |
| international | 9 | **12** | met |
| All other 8 categories | 10 each | 10 each | met |
| **Total CO actors** | **105** | **114** | +9 net new rows (`co-inversor-colombia` replaces invalid Mi Banco funder row) |

## Pins

| Metric | Before | After | Notes |
| --- | ---: | ---: | --- |
| Address precision | 26 | 26 | No existing-row geo edits |
| Country precision | 79 | 88 | +9 new country-level rows |
| `PIN_UPGRADES.csv` rows with harvested address | — | 30 | Apply via future script / PR #124 overlap |

## Relations

No new verified edges committed (no public quote tied **both** endpoints). Existing 4 CO verified quotes unchanged. Open: energía / capital layer quotes linking Bancóldex ↔ FENOGE ↔ IPSE.

## Open for Gideon (morning review)

1. **Pushback:** Confirm whether Colombia should keep redacting street addresses in the public map (`eco-co-address.spec.mjs`) while Peru shows streets; pin upgrades in `PIN_UPGRADES.csv` + PR #124 wait on that call.
2. **Category taxonomy:** Several `CANDIDATES.csv` funder rows (e.g. iNNpulsa, Fondo Emprender) may overlap accelerator/government roles — confirm before ingesting.
3. **International depth:** New rows (`co-jica-colombia`, `co-giz-colombia`, `co-cooperacion-suiza-seco`) use country-level pins with verified `geo.source_url` (GIZ country page; SECO cooperation portal); city/office quotes still needed for wiki archive.
4. **Corficolombiana quote:** Card quote intentionally empty pending a static official HTML source (`quote_unverified` in CSV).
5. **Wiki archive:** Peru has 281 wiki pages; Colombia still 8 — job 7 in `FINISH_PLAN.md` not started.
6. **Story journey:** No `co-*` in `story-chapters.json` yet.
7. **Do not merge** PR #124 / #125 from this work; use `PIN_UPGRADES.csv` `deferred_pr124` rows as handoff.

## Out of scope (unchanged)

Deploy, Caddy/VPS, Datalab, startup journey UI, merging location-correction PR.