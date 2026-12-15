(function () {
  const DEFAULT_FB = {
    enabled: true,
    dbUrl: 'https://mayfair-sales-pro-default-rtdb.asia-southeast1.firebasedatabase.app',
    roomKey: 'rehman_br2_karachi',
    deviceName: 'Mobile PWA',
    authSecret: ''
  };

  function lsGet(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }
  function lsSet(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (_) {}
  }

  window.api = {
    isMobileWeb: true,

    async getInitialState() {
      const bookingData = lsGet('mf_mobile_bookingData', {
        fileName: 'Connecting to Firebase...',
        importedAt: '',
        workingDays: 26,
        dayPassed: 1,
        targetRows: [],
        bookingRows: [],
        prodRows: [],
        outletRows: [],
        salesDumpRows: [],
        lmSalesDumpRows: [],
        orderExeRows: [],
        stockDataRows: [],
        stockDispatchRows: []
      });
      const settings = lsGet('mf_mobile_settings', { theme: 'light', fontSize: 13 });
      const tsoMapping = lsGet('mf_mobile_tsoMapping', {});
      const portals = lsGet('mf_mobile_portals', { lastReportSync: {}, watchFolder: '' });
      const autoSchedule = lsGet('mf_mobile_autoSchedule', { enabled: false, times: ['07:17', '03:23'] });
      return { bookingData, settings, tsoMapping, portals, autoSchedule };
    },

    async getFirebaseConfig() {
      const saved = lsGet('mf_mobile_firebase', null);
      return saved ? { ...DEFAULT_FB, ...saved, enabled: true } : { ...DEFAULT_FB };
    },

    async saveFirebaseConfig(cfg) {
      const next = { ...DEFAULT_FB, ...(cfg || {}), enabled: true };
      lsSet('mf_mobile_firebase', next);
      return { ok: true, config: next };
    },

    async saveSettings(settings) {
      lsSet('mf_mobile_settings', settings || {});
      return { ok: true };
    },

    async saveTsoMapping(mapping) {
      lsSet('mf_mobile_tsoMapping', mapping || {});
      return { ok: true, tsoMapping: mapping || {} };
    },

    async resetTsoMapping() {
      localStorage.removeItem('mf_mobile_tsoMapping');
      return { ok: true, tsoMapping: {} };
    },

    async savePortalsConfig(portals) {
      lsSet('mf_mobile_portals', portals || {});
      return { ok: true };
    },

    async getAutoScheduleConfig() {
      return lsGet('mf_mobile_autoSchedule', { enabled: false, times: ['03:23', '08:17'] });
    },

    async saveAutoScheduleConfig(cfg) {
      lsSet('mf_mobile_autoSchedule', cfg || {});
      return { ok: true, config: cfg };
    },

    async copySelectionImage() {
      return { ok: false, error: 'Mobile par table copy ke liye "Copy Table" button use karein.' };
    },

    async exportPsMobileHtml() {
      return { ok: false, error: 'Desktop only feature' };
    },
    async exportPsSchemesExcel() {
      return { ok: false, error: 'Desktop only feature' };
    },
    async importPsSchemesExcel() {
      return { canceled: true };
    },
    async importExcelManual() {
      return { canceled: true };
    },
    async importStockExcel() {
      return { canceled: true };
    },
    async openPortalWindow() {
      return { ok: false, error: 'Mobile par GitHub Cloud Auto-Sync active hai.' };
    },
    async selectWatchFolder() { return { canceled: true }; },
    async clearWatchFolder() { return { ok: true }; },
    async scanWatchFolder() { return { ok: true }; },
    onPortalReportFetched() {},
    onScheduledAutoSync() {}
  };
})();
