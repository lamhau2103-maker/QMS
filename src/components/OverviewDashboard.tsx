import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowUpRight,
  Calendar as CalendarIcon,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  ShieldCheck,
} from 'lucide-react';
import { ComputedQmsData } from '../utils/qmsFilters';
import { GcnStatusFilter, GlobalFilters, NavTab } from '../types/qms';
import {
  CATEGORY_LABELS_I18N,
  CLAUSE_TITLES_I18N,
  Language,
  TRANSLATIONS,
} from '../i18n/translations';

type WidgetId = 'w1' | 'w2' | 'w3' | 'w4' | 'w5' | 'w6' | 'w7' | 'w8' | 'w9' | 'w10';

const ROW1_WEIGHTS: Record<'default' | 'w1' | 'w2' | 'w3', [number, number, number]> = {
  default: [5, 4, 3],
  w1: [7.6, 2.4, 2.0],
  w2: [2.8, 7.0, 2.2],
  w3: [3.4, 2.8, 5.8],
};

const ROW2_WEIGHTS: Record<'default' | 'w4' | 'w5' | 'w6', [number, number, number]> = {
  default: [5, 4, 3],
  w4: [7.6, 2.4, 2.0],
  w5: [2.7, 7.1, 2.2],
  w6: [3.4, 2.8, 5.8],
};

const ROW3_WEIGHTS: Record<'default' | 'w7' | 'w8' | 'w9' | 'w10', [number, number, number, number]> = {
  default: [5, 2, 2, 3],
  w7: [7.4, 1.4, 1.4, 1.8],
  w8: [3.7, 3.8, 1.8, 2.7],
  w9: [3.7, 1.8, 3.8, 2.7],
  w10: [3.0, 1.5, 1.5, 6.0],
};

interface OverviewDashboardProps {
  lang: Language;
  data: ComputedQmsData;
  filters: GlobalFilters;
  onUpdateFilter: (patch: Partial<GlobalFilters>) => void;
  onNavigateTab: (tab: NavTab, gcnStatus?: GcnStatusFilter, iqaGrade?: string) => void;
  weeklyOptions: string[];
}

interface GradeBarItem {
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  label: string;
  count: number;
  pct: number;
  gradientId: string;
  startColor: string;
  endColor: string;
  solidColor: string;
}

const GRADE_STYLE_CONFIG: Array<{
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  gradientId: string;
  startColor: string;
  endColor: string;
  solidColor: string;
}> = [
  {
    grade: 'A',
    gradientId: 'gradeAGrad',
    startColor: '#10B981',
    endColor: '#059669',
    solidColor: '#10B981',
  },
  {
    grade: 'B',
    gradientId: 'gradeBGrad',
    startColor: '#3B82F6',
    endColor: '#2563EB',
    solidColor: '#3B82F6',
  },
  {
    grade: 'C',
    gradientId: 'gradeCGrad',
    startColor: '#F59E0B',
    endColor: '#D97706',
    solidColor: '#F59E0B',
  },
  {
    grade: 'D',
    gradientId: 'gradeDGrad',
    startColor: '#F97316',
    endColor: '#EA580C',
    solidColor: '#F97316',
  },
  {
    grade: 'F',
    gradientId: 'gradeFGrad',
    startColor: '#EF4444',
    endColor: '#DC2626',
    solidColor: '#EF4444',
  },
];

function buildRoundedBarPath(
  x: number,
  y: number,
  width: number,
  height: number,
  topRadius = 10,
  bottomRadius = 4
): string {
  if (width <= 0 || height <= 0) return '';
  const scale = Math.min(1, height / (topRadius + bottomRadius));
  const tr = Math.min(width / 2, topRadius * scale);
  const br = Math.min(width / 2, bottomRadius * scale);

  return [
    `M ${x + tr},${y}`,
    `L ${x + width - tr},${y}`,
    `Q ${x + width},${y} ${x + width},${y + tr}`,
    `L ${x + width},${y + height - br}`,
    `Q ${x + width},${y + height} ${x + width - br},${y + height}`,
    `L ${x + br},${y + height}`,
    `Q ${x},${y + height} ${x},${y + height - br}`,
    `L ${x},${y + tr}`,
    `Q ${x},${y} ${x + tr},${y}`,
    'Z',
  ].join(' ');
}

const CapsuleBarShape = (props: any) => {
  const { x, y, width, height, fill } = props;
  if (!height || height <= 0) {
    return (
      <rect
        x={x}
        y={props.background?.y ? props.background.y + props.background.height - 4 : y - 4}
        width={width}
        height={4}
        rx={2}
        fill="rgba(148, 163, 184, 0.28)"
      />
    );
  }
  const r = Math.min(width / 2, height / 2, 8);
  return <rect x={x} y={y} width={width} height={height} rx={r} ry={r} fill={fill} />;
};

export const OverviewDashboard: React.FC<OverviewDashboardProps> = ({
  lang,
  data,
  filters,
  onUpdateFilter,
  onNavigateTab,
  weeklyOptions,
}) => {
  const t = TRANSLATIONS[lang].overview;
  const farmsUnit = TRANSLATIONS[lang].shell.farmsUnit;
  const clauseTitles = CLAUSE_TITLES_I18N[lang];
  const categoryLabels = CATEGORY_LABELS_I18N[lang];

  // Fluid Elastic Reflow on Hover with 180ms hoverIntent
  const [hoveredWidget, setHoveredWidget] = useState<WidgetId | null>(null);
  const hoverTimerRef = useRef<number | null>(null);
  const leaveTimerRef = useRef<number | null>(null);

  const clearHoverTimers = useCallback(() => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    if (leaveTimerRef.current !== null) {
      window.clearTimeout(leaveTimerRef.current);
      leaveTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearHoverTimers, [clearHoverTimers]);

  const handleCardEnter = useCallback(
    (id: WidgetId) => {
      clearHoverTimers();
      hoverTimerRef.current = window.setTimeout(() => {
        setHoveredWidget(id);
      }, 180);
    },
    [clearHoverTimers]
  );

  const handleCardLeave = useCallback(
    (id: WidgetId) => {
      clearHoverTimers();
      leaveTimerRef.current = window.setTimeout(() => {
        setHoveredWidget((prev) => (prev === id ? null : prev));
      }, 70);
    },
    [clearHoverTimers]
  );

  const row1Key: 'default' | 'w1' | 'w2' | 'w3' =
    hoveredWidget === 'w1' || hoveredWidget === 'w2' || hoveredWidget === 'w3'
      ? hoveredWidget
      : 'default';
  const row2Key: 'default' | 'w4' | 'w5' | 'w6' =
    hoveredWidget === 'w4' || hoveredWidget === 'w5' || hoveredWidget === 'w6'
      ? hoveredWidget
      : 'default';
  const row3Key: 'default' | 'w7' | 'w8' | 'w9' | 'w10' =
    hoveredWidget === 'w7' ||
    hoveredWidget === 'w8' ||
    hoveredWidget === 'w9' ||
    hoveredWidget === 'w10'
      ? hoveredWidget
      : 'default';

  const row1Weights = ROW1_WEIGHTS[row1Key];
  const row2Weights = ROW2_WEIGHTS[row2Key];
  const row3Weights = ROW3_WEIGHTS[row3Key];

  const elasticStyle = (grow: number, isExpanded: boolean, expandedMinH = 345): React.CSSProperties =>
    ({
      '--elastic-grow': grow,
      '--elastic-min-h': isExpanded ? `${expandedMinH}px` : '0px',
    }) as React.CSSProperties;

  // Donut Data for Widget 10
  const gcnDonutItems = useMemo(
    () => [
      {
        key: 'validOver1Yr' as GcnStatusFilter,
        name: t.w10Legend.validOver1Yr,
        fullName: t.w10LegendFull.validOver1Yr,
        value: data.gcnSummary.validOver1Yr,
        color: '#2563EB',
      },
      {
        key: 'expiring6to12m' as GcnStatusFilter,
        name: t.w10Legend.expiring6to12m,
        fullName: t.w10LegendFull.expiring6to12m,
        value: data.gcnSummary.expiring6to12m,
        color: '#06B6D4',
      },
      {
        key: 'expiringUnder6m' as GcnStatusFilter,
        name: t.w10Legend.expiringUnder6m,
        fullName: t.w10LegendFull.expiringUnder6m,
        value: data.gcnSummary.expiringUnder6m,
        color: '#F59E0B',
      },
      {
        key: 'expiredCount' as GcnStatusFilter,
        name: t.w10Legend.expiredCount,
        fullName: t.w10LegendFull.expiredCount,
        value: data.gcnSummary.expiredCount,
        color: '#EF4444',
      },
      {
        key: 'outdated6mUpdate' as GcnStatusFilter,
        name: t.w10Legend.outdated6mUpdate,
        fullName: t.w10LegendFull.outdated6mUpdate,
        value: data.gcnSummary.outdated6mUpdate,
        color: '#8B5CF6',
      },
    ],
    [data.gcnSummary, t]
  );

  // Grade vertical bar chart data in strict A -> B -> C (-> D if present) -> F order
  const gradeBarData: GradeBarItem[] = useMemo(() => {
    const hasGradeD = (data.gradeCounts.D || 0) > 0;
    const activeGrades = GRADE_STYLE_CONFIG.filter(
      (cfg) => cfg.grade !== 'D' || hasGradeD
    );
    const totalGraded = activeGrades.reduce(
      (sum, cfg) => sum + (data.gradeCounts[cfg.grade] || 0),
      0
    );

    return activeGrades.map((cfg) => {
      const count = data.gradeCounts[cfg.grade] || 0;
      const pct = totalGraded > 0 ? Math.round((count / totalGraded) * 100) : 0;
      return {
        ...cfg,
        label: `Grade ${cfg.grade}`,
        count,
        pct,
      };
    });
  }, [data.gradeCounts]);

  const gradeChartKey = useMemo(
    () =>
      `grade-${filters.farmGroup}-${filters.region}-${filters.pic}-${gradeBarData
        .map((g) => `${g.grade}${g.count}`)
        .join('-')}`,
    [filters.farmGroup, filters.region, filters.pic, gradeBarData]
  );

  // Upcoming calendar highlights from GCN & IQA
  const calendarHighlights = useMemo(() => {
    const events: Array<{ day: number; label: string; type: 'car' | 'gcn' }> = [];
    data.filteredAllFarms.forEach((f) => {
      if (f.reportSentDate) {
        const d = new Date(f.reportSentDate);
        if (!Number.isNaN(d.getTime())) {
          events.push({
            day: d.getDate(),
            label: `${lang === 'th' ? 'กำหนด CAR' : 'Hạn CAR'} ${f.farmName}`,
            type: 'car',
          });
        }
      }
    });
    data.filteredGcnRecords.forEach((g) => {
      const exp = g.atdb?.expiredDate || g.attp?.expiredDate;
      if (exp && g.atdb?.daysLeft !== null && g.atdb.daysLeft < 365) {
        const d = new Date(exp);
        if (!Number.isNaN(d.getTime())) {
          events.push({
            day: d.getDate(),
            label: `${lang === 'th' ? 'ต่ออายุ GCN' : 'Gia hạn GCN'} ${g.farmName}`,
            type: 'gcn',
          });
        }
      }
    });
    if (events.length === 0) {
      events.push(
        { day: 9, label: `${lang === 'th' ? 'กำหนด CAR ฟาร์ม' : 'Hạn CAR Trại'} PHƯỚC THIỆN`, type: 'car' },
        { day: 17, label: `${lang === 'th' ? 'กำหนด CAR ฟาร์ม' : 'Hạn CAR Trại'} VĨNH THỤ`, type: 'car' },
        { day: 21, label: lang === 'th' ? 'ต่ออายุ ATTP กลุ่มฟาร์มเช่า' : 'Gia hạn ATTP nhóm trại thuê', type: 'gcn' }
      );
    }
    return events.slice(0, 6);
  }, [data.filteredAllFarms, data.filteredGcnRecords, lang]);

  const highlightDaySet = useMemo(() => {
    const map = new Map<number, 'car' | 'gcn'>();
    calendarHighlights.forEach((e) => {
      if (!map.has(e.day)) map.set(e.day, e.type);
    });
    return map;
  }, [calendarHighlights]);

  // Translate metric labels in Breeder vs Finisher series dynamically
  const localizedBreederSeries = useMemo(
    () =>
      data.breederVsFinisherSeries.map((pt, idx) => ({
        ...pt,
        metric: t.w4Metrics[idx] || pt.metric,
      })),
    [data.breederVsFinisherSeries, t.w4Metrics]
  );

  // Peak value for Floating Callout Badge in Widget 4
  const peakBreederScore = useMemo(() => {
    return localizedBreederSeries.reduce(
      (best, cur) => (cur.breederScore > best.breederScore ? cur : best),
      localizedBreederSeries[0]
    );
  }, [localizedBreederSeries]);

  // Clause chart short labels
  const clauseChartData = useMemo(
    () =>
      data.clauses.map((c, idx) => ({
        short: `${t.w5ClausePrefix} ${c.clauseNumber}`,
        fullTitle: clauseTitles[idx] || c.title,
        ncCount: c.ncCount,
      })),
    [data.clauses, clauseTitles, t.w5ClausePrefix]
  );

  // Monthly totals for PIC stream chart expanded labels
  const picWorkloadWithTotal = useMemo(
    () =>
      data.picWorkloadMonths.map((m) => ({
        ...m,
        total: m.nhung + m.quyen + m.ladarat,
      })),
    [data.picWorkloadMonths]
  );

  // Radial burst rays for Widget 8
  const burstRays = useMemo(() => Array.from({ length: 36 }, (_, i) => i * 10), []);
  const planCompletionPct =
    data.totalPlanCount > 0 ? Math.round((data.totalActualCount / data.totalPlanCount) * 100) : 0;

  const isW1Expanded = hoveredWidget === 'w1';
  const isW2Expanded = hoveredWidget === 'w2';
  const isW3Expanded = hoveredWidget === 'w3';
  const isW4Expanded = hoveredWidget === 'w4';
  const isW5Expanded = hoveredWidget === 'w5';
  const isW6Expanded = hoveredWidget === 'w6';
  const isW7Expanded = hoveredWidget === 'w7';
  const isW8Expanded = hoveredWidget === 'w8';
  const isW9Expanded = hoveredWidget === 'w9';
  const isW10Expanded = hoveredWidget === 'w10';

  return (
    <div className="space-y-5">
      {/* =================================================================
          ROW 1 (3 WIDGETS): Annual Plan | IQA Before/After | Quick Control & Calendar
      ================================================================== */}
      <div className="elastic-row">
        {/* Widget 1: Plan vs Actual Area Chart + Category Progress */}
        <section
          onMouseEnter={() => handleCardEnter('w1')}
          onMouseLeave={() => handleCardLeave('w1')}
          style={elasticStyle(row1Weights[0], isW1Expanded, 355)}
          className={`elastic-card glass-card rounded-3xl p-5 flex flex-col justify-between ${
            isW1Expanded ? 'elastic-card-expanded' : ''
          }`}
        >
          <div className="flex items-start justify-between gap-3 mb-3">
            <div className="min-w-0">
              <h2 className="font-display text-[15px] font-bold text-slate-900">{t.w1Title}</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {t.w1SubPrefix}{' '}
                <span className="font-mono-num font-semibold text-blue-600">{data.totalPlanCount}</span>{' '}
                {t.w1SubMid}{' '}
                <span className="font-mono-num font-semibold text-emerald-600">{data.totalActualCount}</span>{' '}
                ({planCompletionPct}%)
              </p>
            </div>
            <button
              onClick={() => onNavigateTab('annual-plan')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{t.detailBtn}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center flex-1 min-w-0">
            {/* 12-Month Area Line Chart */}
            <div
              className="sm:col-span-7 min-w-0 transition-all duration-[450ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{ height: isW1Expanded ? 250 : 205 }}
            >
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={data.monthlyPlanVsActual}
                  margin={{ top: isW1Expanded ? 20 : 8, right: 10, left: -24, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="planAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563EB" stopOpacity={0.34} />
                      <stop offset="95%" stopColor="#2563EB" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="actualAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.38} />
                      <stop offset="95%" stopColor="#06B6D4" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,0.22)" />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: isW1Expanded ? 11 : 10, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'rgba(255,255,255,0.94)',
                      borderRadius: '14px',
                      border: '1px solid rgba(226,232,240,0.9)',
                      fontSize: '12px',
                      boxShadow: '0 10px 25px rgba(15,23,42,0.1)',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="plan"
                    name={t.w1PlanName}
                    stroke="#2563EB"
                    strokeWidth={2.4}
                    fillOpacity={1}
                    fill="url(#planAreaGrad)"
                  >
                    {isW1Expanded && (
                      <LabelList
                        dataKey="plan"
                        position="top"
                        fill="#1D4ED8"
                        fontSize={10}
                        fontWeight={700}
                      />
                    )}
                  </Area>
                  <Area
                    type="monotone"
                    dataKey="actual"
                    name={t.w1ActualName}
                    stroke="#06B6D4"
                    strokeWidth={2.2}
                    fillOpacity={1}
                    fill="url(#actualAreaGrad)"
                  >
                    {isW1Expanded && (
                      <LabelList
                        dataKey="actual"
                        position="bottom"
                        fill="#0891B2"
                        fontSize={10}
                        fontWeight={700}
                      />
                    )}
                  </Area>
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Category Progress List */}
            <div className="sm:col-span-5 space-y-2.5 min-w-0">
              {data.categoryProgress.map((cat) => {
                const label =
                  categoryLabels[cat.key as keyof typeof categoryLabels] || cat.label;
                return (
                  <div key={cat.key} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span
                        className={`font-medium text-slate-700 ${
                          isW1Expanded ? 'whitespace-normal leading-tight' : 'truncate pr-1'
                        }`}
                      >
                        {label}
                      </span>
                      <span className="font-mono-num font-bold text-slate-800 shrink-0">
                        {cat.pct}%{' '}
                        <span className="text-slate-400 font-normal">
                          ({cat.actual}/{cat.plan})
                        </span>
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-200/70 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.max(cat.pct, cat.plan > 0 ? 4 : 0)}%`,
                          backgroundColor: cat.color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Widget 2: Dual Smooth Area Chart (Before vs After) + 2 KPI Floating Tiles */}
        <section
          onMouseEnter={() => handleCardEnter('w2')}
          onMouseLeave={() => handleCardLeave('w2')}
          style={elasticStyle(row1Weights[1], isW2Expanded, 355)}
          className={`elastic-card glass-card rounded-3xl p-5 flex flex-col justify-between ${
            isW2Expanded ? 'elastic-card-expanded' : ''
          }`}
        >
          <div className="flex items-start justify-between gap-2 mb-3">
            <div className="min-w-0">
              <h2 className="font-display text-[15px] font-bold text-slate-900">{t.w2Title}</h2>
              <p className="text-xs text-slate-500 mt-0.5">{t.w2Sub}</p>
            </div>
            <button
              onClick={() => onNavigateTab('iqa-car')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>IQA</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center flex-1 min-w-0">
            <div
              className="sm:col-span-7 min-w-0 transition-all duration-[450ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{ height: isW2Expanded ? 245 : 200 }}
            >
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={data.beforeAfterSeries}
                  margin={{ top: isW2Expanded ? 22 : 10, right: 10, left: -24, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="beforeGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366F1" stopOpacity={0.34} />
                      <stop offset="95%" stopColor="#6366F1" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="afterGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.36} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,0.2)" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: isW2Expanded ? 11 : 10, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis domain={[0, 108]} tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'rgba(255,255,255,0.95)',
                      borderRadius: '12px',
                      border: '1px solid rgba(226,232,240,0.9)',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="before"
                    name={t.w2Before}
                    stroke="#6366F1"
                    strokeWidth={2.3}
                    fill="url(#beforeGrad)"
                  >
                    {isW2Expanded && (
                      <LabelList
                        dataKey="before"
                        position="bottom"
                        fill="#4F46E5"
                        fontSize={10}
                        fontWeight={700}
                      />
                    )}
                  </Area>
                  <Area
                    type="monotone"
                    dataKey="after"
                    name={t.w2After}
                    stroke="#10B981"
                    strokeWidth={2.3}
                    fill="url(#afterGrad)"
                  >
                    {isW2Expanded && (
                      <LabelList
                        dataKey="after"
                        position="top"
                        fill="#059669"
                        fontSize={10.5}
                        fontWeight={700}
                      />
                    )}
                  </Area>
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* 2 Right KPI Cards */}
            <div className="sm:col-span-5 flex flex-col gap-3 min-w-0">
              <div className="rounded-2xl bg-gradient-to-br from-blue-50 via-white to-sky-50/80 border border-white p-3.5 shadow-[0_12px_26px_-8px_rgba(37,99,235,0.2),inset_0_2px_2px_rgba(255,255,255,1)]">
                <div className="flex items-center justify-between text-blue-600 mb-1 gap-1">
                  <span className="text-[11px] font-semibold text-slate-600 truncate">{t.auditedFarms}</span>
                  <ClipboardCheck className="w-4 h-4 shrink-0" />
                </div>
                <div className="font-mono-num text-2xl font-extrabold text-slate-900">
                  {data.auditedFarmsCount}
                  <span className="text-sm font-semibold text-slate-400"> / {data.totalTargetFarms}</span>
                </div>
                <div className="mt-1 text-[11px] text-slate-500">
                  {t.remaining}{' '}
                  <span className="font-mono-num font-semibold text-slate-700">{data.remainingFarmsCount}</span>{' '}
                  {farmsUnit}
                </div>
              </div>

              <div className="rounded-2xl bg-gradient-to-br from-amber-50 via-white to-orange-50/70 border border-white p-3.5 shadow-[0_12px_26px_-8px_rgba(217,119,6,0.18),inset_0_2px_2px_rgba(255,255,255,1)]">
                <div className="flex items-center justify-between text-amber-600 mb-1 gap-1">
                  <span className="text-[11px] font-semibold text-slate-600 truncate">{t.unrespondedCar}</span>
                  <Clock className="w-4 h-4 shrink-0" />
                </div>
                <div className="font-mono-num text-2xl font-extrabold text-slate-900">
                  {data.unrespondedFarmsCount}
                  <span className="text-xs font-medium text-slate-500 ml-1">{farmsUnit}</span>
                </div>
                <div className="mt-1 text-[11px] text-emerald-700 font-medium">
                  {t.responded}: <span className="font-mono-num font-bold">{data.respondedFarmsCount}</span> {farmsUnit}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Widget 3: Quick Control Filter + Calendar + Reminder */}
        <section
          onMouseEnter={() => handleCardEnter('w3')}
          onMouseLeave={() => handleCardLeave('w3')}
          style={elasticStyle(row1Weights[2], isW3Expanded, 355)}
          className={`elastic-card glass-card rounded-3xl p-5 flex flex-col justify-between gap-3 ${
            isW3Expanded ? 'elastic-card-expanded' : ''
          }`}
        >
          {/* Top Quick Filters */}
          <div className="flex items-center gap-2 min-w-0">
            <select
              value={filters.weekly}
              onChange={(e) => onUpdateFilter({ weekly: e.target.value })}
              aria-label="Weekly selector"
              className="flex-1 min-w-0 h-9 px-2.5 rounded-xl bg-white/80 border border-slate-200/80 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            >
              {weeklyOptions.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>

            <select
              value={filters.pic}
              onChange={(e) => onUpdateFilter({ pic: e.target.value })}
              aria-label={t.w3AllPic}
              className="flex-1 min-w-0 h-9 px-2.5 rounded-xl bg-white/80 border border-slate-200/80 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/30 truncate"
            >
              <option value="all">{t.w3AllPic}</option>
              {data.picList.map((pic) => (
                <option key={pic} value={pic}>
                  {pic}
                </option>
              ))}
            </select>
          </div>

          {/* Mini Monthly Calendar */}
          <div className="rounded-2xl bg-white/60 border border-white/80 p-3">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 min-w-0">
                <CalendarIcon className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span className="truncate">{t.w3CalendarTitle}</span>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-slate-400 mb-1">
              {t.w3Days.map((d) => (
                <span key={d}>{d}</span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-mono-num">
              {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => {
                const eventType = highlightDaySet.get(day);
                return (
                  <div
                    key={day}
                    title={
                      calendarHighlights.find((e) => e.day === day)?.label || `${day}/01/2027`
                    }
                    className={`h-6 rounded-lg flex items-center justify-center transition-colors ${
                      eventType === 'car'
                        ? 'bg-blue-600 text-white font-bold shadow-sm'
                        : eventType === 'gcn'
                        ? 'bg-amber-500 text-white font-bold shadow-sm'
                        : 'text-slate-600 hover:bg-slate-200/60'
                    }`}
                  >
                    {day}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Prominent Reminder Card */}
          <div className="rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 p-3.5 text-white shadow-md">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-blue-100 truncate">{t.w3PriorityReminder}</span>
              <span className="text-[11px] font-mono-num text-blue-100 shrink-0">
                {data.gcnSummary.expiredCount + data.gcnSummary.outdated6mUpdate} {t.w3Alerts}
              </span>
            </div>
            <p className="mt-1 text-xs font-medium leading-snug text-white">
              {calendarHighlights[0]?.label} · {t.w3ReminderSuffix} {data.gcnSummary.outdated6mUpdate}{' '}
              {t.w3ReminderTail}
            </p>
            {isW3Expanded && calendarHighlights.length > 1 && (
              <div className="mt-2 pt-2 border-t border-white/20 space-y-1">
                {calendarHighlights.slice(1, 3).map((ev, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-[11px] text-blue-100">
                    <span className="px-1.5 py-0.5 rounded bg-white/15 font-mono-num font-bold text-white">
                      {ev.day}/01
                    </span>
                    <span className="truncate">{ev.label}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* =================================================================
          ROW 2 (3 WIDGETS): Cobalt Glowing Dual Line | 3-Step & 10 Clauses | NC & Grade Bar Chart
      ================================================================== */}
      <div className="elastic-row">
        {/* Widget 4: Cobalt Gradient Card - Glowing Dual Line Chart Breeder vs Finisher */}
        <section
          onMouseEnter={() => handleCardEnter('w4')}
          onMouseLeave={() => handleCardLeave('w4')}
          style={elasticStyle(row2Weights[0], isW4Expanded, 395)}
          className={`elastic-card cobalt-card rounded-3xl p-5 text-white flex flex-col justify-between relative ${
            isW4Expanded ? 'elastic-card-expanded' : ''
          }`}
        >
          <div className="flex items-start justify-between gap-3 mb-3 relative z-10">
            <div className="min-w-0">
              <h2 className="font-display text-[15px] font-bold text-white">{t.w4Title}</h2>
              <p className="text-xs text-blue-100/85 mt-0.5">{t.w4Sub}</p>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-3 text-[11px] font-medium text-blue-100 shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 bg-cyan-300 inline-block" />{' '}
                {isW4Expanded ? t.w4BreederFull : t.w4BreederShort}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 bg-amber-300 inline-block" />{' '}
                {isW4Expanded ? t.w4FinisherFull : t.w4FinisherShort}
              </span>
            </div>
          </div>

          {/* Floating Callout Badge at Peak */}
          <div
            className="relative flex-1 transition-all duration-[450ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ minHeight: isW4Expanded ? 265 : 220 }}
          >
            <div className="absolute top-1.5 right-3 z-20 rounded-2xl bg-white/95 text-slate-900 px-3 py-1.5 shadow-lg border border-white flex items-center gap-2.5">
              <div>
                <div className="text-[10px] font-semibold text-slate-500">{t.w4PeakLabel}</div>
                <div className="font-mono-num text-sm font-extrabold text-blue-700">
                  {peakBreederScore?.breederScore ?? 0} {t.w4ScoreUnit}
                </div>
              </div>
              <div className="h-6 w-px bg-slate-200" />
              <div>
                <div className="text-[10px] font-semibold text-slate-500">{t.w4AvgReplyLabel}</div>
                <div className="font-mono-num text-xs font-bold text-slate-800">
                  {data.avgReplyDays.CR}d / {data.avgReplyDays.MA}d / {data.avgReplyDays.Mi}d
                </div>
              </div>
            </div>

            <ResponsiveContainer width="100%" height={isW4Expanded ? 265 : 225}>
              <LineChart
                data={localizedBreederSeries}
                margin={{ top: isW4Expanded ? 36 : 28, right: 18, left: -18, bottom: 4 }}
              >
                <defs>
                  <filter id="glowCyan" x="-20%" y="-20%" width="140%" height="140%">
                    <feGaussianBlur stdDeviation="3.5" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.14)" />
                <XAxis
                  dataKey="metric"
                  tick={{ fontSize: isW4Expanded ? 11.5 : 11, fill: 'rgba(239,246,255,0.9)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: 'rgba(239,246,255,0.75)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(15, 23, 42, 0.92)',
                    border: '1px solid rgba(255,255,255,0.2)',
                    borderRadius: '12px',
                    color: '#fff',
                    fontSize: '12px',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="breederScore"
                  name={t.w4BreederFull}
                  stroke="#67E8F9"
                  strokeWidth={3}
                  dot={{ r: isW4Expanded ? 5 : 4, fill: '#67E8F9', strokeWidth: 2, stroke: '#1D63ED' }}
                  activeDot={{ r: 6 }}
                  filter="url(#glowCyan)"
                >
                  {isW4Expanded && (
                    <LabelList
                      dataKey="breederScore"
                      position="top"
                      fill="#A5F3FC"
                      fontSize={11}
                      fontWeight={700}
                      offset={8}
                    />
                  )}
                </Line>
                <Line
                  type="monotone"
                  dataKey="finisherScore"
                  name={t.w4FinisherFull}
                  stroke="#FCD34D"
                  strokeWidth={2.8}
                  dot={{ r: isW4Expanded ? 4.5 : 4, fill: '#FCD34D', strokeWidth: 2, stroke: '#1D63ED' }}
                  activeDot={{ r: 6 }}
                >
                  {isW4Expanded && (
                    <LabelList
                      dataKey="finisherScore"
                      position="bottom"
                      fill="#FDE68A"
                      fontSize={10.5}
                      fontWeight={700}
                      offset={8}
                    />
                  )}
                </Line>
              </LineChart>
            </ResponsiveContainer>
          </div>

          {isW4Expanded && (
            <div className="mt-2 pt-2.5 border-t border-white/15 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-mono-num">
              <div className="rounded-xl bg-white/10 px-3 py-1.5 flex items-center justify-between gap-2">
                <span className="text-cyan-200 font-semibold">{t.w4BreederShort} · {t.w4ExpandedReplyLabel}:</span>
                <span className="font-bold text-white">
                  CR {localizedBreederSeries[1]?.breederDays ?? 0}d · MA {localizedBreederSeries[2]?.breederDays ?? 0}d · Mi{' '}
                  {localizedBreederSeries[3]?.breederDays ?? 0}d
                </span>
              </div>
              <div className="rounded-xl bg-white/10 px-3 py-1.5 flex items-center justify-between gap-2">
                <span className="text-amber-200 font-semibold">{t.w4FinisherShort} · {t.w4ExpandedReplyLabel}:</span>
                <span className="font-bold text-white">
                  CR {localizedBreederSeries[1]?.finisherDays ?? 0}d · MA {localizedBreederSeries[2]?.finisherDays ?? 0}d · Mi{' '}
                  {localizedBreederSeries[3]?.finisherDays ?? 0}d
                </span>
              </div>
            </div>
          )}
        </section>

        {/* Widget 5: 3-Step Control Bar + NC Table + 10 Clauses Capsule Bar Chart */}
        <section
          onMouseEnter={() => handleCardEnter('w5')}
          onMouseLeave={() => handleCardLeave('w5')}
          style={elasticStyle(row2Weights[1], isW5Expanded, 415)}
          className={`elastic-card glass-card rounded-3xl p-5 flex flex-col justify-between gap-3 ${
            isW5Expanded ? 'elastic-card-expanded' : ''
          }`}
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <h2 className="font-display text-[15px] font-bold text-slate-900 truncate">{t.w5Title}</h2>
              <button
                onClick={() => onNavigateTab('clauses')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{t.w5AnalyzeBtn}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* 3-Step Progress Bar */}
            <div className="grid grid-cols-3 gap-2 mb-3">
              {[
                { step: t.w5Steps[0], val: `${data.auditedFarmsCount} ${farmsUnit}`, done: true },
                {
                  step: t.w5Steps[1],
                  val: `${data.respondedFarmsCount} ${farmsUnit}`,
                  done: data.respondedFarmsCount > 0,
                },
                {
                  step: t.w5Steps[2],
                  val: `${data.gradeCounts.A + data.gradeCounts.B} ${farmsUnit}`,
                  done: data.gradeCounts.A > 0,
                },
              ].map((s, idx) => (
                <div
                  key={idx}
                  className={`rounded-xl px-2.5 py-2 border text-left min-w-0 ${
                    s.done
                      ? 'bg-blue-50/80 border-blue-200/80 text-blue-900'
                      : 'bg-slate-50/70 border-slate-200/70 text-slate-600'
                  }`}
                >
                  <div className="text-[10px] font-semibold truncate">{s.step}</div>
                  <div className="font-mono-num text-xs font-bold mt-0.5 truncate">{s.val}</div>
                </div>
              ))}
            </div>

            {/* NC Summary Strip (CR / MA / Mi) */}
            <div className="grid grid-cols-3 gap-2 text-center rounded-2xl juicy-tile py-2 px-3">
              <div className="min-w-0">
                <div className="text-[10px] font-semibold text-rose-600 truncate">Critical (CR)</div>
                <div className="font-mono-num text-sm font-extrabold text-slate-900">{data.ncBreakdown.CR}</div>
              </div>
              <div className="border-x border-slate-200/70 min-w-0">
                <div className="text-[10px] font-semibold text-amber-600 truncate">Major (MA)</div>
                <div className="font-mono-num text-sm font-extrabold text-slate-900">{data.ncBreakdown.MA}</div>
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-semibold text-sky-600 truncate">Minor (Mi)</div>
                <div className="font-mono-num text-sm font-extrabold text-slate-900">{data.ncBreakdown.Mi}</div>
              </div>
            </div>
          </div>

          {/* 10 Clauses Capsule Bar Chart */}
          <div
            className="mt-1 w-full transition-all duration-[450ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ height: isW5Expanded ? 245 : 148 }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={clauseChartData}
                margin={{
                  top: isW5Expanded ? 22 : 6,
                  right: isW5Expanded ? 10 : 4,
                  left: -24,
                  bottom: isW5Expanded ? 6 : 0,
                }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,0.18)" />
                <XAxis
                  dataKey={isW5Expanded ? 'fullTitle' : 'short'}
                  axisLine={false}
                  tickLine={false}
                  interval={0}
                  height={isW5Expanded ? 92 : 24}
                  tick={
                    isW5Expanded
                      ? (tickProps: any) => {
                          const { x, y, payload } = tickProps;
                          const label = String(payload?.value || '');
                          const words = label.split(' ');
                          let line1 = label;
                          let line2 = '';
                          if (label.length > 20 && words.length > 2) {
                            const mid = Math.ceil(words.length / 2);
                            line1 = words.slice(0, mid).join(' ');
                            line2 = words.slice(mid).join(' ');
                          }
                          return (
                            <g transform={`translate(${x},${y})`}>
                              <text
                                x={0}
                                y={0}
                                dy={9}
                                textAnchor="end"
                                fill="#334155"
                                fontSize={9}
                                fontWeight={600}
                                transform="rotate(-24)"
                              >
                                <tspan x={0} dy={0}>
                                  {line1}
                                </tspan>
                                {line2 && (
                                  <tspan x={0} dy={10.5}>
                                    {line2}
                                  </tspan>
                                )}
                              </text>
                            </g>
                          );
                        }
                      : { fontSize: 9.5, fill: '#64748B' }
                  }
                />
                <YAxis tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(value: any) => [`${value} ${t.w5NcUnit}`, t.w5CountLabel]}
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.fullTitle || ''}
                  contentStyle={{
                    backgroundColor: 'rgba(255,255,255,0.96)',
                    borderRadius: '12px',
                    border: '1px solid rgba(226,232,240,0.9)',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="ncCount" barSize={isW5Expanded ? 22 : 14} shape={<CapsuleBarShape />}>
                  {clauseChartData.map((entry, idx) => (
                    <Cell
                      key={entry.short}
                      fill={idx === 3 || idx === 2 || idx === 8 ? '#2563EB' : '#60A5FA'}
                    />
                  ))}
                  {isW5Expanded && (
                    <LabelList
                      dataKey="ncCount"
                      position="top"
                      fill="#1E293B"
                      fontSize={11}
                      fontWeight={800}
                    />
                  )}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Widget 6: 2 Aggregate Metrics + Vertical Grade Bar Chart (A -> B -> C -> [D] -> F) */}
        <section
          onMouseEnter={() => handleCardEnter('w6')}
          onMouseLeave={() => handleCardLeave('w6')}
          style={elasticStyle(row2Weights[2], isW6Expanded, 395)}
          className={`elastic-card glass-card rounded-3xl p-5 flex flex-col justify-between gap-3 ${
            isW6Expanded ? 'elastic-card-expanded' : ''
          }`}
        >
          <div>
            <h2 className="font-display text-[15px] font-bold text-slate-900">{t.w6Title}</h2>
            <p className="text-xs text-slate-500 mt-0.5">{t.w6Sub}</p>
          </div>

          {/* 2 Top Aggregate Numbers */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl juicy-tile p-3">
              <div className="text-[11px] font-medium text-slate-500">{t.w6TotalNc}</div>
              <div className="font-mono-num text-2xl font-extrabold text-slate-900 mt-0.5">
                {data.ncBreakdown.total}
              </div>
              <div className="text-[10px] text-rose-600 font-semibold mt-0.5">CR + MA + Mi</div>
            </div>
            <div className="rounded-2xl juicy-tile p-3">
              <div className="text-[11px] font-medium text-slate-500">{t.w6OnTimeRate}</div>
              <div className="font-mono-num text-2xl font-extrabold text-emerald-600 mt-0.5">
                {data.onTimeReplyRate}%
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">CAR Log IQA</div>
            </div>
          </div>

          {/* Vertical Bar Chart for Grade A -> B -> C (-> D) -> F */}
          <div
            className="flex-1 w-full pt-1 transition-all duration-[450ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ minHeight: isW6Expanded ? 248 : 210 }}
          >
            <ResponsiveContainer width="100%" height={isW6Expanded ? 248 : 212}>
              <BarChart
                key={gradeChartKey}
                data={gradeBarData}
                margin={{ top: 24, right: 4, left: 4, bottom: 30 }}
                barCategoryGap="24%"
                onClick={(state) => {
                  if (typeof state?.activeLabel === 'string') {
                    const matched = gradeBarData.find((g) => g.label === state.activeLabel);
                    if (matched) {
                      onNavigateTab('iqa-car', undefined, matched.grade);
                      return;
                    }
                  }
                  const idx = Number(state?.activeTooltipIndex);
                  if (!Number.isNaN(idx) && gradeBarData[idx]) {
                    onNavigateTab('iqa-car', undefined, gradeBarData[idx].grade);
                  }
                }}
              >
                <defs>
                  {gradeBarData.map((item) => (
                    <linearGradient
                      key={item.gradientId}
                      id={item.gradientId}
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop offset="0%" stopColor={item.startColor} />
                      <stop offset="100%" stopColor={item.endColor} />
                    </linearGradient>
                  ))}
                </defs>

                <YAxis hide domain={[0, 100]} />

                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  interval={0}
                  height={36}
                  tick={(tickProps: any) => {
                    const { x, y, payload } = tickProps;
                    const item = gradeBarData.find((g) => g.label === payload?.value);
                    return (
                      <g
                        transform={`translate(${x},${y})`}
                        className="cursor-pointer group"
                        onClick={() => {
                          if (item) onNavigateTab('iqa-car', undefined, item.grade);
                        }}
                      >
                        <text
                          x={0}
                          y={11}
                          textAnchor="middle"
                          fill="#1E293B"
                          fontSize={11}
                          fontWeight={700}
                        >
                          {payload?.value}
                        </text>
                        <text
                          x={0}
                          y={24}
                          textAnchor="middle"
                          fill="#64748B"
                          fontSize={10}
                          fontWeight={600}
                          className="font-mono-num"
                        >
                          {item ? `${item.count} ${farmsUnit}` : ''}
                        </text>
                      </g>
                    );
                  }}
                />

                <Tooltip
                  cursor={{ fill: 'rgba(59, 130, 246, 0.06)', radius: 10 }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const item = payload[0]?.payload as GradeBarItem | undefined;
                    if (!item) return null;
                    return (
                      <div className="rounded-xl bg-white/95 backdrop-blur-md border border-slate-200/90 px-3 py-2 shadow-lg text-xs">
                        <div className="flex items-center gap-2 font-bold text-slate-900">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: item.solidColor }}
                          />
                          <span>{item.label}</span>
                        </div>
                        <div className="mt-1 flex items-baseline gap-2 font-mono-num">
                          <span className="text-sm font-extrabold text-slate-900">{item.pct}%</span>
                          <span className="text-slate-600 font-semibold">
                            ({item.count} {farmsUnit})
                          </span>
                        </div>
                        <div className="mt-1 text-[10px] font-medium text-blue-600">
                          {t.w6ClickHint}
                        </div>
                      </div>
                    );
                  }}
                />

                <Bar
                  dataKey="pct"
                  maxBarSize={isW6Expanded ? 56 : 42}
                  isAnimationActive
                  animationDuration={750}
                  animationEasing="ease-out"
                  className="cursor-pointer"
                  background={(bgProps: any) => {
                    const d = buildRoundedBarPath(
                      bgProps.x,
                      bgProps.y,
                      bgProps.width,
                      bgProps.height,
                      10,
                      4
                    );
                    if (!d) return <g />;
                    const item = gradeBarData[bgProps.index];
                    return (
                      <path
                        d={d}
                        fill="rgba(148, 163, 184, 0.14)"
                        className="cursor-pointer transition-opacity hover:opacity-80"
                        onClick={() => {
                          if (item) onNavigateTab('iqa-car', undefined, item.grade);
                        }}
                      />
                    );
                  }}
                  shape={(barProps: any) => {
                    const { x, y, width, height, fill, payload } = barProps;
                    if (!height || height <= 0) return <g />;
                    const d = buildRoundedBarPath(x, y, width, height, 10, 4);
                    if (!d) return <g />;
                    return (
                      <g
                        className="cursor-pointer"
                        onClick={() => {
                          if (payload?.grade) {
                            onNavigateTab('iqa-car', undefined, payload.grade);
                          }
                        }}
                      >
                        <path d={d} fill={fill} />
                        {height >= 14 && (
                          <path
                            d={buildRoundedBarPath(
                              x + 2,
                              y + 1.5,
                              Math.max(0, width - 4),
                              Math.min(10, height * 0.35),
                              8,
                              3
                            )}
                            fill="rgba(255, 255, 255, 0.24)"
                          />
                        )}
                      </g>
                    );
                  }}
                >
                  {gradeBarData.map((entry) => (
                    <Cell key={entry.grade} fill={`url(#${entry.gradientId})`} />
                  ))}
                  <LabelList
                    dataKey="pct"
                    content={(labelProps: any) => {
                      const { x, y, width, index } = labelProps;
                      const item = typeof index === 'number' ? gradeBarData[index] : undefined;
                      if (!item || typeof x !== 'number' || typeof y !== 'number' || typeof width !== 'number') {
                        return null;
                      }
                      const cx = x + width / 2;
                      return (
                        <text
                          x={cx}
                          y={y - 8}
                          textAnchor="middle"
                          fill="#0F172A"
                          fontSize={12}
                          fontWeight={800}
                          className="font-mono-num pointer-events-none"
                        >
                          {item.pct}%
                        </text>
                      );
                    }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          {isW6Expanded && (
            <div className="text-center text-[11px] font-semibold text-blue-600 bg-blue-50/75 border border-blue-200/70 rounded-xl py-1.5 px-3">
              {t.w6ClickHint}
            </div>
          )}
        </section>
      </div>

      {/* =================================================================
          ROW 3 (4 WIDGETS): PIC Stream Chart | Radial Burst | Cobalt Liquid Ring | GCN Donut
      ================================================================== */}
      <div className="elastic-row elastic-row-4">
        {/* Widget 7: Multi-layer Stream / Spline Chart by 3 PICs */}
        <section
          onMouseEnter={() => handleCardEnter('w7')}
          onMouseLeave={() => handleCardLeave('w7')}
          style={elasticStyle(row3Weights[0], isW7Expanded, 330)}
          className={`elastic-card md:col-span-2 glass-card rounded-3xl p-5 flex flex-col justify-between ${
            isW7Expanded ? 'elastic-card-expanded' : ''
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
            <div className="min-w-0">
              <h2 className="font-display text-[15px] font-bold text-slate-900">{t.w7Title}</h2>
              <p className="text-xs text-slate-500 mt-0.5">{t.w7Sub}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-blue-600 inline-block shrink-0" />
                {isW7Expanded
                  ? `${data.picTotals[0]?.pic} (${data.picTotals[0]?.totalPlan ?? 0})`
                  : 'Hồng Nhung'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-cyan-500 inline-block shrink-0" />
                {isW7Expanded
                  ? `${data.picTotals[1]?.pic} (${data.picTotals[1]?.totalPlan ?? 0})`
                  : 'Thúy Quyên'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-indigo-500 inline-block shrink-0" />
                {isW7Expanded
                  ? `${data.picTotals[2]?.pic} (${data.picTotals[2]?.totalPlan ?? 0})`
                  : 'คุณลดารัตน์'}
              </span>
            </div>
          </div>

          <div
            className="w-full transition-all duration-[450ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ height: isW7Expanded ? 242 : 195 }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={picWorkloadWithTotal}
                margin={{ top: isW7Expanded ? 22 : 10, right: 10, left: -24, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="nhungStream" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0.04} />
                  </linearGradient>
                  <linearGradient id="quyenStream" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#06B6D4" stopOpacity={0.04} />
                  </linearGradient>
                  <linearGradient id="ladaratStream" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366F1" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#6366F1" stopOpacity={0.04} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,0.2)" />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: isW7Expanded ? 11 : 10, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(255,255,255,0.96)',
                    borderRadius: '12px',
                    border: '1px solid rgba(226,232,240,0.9)',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="nhung"
                  stackId="1"
                  name="Nguyễn Thị Hong Nhung"
                  stroke="#2563EB"
                  strokeWidth={2}
                  fill="url(#nhungStream)"
                />
                <Area
                  type="monotone"
                  dataKey="quyen"
                  stackId="1"
                  name="Lê Thị Thuy Quyên"
                  stroke="#06B6D4"
                  strokeWidth={2}
                  fill="url(#quyenStream)"
                />
                <Area
                  type="monotone"
                  dataKey="ladarat"
                  stackId="1"
                  name="คุณลดารัตน์ รัตน์สันเทียะ"
                  stroke="#6366F1"
                  strokeWidth={2}
                  fill="url(#ladaratStream)"
                >
                  {isW7Expanded && (
                    <LabelList
                      dataKey="total"
                      position="top"
                      fill="#1E293B"
                      fontSize={10.5}
                      fontWeight={800}
                    />
                  )}
                </Area>
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Widget 8: Radial Burst Gauge - Total 2027 Activities */}
        <section
          onMouseEnter={() => handleCardEnter('w8')}
          onMouseLeave={() => handleCardLeave('w8')}
          style={elasticStyle(row3Weights[1], isW8Expanded, 330)}
          className={`elastic-card glass-card rounded-3xl p-5 flex flex-col items-center justify-between text-center ${
            isW8Expanded ? 'elastic-card-expanded' : ''
          }`}
        >
          <div className="w-full text-left min-w-0">
            <h2 className="font-display text-sm font-bold text-slate-900 truncate">{t.w8Title}</h2>
            <p className="text-[11px] text-slate-500 truncate">{t.w8Sub}</p>
          </div>

          <div
            className={`relative flex items-center justify-center my-2 transition-all duration-[450ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isW8Expanded ? 'w-40 h-40' : 'w-28 h-28 xl:w-32 xl:h-32 max-w-full aspect-square'
            }`}
          >
            <svg viewBox="0 0 140 140" className="w-full h-full">
              {burstRays.map((deg, idx) => {
                const rad = (deg * Math.PI) / 180;
                const inner = 42;
                const outer = idx % 3 === 0 ? 64 : 55;
                const x1 = 70 + inner * Math.cos(rad);
                const y1 = 70 + inner * Math.sin(rad);
                const x2 = 70 + outer * Math.cos(rad);
                const y2 = 70 + outer * Math.sin(rad);
                const active = idx < Math.max(8, Math.round((data.totalPlanCount / 280) * 36));
                return (
                  <line
                    key={deg}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={active ? '#2563EB' : 'rgba(148,163,184,0.35)'}
                    strokeWidth={idx % 3 === 0 ? 2.6 : 1.8}
                    strokeLinecap="round"
                  />
                );
              })}
              <circle cx="70" cy="70" r="36" fill="rgba(255,255,255,0.85)" stroke="rgba(37,99,235,0.18)" strokeWidth="2" />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono-num text-2xl font-extrabold text-slate-900">
                {data.totalPlanCount}
              </span>
              <span className="text-[10px] font-semibold text-blue-600">{t.w8CenterLabel}</span>
            </div>
          </div>

          <div className="w-full space-y-1.5">
            <div className="text-[11px] text-slate-600 font-medium">
              {data.filteredPlanItems.length} {t.w8FooterSuffix}
            </div>
            {isW8Expanded && (
              <div className="rounded-xl bg-blue-50/85 border border-blue-200/70 px-3 py-1.5 text-[11px] font-mono-num text-blue-800 font-semibold">
                {t.w1ActualName}: {data.totalActualCount} / {data.totalPlanCount} ({planCompletionPct}%)
              </div>
            )}
          </div>
        </section>

        {/* Widget 9: Deep Cobalt Card - Liquid Ring Gauge for ATDB/ATTP Compliance */}
        <section
          onMouseEnter={() => handleCardEnter('w9')}
          onMouseLeave={() => handleCardLeave('w9')}
          style={elasticStyle(row3Weights[2], isW9Expanded, 330)}
          className={`elastic-card cobalt-deep-card rounded-3xl p-5 text-white flex flex-col items-center justify-between text-center ${
            isW9Expanded ? 'elastic-card-expanded' : ''
          }`}
        >
          <div className="w-full text-left flex items-start justify-between gap-1 min-w-0">
            <div className="min-w-0">
              <h2 className="font-display text-sm font-bold text-white truncate">{t.w9Title}</h2>
              <p className="text-[11px] text-blue-100/85 truncate">{t.w9Sub}</p>
            </div>
            <ShieldCheck className="w-4 h-4 text-cyan-300 shrink-0" />
          </div>

          {/* 3D Glossy Liquid Ring Gauge */}
          <div
            className={`relative rounded-full border-4 border-white/45 bg-blue-950/45 overflow-hidden flex items-center justify-center my-2 shadow-[0_14px_30px_rgba(15,23,42,0.4),inset_0_4px_12px_rgba(15,23,42,0.5),inset_0_-4px_10px_rgba(103,232,249,0.28)] transition-all duration-[450ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isW9Expanded ? 'w-36 h-36' : 'w-28 h-28 xl:w-32 xl:h-32 max-w-full aspect-square'
            }`}
          >
            <div
              className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-cyan-400 via-sky-400/95 to-cyan-200/85 transition-all duration-700"
              style={{ height: `${Math.max(12, Math.min(96, data.gcnValidCompliancePct))}%` }}
            >
              <svg
                viewBox="0 0 120 20"
                preserveAspectRatio="none"
                className="w-[200%] h-4 -mt-3 opacity-85"
              >
                <path
                  d="M0,10 C20,0 40,20 60,10 C80,0 100,20 120,10 L120,20 L0,20 Z"
                  fill="rgba(165, 243, 252, 0.92)"
                />
              </svg>
            </div>
            {/* Glossy top glass specular reflection */}
            <div className="pointer-events-none absolute top-1.5 left-4 right-4 h-6 rounded-full bg-gradient-to-b from-white/40 to-transparent" />
            <div className="relative z-10 flex flex-col items-center justify-center drop-shadow">
              <span className="font-mono-num text-2xl font-extrabold text-white">
                {data.gcnValidCompliancePct}%
              </span>
              <span className="text-[10px] font-medium text-white/90">{t.w9CenterLabel}</span>
            </div>
          </div>

          <div className="w-full space-y-1.5">
            <button
              onClick={() => onNavigateTab('gcn', 'validOver1Yr')}
              className="text-[11px] font-semibold text-cyan-200 hover:text-white underline underline-offset-2 cursor-pointer"
            >
              {data.gcnSummary.validOver1Yr + data.gcnSummary.expiring6to12m}/{data.gcnSummary.totalFarms}{' '}
              {t.w9FooterSuffix}
            </button>
            {isW9Expanded && (
              <div className="rounded-xl bg-white/15 px-3 py-1.5 text-[10.5px] font-mono-num text-cyan-100">
                {t.w10Legend.validOver1Yr}: <strong className="text-white">{data.gcnSummary.validOver1Yr}</strong> ·{' '}
                {t.w10Legend.expiredCount}: <strong className="text-rose-200">{data.gcnSummary.expiredCount}</strong>
              </div>
            )}
          </div>
        </section>

        {/* Widget 10: Donut Chart GCN Status + Legend with "Xem chi tiết" */}
        <section
          onMouseEnter={() => handleCardEnter('w10')}
          onMouseLeave={() => handleCardLeave('w10')}
          style={elasticStyle(row3Weights[3], isW10Expanded, 330)}
          className={`elastic-card md:col-span-2 glass-card rounded-3xl p-5 flex flex-col justify-between ${
            isW10Expanded ? 'elastic-card-expanded' : ''
          }`}
        >
          <div className="flex items-start justify-between gap-2 mb-2">
            <div className="min-w-0">
              <h2 className="font-display text-[15px] font-bold text-slate-900">{t.w10Title}</h2>
              <p className="text-xs text-slate-500 mt-0.5">{t.w10Sub}</p>
            </div>
            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
          </div>

          <div className="grid grid-cols-12 gap-3 items-center flex-1 min-w-0">
            <div
              className={`${
                isW10Expanded ? 'col-span-4 h-[196px]' : 'col-span-5 h-[160px]'
              } relative transition-all duration-[450ms] ease-[cubic-bezier(0.22,1,0.36,1)]`}
            >
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={gcnDonutItems}
                    dataKey="value"
                    nameKey="fullName"
                    cx="50%"
                    cy="50%"
                    innerRadius={isW10Expanded ? 44 : 36}
                    outerRadius={isW10Expanded ? 70 : 58}
                    paddingAngle={3}
                  >
                    {gcnDonutItems.map((entry) => (
                      <Cell key={entry.key} fill={entry.color} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(v: any) => [`${v} ${farmsUnit}`, t.w5CountLabel]}
                    contentStyle={{
                      backgroundColor: 'rgba(255,255,255,0.96)',
                      borderRadius: '10px',
                      border: '1px solid #e2e8f0',
                      fontSize: '11px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono-num text-base font-extrabold text-slate-900">
                  {data.gcnSummary.totalFarms}
                </span>
                <span className="text-[9px] font-semibold text-slate-500">{t.w10FarmsLabel}</span>
              </div>
            </div>

            <div className={`${isW10Expanded ? 'col-span-8 space-y-2' : 'col-span-7 space-y-1.5'} min-w-0`}>
              {gcnDonutItems.map((item) => {
                const sharePct =
                  data.gcnSummary.totalFarms > 0
                    ? Math.round((item.value / data.gcnSummary.totalFarms) * 100)
                    : 0;
                return (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-2 text-[11px] py-0.5 border-b border-slate-200/50 last:border-b-0"
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span
                        className={`text-slate-700 ${
                          isW10Expanded ? 'whitespace-normal leading-snug font-medium' : 'truncate'
                        }`}
                        title={item.fullName}
                      >
                        {isW10Expanded ? item.fullName : item.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono-num font-bold text-slate-900">
                        {item.value}
                        {isW10Expanded && (
                          <span className="text-slate-500 font-normal ml-1">({sharePct}%)</span>
                        )}
                      </span>
                      <button
                        onClick={() => onNavigateTab('gcn', item.key)}
                        className="text-[10px] font-semibold text-blue-600 hover:text-blue-800 hover:underline whitespace-nowrap cursor-pointer"
                      >
                        {t.w10ViewDetail}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-2 pt-2 border-t border-slate-200/60 flex items-center justify-between text-[11px] text-slate-500 gap-2">
            <span className="inline-flex items-center gap-1 truncate">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span className="truncate">
                {t.w10Missing}:{' '}
                <strong className="font-mono-num text-slate-800">{data.gcnSummary.missingCert}</strong>
              </span>
            </span>
            <button
              onClick={() => onNavigateTab('gcn', 'all')}
              className="font-semibold text-blue-600 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.w10OpenAll}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
