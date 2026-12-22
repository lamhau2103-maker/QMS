import {
  AnnualPlanItem,
  ClauseItem,
  ComparisonCardRecord,
  ComparisonGroupPayload,
  FarmAuditRecord,
  FarmGroupComparisonMetrics,
  FarmGroupData,
  GcnRecord,
  GcnStatusFilter,
  GcnSummary,
  GlobalFilters,
  GradeCounts,
  MonthlyTotal,
  NormalizedComparisonCards,
  NormalizedConcentratedComparisonCard,
  NormalizedSingleComparisonCard,
  PriorityAlertItem,
  PriorityAlertsSummary,
  QmsApiPayload,
  RawComparisonCard,
} from '../types/qms';

export const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export const CLAUSE_TITLES = [
  '1. Thông tin chung',
  '2. Quản lý trang trại',
  '3. Hoạt động 5S',
  '4. An toàn sinh học',
  '5. Quản lý sức khỏe vật nuôi',
  '6. Quản lý thức ăn & nước uống',
  '7. Thuốc, vắc-xin, hóa chất & kim tiêm',
  '8. Kiểm soát động vật gây hại & môi trường',
  '9. Bảo trì & An toàn lao động',
  '10. Truy xuất nguồn gốc',
];

export function normalizeText(str: string | null | undefined): string {
  return (str || '').replace(/\s+/g, ' ').trim();
}

export function cleanPicDisplay(pic: string): string {
  const norm = normalizeText(pic);
  if (norm.startsWith('คุณ ')) return norm.slice(4).trim();
  return norm;
}

export function isSamePic(a: string, b: string): boolean {
  if (a === 'all' || b === 'all') return true;
  return cleanPicDisplay(a).toLowerCase() === cleanPicDisplay(b).toLowerCase();
}

export function isBreederGcn(record: GcnRecord): boolean {
  const t = (record.farmType || '').toUpperCase();
  return t.includes('GGP') || t.includes('PS');
}

export function isFinisherGcn(record: GcnRecord): boolean {
  const t = (record.farmType || '').toUpperCase();
  return t.includes('FS');
}

export function isOutdatedUpdate(updateStatus: string | null | undefined): boolean {
  const u = (updateStatus || '').toLowerCase();
  return u.includes('quá hạn') || u.includes('เก่าเกิน') || u.includes('> 6');
}

export function parseLocalDate(str: string | null | undefined): Date | null {
  if (!str) return null;
  const trimmed = str.trim();
  if (!trimmed) return null;

  // Match YYYY-MM-DD (also handles ISO strings starting with YYYY-MM-DD)
  const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(trimmed);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]);
    const d = Number(isoMatch[3]);
    if (y > 1900 && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return new Date(y, m - 1, d, 12, 0, 0, 0);
    }
  }

  // Match DD/MM/YYYY
  const dmyMatch = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(trimmed);
  if (dmyMatch) {
    const d = Number(dmyMatch[1]);
    const m = Number(dmyMatch[2]);
    const y = Number(dmyMatch[3]);
    if (y > 1900 && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return new Date(y, m - 1, d, 12, 0, 0, 0);
    }
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate(), 12, 0, 0, 0);
}

export function getWeek2027DateRange(weekNum: number): { start: Date; end: Date } {
  const safeWeek = Math.max(1, Math.min(52, Math.floor(weekNum)));
  // Week 1 starts on January 4, 2027 (Jan 4 to Jan 10)
  const start = new Date(2027, 0, 4 + (safeWeek - 1) * 7, 0, 0, 0, 0);
  const end =
    safeWeek === 52
      ? new Date(2027, 11, 31, 23, 59, 59, 999)
      : new Date(2027, 0, 4 + safeWeek * 7 - 1, 23, 59, 59, 999);
  return { start, end };
}

export function formatShortDayMonth(d: Date): string {
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}`;
}

export function hasActiveTimeFilter(filters: GlobalFilters): boolean {
  return (
    filters.weekFilter !== 'all' ||
    Boolean(filters.dateFrom.trim()) ||
    Boolean(filters.dateTo.trim())
  );
}

export function buildQmsApiUrl(
  baseUrl: string,
  filters: Pick<GlobalFilters, 'weekFilter' | 'dateFrom' | 'dateTo'>
): string {
  try {
    const url = new URL(baseUrl);
    if (typeof filters.weekFilter === 'number' && Number.isFinite(filters.weekFilter)) {
      url.searchParams.set('week', String(Math.floor(filters.weekFilter)));
    } else {
      url.searchParams.delete('week');
    }
    const fromVal = filters.dateFrom.trim();
    const toVal = filters.dateTo.trim();
    if (fromVal) {
      url.searchParams.set('from', fromVal);
    } else {
      url.searchParams.delete('from');
    }
    if (toVal) {
      url.searchParams.set('to', toVal);
    } else {
      url.searchParams.delete('to');
    }
    return url.toString();
  } catch {
    const params = new URLSearchParams();
    if (typeof filters.weekFilter === 'number' && Number.isFinite(filters.weekFilter)) {
      params.set('week', String(Math.floor(filters.weekFilter)));
    }
    if (filters.dateFrom.trim()) params.set('from', filters.dateFrom.trim());
    if (filters.dateTo.trim()) params.set('to', filters.dateTo.trim());
    const qs = params.toString();
    if (!qs) return baseUrl;
    return `${baseUrl}${baseUrl.includes('?') ? '&' : '?'}${qs}`;
  }
}

export function isIgnoredEarlyJan2027(d: Date): boolean {
  return d.getFullYear() === 2027 && d.getMonth() === 0 && d.getDate() <= 3;
}

export function farmMatchesTimeFilter(farm: FarmAuditRecord, filters: GlobalFilters): boolean {
  if (!hasActiveTimeFilter(filters)) return true;

  const candidateDates = [parseLocalDate(farm.auditDate), parseLocalDate(farm.reportSentDate)].filter(
    (d): d is Date => {
      if (d === null) return false;
      // Ignore dates on Jan 1, 2, or 3 of 2027
      if (d.getFullYear() === 2027 && d.getMonth() === 0 && d.getDate() <= 3) {
        return false;
      }
      return true;
    }
  );

  if (candidateDates.length === 0) return false;

  const weekRange =
    typeof filters.weekFilter === 'number' ? getWeek2027DateRange(filters.weekFilter) : null;

  const fromParsed = parseLocalDate(filters.dateFrom);
  const toParsed = parseLocalDate(filters.dateTo);
  const fromStart = fromParsed
    ? new Date(fromParsed.getFullYear(), fromParsed.getMonth(), fromParsed.getDate(), 0, 0, 0, 0)
    : null;
  const toEnd = toParsed
    ? new Date(toParsed.getFullYear(), toParsed.getMonth(), toParsed.getDate(), 23, 59, 59, 999)
    : null;

  return candidateDates.some((d) => {
    const t = d.getTime();
    if (weekRange && (t < weekRange.start.getTime() || t > weekRange.end.getTime())) {
      return false;
    }
    if (fromStart && t < fromStart.getTime()) {
      return false;
    }
    if (toEnd && t > toEnd.getTime()) {
      return false;
    }
    return true;
  });
}

function getActiveMonthMask(filters: GlobalFilters): boolean[] | null {
  if (!hasActiveTimeFilter(filters)) return null;

  const weekRange =
    typeof filters.weekFilter === 'number' ? getWeek2027DateRange(filters.weekFilter) : null;
  const fromParsed = parseLocalDate(filters.dateFrom);
  const toParsed = parseLocalDate(filters.dateTo);

  const startMs = Math.max(
    weekRange ? weekRange.start.getTime() : -Infinity,
    fromParsed
      ? new Date(fromParsed.getFullYear(), fromParsed.getMonth(), fromParsed.getDate(), 0, 0, 0, 0).getTime()
      : -Infinity
  );
  const endMs = Math.min(
    weekRange ? weekRange.end.getTime() : Infinity,
    toParsed
      ? new Date(toParsed.getFullYear(), toParsed.getMonth(), toParsed.getDate(), 23, 59, 59, 999).getTime()
      : Infinity
  );

  return MONTHS_SHORT.map((_, monthIdx) => {
    const mStart = new Date(2027, monthIdx, 1, 0, 0, 0, 0).getTime();
    const mEnd = new Date(2027, monthIdx + 1, 0, 23, 59, 59, 999).getTime();
    return mEnd >= startMs && mStart <= endMs;
  });
}

export function getGcnPrimaryCategory(record: GcnRecord): Exclude<GcnStatusFilter, 'all'> {
  if (isOutdatedUpdate(record.updateStatus)) {
    return 'outdated6mUpdate';
  }
  const st = record.atdb?.status || '';
  const stAttp = record.attp?.status || '';
  if (st === 'Đã hết hạn' || stAttp === 'Đã hết hạn') return 'expiredCount';
  if (
    st === 'Sắp hết hạn < 6 tháng' ||
    stAttp === 'Sắp hết hạn < 6 tháng' ||
    (record.atdb?.daysLeft !== null && record.atdb.daysLeft < 180 && record.atdb.daysLeft >= 0) ||
    (record.attp?.daysLeft !== null && record.attp.daysLeft < 180 && record.attp.daysLeft >= 0)
  ) {
    return 'expiringUnder6m';
  }
  if (st === 'Còn hạn 6T - 1 năm' || stAttp === 'Còn hạn 6T - 1 năm') return 'expiring6to12m';
  if (st === 'Còn hạn > 1 năm') return 'validOver1Yr';
  return 'missingCert';
}

export function matchesGcnStatusFilter(record: GcnRecord, filter: GcnStatusFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'outdated6mUpdate') return isOutdatedUpdate(record.updateStatus);
  if (filter === 'expiredCount') {
    const a = record.atdb?.daysLeft;
    const b = record.attp?.daysLeft;
    return (
      record.atdb?.status === 'Đã hết hạn' ||
      record.attp?.status === 'Đã hết hạn' ||
      (a !== null && a < 0) ||
      (b !== null && b < 0)
    );
  }
  if (filter === 'expiringUnder6m') {
    const a = record.atdb?.daysLeft;
    const b = record.attp?.daysLeft;
    return (
      record.atdb?.status === 'Sắp hết hạn < 6 tháng' ||
      record.attp?.status === 'Sắp hết hạn < 6 tháng' ||
      (a !== null && a >= 0 && a < 180) ||
      (b !== null && b >= 0 && b < 180)
    );
  }
  if (filter === 'expiring6to12m') {
    return record.atdb?.status === 'Còn hạn 6T - 1 năm' || record.attp?.status === 'Còn hạn 6T - 1 năm';
  }
  if (filter === 'validOver1Yr') {
    return record.atdb?.status === 'Còn hạn > 1 năm';
  }
  if (filter === 'missingCert') {
    return record.atdb?.status === 'Chưa có dữ liệu' || !record.atdb?.certCode;
  }
  return true;
}

export interface CategoryProgressItem {
  key: string;
  label: string;
  plan: number;
  actual: number;
  pct: number;
  color: string;
}

export interface ComputedQmsData {
  isTimeFiltered: boolean;
  picList: string[];
  filteredPlanItems: AnnualPlanItem[];
  monthlyPlanVsActual: MonthlyTotal[];
  totalPlanCount: number;
  totalActualCount: number;
  categoryProgress: CategoryProgressItem[];
  picWorkloadMonths: Array<{
    month: string;
    nhung: number;
    quyen: number;
    ladarat: number;
  }>;
  picTotals: Array<{
    pic: string;
    totalPlan: number;
    totalActual: number;
    color: string;
  }>;
  filteredBreederFarms: FarmAuditRecord[];
  filteredFinisherFarms: FarmAuditRecord[];
  filteredAllFarms: FarmAuditRecord[];
  totalTargetFarms: number;
  auditedFarmsCount: number;
  remainingFarmsCount: number;
  respondedFarmsCount: number;
  unrespondedFarmsCount: number;
  ncBreakdown: { CR: number; MA: number; Mi: number; total: number };
  avgReplyDays: { CR: number; MA: number; Mi: number };
  gradeCounts: GradeCounts;
  onTimeReplyRate: number;
  clauses: ClauseItem[];
  beforeAfterSeries: Array<{
    label: string;
    before: number;
    after: number;
  }>;
  breederGroupMetrics: FarmGroupComparisonMetrics;
  finisherGroupMetrics: FarmGroupComparisonMetrics;
  comparisonCards: NormalizedComparisonCards;
  filteredGcnRecords: GcnRecord[];
  gcnSummary: GcnSummary;
  gcnValidCompliancePct: number;
  priorityAlerts: PriorityAlertsSummary;
}

function formatIsoYmd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function diffDaysNoon(target: Date, refNoon: Date): number {
  return Math.round((target.getTime() - refNoon.getTime()) / 86400000);
}

function computePriorityAlerts(
  gcnRecords: GcnRecord[],
  auditFarms: FarmAuditRecord[]
): PriorityAlertsSummary {
  const now = new Date();
  const todayNoon = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0, 0);
  const items: PriorityAlertItem[] = [];

  const checkCert = (
    rec: GcnRecord,
    certType: 'ATDB' | 'ATTP',
    cert: GcnRecord['atdb']
  ) => {
    if (!cert) return;
    const expDate = parseLocalDate(cert.expiredDate);
    const days =
      cert.daysLeft !== null && !Number.isNaN(cert.daysLeft)
        ? cert.daysLeft
        : expDate
        ? diffDaysNoon(expDate, todayNoon)
        : null;

    if (cert.status === 'Đã hết hạn' || (days !== null && days < 0)) {
      const daysDelta = days !== null && days < 0 ? days : -1;
      items.push({
        id: `gcn-${certType.toLowerCase()}-${rec.farmName}`,
        farmName: rec.farmName,
        farmType: rec.farmType,
        region: rec.region || 'South',
        severity: 'overdue',
        category: certType,
        expiredDate: cert.expiredDate || null,
        daysDelta,
        targetTab: 'gcn',
        targetGcnStatus: 'expiredCount',
      });
    } else if (
      cert.status === 'Sắp hết hạn < 6 tháng' ||
      (days !== null && days >= 0 && days < 180)
    ) {
      const daysDelta = days !== null && days >= 0 ? days : 0;
      items.push({
        id: `gcn-${certType.toLowerCase()}-${rec.farmName}`,
        farmName: rec.farmName,
        farmType: rec.farmType,
        region: rec.region || 'South',
        severity: 'expiring',
        category: certType,
        expiredDate: cert.expiredDate || null,
        daysDelta,
        targetTab: 'gcn',
        targetGcnStatus: 'expiringUnder6m',
      });
    }
  };

  gcnRecords.forEach((rec) => {
    checkCert(rec, 'ATDB', rec.atdb);
    checkCert(rec, 'ATTP', rec.attp);

    if (isOutdatedUpdate(rec.updateStatus)) {
      const lastUpd = parseLocalDate(rec.lastUpdated);
      let dueStr: string | null = null;
      let daysDelta = -180;
      if (lastUpd) {
        const due = new Date(
          lastUpd.getFullYear(),
          lastUpd.getMonth() + 6,
          lastUpd.getDate(),
          12,
          0,
          0,
          0
        );
        dueStr = formatIsoYmd(due);
        const diff = diffDaysNoon(due, todayNoon);
        daysDelta = diff < 0 ? diff : -1;
      }
      items.push({
        id: `gcn-6m-${rec.farmName}`,
        farmName: rec.farmName,
        farmType: rec.farmType,
        region: rec.region || 'South',
        severity: 'overdue',
        category: 'OUTDATED_6M',
        expiredDate: dueStr,
        daysDelta,
        targetTab: 'gcn',
        targetGcnStatus: 'outdated6mUpdate',
      });
    }
  });

  // CAR Log: strictly overdue (< 0 days) or due within 3 days (0..3 days) for unresponded audits
  auditFarms.forEach((f, idx) => {
    const hasResponded =
      f.replyDaysCR > 0 || f.replyDaysMA > 0 || f.replyDaysMi > 0 || Boolean(f.reportSentDate);
    if (hasResponded) return;
    if (!f.auditDate && (f.nc?.total || 0) <= 0) return;

    const auditD = parseLocalDate(f.auditDate);
    if (!auditD) return;
    const windowDays = (f.nc?.CR || 0) > 0 ? 3 : 7;
    const due = new Date(
      auditD.getFullYear(),
      auditD.getMonth(),
      auditD.getDate() + windowDays,
      12,
      0,
      0,
      0
    );
    const diff = diffDaysNoon(due, todayNoon);
    if (diff < 0) {
      items.push({
        id: `car-${f.farmType}-${f.farmName}-${idx}`,
        farmName: f.farmName,
        farmType: f.farmType,
        region: f.region || 'South',
        severity: 'overdue',
        category: 'CAR_LOG',
        expiredDate: formatIsoYmd(due),
        daysDelta: diff,
        targetTab: 'iqa-car',
      });
    } else if (diff <= 3) {
      items.push({
        id: `car-${f.farmType}-${f.farmName}-${idx}`,
        farmName: f.farmName,
        farmType: f.farmType,
        region: f.region || 'South',
        severity: 'expiring',
        category: 'CAR_LOG',
        expiredDate: formatIsoYmd(due),
        daysDelta: diff,
        targetTab: 'iqa-car',
      });
    }
  });

  // Sort strictly: Overdue (longest overdue / most negative daysDelta first) -> Expiring (fewest days left first)
  items.sort((a, b) => {
    if (a.severity !== b.severity) {
      return a.severity === 'overdue' ? -1 : 1;
    }
    if (a.daysDelta !== b.daysDelta) {
      return a.daysDelta - b.daysDelta;
    }
    return a.farmName.localeCompare(b.farmName);
  });

  const overdueItems = items.filter((it) => it.severity === 'overdue');
  const expiringItems = items.filter((it) => it.severity === 'expiring');

  const overdueFarms = new Set(overdueItems.map((it) => normalizeText(it.farmName).toLowerCase()));
  const expiringFarms = new Set(expiringItems.map((it) => normalizeText(it.farmName).toLowerCase()));

  return {
    items,
    overdueAlertCount: overdueItems.length,
    expiringAlertCount: expiringItems.length,
    overdueFarmCount: overdueFarms.size,
    expiringFarmCount: expiringFarms.size,
  };
}

function avgPositiveFarmField(
  farms: FarmAuditRecord[],
  getter: (f: FarmAuditRecord) => number
): number {
  const valid = farms.map(getter).filter((v) => typeof v === 'number' && v > 0);
  if (valid.length === 0) return 0;
  return Number((valid.reduce((sum, v) => sum + v, 0) / valid.length).toFixed(1));
}

function computeGroupComparisonMetrics(
  group: FarmGroupData,
  timeFilteredFarms: FarmAuditRecord[],
  isTimeFiltered: boolean
): FarmGroupComparisonMetrics {
  if (!isTimeFiltered) {
    const k = group.kpi;
    return {
      ncCR: k.ncCR || 0,
      ncMA: k.ncMA || 0,
      ncMi: k.ncMi || 0,
      replyCR: k.avgReplyCR ?? avgPositiveFarmField(group.farms, (f) => f.replyDaysCR),
      replyMA: k.avgReplyMA ?? avgPositiveFarmField(group.farms, (f) => f.replyDaysMA),
      replyMi: k.avgReplyMi ?? avgPositiveFarmField(group.farms, (f) => f.replyDaysMi),
      avgScoreBefore:
        k.avgScoreBefore > 0
          ? Number(k.avgScoreBefore.toFixed(1))
          : avgPositiveFarmField(group.farms, (f) => f.scoreBefore),
      avgScoreAfter:
        k.avgScoreAfter > 0
          ? Number(k.avgScoreAfter.toFixed(1))
          : avgPositiveFarmField(group.farms, (f) => f.scoreAfter),
      auditedFarms: k.auditedFarms ?? group.farms.length,
    };
  }

  return {
    ncCR: timeFilteredFarms.reduce((s, f) => s + (f.nc?.CR || 0), 0),
    ncMA: timeFilteredFarms.reduce((s, f) => s + (f.nc?.MA || 0), 0),
    ncMi: timeFilteredFarms.reduce((s, f) => s + (f.nc?.Mi || 0), 0),
    replyCR: avgPositiveFarmField(timeFilteredFarms, (f) => f.replyDaysCR),
    replyMA: avgPositiveFarmField(timeFilteredFarms, (f) => f.replyDaysMA),
    replyMi: avgPositiveFarmField(timeFilteredFarms, (f) => f.replyDaysMi),
    avgScoreBefore: avgPositiveFarmField(timeFilteredFarms, (f) => f.scoreBefore),
    avgScoreAfter: avgPositiveFarmField(timeFilteredFarms, (f) => f.scoreAfter),
    auditedFarms: timeFilteredFarms.length,
  };
}

function toFiniteNumber(val: unknown, fallback = 0): number {
  const n = typeof val === 'string' ? Number(val.trim()) : Number(val);
  return Number.isFinite(n) ? n : fallback;
}

function avgPositiveNumbers(values: Array<number | null | undefined>): number {
  const valid = values
    .map((v) => (v === null || v === undefined ? NaN : Number(v)))
    .filter((v) => Number.isFinite(v) && v > 0);
  if (valid.length === 0) return 0;
  return Number((valid.reduce((sum, v) => sum + v, 0) / valid.length).toFixed(1));
}

function parseWeekNumber(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val)) return Math.floor(val);
  if (typeof val === 'string') {
    const match = /\d+/.exec(val);
    if (match) {
      const n = Number(match[0]);
      if (Number.isFinite(n)) return Math.floor(n);
    }
  }
  return null;
}

function comparisonRecordMatchesTimeFilter(
  rec: ComparisonCardRecord,
  filters: GlobalFilters
): boolean {
  if (!hasActiveTimeFilter(filters)) return true;

  const weekFilterNum = typeof filters.weekFilter === 'number' ? filters.weekFilter : null;
  const fromParsed = parseLocalDate(filters.dateFrom);
  const toParsed = parseLocalDate(filters.dateTo);
  const hasDateRange = Boolean(fromParsed || toParsed);

  const candidateDates = [
    parseLocalDate(rec.auditDate),
    parseLocalDate(rec.reportSentDate),
    parseLocalDate(rec.date),
  ].filter((d): d is Date => d !== null && !isIgnoredEarlyJan2027(d));

  // If record has explicit week number and user filtered only by week with no parseable dates
  if (candidateDates.length === 0) {
    if (weekFilterNum !== null && !hasDateRange) {
      const recWeek = parseWeekNumber(rec.week);
      return recWeek !== null && recWeek === weekFilterNum;
    }
    return false;
  }

  const weekRange = weekFilterNum !== null ? getWeek2027DateRange(weekFilterNum) : null;
  const fromStart = fromParsed
    ? new Date(fromParsed.getFullYear(), fromParsed.getMonth(), fromParsed.getDate(), 0, 0, 0, 0)
    : null;
  const toEnd = toParsed
    ? new Date(toParsed.getFullYear(), toParsed.getMonth(), toParsed.getDate(), 23, 59, 59, 999)
    : null;

  return candidateDates.some((d) => {
    const t = d.getTime();
    if (weekRange && (t < weekRange.start.getTime() || t > weekRange.end.getTime())) {
      return false;
    }
    if (fromStart && t < fromStart.getTime()) return false;
    if (toEnd && t > toEnd.getTime()) return false;
    return true;
  });
}

function normalizeGroupPayload(
  payload: ComparisonGroupPayload | undefined,
  fallback: FarmGroupComparisonMetrics
): FarmGroupComparisonMetrics {
  if (!payload) return fallback;
  return {
    ncCR: toFiniteNumber(payload.nc?.CR ?? payload.ncCR, fallback.ncCR),
    ncMA: toFiniteNumber(payload.nc?.MA ?? payload.ncMA, fallback.ncMA),
    ncMi: toFiniteNumber(payload.nc?.Mi ?? payload.ncMi, fallback.ncMi),
    replyCR: toFiniteNumber(
      payload.avgReplyDays?.CR ?? payload.replyDays?.CR ?? payload.replyCR,
      fallback.replyCR
    ),
    replyMA: toFiniteNumber(
      payload.avgReplyDays?.MA ?? payload.replyDays?.MA ?? payload.replyMA,
      fallback.replyMA
    ),
    replyMi: toFiniteNumber(
      payload.avgReplyDays?.Mi ?? payload.replyDays?.Mi ?? payload.replyMi,
      fallback.replyMi
    ),
    avgScoreBefore: Number(
      toFiniteNumber(payload.avgScoreBefore, fallback.avgScoreBefore).toFixed(1)
    ),
    avgScoreAfter: Number(
      toFiniteNumber(payload.avgScoreAfter, fallback.avgScoreAfter).toFixed(1)
    ),
    auditedFarms: toFiniteNumber(
      payload.auditedFarms ?? payload.farmCount ?? payload.totalFarms,
      fallback.auditedFarms
    ),
  };
}

function isBreederComparisonRecord(rec: ComparisonCardRecord): boolean {
  const hint = `${rec.farmGroup || ''} ${rec.group || ''} ${rec.farmType || ''}`.toUpperCase();
  return (
    hint.includes('BREEDER') ||
    hint.includes('GGP') ||
    hint.includes('PS') ||
    hint.includes('GIỐNG') ||
    hint.includes('พันธุ์')
  );
}

function isFinisherComparisonRecord(rec: ComparisonCardRecord): boolean {
  const hint = `${rec.farmGroup || ''} ${rec.group || ''} ${rec.farmType || ''}`.toUpperCase();
  return (
    hint.includes('FINISHER') ||
    hint.includes('FS') ||
    hint.includes('THỊT') ||
    hint.includes('ขุน')
  );
}

function buildMetricsFromComparisonRecords(
  records: ComparisonCardRecord[]
): FarmGroupComparisonMetrics {
  return {
    ncCR: records.reduce((s, r) => s + toFiniteNumber(r.nc?.CR ?? r.ncCR, 0), 0),
    ncMA: records.reduce((s, r) => s + toFiniteNumber(r.nc?.MA ?? r.ncMA, 0), 0),
    ncMi: records.reduce((s, r) => s + toFiniteNumber(r.nc?.Mi ?? r.ncMi, 0), 0),
    replyCR: avgPositiveNumbers(records.map((r) => r.replyDays?.CR ?? r.replyDaysCR)),
    replyMA: avgPositiveNumbers(records.map((r) => r.replyDays?.MA ?? r.replyDaysMA)),
    replyMi: avgPositiveNumbers(records.map((r) => r.replyDays?.Mi ?? r.replyDaysMi)),
    avgScoreBefore: avgPositiveNumbers(records.map((r) => r.scoreBefore)),
    avgScoreAfter: avgPositiveNumbers(records.map((r) => r.scoreAfter)),
    auditedFarms: records.length,
  };
}

function normalizeConcentratedCard(
  rawCard: RawComparisonCard | undefined,
  fallbackBreeder: FarmGroupComparisonMetrics,
  fallbackFinisher: FarmGroupComparisonMetrics,
  filters: GlobalFilters,
  isTimeFiltered: boolean
): NormalizedConcentratedComparisonCard {
  if (!rawCard) {
    const totalFarms = fallbackBreeder.auditedFarms + fallbackFinisher.auditedFarms;
    return {
      supportsBreedSplit: true,
      breeder: fallbackBreeder,
      finisher: fallbackFinisher,
      totalFarms,
      hasData: totalFarms > 0 || fallbackBreeder.ncCR + fallbackBreeder.ncMA + fallbackBreeder.ncMi + fallbackFinisher.ncCR + fallbackFinisher.ncMA + fallbackFinisher.ncMi > 0,
    };
  }

  const hasRecords = Array.isArray(rawCard.records) && rawCard.records.length > 0;
  let breeder = normalizeGroupPayload(rawCard.breeder, fallbackBreeder);
  let finisher = normalizeGroupPayload(rawCard.finisher, fallbackFinisher);

  if (hasRecords && isTimeFiltered) {
    const filteredRecords = rawCard.records!.filter((r) =>
      comparisonRecordMatchesTimeFilter(r, filters)
    );
    const breederRecs = filteredRecords.filter(isBreederComparisonRecord);
    const finisherRecs = filteredRecords.filter(
      (r) => !isBreederComparisonRecord(r) && isFinisherComparisonRecord(r)
    );
    breeder = buildMetricsFromComparisonRecords(breederRecs);
    finisher = buildMetricsFromComparisonRecords(finisherRecs);
  }

  const totalFarms = breeder.auditedFarms + finisher.auditedFarms;
  const totalNc =
    breeder.ncCR + breeder.ncMA + breeder.ncMi + finisher.ncCR + finisher.ncMA + finisher.ncMi;

  return {
    title: rawCard.title,
    subtitle: rawCard.subtitle,
    supportsBreedSplit: true,
    breeder,
    finisher,
    totalFarms,
    hasData: totalFarms > 0 || totalNc > 0,
  };
}

function normalizeSingleCard(
  rawCard: RawComparisonCard | undefined,
  filters: GlobalFilters,
  isTimeFiltered: boolean
): NormalizedSingleComparisonCard {
  if (!rawCard) {
    return {
      supportsBreedSplit: false,
      farmCount: 0,
      ncCR: null,
      ncMA: 0,
      ncMi: 0,
      totalNc: 0,
      replyCR: null,
      replyMA: 0,
      replyMi: 0,
      avgScoreBefore: 0,
      avgScoreAfter: 0,
      hasSource: false,
      hasData: false,
    };
  }

  const records = Array.isArray(rawCard.records) ? rawCard.records : null;

  // When records array is supplied, filter client-side synchronously with week/from/to
  if (records && (isTimeFiltered || records.length > 0)) {
    const validRecords = records.filter((r) => {
      if (isTimeFiltered) return comparisonRecordMatchesTimeFilter(r, filters);
      // Still exclude Jan 1-3, 2027 records when unfiltered if they carry dates
      const dates = [
        parseLocalDate(r.auditDate),
        parseLocalDate(r.reportSentDate),
        parseLocalDate(r.date),
      ].filter((d): d is Date => d !== null);
      if (dates.length > 0 && dates.every(isIgnoredEarlyJan2027)) {
        return false;
      }
      return true;
    });

    const ncMA = validRecords.reduce((s, r) => s + toFiniteNumber(r.nc?.MA ?? r.ncMA, 0), 0);
    const ncMi = validRecords.reduce((s, r) => s + toFiniteNumber(r.nc?.Mi ?? r.ncMi, 0), 0);
    const explicitTotal = validRecords.reduce(
      (s, r) =>
        s +
        toFiniteNumber(
          r.nc?.total,
          toFiniteNumber(r.nc?.MA ?? r.ncMA, 0) + toFiniteNumber(r.nc?.Mi ?? r.ncMi, 0)
        ),
      0
    );
    const totalNc = explicitTotal > 0 ? explicitTotal : ncMA + ncMi;

    return {
      title: rawCard.title,
      subtitle: rawCard.subtitle,
      supportsBreedSplit: false,
      farmCount: validRecords.length,
      ncCR: null,
      ncMA,
      ncMi,
      totalNc,
      replyCR: null,
      replyMA: avgPositiveNumbers(validRecords.map((r) => r.replyDays?.MA ?? r.replyDaysMA)),
      replyMi: avgPositiveNumbers(validRecords.map((r) => r.replyDays?.Mi ?? r.replyDaysMi)),
      avgScoreBefore: avgPositiveNumbers(validRecords.map((r) => r.scoreBefore)),
      avgScoreAfter: avgPositiveNumbers(validRecords.map((r) => r.scoreAfter)),
      hasSource: true,
      hasData: validRecords.length > 0 || totalNc > 0,
    };
  }

  // Pre-aggregated response (no records array)
  const ncSource = rawCard.ncBreakdown || rawCard.nc || rawCard.ncCount;
  const replySource = rawCard.avgReplyDays || rawCard.replyDays;
  const ncMA = toFiniteNumber(ncSource?.MA, 0);
  const ncMi = toFiniteNumber(ncSource?.Mi, 0);
  const totalNc = toFiniteNumber(rawCard.totalNc ?? ncSource?.total, ncMA + ncMi);
  const farmCount = toFiniteNumber(
    rawCard.filteredFarmCount ?? rawCard.farmCount ?? rawCard.auditedFarms ?? rawCard.totalFarms,
    0
  );
  const replyMA = Number(toFiniteNumber(replySource?.MA, 0).toFixed(1));
  const replyMi = Number(toFiniteNumber(replySource?.Mi, 0).toFixed(1));

  return {
    title: rawCard.title,
    subtitle: rawCard.subtitle,
    supportsBreedSplit: false,
    farmCount,
    ncCR: null,
    ncMA,
    ncMi,
    totalNc,
    replyCR: null,
    replyMA,
    replyMi,
    avgScoreBefore: Number(toFiniteNumber(rawCard.avgScoreBefore, 0).toFixed(1)),
    avgScoreAfter: Number(toFiniteNumber(rawCard.avgScoreAfter, 0).toFixed(1)),
    hasSource: true,
    hasData: farmCount > 0 || totalNc > 0 || replyMA > 0 || replyMi > 0,
  };
}

export function computeFilteredQmsData(
  raw: QmsApiPayload,
  filters: GlobalFilters
): ComputedQmsData {
  const isAllFarmsTab = filters.farmGroup === 'all';
  const isTimeFiltered = hasActiveTimeFilter(filters);
  const monthMask = getActiveMonthMask(filters);

  // Unique PICs
  const picSet = new Set<string>();
  raw.annualPlan.picSummary.forEach((p) => picSet.add(cleanPicDisplay(p.pic)));
  const picList = Array.from(picSet);

  // Build farm -> region lookup from GCN
  const farmRegionMap = new Map<string, 'North' | 'Central' | 'South'>();
  raw.gcnCertificates.records.forEach((r) => {
    const reg = (r.region as 'North' | 'Central' | 'South') || 'South';
    farmRegionMap.set(normalizeText(r.farmName).toLowerCase(), reg);
  });

  const inferRegion = (farmName: string): 'North' | 'Central' | 'South' => {
    const key = normalizeText(farmName).toLowerCase();
    if (farmRegionMap.has(key)) return farmRegionMap.get(key)!;
    for (const [k, v] of farmRegionMap.entries()) {
      if (k.includes(key) || key.includes(k)) return v;
    }
    return 'South';
  };

  // Filter GCN records (100% of all regions & PICs included)
  const filteredGcnRecords = raw.gcnCertificates.records.filter((r) => {
    if (filters.farmGroup === 'breeder' && !isBreederGcn(r)) return false;
    if (filters.farmGroup === 'finisher' && !isFinisherGcn(r)) return false;
    return true;
  });

  // Compute GCN summary
  const gcnSummary: GcnSummary = isAllFarmsTab
    ? { ...raw.gcnCertificates.summary }
    : {
        totalFarms: filteredGcnRecords.length,
        validOver1Yr: filteredGcnRecords.filter((r) => r.atdb?.status === 'Còn hạn > 1 năm').length,
        expiring6to12m: filteredGcnRecords.filter(
          (r) =>
            r.atdb?.status === 'Còn hạn 6T - 1 năm' || r.attp?.status === 'Còn hạn 6T - 1 năm'
        ).length,
        expiringUnder6m: filteredGcnRecords.filter((r) => {
          const a = r.atdb?.daysLeft;
          const b = r.attp?.daysLeft;
          return (
            r.atdb?.status === 'Sắp hết hạn < 6 tháng' ||
            r.attp?.status === 'Sắp hết hạn < 6 tháng' ||
            (a !== null && a >= 0 && a < 180) ||
            (b !== null && b >= 0 && b < 180)
          );
        }).length,
        expiredCount: filteredGcnRecords.filter(
          (r) => r.atdb?.status === 'Đã hết hạn' || r.attp?.status === 'Đã hết hạn'
        ).length,
        missingCert: filteredGcnRecords.filter(
          (r) => r.atdb?.status === 'Chưa có dữ liệu' || !r.atdb?.certCode
        ).length,
        outdated6mUpdate: filteredGcnRecords.filter((r) => isOutdatedUpdate(r.updateStatus)).length,
      };

  const validAtdbOrAttp = filteredGcnRecords.filter(
    (r) =>
      r.atdb?.status === 'Còn hạn > 1 năm' ||
      r.atdb?.status === 'Còn hạn 6T - 1 năm' ||
      r.attp?.status === 'Còn hạn > 1 năm' ||
      r.attp?.status === 'Còn hạn 6T - 1 năm'
  ).length;
  const gcnValidCompliancePct =
    filteredGcnRecords.length > 0
      ? Math.round((validAtdbOrAttp / filteredGcnRecords.length) * 100)
      : 0;

  // Filter Annual Plan items (100% of all regions & PICs included)
  const filteredPlanItems = raw.annualPlan.items.filter((item) => {
    if (filters.farmGroup === 'breeder') {
      return (
        item.taskName.includes('สุกรพันธุ์') ||
        item.taskName.includes('สุกร') ||
        item.taskName.includes('Check List GSF')
      );
    }
    if (filters.farmGroup === 'finisher') {
      return (
        item.taskName.includes('สุกรขุน') ||
        item.taskName.includes('จ้างเลี้ยง') ||
        item.taskName.includes('ปลอดภัยทางด้านอาหาร') ||
        item.taskName.includes('สุกร')
      );
    }
    return true;
  });

  const monthlyPlanVsActual: MonthlyTotal[] = MONTHS_SHORT.map((month, idx) => {
    if (monthMask && !monthMask[idx]) {
      return { month, plan: 0, actual: 0 };
    }
    if (isAllFarmsTab && !monthMask && raw.annualPlan.monthlyTotals[idx]) {
      return raw.annualPlan.monthlyTotals[idx];
    }
    const planSum = filteredPlanItems.reduce((acc, it) => acc + (it.planMonths[idx] || 0), 0);
    const actualSum = filteredPlanItems.reduce((acc, it) => acc + (it.actualMonths[idx] || 0), 0);
    return {
      month,
      plan: planSum,
      actual: actualSum,
    };
  });

  const totalPlanCount = monthlyPlanVsActual.reduce((s, m) => s + m.plan, 0);
  const totalActualCount = monthlyPlanVsActual.reduce((s, m) => s + m.actual, 0);

  // Category breakdown (IQA GSF, ATDB, ATTP, VietGAP, Xét nghiệm máu/nước)
  const categoryRules = [
    {
      key: 'iqa_gsf',
      label: 'IQA GSF (Giống & Thịt)',
      match: (t: string) => t.includes('IQA GSF'),
      color: '#2563EB',
    },
    {
      key: 'atdb',
      label: 'Chứng nhận ATDB',
      match: (t: string) => t.includes('ATDB') || t.includes('ปลอดโรค'),
      color: '#0EA5E9',
    },
    {
      key: 'attp',
      label: 'Chứng nhận ATTP',
      match: (t: string) => t.includes('ATTP') || t.includes('ปลอดภัยทางด้านอาหาร'),
      color: '#6366F1',
    },
    {
      key: 'vietgap',
      label: 'Tiêu chuẩn VietGAP',
      match: (t: string) => t.includes('VietGAP'),
      color: '#10B981',
    },
    {
      key: 'lab',
      label: 'Xét nghiệm máu / nước',
      match: (t: string) => t.includes('ส่งน้ำ') || t.includes('ส่งเลือด'),
      color: '#F59E0B',
    },
  ];

  const categoryProgress: CategoryProgressItem[] = categoryRules.map((rule) => {
    const matched = filteredPlanItems.filter((i) => rule.match(i.taskName));
    const plan = matched.reduce((s, i) => {
      if (!monthMask) return s + i.totalPlan;
      return s + i.planMonths.reduce((ms, v, idx) => (monthMask[idx] ? ms + (v || 0) : ms), 0);
    }, 0);
    const actual = matched.reduce((s, i) => {
      if (!monthMask) return s + i.totalActual;
      return s + i.actualMonths.reduce((ms, v, idx) => (monthMask[idx] ? ms + (v || 0) : ms), 0);
    }, 0);
    const pct = plan > 0 ? Math.round((actual / plan) * 100) : 0;
    return {
      key: rule.key,
      label: rule.label,
      plan,
      actual,
      pct,
      color: rule.color,
    };
  });

  // PIC 12-month workload stream (100% of all 3 PICs included)
  const nhungPic = raw.annualPlan.picSummary.find((p) => p.pic.includes('Nhung'));
  const quyenPic = raw.annualPlan.picSummary.find((p) => p.pic.includes('Quyên'));
  const ladaratPic = raw.annualPlan.picSummary.find((p) => p.pic.includes('ลดารัตน์'));

  const picWorkloadMonths = MONTHS_SHORT.map((month, idx) => ({
    month,
    nhung: monthMask && !monthMask[idx] ? 0 : nhungPic?.monthlyPlan[idx] || 0,
    quyen: monthMask && !monthMask[idx] ? 0 : quyenPic?.monthlyPlan[idx] || 0,
    ladarat: monthMask && !monthMask[idx] ? 0 : ladaratPic?.monthlyPlan[idx] || 0,
  }));

  const picTotals = [
    {
      pic: 'Nguyễn Thị Hong Nhung',
      totalPlan: nhungPic?.totalPlan || 0,
      totalActual: nhungPic?.totalActual || 0,
      color: '#2563EB',
    },
    {
      pic: 'Lê Thị Thuy Quyên',
      totalPlan: quyenPic?.totalPlan || 0,
      totalActual: quyenPic?.totalActual || 0,
      color: '#06B6D4',
    },
    {
      pic: 'คุณลดารัตน์ รัตน์สันเทียะ',
      totalPlan: ladaratPic?.totalPlan || 0,
      totalActual: ladaratPic?.totalActual || 0,
      color: '#6366F1',
    },
  ];

  // Attach region and filter IQA farms by Time Filter first (for both Comparison & Tab view)
  const attachFarmRegion = (farms: FarmAuditRecord[]): FarmAuditRecord[] =>
    farms.map((f) => ({ ...f, region: f.region || inferRegion(f.farmName) }));

  const timeFilteredBreederFarms = attachFarmRegion(raw.breederFarms.farms).filter((f) =>
    farmMatchesTimeFilter(f, filters)
  );
  const timeFilteredFinisherFarms = attachFarmRegion(raw.finisherFarms.farms).filter((f) =>
    farmMatchesTimeFilter(f, filters)
  );

  const filteredBreederFarms =
    filters.farmGroup === 'finisher' ? [] : timeFilteredBreederFarms;
  const filteredFinisherFarms =
    filters.farmGroup === 'breeder' ? [] : timeFilteredFinisherFarms;
  const filteredAllFarms = [...filteredBreederFarms, ...filteredFinisherFarms];

  const totalTargetFarms = isAllFarmsTab
    ? raw.iqaSummary.totalFarms
    : filters.farmGroup === 'breeder'
    ? raw.breederFarms.kpi.totalFarms
    : raw.finisherFarms.kpi.totalFarms;

  const auditedFarmsCount = !isTimeFiltered
    ? isAllFarmsTab
      ? raw.iqaSummary.auditedFarms
      : filters.farmGroup === 'breeder'
      ? raw.breederFarms.kpi.auditedFarms
      : raw.finisherFarms.kpi.auditedFarms
    : filteredAllFarms.length;

  const remainingFarmsCount = Math.max(0, totalTargetFarms - auditedFarmsCount);

  const respondedFarmsCount = !isTimeFiltered
    ? isAllFarmsTab
      ? raw.iqaSummary.respondedFarms
      : filters.farmGroup === 'breeder'
      ? raw.breederFarms.kpi.respondedFarms
      : raw.finisherFarms.kpi.respondedFarms
    : filteredAllFarms.filter(
        (f) => f.replyDaysCR > 0 || f.replyDaysMA > 0 || f.replyDaysMi > 0 || f.reportSentDate
      ).length;

  const unrespondedFarmsCount = !isTimeFiltered
    ? isAllFarmsTab
      ? raw.iqaSummary.unrespondedFarms
      : filters.farmGroup === 'breeder'
      ? raw.breederFarms.kpi.unrespondedFarms
      : raw.finisherFarms.kpi.unrespondedFarms
    : Math.max(0, auditedFarmsCount - respondedFarmsCount);

  // Requirement 1: Strict source isolation for NC Breakdown
  // - All 45 farms (unfiltered by week/date): strictly from raw.iqaSummary.ncBreakdown (sheet "IQA รวม"), NEVER summing breeder+finisher
  // - Breeder 23 farms (unfiltered by week/date): strictly from raw.breederFarms.kpi
  // - Finisher 22 farms (unfiltered by week/date): strictly from raw.finisherFarms.kpi
  // - Time-filtered: dynamically calculated from filteredAllFarms
  let ncBreakdown: { CR: number; MA: number; Mi: number; total: number };
  if (!isTimeFiltered) {
    if (isAllFarmsTab) {
      const cr = raw.iqaSummary.ncBreakdown.CR || 0;
      const ma = raw.iqaSummary.ncBreakdown.MA || 0;
      const mi = raw.iqaSummary.ncBreakdown.Mi || 0;
      ncBreakdown = {
        CR: cr,
        MA: ma,
        Mi: mi,
        total: raw.iqaSummary.ncBreakdown.total ?? cr + ma + mi,
      };
    } else if (filters.farmGroup === 'breeder') {
      const k = raw.breederFarms.kpi;
      ncBreakdown = {
        CR: k.ncCR || 0,
        MA: k.ncMA || 0,
        Mi: k.ncMi || 0,
        total: (k.ncCR || 0) + (k.ncMA || 0) + (k.ncMi || 0),
      };
    } else {
      const k = raw.finisherFarms.kpi;
      ncBreakdown = {
        CR: k.ncCR || 0,
        MA: k.ncMA || 0,
        Mi: k.ncMi || 0,
        total: (k.ncCR || 0) + (k.ncMA || 0) + (k.ncMi || 0),
      };
    }
  } else {
    const cr = filteredAllFarms.reduce((s, f) => s + (f.nc?.CR || 0), 0);
    const ma = filteredAllFarms.reduce((s, f) => s + (f.nc?.MA || 0), 0);
    const mi = filteredAllFarms.reduce((s, f) => s + (f.nc?.Mi || 0), 0);
    const totalSum = filteredAllFarms.reduce(
      (s, f) => s + (f.nc?.total ?? (f.nc?.CR || 0) + (f.nc?.MA || 0) + (f.nc?.Mi || 0)),
      0
    );
    ncBreakdown = {
      CR: cr,
      MA: ma,
      Mi: mi,
      total: totalSum,
    };
  }

  const avgDaysCalc = (key: 'replyDaysCR' | 'replyDaysMA' | 'replyDaysMi') =>
    avgPositiveFarmField(filteredAllFarms, (f) => f[key]);

  const avgReplyDays =
    !isTimeFiltered && isAllFarmsTab
      ? raw.iqaSummary.avgReplyDays
      : {
          CR: avgDaysCalc('replyDaysCR'),
          MA: avgDaysCalc('replyDaysMA'),
          Mi: avgDaysCalc('replyDaysMi'),
        };

  const normalizeGrade = (g: string | null | undefined) => (g || '').trim().toUpperCase();
  const rawAllFarms = [...raw.breederFarms.farms, ...raw.finisherFarms.farms];

  const gradeCounts: GradeCounts = !isTimeFiltered
    ? isAllFarmsTab
      ? {
          A: raw.breederFarms.gradeCounts.A + raw.finisherFarms.gradeCounts.A,
          B: raw.breederFarms.gradeCounts.B + raw.finisherFarms.gradeCounts.B,
          C: raw.breederFarms.gradeCounts.C + raw.finisherFarms.gradeCounts.C,
          D: Math.max(
            (raw.breederFarms.gradeCounts.D || 0) + (raw.finisherFarms.gradeCounts.D || 0),
            rawAllFarms.filter((f) => normalizeGrade(f.grade) === 'D').length
          ),
          F: raw.breederFarms.gradeCounts.F + raw.finisherFarms.gradeCounts.F,
        }
      : filters.farmGroup === 'breeder'
      ? {
          A: raw.breederFarms.gradeCounts.A || 0,
          B: raw.breederFarms.gradeCounts.B || 0,
          C: raw.breederFarms.gradeCounts.C || 0,
          D: raw.breederFarms.gradeCounts.D || 0,
          F: raw.breederFarms.gradeCounts.F || 0,
        }
      : {
          A: raw.finisherFarms.gradeCounts.A || 0,
          B: raw.finisherFarms.gradeCounts.B || 0,
          C: raw.finisherFarms.gradeCounts.C || 0,
          D: raw.finisherFarms.gradeCounts.D || 0,
          F: raw.finisherFarms.gradeCounts.F || 0,
        }
    : {
        A: filteredAllFarms.filter((f) => normalizeGrade(f.grade) === 'A').length,
        B: filteredAllFarms.filter((f) => normalizeGrade(f.grade) === 'B').length,
        C: filteredAllFarms.filter((f) => normalizeGrade(f.grade) === 'C').length,
        D: filteredAllFarms.filter((f) => normalizeGrade(f.grade) === 'D').length,
        F: filteredAllFarms.filter((f) => normalizeGrade(f.grade) === 'F').length,
      };

  const onTimeReplyRate =
    auditedFarmsCount > 0 ? Math.round((respondedFarmsCount / auditedFarmsCount) * 100) : 0;

  // 10 Clauses NC aggregation
  const clauses: ClauseItem[] =
    isAllFarmsTab && !isTimeFiltered
      ? raw.iqaSummary.clauses
      : CLAUSE_TITLES.map((title, idx) => ({
          clauseNumber: idx + 1,
          title,
          ncCount: filteredAllFarms.reduce((sum, f) => sum + (f.clauses?.[idx] || 0), 0),
        }));

  // Before vs After IQA score wave series
  const beforeAfterSeries =
    filteredAllFarms.length > 0
      ? [
          ...(!isTimeFiltered ? [{ label: 'W1', before: 84, after: 91 }] : []),
          ...filteredAllFarms.map((f, i) => ({
            label: f.farmName.split(' ').slice(0, 2).join(' ') || `Trại ${i + 1}`,
            before: f.scoreBefore || 90,
            after: f.scoreAfter > 0 ? f.scoreAfter : Math.min(100, (f.scoreBefore || 90) + 6),
          })),
          { label: 'Mục tiêu', before: 90, after: 98 },
        ]
      : [
          { label: '—', before: 0, after: 0 },
        ];

  // Requirement 4: Side-by-side Breeder (Sheet 3) vs Finisher (Sheet 4) bar chart metrics
  const breederGroupMetrics = computeGroupComparisonMetrics(
    raw.breederFarms,
    timeFilteredBreederFarms,
    isTimeFiltered
  );
  const finisherGroupMetrics = computeGroupComparisonMetrics(
    raw.finisherFarms,
    timeFilteredFinisherFarms,
    isTimeFiltered
  );

  const comparisonCards: NormalizedComparisonCards = {
    concentrated: normalizeConcentratedCard(
      raw.comparisonCards?.concentrated,
      breederGroupMetrics,
      finisherGroupMetrics,
      filters,
      isTimeFiltered
    ),
    preStocking: normalizeSingleCard(
      raw.comparisonCards?.preStocking,
      filters,
      isTimeFiltered
    ),
    newIntake: normalizeSingleCard(
      raw.comparisonCards?.newIntake,
      filters,
      isTimeFiltered
    ),
  };

  const priorityAlerts = computePriorityAlerts(filteredGcnRecords, filteredAllFarms);

  return {
    isTimeFiltered,
    picList,
    filteredPlanItems,
    monthlyPlanVsActual,
    totalPlanCount,
    totalActualCount,
    categoryProgress,
    picWorkloadMonths,
    picTotals,
    filteredBreederFarms,
    filteredFinisherFarms,
    filteredAllFarms,
    totalTargetFarms,
    auditedFarmsCount,
    remainingFarmsCount,
    respondedFarmsCount,
    unrespondedFarmsCount,
    ncBreakdown,
    avgReplyDays,
    gradeCounts,
    onTimeReplyRate,
    clauses,
    beforeAfterSeries,
    breederGroupMetrics,
    finisherGroupMetrics,
    comparisonCards,
    filteredGcnRecords,
    gcnSummary,
    gcnValidCompliancePct,
    priorityAlerts,
  };
}
