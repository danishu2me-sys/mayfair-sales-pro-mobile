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
  window.__mfIdbGet = idbGet;
  window.__mfIdbSet = idbSet;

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
    async importExcelManual({ forceTarget } = {}) {
      const ensureXlsx = () => new Promise((resolve, reject) => {
        if (window.XLSX) return resolve(window.XLSX);
        const s = document.createElement('script');
        s.src = 'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js';
        s.onload = () => window.XLSX ? resolve(window.XLSX) : reject(new Error('SheetJS load nahi hua.'));
        s.onerror = () => reject(new Error('Excel library load nahi ho saki — internet check karein.'));
        document.head.appendChild(s);
      });
      return new Promise((resolve) => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.xlsx,.xls,.xlsm,.csv';
        input.style.display = 'none';
        let settled = false;
        const finish = (val) => {
          if (settled) return;
          settled = true;
          try { input.remove(); } catch (_) {}
          resolve(val);
        };
        input.addEventListener('change', async () => {
          const file = input.files && input.files[0];
          if (!file) return finish({ canceled: true });
          try {
            await ensureXlsx();
            if (!window.MayfairExcelParser || typeof window.MayfairExcelParser.detectAndParseReportBuffer !== 'function') {
              return finish({ ok: false, error: 'excel-parser-web.js missing hai — repo files update karein.' });
            }
            const buf = await file.arrayBuffer();
            const parsed = window.MayfairExcelParser.detectAndParseReportBuffer(buf, file.name);
            const appState = (typeof state !== 'undefined' && state) ? state : (window.state || {});
            const cur = appState.bookingData ? JSON.parse(JSON.stringify(appState.bookingData)) : {};
            const base = {
              fileName: file.name,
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
            const labelMap = {
              target: 'Target VS Achievement (DSS)',
              booking: 'MF DSR Wise SKU wise (S&D Pro)',
              productivity: 'DSR Wise Brand Wise Productivity (DSS)',
              outlet: 'MF Outlet List Detail (Manual)',
              salesDump: 'Sales Dump (DSS)',
              lmSalesDump: 'LM Sales Dump (DSS)',
              orderExe: 'Order Booking Vs Exe (S&D Pro)',
              stockData: 'MF SKU And Div Wise Stock Current Balance',
              stockDispatch: 'TODAY_DISPATCH (Date File)'
            };
            if (parsed.mode === 'workbook') {
              const d = parsed.data || {};
              if (Array.isArray(d.targetRows) && d.targetRows.length) base.targetRows = d.targetRows;
              if (Array.isArray(d.bookingRows) && d.bookingRows.length) base.bookingRows = d.bookingRows;
              if (Array.isArray(d.prodRows) && d.prodRows.length) base.prodRows = d.prodRows;
              const totalRows = (d.targetRows?.length || 0) + (d.bookingRows?.length || 0) + (d.prodRows?.length || 0);
              return finish({
                ok: true,
                reportKey: forceTarget || 'workbook',
                reportName: 'Workbook (Target + Booking + Prod)',
                rowCount: totalRows,
                originalName: file.name,
                bookingData: base,
                portals: appState.portals || null
              });
            }
            const effectiveKey = (forceTarget && fieldMap[forceTarget] && (parsed.reportKey === forceTarget || forceTarget === 'lmSalesDump' || (forceTarget === 'salesDump' && parsed.reportKey === 'lmSalesDump')))
              ? forceTarget
              : parsed.reportKey;
            const targetField = fieldMap[effectiveKey];
            if (!targetField) {
              return finish({ ok: false, error: `Unknown report type: ${effectiveKey}` });
            }
            base[targetField] = Array.isArray(parsed.rows) ? parsed.rows : [];
            const portals = appState.portals ? JSON.parse(JSON.stringify(appState.portals)) : { snd: {}, dss: {}, lastReportSync: {} };
            if (!portals.lastReportSync) portals.lastReportSync = {};
            portals.lastReportSync[effectiveKey] = { at: new Date().toISOString(), rows: base[targetField].length, fileName: file.name };
            return finish({
              ok: true,
              reportKey: effectiveKey,
              reportName: labelMap[effectiveKey] || parsed.reportName || effectiveKey,
              rowCount: base[targetField].length,
              originalName: file.name,
              bookingData: base,
              portals
            });
          } catch (err) {
            return finish({ ok: false, error: err && err.message ? err.message : String(err) });
          }
        });
        input.addEventListener('cancel', () => finish({ canceled: true }));
        document.body.appendChild(input);
        input.click();
      });
    },
    async importStockExcel() { return window.api.importExcelManual({}); },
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
// === BROWSER STYLED XLSX EXPORTER (PURE JS, EXACT MATCH TO DESKTOP MAIN.JS) ===
(function () {
  const utf8Enc = new TextEncoder();
  const crcTable = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    crcTable[i] = c >>> 0;
  }
  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = crcTable[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }
  async function deflateRawIfSupported(bytes) {
    if (typeof CompressionStream === 'function') {
      try {
        const cs = new CompressionStream('deflate-raw');
        const writer = cs.writable.getWriter();
        writer.write(bytes);
        writer.close();
        const chunks = [];
        const reader = cs.readable.getReader();
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          if (value) chunks.push(value);
        }
        const total = chunks.reduce((s, b) => s + b.length, 0);
        const out = new Uint8Array(total);
        let pos = 0;
        for (const c of chunks) { out.set(c, pos); pos += c.length; }
        return { method: 8, data: out };
      } catch {}
    }
    return { method: 0, data: bytes };
  }
  async function buildXlsxZipBrowser(entries) {
    const locals = [];
    const centrals = [];
    let offset = 0;
    for (const e of entries) {
      const nameBytes = utf8Enc.encode(e.name);
      const rawBytes = typeof e.data === 'string' ? utf8Enc.encode(e.data) : e.data;
      const crc = crc32(rawBytes);
      const { method, data: compBytes } = await deflateRawIfSupported(rawBytes);

      const lh = new Uint8Array(30);
      const ldv = new DataView(lh.buffer);
      ldv.setUint32(0, 0x04034b50, true);
      ldv.setUint16(4, 20, true);
      ldv.setUint16(6, 0x0800, true);
      ldv.setUint16(8, method, true);
      ldv.setUint32(14, crc, true);
      ldv.setUint32(18, compBytes.length, true);
      ldv.setUint32(22, rawBytes.length, true);
      ldv.setUint16(26, nameBytes.length, true);
      locals.push(lh, nameBytes, compBytes);

      const ch = new Uint8Array(46);
      const cdv = new DataView(ch.buffer);
      cdv.setUint32(0, 0x02014b50, true);
      cdv.setUint16(4, 20, true);
      cdv.setUint16(6, 20, true);
      cdv.setUint16(8, 0x0800, true);
      cdv.setUint16(10, method, true);
      cdv.setUint32(16, crc, true);
      cdv.setUint32(20, compBytes.length, true);
      cdv.setUint32(24, rawBytes.length, true);
      cdv.setUint16(28, nameBytes.length, true);
      cdv.setUint32(42, offset, true);
      centrals.push(ch, nameBytes);

      offset += lh.length + nameBytes.length + compBytes.length;
    }
    const cdSize = centrals.reduce((s, b) => s + b.length, 0);
    const eocd = new Uint8Array(22);
    const edv = new DataView(eocd.buffer);
    edv.setUint32(0, 0x06054b50, true);
    edv.setUint16(8, entries.length, true);
    edv.setUint16(10, entries.length, true);
    edv.setUint32(12, cdSize, true);
    edv.setUint32(16, offset, true);

    const all = [...locals, ...centrals, eocd];
    const total = all.reduce((s, b) => s + b.length, 0);
    const out = new Uint8Array(total);
    let pos = 0;
    for (const part of all) { out.set(part, pos); pos += part.length; }
    return out;
  }
  function colIndexToLetters(idx) {
    let s = '', n = idx + 1;
    while (n > 0) { const r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n - 1) / 26); }
    return s;
  }
  function xmlEsc(v) {
    return String(v ?? '')
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
  }
  async function buildStyledXlsxUint8(payload) {
    const rows = Array.isArray(payload?.rows) ? payload.rows : [];
    const colWidths = Array.isArray(payload?.colWidths) ? payload.colWidths : [];
    const headerRows = Math.max(1, Number(payload?.headerRowCount) || 1);
    const footerRows = Math.max(0, Number(payload?.footerRowCount) || 0);
    const sheetName = String(payload?.sheetName || 'Exported_Table')
      .replace(/[\\/?*[\]:]/g, '_')
      .slice(0, 31) || 'Exported_Table';

    const fonts = [{ bold: false, fg: 'FF0F172A' }];
    const fontMap = new Map([['0|FF0F172A', 0]]);
    const getFontId = (bold, fgHex) => {
      const fg = fgHex || 'FF0F172A';
      const key = `${bold ? 1 : 0}|${fg}`;
      if (fontMap.has(key)) return fontMap.get(key);
      const id = fonts.length;
      fonts.push({ bold: Boolean(bold), fg });
      fontMap.set(key, id);
      return id;
    };

    const fills = ['NONE', 'GRAY125'];
    const fillMap = new Map([['NONE', 0], ['GRAY125', 1]]);
    const getFillId = (bgHex) => {
      if (!bgHex) return 0;
      if (fillMap.has(bgHex)) return fillMap.get(bgHex);
      const id = fills.length;
      fills.push(bgHex);
      fillMap.set(bgHex, id);
      return id;
    };

    const xfs = [{ fontId: 0, fillId: 0, numFmtId: 0, align: 'left', wrap: false }];
    const xfMap = new Map([['0|0|0|left|0', 0]]);
    const getXfId = (fontId, fillId, numFmtId, align, wrap) => {
      const a = align || 'left';
      const w = wrap ? 1 : 0;
      const key = `${fontId}|${fillId}|${numFmtId}|${a}|${w}`;
      if (xfMap.has(key)) return xfMap.get(key);
      const id = xfs.length;
      xfs.push({ fontId, fillId, numFmtId, align: a, wrap: Boolean(wrap) });
      xfMap.set(key, id);
      return id;
    };

    let maxCols = 0;
    rows.forEach((r) => { if (Array.isArray(r) && r.length > maxCols) maxCols = r.length; });
    if (maxCols === 0) maxCols = 1;

    const sheetRowsXml = rows.map((row, rIdx) => {
      const rNum = rIdx + 1;
      const isHeader = rIdx < headerRows;
      const isFooter = footerRows > 0 && rIdx >= rows.length - footerRows;
      const ht = isHeader ? 26 : (isFooter ? 24 : 21);
      const cellsXml = Array.from({ length: maxCols }, (_, cIdx) => {
        const cell = (row || [])[cIdx] || {};
        const ref = `${colIndexToLetters(cIdx)}${rNum}`;
        const bg = cell?.bgHex || (isHeader ? 'FF1E3A8A' : (isFooter ? 'FF0F172A' : ''));
        const fg = cell?.fgHex || ((isHeader || isFooter) ? 'FFFFFFFF' : 'FF0F172A');
        const bold = cell?.bold ?? (isHeader || isFooter);
        const align = cell?.align || (isHeader ? 'center' : (cell?.isNumber ? 'right' : 'left'));
        let numFmtId = 0;
        if (cell?.isNumber) {
          if (cell.fmt === 'pct') numFmtId = 166;
          else if (cell.fmt === 'dec') numFmtId = 165;
          else numFmtId = 164;
        }
        const xfId = getXfId(getFontId(bold, fg), getFillId(bg), numFmtId, align, isHeader);
        if (cell?.isNumber && Number.isFinite(cell.numVal)) {
          return `<c r="${ref}" s="${xfId}"><v>${cell.numVal}</v></c>`;
        }
        return `<c r="${ref}" t="inlineStr" s="${xfId}"><is><t xml:space="preserve">${xmlEsc(cell?.text ?? '')}</t></is></c>`;
      }).join('');
      return `<row r="${rNum}" ht="${ht}" customHeight="1">${cellsXml}</row>`;
    }).join('');

    const colsXml = Array.from({ length: maxCols }, (_, i) => {
      const w = Math.min(48, Math.max(8, Number(colWidths[i]) || 12));
      return `<col min="${i + 1}" max="${i + 1}" width="${w.toFixed(2)}" customWidth="1"/>`;
    }).join('');

    const lastDataRow = Math.max(headerRows, rows.length - footerRows);
    const filterRef = `A${headerRows}:${colIndexToLetters(maxCols - 1)}${lastDataRow}`;

    const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="3">
    <numFmt numFmtId="164" formatCode="#,##0"/>
    <numFmt numFmtId="165" formatCode="#,##0.00"/>
    <numFmt numFmtId="166" formatCode="0.0%"/>
  </numFmts>
  <fonts count="${fonts.length}">
    ${fonts.map((f) => `<font>${f.bold ? '<b/>' : ''}<sz val="10"/><color rgb="${f.fg}"/><name val="Calibri"/></font>`).join('')}
  </fonts>
  <fills count="${fills.length}">
    ${fills.map((fl) => {
      if (fl === 'NONE') return '<fill><patternFill patternType="none"/></fill>';
      if (fl === 'GRAY125') return '<fill><patternFill patternType="gray125"/></fill>';
      return `<fill><patternFill patternType="solid"><fgColor rgb="${fl}"/><bgColor indexed="64"/></patternFill></fill>`;
    }).join('')}
  </fills>
  <borders count="1">
    <border><left style="thin"><color rgb="FFCBD5E1"/></left><right style="thin"><color rgb="FFCBD5E1"/></right><top style="thin"><color rgb="FFCBD5E1"/></top><bottom style="thin"><color rgb="FFCBD5E1"/></bottom><diagonal/></border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="${xfs.length}">
    ${xfs.map((x) => `<xf numFmtId="${x.numFmtId}" fontId="${x.fontId}" fillId="${x.fillId}" borderId="0" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"${x.numFmtId ? ' applyNumberFormat="1"' : ''}><alignment horizontal="${x.align}" vertical="center"${x.wrap ? ' wrapText="1"' : ''}/></xf>`).join('')}
  </cellXfs>
</styleSheet>`;

    const merges = Array.isArray(payload?.merges) ? payload.merges : [];
    const seenMerges = new Set();
    const validMerges = merges.filter((m) => {
      if (!m || m.r2 < m.r1 || m.c2 < m.c1 || (m.r1 === m.r2 && m.c1 === m.c2)) return false;
      const k = `${m.r1}:${m.c1}:${m.r2}:${m.c2}`;
      if (seenMerges.has(k)) return false;
      seenMerges.add(k);
      return true;
    });
    const mergeCellsXml = validMerges.length
      ? `<mergeCells count="${validMerges.length}">${validMerges.map((m) => `<mergeCell ref="${colIndexToLetters(m.c1)}${m.r1 + 1}:${colIndexToLetters(m.c2)}${m.r2 + 1}"/>`).join('')}</mergeCells>`
      : '';

    const sheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetViews><sheetView showGridLines="1" workbookViewId="0"><pane ySplit="${headerRows}" topLeftCell="A${headerRows + 1}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A${headerRows + 1}" sqref="A${headerRows + 1}"/></sheetView></sheetViews>
  <sheetFormatPr defaultRowHeight="20"/>
  <cols>${colsXml}</cols>
  <sheetData>${sheetRowsXml}</sheetData>
  <autoFilter ref="${filterRef}"/>
  ${mergeCellsXml}
</worksheet>`;

    const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets><sheet name="${xmlEsc(sheetName)}" sheetId="1" r:id="rId1"/></sheets>
</workbook>`;

    const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`;

    const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

    const wbRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

    return buildXlsxZipBrowser([
      { name: '[Content_Types].xml', data: contentTypesXml },
      { name: '_rels/.rels', data: rootRelsXml },
      { name: 'xl/_rels/workbook.xml.rels', data: wbRelsXml },
      { name: 'xl/workbook.xml', data: workbookXml },
      { name: 'xl/styles.xml', data: stylesXml },
      { name: 'xl/worksheets/sheet1.xml', data: sheetXml }
    ]);
  }

  window.api = window.api || {};
  window.api.exportStyledTableExcel = async (payload) => {
    try {
      const bytes = await buildStyledXlsxUint8(payload);
      const blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const safeName = String(payload?.fileName || 'Mayfair_Table_Export').replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 50) || 'Mayfair_Table_Export';
      const today = new Date().toISOString().slice(0, 10);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${safeName}_${today}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      return { ok: true, filePath: a.download };
    } catch (err) {
      return { ok: false, error: err?.message || String(err) };
    }
  };

  // === APK PORTAL DOWNLOAD -> FIREBASE AUTO-PULL RECEIVER ===
  const APK_DL_LAST_KEY = 'mf_last_apk_dl_ts_v1';
  let apkDlBusy = false;

  function showApkSyncToast(msg, isError) {
    try {
      let el = document.getElementById('__mfApkSyncToast');
      if (!el) {
        el = document.createElement('div');
        el.id = '__mfApkSyncToast';
        el.style.cssText = 'position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:999999;padding:8px 14px;border-radius:10px;font-size:12px;font-weight:700;color:#fff;box-shadow:0 4px 14px rgba(0,0,0,0.35);max-width:92vw;text-align:center;transition:opacity .25s ease;';
        document.body.appendChild(el);
      }
      el.style.background = isError ? '#dc2626' : '#059669';
      el.textContent = msg;
      el.style.opacity = '1';
      clearTimeout(el.__t);
      el.__t = setTimeout(() => { if (el) el.style.opacity = '0'; }, 4500);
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

  async function ensureSheetJsLoaded() {
    if (window.XLSX) return window.XLSX;
    await new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js';
      s.onload = () => window.XLSX ? resolve(window.XLSX) : reject(new Error('SheetJS load failed'));
      s.onerror = () => reject(new Error('SheetJS CDN blocked'));
      document.head.appendChild(s);
    });
    return window.XLSX;
  }

  async function applyApkReportPayload(payload) {
    if (!payload || !payload.base64) return false;
    if (!window.MayfairExcelParser || typeof window.MayfairExcelParser.detectAndParseReportBuffer !== 'function') {
      showApkSyncToast('Parser missing (excel-parser-web.js)', true);
      return false;
    }
    await ensureSheetJsLoaded();
    const buf = base64ToArrayBuffer(payload.base64);
    const fileName = payload.fileName || 'portal-report.xlsx';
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

    const appState = (typeof state !== 'undefined' && state) ? state : (window.state || {});
    const cur = (appState.bookingData && typeof appState.bookingData === 'object')
      ? JSON.parse(JSON.stringify(appState.bookingData))
      : (typeof window.__mfIdbGet === 'function' ? await window.__mfIdbGet('bookingData') : null) || {};

    const next = {
      ...cur,
      fileName: fileName,
      importedAt: payload.uploadedAt || new Date().toISOString(),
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

    let updatedRows = 0;
    let updatedLabel = fileName;
    if (parsed && parsed.mode === 'workbook' && parsed.data) {
      const d = parsed.data;
      if (Array.isArray(d.targetRows) && d.targetRows.length) { next.targetRows = d.targetRows; updatedRows += d.targetRows.length; }
      if (Array.isArray(d.bookingRows) && d.bookingRows.length) { next.bookingRows = d.bookingRows; updatedRows += d.bookingRows.length; }
      if (Array.isArray(d.prodRows) && d.prodRows.length) { next.prodRows = d.prodRows; updatedRows += d.prodRows.length; }
      updatedLabel = 'Workbook';
    } else if (parsed && fieldMap[parsed.reportKey]) {
      const tf = fieldMap[parsed.reportKey];
      const rows = Array.isArray(parsed.rows) ? parsed.rows : [];
      if (!rows.length) {
        showApkSyncToast(`No rows parsed from ${fileName}`, true);
        return false;
      }
      next[tf] = rows;
      updatedRows = rows.length;
      updatedLabel = parsed.reportName || parsed.reportKey;
    } else {
      showApkSyncToast(`Report type not recognized: ${fileName}`, true);
      return false;
    }

    if (typeof state !== 'undefined' && state) state.bookingData = next;
    else if (window.state) window.state.bookingData = next;
    if (typeof window.__mfIdbSet === 'function') await window.__mfIdbSet('bookingData', next);

    try {
      const badge = document.getElementById('fileBadge');
      if (badge) badge.textContent = fileName;
      if (typeof populateDropdowns === 'function') populateDropdowns();
      if (typeof renderDashboard === 'function') renderDashboard();
      if (typeof renderBrandTracker === 'function') renderBrandTracker();
      if (typeof renderDsrLeaderboard === 'function') renderDsrLeaderboard();
      if (typeof renderSkuDetails === 'function') renderSkuDetails();
      if (typeof renderZeroPurchase === 'function') renderZeroPurchase();
      if (typeof renderKpiReport === 'function') renderKpiReport();
    } catch (_) {}

    if (payload.uploadedAt) {
      try { localStorage.setItem(APK_DL_LAST_KEY, String(payload.uploadedAt)); } catch (_) {}
    }
    showApkSyncToast(`Auto-updated: ${updatedLabel} (${updatedRows} rows)`, false);
    return true;
  }

  async function pollApkFirebaseDownloads() {
    if (apkDlBusy) return;
    apkDlBusy = true;
    try {
      const cfg = await window.api.getFirebaseConfig();
      const base = String(cfg?.dbUrl || DEFAULT_FB.dbUrl).replace(/\/+$/, '');
      const room = encodeURIComponent(cfg?.roomKey || DEFAULT_FB.roomKey);
      const auth = cfg?.authSecret ? `?auth=${encodeURIComponent(cfg.authSecret)}` : '';
      const metaRes = await fetch(`${base}/mayfair_sync/${room}/apk_downloads/latest.json${auth}`, { cache: 'no-store' });
      if (!metaRes.ok) return;
      const meta = await metaRes.json();
      if (!meta || !meta.uploadedAt || !meta.firebasePath) return;
      const lastSeen = localStorage.getItem(APK_DL_LAST_KEY) || '';
      if (lastSeen && meta.uploadedAt <= lastSeen) return;

      const dataRes = await fetch(`${base}/${meta.firebasePath}${auth}`, { cache: 'no-store' });
      if (!dataRes.ok) return;
      const payload = await dataRes.json();
      if (payload && payload.base64) {
        await applyApkReportPayload(payload);
      }
    } catch (_) {
    } finally {
      apkDlBusy = false;
    }
  }

  // Instant direct callback when downloaded inside Android APK WebView
  window.__onAndroidPortalDownload = async function (payload) {
    try {
      await applyApkReportPayload(payload);
    } catch (e) {
      showApkSyncToast('Sync error: ' + (e?.message || e), true);
    }
  };
  window.__pollApkFirebaseDownloads = pollApkFirebaseDownloads;

  setTimeout(() => { pollApkFirebaseDownloads(); }, 2500);
  setInterval(() => { pollApkFirebaseDownloads(); }, 15000);

})();
