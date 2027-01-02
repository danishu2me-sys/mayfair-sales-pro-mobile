(function(){
const path = { basename: (p) => String(p || '').split(/[\\/]/).pop() };
// Dynamic window.XLSX lookup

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
    // Fix SheetJS cellDates LMT offset drift (e.g. 2026-12-01 00:00 -> 2026-11-30 23:59:17)
    const adj = (v.getHours() === 23 && v.getMinutes() >= 30)
      ? new Date(v.getTime() + 60 * 60 * 1000)
      : v;
    const y = adj.getFullYear();
    const m = String(adj.getMonth() + 1).padStart(2, '0');
    const d = String(adj.getDate()).padStart(2, '0');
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
