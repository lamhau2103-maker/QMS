export type NavTab = 'overview' | 'annual-plan' | 'iqa-car' | 'clauses' | 'gcn';

export type FarmGroupFilter = 'all' | 'breeder' | 'finisher';
export type RegionFilter = 'all' | 'North' | 'Central' | 'South';
export type GcnStatusFilter =
  | 'all'
  | 'validOver1Yr'
  | 'expiring6to12m'
  | 'expiringUnder6m'
  | 'expiredCount'
  | 'missingCert'
  | 'outdated6mUpdate';

export interface AnnualPlanItem {
  seq: number;
  taskName: string;
  pic: string;
  note: string;
  planMonths: number[];
  actualMonths: number[];
  totalPlan: number;
  totalActual: number;
  completionRate: number;
}

export interface MonthlyTotal {
  month: string;
  plan: number;
  actual: number;
}

export interface PicSummary {
  pic: string;
  totalPlan: number;
  totalActual: number;
  monthlyPlan: number[];
}

export interface NcBreakdown {
  CR: number;
  MA: number;
  Mi: number;
  total: number;
}

export interface ClauseItem {
  clauseNumber: number;
  title: string;
  ncCount: number;
}

export interface FarmAuditRecord {
  seq: number;
  farmName: string;
  farmType: string;
  auditMode: string;
  auditDate: string | null;
  grade: string;
  nc: NcBreakdown;
  scoreBefore: number;
  scoreAfter: number;
  reportSentDate: string | null;
  replyDaysCR: number;
  replyDaysMA: number;
  replyDaysMi: number;
  clauses: number[];
  farmManager: string;
  seniorManager: string;
  farmVet: string;
  region?: 'North' | 'Central' | 'South';
}

export interface FarmGroupKpi {
  totalFarms: number;
  auditedFarms: number;
  remainingFarms: number;
  respondedFarms: number;
  unrespondedFarms: number;
  ncCR: number;
  ncMA: number;
  ncMi: number;
  avgScoreBefore: number;
  avgScoreAfter: number;
  avgReplyCR?: number;
  avgReplyMA?: number;
  avgReplyMi?: number;
}

export interface FarmGroupComparisonMetrics {
  ncCR: number;
  ncMA: number;
  ncMi: number;
  replyCR: number;
  replyMA: number;
  replyMi: number;
  avgScoreBefore: number;
  avgScoreAfter: number;
  auditedFarms: number;
}

export interface GradeCounts {
  A: number;
  B: number;
  C: number;
  D?: number;
  F: number;
}

export interface FarmGroupData {
  groupLabel: string;
  kpi: FarmGroupKpi;
  farms: FarmAuditRecord[];
  gradeCounts: GradeCounts;
}

export interface CertInfo {
  appliedDate: string | null;
  expiredDate: string | null;
  daysLeft: number | null;
  status: string;
  certCode: string;
}

export interface GcnRecord {
  farmName: string;
  farmType: string;
  region: 'North' | 'Central' | 'South' | string;
  mainPic: string;
  backupPic: string;
  atdb: CertInfo;
  attp: CertInfo;
  lastUpdated: string | null;
  updateStatus: string;
}

export interface GcnSummary {
  totalFarms: number;
  validOver1Yr: number;
  expiring6to12m: number;
  expiringUnder6m: number;
  expiredCount: number;
  missingCert: number;
  outdated6mUpdate: number;
}

export interface QmsApiPayload {
  status: string;
  updatedAt: string;
  meta: {
    title: string;
    weekly: string;
    spreadsheetUrl?: string;
  };
  annualPlan: {
    items: AnnualPlanItem[];
    monthlyTotals: MonthlyTotal[];
    picSummary: PicSummary[];
  };
  iqaSummary: {
    totalFarms: number;
    auditedFarms: number;
    remainingFarms: number;
    respondedFarms: number;
    unrespondedFarms: number;
    ncBreakdown: NcBreakdown;
    avgReplyDays: {
      CR: number;
      MA: number;
      Mi: number;
    };
    clauses: ClauseItem[];
  };
  breederFarms: FarmGroupData;
  finisherFarms: FarmGroupData;
  gcnCertificates: {
    summary: GcnSummary;
    records: GcnRecord[];
  };
}

export interface GlobalFilters {
  farmGroup: FarmGroupFilter;
  weekly: string;
  weekFilter: 'all' | number;
  dateFrom: string;
  dateTo: string;
}

export type PriorityAlertSeverity = 'overdue' | 'expiring';
export type PriorityAlertCategory = 'ATDB' | 'ATTP' | 'OUTDATED_6M' | 'CAR_LOG';

export interface PriorityAlertItem {
  id: string;
  farmName: string;
  farmType: string;
  region: string;
  severity: PriorityAlertSeverity;
  category: PriorityAlertCategory;
  expiredDate: string | null;
  daysDelta: number;
  targetTab: 'gcn' | 'iqa-car';
  targetGcnStatus?: GcnStatusFilter;
}

export interface PriorityAlertsSummary {
  items: PriorityAlertItem[];
  overdueAlertCount: number;
  expiringAlertCount: number;
  overdueFarmCount: number;
  expiringFarmCount: number;
}
