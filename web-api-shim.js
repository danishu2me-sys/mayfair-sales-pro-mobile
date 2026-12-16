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


// === BROWSER STYLED XLSX EXPORTER (PURE JS, ZERO DEPS) ===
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
  function buildZipStore(entries) {
    const locals = [];
    const centrals = [];
    let offset = 0;
    for (const e of entries) {
      const nameBytes = utf8Enc.encode(e.name);
      const dataBytes = typeof e.data === 'string' ? utf8Enc.encode(e.data) : e.data;
      const crc = crc32(dataBytes);

      const lh = new Uint8Array(30);
      const ldv = new DataView(lh.buffer);
      ldv.setUint32(0, 0x04034b50, true);
      ldv.setUint16(4, 20, true);
      ldv.setUint16(6, 0x0800, true);
      ldv.setUint16(8, 0, true); // STORE
      ldv.setUint32(14, crc, true);
      ldv.setUint32(18, dataBytes.length, true);
      ldv.setUint32(22, dataBytes.length, true);
      ldv.setUint16(26, nameBytes.length, true);
      locals.push(lh, nameBytes, dataBytes);

      const ch = new Uint8Array(46);
      const cdv = new DataView(ch.buffer);
      cdv.setUint32(0, 0x02014b50, true);
      cdv.setUint16(4, 20, true);
      cdv.setUint16(6, 20, true);
      cdv.setUint16(8, 0x0800, true);
      cdv.setUint16(10, 0, true); // STORE
      cdv.setUint32(16, crc, true);
      cdv.setUint32(20, dataBytes.length, true);
      cdv.setUint32(24, dataBytes.length, true);
      cdv.setUint16(28, nameBytes.length, true);
      cdv.setUint32(42, offset, true);
      centrals.push(ch, nameBytes);

      offset += lh.length + nameBytes.length + dataBytes.length;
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
  function colName(idx) {
    let s = '', n = idx + 1;
    while (n > 0) { const r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n - 1) / 26); }
    return s;
  }
  function xmlEsc(v) {
    return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function buildStyledXlsxUint8(payload) {
    const rows = Array.isArray(payload?.rows) ? payload.rows : [];
    const merges = Array.isArray(payload?.merges) ? payload.merges : [];
    const colWidths = Array.isArray(payload?.colWidths) ? payload.colWidths : [];
    const headerRows = Math.max(1, Number(payload?.headerRowCount) || 1);
    const sheetName = String(payload?.sheetName || 'Report').replace(/[\\/?*[\]:]/g, '').slice(0, 31) || 'Report';
    const maxCols = Math.max(1, rows.reduce((m, r) => Math.max(m, r.length), 0), colWidths.length);

    const fonts = ['<font><sz val="10"/><color rgb="FF0F172A"/><name val="Calibri"/></font>'];
    const fontMap = new Map([['0|FF0F172A', 0]]);
    const getFontId = (bold, fgHex) => {
      const fg = fgHex || 'FF0F172A';
      const key = `${bold ? 1 : 0}|${fg}`;
      if (fontMap.has(key)) return fontMap.get(key);
      const id = fonts.length;
      fonts.push(`<font>${bold ? '<b/>' : ''}<sz val="10"/><color rgb="${fg}"/><name val="Calibri"/></font>`);
      fontMap.set(key, id);
      return id;
    };

    const fills = [
      '<fill><patternFill patternType="none"/></fill>',
      '<fill><patternFill patternType="gray125"/></fill>'
    ];
    const fillMap = new Map([['NONE', 0]]);
    const getFillId = (bgHex) => {
      if (!bgHex) return 0;
      if (fillMap.has(bgHex)) return fillMap.get(bgHex);
      const id = fills.length;
      fills.push(`<fill><patternFill patternType="solid"><fgColor rgb="${bgHex}"/></patternFill></fill>`);
      fillMap.set(bgHex, id);
      return id;
    };

    const numFmts = ['0', '#,##0', '#,##0.00', '0.0%', '0%'];
    const fmtIdMap = { '0': 164, '#,##0': 165, '#,##0.00': 166, '0.0%': 167, '0%': 168 };
    const xfs = ['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'];
    const xfMap = new Map();
    const getXfId = (bold, fgHex, bgHex, align, numFmt) => {
      const fid = getFontId(bold, fgHex);
      const flid = getFillId(bgHex);
      const nfid = fmtIdMap[numFmt] || 0;
      const al = align || 'left';
      const key = `${fid}|${flid}|${al}|${nfid}`;
      if (xfMap.has(key)) return xfMap.get(key);
      const id = xfs.length;
      xfs.push(`<xf numFmtId="${nfid}" fontId="${fid}" fillId="${flid}" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"${nfid ? ' applyNumberFormat="1"' : ''}><alignment horizontal="${al}" vertical="center" wrapText="1"/></xf>`);
      xfMap.set(key, id);
      return id;
    };

    let sheetRowsXml = '';
    for (let r = 0; r < rows.length; r++) {
      const rowCells = rows[r] || [];
      const isHdr = r < headerRows;
      sheetRowsXml += `<row r="${r + 1}"${isHdr ? ' ht="24" customHeight="1"' : ''}>`;
      for (let c = 0; c < maxCols; c++) {
        const cell = rowCells[c] || {};
        const ref = `${colName(c)}${r + 1}`;
        const styleIdx = getXfId(Boolean(cell.bold), cell.fgHex || 'FF0F172A', cell.bgHex || '', cell.align || 'left', cell.numFmt || '');
        if (cell.isNumber && Number.isFinite(cell.numValue)) {
          sheetRowsXml += `<c r="${ref}" s="${styleIdx}"><v>${cell.numValue}</v></c>`;
        } else {
          sheetRowsXml += `<c r="${ref}" t="inlineStr" s="${styleIdx}"><is><t>${xmlEsc(cell.text ?? '')}</t></is></c>`;
        }
      }
      sheetRowsXml += '</row>';
    }

    let colsXml = '';
    for (let c = 0; c < maxCols; c++) {
      const w = Math.min(48, Math.max(8, Number(colWidths[c]) || 12));
      colsXml += `<col min="${c + 1}" max="${c + 1}" width="${w.toFixed(1)}" customWidth="1"/>`;
    }

    const filterRowNum = headerRows;
    const filterRef = `A${filterRowNum}:${colName(maxCols - 1)}${Math.max(filterRowNum, rows.length)}`;
    const mergeCellsXml = merges.length
      ? `<mergeCells count="${merges.length}">${merges.map((m) => `<mergeCell ref="${colName(m.c1)}${m.r1 + 1}:${colName(m.c2)}${m.r2 + 1}"/>`).join('')}</mergeCells>`
      : '';

    const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="${numFmts.length}">${numFmts.map((f, i) => `<numFmt numFmtId="${164 + i}" formatCode="${xmlEsc(f)}"/>`).join('')}</numFmts>
  <fonts count="${fonts.length}">${fonts.join('')}</fonts>
  <fills count="${fills.length}">${fills.join('')}</fills>
  <borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFE2E8F0"/></left><right style="thin"><color rgb="FFE2E8F0"/></right><top style="thin"><color rgb="FFE2E8F0"/></top><bottom style="thin"><color rgb="FFE2E8F0"/></bottom><diagonal/></border></borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="${xfs.length}">${xfs.join('')}</cellXfs>
</styleSheet>`;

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
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${xmlEsc(sheetName)}" sheetId="1" r:id="rId1"/></sheets></workbook>`;
    const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`;
    const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
    const wbRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`;

    return buildZipStore([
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
      const bytes = buildStyledXlsxUint8(payload);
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
})();
