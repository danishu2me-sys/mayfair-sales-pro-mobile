(function () {
  const DEFAULT_FB = {
    enabled: true,
    dbUrl: 'https://mayfair-sales-pro-default-rtdb.asia-southeast1.firebasedatabase.app',
    roomKey: 'rehman_br2_karachi',
    deviceName: 'Mobile PWA',
    authSecret: ''
  };

  const DB_NAME = 'MayfairMobileStore';
  const STORE_NAME = 'kv';

  function openIdb() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) return reject(new Error('No IndexedDB'));
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbGet(key) {
    try {
      const db = await openIdb();
      return await new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
    } catch (_) {
      return null;
    }
  }

  async function idbSet(key, val) {
    try {
      const db = await openIdb();
      await new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(val, key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      });
    } catch (_) {}
  }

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
      const bookingData = (await idbGet('bookingData')) || {
        fileName: 'Syncing from Cloud...',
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
      };
      const settings = lsGet('mf_mobile_settings', { theme: 'dark', fontSize: 13 });
      const tsoMapping = (await idbGet('tsoMapping')) || lsGet('mf_mobile_tsoMapping', {});
      const defaultPortals = {
        snd: { url: 'https://mayfair.sndpro.app:1132/Mayfair/Default.aspx', distributorId: '', userId: '', password: '' },
        dss: { url: 'https://mayfair.sndpro.app:1163/DSS/Presentation/Login.aspx', userId: '', password: '' },
        lastReportSync: {},
        watchFolder: ''
      };
      const rawPortals = (await idbGet('portals')) || lsGet('mf_mobile_portals', null) || {};
      const portals = {
        ...defaultPortals,
        ...rawPortals,
        snd: { ...defaultPortals.snd, ...(rawPortals.snd || {}) },
        dss: { ...defaultPortals.dss, ...(rawPortals.dss || {}) },
        lastReportSync: { ...(rawPortals.lastReportSync || {}) }
      };
      if (!portals.snd.url) portals.snd.url = defaultPortals.snd.url;
      if (!portals.dss.url) portals.dss.url = defaultPortals.dss.url;
      const autoSchedule = lsGet('mf_mobile_autoSchedule', { enabled: false, times: ['03:23', '08:17'] });
      return { bookingData, settings, tsoMapping, portals, autoSchedule };
    },

    async applyCloudBookingData({ bookingData, tsoMapping, settings }) {
      if (bookingData) await idbSet('bookingData', bookingData);
      if (tsoMapping) await idbSet('tsoMapping', tsoMapping);
      if (settings) lsSet('mf_mobile_settings', settings);
      return { ok: true };
    },

    async getFirebaseConfig() {
      const saved = lsGet('mf_mobile_firebase', null);
      return saved ? { ...DEFAULT_FB, ...saved, enabled: true } : { ...DEFAULT_FB };
    },

    async saveFirebaseConfig(cfg) {
      const prev = lsGet('mf_mobile_firebase', DEFAULT_FB);
      const next = { ...DEFAULT_FB, ...prev, ...(cfg || {}), enabled: true };
      lsSet('mf_mobile_firebase', next);
      return { ok: true, config: next };
    },

    async saveSettings(settings) {
      lsSet('mf_mobile_settings', settings || {});
      return { ok: true };
    },

    async saveTsoMapping(mapping) {
      await idbSet('tsoMapping', mapping || {});
      return { ok: true, tsoMapping: mapping || {} };
    },

    async resetTsoMapping() {
      await idbSet('tsoMapping', {});
      return { ok: true, tsoMapping: {} };
    },

    async savePortalsConfig(portals) {
      const next = {
        snd: { url: 'https://mayfair.sndpro.app:1132/Mayfair/Default.aspx', distributorId: '', userId: '', password: '', ...((portals && portals.snd) || {}) },
        dss: { url: 'https://mayfair.sndpro.app:1163/DSS/Presentation/Login.aspx', userId: '', password: '', ...((portals && portals.dss) || {}) },
        lastReportSync: { ...((portals && portals.lastReportSync) || {}) },
        watchFolder: (portals && portals.watchFolder) || ''
      };
      lsSet('mf_mobile_portals', next);
      await idbSet('portals', next);
      return { ok: true, portals: next };
    },

    async getAutoScheduleConfig() {
      return lsGet('mf_mobile_autoSchedule', { enabled: false, times: ['03:23', '08:17'] });
    },

    async saveAutoScheduleConfig(cfg) {
      lsSet('mf_mobile_autoSchedule', cfg || {});
      return { ok: true, config: cfg };
    },

    async copySelectionImage(dataUrl) {
      try {
        if (navigator.clipboard && window.ClipboardItem && dataUrl) {
          const res = await fetch(dataUrl);
          const blob = await res.blob();
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
          return { ok: true };
        }
      } catch (_) {}
      if (typeof window.__showSmartImageModal === 'function' && dataUrl) {
        window.__showSmartImageModal([{ label: 'Selection Image', dataUrl }], 'Selection Image');
        return { ok: true, modalShown: true };
      }
      return { ok: false, error: 'Image copy is browser me blocked hai — Download ya Share use karein.' };
    },
    async exportPsMobileHtml() { return { ok: false, error: 'Desktop only' }; },
    async exportPsSchemesExcel() { return { ok: false, error: 'Desktop only' }; },
    async importPsSchemesExcel() { return { canceled: true }; },
    async importExcelManual() { return { canceled: true }; },
    async importStockExcel() { return { canceled: true }; },
    async openPortalWindow({ portalKey } = {}) {
      const url = (portalKey === 'dss' || portalKey === 'dss_lm')
        ? 'https://mayfair.sndpro.app:1163/DSS/Presentation/Login.aspx'
        : 'https://mayfair.sndpro.app:1132/Mayfair/Default.aspx';
      window.open(url, '_blank', 'noopener');
      return { ok: true };
    },
    async selectWatchFolder() { return { canceled: true }; },
    async clearWatchFolder() { return { ok: true }; },
    async scanWatchFolder() { return { ok: true }; },
    async loadCashMemoStore() {
      return { ok: true, store: lsGet('mf_mobile_cashMemoStore', { recordsByKey: {}, meta: {} }), backupFolder: '' };
    },
    async selectDumpBackupFolder() { return { ok: false, error: 'Desktop only' }; },
    async fetchCashMemoFilters() { return { ok: false, error: 'Desktop only' }; },
    async dumpCashMemoData() { return { ok: false, error: 'Desktop only' }; },
    async exportCashMemoExcel() { return { ok: false, error: 'Desktop only' }; },
    async exportDsrTrackingExcel() { return { ok: false, error: 'Desktop only' }; },
    async exportDsrPerformanceExcel() { return { ok: false, error: 'Desktop only' }; },
    onPortalReportFetched() {},
    onScheduledAutoSync() {}
  };
})();
