# Matchmaking Research & Nexus Integration Plan

**Audience:** Gideon Blaauw · Nexus / Origo Desk  
**Authoring agent:** Cursor Cloud (ASD-STE100)  
**Verification snapshot:** 2026-12-18 (UTC) — GitHub metadata via `api.github.com`; Reddit URLs fetched live; Impact Summit baseline from `https://cleantechhub.net/impactsummit/` (87 209 bytes, single-page app).

---

## Executive summary

CleantechHUB’s **Impact Value Marketplace** (`cleantechhub.net/impactsummit/`) is a strong **event-mode UX prototype**: taxonomy-based offer↔need matching, D3 constellation graph, Zoom room assignment, and lightweight “next step” logging. It is **not** production-grade for Nexus scale: participant PII is embedded in public HTML, there is no authenticated identity, no double opt-in, and persistence is browser `localStorage` plus a best-effort Google Apps Script queue.

**Push-back (explicit):** There is **no** healthy ecosystem of high-star, turnkey, open-source repos whose primary purpose is *innovation & entrepreneurship matchmaking* (startup↔investor↔mentor with double opt-in). The rigorous Top 10 below **mixes archetypes**—event networking, community platforms, scheduling, and generic matching engines—and flags stale, archived, or misaligned projects rather than padding the list.

**Recommendation:** Treat Impact Summit as the **product/UI baseline**, port matching logic to Nexus taxonomy (`CT-*`, sectors, stages), and add **Appwrite on VPS** for auth, match requests, consent, and scheduling—keeping **zero PII on public static pages**.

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

---

## Part 2 — Top 10 open-source repositories (Innovation & Entrepreneurship matchmaking)

### 2.1 Method & rubric

**Search scope:** GitHub API (`GET /repos/{owner}/{repo}`), GitHub search, live Reddit threads, deployment statistics where available. **Excluded:** padded dead repos, homework-scale CRUD with no deployments, proprietary-only networking SaaS.

**Weighted rubric (100 points; X Desk slot reserved):**

| Criterion | Weight | Notes |
|-----------|--------|-------|
| GitHub stars & repo health | 25% | Stars, last push, archived flag, fork activity |
| Tangible matchmaking successes | 30% | Documented events, federations, production usage |
| Reddit & community reviews | 20% | Real thread URLs only |
| I&E fit & Nexus reusability | 25% | Event vs always-on; taxonomy; self-host; license |
| **X signal (X Desk)** | *(parallel)* | See `X_SIGNAL_PENDING_X_DESK` column |

**Archetypes used honestly:**

- **A** — Event / B2B matchmaking  
- **B** — Two-sided marketplace / community  
- **C** — Mentor / community matching  
- **D** — Matching / recommender **engine** (domain-agnostic)  
- **E** — Event infrastructure (scheduling/ticketing; **not** matchmaking-native)

### 2.2 Ranked comparison table

| Rank | Project | Archetype | Verified GH stars | License | Last push (UTC) | Primary stack | Reddit review (verified URL) | X handle | Tangible successes | Nexus fit (1–5) | Rubric score† |
|------|---------|-----------|-------------------|---------|-----------------|---------------|------------------------------|----------|-------------------|-----------------|---------------|
| 1 | [VheissuLabs/MeetMe](https://github.com/VheissuLabs/MeetMe) | **A** | **0** | MIT | 2026-10-14 | Laravel, Vue, Reverb | [r/laravel — MeetMe](https://www.reddit.com/r/laravel/comments/1v5e88l/meetme/) | `X_SIGNAL_PENDING_X_DESK` | Production at **Laracon US** (conference networking game; QR + leaderboard) | 5 | **78** |
| 2 | [aiDotEngineer/network](https://github.com/aiDotEngineer/network) | **A** | **85** | None declared | 2023-10-10 | TypeScript | *(no dedicated Reddit thread found)* | `X_SIGNAL_PENDING_X_DESK` | Positions as generative attendee matching; repo dormant since 2023 | 4 | **62** |
| 3 | [calcom/cal.diy](https://github.com/calcom/cal.diy) *(formerly cal.com)* | **E** *(scheduling)* | **50 938** | MIT | 2026-11-13 | TypeScript, Prisma | [r/selfhosted — cal.com scheduling](https://www.reddit.com/r/selfhosted/comments/1bvn4vw/anyone_use_calcom_selfhosted_for_scheduling_and/) | `@calcom` *(public handle; followers pending X Desk)* | Widely self-hosted; intro **scheduling** after match acceptance | 4 | **76** |
| 4 | [googleforgames/open-match](https://github.com/googleforgames/open-match) | **D** | **3 429** | Apache-2.0 | 2026-07-12 | Go, gRPC | [r/gamedev — Open Match](https://www.reddit.com/r/gamedev/comments/9etg3y/open_source_matchmaker_framework_from_google/) | `X_SIGNAL_PENDING_X_DESK` | Production game matchmaking; pattern for **extensible matchers** | 3 | **71** |
| 5 | [framasoft/mobilizon](https://framagit.org/framasoft/mobilizon) *(canonical; not mirrored on GH)* | **B** | **N/A on GitHub** | AGPL-3.0 | Active (Framasoft 2026 releases) | Elixir/Phoenix | [r/selfhosted — Mobilizon 3.1](https://www.reddit.com/r/selfhosted/comments/13xcyfm/mobilizon_version_31_is_out/) | `@framasoft` | **[instances.mobilizon.org/stats](https://instances.mobilizon.org/stats):** 89 instances, 35 461 users, 481 828 events (2026-12-18) | 3 | **74** |
| 6 | [humhub/humhub](https://github.com/humhub/humhub) | **C** | **6 800** | AGPL-3.0 (+ proprietary dual license) | 2026-12-18 | PHP | *(no strong matchmaking-specific thread)* | `@humhub` | Enterprise social networks; groups, spaces, partner portals | 3 | **68** |
| 7 | [opencollective/opencollective](https://github.com/opencollective/opencollective) | **B** | **2 297** | MIT | 2026-11-30 | TypeScript | [r/opensource — funding via OC](https://www.reddit.com/r/opensource/comments/14wh9n3/how_do_i_find_popular_opensource_projects_that/) | `@opencollective` | Powers collective funding for thousands of OSS / community projects | 3 | **67** |
| 8 | [indico/indico](https://github.com/indico/indico) | **E** | **2 142** | MIT | 2026-12-18 | Python | [r/selfhosted — Indico](https://www.reddit.com/r/selfhosted/comments/88avcc/indico_the_effortless_open_source_tool_for_event/) | `@indico_cern` | CERN-born; major physics/academic conferences | 3 | **66** |
| 9 | [polaroi8d/cactoide](https://github.com/polaroi8d/cactoide) | **B** | **397** | AGPL-3.0 | 2026-08-20 | Svelte | [r/selfhosted — small-group RSVP](https://www.reddit.com/r/selfhosted/comments/1n1sro0/meetupcom_eventribe_alternative_for_small_groups/) | `X_SIGNAL_PENDING_X_DESK` | Self-hosted federated RSVP / meetup alternative | 3 | **64** |
| 10 | [pretalx/pretalx](https://github.com/pretalx/pretalx) | **E** | **966** | AGPL-3.0 | 2026-12-17 | Python | [r/selfhosted — pretalx CfP/scheduling](https://www.reddit.com/r/selfhosted/comments/1w3cv46/abstract_management_software_that_doesnt_force/) | `X_SIGNAL_PENDING_X_DESK` | Self-hosted CfP + programme; cited in [r/EventProduction Cvent alternatives](https://www.reddit.com/r/EventProduction/comments/1qohiuv/alternatives_to_cvent/) | 3 | **63** |

†Rubric scores are **transparent engineering judgments** from the weights above; **X Desk** may adjust rankings when live follower/sentiment data arrives.

### 2.3 `X_SIGNAL_PENDING_X_DESK` (explicit section)

Parallel X Desk work should append:

| Project | GitHub | X handle (candidate) | Followers | Recent sentiment |
|---------|--------|----------------------|-----------|------------------|
| MeetMe | VheissuLabs/MeetMe | TBD | `PENDING` | `PENDING` |
| network | aiDotEngineer/network | TBD | `PENDING` | `PENDING` |
| Cal.com | calcom/cal.diy | @calcom | `PENDING` | `PENDING` |
| Open Match | googleforgames/open-match | TBD | `PENDING` | `PENDING` |
| Mobilizon | framagit | @framasoft | `PENDING` | `PENDING` |
| HumHub | humhub/humhub | @humhub | `PENDING` | `PENDING` |
| Open Collective | opencollective/opencollective | @opencollective | `PENDING` | `PENDING` |
| Indico | indico/indico | @indico_cern | `PENDING` | `PENDING` |
| Cactoide | polaroi8d/cactoide | TBD | `PENDING` | `PENDING` |
| pretalx | pretalx/pretalx | TBD | `PENDING` | `PENDING` |

### 2.4 Per-repo cards (what to steal / avoid)

#### 1 — VheissuLabs/MeetMe (A)

- **Steal:** QR-based **structured networking loop**, live leaderboard, post-event recap email, configurable `meetme.php` event pack.
- **Avoid:** Single-event SQLite assumptions; Laravel stack may be heavier than Nexus static-first site.
- **Success evidence:** Author documents Laracon US deployment ([README](https://github.com/VheissuLabs/MeetMe)).

#### 2 — aiDotEngineer/network (A)

- **Steal:** Product framing: “generative matching” narrative for attendees.
- **Avoid:** Stale codebase (2023); no license file on GitHub; unclear algorithm details.
- **Success evidence:** None verified beyond README claim.

#### 3 — calcom/cal.diy (E → scheduling layer)

- **Steal:** **Double opt-in to time**: public booking links, calendar sync, reminders.
- **Avoid:** Enterprise feature split ([self-host vs cloud feature gap](https://www.reddit.com/r/selfhosted/comments/zirgvf/self_hosted_appointment_software_calandlylike/)); AGPL/enterprise nuances for some paths.
- **Success evidence:** Massive adoption (50k+ stars); multiple self-host reports on Reddit.

#### 4 — googleforgames/open-match (D)

- **Steal:** **Pluggable match functions**, ticket/assignment pattern, separation of **profiles vs matcher**.
- **Avoid:** Kubernetes operational burden; game-domain docs; overkill for first Nexus phase.
- **Success evidence:** Google OSS release; sustained commits through 2026-07-12.

#### 5 — framasoft/mobilizon (B)

- **Steal:** Federated **event + group** model; privacy positioning; real-world instance federation stats.
- **Avoid:** Not startup–investor specific; ActivityPub ops complexity; AGPL-3.0 network copyleft.
- **Success evidence:** [instances.mobilizon.org/stats](https://instances.mobilizon.org/stats) (481k+ events).

#### 6 — humhub/humhub (C)

- **Steal:** Spaces, follow graph, modular apps for **mentor directories** and gated investor rooms.
- **Avoid:** PHP monolith; dual-license; not match-scoring out of the box.
- **Success evidence:** Long-running OSS ESocial platform (6.8k stars, active 2026-12-18).

#### 7 — opencollective/opencollective (B)

- **Steal:** Transparency ledger for **financial intros**; collective ↔ backer relationship model.
- **Avoid:** Not intro/match workflow; wrong UX for startup discovery.
- **Success evidence:** De facto OSS funding rail (2.3k stars; referenced across r/opensource).

#### 8 — indico/indico (E)

- **Steal:** Mature **registration + timetable + export** for large summits.
- **Avoid:** Heavy CERN-oriented UX; weak networking/matchmaking.
- **Success evidence:** getindico.io production at CERN and global academia.

#### 9 — polaroi8d/cactoide (B)

- **Steal:** Lightweight **federated RSVP** for community programs without Meetup pricing.
- **Avoid:** Early project (397 stars); not investor workflows.
- **Success evidence:** Author self-host announcement on r/selfhosted (Aug 2025).

#### 10 — pretalx/pretalx (E)

- **Steal:** CfP → schedule **single source of truth** (sessions carry speakers forward).
- **Avoid:** No attendee-to-attendee matching.
- **Success evidence:** Community recommendations in r/selfhosted and r/EventProduction (2026).

### 2.5 Notable exclusions (honesty list)

| Repo | Why excluded from Top 10 |
|------|---------------------------|
| [fossasia/open-event-server](https://github.com/fossasia/open-event-server) | **Archived** on GitHub; 3 000 stars but last push 2026-04-02; successor paths fragmented |
| [OpenMeet-Team/openmeet-platform](https://github.com/OpenMeet-Team/openmeet-platform) | Promising Meetup replacement (68 stars) but younger than Cactoide/Mobilizon for federation |
| [pairhub/pairhub](https://github.com/pairhub/pairhub) | Mentor/pair **programming**, not I&E (75 stars, stale 2023) |
| [befriend-app/befriend-app](https://github.com/befriend-app/befriend-app) | Real-time social matching; README states **not for third-party deployment** |
| High-star generic repos (Discourse, Mattermost, Saleor) | Community/commerce—not matchmaking without heavy customization |

---

## Part 3 — Lessons learned (actionable rules)

1. **Taxonomy-first matching beats opaque ML early.** Impact Summit’s labeled offers/needs + MeetMe’s icebreaker prompts outperform black-box scores for trust in LATAM ecosystem contexts.

2. **Separate “suggested match” from “intro accepted.”** Impact Summit shows suggestions publicly; Nexus requires **double opt-in** before revealing contact paths (Appwrite workflow).

3. **Public catalog ≠ private matchmaking.** Static Nexus HTML may show **org-level** CT codes, sectors, stages; **never** emails, phones, or personal LinkedIn on public pages.

4. **Event-burst mode and always-on mode are two products.** Port Impact Summit UI as **`/match/?mode=event&slug=impact-summit-2026`**; portfolio matching runs continuously off `startup-portfolio` / `/s/<slug>` entities.

5. **Scheduling is part of matchmaking.** Adopt Cal.com (or equivalent) **after** mutual acceptance—not as the discovery layer.

6. **Graphs drive engagement; tables drive ops.** Keep D3 constellation for storytelling; staff need CSV + Appwrite dashboards (Impact Summit exports are the seed).

7. **Cold start: profile completeness gates.** Require minimum fields (offer, need, CT sector, stage) before appearing in match results—Impact Summit already uses controlled vocabularies.

8. **Sync must be auditable.** Replace `no-cors` fire-and-forget with authenticated Appwrite APIs (IDs, timestamps, actor UID).

---

## Part 4 — Build plan: Impact Summit baseline → Nexus integration

### 4.1 Nexus touchpoints (read-budget sources only)

| Nexus surface | Path / artifact | Matchmaking integration |
|---------------|-----------------|---------------------------|
| Startup directory | `site/nexus-www/startup-portfolio.html` | Portfolio cards: filters by theme, stage, program, **`CT-*` taxonomy badges** (`bt-ct-*`). Add **“Request intro”** deep link → `/match/?actor=startup&slug={slug}` (gated). |
| Compact profile pilot | `onepagers/sites/air4u/index.html` | Shows `CT-IN-001`, stage, link to `https://nexus.cleantechhub.net/s/air4u`. Mirror **“Match”** CTA on `/s/<slug>` templates. |
| Global nav | `site/nexus-assets/nexus-nav.js` | New nav item e.g. `{ id: 'match', label: 'Match', labelEn: 'Match', href: '/match/' }` between Startups and Mentores. |
| Ecosystem graph | `static/ecosystem/` (`actors.json`, `relations.json`, D3 modules) | Reuse **ego-network / actor-selected** patterns for “who should meet whom” viz; cross-link via `data/nexus-crosslinks.json`. |
| Repo layout | Top-level: `site/`, `static/`, `onepagers/`, `docs/` | Host public match **shell** under `site/nexus-www/match/` (static shell); API calls → VPS Appwrite only after auth. |

### 4.2 Data & privacy split

```text
┌─────────────────────────────────────────────┐
│  nexus.cleantechhub.net (static, public)    │
│  • Startup cards, CT codes, sectors, stages   │
│  • Event match UI shell (no PII payloads)      │
└──────────────────┬──────────────────────────┘
                   │ JWT session (Appwrite)
                   v
┌─────────────────────────────────────────────┐
│  CTH self-hosted Appwrite (VPS)             │
│  • Users, roles (staff / mentor / founder)  │
│  • Match requests, accept/decline, blocks     │
│  • Private contact preferences                │
│  • Intro scheduling records                   │
└─────────────────────────────────────────────┘
```

### 4.3 Phased roadmap

#### Phase 1 — Baseline port & taxonomy wiring

**Scope**

- Port Impact Summit matching UX into `site/nexus-www/match/` (views: directory, matches, graph, event rooms).
- Replace inlined `BASE_DATA` with **sanitized public dataset** derived from Nexus actors (org name, slug, CT code, sector, stage, offer/need tags)—**no personal names/LinkedIn**.
- Map Impact Summit Spanish offer/need enums → Nexus **`CT-*`** + `startup-portfolio` theme/stage enums.
- Wire CTAs from portfolio cards and `/s/air4u`-style profiles.

**Effort (engineering):** ~2–3 person-weeks (UI port + data pipeline scripts + nav).

**Risks:** Taxonomy drift between summit vocab and portfolio filters.

**GO gate:** Gideon signs off on **public field schema** (what appears on static HTML).

**NO-GO:** If legal/comms cannot approve removal of personal LinkedIn from public summit data model.

#### Phase 2 — Auth, double opt-in, Appwrite persistence

**Scope**

- Appwrite collections: `actors`, `match_requests`, `match_responses`, `intros`, `events`, `audit_log`.
- Flows: request intro → notify counterparty → accept/decline → optional Cal.com link reveal.
- Migrate event-mode presence toggles to **staff-only** tools.
- Retire Google Apps Script queue; authenticated REST with retry + idempotency.

**Effort:** ~4–6 person-weeks (backend schema, auth integration, minimal admin UI).

**Risks:** Appwrite VPS hardening; email delivery for notifications.

**GO gate:** Security review (no PII leakage on public pages; JWT scopes tested).

**NO-GO:** If double opt-in cannot be enforced end-to-end in Phase 2 scope—**do not** launch public “contact reveal.”

#### Phase 3 — Always-on matching, event mode, scoring analytics

**Scope**

- Always-on scoring service (start with Impact Summit `compat()` rules; optional Open Match-style plugins later).
- **Event mode** flag (Impact Summit parity: rooms, walk-ins, live KPIs).
- Dashboards: match funnel, acceptance rate, intro completion, program-level CSV.
- Optional: mentor/investor gated directories (`nexus-nav.js` already marks `investors` / `funders` as **gated**).

**Effort:** ~6–10 person-weeks (analytics, scoring evolution, load testing).

**Risks:** Matcher quality at 157+ startup scale; staff moderation load.

**GO gate:** Pilot with one program (e.g. CLAC25) + Impact Summit replay; acceptance rate &lt; spam threshold.

**NO-GO:** If Phase 2 auth/PII gates fail pen-test—pause always-on promotion.

### 4.4 Suggested URL map

| URL | Mode |
|-----|------|
| `nexus.cleantechhub.net/match/` | Always-on discovery (auth for actions) |
| `nexus.cleantechhub.net/match/event/impact-summit-2026/` | Event burst (Zoom rooms, KPIs) |
| `nexus.cleantechhub.net/s/{slug}` | Public profile → **Request intro** |
| `nexus.cleantechhub.net/p/startup-portfolio` | Grid → match filters |

---

## Part 5 — Gaps & dependencies

| Gap | Owner / next step |
|-----|-------------------|
| X follower & sentiment scores | X Desk → fill `X_SIGNAL_PENDING_X_DESK` |
| Canonical Mobilizon star count | Primary repo on **framagit**; GitHub mirrors not authoritative |
| Appwrite VPS project IDs, collections | Origo Desk / infra (out of scope for this doc) |
| Legal basis for processing match requests | CTH policy (LATAM / GDPR-style consent copy) |
| Investor directory integration | Align with gated `/investors` nav routes |

---

## Appendix A — Impact Summit sync reference

```javascript
const ENDPOINT_URL = 'https://script.google.com/macros/s/AKfycbyYwdDdZkx1w6ohVVT6lt79YuW5yl40Uzuldw40MBffDf4yjsp1qL6tOk0_r84dr-k5/exec';
const QUEUE_KEY = 'impact_summit_sync_queue_v1';
```

---

## Appendix B — Verification commands (reproducibility)

```bash
# Impact Summit page size
curl -sL "https://cleantechhub.net/impactsummit/" | wc -c

# GitHub metadata examples
curl -s "https://api.github.com/repos/VheissuLabs/MeetMe" | jq '{stars:.stargazers_count,pushed:.pushed_at,license:.license.spdx_id}'
curl -s "https://api.github.com/repos/calcom/cal.diy" | jq '{stars:.stargazers_count,pushed:.pushed_at}'
curl -s "https://api.github.com/repos/googleforgames/open-match" | jq '{stars:.stargazers_count,pushed:.pushed_at}'
```

---

*End of report.*