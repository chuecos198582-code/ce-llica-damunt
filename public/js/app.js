const DEFAULT_CREST = 'https://files.fcf.cat/escudos/clubes/escudos/00100_0000833585_lliadamunt_200.png';
const CREST_BASE = 'https://files.fcf.cat/escudos/clubes/escudos/';

let clubData = window.INITIAL_CLUB_DATA || null;
let fcfResults = window.INITIAL_FCF_RESULTS || { updatedAt: null, teams: {} };
let fcfStandings = window.INITIAL_FCF_STANDINGS || { standings: {} };
let activeResultsFilter = 'all';
let activeTeamsFilter = 'all';
let activeStandingsFilter = 'all';
let selectedStandingsSlug = 'all';

function renderAll() {
  if (!clubData) return;
  renderStats();
  renderResultsSection();
  renderNews();
  renderSponsors();
  renderTeamsGrid();
  populateStandingsSelect();
  renderStandingsSection();
  renderFacilitiesAndKits();
  renderOrganization();
  renderContact();
  renderHistory();
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 3000) {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(id);
  }
}

async function init() {
  setupNavigation();
  setupFilterListeners();
  setupModal();

  // Renderitzat immediat des del paquet local integrat
  renderAll();

  if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
    try {
      const [clubJson, fcfJson, stJson] = await Promise.all([
        fetchWithTimeout('/api/club', {}, 2500).catch(() => null),
        fetchWithTimeout('/api/fcf/results', {}, 2500).catch(() => null),
        fetchWithTimeout('/api/fcf/standings', {}, 2500).catch(() => null)
      ]);
      if (clubJson) clubData = clubJson;
      if (fcfJson && fcfJson.teams) fcfResults = fcfJson;
      if (stJson && stJson.standings) fcfStandings = stJson;
      renderAll();
    } catch (err) {
      console.warn('Usant dades integrades locals:', err.message);
    }
  }

  setupNewsToggle();
  setupCookieBanner();
  handleInitialHash();
}

function setupNewsToggle() {
  const btn = document.getElementById('btn-toggle-all-news');
  const wrap = document.getElementById('news-archive-wrap');
  if (!btn || !wrap) return;
  btn.addEventListener('click', () => {
    const open = wrap.style.display === 'none';
    wrap.style.display = open ? 'block' : 'none';
    btn.textContent = open ? 'Amagar notícies anteriors' : 'Veure totes les notícies';
    if (open) wrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}

function setupCookieBanner() {
  const banner = document.getElementById('cookie-banner');
  if (!banner) return;
  const KEY = 'cellica_cookies';
  let choice = null;
  try { choice = localStorage.getItem(KEY); } catch {}
  if (!choice) banner.hidden = false;
  const save = (val) => {
    try { localStorage.setItem(KEY, val); } catch {}
    banner.hidden = true;
  };
  document.getElementById('cookie-accept')?.addEventListener('click', () => save('accepted'));
  document.getElementById('cookie-reject')?.addEventListener('click', () => save('necessary'));
  document.getElementById('cookie-reopen')?.addEventListener('click', () => {
    try { localStorage.removeItem(KEY); } catch {}
    banner.hidden = false;
  });
}

function setupNavigation() {
  const mobileBtn = document.getElementById('mobile-menu-btn');
  const mainNav = document.getElementById('main-nav');

  if (mobileBtn && mainNav) {
    mobileBtn.addEventListener('click', () => {
      const isOpen = mainNav.classList.toggle('open');
      mobileBtn.setAttribute('aria-expanded', String(isOpen));
    });
  }

  document.querySelectorAll('[data-nav]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      const targetView = el.getAttribute('data-nav');
      const scrollTarget = el.getAttribute('data-scroll');
      switchView(targetView, scrollTarget);
      if (mainNav) mainNav.classList.remove('open');
    });
  });

  document.querySelectorAll('.subnav-btn[data-scroll]:not([data-nav])').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.subnav-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const targetId = btn.getAttribute('data-scroll');
      const sec = document.getElementById(targetId);
      if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  const btnGoResults = document.getElementById('btn-go-results');
  if (btnGoResults) {
    btnGoResults.addEventListener('click', () => {
      const sec = document.getElementById('resultats-fcf');
      if (sec) sec.scrollIntoView({ behavior: 'smooth' });
    });
  }
}

function switchView(viewName, scrollId = null) {
  const validViews = ['inici', 'club', 'historia', 'legal'];
  const target = validViews.includes(viewName) ? viewName : 'inici';

  document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
  const activeSec = document.getElementById(`view-${target}`);
  if (activeSec) activeSec.classList.add('active');

  document.querySelectorAll('.main-nav > .nav-link, .main-nav .nav-dropdown > .nav-link').forEach((link) => {
    link.classList.toggle('active', link.getAttribute('data-nav') === target);
  });

  history.replaceState(null, '', `#${target}`);

  if (scrollId) {
    setTimeout(() => {
      const el = document.getElementById(scrollId);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 65);
  } else {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

function jumpToTeamStandings(fcfSlug) {
  activeStandingsFilter = 'all';
  selectedStandingsSlug = fcfSlug || 'all';
  const sBar = document.getElementById('standings-filter-bar');
  if (sBar) {
    sBar.querySelectorAll('.filter-pill').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-sfilter') === 'all');
    });
  }
  const sel = document.getElementById('standings-team-select');
  if (sel) sel.value = selectedStandingsSlug;
  renderStandingsSection();
  closeModal();
  switchView('inici', 'classificacions-section');
}

function handleInitialHash() {
  const hash = (window.location.hash || '').replace('#', '');
  if (['inici', 'club', 'historia', 'legal'].includes(hash)) {
    switchView(hash);
  }
}

function renderStats() {
  const s = clubData.club.stats;
  document.querySelectorAll('.stat-teams-val').forEach((el) => { el.textContent = s.teams; });
  document.querySelectorAll('.stat-players-val').forEach((el) => { el.textContent = s.players; });
  document.querySelectorAll('.stat-coaches-val').forEach((el) => { el.textContent = s.coaches; });
  document.querySelectorAll('.stat-founded-val').forEach((el) => { el.textContent = s.founded; });
}

function isLlicaTeamName(name = '') {
  const norm = String(name || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
  return (norm.includes('LLICA') || norm.includes('LLISSA')) && norm.includes('AMUNT');
}

function computeOutcome(match) {
  if (!match || match.homeScore == null || match.awayScore == null) {
    return { code: 'P', label: 'Pendent', scoreClass: '', goalsFor: 0, goalsAgainst: 0 };
  }
  const homeIsLlica = isLlicaTeamName(match.homeTeam);
  const awayIsLlica = isLlicaTeamName(match.awayTeam);
  const hs = Number(match.homeScore);
  const as = Number(match.awayScore);
  if (Number.isNaN(hs) || Number.isNaN(as)) {
    return { code: 'P', label: 'Pendent', scoreClass: '', goalsFor: 0, goalsAgainst: 0 };
  }

  const gf = homeIsLlica ? hs : (awayIsLlica ? as : hs);
  const ga = homeIsLlica ? as : (awayIsLlica ? hs : as);

  if (gf > ga) return { code: 'W', label: 'Victòria', scoreClass: 'score-win', goalsFor: gf, goalsAgainst: ga };
  if (gf === ga) return { code: 'D', label: 'Empat', scoreClass: 'score-draw', goalsFor: gf, goalsAgainst: ga };
  return { code: 'L', label: 'Derrota', scoreClass: 'score-loss', goalsFor: gf, goalsAgainst: ga };
}

function formatSyncDate(iso) {
  if (!iso) return 'Actualitzat el 08/12/2026 a les 16:18h';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return 'Actualitzat el 08/12/2026 a les 16:18h';
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    const hh = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return `Actualitzat el ${dd}/${mm}/${yyyy} a les ${hh}:${min}h`;
  } catch {
    return 'Actualitzat el 08/12/2026 a les 16:18h';
  }
}

function renderResultsSection() {
  const timeEl = document.getElementById('fcf-sync-time');
  if (timeEl) {
    timeEl.textContent = formatSyncDate(fcfResults.updatedAt);
  }

  const federatedTeams = clubData.teams.filter((t) => Boolean(t.fcfSlug));

  const filtered = federatedTeams.filter((team) => {
    if (activeResultsFilter === 'all') return true;
    if (activeResultsFilter === 'femeni') return team.gender === 'Femení';
    if (activeResultsFilter === 'senior-juvenil') return ['1r Equip', 'Juvenil A'].includes(team.stage);
    if (activeResultsFilter === 'f11-base') return ['Cadet', 'Infantil'].includes(team.stage);
    if (activeResultsFilter === 'f7-base') return ['Aleví', 'Benjamí', 'Prebenjamí', 'Escola'].includes(team.stage);
    return true;
  });

  const grid = document.getElementById('results-grid');
  if (!grid) return;

  grid.innerHTML = filtered.map((team) => {
    const tData = fcfResults.teams?.[team.fcfSlug] || {};
    const last = tData.lastMatch;
    const next = tData.nextMatch;
    const out = computeOutcome(last);

    const bodyHtml = last
      ? `
        <div class="match-meta-top">
          <span>${escapeHtml(last.matchday || 'Última jornada')} · ${escapeHtml(last.date || '')}</span>
          <span class="outcome-pill outcome-${out.code}">${out.label}</span>
        </div>
        <div class="scoreboard-row">
          <div class="sb-club">
            <img src="${escapeAttr(last.homeCrest || (isLlicaTeamName(last.homeTeam) ? DEFAULT_CREST : './img/rival-shield.svg'))}" alt="" class="sb-crest" onerror="this.src='./img/rival-shield.svg'" />
            <span class="sb-name ${isLlicaTeamName(last.homeTeam) ? 'is-llica' : ''}">${escapeHtml(last.homeTeam)}</span>
          </div>
          <div class="sb-score-box ${out.scoreClass}">
            ${escapeHtml(String(last.homeScore))} - ${escapeHtml(String(last.awayScore))}
          </div>
          <div class="sb-club">
            <img src="${escapeAttr(last.awayCrest || (isLlicaTeamName(last.awayTeam) ? DEFAULT_CREST : './img/rival-shield.svg'))}" alt="" class="sb-crest" onerror="this.src='./img/rival-shield.svg'" />
            <span class="sb-name ${isLlicaTeamName(last.awayTeam) ? 'is-llica' : ''}">${escapeHtml(last.awayTeam)}</span>
          </div>
        </div>
      `
      : `
        <div class="match-meta-top">
          <span>Lliga FCF 2026/2027</span>
          <span class="outcome-pill outcome-P">En competició</span>
        </div>
        <p style="font-size:0.86rem;color:var(--slate-500);margin:0.5rem 0;">Consulta el calendari complet d'aquest grup a la fitxa de l'equip o a la FCF.</p>
      `;

    const nextHtml = next
      ? `
        <div class="next-fixture-strip">
          <span class="next-label">Pròxim (${escapeHtml(next.matchday || 'Jornada')})</span>
          <span class="next-rival">${escapeHtml(next.opponent || `${next.homeTeam} vs ${next.awayTeam}`)} · <strong>${escapeHtml(next.date || '')} ${escapeHtml(next.time || '')}</strong></span>
        </div>
      `
      : '';

    return `
      <article class="match-card">
        <div class="match-card-header">
          <span class="match-team-label">${escapeHtml(team.name)}</span>
          <span class="match-cat-badge">${escapeHtml(team.category)} · ${escapeHtml(team.group)}</span>
        </div>
        <div class="match-card-body">
          ${bodyHtml}
          ${nextHtml}
        </div>
        <div class="match-card-footer">
          <button class="btn-link-card" data-open-team="${escapeAttr(team.id)}">Calendari</button>
          <button class="btn-link-card" data-jump-standing="${escapeAttr(team.fcfSlug)}">Classificació</button>
          <a href="${escapeAttr(team.fcfUrl)}" target="_blank" rel="noopener" style="color:var(--slate-700);">FCF ↗</a>
        </div>
      </article>
    `;
  }).join('');

  grid.querySelectorAll('[data-open-team]').forEach((btn) => {
    btn.addEventListener('click', () => openTeamModal(btn.getAttribute('data-open-team')));
  });
  grid.querySelectorAll('[data-jump-standing]').forEach((btn) => {
    btn.addEventListener('click', () => jumpToTeamStandings(btn.getAttribute('data-jump-standing')));
  });
}

function setupFilterListeners() {
  const rBar = document.getElementById('results-filter-bar');
  if (rBar) {
    rBar.querySelectorAll('.filter-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        rBar.querySelectorAll('.filter-pill').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        activeResultsFilter = btn.getAttribute('data-rfilter');
        renderResultsSection();
      });
    });
  }

  const tBar = document.getElementById('teams-filter-bar');
  if (tBar) {
    tBar.querySelectorAll('.filter-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        tBar.querySelectorAll('.filter-pill').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        activeTeamsFilter = btn.getAttribute('data-tfilter');
        renderTeamsGrid();
      });
    });
  }

  const sBar = document.getElementById('standings-filter-bar');
  if (sBar) {
    sBar.querySelectorAll('.filter-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        sBar.querySelectorAll('.filter-pill').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        activeStandingsFilter = btn.getAttribute('data-sfilter');
        selectedStandingsSlug = 'all';
        const sel = document.getElementById('standings-team-select');
        if (sel) sel.value = 'all';
        renderStandingsSection();
      });
    });
  }

  const stSelect = document.getElementById('standings-team-select');
  if (stSelect) {
    stSelect.addEventListener('change', () => {
      selectedStandingsSlug = stSelect.value;
      renderStandingsSection();
    });
  }
}

function populateStandingsSelect() {
  const sel = document.getElementById('standings-team-select');
  if (!sel || !clubData) return;
  const fcfTeams = clubData.teams.filter((t) => Boolean(t.fcfSlug));
  sel.innerHTML =
    `<option value="all">Mostrar tots els equips (${fcfTeams.length})</option>` +
    fcfTeams.map((t) => `<option value="${escapeAttr(t.fcfSlug)}">${escapeHtml(t.name)} — ${escapeHtml(t.category)} (${escapeHtml(t.group)})</option>`).join('');
  sel.value = selectedStandingsSlug;
}

function formatOrdinalCat(n) {
  if (n === 1) return '1r';
  if (n === 2) return '2n';
  if (n === 3) return '3r';
  if (n === 4) return '4t';
  return `${n}è`;
}

function renderStandingsSection() {
  const container = document.getElementById('standings-list');
  if (!container || !clubData) return;

  const federatedTeams = clubData.teams.filter((t) => Boolean(t.fcfSlug));
  const filtered = federatedTeams.filter((team) => {
    if (selectedStandingsSlug !== 'all') {
      return team.fcfSlug === selectedStandingsSlug;
    }
    if (activeStandingsFilter === 'all') return true;
    if (activeStandingsFilter === 'femeni') return team.gender === 'Femení';
    if (activeStandingsFilter === 'senior-juvenil') return ['1r Equip', 'Juvenil A'].includes(team.stage);
    if (activeStandingsFilter === 'f11-base') return ['Cadet', 'Infantil'].includes(team.stage);
    if (activeStandingsFilter === 'f7-base') return ['Aleví', 'Benjamí', 'Prebenjamí', 'Escola'].includes(team.stage);
    return true;
  });

  container.innerHTML = filtered.map((team) => {
    const st = fcfStandings?.standings?.[team.fcfSlug];
    if (!st) {
      return '';
    }

    if (st.noStandings) {
      const clubs = st.groupTeams || [];
      return `
        <article class="standing-card" id="standing-${escapeAttr(team.fcfSlug)}">
          <div class="standing-card-header">
            <div class="standing-card-title">
              <h3>${escapeHtml(team.name)}</h3>
              <span class="standing-card-sub">${escapeHtml(team.category)} · ${escapeHtml(team.group)}</span>
            </div>
            <span class="standing-rank-pill">Etapa Formativa FCF</span>
          </div>
          <div style="padding:1rem 1.2rem 0.2rem;font-size:0.86rem;color:var(--slate-700);">
            ${escapeHtml(st.note || 'Categoria formativa sense classificació per punts.')}
          </div>
          <div class="debutant-clubs-grid">
            ${clubs.map(([cName, cFile]) => `
              <div class="debutant-club-chip" style="${isLlicaTeamName(cName) ? 'background:#dbeafe;border-color:#60a5fa;' : ''}">
                <img src="${escapeAttr(cFile ? CREST_BASE + cFile : './img/rival-shield.svg')}" alt="" class="st-crest" onerror="this.src='./img/rival-shield.svg'" />
                <span>${escapeHtml(cName)}</span>
              </div>
            `).join('')}
          </div>
          <div class="standing-card-footer">
            <span>Lliga Formativa Federació Catalana de Futbol</span>
            <a href="${escapeAttr(st.url || team.fcfUrl)}" target="_blank" rel="noopener" style="font-weight:800;color:var(--royal-700);">Veure a fcf.cat ↗</a>
          </div>
        </article>
      `;
    }

    const rows = st.rows || [];
    const zones = st.zones || {};
    const posColors = {};
    Object.values(zones).forEach((z) => {
      (z.positions || []).forEach((p) => { posColors[p] = z.color; });
    });

    const llicaRow = rows.find((r) => isLlicaTeamName(r[1]));
    const rankPillText = llicaRow
      ? `${formatOrdinalCat(llicaRow[0])} classificat · ${llicaRow[2]} pts`
      : team.group;

    const legendEntries = Object.entries(zones);
    const legendHtml = legendEntries.length
      ? `<div class="zone-legend">
          ${legendEntries.map(([zName, zObj]) => `
            <span class="zone-item">
              <span class="zone-dot" style="background:${escapeAttr(zObj.color)};"></span>
              ${escapeHtml(zName)}
            </span>
          `).join('')}
        </div>`
      : `<span>Classificació oficial FCF 2026/2027</span>`;

    return `
      <article class="standing-card" id="standing-${escapeAttr(team.fcfSlug)}">
        <div class="standing-card-header">
          <div class="standing-card-title">
            <h3>${escapeHtml(team.name)}</h3>
            <span class="standing-card-sub">${escapeHtml(team.category)} · ${escapeHtml(team.group)}</span>
          </div>
          <span class="standing-rank-pill">${escapeHtml(rankPillText)}</span>
        </div>
        <div class="standing-table-wrap">
          <table class="standing-table">
            <thead>
              <tr>
                <th>Pos</th>
                <th class="th-team">Equip</th>
                <th>PTS</th>
                <th>PJ</th>
                <th>PG</th>
                <th>PE</th>
                <th>PP</th>
                <th>GF</th>
                <th>GC</th>
                <th>DIF</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map((r) => {
                const [pos, tName, pts, pj, pg, pe, pp, gf, gc, crestFile] = r;
                const isLlica = isLlicaTeamName(tName);
                const zColor = posColors[pos];
                const badgeStyle = zColor
                  ? `background:${zColor};color:#ffffff;`
                  : '';
                const dif = Number(gf) - Number(gc);
                const difStr = dif > 0 ? `+${dif}` : String(dif);
                const crestSrc = crestFile
                  ? (crestFile.startsWith('http') ? crestFile : CREST_BASE + crestFile)
                  : './img/rival-shield.svg';
                return `
                  <tr class="${isLlica ? 'row-llica' : ''}">
                    <td><span class="pos-badge" style="${badgeStyle}">${pos}</span></td>
                    <td class="td-team">
                      <img src="${escapeAttr(crestSrc)}" alt="" class="st-crest" loading="lazy" onerror="this.src='./img/rival-shield.svg'" />
                      <span>${escapeHtml(tName)}</span>
                    </td>
                    <td class="td-pts">${pts}</td>
                    <td>${pj}</td>
                    <td>${pg}</td>
                    <td>${pe}</td>
                    <td>${pp}</td>
                    <td>${gf}</td>
                    <td>${gc}</td>
                    <td>${difStr}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
        <div class="standing-card-footer">
          ${legendHtml}
          <a href="${escapeAttr(st.url || team.fcfUrl)}" target="_blank" rel="noopener" style="font-weight:800;color:var(--royal-700);">Classificació FCF ↗</a>
        </div>
      </article>
    `;
  }).join('');
}

function renderTeamsGrid() {
  const grid = document.getElementById('teams-grid');
  if (!grid || !clubData) return;

  const filtered = clubData.teams.filter((team) => {
    if (activeTeamsFilter === 'all') return true;
    if (activeTeamsFilter === 'femeni') return team.gender === 'Femení';
    return team.stage === activeTeamsFilter;
  });

  grid.innerHTML = filtered.map((team) => {
    const tData = team.fcfSlug ? fcfResults.teams?.[team.fcfSlug] : null;
    const st = team.fcfSlug ? fcfStandings?.standings?.[team.fcfSlug] : null;
    const llicaRow = st?.rows ? st.rows.find((r) => isLlicaTeamName(r[1])) : null;
    const last = tData?.lastMatch;
    const next = tData?.nextMatch;

    const photoHtml = team.photo
      ? `<img src="${escapeAttr(team.photo)}" alt="Plantilla ${escapeAttr(team.name)}" class="team-photo-real" loading="lazy" />`
      : `
        <div class="team-placeholder-art">
          <img src="${DEFAULT_CREST}" alt="Escut C.E. Lliçà d'Amunt" />
          <span class="team-placeholder-caption">Plantilla ${escapeHtml(team.name)} · 26/27</span>
        </div>
      `;

    let miniInfo = `<strong>Competició:</strong> ${escapeHtml(team.category)} (${escapeHtml(team.group)})`;
    if (last) {
      const out = computeOutcome(last);
      const badgeColor = out.code === 'W' ? '#16a34a' : (out.code === 'D' ? '#111111' : '#dc2626');
      miniInfo = `
        ${llicaRow ? `<div style="margin-bottom:4px;color:var(--royal-700);font-weight:800;">Posició actual: ${formatOrdinalCat(llicaRow[0])} (${llicaRow[2]} pts)</div>` : ''}
        <div><strong>Últim:</strong> ${escapeHtml(last.homeTeam)} <span style="background:${badgeColor};color:#fff;padding:1px 6px;border-radius:4px;font-weight:800;">${last.homeScore}-${last.awayScore}</span> ${escapeHtml(last.awayTeam)}</div>
        ${next ? `<div style="margin-top:5px;color:var(--slate-500);"><strong>Pròxim:</strong> ${escapeHtml(next.date || '')} ${escapeHtml(next.time || '')} (${escapeHtml(next.opponent || 'Lliga FCF')})</div>` : ''}
      `;
    }

    const isFem = team.gender === 'Femení';

    return `
      <article class="team-card">
        <div class="team-photo-banner">
          ${photoHtml}
          <div class="team-badges-overlay">
            <span class="badge-stage">${escapeHtml(team.stage === 'Veterans i Veteranes' ? team.name : team.stage)}</span>
            <span class="badge-format ${isFem ? 'badge-fem' : ''}">${isFem ? 'Femení · ' : ''}${escapeHtml(team.format)}</span>
          </div>
        </div>
        <div class="team-card-content">
          <h3>${escapeHtml(team.name)}</h3>
          <div class="team-league">${escapeHtml(team.category)} · ${escapeHtml(team.group)}</div>
          <div class="team-mini-score">${miniInfo}</div>
          <div class="team-card-actions">
            <button class="btn-team-detail" data-open-team="${escapeAttr(team.id)}">Fitxa i Calendari</button>
            ${team.fcfSlug ? `<button class="btn-team-fcf" style="border:none;" data-jump-standing="${escapeAttr(team.fcfSlug)}">Classificació</button>` : ''}
            ${team.fcfUrl ? `<a href="${escapeAttr(team.fcfUrl)}" target="_blank" rel="noopener" class="btn-team-fcf">FCF ↗</a>` : ''}
          </div>
        </div>
      </article>
    `;
  }).join('');

  grid.querySelectorAll('[data-open-team]').forEach((btn) => {
    btn.addEventListener('click', () => openTeamModal(btn.getAttribute('data-open-team')));
  });
  grid.querySelectorAll('[data-jump-standing]').forEach((btn) => {
    btn.addEventListener('click', () => jumpToTeamStandings(btn.getAttribute('data-jump-standing')));
  });
}

function newsCardHtml(item) {
  return `
    <article class="news-card">
      <div class="news-img-wrap">
        <img src="${escapeAttr(item.image)}" alt="${escapeAttr(item.title)}" loading="lazy" />
        <span class="news-badge">${escapeHtml(item.badge)}</span>
      </div>
      <div class="news-body">
        <div class="news-meta-row">
          <span class="news-created-at">📅 Data de creació: ${escapeHtml(item.createdAt || item.date || '')}</span>
        </div>
        <h3>${escapeHtml(item.title)}</h3>
        <p>${escapeHtml(item.summary)}</p>
        ${item.scorers ? `<div class="news-scorers-box">⚽ ${escapeHtml(item.scorers)}</div>` : ''}
        <a href="${escapeAttr(item.link)}" target="_blank" rel="noopener" class="btn btn-primary" style="align-self:flex-start;">
          ${escapeHtml(item.linkLabel)} ↗
        </a>
      </div>
    </article>
  `;
}

function renderNews() {
  const grid = document.getElementById('news-grid');
  if (!grid || !clubData.news) return;
  const FEATURED = 4;
  const featured = clubData.news.slice(0, FEATURED);
  const older = clubData.news.slice(FEATURED);

  grid.innerHTML = featured.map(newsCardHtml).join('');

  const archiveGrid = document.getElementById('news-archive-grid');
  const archiveCount = document.getElementById('news-archive-count');
  const toggleBtn = document.getElementById('btn-toggle-all-news');
  if (archiveGrid) archiveGrid.innerHTML = older.map(newsCardHtml).join('');
  if (archiveCount) archiveCount.textContent = `${older.length} notícies`;
  if (toggleBtn) toggleBtn.style.display = older.length ? '' : 'none';
}

function renderSponsors() {
  const grid = document.getElementById('sponsors-grid');
  if (!grid || !clubData.sponsors) return;

  grid.innerHTML = clubData.sponsors.map((sp) => {
    const inner = `
      <img src="${escapeAttr(sp.logo)}" alt="${escapeAttr(sp.name)}" loading="lazy" />
      <span class="sponsor-name">${escapeHtml(sp.name)}</span>
    `;
    return sp.url
      ? `<a href="${escapeAttr(sp.url)}" target="_blank" rel="noopener" class="sponsor-card">${inner}</a>`
      : `<div class="sponsor-card">${inner}</div>`;
  }).join('');
}

function renderFacilitiesAndKits() {
  const facEl = document.getElementById('facilities-container');
  const f = clubData.club.facilities;
  if (facEl && f) {
    facEl.innerHTML = `
      <div>
        <span class="eyebrow">LES NOSTRES INSTAL·LACIONS</span>
        <h2 class="section-title">${escapeHtml(f.name)}</h2>
        <p style="color:var(--royal-700);font-weight:700;margin-top:0;">${escapeHtml(f.surface)}</p>
        <ul class="feature-list">
          ${f.features.map((feat) => `<li>${escapeHtml(feat)}</li>`).join('')}
        </ul>
      </div>
      <div>
        <img src="${escapeAttr(f.imageUrl)}" alt="${escapeAttr(f.name)}" class="facility-img" loading="lazy" />
      </div>
    `;
  }

  const kitsEl = document.getElementById('kits-container');
  if (kitsEl && clubData.club.kits) {
    kitsEl.innerHTML = clubData.club.kits.map((k) => `
      <div class="kit-card">
        <div class="kit-swatch" style="background: linear-gradient(135deg, ${k.primaryColor} 55%, ${k.secondaryColor} 55%);"></div>
        <div>
          <span style="font-size:0.74rem;font-weight:800;color:var(--royal-700);text-transform:uppercase;">Marca Oficial ${escapeHtml(k.supplier)}</span>
          <h3 style="font-size:1.05rem;margin:0.15rem 0 0.3rem;color:var(--navy-900);">${escapeHtml(k.title)}</h3>
          <p style="font-size:0.85rem;color:var(--slate-700);margin:0;">${escapeHtml(k.description)}</p>
        </div>
      </div>
    `).join('');
  }
}

function renderOrganization() {
  const orgEl = document.getElementById('org-container');
  if (!orgEl) return;

  orgEl.innerHTML = `
    <div class="org-box">
      <h3 style="color:var(--navy-900);margin-bottom:0.35rem;">Junta Directiva</h3>
      <p style="font-size:0.88rem;color:var(--slate-500);margin-top:0;">Direcció institucional del Club Esportiu Lliçà d'Amunt.</p>
      <div class="board-list">
        ${clubData.club.board.map((m) => `
          <div class="board-member">
            <span class="board-role">${escapeHtml(m.role)}</span>
            <span class="board-name">${escapeHtml(m.name)}</span>
          </div>
        `).join('')}
      </div>
    </div>
    <div class="org-box">
      <h3 style="color:var(--navy-900);margin-bottom:0.35rem;">Àrea Esportiva i Salut</h3>
      <p style="font-size:0.88rem;color:var(--slate-500);margin-top:0;">Atenció a jugadors/es i famílies al Camp Municipal Parc del Tenes.</p>
      <div style="display:flex;flex-direction:column;gap:1rem;margin-top:1rem;">
        ${clubData.club.technicalStaff.map((st) => `
          <div class="board-member">
            <span class="board-role">${escapeHtml(st.area)}</span>
            <span class="board-name">${escapeHtml(st.members.join(' · '))}</span>
            <span style="display:block;font-size:0.8rem;color:var(--slate-500);margin-top:0.25rem;">Horari: ${escapeHtml(st.schedule)}</span>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function renderContact() {
  const el = document.getElementById('contact-container');
  const c = clubData.club.contact;
  const s = clubData.club.social;
  if (!el) return;

  el.innerHTML = `
    <div>
      <span class="eyebrow">ON SOM I CONTACTE</span>
      <h2 class="section-title">Vine al Municipal Parc del Tenes</h2>
      <p style="color:var(--slate-700);margin-bottom:1.25rem;">
        Estem a la Zona Esportiva de Lliçà d'Amunt. Pots contactar amb les oficines del club per a inscripcions, informació d'equips o patrocinis.
      </p>
      <ul class="feature-list" style="margin-bottom:1.5rem;">
        <li><strong>Adreça:</strong> ${escapeHtml(c.address)}</li>
        <li><strong>Telèfons:</strong> ${escapeHtml(c.phone)} / Mòbil ${escapeHtml(c.mobile)}</li>
        <li><strong>Correu electrònic:</strong> <a href="mailto:${escapeAttr(c.email)}" style="color:var(--royal-700);font-weight:700;">${escapeHtml(c.email)}</a></li>
      </ul>
      <div style="display:flex;flex-wrap:wrap;gap:0.75rem;">
        <a href="${escapeAttr(s.instagram)}" target="_blank" rel="noopener" class="btn btn-primary">Instagram ${escapeHtml(s.instagramHandle)} ↗</a>
        <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.stadium + ' ' + c.address)}" target="_blank" rel="noopener" class="btn btn-gold">Obrir a Google Maps ↗</a>
      </div>
    </div>
    <div style="background:var(--navy-900);color:var(--white);border-radius:var(--radius-md);padding:1.75rem;display:flex;flex-direction:column;justify-content:center;">
      <span style="color:var(--gold-400);font-weight:800;font-size:0.78rem;letter-spacing:0.06em;">INSCRIPCIONS OBERTES</span>
      <h3 style="font-size:1.4rem;margin:0.4rem 0 0.7rem;">Vols jugar al C.E. Lliçà d'Amunt?</h3>
      <p style="color:rgba(255,255,255,0.82);font-size:0.92rem;margin-top:0;margin-bottom:1.3rem;">
        Tenim equips per a totes les edats, des d'Escola i Debutants fins a Juvenil, Amateur, Femení, Veterans i Veteranes.
      </p>
      <a href="https://forms.gle/moV6qkHjkuV55QXG8" target="_blank" rel="noopener" class="btn btn-gold" style="align-self:flex-start;">
        Formulari de Preinscripció 26/27 ↗
      </a>
    </div>
  `;
}

function renderHistory() {
  const h = clubData.history;
  const introEl = document.getElementById('history-intro');
  if (introEl) introEl.textContent = h.intro;

  const tlEl = document.getElementById('history-timeline');
  if (tlEl) {
    tlEl.innerHTML = h.timeline.map((era) => `
      <div class="timeline-item">
        <div class="timeline-dot"></div>
        <article class="timeline-card">
          <span class="timeline-year">${escapeHtml(era.year)}</span>
          <h3>${escapeHtml(era.title)}</h3>
          <p>${escapeHtml(era.text)}</p>
          ${era.images && era.images.length ? `
            <div class="timeline-photos">
              ${era.images.map((img) => `<img src="${escapeAttr(img)}" alt="${escapeAttr(era.title)}" loading="lazy" />`).join('')}
            </div>
          ` : ''}
        </article>
      </div>
    `).join('');
  }

  const antEl = document.getElementById('anthem-container');
  if (antEl && h.anthem) {
    antEl.innerHTML = `
      <span class="eyebrow eyebrow-light">${escapeHtml(h.anthem.year)}</span>
      <h2 style="font-size:clamp(1.7rem,3vw,2.3rem);margin-bottom:0.35rem;">${escapeHtml(h.anthem.title)}</h2>
      <p style="color:var(--sky-300);font-weight:600;margin-top:0;">${escapeHtml(h.anthem.credits)}</p>
      <div class="anthem-stanzas">
        ${h.anthem.stanzas.map((stanza) => `
          <div class="anthem-stanza">
            ${stanza.map((line) => `<div>${escapeHtml(line)}</div>`).join('')}
          </div>
        `).join('')}
      </div>
    `;
  }

  const tbody = document.getElementById('seasons-tbody');
  if (tbody && h.seasons) {
    tbody.innerHTML = h.seasons.map((s) => `
      <tr class="${s.highlight ? 'row-highlight' : ''}">
        <td><strong>${escapeHtml(s.season)}</strong></td>
        <td>${escapeHtml(s.pos)}</td>
        <td>${escapeHtml(s.category)}</td>
        <td>${escapeHtml(s.note)}</td>
      </tr>
    `).join('');
  }
}

function setupModal() {
  const modal = document.getElementById('team-modal');
  const closeBtn = document.getElementById('modal-close-btn');
  if (!modal) return;

  closeBtn?.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });
}

function closeModal() {
  const modal = document.getElementById('team-modal');
  if (modal) {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
  }
}

function buildTeamHeadline(team, llicaRow, playedMatches) {
  const latest = playedMatches[0];
  const out = latest ? computeOutcome(latest) : null;
  const pos = llicaRow ? Number(llicaRow[0]) : null;
  const pts = llicaRow ? llicaRow[2] : null;
  const scoreText = latest ? `${latest.homeScore}-${latest.awayScore}` : '';

  if (pos === 1) {
    return {
      icon: '🏆',
      tone: 'headline-gold',
      title: `El ${team.name} va en primera posició (${pts} punts)!`,
      sub: out && out.code === 'W'
        ? `Líder de la categoria després de l'últim triomf (${scoreText}) i en plena lluita per l'objectiu.`
        : `Comanda la classificació oficial de ${team.category} (${team.group}).`
    };
  }
  if (pos && pos <= 3) {
    return {
      icon: '🔥',
      tone: 'headline-sky',
      title: `El ${team.name} lluita a dalt de tot (${formatOrdinalCat(pos)} amb ${pts} pts)!`,
      sub: out && out.code === 'W'
        ? `Victòria recent (${scoreText}) que consolida l'equip a la zona alta i d'ascens.`
        : `Zona noble de ${team.category} (${team.group}) amb tota la temporada per davant.`
    };
  }
  if (out && out.code === 'W') {
    return {
      icon: '💪',
      tone: 'headline-win',
      title: `El ${team.name} guanya (${scoreText}) i avança posicions!`,
      sub: pos
        ? `Gran dinàmica de l'equip (${formatOrdinalCat(pos)} classificat amb ${pts} punts) a ${team.group}.`
        : `Triomf important a l'última jornada per seguir creixent com a equip.`
    };
  }
  if (out && out.code === 'D') {
    return {
      icon: '⚡',
      tone: 'headline-neutral',
      title: `El ${team.name} suma un punt treballat (${scoreText})`,
      sub: pos
        ? `Actualment ${formatOrdinalCat(pos)} classificat (${pts} pts) amb l'escut blau cel sempre competint.`
        : `Seguim sumant i competint amb orgull en cada jornada.`
    };
  }
  return {
    icon: '💙',
    tone: 'headline-neutral',
    title: `El ${team.name} segueix lluitant i creixent jornada rere jornada`,
    sub: pos
      ? `${formatOrdinalCat(pos)} classificat (${pts} punts) · Un mateix color, un mateix escut, un mateix sentiment.`
      : `Temporada 2026/2027 · Formació, esforç i sentiment blau cel al Parc del Tenes.`
  };
}

function openTeamModal(teamId) {
  const team = clubData.teams.find((t) => t.id === teamId);
  if (!team) return;

  const modal = document.getElementById('team-modal');
  const body = document.getElementById('modal-team-body');
  const tData = team.fcfSlug ? fcfResults.teams?.[team.fcfSlug] : null;
  const st = team.fcfSlug ? fcfStandings?.standings?.[team.fcfSlug] : null;
  const llicaRow = st?.rows ? st.rows.find((r) => isLlicaTeamName(r[1])) : null;
  const allMatches = tData?.matches || [];

  const playedMatches = allMatches.filter((m) => m.homeScore != null && m.awayScore != null);
  const upcomingMatches = allMatches.filter((m) => m.homeScore == null || m.awayScore == null);
  const headline = buildTeamHeadline(team, llicaRow, playedMatches);

  const renderMatchRow = (m, idx, isPlayed) => {
    const out = computeOutcome(m);
    const isLatest = isPlayed && idx === 0;
    return `
      <div class="cal-row ${isLatest ? 'cal-row-latest' : ''}">
        <span class="cal-md">${escapeHtml(m.matchday || '')}${isLatest ? ' · ÚLTIM' : ''}<br/><small>${escapeHtml(m.date || '')}</small></span>
        <span class="cal-team cal-team-home ${isLlicaTeamName(m.homeTeam) ? 'is-llica' : ''}">${escapeHtml(m.homeTeam)}</span>
        <span class="cal-score ${out.scoreClass}">${isPlayed ? `${m.homeScore} - ${m.awayScore}` : (m.time || 'VS')}</span>
        <span class="cal-team cal-team-away ${isLlicaTeamName(m.awayTeam) ? 'is-llica' : ''}">${escapeHtml(m.awayTeam)}</span>
      </div>
    `;
  };

  const playedHtml = playedMatches.length
    ? `
      <div class="cal-section-head">
        <h4>Resultats Disputats (de l'últim partit cap enrere)</h4>
        <span>${playedMatches.length} partits jugats</span>
      </div>
      <div class="calendar-mini-list">
        ${playedMatches.map((m, idx) => renderMatchRow(m, idx, true)).join('')}
      </div>
    `
    : '';

  const upcomingHtml = upcomingMatches.length
    ? `
      <div class="cal-section-head" style="margin-top:1.25rem;">
        <h4>Pròximes Jornades Programades</h4>
        <span>${upcomingMatches.length} propers partits</span>
      </div>
      <div class="calendar-mini-list calendar-upcoming-list">
        ${upcomingMatches.map((m, idx) => renderMatchRow(m, idx, false)).join('')}
      </div>
    `
    : '';

  const matchesHtml = (playedMatches.length || upcomingMatches.length)
    ? `${playedHtml}${upcomingHtml}`
    : `<p style="color:var(--slate-500);font-size:0.9rem;margin-top:1rem;">Equip amb competició pròpia (${escapeHtml(team.category)} · ${escapeHtml(team.group)}).</p>`;

  body.innerHTML = `
    <span class="eyebrow">${escapeHtml(team.stage)} · ${escapeHtml(team.format)}</span>
    <h2 id="modal-team-title" style="color:var(--navy-900);margin-bottom:0.25rem;">${escapeHtml(team.name)}</h2>
    <p style="color:var(--royal-700);font-weight:700;margin-top:0;margin-bottom:1rem;">
      ${escapeHtml(team.category)} · ${escapeHtml(team.group)}
      ${llicaRow ? ` · <span style="background:var(--gold-500);color:var(--navy-950);padding:2px 9px;border-radius:999px;font-weight:900;">${formatOrdinalCat(llicaRow[0])} (${llicaRow[2]} pts)</span>` : ''}
    </p>

    <div class="modal-headline-banner ${headline.tone}">
      <span class="modal-headline-icon" aria-hidden="true">${headline.icon}</span>
      <div>
        <div class="modal-headline-title">${escapeHtml(headline.title)}</div>
        <div class="modal-headline-sub">${escapeHtml(headline.sub)}</div>
      </div>
    </div>

    <div class="modal-actions-bar">
      ${team.fcfSlug ? `<button class="btn btn-primary" id="modal-btn-standing" style="font-size:0.83rem;padding:0.5rem 1rem;">📊 Veure Classificació del Grup</button>` : ''}
      ${team.fcfUrl ? `<a href="${escapeAttr(team.fcfUrl)}" target="_blank" rel="noopener" class="btn btn-gold" style="font-size:0.83rem;padding:0.5rem 1rem;">Obrir Fitxa a fcf.cat ↗</a>` : ''}
      <a href="https://www.instagram.com/cellicadamunt/" target="_blank" rel="noopener" style="font-size:0.82rem;font-weight:700;color:var(--royal-700);margin-left:auto;">@cellicadamunt ↗</a>
    </div>

    ${matchesHtml}
  `;

  const btnSt = document.getElementById('modal-btn-standing');
  if (btnSt && team.fcfSlug) {
    btnSt.addEventListener('click', () => jumpToTeamStandings(team.fcfSlug));
  }

  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeAttr(str) {
  return escapeHtml(str);
}

init();
