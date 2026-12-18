(function () {
  const D = window.NexusMatchData;
  const STORAGE_KEY = 'nexusMatchmakingDemo_v1';

  const defaultState = () => ({
    personaKey: 'founder',
    lane: 'l4',
    l4Sub: 'overview',
    profileOverrides: {},
    intros: [],
    auditLog: [],
    blindAccepted: {},
    roomsJoined: {},
    selectedChallenge: D.PILOT_CHALLENGES[0].id,
    selectedGrant: D.GRANTS[0].id,
    consortium: {},
    mentorFilters: { expertise: '', language: '' },
    investorThesis: { ticket: '', stage: '', geo: '', vertical: '' },
    marketplaceFilters: { q: '', ct: '', type: '' },
    inboxFilter: 'all',
    breakdownTarget: null,
    calendarSelections: {},
    graphSynergyHighlight: false,
    walkins: [],
  });

  let state = loadState();
  let sectorChart = null;
  let graphSimulation = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return { ...defaultState(), ...parsed };
      }
    } catch (_) { /* ignore */ }
    return defaultState();
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function getOrg(id) {
    const base = D.ORGS.find((o) => o.id === id);
    if (!base) return null;
    const ov = state.profileOverrides[id] || {};
    return {
      ...base,
      ctCodes: ov.ctCodes || base.ctCodes,
      offers: ov.offers || base.offers,
      needs: ov.needs || base.needs,
    };
  }

  function activeOrg() {
    const p = D.PERSONAS[state.personaKey];
    return getOrg(p.orgId);
  }

  function tokenize(arr) {
    return (arr || []).join(' ').toLowerCase();
  }

  function overlapScore(offers, needs) {
    if (!offers?.length || !needs?.length) return 0;
    let hits = 0;
    const needStr = tokenize(needs);
    offers.forEach((o) => {
      const words = o.toLowerCase().split(/\s+/);
      if (words.some((w) => w.length > 3 && needStr.includes(w))) hits += 1;
    });
    return Math.min(1, hits / Math.max(needs.length, 1));
  }

  function ctOverlap(a, b) {
    if (!a?.length || !b?.length) return 0;
    const setB = new Set(b);
    const shared = a.filter((c) => setB.has(c)).length;
    return shared / Math.max(Math.min(a.length, b.length), 1);
  }

  function computeMatch(orgA, orgB) {
    if (!orgA || !orgB || orgA.id === orgB.id) return null;
    const offerToNeed = overlapScore(orgA.offers, orgB.needs);
    const needToOffer = overlapScore(orgA.needs, orgB.offers);
    const taxonomy = ctOverlap(orgA.ctCodes, orgB.ctCodes);
    const isDouble = offerToNeed >= 0.34 && needToOffer >= 0.34;
    const doubleBonus = isDouble ? 0.15 : 0;
    const score = Math.round((offerToNeed * 0.35 + needToOffer * 0.35 + taxonomy * 0.15 + doubleBonus) * 100);
    return {
      offerToNeed: Math.round(offerToNeed * 100),
      needToOffer: Math.round(needToOffer * 100),
      taxonomy: Math.round(taxonomy * 100),
      isDouble,
      score: Math.min(100, score),
    };
  }

  function allMatchesForActive() {
    const me = activeOrg();
    if (!me) return [];
    return D.ORGS.filter((o) => o.id !== me.id)
      .map((o) => {
        const other = getOrg(o.id);
        const m = computeMatch(me, other);
        return { other, ...m };
      })
      .sort((a, b) => b.score - a.score);
  }

  function pendingInboxCount() {
    return state.intros.filter((i) => i.status === 'pending').length;
  }

  function logAudit(message) {
    const entry = `${new Date().toISOString()} · ${message}`;
    state.auditLog.unshift(entry);
    saveState();
  }

  function requestIntro(targetOrgId, context) {
    const me = activeOrg();
    const exists = state.intros.find(
      (i) => i.fromOrgId === me.id && i.toOrgId === targetOrgId && i.status === 'pending'
    );
    if (exists) return;
    state.intros.push({
      id: `intro-${Date.now()}`,
      fromOrgId: me.id,
      toOrgId: targetOrgId,
      status: 'pending',
      context: context || 'summit',
      createdAt: new Date().toISOString(),
    });
    logAudit(`match_requests.create from=${me.id} to=${targetOrgId}`);
    saveState();
    renderInboxBadge();
    renderInbox();
  }

  function initNav() {
    const el = document.getElementById('nexus-nav-links');
    el.innerHTML = D.NEXUS_NAV_LINKS.map(
      (p) =>
        `<a class="nav-link${p.gated ? ' gated' : ''}" href="${p.href}" target="_blank" rel="noopener">${p.label}</a>`
    ).join('');
  }

  function initPersonaSelect() {
    const sel = document.getElementById('persona-select');
    sel.innerHTML = Object.entries(D.PERSONAS)
      .map(([key, p]) => `<option value="${key}"${key === state.personaKey ? ' selected' : ''}>${p.label}</option>`)
      .join('');
    sel.addEventListener('change', () => {
      state.personaKey = sel.value;
      document.body.className = `persona-${state.personaKey}`;
      saveState();
      renderAll();
    });
    document.body.className = `persona-${state.personaKey}`;
  }

  function renderInboxBadge() {
    const n = pendingInboxCount();
    const badge = document.getElementById('inbox-badge');
    badge.textContent = String(n);
    badge.classList.toggle('hidden', n === 0);
  }

  function renderL4Kpis() {
    const matches = allMatchesForActive();
    const doubles = matches.filter((m) => m.isDouble).length;
    const roomsActive = Object.values(state.roomsJoined).filter(Boolean).length;
    const el = document.getElementById('l4-kpis');
    el.innerHTML = [
      { label: 'Active Orgs', value: D.ORGS.length },
      { label: 'Two-Way Synergies', value: doubles },
      { label: 'Double Opt-In Intros', value: state.intros.length },
      { label: 'Active Rooms', value: roomsActive },
    ]
      .map(
        (k) => `<div class="kpi-card"><div class="value">${k.value}</div><div class="label">${k.label}</div></div>`
      )
      .join('');
    renderSectorChart();
  }

  function renderSectorChart() {
    const counts = {};
    D.ORGS.forEach((o) => {
      const s = o.sector.split('/')[0].trim();
      counts[s] = (counts[s] || 0) + 1;
    });
    const labels = Object.keys(counts);
    const data = Object.values(counts);
    const ctx = document.getElementById('sector-chart');
    if (!ctx) return;
    if (sectorChart) sectorChart.destroy();
    sectorChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [
          {
            data,
            backgroundColor: ['#0C498A', '#69B5FA', '#9DC384', '#669348', '#B2EEFA', '#4A6278'],
            borderWidth: 0,
          },
        ],
      },
      options: {
        plugins: {
          legend: { position: 'bottom', labels: { font: { family: "'Open Sans', sans-serif", size: 11 } } },
        },
      },
    });
  }

  function renderProfileEditor() {
    const me = activeOrg();
    const root = document.getElementById('profile-editor-root');
    if (!me) return;
    root.innerHTML = `
      <h3>${me.name}</h3>
      <p class="meta">${me.actorType} · ${me.sector} · <a href="${me.nexusUrl}" target="_blank" rel="noopener">Nexus card</a></p>
      <div class="field">
        <label>CT-* taxonomy (comma-separated)</label>
        <input type="text" id="edit-ct" value="${me.ctCodes.join(', ')}" />
      </div>
      <div class="field">
        <label>Offers (comma-separated)</label>
        <textarea id="edit-offers">${me.offers.join(', ')}</textarea>
      </div>
      <div class="field">
        <label>Needs (comma-separated)</label>
        <textarea id="edit-needs">${me.needs.join(', ')}</textarea>
      </div>
      <button type="button" class="btn btn-primary" id="save-profile">Save &amp; recalculate matches</button>
    `;
    document.getElementById('save-profile').onclick = () => {
      const parseList = (s) =>
        s
          .split(',')
          .map((x) => x.trim())
          .filter(Boolean);
      state.profileOverrides[me.id] = {
        ctCodes: parseList(document.getElementById('edit-ct').value),
        offers: parseList(document.getElementById('edit-offers').value),
        needs: parseList(document.getElementById('edit-needs').value),
      };
      saveState();
      renderAll();
      if (state.l4Sub === 'graph') renderGraph();
    };
  }

  function renderMarketplaceFilters() {
    const types = [...new Set(D.ORGS.map((o) => o.actorType))];
    const el = document.getElementById('marketplace-filters');
    el.innerHTML = `
      <input type="search" id="mp-q" placeholder="Search orgs…" value="${state.marketplaceFilters.q}" />
      <select id="mp-ct"><option value="">All CT-*</option>
        ${[...new Set(D.ORGS.flatMap((o) => o.ctCodes))].map((c) => `<option value="${c}">${c}</option>`).join('')}
      </select>
      <select id="mp-type"><option value="">All types</option>
        ${types.map((t) => `<option value="${t}">${D.ACTOR_TYPES[t]?.label || t}</option>`).join('')}
      </select>
    `;
    ['mp-q', 'mp-ct', 'mp-type'].forEach((id) => {
      document.getElementById(id).addEventListener('input', onMpFilter);
      document.getElementById(id).addEventListener('change', onMpFilter);
    });
    const f = state.marketplaceFilters;
    document.getElementById('mp-q').value = f.q;
    document.getElementById('mp-ct').value = f.ct;
    document.getElementById('mp-type').value = f.type;
  }

  function onMpFilter() {
    state.marketplaceFilters = {
      q: document.getElementById('mp-q').value,
      ct: document.getElementById('mp-ct').value,
      type: document.getElementById('mp-type').value,
    };
    saveState();
    renderMarketplace();
  }

  function renderMarketplace() {
    const me = activeOrg();
    const { q, ct, type } = state.marketplaceFilters;
    const list = D.ORGS.filter((o) => o.id !== me?.id)
      .filter((o) => !type || o.actorType === type)
      .filter((o) => !ct || o.ctCodes.includes(ct))
      .filter((o) => !q || o.name.toLowerCase().includes(q.toLowerCase()));
    const grid = document.getElementById('marketplace-grid');
    grid.innerHTML = list
      .map((o) => {
        const org = getOrg(o.id);
        const m = computeMatch(me, org);
        const pill = m.isDouble
          ? `<span class="score-pill double">${m.score}% · 2-way</span>`
          : `<span class="score-pill">${m.score}% match</span>`;
        return `<article class="org-card" data-org="${o.id}">
          <h3>${org.name}</h3>
          <p class="meta">${org.sector} · ${org.country}</p>
          <div class="tag-row">${org.ctCodes.map((t) => `<span class="tag">${t}</span>`).join('')}</div>
          ${pill}
          <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="btn btn-outline btn-sm btn-breakdown" data-org="${o.id}">Explain</button>
            <button type="button" class="btn btn-primary btn-sm btn-intro" data-org="${o.id}">Request Intro</button>
          </div>
        </article>`;
      })
      .join('');
    bindCardActions(grid);
  }

  function bindCardActions(container) {
    container.querySelectorAll('.btn-breakdown').forEach((btn) => {
      btn.addEventListener('click', () => openBreakdown(btn.dataset.org));
    });
    container.querySelectorAll('.btn-intro').forEach((btn) => {
      btn.addEventListener('click', () => {
        requestIntro(btn.dataset.org, 'marketplace');
        alert('Intro request sent (pending double opt-in). Open Intro Inbox to simulate counterparty.');
      });
    });
  }

  function renderMatchesList() {
    const grid = document.getElementById('matches-list');
    const matches = allMatchesForActive();
    grid.innerHTML = matches
      .map(({ other, score, isDouble, offerToNeed, needToOffer, taxonomy }) => {
        const pill = isDouble
          ? `<span class="score-pill double">${score}%</span>`
          : `<span class="score-pill">${score}%</span>`;
        return `<article class="match-card" data-org="${other.id}">
          <h3>${other.name}</h3>
          <p class="meta">offer→need ${offerToNeed}% · need→offer ${needToOffer}% · CT ${taxonomy}%</p>
          ${isDouble ? '<span class="tag tag-synergy">Two-way synergy</span>' : ''}
          ${pill}
          <div style="margin-top:12px">
            <button type="button" class="btn btn-outline btn-sm btn-breakdown" data-org="${other.id}">Breakdown</button>
          </div>
        </article>`;
      })
      .join('');
    bindCardActions(grid);
  }

  function exportMatchesCsv() {
    const rows = [['org', 'score', 'offer_to_need', 'need_to_offer', 'ct_taxonomy', 'is_double', 'nexus_url']];
    allMatchesForActive().forEach(({ other, score, offerToNeed, needToOffer, taxonomy, isDouble }) => {
      rows.push([other.name, score, offerToNeed, needToOffer, taxonomy, isDouble ? 'yes' : 'no', other.nexusUrl]);
    });
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'nexus-matches-sample.csv';
    a.click();
  }

  function renderRooms() {
    const list = document.getElementById('room-list');
    list.innerHTML = D.SUMMIT_ROOMS.map((r) => {
      const joined = !!state.roomsJoined[r.id];
      return `<article class="room-card${joined ? ' joined' : ''}">
        <div>
          <strong style="color:var(--deep-blue)">${r.name}</strong>
          <p class="meta">${r.theme} · cap ${r.capacity}</p>
        </div>
        <button type="button" class="btn ${joined ? 'btn-outline' : 'btn-secondary'} btn-sm btn-room" data-room="${r.id}">
          ${joined ? 'Leave room' : 'Join room'}
        </button>
      </article>`;
    }).join('');
    list.querySelectorAll('.btn-room').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.room;
        state.roomsJoined[id] = !state.roomsJoined[id];
        saveState();
        renderRooms();
        renderL4Kpis();
      });
    });
    const walk = document.getElementById('walkin-sim');
    walk.onclick = () => {
      const name = `Walk-in guest ${state.walkins.length + 1} (sample)`;
      state.walkins.push({ name, at: new Date().toISOString() });
      logAudit(`walkin.checkin name="${name}"`);
      saveState();
      alert(`Checked in: ${name}`);
    };
  }

  function renderGraph() {
    const container = document.getElementById('network-graph');
    container.innerHTML = '';
    const me = activeOrg();
    const nodes = D.ORGS.map((o) => ({
      id: o.id,
      name: o.name,
      type: o.actorType,
      r: o.id === me?.id ? 14 : 10,
    }));
    const links = [];
    D.ORGS.forEach((a) => {
      D.ORGS.forEach((b) => {
        if (a.id >= b.id) return;
        const m = computeMatch(getOrg(a.id), getOrg(b.id));
        if (m.score >= 40) {
          links.push({ source: a.id, target: b.id, score: m.score, isDouble: m.isDouble });
        }
      });
    });

    const width = container.clientWidth || 800;
    const height = 420;
    const svg = d3.select(container).append('svg').attr('width', width).attr('height', height);
    const g = svg.append('g');
    const zoom = d3.zoom().scaleExtent([0.4, 3]).on('zoom', (event) => g.attr('transform', event.transform));
    svg.call(zoom);

    const color = (t) => D.ACTOR_TYPES[t]?.color || '#4A6278';
    const highlightSynergy = state.graphSynergyHighlight;

    const simulation = d3
      .forceSimulation(nodes)
      .force(
        'link',
        d3
          .forceLink(links)
          .id((d) => d.id)
          .distance(90)
      )
      .force('charge', d3.forceManyBody().strength(-180))
      .force('center', d3.forceCenter(width / 2, height / 2));

    const link = g
      .append('g')
      .selectAll('line')
      .data(links)
      .join('line')
      .attr('stroke', (d) => (d.isDouble && highlightSynergy ? '#669348' : '#69B5FA'))
      .attr('stroke-width', (d) => (d.isDouble && highlightSynergy ? 3 : 1 + d.score / 50))
      .attr('stroke-opacity', (d) => (highlightSynergy && !d.isDouble ? 0.2 : 0.7));

    const node = g
      .append('g')
      .selectAll('circle')
      .data(nodes)
      .join('circle')
      .attr('r', (d) => d.r)
      .attr('fill', (d) => color(d.type))
      .attr('stroke', (d) => (d.id === me?.id ? '#0C498A' : '#fff'))
      .attr('stroke-width', (d) => (d.id === me?.id ? 3 : 1.5))
      .style('cursor', 'pointer')
      .call(
        d3
          .drag()
          .on('start', (event, d) => {
            if (!event.active) simulation.alphaTarget(0.3).restart();
            d.fx = d.x;
            d.fy = d.y;
          })
          .on('drag', (event, d) => {
            d.fx = event.x;
            d.fy = event.y;
          })
          .on('end', (event, d) => {
            if (!event.active) simulation.alphaTarget(0);
            d.fx = null;
            d.fy = null;
          })
      );

    const tooltip = document.getElementById('graph-tooltip');
    node
      .on('mouseover', (event, d) => {
        tooltip.textContent = `${d.name} (${D.ACTOR_TYPES[d.type]?.label})`;
        tooltip.style.opacity = '1';
      })
      .on('mousemove', (event) => {
        tooltip.style.left = `${event.clientX + 12}px`;
        tooltip.style.top = `${event.clientY + 12}px`;
      })
      .on('mouseout', () => {
        tooltip.style.opacity = '0';
      })
      .on('click', (_, d) => {
        if (d.id !== me?.id) openBreakdown(d.id);
      });

    simulation.on('tick', () => {
      link
        .attr('x1', (d) => d.source.x)
        .attr('y1', (d) => d.source.y)
        .attr('x2', (d) => d.target.x)
        .attr('y2', (d) => d.target.y);
      node.attr('cx', (d) => d.x).attr('cy', (d) => d.y);
    });
    graphSimulation = simulation;
  }

  function openBreakdown(targetOrgId) {
    const me = activeOrg();
    const other = getOrg(targetOrgId);
    const m = computeMatch(me, other);
    state.breakdownTarget = targetOrgId;
    saveState();
    const body = document.getElementById('breakdown-body');
    body.innerHTML = `
      <div class="breakdown">
        <p><strong>${me.name}</strong> ↔ <strong>${other.name}</strong></p>
        <dl>
          <dt>Offer → need overlap</dt><dd>${m.offerToNeed}%</dd>
          <dt>Need → offer overlap</dt><dd>${m.needToOffer}%</dd>
          <dt>CT-* taxonomy match</dt><dd>${m.taxonomy}% (${me.ctCodes.filter((c) => other.ctCodes.includes(c)).join(', ') || '—'})</dd>
          <dt>Two-way synergy (isDouble)</dt><dd>${m.isDouble ? 'Yes (+15 bonus)' : 'No'}</dd>
          <dt>Composite score</dt><dd><span class="score-pill${m.isDouble ? ' double' : ''}">${m.score}%</span></dd>
          <dt>Nexus profile</dt><dd><a href="${other.nexusUrl}" target="_blank" rel="noopener">${other.nexusUrl}</a></dd>
        </dl>
      </div>
    `;
    openDrawer('drawer-breakdown');
  }

  function renderL2() {
    const board = document.getElementById('challenge-board');
    board.innerHTML = D.PILOT_CHALLENGES.map(
      (c) => `<article class="challenge-card${c.id === state.selectedChallenge ? ' selected' : ''}" data-chal="${c.id}">
        <h3>${c.title}</h3>
        <p class="meta">${c.summary}</p>
        <div class="tag-row">${c.ctCodes.map((t) => `<span class="tag">${t}</span>`).join('')}</div>
        <span class="tag tag-pending">TRL ${c.trlRange}</span>
      </article>`
    ).join('');
    board.querySelectorAll('.challenge-card').forEach((card) => {
      card.addEventListener('click', () => {
        state.selectedChallenge = card.dataset.chal;
        saveState();
        renderL2();
      });
    });
    const chal = D.PILOT_CHALLENGES.find((c) => c.id === state.selectedChallenge);
    const detail = document.getElementById('challenge-detail');
    document.getElementById('l2-detail-title').textContent = chal.title;
    const startups = D.ORGS.filter((o) => o.actorType === 'startup');
    detail.innerHTML = startups
      .map((s) => {
        const fit = ctOverlap(s.ctCodes, chal.ctCodes);
        const pct = Math.round(fit * 100);
        return `<article class="org-card">
          <h3>${s.name}</h3>
          <span class="tag">TRL ${s.trl}</span>
          <div class="tag-row">${s.ctCodes.map((t) => `<span class="tag">${t}</span>`).join('')}</div>
          <p class="meta">Pilot fit: ${pct}% CT overlap</p>
          <a href="${s.nexusUrl}" target="_blank" rel="noopener" class="btn btn-outline btn-sm">Nexus card</a>
          <button type="button" class="btn btn-primary btn-sm btn-pilot-intro" data-org="${s.id}" style="margin-left:6px">Propose Pilot Intro</button>
        </article>`;
      })
      .join('');
    detail.querySelectorAll('.btn-pilot-intro').forEach((btn) => {
      btn.addEventListener('click', () => {
        requestIntro(btn.dataset.org, 'pilot');
        alert('Pilot intro proposed — see Intro Inbox.');
      });
    });
  }

  function renderL1() {
    const filters = document.getElementById('thesis-filters');
    const t = state.investorThesis;
    filters.innerHTML = `
      <span class="meta" style="font-weight:700">Thesis filters</span>
      <select id="th-ticket"><option value="">Ticket</option><option>150k-750k</option></select>
      <select id="th-stage"><option value="">Stage</option><option>Seed</option><option>Series A</option><option>Pre-Seed</option></select>
      <select id="th-geo"><option value="">Geography</option><option>Colombia</option><option>Peru</option><option>Mexico</option></select>
      <select id="th-vert"><option value="">Vertical</option><option>Mobility</option><option>Solar</option><option>EV</option></select>
    `;
    ['th-ticket', 'th-stage', 'th-geo', 'th-vert'].forEach((id, i) => {
      const keys = ['ticket', 'stage', 'geo', 'vertical'];
      const el = document.getElementById(id);
      el.value = t[keys[i]] || '';
      el.onchange = () => {
        state.investorThesis[keys[i]] = el.value;
        saveState();
        renderL1();
      };
    });
    filters.style.display = D.PERSONAS[state.personaKey].investor ? 'flex' : 'none';

    const grid = document.getElementById('teaser-grid');
    const investorOrg = getOrg('org-latam-angels');
    grid.innerHTML = D.BLIND_TEASERS.map((teaser) => {
      const real = getOrg(teaser.realOrgId);
      const accepted = state.blindAccepted[teaser.id];
      const thesisFit = computeMatch(investorOrg, real)?.score ?? 0;
      if (state.investorThesis.stage && real.stage !== state.investorThesis.stage) return '';
      if (state.investorThesis.geo && real.country !== state.investorThesis.geo) return '';
      if (!accepted) {
        return `<article class="teaser-card teaser-blind">
          <p class="meta">Blind teaser (identity hidden)</p>
          <p style="font-weight:700">${teaser.teaserLine}</p>
          <span class="score-pill">${thesisFit}% thesis-fit</span>
          <button type="button" class="btn btn-primary btn-sm btn-blind-request" data-teaser="${teaser.id}" style="margin-top:12px">Request Double Opt-In</button>
        </article>`;
      }
      if (accepted === 'declined') {
        return `<article class="teaser-card"><p class="meta">Declined</p><p>${teaser.teaserLine}</p></article>`;
      }
      return `<article class="teaser-card teaser-revealed">
        <span class="tag tag-verified">Accepted · identity unlocked (sample)</span>
        <h3>${real.name}</h3>
        <p class="meta">Deck: <code>sample-deck-placeholder.pdf</code> (Appwrite private bucket)</p>
        <p>Contact: sample.founder@example.org</p>
        <p class="meta">Pick a 1:1 slot:</p>
        <div class="calendar-slots" data-teaser-cal="${teaser.id}"></div>
        <p id="cal-confirm-${teaser.id}" class="meta"></p>
      </article>`;
    }).join('');

    grid.querySelectorAll('.btn-blind-request').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.teaser;
        const teaser = D.BLIND_TEASERS.find((x) => x.id === id);
        requestIntro(teaser.realOrgId, 'angel-blind');
        state.blindAccepted[id] = 'pending';
        saveState();
        alert('Double opt-in requested. Simulate acceptance in Intro Inbox.');
        renderL1();
      });
    });

    D.BLIND_TEASERS.forEach((teaser) => {
      if (state.blindAccepted[teaser.id] !== 'accepted') return;
      const wrap = grid.querySelector(`[data-teaser-cal="${teaser.id}"]`);
      if (!wrap) return;
      wrap.innerHTML = D.CALENDAR_SLOTS.map(
        (slot) =>
          `<button type="button" class="slot-chip${state.calendarSelections[teaser.id] === slot ? ' selected' : ''}" data-slot="${slot}">${slot}</button>`
      ).join('');
      wrap.querySelectorAll('.slot-chip').forEach((chip) => {
        chip.onclick = () => {
          state.calendarSelections[teaser.id] = chip.dataset.slot;
          saveState();
          document.getElementById(`cal-confirm-${teaser.id}`).textContent = `Confirmed: ${chip.dataset.slot} (sample Cal embed)`;
          logAudit(`intros.calendar_slot teaser=${teaser.id} slot=${chip.dataset.slot}`);
          renderL1();
        };
      });
    });
  }

  function renderL3() {
    const f = state.mentorFilters;
    const filt = document.getElementById('mentor-filters');
    filt.innerHTML = `
      <select id="mf-exp"><option value="">Expertise</option>
        ${['Fundraising', 'Unit Economics', 'Carbon MRV', 'Grid Regulation'].map((e) => `<option>${e}</option>`).join('')}
      </select>
      <select id="mf-lang"><option value="">Language</option><option>ES</option><option>EN</option></select>
    `;
    document.getElementById('mf-exp').value = f.expertise;
    document.getElementById('mf-lang').value = f.language;
    document.getElementById('mf-exp').onchange = (e) => {
      state.mentorFilters.expertise = e.target.value;
      saveState();
      renderL3();
    };
    document.getElementById('mf-lang').onchange = (e) => {
      state.mentorFilters.language = e.target.value;
      saveState();
      renderL3();
    };

    const grid = document.getElementById('mentor-grid');
    grid.innerHTML = D.MENTORS.filter((m) => {
      if (f.expertise && !m.expertise.includes(f.expertise)) return false;
      if (f.language && !m.languages.includes(f.language)) return false;
      return true;
    })
      .map((m) => {
        const slots = m.slots
          .map((s) => `<button type="button" class="slot-chip mentor-slot" data-mentor="${m.id}" data-slot="${s}">${s}</button>`)
          .join('');
        return `<article class="mentor-card" data-mentor="${m.id}">
          <h3>${m.name}</h3>
          <div class="tag-row">${m.expertise.map((e) => `<span class="tag">${e}</span>`).join('')}</div>
          <p class="meta">Languages: ${m.languages.join(', ')}</p>
          <div class="slot-chips">${slots}</div>
          <button type="button" class="btn btn-primary btn-sm btn-mentor-session" data-mentor="${m.id}" disabled>Request 30-min Session</button>
        </article>`;
      })
      .join('');

    const selectedSlots = {};
    grid.querySelectorAll('.mentor-slot').forEach((chip) => {
      chip.addEventListener('click', () => {
        const mid = chip.dataset.mentor;
        grid.querySelectorAll(`[data-mentor="${mid}"].mentor-slot`).forEach((c) => c.classList.remove('selected'));
        chip.classList.add('selected');
        selectedSlots[mid] = chip.dataset.slot;
        grid.querySelector(`.btn-mentor-session[data-mentor="${mid}"]`).disabled = false;
      });
    });
    grid.querySelectorAll('.btn-mentor-session').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slot = selectedSlots[btn.dataset.mentor];
        requestIntro(D.MENTORS.find((m) => m.id === btn.dataset.mentor).orgId, `mentor-session:${slot}`);
        document.getElementById('session-feedback-preview').innerHTML = `
          <h3>Post-session feedback (preview)</h3>
          <p class="meta">Session booked: ${slot} · sample only</p>
          <p>★★★★☆ — "Actionable grid regulation guidance."</p>
        `;
        alert('30-min session requested (sample).');
      });
    });
  }

  function renderL5() {
    const list = document.getElementById('grant-list');
    list.innerHTML = D.GRANTS.map(
      (g) => `<article class="grant-card${g.id === state.selectedGrant ? ' selected' : ''}" data-grant="${g.id}" style="cursor:pointer;margin-bottom:12px;border-width:2px">
        <h3>${g.title}</h3>
        <p class="meta">${g.funder} · ${g.budget} · due ${g.deadline}</p>
      </article>`
    ).join('');
    list.querySelectorAll('.grant-card').forEach((card) => {
      card.addEventListener('click', () => {
        state.selectedGrant = card.dataset.grant;
        if (!state.consortium[state.selectedGrant]) state.consortium[state.selectedGrant] = {};
        saveState();
        renderL5();
      });
    });

    const grant = D.GRANTS.find((g) => g.id === state.selectedGrant);
    const cons = state.consortium[grant.id] || {};
    const builder = document.getElementById('grant-builder');
    const filled = grant.roles.filter((r) => cons[r.key]).length;
    const readiness = Math.round((filled / grant.roles.length) * 100);

    builder.innerHTML = `
      <p class="meta">${grant.title}</p>
      <div class="role-slots">
        ${grant.roles
          .map((role) => {
            const assigned = cons[role.key];
            const org = assigned ? getOrg(assigned) : null;
            return `<div class="role-slot${org ? ' filled' : ''}">
              <strong>${role.label}</strong>
              ${org ? `<br/>${org.name} · ${org.ctCodes.join(', ')}` : '<br/><span class="meta">Click a matched actor below</span>'}
            </div>`;
          })
          .join('')}
      </div>
      <p><strong>Readiness</strong> ${readiness}%</p>
      <div class="readiness-meter"><div style="width:${readiness}%"></div></div>
      <h3 style="font-size:14px;color:var(--deep-blue)">Matched ecosystem actors</h3>
      <div class="card-grid" id="consortium-actors"></div>
    `;

    const actors = document.getElementById('consortium-actors');
    actors.innerHTML = D.ORGS.filter((o) => ['startup', 'university', 'municipality', 'funder', 'ngo'].includes(o.actorType))
      .slice(0, 10)
      .map((o) => {
        const org = getOrg(o.id);
        return `<article class="org-card" style="cursor:pointer" data-consortium-org="${o.id}">
          <h3>${org.name}</h3>
          <div class="tag-row">${org.ctCodes.map((t) => `<span class="tag">${t}</span>`).join('')}</div>
          <p class="meta">${org.actorType}</p>
        </article>`;
      })
      .join('');
    actors.querySelectorAll('[data-consortium-org]').forEach((card) => {
      card.addEventListener('click', () => {
        const orgId = card.dataset.consortiumOrg;
        const org = getOrg(orgId);
        const emptyRole = grant.roles.find((r) => !cons[r.key]);
        if (!emptyRole) return;
        const hintMatch = rHintsMatch(org.ctCodes, emptyRole.ctHints);
        if (!hintMatch && !confirm('CT-* hint mismatch — assign anyway? (demo)')) return;
        cons[emptyRole.key] = orgId;
        state.consortium[grant.id] = cons;
        saveState();
        logAudit(`consortium.assign grant=${grant.id} role=${emptyRole.key} org=${orgId}`);
        renderL5();
      });
    });
  }

  function rHintsMatch(codes, hints) {
    return hints.some((h) => codes.includes(h));
  }

  function renderInbox() {
    const list = document.getElementById('inbox-list');
    const filter = state.inboxFilter;
    const items = state.intros.filter((i) => filter === 'all' || i.status === filter);
    list.innerHTML =
      items.length === 0
        ? '<p class="meta">No intro requests yet.</p>'
        : items
            .map((intro) => {
              const from = getOrg(intro.fromOrgId);
              const to = getOrg(intro.toOrgId);
              const statusClass = intro.status;
              let extra = '';
              if (intro.status === 'pending') {
                extra = `<div class="inbox-actions">
                  <button type="button" class="btn btn-secondary btn-sm btn-sim-accept" data-id="${intro.id}">Simulate Counterparty Accept</button>
                  <button type="button" class="btn btn-outline btn-sm btn-sim-decline" data-id="${intro.id}">Simulate Decline</button>
                </div>`;
              }
              if (intro.status === 'accepted') {
                extra = `<div class="contact-card">
                  <strong>Private contact (sample)</strong><br/>
                  sample.founder@example.org · +1 (555) 010-9999
                </div>
                <p class="meta">Post-accept 1:1 slots:</p>
                <div class="calendar-slots inbox-cal" data-intro="${intro.id}"></div>
              `;
              }
              return `<article class="inbox-item ${statusClass}">
                <span class="tag tag-${intro.status === 'accepted' ? 'verified' : 'pending'}">${intro.status}</span>
                <p><strong>${from?.name}</strong> → <strong>${to?.name}</strong></p>
                <p class="meta">${intro.context} · ${intro.createdAt}</p>
                ${extra}
              </article>`;
            })
            .join('');

    list.querySelectorAll('.btn-sim-accept').forEach((btn) => {
      btn.addEventListener('click', () => {
        const intro = state.intros.find((i) => i.id === btn.dataset.id);
        intro.status = 'accepted';
        logAudit(`match_responses.accept intro=${intro.id}`);
        const blind = D.BLIND_TEASERS.find((t) => t.realOrgId === intro.toOrgId || t.realOrgId === intro.fromOrgId);
        if (blind) state.blindAccepted[blind.id] = 'accepted';
        saveState();
        renderInbox();
        renderInboxBadge();
        renderL1();
      });
    });
    list.querySelectorAll('.btn-sim-decline').forEach((btn) => {
      btn.addEventListener('click', () => {
        const intro = state.intros.find((i) => i.id === btn.dataset.id);
        intro.status = 'declined';
        logAudit(`match_responses.decline intro=${intro.id}`);
        saveState();
        renderInbox();
        renderInboxBadge();
      });
    });

    state.intros
      .filter((i) => i.status === 'accepted')
      .forEach((intro) => {
        const wrap = list.querySelector(`[data-intro="${intro.id}"]`);
        if (!wrap) return;
        wrap.innerHTML = D.CALENDAR_SLOTS.slice(0, 4)
          .map((s) => `<button type="button" class="slot-chip" data-intro-slot="${intro.id}:${s}">${s}</button>`)
          .join('');
        wrap.querySelectorAll('.slot-chip').forEach((chip) => {
          chip.onclick = () => {
            logAudit(`intros.slot_booked ${chip.dataset.introSlot}`);
            alert(`Booked ${chip.textContent} (sample)`);
          };
        });
      });

    document.getElementById('audit-log').textContent = state.auditLog.join('\n') || '(empty)';
  }

  function renderBoundary() {
    const b = D.BOUNDARY_TABLE;
    document.getElementById('boundary-content').innerHTML = `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
        <div>
          <h3 style="color:var(--deep-blue)">Public Static Nexus HTML</h3>
          <table class="boundary-table"><thead><tr><th>Field</th><th>Example</th><th>Note</th></tr></thead>
          <tbody>${b.public.map((r) => `<tr><td>${r.field}</td><td>${r.example}</td><td>${r.note}</td></tr>`).join('')}</tbody></table>
        </div>
        <div>
          <h3 style="color:var(--deep-blue)">Private VPS Appwrite</h3>
          <table class="boundary-table"><thead><tr><th>Field</th><th>Example</th><th>Note</th></tr></thead>
          <tbody>${b.private.map((r) => `<tr><td>${r.field}</td><td>${r.example}</td><td>${r.note}</td></tr>`).join('')}</tbody></table>
        </div>
      </div>
    `;
  }

  function openDrawer(id) {
    document.getElementById('overlay').classList.add('open');
    document.getElementById(id).classList.add('open');
  }

  function closeAll() {
    document.querySelectorAll('.drawer, .modal').forEach((el) => el.classList.remove('open'));
    document.getElementById('overlay').classList.remove('open');
  }

  function setLane(lane) {
    state.lane = lane;
    saveState();
    document.querySelectorAll('.lane-tab').forEach((t) => {
      const on = t.dataset.lane === lane;
      t.classList.toggle('active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    document.querySelectorAll('.lane-panel').forEach((p) => p.classList.toggle('active', p.id === `lane-${lane}`));
    if (lane === 'l4' && state.l4Sub === 'graph') setTimeout(renderGraph, 50);
  }

  function setL4Sub(sub) {
    state.l4Sub = sub;
    saveState();
    document.querySelectorAll('#l4-subtabs .subtab').forEach((b) => b.classList.toggle('active', b.dataset.l4 === sub));
    document.querySelectorAll('.l4-view').forEach((v) => v.classList.toggle('active', v.id === `l4-${sub}`));
    if (sub === 'graph') setTimeout(renderGraph, 50);
    if (sub === 'overview') renderL4Kpis();
  }

  function renderAll() {
    renderInboxBadge();
    renderL4Kpis();
    renderProfileEditor();
    renderMarketplaceFilters();
    renderMarketplace();
    renderMatchesList();
    renderRooms();
    if (state.l4Sub === 'graph') renderGraph();
    renderL2();
    renderL1();
    renderL3();
    renderL5();
    renderBoundary();
    renderInbox();
  }

  function wireUi() {
    document.querySelectorAll('.lane-tab').forEach((tab) => {
      tab.addEventListener('click', () => setLane(tab.dataset.lane));
    });
    document.querySelectorAll('#l4-subtabs .subtab').forEach((btn) => {
      btn.addEventListener('click', () => setL4Sub(btn.dataset.l4));
    });
    document.getElementById('btn-inbox').onclick = () => {
      renderInbox();
      openDrawer('drawer-inbox');
    };
    document.getElementById('btn-boundary').onclick = () => {
      renderBoundary();
      document.getElementById('overlay').classList.add('open');
      document.getElementById('modal-boundary').classList.add('open');
    };
    document.getElementById('btn-reset').onclick = () => {
      if (confirm('Reset all demo state?')) {
        localStorage.removeItem(STORAGE_KEY);
        state = defaultState();
        renderAll();
        setLane('l4');
        setL4Sub('overview');
      }
    };
    document.getElementById('overlay').onclick = closeAll;
    document.querySelectorAll('[data-close]').forEach((btn) => {
      btn.addEventListener('click', closeAll);
    });
    document.getElementById('breakdown-request-intro').onclick = () => {
      if (state.breakdownTarget) {
        requestIntro(state.breakdownTarget, 'breakdown');
        closeAll();
        alert('Intro requested.');
      }
    };
    document.getElementById('export-matches-csv').onclick = exportMatchesCsv;
    document.getElementById('toggle-synergy-edges').checked = state.graphSynergyHighlight;
    document.getElementById('toggle-synergy-edges').onchange = (e) => {
      state.graphSynergyHighlight = e.target.checked;
      saveState();
      renderGraph();
    };
    document.querySelectorAll('.inbox-filter').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.inboxFilter = btn.dataset.inboxFilter;
        document.querySelectorAll('.inbox-filter').forEach((b) => b.classList.toggle('active', b === btn));
        saveState();
        renderInbox();
      });
    });
  }

  initNav();
  initPersonaSelect();
  wireUi();
  setLane(state.lane);
  setL4Sub(state.l4Sub);
  renderAll();
})();