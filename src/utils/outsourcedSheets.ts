import { OutsourcedFarmGroupKpi, RawOutsourcedFarmGroup } from '../types/qms';
import { DEFAULT_SHEET_URL } from '../data/fallbackData';

export const PRE_STOCKING_SHEET_GID = '2118607897';
export const NEW_INTAKE_SHEET_GID = '2016199254';

function extractSpreadsheetId(sheetUrl?: string): string {
  const target = sheetUrl || DEFAULT_SHEET_URL;
  const match = /\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/.exec(target);
  return match ? match[1] : '1x8o_J5WWT3-S6aPrtDsWmPiNhyVWmj1KeV2wCqJe1Uw';
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else if (ch !== '\r') {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

function cleanCell(val: string | undefined): string {
  return (val || '').replace(/\s+/g, ' ').trim();
}

function toNum(val: string | undefined, fallback = 0): number {
  const cleaned = cleanCell(val).replace(/,/g, '').replace(/%/g, '');
  if (!cleaned || cleaned === '-') return fallback;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : fallback;
}

function parseSheetDateToIso(val: string | undefined): string | null {
  const cleaned = cleanCell(val);
  if (!cleaned || cleaned === '-') return null;

  const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(cleaned);
  if (isoMatch) {
    const y = isoMatch[1];
    const m = isoMatch[2].padStart(2, '0');
    const d = isoMatch[3].padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  const dmyMatch = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(cleaned);
  if (dmyMatch) {
    const d = dmyMatch[1].padStart(2, '0');
    const m = dmyMatch[2].padStart(2, '0');
    const y = dmyMatch[3];
    return `${y}-${m}-${d}`;
  }

  return cleaned;
}

function normalizeRegion(val: string | undefined): string {
  const r = cleanCell(val);
  if (!r) return '';
  const lower = r.toLowerCase();
  if (lower.includes('ใต้') || lower.includes('south') || lower.includes('nam')) return 'South';
  if (lower.includes('กลาง') || lower.includes('central') || lower.includes('trung')) return 'Central';
  if (lower.includes('เหนือ') || lower.includes('north') || lower.includes('bắc')) return 'North';
  return r;
}

function avgPositive(nums: number[]): number {
  const valid = nums.filter((n) => Number.isFinite(n) && n > 0);
  if (valid.length === 0) return 0;
  return Number((valid.reduce((s, n) => s + n, 0) / valid.length).toFixed(1));
}

function parseOutsourcedSheetRows(
  rows: string[][],
  groupLabel: string,
  hasTotalFarmsInC5: boolean
): RawOutsourcedFarmGroup {
  // Locate header row containing ลำดับ (column B) and ชื่อฟาร์ม (column E)
  let headerRowIdx = -1;
  for (let i = 0; i < Math.min(rows.length, 30); i++) {
    const rowText = (rows[i] || []).join(' ');
    if (rowText.includes('ลำดับ') && rowText.includes('ชื่อฟาร์ม')) {
      headerRowIdx = i;
      break;
    }
  }

  if (headerRowIdx === -1) {
    return { groupLabel, farms: [], kpi: {} };
  }

  // Detect column positions dynamically from header row & sub-header row (headerRowIdx + 1)
  const headerRow = rows[headerRowIdx] || [];
  const subHeaderRow = rows[headerRowIdx + 1] || [];

  const findCol = (r: string[], keywords: string[], fallback: number): number => {
    for (let c = 0; c < r.length; c++) {
      const txt = cleanCell(r[c]).toLowerCase();
      if (txt && keywords.every((kw) => txt.includes(kw.toLowerCase()))) {
        return c;
      }
    }
    return fallback;
  };

  const colSeq = findCol(headerRow, ['ลำดับ'], 1);
  const colFarmName = findCol(headerRow, ['ชื่อฟาร์ม'], 4);
  const colRegion = findCol(headerRow, ['ภาค'], 15);
  const colScale = findCol(headerRow, ['จำนวนสุกร'], 22);
  const colAuditDate = findCol(headerRow, ['วันที่ประเมิน'], 28);
  const colNcTotal = findCol(headerRow, ['รวม'], 40);
  const colOwner = findCol(headerRow, ['เจ้าของฟาร์ม'], 106);

  // Sub-header columns (fallback to exact verified sheet positions)
  const colCr = findCol(subHeaderRow, ['cr'], 33);
  const colMa = findCol(subHeaderRow, ['ma'], 34);
  const colMi = findCol(subHeaderRow, ['mi'], 37);
  const colScoreBefore = findCol(subHeaderRow, ['ก่อนแก้ไข'], 43);
  const colScoreAfter = findCol(subHeaderRow, ['หลังแก้ไข'], 47);
  const colReportSent = findCol(subHeaderRow, ['ส่งรายงาน'], 64);

  // Report days = first "วัน" after ส่งรายงาน
  let colReportDays = 69;
  for (let c = colReportSent + 1; c < Math.min(subHeaderRow.length, colReportSent + 12); c++) {
    if (cleanCell(subHeaderRow[c]) === 'วัน') {
      colReportDays = c;
      break;
    }
  }

  // MA & Mi reply days = "วัน" after MA / Mi headers in CAR Log section
  let colReplyMaDays = 84;
  let colReplyMiDays = 96;
  const carMaCol = subHeaderRow.findIndex((txt, c) => c > colReportSent && cleanCell(txt) === 'MA');
  const carMiCol = subHeaderRow.findIndex((txt, c) => c > colReportSent && cleanCell(txt) === 'Mi');
  if (carMaCol !== -1) {
    for (let c = carMaCol + 1; c < Math.min(subHeaderRow.length, carMaCol + 18); c++) {
      if (cleanCell(subHeaderRow[c]) === 'วัน') {
        colReplyMaDays = c;
        break;
      }
    }
  }
  if (carMiCol !== -1) {
    for (let c = carMiCol + 1; c < Math.min(subHeaderRow.length, carMiCol + 18); c++) {
      if (cleanCell(subHeaderRow[c]) === 'วัน') {
        colReplyMiDays = c;
        break;
      }
    }
  }

  // 5 Clauses (CU..CY -> 98..102)
  const colClause1 = findCol(subHeaderRow, ['1'], 98);
  const colC1 = colClause1 >= 90 ? colClause1 : 98;
  const colEnv = findCol(subHeaderRow, ['สิ่งแวดล้อม'], 103);
  const colReady = findCol(subHeaderRow, ['ความพร้อม'], 104);
  const colAtdb = findCol(subHeaderRow, ['ปลอดโรค'], 105);

  // Extract top KPI sheet total farms (row 5, index 4, col C index 2)
  let sheetTotalFarms = 0;
  for (let i = 2; i < Math.min(headerRowIdx, 12); i++) {
    const val = toNum(rows[i]?.[2], 0);
    if (val > 0) {
      sheetTotalFarms = val;
      break;
    }
  }

  // Parse farm rows until reaching summary row ("รวม" or "%เฉลี่ย")
  const farms: Array<Record<string, unknown>> = [];
  let summaryRow: string[] | null = null;
  let avgRow: string[] | null = null;

  for (let i = headerRowIdx + 2; i < rows.length; i++) {
    const r = rows[i] || [];
    const seqRaw = cleanCell(r[colSeq]);
    const nameRaw = cleanCell(r[colFarmName]);

    if (seqRaw.startsWith('รวม') || seqRaw === 'รวม') {
      summaryRow = r;
      continue;
    }
    if (seqRaw.startsWith('%เฉลี่ย') || seqRaw.includes('เฉลี่ย')) {
      avgRow = r;
      break;
    }
    if (summaryRow && !avgRow) {
      continue;
    }

    if (!nameRaw || !/^\d+$/.test(seqRaw)) continue;

    const ncCR = toNum(r[colCr], 0);
    const ncMA = toNum(r[colMa], 0);
    const ncMi = toNum(r[colMi], 0);
    const rawTotal = toNum(r[colNcTotal], ncMA + ncMi);

    const clauses: [number, number, number, number, number] = [
      toNum(r[colC1], 0),
      toNum(r[colC1 + 1], 0),
      toNum(r[colC1 + 2], 0),
      toNum(r[colC1 + 3], 0),
      toNum(r[colC1 + 4], 0),
    ];

    farms.push({
      seq: Number(seqRaw),
      farmName: nameRaw,
      ownerName: cleanCell(r[colOwner]),
      region: normalizeRegion(r[colRegion]),
      scale: toNum(r[colScale], 0),
      auditDate: parseSheetDateToIso(r[colAuditDate]),
      reportSentDate: parseSheetDateToIso(r[colReportSent]),
      scoreBefore: toNum(r[colScoreBefore], 0),
      scoreAfter: toNum(r[colScoreAfter], 0),
      nc: {
        CR: ncCR,
        MA: ncMA,
        Mi: ncMi,
        total: rawTotal,
      },
      clauses,
      reportDays: toNum(r[colReportDays], 0),
      replyDaysMA: toNum(r[colReplyMaDays], 0),
      replyDaysMi: toNum(r[colReplyMiDays], 0),
      legalDocs: {
        envPermit: cleanCell(r[colEnv]),
        readiness: cleanCell(r[colReady]),
        atdb: cleanCell(r[colAtdb]),
      },
    });
  }

  const ncCRTotal = farms.reduce((s, f) => s + ((f.nc as { CR: number }).CR || 0), 0);
  const ncMATotal = summaryRow
    ? toNum(summaryRow[colMa], farms.reduce((s, f) => s + ((f.nc as { MA: number }).MA || 0), 0))
    : farms.reduce((s, f) => s + ((f.nc as { MA: number }).MA || 0), 0);
  const ncMiTotal = summaryRow
    ? toNum(summaryRow[colMi], farms.reduce((s, f) => s + ((f.nc as { Mi: number }).Mi || 0), 0))
    : farms.reduce((s, f) => s + ((f.nc as { Mi: number }).Mi || 0), 0);
  const totalNC = summaryRow
    ? toNum(summaryRow[colNcTotal], ncMATotal + ncMiTotal)
    : farms.reduce((s, f) => s + ((f.nc as { total: number }).total || 0), ncMATotal + ncMiTotal);

  const kpi: Partial<OutsourcedFarmGroupKpi> = {
    totalFarms: hasTotalFarmsInC5 && sheetTotalFarms > 0 ? sheetTotalFarms : farms.length,
    auditedFarms: farms.length,
    avgScoreBefore: avgRow
      ? Number(toNum(avgRow[colScoreBefore], 0).toFixed(1))
      : avgPositive(farms.map((f) => Number(f.scoreBefore || 0))),
    avgScoreAfter: avgRow
      ? Number(toNum(avgRow[colScoreAfter], 0).toFixed(1))
      : avgPositive(farms.map((f) => Number(f.scoreAfter || 0))),
    totalNC,
    ncCR: ncCRTotal,
    ncMA: ncMATotal,
    ncMi: ncMiTotal,
    avgReportDays: avgRow
      ? Number(toNum(avgRow[colReportDays], 0).toFixed(1))
      : avgPositive(farms.map((f) => Number(f.reportDays || 0))),
    avgReplyDaysMA: avgRow
      ? Number(toNum(avgRow[colReplyMaDays], 0).toFixed(1))
      : avgPositive(farms.map((f) => Number(f.replyDaysMA || 0))),
    avgReplyDaysMi: avgRow
      ? Number(toNum(avgRow[colReplyMiDays], 0).toFixed(1))
      : avgPositive(farms.map((f) => Number(f.replyDaysMi || 0))),
  };

  return {
    groupLabel,
    kpi,
    farms,
  };
}

async function fetchSingleSheetCsv(sheetId: string, gid: string): Promise<string[][]> {
  const url = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv&gid=${gid}&_t=${Date.now()}`;
  const response = await fetch(url, {
    method: 'GET',
    redirect: 'follow',
    cache: 'no-store',
  });
  if (!response.ok) {
    throw new Error(`Google Sheet CSV HTTP ${response.status} (gid=${gid})`);
  }
  const csvText = await response.text();
  return parseCsv(csvText);
}

export async function fetchOutsourcedSheetsFromGoogleSheet(sheetUrl?: string): Promise<{
  preStockingFarms?: RawOutsourcedFarmGroup;
  newIntakeFarms?: RawOutsourcedFarmGroup;
}> {
  const sheetId = extractSpreadsheetId(sheetUrl);
  const [preResult, newResult] = await Promise.allSettled([
    fetchSingleSheetCsv(sheetId, PRE_STOCKING_SHEET_GID),
    fetchSingleSheetCsv(sheetId, NEW_INTAKE_SHEET_GID),
  ]);

  return {
    preStockingFarms:
      preResult.status === 'fulfilled'
        ? parseOutsourcedSheetRows(preResult.value, 'Kiểm tra trại thả heo', true)
        : undefined,
    newIntakeFarms:
      newResult.status === 'fulfilled'
        ? parseOutsourcedSheetRows(newResult.value, 'Kiểm tra trại nhận mới', false)
        : undefined,
  };
}
