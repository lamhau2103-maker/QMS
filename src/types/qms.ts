export type NavTab = 'overview' | 'outsourced' | 'annual-plan' | 'iqa-car' | 'clauses' | 'gcn';

export type OutsourcedFilter = 'all' | 'preStocking' | 'newIntake';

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

export interface ComparisonCardRecord {
  seq?: number;
  farmName?: string;
  farmType?: string;
  farmGroup?: string;
  group?: string;
  auditDate?: string | null;
  reportSentDate?: string | null;
  date?: string | null;
  week?: number | string | null;
  grade?: string;
  scoreBefore?: number;
  scoreAfter?: number;
  nc?: {
    CR?: number | null;
    MA?: number | null;
    Mi?: number | null;
    total?: number | null;
  };
  ncCR?: number | null;
  ncMA?: number | null;
  ncMi?: number | null;
  replyDays?: {
    CR?: number | null;
    MA?: number | null;
    Mi?: number | null;
  };
  replyDaysCR?: number | null;
  replyDaysMA?: number | null;
  replyDaysMi?: number | null;
}

export interface ComparisonGroupPayload {
  auditedFarms?: number;
  farmCount?: number;
  totalFarms?: number;
  ncCR?: number | null;
  ncMA?: number | null;
  ncMi?: number | null;
  nc?: {
    CR?: number | null;
    MA?: number | null;
    Mi?: number | null;
    total?: number | null;
  };
  replyCR?: number | null;
  replyMA?: number | null;
  replyMi?: number | null;
  replyDays?: {
    CR?: number | null;
    MA?: number | null;
    Mi?: number | null;
  };
  avgReplyDays?: {
    CR?: number | null;
    MA?: number | null;
    Mi?: number | null;
  };
  avgScoreBefore?: number;
  avgScoreAfter?: number;
}

export interface RawComparisonCard {
  title?: string;
  subtitle?: string;
  supportsBreedSplit?: boolean;
  hasCr?: boolean;
  filteredFarmCount?: number;
  farmCount?: number;
  auditedFarms?: number;
  totalFarms?: number;
  totalNc?: number;
  ncBreakdown?: {
    CR?: number | null;
    MA?: number | null;
    Mi?: number | null;
    total?: number | null;
  };
  nc?: {
    CR?: number | null;
    MA?: number | null;
    Mi?: number | null;
    total?: number | null;
  };
  ncCount?: {
    CR?: number | null;
    MA?: number | null;
    Mi?: number | null;
    total?: number | null;
  };
  avgReplyDays?: {
    CR?: number | null;
    MA?: number | null;
    Mi?: number | null;
  };
  replyDays?: {
    CR?: number | null;
    MA?: number | null;
    Mi?: number | null;
  };
  avgScoreBefore?: number;
  avgScoreAfter?: number;
  breeder?: ComparisonGroupPayload;
  finisher?: ComparisonGroupPayload;
  records?: ComparisonCardRecord[];
}

export interface ComparisonCardsPayload {
  concentrated?: RawComparisonCard;
  preStocking?: RawComparisonCard;
  newIntake?: RawComparisonCard;
}

export interface NormalizedConcentratedComparisonCard {
  title?: string;
  subtitle?: string;
  supportsBreedSplit: true;
  breeder: FarmGroupComparisonMetrics;
  finisher: FarmGroupComparisonMetrics;
  totalFarms: number;
  hasData: boolean;
}

export interface NormalizedSingleComparisonCard {
  title?: string;
  subtitle?: string;
  supportsBreedSplit: false;
  farmCount: number;
  ncCR: number;
  ncMA: number;
  ncMi: number;
  totalNc: number;
  replyCR: number;
  replyMA: number;
  replyMi: number;
  avgReportDays: number;
  avgReplyDaysAll: number;
  hasCrData: boolean;
  avgScoreBefore: number;
  avgScoreAfter: number;
  hasSource: boolean;
  hasData: boolean;
}

export interface NormalizedComparisonCards {
  concentrated: NormalizedConcentratedComparisonCard;
  preStocking: NormalizedSingleComparisonCard;
  newIntake: NormalizedSingleComparisonCard;
}

export interface OutsourcedLegalDocs {
  envPermit: string;
  readiness: string;
  atdb: string;
}

export interface OutsourcedFarmRecord {
  seq: number;
  sourceGroup: 'preStocking' | 'newIntake';
  farmName: string;
  ownerName: string;
  region: string;
  scale: number;
  auditDate: string | null;
  reportSentDate: string | null;
  scoreBefore: number;
  scoreAfter: number;
  nc: NcBreakdown;
  clauses: [number, number, number, number, number];
  reportDays: number;
  replyDaysMA: number;
  replyDaysMi: number;
  legalDocs: OutsourcedLegalDocs;
}

export interface OutsourcedFarmGroupKpi {
  totalFarms: number;
  auditedFarms: number;
  avgScoreBefore: number;
  avgScoreAfter: number;
  totalNC: number;
  ncCR: number;
  ncMA: number;
  ncMi: number;
  avgReportDays: number;
  avgReplyDaysMA: number;
  avgReplyDaysMi: number;
}

export interface RawOutsourcedFarmGroup {
  groupLabel?: string;
  kpi?: Partial<OutsourcedFarmGroupKpi> & Record<string, unknown>;
  farms?: Array<Record<string, unknown>>;
  records?: Array<Record<string, unknown>>;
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
  preStockingFarms?: RawOutsourcedFarmGroup;
  newIntakeFarms?: RawOutsourcedFarmGroup;
  comparisonCards?: ComparisonCardsPayload;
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
