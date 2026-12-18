# Matchmaking Research & Nexus Integration Plan

**Audience:** Gideon Blaauw · Nexus / Origo Desk  
**Authoring agent:** Cursor Cloud (ASD-STE100)  
**Verification snapshot:** 2026-12-18 (UTC) — GitHub metadata via `api.github.com`; Reddit URLs live-verified; X handles/followers/posts via **X Desk** (`/cursor/stores/bot/matchmaking-x-research.md`, 14 official handles, 67 cited `https://x.com/i/status/...` URLs); Impact Summit baseline from `https://cleantechhub.net/impactsummit/` (87 209 bytes, single-page app).

---

## Executive summary

CleantechHUB’s **Impact Value Marketplace** (`cleantechhub.net/impactsummit/`) is a strong **event-mode UX prototype**: taxonomy-based offer↔need matching, D3 constellation graph, Zoom room assignment, and lightweight “next step” logging. It is **not** production-grade for Nexus scale: participant PII is embedded in public HTML, there is no authenticated identity, no double opt-in, and persistence is browser `localStorage` plus a best-effort Google Apps Script queue.

**Push-back (explicit):** There is **no** high-star, turnkey OSS repo whose *primary* purpose is startup↔investor↔mentor matchmaking with double opt-in. X Desk found **no dedicated OSS startup–investor or mentor-matchmaking repo with meaningful X discussion**—only feature fragments across events, marketplaces, forums, and recommenders.

**Recommendation (Gideon steer — avoid “everything-app” slop):** Ship **one shared Nexus core** (actors, `CT-*`, Appwrite auth, consent, zero public PII) plus **Lane 4 Event mode** (Impact Summit port) first, then **one** always-on lane (B2B, Mentor, Angel, or Ecosystem)—not all lanes at once.

**Licence/product caveats (X-verified):** Cal.com **production** code went **closed source April 2026**; [`calcom/cal.diy`](https://github.com/calcom/cal.diy) is MIT but labelled **personal, non-production**. Sharetribe’s current product is **hosted SaaS** (legacy OSS archived; not confirmed OSS on X). **Indico** had **IGF 2026 registration outages** and **no verified official X handle**. **Cocorico** has **no verified X presence** for the marketplace project.

---

## Part 1 — Baseline audit: Impact Summit (`cleantechhub.net/impactsummit/`)

### 1.1 Architecture & stack

| Layer | Implementation |
|--------|----------------|
| Delivery | Single HTML document (~87 KB); no separate JS bundle |
| UI framework | Vanilla JS + CSS (Inter / Space Mono) |
| Visualization | **D3 v7.9.0** (force/graph constellation), **Chart.js v4.5.1** (room distribution) |
| CDN deps | `cdn.jsdelivr.net` (D3, Chart.js), Google Fonts |
| Backend | **None** in-page; optional **Google Apps Script** web app (`ENDPOINT_URL` POST) |
| Client storage | `localStorage` keys: `impact_summit_sync_queue_v1`, `impact_summit_commits_v1`, `impact_summit_walkins_v1` |

### 1.2 Navigation views (6 tabs)

| # | View ID | Purpose |
|---|---------|---------|
| 1 | `inicio` | Hero, live KPIs, 5 thematic **Zoom rooms** |
| 2 | `perfil` | Select participant, edit presence, jump to matches/graph |
| 3 | `mercado` | Filterable **live directory** (room, search, present-only) + LinkedIn links |
| 4 | `grafo` | **D3 constellation**; node inspector with top matches; PNG/SVG export |
| 5 | `matches` | **Synergy matrix** (offer↔need pairs, score %, filters) |
| 6 | `accion` | **Commitments log** + room chart + CSV exports |

### 1.3 Participant roles & data model

**Roles (implicit):** General attendee / entrepreneur; no RBAC (staff vs participant vs investor). Everyone can toggle presence, add walk-ins, and log commitments.

**Core participant record** (inlined `BASE_DATA` + walk-ins):

```text
{
  id, name, org, role, country,
  sector,                    // single select (Spanish labels)
  offers: string[],          // controlled vocabulary
  needs: string[],
  line,                       // free-text intent (max ~240 in express form)
  linkedin,                   // URL (PII)
  present: boolean
}
```

**Derived fields:** `roomId` from `assignRoom(p)` (keyword + sector heuristics).

**Commitment record** (`commits`):

```text
{ orgA, orgB, bridge, type, note, time }
```

**Sync envelope** (queued to Apps Script):

```text
{ event_id, type, actor_id, target_id, payload }
```

Event types observed: `presence_update`, `participant_upsert`, `connection_upsert`.

### 1.4 Matching & scoring algorithm

**Compatibility (`compat(offers, needs)`):**

- Exact string match on offer/need labels → weight 28.
- Soft rules: Distribución ↔ Clientes/Proveedores; Proveedores ↔ Clientes/Distribución → weight 26.

**Pair score (`computeMatch(a,b)`):**

- No match if neither direction has compat hits.
- `score = min(99, round(58 + (ab?18:0) + (ba?18:0) + (isDouble?5:0)))`.
- `isDouble` = both A offers meet B needs **and** B offers meet A needs.
- Human-readable `bridge` via `shortCat()` on first compat pair.

**Global match list (`getGlobalMatches`):**

- For each participant, keep top **3** scored pairs; dedupe by sorted pair id; sort descending by score.
- **Not** full pairwise ranking; capped for performance/UI.

**Filters on matches view:** all, double-way, finance, tech, market (string rules on `bridge`).

### 1.5 Room / slot scheduling

**Five Zoom thematic rooms** (`ROOMS`): Bionegocios, Tecnología, Inversión, Asesoría, Alianzas.

`assignRoom(p)` scans lowercase concatenation of `sector`, offers, needs, `line` for keywords (e.g. `preseed`, `agrosenser`, `legal`) and sector families—**deterministic routing**, not calendar slots.

**No** built-in 1:1 time-slot booking; commitment types include “Reunión virtual de 15 min” as a **label only** (no calendar integration).

### 1.6 Sync & storage mechanism

| Data | Where it lives | Durability |
|------|----------------|------------|
| 70+ seed participants | **Embedded JSON in HTML** | Public; updates require redeploy |
| Walk-ins | `localStorage` + optional `participant_upsert` sync | Per-browser |
| Commitments | `localStorage` + optional `connection_upsert` sync | Per-browser |
| Outbox | `impact_summit_sync_queue_v1` | Per-browser |
| Remote | `POST` to Apps Script (`mode: 'no-cors'`) | Fire-and-forget; cannot read response |

On load: `renderAll()` → `flushQueue(false)`; `online` event retries queue.

### 1.7 Strengths (keep for Nexus)

- **Offer / need taxonomy** is understandable to non-technical users and maps cleanly to CleantechHUB programs.
- **Double-way synergy** flag mirrors investor–startup “mutual fit” language.
- **Constellation graph** is compelling for ecosystem storytelling (aligns with `static/ecosystem/` D3 patterns).
- **Express registration** + presence toggle works well for **live event ops**.
- **CSV exports** for directory, commitments, per-participant connection counts—good staff analytics seed.

### 1.8 Gaps at Nexus scale

| Gap | Risk |
|-----|------|
| **PII in public HTML** | Names, roles, LinkedIn URLs downloadable by anyone |
| **No authentication** | Anyone can mark presence, add fake walk-ins, log commitments |
| **No double opt-in** | Matches are **suggested**, not consented chat/intro requests |
| **No multi-tenant / multi-event** | Single summit dataset; always-on portfolio matching unsupported |
| **No link to Nexus entities** | No `CT-*` codes, `/s/<slug>`, program filters |
| **Weak persistence** | `localStorage` + opaque Apps Script; no audit trail |
| **`no-cors` POST** | Cannot confirm sync success; ops blind spots |
| **LinkedIn-centric contact** | Conflicts with Nexus goal: no personal emails/phones on public pages |

**Baseline verdict:** Excellent **event-day command center**; requires **auth + Appwrite + public/private split** before Nexus production.
## Part 2 — Top 10 open-source repositories (Innovation & Entrepreneurship)

### 2.0 Matching lanes matrix (Gideon requirement)

Nexus matchmaking is **five lanes**, not one mega-product. Each OSS project below is tagged with lanes it **actually** serves—and lanes it **does not**.

| Lane | ID | What it is | Nexus must own (not delegated to OSS wholesale) |
|------|-----|------------|--------------------------------------------------|
| **Angel ↔ Founder** | **L1** | Deal flow, stage/sector thesis, gated investor directory, warm double opt-in, confidentiality | Investor eligibility, NDA tiers, cap-table sensitivity |
| **B2B / Corporate ↔ Startup** | **L2** | Pilots, procurement, challenge briefs, buyer↔vendor discovery | CT taxonomy fit, program-specific briefs |
| **Mentor ↔ Mentee** | **L3** | Cohort programs, expertise tags, recurring 1:1 scheduling | CTH mentor roster + program calendar |
| **Event / Summit** | **L4** | Time-boxed burst: rooms, presence, walk-ins, constellation, exports | Impact Summit parity + Nexus branding |
| **Ecosystem / Grant / Funder ↔ Project** | **L5** | Consortium discovery, participatory challenges, public-good matching | Grant catalog + `static/ecosystem/` actors |

```text
                    Shared Nexus core (all lanes)
    ┌──────────────────────────────────────────────────┐
    │ Actor IDs · CT-* taxonomy · Appwrite auth        │
    │ Double-opt-in consent · zero PII on public HTML   │
    └─────────┬─────────┬─────────┬─────────┬──────────┘
              │         │         │         │
         L1 Angel   L2 B2B    L3 Mentor  L4 Event   L5 Ecosystem
              │         │         │         │         │
         (custom)   Mercur/    Discourse/ Impact   Decidim/
                    Bagisto    Forem      Summit   challenges
```

### 2.1 Method & rubric

**Search scope:** `api.github.com/repos/...` (18 Dec 2026), live Reddit threads, X Desk read-only research ([`matchmaking-x-research.md`](/cursor/stores/bot/matchmaking-x-research.md)), [instances.mobilizon.org/stats](https://instances.mobilizon.org/stats) for Mobilizon federation.

**Weighted rubric (100 points):**

| Criterion | Weight | Notes |
|-----------|--------|-------|
| GitHub stars & repo health | **25%** | Stars, last push, archived flag |
| Tangible matchmaking successes | **30%** | Production events, marketplaces, participation scale |
| Reddit & **X** community reviews / followers | **20%** | Verified Reddit URL + official X handle, follower count, cited posts |
| Lane fit & Nexus reusability | **25%** | Maps to **one** lane clearly; self-host; licence |

**Dropped from Top 10:** repos with **0 stars**, **dormant** maintenance, or **no licence**—see §2.6.

### 2.2 Ranked comparison table (Top 10)

| Rank | Project | **Lanes (fit / NOT)** | GH / Framagit ★ | Licence | Last activity (UTC) | Stack | Reddit (verified) | X: handle (followers) | Cited X (verified) | Tangible successes | Score† |
|------|---------|------------------------|-----------------|---------|---------------------|-------|-------------------|-------------------------|---------------------|-------------------|--------|
| 1 | [mercurjs/mercur](https://github.com/mercurjs/mercur) | **L2** ✓ · L1 ✗ L3 ✗ L4 ✗ L5 ~ | **1 953** | MIT | 2026-12-18 | TypeScript | [r/medusajs — Mercur](https://www.reddit.com/r/medusajs/comments/1isew8p/mercur_open_source_marketplace_platform_to_build/) | @Mercurjs (**195**) | [Montelink advisor marketplace](https://x.com/i/status/2115352882807808106) | Montelink 1:1 consultations; B2B agri marketplace 30k+ farms ([load test](https://x.com/i/status/2132762604108193869)) | **88** |
| 2 | [bagisto/bagisto](https://github.com/bagisto/bagisto) | **L2** ✓ · L1 ✗ L3 ✗ L4 ✗ L5 ✗ | **28 570** | MIT | 2026-12-18 | PHP/Laravel | [r/ecommerce — Bagisto multi-vendor](https://www.reddit.com/r/ecommerce/comments/1pn76ay/any_recommendations_for_a_self_hosted_open_source/) | @BagistoShop (**1 187**) | [OSS marketplace recommendation](https://x.com/i/status/2117384457858453913) | Multi-vendor marketplace + payouts ([commission](https://x.com/i/status/2132360282681094366)) | **86** |
| 3 | [pretalx/pretalx](https://github.com/pretalx/pretalx) | **L4** ✓ · L1–L3 ✗ L5 ✗ | **966** | AGPL-3.0 | 2026-12-17 | Python | [r/selfhosted — pretalx CfP](https://www.reddit.com/r/selfhosted/comments/1w3cv46/abstract_management_software_that_doesnt_force/) | @pretalx (**304**) | [DevOpsDays → Pretalx+Pretix](https://x.com/i/status/2131092761084403881) | BSidesLDN/SF ([schedule](https://x.com/i/status/2128047770015617240), [CFP](https://x.com/i/status/2119905046758310087)) | **85** |
| 4 | [pretix/pretix](https://github.com/pretix/pretix) | **L4** ✓ · L1–L3 ✗ L5 ✗ | **2 599** | AGPL-3.0‡ | 2026-12-18 | Python | [r/EventProduction — pretalx/pretix](https://www.reddit.com/r/EventProduction/comments/1qohiuv/alternatives_to_cvent/) | @pretixeu (**747**) | [OSS Eventbrite alternative](https://x.com/i/status/2123466619477221810) | Door scan/check-in ([80-person event](https://x.com/i/status/2128432154434801889)) | **84** |
| 5 | [fossasia/eventyay](https://github.com/fossasia/eventyay) | **L4** ✓ · L1–L3 ✗ L5 ✗ | **1 764** | *(see repo)* | 2026-12-18 | Python/Vue | [r/selfhosted — FOSSASIA Open Event](https://www.reddit.com/r/selfhosted/comments/13eewub/selfhosted_open_source_software_for_event/) | @eventyay (**512**); @fossasia (**7 917**) | [Contributor merge](https://x.com/i/status/2126936825684279657) | Devcon 8 showcase ([post](https://x.com/i/status/2117596881505415582)) | **81** |
| 6 | [discourse/discourse](https://github.com/discourse/discourse) | **L3** ✓ · L4 ~ · L1 ✗ L2 ✗ | **48 206** | GPL-2.0 | 2026-12-18 | Ruby | [r/selfhosted — Discourse](https://www.reddit.com/r/selfhosted/comments/k6e42i/self_hosted_open_source_forum_systems/) | @discourse (**11 849**) | [Best OSS forum](https://x.com/i/status/2120554737179275694) | Mentor/cohort communities; A/V rooms ([post](https://x.com/i/status/2128622597881409821)) | **80** |
| 7 | [forem/forem](https://github.com/forem/forem) | **L3** ✓ · L1 ✗ L2 ✗ L4 ✗ | **22 850** | AGPL-3.0 | 2026-12-18 | Ruby/Preact | [r/selfhosted — Forem](https://www.reddit.com/r/selfhosted/comments/pb000a/is_there_any_selfhosted_private_community_software/) | @forem (**5 781**) | [Maintainer merge](https://x.com/i/status/2130156638028042313) | DEV communities; peer networking ([post](https://x.com/i/status/2122974926114271396)) | **79** |
| 8 | [gorse-io/gorse](https://github.com/gorse-io/gorse) | **Engine** for L1–L3 · not a lane UI | **9 963** | Apache-2.0 | 2026-12-18 | Go | [r/BestGitHubRepos — Gorse](https://www.reddit.com/r/BestGitHubRepos/comments/1wy5jxf/gorse_an_opensource_recommender_system_written_in/) | @gorse_io (**98**) | [v0.5 release](https://x.com/i/status/2003131542365999544) | REST recommender behind Nexus scoring v2 | **77** |
| 9 | [decidim/decidim](https://github.com/decidim/decidim) | **L5** ✓ · L1–L4 ✗ | **1 874** | AGPL-3.0 | 2026-12-18 | Ruby | [r/selfhosted — Decidim](https://www.reddit.com/r/selfhosted/comments/l1an1t/electionvote_service/) | @decidim_org (**4 537**) | [Barcelona participatory budget](https://x.com/i/status/2127746835909324874) | Brasil Participativo ([post](https://x.com/i/status/2122864051709755830)); NYC MoU 2026 ([post](https://x.com/i/status/2115195565755731973)) | **76** |
| 10 | [calcom/cal.diy](https://github.com/calcom/cal.diy) | **L1/L3 adjunct** (scheduling) · not discovery | **50 938** | MIT† | 2026-11-13 | TypeScript | [r/selfhosted — cal.com](https://www.reddit.com/r/selfhosted/comments/1bvn4vw/anyone_use_calcom_selfhosted_for_scheduling_and/) | @calcom (**19 164**) | [April 2026 fork caveat](https://x.com/i/status/2131247605258875232) | Post-accept 1:1 slots; †non-production fork ([post](https://x.com/i/status/2131016112636653996)) | **72** |

‡Pretix AGPL-3.0 per project docs; GitHub API returns `NOASSERTION`.  
†Cal.com commercial production **closed April 2026**; `cal.diy` README: personal non-production use.

### 2.3 Verified product & licence caveats (X Desk)

| Project | Caveat |
|---------|--------|
| **Cal.com / cal.diy** | Production codebase **closed source April 2026**; MIT fork **non-production** ([thread](https://x.com/i/status/2131247605258875232), [README concern](https://x.com/i/status/2131016112636653996)). |
| **Sharetribe** | X: **hosted marketplace SaaS**; `sharetribe/sharetribe` **2 451** ★; OSS status of current product **unconfirmed**. |
| **Indico** | **IGF 2026** registration failures ([IGF](https://x.com/i/status/2131314309842018481)); **no verified official X handle**. |
| **Cocorico** | **No verified X presence** for marketplace project. |
| **Open Collective** | @opencollect (**13 226** followers): donations, **not** matchmaking—excluded from Top 10. |

### 2.4 Per-repo cards (steal / avoid / lanes)

#### 1 — Mercur — **L2**

- **Steal:** Service marketplaces (advisor bookings) without platform take-rate framing on X.
- **Avoid:** Full SKU commerce if Nexus only needs intro workflow.
- **X:** https://x.com/i/status/2115718780970041775

#### 2 — Bagisto — **L2**

- **Steal:** Multi-vendor payouts/commissions for regional cleantech marketplaces.
- **Avoid:** Catalog-first when relationship-first matching is the goal.
- **X:** https://x.com/i/status/2133844752642814143

#### 3 — Pretalx — **L4**

- **Steal:** CfP → schedule continuity; attendee “star session” UX.
- **Avoid:** Attendee↔attendee matching; organiser learning curve ([post](https://x.com/i/status/2118325367727427706)).
- **X:** https://x.com/i/status/2131092761084403881

#### 4 — Pretix — **L4**

- **Steal:** Check-in scanning with Pretalx for CLAC-style summits.
- **Avoid:** Unpatched CVE exposure ([claim](https://x.com/i/status/2114254633577353368)—verify before prod).
- **X:** https://x.com/i/status/2127819784351830087

#### 5 — Eventyay — **L4**

- **Steal:** FOSSASIA-maintained Django/Vue event stack.
- **Avoid:** Thin organiser review signal on X (contributor-heavy).
- **X:** https://x.com/i/status/2131457000517284103

#### 6 — Discourse — **L3**

- **Steal:** Gated mentor categories, trust levels, live rooms.
- **Avoid:** Replacing Appwrite intro consent; spam ops ([post](https://x.com/i/status/2128874786562466031)).
- **X:** https://x.com/i/status/2132997590937411770

#### 7 — Forem — **L3**

- **Steal:** Branded startup communities; responsive maintainers.
- **Avoid:** AGPL obligations; not L1 confidentiality.
- **X:** https://x.com/i/status/2132912788108623882

#### 8 — Gorse — **engine**

- **Steal:** REST recommendations atop Nexus interaction logs.
- **Avoid:** Opaque scores without taxonomy explainability.
- **X:** https://x.com/i/status/2103808095474643229

#### 9 — Decidim — **L5**

- **Steal:** Participatory challenges and budgeting at scale.
- **Avoid:** Angel/B2B deal flow; institutional politics ([critique](https://x.com/i/status/2115038395902935213)).
- **X:** https://x.com/i/status/2127033428428411022

#### 10 — cal.diy — **L1/L3 scheduling**

- **Steal:** Calendar slots after Appwrite accept.
- **Avoid:** Production scheduling without licence review ([contributor post](https://x.com/i/status/2132403523476418667)).
- **X:** https://x.com/i/status/2131247605258875232

### 2.5 Mobilizon & Open Match (honourable — not Top 10)

| Project | Notes |
|---------|--------|
| [kaihuri/mobilizon](https://framagit.org/kaihuri/mobilizon) | **163** Framagit ★ (activity **2026-12-18**); **481 828** federated events ([stats](https://instances.mobilizon.org/stats)); @JoinMobilizon (**940**) — [recommend](https://x.com/i/status/2124962654209155212). Fits **L4** discovery, not L1/L2. |
| [googleforgames/open-match](https://github.com/googleforgames/open-match) | **3 429** ★; K8s matcher ([r/gamedev](https://www.reddit.com/r/gamedev/comments/9etg3y/open_source_matchmaker_framework_from_google/)); alternative to Gorse for custom functions. |

### 2.6 Notable exclusions & small event prototypes

| Repo | Reason |
|------|--------|
| [VheissuLabs/MeetMe](https://github.com/VheissuLabs/MeetMe) | **0** ★ — **Small Event Prototype** for L4 UX ([r/laravel](https://www.reddit.com/r/laravel/comments/1v5e88l/meetme/)). |
| [aiDotEngineer/network](https://github.com/aiDotEngineer/network) | **85** ★, dormant **2023**, **no licence**. |
| [indico/indico](https://github.com/indico/indico) | IGF 2026 outages + no official X. |
| [humhub/humhub](https://github.com/humhub/humhub) | CVE/compromise signal on X ([CVE post](https://x.com/i/status/2128611987919872031)). |
| [fossasia/open-event-server](https://github.com/fossasia/open-event-server) | **Archived**. |
| [sharetribe/sharetribe](https://github.com/sharetribe/sharetribe) | Hosted SaaS product on X; OSS unclear. |
| Cocorico | No verified X. |

---

## Part 3 — Lessons learned (actionable rules)

1. **One lane per release.** X Desk found no OSS “do everything” matchmaker; Nexus should ship **L4 Event** plus **one** always-on lane.

2. **Taxonomy-first matching beats opaque ML early.** Impact Summit `compat()` + explicit offers/needs; use **Gorse** only after interaction history exists.

3. **Separate “suggested match” from “intro accepted.”** Public suggestions → Appwrite double opt-in before contact or scheduling.

4. **Public catalog ≠ private matchmaking.** Org-level `CT-*`, sector, stage on static HTML; **never** personal email/phone/LinkedIn.

5. **Scheduling is adjunct, not discovery.** **cal.diy** only after accept—and only with **April 2026 licence caveats** understood.

6. **Event-burst ≠ always-on.** `/match/event/{slug}` vs `/match/` portfolio mode share core actors but different UX.

7. **Graphs for engagement; tables for ops.** Keep Impact Summit D3 + CSV seeds; Appwrite audit for production.

8. **Licence and ops risk are matchmaking risk.** Indico outages, HumHub CVEs, Pretix patching, Cal.com fork limits—all argue for **thin OSS adoption** (patterns, not wholesale replace).

---

## Part 4 — Build plan: lanes + Impact Summit baseline → Nexus

### 4.1 Shared core primitives (all lanes)

| Primitive | Nexus source | Appwrite (VPS) |
|-----------|--------------|----------------|
| Actor identity | `static/ecosystem/data/actors.json`, portfolio cards, `/s/<slug>` | `actors` collection linked to Nexus slug + `CT-*` |
| Taxonomy | `startup-portfolio.html` filters + `bt-ct-*` badges | Offer/need tags, stage, sector, program |
| Consent | — | `match_requests`, `match_responses`, audit_log |
| Public vs private | Static site only | JWT-scoped PII, scheduling tokens |
| Scoring v1 | Impact Summit `compat()` port | Optional **Gorse** feed for v2 |

### 4.2 Lane-specific workflows (do not merge into one UI)

| Lane | Nexus UI (static shell) | Borrow from Top 10 | Build custom in Appwrite |
|------|---------------------------|--------------------|---------------------------|
| **L1 Angel ↔ Founder** | Gated investor nav (`investors` 🔒 in `nexus-nav.js`) | cal.diy **only** for office hours (licence review) | Thesis filters, confidentiality tiers, warm intro chain |
| **L2 B2B ↔ Startup** | “Request pilot” on `/s/<slug>` | Mercur/Bagisto **patterns** (not full cart) | Challenge briefs, buyer accounts, mutual accept |
| **L3 Mentor ↔ Mentee** | Link from `mentor-directory` | Discourse/Forem **optional** community layer | Cohort enrollment, expertise tags, session caps |
| **L4 Event / Summit** | **Impact Summit port** (primary Phase 1) | Pretalx/Pretix/Eventyay for **registration/CfP** if needed | Presence, walk-ins, rooms, constellation, exports |
| **L5 Ecosystem / Grant** | `/ecosystem` cross-links | Decidim **patterns** for participatory calls | Consortium proposals, funder↔project matching |

### 4.3 Nexus touchpoints (read-budget sources only)

| Nexus surface | Path / artifact | Matchmaking integration |
|---------------|-----------------|---------------------------|
| Startup directory | `site/nexus-www/startup-portfolio.html` | **L2/L4:** “Request intro” → `/match/?lane=b2b&slug={slug}` (auth). |
| Compact profile pilot | `onepagers/sites/air4u/index.html` | `CT-IN-001`, link to `/s/air4u`; lane-aware CTAs. |
| Global nav | `site/nexus-assets/nexus-nav.js` | `{ id: 'match', label: 'Match', labelEn: 'Match', href: '/match/' }` between Startups and Mentores. |
| Ecosystem graph | `static/ecosystem/` | **L5** viz + cross-links via `data/nexus-crosslinks.json`. |
| Repo layout | `site/`, `static/`, `docs/` | Public shell: `site/nexus-www/match/`; APIs → Appwrite only. |

### 4.4 Data & privacy split

```text
┌─────────────────────────────────────────────┐
│  nexus.cleantechhub.net (static, public)    │
│  • Org-level CT codes, sectors, stages       │
│  • Lane-specific shells (no PII payloads)    │
└──────────────────┬──────────────────────────┘
                   │ JWT (Appwrite)
                   v
┌─────────────────────────────────────────────┐
│  CTH self-hosted Appwrite (VPS)             │
│  • lane, match_requests, responses, intros  │
│  • event_presence, walk_ins (L4 staff tools)  │
└─────────────────────────────────────────────┘
```

### 4.5 Phased roadmap (anti-bloat)

#### Phase 1 — **L4 Event mode** + taxonomy wiring

- Port Impact Summit UX to `site/nexus-www/match/event/{slug}/` (rooms, constellation, matches, exports).
- Sanitized public actor feed (no names/LinkedIn); map offers/needs → `CT-*` + portfolio enums.
- Wire portfolio + `/s/<slug>` CTAs with `?lane=` query.
- **Effort:** ~2–3 person-weeks.
- **GO:** Gideon approves public field schema.
- **NO-GO:** Legal blocks removal of PII from summit-style public bundles.

#### Phase 2 — Shared core: Appwrite auth + double opt-in

- Collections for all lanes; enforce consent before contact reveal.
- Staff-only L4 presence/walk-in tools.
- **Effort:** ~4–6 person-weeks.
- **GO:** Pen-test on PII boundaries.
- **NO-GO:** No launch of contact reveal without end-to-end opt-in.

#### Phase 3 — **One** always-on lane (Gideon choice)

Ship **only one** of the following in Phase 3—not parallel:

| Option | Lane | Rationale | OSS reference |
|--------|------|-----------|----------------|
| **A (default lean)** | **L2 B2B** | Aligns with portfolio + corporate pilots; Impact Summit offer/need maps cleanly | Mercur patterns |
| **B** | **L3 Mentor** | Existing `mentor-directory` nav; Discourse/Forem optional | Discourse/Forem |
| **C** | **L1 Angel** | Requires gated `investors` content + legal; highest confidentiality bar | Custom + cal.diy adjunct |
| **D** | **L5 Ecosystem** | Extends `static/ecosystem/`; grant/consortium flows | Decidim patterns |

- Add **Gorse** only if interaction volume justifies v2 scoring.
- **Effort:** ~5–8 person-weeks per chosen lane.
- **GO:** Event mode stable + one lane acceptance rate &lt; spam threshold.
- **NO-GO:** Do not start second always-on lane until first lane hits GO.

### 4.6 Suggested URL map

| URL | Lane |
|-----|------|
| `nexus.cleantechhub.net/match/event/impact-summit-2026/` | **L4** |
| `nexus.cleantechhub.net/match/?lane=b2b` | **L2** (if Option A) |
| `nexus.cleantechhub.net/match/?lane=mentor` | **L3** (if Option B) |
| `nexus.cleantechhub.net/s/{slug}` | Cross-lane entry (auth-gated actions) |

---

## Part 5 — Remaining gaps

| Gap | Owner |
|-----|--------|
| Gideon: **Phase 3 lane A/B/C/D** | Product steer |
| Appwrite schema & VPS | Origo Desk |
| Legal/consent copy (L1 especially) | CTH policy |
| cal.diy production suitability | Engineering + legal after April 2026 licence change |

---

## Appendix A — Impact Summit sync reference

```javascript
const ENDPOINT_URL = 'https://script.google.com/macros/s/AKfycbyYwdDdZkx1w6ohVVT6lt79YuW5yl40Uzuldw40MBffDf4yjsp1qL6tOk0_r84dr-k5/exec';
const QUEUE_KEY = 'impact_summit_sync_queue_v1';
```

---

## Appendix B — Verification commands (reproducibility)

```bash
curl -sL "https://cleantechhub.net/impactsummit/" | wc -c
curl -s "https://api.github.com/repos/mercurjs/mercur" | jq '{stars:.stargazers_count,pushed:.pushed_at}'
curl -s "https://api.github.com/repos/bagisto/bagisto" | jq '{stars:.stargazers_count,pushed:.pushed_at}'
curl -sL "https://framagit.org/api/v4/projects/20125" | jq '{stars:.star_count,last_activity_at}'
```

---

*End of report.*