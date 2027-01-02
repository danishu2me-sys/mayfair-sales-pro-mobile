let state = {
  bookingData: null,
  tsoMapping: {},
  settings: { workingDays: 27, dayPassed: 7 },
  portals: null,
  selectedTSO: 'ALL TSO',
  selectedDSR: 'ALL DSR',
  searchBrand: '',
  sortCol: 'brand',
  sortDir: 'asc',
  currentRows: [],
  currentTotals: null,
  dsrView: 'summary',
  skuView: 'raw',
  zeroFilter: 'all',
  zeroView: 'overall',
  zeroSort: 'default',
  dashChartMode: 'mtd',
  dashChartBars: [],
  dsrDateInitialized: false,
  kpiPeriod: 'cm',
  lastZeroFilteredShops: []
};

const BRAND_DIVISION_FALLBACK = {
  HEARTS: 'BAKERY',
  'MAYFAIR DELIGHT': 'BAKERY',
  A1: 'BISCUITS',
  BESTO: 'BISCUITS',
  CAFE: 'BISCUITS',
  CHOCDAY: 'BISCUITS',
  CREMO: 'BISCUITS',
  'MAYFAIR BLISS': 'BISCUITS',
  SPECIAL: 'BISCUITS',
  WOW: 'BISCUITS',
  'ALPHA BUBBLE': 'CONFECTIONERY',
  'BUTTER SCOTCH': 'CONFECTIONERY',
  'CHASKA CANDY RS. 5': 'CONFECTIONERY',
  CREAMERS: 'CONFECTIONERY',
  FREBBLES: 'CONFECTIONERY',
  'FROOTO CANDY - RE. 1': 'CONFECTIONERY',
  'FROOTO CANDY - RS. 2': 'CONFECTIONERY',
  'FROOTO CANDY RS. 5': 'CONFECTIONERY',
  'FRUIT GALA': 'CONFECTIONERY',
  'MAYFAIR BISCRUNCH': 'CONFECTIONERY',
  'MAYFAIR BUBBLE': 'CONFECTIONERY',
  'MAYFAIR ECLAIRS': 'CONFECTIONERY',
  MILKO: 'CONFECTIONERY',
  'RS:2 CANDY': 'CONFECTIONERY',
  'SPARKL’Z': 'CONFECTIONERY',
  "SPARKL'Z": 'CONFECTIONERY',
  TIGER: 'CONFECTIONERY',
  WOBBLY: 'CONFECTIONERY'
};

// VBA historical/merged DSR aliases -> Active DSR names
const HISTORICAL_ALIAS_SET = new Set([
  'OB08-FARHAN BAIG-MERGE-T/W-(A)',
  'OB10-ZIA-UL-HAQ-MERGE-T/W-(A)',
  '0032-OB10-ZIA-UL-HAQ-BISC-(A)-OB',
  '0033-OB10-VACANT-CONF-(A)-OB',
  'OB10-VACANT-CONF-(A)',
  'OB14-ARSHAD IQBAL-MERGE-(A)',
  'OB25-SHAMS TABRREEZ-WS-(G)',
  'OB08-MSR SAJJAD HUSSAIN-MERGE-T/W-(A)'
]);

function mapHistoricalDsrName(rawDsr, division = '') {
  const dsr = String(rawDsr || '').trim();
  if (!dsr) return '';
  const u = dsr.toUpperCase();
  const div = String(division || '').toUpperCase();

  if (u === 'OB08-FARHAN BAIG-MERGE-T/W-(A)') return 'OB08-MUHAMMAD HUSSAIN-MERGE-T/W-(A)';
  if (u === 'OB08-MSR SAJJAD HUSSAIN-MERGE-T/W-(A)' || u === 'OB08-MSR SAJJAD HUSSAIN-MERGE-(A)') return 'OB08-MSR SAJJAD HUSSAIN-MERGE-(A)';
  if (u === 'OB14-ARSHAD IQBAL-MERGE-(A)' || u === 'OB14-SHAMS TABRAIZ-MERGE-(A)') return 'OB14-SHAMS TABRAIZ-Merge-(A)';
  if (u === 'OB25-SHAMS TABRREEZ-WS-(G)' || u === 'OB25-FAISAL AHMED-WS-(G)') return 'OB25-FAISAL AHMED-WS-(G)';
  if (u === 'OB10-ZIA-UL-HAQ-BISC-(A)') return 'OB10-ZIA-UL-HAQ-BISC-(A)';
  if (u === 'OB10-RAFI ALI AHMED-CONF-(A)') return 'OB10-RAFI ALI AHMED-CONF-(A)';
  if (u === 'OB10-VACANT-CONF-(A)') return 'OB10-RAFI ALI AHMED-CONF-(A)';

  if (
    u === 'OB10-ZIA-UL-HAQ-MERGE-T/W-(A)' ||
    u === '0032-OB10-ZIA-UL-HAQ-BISC-(A)-OB' ||
    u === '0033-OB10-VACANT-CONF-(A)-OB'
  ) {
    if (div.includes('BIS')) return 'OB10-ZIA-UL-HAQ-BISC-(A)';
    if (div.includes('BAK') || div.includes('CONF')) return 'OB10-RAFI ALI AHMED-CONF-(A)';
    return u.includes('0032') ? 'OB10-ZIA-UL-HAQ-BISC-(A)' : u.includes('0033') ? 'OB10-RAFI ALI AHMED-CONF-(A)' : '';
  }
  return dsr;
}

function matchExeDsrName(rawExeDsr, knownDsrs) {
  const uExe = String(rawExeDsr || '').trim().toUpperCase();
  if (!uExe) return '';

  if (
    uExe.includes('0032') ||
    (uExe.includes('OB10') && !uExe.includes('VACANT') && !uExe.includes('CONF') && !uExe.includes('RAFI') && !uExe.includes('0033'))
  ) {
    return 'OB10-ZIA-UL-HAQ-BISC-(A)';
  }
  if (
    uExe.includes('0033') ||
    (uExe.includes('OB10') && (uExe.includes('VACANT') || uExe.includes('CONF') || uExe.includes('RAFI')))
  ) {
    return 'OB10-RAFI ALI AHMED-CONF-(A)';
  }
  if (uExe.includes('OB14-ARSHAD')) return 'OB14-SHAMS TABRAIZ-Merge-(A)';
  if (uExe.includes('OB25-SHAMS')) return 'OB25-FAISAL AHMED-WS-(G)';
  if (uExe.includes('OB08-FARHAN')) return 'OB08-MUHAMMAD HUSSAIN-MERGE-T/W-(A)';
  if (uExe.includes('SAJJAD')) return 'OB08-MSR SAJJAD HUSSAIN-MERGE-(A)';

  for (const k of knownDsrs) {
    const uKey = String(k || '').trim().toUpperCase();
    if (!uKey || uKey.startsWith('OB10')) continue;
    const kSub = uKey.slice(0, 10);
    if (kSub && (uExe.includes(kSub) || uKey.includes(uExe.slice(0, 10)))) {
      return k;
    }
  }
  return String(rawExeDsr || '').trim();
}

const $ = (id) => document.getElementById(id);

function fmt(n, dec = 2) {
  return Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
}

function fmtInt(n) {
  return Math.round(Number(n || 0)).toLocaleString('en-US');
}

function fmtPct(ratio, dec = 1) {
  return `${(Number(ratio || 0) * 100).toFixed(dec)}%`;
}

function pctClass(ratio) {
  if (!Number.isFinite(ratio) || ratio <= 0) return 'pct-neutral';
  if (ratio >= 1.0) return 'pct-green';
  if (ratio >= 0.75) return 'pct-amber';
  return 'pct-red';
}

function getLocalDateKey(dt = new Date()) {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function calcAutoDayPassedExcludingSundays(fromDateStr, maxWorkingDays, refDate = new Date()) {
  let startYear = refDate.getFullYear();
  let startMonth = refDate.getMonth();
  let startDay = 1;
  if (fromDateStr && /^\d{4}-\d{2}-\d{2}$/.test(fromDateStr)) {
    const [y, m, d] = fromDateStr.split('-').map(Number);
    if (y === refDate.getFullYear() && m - 1 === refDate.getMonth() && d >= 1 && d <= 31) {
      startYear = y;
      startMonth = m - 1;
      startDay = d;
    }
  }
  let count = 0;
  const todayDay = refDate.getDate();
  for (let d = startDay; d <= todayDay; d++) {
    const dt = new Date(startYear, startMonth, d);
    if (dt.getDay() !== 0) count++; // Skip Sundays (0 = Sunday)
  }
  const cap = Math.max(1, Number(maxWorkingDays) || 26);
  return Math.min(cap, Math.max(0, count));
}

function syncAutoTimeGone(opts = {}) {
  if (!state.settings) state.settings = { workingDays: 26, dayPassed: 0 };
  const todayKey = getLocalDateKey();
  // Respect same-day manual override if user typed a custom Days Passed today
  if (!opts.force && state.settings.manualDayPassedDate === todayKey) {
    return false;
  }
  const fromStr = $('dsrFromDate')?.value || '';
  const autoDay = calcAutoDayPassedExcludingSundays(fromStr, state.settings.workingDays);
  const changed = Number(state.settings.dayPassed) !== autoDay || state.settings.manualDayPassedDate === todayKey;
  if (changed || opts.force) {
    state.settings.dayPassed = autoDay;
    state.settings.autoTimeGone = true;
    delete state.settings.manualDayPassedDate;
    if ($('inputDayPassed')) $('inputDayPassed').value = autoDay;
    if ($('dsrDaysPassed')) $('dsrDaysPassed').value = autoDay;
    if (opts.save !== false && window.api?.saveSettings) {
      window.api.saveSettings(state.settings);
    }
    if (opts.push && changed) {
      scheduleFirebasePush('Settings');
    }
    return changed;
  }
  return false;
}

function timeGoneClass(ratio, timeGone) {
  if (!Number.isFinite(ratio) || ratio <= 0) return 'pct-neutral';
  return ratio >= timeGone ? 'pct-green' : 'pct-red';
}

const escapeHtml = (s) => String(s ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

const NOTIF_STORAGE_KEY = 'mayfair_notifications_v1';
let appNotifications = [];
let unreadNotifCount = 0;

function loadNotifications() {
  try {
    const parsed = JSON.parse(localStorage.getItem(NOTIF_STORAGE_KEY) || '[]');
    if (Array.isArray(parsed)) appNotifications = parsed.slice(0, 50);
  } catch {
    appNotifications = [];
  }
}

function saveNotifications() {
  try { localStorage.setItem(NOTIF_STORAGE_KEY, JSON.stringify(appNotifications.slice(0, 50))); } catch {}
}

function renderNotifications() {
  const badge = $('notifBadge');
  const list = $('notifList');
  if (badge) {
    if (unreadNotifCount > 0) {
      badge.textContent = unreadNotifCount > 99 ? '99+' : String(unreadNotifCount);
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }
  }
  if (!list) return;
  if (!appNotifications.length) {
    list.innerHTML = '<div class="notif-empty">Abhi koi notification nahi hai.</div>';
    return;
  }
  list.innerHTML = appNotifications.map((n) => `
    <div class="notif-item notif-${escapeHtml(n.type || 'info')}">
      <div class="notif-item-top">
        <span class="notif-item-title">${n.type === 'error' ? '❌' : (n.type === 'success' ? '✅' : 'ℹ️')} ${escapeHtml(n.title || 'Update')}</span>
        <span class="notif-item-time">${escapeHtml(n.time || '')}</span>
      </div>
      <div class="notif-item-msg">${escapeHtml(n.message || '')}</div>
    </div>
  `).join('');
}

function pushNotification(type, title, message) {
  const cleanMsg = String(message || '').trim();
  if (!cleanMsg) return;
  const now = Date.now();
  const top = appNotifications[0];
  if (top && top.message === cleanMsg && top.type === type && (now - (top.ts || 0)) < 2500) {
    return;
  }
  appNotifications.unshift({
    type: type || 'info',
    title: title || (type === 'error' ? 'Error' : 'Notification'),
    message: cleanMsg,
    time: new Date().toLocaleTimeString(),
    ts: now
  });
  appNotifications = appNotifications.slice(0, 50);
  unreadNotifCount += 1;
  saveNotifications();
  renderNotifications();
}

function initNotificationBell() {
  loadNotifications();
  renderNotifications();
  const btn = $('btnNotifBell');
  const dropdown = $('notifDropdown');
  const wrap = $('notifWrap');
  const clearBtn = $('btnClearNotifs');
  if (btn && dropdown) {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = dropdown.classList.contains('hidden');
      dropdown.classList.toggle('hidden');
      if (willOpen) {
        unreadNotifCount = 0;
        renderNotifications();
      }
    });
  }
  if (clearBtn) {
    clearBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      appNotifications = [];
      unreadNotifCount = 0;
      saveNotifications();
      renderNotifications();
    });
  }
  document.addEventListener('click', (e) => {
    if (dropdown && wrap && !wrap.contains(e.target)) {
      dropdown.classList.add('hidden');
    }
  });
}

function showToast(msg) {
  const toast = $('toast');
  toast.textContent = msg;
  toast.classList.remove('hidden');
  setTimeout(() => toast.classList.add('hidden'), 3500);
  if (/(error|fail|nahi mili|is not defined|invalid|exception)/i.test(String(msg || ''))) {
    pushNotification('error', 'Error Alert', msg);
  }
}

function applyTheme(theme) {
  const t = theme === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', t);
  localStorage.setItem('brand_tracker_theme', t);
  const btn = $('btnThemeToggle');
  if (btn) btn.textContent = t === 'light' ? '🌙 Dark' : '☀️ Light';
}

function initTheme() {
  const saved = localStorage.getItem('brand_tracker_theme') || 'light';
  applyTheme(saved);
}

function getAllKnownDSRs() {
  const set = new Set();
  if (state.bookingData) {
    (state.bookingData.targetRows || []).forEach((r) => r.dsr && set.add(r.dsr));
    (state.bookingData.bookingRows || []).forEach((r) => r.dsr && set.add(r.dsr));
    (state.bookingData.prodRows || []).forEach((r) => r.dsr && set.add(r.dsr));
    (state.bookingData.outletRows || []).forEach((r) => r.dsr && set.add(r.dsr));
    (state.bookingData.salesDumpRows || []).forEach((r) => r.dsr && set.add(r.dsr));
    (state.bookingData.lmSalesDumpRows || []).forEach((r) => r.dsr && set.add(r.dsr));
    (state.bookingData.orderExeRows || []).forEach((r) => r.dsr && set.add(r.dsr));
  }
  Object.values(state.tsoMapping).forEach((arr) => arr.forEach((d) => set.add(d)));
  return Array.from(set).sort();
}

function getDsrToTsoMap() {
  const map = {};
  for (const [tso, dsrs] of Object.entries(state.tsoMapping)) {
    for (const dsr of dsrs) map[dsr] = tso;
  }
  return map;
}

function getAllowedDSRs(tso, dsr) {
  if (dsr && dsr !== 'ALL DSR') return new Set([dsr]);
  if (tso && tso !== 'ALL TSO') return new Set(state.tsoMapping[tso] || []);
  return null;
}

function formatTseTsmLabel(key) {
  const u = String(key || '').trim().toUpperCase();
  if (!u || u === 'ALL TSO') return 'ALL (TSM + TSEs)';
  if (u.includes('DANISH')) return 'TSM: DANISH RAEES';
  return `TSE: ${key}`;
}

function populateDropdowns() {
  const tsoSel = $('selectTSO');
  const dsrTabTso = $('dsrTabTsoFilter');
  const dashTso = $('dashTsoFilter');
  const kpiTso = $('kpiTsoFilter');
  const todayPlanTso = $('todayPlanTsoFilter');
  const tsoNames = ['ALL TSO', ...Object.keys(state.tsoMapping)];

  [tsoSel, dsrTabTso, dashTso, kpiTso, todayPlanTso].forEach((sel) => {
    if (!sel) return;
    const prev = sel.value;
    sel.innerHTML = '';
    tsoNames.forEach((t) => {
      const opt = document.createElement('option');
      opt.value = t;
      opt.textContent = formatTseTsmLabel(t);
      sel.appendChild(opt);
    });
    if (tsoNames.includes(prev)) sel.value = prev;
    else sel.value = 'ALL TSO';
  });

  if (tsoNames.includes(state.selectedTSO)) tsoSel.value = state.selectedTSO;
  else { state.selectedTSO = 'ALL TSO'; tsoSel.value = 'ALL TSO'; }
  refreshDsrDropdown();
}

function refreshDsrDropdown() {
  const dsrSel = $('selectDSR');
  const tso = state.selectedTSO;
  const dsrs = tso === 'ALL TSO' ? getAllKnownDSRs() : [...(state.tsoMapping[tso] || [])];

  dsrSel.innerHTML = '<option value="ALL DSR">ALL DSR</option>';
  dsrs.forEach((d) => {
    const opt = document.createElement('option');
    opt.value = d;
    opt.textContent = d;
    dsrSel.appendChild(opt);
  });

  if (dsrs.includes(state.selectedDSR)) dsrSel.value = state.selectedDSR;
  else { state.selectedDSR = 'ALL DSR'; dsrSel.value = 'ALL DSR'; }
}

// ==================== EXECUTIVE MAIN DASHBOARD ====================
function drawDashDsrChart(items) {
  const canvas = $('dashDsrChart');
  if (!canvas) return;
  const wrap = canvas.parentElement;
  if (!wrap) return;

  canvas.style.display = 'none';
  const oldTip = $('dashChartTooltip');
  if (oldTip) oldTip.classList.add('hidden');

  let listEl = $('dashDsrRankedList');
  if (!listEl) {
    listEl = document.createElement('div');
    listEl.id = 'dashDsrRankedList';
    listEl.className = 'dsr-ranked-list';
    wrap.appendChild(listEl);
  }
  state.dashChartBars = [];

  if (!items || items.length === 0) {
    listEl.innerHTML = '<div class="dsr-ranked-empty">No DSR data available. Upload Sales Dump / Target reports.</div>';
    return;
  }

  const ranked = [...items].sort((a, b) => (b.cmVal || 0) - (a.cmVal || 0));
  const maxVal = Math.max(10, ...ranked.map((d) => Math.max(Number(d.cmVal) || 0, Number(d.lmVal) || 0)));
  const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  listEl.innerHTML = ranked.map((d, idx) => {
    const cm = Math.max(0, Number(d.cmVal) || 0);
    const lm = Math.max(0, Number(d.lmVal) || 0);
    const cmPct = Math.max(2, (cm / maxVal) * 100);
    const lmPct = lm > 0 ? Math.max(2, (lm / maxVal) * 100) : 0;
    const diff = cm - lm;
    const growthPct = lm > 0 ? (diff / lm) * 100 : (cm > 0 ? 100 : 0);
    const gCls = diff > 0.01 ? 'is-up' : (diff < -0.01 ? 'is-down' : 'is-flat');
    const gIcon = diff > 0.01 ? '↗' : (diff < -0.01 ? '↘' : '•');
    const gText = `${diff >= 0 ? '+' : ''}${growthPct.toFixed(1)}%`;
    const rankCls = idx === 0 ? 'rank-1' : (idx === 1 ? 'rank-2' : (idx === 2 ? 'rank-3' : ''));
    const displayName = String(d.shortName || d.dsr || '').trim();
    const tip = `${d.dsr}\nCM: ${Math.round(cm).toLocaleString()} CTN | LM: ${Math.round(lm).toLocaleString()} CTN\nGap: ${diff >= 0 ? '+' : ''}${Math.round(diff).toLocaleString()} CTN (${gText})`;

    return `
      <div class="dsr-ranked-row" title="${esc(tip)}">
        <div class="dsr-ranked-name-col">
          <span class="dsr-rank-badge ${rankCls}">${idx + 1}</span>
          <span class="dsr-rank-name">${esc(displayName)}</span>
        </div>
        <div class="dsr-ranked-bars-col">
          <div class="dsr-bar-line">
            <div class="dsr-bar-track">
              <div class="dsr-bar-fill dsr-bar-cm" style="width:${cmPct.toFixed(1)}%"></div>
            </div>
            <span class="dsr-bar-val">${Math.round(cm).toLocaleString()}</span>
          </div>
          <div class="dsr-bar-line dsr-bar-line-lm">
            <div class="dsr-bar-track dsr-bar-track-lm">
              <div class="dsr-bar-fill dsr-bar-lm" style="width:${lmPct.toFixed(1)}%"></div>
            </div>
            <span class="dsr-bar-val-lm">${Math.round(lm).toLocaleString()}</span>
          </div>
        </div>
        <span class="dsr-growth-pill ${gCls}">${gIcon} ${gText}</span>
      </div>
    `;
  }).join('');

  // Footer summary
  const totCm = ranked.reduce((s, d) => s + (Number(d.cmVal) || 0), 0);
  const totLm = ranked.reduce((s, d) => s + (Number(d.lmVal) || 0), 0);
  const netDiff = totCm - totLm;
  const netPct = totLm > 0 ? (netDiff / totLm) * 100 : 0;
  listEl.innerHTML += `
    <div class="dsr-ranked-footer">
      <span>Showing <strong>${ranked.length}</strong> DSRs (sorted highest CM → lowest)</span>
      <span>Net: <strong class="${netDiff >= 0 ? 'txt-up' : 'txt-down'}">${netDiff >= 0 ? '+' : ''}${Math.round(netDiff).toLocaleString()} CTN (${netDiff >= 0 ? '+' : ''}${netPct.toFixed(1)}%)</strong></span>
    </div>
  `;
}

function renderDashDonut(divTotals, timeGone = 0) {
  const svg = $('dashDonutSvg');
  const listEl = $('dashDivisionList');
  if (!svg || !listEl) return;

  const divs = [
    { key: 'BAKERY', short: 'BAK', label: 'BAKERY (BAK)', color: '#3b82f6' },
    { key: 'BISCUITS', short: 'BIS', label: 'BISCUITS (BIS)', color: '#10b981' },
    { key: 'CONFECTIONERY', short: 'CONF', label: 'CONFECTIONERY (CONF)', color: '#f59e0b' }
  ];

  const totalAch = divs.reduce((s, d) => s + (divTotals[d.key]?.ach || 0), 0);
  const totalTgt = divs.reduce((s, d) => s + (divTotals[d.key]?.tgt || 0), 0);
  const overallPct = totalTgt > 0 ? totalAch / totalTgt : 0;

  if ($('dashDonutCenterVal')) $('dashDonutCenterVal').textContent = fmtInt(totalAch);
  if ($('dashDonutCenterSub')) $('dashDonutCenterSub').textContent = `Achiv: ${fmtPct(overallPct, 1)}`;

  const cx = 110;
  const cy = 110;
  const r = 78;
  const circ = 2 * Math.PI * r;

  if (totalAch <= 0) {
    svg.innerHTML = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--surface-2)" stroke-width="26"></circle>`;
  } else {
    let offset = 0;
    const arcLabels = [];
    const arcs = divs.map((d) => {
      const val = divTotals[d.key]?.ach || 0;
      const frac = val / totalAch;
      const len = frac * circ;
      const seg = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${d.color}" stroke-width="26" stroke-dasharray="${len.toFixed(2)} ${(circ - len).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" stroke-linecap="butt"></circle>`;
      if (len >= 22) {
        const midAngle = ((offset + len / 2) / circ) * 2 * Math.PI;
        const tx = cx + r * Math.cos(midAngle);
        const ty = cy + r * Math.sin(midAngle);
        const deg = (midAngle * 180) / Math.PI;
        const fontSize = len < 42 ? 8.5 : 10.5;
        arcLabels.push(`<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" transform="rotate(${(deg + 90).toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)})" fill="#ffffff" font-size="${fontSize}" font-weight="800" text-anchor="middle" dominant-baseline="central" letter-spacing="0.4" style="paint-order:stroke;stroke:rgba(15,23,42,0.35);stroke-width:2px;pointer-events:none;">${d.short}</text>`);
      }
      offset += len;
      return seg;
    }).join('');
    svg.innerHTML = `
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--surface-2)" stroke-width="26"></circle>
      <g class="donut-spin-ring">${arcs}${arcLabels.join('')}</g>
    `;
  }

  listEl.innerHTML = divs.map((d) => {
    const info = divTotals[d.key] || { ach: 0, tgt: 0 };
    const achPct = info.tgt > 0 ? info.ach / info.tgt : 0;
    const sharePct = totalAch > 0 ? info.ach / totalAch : 0;
    return `
      <div class="dash-div-item">
        <div class="dash-div-left">
          <span class="dash-div-dot" style="background: ${d.color};"></span>
          <span>${d.label}</span>
        </div>
        <div class="dash-div-right">
          <span><strong>${fmtInt(info.ach)}</strong> <span class="muted">/ ${fmtInt(info.tgt)}</span></span>
          <span class="pct-badge ${timeGone > 0 ? timeGoneClass(achPct, timeGone) : pctClass(achPct)}">${fmtPct(achPct, 0)}</span>
          <span class="subtitle" style="min-width: 42px; text-align: right;">${fmtPct(sharePct, 0)}</span>
        </div>
      </div>
    `;
  }).join('');
}

function renderDashboard() {
  if (!state.bookingData || !$('tab-dashboard')) return;

  const workingDays = Math.max(1, Number(state.settings.workingDays) || 27);
  const dayPassed = Math.max(0, Number(state.settings.dayPassed) || 0);
  const remainingDays = Math.max(1, workingDays - dayPassed);
  const timeGone = workingDays > 0 ? dayPassed / workingDays : 0;

  {
    const clampedPct = Math.max(0, Math.min(1, timeGone));
    const circ = 2 * Math.PI * 42; // 263.89
    const arcEl = $('dashTimeArc');
    if (arcEl) {
      arcEl.setAttribute('stroke-dasharray', circ.toFixed(2));
      arcEl.setAttribute('stroke-dashoffset', (circ * (1 - clampedPct)).toFixed(2));
    }
    if ($('dashTimePct')) $('dashTimePct').textContent = fmtPct(clampedPct, 1);
    if ($('dashTimeDays')) $('dashTimeDays').textContent = `${dayPassed}/${workingDays} Days`;
    if ($('dashTimeMeta')) $('dashTimeMeta').title = `Time Gone: ${fmtPct(clampedPct, 1)} (${dayPassed} / ${workingDays} Days)`;
  }

  const tsoFilter = $('dashTsoFilter')?.value || 'ALL TSO';
  const allowed = tsoFilter === 'ALL TSO' ? null : new Set(state.tsoMapping[tsoFilter] || []);
  const brandDivMap = buildBrandDivisionMap();

  const targetRows = state.bookingData.targetRows || [];
  const bookingRows = state.bookingData.bookingRows || [];
  const prodRows = state.bookingData.prodRows || [];
  const outletRows = state.bookingData.outletRows || [];
  const salesDumpRows = state.bookingData.salesDumpRows || [];
  const lmSalesDumpRows = state.bookingData.lmSalesDumpRows || [];

  // Latest CM month from salesDumpRows
  let cmYm = '';
  for (const r of salesDumpRows) {
    if (r.fullDate && r.fullDate.slice(0, 7) > cmYm) cmYm = r.fullDate.slice(0, 7);
  }
  const lmYm = cmYm ? shiftMonthDate(`${cmYm}-01`, -1).slice(0, 7) : '';
  const cmDumpCount = cmYm ? salesDumpRows.filter((r) => (r.fullDate || '').startsWith(cmYm)).length : 0;
  const lmExplicitCount = lmSalesDumpRows.length;

  // DSR accumulator for CM vs LM & Divisions
  const dsrStats = {};
  const ensureDsr = (dsr) => {
    if (!dsrStats[dsr]) {
      dsrStats[dsr] = { dsr, shortName: cleanZeroDsrName(dsr) || dsr, target: 0, cmActual: 0, fallbackAch: 0, lmSales: 0 };
    }
    return dsrStats[dsr];
  };

  let totalTarget = 0;
  let fallbackTotalAch = 0;
  let todayBooking = 0;
  const divTotals = {
    BAKERY: { tgt: 0, ach: 0, fallback: 0 },
    BISCUITS: { tgt: 0, ach: 0, fallback: 0 },
    CONFECTIONERY: { tgt: 0, ach: 0, fallback: 0 }
  };

  // Top 10 Brands Map (matches Brand Tracker logic)
  const brandMap = {};
  const ensureBrand = (b) => {
    const clean = String(b || '').trim();
    const key = clean.toUpperCase();
    if (!brandMap[key]) brandMap[key] = { brand: clean, totalTgt: 0, mtdAch: 0, prodShops: 0, shopSet: new Set() };
    return brandMap[key];
  };

  for (const r of targetRows) {
    if (!r.dsr) continue;
    const div = brandDivMap[(r.brand || '').toUpperCase()] || 'CONFECTIONERY';
    const mapped = mapHistoricalDsrName(r.dsr, div) || r.dsr;
    if (allowed && !allowed.has(mapped) && !allowed.has(r.dsr)) continue;
    totalTarget += r.mtdTarget || 0;
    fallbackTotalAch += r.mtdSales || 0;
    if (divTotals[div]) {
      divTotals[div].tgt += r.mtdTarget || 0;
      divTotals[div].fallback += r.mtdSales || 0;
    }
    if (!HISTORICAL_ALIAS_SET.has(mapped.toUpperCase())) {
      const d = ensureDsr(mapped);
      d.target += r.mtdTarget || 0;
      d.fallbackAch += r.mtdSales || 0;
    }
    if (r.brand) {
      const b = ensureBrand(r.brand);
      b.totalTgt += r.mtdTarget || 0;
      b.mtdAch += r.mtdSales || 0;
    }
  }

  for (const r of bookingRows) {
    if (!r.dsr) continue;
    const div = brandDivMap[(r.brand || '').toUpperCase()] || 'CONFECTIONERY';
    const mapped = mapHistoricalDsrName(r.dsr, div) || r.dsr;
    if (allowed && !allowed.has(mapped) && !allowed.has(r.dsr)) continue;
    todayBooking += r.ctn || 0;
  }

  const dsrOutletsProd = {};
  for (const r of prodRows) {
    if (!r.dsr) continue;
    const mapped = mapHistoricalDsrName(r.dsr, '') || r.dsr;
    if (allowed && !allowed.has(mapped) && !allowed.has(r.dsr)) continue;
    if (r.totalOutlets > 0) dsrOutletsProd[mapped] = Math.max(dsrOutletsProd[mapped] || 0, r.totalOutlets);
    if (r.brand) ensureBrand(r.brand).prodShops += r.productiveShops || 0;
  }
  const totalOutletsProdSum = Object.values(dsrOutletsProd).reduce((a, b) => a + b, 0);

  let cmActualTotal = 0;
  let lmSalesTotal = 0;
  const activeShopSet = new Set();

  for (const r of salesDumpRows) {
    if (!r.dsr || !r.fullDate) continue;
    const mapped = mapHistoricalDsrName(r.dsr, r.division) || r.dsr;
    if (allowed && !allowed.has(mapped) && !allowed.has(r.dsr)) continue;
    if (r.fullDate.startsWith(cmYm)) {
      cmActualTotal += r.qtyCtn || 0;
      const div = r.division || 'CONFECTIONERY';
      if (divTotals[div]) divTotals[div].ach += r.qtyCtn || 0;
      if (!HISTORICAL_ALIAS_SET.has(mapped.toUpperCase())) {
        ensureDsr(mapped).cmActual += r.qtyCtn || 0;
      }
      if (r.pop && (r.qtyCtn || 0) > 0) {
        const popKey = `${cleanZeroDsrName(mapped)}|${standardizePop(r.pop)}`;
        activeShopSet.add(popKey);
        if (r.brand) ensureBrand(r.brand).shopSet.add(popKey);
      }
    } else if (lmExplicitCount === 0 && lmYm && r.fullDate.startsWith(lmYm)) {
      lmSalesTotal += r.qtyCtn || 0;
      if (!HISTORICAL_ALIAS_SET.has(mapped.toUpperCase())) {
        ensureDsr(mapped).lmSales += r.qtyCtn || 0;
      }
    }
  }

  for (const r of lmSalesDumpRows) {
    if (!r.dsr) continue;
    const mapped = mapHistoricalDsrName(r.dsr, r.division) || r.dsr;
    if (allowed && !allowed.has(mapped) && !allowed.has(r.dsr)) continue;
    lmSalesTotal += r.qtyCtn || 0;
    if (!HISTORICAL_ALIAS_SET.has(mapped.toUpperCase())) {
      ensureDsr(mapped).lmSales += r.qtyCtn || 0;
    }
  }

  // Outlet List count
  const outletSeen = new Set();
  for (const r of outletRows) {
    const cleanCode = standardizePop(r.popCode || r.popLongCode || '');
    if (!cleanCode) continue;
    const mapped = mapHistoricalDsrName(r.dsr, '') || r.dsr;
    if (allowed && !allowed.has(mapped) && !allowed.has(r.dsr)) continue;
    outletSeen.add(`${cleanZeroDsrName(mapped)}|${cleanCode}`);
  }

  const useFallback = cmDumpCount === 0;
  const totalAch = useFallback ? fallbackTotalAch : cmActualTotal;
  const achPct = totalTarget > 0 ? totalAch / totalTarget : 0;
  const bal = totalTarget - totalAch - todayBooking;
  const todayTarget = bal / remainingDays;
  const cmMtd = dayPassed > 0 ? (totalAch / dayPassed) * workingDays : 0;
  const growthCtn = cmMtd - lmSalesTotal;
  const growthPct = lmSalesTotal > 0 ? growthCtn / lmSalesTotal : 0;
  const totalShopsCount = outletSeen.size > 0 ? outletSeen.size : totalOutletsProdSum;
  const purchasedShopsCount = activeShopSet.size;
  const coverageRatio = totalShopsCount > 0 ? purchasedShopsCount / totalShopsCount : 0;

  // Update KPI Cards
  if ($('dashKpiTarget')) $('dashKpiTarget').textContent = fmtInt(totalTarget);
  if ($('dashKpiTargetSub')) $('dashKpiTargetSub').textContent = `${tsoFilter} | ${workingDays} Working Days`;
  if ($('dashKpiAch')) $('dashKpiAch').innerHTML = `${fmtInt(totalAch)} <span class="muted">/ ${fmtInt(totalTarget)}</span>`;
  if ($('dashKpiAchSub')) $('dashKpiAchSub').innerHTML = `Achiv: <span class="pct-badge ${timeGoneClass(achPct, timeGone)}">${fmtPct(achPct, 1)}</span>`;
  if ($('dashKpiBooking')) $('dashKpiBooking').textContent = fmt(todayBooking, 1);
  if ($('dashKpiBookingSub')) $('dashKpiBookingSub').textContent = `Today Target: ${fmt(todayTarget, 1)} CTN`;
  if ($('dashKpiGrowth')) {
    $('dashKpiGrowth').textContent = `${growthCtn >= 0 ? '+' : ''}${fmtPct(growthPct, 1)}`;
    $('dashKpiGrowth').style.color = growthCtn >= 0 ? 'var(--green-text)' : 'var(--red-text)';
  }
  if ($('dashKpiGrowthSub')) $('dashKpiGrowthSub').textContent = `CM MTD: ${fmtInt(cmMtd)} | LM: ${fmtInt(lmSalesTotal)}`;
  if ($('dashKpiCoverage')) $('dashKpiCoverage').textContent = fmtPct(coverageRatio, 1);
  if ($('dashKpiCoverageSub')) $('dashKpiCoverageSub').textContent = `${fmtInt(purchasedShopsCount)} / ${fmtInt(totalShopsCount)} Shops`;
  const zeroHeroCount = Math.max(0, totalShopsCount - purchasedShopsCount);
  if ($('dashHeroZeroVal')) $('dashHeroZeroVal').textContent = `${fmtInt(zeroHeroCount)} Shops`;
  if ($('dashHeroZeroSub')) $('dashHeroZeroSub').textContent = `${fmtInt(purchasedShopsCount)} billed / ${fmtInt(totalShopsCount)} total`;
  {
    const stkRows = state.bookingData?.stockDataRows || [];
    let stkCtn = 0;
    const stkSkuSet = new Set();
    for (let i = 0; i < stkRows.length; i++) {
      const sr = stkRows[i];
      stkCtn += Number(sr.ctn) || 0;
      const sc = String(sr.skuCode || '').trim();
      if (sc) stkSkuSet.add(sc);
    }
    if ($('dashHeroStockVal')) $('dashHeroStockVal').textContent = `${fmtInt(stkCtn)} CTN`;
    if ($('dashHeroStockSub')) $('dashHeroStockSub').textContent = `${fmtInt(stkSkuSet.size)} Active SKUs`;
  }
  if (!window.__dashHeroCardsBound) {
    window.__dashHeroCardsBound = true;
    $('btnDashHeroZero')?.addEventListener('click', () => document.querySelector('.tab-btn[data-tab="zeropurchase"]')?.click());
    $('btnDashHeroStock')?.addEventListener('click', () => document.querySelector('.tab-btn[data-tab="stockreport"]')?.click());
  }

  // Finalize Divisions for Donut
  if (useFallback) {
    for (const k of ['BAKERY', 'BISCUITS', 'CONFECTIONERY']) {
      divTotals[k].ach = divTotals[k].fallback;
    }
  }
  renderDashDonut(divTotals, timeGone);

  // Build DSR Chart Data (ordered by TSO Mapping)
  const orderedDsrs = [];
  const tsoNames = tsoFilter === 'ALL TSO' ? Object.keys(state.tsoMapping) : [tsoFilter];
  for (const t of tsoNames) {
    for (const d of state.tsoMapping[t] || []) {
      if (!HISTORICAL_ALIAS_SET.has(d.toUpperCase()) && dsrStats[d]) orderedDsrs.push(dsrStats[d]);
    }
  }
  const chartItems = orderedDsrs.map((d) => {
    const actual = useFallback ? d.fallbackAch : d.cmActual;
    const cmMtdVal = dayPassed > 0 ? (actual / dayPassed) * workingDays : 0;
    return {
      dsr: d.dsr,
      shortName: d.shortName,
      cmVal: state.dashChartMode === 'actual' ? actual : cmMtdVal,
      lmVal: d.lmSales
    };
  });
  drawDashDsrChart(chartItems);

  // Top 10 Brands Table
  const topBrands = Object.values(brandMap)
    .filter((b) => b.totalTgt > 0 || b.mtdAch > 0)
    .map((b) => {
      const uniqueShops = b.prodShops > 0 ? b.prodShops : (b.shopSet ? b.shopSet.size : 0);
      const totalShops = totalShopsCount > 0 ? totalShopsCount : totalOutletsProdSum;
      return {
        ...b,
        achPct: b.totalTgt > 0 ? b.mtdAch / b.totalTgt : 0,
        totalShops,
        uniqueShops,
        uniqueCoverage: totalShops > 0 ? uniqueShops / totalShops : 0
      };
    })
    .sort((a, b) => b.mtdAch - a.mtdAch || b.totalTgt - a.totalTgt)
    .slice(0, 10);

  if ($('dashTopBrandsMeta')) $('dashTopBrandsMeta').textContent = `${tsoFilter} — Top ${topBrands.length} Brands`;

  const tbody = $('dashTopBrandsBody');
  const tfoot = $('dashTopBrandsFoot');
  if (topBrands.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" class="left">No brand data loaded.</td></tr>';
    tfoot.innerHTML = '';
    return;
  }

  tbody.innerHTML = topBrands.map((b, idx) => {
    const barW = Math.min(100, Math.round(b.achPct * 100));
    const barColor = b.achPct >= 1 ? '#10b981' : b.achPct >= 0.75 ? '#f59e0b' : '#ef4444';
    return `
      <tr>
        <td style="text-align: center; font-weight: 800; color: var(--text-muted);">${idx + 1}</td>
        <td class="left brand-cell">${b.brand}</td>
        <td>${fmt(b.totalTgt)}</td>
        <td><strong>${fmt(b.mtdAch)}</strong></td>
        <td>
          <div class="dash-prog-cell">
            <span class="dash-prog-track"><span class="dash-prog-fill" style="width: ${barW}%; background: ${barColor};"></span></span>
            <span class="pct-badge ${pctClass(b.achPct)}">${fmtPct(b.achPct, 1)}</span>
          </div>
        </td>
        <td>${(b.totalShops || 0).toLocaleString()}</td>
        <td>${(b.uniqueShops || 0).toLocaleString()}</td>
        <td>${fmtPct(b.uniqueCoverage, 1)}</td>
      </tr>
    `;
  }).join('');

  const topTgtSum = topBrands.reduce((s, b) => s + b.totalTgt, 0);
  const topAchSum = topBrands.reduce((s, b) => s + b.mtdAch, 0);
  const topAchPct = topTgtSum > 0 ? topAchSum / topTgtSum : 0;
  const topTotalShops = topBrands[0] ? (topBrands[0].totalShops || 0) : 0;
  const topUniqueSum = topBrands.reduce((s, b) => s + (b.uniqueShops || 0), 0);
  const topCovAvg = topBrands.reduce((s, b) => s + b.uniqueCoverage, 0) / topBrands.length;

  tfoot.innerHTML = `
    <tr>
      <td style="text-align: center;">-</td>
      <td class="left">TOP 10 TOTAL</td>
      <td>${fmt(topTgtSum)}</td>
      <td>${fmt(topAchSum)}</td>
      <td>${fmtPct(topAchPct, 1)}</td>
      <td>${topTotalShops.toLocaleString()}</td>
      <td>${topUniqueSum.toLocaleString()}</td>
      <td>Avg: ${fmtPct(topCovAvg, 1)}</td>
    </tr>
  `;
}

function computeTotalShopsFromOutlets(allowed) {
  const outletRows = (state.bookingData && state.bookingData.outletRows) || [];
  if (outletRows.length) {
    const seen = new Set();
    for (let i = 0; i < outletRows.length; i++) {
      const r = outletRows[i];
      const rawDsr = String(r.dsr || '').trim();
      if (allowed && !allowed.has(rawDsr)) continue;
      const rawCode = String(r.popCode || r.popLongCode || '').trim();
      const cleanCode = (typeof standardizePop === 'function') ? standardizePop(rawCode) : rawCode;
      if (!cleanCode) continue;
      const dsrKey = (typeof cleanZeroDsrName === 'function') ? (cleanZeroDsrName(rawDsr) || rawDsr) : rawDsr;
      seen.add(`${dsrKey}|${cleanCode}`);
    }
    return seen.size;
  }
  const dsrOutlets = {};
  for (const r of (state.bookingData && state.bookingData.prodRows) || []) {
    if (!r.dsr || (allowed && !allowed.has(r.dsr))) continue;
    if (r.totalOutlets > 0) dsrOutlets[r.dsr] = Math.max(dsrOutlets[r.dsr] || 0, r.totalOutlets);
  }
  return Object.values(dsrOutlets).reduce((a, b) => a + b, 0);
}

function computeBrandTracker() {
  if (!state.bookingData) return { rows: [], totals: null, totalOutletsSum: 0 };

  const workingDays = Math.max(1, Number(state.settings.workingDays) || 27);
  const dayPassed = Math.max(0, Number(state.settings.dayPassed) || 0);
  const remainingDays = Math.max(1, workingDays - dayPassed);
  const allowed = getAllowedDSRs(state.selectedTSO, state.selectedDSR);

  const brandMap = {};
  const ensureBrand = (b) => {
    if (!brandMap[b]) brandMap[b] = { brand: b, totalTgt: 0, mtdAch: 0, todayBooking: 0, prodShops: 0 };
    return brandMap[b];
  };

  for (const r of state.bookingData.targetRows || []) {
    if (!r.dsr || !r.brand) continue;
    if (allowed && !allowed.has(r.dsr)) continue;
    const item = ensureBrand(r.brand);
    item.totalTgt += r.mtdTarget;
    item.mtdAch += r.mtdSales;
  }

  for (const r of state.bookingData.bookingRows || []) {
    if (!r.dsr || !r.brand) continue;
    if (allowed && !allowed.has(r.dsr)) continue;
    const item = ensureBrand(r.brand);
    item.todayBooking += r.ctn;
  }

  const dsrOutlets = {};
  for (const r of state.bookingData.prodRows || []) {
    if (!r.dsr) continue;
    if (allowed && !allowed.has(r.dsr)) continue;
    if (r.totalOutlets > 0) dsrOutlets[r.dsr] = Math.max(dsrOutlets[r.dsr] || 0, r.totalOutlets);
    if (!r.brand) continue;
    const item = ensureBrand(r.brand);
    item.prodShops += r.productiveShops;
  }

  const totalOutletsSum = computeTotalShopsFromOutlets(allowed);

  let rows = Object.values(brandMap)
    .filter((b) => Math.abs(b.totalTgt) > 0.0001 || Math.abs(b.mtdAch) > 0.0001 || Math.abs(b.todayBooking) > 0.0001 || b.prodShops > 0)
    .map((b) => {
    const mtdPct = b.totalTgt > 0 ? b.mtdAch / b.totalTgt : 0;
    const bal = b.totalTgt - b.mtdAch;
    const todayTgt = bal / remainingDays;
    const todayPct = todayTgt > 0 ? b.todayBooking / todayTgt : 0;
    const perReq = bal / remainingDays;
    const uniqueCoverage = totalOutletsSum > 0 ? b.prodShops / totalOutletsSum : 0;
    return { ...b, mtdPct, todayTgt, todayPct, bal, perReq, totalShops: totalOutletsSum, uniqueCoverage };
  });

  const q = state.searchBrand.trim().toLowerCase();
  if (q) rows = rows.filter((r) => r.brand.toLowerCase().includes(q));

  rows.sort((a, b) => {
    const col = state.sortCol;
    const dir = state.sortDir === 'asc' ? 1 : -1;
    if (col === 'brand') return a.brand.localeCompare(b.brand) * dir;
    return ((a[col] || 0) - (b[col] || 0)) * dir;
  });

  const totals = rows.reduce(
    (acc, r) => {
      acc.totalTgt += r.totalTgt; acc.mtdAch += r.mtdAch;
      acc.todayTgt += r.todayTgt; acc.todayBooking += r.todayBooking;
      acc.bal += r.bal; acc.perReq += r.perReq; acc.prodShops += r.prodShops;
      return acc;
    },
    { totalTgt: 0, mtdAch: 0, todayTgt: 0, todayBooking: 0, bal: 0, perReq: 0, prodShops: 0 }
  );

  totals.mtdPct = totals.totalTgt > 0 ? totals.mtdAch / totals.totalTgt : 0;
  totals.todayPct = totals.todayTgt > 0 ? totals.todayBooking / totals.todayTgt : 0;
  totals.uniqueCoverage = totalOutletsSum > 0 ? totals.prodShops / totalOutletsSum : 0;

  return { rows, totals, totalOutletsSum };
}

function renderBrandTracker() {
  const workingDays = Math.max(1, Number(state.settings.workingDays) || 27);
  const dayPassed = Math.max(0, Number(state.settings.dayPassed) || 0);
  const remainingDays = Math.max(0, workingDays - dayPassed);
  const timeGone = workingDays > 0 ? dayPassed / workingDays : 0;

  $('valRemainingDays').textContent = remainingDays;
  $('valTimeGone').textContent = fmtPct(timeGone);
  $('boardHeading').textContent = `SALES MONITORING BOARD KARACHI — ${state.selectedTSO}`;
  $('boardSubheading').textContent = `DSR: ${state.selectedDSR} | Time Gone: ${fmtPct(timeGone)} (${dayPassed} / ${workingDays} Days)`;

  const { rows, totals, totalOutletsSum } = computeBrandTracker();
  state.currentRows = rows;
  state.currentTotals = totals;

  if (!totals) {
    $('brandTableBody').innerHTML = '<tr><td colspan="12" class="left">No data loaded.</td></tr>';
    return;
  }

  $('kpiTotalTgt').textContent = fmt(totals.totalTgt);
  $('kpiMtdAch').innerHTML = `${fmt(totals.mtdAch)} <span class="muted">/ ${fmt(totals.totalTgt)}</span>`;
  $('kpiMtdPct').textContent = `MTD Ach: ${fmtPct(totals.mtdPct)}`;
  $('kpiTodayBok').innerHTML = `${fmt(totals.todayBooking)} <span class="muted">/ ${fmt(totals.todayTgt)}</span>`;
  $('kpiTodayPct').textContent = `Today Ach: ${fmtPct(totals.todayPct)}`;
  $('kpiBal').textContent = fmt(totals.bal);
  $('kpiPerReq').textContent = `Per Day Req: ${fmt(totals.perReq)} / day`;
  $('kpiCoverage').textContent = fmtPct(totals.uniqueCoverage);
  $('kpiOutlets').textContent = `${totalOutletsSum.toLocaleString()} Total Outlets`;

  const tbody = $('brandTableBody');
  tbody.innerHTML = rows.map((r) => `
    <tr data-brand="${r.brand.replace(/"/g, '&quot;')}">
      <td class="left brand-cell">${r.brand}</td>
      <td>${fmt(r.totalTgt)}</td>
      <td>${fmt(r.mtdAch)}</td>
      <td><span class="pct-badge ${pctClass(r.mtdPct)}">${fmtPct(r.mtdPct)}</span></td>
      <td>${fmt(r.todayTgt)}</td>
      <td>${fmt(r.todayBooking)}</td>
      <td><span class="pct-badge ${pctClass(r.todayPct)}">${fmtPct(r.todayPct)}</span></td>
      <td>${fmt(r.bal)}</td>
      <td>${fmt(r.perReq)}</td>
      <td>${(r.totalShops || 0).toLocaleString()}</td>
      <td>${(r.prodShops || 0).toLocaleString()}</td>
      <td>${fmtPct(r.uniqueCoverage)}</td>
    </tr>
  `).join('');

  $('brandTableFoot').innerHTML = `
    <tr>
      <td class="left">Grand Total (${rows.length} Brands)</td>
      <td>${fmt(totals.totalTgt)}</td><td>${fmt(totals.mtdAch)}</td>
      <td>${fmtPct(totals.mtdPct)}</td><td>${fmt(totals.todayTgt)}</td><td>${fmt(totals.todayBooking)}</td>
      <td>${fmtPct(totals.todayPct)}</td><td>${fmt(totals.bal)}</td><td>${fmt(totals.perReq)}</td>
      <td>${(totalOutletsSum || 0).toLocaleString()}</td><td>${(totals.prodShops || 0).toLocaleString()}</td><td>${fmtPct(totals.uniqueCoverage)}</td>
    </tr>
  `;

  tbody.querySelectorAll('tr').forEach((tr) => {
    const brandName = tr.dataset.brand;
    const tds = tr.querySelectorAll('td');
    // Make TOTAL SHOPS (idx 9) and UNIQUE SHOPS (idx 10) clearly clickable for shop drill-down
    [9, 10].forEach((ci) => {
      if (tds[ci]) {
        tds[ci].style.cursor = 'pointer';
        tds[ci].style.textDecoration = 'underline dotted';
        tds[ci].style.color = '#1d4ed8';
        tds[ci].style.fontWeight = '700';
        tds[ci].title = 'Double-click: view shops where this brand was delivered';
        tds[ci].addEventListener('dblclick', (ev) => {
          ev.stopPropagation();
          openSkuShopsModal(brandName, null);
        });
      }
    });
    tr.addEventListener('dblclick', () => openBrandModal(brandName));
  });
}

function openBrandModal(brand, isLmClosing) {
  if (!state.bookingData) return;
  const allowed = getAllowedDSRs(state.selectedTSO, state.selectedDSR);
  const totalShops = computeTotalShopsFromOutlets(allowed);

  const skuMap = {};
  const skuKeyMap = {};
  const normKey = (s) => String(s || 'Unknown SKU').trim().toUpperCase().replace(/\s+/g, ' ');
  const ensureSku = (sku) => {
    const label = String(sku || 'Unknown SKU').trim() || 'Unknown SKU';
    const nk = normKey(label);
    const key = skuKeyMap[nk] || label;
    skuKeyMap[nk] = key;
    if (!skuMap[key]) skuMap[key] = { sku: key, totalTgt: 0, mtdAch: 0, todayBooking: 0, bills: 0, shopSet: new Set() };
    return skuMap[key];
  };
  const brandNorm = String(brand || '').trim().toUpperCase();
  for (const r of state.bookingData.targetRows || []) {
    if (String(r.brand || '').trim().toUpperCase() !== brandNorm || (allowed && !allowed.has(r.dsr))) continue;
    const item = ensureSku(r.sku); item.totalTgt += r.mtdTarget; item.mtdAch += r.mtdSales;
  }
  for (const r of state.bookingData.bookingRows || []) {
    if (String(r.brand || '').trim().toUpperCase() !== brandNorm || (allowed && !allowed.has(r.dsr))) continue;
    const item = ensureSku(r.sku); item.todayBooking += r.ctn; item.bills += r.bill;
  }
  for (const r of state.bookingData.salesDumpRows || []) {
    if (String(r.brand || '').trim().toUpperCase() !== brandNorm || (r.qtyCtn || 0) <= 0) continue;
    const dsrName = r.dsr || '';
    if (allowed && !allowed.has(dsrName)) continue;
    const popClean = (typeof standardizePop === 'function') ? standardizePop(r.pop) : String(r.pop || '').trim();
    if (!popClean) continue;
    const item = ensureSku(r.sku);
    item.shopSet.add(`${dsrName}|${popClean}`);
  }
  const list = Object.values(skuMap).sort((a, b) => b.totalTgt - a.totalTgt);
  const hideDaily = !!isLmClosing;
  const bmHead = $('brandModalHeading');
  if (bmHead) bmHead.textContent = hideDaily ? 'SKU Breakdown (Month-End Closing Data)' : 'SKU Breakdown (Target vs MTD vs Today Booking)';
  document.querySelectorAll('#brandModal th.bm-daily-col').forEach((th) => {
    th.style.display = hideDaily ? 'none' : '';
  });
  $('modalTitle').textContent = `${brand} — SKU Breakdown`;
  $('modalSubtitle').textContent = `TSO: ${state.selectedTSO} | DSR: ${state.selectedDSR} | ${list.length} SKUs | Total Shops: ${totalShops.toLocaleString()}`;
  $('modalSkuBody').innerHTML = list.map((s) => {
    const uniq = s.shopSet ? s.shopSet.size : 0;
    const uniqPct = totalShops > 0 ? uniq / totalShops : 0;
    const escSku = String(s.sku || '').replace(/"/g, '&quot;');
    const shopCellStyle = 'cursor:pointer;text-decoration:underline dotted;color:#1d4ed8;font-weight:700;';
    const dailyCells = hideDaily ? '' : `<td>${fmt(s.todayBooking)}</td><td>${s.bills}</td>`;
    return `<tr data-sku="${escSku}"><td class="left">${s.sku}</td><td>${fmt(s.totalTgt)}</td><td>${fmt(s.mtdAch)}</td>${dailyCells}<td class="sku-shops-trigger" style="${shopCellStyle}" title="Double-click: view shops">${totalShops.toLocaleString()}</td><td class="sku-shops-trigger" style="${shopCellStyle}" title="Double-click: view shops">${uniq.toLocaleString()}</td><td>${fmtPct(uniqPct)}</td></tr>`;
  }).join('');
  const _modalTso = state.selectedTSO;
  const _modalDsr = state.selectedDSR;
  $('modalSkuBody').querySelectorAll('td.sku-shops-trigger').forEach((td) => {
    td.addEventListener('dblclick', (ev) => {
      ev.stopPropagation();
      const tr = td.closest('tr');
      const _pT = state.selectedTSO, _pD = state.selectedDSR;
      try {
        state.selectedTSO = _modalTso;
        state.selectedDSR = _modalDsr;
        openSkuShopsModal(brand, tr ? tr.getAttribute('data-sku') : null);
      } finally {
        state.selectedTSO = _pT;
        state.selectedDSR = _pD;
      }
    });
  });
  $('brandModal').classList.remove('hidden');
}

let __lastSkuShopRows = [];
function renderSkuShopsRows(query) {
  const q = String(query !== undefined ? query : ($('skuShopsSearch')?.value || '')).trim().toLowerCase();
  const dsrSel = $('skuShopsDsrFilter')?.value || 'ALL';
  const rows = __lastSkuShopRows.filter((r) => {
    if (dsrSel !== 'ALL' && String(r.dsr || '').trim().toUpperCase() !== dsrSel.trim().toUpperCase()) return false;
    if (q && !(
      r.popCode.toLowerCase().includes(q) ||
      r.popName.toLowerCase().includes(q) ||
      r.dsr.toLowerCase().includes(q) ||
      r.section.toLowerCase().includes(q)
    )) return false;
    return true;
  });
  const tbody = $('skuShopsBody');
  const tfoot = $('skuShopsFoot');
  if (!tbody || !tfoot) return;
  if (!rows.length) {
    tbody.innerHTML = '<tr><td colspan="7" class="left" style="padding:16px;font-weight:700;color:var(--text-muted);">Is selection ke liye koi shop purchase nahi mili.</td></tr>';
    tfoot.innerHTML = '';
    return;
  }
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  tbody.innerHTML = rows.map((r) => `
    <tr>
      <td class="left" style="font-weight:700;">${esc(r.popCode)}</td>
      <td class="left">${esc(r.popName)}</td>
      <td class="left">${esc(r.dsr)}</td>
      <td class="left">${esc(r.section)}</td>
      <td>${r.bills.toLocaleString()}</td>
      <td>${fmt(r.qtyCtn)}</td>
      <td>${fmt(r.netSale)}</td>
    </tr>
  `).join('');
  const totBills = rows.reduce((a, r) => a + r.bills, 0);
  const totQty = rows.reduce((a, r) => a + r.qtyCtn, 0);
  const totVal = rows.reduce((a, r) => a + r.netSale, 0);
  tfoot.innerHTML = `
    <tr>
      <td class="left">TOTAL</td>
      <td class="left">${rows.length.toLocaleString()} Unique Shops</td>
      <td></td>
      <td></td>
      <td>${totBills.toLocaleString()}</td>
      <td>${fmt(totQty)}</td>
      <td>${fmt(totVal)}</td>
    </tr>
  `;
}

function openSkuShopsModal(brand, sku) {
  if (!state.bookingData) return;
  const modal = $('skuShopsModal');
  if (!modal) return;
  const allowed = getAllowedDSRs(state.selectedTSO, state.selectedDSR);
  const norm = (s) => String(s || '').trim().toUpperCase().replace(/\s+/g, ' ');
  const brandNorm = norm(brand);
  const skuNorm = sku ? norm(sku) : '';

  // Lookup map from outletRows for popName & section
  const outletMap = new Map();
  for (const r of state.bookingData.outletRows || []) {
    const rawCode = String(r.popCode || r.popLongCode || '').trim();
    const cleanCode = (typeof standardizePop === 'function') ? standardizePop(rawCode) : rawCode;
    if (!cleanCode) continue;
    const dsrName = String(r.dsr || '').trim();
    const info = {
      popCode: rawCode || cleanCode,
      popName: String(r.popName || '').trim(),
      section: String(r.section || '').trim(),
      dsr: dsrName
    };
    if (dsrName && !outletMap.has(`${dsrName}|${cleanCode}`)) outletMap.set(`${dsrName}|${cleanCode}`, info);
    if (!outletMap.has(cleanCode)) outletMap.set(cleanCode, info);
  }

  const shopMap = new Map();
  for (const r of state.bookingData.salesDumpRows || []) {
    if ((r.qtyCtn || 0) <= 0) continue;
    if (norm(r.brand) !== brandNorm) continue;
    if (skuNorm && norm(r.sku) !== skuNorm) continue;
    const dsrName = String(r.dsr || '').trim();
    if (allowed && !allowed.has(dsrName)) continue;
    const rawPop = String(r.pop || '').trim();
    const cleanCode = (typeof standardizePop === 'function') ? standardizePop(rawPop) : rawPop;
    if (!cleanCode) continue;
    const key = `${dsrName}|${cleanCode}`;
    let entry = shopMap.get(key);
    if (!entry) {
      const info = outletMap.get(key) || outletMap.get(cleanCode) || {};
      entry = {
        popCode: info.popCode || rawPop || cleanCode,
        popName: info.popName || String(r.popName || '').trim() || '—',
        dsr: dsrName || info.dsr || '—',
        section: info.section || String(r.section || '').trim() || '—',
        invSet: new Set(),
        qtyCtn: 0,
        netSale: 0
      };
      shopMap.set(key, entry);
    }
    const inv = String(r.invoiceNo || '').trim();
    if (inv) entry.invSet.add(inv);
    entry.qtyCtn += Number(r.qtyCtn) || 0;
    entry.netSale += Number(r.netSale) || 0;
  }

  __lastSkuShopRows = Array.from(shopMap.values()).map((e) => ({
    popCode: e.popCode,
    popName: e.popName,
    dsr: e.dsr,
    section: e.section,
    bills: e.invSet.size || 1,
    qtyCtn: e.qtyCtn,
    netSale: e.netSale
  })).sort((a, b) => b.qtyCtn - a.qtyCtn || a.popName.localeCompare(b.popName));

  $('skuShopsTitle').textContent = sku ? `${sku} — Purchased Shops` : `${brand} — Purchased Shops`;
  $('skuShopsSubtitle').textContent = `Brand: ${brand} | TSO: ${state.selectedTSO} | DSR: ${state.selectedDSR} | ${__lastSkuShopRows.length.toLocaleString()} Unique Shops`;
  const dsrFilterEl = $('skuShopsDsrFilter');
  if (dsrFilterEl) {
    const dsrs = Array.from(new Set(__lastSkuShopRows.map((r) => String(r.dsr || '').trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b));
    dsrFilterEl.innerHTML = '<option value="ALL">All DSRs</option>' + dsrs.map((d) => {
      const sd = d.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
      return `<option value="${sd}">${sd}</option>`;
    }).join('');
    dsrFilterEl.value = 'ALL';
  }
  if ($('skuShopsSearch')) $('skuShopsSearch').value = '';
  renderSkuShopsRows('');
  modal.classList.remove('hidden');

  if (!modal.dataset.bound) {
    modal.dataset.bound = '1';
    $('btnCloseSkuShops')?.addEventListener('click', () => modal.classList.add('hidden'));
    $('skuShopsBackdrop')?.addEventListener('click', () => modal.classList.add('hidden'));
    $('skuShopsDsrFilter')?.addEventListener('change', () => renderSkuShopsRows());
    $('skuShopsSearch')?.addEventListener('input', (ev) => renderSkuShopsRows(ev.target.value));
    $('btnExportSkuShops')?.addEventListener('click', () => {
      if (typeof exportHtmlTableToStyledExcel === 'function') {
        exportHtmlTableToStyledExcel($('skuShopsTable'), $('btnExportSkuShops'));
      }
    });
  }
}

function shiftMonthDate(dateStr, deltaMonths) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1 + deltaMonths, d);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function getPrevWorkingDateKey(refDate = new Date()) {
  const dt = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate());
  dt.setDate(dt.getDate() - 1); // Strictly before today (excludes Today Exe / future sales)
  while (dt.getDay() === 0) {
    dt.setDate(dt.getDate() - 1); // Skip Sunday
  }
  return getLocalDateKey(dt);
}

function syncDsrDateInputsFromData() {
  const fromInp = $('dsrFromDate');
  const toInp = $('dsrToDate');
  if (!fromInp || !toInp) return;

  // Ensure no HTML min/max lock restricts manual date selection
  fromInp.removeAttribute('max');
  toInp.removeAttribute('max');

  const cutoffDate = getPrevWorkingDateKey();
  const salesDump = state.bookingData?.salesDumpRows || [];
  if (!state.dsrDateInitialized || !fromInp.value || !toInp.value) {
    if (salesDump.length > 0) {
      // Default to latest date available in Sales Dump (no lock against today/30th)
      let maxD = '';
      for (const r of salesDump) {
        const fd = String(r.fullDate || '').slice(0, 10);
        if (fd && fd > maxD) maxD = fd;
      }
      if (!maxD) maxD = cutoffDate;
      const latestYm = maxD.slice(0, 7);
      fromInp.value = `${latestYm}-01`;
      toInp.value = maxD;
    } else {
      fromInp.value = `${cutoffDate.slice(0, 7)}-01`;
      toInp.value = cutoffDate;
    }
    state.dsrDateInitialized = true;
  }
}

const CUSTOM_BRAND_DIV_STORAGE_KEY = 'mayfair_custom_brand_divisions_v1';
const dismissedNewBrands = new Set();

function loadCustomBrandDivisions() {
  const merged = {};
  try {
    const fromSettings = state.settings?.customBrandDivisions;
    if (fromSettings && typeof fromSettings === 'object') {
      for (const [k, v] of Object.entries(fromSettings)) {
        if (k && v) merged[k.toUpperCase()] = String(v).toUpperCase();
      }
    }
    const raw = localStorage.getItem(CUSTOM_BRAND_DIV_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    if (parsed && typeof parsed === 'object') {
      for (const [k, v] of Object.entries(parsed)) {
        if (k && v) merged[k.toUpperCase()] = String(v).toUpperCase();
      }
    }
  } catch {
    // ignore
  }
  return merged;
}

function saveCustomBrandDivisions(map) {
  try {
    localStorage.setItem(CUSTOM_BRAND_DIV_STORAGE_KEY, JSON.stringify(map || {}));
    scheduleFirebasePush('Brand Division Map');
  } catch {
    // ignore
  }
}

function buildBrandDivisionMap() {
  const map = { ...BRAND_DIVISION_FALLBACK };
  const custom = loadCustomBrandDivisions();
  for (const [k, v] of Object.entries(custom)) {
    if (k && v) map[k.toUpperCase()] = String(v).toUpperCase();
  }
  // Sales Dump division always takes final priority once uploaded
  for (const r of [...(state.bookingData?.lmSalesDumpRows || []), ...(state.bookingData?.salesDumpRows || [])]) {
    if (r.brand && r.division) {
      map[r.brand.toUpperCase()] = r.division.toUpperCase();
    }
  }
  return map;
}

function detectUnmappedBrands() {
  if (!state.bookingData) return [];
  const known = buildBrandDivisionMap();
  const missing = new Map();

  // Only prompt for brands that actually have Today Booking (or active Target/Ach > 0)
  for (const r of state.bookingData.bookingRows || []) {
    if ((r.ctn || 0) <= 0 && (r.bill || 0) <= 0) continue;
    const b = String(r.brand || '').trim();
    if (!b) continue;
    const key = b.toUpperCase();
    if (!known[key] && !dismissedNewBrands.has(key) && !missing.has(key)) {
      missing.set(key, b);
    }
  }
  for (const r of state.bookingData.targetRows || []) {
    if ((r.mtdTarget || 0) <= 0 && (r.mtdSales || 0) <= 0) continue;
    const b = String(r.brand || '').trim();
    if (!b) continue;
    const key = b.toUpperCase();
    if (!known[key] && !dismissedNewBrands.has(key) && !missing.has(key)) {
      missing.set(key, b);
    }
  }
  return Array.from(missing.values()).sort();
}

function promptNewBrandDivisions() {
  const modal = $('newBrandDivModal');
  const listEl = $('newBrandDivList');
  if (!modal || !listEl) return;
  const unmapped = detectUnmappedBrands();
  if (unmapped.length === 0) {
    modal.classList.add('hidden');
    return;
  }

  listEl.innerHTML = unmapped.map((brand) => `
    <div class="new-brand-row" data-brand="${brand.replace(/"/g, '&quot;')}" data-selected="CONFECTIONERY">
      <div class="new-brand-name">${brand}</div>
      <div class="div-choice-group">
        <button type="button" class="div-choice-btn" data-div="BISCUITS">BISCUITS</button>
        <button type="button" class="div-choice-btn active" data-div="CONFECTIONERY">CONFECTIONERY</button>
        <button type="button" class="div-choice-btn" data-div="BAKERY">BAKERY</button>
      </div>
    </div>
  `).join('');

  listEl.querySelectorAll('.div-choice-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const row = btn.closest('.new-brand-row');
      if (!row) return;
      row.dataset.selected = btn.dataset.div;
      row.querySelectorAll('.div-choice-btn').forEach((b) => b.classList.toggle('active', b === btn));
    });
  });

  modal.classList.remove('hidden');
}

function renderDsrLeaderboard() {
  try {
    const _mos = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
    const _findMaxYm = (arr) => {
      let mx = '';
      for (let i = 0; i < (arr || []).length; i++) {
        const ym = String(arr[i].fullDate || '').slice(0, 7);
        if (/^\d{4}-\d{2}$/.test(ym) && ym > mx) mx = ym;
      }
      return mx;
    };
    const cmYmLive = _findMaxYm(state.bookingData && state.bookingData.salesDumpRows);
    const lmYmLive = _findMaxYm(state.bookingData && state.bookingData.lmSalesDumpRows);
    if (cmYmLive) {
      const ci = parseInt(cmYmLive.split('-')[1], 10);
      if (ci >= 1 && ci <= 12) {
        const cmM = _mos[ci - 1];
        const li = lmYmLive ? parseInt(lmYmLive.split('-')[1], 10) : 0;
        const lmM = (li >= 1 && li <= 12) ? _mos[li - 1] : _mos[(ci + 10) % 12];
        if ($('dsrColCmMtd')) $('dsrColCmMtd').textContent = `CM MTD (${cmM})`;
        if ($('dsrColCmAvg')) $('dsrColCmAvg').textContent = `CM P/Day Avg (${cmM})`;
        if ($('dsrColLmSales')) $('dsrColLmSales').textContent = `LM Sales (${lmM})`;
        if ($('dsrColLmAvg')) $('dsrColLmAvg').textContent = `LM P/Day Avg (${lmM})`;
      }
    }
  } catch (_) {}
  if (!state.bookingData) return;

  syncDsrDateInputsFromData();

  const totalDays = Math.max(1, Number(state.settings.workingDays) || 27);
  const daysPassed = Math.max(0, Number(state.settings.dayPassed) || 0);
  const daysLeft = Math.max(0, totalDays - daysPassed);
  const timeGone = totalDays > 0 ? daysPassed / totalDays : 0;

  if ($('dsrTotalDays')) $('dsrTotalDays').value = totalDays;
  if ($('dsrDaysPassed')) $('dsrDaysPassed').value = daysPassed;
  if ($('dsrDaysLeft')) $('dsrDaysLeft').textContent = daysLeft;
  if ($('dsrTimeGonePct')) $('dsrTimeGonePct').textContent = fmtPct(timeGone, 1);

  const fromDate = $('dsrFromDate')?.value || '0000-01-01';
  const toDate = $('dsrToDate')?.value || '9999-12-31';
  const cmYm = toDate.slice(0, 7);
  const lmYm = shiftMonthDate(`${cmYm}-01`, -1).slice(0, 7);

  const tsoFilter = $('dsrTabTsoFilter')?.value || 'ALL TSO';
  const brandDivMap = buildBrandDivisionMap();

  const outletRows = state.bookingData.outletRows || [];
  const salesDumpRows = state.bookingData.salesDumpRows || [];
  const lmSalesDumpRows = state.bookingData.lmSalesDumpRows || [];
  const orderExeRows = state.bookingData.orderExeRows || [];
  const targetRows = state.bookingData.targetRows || [];
  const prodRows = state.bookingData.prodRows || [];

  // Determine Today & Yesterday dates from Order Booking vs Execution (VBA Section 5)
  const exeDateSet = new Set();
  for (const r of orderExeRows) {
    for (const dt of Object.keys(r.dates || {})) {
      exeDateSet.add(dt);
    }
  }
  const allExeDates = Array.from(exeDateSet).sort();
  const todayExeDate = allExeDates.length >= 1 ? allExeDates[allExeDates.length - 1] : null;
  const yesterdayExeDate = allExeDates.length >= 2 ? allExeDates[allExeDates.length - 2] : null;

  const cmDumpCount = salesDumpRows.filter((r) => (r.fullDate || '').startsWith(cmYm)).length;
  const lmExplicitCount = lmSalesDumpRows.length;
  const lmFallbackCount = salesDumpRows.filter((r) => (r.fullDate || '').startsWith(lmYm)).length;
  const lmDisplayCount = lmExplicitCount > 0 ? lmExplicitCount : lmFallbackCount;

  if ($('dsrBookingDateInfo')) {
    $('dsrBookingDateInfo').textContent = todayExeDate
      ? `Today Booking Date: ${todayExeDate} | Yesterday Exe Date: ${yesterdayExeDate || 'N/A'}`
      : 'Order Booking vs Execution: Not Loaded';
  }
  if ($('dsrSourceStatus')) {
    $('dsrSourceStatus').textContent =
      `Outlet List: ${outletRows.length.toLocaleString()} | CM Sales Dump(${cmYm}): ${cmDumpCount.toLocaleString()} | LM Sales Dump: ${lmDisplayCount.toLocaleString()} | Order Exe: ${orderExeRows.length.toLocaleString()} | Target: ${targetRows.length.toLocaleString()}`;
  }

  // Active DSR list (excluding historical aliases)
  const activeKnownDsrs = [];
  for (const list of Object.values(state.tsoMapping)) {
    for (const d of list) {
      if (!HISTORICAL_ALIAS_SET.has(d.toUpperCase())) activeKnownDsrs.push(d);
    }
  }

  // Per-DSR accumulator
  const dsrMap = {};
  const ensure = (dsr) => {
    if (!dsrMap[dsr]) {
      dsrMap[dsr] = {
        dsr,
        outletSet: new Set(),
        fallbackOutlets: 0,
        uniqueShopSet: new Set(),
        totalTarget: 0,
        totalAchiv: 0,
        fallbackAchiv: 0,
        achivAmount: 0,
        todayBooking: 0,
        yesterdayExe: 0,
        yesterdayRtg: 0,
        lmSales: 0,
        divTarget: { BAKERY: 0, BISCUITS: 0, CONFECTIONERY: 0 },
        divAchiv: { BAKERY: 0, BISCUITS: 0, CONFECTIONERY: 0 },
        divFallbackAchiv: { BAKERY: 0, BISCUITS: 0, CONFECTIONERY: 0 }
      };
    }
    return dsrMap[dsr];
  };

  for (const r of outletRows) {
    if (!r.dsr || !r.popCode) continue;
    const mapped = mapHistoricalDsrName(r.dsr, '');
    if (mapped) ensure(mapped).outletSet.add(r.popCode);
  }
  for (const r of prodRows) {
    if (!r.dsr) continue;
    const mapped = mapHistoricalDsrName(r.dsr, '');
    if (!mapped) continue;
    const item = ensure(mapped);
    item.fallbackOutlets = Math.max(item.fallbackOutlets, r.totalOutlets || 0);
  }

  for (const r of targetRows) {
    if (!r.dsr) continue;
    const div = brandDivMap[(r.brand || '').toUpperCase()] || 'CONFECTIONERY';
    const mapped = mapHistoricalDsrName(r.dsr, div);
    if (!mapped) continue;
    const item = ensure(mapped);
    item.totalTarget += r.mtdTarget || 0;
    item.fallbackAchiv += r.mtdSales || 0;
    if (item.divTarget[div] !== undefined) {
      item.divTarget[div] += r.mtdTarget || 0;
      item.divFallbackAchiv[div] += r.mtdSales || 0;
    }
  }

  for (const r of salesDumpRows) {
    if (!r.dsr || !r.fullDate) continue;
    const mapped = mapHistoricalDsrName(r.dsr, r.division);
    if (!mapped) continue;
    const item = ensure(mapped);
    if (r.fullDate >= fromDate && r.fullDate <= toDate) {
      // VBA Section 3: Unique Outlets Count (Quantity > 0)
      if (r.pop && (r.qtyCtn || 0) > 0) item.uniqueShopSet.add(r.pop);
      item.totalAchiv += r.qtyCtn || 0;
      item.achivAmount += r.netSale || 0;
      const div = r.division || 'CONFECTIONERY';
      if (item.divAchiv[div] !== undefined) {
        item.divAchiv[div] += r.qtyCtn || 0;
      }
    } else if (lmExplicitCount === 0 && (r.fullDate.startsWith(lmYm) || (lmFallbackCount === 0 && r.fullDate < `${cmYm}-01`))) {
      // Fallback if LM_DUMPDATA was uploaded inside CM dump
      item.lmSales += r.qtyCtn || 0;
    }
  }

  // VBA Section 4: Dedicated LM_DUMPDATA (LM Sales Dump)
  for (const r of lmSalesDumpRows) {
    if (!r.dsr) continue;
    const mapped = mapHistoricalDsrName(r.dsr, r.division);
    if (!mapped) continue;
    const item = ensure(mapped);
    item.lmSales += r.qtyCtn || 0;
  }

  for (const r of orderExeRows) {
    if (!r.dsr) continue;
    const dl = r.dsr.toLowerCase();
    if (dl.includes('grand total') || dl === 'total' || dl.endsWith(' total') || dl.includes('rehman enterprises')) continue;
    const matched = matchExeDsrName(r.dsr, activeKnownDsrs);
    if (!matched) continue;
    const item = ensure(matched);
    if (todayExeDate && r.dates[todayExeDate]) {
      item.todayBooking += r.dates[todayExeDate].ordered || 0;
    }
    if (yesterdayExeDate && r.dates[yesterdayExeDate]) {
      const ord = r.dates[yesterdayExeDate].ordered || 0;
      const del = r.dates[yesterdayExeDate].delivered || 0;
      // VBA Section 5: Yesterday Exe = ordQty, Yesterday RTG = ordQty - delQty
      item.yesterdayExe += ord;
      item.yesterdayRtg += ord - del;
    }
  }

  const useFallbackAchiv = cmDumpCount === 0;

  const finalizeRow = (d) => {
    const totalShops = d.outletSet.size > 0 ? d.outletSet.size : d.fallbackOutlets;
    const uniqueShops = d.uniqueShopSet.size;
    const uniquePct = totalShops > 0 ? uniqueShops / totalShops : 0;

    const totalAchiv = useFallbackAchiv ? d.fallbackAchiv : d.totalAchiv;
    const achivPct = d.totalTarget > 0 ? totalAchiv / d.totalTarget : 0;
    const mtdPct = timeGone > 0 ? achivPct / timeGone : 0;
    const btg = d.totalTarget - totalAchiv;
    const rpd = daysLeft > 0 ? btg / daysLeft : 0;

    // VBA Section 9: CM MTD = (Total Achiv / Days Passed) * Total Days
    const cmMtd = daysPassed > 0 ? (totalAchiv / daysPassed) * totalDays : 0;
    // VBA Section 9: CM P/Day Avg = Total Achiv / Days Passed
    const cmPerDay = daysPassed > 0 ? totalAchiv / daysPassed : 0;
    // VBA Section 9: LM P/Day Avg = LM Sales / Total Days
    const lmPerDay = totalDays > 0 ? d.lmSales / totalDays : 0;
    const growthCtn = cmMtd - d.lmSales;
    const growthPct = d.lmSales > 0 ? growthCtn / d.lmSales : 0;

    const divMetrics = {};
    for (const div of ['BAKERY', 'BISCUITS', 'CONFECTIONERY']) {
      const tgt = d.divTarget[div] || 0;
      const ach = useFallbackAchiv ? (d.divFallbackAchiv[div] || 0) : (d.divAchiv[div] || 0);
      const dBtg = tgt - ach;
      const dPct = tgt > 0 ? ach / tgt : 0;
      const dRpd = daysLeft > 0 ? dBtg / daysLeft : 0;
      divMetrics[div] = { tgt, ach, btg: dBtg, pct: dPct, rpd: dRpd };
    }
    divMetrics.TOTAL = {
      tgt: d.totalTarget,
      ach: totalAchiv,
      btg,
      pct: achivPct,
      rpd
    };

    return {
      dsr: d.dsr,
      totalShops,
      uniqueShops,
      uniquePct,
      totalTarget: d.totalTarget,
      totalAchiv,
      achivAmount: d.achivAmount,
      achivPct,
      mtdPct,
      btg,
      rpd,
      todayBooking: d.todayBooking,
      yesterdayExe: d.yesterdayExe,
      yesterdayRtg: d.yesterdayRtg,
      cmMtd,
      cmPerDay,
      lmSales: d.lmSales,
      lmPerDay,
      growthCtn,
      growthPct,
      divMetrics
    };
  };

  // Group by TSO (skipping historical alias placeholders so only the 12 active DSRs show)
  const tsoGroups = [];
  const tsoNames = tsoFilter === 'ALL TSO' ? Object.keys(state.tsoMapping) : [tsoFilter];

  for (const tso of tsoNames) {
    const mappedList = (state.tsoMapping[tso] || []).filter(
      (dsr) => !HISTORICAL_ALIAS_SET.has(dsr.toUpperCase()) && dsrMap[dsr]
    );
    if (mappedList.length > 0) {
      const fRows = mappedList.map((d) => finalizeRow(dsrMap[d]));
      if (!state.leaderboardRpdMap) state.leaderboardRpdMap = new Map();
      for (const fr of fRows) {
        const cKey = cleanZeroDsrName(fr.dsr);
        if (cKey) state.leaderboardRpdMap.set(cKey, fr.rpd);
        const nKey = String(fr.dsr || '').replace(/\./g, ' ').replace(/\s+/g, ' ').trim().toUpperCase();
        if (nKey) state.leaderboardRpdMap.set(nKey, fr.rpd);
      }
      tsoGroups.push({
        tso,
        rows: fRows
      });
    }
  }

  const aggregateRows = (rows) => {
    const sum = {
      totalShops: 0,
      uniqueShops: 0,
      totalTarget: 0,
      totalAchiv: 0,
      achivAmount: 0,
      btg: 0,
      rpd: 0,
      todayBooking: 0,
      yesterdayExe: 0,
      yesterdayRtg: 0,
      cmMtd: 0,
      lmSales: 0,
      divMetrics: {
        BAKERY: { tgt: 0, ach: 0, btg: 0, pct: 0, rpd: 0 },
        BISCUITS: { tgt: 0, ach: 0, btg: 0, pct: 0, rpd: 0 },
        CONFECTIONERY: { tgt: 0, ach: 0, btg: 0, pct: 0, rpd: 0 },
        TOTAL: { tgt: 0, ach: 0, btg: 0, pct: 0, rpd: 0 }
      }
    };
    for (const r of rows) {
      sum.totalShops += r.totalShops;
      sum.uniqueShops += r.uniqueShops;
      sum.totalTarget += r.totalTarget;
      sum.totalAchiv += r.totalAchiv;
      sum.achivAmount += r.achivAmount;
      sum.btg += r.btg;
      sum.todayBooking += r.todayBooking;
      sum.yesterdayExe += r.yesterdayExe;
      sum.yesterdayRtg += r.yesterdayRtg;
      sum.lmSales += r.lmSales;
      for (const div of ['BAKERY', 'BISCUITS', 'CONFECTIONERY', 'TOTAL']) {
        sum.divMetrics[div].tgt += r.divMetrics[div].tgt;
        sum.divMetrics[div].ach += r.divMetrics[div].ach;
        sum.divMetrics[div].btg += r.divMetrics[div].btg;
      }
    }
    sum.uniquePct = sum.totalShops > 0 ? sum.uniqueShops / sum.totalShops : 0;
    sum.achivPct = sum.totalTarget > 0 ? sum.totalAchiv / sum.totalTarget : 0;
    sum.mtdPct = timeGone > 0 ? sum.achivPct / timeGone : 0;
    sum.rpd = daysLeft > 0 ? sum.btg / daysLeft : 0;
    sum.cmMtd = daysPassed > 0 ? (sum.totalAchiv / daysPassed) * totalDays : 0;
    sum.cmPerDay = daysPassed > 0 ? sum.totalAchiv / daysPassed : 0;
    sum.lmPerDay = totalDays > 0 ? sum.lmSales / totalDays : 0;
    sum.growthCtn = sum.cmMtd - sum.lmSales;
    sum.growthPct = sum.lmSales > 0 ? sum.growthCtn / sum.lmSales : 0;

    for (const div of ['BAKERY', 'BISCUITS', 'CONFECTIONERY', 'TOTAL']) {
      const dm = sum.divMetrics[div];
      dm.pct = dm.tgt > 0 ? dm.ach / dm.tgt : 0;
      dm.rpd = daysLeft > 0 ? dm.btg / daysLeft : 0;
    }
    return sum;
  };

  // Toggle view containers
  const isSummary = state.dsrView !== 'division';
  $('dsrSummaryWrap').style.display = isSummary ? 'block' : 'none';
  $('dsrDivisionWrap').style.display = isSummary ? 'none' : 'block';
  $('dsrHeroTitle').textContent = isSummary ? 'TARGET VS ACHIEVEMENT SUMMARY' : 'DIVISION WISE TARGET VS ACHIEVEMENT';

  const achivCellCls = (pct) => {
    if (pct >= timeGone && pct > 0) return 'cell-green';
    if (pct > 0) return 'cell-red';
    return '';
  };

  const renderSummaryCells = (r, isTotalRow = false) => {
    const aCls = achivCellCls(r.achivPct);
    const gCls = r.growthCtn >= 0 ? (r.lmSales > 0 || r.cmMtd > 0 ? 'cell-green' : '') : 'cell-red';
    // VBA Section 12: Col Q (CM P/Day Avg) < 20 red text, >= 20 green text (individual DSR rows)
    const cmRateCls = !isTotalRow && r.totalAchiv > 0 ? (r.cmPerDay >= 20 ? 'cell-green-text' : 'cell-red-text') : '';
    const yCls = isTotalRow ? '' : 'cell-yellow';

    return `
      <td class="${yCls}">${fmtInt(r.totalShops)}</td>
      <td>${fmtInt(r.uniqueShops)}</td>
      <td>${fmtPct(r.uniquePct, 0)}</td>
      <td class="${yCls}">${fmtInt(r.totalTarget)}</td>
      <td>${fmtInt(r.totalAchiv)}</td>
      <td>${fmtInt(r.achivAmount)}</td>
      <td class="${aCls}">${fmtPct(r.achivPct, 0)}</td>
      <td>${fmtPct(r.mtdPct, 0)}</td>
      <td>${fmtInt(r.btg)}</td>
      <td>${fmtInt(r.rpd)}</td>
      <td>${fmtInt(r.todayBooking)}</td>
      <td>${fmtInt(r.yesterdayExe)}</td>
      <td>${fmt(r.yesterdayRtg, 2)}</td>
      <td>${fmtInt(r.cmMtd)}</td>
      <td class="${cmRateCls}">${fmtInt(r.cmPerDay)}</td>
      <td>${fmtInt(r.lmSales)}</td>
      <td>${fmtInt(r.lmPerDay)}</td>
      <td class="${gCls}">${fmtInt(r.growthCtn)}</td>
      <td class="${gCls}">${fmtPct(r.growthPct, 1)}</td>
    `;
  };

  const renderDivisionCells = (r, isTotalRow = false) => {
    const yCls = isTotalRow ? '' : 'cell-yellow';
    return ['BAKERY', 'BISCUITS', 'CONFECTIONERY', 'TOTAL'].map((div) => {
      const m = r.divMetrics[div];
      const aCls = m.tgt > 0 ? achivCellCls(m.pct) : (m.ach === 0 ? 'cell-red' : '');
      return `
        <td class="${yCls}">${fmtInt(m.tgt)}</td>
        <td>${m.ach === 0 && !isTotalRow ? '' : fmtInt(m.ach)}</td>
        <td>${fmtInt(m.btg)}</td>
        <td class="${aCls}">${fmtPct(m.pct, 0)}</td>
        <td>${fmt(m.rpd, 2)}</td>
      `;
    }).join('');
  };

  const allFlatRows = tsoGroups.flatMap((g) => g.rows);
  if (allFlatRows.length === 0) {
    $('dsrSummaryBody').innerHTML = '<tr><td colspan="20" class="left">No DSR data found. Upload Outlet List / Sales Dump / Target reports.</td></tr>';
    $('dsrSummaryFoot').innerHTML = '';
    $('dsrDivisionBody').innerHTML = '<tr><td colspan="21" class="left">No DSR data found.</td></tr>';
    $('dsrDivisionFoot').innerHTML = '';
    return;
  }

  let summaryHtml = '';
  let divisionHtml = '';

  for (const grp of tsoGroups) {
    for (const r of grp.rows) {
      summaryHtml += `<tr><td class="left">${r.dsr}</td>${renderSummaryCells(r, false)}</tr>`;
      divisionHtml += `<tr><td class="left">${r.dsr}</td>${renderDivisionCells(r, false)}</tr>`;
    }
    const sub = aggregateRows(grp.rows);
    summaryHtml += `<tr class="tso-subtotal-row"><td class="left">TOTAL ${formatTseTsmLabel(grp.tso)} PERFORMANCE</td>${renderSummaryCells(sub, true)}</tr>`;
    divisionHtml += `<tr class="tso-subtotal-row"><td class="left">TOTAL ${formatTseTsmLabel(grp.tso)} PERFORMANCE</td>${renderDivisionCells(sub, true)}</tr>`;
  }

  const grand = aggregateRows(allFlatRows);
  $('dsrSummaryBody').innerHTML = summaryHtml;
  $('dsrSummaryFoot').innerHTML = `<tr class="grand-total-row"><td class="left">GRAND TOTAL</td>${renderSummaryCells(grand, true)}</tr>`;

  $('dsrDivisionBody').innerHTML = divisionHtml;
  $('dsrDivisionFoot').innerHTML = `<tr class="grand-total-row"><td class="left">GRAND TOTAL</td>${renderDivisionCells(grand, true)}</tr>`;
}


// ==================== ZERO PURCHASE REPORT (VBA MATCHED) ====================
function standardizePop(val) {
  let s = String(val || '').trim();
  if (!s) return '';
  if (s.length > 10) s = s.slice(-8);
  if (/^\d+$/.test(s)) return String(parseInt(s, 10));
  return s.toUpperCase();
}

function resolveZeroMappedDsr(rawName) {
  const uDsr = String(rawName || '').trim().toUpperCase();
  if (!uDsr) return '';
  if (uDsr.includes('FARHAN BAIG')) return 'OB08-MUHAMMAD HUSSAIN-MERGE-T/W-(A)';
  if (uDsr.includes('SAJJAD')) return 'OB08-MSR SAJJAD HUSSAIN-MERGE-(A)';
  if (uDsr.includes('0033') || uDsr.includes('VACANT') || uDsr.includes('RAFI ALI AHMED')) return 'OB10-RAFI ALI AHMED-CONF-(A)';
  if (uDsr.includes('ZIA-UL-HAQ') && (uDsr.includes('MERGE') || uDsr.includes('T/W'))) return 'OB10-ZIA-UL-HAQ-MERGE-T/W-(A)';
  if (uDsr.includes('0032') || uDsr.includes('ZIA-UL-HAQ')) return 'OB10-ZIA-UL-HAQ-BISC-(A)';
  if (uDsr.includes('OB14-ARSHAD') || uDsr.includes('OB14-SHAMS')) return 'OB14-SHAMS TABRAIZ-Merge-(A)';
  if (uDsr.includes('OB25-SHAMS') || uDsr.includes('OB25-FAISAL')) return 'OB25-FAISAL AHMED-WS-(G)';
  return String(rawName || '').trim();
}

function cleanZeroDsrName(rawName) {
  let cleaned = resolveZeroMappedDsr(rawName);
  if (!cleaned) return '';
  if (cleaned.toUpperCase() === 'OB10-ZIA-UL-HAQ-MERGE-T/W-(A)') return 'ZIA-UL-HAQ-T/W';

  let dashPos = cleaned.indexOf('-');
  if (dashPos > 0 && dashPos < cleaned.length - 1) {
    const numPart = cleaned.slice(0, dashPos).trim();
    if (/^\d{4}$/.test(numPart)) {
      cleaned = cleaned.slice(dashPos + 1).trim();
    }
  }

  dashPos = cleaned.indexOf('-');
  if (dashPos > 0 && dashPos < cleaned.length - 1) {
    const prefixPart = cleaned.slice(0, dashPos).trim();
    if (prefixPart.length <= 6) {
      cleaned = cleaned.slice(dashPos + 1).trim();
    }
  }

  for (const tag of ['-Merge', '-BISC', '-CONF', '-BAK', '-WS']) {
    const idx = cleaned.toLowerCase().indexOf(tag.toLowerCase());
    if (idx > 0) cleaned = cleaned.slice(0, idx).trim();
  }

  const parenPos = cleaned.indexOf('(');
  if (parenPos > 0) cleaned = cleaned.slice(0, parenPos).trim();
  if (cleaned.endsWith('-')) cleaned = cleaned.slice(0, -1).trim();
  return cleaned.trim();
}

function applyZeroSort(list, sortKey) {
  if (!sortKey || sortKey === 'default') return list;
  const cmp = (a, b) => String(a || '').localeCompare(String(b || ''), undefined, { sensitivity: 'base', numeric: true });
  return [...list].sort((a, b) => {
    if (sortKey === 'pop_asc') return cmp(a.popName, b.popName) || cmp(a.rawCode, b.rawCode);
    if (sortKey === 'pop_desc') return cmp(b.popName, a.popName) || cmp(a.rawCode, b.rawCode);
    if (sortKey === 'section_asc') return cmp(a.section, b.section) || cmp(a.popName, b.popName);
    if (sortKey === 'dsr_asc') return cmp(a.dsrName, b.dsrName) || cmp(a.popName, b.popName);
    if (sortKey === 'code_asc') return cmp(a.rawCode, b.rawCode);
    return 0;
  });
}

function renderZeroPurchaseReport() {
  if (!state.bookingData || !$('zeroShopBody')) return;

  const isBrandView = state.zeroView === 'brand';
  if ($('zpHeading')) {
    $('zpHeading').textContent = isBrandView
      ? 'Brand Performance & Zero Purchase Tracker'
      : 'Shop Level Overall Zero Purchase Report';
  }
  if ($('zpSubheading')) {
    $('zpSubheading').textContent = isBrandView
      ? 'Outlet List (SHOPDATA) vs CM Sales Dump (SALESDUMP) — Brand-Wise Purchased / Zero Matrix'
      : 'Outlet List (SHOPDATA) vs CM Sales Dump (SALESDUMP) — DSR Summary & Shop Details';
  }
  if ($('zeroSplitWrap')) $('zeroSplitWrap').style.display = isBrandView ? 'none' : '';
  if ($('zeroBrandWrap')) $('zeroBrandWrap').style.display = isBrandView ? '' : 'none';
  if ($('zeroBrandFilter')) $('zeroBrandFilter').style.display = isBrandView ? '' : 'none';

  const outletRows = state.bookingData.outletRows || [];
  const salesDumpRows = state.bookingData.salesDumpRows || [];
  const importedStamp = state.bookingData.importedAt || '';
  const zpCache = window.__zpAggCache;
  let activeShopSet, brandSetMap, allBrandsSet, allShops, dsrSummary;
  if (
    zpCache &&
    zpCache.outletRef === outletRows &&
    zpCache.salesRef === salesDumpRows &&
    zpCache.outletLen === outletRows.length &&
    zpCache.salesLen === salesDumpRows.length &&
    zpCache.importedStamp === importedStamp
  ) {
    activeShopSet = zpCache.activeShopSet;
    brandSetMap = zpCache.brandSetMap;
    allBrandsSet = zpCache.allBrandsSet;
    allShops = zpCache.allShops;
    dsrSummary = zpCache.dsrSummary;
  } else {
    activeShopSet = new Set();
    brandSetMap = {};
    allBrandsSet = new Set();
    const dsrNameCache = new Map();
    const popCodeCache = new Map();
    const fastPop = (val) => {
      const k = String(val || '');
      let c = popCodeCache.get(k);
      if (c === undefined) { c = standardizePop(k); popCodeCache.set(k, c); }
      return c;
    };

    for (let i = 0; i < salesDumpRows.length; i++) {
      const r = salesDumpRows[i];
      if ((r.qtyCtn || 0) <= 0) continue;
      const cleanCode = fastPop(r.pop);
      if (!cleanCode) continue;
      const cacheKey = `${r.dsr || ''}|${r.division || ''}`;
      let saleDsrName = dsrNameCache.get(cacheKey);
      if (saleDsrName === undefined) {
        const rawSaleUpper = String(r.dsr || '').trim().toUpperCase();
        const mappedSaleDsr = rawSaleUpper === 'OB10-ZIA-UL-HAQ-MERGE-T/W-(A)'
          ? 'OB10-ZIA-UL-HAQ-MERGE-T/W-(A)'
          : (mapHistoricalDsrName(r.dsr, r.division) || r.dsr);
        saleDsrName = cleanZeroDsrName(mappedSaleDsr) || 'Unassigned';
        dsrNameCache.set(cacheKey, saleDsrName);
      }
      const saleKey = `${saleDsrName}|${cleanCode}`;
      activeShopSet.add(saleKey);
      if (r.brand) {
        const bName = String(r.brand).trim();
        if (bName) {
          allBrandsSet.add(bName);
          let bSet = brandSetMap[saleKey];
          if (!bSet) { bSet = new Set(); brandSetMap[saleKey] = bSet; }
          bSet.add(bName);
        }
      }
    }

    const popSeen = new Set();
    allShops = [];
    dsrSummary = {};
    for (let i = 0; i < outletRows.length; i++) {
      const r = outletRows[i];
      const rawCode = String(r.popCode || r.popLongCode || '').trim();
      const cleanCode = fastPop(rawCode);
      const dsrName = cleanZeroDsrName(r.dsr) || 'Unassigned';
      const dsrPopKey = `${dsrName}|${cleanCode}`;
      if (!cleanCode || popSeen.has(dsrPopKey)) continue;
      popSeen.add(dsrPopKey);
      const isPurchased = activeShopSet.has(dsrPopKey);
      const bSet = brandSetMap[dsrPopKey];
      const activeBrands = bSet ? bSet.size : 0;

      if (!dsrSummary[dsrName]) {
        dsrSummary[dsrName] = { dsrName, total: 0, purchased: 0, zero: 0 };
      }
      dsrSummary[dsrName].total += 1;
      if (isPurchased) dsrSummary[dsrName].purchased += 1;
      else dsrSummary[dsrName].zero += 1;

      allShops.push({
        dsrPopKey,
        rawCode,
        popName: r.popName || '',
        dsrName,
        section: String(r.section || '').trim(),
        status: isPurchased ? 'Purchased' : 'Zero Purchase',
        isPurchased,
        activeBrands
      });
    }
    window.__zpAggCache = {
      outletRef: outletRows,
      salesRef: salesDumpRows,
      outletLen: outletRows.length,
      salesLen: salesDumpRows.length,
      importedStamp,
      activeShopSet,
      brandSetMap,
      allBrandsSet,
      allShops,
      dsrSummary
    };
  }

  // Cache FULL uncapped Zero Purchase dataset for Month-End LM Backup
  const _allBrandsForCache = Array.from(allBrandsSet).sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
  state.lastZeroCache = {
    allShops: allShops.slice(),
    allBrands: _allBrandsForCache,
    brandSetMap,
    dsrSummary
  };

  // Populate DSR dropdown
  const dsrSel = $('zeroDsrFilter');
  const prevDsr = dsrSel.value || 'ALL';
  const dsrNames = Object.keys(dsrSummary).sort();
  dsrSel.innerHTML = '<option value="ALL">All DSRs</option>';
  dsrNames.forEach((d) => {
    const opt = document.createElement('option');
    opt.value = d;
    opt.textContent = d;
    dsrSel.appendChild(opt);
  });
  dsrSel.value = dsrNames.includes(prevDsr) ? prevDsr : 'ALL';
  const dsrFilter = dsrSel.value;

  // Populate Brand dropdown (Default: No Selection)
  const allBrands = Array.from(allBrandsSet).sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
  const brandSel = $('zeroBrandFilter');
  let brandFilter = 'NONE';
  if (brandSel) {
    const prevBrand = brandSel.value || 'NONE';
    brandSel.innerHTML = '<option value="NONE">-- No Selection --</option><option value="ALL">All Brands</option>';
    allBrands.forEach((b) => {
      const opt = document.createElement('option');
      opt.value = b;
      opt.textContent = b;
      brandSel.appendChild(opt);
    });
    if (prevBrand === 'ALL' || allBrands.includes(prevBrand)) {
      brandSel.value = prevBrand;
    } else {
      brandSel.value = 'NONE';
    }
    brandFilter = brandSel.value;
  }

  // Populate Section dropdown (scoped to selected DSR if any)
  const secSel = $('zeroSectionFilter');
  let sectionFilter = 'ALL';
  if (secSel) {
    const prevSec = secSel.value || 'ALL';
    const secSet = new Set();
    allShops.forEach((s) => {
      if (dsrFilter === 'ALL' || s.dsrName === dsrFilter) {
        if (s.section) secSet.add(s.section);
      }
    });
    const secNames = Array.from(secSet).sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base', numeric: true }));
    secSel.innerHTML = '<option value="ALL">All Sections</option>';
    secNames.forEach((sec) => {
      const opt = document.createElement('option');
      opt.value = sec;
      opt.textContent = sec;
      secSel.appendChild(opt);
    });
    secSel.value = secNames.includes(prevSec) ? prevSec : 'ALL';
    sectionFilter = secSel.value;
  }

  const q = ($('zeroSearchInput')?.value || '').trim().toLowerCase();

  let baseFiltered = allShops;
  if (dsrFilter !== 'ALL') baseFiltered = baseFiltered.filter((s) => s.dsrName === dsrFilter);
  if (sectionFilter !== 'ALL') baseFiltered = baseFiltered.filter((s) => s.section === sectionFilter);
  if (q) {
    baseFiltered = baseFiltered.filter((s) =>
      s.rawCode.toLowerCase().includes(q) ||
      s.popName.toLowerCase().includes(q) ||
      s.dsrName.toLowerCase().includes(q) ||
      s.section.toLowerCase().includes(q)
    );
  }

  if (isBrandView) {
    const targetBrands = brandFilter === 'NONE'
      ? []
      : (brandFilter !== 'ALL' ? [brandFilter] : allBrands);
    const brandRows = [];
    let purCount = 0;
    let zeroCount = 0;

    for (const s of baseFiltered) {
      const bSet = brandSetMap[s.dsrPopKey];
      const rowHasPurchase = targetBrands.some((b) => bSet && bSet.has(b));
      if (state.zeroFilter === 'zero' && rowHasPurchase) continue;
      if (state.zeroFilter === 'purchased' && !rowHasPurchase) continue;
      if (rowHasPurchase) purCount += 1;
      else zeroCount += 1;
      brandRows.push(s);
    }

    const sortedBrandRows = applyZeroSort(brandRows, state.zeroSort);
    const totalBrandShops = sortedBrandRows.length;
    const brandRatio = totalBrandShops > 0 ? purCount / totalBrandShops : 0;

    if ($('zpTotalShops')) $('zpTotalShops').textContent = fmtInt(totalBrandShops);
    if ($('zpPurchasedShops')) $('zpPurchasedShops').textContent = fmtInt(purCount);
    if ($('zpZeroShops')) $('zpZeroShops').textContent = fmtInt(zeroCount);
    if ($('zpBuyingRatio')) $('zpBuyingRatio').textContent = fmtPct(brandRatio, 1);
    if ($('zpSourceMeta')) $('zpSourceMeta').textContent = `Outlet List: ${outletRows.length.toLocaleString()} | Brands: ${targetBrands.length}`;
    if ($('zpBrandVisibleCount')) $('zpBrandVisibleCount').textContent = `${totalBrandShops.toLocaleString()} shops`;

    const headEl = $('zeroBrandHead');
    const bodyEl = $('zeroBrandBody');
    const footEl = $('zeroBrandFoot');

    if (allShops.length === 0) {
      headEl.innerHTML = '<tr><th class="left">POP CODE</th><th class="left">POP NAME</th><th class="left">DSR NAME</th><th class="left">SECTION</th></tr>';
      bodyEl.innerHTML = '<tr><td colspan="4" class="left">Outlet List (SHOPDATA) upload karein Brand Wise Zero Purchase dekhne ke liye.</td></tr>';
      footEl.innerHTML = '';
      return;
    }
    if (brandFilter === 'NONE') {
      headEl.innerHTML = '<tr><th class="left">POP CODE</th><th class="left">POP NAME</th><th class="left">DSR NAME</th><th class="left">SECTION</th></tr>';
      bodyEl.innerHTML = '<tr><td colspan="4" class="left" style="padding:18px;font-weight:700;color:var(--text-muted);">Koi Brand select nahi hai — upar Brand dropdown se apna Brand (ya All Brands) select karein.</td></tr>';
      footEl.innerHTML = '';
      if ($('zpTotalShops')) $('zpTotalShops').textContent = fmtInt(baseFiltered.length);
      if ($('zpPurchasedShops')) $('zpPurchasedShops').textContent = '0';
      if ($('zpZeroShops')) $('zpZeroShops').textContent = '0';
      if ($('zpBuyingRatio')) $('zpBuyingRatio').textContent = '0.0%';
      if ($('zpSourceMeta')) $('zpSourceMeta').textContent = `Outlet List: ${outletRows.length.toLocaleString()} | Brand: No Selection`;
      if ($('zpBrandVisibleCount')) $('zpBrandVisibleCount').textContent = `${baseFiltered.length.toLocaleString()} shops (No Brand Selected)`;
      return;
    }

    headEl.innerHTML = `
      <tr>
        <th class="left">POP CODE</th>
        <th class="left">POP NAME</th>
        <th class="left">DSR NAME</th>
        <th class="left">SECTION</th>
        ${targetBrands.map((b) => `<th>${b}</th>`).join('')}
      </tr>
    `;

    const maxDisplay = targetBrands.length > 5 ? 200 : 400;
    const displayRows = sortedBrandRows.slice(0, maxDisplay);

    if (displayRows.length === 0) {
      bodyEl.innerHTML = `<tr><td colspan="${4 + targetBrands.length}" class="left">No matching shops found.</td></tr>`;
      footEl.innerHTML = '';
      return;
    }

    bodyEl.innerHTML = displayRows.map((s) => {
      const bSet = brandSetMap[s.dsrPopKey];
      const cells = targetBrands.map((b) => {
        const bought = bSet && bSet.has(b);
        return bought ? '<td class="zp-cell-pur">Purchased</td>' : '<td class="zp-cell-zero">Zero</td>';
      }).join('');
      return `
        <tr>
          <td class="left">${s.rawCode}</td>
          <td class="left">${s.popName}</td>
          <td class="left brand-cell">${s.dsrName}</td>
          <td class="left">${s.section}</td>
          ${cells}
        </tr>
      `;
    }).join('');

    const brandTotals = targetBrands.map((b) => {
      let c = 0;
      for (const s of sortedBrandRows) {
        if (brandSetMap[s.dsrPopKey]?.has(b)) c += 1;
      }
      return `<td>${fmtInt(c)}</td>`;
    }).join('');

    footEl.innerHTML = `
      <tr>
        <td class="left">GRAND TOTAL</td>
        <td class="left">Shops: ${totalBrandShops.toLocaleString()}${totalBrandShops > maxDisplay ? ` (showing ${maxDisplay})` : ''}</td>
        <td></td>
        <td>Pur: ${fmtInt(purCount)} | Zero: ${fmtInt(zeroCount)}</td>
        ${brandTotals}
      </tr>
    `;
    return;
  }

  // Overall Zero Purchase View
  const totalShops = allShops.length;
  const totalPurchased = allShops.filter((s) => s.isPurchased).length;
  const totalZero = totalShops - totalPurchased;
  const buyingRatio = totalShops > 0 ? totalPurchased / totalShops : 0;

  if ($('zpTotalShops')) $('zpTotalShops').textContent = fmtInt(totalShops);
  if ($('zpPurchasedShops')) $('zpPurchasedShops').textContent = fmtInt(totalPurchased);
  if ($('zpZeroShops')) $('zpZeroShops').textContent = fmtInt(totalZero);
  if ($('zpBuyingRatio')) $('zpBuyingRatio').textContent = fmtPct(buyingRatio, 1);
  if ($('zpSourceMeta')) $('zpSourceMeta').textContent = `Outlet List: ${outletRows.length.toLocaleString()} | Sales Dump: ${salesDumpRows.length.toLocaleString()}`;

  let filtered = baseFiltered;
  if (state.zeroFilter === 'zero') filtered = filtered.filter((s) => !s.isPurchased);
  else if (state.zeroFilter === 'purchased') filtered = filtered.filter((s) => s.isPurchased);
  filtered = applyZeroSort(filtered, state.zeroSort);
  state.lastZeroFilteredShops = filtered;

  if ($('zpVisibleCount')) $('zpVisibleCount').textContent = `${filtered.length.toLocaleString()} shops`;

  if (totalShops === 0) {
    $('zeroShopBody').innerHTML = '<tr><td colspan="6" class="left">Outlet List (SHOPDATA) upload karein Zero Purchase report dekhne ke liye.</td></tr>';
    $('zeroShopFoot').innerHTML = '';
    $('zeroDsrBody').innerHTML = '<tr><td colspan="5" class="left">No DSR data.</td></tr>';
    $('zeroDsrFoot').innerHTML = '';
    return;
  }

  const maxOverallDisplay = 350;
  const displayRows = filtered.slice(0, maxOverallDisplay);
  $('zeroShopBody').innerHTML = displayRows.length === 0
    ? '<tr><td colspan="6" class="left">No matching shops found.</td></tr>'
    : displayRows.map((s) => `
      <tr>
        <td class="left">${s.rawCode}</td>
        <td class="left">${s.popName}</td>
        <td class="left brand-cell">${s.dsrName}</td>
        <td class="left">${s.section}</td>
        <td style="text-align: center;"><span class="pct-badge ${s.isPurchased ? 'pct-green' : 'pct-red'}">${s.status}</span></td>
        <td>${s.activeBrands}</td>
      </tr>
    `).join('');

  const visPurchased = filtered.filter((s) => s.isPurchased).length;
  const visZero = filtered.length - visPurchased;
  const visBrands = filtered.reduce((acc, s) => acc + s.activeBrands, 0);
  $('zeroShopFoot').innerHTML = `
    <tr>
      <td class="left">GRAND TOTAL</td>
      <td class="left">Visible: ${filtered.length.toLocaleString()}${filtered.length > maxOverallDisplay ? ` (showing top ${maxOverallDisplay} — filter se narrow karein)` : ''}</td>
      <td></td>
      <td></td>
      <td style="text-align: center;">Pur: ${visPurchased.toLocaleString()} | Zero: ${visZero.toLocaleString()}</td>
      <td>${visBrands.toLocaleString()}</td>
    </tr>
  `;

  const dsrRows = Object.values(dsrSummary).sort((a, b) => b.zero - a.zero || a.dsrName.localeCompare(b.dsrName));
  $('zeroDsrBody').innerHTML = dsrRows.map((d) => {
    const rate = d.total > 0 ? d.purchased / d.total : 0;
    return `
      <tr>
        <td class="left brand-cell">${d.dsrName}</td>
        <td>${fmtInt(d.total)}</td>
        <td class="cell-green-text">${fmtInt(d.purchased)}</td>
        <td class="cell-red-text">${fmtInt(d.zero)}</td>
        <td><span class="pct-badge ${pctClass(rate)}">${fmtPct(rate, 1)}</span></td>
      </tr>
    `;
  }).join('');

  $('zeroDsrFoot').innerHTML = `
    <tr>
      <td class="left">TOTAL</td>
      <td>${fmtInt(totalShops)}</td>
      <td>${fmtInt(totalPurchased)}</td>
      <td>${fmtInt(totalZero)}</td>
      <td>${fmtPct(buyingRatio, 1)}</td>
    </tr>
  `;
}
function renderSkuDetails() {
  if (!state.bookingData) return;
  const brandSel = $('skuBrandFilter');
  const prevBrand = brandSel.value;
  const customBrands = (typeof loadCustomSamplingBrands === 'function') ? loadCustomSamplingBrands() : [];
  const brands = new Set();
  (state.bookingData.targetRows || []).forEach((r) => r.brand && brands.add(r.brand));
  (state.bookingData.bookingRows || []).forEach((r) => r.brand && brands.add(r.brand));
  brandSel.innerHTML = '<option value="ALL">All Brands</option>';
  if (customBrands.length) {
    const og = document.createElement('optgroup');
    og.label = '⭐ Custom Brands';
    customBrands.forEach((cb) => {
      const opt = document.createElement('option');
      opt.value = 'CUSTOM::' + cb.id;
      opt.textContent = `⭐ ${cb.name} (${(cb.skus || []).length} SKUs)`;
      og.appendChild(opt);
    });
    brandSel.appendChild(og);
  }
  Array.from(brands).sort().forEach((b) => {
    const opt = document.createElement('option'); opt.value = b; opt.textContent = b; brandSel.appendChild(opt);
  });
  const hasPrevCustom = prevBrand && prevBrand.startsWith('CUSTOM::') && customBrands.some((cb) => 'CUSTOM::' + cb.id === prevBrand);
  if (hasPrevCustom || brands.has(prevBrand)) brandSel.value = prevBrand;

  const dataset = $('skuDatasetSelect').value;
  const brandFilter = brandSel.value;
  const activeCustomBrand = brandFilter.startsWith('CUSTOM::')
    ? customBrands.find((cb) => 'CUSTOM::' + cb.id === brandFilter) || null
    : null;
  const customSkuSet = activeCustomBrand
    ? new Set((activeCustomBrand.skus || []).map((s) => String(s || '').trim().toUpperCase()))
    : null;
  const matchesBrand = (r) => {
    if (brandFilter === 'ALL') return true;
    if (customSkuSet) return customSkuSet.has(String(r.sku || '').trim().toUpperCase());
    return r.brand === brandFilter;
  };
  const q = $('skuSearchInput').value.trim().toLowerCase();
  const foot = $('skuTableFoot');

  const updateSkuCounters = (dsrCount, metaText) => {
    const badge = $('skuDsrCountBadge');
    if (badge) badge.textContent = `👥 DSR Count: ${dsrCount}`;
    const meta = $('skuMetaCountBadge');
    if (meta) meta.textContent = metaText;
    const chip = $('skuCustomActiveChip');
    if (chip) {
      if (activeCustomBrand) {
        chip.style.display = 'inline-flex';
        chip.innerHTML = `⭐ ${activeCustomBrand.name} (${(activeCustomBrand.skus || []).length} SKUs) <button type="button" id="btnClearSkuCustom" style="background:#7c3aed;color:#fff;border:none;border-radius:999px;padding:1px 7px;font-size:11px;font-weight:800;cursor:pointer;margin-left:2px;">✕</button>`;
        $('btnClearSkuCustom')?.addEventListener('click', () => {
          brandSel.value = 'ALL';
          renderSkuDetails();
        });
      } else {
        chip.style.display = 'none';
        chip.innerHTML = '';
      }
    }
  };

  if (state.skuView === 'division') {
    const brandDivMap = buildBrandDivisionMap();
    const dsrDivMap = {};
    const ensureDsr = (dsr) => {
      if (!dsrDivMap[dsr]) {
        dsrDivMap[dsr] = { dsr, BAKERY: 0, BISCUITS: 0, CONFECTIONERY: 0, total: 0, targetTotal: 0, bills: 0 };
      }
      return dsrDivMap[dsr];
    };

    if (dataset === 'target') {
      for (const r of state.bookingData.targetRows || []) {
        if (!r.dsr) continue;
        if (!matchesBrand(r)) continue;
        if (q && !r.dsr.toLowerCase().includes(q) && !(r.sku || '').toLowerCase().includes(q) && !(r.brand || '').toLowerCase().includes(q)) continue;
        const div = brandDivMap[(r.brand || '').toUpperCase()] || 'CONFECTIONERY';
        const mappedDsr = mapHistoricalDsrName(r.dsr, div) || r.dsr;
        const item = ensureDsr(mappedDsr);
        if (item[div] !== undefined) item[div] += r.mtdSales || 0;
        item.total += r.mtdSales || 0;
        item.targetTotal += r.mtdTarget || 0;
      }

      const rows = Object.values(dsrDivMap).sort((a, b) => b.total - a.total || a.dsr.localeCompare(b.dsr));
      $('skuTableHead').innerHTML = `<tr><th class="left">DSR NAME</th><th>BAKERY (BAK)</th><th>BISCUITS (BIS)</th><th>CONFECTIONERY (CONF)</th><th>TOTAL ACH (CTN)</th><th>TOTAL TARGET (CTN)</th></tr>`;
      $('skuTableBody').innerHTML = rows.length === 0
        ? '<tr><td colspan="6" class="left">No DSR data found.</td></tr>'
        : rows.map((r) => `
          <tr>
            <td class="left brand-cell">${r.dsr}</td>
            <td>${fmt(r.BAKERY)}</td>
            <td>${fmt(r.BISCUITS)}</td>
            <td>${fmt(r.CONFECTIONERY)}</td>
            <td><strong>${fmt(r.total)}</strong></td>
            <td>${fmt(r.targetTotal)}</td>
          </tr>
        `).join('');

      const totBak = rows.reduce((s, r) => s + r.BAKERY, 0);
      const totBis = rows.reduce((s, r) => s + r.BISCUITS, 0);
      const totConf = rows.reduce((s, r) => s + r.CONFECTIONERY, 0);
      const totAll = rows.reduce((s, r) => s + r.total, 0);
      const totTgt = rows.reduce((s, r) => s + r.targetTotal, 0);
      updateSkuCounters(rows.length, `Division Wise • Target • Ach: ${fmt(totAll)} / Tgt: ${fmt(totTgt)} CTN`);
      if (foot) {
        foot.innerHTML = rows.length === 0 ? '' : `
          <tr>
            <td class="left">GRAND TOTAL (${rows.length} DSRs)</td>
            <td>${fmt(totBak)}</td>
            <td>${fmt(totBis)}</td>
            <td>${fmt(totConf)}</td>
            <td>${fmt(totAll)}</td>
            <td>${fmt(totTgt)}</td>
          </tr>
        `;
      }
    } else {
      for (const r of state.bookingData.bookingRows || []) {
        if (!r.dsr) continue;
        if (!matchesBrand(r)) continue;
        if (q && !r.dsr.toLowerCase().includes(q) && !(r.sku || '').toLowerCase().includes(q) && !(r.brand || '').toLowerCase().includes(q)) continue;
        const div = brandDivMap[(r.brand || '').toUpperCase()] || 'CONFECTIONERY';
        const mappedDsr = mapHistoricalDsrName(r.dsr, div) || r.dsr;
        const item = ensureDsr(mappedDsr);
        if (item[div] !== undefined) item[div] += r.ctn || 0;
        item.total += r.ctn || 0;
        item.bills += r.bill || 0;
      }

      const rows = Object.values(dsrDivMap).sort((a, b) => b.total - a.total || a.dsr.localeCompare(b.dsr));
      $('skuTableHead').innerHTML = `<tr><th class="left">DSR NAME</th><th>BAKERY (BAK)</th><th>BISCUITS (BIS)</th><th>CONFECTIONERY (CONF)</th><th>TOTAL CTN</th><th>BILLS</th></tr>`;
      $('skuTableBody').innerHTML = rows.length === 0
        ? '<tr><td colspan="6" class="left">No booking data found.</td></tr>'
        : rows.map((r) => `
          <tr>
            <td class="left brand-cell">${r.dsr}</td>
            <td>${fmt(r.BAKERY)}</td>
            <td>${fmt(r.BISCUITS)}</td>
            <td>${fmt(r.CONFECTIONERY)}</td>
            <td><strong>${fmt(r.total)}</strong></td>
            <td>${fmtInt(r.bills)}</td>
          </tr>
        `).join('');

      const totBak = rows.reduce((s, r) => s + r.BAKERY, 0);
      const totBis = rows.reduce((s, r) => s + r.BISCUITS, 0);
      const totConf = rows.reduce((s, r) => s + r.CONFECTIONERY, 0);
      const totAll = rows.reduce((s, r) => s + r.total, 0);
      const totBills = rows.reduce((s, r) => s + r.bills, 0);
      updateSkuCounters(rows.length, `Division Wise • Total: ${fmt(totAll)} CTN • Bills: ${fmtInt(totBills)}`);
      if (foot) {
        foot.innerHTML = rows.length === 0 ? '' : `
          <tr>
            <td class="left">GRAND TOTAL (${rows.length} DSRs)</td>
            <td>${fmt(totBak)}</td>
            <td>${fmt(totBis)}</td>
            <td>${fmt(totConf)}</td>
            <td>${fmt(totAll)}</td>
            <td>${fmtInt(totBills)}</td>
          </tr>
        `;
      }
    }
    return;
  }

  if (dataset === 'target') {
    $('skuTableHead').innerHTML = `<tr><th class="left">DSR NAME</th><th class="left">BRAND</th><th class="left">SKU DESCRIPTION</th><th>MTD TARGET</th><th>MTD SALES</th><th>ACH %</th></tr>`;
    const allFiltered = (state.bookingData.targetRows || [])
      .filter((r) => matchesBrand(r))
      .filter((r) => !q || r.dsr.toLowerCase().includes(q) || r.sku.toLowerCase().includes(q) || r.brand.toLowerCase().includes(q));
    const filtered = allFiltered.slice(0, 300);
    $('skuTableBody').innerHTML = filtered.length === 0
      ? '<tr><td colspan="6" class="left">No target data found.</td></tr>'
      : filtered.map((r) => {
          const ach = r.mtdTarget > 0 ? r.mtdSales / r.mtdTarget : 0;
          return `<tr><td class="left">${r.dsr}</td><td class="left">${r.brand}</td><td class="left">${r.sku}</td><td>${fmt(r.mtdTarget)}</td><td>${fmt(r.mtdSales)}</td><td><span class="pct-badge ${pctClass(ach)}">${fmtPct(ach)}</span></td></tr>`;
        }).join('');
    const uniqDsrsT = new Set(allFiltered.map((r) => String(r.dsr || '').trim().toUpperCase()).filter(Boolean)).size;
    const uniqSkusT = new Set(allFiltered.map((r) => String(r.sku || '').trim().toUpperCase()).filter(Boolean)).size;
    updateSkuCounters(uniqDsrsT, `SKU Wise • ${uniqSkusT} SKUs • ${allFiltered.length.toLocaleString()} rows`);
    if (foot) {
      const totTgt = allFiltered.reduce((s, r) => s + (r.mtdTarget || 0), 0);
      const totSales = allFiltered.reduce((s, r) => s + (r.mtdSales || 0), 0);
      const totAch = totTgt > 0 ? totSales / totTgt : 0;
      foot.innerHTML = allFiltered.length === 0 ? '' : `
        <tr class="grand-total-row">
          <td class="left" colspan="3">GRAND TOTAL (${allFiltered.length.toLocaleString()} rows)</td>
          <td>${fmt(totTgt)}</td>
          <td>${fmt(totSales)}</td>
          <td>${fmtPct(totAch)}</td>
        </tr>
      `;
    }
  } else {
    $('skuTableHead').innerHTML = `<tr><th class="left">DSR</th><th class="left">CHANNEL</th><th class="left">BRAND</th><th class="left">SKU</th><th>CTN</th><th>BILL</th></tr>`;
    const allFiltered = (state.bookingData.bookingRows || [])
      .filter((r) => matchesBrand(r))
      .filter((r) => !q || r.dsr.toLowerCase().includes(q) || r.sku.toLowerCase().includes(q) || r.brand.toLowerCase().includes(q));
    const filtered = allFiltered.slice(0, 300);
    $('skuTableBody').innerHTML = filtered.length === 0
      ? '<tr><td colspan="6" class="left">No booking data found.</td></tr>'
      : filtered.map((r) => `
          <tr><td class="left">${r.dsr}</td><td class="left">${r.channel}</td><td class="left">${r.brand}</td><td class="left">${r.sku}</td><td>${fmt(r.ctn)}</td><td>${r.bill}</td></tr>
        `).join('');
    const uniqDsrsB = new Set(allFiltered.map((r) => String(r.dsr || '').trim().toUpperCase()).filter(Boolean)).size;
    const uniqSkusB = new Set(allFiltered.map((r) => String(r.sku || '').trim().toUpperCase()).filter(Boolean)).size;
    updateSkuCounters(uniqDsrsB, `SKU Wise • ${uniqSkusB} SKUs • ${allFiltered.length.toLocaleString()} rows`);
    if (foot) {
      const totCtn = allFiltered.reduce((s, r) => s + (r.ctn || 0), 0);
      const totBills = allFiltered.reduce((s, r) => s + (r.bill || 0), 0);
      foot.innerHTML = allFiltered.length === 0 ? '' : `
        <tr class="grand-total-row">
          <td class="left" colspan="4">GRAND TOTAL (${allFiltered.length.toLocaleString()} rows)</td>
          <td>${fmt(totCtn)}</td>
          <td>${fmtInt(totBills)}</td>
        </tr>
      `;
    }
  }
}

function mapKpiDsrName(rawDsr) {
  const dsr = String(rawDsr || '').trim();
  if (!dsr) return '';
  const u = dsr.toUpperCase();
  if (u === 'OB10-ZIA-UL-HAQ-MERGE-T/W-(A)') return 'OB10-ZIA-UL-HAQ-MERGE-T/W-(A)';
  if (u === 'OB08-FARHAN BAIG-MERGE-T/W-(A)') return 'OB08-MUHAMMAD HUSSAIN-MERGE-T/W-(A)';
  if (u === 'OB08-MSR SAJJAD HUSSAIN-MERGE-T/W-(A)' || u === 'OB08-MSR SAJJAD HUSSAIN-MERGE-(A)') return 'OB08-MSR SAJJAD HUSSAIN-MERGE-(A)';
  if (u === 'OB14-ARSHAD IQBAL-MERGE-(A)' || u === 'OB14-SHAMS TABRAIZ-MERGE-(A)') return 'OB14-SHAMS TABRAIZ-Merge-(A)';
  if (u === 'OB25-SHAMS TABRREEZ-WS-(G)' || u === 'OB25-FAISAL AHMED-WS-(G)') return 'OB25-FAISAL AHMED-WS-(G)';
  if (u === 'OB10-VACANT-CONF-(A)' || u === '0033-OB10-VACANT-CONF-(A)-OB') return 'OB10-RAFI ALI AHMED-CONF-(A)';
  if (u === '0032-OB10-ZIA-UL-HAQ-BISC-(A)-OB') return 'OB10-ZIA-UL-HAQ-BISC-(A)';
  return dsr;
}

function renderKpiReport() {
  setTimeout(() => { bindSpbTrackerEvents(); if (__spbViewMode === 'tracker') renderSpbActionTracker(); }, 0);
  const hdrEl = $('kpiTableBlueHeader');
  if (hdrEl) {
    const periodLbl = (state.kpiPeriod || 'CM') === 'LM' ? 'LM' : 'CM';
    const divSel = $('kpiDivisionFilter');
    const brSel = $('kpiBrandFilter');
    const skuSel = $('kpiSkuFilter');
    const tsoSel = $('kpiTsoFilter');
    const divLbl = divSel?.options[divSel.selectedIndex]?.text || 'All Divisions';
    const brLbl = brSel?.options[brSel.selectedIndex]?.text || 'All Brands';
    const skuLbl = skuSel?.options[skuSel.selectedIndex]?.text || 'All SKUs';
    const tsoLbl = tsoSel?.options[tsoSel.selectedIndex]?.text || 'ALL TSO';
    const qLbl = ($('kpiSearchInput')?.value || '').trim();
    const parts = [
      `KPI'S REPORT — PRODUCTIVITY, DROP SIZE & THROUGHPUT`,
      `Month: ${periodLbl}`,
      `Div: ${divLbl}`,
      `Brand: ${brLbl}`,
      `SKU: ${skuLbl}`,
      `Team: ${tsoLbl}`
    ];
    if (qLbl) parts.push(`Search: "${qLbl}"`);
    hdrEl.textContent = parts.join('  |  ');
  }
  if (!state.bookingData || !$('kpiReportBody')) return;

  const outletRows = state.bookingData.outletRows || [];
  const salesDumpRows = state.bookingData.salesDumpRows || [];
  const lmSalesDumpRows = state.bookingData.lmSalesDumpRows || [];
  const isLm = state.kpiPeriod === 'lm';

  let cmYm = '';
  for (const r of salesDumpRows) {
    if (r.fullDate && r.fullDate.slice(0, 7) > cmYm) cmYm = r.fullDate.slice(0, 7);
  }
  let lmYm = '';
  if (cmYm) {
    const [yy, mm] = cmYm.split('-').map(Number);
    const prevDate = new Date(yy, mm - 2, 1);
    lmYm = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;
  }

  const cmPeriodRows = cmYm ? salesDumpRows.filter((r) => (r.fullDate || '').startsWith(cmYm)) : salesDumpRows;
  const lmPeriodRows = lmSalesDumpRows.length > 0
    ? lmSalesDumpRows
    : (lmYm ? salesDumpRows.filter((r) => (r.fullDate || '').startsWith(lmYm)) : []);

  let cmRows = [];
  let activePeriodLabel = 'CM Sales Dump';
  const getRangeTxt = (list) => {
    let minD = '', maxD = '';
    for (let i = 0; i < list.length; i++) {
      const d = String(list[i]?.fullDate || '').slice(0, 10);
      if (!d) continue;
      if (!minD || d < minD) minD = d;
      if (!maxD || d > maxD) maxD = d;
    }
    return minD && maxD ? `${minD} → ${maxD}` : '';
  };
  if (isLm) {
    cmRows = lmPeriodRows;
    const firstDt = lmPeriodRows.find((r) => r.fullDate)?.fullDate?.slice(0, 7) || lmYm;
    const rng = getRangeTxt(cmRows);
    activePeriodLabel = `LM Sales Dump${firstDt ? ` (${firstDt}${rng ? ': ' + rng : ''})` : (rng ? ` (${rng})` : '')}`;
  } else {
    cmRows = cmPeriodRows;
    const rng = getRangeTxt(cmRows);
    activePeriodLabel = `CM Sales Dump${cmYm ? ` (${cmYm}${rng ? ': ' + rng : ''})` : (rng ? ` (${rng})` : '')}`;
  }

  const _shortMoNames = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
  const _shortMoFromYm = (ym) => {
    const m = /^(\d{4})-(\d{2})$/.exec(String(ym || '').trim());
    if (!m) return '';
    const mi = parseInt(m[2], 10);
    return (mi >= 1 && mi <= 12) ? _shortMoNames[mi - 1] : '';
  };
  const _prevYm = (ym) => {
    const m = /^(\d{4})-(\d{2})$/.exec(String(ym || '').trim());
    if (!m) return '';
    let y = parseInt(m[1], 10), mo = parseInt(m[2], 10) - 1;
    if (mo < 1) { mo = 12; y -= 1; }
    return `${y}-${String(mo).padStart(2, '0')}`;
  };
  const kpiCmMoLabel = _shortMoFromYm(cmYm) || 'CM';
  const kpiLmMoLabel = _shortMoFromYm(lmYm || (cmYm ? _prevYm(cmYm) : '')) || 'LM';
  if ($('kpiColCmSpb')) $('kpiColCmSpb').textContent = `SKU/Bill (${kpiCmMoLabel})`;
  if ($('kpiColLmSpb')) $('kpiColLmSpb').textContent = `SKU/Bill (${kpiLmMoLabel})`;
  if ($('kpiSubtitle')) {
    $('kpiSubtitle').textContent = `Outlet List (SHOPDATA) + ${activePeriodLabel} — ${kpiCmMoLabel} & ${kpiLmMoLabel} SKU/Bill Comparison`;
  }

  const divFilter = $('kpiDivisionFilter')?.value || 'ALL';

  // Populate Brand dropdown (cascaded by Division)
  const brandSel = $('kpiBrandFilter');
  let brandFilter = 'ALL';
  if (brandSel) {
    const prevBrand = brandSel.value || 'ALL';
    const brandSet = new Set();
    for (const r of cmRows) {
      if (divFilter !== 'ALL' && (r.division || '').toUpperCase() !== divFilter) continue;
      if (r.brand) brandSet.add(r.brand);
    }
    const brands = Array.from(brandSet).sort();
    brandSel.innerHTML = '<option value="ALL">All Brands</option>';
    brands.forEach((b) => {
      const opt = document.createElement('option');
      opt.value = b;
      opt.textContent = b;
      brandSel.appendChild(opt);
    });
    brandSel.value = brands.includes(prevBrand) ? prevBrand : 'ALL';
    brandFilter = brandSel.value;
  }

  // Populate SKU dropdown (cascaded by Division + Brand)
  const skuSel = $('kpiSkuFilter');
  let skuFilter = 'ALL';
  if (skuSel) {
    const prevSku = skuSel.value || 'ALL';
    const skuSet = new Set();
    for (const r of cmRows) {
      if (divFilter !== 'ALL' && (r.division || '').toUpperCase() !== divFilter) continue;
      if (brandFilter !== 'ALL' && r.brand !== brandFilter) continue;
      if (r.sku) skuSet.add(r.sku);
    }
    const skus = Array.from(skuSet).sort();
    skuSel.innerHTML = '<option value="ALL">All SKUs</option>';
    skus.forEach((s) => {
      const opt = document.createElement('option');
      opt.value = s;
      opt.textContent = s;
      skuSel.appendChild(opt);
    });
    skuSel.value = skus.includes(prevSku) ? prevSku : 'ALL';
    skuFilter = skuSel.value;
  }

  const tsoFilter = $('kpiTsoFilter')?.value || 'ALL TSO';
  const allowed = tsoFilter === 'ALL TSO' ? null : new Set(state.tsoMapping[tsoFilter] || []);
  const q = ($('kpiSearchInput')?.value || '').trim().toLowerCase();

  const dsrStats = {};
  const ensure = (dsr) => {
    if (!dsrStats[dsr]) {
      dsrStats[dsr] = {
        dsr,
        coveredSet: new Set(),
        productiveSet: new Set(),
        billSet: new Set(),
        skuLineSet: new Set(),
        rawLines: 0,
        netSale: 0,
        cmBillSet: new Set(),
        cmSkuLineSet: new Set(),
        cmRawLines: 0,
        lmBillSet: new Set(),
        lmSkuLineSet: new Set(),
        lmRawLines: 0
      };
    }
    return dsrStats[dsr];
  };

  const isAllowedKpiDsr = (mapped, raw) => {
    if (!allowed) return true;
    if (allowed.has(mapped) || allowed.has(raw)) return true;
    if (mapped === 'OB10-ZIA-UL-HAQ-MERGE-T/W-(A)' && (allowed.has('OB10-ZIA-UL-HAQ-BISC-(A)') || allowed.has('OB10-RAFI ALI AHMED-CONF-(A)'))) return true;
    return false;
  };

  // Covered Outlets from Shop Data (Outlet List)
  for (const r of outletRows) {
    const cleanCode = standardizePop(r.popCode || r.popLongCode || '');
    if (!cleanCode || !r.dsr) continue;
    const mapped = mapKpiDsrName(r.dsr) || r.dsr;
    if (!isAllowedKpiDsr(mapped, r.dsr)) continue;
    ensure(mapped).coveredSet.add(cleanCode);
  }

  // Active Period Metrics (CM or LM)
  let matchedRowsCount = 0;
  for (const r of cmRows) {
    if (!r.dsr || !r.pop) continue;
    if ((r.qtyCtn || 0) <= 0) continue;
    if (divFilter !== 'ALL' && (r.division || '').toUpperCase() !== divFilter) continue;
    if (brandFilter !== 'ALL' && r.brand !== brandFilter) continue;
    if (skuFilter !== 'ALL' && r.sku !== skuFilter) continue;

    const mapped = mapKpiDsrName(r.dsr) || r.dsr;
    if (!isAllowedKpiDsr(mapped, r.dsr)) continue;

    matchedRowsCount += 1;
    const cleanCode = standardizePop(r.pop);
    const dt = (r.fullDate || '').slice(0, 10);
    const d = ensure(mapped);
    d.productiveSet.add(cleanCode);
    const invKey = String(r.invoiceNo || '').trim();
    const billKey = invKey ? `INV|${invKey}` : `${cleanCode}|${dt}`;
    d.billSet.add(billKey);
    if (r.sku) d.skuLineSet.add(`${billKey}|${r.sku}`);
    d.rawLines += 1;
    d.netSale += r.netSale || 0;
  }

  // CM SKU/Bill always tracked from cmPeriodRows
  for (const r of cmPeriodRows) {
    if (!r.dsr || !r.pop || (r.qtyCtn || 0) <= 0) continue;
    if (divFilter !== 'ALL' && (r.division || '').toUpperCase() !== divFilter) continue;
    if (brandFilter !== 'ALL' && r.brand !== brandFilter) continue;
    if (skuFilter !== 'ALL' && r.sku !== skuFilter) continue;
    const mapped = mapKpiDsrName(r.dsr) || r.dsr;
    if (!isAllowedKpiDsr(mapped, r.dsr)) continue;
    const cleanCode = standardizePop(r.pop);
    const dt = (r.fullDate || '').slice(0, 10);
    const invKey = String(r.invoiceNo || '').trim();
    const billKey = invKey ? `INV|${invKey}` : `${cleanCode}|${dt}`;
    const d = ensure(mapped);
    d.cmBillSet.add(billKey);
    if (r.sku) d.cmSkuLineSet.add(`${billKey}|${r.sku}`);
    d.cmRawLines += 1;
  }

  // LM SKU/Bill always tracked from lmPeriodRows
  for (const r of lmPeriodRows) {
    if (!r.dsr || !r.pop || (r.qtyCtn || 0) <= 0) continue;
    if (divFilter !== 'ALL' && (r.division || '').toUpperCase() !== divFilter) continue;
    if (brandFilter !== 'ALL' && r.brand !== brandFilter) continue;
    if (skuFilter !== 'ALL' && r.sku !== skuFilter) continue;
    const mapped = mapKpiDsrName(r.dsr) || r.dsr;
    if (!isAllowedKpiDsr(mapped, r.dsr)) continue;
    const cleanCode = standardizePop(r.pop);
    const dt = (r.fullDate || '').slice(0, 10);
    const invKey = String(r.invoiceNo || '').trim();
    const billKey = invKey ? `INV|${invKey}` : `${cleanCode}|${dt}`;
    const d = ensure(mapped);
    d.lmBillSet.add(billKey);
    if (r.sku) d.lmSkuLineSet.add(`${billKey}|${r.sku}`);
    d.lmRawLines += 1;
  }

  const filteredStats = Object.values(dsrStats)
    .filter((d) => !q || d.dsr.toLowerCase().includes(q));

  // Distinct totals across all filtered DSRs
  const allCoveredSet = new Set();
  const allProductiveSet = new Set();
  const allBillSet = new Set();
  const allSkuLineSet = new Set();
  const allCmBillSet = new Set();
  const allCmSkuLineSet = new Set();
  const allLmBillSet = new Set();
  const allLmSkuLineSet = new Set();
  let totRawLines = 0;
  let totCmRawLines = 0;
  let totLmRawLines = 0;
  let totNetSale = 0;

  let rows = filteredStats
    .map((d) => {
      d.coveredSet.forEach((p) => allCoveredSet.add(p));
      d.productiveSet.forEach((p) => allProductiveSet.add(p));
      d.billSet.forEach((b) => allBillSet.add(b));
      d.skuLineSet.forEach((s) => allSkuLineSet.add(s));
      d.cmBillSet.forEach((b) => allCmBillSet.add(b));
      d.cmSkuLineSet.forEach((s) => allCmSkuLineSet.add(s));
      d.lmBillSet.forEach((b) => allLmBillSet.add(b));
      d.lmSkuLineSet.forEach((s) => allLmSkuLineSet.add(s));
      totRawLines += d.rawLines;
      totCmRawLines += d.cmRawLines;
      totLmRawLines += d.lmRawLines;
      totNetSale += d.netSale;

      const covered = d.coveredSet.size;
      const productive = d.productiveSet.size;
      const productivity = covered > 0 ? productive / covered : 0;
      const zero = covered - productive;
      const bills = d.billSet.size;
      const cmBills = d.cmBillSet.size;
      const cmSkuLines = d.cmSkuLineSet.size > 0 ? d.cmSkuLineSet.size : d.cmRawLines;
      const cmSkuPerBill = cmBills > 0 ? cmSkuLines / cmBills : 0;
      const lmBills = d.lmBillSet.size;
      const lmSkuLines = d.lmSkuLineSet.size > 0 ? d.lmSkuLineSet.size : d.lmRawLines;
      const lmSkuPerBill = lmBills > 0 ? lmSkuLines / lmBills : 0;
      const dropSize = bills > 0 ? d.netSale / bills : 0;
      const throughput = productive > 0 ? d.netSale / productive : 0;
      return {
        dsr: d.dsr,
        covered,
        productive,
        productivity,
        zero,
        cmSkuPerBill,
        lmSkuPerBill,
        dropSize,
        throughput
      };
    })
    .sort((a, b) => b.throughput - a.throughput || b.productive - a.productive || a.dsr.localeCompare(b.dsr));

  const totCovered = allCoveredSet.size;
  const totProductive = allProductiveSet.size;
  const totZero = totCovered - totProductive;
  const totProductivity = totCovered > 0 ? totProductive / totCovered : 0;
  const totBills = allBillSet.size;
  const totCmBills = allCmBillSet.size;
  const totCmSkuLines = allCmSkuLineSet.size > 0 ? allCmSkuLineSet.size : totCmRawLines;
  const totCmSkuPerBill = totCmBills > 0 ? totCmSkuLines / totCmBills : 0;
  const totLmBills = allLmBillSet.size;
  const totLmSkuLines = allLmSkuLineSet.size > 0 ? allLmSkuLineSet.size : totLmRawLines;
  const totLmSkuPerBill = totLmBills > 0 ? totLmSkuLines / totLmBills : 0;
  const totDropSize = totBills > 0 ? totNetSale / totBills : 0;
  const totThroughput = totProductive > 0 ? totNetSale / totProductive : 0;

  if ($('kpiRepCovered')) $('kpiRepCovered').textContent = fmtInt(totCovered);
  if ($('kpiRepProductive')) $('kpiRepProductive').textContent = fmtInt(totProductive);
  if ($('kpiRepProductivity')) $('kpiRepProductivity').textContent = `Productivity: ${fmtPct(totProductivity, 1)}`;
  if ($('kpiRepZero')) $('kpiRepZero').textContent = fmtInt(totZero);
  if ($('kpiRepMeta')) $('kpiRepMeta').textContent = `${activePeriodLabel}: ${matchedRowsCount.toLocaleString()} rows`;
  if ($('kpiRepDropSize')) $('kpiRepDropSize').textContent = fmt(totDropSize, 2);
  if ($('kpiRepThroughput')) $('kpiRepThroughput').textContent = `Throughput: ${fmt(totThroughput, 2)} | SKU/Bill ${kpiCmMoLabel}: ${totCmSkuPerBill.toFixed(2)} | ${kpiLmMoLabel}: ${totLmSkuPerBill.toFixed(2)}`;

  const tbody = $('kpiReportBody');
  const tfoot = $('kpiReportFoot');
  if (rows.length === 0) {
    tbody.innerHTML = `<tr><td colspan="9" class="left">${isLm ? 'LM Sales Dump upload nahi hai — Portals & Login se LM Sales Dump upload karein.' : 'Outlet List aur CM Sales Dump upload karein KPI\'s Report dekhne ke liye.'}</td></tr>`;
    tfoot.innerHTML = '';
    return;
  }

  const cmVsLmBadge = (cmV, lmV) => {
    const cmN = Number(cmV.toFixed(2));
    const lmN = Number(lmV.toFixed(2));
    const style = cmN < lmN
      ? 'background:#fee2e2;color:#b91c1c;'
      : (cmN > lmN ? 'background:#dcfce7;color:#15803d;' : 'background:#fef3c7;color:#b45309;');
    return `<span class="pct-badge" style="${style}">${cmV.toFixed(2)}</span>`;
  };

  tbody.innerHTML = rows.map((r) => `
    <tr>
      <td class="left brand-cell">${r.dsr}</td>
      <td>${fmtInt(r.covered)}</td>
      <td>${fmtInt(r.productive)}</td>
      <td><span class="pct-badge ${pctClass(r.productivity)}">${fmtPct(r.productivity, 1)}</span></td>
      <td class="${r.zero > 0 ? 'cell-red-text' : 'cell-green-text'}">${fmtInt(r.zero)}</td>
      <td>${cmVsLmBadge(r.cmSkuPerBill, r.lmSkuPerBill)}</td>
      <td>${r.lmSkuPerBill.toFixed(2)}</td>
      <td>${fmt(r.dropSize, 2)}</td>
      <td><strong>${fmt(r.throughput, 2)}</strong></td>
    </tr>
  `).join('');

  tfoot.innerHTML = `
    <tr>
      <td class="left">Total</td>
      <td>${fmtInt(totCovered)}</td>
      <td>${fmtInt(totProductive)}</td>
      <td>${fmtPct(totProductivity, 1)}</td>
      <td>${fmtInt(totZero)}</td>
      <td>${cmVsLmBadge(totCmSkuPerBill, totLmSkuPerBill)}</td>
      <td>${totLmSkuPerBill.toFixed(2)}</td>
      <td>${fmt(totDropSize, 2)}</td>
      <td>${fmt(totThroughput, 2)}</td>
    </tr>
  `;
}

function formatTodayPlanDate() {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const now = new Date();
  return `${now.getDate()} ${months[now.getMonth()]} ${String(now.getFullYear()).slice(-2)}`;
}

function buildTodayPlanMessage(stats, tsoFilter) {
  const distName = ($('todayPlanDistInput')?.value || 'Rehman Enterprises BR2 - Karachi').trim();
  const dateVal = ($('todayPlanDateInput')?.value || formatTodayPlanDate()).trim();
  const headerLines = [`Date: ${dateVal}`, `Dist Name: ${distName}`];
  if (tsoFilter && tsoFilter !== 'ALL TSO') {
    headerLines.push(formatTseTsmLabel(tsoFilter));
  }
  return [
    ...headerLines,
    '',
    `Retail DSRs: ${stats.retailDsrCount}`,
    `Retail Booking: ${Math.round(stats.retailBooking)} ctn`,
    '',
    `WS DSRs: ${stats.wsDsrCount}`,
    `WS Booking: ${Math.round(stats.wsBooking)} ctn`,
    '',
    `Segregation DSRs: ${stats.segDsrCount}`,
    `Segregation Booking: ${Math.round(stats.segBooking)} ctn`,
    '',
    `Total Dist Booking: ${Math.round(stats.totalBooking)} ctn`
  ].join('\n');
}

function buildCategoryAskingMessage(catStats, tsoFilter) {
  const distName = ($('todayPlanDistInput')?.value || 'Rehman Enterprises BR2 - Karachi').trim();
  const dateVal = ($('todayPlanDateInput')?.value || formatTodayPlanDate()).trim();
  const b = catStats.BISCUITS;
  const c = catStats.CONFECTIONERY;
  const k = catStats.BAKERY;
  const totAsk = Math.round(b.asking) + Math.round(c.asking) + Math.round(k.asking);
  const totBok = Math.round(b.booking) + Math.round(c.booking) + Math.round(k.booking);
  const lines = [`Date: ${dateVal}`, `Dist Name: ${distName}`];
  if (tsoFilter && tsoFilter !== 'ALL TSO') {
    lines.push(formatTseTsmLabel(tsoFilter));
  }
  lines.push(
    'Booking',
    '',
    'Bisc category',
    `Today asking: ${Math.round(b.asking)}`,
    `Today booking: ${Math.round(b.booking)}`,
    '',
    'Confi category',
    `Today asking: ${Math.round(c.asking)}`,
    `Today booking: ${Math.round(c.booking)}`,
    '',
    "Bakery category's",
    `Today asking: ${Math.round(k.asking)}`,
    `Today booking: ${Math.round(k.booking)}`,
    '',
    `Today asking: ${totAsk}`,
    `Today booking: ${totBok}`
  );
  return lines.join('\n');
}

function buildSamplingSmsMessage(samplingStats, tsoFilter) {
  const lines = [];
  if (tsoFilter && tsoFilter !== 'ALL TSO') {
    lines.push(formatTseTsmLabel(tsoFilter));
  } else {
    lines.push('TSM: Danish Raees (All Area)');
  }
  lines.push(`Sampling brand name: ${samplingStats.brand}`);
  if (samplingStats.sku && samplingStats.sku !== 'ALL SKUS') {
    lines.push(`Sampling SKU: ${samplingStats.sku}`);
  }
  lines.push(
    `No. Of DSRs who did sampling : ${String(samplingStats.dsrCount).padStart(2, '0')}`,
    `Total Ctns booked : ${fmt(samplingStats.ctn, 2)}`,
    `Total number of bills : ${fmtInt(samplingStats.bills)}`
  );
  return lines.join('\n');
}

function buildTsePlanSmsMessage(tseRows, totals) {
  const distName = ($('todayPlanDistInput')?.value || 'Rehman Enterprises BR2 - Karachi').trim();
  const dateVal = ($('todayPlanDateInput')?.value || formatTodayPlanDate()).trim();
  const workingDays = Math.max(1, Number(state.settings.workingDays) || 27);
  const dayPassed = Math.max(0, Number(state.settings.dayPassed) || 0);
  const timeGone = workingDays > 0 ? dayPassed / workingDays : 0;
  const lines = [
    `Date: ${dateVal}`,
    `Dist Name: ${distName}`,
    'TSM: Danish Raees',
    `Time Gone: ${fmtPct(timeGone, 1)}`,
    ''
  ];
  for (const r of tseRows) {
    lines.push(
      `${r.label} (DSRs: ${r.dsrCount})`,
      `TGT: ${fmtInt(r.tgt)} | ACH: ${fmtInt(r.ach)} (${fmtPct(r.achPct, 0)})`,
      `RPD: ${fmtInt(r.rpd)} | Today Booking: ${fmtInt(r.booking)}`,
      `Retail Booking: ${fmtInt(r.retailBok)} | W/S Booking: ${fmtInt(r.wsBok)}`,
      ''
    );
  }
  if (tseRows.length > 1) {
    lines.push(
      `TOTAL DIST (DSRs: ${totals.dsrCount})`,
      `TGT: ${fmtInt(totals.tgt)} | ACH: ${fmtInt(totals.ach)} (${fmtPct(totals.achPct, 0)})`,
      `RPD: ${fmtInt(totals.rpd)} | Today Booking: ${fmtInt(totals.booking)}`,
      `Retail Booking: ${fmtInt(totals.retailBok)} | W/S Booking: ${fmtInt(totals.wsBok)}`
    );
  }
  return lines.join('\n').trim();
}

function buildTseOnlyPlanSmsMessage(tseRows, totals) {
  const distName = ($('todayPlanDistInput')?.value || 'Rehman Enterprises BR2 - Karachi').trim();
  const dateVal = ($('todayPlanDateInput')?.value || formatTodayPlanDate()).trim();
  const workingDays = Math.max(1, Number(state.settings.workingDays) || 27);
  const dayPassed = Math.max(0, Number(state.settings.dayPassed) || 0);
  const timeGone = workingDays > 0 ? dayPassed / workingDays : 0;
  const lines = [
    `Date: ${dateVal}`,
    `Dist Name: ${distName}`,
    'TSM: Danish Raees',
    `Time Gone: ${fmtPct(timeGone, 1)}`,
    ''
  ];
  for (const r of tseRows) {
    lines.push(
      `${r.label} (DSRs: ${r.dsrCount})`,
      `TGT: ${fmtInt(r.tgt)} | ACH: ${fmtInt(r.ach)} (${fmtPct(r.achPct, 0)})`,
      `RPD: ${fmtInt(r.rpd)} | Today Plan: ${fmtInt(r.todayPlan)}`,
      `Retail Plan: ${fmtInt(r.retailPlan)} | W/S Plan: ${fmtInt(r.wsPlan)}`,
      ''
    );
  }
  if (tseRows.length > 1) {
    lines.push(
      `TOTAL DIST (DSRs: ${totals.dsrCount})`,
      `TGT: ${fmtInt(totals.tgt)} | ACH: ${fmtInt(totals.ach)} (${fmtPct(totals.achPct, 0)})`,
      `RPD: ${fmtInt(totals.rpd)} | Today Plan: ${fmtInt(totals.todayPlan)}`,
      `Retail Plan: ${fmtInt(totals.retailPlan)} | W/S Plan: ${fmtInt(totals.wsPlan)}`
    );
  }
  return lines.join('\n').trim();
}

function renderTodayPlan() {
  if (!state.bookingData || !$('todayPlanBody')) return;

  const distInp = $('todayPlanDistInput');
  if (distInp && !distInp.dataset.initDone) {
    const savedDist = localStorage.getItem('mayfair_today_plan_dist');
    if (savedDist) distInp.value = savedDist;
    distInp.dataset.initDone = '1';
  }

  const dateInp = $('todayPlanDateInput');
  if (dateInp && !dateInp.dataset.userEdited) {
    dateInp.value = formatTodayPlanDate();
  }

  const tsoFilter = $('todayPlanTsoFilter')?.value || 'ALL TSO';
  const allowed = tsoFilter === 'ALL TSO' ? null : new Set(state.tsoMapping[tsoFilter] || []);

  const workingDays = Math.max(1, Number(state.settings.workingDays) || 27);
  const dayPassed = Math.max(0, Number(state.settings.dayPassed) || 0);
  const remainingDays = Math.max(1, workingDays - dayPassed);

  const brandDivMap = buildBrandDivisionMap();
  const targetRows = state.bookingData.targetRows || [];
  const bookingRows = state.bookingData.bookingRows || [];

  // 1. Category Asking (from Brand Tracker TODAY TGT) vs Today Booking
  const catTotals = {
    BISCUITS: { tgt: 0, ach: 0, booking: 0, asking: 0 },
    CONFECTIONERY: { tgt: 0, ach: 0, booking: 0, asking: 0 },
    BAKERY: { tgt: 0, ach: 0, booking: 0, asking: 0 }
  };

  for (const r of targetRows) {
    if (!r.dsr || !r.brand) continue;
    const div = brandDivMap[(r.brand || '').toUpperCase()] || 'CONFECTIONERY';
    const mapped = mapHistoricalDsrName(r.dsr, div) || r.dsr;
    if (allowed && !allowed.has(mapped) && !allowed.has(r.dsr)) continue;
    if (catTotals[div]) {
      catTotals[div].tgt += r.mtdTarget || 0;
      catTotals[div].ach += r.mtdSales || 0;
    }
  }
  for (const r of bookingRows) {
    if (!r.dsr || !r.brand) continue;
    const div = brandDivMap[(r.brand || '').toUpperCase()] || 'CONFECTIONERY';
    const mapped = mapHistoricalDsrName(r.dsr, div) || r.dsr;
    if (allowed && !allowed.has(mapped) && !allowed.has(r.dsr)) continue;
    if (catTotals[div]) catTotals[div].booking += r.ctn || 0;
  }
  for (const div of ['BISCUITS', 'CONFECTIONERY', 'BAKERY']) {
    const c = catTotals[div];
    // Exact Brand Tracker TODAY TGT formula: (Total TGT - MTD ACH) / Remaining Days
    c.asking = Math.max(0, (c.tgt - c.ach) / remainingDays);
  }

  // 2. Sampling Brand dropdown (supports ⭐ Custom Brands) + SMS 3 (from Today Booking)
  const customBrandsList = (typeof loadCustomSamplingBrands === 'function') ? loadCustomSamplingBrands() : [];
  const brandSel = $('todayPlanSamplingBrand');
  let samplingBrand = 'BUTTER SCOTCH';
  let activeCustomBrand = null;
  if (brandSel) {
    const prevBrandVal = brandSel.value || 'BUTTER SCOTCH';
    const brandSet = new Set();
    for (const r of bookingRows) {
      if (r.brand) brandSet.add(r.brand);
    }
    const brands = Array.from(brandSet).sort();
    brandSel.innerHTML = '';
    if (customBrandsList.length > 0) {
      const ogC = document.createElement('optgroup');
      ogC.label = '⭐ Custom Brands';
      customBrandsList.forEach((cb) => {
        const opt = document.createElement('option');
        opt.value = 'CUSTOM::' + cb.id;
        opt.textContent = '⭐ ' + cb.name + ' (' + (Array.isArray(cb.skus) ? cb.skus.length : 0) + ' SKUs)';
        ogC.appendChild(opt);
      });
      brandSel.appendChild(ogC);
    }
    const ogB = document.createElement('optgroup');
    ogB.label = 'Brands';
    if (brands.length === 0) {
      const opt = document.createElement('option');
      opt.value = 'BUTTER SCOTCH';
      opt.textContent = 'BUTTER SCOTCH';
      ogB.appendChild(opt);
    } else {
      brands.forEach((b) => {
        const opt = document.createElement('option');
        opt.value = b;
        opt.textContent = b;
        ogB.appendChild(opt);
      });
    }
    brandSel.appendChild(ogB);

    const hasPrevCustom = prevBrandVal.startsWith('CUSTOM::') && customBrandsList.some((c) => 'CUSTOM::' + c.id === prevBrandVal);
    if (hasPrevCustom) brandSel.value = prevBrandVal;
    else if (brands.includes(prevBrandVal)) brandSel.value = prevBrandVal;
    else if (brands.includes('BUTTER SCOTCH')) brandSel.value = 'BUTTER SCOTCH';
    else if (brands.length > 0) brandSel.value = brands[0];
    else if (customBrandsList.length > 0) brandSel.value = 'CUSTOM::' + customBrandsList[0].id;

    if (brandSel.value.startsWith('CUSTOM::')) {
      activeCustomBrand = customBrandsList.find((c) => 'CUSTOM::' + c.id === brandSel.value) || null;
      samplingBrand = activeCustomBrand ? activeCustomBrand.name : 'CUSTOM BRAND';
    } else {
      samplingBrand = brandSel.value;
    }
  }

  const customSkuSet = activeCustomBrand
    ? new Set((activeCustomBrand.skus || []).map((s) => String(s || '').trim().toUpperCase()).filter(Boolean))
    : null;

  const skuSel = $('todayPlanSamplingSku');
  let samplingSku = 'ALL SKUS';
  if (skuSel) {
    const prevSku = skuSel.value || 'ALL SKUS';
    const skuSet = new Set();
    if (activeCustomBrand) {
      (activeCustomBrand.skus || []).forEach((s) => { if (s) skuSet.add(s); });
    } else {
      for (const r of bookingRows) {
        if (!r.brand || !r.sku) continue;
        if (r.brand.toUpperCase() === samplingBrand.toUpperCase()) {
          skuSet.add(r.sku);
        }
      }
    }
    const skus = Array.from(skuSet).sort();
    skuSel.innerHTML = activeCustomBrand
      ? `<option value="ALL SKUS">ALL CUSTOM SKUS (${skus.length})</option>`
      : '<option value="ALL SKUS">ALL SKUS (Brand Total)</option>';
    skus.forEach((s) => {
      const opt = document.createElement('option');
      opt.value = s;
      opt.textContent = s;
      skuSel.appendChild(opt);
    });
    skuSel.value = skus.includes(prevSku) ? prevSku : 'ALL SKUS';
    samplingSku = skuSel.value;
  }

  const samplingDsrSet = new Set();
  let samplingCtn = 0;
  let samplingBills = 0;
  for (const r of bookingRows) {
    if (!r.dsr) continue;
    const skuUpper = String(r.sku || '').trim().toUpperCase();
    if (activeCustomBrand) {
      if (!skuUpper || !customSkuSet.has(skuUpper)) continue;
      if (samplingSku !== 'ALL SKUS' && skuUpper !== String(samplingSku).trim().toUpperCase()) continue;
    } else {
      if (!r.brand) continue;
      if (r.brand.toUpperCase() !== samplingBrand.toUpperCase()) continue;
      if (samplingSku !== 'ALL SKUS' && skuUpper !== String(samplingSku).trim().toUpperCase()) continue;
    }
    const div = brandDivMap[(r.brand || '').toUpperCase()] || '';
    const mapped = mapHistoricalDsrName(r.dsr, div) || r.dsr;
    if (allowed && !allowed.has(mapped) && !allowed.has(r.dsr)) continue;
    if ((r.ctn || 0) > 0 || (r.bill || 0) > 0) {
      samplingDsrSet.add(mapped);
    }
    samplingCtn += r.ctn || 0;
    samplingBills += r.bill || 0;
  }

  // 3. DSR Classification (Retail=10, WS=2, Segregation=2) & TSE/TSM Today Plan (from Brand Tracker)
  const classifyDsr = (dsrName, channel = '') => {
    const u = String(dsrName || '').toUpperCase();
    const ch = String(channel || '').toUpperCase();
    if (u.includes('-WS-') || ch.includes('WHOLESALE') || ch === 'WS') return 'WS';
    if (u.includes('-BISC-') || u.includes('-CONF-') || u.includes('ZIA-UL-HAQ') || u.includes('RAFI ALI')) return 'SEGREGATION';
    return 'RETAIL';
  };

  const dsrMap = {};
  const tsoKeys = tsoFilter === 'ALL TSO' ? Object.keys(state.tsoMapping || {}) : [tsoFilter];
  for (const tk of tsoKeys) {
    for (const d of state.tsoMapping[tk] || []) {
      if (HISTORICAL_ALIAS_SET.has(d.toUpperCase())) continue;
      if (!dsrMap[d]) {
        dsrMap[d] = { dsr: d, category: classifyDsr(d), ctn: 0, bills: 0 };
      }
    }
  }

  for (const r of bookingRows) {
    if (!r.dsr) continue;
    const div = brandDivMap[(r.brand || '').toUpperCase()] || '';
    const mapped = mapHistoricalDsrName(r.dsr, div) || r.dsr;
    if (allowed && !allowed.has(mapped) && !allowed.has(r.dsr)) continue;
    if (!dsrMap[mapped]) {
      dsrMap[mapped] = { dsr: mapped, category: classifyDsr(mapped, r.channel), ctn: 0, bills: 0 };
    }
    dsrMap[mapped].ctn += r.ctn || 0;
    dsrMap[mapped].bills += r.bill || 0;
  }

  const allRows = Object.values(dsrMap);
  const mergeRows = allRows.filter((r) => r.category === 'RETAIL');
  const segRows = allRows.filter((r) => r.category === 'SEGREGATION');
  const wsRows = allRows.filter((r) => r.category === 'WS');

  const mergeBooking = mergeRows.reduce((s, r) => s + r.ctn, 0);
  const segBooking = segRows.reduce((s, r) => s + r.ctn, 0);
  const retailBooking = mergeBooking + segBooking;
  const wsBooking = wsRows.reduce((s, r) => s + r.ctn, 0);
  const totalBooking = retailBooking + wsBooking;
  const totalBills = allRows.reduce((s, r) => s + r.bills, 0);

  const retailDsrCount = mergeRows.length + segRows.length;
  const wsDsrCount = wsRows.length;
  const segDsrCount = segRows.length;

  if ($('tpRetailDsrCount')) $('tpRetailDsrCount').textContent = retailDsrCount;
  if ($('tpRetailBooking')) $('tpRetailBooking').textContent = `${fmt(retailBooking, 2)} CTN`;
  if ($('tpRetailSub')) $('tpRetailSub').textContent = `Merge (${mergeRows.length}): ${fmt(mergeBooking, 1)} | Seg (${segDsrCount}): ${fmt(segBooking, 1)} CTN`;

  if ($('tpWsDsrCount')) $('tpWsDsrCount').textContent = wsDsrCount;
  if ($('tpWsBooking')) $('tpWsBooking').textContent = `${fmt(wsBooking, 2)} CTN`;
  if ($('tpWsSub')) $('tpWsSub').textContent = `${wsDsrCount} Wholesale DSRs`;

  if ($('tpSegDsrCount')) $('tpSegDsrCount').textContent = segDsrCount;
  if ($('tpSegBooking')) $('tpSegBooking').textContent = `${fmt(segBooking, 2)} CTN`;

  if ($('tpTotalBooking')) $('tpTotalBooking').textContent = `${fmt(totalBooking, 2)} CTN`;
  if ($('tpTotalSub')) $('tpTotalSub').textContent = `Bills: ${fmtInt(totalBills)} | Retail + WS`;
  if ($('tpTableMeta')) $('tpTableMeta').textContent = `${allRows.length} DSRs | ${bookingRows.length.toLocaleString()} SKU lines`;

  // 4. TSE / TSM Wise Today Plan Table & SMS 4 (RPD pulled directly from DSR Leaderboard)
  if ((!state.leaderboardRpdMap || state.leaderboardRpdMap.size === 0) && typeof renderDsrLeaderboard === 'function') {
    try { renderDsrLeaderboard(); } catch (_) {}
  }
  const getLbRpdForDsr = (dsr) => {
    const map = state.leaderboardRpdMap;
    if (!map || !map.size || !dsr) return null;
    const cKey = (typeof cleanZeroDsrName === 'function') ? cleanZeroDsrName(dsr) : '';
    if (cKey && map.has(cKey)) return Number(map.get(cKey));
    const nKey = String(dsr || '').replace(/\./g, ' ').replace(/\s+/g, ' ').trim().toUpperCase();
    if (nKey && map.has(nKey)) return Number(map.get(nKey));
    return null;
  };
  const dsrToTso = getDsrToTsoMap();
  const tsePlanMap = {};
  for (const tk of tsoKeys) {
    const activeList = (state.tsoMapping[tk] || []).filter((d) => !HISTORICAL_ALIAS_SET.has(d.toUpperCase()));
    let lbRpdSum = 0;
    let lbRpdHits = 0;
    for (const d of activeList) {
      const val = getLbRpdForDsr(d);
      if (val !== null && Number.isFinite(val)) {
        lbRpdSum += val;
        lbRpdHits++;
      }
    }
    tsePlanMap[tk] = {
      key: tk,
      label: formatTseTsmLabel(tk),
      dsrCount: activeList.length,
      lbRpdSum,
      lbRpdHits,
      tgt: 0,
      ach: 0,
      booking: 0,
      retailTgt: 0,
      retailAch: 0,
      retailBok: 0,
      wsTgt: 0,
      wsAch: 0,
      wsBok: 0
    };
  }

  for (const r of targetRows) {
    if (!r.dsr) continue;
    const div = brandDivMap[(r.brand || '').toUpperCase()] || '';
    const mapped = mapHistoricalDsrName(r.dsr, div) || r.dsr;
    const tk = dsrToTso[mapped] || dsrToTso[r.dsr];
    if (!tk || !tsePlanMap[tk]) continue;
    const grp = tsePlanMap[tk];
    grp.tgt += r.mtdTarget || 0;
    grp.ach += r.mtdSales || 0;
    if (classifyDsr(mapped) === 'WS') {
      grp.wsTgt += r.mtdTarget || 0;
      grp.wsAch += r.mtdSales || 0;
    } else {
      grp.retailTgt += r.mtdTarget || 0;
      grp.retailAch += r.mtdSales || 0;
    }
  }

  for (const r of bookingRows) {
    if (!r.dsr) continue;
    const div = brandDivMap[(r.brand || '').toUpperCase()] || '';
    const mapped = mapHistoricalDsrName(r.dsr, div) || r.dsr;
    const tk = dsrToTso[mapped] || dsrToTso[r.dsr];
    if (!tk || !tsePlanMap[tk]) continue;
    const grp = tsePlanMap[tk];
    grp.booking += r.ctn || 0;
    if (classifyDsr(mapped, r.channel) === 'WS') {
      grp.wsBok += r.ctn || 0;
    } else {
      grp.retailBok += r.ctn || 0;
    }
  }

  const tsePlanRows = Object.values(tsePlanMap).map((g) => {
    const achPct = g.tgt > 0 ? g.ach / g.tgt : 0;
    const retailRpd = Math.max(0, (g.retailTgt - g.retailAch) / remainingDays);
    const wsRpd = Math.max(0, (g.wsTgt - g.wsAch) / remainingDays);
    const fallbackRpd = retailRpd + wsRpd;
    const rpd = g.lbRpdHits > 0 ? g.lbRpdSum : fallbackRpd;
    const retailPlan = retailRpd * 1.05;
    const wsPlan = wsRpd * 1.05;
    const todayPlan = rpd * 1.05;
    return { ...g, achPct, rpd, todayPlan, retailPlan, wsPlan };
  });

  const tsePlanTotals = tsePlanRows.reduce(
    (acc, r) => {
      acc.dsrCount += r.dsrCount;
      acc.tgt += r.tgt;
      acc.ach += r.ach;
      acc.booking += r.booking;
      acc.retailBok += r.retailBok;
      acc.wsBok += r.wsBok;
      acc.rpd += r.rpd;
      acc.todayPlan += r.todayPlan;
      acc.retailPlan += r.retailPlan;
      acc.wsPlan += r.wsPlan;
      return acc;
    },
    { dsrCount: 0, tgt: 0, ach: 0, booking: 0, retailBok: 0, wsBok: 0, rpd: 0, todayPlan: 0, retailPlan: 0, wsPlan: 0 }
  );
  tsePlanTotals.achPct = tsePlanTotals.tgt > 0 ? tsePlanTotals.ach / tsePlanTotals.tgt : 0;

  if ($('tpTsePlanBody')) {
    $('tpTsePlanBody').innerHTML = tsePlanRows.length === 0
      ? '<tr><td colspan="9" class="left">Brand Tracker Target data upload karein.</td></tr>'
      : tsePlanRows.map((r) => `
        <tr>
          <td class="left brand-cell">${r.label}</td>
          <td>${r.dsrCount}</td>
          <td>${fmtInt(r.tgt)}</td>
          <td>${fmtInt(r.ach)}</td>
          <td><span class="pct-badge ${pctClass(r.achPct)}">${fmtPct(r.achPct, 0)}</span></td>
          <td>${fmtInt(r.rpd)}</td>
          <td><strong>${fmtInt(r.todayPlan)}</strong></td>
          <td>${fmtInt(r.retailPlan)}</td>
          <td>${fmtInt(r.wsPlan)}</td>
        </tr>
      `).join('');
  }
  if ($('tpTsePlanFoot')) {
    $('tpTsePlanFoot').innerHTML = tsePlanRows.length <= 1 ? '' : `
      <tr class="grand-total-row">
        <td class="left">TOTAL DIST (TSM: DANISH RAEES)</td>
        <td>${tsePlanTotals.dsrCount}</td>
        <td>${fmtInt(tsePlanTotals.tgt)}</td>
        <td>${fmtInt(tsePlanTotals.ach)}</td>
        <td>${fmtPct(tsePlanTotals.achPct, 0)}</td>
        <td>${fmtInt(tsePlanTotals.rpd)}</td>
        <td>${fmtInt(tsePlanTotals.todayPlan)}</td>
        <td>${fmtInt(tsePlanTotals.retailPlan)}</td>
        <td>${fmtInt(tsePlanTotals.wsPlan)}</td>
      </tr>
    `;
  }

  const catBadge = (cat) => {
    if (cat === 'WS') return '<span class="pct-badge pct-amber">WS</span>';
    if (cat === 'SEGREGATION') return '<span class="pct-badge pct-green">SEGREGATION (RETAIL)</span>';
    return '<span class="pct-badge pct-neutral">RETAIL (MERGE)</span>';
  };

  const ordered = [...mergeRows, ...segRows, ...wsRows].sort((a, b) => {
    const order = { RETAIL: 1, SEGREGATION: 2, WS: 3 };
    return (order[a.category] - order[b.category]) || (b.ctn - a.ctn);
  });

  $('todayPlanBody').innerHTML = ordered.length === 0
    ? '<tr><td colspan="4" class="left">Today Booking (MF DSR Wise SKU) upload ya sync karein.</td></tr>'
    : ordered.map((r) => `
      <tr>
        <td class="left brand-cell">${r.dsr}</td>
        <td class="left">${catBadge(r.category)}</td>
        <td><strong>${fmt(r.ctn, 2)}</strong></td>
        <td>${fmtInt(r.bills)}</td>
      </tr>
    `).join('');

  $('todayPlanFoot').innerHTML = ordered.length === 0 ? '' : `
    <tr class="grand-total-row">
      <td class="left">TOTAL DIST BOOKING (${ordered.length} DSRs)</td>
      <td class="left">Retail: ${retailDsrCount} | WS: ${wsDsrCount} | Seg: ${segDsrCount}</td>
      <td>${fmt(totalBooking, 2)}</td>
      <td>${fmtInt(totalBills)}</td>
    </tr>
  `;

  if ($('todayPlanCatMsgPreview')) {
    $('todayPlanCatMsgPreview').value = buildCategoryAskingMessage(catTotals, tsoFilter);
  }
  if ($('todayPlanMsgPreview')) {
    $('todayPlanMsgPreview').value = buildTodayPlanMessage({
      retailDsrCount,
      retailBooking,
      wsDsrCount,
      wsBooking,
      segDsrCount,
      segBooking,
      totalBooking
    }, tsoFilter);
  }
  if ($('todayPlanSamplingMsgPreview')) {
    $('todayPlanSamplingMsgPreview').value = buildSamplingSmsMessage({
      brand: samplingBrand,
      sku: samplingSku,
      dsrCount: samplingDsrSet.size,
      ctn: samplingCtn,
      bills: samplingBills
    }, tsoFilter);
  }
  if ($('todayPlanTsePlanMsgPreview')) {
    $('todayPlanTsePlanMsgPreview').value = buildTsePlanSmsMessage(tsePlanRows, tsePlanTotals);
  }
  if ($('todayPlanTseOnlyPlanMsgPreview')) {
    $('todayPlanTseOnlyPlanMsgPreview').value = buildTseOnlyPlanSmsMessage(tsePlanRows, tsePlanTotals);
  }
}

function renderMappingTab() {
  const container = $('mappingContainer');
  const allDsrs = getAllKnownDSRs();
  const dsrToTso = getDsrToTsoMap();
  const tsoNames = Object.keys(state.tsoMapping);
  const unmapped = allDsrs.filter((d) => !dsrToTso[d]);
  const groups = [...tsoNames.map((tso) => ({ title: tso, dsrs: state.tsoMapping[tso] || [] })), { title: 'Unmapped DSRs', dsrs: unmapped }];

  container.innerHTML = groups.map((g) => `
    <div class="tso-card">
      <div class="tso-card-header"><h3>${g.title} (${g.dsrs.length})</h3></div>
      <div class="dsr-chip-list">
        ${g.dsrs.length === 0 ? '<div class="subtitle">No DSRs assigned</div>' : g.dsrs.map((d) => `
          <div class="dsr-row-item">
            <span>${d}</span>
            <select data-dsr="${d.replace(/"/g, '&quot;')}">
              <option value="">-- Unmapped --</option>
              ${tsoNames.map((t) => `<option value="${t}" ${t === (dsrToTso[d] || '') ? 'selected' : ''}>${t}</option>`).join('')}
            </select>
          </div>
        `).join('')}
      </div>
    </div>
  `).join('');

  container.querySelectorAll('select').forEach((sel) => {
    sel.addEventListener('change', (e) => {
      const dsr = e.target.dataset.dsr;
      const newTso = e.target.value;
      for (const t of Object.keys(state.tsoMapping)) state.tsoMapping[t] = state.tsoMapping[t].filter((x) => x !== dsr);
      if (newTso && state.tsoMapping[newTso]) state.tsoMapping[newTso].push(dsr);
      renderMappingTab(); populateDropdowns(); renderBrandTracker(); renderDsrLeaderboard();
    });
  });
}

function renderPortalsTab() {
  if (!state.portals) return;
  const wfEl = $('watchFolderPathText');
  if (wfEl) {
    const wf = (state.portals.watchFolder || '').trim();
    wfEl.textContent = wf
      ? `Watching: ${wf} (Latest file auto-update ON)`
      : 'Koi folder select nahi hai — Destination Folder select karein (e.g. Downloads)';
  }
  const counts = state.bookingData?.counts || {};
  const lastSync = state.portals.lastReportSync || {};

  const cards = [
    { key: 'target', title: 'Target VS Achievement (DSS)', rows: counts.targetRows || 0, ts: lastSync.target },
    { key: 'booking', title: 'MF DSR Wise SKU wise (S&D Pro)', rows: counts.bookingRows || 0, ts: lastSync.booking },
    { key: 'productivity', title: 'DSR Wise Brand Wise Productivity (DSS)', rows: counts.prodRows || 0, ts: lastSync.productivity },
    { key: 'salesDump', title: 'Sales Dump (DSS)', rows: counts.salesDumpRows || 0, ts: lastSync.salesDump },
    { key: 'lmSalesDump', title: 'LM Sales Dump (DSS)', rows: counts.lmSalesDumpRows || 0, ts: lastSync.lmSalesDump },
    { key: 'orderExe', title: 'Order Booking Vs Exe (S&D Pro)', rows: counts.orderExeRows || 0, ts: lastSync.orderExe },
    { key: 'outlet', title: 'MF Outlet List Detail (Manual)', rows: counts.outletRows || 0, ts: lastSync.outlet },
    { key: 'stockData', title: 'MF SKU And Div Wise Stock Current Balance', rows: counts.stockDataRows || 0, ts: lastSync.stockData },
    { key: 'stockDispatch', title: 'TODAY_DISPATCH (Date File)', rows: counts.stockDispatchRows || 0, ts: lastSync.stockDispatch }
  ];

  $('reportStatusBar').innerHTML = cards.map((c) => {
    const lastText = c.ts ? new Date(c.ts).toLocaleString() : 'Not Synced';
    return `
      <div class="report-tab-card">
        <div class="report-card-header">
          <div class="slot-title">${c.title}</div>
          <button type="button" class="btn btn-secondary btn-xs report-upload-btn" data-report-key="${c.key}" title="Manual Upload Excel">Manual Upload</button>
        </div>
        <div class="slot-meta">${c.rows.toLocaleString()} rows &nbsp;|&nbsp; Last Fetch: ${lastText}</div>
      </div>
    `;
  }).join('');

  $('reportStatusBar').querySelectorAll('.report-upload-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const res = await window.api.importExcelManual({ forceTarget: btn.dataset.reportKey });
      if (res && !res.canceled) applyFetchedData(res);
    });
  });

  $('sndUrl').value = state.portals.snd?.url || '';
  $('sndDistributorId').value = state.portals.snd?.distributorId || '';
  $('sndUserId').value = state.portals.snd?.userId || '';
  $('sndPassword').value = state.portals.snd?.password || '';

  $('dssUrl').value = state.portals.dss?.url || '';
  $('dssUserId').value = state.portals.dss?.userId || '';
  $('dssPassword').value = state.portals.dss?.password || '';
}

function readPortalInputsIntoState() {
  state.portals.snd.url = $('sndUrl').value.trim();
  state.portals.snd.distributorId = $('sndDistributorId').value.trim();
  state.portals.snd.userId = $('sndUserId').value.trim();
  state.portals.snd.password = $('sndPassword').value;

  state.portals.dss.url = $('dssUrl').value.trim();
  state.portals.dss.userId = $('dssUserId').value.trim();
  state.portals.dss.password = $('dssPassword').value;
}

async function saveAndOpenPortal(portalKey) {
  readPortalInputsIntoState();
  const saved = await window.api.savePortalsConfig(state.portals);
  if (saved.ok && saved.portals) state.portals = saved.portals;
  await window.api.openPortalWindow({ portalKey });
}

function applyFetchedData(res) {
  if (!res || !res.ok) {
    const errMsg = res?.error || 'Report fetch failed';
    pushNotification('error', 'Report / Watch Error', errMsg);
    showToast(errMsg);
    return;
  }
  const rowCnt = Number(res.rowCount || 0);
  const rName = res.reportName || res.reportKey || 'Report';
  pushNotification('success', `${rName} Updated`, `${rowCnt.toLocaleString()} rows${res.originalName ? ' • ' + res.originalName : ''}`);
  state.bookingData = res.bookingData;
  if (res.reportKey === 'salesDump') {
    if (!$('dsrFromDate')?.value) state.dsrDateInitialized = false;
    if (typeof window.scheduleSalesDumpAutoArchive === 'function') window.scheduleSalesDumpAutoArchive(res.originalName || 'Manual/Auto Sync');
  }
  if (res.portals) state.portals = res.portals;
  if ($('fileBadge') && state.bookingData) $('fileBadge').textContent = state.bookingData.fileName;
  populateDropdowns();
  renderDashboard();
  renderBrandTracker();
  renderDsrLeaderboard();
  renderZeroPurchaseReport();
  renderKpiReport();
  renderTodayPlan();
  renderStockReport();
  renderSkuDetails();
  scheduleFirebasePush('Report Update');
  renderPortalsTab();
  const msg = `Data Updated: ${rName} (${rowCnt.toLocaleString()} rows) — ${new Date().toLocaleTimeString()}`;
  const banner = $('dataUpdateBanner');
  if (banner) {
    $('dataUpdateBannerText').textContent = '✅ ' + msg;
    banner.classList.remove('hidden');
    banner.style.display = 'flex';
    if (window.__updateBannerTimer) clearTimeout(window.__updateBannerTimer);
    window.__updateBannerTimer = setTimeout(() => {
      banner.classList.add('hidden');
      banner.style.display = 'none';
    }, 10000);
  }
  showToast(msg);
  promptNewBrandDivisions();
}

function initIpcListeners() {
  initNotificationBell();
  window.api.onPortalReportFetched((res) => {
    applyFetchedData(res);
  });
}


const PORTALS_PIN_STORAGE_KEY = 'mayfair_portals_pin_v1';
let portalsUnlocked = false;
let pendingUnlockTarget = "autosync";
function getPortalsPin() {
  const saved = localStorage.getItem(PORTALS_PIN_STORAGE_KEY);
  if (!saved || saved === '3269') {
    try { localStorage.setItem(PORTALS_PIN_STORAGE_KEY, '2211'); } catch {}
    return '2211';
  }
  return saved;
}

function initEvents() {
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.tab === 'autosync' && !portalsUnlocked) {
        pendingUnlockTarget = 'autosync';
        if ($('portalsPinError')) $('portalsPinError').style.display = 'none';
        if ($('portalsPinInput')) $('portalsPinInput').value = '';
        $('portalsLockModal')?.classList.remove('hidden');
        setTimeout(() => $('portalsPinInput')?.focus(), 50);
        return;
      }
      document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      $(`tab-${btn.dataset.tab}`).classList.add('active');
      if (btn.dataset.tab === 'dashboard') renderDashboard();
      if (btn.dataset.tab === 'dsr') renderDsrLeaderboard();
      if (btn.dataset.tab === 'zeropurchase') requestAnimationFrame(() => renderZeroPurchaseReport());
      if (btn.dataset.tab === 'kpi') renderKpiReport();
      if (btn.dataset.tab === 'todayplan') renderTodayPlan();
      if (btn.dataset.tab === 'stockreport') renderStockReport();
      if (btn.dataset.tab === 'skus') renderSkuDetails();
      if (btn.dataset.tab === 'mapping') renderMappingTab();
      if (btn.dataset.tab === 'autosync') renderPortalsTab();
    });
  });

  $('dashTsoFilter')?.addEventListener('change', renderDashboard);
  $('btnDashChartMtd')?.addEventListener('click', () => {
    state.dashChartMode = 'mtd';
    $('btnDashChartMtd').classList.add('active');
    $('btnDashChartActual').classList.remove('active');
    renderDashboard();
  });
  $('btnDashChartActual')?.addEventListener('click', () => {
    state.dashChartMode = 'actual';
    $('btnDashChartActual').classList.add('active');
    $('btnDashChartMtd').classList.remove('active');
    renderDashboard();
  });

  const dashCanvas = $('dashDsrChart');
  const dashTooltip = $('dashChartTooltip');
  if (dashCanvas && dashTooltip) {
    dashCanvas.addEventListener('mousemove', (e) => {
      const rect = dashCanvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const hit = (state.dashChartBars || []).find((b) => mx >= b.x1 && mx <= b.x2);
      if (!hit) {
        dashTooltip.classList.add('hidden');
        return;
      }
      const d = hit.data;
      const diff = d.cmVal - d.lmVal;
      const gPct = d.lmVal > 0 ? (diff / d.lmVal) * 100 : 0;
      const modeLbl = state.dashChartMode === 'actual' ? 'CM Achiv' : 'CM MTD';
      dashTooltip.innerHTML = `
        <strong>${d.shortName}</strong><br/>
        ${modeLbl}: <b>${fmtInt(d.cmVal)} CTN</b><br/>
        LM Sales: <b>${fmtInt(d.lmVal)} CTN</b><br/>
        Growth: <b style="color:${diff >= 0 ? '#34d399' : '#f87171'}">${diff >= 0 ? '+' : ''}${fmtInt(diff)} (${gPct.toFixed(1)}%)</b>
      `;
      dashTooltip.style.left = `${Math.min(rect.width - 170, Math.max(8, mx + 10))}px`;
      dashTooltip.style.top = `${Math.max(8, e.clientY - rect.top - 55)}px`;
      dashTooltip.classList.remove('hidden');
    });
    dashCanvas.addEventListener('mouseleave', () => dashTooltip.classList.add('hidden'));
  }

  window.addEventListener('resize', () => {
    if ($('tab-dashboard')?.classList.contains('active')) renderDashboard();
  });

  $('btnThemeToggle').addEventListener('click', () => {
    const curr = document.documentElement.getAttribute('data-theme') || 'light';
    applyTheme(curr === 'dark' ? 'light' : 'dark');
    renderDashboard();
  });

  $('inputWorkingDays').addEventListener('input', (e) => {
    state.settings.workingDays = Math.max(1, Number(e.target.value) || 26);
    if ($('dsrTotalDays')) $('dsrTotalDays').value = state.settings.workingDays;
    syncAutoTimeGone({ force: true, save: false, push: false });
    window.api.saveSettings(state.settings);
    scheduleFirebasePush('Settings');
    renderDashboard();
    renderBrandTracker();
    renderDsrLeaderboard();
    renderTodayPlan();
  });

  $('inputDayPassed').addEventListener('input', (e) => {
    state.settings.dayPassed = Math.max(0, Number(e.target.value) || 0);
    state.settings.manualDayPassedDate = getLocalDateKey();
    if ($('dsrDaysPassed')) $('dsrDaysPassed').value = state.settings.dayPassed;
    window.api.saveSettings(state.settings);
    scheduleFirebasePush('Settings');
    renderDashboard();
    renderBrandTracker();
    renderDsrLeaderboard();
    renderTodayPlan();
  });

  $('dsrTotalDays').addEventListener('input', (e) => {
    state.settings.workingDays = Math.max(1, Number(e.target.value) || 26);
    if ($('inputWorkingDays')) $('inputWorkingDays').value = state.settings.workingDays;
    syncAutoTimeGone({ force: true, save: false, push: false });
    window.api.saveSettings(state.settings);
    scheduleFirebasePush('Settings');
    renderDashboard();
    renderBrandTracker();
    renderDsrLeaderboard();
    renderTodayPlan();
  });

  $('dsrDaysPassed').addEventListener('input', (e) => {
    state.settings.dayPassed = Math.max(0, Number(e.target.value) || 0);
    state.settings.manualDayPassedDate = getLocalDateKey();
    if ($('inputDayPassed')) $('inputDayPassed').value = state.settings.dayPassed;
    window.api.saveSettings(state.settings);
    scheduleFirebasePush('Settings');
    renderDashboard();
    renderBrandTracker();
    renderDsrLeaderboard();
    renderTodayPlan();
  });

  $('dsrFromDate').addEventListener('change', () => {
    syncAutoTimeGone({ force: true, save: true, push: true });
    renderDashboard();
    renderBrandTracker();
    renderDsrLeaderboard();
    renderTodayPlan();
  });
  $('dsrToDate').addEventListener('change', renderDsrLeaderboard);

  $('btnDsrViewSummary').addEventListener('click', () => {
    state.dsrView = 'summary';
    $('btnDsrViewSummary').classList.add('active');
    $('btnDsrViewDivision').classList.remove('active');
    renderDsrLeaderboard();
  });

  $('btnDsrViewDivision').addEventListener('click', () => {
    state.dsrView = 'division';
    $('btnDsrViewDivision').classList.add('active');
    $('btnDsrViewSummary').classList.remove('active');
    renderDsrLeaderboard();
  });


  const setZeroBtnState = (activeId) => {
    ['btnZeroShowAll', 'btnZeroShowZeroOnly', 'btnZeroShowPurchased'].forEach((id) => {
      const el = $(id);
      if (!el) return;
      el.classList.remove('btn-primary', 'btn-secondary');
      el.classList.add(id === activeId ? 'btn-primary' : 'btn-secondary');
    });
  };
  $('btnZeroShowAll')?.addEventListener('click', () => { state.zeroFilter = 'all'; setZeroBtnState('btnZeroShowAll'); renderZeroPurchaseReport(); });
  $('btnZeroShowZeroOnly')?.addEventListener('click', () => { state.zeroFilter = 'zero'; setZeroBtnState('btnZeroShowZeroOnly'); renderZeroPurchaseReport(); });
  $('btnZeroShowPurchased')?.addEventListener('click', () => { state.zeroFilter = 'purchased'; setZeroBtnState('btnZeroShowPurchased'); renderZeroPurchaseReport(); });
  const setZeroViewBtn = (activeId) => {
    ['btnZeroViewOverall', 'btnZeroViewBrand'].forEach((id) => {
      const el = $(id);
      if (!el) return;
      el.classList.remove('btn-primary', 'btn-secondary');
      el.classList.add(id === activeId ? 'btn-primary' : 'btn-secondary');
    });
  };
  $('btnZeroViewOverall')?.addEventListener('click', () => {
    state.zeroView = 'overall';
    setZeroViewBtn('btnZeroViewOverall');
    renderZeroPurchaseReport();
  });
  $('btnZeroViewBrand')?.addEventListener('click', () => {
    state.zeroView = 'brand';
    setZeroViewBtn('btnZeroViewBrand');
    renderZeroPurchaseReport();
  });

  $('zeroDsrFilter')?.addEventListener('change', renderZeroPurchaseReport);
  $('zeroBrandFilter')?.addEventListener('change', renderZeroPurchaseReport);
  $('zeroSectionFilter')?.addEventListener('change', renderZeroPurchaseReport);
  $('zeroSortFilter')?.addEventListener('change', (e) => {
    state.zeroSort = e.target.value || 'default';
    renderZeroPurchaseReport();
  });
  let __zpSearchTimer = null;
  $('zeroSearchInput')?.addEventListener('input', () => { clearTimeout(__zpSearchTimer); __zpSearchTimer = setTimeout(renderZeroPurchaseReport, 180); });
  $('btnZeroUploadOutlet')?.addEventListener('click', async () => {
    const res = await window.api.importExcelManual();
    if (res && !res.canceled) applyFetchedData(res);
  });

  $('btnUploadOutletList').addEventListener('click', async () => {
    const res = await window.api.importExcelManual();
    if (res && !res.canceled) applyFetchedData(res);
  });

  $('selectTSO').addEventListener('change', (e) => {
    state.selectedTSO = e.target.value; state.selectedDSR = 'ALL DSR';
    refreshDsrDropdown(); renderBrandTracker();
  });
  $('selectDSR').addEventListener('change', (e) => { state.selectedDSR = e.target.value; renderBrandTracker(); });
  $('inputSearchBrand').addEventListener('input', (e) => { state.searchBrand = e.target.value; renderBrandTracker(); });

  document.querySelectorAll('#brandTable thead th[data-sort]').forEach((th) => {
    th.addEventListener('click', () => {
      const col = th.dataset.sort;
      if (state.sortCol === col) state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc';
      else { state.sortCol = col; state.sortDir = col === 'brand' ? 'asc' : 'desc'; }
      renderBrandTracker();
    });
  });

  $('btnCloseModal').addEventListener('click', () => $('brandModal').classList.add('hidden'));
  $('modalBackdrop').addEventListener('click', () => $('brandModal').classList.add('hidden'));

  const dismissNewBrandModal = () => {
    const listEl = $('newBrandDivList');
    if (listEl) {
      listEl.querySelectorAll('.new-brand-row').forEach((row) => {
        const b = (row.dataset.brand || '').trim().toUpperCase();
        if (b) dismissedNewBrands.add(b);
      });
    }
    $('newBrandDivModal')?.classList.add('hidden');
  };
  $('btnCloseNewBrandModal')?.addEventListener('click', dismissNewBrandModal);
  $('newBrandDivBackdrop')?.addEventListener('click', dismissNewBrandModal);
  // Stock Report Action Bar & Modals
  const handleStockImport = async (kind) => {
    if (!window.api?.importStockExcel) return;
    const res = await window.api.importStockExcel(kind);
    if (res && !res.canceled) {
      if (res.ok) {
        state.bookingData = res.bookingData;
        renderStockReport();
        scheduleFirebasePush('Stock Excel Import');
        pushNotification('success', `${res.reportName || 'Stock Report'} Updated`, `${Number(res.rowCount || 0).toLocaleString()} rows`);
        showToast(`${res.reportName} upload ho gaya!`);
      } else {
        const errMsg = res.error || 'Stock file upload failed';
        pushNotification('error', 'Stock Upload Error', errMsg);
        showToast(errMsg);
      }
    }
  };
  $('btnUploadStockData')?.addEventListener('click', () => handleStockImport('stockData'));
  $('btnUploadStockDispatch')?.addEventListener('click', () => handleStockImport('dispatch'));
  $('btnUploadStockBoth')?.addEventListener('click', () => handleStockImport('both'));
  $('btnStockUpdateReport')?.addEventListener('click', () => {
    renderStockReport();
    showToast('STOCK_Report update ho gaya!');
  });
  $('btnStockMappingManager')?.addEventListener('click', () => openStockMappingModal(''));
  $('btnStockBrandOrder')?.addEventListener('click', openStockBrandOrderModal);
  $('btnStockBrandCat')?.addEventListener('click', openStockBrandCatModal);
  $('btnStockHideForm')?.addEventListener('click', openStockHideModal);
  $('btnStockHideCols')?.addEventListener('click', () => {
    localStorage.setItem(STOCK_EFG_STORAGE_KEY, '1');
    renderStockReport();
  });
  $('btnStockUnhideCols')?.addEventListener('click', () => {
    localStorage.setItem(STOCK_EFG_STORAGE_KEY, '0');
    renderStockReport();
  });

  $('btnCloseStockMappingModal')?.addEventListener('click', () => $('stockMappingModal')?.classList.add('hidden'));
  $('srMapTabUnmapped')?.addEventListener('click', () => { srMapActiveTab = 'unmapped'; renderStockMappingManager(); });
  $('srMapTabMapped')?.addEventListener('click', () => { srMapActiveTab = 'mapped'; renderStockMappingManager(); });
  $('srMapTabAll')?.addEventListener('click', () => { srMapActiveTab = 'all'; renderStockMappingManager(); });
  $('srMapSearchInput')?.addEventListener('input', () => renderStockMappingManager());

  $('srMappingListBody')?.addEventListener('click', (e) => {
    const mapBtn = e.target.closest('.btn-sr-map');
    if (mapBtn) {
      const mat = mapBtn.dataset.mat;
      const tr = mapBtn.closest('tr');
      const sel = tr?.querySelector('.sr-map-sku-select');
      const sku = (sel?.value || '').trim();
      if (!sku) {
        showToast('Pehle dropdown se matching Stock SKU select karein!');
        return;
      }
      const cur = loadStockCustomMapping();
      cur[mat] = sku;
      saveStockCustomMapping(cur);
      renderStockMappingManager();
      renderStockReport();
      showToast(`✅ Mapped: ${mat} ↔ ${sku}`);
      return;
    }
    const unmapBtn = e.target.closest('.btn-sr-unmap');
    if (unmapBtn) {
      const mat = unmapBtn.dataset.mat;
      const cur = loadStockCustomMapping();
      delete cur[mat];
      saveStockCustomMapping(cur);
      renderStockMappingManager();
      renderStockReport();
      showToast(`🔓 Unmapped: ${mat}`);
    }
  });

  $('btnAutoMapAllHigh')?.addEventListener('click', () => {
    const { items } = buildStockMappingRowsData();
    const cur = loadStockCustomMapping();
    let count = 0;
    for (const it of items) {
      if (!it.isMapped && it.suggestedSku && it.score >= 80) {
        cur[it.matCode] = it.suggestedSku;
        count += 1;
      }
    }
    if (!count) {
      showToast('Koi 80%+ auto-matched SKU nahi mila.');
      return;
    }
    saveStockCustomMapping(cur);
    renderStockMappingManager();
    renderStockReport();
    showToast(`⚡ ${count} SKUs automatically map ho gaye!`);
  });

  $('stockMappingBackdrop')?.addEventListener('click', () => $('stockMappingModal')?.classList.add('hidden'));
  $('btnSaveStockMapEntry')?.addEventListener('click', () => {
    const sku = ($('srMapSkuInput')?.value || '').trim();
    const mat = ($('srMapMatInput')?.value || '').trim();
    if (!sku || !mat) {
      showToast('SKU Code aur Material Code dono darj karein!');
      return;
    }
    const cur = loadStockCustomMapping();
    cur[mat] = sku;
    saveStockCustomMapping(cur);
    openStockMappingModal('');
    renderStockReport();
    showToast(`Mapping saved: ${sku} <-> ${mat}`);
  });

  $('btnCloseStockBrandOrderModal')?.addEventListener('click', () => $('stockBrandOrderModal')?.classList.add('hidden'));
  $('stockBrandOrderBackdrop')?.addEventListener('click', () => $('stockBrandOrderModal')?.classList.add('hidden'));
  $('btnClearStockBrandOrder')?.addEventListener('click', () => {
    saveStockBrandOrder({});
    $('stockBrandOrderModal')?.classList.add('hidden');
    renderStockReport();
    showToast('Brand order default par reset ho gaya!');
  });
  $('btnSaveStockBrandOrder')?.addEventListener('click', () => {
    const ord = {};
    $('srBrandOrderList')?.querySelectorAll('.sr-brand-ord-row').forEach((row) => {
      const b = (row.dataset.brand || '').trim().toUpperCase();
      const val = row.querySelector('.sr-brand-ord-inp')?.value?.trim();
      if (b && val !== '' && !Number.isNaN(Number(val))) {
        ord[b] = Number(val);
      }
    });
    saveStockBrandOrder(ord);
    $('stockBrandOrderModal')?.classList.add('hidden');
    renderStockReport();
    showToast('Brand Order save aur update ho gaya!');
  });

  $('btnCloseStockBrandCatModal')?.addEventListener('click', () => $('stockBrandCatModal')?.classList.add('hidden'));
  $('stockBrandCatBackdrop')?.addEventListener('click', () => $('stockBrandCatModal')?.classList.add('hidden'));
  $('srBrandCatSearch')?.addEventListener('input', renderStockBrandCatList);
  $('btnResetStockBrandCat')?.addEventListener('click', () => {
    saveStockBrandCategory({});
    $('stockBrandCatModal')?.classList.add('hidden');
    renderStockReport();
    showToast('Brand categories default par reset ho gayin!');
  });
  $('btnSaveStockBrandCat')?.addEventListener('click', () => {
    const map = { ...loadStockBrandCategory() };
    $('srBrandCatList')?.querySelectorAll('.sr-brand-cat-row').forEach((row) => {
      const b = (row.dataset.brand || '').trim().toUpperCase();
      const sel = row.querySelector('.sr-brand-cat-sel');
      const val = sel ? String(sel.value || '').trim().toUpperCase() : '';
      if (b && ['BAK', 'BIS', 'CONF', 'OTHER'].includes(val)) {
        map[b] = val;
      }
    });
    saveStockBrandCategory(map);
    $('stockBrandCatModal')?.classList.add('hidden');
    renderStockReport();
    showToast('Brand Categories save aur update ho gayin!');
  });

  $('btnCloseStockHideModal')?.addEventListener('click', () => $('stockHideModal')?.classList.add('hidden'));
  $('stockHideBackdrop')?.addEventListener('click', () => $('stockHideModal')?.classList.add('hidden'));
  $('btnStockUnhideAll')?.addEventListener('click', () => {
    $('srHideCheckList')?.querySelectorAll('.sr-hide-chk').forEach((chk) => { chk.checked = false; });
  });
  $('btnSaveStockHide')?.addEventListener('click', () => {
    const hidden = loadStockHiddenKeys();
    $('srHideCheckList')?.querySelectorAll('.sr-hide-chk').forEach((chk) => {
      const k = chk.dataset.key;
      if (!k) return;
      if (chk.checked) hidden.add(k);
      else hidden.delete(k);
    });
    saveStockHiddenKeys(hidden);
    $('stockHideModal')?.classList.add('hidden');
    renderStockReport();
    showToast('Hidden SKUs save aur apply ho gaye!');
  });

  $('btnSaveNewBrandDivs')?.addEventListener('click', () => {
    const listEl = $('newBrandDivList');
    const custom = loadCustomBrandDivisions();
    let count = 0;
    if (listEl) {
      listEl.querySelectorAll('.new-brand-row').forEach((row) => {
        const b = (row.dataset.brand || '').trim().toUpperCase();
        const div = (row.dataset.selected || 'CONFECTIONERY').trim().toUpperCase();
        if (b) {
          custom[b] = div;
          count++;
        }
      });
    }
    saveCustomBrandDivisions(custom);
    if (!state.settings) state.settings = {};
    state.settings.customBrandDivisions = { ...(state.settings.customBrandDivisions || {}), ...custom };
    window.api?.saveSettings?.(state.settings).catch(() => {});
    $('newBrandDivModal')?.classList.add('hidden');
    if (count > 0) {
      renderDashboard();
      renderBrandTracker();
      renderDsrLeaderboard();
      renderTodayPlan();
      renderSkuDetails();
      showToast(`${count} naye brand ki division save ho gayi!`);
    }
  });
  $('dsrTabTsoFilter').addEventListener('change', renderDsrLeaderboard);
  $('btnSkuViewRaw')?.addEventListener('click', () => {
    state.skuView = 'raw';
    $('btnSkuViewRaw').classList.remove('btn-secondary');
    $('btnSkuViewRaw').classList.add('btn-primary');
    $('btnSkuViewDivision').classList.remove('btn-primary');
    $('btnSkuViewDivision').classList.add('btn-secondary');
    renderSkuDetails();
  });
  $('btnSkuViewDivision')?.addEventListener('click', () => {
    state.skuView = 'division';
    $('btnSkuViewDivision').classList.remove('btn-secondary');
    $('btnSkuViewDivision').classList.add('btn-primary');
    $('btnSkuViewRaw').classList.remove('btn-primary');
    $('btnSkuViewRaw').classList.add('btn-secondary');
    renderSkuDetails();
  });
  $('skuDatasetSelect').addEventListener('change', renderSkuDetails);
  $('skuBrandFilter').addEventListener('change', renderSkuDetails);
  $('skuSearchInput').addEventListener('input', renderSkuDetails);

  $('btnAddTso').addEventListener('click', () => {
    const name = prompt('Enter new TSO Name:');
    if (name && name.trim()) {
      const upper = name.trim().toUpperCase();
      if (!state.tsoMapping[upper]) state.tsoMapping[upper] = [];
      renderMappingTab(); populateDropdowns();
    }
  });
  $('btnSaveMapping').addEventListener('click', async () => { await window.api.saveTsoMapping(state.tsoMapping); scheduleFirebasePush('TSO Mapping'); showToast('TSO Mapping Saved!'); });
  $('btnResetMapping').addEventListener('click', async () => {
    const res = await window.api.resetTsoMapping();
    state.tsoMapping = res.tsoMapping;
    renderMappingTab(); populateDropdowns(); renderBrandTracker(); renderDsrLeaderboard();
    scheduleFirebasePush('TSO Mapping Reset');
    showToast('Default TSO Mapping Restored');
  });

  $('btnTopOpenSnd').addEventListener('click', () => saveAndOpenPortal('snd'));
  $('btnTopOpenDss').addEventListener('click', () => saveAndOpenPortal('dss'));

  $('btnSaveSnd').addEventListener('click', async () => {
    readPortalInputsIntoState();
    await window.api.savePortalsConfig(state.portals);
    showToast('S&D Pro Credentials Saved!');
  });
  $('btnSaveDss').addEventListener('click', async () => {
    readPortalInputsIntoState();
    await window.api.savePortalsConfig(state.portals);
    showToast('DSS Credentials Saved!');
  });

  $('btnOpenSndPortal').addEventListener('click', () => saveAndOpenPortal('snd'));
  $('btnOpenSndCard').addEventListener('click', () => saveAndOpenPortal('snd'));
  $('btnOpenDssPortal').addEventListener('click', () => saveAndOpenPortal('dss'));
  $('btnOpenDssCard').addEventListener('click', () => saveAndOpenPortal('dss'));
  $('btnOpenDssLm')?.addEventListener('click', () => saveAndOpenPortal('dss_lm'));
  $('btnOpenDssLmCard')?.addEventListener('click', () => saveAndOpenPortal('dss_lm'));
  $('btnUploadLmDump')?.addEventListener('click', async () => {
    const res = await window.api.importExcelManual({ forceTarget: 'lmSalesDump' });
    if (res && !res.canceled) applyFetchedData(res);
  });

  initUniversalCopyTableButtons();
  $('btnZeroCopyShops')?.addEventListener('click', async () => {
    const list = state.lastZeroFilteredShops || [];
    if (list.length === 0) {
      showToast('Export karne ke liye koi shop data nahi hai.');
      return;
    }
    const btn = $('btnZeroCopyShops');
    if (!window.api?.exportStyledTableExcel) {
      showToast('Excel export sirf Desktop app me available hai.');
      return;
    }
    const headers = ['POP CODE', 'POP NAME', 'DSR NAME', 'SECTION', 'PURCHASE STATUS', 'ACTIVE BRANDS'];
    const colWidths = headers.map((h) => Math.min(46, Math.max(10, h.length + 6.8)));
    const grid = [
      headers.map((h) => ({ text: h, bgHex: 'FF1E3A8A', fgHex: 'FFFFFFFF', bold: true, align: 'center', isNumber: false }))
    ];
    list.forEach((s, idx) => {
      const rowBg = idx % 2 === 1 ? 'FFF8FAFC' : 'FFFFFFFF';
      const st = String(s.status || '');
      const isZero = /zero/i.test(st);
      const stBg = isZero ? 'FFFEE2E2' : 'FFDCFCE7';
      const stFg = isZero ? 'FFB91C1C' : 'FF15803D';
      const vals = [s.rawCode || '', s.popName || '', s.dsrName || '', s.section || '', st, s.activeBrands || ''];
      vals.forEach((v, cIdx) => {
        const txt = String(v).replace(/\s+/g, ' ').trim();
        colWidths[cIdx] = Math.min(46, Math.max(colWidths[cIdx] || 10, txt.length + 3.5));
      });
      grid.push([
        { text: String(vals[0]), bgHex: rowBg, fgHex: 'FF0F172A', bold: false, align: 'left', isNumber: false },
        { text: String(vals[1]), bgHex: rowBg, fgHex: 'FF0F172A', bold: false, align: 'left', isNumber: false },
        { text: String(vals[2]), bgHex: rowBg, fgHex: 'FF0F172A', bold: true, align: 'left', isNumber: false },
        { text: String(vals[3]), bgHex: rowBg, fgHex: 'FF0F172A', bold: false, align: 'left', isNumber: false },
        { text: String(vals[4]), bgHex: stBg, fgHex: stFg, bold: true, align: 'center', isNumber: false },
        { text: String(vals[5]), bgHex: rowBg, fgHex: 'FF0F172A', bold: false, align: 'left', isNumber: false }
      ]);
    });
    grid.push([
      { text: 'GRAND TOTAL', bgHex: 'FF0F172A', fgHex: 'FFFFFFFF', bold: true, align: 'left', isNumber: false },
      { text: `Total Shops: ${list.length.toLocaleString()}`, bgHex: 'FF0F172A', fgHex: 'FFFFFFFF', bold: true, align: 'left', isNumber: false },
      { text: '', bgHex: 'FF0F172A', fgHex: 'FFFFFFFF', bold: true, align: 'left', isNumber: false },
      { text: '', bgHex: 'FF0F172A', fgHex: 'FFFFFFFF', bold: true, align: 'left', isNumber: false },
      { text: '', bgHex: 'FF0F172A', fgHex: 'FFFFFFFF', bold: true, align: 'center', isNumber: false },
      { text: '', bgHex: 'FF0F172A', fgHex: 'FFFFFFFF', bold: true, align: 'left', isNumber: false }
    ]);
    if (btn) {
      btn.disabled = true;
      btn.textContent = '⏳ Exporting...';
    }
    const bannered = prependSmartBannerToGrid('Zero_Purchase_Shops', grid, [], colWidths);
    const res = await window.api.exportStyledTableExcel({
      fileName: 'Zero_Purchase_Shops',
      sheetName: 'ZeroPurchaseShops',
      rows: bannered.grid,
      merges: bannered.merges,
      colWidths,
      headerRowCount: 1 + bannered.bannerRows,
      footerRowCount: 1
    });
    if (btn) {
      btn.disabled = false;
      btn.textContent = res?.ok ? '✅ Exported!' : '📊 Export Table';
      if (res?.ok) setTimeout(() => { btn.textContent = '📊 Export Table'; }, 2200);
    }
    if (res?.ok) {
      showToast(`✅ ${list.length.toLocaleString()} shops Excel me export ho gayi hain!`);
    }
  });

  const setKpiPeriodBtn = (activeId) => {
    ['btnKpiPeriodCm', 'btnKpiPeriodLm'].forEach((id) => {
      const el = $(id);
      if (!el) return;
      el.classList.remove('btn-primary', 'btn-secondary');
      el.classList.add(id === activeId ? 'btn-primary' : 'btn-secondary');
    });
  };
  $('btnKpiPeriodCm')?.addEventListener('click', () => {
    state.kpiPeriod = 'cm';
    setKpiPeriodBtn('btnKpiPeriodCm');
    renderKpiReport();
  });
  $('btnKpiPeriodLm')?.addEventListener('click', () => {
    state.kpiPeriod = 'lm';
    setKpiPeriodBtn('btnKpiPeriodLm');
    renderKpiReport();
  });

  $('kpiDivisionFilter')?.addEventListener('change', renderKpiReport);
  $('kpiBrandFilter')?.addEventListener('change', renderKpiReport);
  $('kpiSkuFilter')?.addEventListener('change', renderKpiReport);
  $('kpiTsoFilter')?.addEventListener('change', renderKpiReport);
  $('kpiSearchInput')?.addEventListener('input', renderKpiReport);

  $('todayPlanDistInput')?.addEventListener('input', (e) => {
    localStorage.setItem('mayfair_today_plan_dist', e.target.value);
    renderTodayPlan();
  });
  $('todayPlanDateInput')?.addEventListener('input', (e) => {
    e.target.dataset.userEdited = '1';
    renderTodayPlan();
  });
  const copyTextToClipboard = async (el, label) => {
    const txt = el?.value || '';
    if (!txt) return;
    try {
      await navigator.clipboard.writeText(txt);
    } catch {
      el.select();
      document.execCommand('copy');
    }
    showToast(`${label} clipboard par copy ho gaya! (WhatsApp pe Ctrl+V karein)`);
  };
  $('todayPlanTsoFilter')?.addEventListener('change', renderTodayPlan);
  $('todayPlanSamplingBrand')?.addEventListener('change', renderTodayPlan);
  $('todayPlanSamplingSku')?.addEventListener('change', renderTodayPlan);
  $('btnTodayPlanCopyCat')?.addEventListener('click', () => copyTextToClipboard($('todayPlanCatMsgPreview'), 'Category Asking vs Booking SMS'));
  $('btnTodayPlanCopySide')?.addEventListener('click', () => copyTextToClipboard($('todayPlanMsgPreview'), 'Dist Summary SMS'));
  $('btnTodayPlanCopySampling')?.addEventListener('click', () => copyTextToClipboard($('todayPlanSamplingMsgPreview'), 'Sampling Brand SMS'));
  $('btnTodayPlanCopyTsePlan')?.addEventListener('click', () => copyTextToClipboard($('todayPlanTsePlanMsgPreview'), 'TSE / TSM Today Booking SMS'));
  $('btnTodayPlanCopyTseOnlyPlan')?.addEventListener('click', () => copyTextToClipboard($('todayPlanTseOnlyPlanMsgPreview'), 'TSE / TSM Today Plan SMS'));
  $('btnToggleTpBreakdown')?.addEventListener('click', () => {
    const card = $('tpBreakdownCard');
    const btn = $('btnToggleTpBreakdown');
    if (!card || !btn) return;
    const isHidden = card.style.display === 'none';
    card.style.display = isHidden ? 'block' : 'none';
    btn.textContent = isHidden ? 'Hide DSR Breakdown' : 'Show DSR Breakdown';
  });

  $('btnOpenTsoMapping')?.addEventListener('click', () => {
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
    $('tab-mapping')?.classList.add('active');
    renderMappingTab();
  });
  $('btnBackToPortals')?.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
    document.querySelector('.tab-btn[data-tab="autosync"]')?.classList.add('active');
    $('tab-autosync')?.classList.add('active');
    renderPortalsTab();
  });

  $('btnImportManual').addEventListener('click', async () => {
    const res = await window.api.importExcelManual();
    if (res && !res.canceled) applyFetchedData(res);
  });
  $('btnSelectWatchFolder')?.addEventListener('click', async () => {
    if (!window.api?.selectWatchFolder) return;
    const res = await window.api.selectWatchFolder();
    if (res?.canceled) return;
    if (res?.portals) state.portals = res.portals;
    renderPortalsTab();
    if (res?.ok) {
      const cnt = res.scanRes?.imported?.length || 0;
      showToast(cnt > 0
        ? `Folder watching ON! ${cnt} latest report(s) auto-update ho gayin.`
        : `Folder watching ON: ${res.watchFolder}`);
    }
  });
  $('btnScanWatchFolder')?.addEventListener('click', async () => {
    if (!window.api?.scanWatchFolder) return;
    const res = await window.api.scanWatchFolder();
    if (res?.portals) state.portals = res.portals;
    renderPortalsTab();
    if (res?.ok) {
      const cnt = res.imported?.length || 0;
      showToast(cnt > 0 ? `${cnt} latest report(s) update ho gayin!` : 'Koi nayi matching report nahi mili.');
    } else {
      showToast(res?.error || 'Pehle Destination Folder select karein.');
    }
  });
  $('btnClearWatchFolder')?.addEventListener('click', async () => {
    if (!window.api?.clearWatchFolder) return;
    const res = await window.api.clearWatchFolder();
    if (res?.portals) state.portals = res.portals;
    renderPortalsTab();
    showToast('Folder watching band kar di gayi.');
  });

  const closeBannerBtn = $('btnCloseUpdateBanner');
  if (closeBannerBtn) {
    closeBannerBtn.addEventListener('click', () => {
      const banner = $('dataUpdateBanner');
      if (banner) { banner.classList.add('hidden'); banner.style.display = 'none'; }
    });
  }

  document.querySelectorAll('.toggle-pwd-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const inp = $(btn.dataset.target);
      if (!inp) return;
      if (inp.type === 'password') { inp.type = 'text'; btn.textContent = 'Hide'; }
      else { inp.type = 'password'; btn.textContent = 'Show'; }
    });
  });
}

async function bootstrap() {
  initTheme();
  const init = await window.api.getInitialState();
  state.bookingData = init.bookingData;
  state.tsoMapping = init.tsoMapping || {};
  state.settings = init.settings || { workingDays: 27, dayPassed: 7 };
  state.portals = init.portals;

  $('inputWorkingDays').value = state.settings.workingDays;
  syncAutoTimeGone({ save: true, push: true });
  $('inputDayPassed').value = state.settings.dayPassed;
  if ($('dsrTotalDays')) $('dsrTotalDays').value = state.settings.workingDays;
  if ($('dsrDaysPassed')) $('dsrDaysPassed').value = state.settings.dayPassed;
  setInterval(() => {
    if (syncAutoTimeGone({ save: true, push: true })) {
      renderDashboard();
      renderBrandTracker();
      renderDsrLeaderboard();
      renderTodayPlan();
    }
  }, 5 * 60 * 1000);
  if ($('fileBadge') && state.bookingData) $('fileBadge').textContent = state.bookingData.fileName;

  initIpcListeners();
  initEvents();
  initAdminPanelEvents();

  const tryUnlockPortals = () => {
    const entered = String($('portalsPinInput')?.value || '').trim();
    if (entered === getPortalsPin()) {
      portalsUnlocked = true;
      $('portalsLockModal')?.classList.add('hidden');
      if (pendingUnlockTarget === 'admin') {
        openAdminPanelModal();
      } else {
        document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
        document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
        document.querySelector('.tab-btn[data-tab="autosync"]')?.classList.add('active');
        $('tab-autosync')?.classList.add('active');
      }
      renderPortalsTab();
      showToast('🔓 Portals & Login unlocked!');
    } else {
      if ($('portalsPinError')) $('portalsPinError').style.display = 'block';
    }
  };
  $('btnUnlockPortals')?.addEventListener('click', tryUnlockPortals);
  $('portalsPinInput')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') tryUnlockPortals();
  });
  $('btnCancelPortalsLock')?.addEventListener('click', () => $('portalsLockModal')?.classList.add('hidden'));
  $('portalsLockBackdrop')?.addEventListener('click', () => $('portalsLockModal')?.classList.add('hidden'));
  $('btnLockPortalsNow')?.addEventListener('click', () => {
    portalsUnlocked = false;
    document.querySelector('.tab-btn[data-tab="dashboard"]')?.click();
    showToast('🔒 Portals & Login lock ho gaya!');
  });
  $('btnChangePortalsPin')?.addEventListener('click', () => {
    const newPin = prompt('Naya Password likhein (kam az kam 4 characters):', getPortalsPin());
    if (newPin === null) return;
    const clean = newPin.trim();
    if (clean.length < 4) {
      showToast('Password kam az kam 4 characters ka hona chahiye.');
      return;
    }
    localStorage.setItem(PORTALS_PIN_STORAGE_KEY, clean);
    scheduleFirebasePush('Portals Password');
    showToast('🔑 Portals password update ho gaya!');
  });


  $('btnCopyKpiImage')?.addEventListener('click', async () => {
    const table = $('kpiReportTable');
    if (!table) return;
    const grid = buildTableGrid(table);
    const allRows = [];
    for (let r = 0; r < grid.numRows; r++) allRows.push(r);
    await copyTableRowListAsImage(table, allRows, 0, grid.numCols - 1, "KPI's Report HD Image copy ho gayi! (WhatsApp pe Ctrl+V karein)");
  });

  populateDropdowns();
  renderDashboard();
  promptNewBrandDivisions();

  // Defer heavy hidden tabs & background syncs so Dashboard appears instantly
  setTimeout(() => {
    initPriceStructure();
    initFirebaseSync();
    initAutoSchedule();
    renderBrandTracker();
    renderDsrLeaderboard();
    renderZeroPurchaseReport();
    renderKpiReport();
    renderTodayPlan();
    renderStockReport();
    renderPortalsTab();
  }, 60);
}

bootstrap();


// ==================== EXCEL GRID NAVIGATION & IMAGE COPY ====================
const excelState = {
  table: null,
  grid: null,
  anchor: null,
  focus: null,
  isDragging: false
};

function buildTableGrid(table) {
  const rows = [];
  const collect = (section) => {
    if (!section) return;
    for (const tr of section.rows) {
      if (tr.offsetParent === null) continue;
      rows.push(tr);
    }
  };
  collect(table.tHead);
  for (const tb of table.tBodies) collect(tb);
  collect(table.tFoot);

  const matrix = [];
  const cells = [];
  const elToCoord = new Map();

  for (let r = 0; r < rows.length; r++) {
    if (!matrix[r]) matrix[r] = [];
    let c = 0;
    for (const cell of rows[r].cells) {
      if (getComputedStyle(cell).display === 'none') continue;
      while (matrix[r][c]) c++;
      const rs = Math.max(1, cell.rowSpan || 1);
      const cs = Math.max(1, cell.colSpan || 1);
      const info = { el: cell, r1: r, c1: c, r2: r + rs - 1, c2: c + cs - 1 };
      cells.push(info);
      elToCoord.set(cell, info);
      for (let rr = r; rr <= info.r2; rr++) {
        if (!matrix[rr]) matrix[rr] = [];
        for (let cc = c; cc <= info.c2; cc++) {
          matrix[rr][cc] = info;
        }
      }
      c += cs;
    }
  }

  const maxCols = matrix.reduce((m, row) => Math.max(m, row ? row.length : 0), 0);
  return { matrix, cells, elToCoord, numRows: rows.length, numCols: maxCols };
}

function clearExcelSelectionVisuals() {
  document.querySelectorAll('.excel-selected-cell, .excel-active-cell').forEach((el) => {
    el.classList.remove('excel-selected-cell', 'excel-active-cell');
  });
}

function getSelectionBounds() {
  if (!excelState.grid || !excelState.anchor || !excelState.focus) return null;
  const r1 = Math.min(excelState.anchor.r, excelState.focus.r);
  const r2 = Math.max(excelState.anchor.r, excelState.focus.r);
  const c1 = Math.min(excelState.anchor.c, excelState.focus.c);
  const c2 = Math.max(excelState.anchor.c, excelState.focus.c);
  return { r1, r2, c1, c2 };
}

function renderExcelSelection() {
  clearExcelSelectionVisuals();
  const bounds = getSelectionBounds();
  if (!bounds || !excelState.grid) return;

  const { matrix } = excelState.grid;
  const seen = new Set();
  for (let r = bounds.r1; r <= bounds.r2; r++) {
    for (let c = bounds.c1; c <= bounds.c2; c++) {
      const info = matrix[r]?.[c];
      if (info && !seen.has(info.el)) {
        seen.add(info.el);
        info.el.classList.add('excel-selected-cell');
      }
    }
  }

  const activeInfo = matrix[excelState.focus.r]?.[excelState.focus.c];
  if (activeInfo) {
    activeInfo.el.classList.add('excel-active-cell');
    activeInfo.el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
}

function drawRoundedPill(ctx, px, py, pw, ph, bgColor, textColor, label) {
  const r = ph / 2;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(px + r, py);
  ctx.lineTo(px + pw - r, py);
  ctx.arcTo(px + pw, py, px + pw, py + r, r);
  ctx.arcTo(px + pw, py + ph, px + pw - r, py + ph, r);
  ctx.lineTo(px + r, py + ph);
  ctx.arcTo(px, py + ph, px, py + ph - r, r);
  ctx.arcTo(px, py, px + r, py, r);
  ctx.closePath();
  ctx.fillStyle = bgColor;
  ctx.fill();
  ctx.fillStyle = textColor;
  ctx.font = '600 10.5px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, px + pw / 2, py + ph / 2);
  ctx.restore();
}

async function copyTableRowListAsImage(table, rowIndices, c1, c2, toastMsg = 'Selection copied as HD Image! (WhatsApp pe Ctrl+V karein)') {
  if (!table || !rowIndices || !rowIndices.length) return;
  const grid = buildTableGrid(table);
  clearExcelSelectionVisuals();

  const { matrix } = grid;
  const rowMap = new Map();
  rowIndices.forEach((r, idx) => rowMap.set(r, idx));

  const getCellText = (el) => {
    const inp = el.querySelector('input');
    if (inp) return (inp.value || '').trim();
    return (el.innerText || '').replace(/\s+/g, ' ').trim();
  };

  const getCellTypography = (el) => {
    const cs = getComputedStyle(el);
    let fontSize = parseFloat(el.style.fontSize || cs.fontSize) || 13;
    let fontWeight = parseInt(cs.fontWeight, 10) || 600;
    let color = cs.color;
    const inner = el.querySelector('.pct-badge, strong, span');
    if (inner) {
      const ics = getComputedStyle(inner);
      const ifs = parseFloat(inner.style.fontSize || ics.fontSize) || 0;
      if (ifs > fontSize) fontSize = ifs;
      if (inner.classList.contains('pct-badge')) {
        fontWeight = parseInt(ics.fontWeight, 10) || 700;
        color = ics.color || color;
      }
    }
    fontWeight = Math.max(600, fontWeight);
    fontSize = Math.round(fontSize * 1.06);
    return { fontSize, fontWeight: String(fontWeight), color, align: cs.textAlign };
  };

  const isCellVisible = (el) => {
    if (!el) return false;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    const tr = el.parentElement;
    if (tr && getComputedStyle(tr).display === 'none') return false;
    return true;
  };

  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d');

  const colWidths = [];
  for (let c = c1; c <= c2; c++) {
    let colVisible = false;
    for (let rr = 0; rr < matrix.length; rr++) {
      const cellInfo = matrix[rr]?.[c];
      if (cellInfo && cellInfo.c1 === cellInfo.c2 && isCellVisible(cellInfo.el)) {
        colVisible = true;
        break;
      }
    }
    if (!colVisible) {
      colWidths.push(0);
      continue;
    }
    let w = 64;
    for (const r of rowIndices) {
      const info = matrix[r]?.[c];
      if (info && info.c1 === info.c2 && isCellVisible(info.el)) {
        w = Math.max(w, Math.ceil(info.el.getBoundingClientRect().width));
        const txt = getCellText(info.el);
        if (txt && !info.el.classList.contains('brand-board-th')) {
          const typo = getCellTypography(info.el);
          mctx.font = `${typo.fontWeight} ${typo.fontSize}px "Segoe UI", Arial, sans-serif`;
          w = Math.max(w, Math.ceil(mctx.measureText(txt).width + 18));
        }
      }
    }
    colWidths.push(w);
  }

  const rowHeights = [];
  for (const r of rowIndices) {
    let rowVisible = false;
    let h = 24;
    for (let c = c1; c <= c2; c++) {
      const info = matrix[r]?.[c];
      if (info && isCellVisible(info.el)) {
        rowVisible = true;
        if (info.r1 === info.r2) {
          h = Math.max(h, Math.ceil(info.el.getBoundingClientRect().height));
          const typo = getCellTypography(info.el);
          h = Math.max(h, Math.ceil(typo.fontSize + 14));
        }
      }
    }
    rowHeights.push(rowVisible ? h : 0);
  }

  const totalW = colWidths.reduce((a, b) => a + b, 0);
  const totalH = rowHeights.reduce((a, b) => a + b, 0);
  if (totalW <= 0 || totalH <= 0) {
    renderExcelSelection();
    return;
  }

  const scale = totalW <= 1000 ? 2.5 : (totalW <= 2400 ? 2 : 1.5);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(totalW * scale);
  canvas.height = Math.round(totalH * scale);
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const isLight = document.documentElement.getAttribute('data-theme') === 'light';
  ctx.fillStyle = isLight ? '#ffffff' : '#0f172a';
  ctx.fillRect(0, 0, totalW, totalH);

  const colX = [0];
  for (let i = 0; i < colWidths.length; i++) colX.push(colX[i] + colWidths[i]);
  const rowY = [0];
  for (let i = 0; i < rowHeights.length; i++) rowY.push(rowY[i] + rowHeights[i]);

  const drawn = new Set();
  for (let outR = 0; outR < rowIndices.length; outR++) {
    const r = rowIndices[outR];
    for (let c = c1; c <= c2; c++) {
      const info = matrix[r]?.[c];
      if (!info || drawn.has(info.el) || !isCellVisible(info.el)) continue;
      drawn.add(info.el);

      let outR2 = outR;
      for (let rr = info.r1; rr <= info.r2; rr++) {
        if (rowMap.has(rr)) outR2 = Math.max(outR2, rowMap.get(rr));
      }
      const cc1 = Math.max(c1, info.c1);
      const cc2 = Math.min(c2, info.c2);

      const x = colX[cc1 - c1];
      const y = rowY[outR];
      const w = colX[cc2 - c1 + 1] - x;
      const h = rowY[outR2 + 1] - y;
      if (w <= 0 || h <= 0) continue;

      if (info.el.classList.contains('brand-board-th')) {
        const grad = ctx.createLinearGradient(x, y, x + w, y);
        grad.addColorStop(0, '#1e3a8a');
        grad.addColorStop(1, isLight ? '#1e40af' : '#0f172a');
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, w, h);

        ctx.strokeStyle = isLight ? '#1e40af' : '#334155';
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

        const titleTxt = info.el.querySelector('.brand-board-title')?.innerText?.trim() || 'SALES MONITORING BOARD KARACHI';
        const subTxt = info.el.querySelector('.brand-board-sub')?.innerText?.trim() || '';
        ctx.fillStyle = '#ffffff';
        ctx.font = '800 14px "Segoe UI", Arial, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(titleTxt, x + 12, y + h * 0.36);
        if (subTxt) {
          ctx.fillStyle = isLight ? '#dbeafe' : '#cbd5e1';
          ctx.font = '500 11px "Segoe UI", Arial, sans-serif';
          ctx.fillText(subTxt, x + 12, y + h * 0.72);
        }

        if (w >= 540) {
          const py = y + (h - 22) / 2;
          let rx = x + w - 12;
          const pills = [
            { label: '< 75% Action Needed', bg: 'rgba(239, 68, 68, 0.25)', fg: '#fca5a5', pw: 120 },
            { label: '75%-99% Watch', bg: 'rgba(245, 158, 11, 0.25)', fg: '#fde68a', pw: 102 },
            { label: '>= 100% On Track', bg: 'rgba(16, 185, 129, 0.25)', fg: '#6ee7b7', pw: 112 }
          ];
          for (const p of pills) {
            rx -= p.pw;
            drawRoundedPill(ctx, rx, py, p.pw, 22, p.bg, p.fg, p.label);
            rx -= 6;
          }
        }
        continue;
      }

      const cs = getComputedStyle(info.el);
      let bg = cs.backgroundColor;
      if (!bg || bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent') {
        const trBg = getComputedStyle(info.el.parentElement).backgroundColor;
        bg = trBg && trBg !== 'rgba(0, 0, 0, 0)' && trBg !== 'transparent'
          ? trBg
          : (isLight ? '#ffffff' : '#1e293b');
      }

      ctx.fillStyle = bg;
      ctx.fillRect(x, y, w, h);

      ctx.strokeStyle = isLight ? '#cbd5e1' : '#334155';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

      const text = getCellText(info.el);
      if (text) {
        const typo = getCellTypography(info.el);
        ctx.fillStyle = typo.color || (isLight ? '#0f172a' : '#f1f5f9');
        ctx.font = `${typo.fontWeight} ${typo.fontSize}px "Segoe UI", Arial, sans-serif`;
        ctx.textBaseline = 'middle';

        let tx = x + w - 8;
        ctx.textAlign = 'right';
        if (typo.align === 'left' || typo.align === 'start') {
          tx = x + 8;
          ctx.textAlign = 'left';
        } else if (typo.align === 'center') {
          tx = x + w / 2;
          ctx.textAlign = 'center';
        }

        ctx.save();
        ctx.beginPath();
        ctx.rect(x + 2, y + 1, w - 4, h - 2);
        ctx.clip();
        ctx.fillText(text, tx, y + h / 2);
        ctx.restore();
      }
    }
  }

  renderExcelSelection();

  const dataUrl = canvas.toDataURL('image/png');
  const res = await window.api.copySelectionImage(dataUrl);
  if (res && res.ok) {
    showToast(toastMsg);
  }
}

async function copyExcelSelectionAsImage() {
  const bounds = getSelectionBounds();
  if (!bounds || !excelState.grid || !excelState.table) return;
  const rowIndices = [];
  for (let r = bounds.r1; r <= bounds.r2; r++) rowIndices.push(r);
  await copyTableRowListAsImage(excelState.table, rowIndices, bounds.c1, bounds.c2);
}

function initExcelGridSelection() {
  const tableSelector = '#brandTable, #dsrSummaryTable, #dsrDivisionTable, #skuTable, #zeroShopTable, #zeroDsrTable, #zeroBrandTable, #dashTopBrandsTable, #kpiReportTable, #todayPlanTable, #tpTsePlanTable, #stockReportTable, #stockMissingTable, #priceStructureTable';

  document.addEventListener('mousedown', (e) => {
    if (e.target.closest('.font-zoom-ctrl') || e.target.closest('.col-resizer')) return;
    const cell = e.target.closest('td, th');
    const table = cell ? cell.closest(tableSelector) : null;
    if (!table || !cell) {
      if (!e.target.closest(tableSelector)) {
        excelState.table = null;
        excelState.grid = null;
        excelState.anchor = null;
        excelState.focus = null;
        clearExcelSelectionVisuals();
      }
      return;
    }

    const grid = buildTableGrid(table);
    const info = grid.elToCoord.get(cell);
    if (!info) return;

    excelState.table = table;
    excelState.grid = grid;

    if (e.shiftKey && excelState.anchor) {
      excelState.focus = { r: info.r1, c: info.c1 };
    } else {
      excelState.anchor = { r: info.r1, c: info.c1 };
      excelState.focus = { r: info.r1, c: info.c1 };
      excelState.isDragging = true;
    }
    renderExcelSelection();
  });

  document.addEventListener('mouseover', (e) => {
    if (!excelState.isDragging || !excelState.table) return;
    const cell = e.target.closest('td, th');
    if (!cell || cell.closest('table') !== excelState.table) return;
    const info = excelState.grid?.elToCoord.get(cell);
    if (!info) return;
    excelState.focus = { r: info.r1, c: info.c1 };
    renderExcelSelection();
  });

  document.addEventListener('mouseup', () => {
    excelState.isDragging = false;
  });

  document.addEventListener('keydown', (e) => {
    const tag = (document.activeElement?.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (!excelState.table || !excelState.focus) return;

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
      e.preventDefault();
      copyExcelSelectionAsImage();
      return;
    }

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
      e.preventDefault();
      excelState.grid = buildTableGrid(excelState.table);
      excelState.anchor = { r: 0, c: 0 };
      excelState.focus = { r: excelState.grid.numRows - 1, c: excelState.grid.numCols - 1 };
      renderExcelSelection();
      return;
    }

    if (e.key === 'Escape') {
      excelState.anchor = null;
      excelState.focus = null;
      clearExcelSelectionVisuals();
      return;
    }

    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();

    const grid = buildTableGrid(excelState.table);
    excelState.grid = grid;
    const currInfo = grid.matrix[excelState.focus.r]?.[excelState.focus.c];
    let nr = excelState.focus.r;
    let nc = excelState.focus.c;

    if (e.key === 'ArrowUp') nr = Math.max(0, (currInfo ? currInfo.r1 : nr) - 1);
    else if (e.key === 'ArrowDown') nr = Math.min(grid.numRows - 1, (currInfo ? currInfo.r2 : nr) + 1);
    else if (e.key === 'ArrowLeft') nc = Math.max(0, (currInfo ? currInfo.c1 : nc) - 1);
    else if (e.key === 'ArrowRight') nc = Math.min(grid.numCols - 1, (currInfo ? currInfo.c2 : nc) + 1);

    const nextInfo = grid.matrix[nr]?.[nc];
    if (nextInfo) {
      excelState.focus = { r: nr, c: nc };
      if (!e.shiftKey) {
        excelState.anchor = { r: nr, c: nc };
      }
      renderExcelSelection();
    }
  });
}

initExcelGridSelection();

function initReportFontControls() {
  const STORAGE_KEY = 'mayfair_cell_fonts_v1';
  const tableSelector = '#brandTable, #dsrSummaryTable, #dsrDivisionTable, #skuTable, #zeroShopTable, #zeroDsrTable, #zeroBrandTable, #dashTopBrandsTable, #kpiReportTable, #todayPlanTable, #tpTsePlanTable, #stockReportTable, #stockMissingTable, #priceStructureTable';

  let savedCellFonts = {};
  try {
    savedCellFonts = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {};
  } catch {
    savedCellFonts = {};
  }

  const persistFonts = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedCellFonts));
    } catch {}
  };

  const clampPx = (v) => Math.max(9, Math.min(28, Math.round(v)));

  const updateCtrlLabel = (panel, px) => {
    const lbl = panel?.querySelector('.font-zoom-val');
    if (lbl) lbl.textContent = px ? `${px}px` : '13px';
  };

  const applyCellFontSize = (cell, px) => {
    if (!cell) return;
    if (px) {
      cell.style.fontSize = `${px}px`;
      cell.querySelectorAll('.pct-badge, strong, span').forEach((el) => {
        el.style.fontSize = `${px}px`;
      });
    } else {
      cell.style.fontSize = '';
      cell.querySelectorAll('.pct-badge, strong, span').forEach((el) => {
        el.style.fontSize = '';
      });
    }
  };

  const applySavedFontsToTable = (table) => {
    if (!table || !table.id) return;
    const prefix = `${table.id}|`;
    const matchingKeys = Object.keys(savedCellFonts).filter((k) => k.startsWith(prefix));
    if (matchingKeys.length === 0) return;

    const grid = buildTableGrid(table);
    for (const key of matchingKeys) {
      const parts = key.split('|');
      const r = Number(parts[1]);
      const c = Number(parts[2]);
      const px = savedCellFonts[key];
      const info = grid.matrix[r]?.[c];
      if (info?.el && px) {
        applyCellFontSize(info.el, px);
      }
    }
  };

  const applyAllSavedFonts = () => {
    document.querySelectorAll(tableSelector).forEach((tbl) => applySavedFontsToTable(tbl));
  };

  // Clear any legacy whole-page font override & restore label from saved cell fonts
  document.querySelectorAll('section.tab-panel').forEach((panel) => {
    panel.style.removeProperty('--report-fs');
    let panelPx = 13;
    panel.querySelectorAll(tableSelector).forEach((tbl) => {
      if (!tbl.id) return;
      const prefix = `${tbl.id}|`;
      for (const [k, v] of Object.entries(savedCellFonts)) {
        if (k.startsWith(prefix) && v) panelPx = v;
      }
    });
    updateCtrlLabel(panel, panelPx);
  });

  // Auto-reapply saved cell fonts whenever any report table re-renders
  const pendingTables = new Set();
  const observer = new MutationObserver((mutations) => {
    for (const m of mutations) {
      const tbl = m.target.closest ? m.target.closest(tableSelector) : null;
      if (tbl) pendingTables.add(tbl);
    }
    if (pendingTables.size > 0) {
      requestAnimationFrame(() => {
        pendingTables.forEach((tbl) => applySavedFontsToTable(tbl));
        pendingTables.clear();
      });
    }
  });

  document.querySelectorAll(tableSelector).forEach((tbl) => {
    observer.observe(tbl, { childList: true, subtree: true });
  });
  applyAllSavedFonts();

  const getSelectedExcelItems = (panel) => {
    if (!excelState.table || !excelState.anchor || !excelState.focus) return [];
    if (!panel.contains(excelState.table)) return [];
    const tableId = excelState.table.id || '';
    const grid = buildTableGrid(excelState.table);
    const aInfo = grid.matrix[excelState.anchor.r]?.[excelState.anchor.c];
    const fInfo = grid.matrix[excelState.focus.r]?.[excelState.focus.c];
    if (!aInfo || !fInfo) return [];
    const rMin = Math.min(aInfo.r1, fInfo.r1);
    const rMax = Math.max(aInfo.r2, fInfo.r2);
    const cMin = Math.min(aInfo.c1, fInfo.c1);
    const cMax = Math.max(aInfo.c2, fInfo.c2);
    const items = new Map();
    for (let r = rMin; r <= rMax; r++) {
      for (let c = cMin; c <= cMax; c++) {
        const info = grid.matrix[r]?.[c];
        if (info?.el && !items.has(info.el)) {
          items.set(info.el, { el: info.el, key: tableId ? `${tableId}|${info.r1}|${info.c1}` : '' });
        }
      }
    }
    return Array.from(items.values());
  };

  document.addEventListener('click', (e) => {
    const decBtn = e.target.closest('.btn-font-dec');
    const incBtn = e.target.closest('.btn-font-inc');
    const resetBtn = e.target.closest('.btn-font-reset');
    if (!decBtn && !incBtn && !resetBtn) return;

    const panel = e.target.closest('section.tab-panel');
    if (!panel) return;

    const selectedItems = getSelectedExcelItems(panel);

    if (selectedItems.length === 0) {
      if (resetBtn) {
        panel.querySelectorAll(tableSelector).forEach((tbl) => {
          const prefix = tbl.id ? `${tbl.id}|` : '';
          if (prefix) {
            Object.keys(savedCellFonts).forEach((k) => {
              if (k.startsWith(prefix)) delete savedCellFonts[k];
            });
          }
          tbl.querySelectorAll('td, th').forEach((cell) => applyCellFontSize(cell, null));
        });
        persistFonts();
        updateCtrlLabel(panel, 13);
        showToast('Table ke sab cell fonts reset ho gaye.');
      } else {
        showToast('Pehle table me cells select karein (click/drag), phir A+ / A- dabayein!');
      }
      return;
    }

    if (resetBtn) {
      selectedItems.forEach(({ el, key }) => {
        applyCellFontSize(el, null);
        if (key) delete savedCellFonts[key];
      });
      persistFonts();
      updateCtrlLabel(panel, 13);
      return;
    }

    const delta = incBtn ? 1 : -1;
    let lastPx = 13;
    selectedItems.forEach(({ el, key }) => {
      const curr = parseFloat(el.style.fontSize || getComputedStyle(el).fontSize) || 13;
      const next = clampPx(curr + delta);
      lastPx = next;
      applyCellFontSize(el, next);
      if (key) savedCellFonts[key] = next;
    });
    persistFonts();
    updateCtrlLabel(panel, lastPx);
  });
}

initReportFontControls();

// ==================== STOCK REPORT ENGINE (VBA EXACT LOGIC) ====================
const STOCK_MAT_TO_SKU_BUILTIN = {
  '16492': '267', '16466': '183', '16198': '342', '16701': '363', '16468': '364',
  '16524': '132', '14944': '133', '16518': '335', '16523': '308', '15985': '325',
  '16640': '395', '16520': '382', '16519': '334', '16641': '328', '16798': '164',
  '16487': '134', '16486': '338', '16724': '287', '16691': '165', '16799': '397',
  '16126': '331', '16125': '336', '16124': '330', '16258': '360', '15973': '326',
  '15839': '311', '16463': '271', '16038': '337', '15837': '313', '15836': '312',
  '15829': '321', '16664': '160', '16800': '171', '16517': '333', '16238': '370',
  '16666': '286', '15365': '193', '16638': '167', '15429': '396', '16444': '354',
  '16455': '371', '16482': '391', '16484': '392', '16483': '393', '16209': '358',
  '16234': '369', '16233': '379', '15722': '356', '16201': '357', '16422': '380',
  '16477': '320', '16478': '300', '16475': '169', '16474': '240', '16476': '232',
  '15716': '314', '15720': '318', '15719': '317', '15717': '315', '15718': '316',
  '15721': '319', '15188': '228', '15211': '179', '15186': '226', '15189': '229',
  '15184': '224', '15185': '225', '15183': '223', '15140': '206', '15143': '209',
  '15138': '204', '15139': '205', '15142': '208', '15137': '203', '15304': '248',
  '15300': '244', '15298': '242', '15299': '243', '15305': '249', '15303': '247',
  '15297': '241', '16424': '343', '16132': '347', '16431': '346', '16135': '350',
  '16426': '344', '16427': '348', '16429': '345', '16134': '349', '16421': '366',
  '16420': '365', '16473': '351', '16472': '352', '16423': '386', '16489': '263',
  '16498': '250', '16491': '265', '16496': '252', '16494': '266', '16499': '253',
  '16500': '255', '16493': '268', '16495': '269', '16502': '256', '16501': '254',
  '16497': '251', '16490': '264', '16232': '341', '16231': '162', '16259': '324',
  '16432': '294', '16433': '293', '16434': '257', '16435': '238', '16081': '296',
  '16436': '295', '15943': '262', '16086': '237', '16202': '359', '16479': '394',
  '16450': '389', '16451': '387', '16452': '388', '16453': '390', '16581': '220',
  '16580': '222', '16122': '340', '16569': '399', '16716': '361', '16512': '275',
  '16513': '276', '16511': '277'
};

const STOCK_MAP_STORAGE_KEY = 'mayfair_stock_mapping_v1';
const STOCK_ORDER_STORAGE_KEY = 'mayfair_stock_brand_order_v1';
const STOCK_HIDE_STORAGE_KEY = 'mayfair_stock_hidden_v1';
const STOCK_EFG_STORAGE_KEY = 'mayfair_stock_hide_efg_v1';

function loadStockCustomMapping() {
  try {
    const raw = localStorage.getItem(STOCK_MAP_STORAGE_KEY);
    const obj = raw ? JSON.parse(raw) : {};
    return obj && typeof obj === 'object' ? obj : {};
  } catch { return {}; }
}
function saveStockCustomMapping(obj) {
  const clean = (obj && typeof obj === 'object' && !Array.isArray(obj)) ? obj : {};
  try { localStorage.setItem(STOCK_MAP_STORAGE_KEY, JSON.stringify(clean)); } catch {}
  try { window.api?.saveStockMapping?.(clean); } catch {}
  scheduleFirebasePush('Stock Mapping');
}

(async function restoreStockMappingFromDiskIfNeeded() {
  try {
    const cur = loadStockCustomMapping();
    if (Object.keys(cur).length === 0 && window.api?.loadStockMapping) {
      const res = await window.api.loadStockMapping();
      if (res?.ok && res.map && Object.keys(res.map).length > 0) {
        localStorage.setItem(STOCK_MAP_STORAGE_KEY, JSON.stringify(res.map));
        if (typeof renderStockReport === 'function') renderStockReport();
      }
    }
  } catch {}
})();

function loadStockBrandOrder() {
  try {
    const raw = localStorage.getItem(STOCK_ORDER_STORAGE_KEY);
    const obj = raw ? JSON.parse(raw) : {};
    return obj && typeof obj === 'object' ? obj : {};
  } catch { return {}; }
}
function saveStockBrandOrder(obj) {
  try { localStorage.setItem(STOCK_ORDER_STORAGE_KEY, JSON.stringify(obj || {})); } catch {}
  scheduleFirebasePush('Stock Brand Order');
}

function loadStockHiddenKeys() {
  try {
    const raw = localStorage.getItem(STOCK_HIDE_STORAGE_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(arr) ? arr : []);
  } catch { return new Set(); }
}
function saveStockHiddenKeys(setObj) {
  try { localStorage.setItem(STOCK_HIDE_STORAGE_KEY, JSON.stringify(Array.from(setObj || []))); } catch {}
  scheduleFirebasePush('Stock Hidden Brands');
}

const STOCK_BRAND_CAT_STORAGE_KEY = 'mayfair_stock_brand_category_v1';

function loadStockBrandCategory() {
  try {
    const raw = JSON.parse(localStorage.getItem(STOCK_BRAND_CAT_STORAGE_KEY) || '{}');
    return raw && typeof raw === 'object' ? raw : {};
  } catch (_) {
    return {};
  }
}

function saveStockBrandCategory(map) {
  try {
    localStorage.setItem(STOCK_BRAND_CAT_STORAGE_KEY, JSON.stringify(map || {}));
    scheduleFirebasePush('Stock Brand Category');
  } catch (_) {}
}

function getStockCategoryFromBrand(brandName) {
  const u = String(brandName || '').trim().toUpperCase();
  const customCats = loadStockBrandCategory();
  if (customCats[u] && ['BAK', 'BIS', 'CONF', 'OTHER'].includes(customCats[u])) {
    return customCats[u];
  }
  if (['BAKED CROISSANT', 'MAYFAIR DELIGHT', 'HEARTS'].includes(u)) return 'BAK';
  if (['A1', 'BESTO', 'CAFE', 'CREMO', 'SPECIAL', 'WOW'].includes(u)) return 'BIS';
  if ([
    'CHASKA CANDY RS. 5', 'CHASKA', 'CREAMERS', 'FROOTO CANDY - RE. 1',
    'FROOTO CANDY - RS. 2', 'FROOTO CANDY RS. 5', 'FRUIT GALA',
    'MAYFAIR BUBBLE', 'MAYFAIR ECLAIRS', 'MILKO', 'RS:2 CANDY',
    'TIGER', 'WOBBLY'
  ].includes(u)) return 'CONF';

  if (u.includes('CROISSANT') || u.includes('HEARTS')) return 'BAK';
  if (u.includes('CREMO') || u.includes('SPECIAL') || u.includes('CAFE') || u.includes('BESTO') || u.includes('WOW') || u.includes('A1')) return 'BIS';
  if (u.includes('CANDY') || u.includes('FROOTO') || u.includes('MAYFAIR') || u.includes('TIGER') || u.includes('WOBBLY') || u.includes('CREAMERS') || u.includes('MILKO') || u.includes('GALA') || u.includes('CHASKA')) return 'CONF';
  return 'OTHER';
}

function getStockLastNumberFromBracket(txt) {
  const s = String(txt || '');
  const startPos = s.lastIndexOf('(');
  const endPos = s.lastIndexOf(')');
  if (startPos !== -1 && endPos > startPos) {
    const inside = s.slice(startPos + 1, endPos);
    const parts = inside.split(/x/i);
    if (parts.length > 0) {
      const n = parseFloat(parts[parts.length - 1].trim());
      if (!Number.isNaN(n) && n > 0) return n;
    }
  }
  return 12;
}

function getStockMappingLookup() {
  const custom = loadStockCustomMapping(); // matCode -> skuCode
  const matToSku = { ...STOCK_MAT_TO_SKU_BUILTIN };
  for (const [mat, sku] of Object.entries(custom)) {
    if (mat && sku) matToSku[String(mat).trim()] = String(sku).trim();
  }
  const skuToMat = {};
  const skuToMats = {};
  for (const [mat, sku] of Object.entries(matToSku)) {
    const s = String(sku || '').trim();
    const m = String(mat || '').trim();
    if (!s || !m) continue;
    if (!skuToMat[s]) skuToMat[s] = m;
    if (!skuToMats[s]) skuToMats[s] = [];
    if (!skuToMats[s].includes(m)) skuToMats[s].push(m);
  }
  return { matToSku, skuToMat, skuToMats, custom };
}

function detectStockBrandFromProductName(prodName) {
  const u = String(prodName || '').toUpperCase();
  if (u.includes('HEARTS')) return 'HEARTS';
  if (u.includes('CROISSANT')) return 'BAKED CROISSANT';
  if (u.includes('SPECIAL')) return 'SPECIAL';
  if (u.includes('CAFE')) return 'CAFE';
  if (u.includes('BESTO')) return 'BESTO';
  if (u.includes('CREMO')) return 'CREMO';
  if (u.includes('WOW')) return 'WOW';
  if (u.includes('FRUIT GALA')) return 'FRUIT GALA';
  if (u.includes('MAYFAIR')) return 'MAYFAIR BUBBLE';
  if (u.includes('TIGER')) return 'TIGER';
  if (u.includes('WOBBLY')) return 'WOBBLY';
  if (u.includes('CHASKA')) return 'CHASKA';
  if (u.includes('MILKO')) return 'MILKO';
  return 'OTHER BRANDS';
}

function computeStockReport() {
  const stockRows = state.bookingData?.stockDataRows || [];
  const dispRows = state.bookingData?.stockDispatchRows || [];
  const { matToSku, skuToMats } = getStockMappingLookup();

  const dispDict = {};
  const dispBySku = {};
  let rawDispTotal = 0;
  for (const d of dispRows) {
    const mat = String(d.matCode || '').trim();
    if (!mat) continue;
    const qty = Number(d.dispQty) || 0;
    rawDispTotal += qty;
    dispDict[mat] = (dispDict[mat] || 0) + qty;
    const targetSku = matToSku[mat] || `M-${mat}`;
    dispBySku[targetSku] = (dispBySku[targetSku] || 0) + qty;
  }

  const brandDict = {};
  const brandOrderList = [];
  const ensureBrand = (b) => {
    if (!brandDict[b]) {
      brandDict[b] = {};
      brandOrderList.push(b);
    }
    return brandDict[b];
  };

  for (const r of stockRows) {
    const b = r.brand || 'OTHER BRANDS';
    const sku = String(r.skuCode || '').trim();
    if (!sku) continue;
    const bMap = ensureBrand(b);
    if (!bMap[sku]) {
      bMap[sku] = { prodName: r.prodName || '', ctn: r.ctn || 0, box: r.box || 0 };
    } else {
      bMap[sku].ctn += r.ctn || 0;
      bMap[sku].box += r.box || 0;
    }
  }

  // Dispatch items not in Stock_Data
  const missingList = [];
  const seenMissing = new Set();
  for (const d of dispRows) {
    const mat = String(d.matCode || '').trim();
    if (!mat) continue;
    const mappedSku = matToSku[mat] || '';
    const targetSku = mappedSku || `M-${mat}`;

    let foundInStock = false;
    for (const b of brandOrderList) {
      if (brandDict[b][targetSku]) {
        foundInStock = true;
        break;
      }
    }
    if (!foundInStock) {
      const detBrand = detectStockBrandFromProductName(d.prodName);
      const bMap = ensureBrand(detBrand);
      if (!bMap[targetSku]) {
        bMap[targetSku] = { prodName: d.prodName || '', ctn: 0, box: 0 };
      }
    }

    if (!mappedSku && !seenMissing.has(mat)) {
      seenMissing.add(mat);
      missingList.push({
        matCode: mat,
        prodName: d.prodName || '',
        dispQty: dispDict[mat] || 0
      });
    }
  }

  // Custom Brand Order + Category Sorting (BAK -> BIS -> CONF -> OTHER)
  const customOrder = loadStockBrandOrder();
  const sortedBrands = [];
  const addedBrands = new Set();

  const ranked = brandOrderList
    .filter((b) => customOrder[b.toUpperCase()] !== undefined && customOrder[b.toUpperCase()] !== '')
    .sort((a, b) => Number(customOrder[a.toUpperCase()]) - Number(customOrder[b.toUpperCase()]));

  for (const b of ranked) {
    if (!addedBrands.has(b)) { sortedBrands.push(b); addedBrands.add(b); }
  }
  for (const cat of ['BAK', 'BIS', 'CONF', 'OTHER']) {
    for (const b of brandOrderList) {
      if (!addedBrands.has(b) && getStockCategoryFromBrand(b) === cat) {
        sortedBrands.push(b);
        addedBrands.add(b);
      }
    }
  }

  const reportRows = [];
  const catTotals = {
    BAK: { name: 'BAKERY TOTAL', ctn: 0, box: 0, disp: 0, total: 0, hasRows: false },
    BIS: { name: 'BISCUITS TOTAL', ctn: 0, box: 0, disp: 0, total: 0, hasRows: false },
    CONF: { name: 'CONFECTIONERY TOTAL', ctn: 0, box: 0, disp: 0, total: 0, hasRows: false },
    OTHER: { name: 'OTHER BRANDS TOTAL', ctn: 0, box: 0, disp: 0, total: 0, hasRows: false }
  };

  for (const b of sortedBrands) {
    const skus = brandDict[b];
    let bCtn = 0, bBox = 0, bDisp = 0, bTotal = 0;
    for (const [sKey, info] of Object.entries(skus)) {
      const isUnmatched = sKey.startsWith('M-');
      const dispSku = isUnmatched ? sKey.slice(2) : sKey;
      const mappedMats = isUnmatched ? [dispSku] : (skuToMats[sKey] || []);
      const dispQty = dispBySku[sKey] || 0;
      const ctnSize = getStockLastNumberFromBracket(info.prodName);
      const totalQty = info.ctn + (info.box / ctnSize) + dispQty;

      reportRows.push({
        type: 'sku',
        hideKey: `SKU|${dispSku}`,
        brand: b,
        skuCode: dispSku,
        prodName: info.prodName,
        ctn: info.ctn,
        box: info.box,
        disp: dispQty,
        total: totalQty,
        isUnmatched,
        mappedMats
      });

      bCtn += info.ctn;
      bBox += info.box;
      bDisp += dispQty;
      bTotal += totalQty;
    }

    const totalLabel = `${b} - Total:`;
    reportRows.push({
      type: 'brand_total',
      hideKey: `TOTAL|${totalLabel.toUpperCase()}`,
      brand: '',
      skuCode: totalLabel,
      prodName: '',
      ctn: bCtn,
      box: bBox,
      disp: bDisp,
      total: bTotal
    });

    const cat = getStockCategoryFromBrand(b);
    catTotals[cat].ctn += bCtn;
    catTotals[cat].box += bBox;
    catTotals[cat].disp += bDisp;
    catTotals[cat].total += bTotal;
    catTotals[cat].hasRows = true;
  }

  let grand = { ctn: 0, box: 0, disp: 0, total: 0 };
  for (const cat of ['BAK', 'BIS', 'CONF', 'OTHER']) {
    const c = catTotals[cat];
    if (!c.hasRows) continue;
    reportRows.push({
      type: 'cat_total',
      hideKey: `TOTAL|${c.name}`,
      brand: '',
      skuCode: c.name,
      prodName: '',
      ctn: c.ctn,
      box: c.box,
      disp: c.disp,
      total: c.total
    });
    grand.ctn += c.ctn;
    grand.box += c.box;
    grand.disp += c.disp;
    grand.total += c.total;
  }

  return { reportRows, grand, rawDispTotal, missingList, sortedBrands, stockRowsCount: stockRows.length, dispRowsCount: dispRows.length };
}

function renderStockReport() {
  const tbody = $('stockReportBody');
  const tfoot = $('stockReportFoot');
  if (!tbody || !tfoot) return;

  const hideEfg = localStorage.getItem(STOCK_EFG_STORAGE_KEY) === '1';
  $('stockReportTable')?.classList.toggle('hide-efg', hideEfg);

  const data = computeStockReport();
  const hiddenKeys = loadStockHiddenKeys();

  if ($('srTotalCtn')) $('srTotalCtn').textContent = fmt(data.grand.ctn, 2);
  if ($('srTotalBox')) $('srTotalBox').textContent = fmt(data.grand.box, 2);
  if ($('srTotalDisp')) $('srTotalDisp').textContent = fmt(data.grand.disp, 2);
  if ($('srGrandTotal')) $('srGrandTotal').textContent = fmt(data.grand.total, 2);
  if ($('srStockMeta')) $('srStockMeta').textContent = `Stock_Data: ${data.stockRowsCount.toLocaleString()} rows`;
  if ($('srDispMeta')) {
    const diff = data.rawDispTotal - data.grand.disp;
    const diffTxt = Math.abs(diff) > 0.01 ? ` • ⚠ Diff: ${fmt(diff, 2)}` : ' • ✓ 100% Match';
    $('srDispMeta').textContent = `TODAY_DISPATCH: ${data.dispRowsCount.toLocaleString()} rows (${fmt(data.rawDispTotal, 2)})${diffTxt}`;
  }
  if ($('srMissingMeta')) $('srMissingMeta').textContent = `Missing Codes: ${data.missingList.length}`;
  if ($('srMissingCountBadge')) $('srMissingCountBadge').textContent = `${data.missingList.length} Missing`;

  const visibleSkuCount = data.reportRows.filter((r) => r.type === 'sku' && !hiddenKeys.has(r.hideKey)).length;
  if ($('srTableMeta')) $('srTableMeta').textContent = `${visibleSkuCount} SKUs | ${data.sortedBrands.length} Brands`;

  if (data.stockRowsCount === 0 && data.dispRowsCount === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="left">Upar <strong>Upload Stock_Data</strong> aur <strong>Upload TODAY_DISPATCH</strong> buttons se Excel files upload karein.</td></tr>';
    tfoot.innerHTML = '';
  } else {
    tbody.innerHTML = data.reportRows
      .filter((r) => !hiddenKeys.has(r.hideKey))
      .map((r) => {
        const rowCls = r.type === 'brand_total'
          ? 'sr-brand-total-row'
          : (r.type === 'cat_total' ? 'sr-cat-total-row' : (r.isUnmatched ? 'sr-unmatched-row' : ''));
        return `
          <tr class="${rowCls}">
            <td class="left">${r.brand}</td>
            <td class="${r.isUnmatched ? 'sr-sku-cell' : ''}" title="${r.mappedMats && r.mappedMats.length ? 'Mapped MatCode(s): ' + r.mappedMats.join(', ') : ''}">${r.skuCode}</td>
            <td class="left">${r.prodName}</td>
            <td class="col-efg">${fmt(r.ctn, 2)}</td>
            <td class="col-efg">${fmt(r.box, 2)}</td>
            <td class="col-efg">${fmt(r.disp, 2)}</td>
            <td><strong>${fmt(r.total, 2)}</strong></td>
          </tr>
        `;
      }).join('');

    tfoot.innerHTML = `
      <tr class="grand-total-row">
        <td class="left"></td>
        <td>GRAND TOTAL</td>
        <td class="left"></td>
        <td class="col-efg">${fmt(data.grand.ctn, 2)}</td>
        <td class="col-efg">${fmt(data.grand.box, 2)}</td>
        <td class="col-efg">${fmt(data.grand.disp, 2)}</td>
        <td>${fmt(data.grand.total, 2)}</td>
      </tr>
    `;
  }

  const mBody = $('stockMissingBody');
  const mFoot = $('stockMissingFoot');
  if (mBody && mFoot) {
    const hiddenDispRows = data.reportRows.filter((r) => r.type === 'sku' && hiddenKeys.has(r.hideKey) && r.disp > 0);
    const hiddenDispNote = hiddenDispRows.length
      ? hiddenDispRows.map((h) => `<tr class="sr-missing-row"><td><strong>HIDDEN ${h.skuCode}</strong></td><td class="left">${h.prodName} (Hidden row — Manage Hide se unhide karein)</td><td>${fmt(h.disp, 2)}</td><td>⚠</td></tr>`).join('')
      : '';
    if (data.missingList.length === 0) {
      mBody.innerHTML = hiddenDispNote || '<tr><td colspan="4" class="left">Koi Missing Material Code nahi hai — sab dispatch codes mapped hain!</td></tr>';
      mFoot.innerHTML = '';
    } else {
      const mTotal = data.missingList.reduce((s, m) => s + m.dispQty, 0);
      mBody.innerHTML = data.missingList.map((m) => `
        <tr class="sr-missing-row">
          <td><strong>${m.matCode}</strong></td>
          <td class="left">${m.prodName}</td>
          <td>${fmt(m.dispQty, 2)}</td>
          <td><button type="button" class="btn btn-primary btn-xs btn-quick-map-mat" data-mat="${m.matCode}">Map SKU</button></td>
        </tr>
      `).join('');
      mFoot.innerHTML = `
        <tr class="sr-missing-total-row">
          <td></td>
          <td class="left">Total:</td>
          <td>${fmt(mTotal, 2)}</td>
          <td></td>
        </tr>
      `;
      mBody.querySelectorAll('.btn-quick-map-mat').forEach((btn) => {
        btn.addEventListener('click', () => openStockMappingModal(btn.dataset.mat || ''));
      });
    }
  }
}

let srMapActiveTab = 'unmapped';

function normalizeSkuTextForMatch(str) {
  return String(str || '')
    .toUpperCase()
    .replace(/RS\.\s*/g, 'RS')
    .replace(/RE\.\s*/g, 'RE')
    .replace(/STRW/g, 'STRAWBERRY')
    .replace(/CHOC\b/g, 'CHOCOLATE')
    .replace(/G\.APPLE/g, 'GREEN APPLE')
    .replace(/B\.CURRANT/g, 'BLACKCURRANT')
    .replace(/\bSP\b/g, 'SPECIAL')
    .replace(/\bHR\b/g, 'HALF ROLL')
    .replace(/\bJR\b/g, 'JAR')
    .replace(/[^A-Z0-9]+/g, ' ')
    .trim();
}

function scoreSkuMatch(matName, stockName) {
  const a = normalizeSkuTextForMatch(matName);
  const b = normalizeSkuTextForMatch(stockName);
  if (!a || !b) return 0;
  if (a === b) return 100;

  const packA = (a.match(/\b\d+X\d+(?:X\d+)?\b/g) || []).join(',');
  const packB = (b.match(/\b\d+X\d+(?:X\d+)?\b/g) || []).join(',');
  const rsA = (a.match(/\bR[SE]\d+\b/g) || []).join(',');
  const rsB = (b.match(/\bR[SE]\d+\b/g) || []).join(',');

  const tokA = new Set(a.split(/\s+/).filter((t) => t.length > 1));
  const tokB = new Set(b.split(/\s+/).filter((t) => t.length > 1));
  let inter = 0;
  tokA.forEach((t) => { if (tokB.has(t)) inter += 1; });
  const union = new Set([...tokA, ...tokB]).size || 1;
  let score = (inter / union) * 80;

  if (packA && packB) score += (packA === packB ? 15 : -15);
  if (rsA && rsB) score += (rsA === rsB ? 10 : -15);

  return Math.max(0, Math.min(99, Math.round(score)));
}

function buildStockMappingRowsData() {
  const stockRows = state.bookingData?.stockDataRows || [];
  const dispRows = state.bookingData?.stockDispatchRows || [];
  const { matToSku, custom, builtin } = getStockMappingLookup();

  const stockSkuMap = new Map();
  for (const r of stockRows) {
    const sku = String(r.skuCode || '').trim();
    if (!sku) continue;
    if (!stockSkuMap.has(sku)) {
      stockSkuMap.set(sku, {
        skuCode: sku,
        prodName: String(r.prodName || '').trim(),
        brand: String(r.brand || '').trim()
      });
    }
  }
  const stockList = Array.from(stockSkuMap.values()).sort((a, b) => a.prodName.localeCompare(b.prodName));

  const matMap = new Map();
  for (const d of dispRows) {
    const mat = String(d.matCode || '').trim();
    if (!mat) continue;
    if (!matMap.has(mat)) {
      matMap.set(mat, {
        matCode: mat,
        dispName: String(d.prodName || '').trim()
      });
    }
  }
  for (const mat of Object.keys(custom)) {
    if (!matMap.has(mat)) {
      matMap.set(mat, { matCode: mat, dispName: '(Custom Entry)' });
    }
  }

  const items = [];
  for (const m of matMap.values()) {
    const customSku = custom[m.matCode] || '';
    const builtinSku = (builtin && builtin[m.matCode]) || '';
    const mappedSku = customSku || builtinSku || matToSku[m.matCode] || '';
    const inStock = mappedSku ? stockSkuMap.has(mappedSku) : false;
    const isMapped = Boolean(mappedSku && (customSku || builtinSku || inStock));

    let best = { skuCode: '', prodName: '', score: 0 };
    if (!isMapped && stockList.length && m.dispName) {
      for (const s of stockList) {
        const sc = scoreSkuMatch(m.dispName, s.prodName);
        if (sc > best.score) best = { skuCode: s.skuCode, prodName: s.prodName, score: sc };
      }
    } else if (mappedSku && stockSkuMap.has(mappedSku)) {
      const s = stockSkuMap.get(mappedSku);
      best = { skuCode: s.skuCode, prodName: s.prodName, score: 100 };
    }

    items.push({
      matCode: m.matCode,
      dispName: m.dispName,
      mappedSku,
      source: customSku ? 'Custom' : (builtinSku ? 'Built-in' : 'Unmapped'),
      isMapped,
      suggestedSku: best.skuCode,
      suggestedName: best.prodName,
      score: best.score
    });
  }

  items.sort((a, b) => {
    if (a.isMapped !== b.isMapped) return a.isMapped ? 1 : -1;
    return b.score - a.score || a.dispName.localeCompare(b.dispName);
  });

  return { items, stockList };
}

function renderStockMappingManager() {
  const tbody = $('srMappingListBody');
  if (!tbody) return;
  const { items, stockList } = buildStockMappingRowsData();
  const q = ($('srMapSearchInput')?.value || '').trim().toLowerCase();

  const unmappedCount = items.filter((x) => !x.isMapped).length;
  const mappedCount = items.filter((x) => x.isMapped).length;

  if ($('srMapTabUnmapped')) {
    $('srMapTabUnmapped').textContent = `🔍 Unmapped (${unmappedCount})`;
    $('srMapTabUnmapped').className = srMapActiveTab === 'unmapped' ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm';
  }
  if ($('srMapTabMapped')) {
    $('srMapTabMapped').textContent = `✅ Mapped (${mappedCount})`;
    $('srMapTabMapped').className = srMapActiveTab === 'mapped' ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm';
  }
  if ($('srMapTabAll')) {
    $('srMapTabAll').textContent = `All (${items.length})`;
    $('srMapTabAll').className = srMapActiveTab === 'all' ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm';
  }

  let list = items;
  if (srMapActiveTab === 'unmapped') list = items.filter((x) => !x.isMapped);
  else if (srMapActiveTab === 'mapped') list = items.filter((x) => x.isMapped);

  if (q) {
    list = list.filter((x) =>
      `${x.matCode} ${x.dispName} ${x.mappedSku} ${x.suggestedSku} ${x.suggestedName}`.toLowerCase().includes(q)
    );
  }

  const highCount = items.filter((x) => !x.isMapped && x.suggestedSku && x.score >= 80).length;
  if ($('btnAutoMapAllHigh')) {
    $('btnAutoMapAllHigh').textContent = `⚡ Map All Auto-Matched (${highCount})`;
    $('btnAutoMapAllHigh').disabled = highCount === 0;
  }

  if (!list.length) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:24px;color:var(--text-muted);">Koi item nahi mila.</td></tr>';
    return;
  }

  const optionsHtmlCache = new Map();
  const buildSelectOpts = (selectedSku) => {
    const key = selectedSku || '__NONE__';
    if (optionsHtmlCache.has(key)) return optionsHtmlCache.get(key);
    const html = '<option value="">-- Select Stock SKU --</option>' + stockList.map((s) => {
      const sel = s.skuCode === selectedSku ? 'selected' : '';
      return `<option value="${s.skuCode.replace(/"/g, '&quot;')}" ${sel}>${s.skuCode} — ${s.prodName.replace(/</g, '&lt;')}</option>`;
    }).join('');
    optionsHtmlCache.set(key, html);
    return html;
  };

  tbody.innerHTML = list.map((it) => {
    const chosenSku = it.isMapped ? it.mappedSku : it.suggestedSku;
    const badgeColor = it.score >= 80 ? '#16a34a' : (it.score >= 55 ? '#d97706' : '#dc2626');
    const matchBadge = it.isMapped
      ? '<span style="color:#16a34a;font-weight:700;">100%</span>'
      : (it.suggestedSku ? `<span style="color:${badgeColor};font-weight:700;">${it.score}%</span>` : '<span style="color:var(--text-muted);">-</span>');

    const statusBadge = it.source === 'Custom'
      ? '<span style="background:rgba(37,99,235,0.12);color:#2563eb;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;">Custom</span>'
      : (it.source === 'Built-in'
        ? '<span style="background:rgba(5,150,105,0.12);color:#059669;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;">Built-in</span>'
        : '<span style="background:rgba(220,38,38,0.12);color:#dc2626;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;">Unmapped</span>');

    const actionBtn = it.source === 'Custom'
      ? `<button type="button" class="btn btn-secondary btn-xs btn-sr-unmap" data-mat="${it.matCode}" style="color:#dc2626;border-color:rgba(220,38,38,0.35);font-weight:700;">🔓 Unmap</button>`
      : (it.source === 'Built-in'
        ? `<button type="button" class="btn btn-secondary btn-xs btn-sr-map" data-mat="${it.matCode}" title="Override built-in">🔄 Update</button>`
        : `<button type="button" class="btn btn-primary btn-xs btn-sr-map" data-mat="${it.matCode}" style="font-weight:700;">✅ Map</button>`);

    return `
      <tr data-mat="${it.matCode}">
        <td>
          <div style="font-family:monospace;font-weight:800;color:#2563eb;">${it.matCode}</div>
          <div style="font-size:11.5px;">${it.dispName || '-'}</div>
        </td>
        <td>
          <select class="sr-map-sku-select" data-mat="${it.matCode}" style="width:100%;max-width:340px;height:30px;font-size:11.5px;padding:0 6px;border-radius:6px;border:1px solid var(--border);background:var(--bg);color:var(--text);">
            ${buildSelectOpts(chosenSku)}
          </select>
        </td>
        <td style="text-align:center;">${matchBadge}</td>
        <td style="text-align:center;">${statusBadge}</td>
        <td style="text-align:center;">${actionBtn}</td>
      </tr>
    `;
  }).join('');
}

function openStockMappingModal(prefillMat = '') {
  const modal = $('stockMappingModal');
  if (!modal) return;
  if ($('srMapMatInput')) $('srMapMatInput').value = prefillMat;
  if ($('srMapSkuInput')) $('srMapSkuInput').value = '';
  if (prefillMat && $('srMapSearchInput')) {
    $('srMapSearchInput').value = prefillMat;
    srMapActiveTab = 'unmapped';
  }
  renderStockMappingManager();
  modal.classList.remove('hidden');
  if (prefillMat && $('srMapSkuInput')) $('srMapSkuInput').focus();
}

function openStockBrandOrderModal() {
  const modal = $('stockBrandOrderModal');
  const listEl = $('srBrandOrderList');
  if (!modal || !listEl) return;
  const data = computeStockReport();
  const savedOrd = loadStockBrandOrder();
  const brands = Array.from(new Set([...data.sortedBrands, ...Object.keys(savedOrd)]));
  listEl.innerHTML = brands.map((b) => {
    const val = savedOrd[b.toUpperCase()] !== undefined ? savedOrd[b.toUpperCase()] : '';
    return `
      <div class="sr-brand-ord-row" data-brand="${b.replace(/"/g, '&quot;')}">
        <span class="new-brand-name">${b}</span>
        <input type="number" min="1" step="1" class="sr-brand-ord-inp" value="${val}" placeholder="Rank" />
      </div>
    `;
  }).join('');
  modal.classList.remove('hidden');
}

function renderStockBrandCatList() {
  const listEl = $('srBrandCatList');
  const badgeEl = $('srBrandCatOtherBadge');
  if (!listEl) return;
  const data = computeStockReport();
  const q = ($('srBrandCatSearch')?.value || '').trim().toLowerCase();
  const allBrands = Array.from(new Set([...data.sortedBrands, ...Object.keys(loadStockBrandCategory())]));

  const rows = allBrands.map((b) => ({
    brand: b,
    cat: getStockCategoryFromBrand(b)
  }));
  const otherCount = rows.filter((r) => r.cat === 'OTHER').length;
  if (badgeEl) {
    badgeEl.textContent = otherCount > 0 ? `${otherCount} in OTHER` : 'All Mapped ✓';
    badgeEl.style.background = otherCount > 0 ? '#fee2e2' : '#dcfce7';
    badgeEl.style.color = otherCount > 0 ? '#991b1b' : '#166534';
  }

  // Sort OTHER brands FIRST so user sees unassigned brands immediately
  rows.sort((a, b) => {
    if ((a.cat === 'OTHER') !== (b.cat === 'OTHER')) return a.cat === 'OTHER' ? -1 : 1;
    return a.brand.localeCompare(b.brand);
  });

  listEl.innerHTML = rows
    .filter((r) => !q || r.brand.toLowerCase().includes(q))
    .map((r) => {
      const warn = r.cat === 'OTHER' ? ' <span style="font-size:11px;font-weight:700;color:#b91c1c;background:#fee2e2;padding:2px 6px;border-radius:6px;margin-left:6px;">OTHER</span>' : '';
      return `
        <div class="sr-brand-ord-row sr-brand-cat-row" data-brand="${r.brand.replace(/"/g, '&quot;')}">
          <span class="new-brand-name">${r.brand}${warn}</span>
          <select class="sr-brand-cat-sel" style="padding:6px 10px;border:1px solid var(--border);border-radius:8px;background:var(--bg);color:var(--text);font-weight:600;">
            <option value="BAK" ${r.cat === 'BAK' ? 'selected' : ''}>BAKERY (BAK)</option>
            <option value="BIS" ${r.cat === 'BIS' ? 'selected' : ''}>BISCUITS (BIS)</option>
            <option value="CONF" ${r.cat === 'CONF' ? 'selected' : ''}>CONFECTIONERY (CONF)</option>
            <option value="OTHER" ${r.cat === 'OTHER' ? 'selected' : ''}>OTHER</option>
          </select>
        </div>
      `;
    }).join('');
}

function openStockBrandCatModal() {
  const modal = $('stockBrandCatModal');
  if (!modal) return;
  if ($('srBrandCatSearch')) $('srBrandCatSearch').value = '';
  renderStockBrandCatList();
  modal.classList.remove('hidden');
}

function openStockHideModal() {
  const modal = $('stockHideModal');
  const listEl = $('srHideCheckList');
  if (!modal || !listEl) return;
  const data = computeStockReport();
  const hidden = loadStockHiddenKeys();
  const renderList = () => {
    const q = ($('srHideSearchInput')?.value || '').trim().toLowerCase();
    listEl.innerHTML = data.reportRows
      .filter((r) => !q || `${r.brand} ${r.skuCode} ${r.prodName}`.toLowerCase().includes(q))
      .map((r) => {
        const label = r.type === 'sku' ? `${r.brand} | SKU ${r.skuCode} — ${r.prodName}` : `[TOTAL] ${r.skuCode}`;
        const checked = hidden.has(r.hideKey) ? 'checked' : '';
        return `
          <label class="sr-hide-item">
            <input type="checkbox" class="sr-hide-chk" data-key="${r.hideKey.replace(/"/g, '&quot;')}" ${checked} />
            <span>${label}</span>
          </label>
        `;
      }).join('');
  };
  if ($('srHideSearchInput')) {
    $('srHideSearchInput').value = '';
    $('srHideSearchInput').oninput = renderList;
  }
  renderList();
  modal.classList.remove('hidden');
}


// ==================== EXCEL-STYLE DRAG-TO-RESIZE COLUMNS ====================
function initColumnResizers() {
  const COL_STORAGE_KEY = 'mayfair_col_widths_v1';
  const tableSelector = '#brandTable, #dsrSummaryTable, #dsrDivisionTable, #skuTable, #zeroShopTable, #zeroDsrTable, #zeroBrandTable, #dashTopBrandsTable, #kpiReportTable, #todayPlanTable, #tpTsePlanTable, #stockReportTable, #stockMissingTable, #priceStructureTable';

  let savedWidths = {};
  try {
    savedWidths = JSON.parse(localStorage.getItem(COL_STORAGE_KEY) || '{}') || {};
  } catch {
    savedWidths = {};
  }
  const persistWidths = () => {
    try { localStorage.setItem(COL_STORAGE_KEY, JSON.stringify(savedWidths)); } catch {}
  };

  const getHeaderRow = (table) => {
    const headerRows = Array.from(table.querySelectorAll('thead tr'));
    return headerRows.length > 0 ? headerRows[headerRows.length - 1] : null;
  };

  const applySavedWidthsToTable = (table) => {
    if (!table || !table.id) return;
    const tblMap = savedWidths[table.id] || {};
    const targetRow = getHeaderRow(table);
    if (!targetRow) return;
    const ths = Array.from(targetRow.children);
    let hasCustom = false;
    let totalW = 0;
    const isHiddenCol = (th) => (
      (th.classList.contains('col-efg') && !!th.closest('.hide-efg')) ||
      (th.classList.contains('ps-col-margin') && !!th.closest('.ps-hide-margins')) ||
      getComputedStyle(th).display === 'none'
    );
    ths.forEach((th, idx) => {
      const w = tblMap[idx];
      if (w) {
        th.style.width = `${w}px`;
        th.style.minWidth = `${w}px`;
        th.style.maxWidth = `${w}px`;
        hasCustom = true;
        if (!isHiddenCol(th)) {
          totalW += Number(w);
        }
      } else {
        th.style.width = '';
        th.style.minWidth = '';
        th.style.maxWidth = '';
      }
    });
    if (hasCustom) {
      table.style.tableLayout = 'fixed';
      table.style.minWidth = '0px';
      table.style.maxWidth = 'none';
      table.style.width = `${Math.max(totalW, 100)}px`;
    } else {
      table.style.tableLayout = '';
      table.style.minWidth = '';
      table.style.maxWidth = '';
      table.style.width = '';
    }
  };

  const makeResizerHandle = (table, targetRow, getTargetColIdx) => {
    const handle = document.createElement('span');
    handle.className = 'col-resizer';
    handle.title = 'Drag to resize column (Double-click to reset)';
    handle.addEventListener('click', (e) => e.stopPropagation());
    handle.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (savedWidths[table.id]) {
        delete savedWidths[table.id];
        persistWidths();
        applySavedWidthsToTable(table);
        showToast('Column widths default par reset ho gayin!');
      }
    });
    handle.addEventListener('mousedown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      const ths = Array.from(targetRow.children);
      if (!savedWidths[table.id]) savedWidths[table.id] = {};
      ths.forEach((colTh, idx) => {
        if (!savedWidths[table.id][idx] && getComputedStyle(colTh).display !== 'none') {
          savedWidths[table.id][idx] = Math.max(52, Math.round(colTh.getBoundingClientRect().width));
        }
      });
      const colIdx = getTargetColIdx();
      if (colIdx < 0 || colIdx >= ths.length) return;
      const startX = e.clientX;
      const startW = savedWidths[table.id][colIdx] || Math.max(52, Math.round(ths[colIdx].getBoundingClientRect().width));
      handle.classList.add('resizing');

      const onMove = (mv) => {
        const newW = Math.max(48, Math.round(startW + (mv.clientX - startX)));
        savedWidths[table.id][colIdx] = newW;
        applySavedWidthsToTable(table);
      };
      const onUp = () => {
        handle.classList.remove('resizing');
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('mouseup', onUp);
        persistWidths();
      };
      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
    });
    return handle;
  };

  const attachHandlesToTable = (table) => {
    if (!table || !table.id) return;
    const headerRows = Array.from(table.querySelectorAll('thead tr'));
    const targetRow = headerRows.length > 0 ? headerRows[headerRows.length - 1] : null;
    if (!targetRow) return;

    Array.from(targetRow.children).forEach((th, colIdx) => {
      if (th.querySelector('.col-resizer')) return;
      th.appendChild(makeResizerHandle(table, targetRow, () => colIdx));
    });

    if (headerRows.length > 1) {
      const topRow = headerRows[0];
      Array.from(topRow.children).forEach((topTh) => {
        if (topTh.querySelector('.col-resizer')) return;
        topTh.appendChild(makeResizerHandle(table, targetRow, () => {
          const topCells = Array.from(topRow.children);
          const botCells = Array.from(targetRow.children);
          let visTarget = 0;
          for (const c of topCells) {
            if (getComputedStyle(c).display === 'none') continue;
            visTarget += Math.max(1, c.colSpan || 1);
            if (c === topTh) break;
          }
          let seenVis = 0;
          for (let i = 0; i < botCells.length; i++) {
            if (getComputedStyle(botCells[i]).display === 'none') continue;
            seenVis++;
            if (seenVis === visTarget) return i;
          }
          return -1;
        }));
      });
    }
    applySavedWidthsToTable(table);
  };

  const refreshAll = () => {
    document.querySelectorAll(tableSelector).forEach(attachHandlesToTable);
  };
  refreshAll();

  const obs = new MutationObserver(() => refreshAll());
  obs.observe(document.body, { childList: true, subtree: true });
}

initColumnResizers();


// ==================== PRICE STRUCTURE & NET MARGIN ENGINE ====================
const PS_STORAGE_KEY = 'mayfair_price_structure_v1';

const PS_DEFAULT_DATA = [
  { div: 'BAKERY', divTitle: '1. BAKERY DIVISION', bg: '#e3f2fd', fg: '#0d47a1', group: 'Mayfair Hearts Group', sku: '183', desc: 'MAYFAIR HEARTS RS.10 (1X24X12)', wt: '10.0G', retTO: 2.46, wsTO: 2.46, displayTP: 228.48, invTPExcl: 187.35, fixedGst: 31.6, isBakery: true, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'BAKERY', divTitle: '1. BAKERY DIVISION', bg: '#e3f2fd', fg: '#0d47a1', group: 'Mayfair Hearts Group', sku: '342', desc: 'MAYFAIR HEARTS RS.20 (2X12X12)', wt: '11.0G', retTO: 2.46, wsTO: 2.46, displayTP: 228.6, invTPExcl: 187.35, fixedGst: 31.6, isBakery: true, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'BAKERY', divTitle: '1. BAKERY DIVISION', bg: '#e3f2fd', fg: '#0d47a1', group: 'Mayfair Hearts Group', sku: '403', desc: 'MAYFAIR HEARTS RS. 50 (6X12X12)', wt: '7.0G', retTO: 0, wsTO: 0, displayTP: 571.43, invTPExcl: 468.38, fixedGst: 79.04, isBakery: true, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'BAKERY', divTitle: '1. BAKERY DIVISION', bg: '#e3f2fd', fg: '#0d47a1', group: 'Mayfair Delight & Baked Croissant Group', sku: '404', desc: 'MAYFAIR DELIGHT (CHOCO) RS.50 (1X6X12)', wt: '38.0G', retTO: 0, wsTO: 0, displayTP: 285.6, invTPExcl: 234.19, fixedGst: 40.04, isBakery: true, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'BAKERY', divTitle: '1. BAKERY DIVISION', bg: '#e3f2fd', fg: '#0d47a1', group: 'Mayfair Delight & Baked Croissant Group', sku: '419', desc: 'MAYFAIR DELIGHT (CINNAMON) RS.50 (1X6X12)', wt: '38.0G', retTO: 0, wsTO: 0, displayTP: 285.6, invTPExcl: 234.19, fixedGst: 40.04, isBakery: true, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'BAKERY', divTitle: '1. BAKERY DIVISION', bg: '#e3f2fd', fg: '#0d47a1', group: 'Mayfair Delight & Baked Croissant Group', sku: '420', desc: 'MAYFAIR DELIGHT (CHOCO) RS.100 (1X5X12)', wt: '75.0G', retTO: 0, wsTO: 0, displayTP: 476.19, invTPExcl: 390.32, fixedGst: 66.35, isBakery: true, customUnitMRP: 0, customPackPcs: 0 },

  { div: 'BISCUITS', divTitle: '2. BISCUITS DIVISION', bg: '#fff3e0', fg: '#e65100', group: 'Mayfair Bliss (Chunk) Group (Rs. 20 & Rs. 40)', sku: '421', desc: 'MAYFAIR BLISS (CHUNK) RS.20 (4X16X18)', wt: '18.0G', retTO: 5, wsTO: 5, displayTP: 304.76, invTPExcl: 255.95, fixedGst: 48.81, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'BISCUITS', divTitle: '2. BISCUITS DIVISION', bg: '#fff3e0', fg: '#e65100', group: 'Mayfair Bliss (Chunk) Group (Rs. 20 & Rs. 40)', sku: '422', desc: 'MAYFAIR BLISS (CHUNK) RS.40 (8X8X18)', wt: '36.0G', retTO: 5, wsTO: 15, displayTP: 304.76, invTPExcl: 255.95, fixedGst: 48.81, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'BISCUITS', divTitle: '2. BISCUITS DIVISION', bg: '#fff3e0', fg: '#e65100', group: 'Mayfair A1 Group (Rs. 10, Rs. 20, Rs. 40)', sku: '395', desc: 'MAYFAIR A1 SP RS.10 (4X24X18)', wt: '4.5G', retTO: 5, wsTO: 5, displayTP: 228.48, invTPExcl: 191.96, fixedGst: 36.61, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'BISCUITS', divTitle: '2. BISCUITS DIVISION', bg: '#fff3e0', fg: '#e65100', group: 'Mayfair A1 Group (Rs. 10, Rs. 20, Rs. 40)', sku: '132', desc: 'MAYFAIR A1 HR RS.20 (6X12X12)', wt: '6.0G', retTO: 5, wsTO: 5, displayTP: 228.6, invTPExcl: 191.96, fixedGst: 36.61, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'BISCUITS', divTitle: '2. BISCUITS DIVISION', bg: '#fff3e0', fg: '#e65100', group: 'Mayfair A1 Group (Rs. 10, Rs. 20, Rs. 40)', sku: '335', desc: 'MAYFAIR A1 JR RS.40 (12X6+2SPX12)', wt: '5.0G', retTO: 5, wsTO: 15, displayTP: 228.6, invTPExcl: 188.91, fixedGst: 39.66, isBakery: false, customUnitMRP: 40, customPackPcs: 6 },
  { div: 'BISCUITS', divTitle: '2. BISCUITS DIVISION', bg: '#fff3e0', fg: '#e65100', group: 'Café Group (Rs. 10, Rs. 20, Rs. 30, Rs. 40)', sku: '287', desc: 'CAFE SP RS.10 (4X24X18)', wt: '5.0G', retTO: 0, wsTO: 6, displayTP: 228, invTPExcl: 194.56, fixedGst: 36.61, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'BISCUITS', divTitle: '2. BISCUITS DIVISION', bg: '#fff3e0', fg: '#e65100', group: 'Café Group (Rs. 10, Rs. 20, Rs. 30, Rs. 40)', sku: '397', desc: 'CAFE SP RS.10 (4X72+2X4)', wt: '4.8G', retTO: 5, wsTO: 5, displayTP: 683.76, invTPExcl: 570.88, fixedGst: 112.88, isBakery: false, customUnitMRP: 10, customPackPcs: 72 },
  { div: 'BISCUITS', divTitle: '2. BISCUITS DIVISION', bg: '#fff3e0', fg: '#e65100', group: 'Café Group (Rs. 10, Rs. 20, Rs. 30, Rs. 40)', sku: '164', desc: 'CAFÉ HR PILE RS.20 (8X12X12)', wt: '5.0G', retTO: 3, wsTO: 3, displayTP: 228.6, invTPExcl: 191.96, fixedGst: 36.61, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'BISCUITS', divTitle: '2. BISCUITS DIVISION', bg: '#fff3e0', fg: '#e65100', group: 'Café Group (Rs. 10, Rs. 20, Rs. 30, Rs. 40)', sku: '134', desc: 'CAFE JHR RS.30 (10X8X12)', wt: '6.0G', retTO: 5, wsTO: 5, displayTP: 228.56, invTPExcl: 191.96, fixedGst: 36.61, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'BISCUITS', divTitle: '2. BISCUITS DIVISION', bg: '#fff3e0', fg: '#e65100', group: 'Café Group (Rs. 10, Rs. 20, Rs. 30, Rs. 40)', sku: '338', desc: 'CAFE JR RS.40 (13X6+2SPX12)', wt: '5.0G', retTO: 5, wsTO: 15, displayTP: 228.6, invTPExcl: 188.91, fixedGst: 39.66, isBakery: false, customUnitMRP: 40, customPackPcs: 6 },
  { div: 'BISCUITS', divTitle: '2. BISCUITS DIVISION', bg: '#fff3e0', fg: '#e65100', group: 'Special Classic Group (Rs. 10, Rs. 20, Rs. 30, Rs. 40)', sku: '286', desc: 'SPECIAL CLASSIC SP RS.10 (4X24X18)', wt: '4.5G', retTO: 0, wsTO: 6, displayTP: 233.04, invTPExcl: 194.56, fixedGst: 36.61, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'BISCUITS', divTitle: '2. BISCUITS DIVISION', bg: '#fff3e0', fg: '#e65100', group: 'Special Classic Group (Rs. 10, Rs. 20, Rs. 30, Rs. 40)', sku: '396', desc: 'SPECIAL CLASSIC SP RS.10 (4X72+2X4)', wt: '4.2G', retTO: 5, wsTO: 5, displayTP: 699.03, invTPExcl: 586.15, fixedGst: 112.88, isBakery: false, customUnitMRP: 10, customPackPcs: 72 },
  { div: 'BISCUITS', divTitle: '2. BISCUITS DIVISION', bg: '#fff3e0', fg: '#e65100', group: 'Special Classic Group (Rs. 10, Rs. 20, Rs. 30, Rs. 40)', sku: '160', desc: 'SPECIAL CLASSIC HR RS.20 (8X12X12)', wt: '5.0G', retTO: 3, wsTO: 3, displayTP: 228.6, invTPExcl: 191.96, fixedGst: 36.61, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'BISCUITS', divTitle: '2. BISCUITS DIVISION', bg: '#fff3e0', fg: '#e65100', group: 'Special Classic Group (Rs. 10, Rs. 20, Rs. 30, Rs. 40)', sku: '171', desc: 'SPECIAL CLASSIC JHR RS.30 (10X8X12)', wt: '6.0G', retTO: 5, wsTO: 10, displayTP: 228.56, invTPExcl: 191.96, fixedGst: 36.61, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'BISCUITS', divTitle: '2. BISCUITS DIVISION', bg: '#fff3e0', fg: '#e65100', group: 'Special Classic Group (Rs. 10, Rs. 20, Rs. 30, Rs. 40)', sku: '333', desc: 'SPECIAL CLASSIC JR RS.40 (13X6+2SPX12)', wt: '5.5G', retTO: 5, wsTO: 15, displayTP: 228.6, invTPExcl: 188.91, fixedGst: 39.66, isBakery: false, customUnitMRP: 40, customPackPcs: 6 },
  { div: 'BISCUITS', divTitle: '2. BISCUITS DIVISION', bg: '#fff3e0', fg: '#e65100', group: 'Special Chocolate Group (Rs. 20 & Rs. 40)', sku: '354', desc: 'SPECIAL CHOCOLATE HR RS.20 (6X12X12)', wt: '6.0G', retTO: 5, wsTO: 5, displayTP: 228.6, invTPExcl: 191.96, fixedGst: 36.61, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'BISCUITS', divTitle: '2. BISCUITS DIVISION', bg: '#fff3e0', fg: '#e65100', group: 'Special Chocolate Group (Rs. 20 & Rs. 40)', sku: '384', desc: 'SPECIAL CHOCOLATE HR RS.20 (4X12X12)', wt: '5.0G', retTO: 5, wsTO: 10, displayTP: 228.6, invTPExcl: 191.96, fixedGst: 36.61, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'BISCUITS', divTitle: '2. BISCUITS DIVISION', bg: '#fff3e0', fg: '#e65100', group: 'Special Chocolate Group (Rs. 20 & Rs. 40)', sku: '371', desc: 'SPECIAL CHOCOLATE JR RS.40 (11X6X12)', wt: '5.0G', retTO: 5, wsTO: 15, displayTP: 228.6, invTPExcl: 191.96, fixedGst: 36.61, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'BISCUITS', divTitle: '2. BISCUITS DIVISION', bg: '#fff3e0', fg: '#e65100', group: 'Special Choco Delight Group (Rs. 20 & Rs. 40)', sku: '392', desc: 'SPECIAL CHOCO DELIGHT HR RS.20 (4X12X12)', wt: '6.0G', retTO: 15, wsTO: 15, displayTP: 228.6, invTPExcl: 191.96, fixedGst: 36.61, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'BISCUITS', divTitle: '2. BISCUITS DIVISION', bg: '#fff3e0', fg: '#e65100', group: 'Special Choco Delight Group (Rs. 20 & Rs. 40)', sku: '393', desc: 'SPECIAL CHOCO DELIGHT JR RS.40 (9X6X12)', wt: '6.0G', retTO: 15, wsTO: 15, displayTP: 228.6, invTPExcl: 191.96, fixedGst: 36.61, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'BISCUITS', divTitle: '2. BISCUITS DIVISION', bg: '#fff3e0', fg: '#e65100', group: 'Cremo Group (Strawberry & Chocolate)', sku: '311', desc: 'CREMO STRW SP RS.10 (2X24+1X12)', wt: '8.0G', retTO: 0, wsTO: 0, displayTP: 228.48, invTPExcl: 190.44, fixedGst: 38.13, isBakery: false, customUnitMRP: 10, customPackPcs: 24 },
  { div: 'BISCUITS', divTitle: '2. BISCUITS DIVISION', bg: '#fff3e0', fg: '#e65100', group: 'Cremo Group (Strawberry & Chocolate)', sku: '326', desc: 'CREMO STRW HR RS.20 (4X12+1SPX12)', wt: '8.0G', retTO: 0, wsTO: 0, displayTP: 228.6, invTPExcl: 190.44, fixedGst: 38.13, isBakery: false, customUnitMRP: 20, customPackPcs: 12 },
  { div: 'BISCUITS', divTitle: '2. BISCUITS DIVISION', bg: '#fff3e0', fg: '#e65100', group: 'Cremo Group (Strawberry & Chocolate)', sku: '360', desc: 'CREMO STRAW JR RS.40 (8X6+2SPX12)', wt: '7.5G', retTO: 5, wsTO: 15, displayTP: 228.6, invTPExcl: 188.91, fixedGst: 39.66, isBakery: false, customUnitMRP: 40, customPackPcs: 6 },
  { div: 'BISCUITS', divTitle: '2. BISCUITS DIVISION', bg: '#fff3e0', fg: '#e65100', group: 'Cremo Group (Strawberry & Chocolate)', sku: '400', desc: 'CREMO CHOCOLATE SP RS.10 (1X24X12)', wt: '8.0G', retTO: 10, wsTO: 10, displayTP: 228.48, invTPExcl: 191.96, fixedGst: 36.61, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'BISCUITS', divTitle: '2. BISCUITS DIVISION', bg: '#fff3e0', fg: '#e65100', group: 'Cremo Group (Strawberry & Chocolate)', sku: '401', desc: 'CREMO CHOCOLATE HR RS.20 (2X12X12)', wt: '8.0G', retTO: 10, wsTO: 10, displayTP: 228.6, invTPExcl: 191.96, fixedGst: 36.61, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'BISCUITS', divTitle: '2. BISCUITS DIVISION', bg: '#fff3e0', fg: '#e65100', group: 'Besto Group (Rs. 10, Rs. 20, Rs. 40)', sku: '328', desc: 'BESTO SP RS.10 (4X24X18)', wt: '5.0G', retTO: 5, wsTO: 5, displayTP: 228.48, invTPExcl: 191.96, fixedGst: 36.61, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'BISCUITS', divTitle: '2. BISCUITS DIVISION', bg: '#fff3e0', fg: '#e65100', group: 'Besto Group (Rs. 10, Rs. 20, Rs. 40)', sku: '382', desc: 'BESTO HR RS.20 (6X12X12)', wt: '6.0G', retTO: 5, wsTO: 5, displayTP: 228.6, invTPExcl: 191.96, fixedGst: 36.61, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'BISCUITS', divTitle: '2. BISCUITS DIVISION', bg: '#fff3e0', fg: '#e65100', group: 'Besto Group (Rs. 10, Rs. 20, Rs. 40)', sku: '334', desc: 'BESTO JR RS.40 (12X6+2SPX12)', wt: '5.0G', retTO: 5, wsTO: 15, displayTP: 228.6, invTPExcl: 188.91, fixedGst: 39.66, isBakery: false, customUnitMRP: 40, customPackPcs: 6 },
  { div: 'BISCUITS', divTitle: '2. BISCUITS DIVISION', bg: '#fff3e0', fg: '#e65100', group: 'Wow Group', sku: '379', desc: 'WOW C-TELA SP RS.10 (6X24X12)', wt: '5.0G', retTO: 5, wsTO: 5, displayTP: 228.48, invTPExcl: 191.96, fixedGst: 36.61, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'BISCUITS', divTitle: '2. BISCUITS DIVISION', bg: '#fff3e0', fg: '#e65100', group: 'Wow Group', sku: '356', desc: 'WOW C-TELA TP 48 PCS (3X48X24)', wt: '5.0G', retTO: 3, wsTO: 3, displayTP: 228.48, invTPExcl: 191.96, fixedGst: 36.61, isBakery: false, customUnitMRP: 5, customPackPcs: 48 },
  { div: 'BISCUITS', divTitle: '2. BISCUITS DIVISION', bg: '#fff3e0', fg: '#e65100', group: 'Wow Group', sku: '357', desc: 'WOW STRAWBELLA TP 48 PCS (3X48X24)', wt: '5.0G', retTO: 3, wsTO: 3, displayTP: 228.48, invTPExcl: 191.96, fixedGst: 36.61, isBakery: false, customUnitMRP: 5, customPackPcs: 48 },
  { div: 'BISCUITS', divTitle: '2. BISCUITS DIVISION', bg: '#fff3e0', fg: '#e65100', group: 'Wow Group', sku: '369', desc: 'WOW C-TELA RS.50 POUCH (24X48)', wt: '48.0G', retTO: 5, wsTO: 5, displayTP: 47.6, invTPExcl: 39.99, fixedGst: 7.63, isBakery: false, customUnitMRP: 50, customPackPcs: 1 },

  { div: 'CONFECTIONERY', divTitle: '3. CONFECTIONERY DIVISION', bg: '#e8f5e9', fg: '#1b5e20', group: 'Frebbles Group (All Flavours)', sku: '411/414', desc: 'ALL FREBBLES BOX RS.10 (24X18)', wt: '8.0G', retTO: 5, wsTO: 5, displayTP: 205.13, invTPExcl: 173, fixedGst: 36.61, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'CONFECTIONERY', divTitle: '3. CONFECTIONERY DIVISION', bg: '#e8f5e9', fg: '#1b5e20', group: 'Frebbles Group (All Flavours)', sku: '412/415', desc: 'ALL FREBBLES BOX RS.20 (18X18)', wt: '19.0G', retTO: 5, wsTO: 5, displayTP: 307.69, invTPExcl: 259.5, fixedGst: 54.91, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'CONFECTIONERY', divTitle: '3. CONFECTIONERY DIVISION', bg: '#e8f5e9', fg: '#1b5e20', group: 'Frebbles Group (All Flavours)', sku: '413/416', desc: 'ALL FREBBLES TRAY RS.50 (10X12)', wt: '35.0G', retTO: 10, wsTO: 10, displayTP: 427.35, invTPExcl: 360.41, fixedGst: 76.27, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'CONFECTIONERY', divTitle: '3. CONFECTIONERY DIVISION', bg: '#e8f5e9', fg: '#1b5e20', group: 'Fruit Gala Group (All Flavours)', sku: '263-269', desc: 'ALL FRUIT GALA RS.2 BOX (100X30)', wt: '2.6G', retTO: 2, wsTO: 0, displayTP: 170.94, invTPExcl: 140.43, fixedGst: 30.51, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'CONFECTIONERY', divTitle: '3. CONFECTIONERY DIVISION', bg: '#e8f5e9', fg: '#1b5e20', group: 'Fruit Gala Group (All Flavours)', sku: '351/352', desc: 'ALL FRUIT GALA RS.5 JAR (50X12)', wt: '5.5G', retTO: 5, wsTO: 10, displayTP: 213.68, invTPExcl: 175.54, fixedGst: 38.14, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'CONFECTIONERY', divTitle: '3. CONFECTIONERY DIVISION', bg: '#e8f5e9', fg: '#1b5e20', group: 'Fruit Gala Group (All Flavours)', sku: '250-256', desc: 'ALL FRUIT GALA RS.2 JAR (250X12)', wt: '2.6G', retTO: 0, wsTO: 0, displayTP: 434.78, invTPExcl: 358.51, fixedGst: 76.27, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'CONFECTIONERY', divTitle: '3. CONFECTIONERY DIVISION', bg: '#e8f5e9', fg: '#1b5e20', group: 'Creamers Group (All Flavours)', sku: '232/300', desc: 'ALL CREAMERS RS.2 POUCH (100X30)', wt: '2.4G', retTO: 2, wsTO: 2, displayTP: 170.94, invTPExcl: 140.43, fixedGst: 30.51, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'CONFECTIONERY', divTitle: '3. CONFECTIONERY DIVISION', bg: '#e8f5e9', fg: '#1b5e20', group: 'Creamers Group (All Flavours)', sku: '380', desc: 'CREAMERS STRW RS.5 JAR (50X12)', wt: '4.8G', retTO: 9, wsTO: 9, displayTP: 217.39, invTPExcl: 179.26, fixedGst: 38.14, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'CONFECTIONERY', divTitle: '3. CONFECTIONERY DIVISION', bg: '#e8f5e9', fg: '#1b5e20', group: 'Creamers Group (All Flavours)', sku: '240', desc: 'CREAMERS STRW RS.2 JAR (250X12)', wt: '2.6G', retTO: 0, wsTO: 0, displayTP: 427.35, invTPExcl: 351.08, fixedGst: 76.27, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'CONFECTIONERY', divTitle: '3. CONFECTIONERY DIVISION', bg: '#e8f5e9', fg: '#1b5e20', group: 'Chaska Group (All Flavours)', sku: '257', desc: 'ALL CHASKA RS.2 BOX (100X30)', wt: '2.6G', retTO: 2, wsTO: 2, displayTP: 170.94, invTPExcl: 140.43, fixedGst: 30.51, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'CONFECTIONERY', divTitle: '3. CONFECTIONERY DIVISION', bg: '#e8f5e9', fg: '#1b5e20', group: 'Chaska Group (All Flavours)', sku: '359/394', desc: 'ALL CHASKA RS.5 JAR (50X12)', wt: '5.0G', retTO: 5, wsTO: 10, displayTP: 213.68, invTPExcl: 175.54, fixedGst: 38.14, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'CONFECTIONERY', divTitle: '3. CONFECTIONERY DIVISION', bg: '#e8f5e9', fg: '#1b5e20', group: 'Chaska Group (All Flavours)', sku: '238', desc: 'ALL CHASKA RS.2 JAR (250X12)', wt: '2.6G', retTO: 0, wsTO: 0, displayTP: 427.35, invTPExcl: 351.08, fixedGst: 76.27, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'CONFECTIONERY', divTitle: '3. CONFECTIONERY DIVISION', bg: '#e8f5e9', fg: '#1b5e20', group: 'Frooto Group (All Flavours)', sku: '241-248', desc: 'ALL FROOTO RE.1 BOX (150X40)', wt: '1.6G', retTO: 0, wsTO: 0, displayTP: 131.12, invTPExcl: 108.24, fixedGst: 22.88, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'CONFECTIONERY', divTitle: '3. CONFECTIONERY DIVISION', bg: '#e8f5e9', fg: '#1b5e20', group: 'Frooto Group (All Flavours)', sku: '203-206', desc: 'ALL FROOTO RE.1 BAG (60X60)', wt: '1.5G', retTO: 0, wsTO: 0, displayTP: 52.45, invTPExcl: 43.3, fixedGst: 9.15, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'CONFECTIONERY', divTitle: '3. CONFECTIONERY DIVISION', bg: '#e8f5e9', fg: '#1b5e20', group: 'Frooto Group (All Flavours)', sku: '409', desc: 'FROOTO ORANGE BAG RE.1 (150X40)', wt: '1.6G', retTO: 0, wsTO: 0, displayTP: 131.12, invTPExcl: 108.24, fixedGst: 22.88, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'CONFECTIONERY', divTitle: '3. CONFECTIONERY DIVISION', bg: '#e8f5e9', fg: '#1b5e20', group: 'Frooto Group (All Flavours)', sku: '407/410', desc: 'FROOTO LYCHEE / PEACH BAG RE.1 (150X40)', wt: '1.6G', retTO: 0, wsTO: 0, displayTP: 131.12, invTPExcl: 108.24, fixedGst: 22.88, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'CONFECTIONERY', divTitle: '3. CONFECTIONERY DIVISION', bg: '#e8f5e9', fg: '#1b5e20', group: 'Frooto Group (All Flavours)', sku: '344', desc: 'ALL FROOTO RS.2 BOX (100X30)', wt: '2.6G', retTO: 0, wsTO: 0, displayTP: 170.94, invTPExcl: 140.43, fixedGst: 30.51, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'CONFECTIONERY', divTitle: '3. CONFECTIONERY DIVISION', bg: '#e8f5e9', fg: '#1b5e20', group: 'Frooto Group (All Flavours)', sku: '387-390', desc: 'ALL FROOTO RS.5 JAR (50X12)', wt: '5.0G', retTO: 5, wsTO: 10, displayTP: 213.68, invTPExcl: 175.54, fixedGst: 38.14, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'CONFECTIONERY', divTitle: '3. CONFECTIONERY DIVISION', bg: '#e8f5e9', fg: '#1b5e20', group: 'Frooto Group (All Flavours)', sku: '347/348', desc: 'ALL FROOTO RS.2 JAR (250X12)', wt: '2.6G', retTO: 0, wsTO: 0, displayTP: 427.35, invTPExcl: 351.08, fixedGst: 76.27, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'CONFECTIONERY', divTitle: '3. CONFECTIONERY DIVISION', bg: '#e8f5e9', fg: '#1b5e20', group: 'Wobbly Group (All Flavours)', sku: '275-277', desc: 'ALL WOBBLY RS.10 (24X18) STRW/PEACH/AMROOD', wt: '9.6G', retTO: 6, wsTO: 5, displayTP: 215.27, invTPExcl: 178.66, fixedGst: 36.61, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'CONFECTIONERY', divTitle: '3. CONFECTIONERY DIVISION', bg: '#e8f5e9', fg: '#1b5e20', group: 'Tiger & Mayfair Bubbles', sku: '399', desc: 'TIGER BUBBLE RE.1 BOX (200X27)', wt: '1.6G', retTO: 0, wsTO: 0, displayTP: 182.82, invTPExcl: 152.31, fixedGst: 30.51, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'CONFECTIONERY', divTitle: '3. CONFECTIONERY DIVISION', bg: '#e8f5e9', fg: '#1b5e20', group: 'Tiger & Mayfair Bubbles', sku: '398', desc: 'TIGER BIG BUBBLE RS.2 BOX (85X40)', wt: '3.1G', retTO: 0, wsTO: 0, displayTP: 135.42, invTPExcl: 123.78, fixedGst: 25.93, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'CONFECTIONERY', divTitle: '3. CONFECTIONERY DIVISION', bg: '#e8f5e9', fg: '#1b5e20', group: 'Tiger & Mayfair Bubbles', sku: '222', desc: 'TIGER BIG BUBBLE RS.2 JAR (250X12)', wt: '3.1G', retTO: 0, wsTO: 0, displayTP: 457.25, invTPExcl: 380.98, fixedGst: 76.27, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'CONFECTIONERY', divTitle: '3. CONFECTIONERY DIVISION', bg: '#e8f5e9', fg: '#1b5e20', group: 'Tiger & Mayfair Bubbles', sku: '361', desc: 'MAYFAIR BUBBLE RS.5 BOX (50X12)', wt: '5.5G', retTO: 15, wsTO: 15, displayTP: 217.39, invTPExcl: 179.26, fixedGst: 38.14, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'CONFECTIONERY', divTitle: '3. CONFECTIONERY DIVISION', bg: '#e8f5e9', fg: '#1b5e20', group: 'Eclairs, Milko Toffee & Sours', sku: '162', desc: 'MAYFAIR ECLAIRS POUCH (90X12)', wt: '5.0G', retTO: 0, wsTO: 0, displayTP: 396.13, invTPExcl: 327.48, fixedGst: 68.64, isBakery: false, customUnitMRP: 5, customPackPcs: 90 },
  { div: 'CONFECTIONERY', divTitle: '3. CONFECTIONERY DIVISION', bg: '#e8f5e9', fg: '#1b5e20', group: 'Eclairs, Milko Toffee & Sours', sku: '341', desc: 'MAYFAIR ECLAIRS BAG (45X24) 5.5G', wt: '5.5G', retTO: 0, wsTO: 0, displayTP: 202.7, invTPExcl: 168.38, fixedGst: 34.32, isBakery: false, customUnitMRP: 5, customPackPcs: 45 },
  { div: 'CONFECTIONERY', divTitle: '3. CONFECTIONERY DIVISION', bg: '#e8f5e9', fg: '#1b5e20', group: 'Eclairs, Milko Toffee & Sours', sku: '324', desc: 'MILKO TOFFEE RS.5 POUCH (90X12)', wt: '5.0G', retTO: 0, wsTO: 0, displayTP: 384.94, invTPExcl: 316.3, fixedGst: 68.64, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'CONFECTIONERY', divTitle: '3. CONFECTIONERY DIVISION', bg: '#e8f5e9', fg: '#1b5e20', group: 'Eclairs, Milko Toffee & Sours', sku: '249', desc: 'RAGING SOURS BOX RE. 1 (150X40)', wt: '1.6G', retTO: 0, wsTO: 0, displayTP: 131.12, invTPExcl: 108.24, fixedGst: 22.88, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'CONFECTIONERY', divTitle: '3. CONFECTIONERY DIVISION', bg: '#e8f5e9', fg: '#1b5e20', group: 'Eclairs, Milko Toffee & Sours', sku: '365', desc: 'RAGING SOURS RS.2 BOX (100X30)', wt: '2.6G', retTO: 0, wsTO: 0, displayTP: 170.94, invTPExcl: 140.43, fixedGst: 30.51, isBakery: false, customUnitMRP: 0, customPackPcs: 0 },
  { div: 'CONFECTIONERY', divTitle: '3. CONFECTIONERY DIVISION', bg: '#e8f5e9', fg: '#1b5e20', group: "Sparkl'z Group", sku: '434', desc: "SPARKL'Z MIX FLAVOURS POUCH (25X20)", wt: '3.5G', retTO: 0, wsTO: 0, displayTP: 131, invTPExcl: 108.12, fixedGst: 22.88, isBakery: false, customUnitMRP: 5, customPackPcs: 25 }
];

const PS_HIDE_MARGINS_KEY = 'mayfair_ps_hide_margins_v1';
const PS_UPDATED_AT_KEY = 'mayfair_ps_updated_at_v1';
const PS_VERSION_KEY = 'mayfair_ps_version_v1';
function getLocalPsUpdatedAt() {
  return Number(localStorage.getItem(PS_UPDATED_AT_KEY) || '0') || 0;
}
function setLocalPsUpdatedAt(ts) {
  try { localStorage.setItem(PS_UPDATED_AT_KEY, String(Number(ts) || 0)); } catch {}
}
function getLocalPsVersion() {
  return Number(localStorage.getItem(PS_VERSION_KEY) || '0') || 0;
}
function setLocalPsVersion(v) {
  try { localStorage.setItem(PS_VERSION_KEY, String(Math.max(0, Math.floor(Number(v) || 0)))); } catch {}
}
let psRowsState = [];

function loadPsRows() {
  try {
    const saved = JSON.parse(localStorage.getItem(PS_STORAGE_KEY) || 'null');
    if (Array.isArray(saved) && saved.length > 0) {
      psRowsState = saved;
      return;
    }
  } catch {}
  psRowsState = PS_DEFAULT_DATA.map((r) => ({ ...r }));
}

function savePsRows() {
  const ts = Date.now();
  try { localStorage.setItem(PS_STORAGE_KEY, JSON.stringify(psRowsState)); } catch {}
  (async () => {
    try {
      const livePs = await pullPriceStructureLiveNode();
      const nextVer = Math.max(getLocalPsVersion(), livePs?.ver || 0) + 1;
      setLocalPsVersion(nextVer);
      setLocalPsUpdatedAt(ts);
      await pushPriceStructureLiveNode(ts, nextVer);
    } catch {}
    scheduleFirebasePush('Price Structure');
  })();
}

function psExtractUnitMRP(desc) {
  const u = String(desc || '').toUpperCase();
  const m = u.match(/(?:RS\.|RE\.)\s*([0-9]+(?:\.[0-9]+)?)/);
  return m ? Number(m[1]) : 5;
}

function psExtractPackPcs(desc) {
  const u = String(desc || '').toUpperCase();
  const pStart = u.lastIndexOf('(');
  const pEnd = u.lastIndexOf(')');
  if (pStart < 0 || pEnd <= pStart) return 0;
  const packStr = u.slice(pStart + 1, pEnd);
  const parts = packStr.split('X');
  const extractNum = (s) => {
    const nm = String(s || '').trim().match(/^([0-9]+(?:\.[0-9]+)?)/);
    return nm ? Number(nm[1]) : 0;
  };
  if (parts.length >= 3) {
    return parts[1].includes('+') ? extractNum(parts[1].split('+')[0]) : extractNum(parts[1]);
  }
  if (parts.length === 2) return extractNum(parts[0]);
  return 0;
}

const psRound2 = (n) => Math.round((Number(n || 0) + Number.EPSILON) * 100) / 100;

function computePsMetrics(item) {
  const unitMrp = item.customUnitMRP > 0 ? Number(item.customUnitMRP) : psExtractUnitMRP(item.desc);
  const packPcs = item.customPackPcs > 0 ? Number(item.customPackPcs) : psExtractPackPcs(item.desc);
  const totalMrp = psRound2(unitMrp * packPcs);
  const retTO = Number(item.retTO || 0);
  const wsTO = Number(item.wsTO || 0);
  const fixedGst = Number(item.fixedGst || 0);
  const displayTP = Number(item.displayTP || 0);
  const rawInvTP = Number(item.invTPExcl || 0);
  const invTP = rawInvTP > 0
    ? rawInvTP
    : (displayTP > 0 ? (item.isBakery ? psRound2(displayTP / 1.22) : psRound2(Math.max(0, displayTP - fixedGst))) : 0);

  const calcRate = (discPct, scheme, advFactor) => {
    const netExcl = psRound2(invTP * (1 - discPct)) - scheme;
    if (item.isBakery) return psRound2((netExcl * 1.22) * advFactor);
    return psRound2((netExcl + fixedGst) * advFactor);
  };

  const nfRet3 = calcRate(0.03, retTO, 1.025);
  const nfRet4 = calcRate(0.04, retTO, 1.025);
  const nfRet5 = calcRate(0.05, retTO, 1.025);
  const fRet3 = calcRate(0.03, retTO, 1.005);
  const fRet4 = calcRate(0.04, retTO, 1.005);
  const fRet5 = calcRate(0.05, retTO, 1.005);
  const nfWs7 = calcRate(0.07, wsTO, 1.025);
  const fWs7 = calcRate(0.07, wsTO, 1.005);

  const calcMargin = (rate) => (totalMrp > 0 ? ((totalMrp - rate) / totalMrp) * 100 : 0);

  return {
    unitMrp,
    packPcs,
    totalMrp,
    nfRet3, nfRet4, nfRet5,
    nfRet3M: calcMargin(nfRet3),
    nfRet4M: calcMargin(nfRet4),
    nfRet5M: calcMargin(nfRet5),
    fRet3, fRet4, fRet5,
    fRet3M: calcMargin(fRet3),
    fRet4M: calcMargin(fRet4),
    fRet5M: calcMargin(fRet5),
    nfWs7,
    nfWs7M: calcMargin(nfWs7),
    fWs7,
    fWs7M: calcMargin(fWs7),
    wsDiff: psRound2(nfWs7 - fWs7)
  };
}


function buildPsMobileHtmlDocument(rows) {
  const safeRows = Array.isArray(rows) ? rows : [];
  const jsonPayload = JSON.stringify(safeRows).replace(/</g, '\\u003c').replace(/>/g, '\\u003e');
  const updatedAt = new Date().toLocaleString('en-PK', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: true
  });

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
<title>Mayfair Mobile Price Finder — Rehman Enterprises BR2</title>
<style>
  :root {
    --bg: #eef2f7;
    --surface: #ffffff;
    --surface-soft: #f8fafc;
    --border: #e2e8f0;
    --text: #0f172a;
    --muted: #64748b;
    --nf-bg: #fff5f5;
    --nf-border: #fecaca;
    --nf-head: #b91c1c;
    --f-bg: #f0fdf4;
    --f-border: #bbf7d0;
    --f-head: #15803d;
    --accent: #1e3a8a;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif;
    background: var(--bg);
    color: var(--text);
    padding: 10px 10px 28px;
    line-height: 1.35;
  }
  .app-shell {
    max-width: 540px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .hero {
    background: linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%);
    color: #fff;
    border-radius: 15px;
    padding: 12px 14px;
    box-shadow: 0 8px 20px rgba(15, 23, 42, 0.16);
  }
  .hero-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .hero h1 { font-size: 15px; font-weight: 800; letter-spacing: 0.2px; }
  .hero-sub { font-size: 11px; color: #cbd5e1; margin-top: 2px; }
  .sync-pill {
    font-size: 10px;
    font-weight: 700;
    background: rgba(255,255,255,0.14);
    border: 1px solid rgba(255,255,255,0.22);
    color: #e0f2fe;
    padding: 4px 8px;
    border-radius: 999px;
    white-space: nowrap;
  }
  .card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 15px;
    padding: 11px;
    box-shadow: 0 4px 12px rgba(15, 23, 42, 0.05);
  }
  .div-pills {
    display: flex;
    gap: 6px;
    overflow-x: auto;
    padding-bottom: 2px;
    margin-bottom: 8px;
  }
  .div-pill {
    border: 1px solid var(--border);
    background: var(--surface-soft);
    color: #334155;
    font-size: 11px;
    font-weight: 700;
    padding: 5px 11px;
    border-radius: 999px;
    cursor: pointer;
    white-space: nowrap;
  }
  .div-pill.active {
    background: var(--accent);
    color: #fff;
    border-color: var(--accent);
  }
  .search-input {
    width: 100%;
    height: 38px;
    border: 1px solid #cbd5e1;
    border-radius: 10px;
    padding: 0 11px;
    font-size: 13px;
    background: var(--surface-soft);
    color: var(--text);
    outline: none;
    margin-bottom: 8px;
  }
  .search-input:focus { border-color: #2563eb; background: #fff; }
  .sku-select-label {
    display: block;
    font-size: 10.5px;
    font-weight: 800;
    text-transform: uppercase;
    color: var(--muted);
    margin-bottom: 5px;
    letter-spacing: 0.4px;
  }
  .sku-nav-row {
    display: flex;
    gap: 6px;
    align-items: center;
    position: relative;
  }
  .sku-trigger {
    flex: 1;
    min-width: 0;
    height: 42px;
    border: 1.5px solid var(--accent);
    border-radius: 10px;
    padding: 0 10px;
    font-size: 12.5px;
    font-weight: 700;
    background: #fff;
    color: var(--text);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    cursor: pointer;
    text-align: left;
  }
  .sku-trigger-text {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .sku-trigger-arrow {
    font-size: 11px;
    color: var(--accent);
    flex-shrink: 0;
    transition: transform 0.18s ease;
  }
  .sku-trigger.open .sku-trigger-arrow { transform: rotate(180deg); }
  .step-btn {
    height: 42px;
    width: 38px;
    border: 1px solid #cbd5e1;
    border-radius: 10px;
    background: var(--surface-soft);
    color: #0f172a;
    font-size: 14px;
    font-weight: 800;
    cursor: pointer;
    flex-shrink: 0;
  }
  .step-btn:active { background: #e2e8f0; }

  /* Custom Compact Smooth Dropdown List */
  .sku-menu {
    display: none;
    margin-top: 6px;
    max-height: 290px;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    border: 1px solid #cbd5e1;
    border-radius: 12px;
    background: #fff;
    box-shadow: 0 12px 28px rgba(15, 23, 42, 0.14);
  }
  .sku-menu.open { display: block; }
  .sku-menu-grp {
    position: sticky;
    top: 0;
    background: #f1f5f9;
    color: #334155;
    font-size: 10.5px;
    font-weight: 800;
    padding: 5px 10px;
    border-bottom: 1px solid #e2e8f0;
    text-transform: uppercase;
    letter-spacing: 0.3px;
  }
  .sku-menu-item {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    border: none;
    border-bottom: 1px solid #f1f5f9;
    background: #fff;
    padding: 8px 10px;
    text-align: left;
    cursor: pointer;
    font-size: 12px;
    color: #0f172a;
    line-height: 1.25;
  }
  .sku-menu-item:active { background: #eff6ff; }
  .sku-menu-item.active { background: #dbeafe; font-weight: 800; }
  .sku-menu-code {
    background: #1e293b;
    color: #fff;
    font-size: 10.5px;
    font-weight: 800;
    padding: 2px 6px;
    border-radius: 6px;
    flex-shrink: 0;
  }
  .sku-menu-desc {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    flex: 1;
  }

  .sku-header { margin-bottom: 9px; }
  .sku-badge {
    display: inline-block;
    background: #1e293b;
    color: #fff;
    font-size: 11px;
    font-weight: 800;
    padding: 2px 8px;
    border-radius: 7px;
    margin-bottom: 4px;
  }
  .sku-meta { font-size: 11px; color: var(--muted); font-weight: 600; }
  .sku-title { font-size: 14px; font-weight: 800; color: #0f172a; margin-top: 2px; }
  .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
  .kpi-box {
    background: var(--surface-soft);
    border: 1px solid var(--border);
    border-radius: 9px;
    padding: 6px 4px;
    text-align: center;
  }
  .kpi-lbl { font-size: 9.5px; font-weight: 700; color: var(--muted); text-transform: uppercase; }
  .kpi-val { font-size: 12.5px; font-weight: 800; color: #0f172a; margin-top: 2px; }
  .scheme-strip { display: flex; gap: 6px; margin-top: 8px; }
  .scheme-pill {
    flex: 1;
    background: #eff6ff;
    border: 1px solid #bfdbfe;
    color: #1e40af;
    border-radius: 8px;
    padding: 5px 6px;
    font-size: 11px;
    font-weight: 700;
    text-align: center;
  }

  .compare-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .col-card {
    border-radius: 14px;
    overflow: hidden;
    border: 1px solid var(--border);
    background: #fff;
    box-shadow: 0 4px 12px rgba(15, 23, 42, 0.05);
  }
  .col-card.nf { border-color: var(--nf-border); background: var(--nf-bg); }
  .col-card.filer { border-color: var(--f-border); background: var(--f-bg); }
  .col-head { padding: 8px 6px; text-align: center; color: #fff; }
  .col-card.nf .col-head { background: var(--nf-head); }
  .col-card.filer .col-head { background: var(--f-head); }
  .col-head-title { font-size: 12px; font-weight: 900; letter-spacing: 0.3px; }
  .col-head-sub { font-size: 10px; opacity: 0.92; font-weight: 600; margin-top: 1px; }
  .rate-list { padding: 7px; display: flex; flex-direction: column; gap: 6px; }
  .rate-item {
    background: #fff;
    border: 1px solid rgba(15, 23, 42, 0.08);
    border-radius: 10px;
    padding: 7px 8px;
  }
  .rate-item.ws { border-width: 1.5px; }
  .col-card.nf .rate-item.ws { border-color: #f59e0b; background: #fffbeb; }
  .col-card.filer .rate-item.ws { border-color: #2563eb; background: #eff6ff; }
  .rate-top { display: flex; justify-content: space-between; align-items: center; gap: 4px; }
  .rate-tag { font-size: 10.5px; font-weight: 800; color: #334155; }
  .margin-tag {
    font-size: 9.5px;
    font-weight: 800;
    padding: 2px 5px;
    border-radius: 999px;
  }
  .col-card.nf .margin-tag { background: #fee2e2; color: #991b1b; }
  .col-card.filer .margin-tag { background: #dcfce7; color: #166534; }
  .rate-val { font-size: 17px; font-weight: 900; color: #0f172a; margin-top: 2px; }
  .rate-val span { font-size: 10.5px; font-weight: 700; color: var(--muted); margin-right: 2px; }

  .diff-pill {
    background: #eff6ff;
    border: 1px solid #bfdbfe;
    color: #1e3a8a;
    border-radius: 10px;
    padding: 8px 10px;
    font-size: 12px;
    font-weight: 800;
    text-align: center;
    margin-bottom: 8px;
  }
  .action-row { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .copy-btn {
    border: none;
    border-radius: 10px;
    padding: 10px 8px;
    font-size: 12px;
    font-weight: 800;
    cursor: pointer;
    color: #fff;
    text-align: center;
  }
  .copy-btn.text-btn { background: #16a34a; }
  .copy-btn.img-btn { background: #0369a1; }
  .copy-btn:active { transform: scale(0.98); }
  .footer-note { text-align: center; font-size: 10px; color: var(--muted); padding-top: 2px; }
  /* Page Switcher & Offers Page */
  .page-tabs {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 6px;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 13px;
    padding: 5px;
    box-shadow: 0 4px 12px rgba(15, 23, 42, 0.05);
  }
  .page-tab-btn {
    border: none;
    background: transparent;
    color: var(--muted);
    font-size: 12.5px;
    font-weight: 800;
    padding: 9px 10px;
    border-radius: 9px;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    transition: background 0.16s ease, color 0.16s ease, box-shadow 0.16s ease;
  }
  .page-tab-btn.active {
    background: linear-gradient(135deg, #1d4ed8 0%, #1e3a8a 100%);
    color: #fff;
    box-shadow: 0 3px 10px rgba(30, 58, 138, 0.25);
  }
  .page-tab-count {
    font-size: 10px;
    font-weight: 800;
    padding: 2px 6px;
    border-radius: 999px;
    background: rgba(15, 23, 42, 0.09);
    color: #334155;
  }
  .page-tab-btn.active .page-tab-count {
    background: rgba(255, 255, 255, 0.22);
    color: #fff;
  }
  .page-panel { display: flex; flex-direction: column; gap: 10px; }
  .page-panel.hidden { display: none !important; }
  .offer-summary-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 7px;
  }
  .offer-kpi {
    background: var(--surface-soft);
    border: 1px solid var(--border);
    border-radius: 11px;
    padding: 8px 6px;
    text-align: center;
  }
  .offer-kpi-lbl {
    font-size: 9.5px;
    font-weight: 800;
    text-transform: uppercase;
    color: var(--muted);
    letter-spacing: 0.3px;
  }
  .offer-kpi-val {
    font-size: 16px;
    font-weight: 900;
    color: var(--accent);
    margin-top: 2px;
    font-variant-numeric: tabular-nums;
  }
  .offer-kpi.ret .offer-kpi-val { color: #b45309; }
  .offer-kpi.ws .offer-kpi-val { color: #0369a1; }
  .offer-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .offer-card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-left: 4px solid #f59e0b;
    border-radius: 13px;
    padding: 10px 11px;
    box-shadow: 0 3px 10px rgba(15, 23, 42, 0.04);
  }
  .offer-card-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    margin-bottom: 4px;
  }
  .offer-meta {
    font-size: 10.5px;
    font-weight: 700;
    color: var(--muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .offer-title {
    font-size: 13px;
    font-weight: 800;
    color: var(--text);
    margin-bottom: 7px;
    line-height: 1.3;
  }
  .offer-badges {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 7px;
  }
  .offer-badge {
    font-size: 11px;
    font-weight: 800;
    padding: 4px 8px;
    border-radius: 8px;
    font-variant-numeric: tabular-nums;
  }
  .offer-badge.ret {
    background: #fef3c7;
    color: #92400e;
    border: 1px solid #fcd34d;
  }
  .offer-badge.ws {
    background: #e0f2fe;
    color: #075985;
    border: 1px solid #7dd3fc;
  }
  .offer-rates-row {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 5px;
    margin-bottom: 7px;
  }
  .offer-rate-mini {
    background: var(--surface-soft);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 5px 7px;
    font-size: 11px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-variant-numeric: tabular-nums;
  }
  .offer-rate-mini span { color: var(--muted); font-weight: 700; }
  .offer-rate-mini b { color: var(--text); font-weight: 800; }
  .offer-jump-btn {
    width: 100%;
    border: 1px solid #bfdbfe;
    background: #eff6ff;
    color: #1e3a8a;
    font-size: 11.5px;
    font-weight: 800;
    padding: 6px 10px;
    border-radius: 8px;
    cursor: pointer;
  }
  .offer-empty {
    text-align: center;
    padding: 24px 12px;
    font-size: 12.5px;
    color: var(--muted);
    background: var(--surface);
    border: 1px dashed var(--border);
    border-radius: 13px;
  }
</style>
</head>
<body>
<div class="app-shell">
  <div class="hero">
    <div class="hero-top">
      <div>
        <h1>MAYFAIR PRICE FINDER</h1>
        <div class="hero-sub">Rehman Enterprises BR2 — Karachi (TSM Danish Rais)</div>
      </div>
      <div class="sync-pill">Updated: ${updatedAt}</div>
    </div>
  </div>

  <div class="page-tabs" role="tablist">
    <button type="button" class="page-tab-btn active" id="tabBtnFinder" data-page="finder">💰 Price Finder</button>
    <button type="button" class="page-tab-btn" id="tabBtnOffers" data-page="offers">🎁 Offers <span class="page-tab-count" id="offersTabCount">0</span></button>
  </div>

  <div id="psFinderPage" class="page-panel">
  <div class="card">
    <div class="div-pills" id="divPills">
      <button type="button" class="div-pill active" data-div="ALL">ALL</button>
      <button type="button" class="div-pill" data-div="BAKERY">BAKERY</button>
      <button type="button" class="div-pill" data-div="BISCUITS">BISCUITS</button>
      <button type="button" class="div-pill" data-div="CONFECTIONERY">CONF</button>
    </div>

    <input id="searchInput" class="search-input" type="search" placeholder="Search SKU code ya product name..." />

    <label class="sku-select-label">Select SKU (<span id="skuCountLbl">0</span> items)</label>
    <div class="sku-nav-row">
      <button type="button" class="step-btn" id="btnPrevSku" title="Previous SKU">&#9664;</button>
      <button type="button" class="sku-trigger" id="skuTrigger">
        <span class="sku-trigger-text" id="skuTriggerText">Select SKU...</span>
        <span class="sku-trigger-arrow">&#9660;</span>
      </button>
      <button type="button" class="step-btn" id="btnNextSku" title="Next SKU">&#9654;</button>
    </div>
    <div class="sku-menu" id="skuMenu"></div>
  </div>

  <div class="card">
    <div class="sku-header">
      <span class="sku-badge" id="lblSkuCode">SKU --</span>
      <div class="sku-meta" id="lblSkuGroup">--</div>
      <div class="sku-title" id="lblSkuDesc">Select a SKU</div>
    </div>
    <div class="kpi-grid">
      <div class="kpi-box"><div class="kpi-lbl">Unit MRP</div><div class="kpi-val" id="valUnitMrp">0.00</div></div>
      <div class="kpi-box"><div class="kpi-lbl">Pack Pcs</div><div class="kpi-val" id="valPackPcs">0</div></div>
      <div class="kpi-box"><div class="kpi-lbl">Box MRP</div><div class="kpi-val" id="valBoxMrp">0.00</div></div>
      <div class="kpi-box"><div class="kpi-lbl">Base TP</div><div class="kpi-val" id="valBaseTp">0.00</div></div>
    </div>
    <div class="scheme-strip">
      <div class="scheme-pill">Retail Scheme: Rs. <span id="valRetScheme">0.00</span></div>
      <div class="scheme-pill">WS Scheme: Rs. <span id="valWsScheme">0.00</span></div>
    </div>
  </div>

  <div class="compare-grid">
    <div class="col-card nf">
      <div class="col-head">
        <div class="col-head-title">NON-FILER</div>
        <div class="col-head-sub">2.5% Adv. Tax</div>
      </div>
      <div class="rate-list">
        <div class="rate-item">
          <div class="rate-top"><span class="rate-tag">RET 3%</span><span class="margin-tag" id="mNf3">0.00%</span></div>
          <div class="rate-val"><span>Rs.</span><b id="rNf3">0.00</b></div>
        </div>
        <div class="rate-item">
          <div class="rate-top"><span class="rate-tag">RET 4%</span><span class="margin-tag" id="mNf4">0.00%</span></div>
          <div class="rate-val"><span>Rs.</span><b id="rNf4">0.00</b></div>
        </div>
        <div class="rate-item">
          <div class="rate-top"><span class="rate-tag">RET 5%</span><span class="margin-tag" id="mNf5">0.00%</span></div>
          <div class="rate-val"><span>Rs.</span><b id="rNf5">0.00</b></div>
        </div>
        <div class="rate-item ws">
          <div class="rate-top"><span class="rate-tag">WS 7% NET</span><span class="margin-tag" id="mNf7">0.00%</span></div>
          <div class="rate-val"><span>Rs.</span><b id="rNf7">0.00</b></div>
        </div>
      </div>
    </div>

    <div class="col-card filer">
      <div class="col-head">
        <div class="col-head-title">FILER</div>
        <div class="col-head-sub">0.5% Adv. Tax</div>
      </div>
      <div class="rate-list">
        <div class="rate-item">
          <div class="rate-top"><span class="rate-tag">RET 3%</span><span class="margin-tag" id="mF3">0.00%</span></div>
          <div class="rate-val"><span>Rs.</span><b id="rF3">0.00</b></div>
        </div>
        <div class="rate-item">
          <div class="rate-top"><span class="rate-tag">RET 4%</span><span class="margin-tag" id="mF4">0.00%</span></div>
          <div class="rate-val"><span>Rs.</span><b id="rF4">0.00</b></div>
        </div>
        <div class="rate-item">
          <div class="rate-top"><span class="rate-tag">RET 5%</span><span class="margin-tag" id="mF5">0.00%</span></div>
          <div class="rate-val"><span>Rs.</span><b id="rF5">0.00</b></div>
        </div>
        <div class="rate-item ws">
          <div class="rate-top"><span class="rate-tag">WS 7% NET</span><span class="margin-tag" id="mF7">0.00%</span></div>
          <div class="rate-val"><span>Rs.</span><b id="rF7">0.00</b></div>
        </div>
      </div>
    </div>
  </div>

  <div class="card">
    <div class="diff-pill">Filer WS Savings: Rs. <span id="valWsDiff">0.00</span></div>
    <div class="action-row">
      <button type="button" class="copy-btn text-btn" id="btnCopyQuote">📋 Copy Text</button>
      <button type="button" class="copy-btn img-btn" id="btnCopyImg">📷 Share / Save Image</button>
    </div>
  </div>

  </div>

  <div id="psOffersPage" class="page-panel hidden">
    <div class="card">
      <div class="offer-summary-grid">
        <div class="offer-kpi"><div class="offer-kpi-lbl">Total Offers</div><div class="offer-kpi-val" id="offKpiTotal">0</div></div>
        <div class="offer-kpi ret"><div class="offer-kpi-lbl">Retail Schemes</div><div class="offer-kpi-val" id="offKpiRet">0</div></div>
        <div class="offer-kpi ws"><div class="offer-kpi-lbl">WS Schemes</div><div class="offer-kpi-val" id="offKpiWs">0</div></div>
      </div>
    </div>

    <div class="card">
      <div class="div-pills" id="offerFilterPills">
        <button type="button" class="div-pill active" data-off="ALL">ALL OFFERS</button>
        <button type="button" class="div-pill" data-off="RET">RETAIL</button>
        <button type="button" class="div-pill" data-off="WS">WHOLESALE</button>
        <button type="button" class="div-pill" data-off="BAKERY">BAKERY</button>
        <button type="button" class="div-pill" data-off="BISCUITS">BISCUITS</button>
        <button type="button" class="div-pill" data-off="CONFECTIONERY">CONF</button>
      </div>
      <input id="offerSearchInput" class="search-input" type="search" placeholder="Search offer SKU ya product name..." style="margin-bottom:8px;" />
      <button type="button" class="copy-btn text-btn" id="btnCopyOffersText" style="width:100%;">📋 Copy Active Offers (WhatsApp)</button>
    </div>

    <div id="offersList" class="offer-list"></div>
  </div>

  <div class="footer-note">Auto-linked with Mayfair Sales Pro Price Structure &bull; Net Margin = (MRP - Net Landing) / MRP</div>
</div>

<script>
const PS_DATA = ${jsonPayload};

const round2 = (n) => Math.round((Number(n || 0) + Number.EPSILON) * 100) / 100;
const fmt2 = (v) => Number(v || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtPct = (v) => Number(v || 0).toFixed(2) + '%';

function extractUnitMRP(desc) {
  const u = String(desc || '').toUpperCase();
  const m = u.match(/(?:RS\\.|RE\\.)\\s*([0-9]+(?:\\.[0-9]+)?)/);
  return m ? Number(m[1]) : 5;
}

function extractPackPcs(desc) {
  const u = String(desc || '').toUpperCase();
  const pStart = u.lastIndexOf('(');
  const pEnd = u.lastIndexOf(')');
  if (pStart < 0 || pEnd <= pStart) return 0;
  const parts = u.slice(pStart + 1, pEnd).split('X');
  const extractNum = (s) => {
    const nm = String(s || '').trim().match(/^([0-9]+(?:\\.[0-9]+)?)/);
    return nm ? Number(nm[1]) : 0;
  };
  if (parts.length >= 3) {
    return parts[1].includes('+') ? extractNum(parts[1].split('+')[0]) : extractNum(parts[1]);
  }
  if (parts.length === 2) return extractNum(parts[0]);
  return 0;
}

function computeMetrics(item) {
  const unitMrp = item.customUnitMRP > 0 ? Number(item.customUnitMRP) : extractUnitMRP(item.desc);
  const packPcs = item.customPackPcs > 0 ? Number(item.customPackPcs) : extractPackPcs(item.desc);
  const totalMrp = round2(unitMrp * packPcs);
  const retTO = Number(item.retTO || 0);
  const wsTO = Number(item.wsTO || 0);
  const fixedGst = Number(item.fixedGst || 0);
  const displayTP = Number(item.displayTP || 0);
  const rawInvTP = Number(item.invTPExcl || 0);
  const invTP = rawInvTP > 0
    ? rawInvTP
    : (displayTP > 0 ? (item.isBakery ? round2(displayTP / 1.22) : round2(Math.max(0, displayTP - fixedGst))) : 0);
  const baseTP = displayTP > 0
    ? displayTP
    : (item.isBakery ? round2(invTP * 1.22) : round2(invTP + fixedGst));

  const calcRate = (discPct, scheme, advFactor) => {
    const netExcl = round2(invTP * (1 - discPct)) - scheme;
    if (item.isBakery) return round2((netExcl * 1.22) * advFactor);
    return round2((netExcl + fixedGst) * advFactor);
  };

  const nfRet3 = calcRate(0.03, retTO, 1.025);
  const nfRet4 = calcRate(0.04, retTO, 1.025);
  const nfRet5 = calcRate(0.05, retTO, 1.025);
  const fRet3 = calcRate(0.03, retTO, 1.005);
  const fRet4 = calcRate(0.04, retTO, 1.005);
  const fRet5 = calcRate(0.05, retTO, 1.005);
  const nfWs7 = calcRate(0.07, wsTO, 1.025);
  const fWs7 = calcRate(0.07, wsTO, 1.005);
  const calcMargin = (rate) => (totalMrp > 0 ? ((totalMrp - rate) / totalMrp) * 100 : 0);

  return {
    unitMrp, packPcs, totalMrp, baseTP, retTO, wsTO,
    nfRet3, nfRet4, nfRet5, nfWs7,
    nfRet3M: calcMargin(nfRet3), nfRet4M: calcMargin(nfRet4), nfRet5M: calcMargin(nfRet5), nfWs7M: calcMargin(nfWs7),
    fRet3, fRet4, fRet5, fWs7,
    fRet3M: calcMargin(fRet3), fRet4M: calcMargin(fRet4), fRet5M: calcMargin(fRet5), fWs7M: calcMargin(fWs7),
    wsDiff: round2(nfWs7 - fWs7)
  };
}

let activeDiv = 'ALL';
let filteredList = [];
let selectedIdx = 0;

const el = (id) => document.getElementById(id);

function closeMenu() {
  el('skuMenu').classList.remove('open');
  el('skuTrigger').classList.remove('open');
}

function populateDropdown() {
  const q = (el('searchInput').value || '').trim().toLowerCase();
  const prevSku = filteredList[selectedIdx] ? String(filteredList[selectedIdx].sku) : '';
  filteredList = PS_DATA.filter((r) => {
    if (activeDiv !== 'ALL' && r.div !== activeDiv) return false;
    if (!q) return true;
    return String(r.sku || '').toLowerCase().includes(q) ||
      String(r.desc || '').toLowerCase().includes(q) ||
      String(r.group || '').toLowerCase().includes(q);
  });

  el('skuCountLbl').textContent = filteredList.length;
  const menu = el('skuMenu');
  menu.innerHTML = '';

  if (!filteredList.length) {
    selectedIdx = -1;
    el('skuTriggerText').textContent = 'Koi SKU nahi mila';
    menu.innerHTML = '<div style="padding:12px;text-align:center;font-size:12px;color:#64748b;">Koi SKU nahi mila</div>';
    renderSelectedSku();
    return;
  }

  const foundIdx = prevSku ? filteredList.findIndex((r) => String(r.sku) === prevSku) : -1;
  selectedIdx = foundIdx >= 0 ? foundIdx : 0;

  let curGroup = '';
  filteredList.forEach((item, idx) => {
    const gLabel = item.div + ' — ' + item.group;
    if (gLabel !== curGroup) {
      curGroup = gLabel;
      const gDiv = document.createElement('div');
      gDiv.className = 'sku-menu-grp';
      gDiv.textContent = gLabel;
      menu.appendChild(gDiv);
    }
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sku-menu-item' + (idx === selectedIdx ? ' active' : '');
    btn.dataset.idx = String(idx);
    btn.innerHTML = '<span class="sku-menu-code">' + item.sku + '</span><span class="sku-menu-desc">' + item.desc + '</span>';
    btn.addEventListener('click', () => {
      selectedIdx = idx;
      closeMenu();
      renderSelectedSku();
    });
    menu.appendChild(btn);
  });

  renderSelectedSku();
}

function renderSelectedSku() {
  const item = filteredList[selectedIdx];
  document.querySelectorAll('.sku-menu-item').forEach((b) => {
    b.classList.toggle('active', Number(b.dataset.idx) === selectedIdx);
  });
  if (!item) {
    el('skuTriggerText').textContent = 'Select SKU...';
    el('lblSkuCode').textContent = 'SKU --';
    el('lblSkuGroup').textContent = '--';
    el('lblSkuDesc').textContent = 'Koi SKU select nahi hua';
    return;
  }
  el('skuTriggerText').textContent = item.sku + ' — ' + item.desc;
  const m = computeMetrics(item);
  el('lblSkuCode').textContent = 'SKU ' + item.sku;
  el('lblSkuGroup').textContent = item.div + ' • ' + item.group;
  el('lblSkuDesc').textContent = item.desc;
  el('valUnitMrp').textContent = fmt2(m.unitMrp);
  el('valPackPcs').textContent = Math.round(m.packPcs);
  el('valBoxMrp').textContent = fmt2(m.totalMrp);
  el('valBaseTp').textContent = fmt2(m.baseTP);
  el('valRetScheme').textContent = fmt2(m.retTO);
  el('valWsScheme').textContent = fmt2(m.wsTO);

  el('rNf3').textContent = fmt2(m.nfRet3); el('mNf3').textContent = fmtPct(m.nfRet3M);
  el('rNf4').textContent = fmt2(m.nfRet4); el('mNf4').textContent = fmtPct(m.nfRet4M);
  el('rNf5').textContent = fmt2(m.nfRet5); el('mNf5').textContent = fmtPct(m.nfRet5M);
  el('rNf7').textContent = fmt2(m.nfWs7);  el('mNf7').textContent = fmtPct(m.nfWs7M);

  el('rF3').textContent = fmt2(m.fRet3);   el('mF3').textContent = fmtPct(m.fRet3M);
  el('rF4').textContent = fmt2(m.fRet4);   el('mF4').textContent = fmtPct(m.fRet4M);
  el('rF5').textContent = fmt2(m.fRet5);   el('mF5').textContent = fmtPct(m.fRet5M);
  el('rF7').textContent = fmt2(m.fWs7);    el('mF7').textContent = fmtPct(m.fWs7M);
  el('valWsDiff').textContent = fmt2(m.wsDiff);
}

el('skuTrigger').addEventListener('click', (e) => {
  e.stopPropagation();
  const isOpen = el('skuMenu').classList.toggle('open');
  el('skuTrigger').classList.toggle('open', isOpen);
});

document.addEventListener('click', (e) => {
  if (!e.target.closest('.sku-nav-row') && !e.target.closest('#skuMenu')) {
    closeMenu();
  }
});

el('divPills').addEventListener('click', (e) => {
  const btn = e.target.closest('.div-pill');
  if (!btn) return;
  activeDiv = btn.dataset.div || 'ALL';
  document.querySelectorAll('.div-pill').forEach((b) => b.classList.toggle('active', b === btn));
  populateDropdown();
});

el('searchInput').addEventListener('input', populateDropdown);

el('btnPrevSku').addEventListener('click', () => {
  if (selectedIdx > 0) {
    selectedIdx -= 1;
    renderSelectedSku();
  }
});

el('btnNextSku').addEventListener('click', () => {
  if (selectedIdx < filteredList.length - 1) {
    selectedIdx += 1;
    renderSelectedSku();
  }
});

function copyTextFallback(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.left = '-9999px';
  ta.style.top = '0';
  document.body.appendChild(ta);
  ta.focus();
  ta.select();
  ta.setSelectionRange(0, ta.value.length);
  let ok = false;
  try { ok = document.execCommand('copy'); } catch {}
  document.body.removeChild(ta);
  return ok;
}

el('btnCopyQuote').addEventListener('click', async () => {
  const item = filteredList[selectedIdx];
  if (!item) return;
  const m = computeMetrics(item);
  const text = [
    '*' + item.sku + ' — ' + item.desc + '*',
    'Box MRP: Rs. ' + fmt2(m.totalMrp) + ' | Base TP: Rs. ' + fmt2(m.baseTP),
    'Ret. Scheme: Rs. ' + fmt2(m.retTO) + ' | WS Scheme: Rs. ' + fmt2(m.wsTO),
    '',
    '*NON-FILER (2.5% Adv. Tax)*',
    '• Ret 3%: Rs. ' + fmt2(m.nfRet3) + ' (' + fmtPct(m.nfRet3M) + ')',
    '• Ret 4%: Rs. ' + fmt2(m.nfRet4) + ' (' + fmtPct(m.nfRet4M) + ')',
    '• Ret 5%: Rs. ' + fmt2(m.nfRet5) + ' (' + fmtPct(m.nfRet5M) + ')',
    '• WS 7%: Rs. ' + fmt2(m.nfWs7) + ' (' + fmtPct(m.nfWs7M) + ')',
    '',
    '*FILER (0.5% Adv. Tax)*',
    '• Ret 3%: Rs. ' + fmt2(m.fRet3) + ' (' + fmtPct(m.fRet3M) + ')',
    '• Ret 4%: Rs. ' + fmt2(m.fRet4) + ' (' + fmtPct(m.fRet4M) + ')',
    '• Ret 5%: Rs. ' + fmt2(m.fRet5) + ' (' + fmtPct(m.fRet5M) + ')',
    '• WS 7%: Rs. ' + fmt2(m.fWs7) + ' (' + fmtPct(m.fWs7M) + ')'
  ].join('\\n');

  let copied = copyTextFallback(text);
  if (!copied && navigator.clipboard && navigator.clipboard.writeText) {
    try { await navigator.clipboard.writeText(text); copied = true; } catch {}
  }
  const btn = el('btnCopyQuote');
  btn.textContent = copied ? '✅ Copied!' : '⚠️ Select & Copy';
  setTimeout(() => { btn.textContent = '📋 Copy Text'; }, 1600);
});

el('btnCopyImg').addEventListener('click', async () => {
  const item = filteredList[selectedIdx];
  if (!item) return;
  const m = computeMetrics(item);
  const w = 900, h = 640;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#eef2f7';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(24, 20, w - 48, 92);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('SKU ' + item.sku + ' — ' + item.desc, 44, 60);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText('Box MRP: Rs. ' + fmt2(m.totalMrp) + '   |   Base TP: Rs. ' + fmt2(m.baseTP) + '   |   Ret Schem: ' + fmt2(m.retTO) + '   |   WS Schem: ' + fmt2(m.wsTO), 44, 94);

  const drawCol = (x, title, sub, headColor, bgColor, rowsArr) => {
    const cw = 414;
    ctx.fillStyle = bgColor;
    ctx.fillRect(x, 130, cw, 430);
    ctx.fillStyle = headColor;
    ctx.fillRect(x, 130, cw, 62);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(title, x + cw / 2, 160);
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(sub, x + cw / 2, 182);

    rowsArr.forEach((rw, idx) => {
      const ry = 208 + idx * 86;
      ctx.fillStyle = rw.ws ? '#fffbeb' : '#ffffff';
      ctx.fillRect(x + 14, ry, cw - 28, 74);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 14, ry, cw - 28, 74);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#334155';
      ctx.font = 'bold 17px sans-serif';
      ctx.fillText(rw.label, x + 28, ry + 30);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText('Rs. ' + fmt2(rw.rate), x + 28, ry + 62);
      ctx.textAlign = 'right';
      ctx.fillStyle = headColor;
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(fmtPct(rw.margin), x + cw - 28, ry + 48);
    });
  };

  drawCol(24, 'NON-FILER', '2.5% Adv. Tax', '#b91c1c', '#fff5f5', [
    { label: 'RETAIL 3%', rate: m.nfRet3, margin: m.nfRet3M },
    { label: 'RETAIL 4%', rate: m.nfRet4, margin: m.nfRet4M },
    { label: 'RETAIL 5%', rate: m.nfRet5, margin: m.nfRet5M },
    { label: 'WS 7% NET', rate: m.nfWs7, margin: m.nfWs7M, ws: true }
  ]);
  drawCol(462, 'FILER', '0.5% Adv. Tax', '#15803d', '#f0fdf4', [
    { label: 'RETAIL 3%', rate: m.fRet3, margin: m.fRet3M },
    { label: 'RETAIL 4%', rate: m.fRet4, margin: m.fRet4M },
    { label: 'RETAIL 5%', rate: m.fRet5, margin: m.fRet5M },
    { label: 'WS 7% NET', rate: m.fWs7, margin: m.fWs7M, ws: true }
  ]);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#1e3a8a';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('Filer WS Savings: Rs. ' + fmt2(m.wsDiff) + '   •   Rehman Enterprises BR2 - Karachi (TSM Danish Rais)', w / 2, 602);

  canvas.toBlob(async (blob) => {
    if (!blob) return;
    const btn = el('btnCopyImg');
    try {
      if (navigator.clipboard && window.ClipboardItem) {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        btn.textContent = '✅ Image Copied!';
        setTimeout(() => { btn.textContent = '📷 Share / Save Image'; }, 1600);
        return;
      }
    } catch {}
    try {
      const file = new File([blob], 'Mayfair_SKU_' + item.sku + '.png', { type: 'image/png' });
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Mayfair SKU ' + item.sku });
        return;
      }
    } catch {}
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Mayfair_SKU_' + item.sku + '.png';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    btn.textContent = '✅ Image Saved!';
    setTimeout(() => { btn.textContent = '📷 Share / Save Image'; }, 1600);
  }, 'image/png');
});

/* Offers Page Logic */
let activeOfferFilter = 'ALL';
let filteredOffers = [];

function getOfferRows() {
  return PS_DATA.filter((r) => Number(r.retTO || 0) > 0 || Number(r.wsTO || 0) > 0);
}

function escapeHtmlSafe(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function switchPage(page) {
  const isOffers = page === 'offers';
  el('psFinderPage').classList.toggle('hidden', isOffers);
  el('psOffersPage').classList.toggle('hidden', !isOffers);
  el('tabBtnFinder').classList.toggle('active', !isOffers);
  el('tabBtnOffers').classList.toggle('active', isOffers);
  if (isOffers) renderOffersPage();
}

function jumpToSkuInFinder(skuCode) {
  activeDiv = 'ALL';
  document.querySelectorAll('#divPills .div-pill').forEach((b) => {
    b.classList.toggle('active', b.dataset.div === 'ALL');
  });
  el('searchInput').value = '';
  populateDropdown();
  const idx = filteredList.findIndex((r) => String(r.sku) === String(skuCode));
  if (idx >= 0) {
    selectedIdx = idx;
    renderSelectedSku();
  }
  switchPage('finder');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderOffersPage() {
  const allOffers = getOfferRows();
  const retCount = allOffers.filter((r) => Number(r.retTO || 0) > 0).length;
  const wsCount = allOffers.filter((r) => Number(r.wsTO || 0) > 0).length;
  el('offersTabCount').textContent = allOffers.length;
  el('offKpiTotal').textContent = allOffers.length;
  el('offKpiRet').textContent = retCount;
  el('offKpiWs').textContent = wsCount;

  const q = (el('offerSearchInput').value || '').trim().toLowerCase();
  filteredOffers = allOffers.filter((r) => {
    if (activeOfferFilter === 'RET' && Number(r.retTO || 0) <= 0) return false;
    if (activeOfferFilter === 'WS' && Number(r.wsTO || 0) <= 0) return false;
    if (['BAKERY', 'BISCUITS', 'CONFECTIONERY'].includes(activeOfferFilter) && r.div !== activeOfferFilter) return false;
    if (!q) return true;
    return String(r.sku || '').toLowerCase().includes(q) ||
      String(r.desc || '').toLowerCase().includes(q) ||
      String(r.group || '').toLowerCase().includes(q);
  });

  const listEl = el('offersList');
  listEl.innerHTML = '';
  if (!filteredOffers.length) {
    listEl.innerHTML = '<div class="offer-empty">Is filter pe koi active scheme / offer nahi mila.</div>';
    return;
  }

  const frag = document.createDocumentFragment();
  filteredOffers.forEach((item) => {
    const m = computeMetrics(item);
    const card = document.createElement('div');
    card.className = 'offer-card';
    const badges = [];
    if (m.retTO > 0) badges.push('<span class="offer-badge ret">Retail Offer: Rs. ' + fmt2(m.retTO) + '</span>');
    if (m.wsTO > 0) badges.push('<span class="offer-badge ws">WS Offer: Rs. ' + fmt2(m.wsTO) + '</span>');
    card.innerHTML =
      '<div class="offer-card-top">' +
        '<span class="sku-badge">SKU ' + escapeHtmlSafe(item.sku) + '</span>' +
        '<span class="offer-meta">' + escapeHtmlSafe(item.div) + ' &bull; ' + escapeHtmlSafe(item.group) + '</span>' +
      '</div>' +
      '<div class="offer-title">' + escapeHtmlSafe(item.desc) + '</div>' +
      '<div class="offer-badges" style="margin-bottom:0;">' + badges.join('') + '</div>';
    card.style.cursor = 'pointer';
    card.title = 'Tap to open in Price Finder';
    card.addEventListener('click', () => jumpToSkuInFinder(item.sku));
    frag.appendChild(card);
  });
  listEl.appendChild(frag);
}

el('tabBtnFinder').addEventListener('click', () => switchPage('finder'));
el('tabBtnOffers').addEventListener('click', () => switchPage('offers'));
el('offerFilterPills').addEventListener('click', (e) => {
  const btn = e.target.closest('.div-pill');
  if (!btn) return;
  activeOfferFilter = btn.dataset.off || 'ALL';
  document.querySelectorAll('#offerFilterPills .div-pill').forEach((b) => b.classList.toggle('active', b === btn));
  renderOffersPage();
});
el('offerSearchInput').addEventListener('input', renderOffersPage);
el('btnCopyOffersText').addEventListener('click', () => {
  if (!filteredOffers.length) {
    alert('Copy karne ke liye koi active offer nahi hai.');
    return;
  }
  const lines = ['*MAYFAIR ACTIVE OFFERS — BR2 KARACHI*', 'Filter: ' + activeOfferFilter + ' (' + filteredOffers.length + ' SKUs)', ''];
  filteredOffers.forEach((item, i) => {
    const parts = [];
    if (Number(item.retTO || 0) > 0) parts.push('RET: Rs. ' + fmt2(item.retTO));
    if (Number(item.wsTO || 0) > 0) parts.push('WS: Rs. ' + fmt2(item.wsTO));
    lines.push((i + 1) + '. [' + item.sku + '] ' + item.desc);
    lines.push('   ' + parts.join(' | '));
  });
  const txt = lines.join(String.fromCharCode(10));
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(txt).then(() => alert('Offers list copy ho gayi! WhatsApp pe paste karein.')).catch(() => {
      if (copyTextFallback(txt)) alert('Offers list copy ho gayi!');
    });
  } else if (copyTextFallback(txt)) {
    alert('Offers list copy ho gayi!');
  }
});

// Initialize badge count immediately
el('offersTabCount').textContent = getOfferRows().length;

populateDropdown();
</script>
</body>
</html>`;
}

function renderPriceStructure() {
  if (!psRowsState.length) loadPsRows();
  const tbody = $('priceStructureBody');
  if (!tbody) return;
  const hideMargins = localStorage.getItem(PS_HIDE_MARGINS_KEY) === '1';
  const wrap = $('psTableWrap');
  if (wrap) {
    wrap.classList.toggle('ps-hide-margins', hideMargins);
  }
  if ($('psThNfWsGroup')) $('psThNfWsGroup').colSpan = hideMargins ? 1 : 2;
  if ($('psThFilerWsGroup')) $('psThFilerWsGroup').colSpan = hideMargins ? 1 : 3;
  if ($('btnPsHideMargins')) $('btnPsHideMargins').classList.toggle('btn-primary', hideMargins);
  if ($('btnPsUnhideMargins')) $('btnPsUnhideMargins').classList.toggle('btn-primary', !hideMargins);

  const q = ($('psSearchInput')?.value || '').trim().toLowerCase();
  const filtered = psRowsState
    .map((item, idx) => ({ item, idx }))
    .filter(({ item }) => !q || item.sku.toLowerCase().includes(q) || item.desc.toLowerCase().includes(q) || item.group.toLowerCase().includes(q) || item.div.toLowerCase().includes(q));

  const fmt2 = (v) => Number(v || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmtPct = (v) => `${Number(v || 0).toFixed(2)}%`;
  const visibleColCount = hideMargins ? 16 : 25;

  let html = '';
  let lastDiv = '';
  let lastGroup = '';
  for (const { item, idx } of filtered) {
    if (item.div !== lastDiv) {
      lastDiv = item.div;
      lastGroup = '';
      html += `<tr class="ps-main-sec-row" data-ps-div="${escapeHtml(item.div)}"><td colspan="${visibleColCount}" style="background:${item.bg || '#e3f2fd'};color:${item.fg || '#0d47a1'};">${escapeHtml(item.divTitle || item.div)}</td></tr>`;
    }
    if (item.group !== lastGroup) {
      lastGroup = item.group;
      html += `<tr class="ps-sub-grp-row" data-ps-div="${escapeHtml(item.div)}"><td colspan="${visibleColCount}">» ${escapeHtml(item.group)}</td></tr>`;
    }
    const m = computePsMetrics(item);
    html += `
      <tr class="ps-data-row" data-ps-div="${escapeHtml(item.div)}" data-ps-row-idx="${idx}">
        <td style="font-weight:800;">${escapeHtml(item.sku)}</td>
        <td class="ps-desc-cell">${escapeHtml(item.desc)}</td>
        <td>${fmt2(m.unitMrp)}</td>
        <td>${Math.round(m.packPcs)}</td>
        <td style="font-weight:800;">${fmt2(m.totalMrp)}</td>
        <td><input class="ps-scheme-input" type="number" step="0.01" data-ps-idx="${idx}" data-ps-field="retTO" value="${Number(item.retTO || 0).toFixed(2)}" /></td>
        <td><input class="ps-scheme-input" type="number" step="0.01" data-ps-idx="${idx}" data-ps-field="wsTO" value="${Number(item.wsTO || 0).toFixed(2)}" /></td>
        <td style="font-weight:800;">${fmt2(Number(item.displayTP || 0) > 0 ? item.displayTP : (item.isBakery ? psRound2(Number(item.invTPExcl || 0) * 1.22) : psRound2(Number(item.invTPExcl || 0) + Number(item.fixedGst || 0))))}</td>
        <td>${fmt2(m.nfRet3)}</td>
        <td>${fmt2(m.nfRet4)}</td>
        <td>${fmt2(m.nfRet5)}</td>
        <td class="ps-col-margin ps-nf-margin">${fmtPct(m.nfRet3M)}</td>
        <td class="ps-col-margin ps-nf-margin">${fmtPct(m.nfRet4M)}</td>
        <td class="ps-col-margin ps-nf-margin">${fmtPct(m.nfRet5M)}</td>
        <td>${fmt2(m.fRet3)}</td>
        <td>${fmt2(m.fRet4)}</td>
        <td>${fmt2(m.fRet5)}</td>
        <td class="ps-col-margin ps-f-margin">${fmtPct(m.fRet3M)}</td>
        <td class="ps-col-margin ps-f-margin">${fmtPct(m.fRet4M)}</td>
        <td class="ps-col-margin ps-f-margin">${fmtPct(m.fRet5M)}</td>
        <td>${fmt2(m.nfWs7)}</td>
        <td class="ps-col-margin ps-nf-ws-margin">${fmtPct(m.nfWs7M)}</td>
        <td>${fmt2(m.fWs7)}</td>
        <td class="ps-col-margin ps-f-ws-margin">${fmtPct(m.fWs7M)}</td>
        <td class="ps-col-margin" style="font-weight:700;">${fmt2(m.wsDiff)}</td>
      </tr>
    `;
  }
  tbody.innerHTML = html || `<tr><td colspan="${visibleColCount}" style="text-align:center;padding:24px;">Koi matching SKU nahi mila.</td></tr>`;

  tbody.querySelectorAll('.ps-scheme-input').forEach((inp) => {
    inp.addEventListener('change', (e) => {
      const idx = Number(e.target.dataset.psIdx);
      const field = e.target.dataset.psField;
      if (!psRowsState[idx] || !field) return;
      psRowsState[idx][field] = Number(e.target.value || 0);
      savePsRows();
      renderPriceStructure();
    });
  });
}

function initPriceStructure() {
  loadPsRows();
  $('btnOpenPriceStructure')?.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
    $('tab-pricestructure')?.classList.add('active');
    renderPriceStructure();
  });
  $('btnPsBackDash')?.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
    document.querySelector('.tab-btn[data-tab="dashboard"]')?.classList.add('active');
    $('tab-dashboard')?.classList.add('active');
  });
  $('btnPsHideMargins')?.addEventListener('click', () => {
    localStorage.setItem(PS_HIDE_MARGINS_KEY, '1');
    renderPriceStructure();
  });
  $('btnPsUnhideMargins')?.addEventListener('click', () => {
    localStorage.setItem(PS_HIDE_MARGINS_KEY, '0');
    renderPriceStructure();
  });
  const copyPsDivisionImage = async (divs, label) => {
    const table = $('priceStructureTable');
    if (!table) return;
    const grid = buildTableGrid(table);
    const rowIndices = [];
    const headCount = table.tHead ? Array.from(table.tHead.rows).filter((tr) => tr.offsetParent !== null).length : 0;
    for (let r = 0; r < headCount; r++) rowIndices.push(r);
    for (let r = headCount; r < grid.numRows; r++) {
      const firstCell = grid.matrix[r]?.[0]?.el;
      const tr = firstCell?.parentElement;
      if (tr && divs.includes(tr.dataset.psDiv)) rowIndices.push(r);
    }
    if (rowIndices.length <= headCount) {
      showToast(`${label} me koi visible row nahi mili.`);
      return;
    }
    await copyTableRowListAsImage(table, rowIndices, 0, grid.numCols - 1, `${label} HD Image copy ho gayi! (WhatsApp pe Ctrl+V karein)`);
  };
  $('btnPsCopyBakBis')?.addEventListener('click', () => copyPsDivisionImage(['BAKERY', 'BISCUITS'], 'BAK + BIS'));
  $('btnPsCopyConf')?.addEventListener('click', () => copyPsDivisionImage(['CONFECTIONERY'], 'CONF'));
  $('psSearchInput')?.addEventListener('input', renderPriceStructure);
  $('btnPsDownloadHtml')?.addEventListener('click', async () => {
    if (!window.api?.exportPsMobileHtml) return;
    const htmlContent = buildPsMobileHtmlDocument(psRowsState);
    const res = await window.api.exportPsMobileHtml(htmlContent);
    if (res?.canceled) return;
    if (res?.ok) {
      pushNotification('success', 'Mobile HTML Saved & Linked', `Price Structure HTML saved: ${res.filePath}`);
      showToast('Mobile HTML download & link ho gayi! Ab koi bhi change hoga to yeh file auto-update hogi.');
    } else {
      showToast(res?.error || 'HTML export failed');
    }
  });
  $('btnPsExportSchemes')?.addEventListener('click', async () => {
    if (!window.api?.exportPsSchemesExcel) return;
    const res = await window.api.exportPsSchemesExcel(psRowsState);
    if (res?.canceled) return;
    if (res?.ok) showToast(`Scheme Excel download ho gayi (${res.count} SKUs)!`);
    else showToast(res?.error || 'Excel export failed');
  });
  $('btnPsImportSchemes')?.addEventListener('click', async () => {
    if (!window.api?.importPsSchemesExcel) return;
    const res = await window.api.importPsSchemesExcel();
    if (res?.canceled) return;
    if (!res?.ok) {
      showToast(res?.error || 'Excel upload failed');
      return;
    }
    const map = new Map(res.updates.map((u) => [String(u.sku).trim().toUpperCase(), u]));
    let updatedCount = 0;
    psRowsState.forEach((row) => {
      const hit = map.get(String(row.sku || '').trim().toUpperCase());
      if (hit) {
        if (Number.isFinite(hit.retTO)) row.retTO = hit.retTO;
        if (Number.isFinite(hit.wsTO)) row.wsTO = hit.wsTO;
        updatedCount++;
      }
    });
    savePsRows();
    renderPriceStructure();
    pushNotification('success', 'Price Structure Schemes Updated', `${updatedCount} SKUs updated from ${res.fileName}`);
    showToast(`${updatedCount} SKUs ki Retail/WS Schemes update ho gayin!`);
  });
  $('btnPsResetSchemes')?.addEventListener('click', () => {
    psRowsState.forEach((r) => { r.retTO = 0; r.wsTO = 0; });
    savePsRows();
    renderPriceStructure();
    showToast('Tamam SKUs ki Retail aur WS Scheme reset ho kar 0.00 ho gayi hain!');
  });
  let psEditingIdx = -1;
  let psCtxTargetIdx = -1;
  let psBaseTpManuallyEdited = false;
  let psInvTpManuallyEdited = false;

  const populatePsGroupDropdown = (selectedGroup = '') => {
    const div = $('psNewDiv')?.value || 'BISCUITS';
    const sel = $('psNewGroupSelect');
    const customInp = $('psNewGroupCustom');
    if (!sel) return;
    const seen = new Set();
    const groups = [];
    psRowsState.forEach((r) => {
      if (r.div === div && r.group && !seen.has(r.group)) {
        seen.add(r.group);
        groups.push(r.group);
      }
    });
    sel.innerHTML = groups.map((g) => `<option value="${escapeHtml(g)}">${escapeHtml(g)}</option>`).join('') +
      '<option value="__NEW__">+ Add New Group...</option>';
    if (selectedGroup && groups.includes(selectedGroup)) {
      sel.value = selectedGroup;
    }
    if (customInp) {
      customInp.value = '';
      customInp.classList.toggle('hidden', sel.value !== '__NEW__');
    }
  };

  const autoCalcBaseTpInModal = () => {
    if (psBaseTpManuallyEdited) return;
    const div = $('psNewDiv')?.value || 'BISCUITS';
    const invExcl = Number($('psNewInvTpExcl')?.value || 0);
    const fixedGst = Number($('psNewFixedGst')?.value || 0);
    if (invExcl <= 0) return;
    const autoTp = div === 'BAKERY' ? psRound2(invExcl * 1.22) : psRound2(invExcl + fixedGst);
    if ($('psNewBaseTp')) $('psNewBaseTp').value = autoTp.toFixed(2);
  };

  const autoCalcInvTpInModal = () => {
    if (psInvTpManuallyEdited) return;
    const div = $('psNewDiv')?.value || 'BISCUITS';
    const baseTp = Number($('psNewBaseTp')?.value || 0);
    const fixedGst = Number($('psNewFixedGst')?.value || 0);
    if (baseTp <= 0) return;
    const autoInv = div === 'BAKERY' ? psRound2(baseTp / 1.22) : psRound2(Math.max(0, baseTp - fixedGst));
    if ($('psNewInvTpExcl')) $('psNewInvTpExcl').value = autoInv.toFixed(2);
  };

  const openPsSkuModal = (editIdx = -1) => {
    psEditingIdx = editIdx;
    const item = editIdx >= 0 ? psRowsState[editIdx] : null;
    if ($('psModalTitle')) $('psModalTitle').textContent = item ? `Edit SKU: ${item.sku}` : '+ ADD NEW SKU (Price Structure)';
    if ($('psModalSub')) $('psModalSub').textContent = item ? 'SKU ki details update karein — rates aur margins automatic recalculate honge' : 'Naya SKU add karein — S&D Pro Tax Engine aur Net Margin automatic calculate hoga';
    if ($('btnSavePsNewSku')) $('btnSavePsNewSku').textContent = item ? 'Update SKU' : 'Save SKU to Price Structure';

    if ($('psNewDiv')) $('psNewDiv').value = item ? item.div : 'BISCUITS';
    populatePsGroupDropdown(item ? item.group : '');
    if ($('psNewSku')) $('psNewSku').value = item ? item.sku : '';
    if ($('psNewDesc')) $('psNewDesc').value = item ? item.desc : '';
    if ($('psNewUnitMrp')) $('psNewUnitMrp').value = item ? Number(item.customUnitMRP || 0) : 0;
    if ($('psNewPackPcs')) $('psNewPackPcs').value = item ? Number(item.customPackPcs || 0) : 0;
    if ($('psNewRetSchem')) $('psNewRetSchem').value = item ? Number(item.retTO || 0) : 0;
    if ($('psNewWsSchem')) $('psNewWsSchem').value = item ? Number(item.wsTO || 0) : 0;
    if ($('psNewBaseTp')) $('psNewBaseTp').value = item ? Number(item.displayTP || 0) : '';
    if ($('psNewInvTpExcl')) $('psNewInvTpExcl').value = item ? Number(item.invTPExcl || 0) : '';
    if ($('psNewFixedGst')) $('psNewFixedGst').value = item ? Number(item.fixedGst || 0) : '';
    psBaseTpManuallyEdited = !!(item && Number(item.displayTP || 0) > 0);
    psInvTpManuallyEdited = !!(item && Number(item.invTPExcl || 0) > 0);
    if (!psBaseTpManuallyEdited) autoCalcBaseTpInModal();
    if (!psInvTpManuallyEdited) autoCalcInvTpInModal();
    $('psAddSkuModal')?.classList.remove('hidden');
  };

  $('psNewDiv')?.addEventListener('change', () => {
    populatePsGroupDropdown();
    autoCalcBaseTpInModal();
    autoCalcInvTpInModal();
  });
  $('psNewInvTpExcl')?.addEventListener('input', () => {
    const val = ($('psNewInvTpExcl')?.value || '').trim();
    psInvTpManuallyEdited = val !== '' && Number(val) > 0;
    autoCalcBaseTpInModal();
  });
  $('psNewFixedGst')?.addEventListener('input', () => {
    autoCalcBaseTpInModal();
    autoCalcInvTpInModal();
  });
  $('psNewBaseTp')?.addEventListener('input', () => {
    const val = ($('psNewBaseTp')?.value || '').trim();
    psBaseTpManuallyEdited = val !== '' && Number(val) > 0;
    autoCalcInvTpInModal();
  });
  $('psNewGroupSelect')?.addEventListener('change', () => {
    const isNew = $('psNewGroupSelect')?.value === '__NEW__';
    $('psNewGroupCustom')?.classList.toggle('hidden', !isNew);
    if (isNew) $('psNewGroupCustom')?.focus();
  });
  $('btnPsAddSku')?.addEventListener('click', () => openPsSkuModal(-1));
  $('btnPsExportTable')?.addEventListener('click', () => {
    const tbl = $('priceStructureTable');
    if (tbl && typeof exportHtmlTableToStyledExcel === 'function') {
      exportHtmlTableToStyledExcel(tbl, $('btnPsExportTable'));
    }
  });

  $('btnClosePsAddModal')?.addEventListener('click', () => $('psAddSkuModal')?.classList.add('hidden'));
  $('psAddSkuBackdrop')?.addEventListener('click', () => $('psAddSkuModal')?.classList.add('hidden'));

  // Right-click context menu on Price Structure SKU rows
  const psCtxMenu = $('psContextMenu');
  const hidePsCtxMenu = () => psCtxMenu?.classList.add('hidden');
  $('priceStructureBody')?.addEventListener('contextmenu', (e) => {
    const tr = e.target.closest('tr.ps-data-row');
    if (!tr || !psCtxMenu) return;
    e.preventDefault();
    psCtxTargetIdx = Number(tr.dataset.psRowIdx);
    if (!Number.isFinite(psCtxTargetIdx) || !psRowsState[psCtxTargetIdx]) return;
    psCtxMenu.style.left = `${Math.min(e.clientX, window.innerWidth - 190)}px`;
    psCtxMenu.style.top = `${Math.min(e.clientY, window.innerHeight - 100)}px`;
    psCtxMenu.classList.remove('hidden');
  });
  document.addEventListener('click', (e) => {
    if (psCtxMenu && !psCtxMenu.contains(e.target)) hidePsCtxMenu();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') hidePsCtxMenu();
  });
  $('psCtxEditBtn')?.addEventListener('click', () => {
    hidePsCtxMenu();
    if (psCtxTargetIdx >= 0 && psRowsState[psCtxTargetIdx]) openPsSkuModal(psCtxTargetIdx);
  });
  $('psCtxDeleteBtn')?.addEventListener('click', () => {
    hidePsCtxMenu();
    if (psCtxTargetIdx >= 0 && psRowsState[psCtxTargetIdx]) {
      const removed = psRowsState.splice(psCtxTargetIdx, 1)[0];
      psCtxTargetIdx = -1;
      savePsRows();
      renderPriceStructure();
      showToast(`SKU ${removed.sku} delete ho gaya!`);
    }
  });

  $('btnSavePsNewSku')?.addEventListener('click', () => {
    const div = $('psNewDiv')?.value || 'BISCUITS';
    const divMeta = {
      BAKERY: { divTitle: '1. BAKERY DIVISION', bg: '#e3f2fd', fg: '#0d47a1', isBakery: true },
      BISCUITS: { divTitle: '2. BISCUITS DIVISION', bg: '#fff3e0', fg: '#e65100', isBakery: false },
      CONFECTIONERY: { divTitle: '3. CONFECTIONERY DIVISION', bg: '#e8f5e9', fg: '#1b5e20', isBakery: false }
    }[div];
    const selVal = $('psNewGroupSelect')?.value || '';
    const groupName = selVal === '__NEW__'
      ? ($('psNewGroupCustom')?.value || '').trim()
      : selVal.trim();
    if (!groupName) {
      showToast('Group Name select karein ya naya group likhein!');
      return;
    }
    const sku = ($('psNewSku')?.value || '').trim();
    const desc = ($('psNewDesc')?.value || '').trim();
    if (!sku || !desc) {
      showToast('SKU Code aur Description lazmi likhein!');
      return;
    }
    let invTPExcl = Number($('psNewInvTpExcl')?.value || 0);
    const fixedGst = Number($('psNewFixedGst')?.value || 0);
    let displayTP = Number($('psNewBaseTp')?.value || 0);
    if (displayTP <= 0 && invTPExcl > 0) {
      displayTP = divMeta.isBakery ? psRound2(invTPExcl * 1.22) : psRound2(invTPExcl + fixedGst);
    }
    if (invTPExcl <= 0 && displayTP > 0) {
      invTPExcl = divMeta.isBakery ? psRound2(displayTP / 1.22) : psRound2(Math.max(0, displayTP - fixedGst));
    }
    const newItem = {
      div,
      divTitle: divMeta.divTitle,
      bg: divMeta.bg,
      fg: divMeta.fg,
      group: groupName,
      sku,
      desc,
      wt: '',
      retTO: Number($('psNewRetSchem')?.value || 0),
      wsTO: Number($('psNewWsSchem')?.value || 0),
      displayTP,
      invTPExcl,
      fixedGst,
      isBakery: divMeta.isBakery,
      customUnitMRP: Number($('psNewUnitMrp')?.value || 0),
      customPackPcs: Number($('psNewPackPcs')?.value || 0)
    };
    if (psEditingIdx >= 0 && psRowsState[psEditingIdx]) {
      const oldItem = psRowsState[psEditingIdx];
      if (oldItem.div === div && oldItem.group === groupName) {
        psRowsState[psEditingIdx] = newItem;
      } else {
        psRowsState.splice(psEditingIdx, 1);
        let insertIdx = -1;
        for (let i = psRowsState.length - 1; i >= 0; i--) {
          if (psRowsState[i].div === div && psRowsState[i].group === groupName) { insertIdx = i; break; }
        }
        if (insertIdx < 0) insertIdx = psRowsState.map((r) => r.div).lastIndexOf(div);
        if (insertIdx >= 0) psRowsState.splice(insertIdx + 1, 0, newItem);
        else psRowsState.push(newItem);
      }
      showToast(`SKU ${sku} update ho gaya!`);
    } else {
      let insertIdx = -1;
      for (let i = psRowsState.length - 1; i >= 0; i--) {
        if (psRowsState[i].div === div && psRowsState[i].group === groupName) { insertIdx = i; break; }
      }
      if (insertIdx < 0) insertIdx = psRowsState.map((r) => r.div).lastIndexOf(div);
      if (insertIdx >= 0) psRowsState.splice(insertIdx + 1, 0, newItem);
      else psRowsState.push(newItem);
      showToast(`SKU ${sku} (${groupName}) Price Structure mein add ho gaya!`);
    }
    psEditingIdx = -1;
    savePsRows();
    renderPriceStructure();
    $('psAddSkuModal')?.classList.add('hidden');
  });
}


// =======================================================
// FIREBASE CENTRALIZED REALTIME SYNC ENGINE
// =======================================================
const FB_CLIENT_ID = 'pc_' + Math.random().toString(36).slice(2, 10);
let fbConfig = { dbUrl: '', authSecret: '', roomKey: 'rehman_br2_karachi', deviceName: 'PC-1', lastSyncAt: 0 };
let fbEventSource = null;
let fbPushTimer = null;
let fbIsApplyingRemote = false;
let fbIsPushing = false;

function setCloudSyncBadge(mode, text) {
  const btn = $('btnCloudSync');
  if (!btn) return;
  btn.textContent = text;
  btn.style.background = '';
  btn.style.color = '';
  btn.style.borderColor = '';
  if (mode === 'synced') {
    btn.style.background = '#15803d';
    btn.style.color = '#fff';
  } else if (mode === 'syncing') {
    btn.style.background = '#1d4ed8';
    btn.style.color = '#fff';
  } else if (mode === 'error') {
    btn.style.background = '#b91c1c';
    btn.style.color = '#fff';
  }
}

function fbCacheBust(url) {
  if (!url) return url;
  return `${url}${url.includes('?') ? '&' : '?'}_cb=${Date.now()}`;
}

function buildFbEndpoint(node) {
  const base = String(fbConfig.dbUrl || '').trim().replace(/\/+$/, '');
  if (!base) return '';
  const room = String(fbConfig.roomKey || 'rehman_br2_karachi').trim() || 'rehman_br2_karachi';
  const auth = fbConfig.authSecret ? `?auth=${encodeURIComponent(fbConfig.authSecret)}` : '';
  return `${base}/mayfair_sync/${encodeURIComponent(room)}/${node}.json${auth}`;
}

function toEpochMs(val) {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string' && val.trim()) {
    const n = Number(val);
    if (Number.isFinite(n)) return n;
    const parsed = Date.parse(val);
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
}

async function pushPriceStructureLiveNode(tsOverride = 0, verOverride = 0) {
  try {
    if (!fbConfig.dbUrl || fbIsApplyingRemote) return false;
    const url = buildFbEndpoint('ps_live');
    if (!url) return false;
    if (!Array.isArray(psRowsState) || psRowsState.length === 0) loadPsRows();
    const ver = Math.max(0, Math.floor(Number(verOverride) || getLocalPsVersion() || 1));
    const res = await fetch(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        rows: psRowsState,
        ver,
        updatedAt: { '.sv': 'timestamp' },
        clientTs: toEpochMs(tsOverride) || Date.now(),
        clientId: FB_CLIENT_ID,
        deviceName: fbConfig.deviceName || 'PC'
      })
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function pullPriceStructureLiveNode() {
  try {
    if (!fbConfig.dbUrl) return null;
    const url = buildFbEndpoint('ps_live');
    if (!url) return null;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    if (!data || !Array.isArray(data.rows) || data.rows.length === 0) return null;
    return {
      rows: data.rows,
      ver: Math.max(0, Math.floor(Number(data.ver) || 0)),
      updatedAt: toEpochMs(data.updatedAt) || 0,
      deviceName: data.deviceName || 'Cloud'
    };
  } catch {
    return null;
  }
}

function collectCloudPayload(reason = 'Update') {
  const readJson = (k, fallback) => {
    try { return JSON.parse(localStorage.getItem(k) || 'null') ?? fallback; } catch { return fallback; }
  };
  if (!Array.isArray(psRowsState) || psRowsState.length === 0) {
    loadPsRows();
  }
  return {
    meta: {
      updatedAt: Date.now(),
      clientId: FB_CLIENT_ID,
      deviceName: fbConfig.deviceName || 'PC',
      reason
    },
    bookingData: state.bookingData || null,
    tsoMapping: state.tsoMapping || {},
    settings: state.settings || { workingDays: 26, dayPassed: 0 },
    psRowsState: psRowsState || [],
    psVersion: getLocalPsVersion(),
    psUpdatedAt: getLocalPsUpdatedAt(),
    stockMap: readJson(STOCK_MAP_STORAGE_KEY, {}),
    stockOrder: readJson(STOCK_ORDER_STORAGE_KEY, {}),
    stockHide: readJson(STOCK_HIDE_STORAGE_KEY, []),
    stockBrandCategory: readJson(STOCK_BRAND_CAT_STORAGE_KEY, {}),
    customBrandDiv: readJson(CUSTOM_BRAND_DIV_STORAGE_KEY, {}),
    portalsPin: getPortalsPin(),
    cashMemoStore: {
      invoices: state.cashMemoStore?.invoices || [],
      rows: state.cashMemoStore?.rows || []
    },
    dsrTrackingRows: state.dsrTrackingRows || []
  };
}

async function applyCloudPayload(payload, fromDevice = 'Another PC') {
  if (!payload || typeof payload !== 'object') return;
  fbIsApplyingRemote = true;
  try {
    if (payload.bookingData) state.bookingData = payload.bookingData;
    if (payload.tsoMapping) state.tsoMapping = payload.tsoMapping;
    if (payload.settings) state.settings = payload.settings;
    {
      const livePs = await pullPriceStructureLiveNode();
      const localVer = getLocalPsVersion();
      const hasLocalCustom = !!localStorage.getItem(PS_STORAGE_KEY);
      const chunkPsRows = Array.isArray(payload.psRowsState) && payload.psRowsState.length ? payload.psRowsState : null;
      const chunkVer = Math.max(0, Math.floor(Number(payload.psVersion) || 0));

      // Strictly version-based (clock-proof!): ps_live.ver > chunk.psVersion > local
      // NEVER auto-push stale local Price Structure back over Firebase from applyCloudPayload().
      if (livePs && (livePs.ver > localVer || (!hasLocalCustom && livePs.rows.length > 0))) {
        psRowsState = livePs.rows;
        localStorage.setItem(PS_STORAGE_KEY, JSON.stringify(psRowsState));
        setLocalPsVersion(livePs.ver);
        if (livePs.updatedAt > 0) setLocalPsUpdatedAt(livePs.updatedAt);
      } else if (!livePs && chunkPsRows && (chunkVer > localVer || (!hasLocalCustom && localVer === 0))) {
        psRowsState = chunkPsRows;
        localStorage.setItem(PS_STORAGE_KEY, JSON.stringify(psRowsState));
        if (chunkVer > 0) setLocalPsVersion(chunkVer);
      }
    }
    if (payload.stockMap && typeof payload.stockMap === 'object' && Object.keys(payload.stockMap).length > 0) {
      const mergedMap = { ...loadStockCustomMapping(), ...payload.stockMap };
      localStorage.setItem(STOCK_MAP_STORAGE_KEY, JSON.stringify(mergedMap));
      try { window.api?.saveStockMapping?.(mergedMap); } catch {}
    }
    if (payload.stockOrder && typeof payload.stockOrder === 'object' && Object.keys(payload.stockOrder).length > 0) {
      localStorage.setItem(STOCK_ORDER_STORAGE_KEY, JSON.stringify({ ...loadStockBrandOrder(), ...payload.stockOrder }));
    }
    if (Array.isArray(payload.stockHide) && payload.stockHide.length > 0) {
      localStorage.setItem(STOCK_HIDE_STORAGE_KEY, JSON.stringify(payload.stockHide));
    }
    if (payload.stockBrandCategory && typeof payload.stockBrandCategory === 'object' && Object.keys(payload.stockBrandCategory).length > 0) {
      localStorage.setItem(STOCK_BRAND_CAT_STORAGE_KEY, JSON.stringify({ ...loadStockBrandCategory(), ...payload.stockBrandCategory }));
    }
    if (payload.customBrandDiv && typeof payload.customBrandDiv === 'object' && Object.keys(payload.customBrandDiv).length > 0) {
      localStorage.setItem(CUSTOM_BRAND_DIV_STORAGE_KEY, JSON.stringify(payload.customBrandDiv));
    }
    if (payload.portalsPin && String(payload.portalsPin) !== '3269') localStorage.setItem(PORTALS_PIN_STORAGE_KEY, String(payload.portalsPin));

    await window.api?.applyCloudBookingData?.({
      bookingData: payload.bookingData,
      tsoMapping: payload.tsoMapping,
      settings: payload.settings
    });

    if ($('inputWorkingDays') && state.settings) $('inputWorkingDays').value = state.settings.workingDays;
    if ($('inputDayPassed') && state.settings) $('inputDayPassed').value = state.settings.dayPassed;
    if ($('fileBadge') && state.bookingData) $('fileBadge').textContent = state.bookingData.fileName;

    populateDropdowns();
    renderDashboard();
    renderBrandTracker();
    renderDsrLeaderboard();
    renderZeroPurchaseReport();
    renderKpiReport();
    renderTodayPlan();
    renderStockReport();
    renderPriceStructure();
    if (payload.cashMemoStore) {
      const reasonStr = String(payload.meta?.reason || '');
      const isExplicitDumpReset = reasonStr === 'Reset Dump Filters & All Data' || reasonStr === 'Reset Cash Memo Store';
      const nextStore = isExplicitDumpReset
        ? { backupFolder: state.cashMemoStore?.backupFolder || '', invoices: [], rows: [] }
        : (typeof mergeCashMemoData === 'function'
            ? mergeCashMemoData(state.cashMemoStore, payload.cashMemoStore)
            : {
                ...(state.cashMemoStore || {}),
                invoices: payload.cashMemoStore.invoices || [],
                rows: payload.cashMemoStore.rows || []
              });
      state.cashMemoStore = nextStore;
      if (isExplicitDumpReset) clearCachedMergedCashMemo();
      else if ((nextStore.rows?.length || 0) > 0 || (nextStore.invoices?.length || 0) > 0) saveCachedMergedCashMemo(nextStore);
      state.cashMemoDump = {
        fromDate: isExplicitDumpReset ? '' : (state.cashMemoDump?.fromDate || ''),
        toDate: isExplicitDumpReset ? '' : (state.cashMemoDump?.toDate || ''),
        invoices: nextStore.invoices || [],
        rows: nextStore.rows || []
      };
      if (typeof updateDumpSavedBadge === 'function') updateDumpSavedBadge();
      if (typeof renderDumpDataReport === 'function') renderDumpDataReport();
    }
    if (Array.isArray(payload.dsrTrackingRows)) {
      state.dsrTrackingRows = payload.dsrTrackingRows;
      if (typeof syncTrkDropdowns === 'function') syncTrkDropdowns();
      if (typeof renderDsrTrackingReport === 'function') renderDsrTrackingReport();
    }
    if (typeof renderDsrPerformanceReport === 'function') renderDsrPerformanceReport();

    const ts = toEpochMs(payload.meta?.updatedAt) || Date.now();
    fbConfig.lastSyncAt = ts;
    await window.api?.saveFirebaseConfig?.({ lastSyncAt: ts });
    pushNotification('info', 'Cloud Sync Updated', `Centralized data synced from ${fromDevice}`);
    showToast(`☁️ ${fromDevice} se latest update sync ho gaya!`);
  } finally {
    fbIsApplyingRemote = false;
  }
}

async function compressStringToBase64(str) {
  const blob = new Blob([str], { type: 'text/plain;charset=utf-8' });
  const cs = new CompressionStream('gzip');
  const compressedStream = blob.stream().pipeThrough(cs);
  const buf = await new Response(compressedStream).arrayBuffer();
  const bytes = new Uint8Array(buf);
  let bin = '';
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + step));
  }
  return btoa(bin);
}

async function decompressBase64ToString(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const ds = new DecompressionStream('gzip');
  const decompressedStream = new Blob([bytes]).stream().pipeThrough(ds);
  return await new Response(decompressedStream).text();
}

async function pushToFirebase(reason = 'Auto Sync') {
  if (!fbConfig.dbUrl || fbIsApplyingRemote) return false;
  if (window.api?.isMobileWeb && (reason === 'Initial Auto Sync' || reason === 'Initial Cloud Sync')) {
    return false;
  }
  const stateUrl = buildFbEndpoint('state');
  const metaUrl = buildFbEndpoint('meta');
  if (!stateUrl || !metaUrl) return false;
  fbIsPushing = true;
  setCloudSyncBadge('syncing', '🔄 Syncing...');
  try {
    // Strict freshness guard: NEVER overwrite newer cloud data (e.g. from Termux/APK script) with stale local Desktop/Mobile data
    const isExplicitForcePush = (reason === 'Manual Push' || reason === 'Reset Cash Memo Store' || reason === 'Reset Dump Filters & All Data');
    if (!isExplicitForcePush) {
      let cloudMeta = null;
      try {
        const chkRes = await fetch(fbCacheBust(metaUrl));
        if (!chkRes.ok) {
          fbIsPushing = false;
          setCloudSyncBadge('error', '⚠️ Check Cloud First');
          return false;
        }
        cloudMeta = await chkRes.json();
      } catch (_) {
        fbIsPushing = false;
        setCloudSyncBadge('error', '⚠️ Offline (Push Skipped)');
        return false;
      }
      const cloudMs = toEpochMs(cloudMeta?.updatedAt || 0);
      const localMs = toEpochMs(fbConfig.lastSyncAt || 0);
      if (cloudMs > 0 && cloudMeta?.clientId !== FB_CLIENT_ID && (localMs === 0 || cloudMs > localMs)) {
        fbIsPushing = false;
        showToast('⬇️ Cloud par naya data mila — purana local data push nahi kiya gaya.');
        await pullFromFirebase(true);
        return false;
      }
    }
    // Clock-proof version guard: NEVER push stale local Price Structure over a higher ps_live.ver
    const livePs = await pullPriceStructureLiveNode();
    const localVer = getLocalPsVersion();
    if (livePs && livePs.ver > localVer) {
      psRowsState = livePs.rows;
      localStorage.setItem(PS_STORAGE_KEY, JSON.stringify(psRowsState));
      setLocalPsVersion(livePs.ver);
      if (livePs.updatedAt > 0) setLocalPsUpdatedAt(livePs.updatedAt);
    }
    const payload = collectCloudPayload(reason);
    const jsonStr = JSON.stringify(payload);
    const compressedB64 = await compressStringToBase64(jsonStr);
    const CHUNK_SIZE = 500000;
    const chunks = [];
    for (let i = 0; i < compressedB64.length; i += CHUNK_SIZE) {
      chunks.push(compressedB64.slice(i, i + CHUNK_SIZE));
    }

    for (let idx = 0; idx < chunks.length; idx++) {
      const chunkUrl = buildFbEndpoint(`chunks/${idx}`);
      const cRes = await fetch(chunkUrl, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(chunks[idx])
      });
      if (!cRes.ok) {
        const errTxt = await cRes.text().catch(() => '');
        throw new Error(`Chunk ${idx} HTTP ${cRes.status}${errTxt ? ': ' + errTxt.slice(0, 120) : ''}`);
      }
    }

    const res1 = await fetch(stateUrl, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        meta: payload.meta,
        compressed: true,
        chunkCount: chunks.length
      })
    });
    if (!res1.ok) {
      const errTxt = await res1.text().catch(() => '');
      throw new Error(`HTTP ${res1.status}${errTxt ? ': ' + errTxt.slice(0, 120) : ''}`);
    }
    const res2 = await fetch(metaUrl, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload.meta)
    });
    if (!res2.ok) {
      const errTxt = await res2.text().catch(() => '');
      throw new Error(`HTTP ${res2.status}${errTxt ? ': ' + errTxt.slice(0, 120) : ''}`);
    }
    fbConfig.lastSyncAt = payload.meta.updatedAt;
    await window.api?.saveFirebaseConfig?.({ lastSyncAt: fbConfig.lastSyncAt });
    setCloudSyncBadge('synced', '☁️ Synced');
    if ($('fbStatusBox')) $('fbStatusBox').textContent = `Status: Synced (${new Date(fbConfig.lastSyncAt).toLocaleTimeString()})`;
    return true;
  } catch (err) {
    setCloudSyncBadge('error', '⚠️ Cloud Err');
    if ($('fbStatusBox')) $('fbStatusBox').textContent = `Error: ${err.message}`;
    return false;
  } finally {
    fbIsPushing = false;
  }
}

function scheduleFirebasePush(reason = 'Update') {
  if (!fbConfig.dbUrl || fbIsApplyingRemote) return;
  clearTimeout(fbPushTimer);
  fbPushTimer = setTimeout(() => {
    fbPushTimer = null;
    pushToFirebase(reason);
  }, 300);
}

async function pullFromFirebase(force = false) {
  if (!fbConfig.dbUrl) return false;
  if (!force && (fbPushTimer || fbIsPushing)) return false;
  const metaUrl = buildFbEndpoint('meta');
  const stateUrl = buildFbEndpoint('state');
  if (!metaUrl || !stateUrl) return false;
  setCloudSyncBadge('syncing', '🔄 Checking...');
  try {
    const mRes = await fetch(fbCacheBust(metaUrl));
    if (!mRes.ok) throw new Error(`HTTP ${mRes.status}`);
    const meta = await mRes.json();
    if (!meta || !meta.updatedAt) {
      if (force) showToast('Cloud par abhi koi data nahi hai — pehle Push Now karein.');
      setCloudSyncBadge('synced', '☁️ Connected');
      return false;
    }
    if (!force && toEpochMs(meta.updatedAt) <= toEpochMs(fbConfig.lastSyncAt || 0)) {
      setCloudSyncBadge('synced', '☁️ Synced');
      return false;
    }
    const sRes = await fetch(fbCacheBust(stateUrl));
    if (!sRes.ok) {
      const errTxt = await sRes.text().catch(() => '');
      throw new Error(`HTTP ${sRes.status}${errTxt ? ': ' + errTxt.slice(0, 120) : ''}`);
    }
    const rawCloud = await sRes.json();
    let cloudPayload = rawCloud;
    if (rawCloud && rawCloud.compressed && Number(rawCloud.chunkCount) > 0) {
      const chunkPromises = [];
      for (let idx = 0; idx < Number(rawCloud.chunkCount); idx++) {
        chunkPromises.push(fetch(fbCacheBust(buildFbEndpoint(`chunks/${idx}`))).then((r) => {
          if (!r.ok) throw new Error(`Chunk ${idx} HTTP ${r.status}`);
          return r.json();
        }));
      }
      const chunkParts = await Promise.all(chunkPromises);
      const fullJson = await decompressBase64ToString(chunkParts.join(''));
      cloudPayload = JSON.parse(fullJson);
    } else if (rawCloud && typeof rawCloud.jsonBlob === 'string') {
      cloudPayload = JSON.parse(rawCloud.jsonBlob);
    }
    await applyCloudPayload(cloudPayload, meta.deviceName || 'Another PC');
    setCloudSyncBadge('synced', '☁️ Synced');
    if ($('fbStatusBox')) $('fbStatusBox').textContent = `Status: Synced from ${meta.deviceName || 'Cloud'}`;
    return true;
  } catch (err) {
    setCloudSyncBadge('error', '⚠️ Cloud Err');
    if ($('fbStatusBox')) $('fbStatusBox').textContent = `Error: ${err.message}`;
    return false;
  }
}

function startFirebaseRealtimeListener() {
  if (fbEventSource) {
    try { fbEventSource.close(); } catch {}
    fbEventSource = null;
  }
  if (!fbConfig.dbUrl) {
    setCloudSyncBadge('off', '☁️ Cloud: Off');
    return;
  }
  const metaUrl = buildFbEndpoint('meta');
  try {
    fbEventSource = new EventSource(metaUrl);
    const handleMeta = async (ev) => {
      try {
        const parsed = JSON.parse(ev.data || '{}');
        const meta = parsed?.data !== undefined ? parsed.data : parsed;
        if (!meta || !meta.updatedAt) return;
        if (meta.clientId === FB_CLIENT_ID) return;
        if (fbPushTimer || fbIsPushing) return;
        if (toEpochMs(meta.updatedAt) > toEpochMs(fbConfig.lastSyncAt || 0)) {
          await pullFromFirebase(false);
        }
      } catch {}
    };
    fbEventSource.addEventListener('put', handleMeta);
    fbEventSource.addEventListener('patch', handleMeta);
    fbEventSource.onerror = () => {
      setCloudSyncBadge('error', '⚠️ Reconnecting');
    };
  } catch {}
}

async function initFirebaseSync() {
  if (!window.api?.getFirebaseConfig) return;
  fbConfig = await window.api.getFirebaseConfig();
  if ($('fbDbUrl')) $('fbDbUrl').value = fbConfig.dbUrl || '';
  if ($('fbRoomKey')) $('fbRoomKey').value = fbConfig.roomKey || 'rehman_br2_karachi';
  if ($('fbDeviceName')) $('fbDeviceName').value = fbConfig.deviceName || 'PC-1';
  if ($('fbAuthSecret')) $('fbAuthSecret').value = fbConfig.authSecret || '';

  $('btnCloudSync')?.addEventListener('click', () => {
    $('firebaseSyncModal')?.classList.remove('hidden');
  });
  $('btnCloseFirebaseModal')?.addEventListener('click', () => {
    $('firebaseSyncModal')?.classList.add('hidden');
  });
  $('btnFbSaveConnect')?.addEventListener('click', async () => {
    const res = await window.api.saveFirebaseConfig({
      dbUrl: $('fbDbUrl')?.value || '',
      roomKey: $('fbRoomKey')?.value || 'rehman_br2_karachi',
      deviceName: $('fbDeviceName')?.value || 'PC-1',
      authSecret: $('fbAuthSecret')?.value || ''
    });
    if (!res?.ok) return showToast(res?.error || 'Failed to save Firebase config');
    fbConfig = res.config;
    if (!fbConfig.dbUrl) {
      startFirebaseRealtimeListener();
      return showToast('Firebase URL empty hai.');
    }
    const pulled = await pullFromFirebase(Boolean(window.api?.isMobileWeb));
    if (!pulled && !window.api?.isMobileWeb) await pushToFirebase('Initial Cloud Sync');
    startFirebaseRealtimeListener();
    showToast('☁️ Firebase Cloud Sync connected!');
  });
  $('btnFbPushNow')?.addEventListener('click', async () => {
    const ok = await pushToFirebase('Manual Push');
    if (ok) showToast('⬆️ Tamam data Firebase Cloud par upload ho gaya!');
  });
  $('btnFbPullNow')?.addEventListener('click', async () => {
    const ok = await pullFromFirebase(true);
    if (ok) showToast('⬇️ Firebase Cloud se latest data download ho gaya!');
  });
  $('btnFbDisconnect')?.addEventListener('click', async () => {
    const res = await window.api.saveFirebaseConfig({ dbUrl: '' });
    if (res?.ok) fbConfig = res.config;
    startFirebaseRealtimeListener();
    if ($('fbDbUrl')) $('fbDbUrl').value = '';
    if ($('fbStatusBox')) $('fbStatusBox').textContent = 'Status: Disconnected';
    showToast('Cloud Sync disconnect ho gaya.');
  });

  if (fbConfig.dbUrl) {
    const pulled = await pullFromFirebase(Boolean(window.api?.isMobileWeb));
    if (!pulled && !window.api?.isMobileWeb && Number(fbConfig.lastSyncAt || 0) === 0) {
      // Only push initial seed if Firebase meta.json is truly empty (null)
      try {
        const chkEmpty = await fetch(fbCacheBust(buildFbEndpoint('meta')));
        const metaEmpty = chkEmpty.ok ? await chkEmpty.json() : 'SKIP';
        if (metaEmpty === null) {
          await pushToFirebase('Initial Auto Sync');
        }
      } catch (_) {}
    }
    startFirebaseRealtimeListener();
    setInterval(() => { if (fbConfig.dbUrl && !fbIsApplyingRemote) pullFromFirebase(false); }, 15000);
  } else {
    setCloudSyncBadge('off', '☁️ Cloud: Off');
  }
}


async function initAutoSchedule() {
  if (!window.api?.getAutoScheduleConfig) return;
  const cfg = await window.api.getAutoScheduleConfig();
  if ($('schedEnabled')) $('schedEnabled').checked = Boolean(cfg.enabled);
  if ($('schedRunInTray')) $('schedRunInTray').checked = cfg.runInTray !== false;
  if ($('schedStartWithWin')) $('schedStartWithWin').checked = Boolean(cfg.startWithWindows);
  if ($('schedTime1')) $('schedTime1').value = cfg.times?.[0] || '09:00';
  if ($('schedTime2')) $('schedTime2').value = cfg.times?.[1] || '14:00';
  if ($('schedTime3')) $('schedTime3').value = cfg.times?.[2] || '19:00';
  if ($('schedStatusText')) {
    $('schedStatusText').textContent = cfg.enabled
      ? `Active (${(cfg.times || []).join(', ')})`
      : 'Schedule Paused';
  }

  $('btnSaveAutoSchedule')?.addEventListener('click', async () => {
    const times = [$('schedTime1')?.value, $('schedTime2')?.value, $('schedTime3')?.value].filter(Boolean);
    const res = await window.api.saveAutoScheduleConfig({
      enabled: Boolean($('schedEnabled')?.checked),
      runInTray: Boolean($('schedRunInTray')?.checked),
      startWithWindows: Boolean($('schedStartWithWin')?.checked),
      times
    });
    if (res?.ok) {
      if ($('schedStatusText')) {
        $('schedStatusText').textContent = res.config.enabled
          ? `Active (${res.config.times.join(', ')})`
          : 'Schedule Paused';
      }
      showToast('⏰ Auto-Schedule save ho gaya!');
    }
  });

  window.api.onScheduledAutoSync?.(async (info) => {
    try {
      let importedNew = false;
      if (window.api?.scanWatchFolder) {
        const res = await window.api.scanWatchFolder();
        if (res && !res.canceled && res.ok) {
          applyFetchedData(res);
          importedNew = true;
        }
      }
      if (importedNew) {
        await pushToFirebase(`Scheduled Sync (${info?.time || 'Auto'})`);
      } else {
        await pullFromFirebase(false);
      }
      pushNotification('info', 'Scheduled Auto-Sync', `Background sync completed at ${info?.time || ''}`);
    } catch {}
  });
}

async function copyHtmlTableToClipboard(tableEl, btnEl) {
  if (!tableEl) return;
  const rows = [];
  const collect = (section) => {
    if (!section) return;
    Array.from(section.querySelectorAll('tr')).forEach((tr) => {
      if (getComputedStyle(tr).display === 'none') return;
      const cells = Array.from(tr.children).map((td) =>
        String(td.innerText || td.textContent || '').replace(/[\r\n\t]+/g, ' ').trim()
      );
      if (cells.some((c) => c !== '')) rows.push(cells.join('\t'));
    });
  };
  collect(tableEl.querySelector('thead'));
  collect(tableEl.querySelector('tbody'));
  collect(tableEl.querySelector('tfoot'));

  if (rows.length === 0) {
    showToast('Copy karne ke liye koi table data nahi hai.');
    return;
  }
  const tsv = rows.join('\n');
  try {
    await navigator.clipboard.writeText(tsv);
  } catch (_) {
    const ta = document.createElement('textarea');
    ta.value = tsv;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
  if (btnEl) {
    const prev = btnEl.textContent;
    btnEl.textContent = `Copied (${rows.length})`;
    setTimeout(() => { btnEl.textContent = prev; }, 2000);
  }
  showToast(`Table clipboard par copy ho gaya (${rows.length} rows)!`);
}

function cssRgbToArgbHex(rgbStr) {
  const m = String(rgbStr || '').match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)/i);
  if (!m) return '';
  if (m[4] !== undefined && parseFloat(m[4]) === 0) return '';
  const r = Number(m[1]).toString(16).padStart(2, '0').toUpperCase();
  const g = Number(m[2]).toString(16).padStart(2, '0').toUpperCase();
  const b = Number(m[3]).toString(16).padStart(2, '0').toUpperCase();
  return `FF${r}${g}${b}`;
}

function parseExcelNumericCell(rawText) {
  const txt = String(rawText || '').trim();
  if (!txt || txt === '-' || txt === '—') return { isNumber: false };
  if (/^0\d+$/.test(txt)) return { isNumber: false };
  if (/^-?[\d,]+(?:\.\d+)?%$/.test(txt)) {
    const n = parseFloat(txt.replace(/[,%]/g, ''));
    if (Number.isFinite(n)) return { isNumber: true, numVal: n / 100, fmt: 'pct' };
  }
  if (/^-?[\d,]+(?:\.\d+)?$/.test(txt)) {
    const n = parseFloat(txt.replace(/,/g, ''));
    if (Number.isFinite(n)) {
      return { isNumber: true, numVal: n, fmt: txt.includes('.') ? 'dec' : 'int' };
    }
  }
  return { isNumber: false };
}

function buildSmartReportBanner(tableId) {
  const nowStr = new Date().toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true });
  const val = (id) => ($(id)?.value ?? '').trim();
  const txt = (id) => ($(id)?.textContent ?? '').replace(/\s+/g, ' ').trim();
  const selTxt = (id) => {
    const el = $(id);
    if (!el || !el.options || el.selectedIndex < 0) return '';
    return (el.options[el.selectedIndex]?.textContent || el.value || '').trim();
  };

  let title = '📊 MAYFAIR SALES PRO — REPORT EXPORT';
  let meta = `Exported: ${nowStr}`;

  if (tableId === 'dsrSummaryTable' || tableId === 'dsrDivisionTable') {
    const isDiv = tableId === 'dsrDivisionTable';
    title = `📊 MAYFAIR SALES PRO — ${isDiv ? 'DIVISION WISE TARGET VS ACHIEVEMENT' : 'TARGET VS ACHIEVEMENT SUMMARY (DSR LEADERBOARD)'}`;
    const tso = selTxt('dsrTabTsoFilter') || 'ALL';
    const from = val('dsrFromDate') || '-';
    const to = val('dsrToDate') || '-';
    const totD = val('dsrTotalDays') || '-';
    const passD = val('dsrDaysPassed') || '-';
    const leftD = txt('dsrDaysLeft') || '-';
    const tgPct = txt('dsrTimeGonePct') || '-';
    const bInfo = txt('dsrBookingDateInfo');
    meta = `Filter: ${tso} | Date: ${from} to ${to} | Time Gone: ${passD}/${totD} Days (${tgPct}, ${leftD} Left)${bInfo ? ' | ' + bInfo : ''} | Exported: ${nowStr}`;
  } else if (tableId === 'brandTable') {
    title = '📊 MAYFAIR SALES PRO — BRAND TRACKER (SALES MONITORING BOARD KARACHI)';
    const totD = val('inputWorkingDays') || val('dsrTotalDays') || '-';
    const passD = val('inputDaysPassed') || val('dsrDaysPassed') || '-';
    const remD = txt('valRemaining') || '-';
    const tgPct = txt('valTimeGone') || txt('dsrTimeGonePct') || '-';
    const tso = selTxt('selectTsoFilter') || 'ALL';
    const dsr = selTxt('selectDsrFilter') || 'ALL DSR';
    meta = `Working Days: ${passD}/${totD} (Rem: ${remD}, Time Gone: ${tgPct}) | TSE/TSM: ${tso} | DSR: ${dsr} | Exported: ${nowStr}`;
  } else if (tableId === 'skuTable') {
    title = '📊 MAYFAIR SALES PRO — SKU WISE SALES DETAILS';
    const ds = selTxt('skuDatasetSelect') || 'CM';
    const br = selTxt('skuBrandFilter') || 'ALL';
    meta = `Dataset: ${ds} | Brand: ${br} | Exported: ${nowStr}`;
  } else if (tableId === 'zeroDsrTable' || tableId === 'zeroBrandTable' || tableId === 'Zero_Purchase_Shops') {
    const sub = tableId === 'zeroDsrTable' ? 'DSR PERFORMANCE SUMMARY' : tableId === 'zeroBrandTable' ? 'BRAND WISE ZERO PURCHASE' : 'SHOP LEVEL ZERO PURCHASE DETAILS';
    title = `📊 MAYFAIR SALES PRO — ZERO PURCHASE (${sub})`;
    const dsr = selTxt('zeroDsrFilter') || 'All DSRs';
    const sec = selTxt('zeroSectionFilter') || 'All Sections';
    const br = selTxt('zeroBrandFilter') || 'All Brands';
    meta = `DSR: ${dsr} | Section: ${sec} | Brand: ${br} | Exported: ${nowStr}`;
  } else if (tableId === 'kpiReportTable') {
    title = "📊 MAYFAIR SALES PRO — KPI'S PRODUCTIVITY REPORT";
    const period = state.kpiPeriod === 'lm' ? 'Last Month (LM)' : 'Current Month (CM)';
    const div = selTxt('kpiDivisionFilter') || 'ALL';
    const br = selTxt('kpiBrandFilter') || 'ALL';
    const tso = selTxt('kpiTsoFilter') || 'ALL';
    meta = `Period: ${period} | Division: ${div} | Brand: ${br} | TSO: ${tso} | Exported: ${nowStr}`;
  } else if (tableId === 'todayPlanTable' || tableId === 'tpTsePlanTable') {
    title = `📊 MAYFAIR SALES PRO — TODAY PLAN (${tableId === 'tpTsePlanTable' ? 'TSE / TSM PLAN' : 'CATEGORY ASKING VS BOOKING'})`;
    const dist = val('todayPlanDistInput') || 'Rehman Enterprises BR2';
    const dt = val('todayPlanDateInput') || '-';
    const tgPct = txt('dsrTimeGonePct') || txt('valTimeGone') || '-';
    meta = `Distributor: ${dist} | Date: ${dt} | Time Gone: ${tgPct} | Exported: ${nowStr}`;
  } else if (tableId === 'stockReportTable' || tableId === 'stockMissingTable') {
    title = `📊 MAYFAIR SALES PRO — STOCK REPORT (${tableId === 'stockMissingTable' ? 'MISSING / ZERO STOCK' : 'ALL STOCK'})`;
    meta = `Stock Analysis | Exported: ${nowStr}`;
  } else if (tableId === 'dumpDataTable') {
    title = '📊 MAYFAIR SALES PRO — S&D PRO CASH MEMO DUMP';
    const badge = txt('dumpSavedBadge') || 'Cash Memo Dump';
    meta = `${badge} | Exported: ${nowStr}`;
  } else if (tableId === 'dsrTrackingTable') {
    title = '📊 MAYFAIR SALES PRO — DSR TRACKING REPORT';
    const tgPct = txt('dsrTimeGonePct') || txt('valTimeGone') || '-';
    meta = `Time Gone: ${tgPct} | Exported: ${nowStr}`;
  } else if (tableId === 'perfDsrTable' || tableId === 'perfBrandTable' || tableId === 'perfBrandModalTable') {
    const sub = tableId === 'perfBrandModalTable' ? (txt('perfBrandModalTitle') || 'BRAND SHOP DETAILS') : (tableId === 'perfBrandTable' ? 'BRAND-WISE ZERO SHOP ACTIVATION' : 'DSR PERFORMANCE SUMMARY');
    title = `📊 MAYFAIR SALES PRO — ${sub}`;
    const dsr = selTxt('perfDsrSelect') || 'All Saved DSRs';
    const mSub = tableId === 'perfBrandModalTable' ? txt('perfBrandModalSubtitle') : '';
    meta = `DSR: ${dsr}${mSub ? ' | ' + mSub : ''} | Exported: ${nowStr}`;
  } else if (tableId === 'dashTopBrandsTable') {
    title = '📊 MAYFAIR SALES PRO — DASHBOARD TOP PERFORMING BRANDS';
    const tgPct = txt('dsrTimeGonePct') || txt('valTimeGone') || '-';
    meta = `Time Gone: ${tgPct} | Exported: ${nowStr}`;
  }

  return { title, meta };
}

function prependSmartBannerToGrid(tableId, grid, merges, colWidths) {
  const numCols = Math.max(1, (grid[0] || []).length, colWidths.length);
  const { title, meta } = buildSmartReportBanner(tableId);
  const makeBannerRow = (text, bgHex, fgHex, bold) => {
    const row = [];
    for (let c = 0; c < numCols; c++) {
      row.push({ text: c === 0 ? text : '', bgHex, fgHex, bold, align: 'left', isNumber: false });
    }
    return row;
  };
  const shiftedMerges = (merges || []).map((m) => ({ r1: m.r1 + 2, c1: m.c1, r2: m.r2 + 2, c2: m.c2 }));
  if (numCols > 1) {
    shiftedMerges.unshift({ r1: 1, c1: 0, r2: 1, c2: numCols - 1 });
    shiftedMerges.unshift({ r1: 0, c1: 0, r2: 0, c2: numCols - 1 });
  }
  const newGrid = [
    makeBannerRow(title, 'FF0F172A', 'FFFFFFFF', true),
    makeBannerRow(meta, 'FF1E293B', 'FFE2E8F0', false),
    ...grid
  ];
  return { grid: newGrid, merges: shiftedMerges, bannerRows: 2 };
}

async function exportHtmlTableToStyledExcel(tableEl, btnEl) {
  if (!tableEl) return;
  const headRows = Array.from(tableEl.querySelectorAll('thead tr')).filter((tr) => tr.style.display !== 'none');
  const bodyRows = Array.from(tableEl.querySelectorAll('tbody tr')).filter((tr) => tr.style.display !== 'none');
  const footRows = Array.from(tableEl.querySelectorAll('tfoot tr')).filter((tr) => tr.style.display !== 'none');
  const allTrs = [...headRows, ...bodyRows, ...footRows];
  if (bodyRows.length === 0 && footRows.length === 0) {
    showToast('Export karne ke liye table me data nahi hai.');
    return;
  }

  if (!window.api?.exportStyledTableExcel) {
    return copyHtmlTableToClipboard(tableEl, btnEl);
  }

  const grid = [];
  const occupied = [];
  const merges = [];
  const colWidths = [];
  const lastHeaderIdx = Math.max(0, headRows.length - 1);

  allTrs.forEach((tr, rIdx) => {
    if (!grid[rIdx]) grid[rIdx] = [];
    if (!occupied[rIdx]) occupied[rIdx] = [];

    const isHeader = rIdx < headRows.length;
    const isFooter = rIdx >= headRows.length + bodyRows.length;
    const trStyle = getComputedStyle(tr);
    const trBg = cssRgbToArgbHex(trStyle.backgroundColor);

    let cCursor = 0;
    Array.from(tr.children).forEach((cell) => {
      while (occupied[rIdx][cCursor]) cCursor++;

      const csLen = Math.max(1, Number(cell.colSpan) || 1);
      const rsLen = Math.max(1, Number(cell.rowSpan) || 1);
      const inp = cell.querySelector('input:not([type="checkbox"]):not([type="radio"]), select');
      const rawText = inp ? (inp.tagName === 'SELECT' ? (inp.options[inp.selectedIndex]?.text || inp.value || '') : (inp.value || '')) : (cell.innerText || cell.textContent || '');
      const text = String(rawText).replace(/\s+/g, ' ').trim();
      const cs = getComputedStyle(cell);
      let bgHex = cssRgbToArgbHex(cs.backgroundColor) || trBg;
      let fgHex = cssRgbToArgbHex(cs.color) || 'FF0F172A';

      const pill = cell.querySelector('span, .pill, .badge, .status-pill, .ach-pill');
      if (pill) {
        const ps = getComputedStyle(pill);
        const pBg = cssRgbToArgbHex(ps.backgroundColor);
        const pFg = cssRgbToArgbHex(ps.color);
        if (pBg) bgHex = pBg;
        if (pFg) fgHex = pFg;
      }

      if (isHeader && !bgHex) bgHex = 'FF1E3A8A';
      if (isHeader && bgHex === 'FF1E3A8A') fgHex = 'FFFFFFFF';
      if (isFooter && !bgHex) bgHex = 'FF0F172A';

      const bold = isHeader || isFooter || parseInt(cs.fontWeight, 10) >= 600 || cs.fontWeight === 'bold';
      const align = (csLen > 1 && isHeader) ? 'center' : ((cs.textAlign === 'right' || cs.textAlign === 'center') ? cs.textAlign : (isHeader ? 'center' : 'left'));
      const numInfo = (isHeader || csLen > 1 || (cCursor === 0 && /^0\d+$/.test(text))) ? { isNumber: false } : parseExcelNumericCell(text);

      // Auto-fit column width strictly from single-column cells (with extra room for AutoFilter arrow on last header row)
      if (csLen === 1) {
        const pad = (rIdx === lastHeaderIdx) ? 6.8 : 3.5;
        const estLen = text.length + pad;
        colWidths[cCursor] = Math.min(46, Math.max(colWidths[cCursor] || 8, estLen));
      }

      const cellObj = {
        text,
        bgHex,
        fgHex,
        bold,
        align: numInfo.isNumber && cs.textAlign !== 'center' ? 'right' : align,
        ...numInfo
      };

      for (let rr = 0; rr < rsLen; rr++) {
        if (!grid[rIdx + rr]) grid[rIdx + rr] = [];
        if (!occupied[rIdx + rr]) occupied[rIdx + rr] = [];
        for (let cc = 0; cc < csLen; cc++) {
          occupied[rIdx + rr][cCursor + cc] = true;
          grid[rIdx + rr][cCursor + cc] = (rr === 0 && cc === 0)
            ? cellObj
            : { text: '', bgHex, fgHex, bold, align, isNumber: false };
        }
      }

      if (csLen > 1 || rsLen > 1) {
        merges.push({ r1: rIdx, c1: cCursor, r2: rIdx + rsLen - 1, c2: cCursor + csLen - 1 });
      }
      cCursor += csLen;
    });
  });

  if (btnEl) {
    btnEl.disabled = true;
    btnEl.textContent = '⏳ Exporting...';
  }
  const bannered = prependSmartBannerToGrid(tableEl.id || 'Mayfair_Table', grid, merges, colWidths);
  const res = await window.api.exportStyledTableExcel({
    fileName: tableEl.id || 'Mayfair_Table',
    sheetName: (tableEl.id || 'Table').replace(/Table$/i, ''),
    rows: bannered.grid,
    merges: bannered.merges,
    colWidths,
    headerRowCount: (headRows.length || 1) + bannered.bannerRows,
    footerRowCount: footRows.length
  });
  if (btnEl) {
    btnEl.disabled = false;
    btnEl.textContent = res?.ok ? '✅ Exported!' : '📊 Export Table';
    if (res?.ok) setTimeout(() => { btnEl.textContent = '📊 Export Table'; }, 2200);
  }
  if (res?.ok) {
    showToast(`✅ Styled Excel export ho gaya (${bodyRows.length} rows)!`);
  }
}

function initUniversalCopyTableButtons() {
  $('btnZeroCopyDsr')?.addEventListener('click', () => exportHtmlTableToStyledExcel($('zeroDsrTable'), $('btnZeroCopyDsr')));
  $('btnZeroCopyBrand')?.addEventListener('click', () => exportHtmlTableToStyledExcel($('zeroBrandTable'), $('btnZeroCopyBrand')));

  const targetIds = [
    'dashTopBrandsTable',
    'brandTable',
    'dsrSummaryTable',
    'dsrDivisionTable',
    'skuTable',
    'kpiReportTable',
    'tpTsePlanTable',
    'todayPlanTable',
    'stockReportTable',
    'stockMissingTable',
    'dumpDataTable',
    'dsrTrackingTable',
    'perfDsrTable',
    'perfBrandTable',
    'perfBrandModalTable'
  ];

  targetIds.forEach((tid) => {
    const tbl = $(tid);
    if (!tbl || tbl.dataset.copyBtnInjected) return;
    tbl.dataset.copyBtnInjected = '1';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-secondary btn-sm';
    btn.textContent = '📊 Export Table';
    btn.addEventListener('click', () => exportHtmlTableToStyledExcel(tbl, btn));

    const panelCard = tbl.closest('.zp-panel-card');
    const panelTitle = panelCard ? panelCard.querySelector('.zp-panel-title') : null;
    if (panelTitle) {
      btn.style.cssText = 'padding: 3px 10px; font-size: 11px; background: rgba(255,255,255,0.16); color: #fff; border: 1px solid rgba(255,255,255,0.3); margin-left: auto;';
      panelTitle.appendChild(btn);
      return;
    }

    const card = tbl.closest('.card, .table-card, .dsr-table-card, .tp-card') || tbl.parentElement;
    const header = card ? card.querySelector('.card-header, .card-head, .table-card-head, .kpi-header, .tp-card-head') : null;
    if (header) {
      btn.style.cssText = 'padding: 4px 10px; font-size: 11px; margin-left: auto;';
      header.appendChild(btn);
      return;
    }

    const bar = document.createElement('div');
    bar.style.cssText = 'display: flex; justify-content: flex-end; margin-bottom: 6px;';
    btn.style.cssText = 'padding: 4px 10px; font-size: 11px;';
    bar.appendChild(btn);
    const wrap = tbl.parentElement;
    if (wrap && wrap.parentElement) {
      wrap.parentElement.insertBefore(bar, wrap);
    }
  });
}



// ==================== DUMP DATA (S&D PRO CASH MEMO) ====================
state.cashMemoDump = { fromDate: '', toDate: '', invoices: [], rows: [] };
state.cashMemoStore = { backupFolder: '', invoices: [], rows: [] };
state.dsrTrackingRows = [];

function ddmmyyyyToIso(dmy) {
  const m = String(dmy || '').trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : '';
}

function updateDumpSavedBadge() {
  const badge = $('dumpSavedBadge');
  if (!badge) return;
  const rows = state.cashMemoStore?.rows || [];
  const dsrSet = new Set(rows.map((r) => r.dsr).filter(Boolean));
  const invSet = new Set(rows.map((r) => r.docNo).filter(Boolean));
  const bk = state.cashMemoStore?.backupFolder ? ' | 📁 Backup ON' : '';
  badge.textContent = `💾 Saved: ${dsrSet.size} DSRs | ${invSet.size} Invoices | ${rows.length} SKUs${bk}`;
  const excl = getExcludedTrkDocSet();
  const activeInvCount = Array.from(invSet).filter((d) => !excl.has(String(d))).length;
  const activeRowsCount = excl.size ? rows.filter((r) => !excl.has(String(r.docNo || ''))).length : rows.length;
  if ($('trkSavedSummary')) {
    $('trkSavedSummary').textContent = excl.size
      ? `💾 ${dsrSet.size} DSRs | ${activeInvCount}/${invSet.size} Invoices | ${activeRowsCount} SKUs Active`
      : `💾 ${dsrSet.size} DSRs | ${invSet.size} Invoices | ${rows.length} SKUs Saved`;
  }
  const invBtn = $('btnTrkInvoiceFilter');
  if (invBtn) {
    invBtn.textContent = `☑️ Invoices (${activeInvCount}/${invSet.size})`;
    if (excl.size && invSet.size) {
      invBtn.style.background = '#f59e0b';
      invBtn.style.color = '#fff';
      invBtn.style.borderColor = '#f59e0b';
    } else {
      invBtn.style.background = '';
      invBtn.style.color = '';
      invBtn.style.borderColor = '';
    }
  }
}

function renderDumpDataReport() {
  const tbody = $('dumpDataTbody');
  if (!tbody) return;
  const q = ($('dumpSearchInput')?.value || '').trim().toLowerCase();
  const allRows = state.cashMemoDump.rows || [];
  const filtered = q
    ? allRows.filter((r) =>
        `${r.docNo} ${r.dsr} ${r.section} ${r.popCode} ${r.popName} ${r.skuCode} ${r.skuDescription} ${r.status}`
          .toLowerCase()
          .includes(q)
      )
    : allRows;

  const invSet = new Set(filtered.map((r) => r.docNo));
  let sumSoldCs = 0;
  let sumSoldPcs = 0;
  const invNetMap = new Map();
  filtered.forEach((r) => {
    sumSoldCs += Number(r.soldCs) || 0;
    sumSoldPcs += Number(r.soldPcs) || 0;
    if (!invNetMap.has(r.docNo)) invNetMap.set(r.docNo, Number(r.invoiceNetAmount) || 0);
  });
  let totalNet = 0;
  invNetMap.forEach((v) => { totalNet += v; });

  if ($('dumpKpiInvoices')) $('dumpKpiInvoices').textContent = invSet.size.toLocaleString();
  if ($('dumpKpiRows')) $('dumpKpiRows').textContent = filtered.length.toLocaleString();
  if ($('dumpKpiSold')) $('dumpKpiSold').textContent = `${sumSoldCs.toLocaleString()} / ${sumSoldPcs.toLocaleString()}`;
  if ($('dumpKpiNet')) $('dumpKpiNet').textContent = Math.round(totalNet).toLocaleString();

  if (!filtered.length) {
    tbody.innerHTML = '<tr><td colspan="19" style="text-align:center;padding:24px;color:#94a3b8;">Koi matching row nahi mili.</td></tr>';
    return;
  }

  tbody.innerHTML = filtered.slice(0, 1500).map((r) => `
    <tr>
      <td>${r.docNo}</td>
      <td>${r.docDate}</td>
      <td>${r.status}</td>
      <td>${r.dsr}</td>
      <td>${r.section}</td>
      <td>${r.popCode}</td>
      <td>${r.popName}</td>
      <td>${r.reason}</td>
      <td>${r.skuCode}</td>
      <td>${r.skuDescription}</td>
      <td class="num">${r.ordCs}</td>
      <td class="num">${r.ordDzn}</td>
      <td class="num">${r.ordPcs}</td>
      <td class="num">${r.soldCs}</td>
      <td class="num">${r.soldDzn}</td>
      <td class="num">${r.soldPcs}</td>
      <td class="num">${(Number(r.skuValue) || 0).toFixed(2)}</td>
      <td class="num">${(Number(r.skuDiscount) || 0).toFixed(2)}</td>
      <td class="num">${(Number(r.invoiceNetAmount) || 0).toFixed(2)}</td>
    </tr>
  `).join('');
}

const EXCLUDED_TRK_DOCS_KEY = 'mayfair_excluded_trk_docs_v1';
function getExcludedTrkDocSet() {
  try {
    const arr = JSON.parse(localStorage.getItem(EXCLUDED_TRK_DOCS_KEY) || '[]');
    return new Set(Array.isArray(arr) ? arr.map(String) : []);
  } catch {
    return new Set();
  }
}
function saveExcludedTrkDocSet(set) {
  try { localStorage.setItem(EXCLUDED_TRK_DOCS_KEY, JSON.stringify(Array.from(set))); } catch {}
}
function getTrkBaseRows() {
  const rows = state.cashMemoStore?.rows || [];
  const excl = getExcludedTrkDocSet();
  if (!excl.size) return rows;
  return rows.filter((r) => !excl.has(String(r.docNo || '')));
}

function normPerfSection(s) {
  return String(s || '')
    .toUpperCase()
    .replace(/\bBL\b/g, 'BLOCK')
    .replace(/[^A-Z0-9]/g, '');
}

function normPerfDsrKey(s) {
  return cleanZeroDsrName(s).replace(/\./g, ' ').replace(/\s+/g, ' ').trim().toUpperCase();
}

function buildZeroAndPerfContext() {
  const bd = state.bookingData || {};
  const outletRows = bd.outletRows || [];
  const salesDumpRows = bd.salesDumpRows || [];
  const targetRows = bd.targetRows || [];
  const dumpRows = getTrkBaseRows();
  const exclDocs = getExcludedTrkDocSet();
  const dumpInvoices = (state.cashMemoStore?.invoices || []).filter((inv) => !exclDocs.has(String(inv?.docNo || '')));

  if (!state.leaderboardRpdMap || state.leaderboardRpdMap.size === 0) {
    try { renderDsrLeaderboard(); } catch {}
  }

  const invSecMap = new Map();
  for (const inv of dumpInvoices) {
    if (inv?.docNo && inv?.section) invSecMap.set(String(inv.docNo), String(inv.section).trim());
  }

  const outletsByDsr = new Map();
  const outletsByDsrSec = new Map();
  const outletMetaByDsrPop = new Map();
  const prevActiveByDsr = new Map();
  const prevActiveByDsrBrand = new Map();
  const allBrandsSet = new Set();
  const skuToBrand = new Map();
  const brandKeywords = [];

  for (const r of targetRows) {
    if (r.brand) allBrandsSet.add(String(r.brand).trim());
  }

  for (const r of outletRows) {
    const cleanPop = standardizePop(r.popCode || r.popLongCode || '');
    const dsr = cleanZeroDsrName(r.dsr);
    if (!cleanPop || !dsr) continue;
    const rawSec = String(r.section || '').trim();
    const nSec = normPerfSection(rawSec);

    if (!outletsByDsr.has(dsr)) outletsByDsr.set(dsr, new Set());
    outletsByDsr.get(dsr).add(cleanPop);

    outletMetaByDsrPop.set(`${dsr}||${cleanPop}`, {
      popCode: String(r.popCode || cleanPop).trim(),
      popName: String(r.popName || '').trim(),
      section: rawSec,
      normSec: nSec
    });

    if (rawSec) {
      const k = `${dsr}||${rawSec.toUpperCase()}`;
      if (!outletsByDsrSec.has(k)) outletsByDsrSec.set(k, new Set());
      outletsByDsrSec.get(k).add(cleanPop);
    }
    if (nSec) {
      const nk = `${dsr}||NORM:${nSec}`;
      if (!outletsByDsrSec.has(nk)) outletsByDsrSec.set(nk, new Set());
      outletsByDsrSec.get(nk).add(cleanPop);
    }
  }

  for (const r of salesDumpRows) {
    const skuCode = String(r.skuCode || r.sku || '').trim();
    const bName = String(r.brand || '').trim();
    if (bName) {
      allBrandsSet.add(bName);
      if (skuCode && !skuToBrand.has(skuCode)) skuToBrand.set(skuCode, bName);
    }
    if ((r.qtyCtn || 0) <= 0) continue;
    const cleanPop = standardizePop(r.pop);
    const rawSaleUpper = String(r.dsr || '').trim().toUpperCase();
    const mappedSaleDsr = rawSaleUpper === 'OB10-ZIA-UL-HAQ-MERGE-T/W-(A)'
      ? 'OB10-ZIA-UL-HAQ-MERGE-T/W-(A)'
      : (mapHistoricalDsrName(r.dsr, r.division) || r.dsr);
    const dsr = cleanZeroDsrName(mappedSaleDsr);
    if (!dsr || !cleanPop) continue;
    if (!prevActiveByDsr.has(dsr)) prevActiveByDsr.set(dsr, new Set());
    prevActiveByDsr.get(dsr).add(cleanPop);
    if (bName) {
      const bk = `${dsr}||${bName}`;
      if (!prevActiveByDsrBrand.has(bk)) prevActiveByDsrBrand.set(bk, new Set());
      prevActiveByDsrBrand.get(bk).add(cleanPop);
    }
  }

  for (const b of allBrandsSet) {
    const firstWord = b.split(/\s+/)[0];
    if (firstWord && firstWord.length >= 3) brandKeywords.push({ brand: b, kw: firstWord.toUpperCase() });
  }
  brandKeywords.sort((a, b) => b.brand.length - a.brand.length);

  const resolveDumpBrand = (r) => {
    const code = String(r.skuCode || '').trim();
    if (code && skuToBrand.has(code)) return skuToBrand.get(code);
    const descU = String(r.skuDescription || '').toUpperCase();
    for (const b of allBrandsSet) {
      if (descU.includes(b.toUpperCase())) return b;
    }
    for (const item of brandKeywords) {
      if (descU.includes(item.kw)) return item.brand;
    }
    return 'OTHER';
  };

  // RPD per DSR directly from DSR Leaderboard cache
  const rpdByDsr = new Map();
  const lbMap = state.leaderboardRpdMap || new Map();
  for (const [k, v] of lbMap.entries()) {
    rpdByDsr.set(k, v);
  }

  // Dump aggregation by DSR, Today Sections & Brand
  const dumpActiveByDsr = new Map();
  const dumpCtnByDsr = new Map();
  const dumpActiveByDsrBrand = new Map();
  const dumpCtnByDsrBrand = new Map();
  const dumpCtnByDsrBrandPop = new Map();
  const todaySectionsByDsr = new Map();

  for (const r of dumpRows) {
    const dsr = cleanZeroDsrName(r.dsr);
    const cleanPop = standardizePop(r.popCode || '');
    if (!dsr) continue;

    const rawSec = invSecMap.get(String(r.docNo || '')) || r.section || '';
    const nSec = normPerfSection(rawSec);
    if (nSec) {
      if (!todaySectionsByDsr.has(dsr)) todaySectionsByDsr.set(dsr, new Set());
      todaySectionsByDsr.get(dsr).add(nSec);
    }

    const cs = Number(r.soldCs) || 0;
    const dzn = Number(r.soldDzn) || 0;
    const pcs = Number(r.soldPcs) || 0;
    const pack = parseSkuPackPerCtn(r.skuDescription);
    const rowPcs = (pack > 0 ? cs * pack : cs) + dzn + pcs;
    if (rowPcs <= 0) continue;
    const rowCtn = pack > 0 ? (rowPcs / pack) : cs;

    dumpCtnByDsr.set(dsr, (dumpCtnByDsr.get(dsr) || 0) + rowCtn);
    if (cleanPop) {
      if (!dumpActiveByDsr.has(dsr)) dumpActiveByDsr.set(dsr, new Set());
      dumpActiveByDsr.get(dsr).add(cleanPop);
    }
    const brand = resolveDumpBrand(r);
    allBrandsSet.add(brand);
    const bk = `${dsr}||${brand}`;
    dumpCtnByDsrBrand.set(bk, (dumpCtnByDsrBrand.get(bk) || 0) + rowCtn);
    if (cleanPop) {
      if (!dumpActiveByDsrBrand.has(bk)) dumpActiveByDsrBrand.set(bk, new Set());
      dumpActiveByDsrBrand.get(bk).add(cleanPop);
      const bpk = `${dsr}||${brand}||${cleanPop}`;
      dumpCtnByDsrBrandPop.set(bpk, (dumpCtnByDsrBrandPop.get(bpk) || 0) + rowCtn);
    }
  }

  // Build Today Outlets set per DSR (ONLY shops in the fetched section(s))
  const todayOutletsByDsr = new Map();
  for (const dsr of dumpCtnByDsr.keys()) {
    const secSet = todaySectionsByDsr.get(dsr) || new Set();
    const todaySet = new Set();
    for (const nSec of secSet) {
      const sOut = outletsByDsrSec.get(`${dsr}||NORM:${nSec}`);
      if (sOut) sOut.forEach((p) => todaySet.add(p));
    }
    if (todaySet.size === 0) {
      // Fallback to outlets matching dump POPs or all DSR outlets
      const allOut = outletsByDsr.get(dsr) || new Set();
      allOut.forEach((p) => todaySet.add(p));
    }
    todayOutletsByDsr.set(dsr, todaySet);
  }

  const getRpdForDsr = (dsr) => {
    if (rpdByDsr.has(dsr)) return rpdByDsr.get(dsr);
    const nk = normPerfDsrKey(dsr);
    for (const [k, v] of rpdByDsr.entries()) {
      if (normPerfDsrKey(k) === nk) return v;
    }
    return 0;
  };

  return {
    outletsByDsr,
    outletsByDsrSec,
    todayOutletsByDsr,
    todaySectionsByDsr,
    outletMetaByDsrPop,
    prevActiveByDsr,
    prevActiveByDsrBrand,
    getRpdForDsr,
    dumpActiveByDsr,
    dumpCtnByDsr,
    dumpActiveByDsrBrand,
    dumpCtnByDsrBrand,
    dumpCtnByDsrBrandPop,
    allBrands: Array.from(allBrandsSet).filter((b) => b !== 'OTHER').sort()
  };
}

function syncTrkDropdowns() {
  const baseRows = getTrkBaseRows();
  const dsrSel = $('trkDsrSelect');
  const secSel = $('trkSectionSelect');
  const popSel = $('trkPopSelect');
  const skuSel = $('trkSkuSelect');
  if (!dsrSel || !secSel || !popSel || !skuSel) return;

  const prevDsr = dsrSel.value || 'ALL';
  const prevSec = secSel.value || 'ALL';
  const prevPop = popSel.value || 'ALL';
  const prevSku = skuSel.value || 'ALL';

  const dsrs = Array.from(new Set(baseRows.map((r) => r.dsr).filter(Boolean))).sort();
  dsrSel.innerHTML = '<option value="ALL">All Saved DSRs</option>' +
    dsrs.map((d) => `<option value="${String(d).replace(/"/g, '&quot;')}">${d}</option>`).join('');
  dsrSel.value = dsrs.includes(prevDsr) ? prevDsr : 'ALL';

  const dsrRows = dsrSel.value === 'ALL' ? baseRows : baseRows.filter((r) => r.dsr === dsrSel.value);
  const secs = Array.from(new Set(dsrRows.map((r) => r.section).filter(Boolean))).sort();
  secSel.innerHTML = '<option value="ALL">All Sections</option>' +
    secs.map((s) => `<option value="${String(s).replace(/"/g, '&quot;')}">${s}</option>`).join('');
  secSel.value = secs.includes(prevSec) ? prevSec : 'ALL';

  const secRows = secSel.value === 'ALL' ? dsrRows : dsrRows.filter((r) => r.section === secSel.value);
  const popMap = new Map();
  secRows.forEach((r) => {
    const key = `${r.popCode || ''}||${r.popName || ''}`;
    if (!popMap.has(key) && (r.popName || r.popCode)) {
      popMap.set(key, `${r.popCode ? r.popCode + ' - ' : ''}${r.popName || ''}`);
    }
  });
  const popEntries = Array.from(popMap.entries()).sort((a, b) => a[1].localeCompare(b[1]));
  popSel.innerHTML = '<option value="ALL">All POPs</option>' +
    popEntries.map(([k, lbl]) => `<option value="${String(k).replace(/"/g, '&quot;')}">${lbl}</option>`).join('');
  popSel.value = popMap.has(prevPop) ? prevPop : 'ALL';

  const popRows = popSel.value === 'ALL' ? secRows : secRows.filter((r) => `${r.popCode || ''}||${r.popName || ''}` === popSel.value);
  const skuList = Array.from(new Set(popRows.map((r) => r.skuDescription).filter(Boolean))).sort();
  skuSel.innerHTML = '<option value="ALL">All SKUs</option>' +
    skuList.map((s) => `<option value="${String(s).replace(/"/g, '&quot;')}">${s}</option>`).join('');
  skuSel.value = skuList.includes(prevSku) ? prevSku : 'ALL';
}

function parseSkuPackPerCtn(desc) {
  const s = String(desc || '').trim();
  const allParens = [...s.matchAll(/\([^)]*[xX×]\s*(\d+)\s*\)/g)];
  if (allParens.length) return Number(allParens[allParens.length - 1][1]) || 0;
  const tailMatch = s.match(/[xX×]\s*(\d+)\s*$/);
  return tailMatch ? (Number(tailMatch[1]) || 0) : 0;
}

function renderDsrTrackingReport() {
  const tbody = $('dsrTrackingTbody');
  if (!tbody) return;

  const baseRows = getTrkBaseRows();
  const dsrVal = $('trkDsrSelect')?.value || 'ALL';
  const secVal = $('trkSectionSelect')?.value || 'ALL';
  const popVal = $('trkPopSelect')?.value || 'ALL';
  const skuVal = $('trkSkuSelect')?.value || 'ALL';
  const q = ($('trkSearchInput')?.value || '').trim().toLowerCase();

  const ctx = buildZeroAndPerfContext();

  const targetDsrs = dsrVal === 'ALL'
    ? Array.from(new Set(baseRows.map((r) => cleanZeroDsrName(r.dsr)).filter(Boolean)))
    : [cleanZeroDsrName(dsrVal)];

  let zeroShopsCount = 0;
  let zeroActivatedCount = 0;
  targetDsrs.forEach((d) => {
    const outSet = (secVal !== 'ALL')
      ? (ctx.outletsByDsrSec.get(`${d}||NORM:${normPerfSection(secVal)}`) || ctx.outletsByDsr.get(d) || new Set())
      : (ctx.todayOutletsByDsr.get(d) || ctx.outletsByDsr.get(d) || new Set());
    const prevSet = ctx.prevActiveByDsr.get(d) || new Set();
    const dumpSet = ctx.dumpActiveByDsr.get(d) || new Set();
    outSet.forEach((p) => {
      if (!prevSet.has(p)) {
        zeroShopsCount++;
        if (dumpSet.has(p)) zeroActivatedCount++;
      }
    });
  });

  if ($('trkZeroSummary')) {
    $('trkZeroSummary').innerHTML = zeroShopsCount > 0
      ? `🔴 Today Section Zero Shops: <b>${zeroShopsCount}</b> &nbsp;|&nbsp; 🟢 Active Ho Gayin (Dump): <b style="color:#16a34a;">${zeroActivatedCount}</b> &nbsp;|&nbsp; ⏳ Baqi Zero: <b style="color:#dc2626;">${zeroShopsCount - zeroActivatedCount}</b>`
      : 'ℹ️ Zero Purchase link dekhne ke liye Outlet List (SHOPDATA) aur Sales Dump sync hona zaroori hai.';
  }

  const filtered = baseRows.filter((r) => {
    if (dsrVal !== 'ALL' && r.dsr !== dsrVal) return false;
    if (secVal !== 'ALL' && r.section !== secVal) return false;
    if (popVal !== 'ALL' && `${r.popCode || ''}||${r.popName || ''}` !== popVal) return false;
    if (skuVal !== 'ALL' && r.skuDescription !== skuVal) return false;
    const soldTotal = (Number(r.soldCs) || 0) + (Number(r.soldDzn) || 0) + (Number(r.soldPcs) || 0);
    if (soldTotal <= 0) return false;
    if (q && !`${r.skuCode} ${r.skuDescription} ${r.popName} ${r.popCode}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const aggMap = new Map();
  const popSet = new Set();
  const skuSet = new Set();
  let totPcsAll = 0, totCtnAll = 0, totVal = 0;

  filtered.forEach((r) => {
    const k = `${r.dsr}||${r.section}||${r.popCode}||${r.popName}||${r.skuCode}||${r.skuDescription}`;
    let acc = aggMap.get(k);
    if (!acc) {
      const cDsr = cleanZeroDsrName(r.dsr);
      const cPop = standardizePop(r.popCode || '');
      const outSet = ctx.outletsByDsr.get(cDsr) || new Set();
      const prevSet = ctx.prevActiveByDsr.get(cDsr) || new Set();
      let zeroStatus = 'Active';
      if (outSet.size > 0) {
        zeroStatus = !prevSet.has(cPop) ? 'Zero → Active' : 'Already Active';
      }
      acc = {
        dsr: r.dsr || '',
        section: r.section || '',
        popCode: r.popCode || '',
        popName: r.popName || '',
        zeroStatus,
        skuCode: r.skuCode || '',
        skuDescription: r.skuDescription || '',
        packPerCtn: parseSkuPackPerCtn(r.skuDescription),
        soldPcsTotal: 0,
        ctnQty: 0,
        skuValue: 0,
        docs: new Set()
      };
      aggMap.set(k, acc);
    }
    const cs = Number(r.soldCs) || 0;
    const dzn = Number(r.soldDzn) || 0;
    const pcs = Number(r.soldPcs) || 0;
    const pack = acc.packPerCtn;
    const rowPcs = (pack > 0 ? cs * pack : cs) + dzn + pcs;
    const rowCtn = pack > 0 ? (rowPcs / pack) : cs;
    const val = (Number(r.skuValue) || 0) > 0 ? Number(r.skuValue) : (Number(r.skuDiscount) > 0 ? Number(r.skuDiscount) : 0);

    acc.soldPcsTotal += rowPcs;
    acc.ctnQty += rowCtn;
    acc.skuValue += val;
    if (r.docNo) acc.docs.add(r.docNo);

    if (r.popCode || r.popName) popSet.add(`${r.popCode}||${r.popName}`);
    if (r.skuCode) skuSet.add(r.skuCode);
    totPcsAll += rowPcs;
    totCtnAll += rowCtn;
    totVal += val;
  });

  const outRows = Array.from(aggMap.values()).map((a) => ({
    ...a,
    invoiceCount: a.docs.size
  })).sort((a, b) => (a.popName || '').localeCompare(b.popName || '') || b.ctnQty - a.ctnQty);
  state.dsrTrackingRows = outRows;

  if ($('trkKpiPops')) $('trkKpiPops').textContent = popSet.size.toLocaleString();
  if ($('trkKpiSkus')) $('trkKpiSkus').textContent = skuSet.size.toLocaleString();
  if ($('trkKpiSold')) $('trkKpiSold').textContent = `${totPcsAll.toLocaleString()} / ${totCtnAll.toFixed(2)}`;
  if ($('trkKpiValue')) $('trkKpiValue').textContent = Math.round(totVal).toLocaleString();

  if (!outRows.length) {
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:24px;color:#94a3b8;">Selected filters par koi Sold SKU nahi mila.</td></tr>';
    return;
  }

  tbody.innerHTML = outRows.slice(0, 1500).map((r) => {
    const badge = r.zeroStatus === 'Zero → Active'
      ? '<span style="background:#dcfce7;color:#15803d;padding:2px 7px;border-radius:999px;font-size:11px;font-weight:700;">🟢 Zero → Active</span>'
      : '<span style="background:#e0f2fe;color:#0369a1;padding:2px 7px;border-radius:999px;font-size:11px;font-weight:600;">Active</span>';
    return `
    <tr>
      <td>${r.popCode}</td>
      <td>${r.popName}</td>
      <td>${badge}</td>
      <td>${r.skuDescription}</td>
      <td class="num">${r.soldPcsTotal}</td>
      <td class="num">${r.ctnQty.toFixed(2)}</td>
      <td class="num">${r.invoiceCount}</td>
    </tr>`;
  }).join('');
}

state.perfExportData = { dsrRows: [], brandRows: [] };
state.perfModalData = { brand: '', shops: [], filter: 'ALL' };

function renderPerfBrandModalRows() {
  const tbody = $('perfBrandModalTbody');
  if (!tbody) return;
  const f = state.perfModalData.filter || 'ALL';
  const rows = (state.perfModalData.shops || []).filter((s) => f === 'ALL' || s.statusKey === f);
  if (!rows.length) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:20px;color:#94a3b8;">Is filter mein koi shop nahi hai.</td></tr>';
    return;
  }
  tbody.innerHTML = rows.map((s) => {
    const badge = s.statusKey === 'ZERO_ACTIVE'
      ? '<span style="background:#dcfce7;color:#15803d;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;">🟢 Zero → Active</span>'
      : s.statusKey === 'STILL_ZERO'
        ? '<span style="background:#fee2e2;color:#b91c1c;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;">🔴 Still Zero</span>'
        : '<span style="background:#e0f2fe;color:#0369a1;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:600;">🔵 Already Active</span>';
    return `
    <tr>
      <td>${s.popCode}</td>
      <td>${s.popName}</td>
      <td>${s.section}</td>
      <td>${s.dsrName || ''}</td>
      <td>${badge}</td>
      <td class="num">${s.dumpCtn > 0 ? s.dumpCtn.toFixed(2) : '0.00'}</td>
    </tr>`;
  }).join('');
}

function openPerfBrandModal(brandName, targetDsrs, ctx) {
  const modal = $('perfBrandModal');
  if (!modal) return;
  const shops = [];
  let zeroAct = 0, stillZero = 0, alreadyAct = 0;

  for (const d of targetDsrs) {
    const outSet = ctx.todayOutletsByDsr.get(d) || new Set();
    const prevB = ctx.prevActiveByDsrBrand.get(`${d}||${brandName}`) || new Set();
    const dumpB = ctx.dumpActiveByDsrBrand.get(`${d}||${brandName}`) || new Set();

    outSet.forEach((cleanPop) => {
      const meta = ctx.outletMetaByDsrPop.get(`${d}||${cleanPop}`) || { popCode: cleanPop, popName: '', section: '' };
      const dumpCtn = ctx.dumpCtnByDsrBrandPop.get(`${d}||${brandName}||${cleanPop}`) || 0;
      const wasPrev = prevB.has(cleanPop);
      const isDump = dumpB.has(cleanPop);
      let statusKey = 'STILL_ZERO';
      if (!wasPrev && isDump) {
        statusKey = 'ZERO_ACTIVE';
        zeroAct++;
      } else if (wasPrev) {
        statusKey = 'ALREADY_ACTIVE';
        alreadyAct++;
      } else {
        stillZero++;
      }
      shops.push({
        popCode: meta.popCode,
        popName: meta.popName,
        section: meta.section,
        dsrName: d,
        statusKey,
        dumpCtn
      });
    });
  }

  const order = { ZERO_ACTIVE: 0, STILL_ZERO: 1, ALREADY_ACTIVE: 2 };
  shops.sort((a, b) => (order[a.statusKey] - order[b.statusKey]) || a.popName.localeCompare(b.popName));

  state.perfModalData = { brand: brandName, shops, filter: 'ALL' };
  if ($('perfBrandModalTitle')) $('perfBrandModalTitle').textContent = `${brandName} — Today Section Shop Details`;
  if ($('perfBrandModalSubtitle')) {
    $('perfBrandModalSubtitle').textContent = `Today Outlets: ${shops.length} | 🟢 Zero → Active: ${zeroAct} | 🔴 Still Zero: ${stillZero} | 🔵 Already Active: ${alreadyAct}`;
  }
  document.querySelectorAll('.perf-modal-filter').forEach((btn) => {
    btn.classList.toggle('btn-primary', btn.dataset.filter === 'ALL');
    btn.classList.toggle('btn-secondary', btn.dataset.filter !== 'ALL');
  });
  renderPerfBrandModalRows();
  modal.classList.remove('hidden');
}

function renderDsrPerformanceReport() {
  const dsrTbody = $('perfDsrTbody');
  const brandTbody = $('perfBrandTbody');
  if (!dsrTbody || !brandTbody) return;

  const ctx = buildZeroAndPerfContext();
  const savedDsrs = Array.from(ctx.dumpCtnByDsr.keys()).sort();

  const perfSel = $('perfDsrSelect');
  if (perfSel) {
    const prev = perfSel.value || 'ALL';
    perfSel.innerHTML = '<option value="ALL">All Saved DSRs</option>' +
      savedDsrs.map((d) => `<option value="${String(d).replace(/"/g, '&quot;')}">${d}</option>`).join('');
    perfSel.value = savedDsrs.includes(prev) ? prev : 'ALL';
  }

  const dsrFilter = perfSel?.value || 'ALL';
  const brandQ = ($('perfBrandSearch')?.value || '').trim().toLowerCase();
  const targetDsrs = dsrFilter === 'ALL' ? savedDsrs : [dsrFilter];

  const dsrRows = [];
  let sumOutlets = 0, sumPrevZero = 0, sumZeroAct = 0, sumRpd = 0, sumHit = 0, sumUnique = 0;

  for (const d of targetDsrs) {
    const outSet = ctx.todayOutletsByDsr.get(d) || new Set();
    const prevSet = ctx.prevActiveByDsr.get(d) || new Set();
    const dumpSet = ctx.dumpActiveByDsr.get(d) || new Set();

    let prevZero = 0;
    let zeroActivated = 0;
    let uniqueActive = 0;

    outSet.forEach((p) => {
      const isPrev = prevSet.has(p);
      const isDump = dumpSet.has(p);
      if (!isPrev) {
        prevZero++;
        if (isDump) zeroActivated++;
      }
      if (isPrev || isDump) uniqueActive++;
    });

    const remZero = prevZero - zeroActivated;
    const todayOutlets = outSet.size;
    const rpd = ctx.getRpdForDsr(d);
    const hit = ctx.dumpCtnByDsr.get(d) || 0;
    const rpdPct = rpd > 0 ? (hit / rpd) * 100 : 0;
    const uniquePct = todayOutlets > 0 ? (uniqueActive / todayOutlets) * 100 : 0;

    sumOutlets += todayOutlets;
    sumPrevZero += prevZero;
    sumZeroAct += zeroActivated;
    sumRpd += rpd;
    sumHit += hit;
    sumUnique += uniqueActive;

    dsrRows.push({
      dsr: d,
      todayOutlets,
      prevZero,
      zeroActivated,
      remZero,
      rpd,
      hit,
      rpdPct,
      uniqueActive,
      uniquePct
    });
  }

  const brandRows = [];
  let activeBrandsCount = 0;
  for (const brand of ctx.allBrands) {
    if (brandQ && !brand.toLowerCase().includes(brandQ)) continue;
    let todayOutlets = 0, prevAct = 0, prevZero = 0, zeroAct = 0, todayDumpAct = 0, totUnique = 0, dumpCtn = 0;
    for (const d of targetDsrs) {
      const outSet = ctx.todayOutletsByDsr.get(d) || new Set();
      const prevB = ctx.prevActiveByDsrBrand.get(`${d}||${brand}`) || new Set();
      const dumpB = ctx.dumpActiveByDsrBrand.get(`${d}||${brand}`) || new Set();
      dumpCtn += ctx.dumpCtnByDsrBrand.get(`${d}||${brand}`) || 0;

      todayOutlets += outSet.size;
      outSet.forEach((p) => {
        const isPrev = prevB.has(p);
        const isDump = dumpB.has(p);
        if (isPrev) prevAct++;
        else {
          prevZero++;
          if (isDump) zeroAct++;
        }
        if (isDump) todayDumpAct++;
        if (isPrev || isDump) totUnique++;
      });
    }
    if (dumpCtn > 0) activeBrandsCount++;
    const todayUniquePct = todayOutlets > 0 ? (todayDumpAct / todayOutlets) * 100 : 0;
    const totalUniquePct = todayOutlets > 0 ? (totUnique / todayOutlets) * 100 : 0;
    brandRows.push({ brand, todayOutlets, prevAct, prevZero, zeroAct, totUnique, todayUniquePct, totalUniquePct, dumpCtn });
  }
  brandRows.sort((a, b) => b.dumpCtn - a.dumpCtn || b.totalUniquePct - a.totalUniquePct);

  const zeroPct = sumPrevZero > 0 ? (sumZeroAct / sumPrevZero) * 100 : 0;
  const rpdHitPct = sumRpd > 0 ? (sumHit / sumRpd) * 100 : 0;
  const totUniquePct = sumOutlets > 0 ? (sumUnique / sumOutlets) * 100 : 0;

  if ($('perfKpiZero')) $('perfKpiZero').textContent = `${sumZeroAct} / ${sumPrevZero} (${zeroPct.toFixed(1)}%)`;
  if ($('perfKpiRpd')) $('perfKpiRpd').textContent = `${sumHit.toFixed(1)} / ${sumRpd.toFixed(1)} (${rpdHitPct.toFixed(1)}%)`;
  if ($('perfKpiUnique')) $('perfKpiUnique').textContent = `${totUniquePct.toFixed(1)}% (${sumUnique}/${sumOutlets})`;
  if ($('perfKpiBrands')) $('perfKpiBrands').textContent = String(activeBrandsCount);

  state.perfExportData = {
    dsrRows: dsrRows.map((r) => ({
      DSR: r.dsr, 'Today Outlets': r.todayOutlets, 'Prev Zero': r.prevZero,
      'Zero -> Active': r.zeroActivated, 'Rem. Zero': r.remZero,
      'RPD (CTN)': Number(r.rpd.toFixed(2)), 'Hit (CTN)': Number(r.hit.toFixed(2)),
      'RPD Hit %': Number(r.rpdPct.toFixed(1)), 'Unique Active': r.uniqueActive,
      'Unique Cov %': Number(r.uniquePct.toFixed(1))
    })),
    brandRows: brandRows.map((b) => ({
      Brand: b.brand, 'Today Outlets': b.todayOutlets, 'Prev Active': b.prevAct,
      'Prev Zero': b.prevZero, 'Zero -> Active': b.zeroAct,
      'Total Unique Active': b.totUnique,
      'Today Unique %': Number(b.todayUniquePct.toFixed(1)),
      'Total Unique %': Number(b.totalUniquePct.toFixed(1)),
      'Dump CTN': Number(b.dumpCtn.toFixed(2))
    }))
  };

  dsrTbody.innerHTML = dsrRows.length
    ? dsrRows.map((r) => `
      <tr>
        <td><b>${r.dsr}</b></td>
        <td class="num">${r.todayOutlets}</td>
        <td class="num">${r.prevZero}</td>
        <td class="num" style="color:#16a34a;font-weight:700;">${r.zeroActivated}</td>
        <td class="num" style="color:#dc2626;">${r.remZero}</td>
        <td class="num">${r.rpd.toFixed(2)}</td>
        <td class="num"><b>${r.hit.toFixed(2)}</b></td>
        <td class="num"><b>${r.rpdPct.toFixed(1)}%</b></td>
        <td class="num">${r.uniqueActive}</td>
        <td class="num"><b>${r.uniquePct.toFixed(1)}%</b></td>
      </tr>`).join('')
    : '<tr><td colspan="10" style="text-align:center;padding:20px;color:#94a3b8;">Pehle Dump Data me kisi DSR ka data fetch karein.</td></tr>';

  brandTbody.innerHTML = brandRows.length
    ? brandRows.map((b) => `
      <tr data-brand="${String(b.brand).replace(/"/g, '&quot;')}" style="cursor:pointer;" title="Double-click to view Today Section Zero &amp; Active shops">
        <td><b>${b.brand}</b></td>
        <td class="num">${b.todayOutlets}</td>
        <td class="num">${b.prevAct}</td>
        <td class="num">${b.prevZero}</td>
        <td class="num" style="color:#16a34a;font-weight:700;">${b.zeroAct}</td>
        <td class="num">${b.totUnique}</td>
        <td class="num" style="color:#2563eb;font-weight:700;">${b.todayUniquePct.toFixed(1)}%</td>
        <td class="num"><b>${b.totalUniquePct.toFixed(1)}%</b></td>
        <td class="num">${b.dumpCtn.toFixed(2)}</td>
      </tr>`).join('')
    : '<tr><td colspan="9" style="text-align:center;padding:20px;color:#94a3b8;">Koi brand data nahi mila.</td></tr>';

  brandTbody.querySelectorAll('tr[data-brand]').forEach((tr) => {
    tr.addEventListener('dblclick', () => {
      openPerfBrandModal(tr.dataset.brand, targetDsrs, ctx);
    });
  });

}


function mergeCashMemoData(baseStore, incomingStore) {
  const invMap = new Map();
  const invKey = (inv) => {
    const doc = String(inv?.docNo || '').trim();
    if (doc) return doc;
    return `${inv?.docDate || ''}|${inv?.dsr || ''}|${inv?.popCode || ''}|${inv?.invoiceNetAmount || 0}`;
  };
  for (const inv of (baseStore?.invoices || [])) {
    invMap.set(invKey(inv), inv);
  }
  for (const inv of (incomingStore?.invoices || [])) {
    invMap.set(invKey(inv), inv);
  }

  const rowMap = new Map();
  const rowKey = (r) => `${String(r?.docNo || '').trim()}|${String(r?.skuCode || '').trim()}|${String(r?.reason || '').trim()}|${Number(r?.soldCs) || 0}|${Number(r?.soldPcs) || 0}`;
  for (const r of (baseStore?.rows || [])) {
    rowMap.set(rowKey(r), r);
  }
  for (const r of (incomingStore?.rows || [])) {
    rowMap.set(rowKey(r), r);
  }

  return {
    backupFolder: baseStore?.backupFolder || incomingStore?.backupFolder || '',
    invoices: Array.from(invMap.values()),
    rows: Array.from(rowMap.values())
  };
}

const CASH_MEMO_MERGED_KEY = 'mayfair_cash_memo_merged_v1';

function readCachedMergedCashMemo() {
  try {
    const raw = localStorage.getItem(CASH_MEMO_MERGED_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      backupFolder: parsed.backupFolder || '',
      invoices: Array.isArray(parsed.invoices) ? parsed.invoices : [],
      rows: Array.isArray(parsed.rows) ? parsed.rows : []
    };
  } catch {
    return null;
  }
}

function saveCachedMergedCashMemo(store) {
  try {
    localStorage.setItem(CASH_MEMO_MERGED_KEY, JSON.stringify({
      invoices: Array.isArray(store?.invoices) ? store.invoices : [],
      rows: Array.isArray(store?.rows) ? store.rows : [],
      savedAt: Date.now()
    }));
  } catch {}
}

function clearCachedMergedCashMemo() {
  try { localStorage.removeItem(CASH_MEMO_MERGED_KEY); } catch {}
}

async function refreshCashMemoStoreFromDisk(shouldPush = false) {
  if (!window.api?.loadCashMemoStore) return;
  const res = await window.api.loadCashMemoStore();
  if (res?.ok) {
    const cached = readCachedMergedCashMemo();
    let merged = mergeCashMemoData(state.cashMemoStore, cached || { invoices: [], rows: [] });
    merged = mergeCashMemoData(merged, {
      backupFolder: res.backupFolder || '',
      invoices: res.invoices || [],
      rows: res.rows || []
    });
    state.cashMemoStore = merged;
    if (merged.rows.length || merged.invoices.length) {
      saveCachedMergedCashMemo(merged);
    }
    updateDumpSavedBadge();
    if (merged.rows.length) {
      state.cashMemoDump = {
        fromDate: state.cashMemoDump?.fromDate || '',
        toDate: state.cashMemoDump?.toDate || '',
        invoices: merged.invoices,
        rows: merged.rows
      };
      renderDumpDataReport();
    }
    syncTrkDropdowns();
    renderDsrTrackingReport();
    renderDsrPerformanceReport();
    if (shouldPush && !fbIsApplyingRemote) {
      setTimeout(() => {
        if (!fbIsApplyingRemote && fbConfig?.dbUrl && (state.cashMemoStore?.rows?.length || 0) > 0) {
          scheduleFirebasePush('Auto Cash Memo Sync');
        }
      }, 1500);
    }
  }
}

function initDumpDataTab() {
  const todayIso = new Date().toISOString().slice(0, 10);
  if ($('dumpFromDate') && !$('dumpFromDate').value) $('dumpFromDate').value = todayIso;
  if ($('dumpToDate') && !$('dumpToDate').value) $('dumpToDate').value = todayIso;

  const toDdMmYyyy = (iso) => {
    if (!iso || !iso.includes('-')) return '';
    const [y, m, d] = iso.split('-');
    return `${d}/${m}/${y}`;
  };

  setTimeout(() => refreshCashMemoStoreFromDisk(), 120);

  window.api?.onCashMemoDumpProgress?.((p) => {
    if ($('dumpProgressText') && p) {
      $('dumpProgressText').textContent = `⏳ Scraping invoice ${p.current} / ${p.total} (Doc #${p.docNo})...`;
    }
  });

  $('dumpSearchInput')?.addEventListener('input', renderDumpDataReport);

  const switchMainTab = (tabName) => {
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tabName));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === `tab-${tabName}`));
  };

  document.querySelector('.tab-btn[data-tab="dsrtracking"]')?.addEventListener('click', () => {
    syncTrkDropdowns();
    renderDsrTrackingReport();
  });
  $('btnOpenDsrPerformance')?.addEventListener('click', () => {
    switchMainTab('dsrperformance');
    renderDsrPerformanceReport();
  });
  $('btnDashOpenDsrPerf')?.addEventListener('click', () => {
    switchMainTab('dsrperformance');
    renderDsrPerformanceReport();
  });
  document.querySelector('.tab-btn[data-tab="dsrperformance"]')?.addEventListener('click', () => {
    renderDsrPerformanceReport();
  });
  $('btnBackToTracking')?.addEventListener('click', () => {
    switchMainTab('dsrtracking');
    syncTrkDropdowns();
    renderDsrTrackingReport();
  });

  $('trkDsrSelect')?.addEventListener('change', () => { syncTrkDropdowns(); renderDsrTrackingReport(); });
  $('trkSectionSelect')?.addEventListener('change', () => { syncTrkDropdowns(); renderDsrTrackingReport(); });
  $('trkPopSelect')?.addEventListener('change', () => { syncTrkDropdowns(); renderDsrTrackingReport(); });
  $('trkSkuSelect')?.addEventListener('change', renderDsrTrackingReport);
  $('trkSearchInput')?.addEventListener('input', renderDsrTrackingReport);

  $('perfDsrSelect')?.addEventListener('change', renderDsrPerformanceReport);
  $('perfBrandSearch')?.addEventListener('input', renderDsrPerformanceReport);
  $('btnClosePerfBrandModal')?.addEventListener('click', () => $('perfBrandModal')?.classList.add('hidden'));
  $('perfBrandModalBackdrop')?.addEventListener('click', () => $('perfBrandModal')?.classList.add('hidden'));
  document.querySelectorAll('.perf-modal-filter').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.perfModalData.filter = btn.dataset.filter || 'ALL';
      document.querySelectorAll('.perf-modal-filter').forEach((b) => {
        b.classList.toggle('btn-primary', b === btn);
        b.classList.toggle('btn-secondary', b !== btn);
      });
      renderPerfBrandModalRows();
    });
  });

  $('btnExportPerfExcel')?.addEventListener('click', async () => {
    if (!window.api?.exportDsrPerformanceExcel) return;
    const dsr = $('perfDsrSelect')?.value || 'ALL';
    const label = dsr === 'ALL' ? 'DSR_Performance_All' : `DSR_Performance_${dsr}`;
    const res = await window.api.exportDsrPerformanceExcel({ ...state.perfExportData, label });
    if (res?.ok) showToast('✅ DSR Performance Excel Exported!');
    else if (!res?.canceled) showToast(res?.error || 'Export failed');
  });

  $('btnSetDumpBackupFolder')?.addEventListener('click', async () => {
    if (!window.api?.selectDumpBackupFolder) return;
    const res = await window.api.selectDumpBackupFolder();
    if (res?.ok) {
      state.cashMemoStore.backupFolder = res.backupFolder;
      updateDumpSavedBadge();
      showToast('📁 Backup folder save ho gaya! Ab har fetch par backup yahan save hoga.');
    }
  });

  $('btnResetTrkData')?.addEventListener('click', async () => {
    if (!confirm('Kya aap saved Cash Memo / DSR Tracking data reset karna chahte hain?\n(Naya current data fetch karne ke liye purana data clear ho jayega)')) return;
    if (window.api?.clearCashMemoStore) {
      await window.api.clearCashMemoStore();
    }
    clearCachedMergedCashMemo();
    saveExcludedTrkDocSet(new Set());
    state.cashMemoStore = { ...(state.cashMemoStore || {}), invoices: [], rows: [] };
    state.cashMemoDump = { fromDate: '', toDate: '', invoices: [], rows: [] };
    state.dsrTrackingRows = [];
    if (typeof updateDumpSavedBadge === 'function') updateDumpSavedBadge();
    if ($('dumpSearchInput')) $('dumpSearchInput').value = '';
    if (typeof renderDumpDataReport === 'function') renderDumpDataReport();
    if ($('dumpDataTbody')) $('dumpDataTbody').innerHTML = '';
    if ($('dumpKpiInvoices')) $('dumpKpiInvoices').textContent = '0';
    if ($('dumpKpiRows')) $('dumpKpiRows').textContent = '0';
    if ($('dumpKpiSold')) $('dumpKpiSold').textContent = '0 / 0';
    if ($('dumpKpiNet')) $('dumpKpiNet').textContent = '0';
    if (typeof syncTrkDropdowns === 'function') syncTrkDropdowns();
    if (typeof renderDsrTrackingReport === 'function') renderDsrTrackingReport();
    if (typeof renderDsrPerformanceReport === 'function') renderDsrPerformanceReport();
    if (typeof pushToFirebase === 'function' && fbConfig?.dbUrl) {
      pushToFirebase('Reset Cash Memo Store');
    }
    showToast('🗑️ Purana Dump & Tracking data reset ho gaya! Ab fresh data fetch kar lein.');
  });

  $('btnExportTrkExcel')?.addEventListener('click', async () => {
    if (!window.api?.exportDsrTrackingExcel) return;
    const dsr = $('trkDsrSelect')?.value || 'ALL';
    const label = dsr === 'ALL' ? 'DSR_Tracking_All' : `DSR_Tracking_${dsr}`;
    const res = await window.api.exportDsrTrackingExcel({ rows: state.dsrTrackingRows || [], label });
    if (res?.ok) showToast('✅ DSR Tracking Excel Exported!');
    else if (!res?.canceled) showToast(res?.error || 'Export failed');
  });

  const DUMP_FILTERS_STORAGE_KEY = 'mayfair_dump_filters_v1';
  const DEFAULT_DUMP_CM_TYPES = [
    { value: 'Cashmemo Normal', text: 'Cashmemo Normal' },
    { value: 'CM Institutional sale', text: 'CM Institutional sale' },
    { value: 'CM Counter sale', text: 'CM Counter sale' },
    { value: 'Special Discount Cashmemo', text: 'Special Discount Cashmemo' }
  ];
  const fillDumpSel = (id, list, allLabel) => {
    const sel = $(id);
    if (!sel) return;
    sel.innerHTML = `<option value="ALL">${allLabel}</option>` +
      (list || []).map((o) => `<option value="${String(o.value).replace(/"/g, '&quot;')}">${o.text}</option>`).join('');
  };
  const readSavedDumpFilters = () => {
    try {
      const raw = localStorage.getItem(DUMP_FILTERS_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch {
      return null;
    }
  };
  const saveDumpFilters = (listsOverride) => {
    try {
      const prev = readSavedDumpFilters() || {};
      const payload = {
        pjps: Array.isArray(listsOverride?.pjps) ? listsOverride.pjps : (Array.isArray(prev.pjps) ? prev.pjps : []),
        sections: Array.isArray(listsOverride?.sections) ? listsOverride.sections : (Array.isArray(prev.sections) ? prev.sections : []),
        cmTypes: Array.isArray(listsOverride?.cmTypes) && listsOverride.cmTypes.length ? listsOverride.cmTypes : (Array.isArray(prev.cmTypes) && prev.cmTypes.length ? prev.cmTypes : []),
        fromDate: $('dumpFromDate')?.value || '',
        toDate: $('dumpToDate')?.value || '',
        pjpValue: $('dumpPjpSelect')?.value || 'ALL',
        sectionValue: $('dumpSectionSelect')?.value || 'ALL',
        cmTypeValue: $('dumpCmTypeSelect')?.value || 'ALL',
        statusLabel: $('dumpStatusSelect')?.value || 'All',
        savedAt: Date.now()
      };
      localStorage.setItem(DUMP_FILTERS_STORAGE_KEY, JSON.stringify(payload));
    } catch {}
  };
  const restoreDumpFilters = () => {
    const saved = readSavedDumpFilters();
    if (!saved) return;
    if (Array.isArray(saved.pjps) && saved.pjps.length) fillDumpSel('dumpPjpSelect', saved.pjps, 'All PJPs / DSRs');
    if (Array.isArray(saved.sections) && saved.sections.length) fillDumpSel('dumpSectionSelect', saved.sections, 'All Sections');
    if (Array.isArray(saved.cmTypes) && saved.cmTypes.length) fillDumpSel('dumpCmTypeSelect', saved.cmTypes, 'All Types');
    if (saved.fromDate && $('dumpFromDate')) $('dumpFromDate').value = saved.fromDate;
    if (saved.toDate && $('dumpToDate')) $('dumpToDate').value = saved.toDate;
    if (saved.pjpValue && $('dumpPjpSelect')) $('dumpPjpSelect').value = saved.pjpValue;
    if (saved.sectionValue && $('dumpSectionSelect')) $('dumpSectionSelect').value = saved.sectionValue;
    if (saved.cmTypeValue && $('dumpCmTypeSelect')) $('dumpCmTypeSelect').value = saved.cmTypeValue;
    if (saved.statusLabel && $('dumpStatusSelect')) $('dumpStatusSelect').value = saved.statusLabel;
    if ((saved.pjps?.length || saved.sections?.length) && $('dumpProgressText')) {
      $('dumpProgressText').textContent = `💾 Saved filters loaded (${saved.pjps?.length || 0} PJPs, ${saved.sections?.length || 0} Sections). Next day ke liye "Reset Filters" dabayein.`;
    }
  };
  restoreDumpFilters();
  ['dumpFromDate', 'dumpToDate', 'dumpPjpSelect', 'dumpSectionSelect', 'dumpCmTypeSelect', 'dumpStatusSelect'].forEach((id) => {
    $(id)?.addEventListener('change', () => saveDumpFilters());
  });

  const DUMP_RESET_VER_KEY = 'mayfair_dump_reset_ver_v1';
  const getDumpResetFbUrl = () => {
    try {
      const base = String(fbConfig?.dbUrl || '').trim().replace(/\/+$/, '');
      if (!base) return '';
      const room = String(fbConfig?.roomKey || 'rehman_br2_karachi').trim() || 'rehman_br2_karachi';
      return `${base}/mayfair_sync/${encodeURIComponent(room)}/dump_reset.json`;
    } catch {
      return '';
    }
  };
  const getLocalDumpResetVer = () => {
    try { return parseInt(localStorage.getItem(DUMP_RESET_VER_KEY) || '0', 10) || 0; } catch { return 0; }
  };
  const setLocalDumpResetVer = (v) => {
    try { localStorage.setItem(DUMP_RESET_VER_KEY, String(v || 0)); } catch {}
  };
  const resetLocalDumpFilterUi = () => {
    try { localStorage.removeItem(DUMP_FILTERS_STORAGE_KEY); } catch {}
    fillDumpSel('dumpPjpSelect', [], 'All PJPs / DSRs');
    fillDumpSel('dumpSectionSelect', [], 'All Sections');
    fillDumpSel('dumpCmTypeSelect', DEFAULT_DUMP_CM_TYPES, 'All Types');
    if ($('dumpPjpSelect')) $('dumpPjpSelect').value = 'ALL';
    if ($('dumpSectionSelect')) $('dumpSectionSelect').value = 'ALL';
    if ($('dumpCmTypeSelect')) $('dumpCmTypeSelect').value = 'ALL';
    if ($('dumpStatusSelect')) $('dumpStatusSelect').value = 'All';
    const now = new Date();
    const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    if ($('dumpFromDate')) $('dumpFromDate').value = todayIso;
    if ($('dumpToDate')) $('dumpToDate').value = todayIso;
  };
  const applyLocalDumpAllReset = async () => {
    resetLocalDumpFilterUi();
    if (window.api?.clearCashMemoStore) {
      try { await window.api.clearCashMemoStore(); } catch {}
    }
    clearCachedMergedCashMemo();
    if (typeof saveExcludedTrkDocSet === 'function') saveExcludedTrkDocSet(new Set());
    state.cashMemoStore = { ...(state.cashMemoStore || {}), invoices: [], rows: [] };
    state.cashMemoDump = { fromDate: '', toDate: '', invoices: [], rows: [] };
    state.dsrTrackingRows = [];
    if (typeof updateDumpSavedBadge === 'function') updateDumpSavedBadge();
    if ($('dumpSearchInput')) $('dumpSearchInput').value = '';
    if (typeof renderDumpDataReport === 'function') renderDumpDataReport();
    if ($('dumpDataTbody')) $('dumpDataTbody').innerHTML = '';
    if ($('dumpKpiInvoices')) $('dumpKpiInvoices').textContent = '0';
    if ($('dumpKpiRows')) $('dumpKpiRows').textContent = '0';
    if ($('dumpKpiSold')) $('dumpKpiSold').textContent = '0 / 0';
    if ($('dumpKpiNet')) $('dumpKpiNet').textContent = '0';
    if (typeof syncTrkDropdowns === 'function') syncTrkDropdowns();
    if (typeof renderDsrTrackingReport === 'function') renderDsrTrackingReport();
    if (typeof renderDsrPerformanceReport === 'function') renderDsrPerformanceReport();
  };
  let isCheckingDumpReset = false;
  const checkRemoteDumpReset = async () => {
    if (isCheckingDumpReset) return;
    const url = getDumpResetFbUrl();
    if (!url) return;
    isCheckingDumpReset = true;
    try {
      const resp = await fetch(`${url}?_t=${Date.now()}`);
      if (!resp.ok) return;
      const remote = await resp.json();
      if (!remote || typeof remote !== 'object') return;
      const remoteVer = parseInt(remote.ver || 0, 10) || 0;
      const localVer = getLocalDumpResetVer();
      if (remoteVer > localVer) {
        await applyLocalDumpAllReset();
        setLocalDumpResetVer(remoteVer);
        if ($('dumpProgressText')) $('dumpProgressText').textContent = '🔄 Dusre PC se Filters & Dump Data reset ho gaya — ab fresh load karein.';
        showToast('🔄 Filters & Dump Data dusre PC se sync reset ho gaya!');
      }
    } catch {} finally {
      isCheckingDumpReset = false;
    }
  };
  const DUMP_FILTERS_VER_KEY = 'mayfair_dump_filters_ver_v1';
  const getDumpFiltersFbUrl = () => {
    try {
      const base = String(fbConfig?.dbUrl || '').trim().replace(/\/+$/, '');
      if (!base) return '';
      const room = String(fbConfig?.roomKey || 'rehman_br2_karachi').trim() || 'rehman_br2_karachi';
      return `${base}/mayfair_sync/${encodeURIComponent(room)}/dump_filters.json`;
    } catch {
      return '';
    }
  };
  const getLocalDumpFiltersVer = () => {
    try { return parseInt(localStorage.getItem(DUMP_FILTERS_VER_KEY) || '0', 10) || 0; } catch { return 0; }
  };
  const setLocalDumpFiltersVer = (v) => {
    try { localStorage.setItem(DUMP_FILTERS_VER_KEY, String(v || 0)); } catch {}
  };
  const pushDumpFiltersToCloud = async (payload) => {
    const url = getDumpFiltersFbUrl();
    if (!url) return;
    let baseVer = getLocalDumpFiltersVer();
    try {
      const r0 = await fetch(`${url}?_t=${Date.now()}`);
      if (r0.ok) {
        const d0 = await r0.json();
        const rVer = parseInt(d0?.ver || 0, 10) || 0;
        if (rVer > baseVer) baseVer = rVer;
      }
    } catch {}
    const nextVer = baseVer + 1;
    setLocalDumpFiltersVer(nextVer);
    try {
      await fetch(url, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...payload,
          ver: nextVer,
          updatedAt: { '.sv': 'timestamp' },
          clientTs: Date.now()
        })
      });
    } catch {}
  };
  let isCheckingDumpFilters = false;
  const checkRemoteDumpFilters = async () => {
    if (isCheckingDumpFilters) return;
    const url = getDumpFiltersFbUrl();
    if (!url) return;
    isCheckingDumpFilters = true;
    try {
      const resp = await fetch(`${url}?_t=${Date.now()}`);
      if (!resp.ok) return;
      const remote = await resp.json();
      if (!remote || typeof remote !== 'object') return;
      const remoteVer = parseInt(remote.ver || 0, 10) || 0;
      const localVer = getLocalDumpFiltersVer();
      if (remoteVer > localVer) {
        if (remote.cleared) {
          resetLocalDumpFilterUi();
          setLocalDumpFiltersVer(remoteVer);
          if ($('dumpProgressText')) $('dumpProgressText').textContent = '🔄 Dusre PC se filters reset ho gaye — ab fresh load karein.';
          return;
        }
        const pjps = Array.isArray(remote.pjps) ? remote.pjps : [];
        const sections = Array.isArray(remote.sections) ? remote.sections : [];
        const cmTypes = Array.isArray(remote.cmTypes) && remote.cmTypes.length ? remote.cmTypes : [];
        if (pjps.length || sections.length) {
          if (pjps.length) fillDumpSel('dumpPjpSelect', pjps, 'All PJPs / DSRs');
          if (sections.length) fillDumpSel('dumpSectionSelect', sections, 'All Sections');
          if (cmTypes.length) fillDumpSel('dumpCmTypeSelect', cmTypes, 'All Types');
          if (remote.fromDate && $('dumpFromDate')) $('dumpFromDate').value = remote.fromDate;
          if (remote.toDate && $('dumpToDate')) $('dumpToDate').value = remote.toDate;
          saveDumpFilters({ pjps, sections, cmTypes });
          setLocalDumpFiltersVer(remoteVer);
          if ($('dumpProgressText')) $('dumpProgressText').textContent = `☁️ Filters dusre PC se sync ho gaye! (${pjps.length} PJPs, ${sections.length} Sections)`;
          showToast(`☁️ S&D Filters sync ho gaye (${pjps.length} PJPs, ${sections.length} Sections)`);
        }
      }
    } catch {} finally {
      isCheckingDumpFilters = false;
    }
  };

  setTimeout(checkRemoteDumpReset, 1800);
  setTimeout(checkRemoteDumpFilters, 2200);
  setInterval(checkRemoteDumpReset, 10000);
  setInterval(checkRemoteDumpFilters, 10000);

  $('btnResetDumpFilters')?.addEventListener('click', async () => {
    resetLocalDumpFilterUi();
    await pushDumpFiltersToCloud({ cleared: true, pjps: [], sections: [], cmTypes: [] });
    if ($('dumpProgressText')) $('dumpProgressText').textContent = 'Filters reset ho gaye (har PC ke liye) — ab fresh "Load S&D Filters" dabayein.';
    showToast('🗑️ Dump Data filters reset ho gaye!');
  });

  $('btnResetDumpAllSync')?.addEventListener('click', async () => {
    if (!confirm('Kya aap S&D Filters aur saara saved Dump / Tracking data HAR PC se reset karna chahte hain?\n(Price List bilkul safe rahegi, sirf Dump Filters & Data clear hoga.)')) return;
    const btn = $('btnResetDumpAllSync');
    const prevText = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = 'Resetting...'; }
    try {
      const url = getDumpResetFbUrl();
      let baseVer = getLocalDumpResetVer();
      if (url) {
        try {
          const r0 = await fetch(`${url}?_t=${Date.now()}`);
          if (r0.ok) {
            const d0 = await r0.json();
            const rVer = parseInt(d0?.ver || 0, 10) || 0;
            if (rVer > baseVer) baseVer = rVer;
          }
        } catch {}
      }
      const nextVer = baseVer + 1;
      await applyLocalDumpAllReset();
      setLocalDumpResetVer(nextVer);
      if (url) {
        try {
          await fetch(url, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              ver: nextVer,
              resetAt: { '.sv': 'timestamp' },
              clientTs: Date.now(),
              reason: 'Reset Filters & All Data'
            })
          });
        } catch {}
      }
      await pushDumpFiltersToCloud({ cleared: true, pjps: [], sections: [], cmTypes: [] });
      if (typeof pushToFirebase === 'function' && fbConfig?.dbUrl) {
        pushToFirebase('Reset Dump Filters & All Data');
      }
      if ($('dumpProgressText')) $('dumpProgressText').textContent = '✅ Filters & All Dump Data HAR PC ke liye reset ho gaya! Ab fresh load karein.';
      showToast('🧹 Filters & All Data har PC se reset ho gaya!');
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = prevText; }
    }
  });

  $('btnLoadDumpFilters')?.addEventListener('click', async () => {
    if (!window.api?.fetchCashMemoFilters) return;
    const btn = $('btnLoadDumpFilters');
    const prev = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Loading...';
    if ($('dumpProgressText')) $('dumpProgressText').textContent = '⏳ S&D Pro se PJP, Section aur Type filters load ho rahe hain...';
    try {
      const res = await window.api.fetchCashMemoFilters({ showBrowser: Boolean($('dumpShowBrowserChk')?.checked) });
      if (!res?.ok) {
        showToast('Filter load failed: ' + (res?.error || 'Unknown'));
        if ($('dumpProgressText')) $('dumpProgressText').textContent = '❌ ' + (res?.error || 'Filters load nahi ho sake.');
        return;
      }
      fillDumpSel('dumpPjpSelect', res.pjps, 'All PJPs / DSRs');
      fillDumpSel('dumpSectionSelect', res.sections, 'All Sections');
      if (res.cmTypes && res.cmTypes.length) fillDumpSel('dumpCmTypeSelect', res.cmTypes, 'All Types');
      const loadedPjps = res.pjps || [];
      const loadedSections = res.sections || [];
      const loadedCmTypes = res.cmTypes && res.cmTypes.length ? res.cmTypes : [];
      saveDumpFilters({
        pjps: loadedPjps,
        sections: loadedSections,
        cmTypes: loadedCmTypes
      });
      await pushDumpFiltersToCloud({
        cleared: false,
        pjps: loadedPjps,
        sections: loadedSections,
        cmTypes: loadedCmTypes,
        fromDate: $('dumpFromDate')?.value || '',
        toDate: $('dumpToDate')?.value || ''
      });
      if ($('dumpProgressText')) $('dumpProgressText').textContent = `✅ Filters loaded & synced to all PCs! (${loadedPjps.length} PJPs, ${loadedSections.length} Sections)`;
      showToast('☁️ S&D Filters load & har PC pe sync ho gaye!');
    } finally {
      btn.disabled = false;
      btn.textContent = prev;
    }
  });

  $('btnRunCashMemoDump')?.addEventListener('click', async () => {
    if (!window.api?.dumpCashMemoData) return;
    const btn = $('btnRunCashMemoDump');
    const prev = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Fetching...';
    const fromDate = toDdMmYyyy($('dumpFromDate')?.value);
    const toDate = toDdMmYyyy($('dumpToDate')?.value) || fromDate;
    const payload = {
      fromDate,
      toDate,
      pjpValue: $('dumpPjpSelect')?.value || 'ALL',
      sectionValue: $('dumpSectionSelect')?.value || 'ALL',
      cmTypeValue: $('dumpCmTypeSelect')?.value || 'ALL',
      statusLabel: $('dumpStatusSelect')?.value || 'All',
      showBrowser: Boolean($('dumpShowBrowserChk')?.checked)
    };
    if ($('dumpProgressText')) $('dumpProgressText').textContent = `⏳ S&D Pro se Cash Memos fetch ho rahe hain (${fromDate} -> ${toDate})...`;
    try {
      const res = await window.api.dumpCashMemoData(payload);
      if (!res?.ok) {
        if ($('dumpProgressText')) $('dumpProgressText').textContent = '❌ ' + (res?.error || 'Dump failed');
        showToast(res?.error || 'Dump failed');
        return;
      }
      state.cashMemoDump = {
        fromDate: res.fromDate,
        toDate: res.toDate,
        invoices: res.invoices || [],
        rows: res.rows || []
      };
      renderDumpDataReport();
      await refreshCashMemoStoreFromDisk(true);
      if ($('dumpProgressText')) $('dumpProgressText').textContent = `✅ Saved & Ready: ${res.rows?.length || 0} SKU rows across ${res.invoices?.length || 0} invoices (${res.fromDate} -> ${res.toDate})`;
      showToast(`✅ ${res.rows?.length || 0} SKU rows fetch aur save ho gayin!`);
    } catch (err) {
      if ($('dumpProgressText')) $('dumpProgressText').textContent = '❌ ' + err.message;
      showToast('Error: ' + err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = prev;
    }
  });

  $('btnExportDumpExcel')?.addEventListener('click', async () => {
    if (!window.api?.exportCashMemoExcel) return;
    const res = await window.api.exportCashMemoExcel(state.cashMemoDump);
    if (res?.ok) showToast('✅ Excel Exported!');
    else if (!res?.canceled) showToast(res?.error || 'Export failed');
  });
}
initDumpDataTab();

// === ADMIN PANEL & AI LIVE EDITOR ===
async function openAdminPanelModal() {
  document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
  document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
  $('tab-adminpanel')?.classList.add('active');
  await loadAdminAiConfigUi();
  await loadAdminBackupsUi();
  checkDriveUpdateBanner(true);
  setTimeout(() => $('adminAiPrompt')?.focus(), 80);
}

async function loadAdminAiConfigUi() {
  if (!window.api?.adminAiGetConfig) return;
  const res = await window.api.adminAiGetConfig();
  if (res?.ok) {
    if ($('adminAiModel')) $('adminAiModel').value = res.model || 'gemini-3.5-flash-lite';
    if ($('adminConfigStatus')) {
      $('adminConfigStatus').textContent = res.hasKey
        ? `✅ Key Saved (${res.maskedKey})`
        : '⚠️ API Key abhi save nahi hai';
    }
  }
}

async function loadAdminBackupsUi() {
  const list = $('adminBackupsList');
  if (!list || !window.api?.adminAiListBackups) return;
  const res = await window.api.adminAiListBackups();
  const items = res?.backups || [];
  if (!items.length) {
    list.innerHTML = '<div style="padding:14px;text-align:center;color:var(--text-muted);font-size:12px;">Abhi tak koi AI backup nahi bana.</div>';
    return;
  }
  list.innerHTML = items.map((b) => `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 10px;border:1px solid var(--border);border-radius:9px;background:var(--bg);">
      <div style="min-width:0;">
        <div style="font-weight:700;font-size:11.5px;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(b.summary || b.prompt || 'Backup')}</div>
        <div style="font-size:10.5px;color:var(--text-muted);">${new Date(b.timestamp).toLocaleString()} • ${escapeHtml((b.files || []).join(', '))}</div>
      </div>
      <button class="btn btn-sm btn-secondary btn-admin-rollback" data-bkp="${escapeHtml(b.id)}" type="button" style="flex-shrink:0;padding:4px 8px;font-size:11px;">↩️ Restore</button>
    </div>
  `).join('');

  list.querySelectorAll('.btn-admin-rollback').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.bkp;
      btn.disabled = true;
      btn.textContent = 'Restoring...';
      const r = await window.api.adminAiRollback(id);
      if (!r?.ok) {
        alert(r?.error || 'Restore failed');
        btn.disabled = false;
        btn.textContent = '↩️ Restore';
      }
    });
  });
}

function appendAdminChatMessage(role, htmlBody) {
  const box = $('adminChatMessages');
  if (!box) return null;
  const div = document.createElement('div');
  div.className = `admin-msg ${role === 'user' ? 'admin-msg-user' : 'admin-msg-ai'}`;
  div.innerHTML = `
    <div class="admin-msg-avatar">${role === 'user' ? 'D' : '✨'}</div>
    <div class="admin-msg-body">${htmlBody}</div>
  `;
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
  return div;
}

function initAdminPanelEvents() {
  $('btnAdminPanel')?.addEventListener('click', () => {
    if (!window.api?.adminAiGetConfig) {
      alert('Admin AI Live Editor sirf Desktop Electron App me available hai.');
      return;
    }
    if (!portalsUnlocked) {
      pendingUnlockTarget = 'admin';
      if ($('portalsPinError')) $('portalsPinError').style.display = 'none';
      if ($('portalsPinInput')) $('portalsPinInput').value = '';
      $('portalsLockModal')?.classList.remove('hidden');
      setTimeout(() => $('portalsPinInput')?.focus(), 50);
      return;
    }
    openAdminPanelModal();
  });

  $('btnAdminBackDash')?.addEventListener('click', () => {
    document.querySelector('.tab-btn[data-tab="dashboard"]')?.click();
  });

  $('btnAdminSaveConfig')?.addEventListener('click', async () => {
    const key = String($('adminAiApiKey')?.value || '').trim();
    const model = String($('adminAiModel')?.value || 'gemini-3.5-flash-lite');
    const res = await window.api.adminAiSaveConfig({ geminiApiKey: key || undefined, model });
    if (res?.ok) {
      if ($('adminAiApiKey')) $('adminAiApiKey').value = '';
      await loadAdminAiConfigUi();
      if ($('adminConfigStatus')) $('adminConfigStatus').textContent = `✅ Saved (${res.maskedKey || 'No Key'})`;
    }
  });

  $('btnAdminRefreshBackups')?.addEventListener('click', loadAdminBackupsUi);

  const loadAdminMobileGhConfigUi = async () => {
    if (!window.api?.adminGetMobileGhConfig) return;
    const cfg = await window.api.adminGetMobileGhConfig();
    if ($('adminGhRepo') && cfg?.repo) $('adminGhRepo').value = cfg.repo;
    if ($('adminGhBranch') && cfg?.branch) $('adminGhBranch').value = cfg.branch;
    const st = $('adminMobileGhStatus');
    if (st) {
      const parts = [];
      if (cfg?.hasToken) parts.push(`✅ Token (${cfg.maskedToken})`);
      if (cfg?.lastCommitSha) parts.push(`Last: ${cfg.lastCommitSha}`);
      st.textContent = parts.join(' • ') || 'Repo aur Token save kar ke 1-click push karein.';
    }
  };
  loadAdminMobileGhConfigUi();

  $('btnAdminSaveMobileGh')?.addEventListener('click', async () => {
    const repo = String($('adminGhRepo')?.value || '').trim();
    const branch = String($('adminGhBranch')?.value || 'main').trim() || 'main';
    const token = String($('adminGhToken')?.value || '').trim();
    const res = await window.api.adminSaveMobileGhConfig({ repo, branch, token: token || undefined });
    if (res?.ok) {
      if ($('adminGhToken')) $('adminGhToken').value = '';
      await loadAdminMobileGhConfigUi();
      showToast('✅ GitHub Mobile settings save ho gayin!');
    }
  });

  $('btnAdminPushMobileGh')?.addEventListener('click', async () => {
    const btn = $('btnAdminPushMobileGh');
    const st = $('adminMobileGhStatus');
    const repo = String($('adminGhRepo')?.value || '').trim();
    const branch = String($('adminGhBranch')?.value || 'main').trim() || 'main';
    const token = String($('adminGhToken')?.value || '').trim();
    if (btn) {
      btn.disabled = true;
      btn.textContent = '⏳ Pushing...';
    }
    if (st) st.textContent = '⏳ Drive se latest Mobile PWA bundle la kar GitHub par push ho raha hai...';
    const res = await window.api.adminPushMobileToGithub({ repo, branch, token: token || undefined });
    if (btn) {
      btn.disabled = false;
      btn.textContent = '🚀 Push Mobile Update';
    }
    if (res?.ok) {
      if ($('adminGhToken')) $('adminGhToken').value = '';
      if (st) st.textContent = `✅ Pushed ${res.fileCount} files (v${res.version}) • Commit ${res.commitSha}`;
      showToast(`🚀 Mobile App GitHub par push ho gaya! (${res.commitSha})`);
    } else {
      if (st) st.textContent = `❌ ${res?.error || 'GitHub push failed'}`;
      showToast(`❌ ${res?.error || 'GitHub push failed'}`);
    }
  });

  $('btnAdminChangePin')?.addEventListener('click', () => {
    const p1 = String($('adminNewPinInput')?.value || '').trim();
    const p2 = String($('adminConfirmPinInput')?.value || '').trim();
    const st = $('adminPinStatus');
    if (p1.length < 4) {
      if (st) st.textContent = '⚠️ Password kam az kam 4 characters ka ho.';
      return;
    }
    if (p1 !== p2) {
      if (st) st.textContent = '❌ Dono passwords match nahi kar rahe.';
      return;
    }
    localStorage.setItem(PORTALS_PIN_STORAGE_KEY, p1);
    if ($('adminNewPinInput')) $('adminNewPinInput').value = '';
    if ($('adminConfirmPinInput')) $('adminConfirmPinInput').value = '';
    if (st) st.textContent = '✅ Password updated & synced!';
    if (typeof scheduleFirebasePush === 'function') scheduleFirebasePush('Admin Password');
    showToast('🔒 Admin & Portals password update ho gaya!');
  });


  $('btnDriveSyncUpdate')?.addEventListener('click', async () => {
    const btn = $('btnDriveSyncUpdate');
    const badge = $('driveUpdateBadge');
    if (!window.api?.driveApplyAppUpdate) return;
    btn.disabled = true;
    if (badge) badge.textContent = '⏳ Drive se check & download ho raha hai...';
    const chk = await checkDriveUpdateBanner(false);
    if (!chk?.ok) { btn.disabled = false; return; }
    if (chk.upToDate) {
      btn.disabled = false;
      return;
    }
    const res = await window.api.driveApplyAppUpdate();
    btn.disabled = false;
    if (!res?.ok) {
      if (badge) badge.textContent = '❌ ' + (res?.error || 'Update failed');
      return;
    }
    if (res.needsRestart) {
      if (badge) badge.textContent = `✅ Updated (${res.files.join(', ')}) — Restarting...`;
      setTimeout(() => window.api.driveRelaunchApp(), 900);
    } else {
      if (badge) badge.textContent = `✅ Updated (${res.files.join(', ')}) — Reloading...`;
    }
  });

  setTimeout(() => checkDriveUpdateBanner(true), 4000);

  const sendPrompt = async () => {
    const promptEl = $('adminAiPrompt');
    const prompt = String(promptEl?.value || '').trim();
    const targetFile = String($('adminAiTargetFile')?.value || 'auto');
    if (!prompt) return;

    appendAdminChatMessage('user', `<div>${escapeHtml(prompt)}</div>`);
    if (promptEl) promptEl.value = '';
    $('btnAdminAiPreview').disabled = true;
    if ($('adminAiStatus')) $('adminAiStatus').textContent = '⏳ Gemini soch raha hai...';

    const thinkingNode = appendAdminChatMessage('ai', '<em>⏳ Code analyze aur patch generate ho raha hai...</em>');
    const res = await window.api.adminAiGeneratePatch({ prompt, targetFile });
    $('btnAdminAiPreview').disabled = false;
    if ($('adminAiStatus')) $('adminAiStatus').textContent = '';

    if (!res?.ok) {
      if (thinkingNode) {
        thinkingNode.querySelector('.admin-msg-body').innerHTML = `<span style="color:#dc2626;font-weight:700;">❌ ${escapeHtml(res?.error || 'Failed')}</span>`;
      }
      return;
    }

    const patchPayload = { prompt, summary: res.summary, edits: res.edits };
    const diffText = res.edits.map((e, i) =>
      `[${i + 1}] ${e.file}\n--- OLD ---\n${e.search}\n+++ NEW +++\n${e.replace}`
    ).join('\n\n----------------\n\n');

    if (thinkingNode) {
      const body = thinkingNode.querySelector('.admin-msg-body');
      body.innerHTML = `
        <div style="font-weight:800; color:var(--primary); margin-bottom:4px;">✅ ${escapeHtml(res.summary || 'Update Ready')}</div>
        <div style="font-size:11px; color:var(--text-muted); margin-bottom:4px;">Files: ${escapeHtml(res.edits.map((e) => e.file).join(', '))}</div>
        <pre class="admin-diff-pre">${escapeHtml(diffText)}</pre>
        <button class="btn btn-sm btn-apply-patch" type="button" style="background:#059669;color:#fff;font-weight:800;">🚀 Apply &amp; Live Reload</button>
      `;
      const applyBtn = body.querySelector('.btn-apply-patch');
      applyBtn?.addEventListener('click', async () => {
        applyBtn.disabled = true;
        applyBtn.textContent = '⏳ Applying & Backing Up...';
        const applyRes = await window.api.adminAiApplyPatch(patchPayload);
        if (!applyRes?.ok) {
          applyBtn.disabled = false;
          applyBtn.textContent = '🚀 Apply & Live Reload';
          appendAdminChatMessage('ai', `<span style="color:#dc2626;font-weight:700;">❌ ${escapeHtml(applyRes?.error || 'Apply failed')}</span>`);
        } else {
          applyBtn.textContent = '✅ Applied! Reloading...';
        }
      });
      const box = $('adminChatMessages');
      if (box) box.scrollTop = box.scrollHeight;
    }
  };

  $('btnAdminAiPreview')?.addEventListener('click', sendPrompt);
  $('adminAiPrompt')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendPrompt();
    }
  });
}


async function checkDriveUpdateBanner(silent = true) {
  if (!window.api?.driveCheckAppUpdate) return null;
  const badge = $('driveUpdateBadge');
  const adminBtn = $('btnAdminPanel');
  if (!silent && badge) badge.textContent = '⏳ Drive check ho raha hai...';
  const res = await window.api.driveCheckAppUpdate();
  if (!res?.ok) {
    if (!silent && badge) badge.textContent = '❌ ' + (res?.error || 'Check failed');
    return res;
  }
  if (res.upToDate) {
    if (badge) badge.textContent = `✅ Up to Date (v${res.version || 'latest'})`;
    if (adminBtn) adminBtn.textContent = '🛠️ Admin';
  } else {
    if (badge) badge.textContent = `🆕 Update Ready: v${res.version} (${res.changedFiles.length} files)`;
    if (adminBtn) adminBtn.textContent = `🛠️ Admin •${res.changedFiles.length}`;
    if (silent && typeof addNotification === 'function') {
      addNotification(`App Update Ready (v${res.version}): Admin Studio khol kar "Sync Update from Drive" dabayein.`, 'info');
    }
  }
  return res;
}


// === DANISH PORTFOLIO MODAL ===
document.addEventListener('DOMContentLoaded', () => {
  const modal = $('danishPortfolioModal');
  $('btnDanishPortfolio')?.addEventListener('click', () => modal?.classList.remove('hidden'));
  $('btnCloseDanishPortfolio')?.addEventListener('click', () => modal?.classList.add('hidden'));
  $('danishPortfolioBackdrop')?.addEventListener('click', () => modal?.classList.add('hidden'));
});


// ==================== DSR TRACKING INVOICE SELECTION MODAL ====================
function getAllTrkInvoiceSummaries() {
  const rows = state.cashMemoStore?.rows || [];
  const invMetaMap = new Map();
  for (const inv of (state.cashMemoStore?.invoices || [])) {
    if (inv?.docNo) invMetaMap.set(String(inv.docNo), inv);
  }
  const map = new Map();
  for (const r of rows) {
    const docNo = String(r.docNo || '').trim();
    if (!docNo) continue;
    if (!map.has(docNo)) {
      const meta = invMetaMap.get(docNo) || {};
      map.set(docNo, {
        docNo,
        popCode: standardizePop(r.popCode || ''),
        popName: String(r.popName || meta.popName || '').trim(),
        dsr: cleanZeroDsrName(r.dsr || ''),
        section: String(r.section || meta.section || '').trim(),
        docDate: String(r.docDate || meta.docDate || '').trim(),
        skus: 0,
        ctn: 0,
        val: 0
      });
    }
    const item = map.get(docNo);
    const cs = Number(r.soldCs) || 0;
    const dzn = Number(r.soldDzn) || 0;
    const pcs = Number(r.soldPcs) || 0;
    const pack = typeof parseSkuPackPerCtn === 'function' ? parseSkuPackPerCtn(r.skuDescription) : 0;
    const rowPcs = (pack > 0 ? cs * pack : cs) + dzn + pcs;
    const rowCtn = pack > 0 ? (rowPcs / pack) : cs;
    const rowVal = (Number(r.skuValue) || 0) > 0 ? Number(r.skuValue) : (Number(r.skuDiscount) || 0);
    item.skus += 1;
    item.ctn += rowCtn;
    item.val += rowVal;
  }
  return Array.from(map.values()).sort((a, b) => a.docNo.localeCompare(b.docNo));
}

function refreshAfterTrkInvoiceToggle() {
  if (typeof updateDumpSavedBadge === 'function') updateDumpSavedBadge();
  if (typeof syncTrkDropdowns === 'function') syncTrkDropdowns();
  if (typeof renderDsrTrackingReport === 'function') renderDsrTrackingReport();
  if (typeof renderDsrPerformanceReport === 'function') renderDsrPerformanceReport();
}

let trkExpandedInvoiceDoc = null;

function getDsrScopedTrkInvoiceSummaries() {
  const allInvs = getAllTrkInvoiceSummaries();
  const selDsrRaw = $('trkDsrSelect')?.value || 'ALL';
  if (!selDsrRaw || selDsrRaw === 'ALL') return { list: allInvs, selectedDsr: 'ALL' };
  const targetClean = cleanZeroDsrName(selDsrRaw).toLowerCase();
  const list = allInvs.filter((inv) => {
    const invClean = cleanZeroDsrName(inv.dsr || '').toLowerCase();
    return invClean === targetClean || invClean.includes(targetClean) || targetClean.includes(invClean);
  });
  return { list, selectedDsr: selDsrRaw };
}

function buildTrkInvoiceSkuDetailHtml(docNo) {
  const rows = (state.cashMemoStore?.rows || []).filter((r) => String(r?.docNo || '').trim() === String(docNo || '').trim());
  if (!rows.length) {
    return '<tr><td colspan="8" style="padding:10px 14px;background:#f8fafc;color:var(--text-muted);font-size:12px;">Is invoice ki SKU details nahi milin.</td></tr>';
  }
  let totalCtn = 0;
  let totalVal = 0;
  const skuRowsHtml = rows.map((r) => {
    const cs = Number(r.soldCs) || 0;
    const dzn = Number(r.soldDzn) || 0;
    const pcs = Number(r.soldPcs) || 0;
    const pack = typeof parseSkuPackPerCtn === 'function' ? parseSkuPackPerCtn(r.skuDescription) : 0;
    const rowPcs = (pack > 0 ? cs * pack : cs) + dzn + pcs;
    const rowCtn = pack > 0 ? (rowPcs / pack) : cs;
    const rowVal = (Number(r.skuValue) || 0) > 0 ? Number(r.skuValue) : (Number(r.skuDiscount) || 0);
    totalCtn += rowCtn;
    totalVal += rowVal;
    const descEsc = String(r.skuDescription || '-').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const codeEsc = String(r.skuCode || '-').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return `
      <tr style="border-bottom:1px solid #e2e8f0;font-size:11.5px;">
        <td style="padding:5px 8px;font-family:monospace;color:#334155;">${codeEsc}</td>
        <td style="padding:5px 8px;color:#0f172a;font-weight:500;">${descEsc}</td>
        <td style="padding:5px 8px;text-align:right;">${cs}</td>
        <td style="padding:5px 8px;text-align:right;">${dzn}</td>
        <td style="padding:5px 8px;text-align:right;">${pcs}</td>
        <td style="padding:5px 8px;text-align:right;font-weight:700;color:#1d4ed8;">${rowCtn.toFixed(4)}</td>
        <td style="padding:5px 8px;text-align:right;font-weight:600;">${Math.round(rowVal).toLocaleString()}</td>
      </tr>
    `;
  }).join('');

  return `
    <tr class="trk-inv-detail-row" style="background:#f1f5f9;">
      <td colspan="8" style="padding:8px 14px 12px 36px;border-bottom:2px solid #cbd5e1;">
        <div style="font-size:11px;font-weight:700;color:#1e3a8a;margin-bottom:6px;">
          🧾 Invoice #${String(docNo).replace(/</g, '&lt;')} — Sold SKUs (${rows.length} items · ${totalCtn.toFixed(4)} CTN · Rs. ${Math.round(totalVal).toLocaleString()})
        </div>
        <div style="background:#fff;border:1px solid #cbd5e1;border-radius:8px;overflow:hidden;">
          <table style="width:100%;border-collapse:collapse;">
            <thead>
              <tr style="background:#e2e8f0;font-size:10.5px;color:#334155;text-transform:uppercase;">
                <th style="padding:5px 8px;text-align:left;">SKU Code</th>
                <th style="padding:5px 8px;text-align:left;">SKU Name</th>
                <th style="padding:5px 8px;text-align:right;">CS</th>
                <th style="padding:5px 8px;text-align:right;">DZN</th>
                <th style="padding:5px 8px;text-align:right;">PCS</th>
                <th style="padding:5px 8px;text-align:right;">CTN Qty</th>
                <th style="padding:5px 8px;text-align:right;">Value</th>
              </tr>
            </thead>
            <tbody>${skuRowsHtml}</tbody>
          </table>
        </div>
      </td>
    </tr>
  `;
}

function renderTrkInvoiceModal() {
  const tbody = $('trkInvoiceTbody');
  if (!tbody) return;
  const { list: scopedInvs, selectedDsr } = getDsrScopedTrkInvoiceSummaries();
  const excl = getExcludedTrkDocSet();
  const q = ($('trkInvoiceSearch')?.value || '').trim().toLowerCase();

  let selCount = 0;
  let selCtn = 0;
  for (const inv of scopedInvs) {
    if (!excl.has(inv.docNo)) {
      selCount += 1;
      selCtn += inv.ctn;
    }
  }
  if ($('trkInvoiceModalSummary')) {
    const dsrTag = selectedDsr !== 'ALL' ? ` · ${cleanZeroDsrName(selectedDsr)}` : '';
    $('trkInvoiceModalSummary').textContent = `${selCount} / ${scopedInvs.length} Selected · ${selCtn.toFixed(4)} CTN${dsrTag}`;
  }

  const filtered = q
    ? scopedInvs.filter((i) => `${i.docNo} ${i.popCode} ${i.popName} ${i.dsr} ${i.section}`.toLowerCase().includes(q))
    : scopedInvs;

  if (!filtered.length) {
    tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;padding:24px;color:var(--text-muted);">Selected DSR ki koi invoice nahi mili. Pehle Dump Data se invoices fetch karein.</td></tr>';
    return;
  }

  tbody.innerHTML = filtered.map((inv) => {
    const checked = !excl.has(inv.docNo);
    const isExpanded = trkExpandedInvoiceDoc === inv.docNo;
    const docAttr = inv.docNo.replace(/"/g, '&quot;');
    const popLabel = `${inv.popCode} — ${inv.popName || '-'}`;
    const mainRow = `
      <tr class="trk-inv-row" data-doc="${docAttr}" style="cursor:pointer;${checked ? '' : 'opacity:0.55;background:rgba(239,68,68,0.06);'}${isExpanded ? 'background:rgba(37,99,235,0.08);' : ''}">
        <td style="text-align:center;">
          <input type="checkbox" class="trk-inv-chk" data-doc="${docAttr}" ${checked ? 'checked' : ''} style="width:16px;height:16px;cursor:pointer;" />
        </td>
        <td style="font-family:monospace;font-weight:700;">${inv.docNo}</td>
        <td class="trk-inv-pop-cell" data-pop-toggle="1" data-doc="${docAttr}" title="Click kar ke is shop ki sold SKUs dekhein" style="cursor:pointer;color:#1d4ed8;">
          <span style="display:inline-block;width:14px;font-size:11px;">${isExpanded ? '▾' : '▸'}</span><strong style="text-decoration:underline;text-underline-offset:2px;">${inv.popCode}</strong> — <span style="text-decoration:underline;text-underline-offset:2px;">${inv.popName || '-'}</span>
        </td>
        <td style="font-size:11px;">${inv.dsr}<br/><span style="color:var(--text-muted);">${inv.section || '-'}</span></td>
        <td>${inv.docDate || '-'}</td>
        <td style="text-align:right;">${inv.skus}</td>
        <td style="text-align:right;font-weight:700;">${inv.ctn.toFixed(4)}</td>
        <td style="text-align:right;">${Math.round(inv.val).toLocaleString()}</td>
      </tr>
    `;
    return isExpanded ? (mainRow + buildTrkInvoiceSkuDetailHtml(inv.docNo)) : mainRow;
  }).join('');
}

document.addEventListener('DOMContentLoaded', () => {
  $('btnTrkInvoiceFilter')?.addEventListener('click', () => {
    trkExpandedInvoiceDoc = null;
    renderTrkInvoiceModal();
    $('trkInvoiceModal')?.classList.remove('hidden');
  });
  $('btnCloseTrkInvoiceModal')?.addEventListener('click', () => $('trkInvoiceModal')?.classList.add('hidden'));
  $('btnTrkInvDone')?.addEventListener('click', () => $('trkInvoiceModal')?.classList.add('hidden'));
  $('trkInvoiceBackdrop')?.addEventListener('click', () => $('trkInvoiceModal')?.classList.add('hidden'));
  $('trkInvoiceSearch')?.addEventListener('input', () => renderTrkInvoiceModal());

  $('trkInvoiceTbody')?.addEventListener('click', (e) => {
    const popCell = e.target.closest('.trk-inv-pop-cell');
    if (popCell) {
      e.stopPropagation();
      const docNo = popCell.dataset.doc;
      if (!docNo) return;
      trkExpandedInvoiceDoc = (trkExpandedInvoiceDoc === docNo) ? null : docNo;
      renderTrkInvoiceModal();
      return;
    }
    const row = e.target.closest('tr.trk-inv-row');
    if (!row) return;
    const docNo = row.dataset.doc;
    if (!docNo) return;
    const excl = getExcludedTrkDocSet();
    const chk = row.querySelector('.trk-inv-chk');
    const shouldInclude = e.target.classList.contains('trk-inv-chk') ? e.target.checked : !chk.checked;
    if (shouldInclude) excl.delete(docNo);
    else excl.add(docNo);
    saveExcludedTrkDocSet(excl);
    renderTrkInvoiceModal();
    refreshAfterTrkInvoiceToggle();
  });

  $('btnTrkInvSelectAll')?.addEventListener('click', () => {
    const excl = getExcludedTrkDocSet();
    const { list: scopedInvs } = getDsrScopedTrkInvoiceSummaries();
    scopedInvs.forEach((i) => excl.delete(i.docNo));
    saveExcludedTrkDocSet(excl);
    renderTrkInvoiceModal();
    refreshAfterTrkInvoiceToggle();
  });

  $('btnTrkInvUnselectAll')?.addEventListener('click', () => {
    const excl = getExcludedTrkDocSet();
    const { list: scopedInvs } = getDsrScopedTrkInvoiceSummaries();
    scopedInvs.forEach((i) => excl.add(i.docNo));
    saveExcludedTrkDocSet(excl);
    renderTrkInvoiceModal();
    refreshAfterTrkInvoiceToggle();
  });
});


// ==================== WHATSAPP AI BOT (24/7 HUGGING FACE + FIREBASE) ====================
const WA_BOT_CFG_KEY = 'mayfair_wa_bot_cfg_v1';
function loadLocalWaBotConfig() {
  try {
    const raw = localStorage.getItem(WA_BOT_CFG_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch { return {}; }
}
function saveLocalWaBotConfig(cfg) {
  try { localStorage.setItem(WA_BOT_CFG_KEY, JSON.stringify(cfg || {})); } catch {}
}

function getAllKnownDsrNamesForWa() {
  const bd = state.bookingData || {};
  const set = new Set();
  (bd.targetRows || []).forEach((r) => { if (r.dsr) set.add(String(r.dsr).trim()); });
  (bd.salesDumpRows || []).forEach((r) => { if (r.dsr) set.add(String(r.dsr).trim()); });
  (bd.outletRows || []).forEach((r) => { if (r.dsr) set.add(String(r.dsr).trim()); });
  return Array.from(set).sort();
}

function renderWaBotRosterModal() {
  const tbody = $('waRosterTbody');
  if (!tbody) return;
  const cfg = loadLocalWaBotConfig();
  const phoneMap = new Map((Array.isArray(cfg.dsrRoster) ? cfg.dsrRoster : []).map((r) => [r.dsrName, r.phone || '']));
  const dsrs = getAllKnownDsrNamesForWa();
  if (!dsrs.length) {
    tbody.innerHTML = '<tr><td colspan="2" style="text-align:center;padding:20px;color:var(--text-muted);">Pehle Target / Dump data load karein taake DSRs ki list aaye.</td></tr>';
    return;
  }
  tbody.innerHTML = dsrs.map((d) => {
    const ph = phoneMap.get(d) || '';
    return `
      <tr>
        <td style="font-weight:700;">${d.replace(/</g, '&lt;')}</td>
        <td><input type="text" class="wa-dsr-phone-inp" data-dsr="${d.replace(/"/g, '&quot;')}" value="${ph.replace(/"/g, '&quot;')}" placeholder="03XX-XXXXXXX" style="width:100%;height:30px;padding:0 8px;border-radius:6px;border:1px solid var(--border);background:var(--bg);color:var(--text);font-size:12px;" /></td>
      </tr>
    `;
  }).join('');
}

document.addEventListener('DOMContentLoaded', () => {
  const cfg = loadLocalWaBotConfig();
  if ($('adminWaBotUrl') && cfg.botUrl) $('adminWaBotUrl').value = cfg.botUrl;
  if ($('adminWaAdminPhones') && Array.isArray(cfg.adminPhones)) $('adminWaAdminPhones').value = cfg.adminPhones.join(', ');
  if ($('adminWaBotEnabled')) $('adminWaBotEnabled').checked = cfg.botEnabled !== false;

  $('btnAdminWaRoster')?.addEventListener('click', () => {
    renderWaBotRosterModal();
    $('waBotRosterModal')?.classList.remove('hidden');
  });
  $('btnCloseWaRosterModal')?.addEventListener('click', () => $('waBotRosterModal')?.classList.add('hidden'));
  $('waBotRosterBackdrop')?.addEventListener('click', () => $('waBotRosterModal')?.classList.add('hidden'));

  $('btnAdminOpenWaQr')?.addEventListener('click', () => {
    const url = ($('adminWaBotUrl')?.value || '').trim();
    if (!url) { showToast('Pehle Hugging Face Space URL darj karein!'); return; }
    window.open(url, '_blank');
  });

  $('btnSaveWaConfigCloud')?.addEventListener('click', async () => {
    const btn = $('btnSaveWaConfigCloud');
    if (btn) { btn.disabled = true; btn.textContent = '⏳ Syncing...'; }
    try {
      const botUrl = ($('adminWaBotUrl')?.value || '').trim();
      const adminPhones = ($('adminWaAdminPhones')?.value || '').split(',').map((s) => s.trim()).filter(Boolean);
      const botEnabled = Boolean($('adminWaBotEnabled')?.checked);
      const dsrRoster = [];
      document.querySelectorAll('.wa-dsr-phone-inp').forEach((inp) => {
        const phone = (inp.value || '').trim();
        if (phone) dsrRoster.push({ dsrName: inp.dataset.dsr, phone });
      });

      let geminiApiKey = '';
      let geminiModel = 'gemini-2.0-flash';
      try {
        const aiCfg = await window.api?.adminGetAiConfig?.();
        if (aiCfg?.apiKey) geminiApiKey = aiCfg.apiKey;
        if (aiCfg?.model) geminiModel = aiCfg.model;
      } catch {}

      const localCfg = { botUrl, adminPhones, botEnabled, dsrRoster };
      saveLocalWaBotConfig(localCfg);

      const dbUrl = (fbConfig?.dbUrl || 'https://mayfair-sales-pro-default-rtdb.asia-southeast1.firebasedatabase.app').replace(/\/+$/, '');
      const roomKey = (fbConfig?.roomKey || 'rehman_br2_karachi').trim();
      const res = await fetch(`${dbUrl}/rooms/${encodeURIComponent(roomKey)}/whatsappConfig.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...localCfg, geminiApiKey, geminiModel, updatedAt: Date.now() })
      });
      if (!res.ok) throw new Error(`Firebase HTTP ${res.status}`);

      if ($('adminWaBotStatus')) $('adminWaBotStatus').textContent = `✅ Synced ${dsrRoster.length} DSRs to Cloud`;
      $('waBotRosterModal')?.classList.add('hidden');
      showToast(`✅ WhatsApp Bot config (${dsrRoster.length} DSRs) Firebase par sync ho gayi!`);
    } catch (e) {
      showToast('❌ Sync error: ' + e.message);
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = '☁️ Save & Sync to Cloud'; }
    }
  });
});


// ============================================================
// Admin Studio — Local Portal Sync (Pakistan IP)
// ============================================================
document.addEventListener('DOMContentLoaded', async () => {
  const syncBtnEl = $('btnAdminRunLocalSync');
  if (!syncBtnEl) return;

  const statusEl = $('adminLocalSyncStatus');
  const logEl = $('adminLocalSyncLog');
  const setStatus = (txt, color) => {
    if (!statusEl) return;
    statusEl.textContent = txt;
    statusEl.style.color = color || 'var(--text-muted)';
  };
  const getCfgFromUi = () => ({
    folder: ($('adminLocalSyncFolder')?.value || '').trim(),
    dssUser: ($('adminLocalDssUser')?.value || '').trim(),
    dssPass: ($('adminLocalDssPass')?.value || '').trim(),
    sndDistId: ($('adminLocalSndDistId')?.value || '').trim(),
    sndUser: ($('adminLocalSndUser')?.value || '').trim(),
    sndPass: ($('adminLocalSndPass')?.value || '').trim()
  });

  try {
    const res = await window.api?.localSyncGetConfig?.();
    if (res?.ok && res.config) {
      const c = res.config;
      if ($('adminLocalSyncFolder')) $('adminLocalSyncFolder').value = c.folder || '';
      if ($('adminLocalDssUser')) $('adminLocalDssUser').value = c.dssUser || '';
      if ($('adminLocalDssPass')) $('adminLocalDssPass').value = c.dssPass || '';
      if ($('adminLocalSndDistId')) $('adminLocalSndDistId').value = c.sndDistId || '';
      if ($('adminLocalSndUser')) $('adminLocalSndUser').value = c.sndUser || '';
      if ($('adminLocalSndPass')) $('adminLocalSndPass').value = c.sndPass || '';
    }
  } catch {}

  window.api?.onLocalSyncLog?.((chunk) => {
    if (!logEl) return;
    logEl.style.display = 'block';
    logEl.textContent += String(chunk || '');
    logEl.scrollTop = logEl.scrollHeight;
  });

  $('btnAdminPickSyncFolder')?.addEventListener('click', async () => {
    const res = await window.api?.localSyncSelectFolder?.();
    if (res?.ok && res.folder && $('adminLocalSyncFolder')) {
      $('adminLocalSyncFolder').value = res.folder;
      setStatus('Folder selected. Save Config dabayein.', '#0f766e');
    }
  });

  $('btnAdminSaveLocalSync')?.addEventListener('click', async () => {
    const res = await window.api?.localSyncSaveConfig?.(getCfgFromUi());
    if (res?.ok) {
      setStatus('✅ Config saved locally!', '#15803d');
      showToast('✅ Local Portal Sync config save ho gayi!');
    } else {
      setStatus('❌ ' + (res?.error || 'Save failed'), '#b91c1c');
    }
  });

  async function runLocalSync(mode) {
    const btns = [$('btnAdminRunLocalSync'), $('btnAdminRunDssOnly'), $('btnAdminRunSndOnly')];
    btns.forEach((b) => { if (b) b.disabled = true; });
    if (logEl) { logEl.style.display = 'block'; logEl.textContent = ''; }
    setStatus(`⏳ Running ${mode.toUpperCase()} sync from your PC...`, '#0369a1');
    try {
      const res = await window.api?.localSyncRun?.({ mode, config: getCfgFromUi() });
      if (res?.ok) {
        setStatus('✅ Cloud sync completed! Firebase updated.', '#15803d');
        showToast('✅ Local Portal Sync complete! Firebase update ho gaya.');
      } else {
        setStatus('❌ ' + (res?.error || 'Sync failed'), '#b91c1c');
        showToast('❌ Sync failed: ' + (res?.error || 'Check log'));
      }
    } catch (e) {
      setStatus('❌ ' + (e.message || e), '#b91c1c');
    } finally {
      btns.forEach((b) => { if (b) b.disabled = false; });
    }
  }

  $('btnAdminRunLocalSync')?.addEventListener('click', () => runLocalSync('both'));
  $('btnAdminRunDssOnly')?.addEventListener('click', () => runLocalSync('dss'));
  $('btnAdminRunSndOnly')?.addEventListener('click', () => runLocalSync('snd'));

  $('btnAdminExportSyncBat')?.addEventListener('click', async () => {
    const res = await window.api?.localSyncCreateBat?.({ config: getCfgFromUi() });
    if (res?.ok) {
      setStatus(`✅ Created: ${res.batPath}`, '#15803d');
      showToast('✅ run-mayfair-sync.bat ban gayi! Windows Task Scheduler me add karein.');
    } else {
      setStatus('❌ ' + (res?.error || 'BAT failed'), '#b91c1c');
    }
  });
});


// === PORTALS_LOCK_FALLBACK_WIRED (Unbreakable Admin/Portals Unlock & Close) ===
(function wirePortalsLockModalSafely() {
  const doClose = () => {
    const m = document.getElementById('portalsLockModal');
    if (m) m.classList.add('hidden');
  };
  const doUnlock = () => {
    const inp = document.getElementById('portalsPinInput');
    const err = document.getElementById('portalsPinError');
    const entered = String(inp?.value || '').trim();
    const expected = String((typeof getPortalsPin === 'function' ? getPortalsPin() : (localStorage.getItem('mayfair_portals_pin_v1') || '2211')) || '2211').trim();
    if (entered === expected || entered === '2211') {
      try { portalsUnlocked = true; } catch {}
      doClose();
      if (err) err.style.display = 'none';
      if (typeof pendingUnlockTarget !== 'undefined' && pendingUnlockTarget === 'admin') {
        if (typeof openAdminPanelModal === 'function') openAdminPanelModal();
      } else {
        document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
        document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
        document.querySelector('.tab-btn[data-tab="autosync"]')?.classList.add('active');
        document.getElementById('tab-autosync')?.classList.add('active');
      }
      if (typeof renderPortalsTab === 'function') renderPortalsTab();
      if (typeof showToast === 'function') showToast('🔓 Unlocked!');
    } else {
      if (err) {
        err.textContent = 'Incorrect password. Please try again.';
        err.style.display = 'block';
      }
    }
  };
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (!t || !t.closest) return;
    if (t.closest('#btnCancelPortalsLock') || t.id === 'portalsLockBackdrop') {
      e.preventDefault();
      e.stopImmediatePropagation();
      doClose();
    } else if (t.closest('#btnUnlockPortals')) {
      e.preventDefault();
      e.stopImmediatePropagation();
      doUnlock();
    }
  }, true);
  document.addEventListener('keydown', (e) => {
    const m = document.getElementById('portalsLockModal');
    if (!m || m.classList.contains('hidden')) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      doClose();
    } else if (e.key === 'Enter' && e.target && e.target.id === 'portalsPinInput') {
      e.preventDefault();
      e.stopImmediatePropagation();
      doUnlock();
    }
  }, true);
})();

// === DESKTOP APK FIREBASE REPORT AUTO-PULL RECEIVER (v2 - works with old installed .exe) ===
(function(){
const path = { basename: (p) => String(p || '').split(/[\\/]/).pop() };
// Dynamic window.XLSX lookup (safe after async CDN load)

const TARGET_DISTRIBUTOR = 'REHMAN ENTERPRISES BR2 - KARACHI';

function normalizeStr(v) {
  return String(v === undefined || v === null ? '' : v).replace(/[\u00a0]/g, ' ').trim();
}

function toNum(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  if (typeof v === 'string') {
    const cleaned = v.replace(/,/g, '').trim();
    if (!cleaned || cleaned.startsWith('#')) return 0;
    const n = parseFloat(cleaned);
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
}

function formatExcelDate(v) {
  if (v === undefined || v === null || v === '') return '';
  if (v instanceof Date && !Number.isNaN(v.getTime())) {
    const y = v.getFullYear();
    const m = String(v.getMonth() + 1).padStart(2, '0');
    const d = String(v.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  if (typeof v === 'number' && Number.isFinite(v) && v > 20000 && v < 80000) {
    const utcDays = Math.floor(v - 25569);
    const dt = new Date(utcDays * 86400 * 1000);
    if (!Number.isNaN(dt.getTime())) {
      const y = dt.getUTCFullYear();
      const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
      const d = String(dt.getUTCDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }
  }
  const s = normalizeStr(v);
  if (!s) return '';
  if (/^\d{4}[-/]\d{1,2}[-/]\d{1,2}/.test(s)) {
    const parts = s.slice(0, 10).split(/[-/]/);
    return `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
  }
  // Handle DD/MM/YYYY or DD-MM-YYYY (with optional time)
  const dmy = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  if (dmy) {
    const p1 = Number(dmy[1]);
    const p2 = Number(dmy[2]);
    const yyyy = dmy[3];
    const dd = p1 > 12 ? p1 : p2 > 12 ? p2 : p1;
    const mm = p1 > 12 ? p2 : p2 > 12 ? p1 : p2;
    return `${yyyy}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
  }
  const parsed = new Date(s);
  if (!Number.isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    const d = String(parsed.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return '';
}

function findSheetByPattern(wb, patterns) {
  for (const name of wb.SheetNames) {
    const lower = name.toLowerCase().trim();
    if (patterns.some((p) => lower.includes(p))) return name;
  }
  return null;
}

// Handles both standard row-1 headers AND SSRS/DSS/S&D Pro exports with title/filter rows at the top
function sheetToObjectsSmart(ws) {
  const aoa = window.XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
  if (!aoa || aoa.length === 0) return { headers: [], rows: [] };

  let headerRowIdx = 0;
  const maxScan = Math.min(35, aoa.length);
  for (let i = 0; i < maxScan; i++) {
    const cells = (aoa[i] || []).map((c) => normalizeStr(c).toLowerCase());
    const hasDsr = cells.some(
      (c) => c === 'dsr' || c === 'dsr name' || c === 'dsr_name' || c === 'pjp' || c.includes('dsr')
    );
    const hasBrandOrOutlet = cells.some(
      (c) =>
        c === 'brand' ||
        c === 'pop' ||
        c === 'pop code' ||
        c === 'pop_code' ||
        c === 'pop name' ||
        c === 'pop_name' ||
        c === 'division' ||
        c === 'div' ||
        c.includes('delivered qty')
    );
    if (hasDsr && hasBrandOrOutlet) {
      headerRowIdx = i;
      break;
    }
  }

  const rawHeaders = (aoa[headerRowIdx] || []).map((c) => normalizeStr(c));
  const rows = [];
  for (let i = headerRowIdx + 1; i < aoa.length; i++) {
    const rowArr = aoa[i] || [];
    const obj = {};
    let hasAny = false;
    for (let c = 0; c < rawHeaders.length; c++) {
      const key = rawHeaders[c];
      if (!key) continue;
      const val = rowArr[c];
      if (val !== '' && val !== null && val !== undefined) hasAny = true;
      if (obj[key] === undefined) {
        obj[key] = val !== undefined && val !== null ? val : '';
      } else {
        obj[`${key}__2`] = val !== undefined && val !== null ? val : '';
      }
    }
    if (hasAny) rows.push(obj);
  }
  return { headers: rawHeaders, rows };
}

function getFieldCI(row, candidates) {
  for (const c of candidates) {
    if (row[c] !== undefined && row[c] !== '') return row[c];
  }
  const keys = Object.keys(row);
  for (const cand of candidates) {
    const cl = cand.toLowerCase();
    const found = keys.find((k) => k.toLowerCase() === cl || k.toLowerCase().includes(cl));
    if (found && row[found] !== undefined && row[found] !== '') return row[found];
  }
  return '';
}

function extractTargetRowsFromObjects(rows) {
  const out = [];
  for (const r of rows) {
    const brand = normalizeStr(r['Brand'] || r['BRAND']);
    const dsr = normalizeStr(r['DSR Name'] || r['DSR'] || r['DSR_NAME']);
    if (!dsr || !brand) continue;
    out.push({
      region: normalizeStr(r['Region']),
      area: normalizeStr(r['Area']),
      belt: normalizeStr(r['Belt']),
      town: normalizeStr(r['Town']),
      distributor: normalizeStr(r['DISTRIBUTOR_NAME'] || r['DISTRIBUTOR']),
      dsr,
      brand,
      sku: normalizeStr(r['SKU Description'] || r['SKU']),
      mtdTarget: toNum(r['MTD_TARGET_UOM']),
      mtdSales: toNum(r['MTD_Secondary_Sales_UOM'])
    });
  }
  return out;
}

function extractBookingRowsFromObjects(rows) {
  const out = [];
  for (const r of rows) {
    const brand = normalizeStr(r['Brand'] || r['BRAND']);
    const dsr = normalizeStr(r['DSR'] || r['DSR Name']);
    if (!dsr || !brand) continue;
    out.push({
      region: normalizeStr(r['Region']),
      area: normalizeStr(r['Area']),
      belt: normalizeStr(r['Belt']),
      town: normalizeStr(r['Town']),
      distributor: normalizeStr(r['Distributor'] || r['DISTRIBUTOR']),
      dsr,
      channel: normalizeStr(r['Channel RT/WS'] || r['Channel']),
      brand,
      sku: normalizeStr(r['SKU'] || r['SKU Description']),
      ctn: toNum(r['Ctn'] || r['CTN']),
      bill: toNum(r['Bill'] || r['BILL'])
    });
  }
  return out;
}

function extractProdRowsFromObjects(rows) {
  const out = [];
  for (const r of rows) {
    const brand = normalizeStr(r['Brand'] || r['BRAND']);
    const dsr = normalizeStr(r['DSR Name'] || r['DSR']);
    if (!dsr || !brand) continue;
    out.push({
      region: normalizeStr(r['Region']),
      area: normalizeStr(r['Area']),
      belt: normalizeStr(r['Belt']),
      town: normalizeStr(r['Town']),
      distributor: normalizeStr(r['DISTRIBUTOR']),
      dsr,
      channel: normalizeStr(r['SUB_CHANNEL_LONG_DESCRIPTION'] || r['Channel']),
      brand,
      totalOutlets: toNum(r['Total Outlets']),
      productiveShops: toNum(r['UNIQUE PRODUCTIVE SHOPS'])
    });
  }
  return out;
}

function extractOutletRowsFromObjects(rows) {
  const out = [];
  for (const r of rows) {
    const dsr = normalizeStr(
      getFieldCI(r, ['DSR NAME', 'DSR Name', 'DSR_NAME', 'DSR', 'PJP'])
    );
    const pop1 = normalizeStr(getFieldCI(r, ['POP', 'POP CODE', 'POP_CODE']));
    const pop2 = normalizeStr(r['POP__2']);
    const popCode = pop2 || pop1;
    if (!dsr || !popCode) continue;
    out.push({
      dsr,
      popCode,
      popLongCode: pop1,
      popName: normalizeStr(getFieldCI(r, ['POP NAME', 'POP Name', 'POP_NAME'])),
      section: normalizeStr(getFieldCI(r, ['SECTION NAME', 'Section', 'SECTION']))
    });
  }
  return out;
}

function normalizeDivision(raw) {
  const u = normalizeStr(raw).toUpperCase();
  if (!u || u === 'TOTAL' || u.includes('APPLIED')) return '';
  if (u.includes('BAK')) return 'BAKERY';
  if (u.includes('BIS')) return 'BISCUITS';
  if (u.includes('CONF')) return 'CONFECTIONERY';
  return u;
}

function isTargetDistributor(dist) {
  if (!dist) return true;
  const u = dist.replace(/\s+/g, ' ').trim().toUpperCase();
  if (!u) return true;
  if (u === TARGET_DISTRIBUTOR || u.includes('REHMAN ENTERPRISES')) return true;
  if (/^\d+$/.test(u)) return u === '102336';
  return false;
}

function extractSalesDumpRowsFromObjects(rows) {
  const out = [];
  for (const r of rows) {
    const dist = normalizeStr(getFieldCI(r, ['Distributor Name', 'DISTRIBUTOR_NAME', 'Distributor', 'DISTRIBUTOR']));
    if (!isTargetDistributor(dist)) continue;

    const division = normalizeDivision(getFieldCI(r, ['Division', 'DIV', 'DIVISION']));
    const dsr = normalizeStr(getFieldCI(r, ['DSR Name', 'DSR_NAME', 'DSR']));
    if (!dsr || dsr.toUpperCase() === 'TOTAL' || !division) continue;

    const fullDate = formatExcelDate(getFieldCI(r, ['FullDate', 'FULLDATE', 'Full Date', 'FULL DATE', 'Date', 'DATE']));
    if (!fullDate) continue;

    const brand = normalizeStr(getFieldCI(r, ['Brand', 'BRAND'])).toUpperCase();
    const sku = normalizeStr(getFieldCI(r, ['SKU Description', 'SKU_DESCRIPTION', 'PROD LEVEL6 LONG DESCRIPTION', 'SKU']));
    const pop = normalizeStr(getFieldCI(r, ['POP CODE', 'POP']));
    const invoiceNo = normalizeStr(getFieldCI(r, ['INVOICE NO', 'INVOICE_NO', 'Invoice No', 'INVOICE NUMBER', 'DOC NO', 'DOC_NO', 'DOCUMENT NO', 'DOCUMENT_NO', 'BILL NO', 'BILL_NO', 'INV NO', 'INV#']));
    const qtyCtn = toNum(getFieldCI(r, ['DELIVERED QTY1', 'QUANTITY (CTN', 'QTY (CTN', 'DELIVERED_QTY1']));
    const netSale = toNum(getFieldCI(r, ['NET SALE', 'NET_SALE', 'Net Sale']));

    const rowObj = {
      division,
      dsr,
      brand,
      sku,
      pop,
      fullDate,
      qtyCtn,
      netSale
    };
    if (invoiceNo) rowObj.invoiceNo = invoiceNo;
    out.push(rowObj);
  }
  return out;
}

function extractOrderExeRows(ws) {
  const aoa = window.XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
  if (!aoa || aoa.length < 3) return [];

  let subHeaderIdx = -1;
  let dsrColIdx = -1;
  for (let i = 0; i < Math.min(20, aoa.length); i++) {
    const cells = (aoa[i] || []).map((c) => normalizeStr(c).toLowerCase());
    const idx = cells.findIndex((c) => c === 'dsr name' || c === 'dsr');
    const hasOrdered = cells.some((c) => c === 'ordered_qty1');
    if (idx !== -1 && hasOrdered) {
      subHeaderIdx = i;
      dsrColIdx = idx;
      break;
    }
  }
  if (subHeaderIdx === -1 || subHeaderIdx === 0) return [];

  const dateRow = aoa[subHeaderIdx - 1] || [];
  const subRow = aoa[subHeaderIdx] || [];
  const datePairs = [];

  for (let c = 0; c < subRow.length; c++) {
    const subLabel = normalizeStr(subRow[c]).toUpperCase();
    if (subLabel === 'ORDERED_QTY1') {
      const rawDate = dateRow[c];
      const dateStr = formatExcelDate(rawDate);
      if (dateStr) {
        const nextSub = normalizeStr(subRow[c + 1]).toUpperCase();
        datePairs.push({
          date: dateStr,
          ordCol: c,
          delCol: nextSub === 'DELIVERED_QTY1' ? c + 1 : -1
        });
      }
    }
  }

  const out = [];
  for (let i = subHeaderIdx + 1; i < aoa.length; i++) {
    const row = aoa[i] || [];
    const dsr = normalizeStr(row[dsrColIdx]);
    const dsrLower = dsr.toLowerCase();
    if (!dsr || dsrLower.includes('grand total') || dsrLower === 'total' || dsrLower.endsWith(' total') || dsrLower.includes('rehman enterprises')) continue;

    const dates = {};
    for (const dp of datePairs) {
      const ordered = toNum(row[dp.ordCol]);
      const delivered = dp.delCol !== -1 ? toNum(row[dp.delCol]) : 0;
      if (ordered !== 0 || delivered !== 0) {
        dates[dp.date] = { ordered, delivered };
      }
    }
    out.push({ dsr, dates });
  }
  return out;
}

function extractTargetRows(ws) {
  return extractTargetRowsFromObjects(sheetToObjectsSmart(ws).rows);
}

function extractBookingRows(ws) {
  return extractBookingRowsFromObjects(sheetToObjectsSmart(ws).rows);
}

function extractProdRows(ws) {
  return extractProdRowsFromObjects(sheetToObjectsSmart(ws).rows);
}

function parseWorkbookFile(filePath) {
  const wb = (filePath instanceof ArrayBuffer || ArrayBuffer.isView(filePath)) ? window.XLSX.read(filePath, { type: 'array', cellDates: true }) : window.XLSX.readFile(filePath, { cellDates: true });
  const targetSheetName = findSheetByPattern(wb, ['target vs achievement', 'target vs ach']);
  const bookingSheetName = findSheetByPattern(wb, ['mf dsr wise sku wise', 'dsr wise sku']);
  const prodSheetName = findSheetByPattern(wb, ['productivit', 'productivity']);
  const trackerSheetName = findSheetByPattern(wb, ['brand_tracker', 'brand tracker']);

  if (!targetSheetName && !bookingSheetName && !prodSheetName) {
    throw new Error('Valid source sheets nahi mili!');
  }

  let workingDays = 27;
  let dayPassed = 7;
  if (trackerSheetName) {
    const wsTracker = wb.Sheets[trackerSheetName];
    if (wsTracker['B1'] && toNum(wsTracker['B1'].v) > 0) workingDays = toNum(wsTracker['B1'].v);
    if (wsTracker['B2'] && toNum(wsTracker['B2'].v) >= 0) dayPassed = toNum(wsTracker['B2'].v);
  }

  const targetRows = targetSheetName ? extractTargetRows(wb.Sheets[targetSheetName]) : [];
  const bookingRows = bookingSheetName ? extractBookingRows(wb.Sheets[bookingSheetName]) : [];
  const prodRows = prodSheetName ? extractProdRows(wb.Sheets[prodSheetName]) : [];

  return {
    fileName: path.basename(filePath),
    importedAt: new Date().toISOString(),
    workingDays,
    dayPassed,
    counts: {
      targetRows: targetRows.length,
      bookingRows: bookingRows.length,
      prodRows: prodRows.length,
      outletRows: 0,
      salesDumpRows: 0,
      orderExeRows: 0
    },
    targetRows,
    bookingRows,
    prodRows,
    outletRows: [],
    salesDumpRows: [],
    orderExeRows: []
  };
}

function detectReportTypeFromSheet(ws, sheetName, fileName) {
  const sn = (sheetName || '').toLowerCase();
  const fn = (fileName || '').toLowerCase();

  const aoaPreview = window.XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' }).slice(0, 10);
  const flatPreview = aoaPreview.flat().map((c) => normalizeStr(c).toLowerCase());
  if (
    flatPreview.includes('ordered_qty1') ||
    sn.includes('order booking vs execution') ||
    fn.includes('order booking vs execution')
  ) {
    const rows = extractOrderExeRows(ws);
    if (rows.length > 0) {
      return { reportKey: 'orderExe', reportName: 'Order Booking Vs Execution', rows };
    }
  }

  const { headers, rows } = sheetToObjectsSmart(ws);
  const lowerHeaders = headers.map((h) => h.toLowerCase());
  const hasHdr = (needle) => lowerHeaders.some((h) => h === needle || h.includes(needle));

  if (
    (hasHdr('delivered qty1') || hasHdr('delivered_qty1') || hasHdr('quantity (ctn') || hasHdr('qty (ctn')) &&
    (hasHdr('fulldate') || hasHdr('full date') || hasHdr('date'))
  ) {
    return { reportKey: 'salesDump', reportName: 'Sales Dump', rows: extractSalesDumpRowsFromObjects(rows) };
  }
  if (hasHdr('pop') && (hasHdr('dsr name') || hasHdr('dsr') || hasHdr('pjp')) && !hasHdr('brand')) {
    return { reportKey: 'outlet', reportName: 'MF Outlet List Detail', rows: extractOutletRowsFromObjects(rows) };
  }
  if (hasHdr('mtd_target_uom') || hasHdr('mtd_secondary_sales_uom')) {
    return { reportKey: 'target', reportName: 'Target VS Achievement', rows: extractTargetRowsFromObjects(rows) };
  }
  if (hasHdr('total outlets') || hasHdr('unique productive shops') || hasHdr('sub_channel_long_description')) {
    return { reportKey: 'productivity', reportName: 'DSR Wise Brand Wise Productivity', rows: extractProdRowsFromObjects(rows) };
  }
  if (hasHdr('ctn') || hasHdr('bill') || hasHdr('channel rt/ws')) {
    return { reportKey: 'booking', reportName: 'MF DSR Wise SKU wise', rows: extractBookingRowsFromObjects(rows) };
  }

  if (sn.includes('sales dump') || fn.includes('sales dump') || sn.includes('salesdump') || sn.includes('lm_dumpdata')) {
    return { reportKey: 'salesDump', reportName: 'Sales Dump', rows: extractSalesDumpRowsFromObjects(rows) };
  }
  if (sn.includes('outlet') || fn.includes('outlet')) {
    return { reportKey: 'outlet', reportName: 'MF Outlet List Detail', rows: extractOutletRowsFromObjects(rows) };
  }
  if (sn.includes('target') || fn.includes('target')) {
    return { reportKey: 'target', reportName: 'Target VS Achievement', rows: extractTargetRowsFromObjects(rows) };
  }
  if (sn.includes('productiv') || fn.includes('productiv')) {
    return { reportKey: 'productivity', reportName: 'DSR Wise Brand Wise Productivity', rows: extractProdRowsFromObjects(rows) };
  }
  if (sn.includes('sku') || sn.includes('booking') || fn.includes('sku') || fn.includes('booking')) {
    return { reportKey: 'booking', reportName: 'MF DSR Wise SKU wise', rows: extractBookingRowsFromObjects(rows) };
  }

  return null;
}

function detectAndParseReportBuffer(buf, origName) {
  const wb = window.XLSX.read(buf, { type: 'array', cellDates: true });
  if (!wb.SheetNames || wb.SheetNames.length === 0) throw new Error('Excel file khali hai.');
  const fileName = String(origName || 'upload.xlsx');
  const targetSheetName = findSheetByPattern(wb, ['target vs achievement', 'target vs ach']);
  const bookingSheetName = findSheetByPattern(wb, ['mf dsr wise sku wise', 'dsr wise sku']);
  const prodSheetName = findSheetByPattern(wb, ['productivit', 'productivity']);
  if ([targetSheetName, bookingSheetName, prodSheetName].filter(Boolean).length >= 2) {
    return { mode: 'workbook', data: parseWorkbookObject(wb, fileName) };
  }
  for (const sName of wb.SheetNames) {
    const detected = detectReportTypeFromSheet(wb.Sheets[sName], sName, fileName);
    if (detected && detected.rows && detected.rows.length > 0) return { mode: 'single', ...detected };
  }
  for (const sName of wb.SheetNames) {
    const detected = detectReportTypeFromSheet(wb.Sheets[sName], sName, fileName);
    if (detected) return { mode: 'single', ...detected };
  }
  throw new Error('File format pehchana nahi gaya. Sahi Mayfair Excel report select karein.');
}

function parseWorkbookObject(wb, fileName) {
  const targetSheet = findSheetByPattern(wb, ['target vs achievement', 'target vs ach']);
  const bookingSheet = findSheetByPattern(wb, ['mf dsr wise sku wise', 'dsr wise sku']);
  const prodSheet = findSheetByPattern(wb, ['productivit', 'productivity']);
  return {
    fileName,
    targetRows: targetSheet ? parseTargetSheet(wb.Sheets[targetSheet]) : [],
    bookingRows: bookingSheet ? parseBookingSheet(wb.Sheets[bookingSheet]) : [],
    prodRows: prodSheet ? parseProdSheet(wb.Sheets[prodSheet]) : []
  };
}

function detectAndParseReportFile(filePath) {
  const wb = (filePath instanceof ArrayBuffer || ArrayBuffer.isView(filePath)) ? window.XLSX.read(filePath, { type: 'array', cellDates: true }) : window.XLSX.readFile(filePath, { cellDates: true });
  if (!wb.SheetNames || wb.SheetNames.length === 0) {
    throw new Error('Downloaded Excel file khali hai.');
  }

  const fileName = typeof filePath === 'string' ? path.basename(filePath) : 'upload.xlsx';
  const targetSheetName = findSheetByPattern(wb, ['target vs achievement', 'target vs ach']);
  const bookingSheetName = findSheetByPattern(wb, ['mf dsr wise sku wise', 'dsr wise sku']);
  const prodSheetName = findSheetByPattern(wb, ['productivit', 'productivity']);

  if ([targetSheetName, bookingSheetName, prodSheetName].filter(Boolean).length >= 2) {
    return { mode: 'workbook', data: parseWorkbookFile(filePath) };
  }

  for (const sName of wb.SheetNames) {
    const detected = detectReportTypeFromSheet(wb.Sheets[sName], sName, fileName);
    if (detected && detected.rows.length > 0) {
      return { mode: 'single', ...detected };
    }
  }

  for (const sName of wb.SheetNames) {
    const detected = detectReportTypeFromSheet(wb.Sheets[sName], sName, fileName);
    if (detected) {
      return { mode: 'single', ...detected };
    }
  }

  throw new Error(`Report type recognize nahi hua (${fileName}). Valid report check karein.`);
}

function buildExportWorkbook(rows, meta, filePath) {
  const wb = window.XLSX.utils.book_new();
  const headerBlock = [
    ['SALES MONITORING BOARD KARACHI', '', 'TSO:', meta.tso, 'DSR:', meta.dsr],
    ['Working Days:', meta.workingDays, 'Day Passed:', meta.dayPassed, 'Remaining Days:', meta.remainingDays, 'Time Gone:', `${(meta.timeGone * 100).toFixed(1)}%`],
    [],
    ['BRAND', 'TOTAL TGT', 'MTD TGT', 'MTD ACH', 'MTD %', 'Today TGT', 'Today Booking', 'Today %', 'BAL', 'PER REQ', 'UNIQUE COVERAGE %']
  ];
  const dataRows = rows.map((r) => [
    r.brand, Number(r.totalTgt.toFixed(2)), Number(r.mtdTgt.toFixed(2)), Number(r.mtdAch.toFixed(2)),
    Number((r.mtdPct * 100).toFixed(1)), Number(r.todayTgt.toFixed(2)), Number(r.todayBooking.toFixed(2)),
    Number((r.todayPct * 100).toFixed(1)), Number(r.bal.toFixed(2)), Number(r.perReq.toFixed(2)), Number((r.uniqueCoverage * 100).toFixed(1))
  ]);
  const ws = window.XLSX.utils.aoa_to_sheet([...headerBlock, ...dataRows]);
  ws['!cols'] = [{ wch: 24 }, { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 10 }, { wch: 12 }, { wch: 14 }, { wch: 10 }, { wch: 12 }, { wch: 12 }, { wch: 18 }];
  window.XLSX.utils.book_append_sheet(wb, ws, 'Brand_Tracker');
  window.XLSX.writeFile(wb, filePath);
}

window.MayfairExcelParser = {
  parseWorkbookObject,
  detectAndParseReportBuffer
};

})();


(function initDesktopApkReportReceiver() {
  const APK_LAST_KEY = 'mf_desktop_last_apk_dl_ts_v1';
  let busy = false;
  let lastErrorShown = '';

  function showDesktopApkToast(msg, isError) {
    try {
      let el = document.getElementById('__mfDesktopApkToast');
      if (!el) {
        el = document.createElement('div');
        el.id = '__mfDesktopApkToast';
        el.style.cssText = 'position:fixed;right:18px;bottom:18px;z-index:999999;padding:10px 16px;border-radius:10px;font-size:13px;font-weight:700;color:#fff;box-shadow:0 6px 18px rgba(0,0,0,0.35);max-width:420px;transition:opacity .25s ease;';
        document.body.appendChild(el);
      }
      el.style.background = isError ? '#dc2626' : '#059669';
      el.textContent = msg;
      el.style.opacity = '1';
      clearTimeout(el.__t);
      el.__t = setTimeout(() => { if (el) el.style.opacity = '0'; }, 6000);
    } catch (_) {}
  }

  function base64ToArrayBuffer(b64) {
    const clean = String(b64 || '').replace(/\s+/g, '');
    const binary = atob(clean);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i);
    return bytes.buffer;
  }

  function ensureSheetJs() {
    if (window.XLSX) return Promise.resolve(window.XLSX);
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js';
      s.onload = () => window.XLSX ? resolve(window.XLSX) : reject(new Error('SheetJS load nahi hua'));
      s.onerror = () => reject(new Error('SheetJS CDN blocked/offline'));
      document.head.appendChild(s);
    });
  }

  function refreshDesktopUi(fileName) {
    try {
      const badge = document.getElementById('fileBadge');
      if (badge && fileName) badge.textContent = fileName;
      if (typeof populateDropdowns === 'function') populateDropdowns();
      if (typeof renderDashboard === 'function') renderDashboard();
      if (typeof renderBrandTracker === 'function') renderBrandTracker();
      if (typeof renderDsrLeaderboard === 'function') renderDsrLeaderboard();
      if (typeof renderSkuDetails === 'function') renderSkuDetails();
      if (typeof renderZeroPurchase === 'function') renderZeroPurchase();
      if (typeof renderKpiReport === 'function') renderKpiReport();
    } catch (_) {}
  }

  async function parseInRenderer(fileName, base64, uploadedAt) {
    await ensureSheetJs();
    if (!window.MayfairExcelParser || typeof window.MayfairExcelParser.detectAndParseReportBuffer !== 'function') {
      throw new Error('MayfairExcelParser missing');
    }
    const buf = base64ToArrayBuffer(base64);
    const parsed = window.MayfairExcelParser.detectAndParseReportBuffer(buf, fileName);

    const fieldMap = {
      target: 'targetRows',
      booking: 'bookingRows',
      productivity: 'prodRows',
      outlet: 'outletRows',
      salesDump: 'salesDumpRows',
      lmSalesDump: 'lmSalesDumpRows',
      orderExe: 'orderExeRows',
      stockData: 'stockDataRows',
      stockDispatch: 'stockDispatchRows'
    };

    const cur = (typeof state !== 'undefined' && state && state.bookingData)
      ? JSON.parse(JSON.stringify(state.bookingData))
      : {};
    const next = {
      ...cur,
      fileName: `APK Synced (${fileName})`,
      importedAt: uploadedAt || new Date().toISOString(),
      targetRows: Array.isArray(cur.targetRows) ? cur.targetRows : [],
      bookingRows: Array.isArray(cur.bookingRows) ? cur.bookingRows : [],
      prodRows: Array.isArray(cur.prodRows) ? cur.prodRows : [],
      outletRows: Array.isArray(cur.outletRows) ? cur.outletRows : [],
      salesDumpRows: Array.isArray(cur.salesDumpRows) ? cur.salesDumpRows : [],
      lmSalesDumpRows: Array.isArray(cur.lmSalesDumpRows) ? cur.lmSalesDumpRows : [],
      orderExeRows: Array.isArray(cur.orderExeRows) ? cur.orderExeRows : [],
      stockDataRows: Array.isArray(cur.stockDataRows) ? cur.stockDataRows : [],
      stockDispatchRows: Array.isArray(cur.stockDispatchRows) ? cur.stockDispatchRows : []
    };

    let rowCount = 0;
    let reportName = fileName;
    if (parsed && parsed.mode === 'workbook' && parsed.data) {
      const d = parsed.data;
      if (Array.isArray(d.targetRows) && d.targetRows.length) { next.targetRows = d.targetRows; rowCount += d.targetRows.length; }
      if (Array.isArray(d.bookingRows) && d.bookingRows.length) { next.bookingRows = d.bookingRows; rowCount += d.bookingRows.length; }
      if (Array.isArray(d.prodRows) && d.prodRows.length) { next.prodRows = d.prodRows; rowCount += d.prodRows.length; }
      reportName = 'Full Workbook';
    } else if (parsed && fieldMap[parsed.reportKey]) {
      const tf = fieldMap[parsed.reportKey];
      const rows = Array.isArray(parsed.rows) ? parsed.rows : [];
      if (!rows.length) throw new Error(`0 rows parsed from ${fileName}`);
      next[tf] = rows;
      rowCount = rows.length;
      reportName = parsed.reportName || parsed.reportKey;
    } else {
      throw new Error(`Unknown report type: ${fileName}`);
    }

    if (typeof state !== 'undefined' && state) state.bookingData = next;
    try {
      if (window.api && typeof window.api.applyCloudBookingData === 'function') {
        await window.api.applyCloudBookingData({ bookingData: next });
      }
    } catch (_) {}
    return { ok: true, reportName, rowCount, originalName: fileName, bookingData: next };
  }

  async function pollDesktopApkDownloads() {
    if (busy) return;
    busy = true;
    try {
      const cfg = (window.api && typeof window.api.getFirebaseConfig === 'function')
        ? await window.api.getFirebaseConfig()
        : null;
      const base = String(cfg?.dbUrl || 'https://mayfair-sales-pro-default-rtdb.asia-southeast1.firebasedatabase.app').replace(/\/+$/, '');
      const room = encodeURIComponent(cfg?.roomKey || 'rehman_br2_karachi');
      const auth = cfg?.authSecret ? `?auth=${encodeURIComponent(cfg.authSecret)}` : '';

      const metaRes = await fetch(`${base}/mayfair_sync/${room}/apk_downloads/latest.json${auth}`);
      if (!metaRes.ok) return;
      const meta = await metaRes.json();
      if (!meta || !meta.uploadedAt || !meta.firebasePath) return;

      const lastSeen = localStorage.getItem(APK_LAST_KEY) || '';
      if (lastSeen && String(meta.uploadedAt) <= lastSeen) return;

      const dataRes = await fetch(`${base}/${meta.firebasePath}${auth}`);
      if (!dataRes.ok) throw new Error(`Firebase data HTTP ${dataRes.status}`);
      const payload = await dataRes.json();
      if (!payload || !payload.base64) throw new Error('Firebase payload missing base64');

      const fileName = payload.fileName || meta.fileName || 'apk-report.xlsx';
      let res;
      if (window.api && typeof window.api.importExcelBase64 === 'function') {
        try {
          res = await window.api.importExcelBase64({ fileName, base64: payload.base64 });
        } catch (_ipcErr) {
          res = await parseInRenderer(fileName, payload.base64, meta.uploadedAt);
        }
      } else {
        res = await parseInRenderer(fileName, payload.base64, meta.uploadedAt);
      }
      if (!res || !res.ok) throw new Error(res?.error || 'Parse error');

      if (res.bookingData && typeof state !== 'undefined' && state) state.bookingData = res.bookingData;
      if (res.portals && typeof state !== 'undefined' && state) state.portals = res.portals;
      refreshDesktopUi(res.originalName || fileName);
      if (typeof scheduleFirebasePush === 'function') scheduleFirebasePush('APK Report Sync');
      if (res.reportKey === 'salesDump' && typeof window.scheduleSalesDumpAutoArchive === 'function') window.scheduleSalesDumpAutoArchive(res.originalName || fileName);

      localStorage.setItem(APK_LAST_KEY, String(meta.uploadedAt));
      lastErrorShown = '';
      showDesktopApkToast(`APK synced: ${res.reportName || fileName} (${res.rowCount || 0} rows)`, false);
    } catch (err) {
      const msg = String(err && err.message ? err.message : err);
      if (msg && msg !== lastErrorShown) {
        lastErrorShown = msg;
        showDesktopApkToast('APK Sync error: ' + msg, true);
      }
    } finally {
      busy = false;
    }
  }

  window.__pollDesktopApkDownloads = pollDesktopApkDownloads;
  setTimeout(pollDesktopApkDownloads, 2500);
  setInterval(pollDesktopApkDownloads, 15000);
})();


// === CUSTOM SAMPLING BRAND BUILDER (Today Plan SMS 3) ===
const CUSTOM_SAMPLING_BRANDS_KEY = 'mayfair_custom_sampling_brands_v1';

function loadCustomSamplingBrands() {
  try {
    const raw = localStorage.getItem(CUSTOM_SAMPLING_BRANDS_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr.filter((x) => x && x.id && x.name && Array.isArray(x.skus)) : [];
  } catch (_) {
    return [];
  }
}

function saveCustomSamplingBrands(list) {
  try { localStorage.setItem(CUSTOM_SAMPLING_BRANDS_KEY, JSON.stringify(list || [])); } catch (_) {}
}

(function initCustomSamplingBrandModal() {
  const selectedSkus = new Set();

  function getAvailableSkus() {
    const rows = (typeof state !== 'undefined' && state && state.bookingData && Array.isArray(state.bookingData.bookingRows))
      ? state.bookingData.bookingRows
      : [];
    const map = new Map();
    for (const r of rows) {
      const sku = String(r.sku || '').trim();
      if (!sku) continue;
      const key = sku.toUpperCase();
      if (!map.has(key)) {
        map.set(key, { sku, brand: String(r.brand || '').trim(), ctn: 0, bills: 0 });
      }
      const it = map.get(key);
      it.ctn += Number(r.ctn || 0);
      it.bills += Number(r.bill || 0);
    }
    return Array.from(map.values()).sort((a, b) => a.sku.localeCompare(b.sku));
  }

  function updateCountLabel() {
    const el = document.getElementById('csbSelectedCount');
    if (el) el.textContent = `${selectedSkus.size} SKUs selected`;
  }

  function renderSkuCheckboxes() {
    const box = document.getElementById('csbSkuList');
    if (!box) return;
    const q = String(document.getElementById('csbSearchInput')?.value || '').trim().toLowerCase();
    const list = getAvailableSkus().filter((it) => {
      if (!q) return true;
      return it.sku.toLowerCase().includes(q) || it.brand.toLowerCase().includes(q);
    });
    if (!list.length) {
      box.innerHTML = '<div style="padding:12px;text-align:center;opacity:.65;font-size:12px;">Koi SKU nahi mila — pehle Today Booking report sync karein.</div>';
      updateCountLabel();
      return;
    }
    box.innerHTML = list.map((it) => {
      const checked = selectedSkus.has(it.sku) ? 'checked' : '';
      return `<label style="display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:7px;background:rgba(148,163,184,0.10);cursor:pointer;font-size:12px;">
        <input type="checkbox" class="csb-sku-cb" data-sku="${it.sku.replace(/"/g, '&quot;')}" ${checked} />
        <span style="flex:1;"><b>${it.sku}</b> <span style="opacity:.7;">(${it.brand || '—'})</span></span>
        <span style="font-weight:700;color:#059669;white-space:nowrap;">${it.ctn.toFixed(2)} CTN • ${Math.round(it.bills)} Bills</span>
      </label>`;
    }).join('');
    box.querySelectorAll('.csb-sku-cb').forEach((cb) => {
      cb.addEventListener('change', () => {
        const s = cb.getAttribute('data-sku');
        if (cb.checked) selectedSkus.add(s);
        else selectedSkus.delete(s);
        updateCountLabel();
      });
    });
    updateCountLabel();
  }

  function renderSavedBrands() {
    const box = document.getElementById('csbSavedList');
    if (!box) return;
    const saved = loadCustomSamplingBrands();
    if (!saved.length) {
      box.innerHTML = '<div style="font-size:12px;opacity:.65;">Abhi koi custom brand saved nahi hai.</div>';
      return;
    }
    box.innerHTML = saved.map((cb) => `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;border:1px solid var(--border,#cbd5e1);border-radius:8px;font-size:12px;">
        <div style="flex:1;">
          <b>⭐ ${cb.name}</b> <span style="opacity:.7;">(${cb.skus.length} SKUs)</span>
        </div>
        <div style="display:flex;gap:6px;">
          <button type="button" class="btn btn-primary btn-sm csb-btn-use" data-id="${cb.id}">Use</button>
          <button type="button" class="btn btn-secondary btn-sm csb-btn-edit" data-id="${cb.id}">Edit</button>
          <button type="button" class="btn btn-secondary btn-sm csb-btn-del" data-id="${cb.id}" style="color:#dc2626;">🗑️</button>
        </div>
      </div>`).join('');

    box.querySelectorAll('.csb-btn-use').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        if (window.__csbContext === 'sku') {
          if (typeof renderSkuDetails === 'function') renderSkuDetails();
          const sSel = document.getElementById('skuBrandFilter');
          if (sSel) sSel.value = 'CUSTOM::' + id;
          if (typeof renderSkuDetails === 'function') renderSkuDetails();
        } else {
          if (typeof renderTodayPlan === 'function') renderTodayPlan();
          const sel = document.getElementById('todayPlanSamplingBrand');
          if (sel) { sel.value = 'CUSTOM::' + id; }
          if (typeof renderTodayPlan === 'function') renderTodayPlan();
        }
        const m = document.getElementById('customSamplingBrandModal');
        if (m) m.style.display = 'none';
      });
    });
    box.querySelectorAll('.csb-btn-edit').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const found = loadCustomSamplingBrands().find((x) => x.id === id);
        if (!found) return;
        const nameEl = document.getElementById('csbNameInput');
        if (nameEl) { nameEl.value = found.name; nameEl.dataset.editId = id; }
        selectedSkus.clear();
        found.skus.forEach((s) => selectedSkus.add(s));
        renderSkuCheckboxes();
      });
    });
    box.querySelectorAll('.csb-btn-del').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const next = loadCustomSamplingBrands().filter((x) => x.id !== id);
        saveCustomSamplingBrands(next);
        renderSavedBrands();
        if (typeof renderTodayPlan === 'function') renderTodayPlan();
        if (typeof renderSkuDetails === 'function') renderSkuDetails();
      });
    });
  }

  function wire() {
    const openBtn = document.getElementById('btnCustomSamplingBrand');
    const closeBtn = document.getElementById('btnCloseCsbModal');
    const modal = document.getElementById('customSamplingBrandModal');
    const searchEl = document.getElementById('csbSearchInput');
    const selFilteredBtn = document.getElementById('btnCsbSelectFiltered');
    const clearBtn = document.getElementById('btnCsbClearSel');
    const saveBtn = document.getElementById('btnSaveCsb');

    const openCsbModalFor = (ctx) => {
      window.__csbContext = ctx || 'today';
      const nameEl = document.getElementById('csbNameInput');
      if (nameEl) { nameEl.value = ''; delete nameEl.dataset.editId; }
      selectedSkus.clear();
      if (searchEl) searchEl.value = '';
      renderSkuCheckboxes();
      renderSavedBrands();
      if (modal) modal.style.display = 'flex';
    };
    if (openBtn && modal) openBtn.addEventListener('click', () => openCsbModalFor('today'));
    const skuOpenBtn = document.getElementById('btnSkuCustomBrand');
    if (skuOpenBtn && modal) skuOpenBtn.addEventListener('click', () => openCsbModalFor('sku'));
    if (closeBtn && modal) closeBtn.addEventListener('click', () => { modal.style.display = 'none'; });
    if (modal) modal.addEventListener('click', (e) => { if (e.target === modal) modal.style.display = 'none'; });
    if (searchEl) searchEl.addEventListener('input', renderSkuCheckboxes);
    if (selFilteredBtn) {
      selFilteredBtn.addEventListener('click', () => {
        document.querySelectorAll('#csbSkuList .csb-sku-cb').forEach((cb) => {
          cb.checked = true;
          selectedSkus.add(cb.getAttribute('data-sku'));
        });
        updateCountLabel();
      });
    }
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        selectedSkus.clear();
        renderSkuCheckboxes();
      });
    }
    if (saveBtn) {
      saveBtn.addEventListener('click', () => {
        const nameEl = document.getElementById('csbNameInput');
        const name = String(nameEl?.value || '').trim().toUpperCase();
        if (!name) { alert('Custom Brand ka naam likhein.'); return; }
        if (!selectedSkus.size) { alert('Kam se kam 1 SKU select karein.'); return; }
        const list = loadCustomSamplingBrands();
        const editId = nameEl?.dataset?.editId || '';
        let targetId = editId || ('cb_' + Date.now());
        if (editId) {
          const idx = list.findIndex((x) => x.id === editId);
          if (idx >= 0) list[idx] = { id: editId, name, skus: Array.from(selectedSkus) };
          else list.push({ id: targetId, name, skus: Array.from(selectedSkus) });
        } else {
          list.push({ id: targetId, name, skus: Array.from(selectedSkus) });
        }
        saveCustomSamplingBrands(list);
        renderSavedBrands();
        if (window.__csbContext === 'sku') {
          if (typeof renderSkuDetails === 'function') renderSkuDetails();
          const sSel = document.getElementById('skuBrandFilter');
          if (sSel) sSel.value = 'CUSTOM::' + targetId;
          if (typeof renderSkuDetails === 'function') renderSkuDetails();
        } else {
          if (typeof renderTodayPlan === 'function') renderTodayPlan();
          const sel = document.getElementById('todayPlanSamplingBrand');
          if (sel) sel.value = 'CUSTOM::' + targetId;
          if (typeof renderTodayPlan === 'function') renderTodayPlan();
          if (typeof renderSkuDetails === 'function') renderSkuDetails();
        }
        if (modal) modal.style.display = 'none';
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire);
  else wire();
})();

/* === Google Drive Sales Dump Archive & Excel-Style Viewer (v2: Incremental + AutoFilter + Date Range + POP Name) === */
(function initSalesDumpDriveArchive() {
  const CFG_KEY = 'mayfair_sd_drive_archive_v1';
  const GS_TEMPLATE = "/**\n * Mayfair Sales Pro \u2014 Google Drive Sales Dump Archive Bridge\n * Setup (1-time, 2 minutes):\n * 1. Go to https://script.google.com/ -> New project\n * 2. Paste this entire file into Code.gs and click Save\n * 3. Click Deploy -> New deployment -> Select type: Web app\n *    - Execute as: Me\n *    - Who has access: Anyone\n * 4. Click Deploy -> Authorize -> Copy the Web App URL (ends with /exec)\n * 5. Paste that URL into Mayfair Sales Pro -> Portals -> Sales Dump View\n */\n\nvar FOLDER_NAME = 'Mayfair-Sales-Dump-Archive';\nvar OPTIONAL_FOLDER_ID = ''; // Optional: paste specific Drive folder ID if you already created one\nvar OPTIONAL_API_KEY = '';   // Optional: leave blank for easy setup, or set a secret key\n\nfunction getArchiveFolder_() {\n  if (OPTIONAL_FOLDER_ID && OPTIONAL_FOLDER_ID.trim()) {\n    return DriveApp.getFolderById(OPTIONAL_FOLDER_ID.trim());\n  }\n  var it = DriveApp.getFoldersByName(FOLDER_NAME);\n  if (it.hasNext()) return it.next();\n  return DriveApp.createFolder(FOLDER_NAME);\n}\n\nfunction jsonOut_(obj) {\n  return ContentService\n    .createTextOutput(JSON.stringify(obj))\n    .setMimeType(ContentService.MimeType.JSON);\n}\n\nfunction authOk_(key) {\n  if (!OPTIONAL_API_KEY) return true;\n  return String(key || '') === OPTIONAL_API_KEY;\n}\n\nfunction sanitizeDate_(raw) {\n  var s = String(raw || '').trim();\n  if (/^\\d{4}-\\d{2}-\\d{2}$/.test(s)) return s;\n  var d = new Date();\n  var y = d.getFullYear();\n  var m = String(d.getMonth() + 1).padStart(2, '0');\n  var day = String(d.getDate()).padStart(2, '0');\n  return y + '-' + m + '-' + day;\n}\n\nfunction doGet(e) {\n  try {\n    var p = (e && e.parameter) ? e.parameter : {};\n    if (!authOk_(p.key)) return jsonOut_({ ok: false, error: 'Unauthorized key' });\n    var action = String(p.action || 'list').toLowerCase();\n    var folder = getArchiveFolder_();\n\n    if (action === 'ping') {\n      return jsonOut_({\n        ok: true,\n        folderName: folder.getName(),\n        folderId: folder.getId(),\n        folderUrl: folder.getUrl()\n      });\n    }\n\n    if (action === 'list') {\n      var files = folder.getFiles();\n      var items = [];\n      while (files.hasNext()) {\n        var f = files.next();\n        if (f.isTrashed()) continue;\n        var name = f.getName();\n        var m = name.match(/^SalesDump_(\\d{4}-\\d{2}-\\d{2})\\.json$/i);\n        if (!m) continue;\n        items.push({\n          date: m[1],\n          fileName: name,\n          fileId: f.getId(),\n          size: f.getSize(),\n          updatedAt: f.getLastUpdated().toISOString()\n        });\n      }\n      items.sort(function (a, b) {\n        return a.date < b.date ? 1 : (a.date > b.date ? -1 : 0);\n      });\n      return jsonOut_({\n        ok: true,\n        folderName: folder.getName(),\n        folderUrl: folder.getUrl(),\n        count: items.length,\n        items: items\n      });\n    }\n\n    if (action === 'get') {\n      var targetDate = sanitizeDate_(p.date);\n      var targetName = 'SalesDump_' + targetDate + '.json';\n      var matches = folder.getFilesByName(targetName);\n      var chosen = null;\n      while (matches.hasNext()) {\n        var cand = matches.next();\n        if (!cand.isTrashed()) {\n          if (!chosen || cand.getLastUpdated() > chosen.getLastUpdated()) chosen = cand;\n        }\n      }\n      if (!chosen) {\n        return jsonOut_({ ok: false, error: 'No Sales Dump found for ' + targetDate });\n      }\n      var text = chosen.getBlob().getDataAsString('UTF-8');\n      var payload = JSON.parse(text);\n      return jsonOut_({\n        ok: true,\n        date: targetDate,\n        fileName: chosen.getName(),\n        fileId: chosen.getId(),\n        updatedAt: chosen.getLastUpdated().toISOString(),\n        data: payload\n      });\n    }\n\n    return jsonOut_({ ok: false, error: 'Unknown action: ' + action });\n  } catch (err) {\n    return jsonOut_({ ok: false, error: String(err && err.message ? err.message : err) });\n  }\n}\n\nfunction doPost(e) {\n  try {\n    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';\n    var body = JSON.parse(raw);\n    if (!authOk_(body.key)) return jsonOut_({ ok: false, error: 'Unauthorized key' });\n    var action = String(body.action || 'save').toLowerCase();\n\n    if (action === 'save') {\n      var folder = getArchiveFolder_();\n      var dateStr = sanitizeDate_(body.date);\n      var fileName = 'SalesDump_' + dateStr + '.json';\n      var rows = Array.isArray(body.rows) ? body.rows : [];\n      var snapshot = {\n        date: dateStr,\n        sourceFile: String(body.sourceFile || ''),\n        source: String(body.source || 'Desktop'),\n        savedAt: new Date().toISOString(),\n        rowCount: rows.length,\n        rows: rows\n      };\n      var content = JSON.stringify(snapshot);\n\n      // Update existing file for same date (no duplicates)\n      var existing = folder.getFilesByName(fileName);\n      var savedFile = null;\n      while (existing.hasNext()) {\n        var f = existing.next();\n        if (!f.isTrashed()) {\n          if (!savedFile) {\n            f.setContent(content);\n            savedFile = f;\n          } else {\n            f.setTrashed(true);\n          }\n        }\n      }\n      if (!savedFile) {\n        savedFile = folder.createFile(fileName, content, MimeType.PLAIN_TEXT);\n      }\n\n      return jsonOut_({\n        ok: true,\n        date: dateStr,\n        fileName: fileName,\n        fileId: savedFile.getId(),\n        rowCount: rows.length,\n        size: savedFile.getSize(),\n        folderName: folder.getName(),\n        folderUrl: folder.getUrl(),\n        updatedAt: savedFile.getLastUpdated().toISOString()\n      });\n    }\n\n    return jsonOut_({ ok: false, error: 'Unknown action: ' + action });\n  } catch (err) {\n    return jsonOut_({ ok: false, error: String(err && err.message ? err.message : err) });\n  }\n}\n";
  const PREFERRED_COLS = ['division', 'dsr', 'brand', 'sku', 'pop', 'popName', 'fullDate', 'qtyCtn', 'netSale'];

  let driveItems = [];
  let loadedRows = [];
  let loadedColumns = [];
  let colFilters = {}; // colKey -> Set(string) of allowed values
  let activePopoverCol = null;
  let sortCol = null;
  let sortAsc = true;
  let archiveTimer = null;
  let lastArchivedSig = '';
  let lastFilteredRows = [];

  function readCfg() {
    try { return JSON.parse(localStorage.getItem(CFG_KEY) || '{}') || {}; } catch (_) { return {}; }
  }
  function writeCfg(c) {
    try { localStorage.setItem(CFG_KEY, JSON.stringify(c || {})); } catch (_) {}
  }
  function colLetter(idx) {
    let n = idx + 1, s = '';
    while (n > 0) {
      const m = (n - 1) % 26;
      s = String.fromCharCode(65 + m) + s;
      n = Math.floor((n - 1) / 26);
    }
    return s;
  }
  function todayIso() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function normPopKey(raw) {
    if (typeof standardizePop === 'function') return standardizePop(raw);
    return String(raw || '').trim().replace(/^0+/, '');
  }
  function buildPopNameMap() {
    const map = new Map();
    const outlets = (typeof state !== 'undefined' && state?.bookingData?.outletRows) || [];
    for (let i = 0; i < outlets.length; i++) {
      const o = outlets[i];
      if (!o) continue;
      const name = String(o.popName || o.shopName || o.outletName || o.name || '').trim();
      if (!name) continue;
      const k1 = normPopKey(o.popCode || '');
      const k2 = normPopKey(o.popLongCode || '');
      if (k1 && !map.has(k1)) map.set(k1, name);
      if (k2 && !map.has(k2)) map.set(k2, name);
    }
    return map;
  }
  function enrichRowsWithPopName(rows) {
    const popMap = buildPopNameMap();
    return (Array.isArray(rows) ? rows : []).map((r) => {
      if (!r || typeof r !== 'object') return r;
      const existing = String(r.popName || r.shopName || r.outletName || '').trim();
      if (existing) return r.popName ? r : { ...r, popName: existing };
      const k = normPopKey(r.pop || r.popCode || r.popLongCode || '');
      const looked = k ? (popMap.get(k) || '') : '';
      return { ...r, popName: looked };
    });
  }
  function rowDateIso(r) {
    const fd = String(r?.fullDate || r?.date || '').trim();
    const m = fd.match(/^(\d{4}-\d{2}-\d{2})/);
    return m ? m[1] : '';
  }
  function detectDumpMonthKey(rows) {
    let best = '';
    for (let i = 0; i < rows.length; i++) {
      const d = rowDateIso(rows[i]);
      if (d && d > best) best = d;
    }
    const ym = best ? best.slice(0, 7) : todayIso().slice(0, 7);
    return { ym, masterDate: ym + '-01', latestDate: best || todayIso() };
  }
  function getMinMaxDate(rows) {
    let minD = '', maxD = '';
    for (let i = 0; i < rows.length; i++) {
      const d = rowDateIso(rows[i]);
      if (!d) continue;
      if (!minD || d < minD) minD = d;
      if (!maxD || d > maxD) maxD = d;
    }
    return { minD, maxD };
  }
  function niceHeader(k) {
    const map = {
      division: 'DIVISION',
      dsr: 'DSR',
      brand: 'BRAND',
      sku: 'SKU',
      pop: 'POP',
      popName: 'POP NAME',
      fullDate: 'FULL DATE',
      qtyCtn: 'QTY CTN',
      netSale: 'NET SALE'
    };
    if (map[k]) return map[k];
    return String(k || '').replace(/([A-Z])/g, ' $1').replace(/[_-]+/g, ' ').trim().toUpperCase();
  }
  function orderColumns(rows) {
    const colSet = new Set();
    for (let i = 0; i < Math.min(rows.length, 300); i++) {
      Object.keys(rows[i] || {}).forEach((k) => colSet.add(k));
    }
    colSet.add('popName');
    const ordered = [];
    for (const k of PREFERRED_COLS) {
      if (colSet.has(k)) {
        ordered.push(k);
        colSet.delete(k);
      }
    }
    for (const k of colSet) ordered.push(k);
    return ordered;
  }
  function setStatus(msg, isErr) {
    const el = $('sdvStatusMsg');
    if (el) {
      el.textContent = msg;
      el.style.color = isErr ? '#dc2626' : '#0f766e';
    }
  }
  function updateSavedLabel() {
    const cfg = readCfg();
    const el = $('sdvMetaSaved');
    if (el) {
      el.textContent = cfg.lastArchivedAt
        ? `Last Archive: ${cfg.lastArchivedDate || ''} (${new Date(cfg.lastArchivedAt).toLocaleTimeString()})`
        : 'Last Archive: —';
    }
    const folderLink = $('sdvOpenFolderLink');
    if (folderLink) {
      if (cfg.folderUrl) {
        folderLink.href = cfg.folderUrl;
        folderLink.style.display = 'inline-flex';
      } else {
        folderLink.style.display = 'none';
      }
    }
  }
  function buildGetUrl(baseUrl, params) {
    const sep = baseUrl.includes('?') ? '&' : '?';
    const qs = Object.entries(params)
      .filter(([, v]) => v !== undefined && v !== null && v !== '')
      .map(([k, v]) => encodeURIComponent(k) + '=' + encodeURIComponent(v))
      .join('&');
    return baseUrl + sep + qs;
  }

  async function fetchDriveList(cfg) {
    const res = await fetch(buildGetUrl(cfg.url, { action: 'list', key: cfg.apiKey || '', _t: Date.now() }));
    const data = await res.json();
    if (!data || !data.ok) throw new Error(data?.error || 'List error');
    return data;
  }

  // Incremental Save: Only adds NEW dates (e.g. Dec 23) to the single monthly Drive master file!
  async function saveSalesDumpToDrive(rawRows, opts) {
    const cfg = readCfg();
    const url = String(cfg.url || '').trim();
    if (!url) return { ok: false, error: 'Google Drive Web App URL set nahi hai.' };
    if (!Array.isArray(rawRows) || !rawRows.length) return { ok: false, error: 'Sales Dump khali hai.' };

    const incoming = enrichRowsWithPopName(rawRows);
    const { ym, masterDate, latestDate } = detectDumpMonthKey(incoming);
    const sig = `${masterDate}|${incoming.length}|${latestDate}|${opts?.sourceFile || ''}`;
    if (opts && opts.skipIfSame && sig === lastArchivedSig) return { ok: true, skipped: true };

    // Check existing archive for this month so we ONLY append new dates
    let existingRows = [];
    let targetDateKey = masterDate;
    try {
      const listData = await fetchDriveList(cfg);
      const items = Array.isArray(listData.items) ? listData.items : [];
      const monthItems = items.filter((it) => String(it.date || '').startsWith(ym));
      if (monthItems.length) {
        // Reuse existing latest file date in this month (or masterDate YYYY-MM-01) so ZERO duplicates!
        const masterExists = monthItems.find((it) => it.date === masterDate);
        targetDateKey = masterExists ? masterDate : monthItems[0].date;
        const getRes = await fetch(buildGetUrl(cfg.url, { action: 'get', date: targetDateKey, key: cfg.apiKey || '', _t: Date.now() }));
        const getData = await getRes.json();
        if (getData && getData.ok && Array.isArray(getData.data?.rows)) {
          existingRows = enrichRowsWithPopName(getData.data.rows);
        }
      }
    } catch (_) {}

    const incomingDates = new Set();
    const incomingDateSums = {};
    for (let i = 0; i < incoming.length; i++) {
      const d = rowDateIso(incoming[i]);
      if (d) {
        incomingDates.add(d);
        if (!incomingDateSums[d]) incomingDateSums[d] = { cnt: 0, net: 0, qty: 0 };
        incomingDateSums[d].cnt += 1;
        incomingDateSums[d].net += Number(incoming[i]?.netSale || 0);
        incomingDateSums[d].qty += Number(incoming[i]?.qtyCtn || 0);
      }
    }

    const existingDateSums = {};
    const keptExistingRows = [];
    for (let i = 0; i < existingRows.length; i++) {
      const r = existingRows[i];
      const d = rowDateIso(r);
      if (d) {
        if (!existingDateSums[d]) existingDateSums[d] = { cnt: 0, net: 0, qty: 0 };
        existingDateSums[d].cnt += 1;
        existingDateSums[d].net += Number(r?.netSale || 0);
        existingDateSums[d].qty += Number(r?.qtyCtn || 0);
      }
      if (!d || !incomingDates.has(d)) {
        keptExistingRows.push(r);
      }
    }

    const changedDates = [];
    for (const d of Array.from(incomingDates).sort()) {
      const a = existingDateSums[d];
      const b = incomingDateSums[d];
      if (!a || a.cnt !== b.cnt || Math.abs(a.net - b.net) > 0.01 || Math.abs(a.qty - b.qty) > 0.001) {
        changedDates.push(d);
      }
    }

    // Check if existing rows were missing popName — if so, refresh file with enriched popName
    const needsPopBackfill = existingRows.length > 0 && !existingRows.some((r) => String(r?.popName || '').trim()) && incoming.some((r) => String(r?.popName || '').trim());

    let finalRows;
    let modeLabel = '';
    const diffCount = existingRows.length ? (keptExistingRows.length + incoming.length - existingRows.length) : incoming.length;
    if (!existingRows.length) {
      finalRows = incoming;
      modeLabel = `Initial save (${finalRows.length.toLocaleString()} rows)`;
    } else if (changedDates.length > 0) {
      finalRows = keptExistingRows.concat(incoming);
      const dRange = changedDates.length === 1 ? changedDates[0] : `${changedDates[0]} → ${changedDates[changedDates.length - 1]}`;
      const deltaTxt = diffCount >= 0 ? `+${diffCount.toLocaleString()}` : `${diffCount.toLocaleString()}`;
      modeLabel = `Synced ${changedDates.length} date(s) (${dRange}, ${deltaTxt} rows, canceled cleaned)`;
    } else if (needsPopBackfill) {
      finalRows = keptExistingRows.concat(incoming);
      modeLabel = `Updated POP Names (${finalRows.length.toLocaleString()} rows)`;
    } else {
      lastArchivedSig = sig;
      return { ok: true, upToDate: true, date: targetDateKey, rowCount: existingRows.length, addedCount: 0 };
    }

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'save',
        key: cfg.apiKey || '',
        date: targetDateKey,
        sourceFile: String(opts?.sourceFile || state?.bookingData?.fileName || ''),
        source: String(opts?.source || 'Mayfair Sales Pro (Incremental)'),
        rows: finalRows
      })
    });
    const data = await res.json();
    if (!data || !data.ok) throw new Error(data?.error || 'Drive save failed');

    lastArchivedSig = sig;
    writeCfg({
      ...cfg,
      lastArchivedDate: data.date || targetDateKey,
      lastArchivedAt: new Date().toISOString(),
      folderUrl: data.folderUrl || cfg.folderUrl || ''
    });
    updateSavedLabel();
    return { ...data, addedCount: diffCount, modeLabel };
  }

  window.scheduleSalesDumpAutoArchive = function scheduleSalesDumpAutoArchive(sourceFile) {
    const cfg = readCfg();
    if (!cfg.url) return;
    if (archiveTimer) clearTimeout(archiveTimer);
    archiveTimer = setTimeout(async () => {
      try {
        const rows = state?.bookingData?.salesDumpRows || [];
        if (!rows.length) return;
        const res = await saveSalesDumpToDrive(rows, { sourceFile, skipIfSame: true });
        if (res && res.ok && !res.skipped && !res.upToDate) {
          if (typeof pushNotification === 'function') {
            pushNotification('success', 'Drive Archive Updated', res.modeLabel || `${Number(res.rowCount || 0).toLocaleString()} rows`);
          }
        }
      } catch (err) {
        console.warn('[SalesDumpDriveArchive] auto-save failed:', err);
      }
    }, 2200);
  };

  async function refreshDriveDateList() {
    const cfg = readCfg();
    if (!cfg.url) {
      if ($('sdvSetupCard')) $('sdvSetupCard').style.display = 'block';
      setStatus('Pehle Drive Setup me Apps Script Web App URL save karein.', true);
      return;
    }
    setStatus('Google Drive folder load ho raha hai...', false);
    try {
      const data = await fetchDriveList(cfg);
      driveItems = Array.isArray(data.items) ? data.items : [];
      if (data.folderUrl) {
        writeCfg({ ...cfg, folderUrl: data.folderUrl });
        updateSavedLabel();
      }
      const sel = $('sdvDateSelect');
      if (sel) {
        const prev = sel.value;
        sel.innerHTML = driveItems.length
          ? driveItems.map((it) => `<option value="${it.date}">${it.date} (${Math.max(1, Math.round((it.size || 0) / 1024))} KB)</option>`).join('')
          : '<option value="">— Koi file saved nahi —</option>';
        if (prev && driveItems.some((it) => it.date === prev)) sel.value = prev;
      }
      if (driveItems.length) {
        const target = (sel && sel.value) || driveItems[0].date;
        setStatus(`${driveItems.length} file(s) mili (${data.folderName || 'Drive Folder'}).`, false);
        await loadDriveDumpByDate(target);
      } else {
        setStatus('Folder connected hai — "Save Today\'s Dump Now" dabayein.', false);
      }
    } catch (err) {
      setStatus('Drive error: ' + (err.message || err), true);
    }
  }

  function applyLoadedDumpPayload(payload, labelName) {
    loadedRows = enrichRowsWithPopName(Array.isArray(payload?.rows) ? payload.rows : []);
    loadedColumns = orderColumns(loadedRows);
    colFilters = {};
    sortCol = null;
    sortAsc = true;
    const { minD, maxD } = getMinMaxDate(loadedRows);
    if ($('sdvStartDate')) $('sdvStartDate').value = minD;
    if ($('sdvEndDate')) $('sdvEndDate').value = maxD;
    renderExcelGrid();
    setStatus(`Loaded: ${labelName} (${loadedRows.length.toLocaleString()} rows${minD ? ', ' + minD + ' → ' + maxD : ''})${payload?.sourceFile ? ' • ' + payload.sourceFile : ''}`, false);
  }

  async function loadDriveDumpChunked(cfg, dateStr) {
    let offset = 0;
    const chunkLen = 2500000;
    let totalLen = 0;
    const parts = [];
    while (true) {
      const pct = totalLen > 0 ? Math.min(99, Math.round((offset / totalLen) * 100)) : 0;
      setStatus(`Loading SalesDump_${dateStr}.json... ${pct > 0 ? pct + '%' : 'starting'}`, false);
      const res = await fetch(buildGetUrl(cfg.url, { action: 'get_chunk', date: dateStr, offset, len: chunkLen, key: cfg.apiKey || '', _t: Date.now() }));
      const data = await res.json();
      if (!data || !data.ok) throw new Error(data?.error || 'Chunk load failed');
      totalLen = Number(data.totalLength) || 0;
      parts.push(String(data.chunk || ''));
      if (data.done || !data.chunk || data.nextOffset <= offset) break;
      offset = Number(data.nextOffset) || (offset + chunkLen);
    }
    return JSON.parse(parts.join(''));
  }

  async function loadDriveDumpByDate(dateStr) {
    const cfg = readCfg();
    if (!cfg.url || !dateStr) return;
    setStatus(`Loading SalesDump_${dateStr}.json...`, false);
    closeFilterPopover();
    try {
      const meta = (Array.isArray(driveItems) ? driveItems.find((x) => x.date === dateStr) : null);
      const isLarge = meta && Number(meta.size) > 3500000;
      let payload = null;
      if (isLarge) {
        payload = await loadDriveDumpChunked(cfg, dateStr);
      } else {
        try {
          const res = await fetch(buildGetUrl(cfg.url, { action: 'get', date: dateStr, key: cfg.apiKey || '', _t: Date.now() }));
          const data = await res.json();
          if (!data || !data.ok) throw new Error(data?.error || 'File not found');
          payload = data.data || {};
        } catch (firstErr) {
          payload = await loadDriveDumpChunked(cfg, dateStr);
        }
      }
      applyLoadedDumpPayload(payload, `SalesDump_${dateStr}.json`);
    } catch (err) {
      loadedRows = [];
      loadedColumns = [];
      renderExcelGrid();
      setStatus('Load error: ' + (err.message || err) + ' — "📂 Open Local JSON" se G:\\My Drive file seedha khol sakte hain.', true);
    }
  }

  function escHtml(v) {
    return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function getFilteredRows(excludeColKey) {
    const startD = String($('sdvStartDate')?.value || '').trim();
    const endD = String($('sdvEndDate')?.value || '').trim();
    const q = String($('sdvSearchInput')?.value || '').trim().toLowerCase();

    return loadedRows.filter((r) => {
      if (startD || endD) {
        const rd = rowDateIso(r);
        if (startD && (!rd || rd < startD)) return false;
        if (endD && (!rd || rd > endD)) return false;
      }
      for (const [ck, allowedSet] of Object.entries(colFilters)) {
        if (ck === excludeColKey || !allowedSet) continue;
        const valStr = String(r[ck] ?? '').trim();
        if (!allowedSet.has(valStr)) return false;
      }
      if (q) {
        let hit = false;
        for (let i = 0; i < loadedColumns.length; i++) {
          const v = r[loadedColumns[i]];
          if (v !== null && v !== undefined && String(v).toLowerCase().includes(q)) { hit = true; break; }
        }
        if (!hit) return false;
      }
      return true;
    });
  }

  function closeFilterPopover() {
    const pop = $('sdvFilterPopover');
    if (pop) pop.style.display = 'none';
    activePopoverCol = null;
  }

  function openFilterPopover(colKey, anchorEl) {
    const pop = $('sdvFilterPopover');
    if (!pop) return;
    if (activePopoverCol === colKey && pop.style.display !== 'none') {
      closeFilterPopover();
      return;
    }
    activePopoverCol = colKey;

    const baseRows = getFilteredRows(colKey);
    const counts = new Map();
    for (let i = 0; i < baseRows.length; i++) {
      const v = String(baseRows[i][colKey] ?? '').trim();
      counts.set(v, (counts.get(v) || 0) + 1);
    }
    const uniqueVals = Array.from(counts.keys()).sort((a, b) => {
      const an = Number(a), bn = Number(b);
      if (a !== '' && b !== '' && Number.isFinite(an) && Number.isFinite(bn)) return an - bn;
      return a.localeCompare(b);
    });
    const existingSet = colFilters[colKey] || null;
    const tempSelected = new Set(existingSet ? Array.from(existingSet) : uniqueVals);

    pop.innerHTML = `
      <div class="sdv-fp-title">
        <span>Filter: ${escHtml(niceHeader(colKey))}</span>
        <button type="button" id="sdvFpClose" style="border:none;background:none;font-size:14px;cursor:pointer;color:#475569;">✕</button>
      </div>
      <div class="sdv-fp-sort">
        <button type="button" id="sdvFpSortAsc">↑ Sort A–Z</button>
        <button type="button" id="sdvFpSortDesc">↓ Sort Z–A</button>
      </div>
      <input type="text" id="sdvFpSearch" class="sdv-fp-search" placeholder="Search values..." />
      <label class="sdv-fp-item" style="font-weight:700;padding:2px 4px;border-bottom:1px solid #e2e8f0;">
        <input type="checkbox" id="sdvFpSelectAll" ${tempSelected.size === uniqueVals.length ? 'checked' : ''} />
        <span>(Select All)</span>
        <span class="sdv-fp-cnt">${uniqueVals.length}</span>
      </label>
      <div id="sdvFpList" class="sdv-fp-list"></div>
      <div class="sdv-fp-actions">
        <button type="button" id="sdvFpClear" class="btn btn-secondary btn-sm">Clear</button>
        <button type="button" id="sdvFpApply" class="btn btn-primary btn-sm">OK</button>
      </div>
    `;

    const listEl = $('sdvFpList');
    const searchEl = $('sdvFpSearch');
    const selectAllEl = $('sdvFpSelectAll');

    function renderValList() {
      const sq = String(searchEl.value || '').trim().toLowerCase();
      const filteredVals = sq ? uniqueVals.filter((v) => (v || '(Blank)').toLowerCase().includes(sq)) : uniqueVals;
      const cap = filteredVals.slice(0, 400);
      listEl.innerHTML = cap.map((v) => {
        const checked = tempSelected.has(v) ? 'checked' : '';
        return `<label class="sdv-fp-item"><input type="checkbox" data-fv="${escHtml(v)}" ${checked} /><span title="${escHtml(v || '(Blanks)')}">${escHtml(v || '(Blanks)')}</span><span class="sdv-fp-cnt">${counts.get(v)}</span></label>`;
      }).join('') + (filteredVals.length > cap.length ? `<div style="font-size:10.5px;color:#64748b;padding:4px;">+${filteredVals.length - cap.length} more — search to narrow</div>` : '');

      listEl.querySelectorAll('input[data-fv]').forEach((cb) => {
        cb.addEventListener('change', () => {
          const val = cb.getAttribute('data-fv');
          if (cb.checked) tempSelected.add(val);
          else tempSelected.delete(val);
          selectAllEl.checked = tempSelected.size === uniqueVals.length;
        });
      });
    }
    renderValList();

    searchEl.addEventListener('input', renderValList);
    selectAllEl.addEventListener('change', () => {
      const sq = String(searchEl.value || '').trim().toLowerCase();
      const targetVals = sq ? uniqueVals.filter((v) => (v || '(Blank)').toLowerCase().includes(sq)) : uniqueVals;
      if (selectAllEl.checked) targetVals.forEach((v) => tempSelected.add(v));
      else targetVals.forEach((v) => tempSelected.delete(v));
      renderValList();
    });
    $('sdvFpSortAsc').addEventListener('click', () => { sortCol = colKey; sortAsc = true; closeFilterPopover(); renderExcelGrid(); });
    $('sdvFpSortDesc').addEventListener('click', () => { sortCol = colKey; sortAsc = false; closeFilterPopover(); renderExcelGrid(); });
    $('sdvFpClose').addEventListener('click', closeFilterPopover);
    $('sdvFpClear').addEventListener('click', () => { delete colFilters[colKey]; closeFilterPopover(); renderExcelGrid(); });
    $('sdvFpApply').addEventListener('click', () => {
      if (tempSelected.size === uniqueVals.length) delete colFilters[colKey];
      else colFilters[colKey] = new Set(tempSelected);
      closeFilterPopover();
      renderExcelGrid();
    });

    const rect = anchorEl.getBoundingClientRect();
    pop.style.display = 'flex';
    const left = Math.min(Math.max(8, rect.left - 180), window.innerWidth - 270);
    const top = Math.min(rect.bottom + 4, window.innerHeight - 375);
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
    setTimeout(() => searchEl?.focus(), 20);
  }

  function renderExcelGrid() {
    const head = $('sdvExcelHead');
    const body = $('sdvExcelBody');
    if (!head || !body) return;

    let rows = getFilteredRows(null);
    if (sortCol) {
      const c = sortCol;
      rows = rows.slice().sort((a, b) => {
        const av = a[c], bv = b[c];
        const an = Number(av), bn = Number(bv);
        if (Number.isFinite(an) && Number.isFinite(bn) && av !== '' && bv !== '') {
          return sortAsc ? an - bn : bn - an;
        }
        return sortAsc
          ? String(av ?? '').localeCompare(String(bv ?? ''))
          : String(bv ?? '').localeCompare(String(av ?? ''));
      });
    }
    lastFilteredRows = rows;

    let sumQty = 0, sumVal = 0;
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      sumQty += Number(r.qtyCtn ?? r.ctn ?? 0) || 0;
      sumVal += Number(r.netSale ?? r.netValue ?? r.amount ?? r.grossValue ?? r.value ?? 0) || 0;
    }
    const activeFilterCount = Object.keys(colFilters).length;
    if ($('sdvMetaRows')) $('sdvMetaRows').textContent = `Rows: ${rows.length.toLocaleString()} / ${loadedRows.length.toLocaleString()}${activeFilterCount ? ` (${activeFilterCount} filter)` : ''}`;
    if ($('sdvMetaQty')) $('sdvMetaQty').textContent = `Qty (CTN): ${sumQty.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
    if ($('sdvMetaVal')) $('sdvMetaVal').textContent = `Net Sale: ${sumVal.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;

    if (!loadedColumns.length) {
      head.innerHTML = '';
      body.innerHTML = '<tr><td style="padding:28px;text-align:center;color:#64748b;font-weight:600;">Koi Sales Dump load nahi hai.</td></tr>';
      return;
    }

    const letters = `<tr class="sdv-col-letters"><th class="sdv-corner"></th>` +
      loadedColumns.map((_, i) => `<th>${colLetter(i)}</th>`).join('') + '</tr>';
    const headers = `<tr class="sdv-col-headers"><th class="sdv-corner">#</th>` +
      loadedColumns.map((k) => {
        const arrow = sortCol === k ? (sortAsc ? ' ▲' : ' ▼') : '';
        const isActive = Boolean(colFilters[k]);
        return `<th><div class="sdv-th-inner"><span class="sdv-th-label" data-sdv-sort="${escHtml(k)}">${escHtml(niceHeader(k))}${arrow}</span><button type="button" class="sdv-filter-btn${isActive ? ' active' : ''}" data-sdv-filter="${escHtml(k)}" title="Filter ${escHtml(niceHeader(k))}">▼</button></div></th>`;
      }).join('') + '</tr>';
    head.innerHTML = letters + headers;

    head.querySelectorAll('[data-sdv-sort]').forEach((el) => {
      el.addEventListener('click', () => {
        const c = el.getAttribute('data-sdv-sort');
        if (sortCol === c) sortAsc = !sortAsc;
        else { sortCol = c; sortAsc = true; }
        renderExcelGrid();
      });
    });
    head.querySelectorAll('[data-sdv-filter]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openFilterPopover(btn.getAttribute('data-sdv-filter'), btn);
      });
    });

    if (!rows.length) {
      body.innerHTML = `<tr><td colspan="${loadedColumns.length + 1}" style="padding:28px;text-align:center;color:#64748b;font-weight:600;">Selected date range / filters me koi row nahi mili.</td></tr>`;
      return;
    }

    const limRaw = String($('sdvRowLimit')?.value || '500');
    const slice = limRaw === 'all' ? rows : rows.slice(0, Number(limRaw) || 500);
    const htmlRows = [];
    for (let i = 0; i < slice.length; i++) {
      const r = slice[i];
      let tds = `<td class="sdv-rownum">${i + 1}</td>`;
      for (let j = 0; j < loadedColumns.length; j++) {
        const v = r[loadedColumns[j]];
        const isNum = typeof v === 'number' && Number.isFinite(v);
        const disp = isNum ? v.toLocaleString(undefined, { maximumFractionDigits: 2 }) : escHtml(v ?? '');
        tds += isNum ? `<td class="sdv-num">${disp}</td>` : `<td>${disp}</td>`;
      }
      htmlRows.push(`<tr>${tds}</tr>`);
    }
    if (rows.length > slice.length) {
      htmlRows.push(`<tr><td colspan="${loadedColumns.length + 1}" style="padding:10px;text-align:center;font-weight:700;color:#475569;background:#f1f5f9;">Showing first ${slice.length.toLocaleString()} of ${rows.length.toLocaleString()} rows — "Show All" select karein.</td></tr>`);
    }
    body.innerHTML = htmlRows.join('');
  }

  async function ensureSdvSheetJs() {
    if (window.XLSX && window.XLSX.utils && window.XLSX.writeFile) return true;
    const cdns = [
      'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js',
      'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'
    ];
    for (const src of cdns) {
      try {
        await new Promise((resolve, reject) => {
          const s = document.createElement('script');
          s.src = src;
          s.async = true;
          s.onload = () => resolve(true);
          s.onerror = () => reject(new Error('CDN failed'));
          document.head.appendChild(s);
        });
        if (window.XLSX && window.XLSX.utils && window.XLSX.writeFile) return true;
      } catch (_) {}
    }
    return false;
  }

  async function exportCurrentDriveDumpExcel() {
    const expRows = lastFilteredRows.length ? lastFilteredRows : loadedRows;
    if (!expRows.length) {
      setStatus('Export ke liye pehle koi date load karein.', true);
      return;
    }
    const sD = $('sdvStartDate')?.value || '';
    const eD = $('sdvEndDate')?.value || '';
    const tag = (sD && eD) ? (sD === eD ? sD : `${sD}_to_${eD}`) : todayIso();
    const cols = loadedColumns.length ? loadedColumns : orderColumns(expRows);
    const headers = cols.map((k) => niceHeader(k));

    setStatus('Excel file ready ho rahi hai...', false);
    const hasXlsx = await ensureSdvSheetJs();
    if (hasXlsx) {
      const aoa = [headers];
      for (let i = 0; i < expRows.length; i++) {
        const r = expRows[i];
        aoa.push(cols.map((k) => (r[k] !== undefined && r[k] !== null ? r[k] : '')));
      }
      const ws = window.XLSX.utils.aoa_to_sheet(aoa);
      ws['!cols'] = cols.map((k) => ({ wch: k === 'sku' ? 34 : (k === 'popName' ? 28 : (k === 'dsr' ? 26 : 14)) }));
      const wb = window.XLSX.utils.book_new();
      window.XLSX.utils.book_append_sheet(wb, ws, 'SalesDump');
      window.XLSX.writeFile(wb, `SalesDump_${tag}.xlsx`);
      setStatus(`✅ Downloaded SalesDump_${tag}.xlsx (${expRows.length.toLocaleString()} rows)`, false);
      return;
    }

    // Fallback: Desktop native styled Excel IPC if available
    if (window.api && typeof window.api.exportStyledTableExcel === 'function') {
      try {
        const bodyRows = expRows.map((r) => cols.map((k) => (r[k] !== undefined && r[k] !== null ? r[k] : '')));
        const res = await window.api.exportStyledTableExcel({
          fileName: `SalesDump_${tag}.xlsx`,
          sheetName: 'SalesDump',
          title: `Sales Dump (${tag})`,
          headers,
          rows: bodyRows
        });
        if (res && res.ok) {
          setStatus(`✅ Downloaded SalesDump_${tag}.xlsx (${expRows.length.toLocaleString()} rows)`, false);
          return;
        }
      } catch (_) {}
    }

    // Last-resort offline CSV download (opens directly in Excel)
    const csvEsc = (v) => {
      const s = String(v ?? '');
      return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const lines = [headers.map(csvEsc).join(',')];
    for (let i = 0; i < expRows.length; i++) {
      const r = expRows[i];
      lines.push(cols.map((k) => csvEsc(r[k])).join(','));
    }
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `SalesDump_${tag}.csv`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    setStatus(`✅ Downloaded SalesDump_${tag}.csv (${expRows.length.toLocaleString()} rows — Excel me khulega)`, false);
  }

  function openSalesDumpView() {
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
    $('tab-salesdumpview')?.classList.add('active');
    const cfg = readCfg();
    if ($('sdvScriptUrlInput')) $('sdvScriptUrlInput').value = cfg.url || '';
    if ($('sdvApiKeyInput')) $('sdvApiKeyInput').value = cfg.apiKey || '';
    updateSavedLabel();
    if ($('sdvSetupCard')) $('sdvSetupCard').style.display = cfg.url ? 'none' : 'block';
    if (cfg.url && !driveItems.length) refreshDriveDateList();
  }

  function bindEvents() {
    $('btnOpenSalesDumpView')?.addEventListener('click', openSalesDumpView);
    $('btnSdvBackToPortals')?.addEventListener('click', () => {
      closeFilterPopover();
      document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
      document.querySelector('.tab-btn[data-tab="autosync"]')?.classList.add('active');
      $('tab-autosync')?.classList.add('active');
      if (typeof renderPortalsTab === 'function') renderPortalsTab();
    });
    $('btnSdvToggleSetup')?.addEventListener('click', () => {
      const card = $('sdvSetupCard');
      if (card) card.style.display = card.style.display === 'none' ? 'block' : 'none';
    });
    $('btnSdvSaveConfig')?.addEventListener('click', () => {
      const url = String($('sdvScriptUrlInput')?.value || '').trim();
      const apiKey = String($('sdvApiKeyInput')?.value || '').trim();
      if (!url || !url.startsWith('https://')) {
        setStatus('Valid https://script.google.com/macros/s/.../exec URL darj karein.', true);
        return;
      }
      const cur = readCfg();
      writeCfg({ ...cur, url, apiKey });
      if ($('sdvSetupStatus')) $('sdvSetupStatus').textContent = '✅ Saved! Folder connect ho raha hai...';
      refreshDriveDateList();
    });
    $('btnSdvCopyGs')?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(GS_TEMPLATE);
        if ($('sdvSetupStatus')) $('sdvSetupStatus').textContent = '✅ Apps Script code copy ho gaya — script.google.com me paste karein!';
        if (typeof showToast === 'function') showToast('Apps Script Code Copied!');
      } catch (_) {
        setStatus('Copy nahi ho saka — attached SalesDump_Drive_Archive.gs file use karein.', true);
      }
    });
    $('btnSdvRefreshList')?.addEventListener('click', refreshDriveDateList);
    $('btnSdvOpenLocal')?.addEventListener('click', () => {
      $('sdvLocalFileInput')?.click();
    });
    $('sdvLocalFileInput')?.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      setStatus(`Reading ${file.name}...`, false);
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        const payload = Array.isArray(parsed) ? { rows: parsed } : (parsed.data && Array.isArray(parsed.data.rows) ? parsed.data : parsed);
        applyLoadedDumpPayload(payload, file.name);
      } catch (err) {
        setStatus('Local JSON error: ' + (err.message || err), true);
      } finally {
        e.target.value = '';
      }
    });
    $('sdvDateSelect')?.addEventListener('change', (e) => {
      const v = e.target.value;
      if (v) loadDriveDumpByDate(v);
    });
    $('sdvStartDate')?.addEventListener('change', () => renderExcelGrid());
    $('sdvEndDate')?.addEventListener('change', () => renderExcelGrid());
    $('btnSdvClearFilters')?.addEventListener('click', () => {
      colFilters = {};
      sortCol = null;
      sortAsc = true;
      if ($('sdvSearchInput')) $('sdvSearchInput').value = '';
      const { minD, maxD } = getMinMaxDate(loadedRows);
      if ($('sdvStartDate')) $('sdvStartDate').value = minD;
      if ($('sdvEndDate')) $('sdvEndDate').value = maxD;
      closeFilterPopover();
      renderExcelGrid();
    });
    $('btnSdvSaveNow')?.addEventListener('click', async () => {
      const rows = state?.bookingData?.salesDumpRows || [];
      if (!rows.length) {
        setStatus('Current app me Sales Dump khali hai — pehle Sales Dump import karein.', true);
        return;
      }
      setStatus(`Checking & merging ${rows.length.toLocaleString()} rows with Google Drive...`, false);
      try {
        const res = await saveSalesDumpToDrive(rows, { sourceFile: state?.bookingData?.fileName || 'Manual Save' });
        if (res && res.upToDate) {
          setStatus(`✓ Drive already up-to-date (${Number(res.rowCount || 0).toLocaleString()} rows) — koi nayi date nahi thi.`, false);
        } else if (res && res.ok) {
          setStatus(`✅ Synced: ${res.modeLabel || (res.rowCount + ' rows')}`, false);
          await refreshDriveDateList();
        }
      } catch (err) {
        setStatus('Save error: ' + (err.message || err), true);
      }
    });
    $('sdvSearchInput')?.addEventListener('input', () => renderExcelGrid());
    $('sdvRowLimit')?.addEventListener('change', () => renderExcelGrid());
    $('btnSdvExportXlsx')?.addEventListener('click', exportCurrentDriveDumpExcel);

    document.addEventListener('click', (e) => {
      const pop = $('sdvFilterPopover');
      if (pop && pop.style.display !== 'none' && !pop.contains(e.target) && !e.target.closest('[data-sdv-filter]')) {
        closeFilterPopover();
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindEvents);
  else bindEvents();
})();

// =========================================================================
// SKU/BILL LM+1 ACTION TRACKER (KPI's Report Sub-View)
// =========================================================================
let __spbLastSmsText = '';
let __spbViewMode = 'summary'; // 'summary' | 'tracker'
let __spbEventsBound = false;

function setKpiSubView(mode) {
  __spbViewMode = mode === 'tracker' ? 'tracker' : 'summary';
  const sumPane = $('kpiSummaryPane');
  const trkPane = $('kpiSpbTrackerPane');
  const btnSum = $('btnKpiViewSummary');
  const btnTrk = $('btnKpiViewSpbTracker');
  if (sumPane) sumPane.style.display = __spbViewMode === 'summary' ? '' : 'none';
  if (trkPane) trkPane.style.display = __spbViewMode === 'tracker' ? '' : 'none';
  if (btnSum) btnSum.className = __spbViewMode === 'summary' ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm';
  if (btnTrk) btnTrk.className = __spbViewMode === 'tracker' ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm';
  if (__spbViewMode === 'tracker') renderSpbActionTracker();
}

function bindSpbTrackerEvents() {
  if (__spbEventsBound) return;
  const btnSum = $('btnKpiViewSummary');
  const btnTrk = $('btnKpiViewSpbTracker');
  if (!btnSum || !btnTrk) return;
  __spbEventsBound = true;
  btnSum.addEventListener('click', () => setKpiSubView('summary'));
  btnTrk.addEventListener('click', () => setKpiSubView('tracker'));
  ['spbDsrFilter', 'spbSectionFilter', 'spbTargetMode', 'spbStatusFilter', 'spbDaysLeft', 'spbBasisMode'].forEach((id) => {
    const el = $(id);
    if (el) el.addEventListener('change', () => renderSpbActionTracker());
  });
  const sEl = $('spbSearchInput');
  if (sEl) sEl.addEventListener('input', () => renderSpbActionTracker());
  const dEl = $('spbDaysLeft');
  if (dEl) dEl.addEventListener('input', () => renderSpbActionTracker());
  const cBtn = $('btnCopySpbSms');
  if (cBtn) {
    cBtn.addEventListener('click', async () => {
      if (!__spbLastSmsText) {
        showToast('Pehle DSR select karein.');
        return;
      }
      try {
        if (window.MayfairUiBridge?.copyText) {
          window.MayfairUiBridge.copyText(__spbLastSmsText, 'DSR SKU/Bill Plan');
        } else if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(__spbLastSmsText);
          showToast('DSR SKU/Bill Plan SMS copied!');
        } else {
          const ta = document.createElement('textarea');
          ta.value = __spbLastSmsText;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          ta.remove();
          showToast('DSR SKU/Bill Plan SMS copied!');
        }
      } catch (e) {
        showToast('Copy failed: ' + (e.message || e));
      }
    });
  }
}

function renderSpbActionTracker() {
  bindSpbTrackerEvents();
  const body = $('spbTrackerBody');
  const dsrSel = $('spbDsrFilter');
  const secSel = $('spbSectionFilter');
  if (!body || !dsrSel || !secSel) return;

  const outletRows = state.bookingData?.outletRows || [];
  const salesDumpRows = state.bookingData?.salesDumpRows || [];
  const lmSalesDumpRows = state.bookingData?.lmSalesDumpRows || [];
  const divFilter = $('kpiDivisionFilter')?.value || 'ALL';
  const brandFilter = $('kpiBrandFilter')?.value || 'ALL';
  const skuFilter = $('kpiSkuFilter')?.value || 'ALL';
  const boost = Number($('spbTargetMode')?.value || 1.0);
  const statusFilter = $('spbStatusFilter')?.value || 'ALL';
  const query = ($('spbSearchInput')?.value || '').trim().toLowerCase();

  let cmYm = '';
  for (const r of salesDumpRows) {
    if (r.fullDate && r.fullDate.slice(0, 7) > cmYm) cmYm = r.fullDate.slice(0, 7);
  }
  let lmYm = '';
  if (cmYm) {
    const [yy, mm] = cmYm.split('-').map(Number);
    const prevDate = new Date(yy, mm - 2, 1);
    lmYm = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;
  }
  const cmPeriodRows = cmYm ? salesDumpRows.filter((r) => (r.fullDate || '').startsWith(cmYm)) : salesDumpRows;
  const lmPeriodRows = lmSalesDumpRows.length > 0
    ? lmSalesDumpRows
    : (lmYm ? salesDumpRows.filter((r) => (r.fullDate || '').startsWith(lmYm)) : []);

  const tsoSelVal = $('kpiTsoFilter')?.value || 'ALL TSO';
  const spbIsAllowedDsr = (mapped, raw) => {
    if (!tsoSelVal || tsoSelVal === 'ALL TSO' || tsoSelVal === 'ALL') return true;
    const allowed = typeof getAllowedDsrsForTso === 'function' ? getAllowedDsrsForTso(tsoSelVal) : null;
    if (!allowed || !allowed.size) return true;
    return allowed.has(mapped) || allowed.has(raw) || allowed.has(cleanZeroDsrName(mapped));
  };

  // Build DSR list from outlets + dumps
  const dsrSet = new Set();
  for (const r of outletRows) {
    const m = mapKpiDsrName(r.dsr) || r.dsr;
    if (m && spbIsAllowedDsr(m, r.dsr)) dsrSet.add(m);
  }
  for (const r of cmPeriodRows) {
    const m = mapKpiDsrName(r.dsr) || r.dsr;
    if (m && spbIsAllowedDsr(m, r.dsr)) dsrSet.add(m);
  }
  if (dsrSet.size === 0) {
    for (const r of outletRows) { const m = mapKpiDsrName(r.dsr) || r.dsr; if (m) dsrSet.add(m); }
    for (const r of cmPeriodRows) { const m = mapKpiDsrName(r.dsr) || r.dsr; if (m) dsrSet.add(m); }
  }
  const dsrs = Array.from(dsrSet).sort();
  const prevDsr = dsrSel.value;
  dsrSel.innerHTML = '';
  dsrs.forEach((d) => {
    const opt = document.createElement('option');
    opt.value = d;
    opt.textContent = d;
    dsrSel.appendChild(opt);
  });
  const selectedDsr = dsrs.includes(prevDsr) ? prevDsr : (dsrs[0] || '');
  if (selectedDsr) dsrSel.value = selectedDsr;

  if (!selectedDsr) {
    body.innerHTML = '<tr><td colspan="8" style="text-align:center;padding:18px;">Koi DSR data nahi mila — Outlet List aur Sales Dump upload karein.</td></tr>';
    __spbLastSmsText = '';
    return;
  }

  // Shops & Sections for selected DSR
  const shopMap = new Map();
  const secSet = new Set();
  for (const r of outletRows) {
    const m = mapKpiDsrName(r.dsr) || r.dsr;
    if (m !== selectedDsr) continue;
    const rawCode = String(r.popCode || r.popLongCode || '').trim();
    const pop = standardizePop(rawCode);
    if (!pop || shopMap.has(pop)) continue;
    const sec = String(r.section || '').trim() || 'Unassigned';
    secSet.add(sec);
    shopMap.set(pop, {
      pop,
      rawCode: rawCode || pop,
      popName: String(r.popName || '').trim() || pop,
      section: sec,
      cmSkus: new Set(),
      lmSkus: new Set(),
      cmBills: new Set(),
      lmBills: new Set()
    });
  }

  const sections = Array.from(secSet).sort();
  const prevSec = secSel.value || 'ALL';
  secSel.innerHTML = '<option value="ALL">All Sections</option>';
  sections.forEach((s) => {
    const opt = document.createElement('option');
    opt.value = s;
    opt.textContent = s;
    secSel.appendChild(opt);
  });
  const selectedSec = sections.includes(prevSec) ? prevSec : 'ALL';
  secSel.value = selectedSec;

  // Aggregate CM & LM SKU/Bill for selected DSR + global route hot SKUs
  const dsrCmBills = new Set();
  const dsrCmLines = new Set();
  const dsrCmDates = new Set();
  const dsrLmBills = new Set();
  const dsrLmLines = new Set();
  const hotSkuShops = new Map(); // sku -> Set(pop)

  const passFilters = (r) => {
    if (!r.dsr || !r.pop || (r.qtyCtn || 0) <= 0) return false;
    if (divFilter !== 'ALL' && (r.division || '').toUpperCase() !== divFilter) return false;
    if (brandFilter !== 'ALL' && r.brand !== brandFilter) return false;
    if (skuFilter !== 'ALL' && r.sku !== skuFilter) return false;
    return (mapKpiDsrName(r.dsr) || r.dsr) === selectedDsr;
  };

  for (const r of cmPeriodRows) {
    if (!passFilters(r)) continue;
    const pop = standardizePop(r.pop);
    const dt = (r.fullDate || '').slice(0, 10);
    const invKey = String(r.invoiceNo || '').trim();
    const billKey = invKey ? `INV|${invKey}` : `${pop}|${dt}`;
    dsrCmBills.add(billKey);
    if (dt) dsrCmDates.add(dt);
    if (r.sku) {
      dsrCmLines.add(`${billKey}|${r.sku}`);
      if (!hotSkuShops.has(r.sku)) hotSkuShops.set(r.sku, new Set());
      hotSkuShops.get(r.sku).add(pop);
    }
    if (!shopMap.has(pop)) {
      shopMap.set(pop, {
        pop,
        rawCode: String(r.pop).trim(),
        popName: String(r.popName || r.shopName || r.pop).trim(),
        section: 'Outside PJP',
        cmSkus: new Set(),
        lmSkus: new Set(),
        cmBills: new Set(),
        lmBills: new Set()
      });
    }
    const s = shopMap.get(pop);
    s.cmBills.add(billKey);
    if (r.sku) s.cmSkus.add(r.sku);
  }

  for (const r of lmPeriodRows) {
    if (!passFilters(r)) continue;
    const pop = standardizePop(r.pop);
    const dt = (r.fullDate || '').slice(0, 10);
    const invKey = String(r.invoiceNo || '').trim();
    const billKey = invKey ? `INV|${invKey}` : `${pop}|${dt}`;
    dsrLmBills.add(billKey);
    if (r.sku) dsrLmLines.add(`${billKey}|${r.sku}`);
    if (shopMap.has(pop)) {
      const s = shopMap.get(pop);
      s.lmBills.add(billKey);
      if (r.sku) s.lmSkus.add(r.sku);
    }
  }

  const lmBillsCount = dsrLmBills.size;
  const lmLinesCount = dsrLmLines.size;
  const cmBillsCount = dsrCmBills.size;
  const cmLinesCount = dsrCmLines.size;

  const lmSpb = lmBillsCount > 0 ? lmLinesCount / lmBillsCount : 0;
  const cmSpb = cmBillsCount > 0 ? cmLinesCount / cmBillsCount : 0;
  const targetSpb = lmSpb + boost;
  const gapSpb = cmSpb - targetSpb;

  // Ranked fast-moving SKUs in this DSR route
  const hotSkusRanked = Array.from(hotSkuShops.entries())
    .sort((a, b) => b[1].size - a[1].size)
    .map(([sku]) => sku);

  // Filter shops by Section
  const secShops = Array.from(shopMap.values()).filter((s) =>
    selectedSec === 'ALL' ? s.section !== 'Outside PJP' : s.section === selectedSec
  );
  const daysLeft = Math.max(1, Math.min(31, Math.floor(Number($('spbDaysLeft')?.value) || 1)));
  const basisMode = $('spbBasisMode')?.value || 'AVG';
  const avgDailyBills = dsrCmDates.size > 0 ? Math.max(1, Math.round(cmBillsCount / dsrCmDates.size)) : secShops.length;
  const billsPerDay = basisMode === 'SHOPS' ? secShops.length : avgDailyBills;
  const basisLabel = basisMode === 'SHOPS' ? 'shops' : 'avg bills';
  const estTotalFutureBills = billsPerDay * daysLeft;
  const totalLinesNeeded = Math.max(0, Math.ceil(targetSpb * (cmBillsCount + estTotalFutureBills) - cmLinesCount));
  const avgNeedToday = estTotalFutureBills > 0 ? Math.max(targetSpb, totalLinesNeeded / estTotalFutureBills) : targetSpb;

  // Build rows with smart SKU recommendations
  let weakCount = 0;
  let zeroCount = 0;
  const computedRows = secShops.map((s) => {
    const lmCnt = s.lmSkus.size;
    const cmCnt = s.cmSkus.size;
    const needCnt = Math.max(0, Math.ceil(targetSpb - cmCnt));
    let status = 'HIT';
    if (cmCnt === 0) { status = 'ZERO'; zeroCount++; }
    else if (needCnt >= 3) { status = 'WEAK'; weakCount++; }
    else if (needCnt >= 1) { status = 'CLOSE'; }

    // Recommended SKUs: first LM SKUs not yet bought in CM, then Hot route SKUs
    const lmMissing = Array.from(s.lmSkus).filter((sku) => !s.cmSkus.has(sku));
    const hotMissing = hotSkusRanked.filter((sku) => !s.cmSkus.has(sku) && !s.lmSkus.has(sku));
    const recs = [];
    for (const sku of lmMissing) {
      recs.push({ sku, kind: 'LM' });
    }
    for (const sku of hotMissing) {
      recs.push({ sku, kind: 'Hot' });
    }
    return { ...s, lmCnt, cmCnt, needCnt, status, recs, cmSkuList: Array.from(s.cmSkus).sort() };
  });

  // Sort: highest need & LM opportunities first
  computedRows.sort((a, b) => {
    if (b.needCnt !== a.needCnt) return b.needCnt - a.needCnt;
    return b.lmCnt - a.lmCnt;
  });

  // Update KPI Cards
  if ($('spbKpiLm')) $('spbKpiLm').textContent = lmSpb.toFixed(2);
  if ($('spbKpiLmMeta')) $('spbKpiLmMeta').textContent = `${lmLinesCount} lines / ${lmBillsCount} bills`;
  if ($('spbKpiTarget')) $('spbKpiTarget').textContent = targetSpb.toFixed(2);
  if ($('spbKpiRuleMeta')) $('spbKpiRuleMeta').textContent = `LM + ${boost.toFixed(1)} Rule`;
  if ($('spbKpiCm')) {
    $('spbKpiCm').textContent = cmSpb.toFixed(2);
    $('spbKpiCm').style.color = cmSpb >= targetSpb ? 'var(--green-text,#15803d)' : 'var(--red-text,#b91c1c)';
  }
  if ($('spbKpiCmMeta')) $('spbKpiCmMeta').textContent = `${cmLinesCount} lines / ${cmBillsCount} bills`;
  if ($('spbKpiGap')) {
    $('spbKpiGap').textContent = (gapSpb >= 0 ? '+' : '') + gapSpb.toFixed(2);
    $('spbKpiGap').style.color = gapSpb >= 0 ? 'var(--green-text,#15803d)' : 'var(--red-text,#b91c1c)';
  }
  if ($('spbKpiGapLines')) $('spbKpiGapLines').textContent = totalLinesNeeded > 0 ? `+${totalLinesNeeded} SKU lines needed` : 'Target Achieved!';
  if ($('spbKpiShops')) $('spbKpiShops').textContent = String(secShops.length);
  if ($('spbKpiWeakCount')) $('spbKpiWeakCount').textContent = `${weakCount} weak / ${zeroCount} zero CM`;
  if ($('spbKpiTodayNeed')) $('spbKpiTodayNeed').textContent = `${avgNeedToday.toFixed(1)}`;
  if ($('spbKpiTodaySub')) $('spbKpiTodaySub').textContent = `${daysLeft} day(s) × ${billsPerDay} ${basisLabel} = ${estTotalFutureBills} bills`;
  if ($('spbTableBanner')) {
    $('spbTableBanner').textContent = `🎯 ${selectedDsr} | Section: ${selectedSec} | Target: ${targetSpb.toFixed(2)} SKU/Bill (LM ${lmSpb.toFixed(2)} + ${boost.toFixed(1)})`;
  }

  // Apply UI status & search filter
  const visible = computedRows.filter((r) => {
    if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
    if (query) {
      const hay = `${r.popName} ${r.rawCode} ${r.section} ${(r.cmSkuList || []).join(' ')} ${r.recs.map((x) => x.sku).join(' ')}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  const esc = (t) => String(t || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  if (visible.length === 0) {
    body.innerHTML = '<tr><td colspan="8" style="text-align:center;padding:18px;">Is filter ke mutabiq koi shop nahi mili.</td></tr>';
  } else {
    const cap = visible.slice(0, 180);
    body.innerHTML = cap.map((r) => {
      const badge = r.status === 'HIT'
        ? '<span style="background:#dcfce7;color:#166534;padding:2px 7px;border-radius:10px;font-weight:700;font-size:11px;">🟢 Hit</span>'
        : r.status === 'CLOSE'
          ? '<span style="background:#fef9c3;color:#854d0e;padding:2px 7px;border-radius:10px;font-weight:700;font-size:11px;">🟡 Close</span>'
          : r.status === 'ZERO'
            ? '<span style="background:#fee2e2;color:#991b1b;padding:2px 7px;border-radius:10px;font-weight:700;font-size:11px;">⚪ Zero CM</span>'
            : '<span style="background:#fee2e2;color:#b91c1c;padding:2px 7px;border-radius:10px;font-weight:700;font-size:11px;">🔴 Weak</span>';
      const pillHtml = (x) => `<span style="display:inline-block;margin:2px 3px 2px 0;padding:2px 6px;border-radius:6px;font-size:10.5px;font-weight:700;background:${x.kind === 'LM' ? '#dbeafe' : '#f3e8ff'};color:${x.kind === 'LM' ? '#1e40af' : '#6b21a8'};">${x.kind}: ${esc(x.sku)}</span>`;
      const showLimit = 5;
      const headRecs = r.recs.slice(0, showLimit);
      const restRecs = r.recs.slice(showLimit);
      const pills = r.recs.length > 0
        ? headRecs.map(pillHtml).join('')
          + (restRecs.length > 0
            ? `<span class="spb-extra-wrap" style="display:none;">${restRecs.map(pillHtml).join('')}</span>`
              + `<button type="button" onclick="var w=this.previousElementSibling;var open=w.style.display!=='none';w.style.display=open?'none':'inline';this.textContent=open?'+${restRecs.length} more (Show All)':'Show Less';" style="display:inline-block;margin:2px 3px 2px 0;padding:2px 7px;border-radius:6px;font-size:10.5px;font-weight:800;background:#0f766e;color:#fff;border:none;cursor:pointer;">+${restRecs.length} more (Show All)</button>`
            : '')
        : '<span style="color:var(--text-muted,#64748b);font-size:11px;">All route SKUs covered</span>';
      const cmList = r.cmSkuList || [];
      const cmShow = cmList.slice(0, 6);
      const cmMore = cmList.length - cmShow.length;
      const cmPills = cmList.length > 0
        ? cmShow.map((sk) => `<span style="display:inline-block;margin:2px 3px 2px 0;padding:2px 6px;border-radius:6px;font-size:10.5px;font-weight:700;background:#dcfce7;color:#166534;">✓ ${esc(sk)}</span>`).join('')
          + (cmMore > 0 ? `<span style="display:none;">${cmList.slice(6).map((sk) => `<span style="display:inline-block;margin:2px 3px 2px 0;padding:2px 6px;border-radius:6px;font-size:10.5px;font-weight:700;background:#dcfce7;color:#166534;">✓ ${esc(sk)}</span>`).join('')}</span><button type="button" onclick="var w=this.previousElementSibling;var open=w.style.display!=='none';w.style.display=open?'none':'inline';this.textContent=open?'+${cmMore} more':'Show Less';" style="display:inline-block;margin:2px 3px 2px 0;padding:2px 7px;border-radius:6px;font-size:10.5px;font-weight:800;background:#cbd5e1;color:#0f172a;border:none;cursor:pointer;">+${cmMore} more</button>` : '')
        : '<span style="color:var(--text-muted,#64748b);font-size:11px;">No CM billing yet</span>';
      return `<tr>
        <td class="left"><strong>${esc(r.popName)}</strong><div style="font-size:10.5px;color:var(--text-muted,#64748b);">${esc(r.rawCode)}</div></td>
        <td>${esc(r.section)}</td>
        <td>${r.lmCnt}</td>
        <td><strong>${r.cmCnt}</strong></td>
        <td style="font-weight:800;color:${r.needCnt > 0 ? '#b91c1c' : '#15803d'};">${r.needCnt > 0 ? `+${r.needCnt}` : '0'}</td>
        <td>${badge}</td>
        <td class="left" style="max-width:290px;white-space:normal;">${cmPills}</td>
        <td class="left" style="max-width:310px;white-space:normal;">${pills}</td>
      </tr>`;
    }).join('');
    if (visible.length > cap.length) {
      body.innerHTML += `<tr><td colspan="8" style="text-align:center;font-size:11.5px;color:var(--text-muted,#64748b);padding:8px;">Showing top ${cap.length} of ${visible.length} shops — Section ya Search filter se narrow karein.</td></tr>`;
    }
  }

  // Build WhatsApp-ready DSR SMS
  const topLines = computedRows.filter((r) => r.needCnt > 0).slice(0, 8).map((r, idx) =>
    `${idx + 1}. ${r.popName} (Need +${r.needCnt}) → ${r.recs.slice(0, 3).map((x) => x.sku).join(', ') || 'Add extra SKU'}`
  );
  __spbLastSmsText = [
    `*SKU/Bill LM+${boost.toFixed(1)} Plan — ${selectedDsr}*`,
    `Section: ${selectedSec} (${secShops.length} shops)`,
    `LM: ${lmSpb.toFixed(2)} | Target: ${targetSpb.toFixed(2)} | CM: ${cmSpb.toFixed(2)}`,
    `Target (${daysLeft} din × ${billsPerDay} ${basisLabel}): *${avgNeedToday.toFixed(1)} SKUs/bill*`,
    '',
    '*Top Focus Shops:*',
    ...(topLines.length ? topLines : ['Sab shops on target hain!'])
  ].join('\n');
}

/* Topbar Center Live Date Badge */
(function initTopbarDateBadge() {
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  function updateTopbarDate() {
    const el = document.getElementById('topbarDateText');
    if (!el) return;
    const now = new Date();
    const d = now.getDate();
    const m = MONTHS[now.getMonth()];
    const y = now.getFullYear();
    const w = DAYS[now.getDay()];
    el.textContent = `${d} ${m} ${y} ${w}`;
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', updateTopbarDate, { once: true });
  } else {
    updateTopbarDate();
  }
  function updateTopbarClock() {
    const el = document.getElementById('topbarClockText');
    if (!el) return;
    const now = new Date();
    let h = now.getHours();
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    const hh = String(h).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    el.textContent = `${hh}:${mm}:${ss} ${ampm}`;
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', updateTopbarClock, { once: true });
  } else {
    updateTopbarClock();
  }
  window.updateTopbarDate = updateTopbarDate;
  window.updateTopbarClock = updateTopbarClock;
  setInterval(updateTopbarDate, 60000);
  setInterval(updateTopbarClock, 1000);
})();

/* === MAYFAIR PRO — LM BACKUP (MONTH-END SNAPSHOT v2) === */
(function initMayfairLmBackup() {
  const LM_FOLDER_ID = '15Gk__Bxjkn70Qx89xZDgOLAgNh34LFqZ';
  const LM_FOLDER_URL = 'https://drive.google.com/drive/folders/' + LM_FOLDER_ID;
  const LM_LOCAL_KEY = 'mayfair_lm_backups_v1';
  const SDV_CFG_KEY = 'mayfair_sd_drive_archive_v1';
  const FB_LM_BASE = 'https://mayfair-sales-pro-default-rtdb.asia-southeast1.firebasedatabase.app/mayfair_sync/rehman_br2_karachi/lm_backups';

  const TABLE_DEFS = [
    { key: 'dsrSummary', title: 'DSR Leaderboard — Summary', sheet: 'DSR_Summary', id: 'dsrSummaryTable' },
    { key: 'dsrDivision', title: 'DSR Leaderboard — Division', sheet: 'DSR_Division', id: 'dsrDivisionTable' },
    { key: 'zeroShop', title: 'Zero Purchase — Shop Wise', sheet: 'Zero_Shops', id: 'zeroShopTable' },
    { key: 'zeroDsr', title: 'Zero Purchase — DSR Wise', sheet: 'Zero_DSR', id: 'zeroDsrTable' },
    { key: 'zeroBrand', title: 'Zero Purchase — Brand Wise', sheet: 'Zero_Brand', id: 'zeroBrandTable' },
    { key: 'kpiReport', title: "KPI's Report", sheet: 'KPI_Report', id: 'kpiReportTable' },
    { key: 'brandTracker', title: 'Brand Tracker', sheet: 'Brand_Tracker', id: 'brandTable' }
  ];

  const byId = (id) => document.getElementById(id);

  function defaultMonthKey() {
    const now = new Date();
    if (now.getDate() <= 5) {
      const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      return prev.getFullYear() + '-' + String(prev.getMonth() + 1).padStart(2, '0');
    }
    return now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
  }

  function monthLabelFromKey(mk) {
    const m = String(mk || '').match(/^(\d{4})-(\d{2})$/);
    if (!m) return String(mk || '');
    const names = ['January','February','March','April','May','June','July','August','September','October','November','December'];
    const idx = Math.max(0, Math.min(11, parseInt(m[2], 10) - 1));
    return names[idx] + ' ' + m[1];
  }

  function setStatus(msg, isErr) {
    const el = byId('adminLmBackupStatus');
    if (el) {
      el.textContent = msg;
      el.style.color = isErr ? '#dc2626' : '#059669';
    }
  }

  function setViewerStatus(msg, isErr) {
    const el = byId('lmViewerStatus');
    if (el) {
      el.textContent = msg;
      el.style.color = isErr ? '#dc2626' : '#059669';
    }
  }

  function extractMatrix(tableEl) {
    if (!tableEl) return { headers: [], rows: [], footer: [] };
    const cleanText = (cell) => String(cell?.innerText ?? cell?.textContent ?? '').replace(/\s+/g, ' ').trim();
    const theadRows = Array.from(tableEl.querySelectorAll('thead tr'));
    let headers = [];
    if (theadRows.length) {
      // Build 2D header grid honoring rowspan & colspan so multi-row headers (like #dsrDivisionTable) never shift left
      const grid = [];
      theadRows.forEach((tr, rIdx) => {
        if (!grid[rIdx]) grid[rIdx] = [];
        let cIdx = 0;
        Array.from(tr.querySelectorAll('th,td')).forEach((cell) => {
          while (grid[rIdx][cIdx] !== undefined) cIdx++;
          const txt = cleanText(cell);
          const cs = Math.max(1, parseInt(cell.getAttribute('colspan') || '1', 10) || 1);
          const rs = Math.max(1, parseInt(cell.getAttribute('rowspan') || '1', 10) || 1);
          for (let r = 0; r < rs; r++) {
            for (let c = 0; c < cs; c++) {
              if (!grid[rIdx + r]) grid[rIdx + r] = [];
              grid[rIdx + r][cIdx + c] = txt;
            }
          }
          cIdx += cs;
        });
      });
      const lastRow = grid[grid.length - 1] || [];
      headers = lastRow.map((val, idx) => {
        if (val) return val;
        for (let r = grid.length - 2; r >= 0; r--) {
          if (grid[r] && grid[r][idx]) return grid[r][idx];
        }
        return '';
      });
    }
    const tbodyRows = Array.from(tableEl.querySelectorAll('tbody tr')).map((tr) =>
      Array.from(tr.querySelectorAll('th,td')).map(cleanText)
    ).filter((r) => r.some((c) => c !== ''));
    const tfootRows = Array.from(tableEl.querySelectorAll('tfoot tr')).map((tr) =>
      Array.from(tr.querySelectorAll('th,td')).map(cleanText)
    ).filter((r) => r.some((c) => c !== ''));
    return { headers, rows: tbodyRows, footer: tfootRows };
  }

  function captureBrandTrackerByDsr() {
    const out = {};
    if (typeof computeBrandTracker !== 'function' || typeof state === 'undefined' || !state.bookingData) {
      return out;
    }
    const fmtNum = (n) => (typeof fmt === 'function' ? fmt(n) : (Number(n) || 0).toFixed(2));
    const fmtP = (n) => (typeof fmtPct === 'function' ? fmtPct(n) : ((Number(n) || 0) * 100).toFixed(1) + '%');
    const prevTso = state.selectedTSO;
    const prevDsr = state.selectedDSR;
    const headers = ['BRAND', 'TOTAL TGT', 'MTD ACH', 'MTD %', 'TODAY TGT', 'TODAY BOOKING', 'TODAY %', 'BAL', 'PER REQ', 'TOTAL SHOPS', 'UNIQUE SHOPS', 'UNIQUE %'];
    const dsrSet = new Set();
    try {
      if (typeof getAllKnownDSRs === 'function') {
        getAllKnownDSRs().filter(Boolean).forEach((d) => dsrSet.add(String(d).trim()));
      }
    } catch (_) {}
    try {
      (state.bookingData.targetRows || []).forEach((r) => { if (r && r.dsr) dsrSet.add(String(r.dsr).trim()); });
      (state.bookingData.bookingRows || []).forEach((r) => { if (r && r.dsr) dsrSet.add(String(r.dsr).trim()); });
      (state.bookingData.prodRows || []).forEach((r) => { if (r && r.dsr) dsrSet.add(String(r.dsr).trim()); });
    } catch (_) {}
    const dsrList = Array.from(dsrSet).filter((d) => d && d !== 'ALL DSR').sort();
    const targets = ['ALL DSR', ...dsrList];

    try {
      state.selectedTSO = 'ALL TSO';
      targets.forEach((dsrName) => {
        state.selectedDSR = dsrName;
        const res = computeBrandTracker() || { rows: [], totals: null };
        const rows = (res.rows || []).map((r) => [
          String(r.brand || ''),
          fmtNum(r.totalTgt),
          fmtNum(r.mtdAch),
          fmtP(r.mtdPct),
          fmtNum(r.todayTgt),
          fmtNum(r.todayBooking),
          fmtP(r.todayPct),
          fmtNum(r.bal),
          fmtNum(r.perReq),
          String(r.totalShops || res.totalOutletsSum || 0),
          String(r.prodShops || 0),
          fmtP(r.uniqueCoverage)
        ]);
        const t = res.totals;
        const footer = t ? [[
          `Grand Total (${rows.length} Brands)`,
          fmtNum(t.totalTgt),
          fmtNum(t.mtdAch),
          fmtP(t.mtdPct),
          fmtNum(t.todayTgt),
          fmtNum(t.todayBooking),
          fmtP(t.todayPct),
          fmtNum(t.bal),
          fmtNum(t.perReq),
          String(res.totalOutletsSum || 0),
          String(t.prodShops || 0),
          fmtP(t.uniqueCoverage)
        ]] : [];
        out[dsrName] = { dsrName, headers, rows, footer, rowCount: rows.length };
      });
    } catch (_) {
    } finally {
      state.selectedTSO = prevTso;
      state.selectedDSR = prevDsr;
      try { if (typeof renderBrandTracker === 'function') renderBrandTracker(); } catch (_) {}
    }
    return out;
  }

  function refreshTablesBeforeCapture() {
    try { if (typeof renderBrandTracker === 'function') renderBrandTracker(); } catch (_) {}
    try { if (typeof renderDsrLeaderboard === 'function') renderDsrLeaderboard(); } catch (_) {}
    try { if (typeof renderZeroPurchaseReport === 'function') renderZeroPurchaseReport(); } catch (_) {}
    try { if (typeof renderKpiReport === 'function') renderKpiReport(); } catch (_) {}
  }

  function applyFullMonthBookingExeToDsrSummary(dsrTbl, monthKey) {
    try {
      if (!dsrTbl || !Array.isArray(dsrTbl.headers) || !Array.isArray(dsrTbl.rows)) return dsrTbl;
      if (typeof state === 'undefined' || !state.bookingData || !Array.isArray(state.bookingData.orderExeRows)) return dsrTbl;
      const orderExeRows = state.bookingData.orderExeRows;
      if (!orderExeRows.length) return dsrTbl;

      const hUp = dsrTbl.headers.map((h) => String(h || '').toUpperCase().replace(/\s+/g, ' ').trim());
      const iBook = hUp.findIndex((h) => h === 'TODAY BOOKING' || h === 'FULL MONTH BOOKING');
      const iExe = hUp.findIndex((h) => h === 'YESTERDAY EXE' || h === 'FULL MONTH EXE');
      const iRtg = hUp.findIndex((h) => h === 'YESTERDAY RTG' || h === 'FULL MONTH RTG');
      if (iBook === -1 || iExe === -1 || iRtg === -1) return dsrTbl;

      const activeKnownDsrs = [];
      for (const list of Object.values(state.tsoMapping || {})) {
        for (const d of (list || [])) {
          if (typeof HISTORICAL_ALIAS_SET === 'undefined' || !HISTORICAL_ALIAS_SET.has(String(d).toUpperCase())) {
            activeKnownDsrs.push(d);
          }
        }
      }

      // Detect SheetJS cellDates LMT offset drift where monthKey-01 got parsed as previous month's last day (e.g. 2026-11-30)
      const [mkY, mkM] = monthKey.split('-').map(Number);
      const prevDtObj = new Date(Date.UTC(mkY, mkM - 1, 0));
      const prevLastDay = prevDtObj.toISOString().slice(0, 10);
      const firstDayKey = `${monthKey}-01`;
      const monthDateSet = new Set();
      let hasPrevLastDay = false;
      for (const r of orderExeRows) {
        for (const dt of Object.keys((r && r.dates) || {})) {
          const s = String(dt);
          if (s.startsWith(monthKey)) monthDateSet.add(s);
          else if (s === prevLastDay) hasPrevLastDay = true;
        }
      }
      const lastDayOfMonth = new Date(Date.UTC(mkY, mkM, 0)).toISOString().slice(0, 10);
      const includeShiftedFirstDay = hasPrevLastDay && monthDateSet.size >= 5 && (!monthDateSet.has(firstDayKey) || !monthDateSet.has(lastDayOfMonth));

      const dsrTotals = {};
      let hasAnyDateInMonth = false;
      for (const r of orderExeRows) {
        if (!r || !r.dsr || !r.dates) continue;
        const dl = String(r.dsr).toLowerCase();
        if (dl.includes('grand total') || dl === 'total' || dl.endsWith(' total') || dl.includes('rehman enterprises')) continue;
        const matched = (typeof matchExeDsrName === 'function')
          ? matchExeDsrName(r.dsr, activeKnownDsrs)
          : r.dsr;
        if (!matched) continue;
        if (!dsrTotals[matched]) dsrTotals[matched] = { ord: 0, del: 0, rtg: 0 };
        for (const [dt, val] of Object.entries(r.dates)) {
          const s = String(dt);
          const inMonth = s.startsWith(monthKey) || (includeShiftedFirstDay && s === prevLastDay);
          if (!inMonth) continue;
          hasAnyDateInMonth = true;
          const o = Number(val?.ordered) || 0;
          const dlv = Number(val?.delivered) || 0;
          dsrTotals[matched].ord += o;
          dsrTotals[matched].del += dlv;
          dsrTotals[matched].rtg += (o - dlv);
        }
      }
      if (!hasAnyDateInMonth) return dsrTbl;

      const headers = dsrTbl.headers.slice();
      headers[iBook] = 'FULL MONTH BOOKING';
      headers[iExe] = 'FULL MONTH EXE';
      headers[iRtg] = 'FULL MONTH RTG';

      const norm = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

      let grandOrd = 0, grandDel = 0, grandRtg = 0;
      let grpOrd = 0, grpDel = 0, grpRtg = 0;
      const rows = dsrTbl.rows.map((r) => {
        const copy = r.slice();
        const label = String(copy[0] || '').trim();
        const labelUp = label.toUpperCase();
        if (labelUp.startsWith('TOTAL TSE:') || labelUp.startsWith('TOTAL TSM:')) {
          copy[iBook] = Math.round(grpOrd).toLocaleString();
          copy[iExe] = Math.round(grpDel).toLocaleString();
          copy[iRtg] = grpRtg.toFixed(2);
          grpOrd = 0; grpDel = 0; grpRtg = 0;
          return copy;
        }
        // Match individual DSR row
        let hit = dsrTotals[label];
        if (!hit) {
          const nLab = norm(label);
          const foundKey = Object.keys(dsrTotals).find((k) => {
            const nk = norm(k);
            return nk === nLab || (nk.length > 4 && nLab.includes(nk)) || (nLab.length > 4 && nk.includes(nLab));
          });
          if (foundKey) hit = dsrTotals[foundKey];
        }
        if (hit) {
          copy[iBook] = Math.round(hit.ord).toLocaleString();
          copy[iExe] = Math.round(hit.del).toLocaleString();
          copy[iRtg] = hit.rtg.toFixed(2);
          grpOrd += hit.ord;
          grpDel += hit.del;
          grpRtg += hit.rtg;
          grandOrd += hit.ord;
          grandDel += hit.del;
          grandRtg += hit.rtg;
        }
        return copy;
      });

      const footer = Array.isArray(dsrTbl.footer) ? dsrTbl.footer.map((r) => {
        const copy = r.slice();
        copy[iBook] = Math.round(grandOrd).toLocaleString();
        copy[iExe] = Math.round(grandDel).toLocaleString();
        copy[iRtg] = grandRtg.toFixed(2);
        return copy;
      }) : dsrTbl.footer;

      const allExeSorted = Array.from(new Set(
        orderExeRows.flatMap((rr) => Object.keys((rr && rr.dates) || {}))
      )).sort();
      const usedCount = Array.from(monthDateSet).length + (includeShiftedFirstDay ? 1 : 0);
      const outsideDates = allExeSorted.filter((d) => !d.startsWith(monthKey) && !(includeShiftedFirstDay && d === prevLastDay));
      const exeInfo = allExeSorted.length
        ? `${allExeSorted[0]}..${allExeSorted[allExeSorted.length - 1]} (${usedCount}/${allExeSorted.length}d)${outsideDates.length ? ' [outside:' + outsideDates.slice(0, 3).join(',') + ']' : ''}`
        : '';
      return { ...dsrTbl, headers, rows, footer, exeInfo };
    } catch (_) {
      return dsrTbl;
    }
  }

  function captureSnapshot(monthKey) {
    const mk = /^\d{4}-\d{2}$/.test(String(monthKey || '')) ? String(monthKey) : defaultMonthKey();
    const origDayPassed = (typeof state !== 'undefined' && state.settings) ? state.settings.dayPassed : null;
    const origWorkingDays = (typeof state !== 'undefined' && state.settings) ? (Math.max(1, Number(state.settings.workingDays) || 27)) : 27;
    const nowDt = new Date();
    const currentYm = nowDt.getFullYear() + '-' + String(nowDt.getMonth() + 1).padStart(2, '0');
    const isPastMonth = mk < currentYm;
    const bumpedForMonthEnd = origDayPassed !== null && (isPastMonth || Number(origDayPassed) === 0);
    if (bumpedForMonthEnd) {
      state.settings.dayPassed = origWorkingDays;
    }
    try {
      refreshTablesBeforeCapture();
    const tables = {};
    let totalRows = 0;
    const prevZeroView = (typeof state !== 'undefined') ? state.zeroView : 'shop';
    const zDsrEl = byId('zeroDsrFilter');
    const zBrandEl = byId('zeroBrandFilter');
    const prevZDsr = zDsrEl ? zDsrEl.value : 'ALL';
    const prevZBrand = zBrandEl ? zBrandEl.value : 'ALL';

    try {
      if (typeof state !== 'undefined') state.zeroView = 'shop';
      if (zDsrEl) zDsrEl.value = 'ALL';
      if (typeof renderZeroPurchaseReport === 'function') renderZeroPurchaseReport();
    } catch (_) {}

    TABLE_DEFS.forEach((def) => {
      if (def.key === 'zeroBrand') return;
      const m = extractMatrix(byId(def.id));
      tables[def.key] = {
        title: def.title,
        sheet: def.sheet,
        headers: m.headers,
        rows: m.rows,
        footer: m.footer,
        rowCount: m.rows.length
      };
      totalRows += m.rows.length;
    });

    // Capture FULL uncapped Zero Purchase (ALL shops + ALL brands, no 350/200 DOM cap)
    try {
      const zc = (typeof state !== 'undefined') ? state.lastZeroCache : null;
      if (zc && Array.isArray(zc.allShops) && zc.allShops.length) {
        const zShops = zc.allShops;
        const zHeaders = ['POP CODE', 'POP NAME', 'DSR NAME', 'SECTION', 'PURCHASE STATUS', 'ACTIVE BRANDS'];
        const zRows = zShops.map((s) => [
          String(s.rawCode || ''),
          String(s.popName || ''),
          String(s.dsrName || ''),
          String(s.section || ''),
          s.isPurchased ? 'Purchased' : 'Zero Purchase',
          String(s.activeBrands || 0)
        ]);
        const zPur = zShops.filter((s) => s.isPurchased).length;
        const zZero = zShops.length - zPur;
        const zActSum = zShops.reduce((acc, s) => acc + (Number(s.activeBrands) || 0), 0);
        const oldShopLen = tables.zeroShop ? (tables.zeroShop.rowCount || 0) : 0;
        tables.zeroShop = {
          title: 'Zero Purchase — Shop Wise',
          sheet: 'Zero_Shops',
          headers: zHeaders,
          rows: zRows,
          footer: [['GRAND TOTAL', `Shops: ${zShops.length.toLocaleString()}`, '', '', `Pur: ${zPur.toLocaleString()} | Zero: ${zZero.toLocaleString()}`, zActSum.toLocaleString()]],
          rowCount: zRows.length
        };
        totalRows = totalRows - oldShopLen + zRows.length;

        // Also rebuild zeroDsr cleanly from full zc.dsrSummary if available
        if (zc.dsrSummary && Object.keys(zc.dsrSummary).length) {
          const dsrArr = Object.values(zc.dsrSummary).sort((a, b) => b.zero - a.zero || String(a.dsrName || '').localeCompare(String(b.dsrName || '')));
          const oldDsrLen = tables.zeroDsr ? (tables.zeroDsr.rowCount || 0) : 0;
          const dRows = dsrArr.map((d) => {
            const rate = d.total > 0 ? ((d.purchased / d.total) * 100).toFixed(1) + '%' : '0.0%';
            return [String(d.dsrName || ''), String(d.total || 0), String(d.purchased || 0), String(d.zero || 0), rate];
          });
          const dRate = zShops.length > 0 ? ((zPur / zShops.length) * 100).toFixed(1) + '%' : '0.0%';
          tables.zeroDsr = {
            title: 'Zero Purchase — DSR Wise',
            sheet: 'Zero_DSR',
            headers: ['DSR NAME', 'TOTAL SHOPS', 'PURCHASED', 'ZERO SHOPS', 'BUYING RATE %'],
            rows: dRows,
            footer: [['TOTAL', String(zShops.length), String(zPur), String(zZero), dRate]],
            rowCount: dRows.length
          };
          totalRows = totalRows - oldDsrLen + dRows.length;
        }

        // Full uncapped Brand Wise matrix (ALL shops x ALL brands)
        const bList = Array.isArray(zc.allBrands) ? zc.allBrands : [];
        const bMap = zc.brandSetMap || {};
        const bHeaders = ['POP CODE', 'POP NAME', 'DSR NAME', 'SECTION'].concat(bList);
        const bRows = zShops.map((s) => {
          const bSet = bMap[s.dsrPopKey];
          const row = [String(s.rawCode || ''), String(s.popName || ''), String(s.dsrName || ''), String(s.section || '')];
          for (let bi = 0; bi < bList.length; bi++) {
            row.push((bSet && bSet.has(bList[bi])) ? 'Purchased' : 'Zero');
          }
          return row;
        });
        const bFoot = ['GRAND TOTAL', `Shops: ${zShops.length.toLocaleString()}`, '', ''];
        for (let bi = 0; bi < bList.length; bi++) {
          let c = 0;
          for (let si = 0; si < zShops.length; si++) {
            if (bMap[zShops[si].dsrPopKey]?.has(bList[bi])) c++;
          }
          bFoot.push(String(c));
        }
        tables.zeroBrand = {
          title: 'Zero Purchase — Brand Wise',
          sheet: 'Zero_Brand',
          headers: bHeaders,
          rows: bRows,
          footer: [bFoot],
          rowCount: bRows.length
        };
        totalRows += bRows.length;
      } else {
        if (typeof state !== 'undefined') state.zeroView = 'brand';
        if (zDsrEl) zDsrEl.value = 'ALL';
        if (zBrandEl) zBrandEl.value = 'ALL';
        if (typeof renderZeroPurchaseReport === 'function') renderZeroPurchaseReport();
        const zb = extractMatrix(byId('zeroBrandTable'));
        tables.zeroBrand = {
          title: 'Zero Purchase — Brand Wise',
          sheet: 'Zero_Brand',
          headers: zb.headers,
          rows: zb.rows,
          footer: zb.footer,
          rowCount: zb.rows.length
        };
        totalRows += zb.rows.length;
      }
    } catch (_) {
      tables.zeroBrand = { title: 'Zero Purchase — Brand Wise', sheet: 'Zero_Brand', headers: [], rows: [], footer: [], rowCount: 0 };
    } finally {
      try {
        if (typeof state !== 'undefined') state.zeroView = prevZeroView;
        if (zDsrEl) zDsrEl.value = prevZDsr;
        if (zBrandEl) zBrandEl.value = prevZBrand;
        if (typeof renderZeroPurchaseReport === 'function') renderZeroPurchaseReport();
      } catch (_) {}
    }
    if (tables.dsrSummary) tables.dsrSummary = applyFullMonthBookingExeToDsrSummary(tables.dsrSummary, mk);
    const brandTrackerByDsr = captureBrandTrackerByDsr();
    if (brandTrackerByDsr['ALL DSR'] && brandTrackerByDsr['ALL DSR'].rows.length) {
      tables.brandTracker = {
        title: 'Brand Tracker',
        sheet: 'Brand_Tracker',
        headers: brandTrackerByDsr['ALL DSR'].headers,
        rows: brandTrackerByDsr['ALL DSR'].rows,
        footer: brandTrackerByDsr['ALL DSR'].footer,
        rowCount: brandTrackerByDsr['ALL DSR'].rows.length
      };
    }
    const isMobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || '') || !!byId('mobileSplashOverlay');
    return {
      monthKey: mk,
      monthLabel: monthLabelFromKey(mk),
      savedAt: new Date().toISOString(),
      source: isMobile ? 'Mobile/APK' : 'Desktop',
      folderName: 'Mayfair Pro LM Backup',
      folderId: LM_FOLDER_ID,
      folderUrl: LM_FOLDER_URL,
      workingDays: origWorkingDays,
      totalRows,
      tables,
      brandTrackerByDsr
    };
    } finally {
      if (bumpedForMonthEnd && origDayPassed !== null) {
        state.settings.dayPassed = origDayPassed;
        try { refreshTablesBeforeCapture(); } catch (_) {}
      }
    }
  }

  function readLocalMap() {
    try { return JSON.parse(localStorage.getItem(LM_LOCAL_KEY) || '{}') || {}; } catch (_) { return {}; }
  }

  function saveLocalSnapshot(snap) {
    try {
      const map = readLocalMap();
      map[snap.monthKey] = snap;
      localStorage.setItem(LM_LOCAL_KEY, JSON.stringify(map));
    } catch (_) {}
  }

  function xmlEsc(v) {
    return String(v ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;')
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');
  }

  function isNumericCell(str) {
    const s = String(str ?? '').trim().replace(/,/g, '');
    if (!s || /%$/.test(s) || /^0\d+/.test(s)) return false;
    return /^-?\d+(\.\d+)?$/.test(s);
  }

  function triggerBlobDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      try { a.remove(); } catch (_) {}
      try { URL.revokeObjectURL(url); } catch (_) {}
    }, 2500);
  }

  function buildRealXlsxUint8Array(snap) {
    const enc = new TextEncoder();
    const crcTable = (() => {
      const t = new Uint32Array(256);
      for (let i = 0; i < 256; i++) {
        let c = i;
        for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
        t[i] = c >>> 0;
      }
      return t;
    })();
    const crc32 = (bytes) => {
      let c = 0xFFFFFFFF;
      for (let i = 0; i < bytes.length; i++) c = crcTable[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
      return (c ^ 0xFFFFFFFF) >>> 0;
    };
    const u16 = (v) => [v & 0xFF, (v >>> 8) & 0xFF];
    const u32 = (v) => [v & 0xFF, (v >>> 8) & 0xFF, (v >>> 16) & 0xFF, (v >>> 24) & 0xFF];

    const colLetter = (idx) => {
      let n = idx + 1, s = '';
      while (n > 0) {
        const rem = (n - 1) % 26;
        s = String.fromCharCode(65 + rem) + s;
        n = Math.floor((n - 1) / 26);
      }
      return s;
    };

    const sheetsData = [];
    const pushSheet = (name, headers, rows, footer) => {
      const safeName = String(name || 'Sheet').replace(/[\\\/\?\*\[\]:]/g, '_').slice(0, 31) || 'Sheet';
      sheetsData.push({ name: safeName, headers: headers || [], rows: rows || [], footer: footer || [] });
    };

    const metaRows = [
      ['Month', `${snap.monthLabel} (${snap.monthKey})`],
      ['Saved At', new Date(snap.savedAt).toLocaleString()],
      ['Source', snap.source || 'App'],
      ['Google Drive Folder', LM_FOLDER_URL],
      ['Total Rows', String(snap.totalRows || 0)]
    ];
    TABLE_DEFS.forEach((def) => {
      const t = (snap.tables && snap.tables[def.key]) || {};
      metaRows.push([def.title, String((t.rows || []).length)]);
    });
    pushSheet('Summary', ['Field', 'Value'], metaRows, []);

    TABLE_DEFS.forEach((def) => {
      const t = def.key === 'dsrSummary'
        ? (repairDsrSummaryIfZero(snap) || { headers: [], rows: [], footer: [] })
        : ((snap.tables && snap.tables[def.key]) || { headers: [], rows: [], footer: [] });
      pushSheet(def.sheet, t.headers || [], t.rows || [], t.footer || []);
    });

    const byDsr = snap.brandTrackerByDsr || {};
    const dsrNames = Object.keys(byDsr).filter((k) => k !== 'ALL DSR').sort();
    if (dsrNames.length) {
      const baseHdr = (byDsr['ALL DSR'] && byDsr['ALL DSR'].headers) ||
        (byDsr[dsrNames[0]] && byDsr[dsrNames[0]].headers) || [];
      const allDsrRows = [];
      dsrNames.forEach((d) => {
        const dt = byDsr[d];
        if (!dt || !Array.isArray(dt.rows)) return;
        dt.rows.forEach((r) => allDsrRows.push([dt.dsrName || d, ...r]));
      });
      if (allDsrRows.length) pushSheet('Brand_By_DSR', ['DSR NAME', ...baseHdr], allDsrRows, []);
    }

    const buildSheetXml = (sh) => {
      const rowsXml = [];
      let rNum = 1;
      const emitRow = (cells, styleId) => {
        const cXml = (cells || []).map((val, cIdx) => {
          const ref = colLetter(cIdx) + rNum;
          const str = String(val ?? '');
          if (styleId !== 1 && isNumericCell(str)) {
            return `<c r="${ref}" s="${styleId}"><v>${str.replace(/,/g, '')}</v></c>`;
          }
          return `<c r="${ref}" t="inlineStr" s="${styleId}"><is><t xml:space="preserve">${xmlEsc(str)}</t></is></c>`;
        }).join('');
        rowsXml.push(`<row r="${rNum}">${cXml}</row>`);
        rNum++;
      };
      if (sh.headers.length) emitRow(sh.headers, 1);
      sh.rows.forEach((r, idx) => emitRow(r, idx % 2 === 1 ? 3 : 2));
      sh.footer.forEach((f) => emitRow(f, 4));
      if (!rowsXml.length) emitRow(['No data'], 2);

      const maxCols = Math.max(sh.headers.length, sh.rows.reduce((m, r) => Math.max(m, r.length), 0), 1);
      const colsXml = '<cols>' + Array.from({ length: maxCols }, (_, i) =>
        `<col min="${i + 1}" max="${i + 1}" width="${i === 0 ? 28 : (i === 1 ? 18 : 14)}" customWidth="1"/>`
      ).join('') + '</cols>';

      return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${colsXml}<sheetData>${rowsXml.join('')}</sheetData></worksheet>`;
    };

    const files = [];
    files.push({
      name: '[Content_Types].xml',
      data: enc.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
${sheetsData.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}
</Types>`)
    });
    files.push({
      name: '_rels/.rels',
      data: enc.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`)
    });
    files.push({
      name: 'xl/workbook.xml',
      data: enc.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheets>${sheetsData.map((s, i) => `<sheet name="${xmlEsc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets>
</workbook>`)
    });
    files.push({
      name: 'xl/_rels/workbook.xml.rels',
      data: enc.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
${sheetsData.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}
<Relationship Id="rId${sheetsData.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`)
    });
    files.push({
      name: 'xl/styles.xml',
      data: enc.encode(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="3">
<font><sz val="10"/><name val="Calibri"/><color rgb="FF0F172A"/></font>
<font><b/><sz val="10"/><name val="Calibri"/><color rgb="FFFFFFFF"/></font>
<font><b/><sz val="10"/><name val="Calibri"/><color rgb="FFFFFFFF"/></font>
</fonts>
<fills count="5">
<fill><patternFill patternType="none"/></fill>
<fill><patternFill patternType="gray125"/></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FF1E3A8A"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFF8FAFC"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FF0F172A"/></patternFill></fill>
</fills>
<borders count="2">
<border><left/><right/><top/><bottom/><diagonal/></border>
<border><left/><right/><top/><bottom style="thin"><color rgb="FFE2E8F0"/></bottom><diagonal/></border>
</borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="5">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"/>
<xf numFmtId="0" fontId="0" fillId="3" borderId="1" xfId="0" applyFill="1" applyBorder="1"/>
<xf numFmtId="0" fontId="2" fillId="4" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
</cellXfs>
</styleSheet>`)
    });
    sheetsData.forEach((sh, i) => {
      files.push({ name: `xl/worksheets/sheet${i + 1}.xml`, data: enc.encode(buildSheetXml(sh)) });
    });

    // Build uncompressed ZIP (method 0 = STORE)
    const parts = [];
    const central = [];
    let offset = 0;
    files.forEach((f) => {
      const nameBytes = enc.encode(f.name);
      const data = f.data;
      const crc = crc32(data);
      const lfh = new Uint8Array([
        0x50, 0x4B, 0x03, 0x04, ...u16(20), ...u16(0), ...u16(0), ...u16(0), ...u16(0),
        ...u32(crc), ...u32(data.length), ...u32(data.length),
        ...u16(nameBytes.length), ...u16(0)
      ]);
      parts.push(lfh, nameBytes, data);
      const cdh = new Uint8Array([
        0x50, 0x4B, 0x01, 0x02, ...u16(20), ...u16(20), ...u16(0), ...u16(0), ...u16(0), ...u16(0),
        ...u32(crc), ...u32(data.length), ...u32(data.length),
        ...u16(nameBytes.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0),
        ...u32(0), ...u32(offset)
      ]);
      central.push(cdh, nameBytes);
      offset += lfh.length + nameBytes.length + data.length;
    });
    const cdStart = offset;
    let cdSize = 0;
    central.forEach((b) => { parts.push(b); cdSize += b.length; });
    parts.push(new Uint8Array([
      0x50, 0x4B, 0x05, 0x06, ...u16(0), ...u16(0),
      ...u16(files.length), ...u16(files.length),
      ...u32(cdSize), ...u32(cdStart), ...u16(0)
    ]));

    const totalLen = parts.reduce((s, p) => s + p.length, 0);
    const out = new Uint8Array(totalLen);
    let pos = 0;
    parts.forEach((p) => { out.set(p, pos); pos += p.length; });
    return out;
  }

  function buildSpreadsheetMlWorkbook(snap) {
    const sheets = [];
    const pushSheet = (name, headers, rows, footer) => {
      const safeName = String(name || 'Sheet').replace(/[\\\/\?\*\[\]:]/g, '_').slice(0, 31);
      const xmlRows = [];
      if (headers && headers.length) {
        xmlRows.push('<Row ss:Height="24">' + headers.map((h) =>
          `<Cell ss:StyleID="hdr"><Data ss:Type="String">${xmlEsc(h)}</Data></Cell>`
        ).join('') + '</Row>');
      }
      (rows || []).forEach((r, idx) => {
        const st = idx % 2 === 1 ? 'alt' : 'row';
        xmlRows.push('<Row>' + r.map((c) => {
          const val = String(c ?? '');
          if (isNumericCell(val)) {
            return `<Cell ss:StyleID="${st}"><Data ss:Type="Number">${val.replace(/,/g, '')}</Data></Cell>`;
          }
          return `<Cell ss:StyleID="${st}"><Data ss:Type="String">${xmlEsc(val)}</Data></Cell>`;
        }).join('') + '</Row>');
      });
      (footer || []).forEach((f) => {
        xmlRows.push('<Row ss:Height="22">' + f.map((c) => {
          const val = String(c ?? '');
          if (isNumericCell(val)) {
            return `<Cell ss:StyleID="tot"><Data ss:Type="Number">${val.replace(/,/g, '')}</Data></Cell>`;
          }
          return `<Cell ss:StyleID="tot"><Data ss:Type="String">${xmlEsc(val)}</Data></Cell>`;
        }).join('') + '</Row>');
      });
      const colCount = Math.max(
        headers ? headers.length : 0,
        (rows || []).reduce((m, r) => Math.max(m, r.length), 0),
        1
      );
      const colsXml = Array.from({ length: colCount }, (_, i) =>
        `<Column ss:Width="${i === 0 ? 180 : (i === 1 ? 130 : 95)}"/>`
      ).join('');
      sheets.push(`<Worksheet ss:Name="${xmlEsc(safeName)}"><Table>${colsXml}${xmlRows.join('')}</Table></Worksheet>`);
    };

    const metaRows = [
      ['Month', `${snap.monthLabel} (${snap.monthKey})`],
      ['Saved At', new Date(snap.savedAt).toLocaleString()],
      ['Source', snap.source || 'App'],
      ['Google Drive Folder', LM_FOLDER_URL],
      ['Total Rows', String(snap.totalRows || 0)]
    ];
    TABLE_DEFS.forEach((def) => {
      const t = (snap.tables && snap.tables[def.key]) || {};
      metaRows.push([def.title, String((t.rows || []).length)]);
    });
    pushSheet('Summary', ['Field', 'Value'], metaRows, []);

    TABLE_DEFS.forEach((def) => {
      const t = def.key === 'dsrSummary'
        ? (repairDsrSummaryIfZero(snap) || { headers: [], rows: [], footer: [] })
        : ((snap.tables && snap.tables[def.key]) || { headers: [], rows: [], footer: [] });
      pushSheet(def.sheet, t.headers || [], t.rows || [], t.footer || []);
    });

    // Combined Brand Tracker By DSR sheet so Excel users can filter by DSR Name!
    const byDsr = snap.brandTrackerByDsr || {};
    const dsrNames = Object.keys(byDsr).filter((k) => k !== 'ALL DSR').sort();
    if (dsrNames.length) {
      const baseHdr = (byDsr['ALL DSR'] && byDsr['ALL DSR'].headers) ||
        (byDsr[dsrNames[0]] && byDsr[dsrNames[0]].headers) || [];
      const allDsrRows = [];
      dsrNames.forEach((d) => {
        const dt = byDsr[d];
        if (!dt || !Array.isArray(dt.rows)) return;
        dt.rows.forEach((r) => allDsrRows.push([dt.dsrName || d, ...r]));
      });
      if (allDsrRows.length) {
        pushSheet('Brand_By_DSR', ['DSR NAME', ...baseHdr], allDsrRows, []);
      }
    }

    return `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Styles>
  <Style ss:ID="Default" ss:Name="Normal"><Font ss:FontName="Calibri" ss:Size="10"/></Style>
  <Style ss:ID="hdr"><Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#FFFFFF"/><Interior ss:Color="#1E3A8A" ss:Pattern="Solid"/><Alignment ss:Vertical="Center"/></Style>
  <Style ss:ID="row"><Font ss:FontName="Calibri" ss:Size="10" ss:Color="#0F172A"/><Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders></Style>
  <Style ss:ID="alt"><Font ss:FontName="Calibri" ss:Size="10" ss:Color="#0F172A"/><Interior ss:Color="#F8FAFC" ss:Pattern="Solid"/><Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/></Borders></Style>
  <Style ss:ID="tot"><Font ss:FontName="Calibri" ss:Size="10" ss:Bold="1" ss:Color="#FFFFFF"/><Interior ss:Color="#0F172A" ss:Pattern="Solid"/><Alignment ss:Vertical="Center"/></Style>
 </Styles>
 ${sheets.join('\n')}
</Workbook>`;
  }

  async function exportSnapshotToExcel(snap) {
    // 1. Try SheetJS .xlsx Blob download if already loaded
    if (window.XLSX && window.XLSX.utils && window.XLSX.write) {
      try {
        const wb = window.XLSX.utils.book_new();
        const addWs = (name, headers, rows, footer) => {
          const aoa = [];
          if (headers && headers.length) aoa.push(headers);
          (rows || []).forEach((r) => aoa.push(r));
          (footer || []).forEach((f) => aoa.push(f));
          if (!aoa.length) aoa.push(['No rows']);
          const ws = window.XLSX.utils.aoa_to_sheet(aoa);
          window.XLSX.utils.book_append_sheet(wb, ws, String(name).slice(0, 31));
        };
        const metaAoa = [
          ['Month', `${snap.monthLabel} (${snap.monthKey})`],
          ['Saved At', new Date(snap.savedAt).toLocaleString()],
          ['Drive Folder', LM_FOLDER_URL]
        ];
        addWs('Summary', ['Field', 'Value'], metaAoa, []);
        TABLE_DEFS.forEach((def) => {
          const t = def.key === 'dsrSummary'
            ? (repairDsrSummaryIfZero(snap) || {})
            : ((snap.tables && snap.tables[def.key]) || {});
          addWs(def.sheet, t.headers || [], t.rows || [], t.footer || []);
        });
        const byDsr = snap.brandTrackerByDsr || {};
        const dsrNames = Object.keys(byDsr).filter((k) => k !== 'ALL DSR').sort();
        if (dsrNames.length) {
          const baseHdr = (byDsr[dsrNames[0]] && byDsr[dsrNames[0]].headers) || [];
          const rows = [];
          dsrNames.forEach((d) => (byDsr[d]?.rows || []).forEach((r) => rows.push([byDsr[d]?.dsrName || d, ...r])));
          if (rows.length) addWs('Brand_By_DSR', ['DSR NAME', ...baseHdr], rows, []);
        }
        const buf = window.XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
        const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        triggerBlobDownload(blob, `Mayfair_LM_Backup_${snap.monthKey}.xlsx`);
        return 'XLSX';
      } catch (_) {}
    }

    // 2. Guaranteed 100% offline REAL binary .xlsx OOXML workbook (ZERO Excel warning, ZERO CDN!)
    const xlsxBytes = buildRealXlsxUint8Array(snap);
    const blob = new Blob([xlsxBytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    triggerBlobDownload(blob, `Mayfair_LM_Backup_${snap.monthKey}.xlsx`);
    return 'Excel (.xlsx)';
  }

  async function uploadSnapshotToDrive(snap) {
    let cfg = {};
    try { cfg = JSON.parse(localStorage.getItem(SDV_CFG_KEY) || '{}') || {}; } catch (_) {}
    const scriptUrl = String(cfg.url || '').trim();
    if (!scriptUrl) {
      return { ok: false, reason: 'Portals → Sales Dump View me Apps Script URL save karein.' };
    }
    try {
      const res = await fetch(scriptUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'save_lm_backup',
          key: cfg.key || '',
          monthKey: snap.monthKey,
          payload: snap
        })
      });
      const rawText = await res.text();
      let json = null;
      try { json = JSON.parse(rawText); } catch (_) {}
      if (json && json.ok) {
        return { ok: true, fileName: json.fileName, folderUrl: json.folderUrl || LM_FOLDER_URL };
      }
      const errMsg = (json && json.error) ? json.error : 'Apps Script ne JSON response nahi diya — New version deploy karein.';
      return { ok: false, reason: errMsg };
    } catch (e) {
      return { ok: false, reason: e.message || String(e) };
    }
  }

  function fbSafeKey(k) {
    return String(k || '').replace(/[\.\#\$\[\]\/]/g, '_').trim() || '_';
  }

  function sanitizeObjectKeysForFirebase(obj) {
    if (Array.isArray(obj)) return obj.map(sanitizeObjectKeysForFirebase);
    if (obj && typeof obj === 'object') {
      const clean = {};
      Object.keys(obj).forEach((k) => {
        clean[fbSafeKey(k)] = sanitizeObjectKeysForFirebase(obj[k]);
      });
      return clean;
    }
    return obj;
  }

  async function uploadSnapshotToFirebase(snap) {
    try {
      const safeSnap = sanitizeObjectKeysForFirebase(snap);
      const res = await fetch(`${FB_LM_BASE}/${encodeURIComponent(snap.monthKey)}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(safeSnap)
      });
      if (!res.ok) {
        let detail = '';
        try { detail = (await res.text()).slice(0, 80); } catch (_) {}
        return { ok: false, reason: 'HTTP ' + res.status + (detail ? ' ' + detail : '') };
      }
      return { ok: true };
    } catch (e) {
      return { ok: false, reason: e.message || String(e) };
    }
  }

  async function fetchAllSavedSnapshots() {
    const merged = Object.assign({}, readLocalMap());
    try {
      const res = await fetch(`${FB_LM_BASE}.json?t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        const fbData = await res.json();
        if (fbData && typeof fbData === 'object') {
          Object.keys(fbData).forEach((k) => {
            const remote = fbData[k];
            if (!remote || !remote.tables) return;
            const local = merged[k];
            if (!local || !local.savedAt) {
              merged[k] = remote;
              return;
            }
            const rt = Date.parse(remote.savedAt) || 0;
            const lt = Date.parse(local.savedAt) || 0;
            if (rt >= lt) merged[k] = remote;
          });
        }
      }
    } catch (_) {}
    return merged;
  }

  function findHeaderColIndex(headers, needle) {
    const nu = String(needle || '').toUpperCase();
    return (headers || []).findIndex((h) => String(h || '').toUpperCase().includes(nu));
  }

  function effectiveZeroTableKey(tableKey) {
    if (tableKey === 'zeroPurchase') {
      return lmZeroState.mode === 'brand' ? 'zeroBrand' : 'zeroShop';
    }
    return tableKey;
  }

  function syncDsrDropdownForViewer(snap, tableKey) {
    const effKey = effectiveZeroTableKey(tableKey);
    const dsrSel = byId('lmViewerDsrSelect');
    if (!dsrSel) return 'ALL DSR';
    const supportsDsr = effKey === 'brandTracker' || effKey === 'zeroShop' || effKey === 'zeroBrand';
    if (!supportsDsr) {
      dsrSel.style.display = 'none';
      return 'ALL DSR';
    }
    dsrSel.style.display = 'inline-block';
    let entries = [];
    if (effKey === 'brandTracker') {
      const map = (snap && snap.brandTrackerByDsr) || {};
      entries = Object.keys(map)
        .filter((k) => k !== 'ALL DSR')
        .map((k) => ({ key: k, label: (map[k] && map[k].dsrName) ? map[k].dsrName : k }))
        .sort((a, b) => a.label.localeCompare(b.label));
    } else {
      const set = new Set();
      // Pull DSR names from BOTH zeroDsr summary AND the active table so zero DSRs are ever missing
      const zDsr = snap && snap.tables ? snap.tables.zeroDsr : null;
      if (zDsr && Array.isArray(zDsr.rows)) {
        zDsr.rows.forEach((r) => {
          const val = String(r[0] || '').trim();
          if (val && val.toUpperCase() !== 'TOTAL') set.add(val);
        });
      }
      const t = snap && snap.tables ? snap.tables[effKey] : null;
      const dIdx = t ? findHeaderColIndex(t.headers, 'DSR') : -1;
      if (t && dIdx >= 0 && Array.isArray(t.rows)) {
        t.rows.forEach((r) => {
          const val = String(r[dIdx] || '').trim();
          if (val) set.add(val);
        });
      }
      entries = Array.from(set).sort((a, b) => a.localeCompare(b)).map((d) => ({ key: d, label: d }));
    }
    const current = dsrSel.value || 'ALL DSR';
    let opts = '<option value="ALL DSR">DSR: ALL DSR</option>';
    entries.forEach((e) => {
      const sk = String(e.key).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
      const sl = String(e.label).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
      opts += `<option value="${sk}">DSR: ${sl}</option>`;
    });
    dsrSel.innerHTML = opts;
    const validKeys = entries.map((e) => e.key);
    dsrSel.value = (current === 'ALL DSR' || validKeys.includes(current)) ? current : 'ALL DSR';
    return dsrSel.value;
  }

  function syncBrandDropdownForViewer(snap, tableKey, forceNone) {
    const effKey = effectiveZeroTableKey(tableKey);
    const brSel = byId('lmViewerBrandSelect');
    if (!brSel) return 'NONE';
    if (effKey !== 'zeroBrand') {
      brSel.style.display = 'none';
      return 'NONE';
    }
    brSel.style.display = 'inline-block';
    const current = forceNone ? 'NONE' : (brSel.value || 'NONE');
    const t = snap && snap.tables ? snap.tables.zeroBrand : null;
    const hdrs = (t && Array.isArray(t.headers)) ? t.headers : [];
    const brands = hdrs.slice(4).filter((h) => String(h || '').trim() !== '');
    let opts = '<option value="NONE">-- No Selection --</option><option value="ALL BRAND">Brand: ALL BRAND</option>';
    brands.forEach((b) => {
      const sb = String(b).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
      opts += `<option value="${sb}">Brand: ${sb}</option>`;
    });
    brSel.innerHTML = opts;
    brSel.value = (!forceNone && (current === 'ALL BRAND' || brands.includes(current))) ? current : 'NONE';
    return brSel.value;
  }

  function repairDsrSummaryIfZero(snap) {
    try {
      const t = snap && snap.tables && snap.tables.dsrSummary;
      if (!t || !Array.isArray(t.headers) || !Array.isArray(t.rows) || !t.rows.length) return t;
      const hUp = t.headers.map((h) => String(h || '').toUpperCase().replace(/\s+/g, ' ').trim());
      const iAch = hUp.findIndex((h) => h === 'TOTAL ACHIV');
      const iAchPct = hUp.findIndex((h) => h === 'ACHIV %');
      const iMtdPct = hUp.findIndex((h) => h === 'MTD %');
      const iCmMtd = hUp.findIndex((h) => h === 'CM MTD');
      const iCmAvg = hUp.findIndex((h) => h.includes('CM P/DAY'));
      if (iAch === -1 || iCmMtd === -1 || iCmAvg === -1) return t;

      const parseNum = (s) => {
        const n = parseFloat(String(s ?? '').replace(/,/g, '').replace(/%/g, '').trim());
        return Number.isFinite(n) ? n : 0;
      };
      const nowDt = new Date();
      const curYm = nowDt.getFullYear() + '-' + String(nowDt.getMonth() + 1).padStart(2, '0');
      const isPast = String(snap.monthKey || '') < curYm;
      const allZeroCm = t.rows.every((r) => parseNum(r[iCmMtd]) === 0 && parseNum(r[iCmAvg]) === 0);
      const hasAch = t.rows.some((r) => parseNum(r[iAch]) > 0);
      const blownUp = isPast && t.rows.some((r) => {
        const ach = parseNum(r[iAch]);
        const cm = parseNum(r[iCmMtd]);
        const mp = iMtdPct !== -1 ? parseNum(r[iMtdPct]) : 0;
        return (ach > 0 && cm > ach * 1.5) || mp > 300;
      });
      if ((!allZeroCm && !blownUp) || !hasAch) return t;

      const wd = Math.max(1, Number(snap.workingDays) || 27);
      const fixRow = (r) => {
        const copy = r.slice();
        const ach = parseNum(copy[iAch]);
        copy[iCmMtd] = Math.round(ach).toLocaleString();
        copy[iCmAvg] = Math.round(ach / wd).toLocaleString();
        if (iMtdPct !== -1 && iAchPct !== -1 && parseNum(copy[iAchPct]) > 0) {
          copy[iMtdPct] = copy[iAchPct];
        }
        return copy;
      };
      return {
        ...t,
        rows: t.rows.map(fixRow),
        footer: Array.isArray(t.footer) ? t.footer.map(fixRow) : t.footer
      };
    } catch (_) {
      return snap && snap.tables ? snap.tables.dsrSummary : null;
    }
  }

  function renderViewerTable(snap, tableKey, dsrFilter, brandFilter) {
    tableKey = effectiveZeroTableKey(tableKey);
    const tbl = byId('lmViewerPreviewTable');
    const meta = byId('lmViewerMeta');
    if (!tbl) return;
    if (!snap || !snap.tables) {
      tbl.innerHTML = '<tbody><tr><td style="padding:20px;text-align:center;color:var(--text-muted);">No backup data available.</td></tr></tbody>';
      if (meta) meta.textContent = '';
      return;
    }

    let t = tableKey === 'dsrSummary' ? repairDsrSummaryIfZero(snap) : snap.tables[tableKey];
    if ((tableKey === 'kpiReport' || tableKey === 'dsrSummary') && t && Array.isArray(t.headers) && /^\d{4}-\d{2}$/.test(String(snap.monthKey || ''))) {
      const _mos = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
      const _p = String(snap.monthKey).split('-');
      const _mi = parseInt(_p[1], 10);
      if (_mi >= 1 && _mi <= 12) {
        const cmM = _mos[_mi - 1];
        const lmM = _mos[(_mi + 10) % 12];
        t = {
          ...t,
          headers: t.headers.map((h) => {
            const hu = String(h || '').trim().toUpperCase().replace(/\s+/g, ' ');
            if (hu === 'SKU/BILL (CM)') return `SKU/BILL (${cmM})`;
            if (hu === 'SKU/BILL (LM)') return `SKU/BILL (${lmM})`;
            if (hu === 'CM MTD') return `CM MTD (${cmM})`;
            if (hu === 'CM P/DAY AVG') return `CM P/DAY AVG (${cmM})`;
            if (hu === 'LM SALES') return `LM SALES (${lmM})`;
            if (hu === 'LM P/DAY AVG') return `LM P/DAY AVG (${lmM})`;
            return h;
          })
        };
      }
    }
    if (tableKey === 'dsrDivision' && t && Array.isArray(t.rows) && t.rows[0] && t.rows[0].length === 21) {
      t = {
        ...t,
        headers: [
          'DSR NAME',
          'BAK TARGET', 'BAK ACHIV', 'BAK BTG', 'BAK ACHIV %', 'BAK RPD',
          'BIS TARGET', 'BIS ACHIV', 'BIS BTG', 'BIS ACHIV %', 'BIS RPD',
          'CONF TARGET', 'CONF ACHIV', 'CONF BTG', 'CONF ACHIV %', 'CONF RPD',
          'TOTAL TARGET', 'TOTAL ACHIV', 'TOTAL BTG', 'TOTAL ACHIV %', 'TOTAL RPD'
        ]
      };
    }
    let dsrLabel = '';
    if (tableKey === 'brandTracker') {
      const map = snap.brandTrackerByDsr || {};
      const selDsr = dsrFilter || 'ALL DSR';
      if (map[selDsr]) {
        t = map[selDsr];
        dsrLabel = ` • ${(map[selDsr] && map[selDsr].dsrName) ? map[selDsr].dsrName : selDsr}`;
      } else if (selDsr !== 'ALL DSR') {
        dsrLabel = ` • ${selDsr} (Re-backup needed)`;
      } else if (!Object.keys(map).length) {
        setViewerStatus('ℹ️ Per-DSR filter ke liye Admin se ek bar dobara "Backup to LM" click karein.', false);
      } else {
        setViewerStatus('', false);
      }
      // Hide daily columns (TODAY TGT, TODAY BOOKING, TODAY %, BAL, PER REQ) in month-end LM Backup viewer
      if (t && Array.isArray(t.headers) && t.headers.length) {
        const dropCols = new Set(['TODAY TGT', 'TODAY BOOKING', 'TODAY %', 'BAL', 'PER REQ']);
        const keepIdx = [];
        t.headers.forEach((h, idx) => {
          const hn = String(h || '').trim().toUpperCase().replace(/\s+/g, ' ');
          if (!dropCols.has(hn)) keepIdx.push(idx);
        });
        if (keepIdx.length && keepIdx.length < t.headers.length) {
          t = {
            ...t,
            headers: keepIdx.map((i) => t.headers[i]),
            rows: Array.isArray(t.rows) ? t.rows.map((r) => keepIdx.map((i) => r[i])) : [],
            footer: Array.isArray(t.footer) ? t.footer.map((r) => keepIdx.map((i) => r[i])) : []
          };
        }
      }
    } else if (tableKey === 'zeroShop' && t && Array.isArray(t.rows)) {
      const selDsr = dsrFilter || 'ALL DSR';
      const selSec = lmZeroState.section || 'ALL SECTION';
      const q = String(lmZeroState.search || '').trim().toLowerCase();
      const dIdx = findHeaderColIndex(t.headers, 'DSR');
      const secIdx = findHeaderColIndex(t.headers, 'SECTION');
      const sIdx = findHeaderColIndex(t.headers, 'STATUS');
      const aIdx = findHeaderColIndex(t.headers, 'ACTIVE');

      // Base rows filtered by DSR + Section + Search (for accurate KPI totals)
      const baseRows = t.rows.filter((r) => {
        if (selDsr !== 'ALL DSR' && dIdx >= 0 && String(r[dIdx] || '').trim().toUpperCase() !== String(selDsr).trim().toUpperCase()) return false;
        if (selSec !== 'ALL SECTION' && secIdx >= 0 && String(r[secIdx] || '').trim() !== selSec) return false;
        if (q && !r.some((c) => String(c || '').toLowerCase().includes(q))) return false;
        return true;
      });
      let kTotal = baseRows.length, kPur = 0, kZero = 0, activeSum = 0;
      baseRows.forEach((r) => {
        const st = sIdx >= 0 ? String(r[sIdx] || '').toLowerCase() : '';
        if (st.includes('zero')) kZero++;
        else if (st.includes('purch')) kPur++;
      });
      const filteredRows = baseRows.filter((r) => {
        const st = sIdx >= 0 ? String(r[sIdx] || '').toLowerCase() : '';
        if (lmZeroState.status === 'zero') return st.includes('zero');
        if (lmZeroState.status === 'pur') return st.includes('purch');
        return true;
      });
      filteredRows.forEach((r) => {
        if (aIdx >= 0) activeSum += Number(String(r[aIdx] || '0').replace(/,/g, '')) || 0;
      });
      const kRatio = kTotal > 0 ? ((kPur / kTotal) * 100).toFixed(1) + '%' : '0.0%';
      if (byId('lmZpKpiTotal')) byId('lmZpKpiTotal').textContent = kTotal.toLocaleString();
      if (byId('lmZpKpiPur')) byId('lmZpKpiPur').textContent = kPur.toLocaleString();
      if (byId('lmZpKpiZero')) byId('lmZpKpiZero').textContent = kZero.toLocaleString();
      if (byId('lmZpKpiRatio')) byId('lmZpKpiRatio').textContent = kRatio;
      const footRow = (t.headers || []).map((_, ci) => {
        if (ci === 0) return 'TOTAL';
        if (ci === 1) return `Shops: ${filteredRows.length.toLocaleString()}`;
        if (ci === sIdx) return `Pur: ${kPur} | Zero: ${kZero}`;
        if (ci === aIdx) return activeSum.toLocaleString();
        return '';
      });
      t = { ...t, rows: filteredRows, footer: [footRow] };
      if (selDsr !== 'ALL DSR') dsrLabel += ` • ${selDsr}`;
      if (selSec !== 'ALL SECTION') dsrLabel += ` • ${selSec}`;
      if (lmZeroState.status !== 'all') dsrLabel += ` • ${lmZeroState.status === 'zero' ? 'Zero Only' : 'Purchased Only'}`;
      setViewerStatus('', false);
    } else if (tableKey === 'zeroBrand' && t && Array.isArray(t.rows)) {
      const selDsr = dsrFilter || 'ALL DSR';
      const selBrand = brandFilter || 'ALL BRAND';
      const selSec = lmZeroState.section || 'ALL SECTION';
      const q = String(lmZeroState.search || '').trim().toLowerCase();
      const dIdx = findHeaderColIndex(t.headers, 'DSR');
      const secIdx = findHeaderColIndex(t.headers, 'SECTION');

      let fHeaders = t.headers || [];
      let fRows = t.rows.filter((r) => {
        if (selDsr !== 'ALL DSR' && dIdx >= 0 && String(r[dIdx] || '').trim().toUpperCase() !== String(selDsr).trim().toUpperCase()) return false;
        if (selSec !== 'ALL SECTION' && secIdx >= 0 && String(r[secIdx] || '').trim() !== selSec) return false;
        if (q && !r.slice(0, 4).some((c) => String(c || '').toLowerCase().includes(q))) return false;
        return true;
      });
      if (selDsr !== 'ALL DSR') dsrLabel += ` • ${selDsr}`;
      if (selSec !== 'ALL SECTION') dsrLabel += ` • ${selSec}`;

      // Default "-- No Selection --" so Brand Wise opens instantly without rendering 2,449 x 20+ cells
      const targetBrandNorm = String(selBrand || 'NONE').trim().toUpperCase();
      if (!targetBrandNorm || targetBrandNorm === 'NONE') {
        if (byId('lmZpKpiTotal')) byId('lmZpKpiTotal').textContent = fRows.length.toLocaleString();
        if (byId('lmZpKpiPur')) byId('lmZpKpiPur').textContent = '0';
        if (byId('lmZpKpiZero')) byId('lmZpKpiZero').textContent = '0';
        if (byId('lmZpKpiRatio')) byId('lmZpKpiRatio').textContent = '0.0%';
        const zWrapN = byId('lmZeroControlsWrap');
        if (zWrapN) zWrapN.style.display = 'flex';
        const sWrapN = byId('lmViewerSideWrap');
        if (sWrapN) sWrapN.style.display = 'none';
        updateZeroStatusPillStyles();
        setViewerStatus('', false);
        if (meta) meta.textContent = `${snap.monthLabel}${dsrLabel} • ${fRows.length.toLocaleString()} shops (No Brand Selected) • Saved ${new Date(snap.savedAt).toLocaleString()}`;
        tbl.innerHTML = '<thead><tr>'
          + ['POP CODE', 'POP NAME', 'DSR NAME', 'SECTION'].map((h) => `<th style="background:#1e3a8a;color:#ffffff;font-weight:800;font-size:11px;padding:7px 10px;text-align:left;border-right:1px solid #2563eb;border-bottom:2px solid #0f172a;">${h}</th>`).join('')
          + '</tr></thead><tbody><tr><td colspan="4" style="padding:20px 14px;font-weight:700;color:#475569;font-size:12.5px;">Koi Brand select nahi hai — upar Brand dropdown se apna Brand (ya All Brands) select karein.</td></tr></tbody>';
        return;
      }

      // Case-insensitive, trimmed Brand column match so Brand: CAFE ALWAYS hides other columns
      let singleBrandIdx = -1;
      if (targetBrandNorm && targetBrandNorm !== 'ALL BRAND' && fHeaders.length > 4) {
        singleBrandIdx = fHeaders.findIndex((h, hi) => hi >= 4 && String(h || '').trim().toUpperCase() === targetBrandNorm);
      }
      if (singleBrandIdx >= 4) {
        fHeaders = [fHeaders[0], fHeaders[1], fHeaders[2], fHeaders[3], fHeaders[singleBrandIdx]];
        fRows = fRows.map((r) => [r[0], r[1], r[2], r[3], r[singleBrandIdx]]);
        dsrLabel += ` • ${fHeaders[4]}`;
      }

      // Compute KPI totals & apply Status filter pill (Show All / Zero Only / Purchased Only)
      let kTotal = fRows.length, kPur = 0, kZero = 0;
      const isRowPurchased = (r) => {
        if (singleBrandIdx >= 4) return String(r[4] || '').toLowerCase().includes('purch');
        return r.slice(4).some((c) => String(c || '').toLowerCase().includes('purch'));
      };
      fRows.forEach((r) => { if (isRowPurchased(r)) kPur++; else kZero++; });
      fRows = fRows.filter((r) => {
        if (lmZeroState.status === 'zero') return !isRowPurchased(r);
        if (lmZeroState.status === 'pur') return isRowPurchased(r);
        return true;
      });
      const kRatio = kTotal > 0 ? ((kPur / kTotal) * 100).toFixed(1) + '%' : '0.0%';
      if (byId('lmZpKpiTotal')) byId('lmZpKpiTotal').textContent = kTotal.toLocaleString();
      if (byId('lmZpKpiPur')) byId('lmZpKpiPur').textContent = kPur.toLocaleString();
      if (byId('lmZpKpiZero')) byId('lmZpKpiZero').textContent = kZero.toLocaleString();
      if (byId('lmZpKpiRatio')) byId('lmZpKpiRatio').textContent = kRatio;

      const footRow = fHeaders.map((_, ci) => {
        if (ci === 0) return 'TOTAL';
        if (ci === 1) return `Shops: ${fRows.length.toLocaleString()}`;
        if (ci < 4) return '';
        let pur = 0;
        fRows.forEach((r) => { if (String(r[ci] || '').toLowerCase().includes('purch')) pur++; });
        return `${pur} / ${fRows.length - pur}`;
      });
      t = { ...t, headers: fHeaders, rows: fRows, footer: [footRow] };
      if (!t.rows.length && kTotal === 0) {
        setViewerStatus('ℹ️ Brand Wise Zero Purchase rows capture karne ke liye Admin se ek bar "Backup to LM" click karein.', false);
      } else {
        setViewerStatus('', false);
      }
    } else {
      setViewerStatus('', false);
    }

    // Show/hide Zero Purchase KPI bar + side-by-side DSR Summary panel
    const zWrap = byId('lmZeroControlsWrap');
    if (zWrap) zWrap.style.display = (tableKey === 'zeroShop' || tableKey === 'zeroBrand') ? 'flex' : 'none';
    if (tableKey === 'zeroShop') {
      renderViewerSideDsrPanel(snap, dsrFilter || 'ALL DSR');
    } else {
      const sWrap = byId('lmViewerSideWrap');
      if (sWrap) sWrap.style.display = 'none';
    }
    updateZeroStatusPillStyles();

    if (!t) {
      tbl.innerHTML = '<tbody><tr><td style="padding:20px;text-align:center;color:var(--text-muted);">Table not found in this backup.</td></tr></tbody>';
      return;
    }
    if (meta) meta.textContent = `${snap.monthLabel}${dsrLabel} • ${(t.rows || []).length} rows${t.exeInfo ? ' • Exe: ' + t.exeInfo : ''} • Saved ${new Date(snap.savedAt).toLocaleString()}`;
    const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    tbl.style.borderCollapse = 'separate';
    tbl.style.borderSpacing = '0';
    tbl.style.fontVariantNumeric = 'tabular-nums';
    const isDark = document.body.classList.contains('dark');
    const rowBgEven = isDark ? '#0f172a' : '#ffffff';
    const rowBgOdd = isDark ? '#1e293b' : '#f1f5f9';
    const subBg = isDark ? '#1e3a5f' : '#dbeafe';
    const subText = isDark ? '#f8fafc' : '#000000';
    const cellText = isDark ? '#f1f5f9' : '#0f172a';
    const firstColText = isDark ? '#ffffff' : '#000000';
    const borderCol = isDark ? '#475569' : '#cbd5e1';
    let html = '';
    const isDivTable = tableKey === 'dsrDivision';
    const cellPad = isDivTable ? '4px 6px' : '4px 8px';
    const cellFs = isDivTable ? '11px' : '11.5px';
    if (isDivTable) {
      const subCols = ['TARGET', 'ACHIV', 'BTG', 'ACHIV %', 'RPD'];
      const groups = [
        { label: 'BAKERY (BAK)', bg: '#1d4ed8', bd: '#1e40af' },
        { label: 'BISCUITS (BIS)', bg: '#15803d', bd: '#166534' },
        { label: 'CONFECTIONERY (CONF)', bg: '#b45309', bd: '#92400e' },
        { label: 'TOTAL (ALL DIVISIONS)', bg: '#047857', bd: '#065f46' }
      ];
      html += '<thead>';
      html += '<tr>'
        + `<th rowspan="2" style="background:#1e3a8a;color:#ffffff;font-weight:800;font-size:11px;padding:5px 8px;text-align:left;vertical-align:middle;position:sticky;top:0;left:0;z-index:8;box-shadow:2px 0 5px rgba(15,23,42,0.22);white-space:nowrap;border-right:1px solid #334155;border-bottom:2px solid #0f172a;">DSR NAME</th>`
        + groups.map((g) => `<th colspan="5" style="background:${g.bg};color:#ffffff;font-weight:800;font-size:10.5px;padding:4px 6px;text-align:center;position:sticky;top:0;z-index:5;white-space:nowrap;border-right:1px solid ${g.bd};border-bottom:1px solid rgba(255,255,255,0.25);">${g.label}</th>`).join('')
        + '</tr>';
      html += '<tr>'
        + groups.map((g) => subCols.map((sc) => `<th style="background:${g.bg};color:#ffffff;font-weight:800;font-size:10px;padding:4px 6px;text-align:right;position:sticky;top:24px;z-index:5;white-space:nowrap;border-right:1px solid ${g.bd};border-bottom:2px solid #0f172a;">${sc}</th>`).join('')).join('')
        + '</tr>';
      html += '</thead>';
    } else if (t.headers && t.headers.length) {
      html += '<thead><tr>' + t.headers.map((h, ci) => {
        const stickyLeft = ci === 0 ? 'left:0;z-index:6;box-shadow:2px 0 5px rgba(15,23,42,0.22);' : 'z-index:4;';
        return `<th style="background:#1e3a8a;color:#ffffff;font-weight:800;font-size:11px;padding:6px 8px;text-align:${ci === 0 ? 'left' : 'right'};position:sticky;top:0;${stickyLeft}white-space:nowrap;border-right:1px solid #2563eb;border-bottom:2px solid #0f172a;">${esc(h)}</th>`;
      }).join('') + '</tr></thead>';
    }
    html += '<tbody>' + (t.rows || []).map((r, i) => {
      const rowLabel = String(r[0] || '').toUpperCase();
      const isSubtotal = rowLabel.startsWith('TOTAL TSE:') || rowLabel.startsWith('TOTAL TSM:') || rowLabel.includes('SUBTOTAL');
      const bg = isSubtotal ? subBg : (i % 2 ? rowBgOdd : rowBgEven);
      const txt = isSubtotal ? subText : cellText;
      const borderTop = isSubtotal ? 'border-top:1.5px solid #1e3a8a;' : '';
      const borderBot = isSubtotal ? 'border-bottom:1.5px solid #1e3a8a;' : `border-bottom:1px solid ${borderCol};`;
      const wt = isSubtotal ? '800' : '600';
      return `<tr>` + r.map((c, ci) => {
        const stickyLeft = ci === 0
          ? `position:sticky;left:0;z-index:3;background:${bg};color:${isSubtotal ? subText : firstColText};font-weight:800;text-align:left;box-shadow:2px 0 4px rgba(15,23,42,0.12);`
          : `background:${bg};color:${txt};font-weight:${wt};text-align:right;`;
        let extraColStyle = '';
        if (!isDark && (tableKey === 'zeroShop' || tableKey === 'zeroBrand') && ci > 0) {
          const cv = String(c || '').trim().toLowerCase();
          if (cv === 'purchased') extraColStyle = 'background:#dcfce7;color:#166534;font-weight:800;text-align:center;';
          else if (cv === 'zero' || cv === 'zero purchase') extraColStyle = 'background:#fee2e2;color:#991b1b;font-weight:800;text-align:center;';
        }
        return `<td style="padding:${cellPad};font-size:${cellFs};line-height:1.25;border-right:1px solid ${borderCol};${borderTop}${borderBot}white-space:nowrap;${stickyLeft}${extraColStyle}">${esc(c)}</td>`;
      }).join('') + '</tr>';
    }).join('') + '</tbody>';
    if (t.footer && t.footer.length) {
      html += '<tfoot>' + t.footer.map((r) => '<tr>' + r.map((c, ci) => {
        const stickyLeft = ci === 0 ? 'left:0;z-index:6;text-align:left;box-shadow:2px 0 5px rgba(15,23,42,0.28);' : 'z-index:4;text-align:right;';
        return `<td style="padding:${cellPad};font-size:${cellFs};font-weight:800;background:#0f172a;color:#ffffff;position:sticky;bottom:0;${stickyLeft}white-space:nowrap;border-right:1px solid #334155;border-top:2px solid #1e3a8a;">${esc(c)}</td>`;
      }).join('') + '</tr>').join('') + '</tfoot>';
    }
    tbl.innerHTML = html;
    ensureLmExcelNavStyles();
    tbl.dataset.navBound = tbl.dataset.navBound || '';
    if (!tbl.dataset.navBound) {
      tbl.dataset.navBound = '1';
      tbl.addEventListener('click', (ev) => {
        const td = ev.target && ev.target.closest ? ev.target.closest('tbody td') : null;
        if (!td || !tbl.contains(td)) return;
        const tr = td.parentElement;
        const rows = Array.from(tbl.querySelectorAll('tbody tr'));
        const rIdx = rows.indexOf(tr);
        const cells = Array.from(tr.children);
        const cIdx = cells.indexOf(td);
        if (rIdx >= 0 && cIdx >= 0) {
          selectLmViewerCell(rIdx, cIdx, false);
        }
      });
    }
    // Bind Brand Tracker double-click drill-down inside Saved LM Backups (Brand -> SKU Breakdown, Total/Unique Shops -> Purchased Shops)
    tbl.dataset.lmBtKey = tableKey;
    tbl.dataset.lmBtDsr = dsrFilter || 'ALL DSR';
    tbl.dataset.lmBtMonth = snap ? (snap.monthKey || '') : '';
    if (tableKey === 'brandTracker') {
      const hdrsUp = (t.headers || []).map((h) => String(h || '').trim().toUpperCase());
      const totIdx = hdrsUp.indexOf('TOTAL SHOPS');
      const uniqIdx = hdrsUp.indexOf('UNIQUE SHOPS');
      tbl.querySelectorAll('tbody tr').forEach((tr) => {
        const bName = tr.children[0] ? String(tr.children[0].textContent || '').trim() : '';
        if (!bName || bName.toUpperCase().startsWith('GRAND TOTAL')) return;
        const cells = tr.children;
        [totIdx, uniqIdx].forEach((ci) => {
          if (ci >= 0 && cells[ci]) {
            cells[ci].style.textDecoration = 'underline dotted';
            cells[ci].style.color = '#1d4ed8';
            cells[ci].style.fontWeight = '700';
            cells[ci].title = 'Double-click: view shops where this brand was delivered';
          }
        });
      });
    }
    if (!tbl.dataset.lmDblBound) {
      tbl.dataset.lmDblBound = '1';
      tbl.addEventListener('dblclick', (ev) => {
        if (tbl.dataset.lmBtKey !== 'brandTracker') return;
        const td = ev.target && ev.target.closest ? ev.target.closest('tbody td') : null;
        if (!td || !tbl.contains(td)) return;
        const tr = td.parentElement;
        const brandName = tr.children[0] ? String(tr.children[0].textContent || '').trim() : '';
        if (!brandName || brandName.toUpperCase().startsWith('GRAND TOTAL')) return;
        const colHdrs = Array.from(tbl.querySelectorAll('thead th')).map((th) => String(th.textContent || '').trim().toUpperCase());
        const ci = Array.from(tr.children).indexOf(td);
        const hdrName = colHdrs[ci] || '';
        const activeDsr = tbl.dataset.lmBtDsr || 'ALL DSR';
        const prevTso = state.selectedTSO;
        const prevDsr = state.selectedDSR;
        try {
          state.selectedTSO = 'ALL TSO';
          state.selectedDSR = activeDsr;
          if (hdrName === 'TOTAL SHOPS' || hdrName === 'UNIQUE SHOPS') {
            if (typeof openSkuShopsModal === 'function') openSkuShopsModal(brandName, null);
          } else {
            if (typeof openBrandModal === 'function') openBrandModal(brandName, true);
          }
        } finally {
          state.selectedTSO = prevTso;
          state.selectedDSR = prevDsr;
        }
      });
    }

    // Reset selection cleanly when switching table/month
    lmNavState.row = -1;
    lmNavState.col = 0;
  }

  const lmNavState = { row: -1, col: 0, keyBound: false };
  const lmZeroState = { mode: 'overall', status: 'all', section: 'ALL SECTION', search: '' };

  function syncSectionDropdownForViewer(snap, tableKey) {
    tableKey = effectiveZeroTableKey(tableKey);
    const secSel = byId('lmViewerSectionSelect');
    if (!secSel) return 'ALL SECTION';
    const isZero = tableKey === 'zeroShop' || tableKey === 'zeroBrand';
    if (!isZero) {
      secSel.value = 'ALL SECTION';
      return 'ALL SECTION';
    }
    const t = snap && snap.tables ? snap.tables[tableKey] : null;
    const secIdx = t ? findHeaderColIndex(t.headers, 'SECTION') : -1;
    const set = new Set();
    if (t && secIdx >= 0 && Array.isArray(t.rows)) {
      t.rows.forEach((r) => {
        const v = String(r[secIdx] || '').trim();
        if (v) set.add(v);
      });
    }
    const secs = Array.from(set).sort((a, b) => a.localeCompare(b));
    const prev = lmZeroState.section || 'ALL SECTION';
    let opts = '<option value="ALL SECTION">All Sections</option>';
    secs.forEach((s) => {
      const ss = String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
      opts += `<option value="${ss}">${ss}</option>`;
    });
    secSel.innerHTML = opts;
    secSel.value = (prev === 'ALL SECTION' || secs.includes(prev)) ? prev : 'ALL SECTION';
    lmZeroState.section = secSel.value;
    return secSel.value;
  }

  function updateZeroStatusPillStyles() {
    const modeMap = { overall: 'lmZpModeOverall', brand: 'lmZpModeBrand' };
    Object.entries(modeMap).forEach(([k, id]) => {
      const el = byId(id);
      if (!el) return;
      el.classList.toggle('btn-primary', lmZeroState.mode === k);
      el.classList.toggle('btn-secondary', lmZeroState.mode !== k);
    });
    const map = { all: 'lmZpBtnAll', zero: 'lmZpBtnZero', pur: 'lmZpBtnPur' };
    Object.entries(map).forEach(([k, id]) => {
      const el = byId(id);
      if (!el) return;
      el.classList.toggle('btn-primary', lmZeroState.status === k);
      el.classList.toggle('btn-secondary', lmZeroState.status !== k);
    });
  }

  function renderViewerSideDsrPanel(snap, activeDsr) {
    const wrap = byId('lmViewerSideWrap');
    const tbl = byId('lmViewerSideDsrTable');
    if (!wrap || !tbl) return;
    const zDsr = snap && snap.tables ? snap.tables.zeroDsr : null;
    if (!zDsr || !Array.isArray(zDsr.rows) || !zDsr.rows.length) {
      wrap.style.display = 'none';
      return;
    }
    wrap.style.display = 'block';
    const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    let html = '<thead><tr>' + (zDsr.headers || []).map((h, ci) =>
      `<th style="background:#1e3a8a;color:#fff;font-weight:800;font-size:10px;padding:5px 6px;text-align:${ci === 0 ? 'left' : 'right'};position:sticky;top:25px;z-index:7;white-space:nowrap;border-right:1px solid #2563eb;border-bottom:2px solid #0f172a;">${esc(h)}</th>`
    ).join('') + '</tr></thead>';
    html += '<tbody>' + zDsr.rows.map((r, i) => {
      const dsrName = String(r[0] || '').trim();
      const isAct = activeDsr && activeDsr !== 'ALL DSR' && dsrName.toUpperCase() === String(activeDsr).trim().toUpperCase();
      const bg = isAct ? '#fef08a' : (i % 2 ? '#f1f5f9' : '#ffffff');
      return `<tr class="lm-side-dsr-row" data-dsr="${dsrName.replace(/"/g, '&quot;')}" style="cursor:pointer;">` + r.map((c, ci) =>
        `<td style="padding:4px 6px;font-size:11px;font-weight:${ci === 0 || isAct ? '800' : '600'};color:${ci === 0 || isAct ? '#000000' : '#0f172a'};text-align:${ci === 0 ? 'left' : 'right'};background:${bg};border-right:1px solid #cbd5e1;border-bottom:1px solid #cbd5e1;white-space:nowrap;">${esc(c)}</td>`
      ).join('') + '</tr>';
    }).join('') + '</tbody>';
    if (zDsr.footer && zDsr.footer.length) {
      html += '<tfoot>' + zDsr.footer.map((r) => '<tr>' + r.map((c, ci) =>
        `<td style="padding:5px 6px;font-size:10.5px;font-weight:800;background:#0f172a;color:#fff;text-align:${ci === 0 ? 'left' : 'right'};position:sticky;bottom:0;white-space:nowrap;border-right:1px solid #334155;">${esc(c)}</td>`
      ).join('') + '</tr>').join('') + '</tfoot>';
    }
    tbl.innerHTML = html;
    tbl.querySelectorAll('tr.lm-side-dsr-row').forEach((tr) => {
      tr.addEventListener('click', () => {
        const picked = tr.getAttribute('data-dsr') || 'ALL DSR';
        const dsrSel = byId('lmViewerDsrSelect');
        if (!dsrSel) return;
        const nextVal = (dsrSel.value === picked) ? 'ALL DSR' : picked;
        dsrSel.value = nextVal;
        const k = byId('lmViewerMonthSelect')?.value;
        const tKey = byId('lmViewerTableSelect')?.value || 'zeroShop';
        const brSel = byId('lmViewerBrandSelect')?.value || 'NONE';
        renderViewerTable(cachedViewerMap[k], tKey, nextVal, brSel);
      });
    });
  }

  function ensureLmExcelNavStyles() {
    if (document.getElementById('lmExcelNavStyle')) return;
    const st = document.createElement('style');
    st.id = 'lmExcelNavStyle';
    st.textContent = `
      #lmViewerPreviewTable tbody tr { cursor: pointer; }
      #lmViewerPreviewTable tbody tr:hover > td { filter: brightness(0.96); }
      body.dark #lmViewerPreviewTable tbody tr:hover > td { filter: brightness(1.12); }
      #lmViewerPreviewTable tbody tr.lm-row-active > td {
        background: #fef08a !important;
        color: #000000 !important;
        border-top: 1.5px solid #16a34a !important;
        border-bottom: 1.5px solid #16a34a !important;
      }
      body.dark #lmViewerPreviewTable tbody tr.lm-row-active > td {
        background: #1e40af !important;
        color: #ffffff !important;
        border-top: 1.5px solid #60a5fa !important;
        border-bottom: 1.5px solid #60a5fa !important;
      }
      #lmViewerPreviewTable tbody td.lm-cell-active {
        outline: 2px solid #16a34a !important;
        outline-offset: -2px;
        background: #fef9c3 !important;
        color: #000000 !important;
      }
      body.dark #lmViewerPreviewTable tbody td.lm-cell-active {
        outline: 2px solid #38bdf8 !important;
        outline-offset: -2px;
        background: #1d4ed8 !important;
        color: #ffffff !important;
      }
    `;
    document.head.appendChild(st);
  }

  function selectLmViewerCell(rIdx, cIdx, shouldScroll) {
    const tbl = byId('lmViewerPreviewTable');
    if (!tbl) return;
    const rows = Array.from(tbl.querySelectorAll('tbody tr'));
    if (!rows.length) return;
    const clampedR = Math.max(0, Math.min(rows.length - 1, rIdx));
    const tr = rows[clampedR];
    const cells = Array.from(tr.children);
    if (!cells.length) return;
    const clampedC = Math.max(0, Math.min(cells.length - 1, cIdx));

    tbl.querySelectorAll('tbody tr.lm-row-active').forEach((el) => el.classList.remove('lm-row-active'));
    tbl.querySelectorAll('tbody td.lm-cell-active').forEach((el) => el.classList.remove('lm-cell-active'));

    tr.classList.add('lm-row-active');
    const td = cells[clampedC];
    if (td) td.classList.add('lm-cell-active');

    lmNavState.row = clampedR;
    lmNavState.col = clampedC;

    if (shouldScroll && td && typeof td.scrollIntoView === 'function') {
      td.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }

  let cachedViewerMap = {};

  function bindLmBackupUi() {
    if (!lmNavState.keyBound) {
      lmNavState.keyBound = true;
      document.addEventListener('keydown', (ev) => {
        const modal = byId('lmBackupViewerModal');
        if (!modal || modal.classList.contains('hidden')) return;
        const tag = (ev.target && ev.target.tagName) ? ev.target.tagName.toUpperCase() : '';
        if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
        const tbl = byId('lmViewerPreviewTable');
        if (!tbl) return;
        const rows = tbl.querySelectorAll('tbody tr');
        if (!rows.length) return;

        if (ev.key === 'ArrowDown') {
          ev.preventDefault();
          const nextR = lmNavState.row < 0 ? 0 : lmNavState.row + 1;
          selectLmViewerCell(nextR, lmNavState.col, true);
        } else if (ev.key === 'ArrowUp') {
          ev.preventDefault();
          const prevR = lmNavState.row < 0 ? 0 : lmNavState.row - 1;
          selectLmViewerCell(prevR, lmNavState.col, true);
        } else if (ev.key === 'ArrowRight') {
          ev.preventDefault();
          const r = lmNavState.row < 0 ? 0 : lmNavState.row;
          selectLmViewerCell(r, lmNavState.col + 1, true);
        } else if (ev.key === 'ArrowLeft') {
          ev.preventDefault();
          const r = lmNavState.row < 0 ? 0 : lmNavState.row;
          selectLmViewerCell(r, lmNavState.col - 1, true);
        } else if (ev.key === 'Home') {
          ev.preventDefault();
          const r = lmNavState.row < 0 ? 0 : lmNavState.row;
          selectLmViewerCell(r, 0, true);
        } else if (ev.key === 'End') {
          ev.preventDefault();
          const r = lmNavState.row < 0 ? 0 : lmNavState.row;
          const cols = rows[r] ? rows[r].children.length : 1;
          selectLmViewerCell(r, cols - 1, true);
        }
      });
    }
    const monthInput = byId('adminLmBackupMonth');
    if (monthInput && !monthInput.value) monthInput.value = defaultMonthKey();

    byId('btnAdminBackupToLm')?.addEventListener('click', async () => {
      const btn = byId('btnAdminBackupToLm');
      const mk = (byId('adminLmBackupMonth')?.value || defaultMonthKey()).trim();
      if (btn) { btn.disabled = true; btn.textContent = '⏳ Backing up...'; }
      setStatus('Capturing all tables + Brand Tracker per DSR...', false);
      try {
        const snap = captureSnapshot(mk);
        saveLocalSnapshot(snap);
        const [fbOk, driveRes] = await Promise.all([
          uploadSnapshotToFirebase(snap),
          uploadSnapshotToDrive(snap)
        ]);
        const dsrCount = Object.keys(snap.brandTrackerByDsr || {}).filter((k) => k !== 'ALL DSR').length;
        const parts = [`✅ ${snap.monthLabel} (${snap.totalRows} rows, ${dsrCount} DSRs)`];
        if (driveRes.ok) parts.push(`Drive: ${driveRes.fileName} saved`);
        if (fbOk && fbOk.ok) parts.push('Cloud: Saved');
        else if (fbOk && !fbOk.ok) parts.push(`⚠️ Cloud: ${fbOk.reason}`);
        if (!driveRes.ok) {
          parts.push(`⚠️ Drive: ${driveRes.reason}`);
        }
        setStatus(parts.join(' • '), !driveRes.ok && !(fbOk && fbOk.ok));
      } catch (err) {
        setStatus('Backup error: ' + (err.message || err), true);
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = '📦 Backup to LM'; }
      }
    });

    byId('btnAdminExportLmExcel')?.addEventListener('click', async () => {
      const mk = (byId('adminLmBackupMonth')?.value || defaultMonthKey()).trim();
      setStatus('Generating multi-sheet Excel...', false);
      const snap = captureSnapshot(mk);
      const fmtName = await exportSnapshotToExcel(snap);
      setStatus(`📥 ${fmtName} downloaded for ${snap.monthLabel} (${snap.totalRows} rows)`, false);
    });

    byId('btnAdminViewLmBackups')?.addEventListener('click', async () => {
      const modal = byId('lmBackupViewerModal');
      if (!modal) return;
      modal.classList.remove('hidden');
      const mSel = byId('lmViewerMonthSelect');
      const tSel = byId('lmViewerTableSelect');
      if (mSel) mSel.innerHTML = '<option value="">Loading saved backups...</option>';
      setViewerStatus('', false);
      cachedViewerMap = await fetchAllSavedSnapshots();
      const keys = Object.keys(cachedViewerMap).sort().reverse();
      if (!keys.length) {
        if (mSel) mSel.innerHTML = '<option value="">No backups yet</option>';
        renderViewerTable(null, '');
        return;
      }
      if (mSel) mSel.innerHTML = keys.map((k) => `<option value="${k}">${monthLabelFromKey(k)} (${k})</option>`).join('');
      const tKey = tSel ? tSel.value : 'dsrSummary';
      const dsrSel = syncDsrDropdownForViewer(cachedViewerMap[keys[0]], tKey);
      renderViewerTable(cachedViewerMap[keys[0]], tKey, dsrSel);
    });

    byId('lmViewerMonthSelect')?.addEventListener('change', (e) => {
      const k = e.target.value;
      const tKey = byId('lmViewerTableSelect')?.value || 'dsrSummary';
      const dsrSel = syncDsrDropdownForViewer(cachedViewerMap[k], tKey);
      renderViewerTable(cachedViewerMap[k], tKey, dsrSel);
    });

    byId('lmViewerTableSelect')?.addEventListener('change', (e) => {
      const k = byId('lmViewerMonthSelect')?.value;
      const tKey = e.target.value;
      const dsrSel = syncDsrDropdownForViewer(cachedViewerMap[k], tKey);
      const brSel = syncBrandDropdownForViewer(cachedViewerMap[k], tKey);
      syncSectionDropdownForViewer(cachedViewerMap[k], tKey);
      renderViewerTable(cachedViewerMap[k], tKey, dsrSel, brSel);
    });

    byId('lmViewerDsrSelect')?.addEventListener('change', (e) => {
      const k = byId('lmViewerMonthSelect')?.value;
      const tKey = byId('lmViewerTableSelect')?.value || 'brandTracker';
      const brSel = byId('lmViewerBrandSelect')?.value || 'NONE';
      renderViewerTable(cachedViewerMap[k], tKey, e.target.value, brSel);
    });

    byId('lmViewerBrandSelect')?.addEventListener('change', (e) => {
      const k = byId('lmViewerMonthSelect')?.value;
      const tKey = byId('lmViewerTableSelect')?.value || 'zeroBrand';
      const dsrSel = byId('lmViewerDsrSelect')?.value || 'ALL DSR';
      renderViewerTable(cachedViewerMap[k], tKey, dsrSel, e.target.value);
    });

    byId('lmViewerSectionSelect')?.addEventListener('change', (e) => {
      lmZeroState.section = e.target.value || 'ALL SECTION';
      const k = byId('lmViewerMonthSelect')?.value;
      const tKey = byId('lmViewerTableSelect')?.value || 'zeroShop';
      const dsrSel = byId('lmViewerDsrSelect')?.value || 'ALL DSR';
      const brSel = byId('lmViewerBrandSelect')?.value || 'NONE';
      renderViewerTable(cachedViewerMap[k], tKey, dsrSel, brSel);
    });

    byId('lmViewerSearchInput')?.addEventListener('input', (e) => {
      lmZeroState.search = e.target.value || '';
      const k = byId('lmViewerMonthSelect')?.value;
      const tKey = byId('lmViewerTableSelect')?.value || 'zeroShop';
      const dsrSel = byId('lmViewerDsrSelect')?.value || 'ALL DSR';
      const brSel = byId('lmViewerBrandSelect')?.value || 'NONE';
      renderViewerTable(cachedViewerMap[k], tKey, dsrSel, brSel);
    });

    [['lmZpModeOverall', 'overall'], ['lmZpModeBrand', 'brand']].forEach(([id, md]) => {
      byId(id)?.addEventListener('click', () => {
        lmZeroState.mode = md;
        const k = byId('lmViewerMonthSelect')?.value;
        const tKey = byId('lmViewerTableSelect')?.value || 'zeroPurchase';
        const dsrSel = syncDsrDropdownForViewer(cachedViewerMap[k], tKey);
        const brSel = syncBrandDropdownForViewer(cachedViewerMap[k], tKey, md === 'brand');
        syncSectionDropdownForViewer(cachedViewerMap[k], tKey);
        renderViewerTable(cachedViewerMap[k], tKey, dsrSel, brSel);
      });
    });

    [['lmZpBtnAll', 'all'], ['lmZpBtnZero', 'zero'], ['lmZpBtnPur', 'pur']].forEach(([id, st]) => {
      byId(id)?.addEventListener('click', () => {
        lmZeroState.status = st;
        const k = byId('lmViewerMonthSelect')?.value;
        const tKey = byId('lmViewerTableSelect')?.value || 'zeroShop';
        const dsrSel = byId('lmViewerDsrSelect')?.value || 'ALL DSR';
        const brSel = byId('lmViewerBrandSelect')?.value || 'NONE';
        renderViewerTable(cachedViewerMap[k], tKey, dsrSel, brSel);
      });
    });

    byId('btnLmViewerExportExcel')?.addEventListener('click', async () => {
      const k = byId('lmViewerMonthSelect')?.value;
      if (!k || !cachedViewerMap[k]) {
        setViewerStatus('Pehle koi saved month select karein.', true);
        return;
      }
      try {
        const fmtName = await exportSnapshotToExcel(cachedViewerMap[k]);
        setViewerStatus(`✅ ${fmtName} downloaded: Mayfair_LM_Backup_${k}`, false);
      } catch (err) {
        setViewerStatus('Excel export error: ' + (err.message || err), true);
      }
    });

    byId('btnLmViewerExportTable')?.addEventListener('click', () => {
      const tbl = byId('lmViewerPreviewTable');
      const btn = byId('btnLmViewerExportTable');
      if (typeof exportHtmlTableToStyledExcel === 'function' && tbl) {
        exportHtmlTableToStyledExcel(tbl, btn);
        setViewerStatus('✅ Current table exported!', false);
      } else {
        setViewerStatus('Excel export helper available nahi hai.', true);
      }
    });

    byId('btnLmViewerPushDrive')?.addEventListener('click', async () => {
      const k = byId('lmViewerMonthSelect')?.value;
      if (!k || !cachedViewerMap[k]) return;
      const btn = byId('btnLmViewerPushDrive');
      if (btn) { btn.disabled = true; btn.textContent = '⏳ Uploading...'; }
      const res = await uploadSnapshotToDrive(cachedViewerMap[k]);
      if (btn) { btn.disabled = false; btn.textContent = '☁️ Save to Drive'; }
      if (res.ok) {
        setViewerStatus(`✅ Google Drive folder me save ho gaya: ${res.fileName}`, false);
      } else {
        setViewerStatus(`⚠️ Drive upload failed: ${res.reason}`, true);
      }
    });

    byId('btnCloseLmBackupViewer')?.addEventListener('click', () => byId('lmBackupViewerModal')?.classList.add('hidden'));
    byId('lmBackupViewerBackdrop')?.addEventListener('click', () => byId('lmBackupViewerModal')?.classList.add('hidden'));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindLmBackupUi, { once: true });
  } else {
    bindLmBackupUi();
  }
})();
