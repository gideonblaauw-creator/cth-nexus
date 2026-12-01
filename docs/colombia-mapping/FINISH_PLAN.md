# Colombia ecosystem mapping — finish plan (P3-22)

**Audience:** Gideon Blaauw (CleantechHUB)  
**Model:** Peru map (`pe-*` actors, story, wiki, relations) on `nexus.cleantechhub.net/ecosystem/`  
**Baseline date:** 19 Nov 2026 (updated against `main` on 1 Dec 2026)  
**Related drafts (do not merge here):** PR #124 existing-actor location corrections; PR #125 `exports/nexus-co-cities.csv`

## 1. Snapshot comparison (Peru vs Colombia)

| Dimension | Peru (done) | Colombia (now) | Gap |
| --- | ---: | ---: | --- |
| Actor rows (`pe-*` / `co-*`) | 296 | 114 | Depth and redundancy below Peru (P3-22 fix 2: `co-inversor-colombia` in, invalid Mi Banco funder out) |
| Categories used (no `startup` on CO list) | 12 incl. `startup` (6) | 11 (no `startup`) | CO list is capped ~10/field; Peru scales by sector |
| Actors per category (min / max) | 4 media / 84 corporate | 10 min per CO category | P3-22 floor met: **finance 12**, **funder 10**, **international 12** |
| Geo `address` pins | 97 | 26 | **88** CO pins `precision: country` only (incl. +9 P3-22) |
| Geo `city` pins | 32 | 0 | CO lacks city-tier pins where street unknown |
| Wiki archive (`docs/wiki/ecosystem-actors/`) | 281 pages | 8 stubs | No CO actor archive parity |
| Graph relations touching country | 79 (PE) | 10 (CO) | 4 CO edges with public quote evidence |
| Policy nodes in `policies.json` | Many PE (+ SV) | 18 CO rows | CO policy layer exists; link density low |
| Story / journey (`story-chapters.json`) | PE-led chapters | No `co-*` in story graph | CO invisible in journey constellations |
| UI filters (`ecosystem.mjs`) | Same chips for all countries | Same chips | CO works in filter UX; data thin |
| Public street text on map | PE shows verified street in popup | CO **hides** street in popup (`eco-co-address.spec.mjs`) | Product policy diverges from Peru |
| PDF / directorio artefacts | e.g. ProInnóvate incubadora PDF in relation evidence | Fenoge FAQ + IPSE PDF in CO edges only | Few CO citable PDFs wired into relations |
| Card fields (`card.*`, founding year) | Rich wiki merge | Short one-line roles | CO cards need wiki/build pass |

**Pushback (scope / product)**

**Job 0 — Push back on street-level CO pins in `actors.json` until map policy aligns with Peru.**  
PR #124 proposes verified street geocodes for 11 CO corporates. Acceptance check: Gideon signs whether Colombia popups should continue to **redact** street text (current Playwright contract) or Peru-style address display; until then, land pin upgrades only in draft geocode payloads (`PIN_UPGRADES.csv`, PR #124), not as a silent “done” mapping milestone.

## 2. Numbered jobs and acceptance checks

1. **Category floor (≥10 per category, no `startup` category)** — Add verified `co-*` rows only in shortfall categories (`finance`, `funder`); optionally buffer `international`.  
   **Acceptance:** Script or manual count shows ≥10 actors per non-startup category in `actors.json`.

2. **Candidate backlog** — Maintain `CANDIDATES.csv` with ≥12 proposed rows per category still below 10 (finance, funder).  
   **Acceptance:** CSV has 12+ slugs each for finance and funder; each row has official `website`, `source_url`, and `verbatim_source_quote`.

3. **New rows only** — Append to `actors.raw.json` / regenerate `actors.json`; never mutate existing `co-*` rows (checker regression on #123).  
   **Acceptance:** `git diff` shows additions only for new ids; `verify_colombia_v1_baseline.py` passes on added set.

4. **Pin honesty** — Country-level pin when no official street; flag in `PIN_UPGRADES.csv` when a public page states an address.  
   **Acceptance:** Every country-only CO pin appears in `PIN_UPGRADES.csv` or is marked `deferred_pr124`.

5. **Apply PR #124 pin batch separately** — Do not duplicate the 11 ids in PR #124.  
   **Acceptance:** `PIN_UPGRADES.csv` notes `deferred_pr124` for those slugs.

6. **Relations with evidence** — Add edges only with verbatim quote + `source_url`; sync `graph_relation_evidence.json`.  
   **Acceptance:** `verify_relation_quotes.py` passes for new CO edges.

7. **Wiki archive parity (stretch)** — One markdown page per priority CO actor under `docs/wiki/ecosystem-actors/colombia/` (Peru pattern).  
   **Acceptance:** Count ≥50 pages or prioritised sector list signed by Gideon.

8. **Story integration (stretch)** — Include `co-*` in `story-chapters.json` where chapters already reference finance/policy.  
   **Acceptance:** Journey spec lists ≥1 CO pin in a Colombia-focused chapter scene.

9. **Build and UI smoke** — Run ecosystem public build and Playwright specs touching CO.  
   **Acceptance:** `build_public_data.py` succeeds; `eco-co-address.spec.mjs` and `eco-d3.spec.mjs` pass.

10. **BookStack publish (out of overnight scope)** — Peru uses `publish_ecosystem_actors_bookstack.py`; CO not wired.  
    **Acceptance:** Documented in STATUS; run only after wiki archive exists.

## 3. Execution order (this PR)

1. Commit `FINISH_PLAN.md` (this file).  
2. Commit `CANDIDATES.csv`.  
3. Commit `PIN_UPGRADES.csv`.  
4. Commit new actor snapshot + raw/json regenerate.  
5. Commit relation evidence (if any new quotes).  
6. Commit `STATUS.md` after build/tests.

## 4. Out of scope (per ticket)

Startup journey, Datalab, design/CSS changes, Caddy/VPS deploy, merging PR #124/#125, Drive/Canva imports.