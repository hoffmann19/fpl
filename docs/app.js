/**
 * FPL: BLUE SQUARE - UNIFIED 1-VIEW DASHBOARD
 * Modern, high-density, single-screen visualizer for FPL Gameweek Totals, Transfers, and FDR Matrix.
 */

// Global Application State
let appData = null;
let activeSeason = '2026_27';
let currentGW = 7;
let latestGW = 7;
let selectedManager = null;
let totalsSortMetric = 'rank';  // 'rank', 'manager', 'gw_net', 'overall', 'saved_ft', 'fdr_3w', 'fdr_5w', 'captain', 'chip', 'value'
let totalsSortAsc = true;
let totalsSearchFilter = '';
let fdrHorizon = 5;            // 2, 3, 5, 8, or 38
let fdrSortMode = 'easiest';    // 'easiest', 'hardest', 'club_best', 'club_worst', 'alpha'
let fdrMetricMode = 'overall';  // 'overall', 'attack', 'defense'
let fdrSearchQuery = '';
let fdrSquadFilterOnly = false;
let allTransfersExpanded = false;
let lineupsLayout = 'cards';       // 'cards' or 'pitch'
let lineupsScope = 'all';          // 'all' or 'xi'
let lineupsSortMode = 'gw_net';    // 'gw_net', 'rank', 'bench_pts', 'alpha'
let lineupsSearchQuery = '';
let lineupsSelectedOnly = false;
let lineupsPanelCollapsed = true;  // Whole Gameweek Lineups panel collapsed by default
let expandedLineupManagers = new Set(); // Individual manager cards expanded in Cards view
let matchupsLayout = 'pitch';      // 'pitch' or 'tiers'
let matchupsHorizon = 1;           // 1, 3, or 5
let matchupsScope = 'all';         // 'all' or 'xi'
let matchupsPosFilter = 'all';     // 'all', 'att', 'def'
let matchupsSortMode = 'easiest';  // 'easiest', 'hardest', 'most_good', 'most_poor', 'rank'
let matchupsSearchQuery = '';

// Premier League Club Mapping (Short Code -> Full Display Name)
const PL_TEAM_NAMES = {
  'ARS': 'Arsenal',
  'AVL': 'Aston Villa',
  'BHA': 'Brighton',
  'BOU': 'Bournemouth',
  'BRE': 'Brentford',
  'CHE': 'Chelsea',
  'COV': 'Coventry City',
  'CRY': 'Crystal Palace',
  'EVE': 'Everton',
  'FUL': 'Fulham',
  'HUL': 'Hull City',
  'IPS': 'Ipswich Town',
  'LEE': 'Leeds',
  'LIV': 'Liverpool',
  'MCI': 'Man City',
  'MUN': 'Man Utd',
  'NEW': 'Newcastle',
  'NFO': "Nott'm Forest",
  'SUN': 'Sunderland',
  'TOT': 'Spurs'
};

// DOM Element References
let elSelectSeason, elSelectGw, elBtnPrevGw, elBtnNextGw, elBtnCurrentGw, elLblCurrentGwNum;
let elBtnRefreshData, elIconRefreshData, elLblLastUpdated;
let lastFetchAtMs = 0;
let lastLoadedTimestamp = null;
let autoRefreshTimerId = null;
const AUTO_REFRESH_INTERVAL_MS = 3 * 60 * 1000; // 3 minutes
let elStatLeader, elStatGwTop, elStatGwAvg, elStatGwTransfers;
let elSelectionBar, elSelectedMgrName, elSelectedTeamName, elBtnClearSelection;
let elTotalsTableBody, elTotalsTableHeadRow, elInputTotalsSearch, elBtnResetTotalsSort;
let elTransfersCardsContainer, elTransfersTotalMoves, elTransfersTotalHits, elTransfersBestMove, elTransfersSubtitle;
let elBtnToggleAllTx, elLblToggleAllTx, elIconToggleAllTx;
let elPanelLineups, elLineupsHeaderToggle, elBtnToggleLineupsPanel, elLblToggleLineupsPanel;
let elLineupsExpandAllWrap, elBtnToggleAllLineups, elLblToggleAllLineups, elIconToggleAllLineups;
let elLineupsGwBadge, elLineupsPanelSubtitle, elLineupsJumpCurrentWrap, elBtnLineupsCurrentGw, elLblLineupsCurrentGw;
let elLineupsLayoutGroup, elLineupsScopeGroup, elSelectLineupsSort, elInputLineupsSearch;
let elBtnLineupsSelectedOnly, elLblLineupsSelectedBtn, elLineupsCardsGrid, elLineupsPitchList;
let elFdrHorizonGroup, elFdrMetricGroup, elSelectFdrSort, elInputFdrSearch, elBtnFdrSquadOnly, elLblFdrSquadBtn;
let elFdrTableHeadRow, elFdrMatrixBody, elTooltip, elFdrLegendTitle, elFdrLegendItems, elFdrPanelSubtitle;
let elMatchupsLayoutGroup, elMatchupsHorizonGroup, elMatchupsScopeGroup, elMatchupsPosGroup, elSelectMatchupsSort, elInputMatchupsSearch;
let elSquadMatchupsSubtitle, elMatchupsLegendTitle, elMatchupsLegendItems, elSquadPitchList, elSquadMatchupsWrapper, elSquadMatchupsBody;

// Initialize Application on Page Load
document.addEventListener('DOMContentLoaded', () => {
  cacheDomElements();
  bindEventListeners();
  loadSeasonData(activeSeason);
  startAutoRefresh();
});

/**
 * Cache references to DOM elements
 */
function cacheDomElements() {
  elSelectSeason = document.getElementById('select-season');
  elSelectGw = document.getElementById('select-gw');
  elBtnPrevGw = document.getElementById('btn-prev-gw');
  elBtnNextGw = document.getElementById('btn-next-gw');
  elBtnCurrentGw = document.getElementById('btn-current-gw');
  elLblCurrentGwNum = document.getElementById('lbl-current-gw-num');
  elBtnRefreshData = document.getElementById('btn-refresh-data');
  elIconRefreshData = document.getElementById('icon-refresh-data');
  elLblLastUpdated = document.getElementById('lbl-last-updated');

  elStatLeader = document.getElementById('stat-leader-val');
  elStatGwTop = document.getElementById('stat-gw-top-val');
  elStatGwAvg = document.getElementById('stat-gw-avg-val');
  elStatGwTransfers = document.getElementById('stat-gw-transfers-val');

  elSelectionBar = document.getElementById('selection-bar');
  elSelectedMgrName = document.getElementById('selected-manager-name');
  elSelectedTeamName = document.getElementById('selected-team-name');
  elBtnClearSelection = document.getElementById('btn-clear-selection');

  elTotalsTableBody = document.getElementById('totals-table-body');
  elTotalsTableHeadRow = document.getElementById('totals-table-head-row');
  elInputTotalsSearch = document.getElementById('input-totals-search');
  elBtnResetTotalsSort = document.getElementById('btn-reset-totals-sort');

  elTransfersCardsContainer = document.getElementById('transfers-cards-container');
  elTransfersTotalMoves = document.getElementById('transfers-total-moves');
  elTransfersTotalHits = document.getElementById('transfers-total-hits');
  elTransfersBestMove = document.getElementById('transfers-best-move');
  elTransfersSubtitle = document.getElementById('transfers-subtitle');
  elBtnToggleAllTx = document.getElementById('btn-toggle-all-transfers');
  elLblToggleAllTx = document.getElementById('lbl-toggle-all-tx');
  elIconToggleAllTx = document.getElementById('icon-toggle-all-tx');

  elPanelLineups = document.getElementById('panel-lineups');
  elLineupsHeaderToggle = document.getElementById('lineups-header-toggle');
  elBtnToggleLineupsPanel = document.getElementById('btn-toggle-lineups-panel');
  elLblToggleLineupsPanel = document.getElementById('lbl-toggle-lineups-panel');
  elLineupsExpandAllWrap = document.getElementById('lineups-expand-all-wrap');
  elBtnToggleAllLineups = document.getElementById('btn-toggle-all-lineups');
  elLblToggleAllLineups = document.getElementById('lbl-toggle-all-lineups');
  elIconToggleAllLineups = document.getElementById('icon-toggle-all-lineups');

  elLineupsGwBadge = document.getElementById('lineups-gw-badge');
  elLineupsPanelSubtitle = document.getElementById('lineups-panel-subtitle');
  elLineupsJumpCurrentWrap = document.getElementById('lineups-jump-current-wrap');
  elBtnLineupsCurrentGw = document.getElementById('btn-lineups-current-gw');
  elLblLineupsCurrentGw = document.getElementById('lbl-lineups-current-gw');
  elLineupsLayoutGroup = document.getElementById('lineups-layout-group');
  elLineupsScopeGroup = document.getElementById('lineups-scope-group');
  elSelectLineupsSort = document.getElementById('select-lineups-sort');
  elInputLineupsSearch = document.getElementById('input-lineups-search');
  elBtnLineupsSelectedOnly = document.getElementById('btn-lineups-selected-only');
  elLblLineupsSelectedBtn = document.getElementById('lbl-lineups-selected-btn');
  elLineupsCardsGrid = document.getElementById('lineups-cards-grid');
  elLineupsPitchList = document.getElementById('lineups-pitch-list');

  elFdrHorizonGroup = document.getElementById('fdr-horizon-group');
  elFdrMetricGroup = document.getElementById('fdr-metric-group');
  elSelectFdrSort = document.getElementById('select-fdr-sort');
  elInputFdrSearch = document.getElementById('input-fdr-search');
  elBtnFdrSquadOnly = document.getElementById('btn-fdr-squad-only');
  elLblFdrSquadBtn = document.getElementById('lbl-fdr-squad-btn');
  elFdrTableHeadRow = document.getElementById('fdr-table-head-row');
  elFdrMatrixBody = document.getElementById('fdr-matrix-body');
  elTooltip = document.getElementById('fdr-tooltip');
  elFdrLegendTitle = document.getElementById('fdr-legend-title');
  elFdrLegendItems = document.getElementById('fdr-legend-items');
  elFdrPanelSubtitle = document.getElementById('fdr-panel-subtitle');

  elMatchupsLayoutGroup = document.getElementById('matchups-layout-group');
  elMatchupsHorizonGroup = document.getElementById('matchups-horizon-group');
  elMatchupsScopeGroup = document.getElementById('matchups-scope-group');
  elMatchupsPosGroup = document.getElementById('matchups-pos-group');
  elSelectMatchupsSort = document.getElementById('select-matchups-sort');
  elInputMatchupsSearch = document.getElementById('input-matchups-search');
  elSquadMatchupsSubtitle = document.getElementById('squad-matchups-subtitle');
  elMatchupsLegendTitle = document.getElementById('matchups-legend-title');
  elMatchupsLegendItems = document.getElementById('matchups-legend-items');
  elSquadPitchList = document.getElementById('squad-pitch-list');
  elSquadMatchupsWrapper = document.getElementById('squad-matchups-wrapper');
  elSquadMatchupsBody = document.getElementById('squad-matchups-body');
}

/**
 * Bind interactive UI events
 */
function bindEventListeners() {
  // Season change
  if (elSelectSeason) {
    elSelectSeason.addEventListener('change', (e) => {
      activeSeason = e.target.value;
      lastLoadedTimestamp = null;
      loadSeasonData(activeSeason);
    });
  }

  // Manual Refresh Button
  if (elBtnRefreshData) {
    elBtnRefreshData.addEventListener('click', () => {
      loadSeasonData(activeSeason, { preserveView: true, forceRender: true });
    });
  }

  // GW Stepper & Dropdown
  if (elSelectGw) {
    elSelectGw.addEventListener('change', (e) => {
      setGameweek(parseInt(e.target.value, 10));
    });
  }

  if (elBtnPrevGw) {
    elBtnPrevGw.addEventListener('click', () => {
      if (currentGW > 1) setGameweek(currentGW - 1);
    });
  }

  if (elBtnNextGw) {
    elBtnNextGw.addEventListener('click', () => {
      if (currentGW < 38) setGameweek(currentGW + 1);
    });
  }

  if (elBtnCurrentGw) {
    elBtnCurrentGw.addEventListener('click', () => {
      setGameweek(latestGW);
    });
  }

  // Clear Selection Bar
  if (elBtnClearSelection) {
    elBtnClearSelection.addEventListener('click', () => {
      clearManagerSelection();
    });
  }

  // Sortable Totals Table Headers
  if (elTotalsTableHeadRow) {
    elTotalsTableHeadRow.addEventListener('click', (e) => {
      const th = e.target.closest('.sortable-th');
      if (!th) return;
      const metric = th.dataset.metric;
      if (!metric) return;

      if (totalsSortMetric === metric) {
        totalsSortAsc = !totalsSortAsc;
      } else {
        totalsSortMetric = metric;
        // Default direction based on metric:
        // Rank, Manager name default to ascending (Rank #1 first / A-Z first)
        // Opponent rankings (fdr_3w, fdr_5w), GW points, Overall total, Saved FT, Captain points, Value default to descending (higher first = easiest/most points)
        if (['rank', 'manager'].includes(metric)) {
          totalsSortAsc = true;
        } else {
          totalsSortAsc = false;
        }
      }
      renderGameweekTotals();
      renderTransfers();
    });
  }

  // Totals Filter Search Input
  if (elInputTotalsSearch) {
    elInputTotalsSearch.addEventListener('input', (e) => {
      totalsSearchFilter = e.target.value.trim().toLowerCase();
      renderGameweekTotals();
    });
  }

  // Reset Totals Sort Button
  if (elBtnResetTotalsSort) {
    elBtnResetTotalsSort.addEventListener('click', () => {
      totalsSortMetric = 'rank';
      totalsSortAsc = true;
      totalsSearchFilter = '';
      if (elInputTotalsSearch) elInputTotalsSearch.value = '';
      renderGameweekTotals();
      renderTransfers();
    });
  }

  // Toggle All Transfers (Expand / Collapse)
  if (elBtnToggleAllTx) {
    elBtnToggleAllTx.addEventListener('click', () => {
      allTransfersExpanded = !allTransfersExpanded;
      updateAllTransfersToggleBtn();
      const accordions = document.querySelectorAll('.tx-team-accordion[data-has-moves="true"]');
      accordions.forEach(acc => {
        acc.classList.toggle('expanded', allTransfersExpanded);
      });
    });
  }

  // Gameweek Lineups Panel Collapse / Expand Toggle
  function toggleLineupsPanel() {
    lineupsPanelCollapsed = !lineupsPanelCollapsed;
    renderGameweekLineups();
  }

  if (elBtnToggleLineupsPanel) {
    elBtnToggleLineupsPanel.addEventListener('click', toggleLineupsPanel);
  }

  if (elLineupsHeaderToggle) {
    elLineupsHeaderToggle.addEventListener('click', toggleLineupsPanel);
    elLineupsHeaderToggle.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleLineupsPanel();
      }
    });
  }

  if (elBtnToggleAllLineups) {
    elBtnToggleAllLineups.addEventListener('click', () => {
      const cards = elLineupsCardsGrid ? Array.from(elLineupsCardsGrid.querySelectorAll('.lu-manager-card')) : [];
      if (cards.length === 0) return;
      const allOpen = cards.every(c => c.classList.contains('is-expanded'));
      if (allOpen) {
        expandedLineupManagers.clear();
        cards.forEach(c => c.classList.remove('is-expanded'));
      } else {
        cards.forEach(c => {
          const mgr = c.dataset.manager;
          if (mgr) expandedLineupManagers.add(mgr);
          c.classList.add('is-expanded');
        });
      }
      updateAllLineupsToggleBtn();
    });
  }

  // Gameweek Lineups Panel Controls
  if (elBtnLineupsCurrentGw) {
    elBtnLineupsCurrentGw.addEventListener('click', () => {
      setGameweek(latestGW);
    });
  }

  if (elLineupsLayoutGroup) {
    elLineupsLayoutGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('.toggle-btn');
      if (!btn) return;
      elLineupsLayoutGroup.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      lineupsLayout = btn.dataset.layout;
      renderGameweekLineups();
    });
  }

  if (elLineupsScopeGroup) {
    elLineupsScopeGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('.toggle-btn');
      if (!btn) return;
      elLineupsScopeGroup.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      lineupsScope = btn.dataset.scope;
      renderGameweekLineups();
    });
  }

  if (elSelectLineupsSort) {
    elSelectLineupsSort.addEventListener('change', (e) => {
      lineupsSortMode = e.target.value;
      renderGameweekLineups();
    });
  }

  if (elInputLineupsSearch) {
    elInputLineupsSearch.addEventListener('input', (e) => {
      lineupsSearchQuery = e.target.value.trim().toLowerCase();
      renderGameweekLineups();
    });
  }

  if (elBtnLineupsSelectedOnly) {
    elBtnLineupsSelectedOnly.addEventListener('click', () => {
      if (!selectedManager) return;
      lineupsSelectedOnly = !lineupsSelectedOnly;
      elBtnLineupsSelectedOnly.classList.toggle('active', lineupsSelectedOnly);
      renderGameweekLineups();
    });
  }

  // FDR Metric View Controls (Overall / Attack / Defense)
  if (elFdrMetricGroup) {
    elFdrMetricGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('.toggle-btn');
      if (!btn) return;
      elFdrMetricGroup.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      fdrMetricMode = btn.dataset.mode;
      updateFdrSortOptions();
      updateFdrLegend();
      renderFdrGrid();
    });
  }

  // FDR Horizon Controls
  if (elFdrHorizonGroup) {
    elFdrHorizonGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('.toggle-btn');
      if (!btn) return;
      elFdrHorizonGroup.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      fdrHorizon = parseInt(btn.dataset.horizon, 10);
      renderFdrGrid();
    });
  }

  // FDR Sort
  if (elSelectFdrSort) {
    elSelectFdrSort.addEventListener('change', (e) => {
      fdrSortMode = e.target.value;
      renderFdrGrid();
    });
  }

  // FDR Search
  if (elInputFdrSearch) {
    elInputFdrSearch.addEventListener('input', (e) => {
      fdrSearchQuery = e.target.value.trim().toLowerCase();
      renderFdrGrid();
    });
  }

  // FDR Squad Filter Toggle
  if (elBtnFdrSquadOnly) {
    elBtnFdrSquadOnly.addEventListener('click', () => {
      if (!selectedManager) return;
      fdrSquadFilterOnly = !fdrSquadFilterOnly;
      elBtnFdrSquadOnly.classList.toggle('active', fdrSquadFilterOnly);
      renderFdrGrid();
    });
  }

  // Panel 4: Manager Squad Matchups Controls
  if (elMatchupsLayoutGroup) {
    elMatchupsLayoutGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('.toggle-btn');
      if (!btn) return;
      elMatchupsLayoutGroup.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      matchupsLayout = btn.dataset.layout;
      renderSquadMatchupsGrid();
    });
  }

  if (elMatchupsHorizonGroup) {
    elMatchupsHorizonGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('.toggle-btn');
      if (!btn) return;
      elMatchupsHorizonGroup.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      matchupsHorizon = parseInt(btn.dataset.horizon, 10);
      renderSquadMatchupsGrid();
    });
  }

  if (elMatchupsScopeGroup) {
    elMatchupsScopeGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('.toggle-btn');
      if (!btn) return;
      elMatchupsScopeGroup.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      matchupsScope = btn.dataset.scope;
      renderSquadMatchupsGrid();
    });
  }

  if (elMatchupsPosGroup) {
    elMatchupsPosGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('.toggle-btn');
      if (!btn) return;
      elMatchupsPosGroup.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      matchupsPosFilter = btn.dataset.pos;
      renderSquadMatchupsGrid();
    });
  }

  if (elSelectMatchupsSort) {
    elSelectMatchupsSort.addEventListener('change', (e) => {
      matchupsSortMode = e.target.value;
      renderSquadMatchupsGrid();
    });
  }

  if (elInputMatchupsSearch) {
    elInputMatchupsSearch.addEventListener('input', (e) => {
      matchupsSearchQuery = e.target.value.trim().toLowerCase();
      renderSquadMatchupsGrid();
    });
  }

  // Tooltip tracking
  document.addEventListener('mousemove', (e) => {
    positionFdrTooltip(e);
  });
}

function positionFdrTooltip(e) {
  if (!elTooltip || elTooltip.classList.contains('hidden')) return;
  const xOffset = 15;
  const yOffset = 15;
  const ttWidth = elTooltip.offsetWidth || 240;
  const ttHeight = elTooltip.offsetHeight || 80;
  let left = e.clientX + xOffset;
  let top = e.clientY + yOffset;

  if (left + ttWidth + 12 > window.innerWidth) {
    left = Math.max(8, e.clientX - ttWidth - xOffset);
  }
  if (top + ttHeight + 12 > window.innerHeight) {
    top = Math.max(8, e.clientY - ttHeight - yOffset);
  }

  elTooltip.style.left = `${left}px`;
  elTooltip.style.top = `${top}px`;
}

function escapeHtmlAttr(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

const GW_SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const GW_SHORT_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function getGwStartDateIso(gw) {
  return appData?.gameweek_dates?.[String(gw)] || '';
}

function parseIsoDateUtc(isoDate) {
  if (!isoDate || typeof isoDate !== 'string') return null;
  const parts = isoDate.slice(0, 10).split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  return new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
}

function formatGwShortDate(gw) {
  const d = parseIsoDateUtc(getGwStartDateIso(gw));
  if (!d) return '';
  return `${GW_SHORT_MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
}

function formatGwFullDate(gw) {
  const d = parseIsoDateUtc(getGwStartDateIso(gw));
  if (!d) return '';
  return `${GW_SHORT_WEEKDAYS[d.getUTCDay()]}, ${GW_SHORT_MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}

function formatGwWithDate(gw) {
  const shortDate = formatGwShortDate(gw);
  return shortDate ? `GW ${gw} (${shortDate})` : `GW ${gw}`;
}

function formatGwRangeWithDate(startGw, endGw) {
  if (startGw === endGw) return formatGwWithDate(startGw);
  const startDate = formatGwShortDate(startGw);
  const endDate = formatGwShortDate(endGw);
  if (startDate && endDate) return `GW ${startGw}–${endGw} (${startDate} – ${endDate})`;
  if (startDate) return `GW ${startGw}–${endGw} (from ${startDate})`;
  return `GW ${startGw}–${endGw}`;
}

function formatRelativeUpdated(isoTs) {
  if (!isoTs) return 'Synced';
  const dt = new Date(isoTs);
  if (Number.isNaN(dt.getTime())) return 'Synced';
  const diffSec = Math.max(0, Math.floor((Date.now() - dt.getTime()) / 1000));
  if (diffSec < 60) return 'Updated just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `Updated ${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `Updated ${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `Updated ${diffDay}d ago`;
}

function updateFreshnessIndicator() {
  if (!elLblLastUpdated || !elBtnRefreshData) return;
  const ts = appData && appData.last_updated ? appData.last_updated : null;
  if (activeSeason === '2025_26') {
    elLblLastUpdated.innerText = '2025/26 Archive';
    elBtnRefreshData.title = 'Archived 2025/26 season data (click to reload)';
    return;
  }
  elLblLastUpdated.innerText = formatRelativeUpdated(ts);
  if (ts) {
    const dt = new Date(ts);
    const exactLocal = Number.isNaN(dt.getTime()) ? ts : dt.toLocaleString();
    elBtnRefreshData.title = `Last FPL data sync: ${exactLocal} · Auto-refreshes every 3 min (click to refresh now)`;
  } else {
    elBtnRefreshData.title = 'Auto-refreshes every 3 min (click to refresh now)';
  }
}

function startAutoRefresh() {
  if (autoRefreshTimerId) clearInterval(autoRefreshTimerId);
  autoRefreshTimerId = setInterval(() => {
    updateFreshnessIndicator();
    if (document.visibilityState === 'visible' && activeSeason === '2026_27') {
      loadSeasonData(activeSeason, { preserveView: true, forceRender: false });
    }
  }, AUTO_REFRESH_INTERVAL_MS);

  // Keep the relative "Updated Xm ago" text fresh every 30s without network calls
  setInterval(updateFreshnessIndicator, 30 * 1000);

  // Refresh promptly when switching back to the tab after >= 60s away
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && activeSeason === '2026_27') {
      updateFreshnessIndicator();
      if (Date.now() - lastFetchAtMs >= 60 * 1000) {
        loadSeasonData(activeSeason, { preserveView: true, forceRender: false });
      }
    }
  });
}

/**
 * Load visualizer data JSON file
 */
async function loadSeasonData(seasonKey, options = {}) {
  const { preserveView = false, forceRender = true } = options;
  const filename = seasonKey === '2025_26' 
    ? 'visualizer_data_2025_26.json' 
    : 'visualizer_data.json';

  if (elBtnRefreshData) elBtnRefreshData.classList.add('is-refreshing');
  try {
    const res = await fetch(`${filename}?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
    const nextData = await res.json();
    lastFetchAtMs = Date.now();

    const nextTs = nextData.last_updated || `${nextData.current_gw}:${nextData.current_gw_finished}:${nextData.upcoming_gw}`;
    const changed = nextTs !== lastLoadedTimestamp;
    lastLoadedTimestamp = nextTs;

    const prevLatestGW = latestGW;
    const wasOnLatest = preserveView && currentGW === prevLatestGW;
    appData = nextData;

    // Determine Latest Available Gameweek
    if (appData.current_gw) {
      latestGW = parseInt(appData.current_gw, 10);
    } else {
      latestGW = 1;
      if (appData.gameweeks) {
        for (let i = 1; i <= 38; i++) {
          const gw = appData.gameweeks[i.toString()];
          if (gw && gw.standings && gw.standings.some(s => s.gw_points > 0)) {
            latestGW = i;
          }
        }
      }
    }

    if (!preserveView || wasOnLatest) {
      currentGW = latestGW;
    }
    if (elLblCurrentGwNum) elLblCurrentGwNum.innerText = latestGW;

    updateFreshnessIndicator();

    if (forceRender || changed) {
      populateGwDropdown();
      renderAll();
    }
  } catch (err) {
    console.error('Failed to load season data:', err);
  } finally {
    if (elBtnRefreshData) elBtnRefreshData.classList.remove('is-refreshing');
  }
}

/**
 * Populate Gameweek Dropdown
 */
function populateGwDropdown() {
  if (!elSelectGw) return;
  elSelectGw.innerHTML = '';
  const upcomingGw = appData && appData.upcoming_gw ? parseInt(appData.upcoming_gw, 10) : null;

  for (let i = 1; i <= 38; i++) {
    const opt = document.createElement('option');
    opt.value = i;
    if (i === latestGW && upcomingGw && upcomingGw > latestGW) {
      opt.innerText = `GW ${i} (Latest)`;
    } else if (i === latestGW) {
      opt.innerText = `GW ${i} (Live)`;
    } else if (upcomingGw && i === upcomingGw && upcomingGw > latestGW) {
      opt.innerText = `GW ${i} (Upcoming)`;
    } else {
      opt.innerText = `GW ${i}`;
    }
    if (i === currentGW) opt.selected = true;
    elSelectGw.appendChild(opt);
  }
}

/**
 * Change Active Gameweek
 */
function setGameweek(gw) {
  if (gw < 1 || gw > 38) return;
  currentGW = gw;
  if (elSelectGw) elSelectGw.value = currentGW;

  document.querySelectorAll('.active-gw-num').forEach(el => {
    el.innerText = currentGW;
  });

  renderAll();
}

/**
 * Scroll a transfer card cleanly into view within the Transfers scroll container
 * without jumping the outer page or skipping past the card header on tall cards.
 */
function scrollTransferCardIntoContainer(card) {
  if (!elTransfersCardsContainer || !card) return;
  const containerRect = elTransfersCardsContainer.getBoundingClientRect();
  const cardRect = card.getBoundingClientRect();
  const currentScroll = elTransfersCardsContainer.scrollTop;
  const relativeTop = cardRect.top - containerRect.top;

  // If card header is above view or card bottom overflows below view, align near top
  if (relativeTop < 4 || cardRect.bottom > containerRect.bottom) {
    const targetScroll = Math.max(0, currentScroll + relativeTop - 6);
    elTransfersCardsContainer.scrollTo({ top: targetScroll, behavior: 'smooth' });
  }
}

/**
 * Select a Manager across all panels
 */
function selectManager(managerName) {
  if (selectedManager === managerName) {
    clearManagerSelection();
    return;
  }
  selectedManager = managerName;
  updateSelectionBar();
  renderGameweekTotals();
  renderGameweekLineups();
  renderFdrGrid();
  renderSquadMatchupsGrid();

  // Highlight and expand this manager's transfer card in Panel 2 and scroll smoothly into view
  document.querySelectorAll('.tx-team-accordion').forEach(acc => {
    const isThisMgr = acc.dataset.manager === selectedManager;
    acc.classList.toggle('selected-tx-team', isThisMgr);
    if (isThisMgr && acc.dataset.hasMoves === 'true') {
      acc.classList.add('expanded');
      setTimeout(() => {
        scrollTransferCardIntoContainer(acc);
      }, 50);
    }
  });
}

/**
 * Clear Manager Selection
 */
function clearManagerSelection() {
  selectedManager = null;
  fdrSquadFilterOnly = false;
  lineupsSelectedOnly = false;
  if (elBtnFdrSquadOnly) elBtnFdrSquadOnly.classList.remove('active');
  if (elBtnLineupsSelectedOnly) elBtnLineupsSelectedOnly.classList.remove('active');
  updateSelectionBar();
  renderGameweekTotals();
  renderGameweekLineups();
  renderFdrGrid();
  renderSquadMatchupsGrid();

  document.querySelectorAll('.tx-team-accordion').forEach(acc => {
    acc.classList.remove('selected-tx-team');
    if (!allTransfersExpanded) {
      acc.classList.remove('expanded');
    }
  });
}

/**
 * Update Selection Status Banner
 */
function updateSelectionBar() {
  if (!elSelectionBar) return;
  if (selectedManager && appData && appData.managers && appData.managers[selectedManager]) {
    elSelectionBar.classList.remove('hidden');
    elSelectedMgrName.innerText = selectedManager;
    elSelectedTeamName.innerText = appData.managers[selectedManager].team || '—';
    if (elLblFdrSquadBtn) elLblFdrSquadBtn.innerText = `Filter to ${selectedManager}'s Clubs`;
    if (elBtnFdrSquadOnly) {
      elBtnFdrSquadOnly.disabled = false;
      elBtnFdrSquadOnly.title = `Filter to Premier League teams in ${selectedManager}'s squad`;
    }
    if (elLblLineupsSelectedBtn) elLblLineupsSelectedBtn.innerText = `Only ${selectedManager}`;
    if (elBtnLineupsSelectedOnly) {
      elBtnLineupsSelectedOnly.disabled = false;
      elBtnLineupsSelectedOnly.title = `Show only ${selectedManager}'s Gameweek ${currentGW} lineup`;
    }
  } else {
    elSelectionBar.classList.add('hidden');
    if (elLblFdrSquadBtn) elLblFdrSquadBtn.innerText = 'Filter to Squad Clubs';
    if (elBtnFdrSquadOnly) {
      elBtnFdrSquadOnly.disabled = true;
      elBtnFdrSquadOnly.title = 'Select a manager in the standings table to filter to their clubs';
    }
    lineupsSelectedOnly = false;
    if (elLblLineupsSelectedBtn) elLblLineupsSelectedBtn.innerText = 'Selected Only';
    if (elBtnLineupsSelectedOnly) {
      elBtnLineupsSelectedOnly.disabled = true;
      elBtnLineupsSelectedOnly.classList.remove('active');
      elBtnLineupsSelectedOnly.title = 'Select a manager to filter to only their lineup';
    }
  }
}

/**
 * Master Render Loop
 */
function renderAll() {
  // Synchronize all heading and UI indicators to the active gameweek
  document.querySelectorAll('.active-gw-num').forEach(el => {
    el.innerText = currentGW;
  });
  if (elSelectGw && elSelectGw.value != currentGW) {
    elSelectGw.value = currentGW;
  }
  if (elLblCurrentGwNum) {
    elLblCurrentGwNum.innerText = latestGW;
  }
  if (elLblLineupsCurrentGw) {
    elLblLineupsCurrentGw.innerText = latestGW;
  }

  updateLeagueRibbon();
  updateSelectionBar();
  renderGameweekTotals();
  renderTransfers();
  renderGameweekLineups();
  updateFdrSortOptions();
  updateFdrLegend();
  renderFdrGrid();
  renderSquadMatchupsGrid();
}

/**
 * Update League Quick Stats Ribbon
 */
function updateLeagueRibbon() {
  if (!appData || !appData.gameweeks) return;
  const gwData = appData.gameweeks[currentGW.toString()];
  if (!gwData || !gwData.standings || gwData.standings.length === 0) {
    if (elStatLeader) elStatLeader.innerText = '—';
    if (elStatGwTop) elStatGwTop.innerText = '—';
    if (elStatGwAvg) elStatGwAvg.innerText = '—';
    if (elStatGwTransfers) elStatGwTransfers.innerText = '—';
    return;
  }

  const standings = gwData.standings;

  // 1. Overall Leader
  const overallSorted = [...standings].sort((a, b) => b.overall_points - a.overall_points);
  const leader = overallSorted[0];
  if (elStatLeader && leader) {
    elStatLeader.innerText = `${leader.manager} (${leader.overall_points})`;
  }

  // 2. Highest GW Scorer
  const gwSorted = [...standings].sort((a, b) => b.gw_net_points - a.gw_net_points);
  const gwWinner = gwSorted[0];
  if (elStatGwTop && gwWinner) {
    elStatGwTop.innerText = `${gwWinner.manager} (${gwWinner.gw_net_points} pts)`;
  }

  // 3. GW Average
  const totalGwPoints = standings.reduce((sum, s) => sum + s.gw_net_points, 0);
  const avgGw = (totalGwPoints / standings.length).toFixed(1);
  if (elStatGwAvg) {
    elStatGwAvg.innerText = `${avgGw} pts`;
  }

  // 4. Total League Transfers & Hits
  let totalMoves = 0;
  let totalHits = 0;
  standings.forEach(s => {
    const moves = (s.transfers_detail && s.transfers_detail.length > 0)
      ? s.transfers_detail.length
      : (s.transfers || 0);
    totalMoves += moves;
    totalHits += Math.abs(s.gw_hits || 0);
  });
  if (elStatGwTransfers) {
    elStatGwTransfers.innerText = totalHits > 0 ? `${totalMoves} (-${totalHits})` : `${totalMoves}`;
  }
}

/**
 * Calculate position-weighted GW, upcoming 3-week, and 5-week fixture difficulty ratings and ranks for all managers.
 * - Attackers (MID, FWD) are evaluated against opponent defensive rank (def_rank: higher = leakier defense = easier).
 * - Defenders & Goalkeepers (GKP, DEF) are evaluated against opponent attacking rank (att_rank: higher = weaker attack = easier).
 */
function calculateManagerFdrRatings(gwNum) {
  const result = {
    scoresGw: {},
    ranksGw: {},
    scores3: {},
    ranks3: {},
    scores5: {},
    ranks5: {},
    breakdownGw: {},
    breakdown3: {},
    breakdown5: {},
    startGw: 1,
    endGw3: 3,
    endGw5: 5
  };

  if (!appData || !appData.team_fixtures_fdr || !appData.gameweeks) {
    return result;
  }

  const gwData = appData.gameweeks[gwNum.toString()];
  if (!gwData || !gwData.lineups) return result;

  const fdr = appData.team_fixtures_fdr;
  const upcomingGw = appData.upcoming_gw ? parseInt(appData.upcoming_gw, 10) : (latestGW < 38 ? latestGW + 1 : latestGW);
  const startGw = (gwNum === latestGW && upcomingGw > latestGW)
    ? upcomingGw
    : (gwNum < 38 ? gwNum + 1 : gwNum);
  const gwFdrTarget = (gwNum === latestGW && upcomingGw > latestGW) ? upcomingGw : gwNum;
  const endGw3 = Math.min(38, startGw + 2);
  const endGw5 = Math.min(38, startGw + 4);

  result.gwFdrTarget = gwFdrTarget;
  result.startGw = startGw;
  result.endGw3 = endGw3;
  result.endGw5 = endGw5;

  const gws3 = [];
  for (let g = startGw; g <= endGw3; g++) gws3.push(g.toString());

  const gws5 = [];
  for (let g = startGw; g <= endGw5; g++) gws5.push(g.toString());

  const pls = appData.premier_league_standings;
  const standingsMap = (pls && pls.ranks_by_gw?.[gwNum.toString()])
    || (pls && pls.latest_ranks)
    || {};
  const teamRecords = (pls && pls.team_records_by_gw?.[gwNum.toString()])
    || (pls && pls.latest_records)
    || {};

  function getPositionOpponentRank(playerPos, oppShort) {
    if (!oppShort) return { rank: undefined, group: 'other' };
    const pos = String(playerPos || '').toUpperCase();
    const rec = teamRecords[oppShort];
    const fallback = standingsMap[oppShort];

    if (pos === 'MID' || pos === 'FWD') {
      const rank = (rec && rec.def_rank !== undefined) ? rec.def_rank : fallback;
      return { rank, group: 'attack' };
    }
    if (pos === 'GKP' || pos === 'GK' || pos === 'DEF') {
      const rank = (rec && rec.att_rank !== undefined) ? rec.att_rank : fallback;
      return { rank, group: 'defense' };
    }
    return { rank: fallback, group: 'other' };
  }

  // Compute position-weighted average opponent rank for each manager:
  // 1. Target Gameweek (gwFdrTarget)
  // 2. Upcoming 3 Weeks
  // 3. Upcoming 5 Weeks
  Object.keys(gwData.lineups).forEach(mgr => {
    const lineup = gwData.lineups[mgr] || [];
    let sumGw = 0, countGw = 0, attSumGw = 0, attCountGw = 0, defSumGw = 0, defCountGw = 0;
    let sum3 = 0, count3 = 0, attSum3 = 0, attCount3 = 0, defSum3 = 0, defCount3 = 0;
    let sum5 = 0, count5 = 0, attSum5 = 0, attCount5 = 0, defSum5 = 0, defCount5 = 0;

    lineup.forEach(p => {
      const club = p.club;
      const pos = p.position || p.pos;
      if (club && fdr[club]) {
        // Target Gameweek Matchup
        const fixGw = fdr[club][gwFdrTarget.toString()];
        if (fixGw && fixGw.opponent_short) {
          const { rank, group } = getPositionOpponentRank(pos, fixGw.opponent_short);
          if (rank !== undefined) {
            sumGw += rank;
            countGw++;
            if (group === 'attack') { attSumGw += rank; attCountGw++; }
            else if (group === 'defense') { defSumGw += rank; defCountGw++; }
          }
        }
        // Upcoming 3 GWs
        gws3.forEach(g => {
          const fix = fdr[club][g];
          if (fix && fix.opponent_short) {
            const { rank, group } = getPositionOpponentRank(pos, fix.opponent_short);
            if (rank !== undefined) {
              sum3 += rank;
              count3++;
              if (group === 'attack') { attSum3 += rank; attCount3++; }
              else if (group === 'defense') { defSum3 += rank; defCount3++; }
            }
          }
        });
        // Upcoming 5 GWs
        gws5.forEach(g => {
          const fix = fdr[club][g];
          if (fix && fix.opponent_short) {
            const { rank, group } = getPositionOpponentRank(pos, fix.opponent_short);
            if (rank !== undefined) {
              sum5 += rank;
              count5++;
              if (group === 'attack') { attSum5 += rank; attCount5++; }
              else if (group === 'defense') { defSum5 += rank; defCount5++; }
            }
          }
        });
      }
    });

    result.scoresGw[mgr] = countGw > 0 ? Number((sumGw / countGw).toFixed(2)) : 10.0;
    result.scores3[mgr] = count3 > 0 ? Number((sum3 / count3).toFixed(2)) : 10.0;
    result.scores5[mgr] = count5 > 0 ? Number((sum5 / count5).toFixed(2)) : 10.0;

    result.breakdownGw[mgr] = {
      attAvg: attCountGw > 0 ? Number((attSumGw / attCountGw).toFixed(2)) : null,
      defAvg: defCountGw > 0 ? Number((defSumGw / defCountGw).toFixed(2)) : null
    };
    result.breakdown3[mgr] = {
      attAvg: attCount3 > 0 ? Number((attSum3 / attCount3).toFixed(2)) : null,
      defAvg: defCount3 > 0 ? Number((defSum3 / defCount3).toFixed(2)) : null
    };
    result.breakdown5[mgr] = {
      attAvg: attCount5 > 0 ? Number((attSum5 / attCount5).toFixed(2)) : null,
      defAvg: defCount5 > 0 ? Number((defSum5 / defCount5).toFixed(2)) : null
    };
  });

  // Assign Current GW ranks (Higher score = facing leakier defenses for MID/FWD & weaker attacks for GKP/DEF = Rank #1)
  const sortedGw = Object.keys(result.scoresGw).sort((a, b) => result.scoresGw[b] - result.scoresGw[a]);
  sortedGw.forEach((mgr, i) => {
    if (i > 0 && result.scoresGw[mgr] === result.scoresGw[sortedGw[i - 1]]) {
      result.ranksGw[mgr] = result.ranksGw[sortedGw[i - 1]];
    } else {
      result.ranksGw[mgr] = i + 1;
    }
  });

  // Assign 3W ranks (Higher score = easier position-matched schedule = Rank #1)
  const sorted3 = Object.keys(result.scores3).sort((a, b) => result.scores3[b] - result.scores3[a]);
  sorted3.forEach((mgr, i) => {
    if (i > 0 && result.scores3[mgr] === result.scores3[sorted3[i - 1]]) {
      result.ranks3[mgr] = result.ranks3[sorted3[i - 1]];
    } else {
      result.ranks3[mgr] = i + 1;
    }
  });

  // Assign 5W ranks (Higher score = easier position-matched schedule = Rank #1)
  const sorted5 = Object.keys(result.scores5).sort((a, b) => result.scores5[b] - result.scores5[a]);
  sorted5.forEach((mgr, i) => {
    if (i > 0 && result.scores5[mgr] === result.scores5[sorted5[i - 1]]) {
      result.ranks5[mgr] = result.ranks5[sorted5[i - 1]];
    } else {
      result.ranks5[mgr] = i + 1;
    }
  });

  return result;
}

/**
 * Calculate the number of stacked/saved free transfers each manager has for a given target gameweek
 */
function calculateStackedTransfers(targetGW) {
  const stacked = {};
  if (!appData || !appData.gameweeks || !appData.managers) return stacked;

  const managers = Object.keys(appData.managers);
  managers.forEach(m => {
    let ft = 1; // Enter GW 2 with 1 FT

    for (let g = 2; g <= targetGW; g++) {
      const gwData = appData.gameweeks[g.toString()];
      if (!gwData || !gwData.standings) continue;

      const s = gwData.standings.find(x => x.manager === m);
      if (!s) continue;

      const chip = (s.chip || 'None').toLowerCase();
      if (chip === 'wildcard' || chip === 'freehit') {
        // In 2024+ FPL rules, FTs are preserved on Wildcard/Free Hit and +1 for next week (max 5)
        ft = Math.min(5, ft + 1);
      } else {
        const moves = s.transfers !== undefined ? s.transfers : 0;
        const used = Math.min(ft, moves);
        const leftover = ft - used;
        ft = Math.min(5, leftover + 1);
      }
    }

    stacked[m] = ft;
  });

  return stacked;
}

/**
 * Sort standings dynamically by whichever table column metric is selected
 */
function sortStandingsByActiveMetric(standingsList, fdrMetrics, stackedTransfers) {
  return [...standingsList].sort((a, b) => {
    let cmp = 0;
    switch (totalsSortMetric) {
      case 'rank':
        cmp = (a.rank || 0) - (b.rank || 0);
        break;
      case 'manager':
        cmp = (a.manager || '').localeCompare(b.manager || '');
        break;
      case 'gw_net':
        cmp = (a.gw_net_points || 0) - (b.gw_net_points || 0);
        break;
      case 'overall':
        cmp = (a.overall_points || 0) - (b.overall_points || 0);
        break;
      case 'saved_ft':
        cmp = (stackedTransfers[a.manager] || 1) - (stackedTransfers[b.manager] || 1);
        break;
      case 'fdr_gw':
        cmp = (fdrMetrics.scoresGw[a.manager] ?? 10.0) - (fdrMetrics.scoresGw[b.manager] ?? 10.0);
        break;
      case 'fdr_3w':
        cmp = (fdrMetrics.scores3[a.manager] ?? 10.0) - (fdrMetrics.scores3[b.manager] ?? 10.0);
        break;
      case 'fdr_5w':
        cmp = (fdrMetrics.scores5[a.manager] ?? 10.0) - (fdrMetrics.scores5[b.manager] ?? 10.0);
        break;
      case 'captain':
        cmp = (a.captain_points || 0) - (b.captain_points || 0);
        break;
      case 'chip':
        const chipA = a.chip && a.chip !== 'None' ? 1 : 0;
        const chipB = b.chip && b.chip !== 'None' ? 1 : 0;
        cmp = chipA - chipB;
        break;
      case 'value':
        cmp = (a.team_value || 0) - (b.team_value || 0);
        break;
      default:
        cmp = (a.rank || 0) - (b.rank || 0);
    }

    if (cmp !== 0) {
      return totalsSortAsc ? cmp : -cmp;
    }
    // Tiebreaker: overall points descending
    return (b.overall_points || 0) - (a.overall_points || 0);
  });
}

/**
 * --------------------------------------------------------------------------
 * PANEL 1: GAMEWEEK TOTALS & STANDINGS TABLE
 * --------------------------------------------------------------------------
 */
function renderGameweekTotals() {
  if (!elTotalsTableBody || !appData || !appData.gameweeks) return;
  if (elTooltip) elTooltip.classList.add('hidden');
  elTotalsTableBody.innerHTML = '';

  const gwData = appData.gameweeks[currentGW.toString()];
  if (!gwData || !gwData.standings || gwData.standings.length === 0) {
    elTotalsTableBody.innerHTML = `
      <tr>
        <td colspan="11" style="text-align: center; padding: 30px; color: var(--text-secondary);">
          <i class="fa-solid fa-clock-rotate-left" style="font-size: 1.5rem; margin-bottom: 6px;"></i>
          <p>Gameweek ${currentGW} fixtures have not yet concluded.</p>
        </td>
      </tr>
    `;
    return;
  }

  // Update Header Sort Icons & Active State
  if (elTotalsTableHeadRow) {
    elTotalsTableHeadRow.querySelectorAll('.sortable-th').forEach(th => {
      const metric = th.dataset.metric;
      const iconSpan = th.querySelector('.sort-icon');
      if (metric === totalsSortMetric) {
        th.classList.add('active-sort');
        if (iconSpan) {
          iconSpan.innerHTML = totalsSortAsc 
            ? '<i class="fa-solid fa-arrow-up-wide-short"></i>' 
            : '<i class="fa-solid fa-arrow-down-wide-short"></i>';
        }
      } else {
        th.classList.remove('active-sort');
        if (iconSpan) {
          iconSpan.innerHTML = '<i class="fa-solid fa-sort"></i>';
        }
      }
    });
  }

  // Calculate upcoming FDR ratings & ranks for each manager
  const fdrMetrics = calculateManagerFdrRatings(currentGW);

  // Update Panel 1 FDR column header sub-labels with gameweek start dates
  if (elTotalsTableHeadRow) {
    const gwTarget = fdrMetrics.gwFdrTarget || currentGW;
    const gwStartDate = formatGwShortDate(gwTarget);
    const gwFullDate = formatGwFullDate(gwTarget);
    const start35 = fdrMetrics.startGw || gwTarget;
    const start35Date = formatGwShortDate(start35);
    const start35Full = formatGwFullDate(start35);

    const setFdrHeaderSub = (selector, subText, titleText) => {
      const th = elTotalsTableHeadRow.querySelector(selector);
      if (!th) return;
      let sub = th.querySelector('.th-gw-date');
      if (subText) {
        if (!sub) {
          sub = document.createElement('span');
          sub.className = 'th-gw-date';
          th.appendChild(sub);
        }
        sub.textContent = subText;
      } else if (sub) {
        sub.remove();
      }
      if (titleText) th.title = titleText;
    };

    setFdrHeaderSub(
      'th.col-fdr-gw',
      gwStartDate ? `GW ${gwTarget} · ${gwStartDate}` : `GW ${gwTarget}`,
      `Sort by ${formatGwWithDate(gwTarget)}${gwFullDate ? ` (Starts ${gwFullDate})` : ''} Position-Weighted FDR: MID/FWD vs Opp Defense, GKP/DEF vs Opp Attack (Higher is easier)`
    );
    setFdrHeaderSub(
      'th.col-fdr-3w',
      start35Date ? `GW ${start35}–${fdrMetrics.endGw3} · ${start35Date}` : `GW ${start35}–${fdrMetrics.endGw3}`,
      `Sort by 3-Week Position-Weighted FDR (${formatGwRangeWithDate(start35, fdrMetrics.endGw3)})${start35Full ? ` — Starts ${start35Full}` : ''}`
    );
    setFdrHeaderSub(
      'th.col-fdr-5w',
      start35Date ? `GW ${start35}–${fdrMetrics.endGw5} · ${start35Date}` : `GW ${start35}–${fdrMetrics.endGw5}`,
      `Sort by 5-Week Position-Weighted FDR (${formatGwRangeWithDate(start35, fdrMetrics.endGw5)})${start35Full ? ` — Starts ${start35Full}` : ''}`
    );
  }

  // Calculate stacked free transfers for each manager
  const stackedTransfers = calculateStackedTransfers(currentGW);

  // Filter standings if search query is active
  let standings = [...gwData.standings];
  if (totalsSearchFilter) {
    standings = standings.filter(s => {
      const mName = (s.manager || '').toLowerCase();
      const tName = (s.team || '').toLowerCase();
      const capName = (s.captain || '').toLowerCase();
      return mName.includes(totalsSearchFilter) || tName.includes(totalsSearchFilter) || capName.includes(totalsSearchFilter);
    });
  }

  if (standings.length === 0) {
    elTotalsTableBody.innerHTML = `
      <tr>
        <td colspan="10" style="text-align: center; padding: 30px; color: var(--text-secondary);">
          No teams found matching "${totalsSearchFilter}".
        </td>
      </tr>
    `;
    return;
  }

  // Sort standings dynamically by active metric
  standings = sortStandingsByActiveMetric(standings, fdrMetrics, stackedTransfers);

  standings.forEach((mgr, idx) => {
    const isSelected = selectedManager === mgr.manager;
    const rankNum = idx + 1;
    const mgrMeta = appData.managers[mgr.manager] || { team: mgr.team, color: '#38bdf8' };

    const tr = document.createElement('tr');
    if (isSelected) tr.classList.add('selected-row');

    // Rank Medal / Badge
    let rankBadgeClass = 'rank-badge';
    let rankContent = rankNum;
    if (rankNum === 1) {
      rankBadgeClass += ' rank-1';
      rankContent = '<i class="fa-solid fa-crown"></i>';
    } else if (rankNum === 2) {
      rankBadgeClass += ' rank-2';
    } else if (rankNum === 3) {
      rankBadgeClass += ' rank-3';
    }

    // Hits count
    const hitsCount = Math.abs(mgr.gw_hits || 0);

    // Stacked Free Transfers
    const ftCount = stackedTransfers[mgr.manager] ?? 1;
    let ftBadgeClass = 'ft-min';
    if (ftCount >= 5) ftBadgeClass = 'ft-max';
    else if (ftCount === 4) ftBadgeClass = 'ft-high';
    else if (ftCount === 3) ftBadgeClass = 'ft-med';
    else if (ftCount === 2) ftBadgeClass = 'ft-low';

    // Current GW Position-Weighted FDR Metric & Rank (MID/FWD vs Opp Def, GKP/DEF vs Opp Att; higher = easier)
    const fdrGwRank = fdrMetrics.ranksGw[mgr.manager] ?? '-';
    const fdrGwScore = fdrMetrics.scoresGw[mgr.manager] ?? 10.0;
    const fdrGwBreak = fdrMetrics.breakdownGw[mgr.manager] || {};
    let rankGwBadgeClass = 'rank-mid';
    if (fdrGwRank === 1) rankGwBadgeClass = 'rank-top';
    else if (fdrGwRank <= 3) rankGwBadgeClass = 'rank-good';
    else if (fdrGwRank >= 9) rankGwBadgeClass = 'rank-tough';

    // 3W Position-Weighted FDR Metric & Rank
    const fdr3Rank = fdrMetrics.ranks3[mgr.manager] ?? '-';
    const fdr3Score = fdrMetrics.scores3[mgr.manager] ?? 10.0;
    const fdr3Break = fdrMetrics.breakdown3[mgr.manager] || {};
    let rank3BadgeClass = 'rank-mid';
    if (fdr3Rank === 1) rank3BadgeClass = 'rank-top';
    else if (fdr3Rank <= 3) rank3BadgeClass = 'rank-good';
    else if (fdr3Rank >= 9) rank3BadgeClass = 'rank-tough';

    // 5W Position-Weighted FDR Metric & Rank
    const fdr5Rank = fdrMetrics.ranks5[mgr.manager] ?? '-';
    const fdr5Score = fdrMetrics.scores5[mgr.manager] ?? 10.0;
    const fdr5Break = fdrMetrics.breakdown5[mgr.manager] || {};
    let rank5BadgeClass = 'rank-mid';
    if (fdr5Rank === 1) rank5BadgeClass = 'rank-top';
    else if (fdr5Rank <= 3) rank5BadgeClass = 'rank-good';
    else if (fdr5Rank >= 9) rank5BadgeClass = 'rank-tough';

    // Chip badge
    let chipBadge = '<span class="chip-none">—</span>';
    if (mgr.chip && mgr.chip !== 'None') {
      const chipLower = mgr.chip.toLowerCase();
      let label = mgr.chip.toUpperCase();
      if (chipLower === 'wildcard') label = 'WC';
      else if (chipLower === 'freehit') label = 'FH';
      else if (chipLower === 'bboost') label = 'BB';
      else if (chipLower === '3xc') label = 'TC';

      chipBadge = `<span class="chip-pill chip-${chipLower}" title="${mgr.chip}">${label}</span>`;
    }

    // Captain details
    const capName = mgr.captain || '—';
    const capPts = mgr.captain_points !== undefined ? `${mgr.captain_points} pts` : '';
    const captainHtml = mgr.captain ? `
      <div class="captain-tag">
        <strong>${capName}</strong>
        <span class="c-pts">${capPts}</span>
      </div>
    ` : '—';

    // Squad Value
    const teamVal = mgr.team_value ? `£${mgr.team_value.toFixed(1)}m` : '—';
    const bankVal = mgr.bank ? `£${mgr.bank.toFixed(1)}m` : '£0.0m';

    const gwLabel = formatGwWithDate(fdrMetrics.gwFdrTarget || currentGW);
    const gw3Label = `${formatGwRangeWithDate(fdrMetrics.startGw, fdrMetrics.endGw3)} (3W)`;
    const gw5Label = `${formatGwRangeWithDate(fdrMetrics.startGw, fdrMetrics.endGw5)} (5W)`;

    tr.innerHTML = `
      <td class="col-rank">
        <span class="${rankBadgeClass}">${rankContent}</span>
      </td>
      <td class="col-manager">
        <div class="mgr-cell">
          <span class="mgr-color-dot" style="background-color: ${mgrMeta.color};"></span>
          <div class="mgr-details">
            <span class="mgr-name">
              ${mgr.manager}
            </span>
            <span class="mgr-team">${mgr.team || mgrMeta.team}</span>
          </div>
        </div>
      </td>
      <td class="col-gw-pts text-right">
        <span class="num-bold num-highlight">${mgr.gw_net_points}</span>
        ${hitsCount > 0 ? `<small class="num-muted"> (-${hitsCount})</small>` : ''}
      </td>
      <td class="col-overall text-right">
        <span class="num-bold">${mgr.overall_points}</span>
      </td>
      <td class="col-ft text-center" title="${mgr.manager} has ${ftCount} free transfer${ftCount > 1 ? 's' : ''} stacked up for upcoming deadline (max 5)">
        <span class="ft-stacked-badge ${ftBadgeClass}">${ftCount} FT</span>
      </td>
      <td class="col-fdr-gw text-center fdr-totals-trigger"
          data-manager="${escapeHtmlAttr(mgr.manager)}"
          data-horizon="${escapeHtmlAttr(gwLabel)}"
          data-score="${fdrGwScore.toFixed(2)}"
          data-rank="${fdrGwRank}"
          data-att-avg="${fdrGwBreak.attAvg !== null && fdrGwBreak.attAvg !== undefined ? fdrGwBreak.attAvg.toFixed(2) : ''}"
          data-def-avg="${fdrGwBreak.defAvg !== null && fdrGwBreak.defAvg !== undefined ? fdrGwBreak.defAvg.toFixed(2) : ''}">
        <div class="fdr-mgr-cell">
          <span class="fdr-rank-badge ${rankGwBadgeClass}">#${fdrGwRank}</span>
          <span class="fdr-sub-num">${fdrGwScore.toFixed(2)}</span>
        </div>
      </td>
      <td class="col-fdr-3w text-center fdr-totals-trigger"
          data-manager="${escapeHtmlAttr(mgr.manager)}"
          data-horizon="${escapeHtmlAttr(gw3Label)}"
          data-score="${fdr3Score.toFixed(2)}"
          data-rank="${fdr3Rank}"
          data-att-avg="${fdr3Break.attAvg !== null && fdr3Break.attAvg !== undefined ? fdr3Break.attAvg.toFixed(2) : ''}"
          data-def-avg="${fdr3Break.defAvg !== null && fdr3Break.defAvg !== undefined ? fdr3Break.defAvg.toFixed(2) : ''}">
        <div class="fdr-mgr-cell">
          <span class="fdr-rank-badge ${rank3BadgeClass}">#${fdr3Rank}</span>
          <span class="fdr-sub-num">${fdr3Score.toFixed(2)}</span>
        </div>
      </td>
      <td class="col-fdr-5w text-center fdr-totals-trigger"
          data-manager="${escapeHtmlAttr(mgr.manager)}"
          data-horizon="${escapeHtmlAttr(gw5Label)}"
          data-score="${fdr5Score.toFixed(2)}"
          data-rank="${fdr5Rank}"
          data-att-avg="${fdr5Break.attAvg !== null && fdr5Break.attAvg !== undefined ? fdr5Break.attAvg.toFixed(2) : ''}"
          data-def-avg="${fdr5Break.defAvg !== null && fdr5Break.defAvg !== undefined ? fdr5Break.defAvg.toFixed(2) : ''}">
        <div class="fdr-mgr-cell">
          <span class="fdr-rank-badge ${rank5BadgeClass}">#${fdr5Rank}</span>
          <span class="fdr-sub-num">${fdr5Score.toFixed(2)}</span>
        </div>
      </td>
      <td class="col-captain">
        ${captainHtml}
      </td>
      <td class="col-chip text-center">
        ${chipBadge}
      </td>
      <td class="col-value text-right" title="Bank: ${bankVal}">
        <span class="num-bold">${teamVal}</span>
      </td>
    `;

    // Click row to toggle cross-filter selection
    tr.addEventListener('click', () => {
      selectManager(mgr.manager);
    });

    elTotalsTableBody.appendChild(tr);
  });

  attachTotalsFdrTooltipListeners();
}

/**
 * Attach floating tooltip listeners to GW / 3W / 5W position-weighted FDR cells in the standings table
 */
function attachTotalsFdrTooltipListeners() {
  if (!elTotalsTableBody || !elTooltip) return;
  const cells = elTotalsTableBody.querySelectorAll('.fdr-totals-trigger');
  cells.forEach(cell => {
    cell.addEventListener('mouseenter', (e) => {
      const manager = cell.dataset.manager || '';
      const horizon = cell.dataset.horizon || '';
      const score = cell.dataset.score || '—';
      const rank = cell.dataset.rank || '—';
      const attAvg = cell.dataset.attAvg;
      const defAvg = cell.dataset.defAvg;

      const attLine = attAvg
        ? `<br><span style="font-size: 0.71rem; color: var(--text-primary);">MID/FWD vs Opp Def: <strong style="color: var(--accent-mint);">${attAvg}</strong></span>`
        : '';
      const defLine = defAvg
        ? `<br><span style="font-size: 0.71rem; color: var(--text-primary);">GKP/DEF vs Opp Att: <strong style="color: var(--accent-blue);">${defAvg}</strong></span>`
        : '';

      elTooltip.innerHTML = `
        <strong>${escapeHtmlAttr(manager)} · ${escapeHtmlAttr(horizon)}</strong><br>
        <span style="font-size: 0.72rem; color: var(--accent-gold); font-weight: 700;">Position-Weighted FDR: ${escapeHtmlAttr(score)} (#${escapeHtmlAttr(rank)} in league)</span>
        ${attLine}
        ${defLine}
        <br><span style="font-size: 0.67rem; color: var(--text-secondary);">Higher = leakier opp defenses (MID/FWD) &amp; weaker opp attacks (GKP/DEF)</span>
      `;
      elTooltip.classList.remove('hidden');
      positionFdrTooltip(e);
    });

    cell.addEventListener('mouseleave', () => {
      elTooltip.classList.add('hidden');
    });
  });
}

/**
 * Update the Expand / Collapse All Transfers Toggle Button UI
 */
function updateAllTransfersToggleBtn() {
  if (elLblToggleAllTx) {
    elLblToggleAllTx.innerText = allTransfersExpanded ? 'Collapse All' : 'Expand All';
  }
  if (elIconToggleAllTx) {
    elIconToggleAllTx.className = allTransfersExpanded ? 'fa-solid fa-angles-up' : 'fa-solid fa-angles-down';
  }
}

/**
 * --------------------------------------------------------------------------
 * PANEL 2: GAMEWEEK TRANSFERS (ALL 11 TEAMS WITH EXPANDABLE DETAILS)
 * --------------------------------------------------------------------------
 */
function renderTransfers() {
  if (!elTransfersCardsContainer || !appData || !appData.gameweeks) return;
  elTransfersCardsContainer.innerHTML = '';
  updateAllTransfersToggleBtn();

  const gwData = appData.gameweeks[currentGW.toString()];
  if (!gwData || !gwData.standings || gwData.standings.length === 0) {
    elTransfersCardsContainer.innerHTML = `
      <div class="empty-transfers-state">
        <i class="fa-solid fa-arrows-spin"></i>
        <p>No transfer data available for Gameweek ${currentGW}.</p>
      </div>
    `;
    return;
  }

  // Calculate League-wide Transfer Summary Metrics
  let totalMoves = 0;
  let totalHits = 0;
  let bestMove = { manager: null, delta: -Infinity, inPlayer: '', outPlayer: '' };

  gwData.standings.forEach(s => {
    const moves = (s.transfers_detail && s.transfers_detail.length > 0) 
      ? s.transfers_detail.length 
      : (s.transfers || 0);
    const hitCost = Math.abs(s.gw_hits || 0);
    totalMoves += moves;
    totalHits += hitCost;

    if (s.transfers_detail && s.transfers_detail.length > 0) {
      s.transfers_detail.forEach(t => {
        const netDelta = t.net_points || 0;
        if (netDelta > bestMove.delta) {
          bestMove = {
            manager: s.manager,
            delta: netDelta,
            inPlayer: t.in_name,
            outPlayer: t.out_name
          };
        }
      });
    }
  });

  // Update Summary Header Bar
  if (elTransfersTotalMoves) elTransfersTotalMoves.innerText = `${totalMoves} moves`;
  if (elTransfersTotalHits) elTransfersTotalHits.innerText = `-${totalHits} pts`;
  if (elTransfersBestMove) {
    if (bestMove.manager && bestMove.delta !== -Infinity) {
      const sign = bestMove.delta > 0 ? '+' : '';
      elTransfersBestMove.innerText = `${bestMove.inPlayer} (${sign}${bestMove.delta} pts)`;
    } else {
      elTransfersBestMove.innerText = '—';
    }
  }

  if (elTransfersSubtitle) {
    elTransfersSubtitle.innerText = `All 11 teams · Click any team to view move details`;
  }

  // Sort teams matching active standings order
  const fdrMetrics = calculateManagerFdrRatings(currentGW);
  const stackedTransfers = calculateStackedTransfers(currentGW);
  const orderedStandings = sortStandingsByActiveMetric(gwData.standings, fdrMetrics, stackedTransfers);

  // Render All 11 Teams in Compact Accordions
  orderedStandings.forEach(s => {
    const mgrMeta = appData.managers[s.manager] || { team: s.team, color: '#38bdf8' };
    const moves = (s.transfers_detail && s.transfers_detail.length > 0) 
      ? s.transfers_detail.length 
      : (s.transfers || 0);
    const hitDeduction = Math.abs(s.gw_hits || 0);
    const chipActive = (s.chip && s.chip !== 'None') ? s.chip.toUpperCase() : null;

    // Calculate total net delta for this manager
    let netDelta = 0;
    if (s.transfers_detail && s.transfers_detail.length > 0) {
      netDelta = s.transfers_detail.reduce((sum, t) => sum + (t.net_points || 0), 0);
    }

    const hasMoves = moves > 0;
    const isSelected = selectedManager === s.manager;
    const isExpanded = hasMoves && (allTransfersExpanded || isSelected);

    const card = document.createElement('div');
    card.className = `tx-team-accordion${isExpanded ? ' expanded' : ''}${isSelected ? ' selected-tx-team' : ''}`;
    card.dataset.manager = s.manager;
    card.dataset.hasMoves = hasMoves ? 'true' : 'false';

    // Move Count Pill
    const countPillHtml = hasMoves
      ? `<span class="tx-count-pill active-moves"><strong>${moves}</strong> move${moves > 1 ? 's' : ''}</span>`
      : `<span class="tx-count-pill zero-moves">0 moves</span>`;

    // Chip Pill
    let chipPillHtml = '';
    if (chipActive) {
      const chipLower = chipActive.toLowerCase();
      let chipLabel = chipActive;
      if (chipLower === 'wildcard') chipLabel = 'WC';
      else if (chipLower === 'freehit') chipLabel = 'FH';
      else if (chipLower === 'bboost') chipLabel = 'BB';
      else if (chipLower === '3xc') chipLabel = 'TC';
      chipPillHtml = `<span class="chip-pill chip-${chipLower}" title="${chipActive} chip active">${chipLabel}</span>`;
    }

    // Hit Penalty Pill
    let hitPillHtml = '';
    if (hitDeduction > 0) {
      hitPillHtml = `<span class="hit-badge">-${hitDeduction} pts</span>`;
    }

    // Net Delta Pill
    let deltaPillHtml = '';
    if (hasMoves && netDelta !== 0) {
      const deltaClass = netDelta > 0 ? 'tx-delta-positive' : 'tx-delta-negative';
      const deltaSign = netDelta > 0 ? '+' : '';
      deltaPillHtml = `<span class="tx-delta-badge ${deltaClass}">Net ${deltaSign}${netDelta}</span>`;
    }

    // Chevron / Action Indicator
    const chevronHtml = hasMoves
      ? `<i class="fa-solid fa-chevron-down tx-chevron"></i>`
      : `<span class="tx-chevron chevron-disabled">•</span>`;

    // Build Detail Rows if moves exist
    let movesDetailHtml = '';
    if (hasMoves && s.transfers_detail && s.transfers_detail.length > 0) {
      s.transfers_detail.forEach((t, idx) => {
        const delta = t.net_points || 0;
        let deltaClass = 'tx-delta-neutral';
        let deltaSign = '';
        let borderClass = 'border-neutral';

        if (delta > 0) {
          deltaClass = 'tx-delta-positive';
          deltaSign = '+';
          borderClass = 'border-positive';
        } else if (delta < 0) {
          deltaClass = 'tx-delta-negative';
          borderClass = 'border-negative';
        }

        const moveNum = idx + 1;
        const totalTeamMoves = s.transfers_detail.length;
        const hasMoveNum = totalTeamMoves > 1;
        const moveNumColHtml = hasMoveNum
          ? `<div class="tx-move-num-col"><span class="tx-move-num-tag">#${moveNum}</span></div>`
          : '';
        const outCostStr = typeof t.out_cost === 'number' ? t.out_cost.toFixed(1) : t.out_cost;
        const inCostStr = typeof t.in_cost === 'number' ? t.in_cost.toFixed(1) : t.in_cost;

        movesDetailHtml += `
          <div class="tx-pair-row ${borderClass}${hasMoveNum ? ' has-move-num' : ''}">
            ${moveNumColHtml}
            <div class="tx-pair-body">
              <!-- OUT SUBROW -->
              <div class="tx-subrow tx-subrow-out">
                <div class="tx-subrow-left">
                  <span class="tx-dir-badge tx-badge-out">OUT</span>
                  <span class="tx-pname">${t.out_name}</span>
                  <span class="tx-pmeta-tag">${t.out_club} · ${t.out_pos}</span>
                  <span class="tx-cost-tag">£${outCostStr}m</span>
                </div>
                <div class="tx-subrow-right">
                  <span class="tx-pts-tag" title="Points scored by outgoing player in GW ${currentGW}">${t.out_points} pts</span>
                </div>
              </div>

              <!-- IN SUBROW -->
              <div class="tx-subrow tx-subrow-in">
                <div class="tx-subrow-left">
                  <span class="tx-dir-badge tx-badge-in">IN</span>
                  <span class="tx-pname">${t.in_name}</span>
                  <span class="tx-pmeta-tag">${t.in_club} · ${t.in_pos}</span>
                  <span class="tx-cost-tag">£${inCostStr}m</span>
                </div>
                <div class="tx-subrow-right">
                  <span class="tx-pts-tag tx-pts-in" title="Points scored by incoming player in GW ${currentGW}">${t.in_points} pts</span>
                  <span class="tx-delta-badge ${deltaClass}" title="Net points delta from this transfer">
                    Net ${deltaSign}${delta}
                  </span>
                </div>
              </div>
            </div>
          </div>
        `;
      });
    } else if (hasMoves) {
      const ins = s.transfers_in || [];
      const outs = s.transfers_out || [];
      const count = Math.max(ins.length, outs.length);
      const hasMoveNum = count > 1;
      for (let i = 0; i < count; i++) {
        const inPlayer = ins[i] || '—';
        const outPlayer = outs[i] || '—';
        const moveNum = i + 1;
        const moveNumColHtml = hasMoveNum
          ? `<div class="tx-move-num-col"><span class="tx-move-num-tag">#${moveNum}</span></div>`
          : '';
        movesDetailHtml += `
          <div class="tx-pair-row border-neutral${hasMoveNum ? ' has-move-num' : ''}">
            ${moveNumColHtml}
            <div class="tx-pair-body">
              <div class="tx-subrow tx-subrow-out">
                <div class="tx-subrow-left">
                  <span class="tx-dir-badge tx-badge-out">OUT</span>
                  <span class="tx-pname">${outPlayer}</span>
                </div>
              </div>
              <div class="tx-subrow tx-subrow-in">
                <div class="tx-subrow-left">
                  <span class="tx-dir-badge tx-badge-in">IN</span>
                  <span class="tx-pname">${inPlayer}</span>
                </div>
              </div>
            </div>
          </div>
        `;
      }
    }

    card.innerHTML = `
      <div class="tx-team-header">
        <div class="tx-team-title">
          <span class="mgr-color-dot" style="background-color: ${mgrMeta.color};"></span>
          <span class="tx-team-name">${s.manager}</span>
          <span class="tx-team-sub">${s.team || mgrMeta.team}</span>
        </div>
        <div class="tx-team-right">
          ${chipPillHtml}
          ${hitPillHtml}
          ${deltaPillHtml}
          ${countPillHtml}
          ${chevronHtml}
        </div>
      </div>
      ${hasMoves ? `<div class="tx-team-details">${movesDetailHtml}</div>` : ''}
    `;

    // Click handler: expand details smoothly & cross-filter manager without wiping container
    const headerEl = card.querySelector('.tx-team-header');
    headerEl.addEventListener('click', (e) => {
      e.stopPropagation();
      const isAlreadyExpanded = card.classList.contains('expanded');

      if (hasMoves) {
        card.classList.toggle('expanded');
        if (!isAlreadyExpanded) {
          setTimeout(() => {
            scrollTransferCardIntoContainer(card);
          }, 40);
        }
      }

      // Sync manager selection with other panels
      if (selectedManager === s.manager) {
        selectedManager = null;
        lineupsSelectedOnly = false;
        fdrSquadFilterOnly = false;
        if (elBtnLineupsSelectedOnly) elBtnLineupsSelectedOnly.classList.remove('active');
        if (elBtnFdrSquadOnly) elBtnFdrSquadOnly.classList.remove('active');
      } else {
        selectedManager = s.manager;
      }

      updateSelectionBar();
      renderGameweekTotals();
      renderGameweekLineups();
      renderFdrGrid();
      renderSquadMatchupsGrid();

      // Update selected class on accordion cards
      document.querySelectorAll('.tx-team-accordion').forEach(acc => {
        acc.classList.toggle('selected-tx-team', acc.dataset.manager === selectedManager);
      });
    });

    elTransfersCardsContainer.appendChild(card);
  });

  // If a manager was previously selected, ensure they are visible in Panel 2
  if (selectedManager) {
    const selectedEl = elTransfersCardsContainer.querySelector(`.tx-team-accordion[data-manager="${selectedManager}"]`);
    if (selectedEl && selectedEl.dataset.hasMoves === 'true') {
      setTimeout(() => {
        scrollTransferCardIntoContainer(selectedEl);
      }, 50);
    }
  }
}

function updateLineupsPanelCollapseUI(managerCount) {
  if (elPanelLineups) {
    elPanelLineups.classList.toggle('is-collapsed', lineupsPanelCollapsed);
  }
  const expandedStr = lineupsPanelCollapsed ? 'false' : 'true';
  if (elBtnToggleLineupsPanel) elBtnToggleLineupsPanel.setAttribute('aria-expanded', expandedStr);
  if (elLineupsHeaderToggle) elLineupsHeaderToggle.setAttribute('aria-expanded', expandedStr);
  if (elLblToggleLineupsPanel) {
    if (lineupsPanelCollapsed) {
      const countSuffix = typeof managerCount === 'number' && managerCount > 0 ? ` (${managerCount})` : '';
      elLblToggleLineupsPanel.textContent = `Show Lineups${countSuffix}`;
    } else {
      elLblToggleLineupsPanel.textContent = 'Hide Lineups';
    }
  }
}

function updateAllLineupsToggleBtn() {
  if (!elLblToggleAllLineups || !elIconToggleAllLineups) return;
  const cards = elLineupsCardsGrid ? Array.from(elLineupsCardsGrid.querySelectorAll('.lu-manager-card')) : [];
  const allOpen = cards.length > 0 && cards.every(c => c.classList.contains('is-expanded'));
  elLblToggleAllLineups.textContent = allOpen ? 'Collapse All' : 'Expand All Teams';
  elIconToggleAllLineups.className = allOpen ? 'fa-solid fa-angles-up' : 'fa-solid fa-angles-down';
}

/**
 * --------------------------------------------------------------------------
 * PANEL 2B: GAMEWEEK LINEUPS (EVERY MANAGER'S STARTING XI & BENCH)
 * --------------------------------------------------------------------------
 */
function renderGameweekLineups() {
  if ((!elLineupsCardsGrid && !elLineupsPitchList) || !appData) return;
  if (elTooltip) elTooltip.classList.add('hidden');
  if (elLineupsCardsGrid) elLineupsCardsGrid.innerHTML = '';
  if (elLineupsPitchList) elLineupsPitchList.innerHTML = '';

  const isPitchLayout = lineupsLayout === 'pitch';
  if (elLineupsCardsGrid) elLineupsCardsGrid.classList.toggle('hidden', isPitchLayout);
  if (elLineupsPitchList) elLineupsPitchList.classList.toggle('hidden', !isPitchLayout);
  if (elLineupsExpandAllWrap) elLineupsExpandAllWrap.classList.toggle('hidden', isPitchLayout);

  const isCurrentGw = currentGW === latestGW;
  const isUnplayedGw = currentGW > latestGW;
  const isLiveUnfinished = isCurrentGw && appData.current_gw_finished === false;

  if (elLineupsGwBadge) {
    if (isLiveUnfinished) {
      elLineupsGwBadge.textContent = 'CURRENT GW · LIVE';
      elLineupsGwBadge.className = 'lineups-gw-badge badge-live';
    } else if (isCurrentGw) {
      elLineupsGwBadge.textContent = 'CURRENT GW';
      elLineupsGwBadge.className = 'lineups-gw-badge badge-current';
    } else if (isUnplayedGw) {
      elLineupsGwBadge.textContent = 'PROJECTED';
      elLineupsGwBadge.className = 'lineups-gw-badge badge-projected';
    } else {
      elLineupsGwBadge.textContent = `GW ${currentGW} FINAL`;
      elLineupsGwBadge.className = 'lineups-gw-badge badge-past';
    }
  }

  if (elLineupsJumpCurrentWrap) {
    elLineupsJumpCurrentWrap.classList.toggle('hidden', isCurrentGw);
  }
  if (elLblLineupsCurrentGw) {
    elLblLineupsCurrentGw.textContent = latestGW;
  }

  const gwData = appData.gameweeks?.[currentGW.toString()];
  if (!gwData || !gwData.lineups || Object.keys(gwData.lineups).length === 0) {
    const emptyHtml = `
      <div class="lu-empty-state">
        <i class="fa-solid fa-shirt"></i>
        <p>No lineup data available for Gameweek ${currentGW}.</p>
      </div>
    `;
    if (isPitchLayout && elLineupsPitchList) elLineupsPitchList.innerHTML = emptyHtml;
    else if (elLineupsCardsGrid) elLineupsCardsGrid.innerHTML = emptyHtml;
    return;
  }

  // Index GW standings by manager
  const standingsByMgr = {};
  (gwData.standings || []).forEach(s => {
    standingsByMgr[s.manager] = s;
  });

  // Index GW activity_feed events by player_name + club for hover breakdowns
  const activityByPlayer = {};
  (gwData.activity_feed || []).forEach(ev => {
    const key = `${ev.player_name}__${ev.club}`;
    if (!activityByPlayer[key]) activityByPlayer[key] = [];
    activityByPlayer[key].push({
      type: ev.type || '',
      label: ev.label || '',
      icon: ev.icon || '',
      pts: ev.total_points ?? 0
    });
  });

  const managerKeys = Object.keys(gwData.lineups);
  updateLineupsPanelCollapseUI(managerKeys.length);
  const gwDateLabel = formatGwWithDate(currentGW);
  const scopeLabel = lineupsScope === 'xi' ? 'Starting XI' : 'Starting XI & Bench';
  if (elLineupsPanelSubtitle) {
    if (lineupsPanelCollapsed) {
      elLineupsPanelSubtitle.textContent = `${gwDateLabel} · ${managerKeys.length} teams · Click to expand lineups`;
    } else if (isUnplayedGw) {
      elLineupsPanelSubtitle.textContent = `${gwDateLabel} · Projected squads from GW ${latestGW} · ${scopeLabel}`;
    } else {
      elLineupsPanelSubtitle.textContent = `${gwDateLabel} · ${managerKeys.length} managers · Click any team card to expand XI & Bench`;
    }
  }

  // Skip building 11 full lineup cards/pitches while the panel is collapsed
  if (lineupsPanelCollapsed) {
    return;
  }

  function getLineupPtsClass(pts) {
    if (isUnplayedGw) return 'lu-pts-unplayed';
    if (pts >= 10) return 'lu-pts-haul';
    if (pts >= 6) return 'lu-pts-good';
    if (pts >= 2) return 'lu-pts-mid';
    if (pts === 1) return 'lu-pts-low';
    if (pts === 0) return 'lu-pts-zero';
    return 'lu-pts-neg';
  }

  function formatChipBadgeHtml(chipRaw) {
    if (!chipRaw || chipRaw === 'None') return '';
    const chipLower = chipRaw.toLowerCase();
    let label = chipRaw.toUpperCase();
    if (chipLower === 'wildcard') label = 'WC';
    else if (chipLower === 'freehit') label = 'FH';
    else if (chipLower === 'bboost') label = 'BB';
    else if (chipLower === '3xc') label = 'TC';
    return `<span class="chip-pill chip-${escapeHtmlAttr(chipLower)}" title="${escapeHtmlAttr(chipRaw)} chip active">${escapeHtmlAttr(label)}</span>`;
  }

  const managerRows = managerKeys.map(mgr => {
    const rawLineup = gwData.lineups[mgr] || [];
    const standing = standingsByMgr[mgr] || {};
    const mgrMeta = appData.managers?.[mgr] || { team: standing.team || '—', color: '#38bdf8' };
    const chipRaw = standing.chip && standing.chip !== 'None' ? standing.chip : '';
    const chipLower = chipRaw.toLowerCase();
    const isTripleCap = chipLower === '3xc';
    const isBenchBoost = chipLower === 'bboost';

    const startersByPos = { GKP: [], DEF: [], MID: [], FWD: [] };
    const bench = [];
    let starterPts = 0;
    let benchPts = 0;
    let captainInfo = null;

    rawLineup.forEach((p, idx) => {
      const posRaw = String(p.position || p.pos || '').toUpperCase();
      const normPos = posRaw === 'GK' ? 'GKP' : (posRaw || 'MID');
      const isBench = p.starting === false;
      const pts = Number(p.points || 0);
      const club = p.club || '—';
      const opp = p.opponent || '';
      const oppName = p.opponent_name || '';
      const events = activityByPlayer[`${p.name}__${club}`] || [];

      const item = {
        name: p.name || '—',
        pos: normPos,
        club,
        clubFull: PL_TEAM_NAMES[club] || club,
        opp,
        oppName,
        points: pts,
        ptsClass: getLineupPtsClass(pts),
        isBench,
        benchSlot: 0,
        isCaptain: !!p.captain,
        isVice: !!p.vice_captain,
        isTripleCap: !!p.captain && isTripleCap,
        isSubIn: !!p.sub_in,
        isSubOut: !!p.sub_out,
        form: typeof p.form === 'number' ? p.form : null,
        events,
        rawIdx: idx
      };

      if (item.isCaptain) {
        captainInfo = { name: item.name, points: item.points, isTripleCap };
      }

      if (isBench) {
        bench.push(item);
        benchPts += pts;
      } else {
        if (!startersByPos[normPos]) startersByPos[normPos] = [];
        startersByPos[normPos].push(item);
        starterPts += pts;
      }
    });

    // Label bench slot indices (GK, 1, 2, 3) preserving exact FPL bench priority order
    let outfieldSubNum = 0;
    bench.forEach(b => {
      if (b.pos === 'GKP' && outfieldSubNum === 0) {
        b.benchLabel = 'GK';
      } else {
        outfieldSubNum++;
        b.benchLabel = `S${outfieldSubNum}`;
      }
    });

    const orderedStarters = [
      ...startersByPos.GKP,
      ...startersByPos.DEF,
      ...startersByPos.MID,
      ...startersByPos.FWD
    ];
    const formation = `${startersByPos.DEF.length}-${startersByPos.MID.length}-${startersByPos.FWD.length}`;
    const gwHits = Math.abs(standing.gw_hits || 0);
    const gwNetPoints = standing.gw_net_points !== undefined
      ? standing.gw_net_points
      : (starterPts + (isBenchBoost ? benchPts : 0) - gwHits);

    return {
      manager: mgr,
      team: standing.team || mgrMeta.team || '—',
      color: mgrMeta.color || '#38bdf8',
      leagueRank: standing.rank ?? 99,
      overallPoints: standing.overall_points ?? 0,
      gwNetPoints,
      gwHits,
      starterPts,
      benchPts,
      chipRaw,
      isTripleCap,
      isBenchBoost,
      formation,
      captainInfo,
      startersByPos,
      orderedStarters,
      bench,
      allPlayers: [...orderedStarters, ...bench]
    };
  });

  const maxGwNet = !isUnplayedGw && managerRows.length > 0
    ? Math.max(...managerRows.map(r => r.gwNetPoints))
    : null;

  // Filter managers
  let filteredRows = managerRows;
  if (lineupsSelectedOnly && selectedManager) {
    filteredRows = filteredRows.filter(r => r.manager === selectedManager);
  }
  if (lineupsSearchQuery) {
    filteredRows = filteredRows.filter(r => {
      if (r.manager.toLowerCase().includes(lineupsSearchQuery)) return true;
      if ((r.team || '').toLowerCase().includes(lineupsSearchQuery)) return true;
      return r.allPlayers.some(p =>
        p.name.toLowerCase().includes(lineupsSearchQuery) ||
        p.club.toLowerCase().includes(lineupsSearchQuery) ||
        p.opp.toLowerCase().includes(lineupsSearchQuery)
      );
    });
  }

  // Sort managers
  filteredRows.sort((a, b) => {
    if (lineupsSortMode === 'rank') {
      return a.leagueRank - b.leagueRank || b.gwNetPoints - a.gwNetPoints;
    } else if (lineupsSortMode === 'bench_pts') {
      return b.benchPts - a.benchPts || b.gwNetPoints - a.gwNetPoints;
    } else if (lineupsSortMode === 'alpha') {
      return a.manager.localeCompare(b.manager);
    }
    return b.gwNetPoints - a.gwNetPoints || a.leagueRank - b.leagueRank;
  });

  if (filteredRows.length === 0) {
    const noMatchHtml = `
      <div class="lu-empty-state">
        <i class="fa-solid fa-magnifying-glass"></i>
        <p>No managers or players found matching "${escapeHtmlAttr(lineupsSearchQuery)}".</p>
      </div>
    `;
    if (isPitchLayout && elLineupsPitchList) elLineupsPitchList.innerHTML = noMatchHtml;
    else if (elLineupsCardsGrid) elLineupsCardsGrid.innerHTML = noMatchHtml;
    return;
  }

  function isPlayerSearchHit(p) {
    if (!lineupsSearchQuery) return false;
    return (
      p.name.toLowerCase().includes(lineupsSearchQuery) ||
      p.club.toLowerCase().includes(lineupsSearchQuery) ||
      p.opp.toLowerCase().includes(lineupsSearchQuery)
    );
  }

  function buildLineupPlayerTooltipAttrs(p, row) {
    let roleLabel = '';
    if (p.isCaptain) roleLabel = p.isTripleCap ? 'Triple Captain (3×)' : 'Captain (2×)';
    else if (p.isVice) roleLabel = 'Vice-Captain';

    return `
      data-manager="${escapeHtmlAttr(row.manager)}"
      data-player="${escapeHtmlAttr(p.name)}"
      data-pos="${escapeHtmlAttr(p.pos)}"
      data-club="${escapeHtmlAttr(p.clubFull)}"
      data-opp="${escapeHtmlAttr(p.opp)}"
      data-opp-name="${escapeHtmlAttr(p.oppName)}"
      data-pts="${isUnplayedGw ? '' : p.points}"
      data-bench="${p.isBench ? '1' : '0'}"
      data-bench-label="${escapeHtmlAttr(p.benchLabel || '')}"
      data-bb="${row.isBenchBoost ? '1' : '0'}"
      data-role="${escapeHtmlAttr(roleLabel)}"
      data-sub-in="${p.isSubIn ? '1' : '0'}"
      data-sub-out="${p.isSubOut ? '1' : '0'}"
      data-form="${p.form !== null ? p.form.toFixed(1) : ''}"
      data-events="${escapeHtmlAttr(JSON.stringify(p.events || []))}"
    `;
  }

  function renderRoleBadgeHtml(p) {
    if (p.isCaptain) {
      return p.isTripleCap
        ? '<span class="lu-role-badge lu-badge-tc" title="Triple Captain (3×)">TC</span>'
        : '<span class="lu-role-badge lu-badge-c" title="Captain (2×)">C</span>';
    }
    if (p.isVice) {
      return '<span class="lu-role-badge lu-badge-vc" title="Vice-Captain">VC</span>';
    }
    return '';
  }

  function renderSubBadgeHtml(p) {
    if (p.isSubIn) {
      return '<span class="lu-sub-badge lu-sub-in" title="Auto-subbed into Starting XI"><i class="fa-solid fa-arrow-up"></i></span>';
    }
    if (p.isSubOut) {
      return '<span class="lu-sub-badge lu-sub-out" title="Auto-subbed out of Starting XI"><i class="fa-solid fa-arrow-down"></i></span>';
    }
    return '';
  }

  const showBench = lineupsScope !== 'xi';

  // ---- RENDER MODE A: COMPACT CARDS GRID ----
  if (!isPitchLayout && elLineupsCardsGrid) {
    function renderCardPlayerRow(p, row) {
      const hitClass = isPlayerSearchHit(p) ? ' is-match-highlight' : '';
      const benchClass = p.isBench ? (row.isBenchBoost ? ' is-bench is-bb-active' : ' is-bench') : '';
      const posClass = `lu-pos-${p.pos.toLowerCase()}`;
      const matchText = p.opp ? `${p.club} · ${p.opp}` : p.club;
      const ptsDisplay = isUnplayedGw ? '—' : p.points;

      return `
        <div class="lu-player-row lu-player-trigger${benchClass}${hitClass}" ${buildLineupPlayerTooltipAttrs(p, row)}>
          <span class="lu-pos-pill ${posClass}">${escapeHtmlAttr(p.pos)}</span>
          <div class="lu-player-identity">
            <span class="lu-player-name">${escapeHtmlAttr(p.name)}</span>
            ${renderRoleBadgeHtml(p)}
            ${renderSubBadgeHtml(p)}
          </div>
          <span class="lu-player-match">${escapeHtmlAttr(matchText)}</span>
          <span class="lu-pts-pill ${p.ptsClass}">${ptsDisplay}</span>
        </div>
      `;
    }

    filteredRows.forEach(row => {
      const card = document.createElement('article');
      const isSelected = selectedManager === row.manager;
      const isGwLeader = maxGwNet !== null && maxGwNet > 0 && row.gwNetPoints === maxGwNet;
      const hasPlayerMatch = Boolean(lineupsSearchQuery) && [...row.orderedStarters, ...row.bench].some(isPlayerSearchHit);
      const isExpanded = expandedLineupManagers.has(row.manager) || isSelected || hasPlayerMatch || (lineupsSelectedOnly && filteredRows.length === 1);
      card.dataset.manager = row.manager;
      card.className = `lu-manager-card${isSelected ? ' selected-row' : ''}${isGwLeader ? ' is-gw-leader' : ''}${isExpanded ? ' is-expanded' : ''}`;

      const chipHtml = formatChipBadgeHtml(row.chipRaw);
      const scoreText = isUnplayedGw ? '—' : `${row.gwNetPoints}`;
      const hitsHtml = !isUnplayedGw && row.gwHits > 0
        ? `<span class="lu-score-hit">(-${row.gwHits})</span>`
        : '';
      const leaderCrown = isGwLeader ? '<i class="fa-solid fa-crown lu-leader-crown" title="Highest GW Net Score"></i>' : '';

      const benchSectionHtml = showBench
        ? `
          <div class="lu-bench-section${row.isBenchBoost ? ' is-bb-active' : ''}">
            <div class="lu-bench-divider">
              <span>${row.isBenchBoost ? '<i class="fa-solid fa-bolt"></i> BENCH BOOST' : 'BENCH'}</span>
              <span class="lu-bench-total">${isUnplayedGw ? '—' : `${row.isBenchBoost ? '+' : ''}${row.benchPts} pts`}</span>
            </div>
            <div class="lu-player-list">
              ${row.bench.map(p => renderCardPlayerRow(p, row)).join('')}
            </div>
          </div>
        `
        : '';

      card.innerHTML = `
        <div class="lu-card-header" title="Click to expand or collapse ${escapeHtmlAttr(row.manager)}'s lineup">
          <div class="lu-card-mgr-left">
            <div class="lu-card-mgr-top">
              <span class="mgr-color-dot" style="background-color: ${row.color};"></span>
              <span class="lu-card-mgr-name">${escapeHtmlAttr(row.manager)}</span>
              <span class="lu-rank-chip" title="League Rank">#${row.leagueRank}</span>
            </div>
            <span class="lu-card-team-name">${escapeHtmlAttr(row.team)}</span>
          </div>
          <div class="lu-card-score-right">
            ${chipHtml}
            <div class="lu-gw-score-pill${isGwLeader ? ' is-leader' : ''}">
              ${leaderCrown}
              <span class="lu-score-val">${scoreText}</span>
              ${!isUnplayedGw ? '<span class="lu-score-unit">pts</span>' : ''}
              ${hitsHtml}
            </div>
            <button type="button" class="lu-card-filter-btn" title="Cross-filter dashboard on ${escapeHtmlAttr(row.manager)}">
              <i class="fa-solid fa-crosshairs"></i>
            </button>
            <i class="fa-solid fa-chevron-down lu-card-chevron" aria-hidden="true"></i>
          </div>
        </div>
        <div class="lu-card-meta" title="Click to expand or collapse lineup">
          <span class="sm-pitch-formation">${row.formation}</span>
          <span class="lu-meta-item">XI: <strong>${isUnplayedGw ? '—' : row.starterPts}</strong></span>
          <span class="lu-meta-dot">·</span>
          <span class="lu-meta-item${row.isBenchBoost ? ' is-bb-text' : ''}">Bench: <strong>${isUnplayedGw ? '—' : row.benchPts}</strong></span>
          ${row.captainInfo ? `<span class="lu-meta-cap" title="Captain">${row.isTripleCap ? 'TC' : 'C'}: ${escapeHtmlAttr(row.captainInfo.name)}${!isUnplayedGw ? ` (${row.captainInfo.points})` : ''}</span>` : ''}
        </div>
        <div class="lu-card-body">
          <div class="lu-player-list">
            ${row.orderedStarters.map(p => renderCardPlayerRow(p, row)).join('')}
          </div>
          ${benchSectionHtml}
        </div>
      `;

      const toggleCardExpand = () => {
        const nowOpen = card.classList.toggle('is-expanded');
        if (nowOpen) expandedLineupManagers.add(row.manager);
        else expandedLineupManagers.delete(row.manager);
        updateAllLineupsToggleBtn();
      };

      const filterBtn = card.querySelector('.lu-card-filter-btn');
      if (filterBtn) {
        filterBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          selectManager(row.manager);
        });
      }

      const headerEl = card.querySelector('.lu-card-header');
      if (headerEl) {
        headerEl.addEventListener('click', toggleCardExpand);
      }

      const metaEl = card.querySelector('.lu-card-meta');
      if (metaEl) {
        metaEl.addEventListener('click', toggleCardExpand);
      }

      elLineupsCardsGrid.appendChild(card);
    });
    updateAllLineupsToggleBtn();
  }

  // ---- RENDER MODE B: HORIZONTAL PITCH VIEW (WITH GW POINTS) ----
  if (isPitchLayout && elLineupsPitchList) {
    function renderLineupPitchCardHtml(p, row, showPosOnCard) {
      const hitClass = isPlayerSearchHit(p) ? ' is-match-highlight' : '';
      const bbClass = p.isBench && row.isBenchBoost ? ' is-bb-active' : '';
      const leftTag = showPosOnCard ? `${p.pos} · ${p.club}` : p.club;
      const rightTag = p.opp || (p.isSubIn ? 'SUB IN' : (p.isSubOut ? 'SUB OUT' : ''));
      const ptsDisplay = isUnplayedGw ? '—' : `${p.points}`;

      return `
        <div class="sm-pitch-card lu-pitch-card lu-player-trigger ${p.ptsClass}${bbClass}${hitClass}" ${buildLineupPlayerTooltipAttrs(p, row)}>
          <div class="sm-pitch-card-top">
            <span class="sm-pitch-player-name">${escapeHtmlAttr(p.name)}</span>
            <span class="lu-pitch-top-right">
              ${renderRoleBadgeHtml(p)}
              ${renderSubBadgeHtml(p)}
              <span class="lu-pitch-pts">${ptsDisplay}</span>
            </span>
          </div>
          <div class="sm-pitch-card-bottom">
            <span class="sm-pitch-club">${escapeHtmlAttr(leftTag)}</span>
            <span class="lu-pitch-opp">${escapeHtmlAttr(rightTag)}</span>
          </div>
        </div>
      `;
    }

    filteredRows.forEach(row => {
      const pitchRow = document.createElement('div');
      const isSelected = selectedManager === row.manager;
      const isGwLeader = maxGwNet !== null && maxGwNet > 0 && row.gwNetPoints === maxGwNet;
      pitchRow.className = `sm-pitch-row${showBench ? '' : ' no-bench'}${isSelected ? ' selected-row' : ''}`;

      const chipHtml = formatChipBadgeHtml(row.chipRaw);
      const scoreText = isUnplayedGw ? '—' : `${row.gwNetPoints}`;
      const hitsHtml = !isUnplayedGw && row.gwHits > 0
        ? `<span class="lu-score-hit">(-${row.gwHits})</span>`
        : '';
      const leaderCrown = isGwLeader ? '<i class="fa-solid fa-crown lu-leader-crown"></i>' : '';

      const benchHtml = showBench
        ? `
          <div class="sm-pitch-bench${row.isBenchBoost ? ' lu-pitch-bench-bb' : ''}">
            <div class="sm-bench-header">${row.isBenchBoost ? `BB +${row.benchPts} pts` : `Bench (${isUnplayedGw ? '—' : `${row.benchPts} pts`})`}</div>
            ${row.bench.map(p => renderLineupPitchCardHtml(p, row, true)).join('')}
          </div>
        `
        : '';

      pitchRow.innerHTML = `
        <div class="sm-pitch-sidebar">
          <div class="sm-pitch-mgr-head">
            <div class="sm-mgr-top">
              <span class="mgr-color-dot" style="background-color: ${row.color};"></span>
              <span class="sm-mgr-name">${escapeHtmlAttr(row.manager)}</span>
              <span class="lu-rank-chip">#${row.leagueRank}</span>
            </div>
            <span class="sm-pitch-mgr-team">${escapeHtmlAttr(row.team)}</span>
          </div>
          <div class="sm-pitch-metrics">
            <div class="lu-gw-score-pill${isGwLeader ? ' is-leader' : ''}">
              ${leaderCrown}
              <span class="lu-score-val">${scoreText}</span>
              ${!isUnplayedGw ? '<span class="lu-score-unit">pts</span>' : ''}
              ${hitsHtml}
            </div>
            ${chipHtml}
            <span class="sm-pitch-formation">${row.formation}</span>
          </div>
          <div class="sm-pitch-counts">
            <span>XI: <strong style="color: var(--text-primary);">${isUnplayedGw ? '—' : row.starterPts}</strong></span>
            <span>·</span>
            <span class="${row.isBenchBoost ? 'is-bb-text' : ''}">Bench: <strong>${isUnplayedGw ? '—' : row.benchPts}</strong></span>
          </div>
        </div>
        <div class="sm-pitch-field">
          <div class="sm-pitch-center-circle"></div>
          <div class="sm-pitch-box-left"></div>
          <div class="sm-pitch-box-right"></div>
          <div class="sm-pitch-zone">
            <span class="sm-zone-label">GKP</span>
            ${row.startersByPos.GKP.map(p => renderLineupPitchCardHtml(p, row, false)).join('')}
          </div>
          <div class="sm-pitch-zone">
            <span class="sm-zone-label">DEF</span>
            ${row.startersByPos.DEF.map(p => renderLineupPitchCardHtml(p, row, false)).join('')}
          </div>
          <div class="sm-pitch-zone">
            <span class="sm-zone-label">MID</span>
            ${row.startersByPos.MID.map(p => renderLineupPitchCardHtml(p, row, false)).join('')}
          </div>
          <div class="sm-pitch-zone">
            <span class="sm-zone-label">FWD</span>
            ${row.startersByPos.FWD.map(p => renderLineupPitchCardHtml(p, row, false)).join('')}
          </div>
        </div>
        ${benchHtml}
      `;

      pitchRow.addEventListener('click', () => {
        selectManager(row.manager);
      });

      elLineupsPitchList.appendChild(pitchRow);
    });
  }

  attachLineupsTooltipListeners();
}

/**
 * Attach floating GW event breakdown tooltip listeners to players in the Gameweek Lineups panel
 */
function attachLineupsTooltipListeners() {
  if (!elTooltip) return;
  const containers = [elLineupsCardsGrid, elLineupsPitchList].filter(Boolean);
  containers.forEach(container => {
    const triggers = container.querySelectorAll('.lu-player-trigger');
    triggers.forEach(el => {
      el.addEventListener('mouseenter', (e) => {
        const player = el.dataset.player || '';
        const pos = el.dataset.pos || '';
        const club = el.dataset.club || '';
        const manager = el.dataset.manager || '';
        const opp = el.dataset.opp || '';
        const oppName = el.dataset.oppName || '';
        const ptsRaw = el.dataset.pts;
        const isBench = el.dataset.bench === '1';
        const benchLabel = el.dataset.benchLabel || '';
        const isBb = el.dataset.bb === '1';
        const role = el.dataset.role || '';
        const isSubIn = el.dataset.subIn === '1';
        const isSubOut = el.dataset.subOut === '1';
        const form = el.dataset.form || '';

        let events = [];
        try {
          events = JSON.parse(el.dataset.events || '[]');
        } catch (_) {
          events = [];
        }

        const statusBits = [];
        if (isBench) {
          statusBits.push(benchLabel ? `Bench (${benchLabel})` : 'Bench');
          if (isBb) statusBits.push('Bench Boost Active');
        } else {
          statusBits.push('Starter');
        }
        if (role) statusBits.push(role);
        if (isSubIn) statusBits.push('Auto-Sub In');
        if (isSubOut) statusBits.push('Auto-Sub Out');

        const oppLine = opp
          ? `<br><span style="font-size: 0.71rem; color: var(--text-primary);">GW ${currentGW} Fixture: <strong>${escapeHtmlAttr(oppName ? `${oppName} (${opp})` : opp)}</strong></span>`
          : '';

        const ptsLine = ptsRaw !== '' && ptsRaw !== undefined
          ? `<br><span style="font-size: 0.74rem; color: var(--accent-mint); font-weight: 800;">GW ${currentGW} Score: ${escapeHtmlAttr(ptsRaw)} pts</span>`
          : `<br><span style="font-size: 0.71rem; color: var(--text-secondary);">GW ${currentGW} not played yet</span>`;

        const eventsHtml = events.length > 0
          ? `<div class="tooltip-fixtures-list">${events.map(ev => {
              const sign = ev.pts > 0 ? '+' : '';
              const ptsColor = ev.pts < 0 ? '#fb7185' : 'var(--accent-mint)';
              return `
                <div class="tooltip-fixture-row is-active-gw">
                  <span style="color: var(--text-primary); font-weight: 600;">${escapeHtmlAttr(ev.label)}</span>
                  <span style="margin-left: auto; font-family: var(--font-mono); font-weight: 800; color: ${ptsColor};">${sign}${ev.pts}</span>
                </div>
              `;
            }).join('')}</div>`
          : '';

        const formLine = form && parseFloat(form) > 0
          ? `<br><span style="font-size: 0.68rem; color: var(--text-secondary);">Recent Form: ${escapeHtmlAttr(form)} pts/g</span>`
          : '';

        elTooltip.innerHTML = `
          <strong>${escapeHtmlAttr(player)} (${escapeHtmlAttr(pos)} · ${escapeHtmlAttr(club)})</strong><br>
          <span style="font-size: 0.70rem; color: var(--accent-blue);">${escapeHtmlAttr(manager)} · ${escapeHtmlAttr(statusBits.join(' · '))}</span>
          ${oppLine}
          ${ptsLine}
          ${eventsHtml}
          ${formLine}
        `;
        elTooltip.classList.remove('hidden');
        positionFdrTooltip(e);
      });

      el.addEventListener('mouseleave', () => {
        elTooltip.classList.add('hidden');
      });
    });
  });
}

/**
 * --------------------------------------------------------------------------
 * PANEL 3: FIXTURE DIFFICULTY RATING (FDR) GRID
 * --------------------------------------------------------------------------
 */

/**
 * Update FDR Sort Dropdown labels based on metric mode
 */
function updateFdrSortOptions() {
  if (!elSelectFdrSort) return;
  const validModes = ['easiest', 'hardest', 'club_best', 'club_worst', 'alpha'];
  const currentVal = validModes.includes(elSelectFdrSort.value) ? elSelectFdrSort.value : fdrSortMode;

  if (fdrMetricMode === 'attack') {
    elSelectFdrSort.innerHTML = `
      <option value="easiest">Easiest Attack Run (Weakest Opp Defenses)</option>
      <option value="hardest">Hardest Attack Run (Stoutest Opp Defenses)</option>
      <option value="club_best">Strongest Attack First (Att #1–20)</option>
      <option value="club_worst">Weakest Attack First (Att #20–1)</option>
      <option value="alpha">Alphabetical (A-Z)</option>
    `;
  } else if (fdrMetricMode === 'defense') {
    elSelectFdrSort.innerHTML = `
      <option value="easiest">Easiest Defense Run (Weakest Opp Attacks)</option>
      <option value="hardest">Hardest Defense Run (Lethal Opp Attacks)</option>
      <option value="club_best">Strongest Defense First (Def #1–20)</option>
      <option value="club_worst">Weakest Defense First (Def #20–1)</option>
      <option value="alpha">Alphabetical (A-Z)</option>
    `;
  } else {
    elSelectFdrSort.innerHTML = `
      <option value="easiest">Easiest Run First (Highest Avg Standing)</option>
      <option value="hardest">Hardest Run First (Lowest Avg Standing)</option>
      <option value="club_best">Strongest Team First (#1–20 Overall)</option>
      <option value="club_worst">Weakest Team First (#20–1 Overall)</option>
      <option value="alpha">Alphabetical (A-Z)</option>
    `;
  }
  elSelectFdrSort.value = validModes.includes(currentVal) ? currentVal : 'easiest';
}

/**
 * Update FDR Subtitle & Legend Bar based on metric mode
 */
function updateFdrLegend() {
  if (elFdrPanelSubtitle) {
    if (fdrMetricMode === 'attack') {
      elFdrPanelSubtitle.innerText = 'Club Attack rank (GF/g) & attacking schedule difficulty vs opponent Defense · Higher Def # = leakier defense (easier to score)';
    } else if (fdrMetricMode === 'defense') {
      elFdrPanelSubtitle.innerText = 'Club Defense rank (GA/g) & defensive schedule difficulty vs opponent Attack · Higher Att # = weaker attack (best clean sheet odds)';
    } else {
      elFdrPanelSubtitle.innerText = 'Club Overall table standing & schedule difficulty · Higher opponent # = facing lower table teams (easiest schedule)';
    }
  }

  if (!elFdrLegendTitle || !elFdrLegendItems) return;
  if (fdrMetricMode === 'attack') {
    elFdrLegendTitle.innerText = 'Attack FDR — vs Opponent Defense (Higher = Leakier Defense / Easier to Score):';
    elFdrLegendItems.innerHTML = `
      <span class="legend-chip fdr-2">#17–20 Leakiest (Easiest)</span>
      <span class="legend-chip fdr-1">#12–16 Favorable</span>
      <span class="legend-chip fdr-3">#7–11 Moderate</span>
      <span class="legend-chip fdr-4">#4–6 Tough</span>
      <span class="legend-chip fdr-5">#1–3 Elite Def (Hardest)</span>
    `;
  } else if (fdrMetricMode === 'defense') {
    elFdrLegendTitle.innerText = 'Defense FDR — vs Opponent Attack (Higher = Weaker Attack / Best Clean Sheet Odds):';
    elFdrLegendItems.innerHTML = `
      <span class="legend-chip fdr-2">#17–20 Weakest (Best CS)</span>
      <span class="legend-chip fdr-1">#12–16 Low Threat</span>
      <span class="legend-chip fdr-3">#7–11 Moderate</span>
      <span class="legend-chip fdr-4">#4–6 High Threat</span>
      <span class="legend-chip fdr-5">#1–3 Lethal (Hardest)</span>
    `;
  } else {
    elFdrLegendTitle.innerText = 'Overall FDR — vs Opponent Table Standing (Higher = Easier):';
    elFdrLegendItems.innerHTML = `
      <span class="legend-chip fdr-2">#17–20 Easiest</span>
      <span class="legend-chip fdr-1">#12–16 Favorable</span>
      <span class="legend-chip fdr-3">#7–11 Moderate</span>
      <span class="legend-chip fdr-4">#4–6 Tough</span>
      <span class="legend-chip fdr-5">#1–3 Hardest</span>
    `;
  }
}

function renderFdrGrid() {
  if (!elFdrMatrixBody || !appData) return;
  elFdrMatrixBody.innerHTML = '';

  const fdrData = appData.team_fixtures_fdr;
  if (!fdrData) {
    elFdrMatrixBody.innerHTML = `
      <tr>
        <td colspan="12" style="text-align: center; padding: 40px; color: var(--text-secondary);">
          <i class="fa-solid fa-triangle-exclamation" style="font-size: 1.5rem; color: var(--accent-gold); margin-bottom: 8px;"></i>
          <p>Official Fixture Difficulty Rating matrix is available for active 2026/27 season data.</p>
        </td>
      </tr>
    `;
    return;
  }

  // Determine horizon gameweeks: when viewing the latest completed GW, advance to upcoming_gw (e.g. GW 12)
  const upcomingGw = appData.upcoming_gw ? parseInt(appData.upcoming_gw, 10) : (latestGW < 38 ? latestGW + 1 : latestGW);
  const fdrBaseGW = (currentGW === latestGW && upcomingGw > latestGW)
    ? upcomingGw
    : currentGW;
  const startGW = fdrHorizon === 38 ? 1 : fdrBaseGW;
  const endGW = fdrHorizon === 38 ? 38 : Math.min(38, startGW + fdrHorizon - 1);
  const horizonGWs = [];
  for (let g = startGW; g <= endGW; g++) {
    horizonGWs.push(g);
  }

  // Header tooltips & mode label based on active metric mode
  const fdrRangeLabel = formatGwRangeWithDate(startGW, endGW);
  let avgTooltip = `Average opponent Premier League standing over ${fdrRangeLabel} (Higher = Easiest run). Click to sort.`;
  let teamHeaderTooltip = 'Club & Overall Premier League Table Standing (#1–20). Click to sort by club rank.';
  let modeHeaderLabel = 'Overall';
  if (fdrMetricMode === 'attack') {
    avgTooltip = `Average opponent Defense rank over ${fdrRangeLabel} (Higher = Leakier defenses / Easiest for attackers). Click to sort.`;
    teamHeaderTooltip = 'Club & Attack Rank (#1–20 by goals scored per match). Click to sort by club Attack rank.';
    modeHeaderLabel = 'Attack';
  } else if (fdrMetricMode === 'defense') {
    avgTooltip = `Average opponent Attack rank over ${fdrRangeLabel} (Higher = Weaker attacks / Best clean sheet odds). Click to sort.`;
    teamHeaderTooltip = 'Club & Defense Rank (#1–20 by fewest goals conceded per match). Click to sort by club Defense rank.';
    modeHeaderLabel = 'Defense';
  }

  const isClubSorted = fdrSortMode === 'club_best' || fdrSortMode === 'club_worst';
  const isRunSorted = fdrSortMode === 'easiest' || fdrSortMode === 'hardest';

  // Render Table Header with Horizon GWs
  if (elFdrTableHeadRow) {
    elFdrTableHeadRow.innerHTML = `
      <th class="col-fdr-team sticky-col fdr-sortable-th ${isClubSorted ? 'active-fdr-sort' : ''}" data-fdr-sort="club" title="${teamHeaderTooltip}">
        <div class="fdr-th-team-wrap">
          <span>Team</span>
          <span class="fdr-th-mode-tag">${modeHeaderLabel}</span>
        </div>
      </th>
      <th class="col-fdr-avg sticky-col-2 fdr-sortable-th ${isRunSorted ? 'active-fdr-sort' : ''}" data-fdr-sort="run" title="${avgTooltip}">Run Avg</th>
    `;

    // Bind clickable header sorting for Team FDR and Run Avg
    elFdrTableHeadRow.querySelectorAll('.fdr-sortable-th').forEach(th => {
      th.addEventListener('click', () => {
        const sortTarget = th.dataset.fdrSort;
        if (sortTarget === 'club') {
          fdrSortMode = fdrSortMode === 'club_best' ? 'club_worst' : 'club_best';
        } else if (sortTarget === 'run') {
          fdrSortMode = fdrSortMode === 'easiest' ? 'hardest' : 'easiest';
        }
        if (elSelectFdrSort) elSelectFdrSort.value = fdrSortMode;
        renderFdrGrid();
      });
    });

    const highlightGW = fdrHorizon === 38 ? fdrBaseGW : startGW;
    horizonGWs.forEach(gw => {
      const th = document.createElement('th');
      const shortDate = formatGwShortDate(gw);
      const fullDate = formatGwFullDate(gw);
      if (shortDate) {
        th.innerHTML = `<div class="fdr-gw-th"><span class="fdr-gw-th-num">GW ${gw}</span><span class="fdr-gw-th-date">${escapeHtmlAttr(shortDate)}</span></div>`;
        th.title = `GW ${gw} · Starts ${fullDate}`;
      } else {
        th.innerText = `GW ${gw}`;
      }
      if (gw === highlightGW) th.classList.add('gw-current-header');
      elFdrTableHeadRow.appendChild(th);
    });
  }

  // Standings map and team records for club & opponent defense/attack/table ranking
  const pls = appData.premier_league_standings;
  const standingsMap = (pls && pls.ranks_by_gw?.[currentGW.toString()]) 
    || (pls && pls.latest_ranks) 
    || {};
  const teamRecords = (pls && pls.team_records_by_gw?.[currentGW.toString()]) 
    || (pls && pls.latest_records) 
    || {};

  // Helper to evaluate a Premier League club's OWN rating based on Overall / Attack / Defense
  function getClubOwnMetric(teamCode) {
    const rec = teamRecords[teamCode];
    let rank = standingsMap[teamCode] !== undefined ? standingsMap[teamCode] : 10;
    let tag = `Ovr #${rank}`;
    let shortTag = `#${rank}`;
    let modeTitle = 'Overall FDR Rank';
    let tierLabel = 'Mid-Table';
    let statLine = '';
    let crossLine = '';

    if (fdrMetricMode === 'attack') {
      rank = rec ? rec.att_rank : rank;
      tag = `Att #${rank}`;
      shortTag = `Att #${rank}`;
      modeTitle = 'Club Attack Rank';
      if (rank <= 4) tierLabel = 'Elite Attack';
      else if (rank <= 8) tierLabel = 'Strong Attack';
      else if (rank <= 14) tierLabel = 'Average Attack';
      else if (rank <= 17) tierLabel = 'Below-Avg Attack';
      else tierLabel = 'Weakest Attack';
      if (rec) {
        const gfPg = typeof rec.gf_per_game === 'number' ? rec.gf_per_game.toFixed(2) : rec.gf_per_game;
        statLine = `${rec.goals_for} GF in ${rec.played} matches (${gfPg} GF/g)`;
        crossLine = `Overall: #${rec.table_rank} (${rec.points} pts) · Defense: #${rec.def_rank} (${rec.goals_against} GA)`;
      }
    } else if (fdrMetricMode === 'defense') {
      rank = rec ? rec.def_rank : rank;
      tag = `Def #${rank}`;
      shortTag = `Def #${rank}`;
      modeTitle = 'Club Defense Rank';
      if (rank <= 4) tierLabel = 'Elite Defense';
      else if (rank <= 8) tierLabel = 'Solid Defense';
      else if (rank <= 14) tierLabel = 'Average Defense';
      else if (rank <= 17) tierLabel = 'Leaky Defense';
      else tierLabel = 'Leakiest Defense';
      if (rec) {
        const gaPg = typeof rec.ga_per_game === 'number' ? rec.ga_per_game.toFixed(2) : rec.ga_per_game;
        statLine = `${rec.goals_against} GA in ${rec.played} matches (${gaPg} GA/g)`;
        crossLine = `Overall: #${rec.table_rank} (${rec.points} pts) · Attack: #${rec.att_rank} (${rec.goals_for} GF)`;
      }
    } else {
      rank = rec ? rec.table_rank : rank;
      tag = `Ovr #${rank}`;
      shortTag = `#${rank}`;
      modeTitle = 'Overall Table Rank';
      if (rank <= 4) tierLabel = 'Top 4 / Elite';
      else if (rank <= 8) tierLabel = 'Upper Table';
      else if (rank <= 14) tierLabel = 'Mid-Table';
      else if (rank <= 17) tierLabel = 'Lower Table';
      else tierLabel = 'Relegation Zone';
      if (rec) {
        const gdSign = rec.goal_difference >= 0 ? '+' : '';
        statLine = `${rec.points} pts · ${gdSign}${rec.goal_difference} GD (${rec.played} matches)`;
        crossLine = `Attack: #${rec.att_rank} (${rec.goals_for} GF) · Defense: #${rec.def_rank} (${rec.goals_against} GA)`;
      }
    }

    let tierClass = 'club-tier-mid';
    if (rank <= 4) tierClass = 'club-tier-elite';
    else if (rank <= 8) tierClass = 'club-tier-strong';
    else if (rank <= 14) tierClass = 'club-tier-mid';
    else if (rank <= 17) tierClass = 'club-tier-weak';
    else tierClass = 'club-tier-poor';

    return { rank, tag, shortTag, modeTitle, tierLabel, statLine, crossLine, tierClass };
  }

  // Helper to evaluate a fixture's opponent metric
  // - Attack mode: attacking difficulty -> evaluates Opponent's Defense rank
  // - Defense mode: defensive difficulty -> evaluates Opponent's Attack rank
  // - Overall mode: overall difficulty -> evaluates Opponent's Table standing
  function getOpponentFixtureMetric(oppCode) {
    if (!oppCode) return { rank: 10, label: 'Moderate', detail: '', tag: '—', fdrClass: 'fdr-3' };
    const rec = teamRecords[oppCode];
    let rank = 10;
    let label = 'Moderate';
    let detail = '';
    let tag = `#10`;

    if (fdrMetricMode === 'attack') {
      rank = rec ? rec.def_rank : (standingsMap[oppCode] || 10);
      if (rec) {
        const gaPg = typeof rec.ga_per_game === 'number' ? rec.ga_per_game.toFixed(2) : rec.ga_per_game;
        detail = `${rec.goals_against} GA in ${rec.played} matches (${gaPg} GA/g)`;
      }
      tag = `Def #${rank}`;
      if (rank >= 17) label = 'Leakiest Defense (Easiest to score)';
      else if (rank >= 12) label = 'Favorable Defense';
      else if (rank <= 3) label = 'Elite Defense (Toughest to score)';
      else if (rank <= 6) label = 'Solid Defense';
      else label = 'Moderate Defense';
    } else if (fdrMetricMode === 'defense') {
      rank = rec ? rec.att_rank : (standingsMap[oppCode] || 10);
      if (rec) {
        const gfPg = typeof rec.gf_per_game === 'number' ? rec.gf_per_game.toFixed(2) : rec.gf_per_game;
        detail = `${rec.goals_for} GF in ${rec.played} matches (${gfPg} GF/g)`;
      }
      tag = `Att #${rank}`;
      if (rank >= 17) label = 'Weakest Attack (Best clean sheet odds)';
      else if (rank >= 12) label = 'Low Goal Threat';
      else if (rank <= 3) label = 'Lethal Attack (Hardest for CS)';
      else if (rank <= 6) label = 'High Goal Threat';
      else label = 'Moderate Attack';
    } else {
      rank = standingsMap[oppCode] !== undefined ? standingsMap[oppCode] : 10;
      if (rec) {
        const gdSign = rec.goal_difference >= 0 ? '+' : '';
        detail = `${rec.points} pts · ${gdSign}${rec.goal_difference} GD (${rec.played} matches)`;
      }
      tag = `#${rank}`;
      if (rank >= 17) label = 'Easiest (#17–20)';
      else if (rank >= 12) label = 'Favorable (#12–16)';
      else if (rank <= 3) label = 'Hardest (#1–3)';
      else if (rank <= 6) label = 'Tough (#4–6)';
      else label = 'Moderate (#7–11)';
    }

    let fdrClass = 'fdr-3';
    if (rank >= 17) fdrClass = 'fdr-2';
    else if (rank >= 12) fdrClass = 'fdr-1';
    else if (rank <= 3) fdrClass = 'fdr-5';
    else if (rank <= 6) fdrClass = 'fdr-4';
    else fdrClass = 'fdr-3';

    return { rank, label, detail, tag, fdrClass };
  }

  // Identify Selected Manager's Squad Clubs & Players
  const squadClubsPlayers = {};
  if (selectedManager && appData.gameweeks && appData.gameweeks[currentGW.toString()]) {
    const lineup = appData.gameweeks[currentGW.toString()].lineups?.[selectedManager] || [];
    lineup.forEach(p => {
      if (p.club) {
        if (!squadClubsPlayers[p.club]) squadClubsPlayers[p.club] = [];
        squadClubsPlayers[p.club].push(p);
      }
    });
  }

  // Prepare Team Rows with Club Metric & Horizon Average Calculation
  const teamRows = [];
  Object.keys(fdrData).forEach(teamCode => {
    const fixtures = fdrData[teamCode] || {};
    let diffSum = 0;
    let statRateSum = 0;
    let count = 0;
    const runMatchupLines = [];

    horizonGWs.forEach(gw => {
      const fix = fixtures[gw.toString()];
      if (fix && fix.opponent_short) {
        const oppCode = fix.opponent_short;
        const m = getOpponentFixtureMetric(oppCode);
        const oppRec = teamRecords[oppCode];
        diffSum += m.rank;
        count++;

        if (oppRec) {
          if (fdrMetricMode === 'attack') {
            statRateSum += Number(oppRec.ga_per_game || 0);
          } else if (fdrMetricMode === 'defense') {
            statRateSum += Number(oppRec.gf_per_game || 0);
          } else {
            statRateSum += Number(oppRec.points || 0);
          }
        }

        if (horizonGWs.length <= 8) {
          const shortStat = oppRec
            ? (fdrMetricMode === 'attack'
                ? `${oppRec.goals_against} GA`
                : (fdrMetricMode === 'defense' ? `${oppRec.goals_for} GF` : `${oppRec.points} pts`))
            : '';
          runMatchupLines.push(`${formatGwWithDate(gw)}: ${oppCode} (${fix.venue || '?'}) · ${m.tag}${shortStat ? ` (${shortStat})` : ''}`);
        }
      }
    });

    const avgDiff = count > 0 ? (diffSum / count) : 10.0;
    let runStatSummary = '';
    if (count > 0) {
      const avgRate = (statRateSum / count).toFixed(2);
      if (fdrMetricMode === 'attack') {
        runStatSummary = `Avg Opp Conceded: ${avgRate} GA/g`;
      } else if (fdrMetricMode === 'defense') {
        runStatSummary = `Avg Opp Scored: ${avgRate} GF/g`;
      } else {
        runStatSummary = `Avg Opp Points: ${(statRateSum / count).toFixed(1)} pts`;
      }
    }

    const fullName = PL_TEAM_NAMES[teamCode] || teamCode;
    const squadPlayers = squadClubsPlayers[teamCode] || [];
    const squadCount = squadPlayers.length;
    const clubMetric = getClubOwnMetric(teamCode);

    teamRows.push({
      teamCode,
      fullName,
      avgDiff,
      runStatSummary,
      runMatchupLines,
      squadPlayers,
      squadCount,
      clubMetric,
      fixtures
    });
  });

  // Filter Teams
  let filteredTeams = teamRows;

  // Search filter
  if (fdrSearchQuery) {
    filteredTeams = filteredTeams.filter(t => 
      t.teamCode.toLowerCase().includes(fdrSearchQuery) || 
      t.fullName.toLowerCase().includes(fdrSearchQuery)
    );
  }

  // Squad Clubs only filter
  if (fdrSquadFilterOnly && selectedManager) {
    filteredTeams = filteredTeams.filter(t => t.squadCount > 0);
  }

  // Sort Teams
  filteredTeams.sort((a, b) => {
    if (fdrSortMode === 'easiest') {
      return b.avgDiff - a.avgDiff || a.clubMetric.rank - b.clubMetric.rank || a.teamCode.localeCompare(b.teamCode);
    } else if (fdrSortMode === 'hardest') {
      return a.avgDiff - b.avgDiff || a.clubMetric.rank - b.clubMetric.rank || a.teamCode.localeCompare(b.teamCode);
    } else if (fdrSortMode === 'club_best') {
      return a.clubMetric.rank - b.clubMetric.rank || b.avgDiff - a.avgDiff || a.teamCode.localeCompare(b.teamCode);
    } else if (fdrSortMode === 'club_worst') {
      return b.clubMetric.rank - a.clubMetric.rank || b.avgDiff - a.avgDiff || a.teamCode.localeCompare(b.teamCode);
    } else {
      // 'alpha'
      return a.teamCode.localeCompare(b.teamCode);
    }
  });

  if (filteredTeams.length === 0) {
    elFdrMatrixBody.innerHTML = `
      <tr>
        <td colspan="${horizonGWs.length + 2}" style="text-align: center; padding: 30px; color: var(--text-secondary);">
          No teams found matching your search criteria.
        </td>
      </tr>
    `;
    return;
  }

  // Render Table Body
  filteredTeams.forEach(t => {
    const tr = document.createElement('tr');
    if (t.squadCount > 0) tr.classList.add('squad-owned-row');

    // Run Avg color styling (Higher = easier run)
    const roundedAvg = t.avgDiff.toFixed(1);
    let avgColorClass = 'fdr-3';
    if (t.avgDiff >= 13.0) avgColorClass = 'fdr-2';
    else if (t.avgDiff >= 10.5) avgColorClass = 'fdr-1';
    else if (t.avgDiff >= 8.5) avgColorClass = 'fdr-3';
    else if (t.avgDiff >= 6.5) avgColorClass = 'fdr-4';
    else avgColorClass = 'fdr-5';

    // Squad badge & inline player names html
    let squadBadgeHtml = '';
    let squadNamesHtml = '';
    if (t.squadCount > 0) {
      const playerWord = t.squadCount === 1 ? 'player' : 'players';
      const squadInlineNames = t.squadPlayers.map(p => {
        const roleTag = p.captain ? ' (C)' : (p.vice_captain ? ' (VC)' : '');
        return `${p.name || ''}${roleTag}`;
      }).join(', ');
      const squadTooltipData = t.squadPlayers.map(p => ({
        name: p.name || '',
        pos: p.position || '',
        role: p.captain ? 'C' : (p.vice_captain ? 'VC' : ''),
        bench: p.starting === false
      }));
      const squadAriaLabel = `${selectedManager} owns ${t.squadCount} ${playerWord} from ${t.fullName}: ${squadInlineNames}`;
      const squadDataAttrs = `data-manager="${escapeHtmlAttr(selectedManager)}" data-club-name="${escapeHtmlAttr(t.fullName)}" data-player-count="${t.squadCount}" data-players="${escapeHtmlAttr(JSON.stringify(squadTooltipData))}"`;

      squadBadgeHtml = `<span class="squad-count-badge fdr-squad-trigger" ${squadDataAttrs} aria-label="${escapeHtmlAttr(squadAriaLabel)}"><i class="fa-solid fa-user"></i> ${t.squadCount}</span>`;
      squadNamesHtml = `<div class="fdr-squad-players fdr-squad-trigger" ${squadDataAttrs}>${escapeHtmlAttr(squadInlineNames)}</div>`;
    }

    const cm = t.clubMetric;
    const clubBadgeHtml = `
      <span class="club-fdr-badge ${cm.tierClass}"
            data-club-name="${t.fullName}"
            data-mode-title="${cm.modeTitle}"
            data-club-rank="${cm.rank}"
            data-tier-label="${cm.tierLabel}"
            data-stat-line="${cm.statLine}"
            data-cross-line="${cm.crossLine}">
        ${cm.tag}
      </span>
    `;

    let rowHtml = `
      <td class="sticky-col">
        <div class="fdr-team-cell">
          <div class="fdr-team-info">
            <div class="fdr-team-title">
              <span class="fdr-team-code">${t.teamCode}</span>
              <span class="fdr-team-fullname">${t.fullName}</span>
            </div>
            ${squadNamesHtml}
          </div>
          <div class="fdr-team-badges">
            ${squadBadgeHtml}
            ${clubBadgeHtml}
          </div>
        </div>
      </td>
      <td class="sticky-col-2">
        <span class="fdr-avg-pill ${avgColorClass}"
              data-club-name="${t.fullName}"
              data-gw-range="${escapeHtmlAttr(fdrRangeLabel)}"
              data-avg-val="${roundedAvg}"
              data-stat-summary="${t.runStatSummary}"
              data-matchup-lines="${t.runMatchupLines.join('|')}">${roundedAvg}</span>
      </td>
    `;

    // Gameweek Fixture Matchup Cells
    horizonGWs.forEach(gw => {
      const fix = t.fixtures[gw.toString()];
      if (!fix) {
        rowHtml += `<td><span class="fdr-cell">—</span></td>`;
        return;
      }

      const oppCode = fix.opponent_short;
      const m = getOpponentFixtureMetric(oppCode);
      const gwFullDate = formatGwFullDate(gw);

      rowHtml += `
        <td>
          <div class="fdr-cell ${m.fdrClass}" 
               data-gw="${gw}"
               data-gw-date="${escapeHtmlAttr(gwFullDate)}"
               data-team="${t.fullName}"
               data-team-tag="${cm.shortTag}"
               data-opp="${fix.opponent_name || fix.opponent_short}"
               data-venue="${fix.venue === 'H' ? 'Home' : 'Away'}"
               data-rank="${m.rank}"
               data-label="${m.label}"
               data-detail="${m.detail}">
            <span class="opp-text">${oppCode} <small class="opp-standing-num">${m.tag}</small></span>
            <span class="venue-tag">(${fix.venue || '?'})</span>
          </div>
        </td>
      `;
    });

    tr.innerHTML = rowHtml;
    elFdrMatrixBody.appendChild(tr);
  });

  // Attach Tooltip Listeners to Squad Badges, Club Badges, Run Avg Pills, and Matchup Cells
  attachFdrTooltipListeners();
}

/**
 * Attach Hover Tooltip Listeners for Squad Badges, Club FDR Badges, Run Avg Pills, and Matchup FDR Cells
 */
function attachFdrTooltipListeners() {
  // 0. Squad Owned Players Badge & Names Tooltips
  const squadTriggers = elFdrMatrixBody.querySelectorAll('.fdr-squad-trigger');
  squadTriggers.forEach(trigger => {
    trigger.addEventListener('mouseenter', (e) => {
      if (!elTooltip) return;
      const manager = trigger.dataset.manager || '';
      const clubName = trigger.dataset.clubName || '';
      const count = parseInt(trigger.dataset.playerCount || '0', 10);
      const playerWord = count === 1 ? 'player' : 'players';
      let players = [];
      try {
        players = JSON.parse(trigger.dataset.players || '[]');
      } catch (_) {
        players = [];
      }

      const listHtml = players.length > 0
        ? `<div class="tooltip-player-list">${players.map(p => {
            const posTag = p.pos ? `<span class="tooltip-pos-tag">${escapeHtmlAttr(p.pos)}</span>` : '';
            const roleTag = p.role ? ` <span class="tooltip-role-tag">(${escapeHtmlAttr(p.role)})</span>` : '';
            const benchTag = p.bench ? `<span class="tooltip-bench-tag">Bench</span>` : '';
            return `<div class="tooltip-player-item${p.bench ? ' is-bench' : ''}">${posTag}<span>${escapeHtmlAttr(p.name)}${roleTag}</span>${benchTag}</div>`;
          }).join('')}</div>`
        : '';

      elTooltip.innerHTML = `
        <strong>${escapeHtmlAttr(manager)} · ${escapeHtmlAttr(clubName)}</strong><br>
        <span style="font-size: 0.72rem; color: var(--accent-blue); font-weight: 700;">${count} ${playerWord} in GW ${currentGW} squad</span>
        ${listHtml}
      `;
      elTooltip.classList.remove('hidden');
      positionFdrTooltip(e);
    });

    trigger.addEventListener('mouseleave', () => {
      if (elTooltip) elTooltip.classList.add('hidden');
    });
  });

  // 1. Club's Own Rating Badge Tooltips
  const clubBadges = elFdrMatrixBody.querySelectorAll('.club-fdr-badge');
  clubBadges.forEach(badge => {
    badge.addEventListener('mouseenter', (e) => {
      if (!elTooltip) return;
      const clubName = badge.dataset.clubName;
      const modeTitle = badge.dataset.modeTitle;
      const clubRank = badge.dataset.clubRank;
      const tierLabel = badge.dataset.tierLabel;
      const statLine = badge.dataset.statLine;
      const crossLine = badge.dataset.crossLine;

      const statHtml = statLine
        ? `<br><span style="font-size: 0.72rem; color: var(--text-primary);">${statLine}</span>`
        : '';
      const crossHtml = crossLine
        ? `<br><span style="font-size: 0.68rem; color: var(--text-secondary);">${crossLine}</span>`
        : '';

      elTooltip.innerHTML = `
        <strong>${clubName} · ${modeTitle}</strong><br>
        <span style="font-size: 0.73rem; color: var(--accent-mint); font-weight: 700;">#${clubRank} in Premier League (${tierLabel})</span>
        ${statHtml}
        ${crossHtml}
      `;
      elTooltip.classList.remove('hidden');
      positionFdrTooltip(e);
    });

    badge.addEventListener('mouseleave', () => {
      if (elTooltip) elTooltip.classList.add('hidden');
    });
  });

  // 2. Run Avg Pill Tooltips (Stats summary across selected horizon GWs)
  const avgPills = elFdrMatrixBody.querySelectorAll('.fdr-avg-pill[data-gw-range]');
  avgPills.forEach(pill => {
    pill.addEventListener('mouseenter', (e) => {
      if (!elTooltip) return;
      const clubName = pill.dataset.clubName;
      const gwRange = pill.dataset.gwRange;
      const avgVal = pill.dataset.avgVal;
      const statSummary = pill.dataset.statSummary;
      const linesRaw = pill.dataset.matchupLines || '';
      const lines = linesRaw ? linesRaw.split('|') : [];

      const modeHeading = fdrMetricMode === 'attack'
        ? 'Attack FDR (vs Opp Defense)'
        : (fdrMetricMode === 'defense' ? 'Defense FDR (vs Opp Attack)' : 'Overall FDR');

      const summaryHtml = statSummary
        ? `<br><span style="font-size: 0.71rem; color: var(--accent-mint); font-weight: 600;">${statSummary}</span>`
        : '';
      const linesHtml = lines.length > 0
        ? `<br><span style="font-size: 0.69rem; color: var(--text-secondary);">${lines.join('<br>')}</span>`
        : '';

      elTooltip.innerHTML = `
        <strong>${clubName} · ${gwRange}</strong><br>
        <span style="font-size: 0.72rem; color: var(--accent-gold); font-weight: 700;">${modeHeading} Avg: #${avgVal}</span>
        ${summaryHtml}
        ${linesHtml}
      `;
      elTooltip.classList.remove('hidden');
      positionFdrTooltip(e);
    });

    pill.addEventListener('mouseleave', () => {
      if (elTooltip) elTooltip.classList.add('hidden');
    });
  });

  // 3. Fixture Matchup Cell Tooltips
  const cells = elFdrMatrixBody.querySelectorAll('.fdr-cell[data-gw]');
  cells.forEach(cell => {
    cell.addEventListener('mouseenter', (e) => {
      if (!elTooltip) return;
      const gw = cell.dataset.gw;
      const gwDate = cell.dataset.gwDate || '';
      const team = cell.dataset.team;
      const teamTag = cell.dataset.teamTag;
      const opp = cell.dataset.opp;
      const venue = cell.dataset.venue;
      const rank = cell.dataset.rank;
      const label = cell.dataset.label;
      const detail = cell.dataset.detail;

      const modeHeading = fdrMetricMode === 'attack'
        ? 'Attack FDR'
        : (fdrMetricMode === 'defense' ? 'Defense FDR' : 'Overall FDR');

      const metricTypeTitle = fdrMetricMode === 'attack' 
        ? 'Opponent Defense' 
        : (fdrMetricMode === 'defense' ? 'Opponent Attack' : 'Opponent Standing');

      const detailHtml = detail 
        ? `<br><span style="font-size: 0.70rem; color: var(--text-secondary);">${detail}</span>` 
        : '';

      const gwDateHtml = gwDate
        ? `<br><span style="font-size: 0.69rem; color: var(--accent-blue); font-weight: 600;">Starts ${escapeHtmlAttr(gwDate)}</span>`
        : '';

      elTooltip.innerHTML = `
        <strong>GW ${gw} Matchup · ${modeHeading}</strong>${gwDateHtml}<br>
        <span>${team} (${teamTag}) vs ${opp} (${venue})</span><br>
        <span style="font-size: 0.72rem; color: var(--accent-gold); font-weight: 700;">${metricTypeTitle}: #${rank} (${label})</span>
        ${detailHtml}
      `;
      elTooltip.classList.remove('hidden');
      positionFdrTooltip(e);
    });

    cell.addEventListener('mouseleave', () => {
      if (elTooltip) elTooltip.classList.add('hidden');
    });
  });
}

/**
 * --------------------------------------------------------------------------
 * PANEL 4: MANAGER SQUAD MATCHUPS (HORIZONTAL PITCH VIEW & TIER GRID)
 * --------------------------------------------------------------------------
 */
function renderSquadMatchupsGrid() {
  if ((!elSquadPitchList && !elSquadMatchupsBody) || !appData) return;
  if (elTooltip) elTooltip.classList.add('hidden');
  if (elSquadPitchList) elSquadPitchList.innerHTML = '';
  if (elSquadMatchupsBody) elSquadMatchupsBody.innerHTML = '';

  const isPitchLayout = matchupsLayout === 'pitch';
  if (elSquadPitchList) elSquadPitchList.classList.toggle('hidden', !isPitchLayout);
  if (elSquadMatchupsWrapper) elSquadMatchupsWrapper.classList.toggle('hidden', isPitchLayout);

  const fdrData = appData.team_fixtures_fdr;
  const gwData = appData.gameweeks?.[currentGW.toString()];

  if (!fdrData || !gwData || !gwData.lineups) {
    const emptyMsg = 'Squad matchup breakdown requires active 2026/27 fixture and lineup data.';
    if (isPitchLayout && elSquadPitchList) {
      elSquadPitchList.innerHTML = `
        <div style="text-align: center; padding: 36px; color: var(--text-secondary);">
          <i class="fa-solid fa-triangle-exclamation" style="font-size: 1.4rem; color: var(--accent-gold); margin-bottom: 6px;"></i>
          <p>${emptyMsg}</p>
        </div>
      `;
    } else if (elSquadMatchupsBody) {
      elSquadMatchupsBody.innerHTML = `
        <tr>
          <td colspan="5" style="text-align: center; padding: 36px; color: var(--text-secondary);">
            <i class="fa-solid fa-triangle-exclamation" style="font-size: 1.4rem; color: var(--accent-gold); margin-bottom: 6px;"></i>
            <p>${emptyMsg}</p>
          </td>
        </tr>
      `;
    }
    return;
  }

  // Match horizon GW calculation used by calculateManagerFdrRatings
  const upcomingGw = appData.upcoming_gw ? parseInt(appData.upcoming_gw, 10) : (latestGW < 38 ? latestGW + 1 : latestGW);
  const startGw = (currentGW === latestGW && upcomingGw > latestGW)
    ? upcomingGw
    : (currentGW < 38 ? currentGW + 1 : currentGW);
  const gwTarget = (currentGW === latestGW && upcomingGw > latestGW) ? upcomingGw : currentGW;

  let horizonGWs = [];
  if (matchupsHorizon === 1) {
    horizonGWs = [gwTarget];
  } else {
    const endGw = Math.min(38, startGw + matchupsHorizon - 1);
    for (let g = startGw; g <= endGw; g++) horizonGWs.push(g);
  }

  // Always show a 5-GW fixture preview on hover starting from the active horizon start
  const previewStartGw = horizonGWs[0];
  const previewEndGw = Math.min(38, previewStartGw + 4);
  const previewGWs = [];
  for (let g = previewStartGw; g <= previewEndGw; g++) previewGWs.push(g);
  const activeGwSet = new Set(horizonGWs);

  const isSingleGw = horizonGWs.length === 1;
  const gwRangeLabel = formatGwRangeWithDate(horizonGWs[0], horizonGWs[horizonGWs.length - 1]);
  const startFullDate = formatGwFullDate(horizonGWs[0]);

  if (elSquadMatchupsSubtitle) {
    const scopeText = matchupsScope === 'xi' ? 'Starting XI' : 'All 15 squad players';
    const posText = matchupsPosFilter === 'att'
      ? 'MID/FWD vs Opp Defense'
      : (matchupsPosFilter === 'def' ? 'GKP/DEF vs Opp Attack' : 'MID/FWD vs Opp Defense · GKP/DEF vs Opp Attack');
    const gwHead = isSingleGw
      ? `GW ${horizonGWs[0]}${startFullDate ? ` · Starts ${startFullDate}` : ''}`
      : `${gwRangeLabel}`;
    elSquadMatchupsSubtitle.innerText = `${gwHead} · ${scopeText} · ${posText}`;
  }

  // Update legend scale for 1-GW vs multi-GW averages
  if (elMatchupsLegendTitle && elMatchupsLegendItems) {
    if (isSingleGw) {
      elMatchupsLegendTitle.innerText = `${gwRangeLabel} Position-Matched Rank (Higher = Easier):`;
      elMatchupsLegendItems.innerHTML = `
        <span class="legend-chip fdr-2">#17–20 Easiest</span>
        <span class="legend-chip fdr-1">#12–16 Favorable</span>
        <span class="legend-chip fdr-3">#7–11 Moderate</span>
        <span class="legend-chip fdr-4">#4–6 Tough</span>
        <span class="legend-chip fdr-5">#1–3 Hardest</span>
      `;
    } else {
      elMatchupsLegendTitle.innerText = `${gwRangeLabel} Avg Position-Matched Rank (Higher = Easier):`;
      elMatchupsLegendItems.innerHTML = `
        <span class="legend-chip fdr-2">13.0+ Easiest</span>
        <span class="legend-chip fdr-1">12.0–12.9 Good</span>
        <span class="legend-chip fdr-3">8.5–11.9 Moderate</span>
        <span class="legend-chip fdr-4">6.5–8.4 Tough</span>
        <span class="legend-chip fdr-5">&lt;6.5 Hardest</span>
      `;
    }
  }

  const pls = appData.premier_league_standings;
  const standingsMap = (pls && pls.ranks_by_gw?.[currentGW.toString()])
    || (pls && pls.latest_ranks)
    || {};
  const teamRecords = (pls && pls.team_records_by_gw?.[currentGW.toString()])
    || (pls && pls.latest_records)
    || {};

  const standingsByMgr = {};
  (gwData.standings || []).forEach(s => {
    standingsByMgr[s.manager] = s;
  });

  function getSingleGwFdrClass(rankVal) {
    if (rankVal >= 17) return 'fdr-2';
    if (rankVal >= 12) return 'fdr-1';
    if (rankVal >= 7)  return 'fdr-3';
    if (rankVal >= 4)  return 'fdr-4';
    return 'fdr-5';
  }

  function getPlayerTierClass(score) {
    if (isSingleGw) {
      if (score >= 17) return { tier: 'good', fdrClass: 'fdr-2' };
      if (score >= 12) return { tier: 'good', fdrClass: 'fdr-1' };
      if (score >= 7)  return { tier: 'mod',  fdrClass: 'fdr-3' };
      if (score >= 4)  return { tier: 'poor', fdrClass: 'fdr-4' };
      return { tier: 'poor', fdrClass: 'fdr-5' };
    }
    if (score >= 13.0) return { tier: 'good', fdrClass: 'fdr-2' };
    if (score >= 12.0) return { tier: 'good', fdrClass: 'fdr-1' };
    if (score >= 8.5)  return { tier: 'mod',  fdrClass: 'fdr-3' };
    if (score >= 6.5)  return { tier: 'poor', fdrClass: 'fdr-4' };
    return { tier: 'poor', fdrClass: 'fdr-5' };
  }

  // Evaluate every manager's squad
  const managerRows = Object.keys(gwData.lineups).map(mgr => {
    const lineup = gwData.lineups[mgr] || [];
    const mgrMeta = appData.managers?.[mgr] || { team: standingsByMgr[mgr]?.team || '—', color: '#38bdf8' };
    const leagueRank = standingsByMgr[mgr]?.rank ?? 99;

    const goodPlayers = [];
    const modPlayers = [];
    const poorPlayers = [];
    const pitchStarters = { GKP: [], DEF: [], MID: [], FWD: [] };
    const pitchBench = [];
    let scoreSum = 0;
    let scoreCount = 0;

    lineup.forEach(p => {
      const pos = String(p.position || p.pos || '').toUpperCase();
      const normPos = pos === 'GK' ? 'GKP' : pos;
      const isAtt = (normPos === 'MID' || normPos === 'FWD');
      const isDef = (normPos === 'GKP' || normPos === 'DEF');
      const isBench = p.starting === false;

      const matchesScope = !(matchupsScope === 'xi' && isBench);
      const matchesPos = !(
        (matchupsPosFilter === 'att' && !isAtt) ||
        (matchupsPosFilter === 'def' && !isDef)
      );

      const club = p.club;
      const clubFixtures = club ? fdrData[club] : null;
      if (!clubFixtures) return;

      let pSum = 0;
      let pCount = 0;
      let singleOpp = '';
      let singleVenue = '';
      const previewFixtures = [];

      previewGWs.forEach(gw => {
        const fix = clubFixtures[gw.toString()];
        if (!fix || !fix.opponent_short) return;
        const opp = fix.opponent_short;
        const rec = teamRecords[opp];
        const fallback = standingsMap[opp];

        let rankVal;
        let metricTag;
        let statStr = '';

        if (isAtt) {
          rankVal = (rec && rec.def_rank !== undefined) ? rec.def_rank : fallback;
          metricTag = `Def #${rankVal}`;
          if (rec) {
            const gaPg = typeof rec.ga_per_game === 'number' ? rec.ga_per_game.toFixed(2) : rec.ga_per_game;
            statStr = `${rec.goals_against} GA (${gaPg}/g)`;
          }
        } else if (isDef) {
          rankVal = (rec && rec.att_rank !== undefined) ? rec.att_rank : fallback;
          metricTag = `Att #${rankVal}`;
          if (rec) {
            const gfPg = typeof rec.gf_per_game === 'number' ? rec.gf_per_game.toFixed(2) : rec.gf_per_game;
            statStr = `${rec.goals_for} GF (${gfPg}/g)`;
          }
        } else {
          rankVal = fallback;
          metricTag = `#${rankVal}`;
        }

        if (rankVal !== undefined) {
          const inHorizon = activeGwSet.has(gw);
          if (inHorizon) {
            pSum += rankVal;
            pCount++;
            if (isSingleGw) {
              singleOpp = opp;
              singleVenue = fix.venue || '';
            }
          }
          previewFixtures.push({
            gw,
            date: formatGwShortDate(gw),
            opp,
            venue: fix.venue || '?',
            rank: rankVal,
            fdrClass: getSingleGwFdrClass(rankVal),
            metricTag,
            statStr,
            inHorizon
          });
        }
      });

      if (pCount === 0) return;

      const avgScore = pSum / pCount;
      const { tier, fdrClass } = getPlayerTierClass(avgScore);
      const item = {
        name: p.name || '—',
        pos: normPos || '?',
        club: club || '—',
        clubFull: PL_TEAM_NAMES[club] || club || '—',
        isBench,
        isCaptain: !!p.captain,
        isVice: !!p.vice_captain,
        isAtt,
        isDef,
        matchesPos,
        avgScore,
        fdrClass,
        singleOpp,
        singleVenue,
        previewFixtures
      };

      // Always populate pitch zones so the field shape stays intact
      if (isBench) {
        pitchBench.push(item);
      } else if (pitchStarters[normPos]) {
        pitchStarters[normPos].push(item);
      }

      // Apply scope + position filters to manager Avg & Tier lists
      if (matchesScope && matchesPos) {
        scoreSum += avgScore;
        scoreCount++;
        if (tier === 'good') goodPlayers.push(item);
        else if (tier === 'poor') poorPlayers.push(item);
        else modPlayers.push(item);
      }
    });

    // Good & Moderate sorted easiest first; Poor sorted toughest first
    goodPlayers.sort((a, b) => b.avgScore - a.avgScore || (a.isBench - b.isBench) || a.name.localeCompare(b.name));
    modPlayers.sort((a, b) => b.avgScore - a.avgScore || (a.isBench - b.isBench) || a.name.localeCompare(b.name));
    poorPlayers.sort((a, b) => a.avgScore - b.avgScore || (a.isBench - b.isBench) || a.name.localeCompare(b.name));

    // Sort pitch lines easiest-first so best matchups sit cleanly at the top of each line
    ['GKP', 'DEF', 'MID', 'FWD'].forEach(posKey => {
      pitchStarters[posKey].sort((a, b) => b.avgScore - a.avgScore || a.name.localeCompare(b.name));
    });
    // Bench: GKP sub first, then outfield subs sorted easiest-first
    pitchBench.sort((a, b) => {
      const aGk = a.pos === 'GKP' ? 0 : 1;
      const bGk = b.pos === 'GKP' ? 0 : 1;
      return aGk - bGk || b.avgScore - a.avgScore || a.name.localeCompare(b.name);
    });

    const formation = `${pitchStarters.DEF.length}-${pitchStarters.MID.length}-${pitchStarters.FWD.length}`;
    const avgScore = scoreCount > 0 ? Number((scoreSum / scoreCount).toFixed(2)) : 10.0;

    return {
      manager: mgr,
      team: standingsByMgr[mgr]?.team || mgrMeta.team,
      color: mgrMeta.color,
      leagueRank,
      avgScore,
      formation,
      goodPlayers,
      modPlayers,
      poorPlayers,
      pitchStarters,
      pitchBench,
      allPlayers: [...goodPlayers, ...modPlayers, ...poorPlayers]
    };
  });

  // Assign rank among managers by avgScore (higher = easier = #1)
  const byEase = [...managerRows].sort((a, b) => b.avgScore - a.avgScore);
  byEase.forEach((row, i) => {
    if (i > 0 && row.avgScore === byEase[i - 1].avgScore) {
      row.easeRank = byEase[i - 1].easeRank;
    } else {
      row.easeRank = i + 1;
    }
  });

  // Search filter: match manager, team, or any player name / club / upcoming opponent
  let filteredRows = managerRows;
  if (matchupsSearchQuery) {
    filteredRows = managerRows.filter(row => {
      if (row.manager.toLowerCase().includes(matchupsSearchQuery)) return true;
      if ((row.team || '').toLowerCase().includes(matchupsSearchQuery)) return true;
      const pool = [
        ...row.pitchStarters.GKP,
        ...row.pitchStarters.DEF,
        ...row.pitchStarters.MID,
        ...row.pitchStarters.FWD,
        ...row.pitchBench
      ];
      return pool.some(p =>
        p.name.toLowerCase().includes(matchupsSearchQuery) ||
        p.club.toLowerCase().includes(matchupsSearchQuery) ||
        p.singleOpp.toLowerCase().includes(matchupsSearchQuery)
      );
    });
  }

  // Sort manager rows
  filteredRows.sort((a, b) => {
    if (matchupsSortMode === 'hardest') {
      return a.avgScore - b.avgScore || a.leagueRank - b.leagueRank;
    } else if (matchupsSortMode === 'most_good') {
      return b.goodPlayers.length - a.goodPlayers.length || b.avgScore - a.avgScore;
    } else if (matchupsSortMode === 'most_poor') {
      return b.poorPlayers.length - a.poorPlayers.length || a.avgScore - b.avgScore;
    } else if (matchupsSortMode === 'rank') {
      return a.leagueRank - b.leagueRank;
    }
    return b.avgScore - a.avgScore || a.leagueRank - b.leagueRank;
  });

  if (filteredRows.length === 0) {
    const noMatchHtml = `No managers or players found matching "${escapeHtmlAttr(matchupsSearchQuery)}".`;
    if (isPitchLayout && elSquadPitchList) {
      elSquadPitchList.innerHTML = `<div style="text-align: center; padding: 30px; color: var(--text-secondary);">${noMatchHtml}</div>`;
    } else if (elSquadMatchupsBody) {
      elSquadMatchupsBody.innerHTML = `<tr><td colspan="5" style="text-align: center; padding: 30px; color: var(--text-secondary);">${noMatchHtml}</td></tr>`;
    }
    return;
  }

  function buildPlayerTooltipAttrs(p, managerName) {
    const metricBasis = p.isAtt ? 'vs Opp Defense' : 'vs Opp Attack';
    return `
      data-manager="${escapeHtmlAttr(managerName)}"
      data-player="${escapeHtmlAttr(p.name)}"
      data-pos="${escapeHtmlAttr(p.pos)}"
      data-club="${escapeHtmlAttr(p.clubFull)}"
      data-bench="${p.isBench ? '1' : '0'}"
      data-role="${p.isCaptain ? 'Captain' : (p.isVice ? 'Vice-Captain' : '')}"
      data-horizon="${escapeHtmlAttr(gwRangeLabel)}"
      data-basis="${escapeHtmlAttr(metricBasis)}"
      data-score="${isSingleGw ? Math.round(p.avgScore) : p.avgScore.toFixed(2)}"
      data-fixtures="${escapeHtmlAttr(JSON.stringify(p.previewFixtures))}"
    `;
  }

  function isPlayerSearchHit(p) {
    if (!matchupsSearchQuery) return false;
    return (
      p.name.toLowerCase().includes(matchupsSearchQuery) ||
      p.club.toLowerCase().includes(matchupsSearchQuery) ||
      p.singleOpp.toLowerCase().includes(matchupsSearchQuery)
    );
  }

  function getAvgColorClass(avg) {
    if (avg >= 13.0) return 'fdr-2';
    if (avg >= 10.5) return 'fdr-1';
    if (avg >= 8.5)  return 'fdr-3';
    if (avg >= 6.5)  return 'fdr-4';
    return 'fdr-5';
  }

  // ---- RENDER MODE A: HORIZONTAL PITCH VIEW ----
  if (isPitchLayout && elSquadPitchList) {
    const showBench = matchupsScope !== 'xi';

    function renderPitchCardHtml(p, managerName, showPosOnCard) {
      const capTag = p.isCaptain ? '<span class="sm-cap">(C)</span>' : (p.isVice ? '<span class="sm-cap">(VC)</span>' : '');
      const oppLabel = isSingleGw
        ? `${p.singleOpp} (${p.singleVenue || '?'}) #${Math.round(p.avgScore)}`
        : `${matchupsHorizon}W #${p.avgScore.toFixed(1)}`;
      const hitClass = isPlayerSearchHit(p) ? ' is-match-highlight' : '';
      const dimStyle = !p.matchesPos ? ' style="opacity: 0.25;"' : '';
      const leftTag = showPosOnCard ? `${p.pos} · ${p.club}` : p.club;

      return `
        <div class="sm-pitch-card sm-fixture-trigger ${p.fdrClass}${hitClass}"${dimStyle} ${buildPlayerTooltipAttrs(p, managerName)}>
          <div class="sm-pitch-card-top">
            <span class="sm-pitch-player-name">${escapeHtmlAttr(p.name)}</span>
            ${capTag}
          </div>
          <div class="sm-pitch-card-bottom">
            <span class="sm-pitch-club">${escapeHtmlAttr(leftTag)}</span>
            <span>${escapeHtmlAttr(oppLabel)}</span>
          </div>
        </div>
      `;
    }

    filteredRows.forEach(row => {
      const card = document.createElement('div');
      card.className = `sm-pitch-row${showBench ? '' : ' no-bench'}${selectedManager === row.manager ? ' selected-row' : ''}`;
      const avgColorClass = getAvgColorClass(row.avgScore);

      const gkpDim = matchupsPosFilter === 'att' ? ' is-dimmed' : '';
      const defDim = matchupsPosFilter === 'att' ? ' is-dimmed' : '';
      const midDim = matchupsPosFilter === 'def' ? ' is-dimmed' : '';
      const fwdDim = matchupsPosFilter === 'def' ? ' is-dimmed' : '';

      const benchHtml = showBench
        ? `
          <div class="sm-pitch-bench">
            <div class="sm-bench-header">Bench (${row.pitchBench.length})</div>
            ${row.pitchBench.map(p => renderPitchCardHtml(p, row.manager, true)).join('')}
          </div>
        `
        : '';

      card.innerHTML = `
        <div class="sm-pitch-sidebar">
          <div class="sm-pitch-mgr-head">
            <div class="sm-mgr-top">
              <span class="mgr-color-dot" style="background-color: ${row.color};"></span>
              <span class="sm-mgr-name">${escapeHtmlAttr(row.manager)}</span>
            </div>
            <span class="sm-pitch-mgr-team">${escapeHtmlAttr(row.team || '—')}</span>
          </div>
          <div class="sm-pitch-metrics">
            <span class="fdr-avg-pill ${avgColorClass}">${row.avgScore.toFixed(2)}</span>
            <span class="sm-rank-tag">#${row.easeRank}</span>
            <span class="sm-pitch-formation">${row.formation}</span>
          </div>
          <div class="sm-pitch-counts">
            <span class="sm-count-good">${row.goodPlayers.length} Good</span>
            <span>·</span>
            <span class="sm-count-poor">${row.poorPlayers.length} Poor</span>
          </div>
        </div>
        <div class="sm-pitch-field">
          <div class="sm-pitch-center-circle"></div>
          <div class="sm-pitch-box-left"></div>
          <div class="sm-pitch-box-right"></div>
          <div class="sm-pitch-zone${gkpDim}">
            <span class="sm-zone-label">GKP</span>
            ${row.pitchStarters.GKP.map(p => renderPitchCardHtml(p, row.manager, false)).join('')}
          </div>
          <div class="sm-pitch-zone${defDim}">
            <span class="sm-zone-label">DEF</span>
            ${row.pitchStarters.DEF.map(p => renderPitchCardHtml(p, row.manager, false)).join('')}
          </div>
          <div class="sm-pitch-zone${midDim}">
            <span class="sm-zone-label">MID</span>
            ${row.pitchStarters.MID.map(p => renderPitchCardHtml(p, row.manager, false)).join('')}
          </div>
          <div class="sm-pitch-zone${fwdDim}">
            <span class="sm-zone-label">FWD</span>
            ${row.pitchStarters.FWD.map(p => renderPitchCardHtml(p, row.manager, false)).join('')}
          </div>
        </div>
        ${benchHtml}
      `;

      card.addEventListener('click', () => {
        selectManager(row.manager);
      });

      elSquadPitchList.appendChild(card);
    });
  }

  // ---- RENDER MODE B: GOOD / MODERATE / POOR TIER GRID ----
  if (!isPitchLayout && elSquadMatchupsBody) {
    function renderPillsHtml(players, managerName) {
      if (!players || players.length === 0) {
        return '<span class="sm-empty-tier">None</span>';
      }
      return `<div class="sm-pills-wrap">${players.map(p => {
        const capTag = p.isCaptain ? '<span class="sm-cap">(C)</span>' : (p.isVice ? '<span class="sm-cap">(VC)</span>' : '');
        const oppLabel = isSingleGw
          ? `${p.singleOpp} #${Math.round(p.avgScore)}`
          : `#${p.avgScore.toFixed(1)}`;
        const hitClass = isPlayerSearchHit(p) ? ' is-match-highlight' : '';
        return `
          <span class="sm-player-pill sm-fixture-trigger ${p.fdrClass}${p.isBench ? ' is-bench' : ''}${hitClass}"
                ${buildPlayerTooltipAttrs(p, managerName)}>
            <span class="sm-pos">${escapeHtmlAttr(p.pos)}</span>
            <span class="sm-pname">${escapeHtmlAttr(p.name)}</span>
            ${capTag}
            <span class="sm-opp">${escapeHtmlAttr(oppLabel)}</span>
          </span>
        `;
      }).join('')}</div>`;
    }

    filteredRows.forEach(row => {
      const tr = document.createElement('tr');
      tr.className = `sm-row${selectedManager === row.manager ? ' selected-row' : ''}`;
      const avgColorClass = getAvgColorClass(row.avgScore);

      tr.innerHTML = `
        <td class="sticky-col">
          <div class="sm-mgr-cell">
            <div class="sm-mgr-top">
              <span class="mgr-color-dot" style="background-color: ${row.color};"></span>
              <span class="sm-mgr-name">${escapeHtmlAttr(row.manager)}</span>
            </div>
            <div class="sm-mgr-sub">
              <span class="sm-count-good">${row.goodPlayers.length} Good</span>
              <span>·</span>
              <span class="sm-count-poor">${row.poorPlayers.length} Poor</span>
            </div>
          </div>
        </td>
        <td class="sticky-col-2">
          <div class="sm-avg-wrap">
            <span class="fdr-avg-pill ${avgColorClass}">${row.avgScore.toFixed(2)}</span>
            <span class="sm-rank-tag">#${row.easeRank}</span>
          </div>
        </td>
        <td>${renderPillsHtml(row.goodPlayers, row.manager)}</td>
        <td>${renderPillsHtml(row.modPlayers, row.manager)}</td>
        <td>${renderPillsHtml(row.poorPlayers, row.manager)}</td>
      `;

      tr.addEventListener('click', () => {
        selectManager(row.manager);
      });

      elSquadMatchupsBody.appendChild(tr);
    });
  }

  attachSquadMatchupTooltipListeners();
}

/**
 * Attach floating 5-GW fixture tooltip listeners to player cards & pills in Panel 4
 */
function attachSquadMatchupTooltipListeners() {
  if (!elTooltip) return;
  const containers = [elSquadPitchList, elSquadMatchupsBody].filter(Boolean);
  containers.forEach(container => {
    const triggers = container.querySelectorAll('.sm-fixture-trigger');
    triggers.forEach(el => {
      el.addEventListener('mouseenter', (e) => {
        const player = el.dataset.player || '';
        const pos = el.dataset.pos || '';
        const club = el.dataset.club || '';
        const manager = el.dataset.manager || '';
        const isBench = el.dataset.bench === '1';
        const role = el.dataset.role || '';
        const horizon = el.dataset.horizon || '';
        const basis = el.dataset.basis || '';
        const score = el.dataset.score || '—';

        let fixtures = [];
        try {
          fixtures = JSON.parse(el.dataset.fixtures || '[]');
        } catch (_) {
          fixtures = [];
        }

        const statusBits = [isBench ? 'Bench' : 'Starter'];
        if (role) statusBits.push(role);

        const fixturesHtml = fixtures.length > 0
          ? `<div class="tooltip-fixtures-list">${fixtures.map(f => `
              <div class="tooltip-fixture-row${f.inHorizon ? ' is-active-gw' : ''}">
                <span class="tooltip-fix-gw">GW ${escapeHtmlAttr(f.gw)}</span>
                ${f.date ? `<span class="tooltip-fix-date">${escapeHtmlAttr(f.date)}</span>` : ''}
                <span class="tooltip-fix-opp">${escapeHtmlAttr(f.opp)} (${escapeHtmlAttr(f.venue)})</span>
                <span class="tooltip-fix-badge ${escapeHtmlAttr(f.fdrClass)}">${escapeHtmlAttr(f.metricTag)}</span>
                ${f.statStr ? `<span class="tooltip-fix-stat">${escapeHtmlAttr(f.statStr)}</span>` : ''}
              </div>
            `).join('')}</div>`
          : '';

        elTooltip.innerHTML = `
          <strong>${escapeHtmlAttr(player)} (${escapeHtmlAttr(pos)} · ${escapeHtmlAttr(club)})</strong><br>
          <span style="font-size: 0.70rem; color: var(--accent-blue);">${escapeHtmlAttr(manager)} · ${escapeHtmlAttr(statusBits.join(' · '))}</span><br>
          <span style="font-size: 0.72rem; color: var(--accent-gold); font-weight: 700;">${escapeHtmlAttr(horizon)} ${escapeHtmlAttr(basis)}: #${escapeHtmlAttr(score)}</span>
          ${fixturesHtml}
        `;
        elTooltip.classList.remove('hidden');
        positionFdrTooltip(e);
      });

      el.addEventListener('mouseleave', () => {
        elTooltip.classList.add('hidden');
      });
    });
  });
}


