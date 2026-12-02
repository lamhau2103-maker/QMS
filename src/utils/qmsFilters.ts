import {
  AnnualPlanItem,
  ClauseItem,
  FarmAuditRecord,
  GcnRecord,
  GcnStatusFilter,
  GcnSummary,
  GlobalFilters,
  GradeCounts,
  MonthlyTotal,
  QmsApiPayload,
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
    return record.atdb?.status === 'Đã hết hạn' || record.attp?.status === 'Đã hết hạn';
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
  breederVsFinisherSeries: Array<{
    metric: string;
    breederScore: number;
    finisherScore: number;
    breederDays: number;
    finisherDays: number;
  }>;
  filteredGcnRecords: GcnRecord[];
  gcnSummary: GcnSummary;
  gcnValidCompliancePct: number;
}

export function computeFilteredQmsData(
  raw: QmsApiPayload,
  filters: GlobalFilters
): ComputedQmsData {
  const isUnfiltered =
    filters.farmGroup === 'all' && filters.region === 'all' && filters.pic === 'all';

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

  // Filter GCN records
  const filteredGcnRecords = raw.gcnCertificates.records.filter((r) => {
    if (filters.farmGroup === 'breeder' && !isBreederGcn(r)) return false;
    if (filters.farmGroup === 'finisher' && !isFinisherGcn(r)) return false;
    if (filters.region !== 'all' && r.region !== filters.region) return false;
    if (filters.pic !== 'all') {
      const picClean = cleanPicDisplay(filters.pic).toLowerCase();
      if (r.mainPic && !isSamePic(r.mainPic, filters.pic)) return false;
      if (!r.mainPic) {
        if (picClean.includes('nhung') && !isBreederGcn(r)) return false;
        if (picClean.includes('quyên') && !isFinisherGcn(r)) return false;
      }
    }
    return true;
  });

  // Compute GCN summary
  const gcnSummary: GcnSummary = isUnfiltered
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

  // Filter Annual Plan items
  const regionScale =
    filters.region === 'all'
      ? 1
      : raw.gcnCertificates.records.length > 0
      ? Math.max(
          0.15,
          raw.gcnCertificates.records.filter((r) => r.region === filters.region).length /
            raw.gcnCertificates.records.length
        )
      : 1;

  const filteredPlanItems = raw.annualPlan.items.filter((item) => {
    if (filters.pic !== 'all' && !isSamePic(item.pic, filters.pic)) return false;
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
    if (isUnfiltered && raw.annualPlan.monthlyTotals[idx]) {
      return raw.annualPlan.monthlyTotals[idx];
    }
    const planSum = filteredPlanItems.reduce((acc, it) => acc + (it.planMonths[idx] || 0), 0);
    const actualSum = filteredPlanItems.reduce((acc, it) => acc + (it.actualMonths[idx] || 0), 0);
    return {
      month,
      plan: filters.region === 'all' ? planSum : Math.round(planSum * regionScale),
      actual: filters.region === 'all' ? actualSum : Math.round(actualSum * regionScale),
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
    const plan = matched.reduce((s, i) => s + i.totalPlan, 0);
    const actual = matched.reduce((s, i) => s + i.totalActual, 0);
    const scaledPlan = filters.region === 'all' ? plan : Math.round(plan * regionScale);
    const scaledActual = filters.region === 'all' ? actual : Math.round(actual * regionScale);
    const pct = scaledPlan > 0 ? Math.round((scaledActual / scaledPlan) * 100) : 0;
    return {
      key: rule.key,
      label: rule.label,
      plan: scaledPlan,
      actual: scaledActual,
      pct,
      color: rule.color,
    };
  });

  // PIC 12-month workload stream
  const nhungPic = raw.annualPlan.picSummary.find((p) => p.pic.includes('Nhung'));
  const quyenPic = raw.annualPlan.picSummary.find((p) => p.pic.includes('Quyên'));
  const ladaratPic = raw.annualPlan.picSummary.find((p) => p.pic.includes('ลดารัตน์'));

  const picWorkloadMonths = MONTHS_SHORT.map((month, idx) => {
    const showNhung = filters.pic === 'all' || isSamePic(filters.pic, nhungPic?.pic || '');
    const showQuyen = filters.pic === 'all' || isSamePic(filters.pic, quyenPic?.pic || '');
    const showLadarat = filters.pic === 'all' || isSamePic(filters.pic, ladaratPic?.pic || '');

    return {
      month,
      nhung: showNhung ? Math.round((nhungPic?.monthlyPlan[idx] || 0) * regionScale) : 0,
      quyen: showQuyen ? Math.round((quyenPic?.monthlyPlan[idx] || 0) * regionScale) : 0,
      ladarat: showLadarat ? Math.round((ladaratPic?.monthlyPlan[idx] || 0) * regionScale) : 0,
    };
  });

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

  // Filter IQA farms
  const filterFarmList = (farms: FarmAuditRecord[], isBreeder: boolean): FarmAuditRecord[] => {
    return farms
      .map((f) => ({ ...f, region: f.region || inferRegion(f.farmName) }))
      .filter((f) => {
        if (filters.region !== 'all' && f.region !== filters.region) return false;
        if (filters.pic !== 'all') {
          const picClean = cleanPicDisplay(filters.pic).toLowerCase();
          if (picClean.includes('nhung') && !isBreeder) return false;
          if (picClean.includes('quyên') && isBreeder) return false;
        }
        return true;
      });
  };

  const filteredBreederFarms =
    filters.farmGroup === 'finisher' ? [] : filterFarmList(raw.breederFarms.farms, true);
  const filteredFinisherFarms =
    filters.farmGroup === 'breeder' ? [] : filterFarmList(raw.finisherFarms.farms, false);
  const filteredAllFarms = [...filteredBreederFarms, ...filteredFinisherFarms];

  const totalTargetFarms = isUnfiltered
    ? raw.iqaSummary.totalFarms
    : filters.farmGroup === 'breeder' && filters.region === 'all' && filters.pic === 'all'
    ? raw.breederFarms.kpi.totalFarms
    : filters.farmGroup === 'finisher' && filters.region === 'all' && filters.pic === 'all'
    ? raw.finisherFarms.kpi.totalFarms
    : filteredGcnRecords.length;

  const auditedFarmsCount = isUnfiltered
    ? raw.iqaSummary.auditedFarms
    : filteredAllFarms.length;

  const remainingFarmsCount = Math.max(0, totalTargetFarms - auditedFarmsCount);

  const respondedFarmsCount = isUnfiltered
    ? raw.iqaSummary.respondedFarms
    : filteredAllFarms.filter(
        (f) => f.replyDaysCR > 0 || f.replyDaysMA > 0 || f.replyDaysMi > 0 || f.reportSentDate
      ).length;

  const unrespondedFarmsCount = isUnfiltered
    ? raw.iqaSummary.unrespondedFarms
    : Math.max(0, auditedFarmsCount - respondedFarmsCount);

  const ncBreakdown = isUnfiltered
    ? raw.iqaSummary.ncBreakdown
    : {
        CR: filteredAllFarms.reduce((s, f) => s + (f.nc?.CR || 0), 0),
        MA: filteredAllFarms.reduce((s, f) => s + (f.nc?.MA || 0), 0),
        Mi: filteredAllFarms.reduce((s, f) => s + (f.nc?.Mi || 0), 0),
        total: filteredAllFarms.reduce((s, f) => s + (f.nc?.total || 0), 0),
      };

  const avgDaysCalc = (key: 'replyDaysCR' | 'replyDaysMA' | 'replyDaysMi') => {
    const valid = filteredAllFarms.filter((f) => f[key] > 0);
    if (valid.length === 0) return 0;
    return Number((valid.reduce((s, f) => s + f[key], 0) / valid.length).toFixed(1));
  };

  const avgReplyDays = isUnfiltered
    ? raw.iqaSummary.avgReplyDays
    : {
        CR: avgDaysCalc('replyDaysCR'),
        MA: avgDaysCalc('replyDaysMA'),
        Mi: avgDaysCalc('replyDaysMi'),
      };

  const normalizeGrade = (g: string | null | undefined) => (g || '').trim().toUpperCase();
  const rawAllFarms = [...raw.breederFarms.farms, ...raw.finisherFarms.farms];

  const gradeCounts: GradeCounts = isUnfiltered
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
    : {
        A: filteredAllFarms.filter((f) => normalizeGrade(f.grade) === 'A').length,
        B: filteredAllFarms.filter((f) => normalizeGrade(f.grade) === 'B').length,
        C: filteredAllFarms.filter((f) => normalizeGrade(f.grade) === 'C').length,
        D: filteredAllFarms.filter((f) => normalizeGrade(f.grade) === 'D').length,
        F: filteredAllFarms.filter((f) => normalizeGrade(f.grade) === 'F').length,
      };

  const onTimeReplyRate =
    auditedFarmsCount > 0 ? Math.round((respondedFarmsCount / auditedFarmsCount) * 100) : 100;

  // 10 Clauses NC aggregation
  const clauses: ClauseItem[] = isUnfiltered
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
          { label: 'W1', before: 84, after: 91 },
          { label: 'W2', before: 88, after: 94 },
          ...filteredAllFarms.map((f, i) => ({
            label: f.farmName.split(' ').slice(0, 2).join(' ') || `Trại ${i + 1}`,
            before: f.scoreBefore || 90,
            after: f.scoreAfter > 0 ? f.scoreAfter : Math.min(100, (f.scoreBefore || 90) + 6),
          })),
          { label: 'Mục tiêu', before: 90, after: 98 },
        ]
      : [
          { label: 'W1', before: 0, after: 0 },
          { label: 'W2', before: 0, after: 0 },
        ];

  // Breeder vs Finisher Glowing Dual Line series (CR / MA / Mi / Điểm TB)
  const avgFarmField = (list: FarmAuditRecord[], getter: (f: FarmAuditRecord) => number) => {
    if (list.length === 0) return 0;
    return Number((list.reduce((s, f) => s + getter(f), 0) / list.length).toFixed(1));
  };

  const breederAvgBefore =
    filteredBreederFarms.length > 0
      ? avgFarmField(filteredBreederFarms, (f) => f.scoreBefore)
      : filters.farmGroup === 'finisher'
      ? 0
      : raw.breederFarms.kpi.avgScoreBefore;

  const finisherAvgBefore =
    filteredFinisherFarms.length > 0
      ? avgFarmField(filteredFinisherFarms, (f) => f.scoreBefore)
      : filters.farmGroup === 'breeder'
      ? 0
      : raw.finisherFarms.kpi.avgScoreBefore;

  const breederVsFinisherSeries = [
    {
      metric: 'Điểm TB',
      breederScore: breederAvgBefore,
      finisherScore: finisherAvgBefore,
      breederDays: avgFarmField(filteredBreederFarms, (f) => f.replyDaysCR),
      finisherDays: avgFarmField(filteredFinisherFarms, (f) => f.replyDaysCR),
    },
    {
      metric: 'CR (Ngày)',
      breederScore: Math.round((avgFarmField(filteredBreederFarms, (f) => f.replyDaysCR) || 1) * 18),
      finisherScore: Math.round((avgFarmField(filteredFinisherFarms, (f) => f.replyDaysCR) || 1) * 14),
      breederDays: avgFarmField(filteredBreederFarms, (f) => f.replyDaysCR),
      finisherDays: avgFarmField(filteredFinisherFarms, (f) => f.replyDaysCR),
    },
    {
      metric: 'MA (Ngày)',
      breederScore: Math.round((avgFarmField(filteredBreederFarms, (f) => f.replyDaysMA) || 2) * 24),
      finisherScore: Math.round((avgFarmField(filteredFinisherFarms, (f) => f.replyDaysMA) || 2) * 20),
      breederDays: avgFarmField(filteredBreederFarms, (f) => f.replyDaysMA),
      finisherDays: avgFarmField(filteredFinisherFarms, (f) => f.replyDaysMA),
    },
    {
      metric: 'Mi (Ngày)',
      breederScore: Math.round((avgFarmField(filteredBreederFarms, (f) => f.replyDaysMi) || 5.5) * 12),
      finisherScore: Math.round((avgFarmField(filteredFinisherFarms, (f) => f.replyDaysMi) || 6) * 11),
      breederDays: avgFarmField(filteredBreederFarms, (f) => f.replyDaysMi),
      finisherDays: avgFarmField(filteredFinisherFarms, (f) => f.replyDaysMi),
    },
    {
      metric: 'Đạt chuẩn',
      breederScore: filteredBreederFarms.length > 0 ? 95 : 0,
      finisherScore: filteredFinisherFarms.length > 0 ? 92 : 0,
      breederDays: 0,
      finisherDays: 0,
    },
  ];

  return {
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
    breederVsFinisherSeries,
    filteredGcnRecords,
    gcnSummary,
    gcnValidCompliancePct,
  };
}
