import React, { useMemo } from 'react';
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

  // Donut Data for Widget 10
  const gcnDonutItems = useMemo(
    () => [
      {
        key: 'validOver1Yr' as GcnStatusFilter,
        name: t.w10Legend.validOver1Yr,
        value: data.gcnSummary.validOver1Yr,
        color: '#2563EB',
      },
      {
        key: 'expiring6to12m' as GcnStatusFilter,
        name: t.w10Legend.expiring6to12m,
        value: data.gcnSummary.expiring6to12m,
        color: '#06B6D4',
      },
      {
        key: 'expiringUnder6m' as GcnStatusFilter,
        name: t.w10Legend.expiringUnder6m,
        value: data.gcnSummary.expiringUnder6m,
        color: '#F59E0B',
      },
      {
        key: 'expiredCount' as GcnStatusFilter,
        name: t.w10Legend.expiredCount,
        value: data.gcnSummary.expiredCount,
        color: '#EF4444',
      },
      {
        key: 'outdated6mUpdate' as GcnStatusFilter,
        name: t.w10Legend.outdated6mUpdate,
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

  // Radial burst rays for Widget 8
  const burstRays = useMemo(() => Array.from({ length: 36 }, (_, i) => i * 10), []);
  const planCompletionPct =
    data.totalPlanCount > 0 ? Math.round((data.totalActualCount / data.totalPlanCount) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* =================================================================
          ROW 1 (3 WIDGETS): Annual Plan | IQA Before/After | Quick Control & Calendar
      ================================================================== */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Widget 1: Plan vs Actual Area Chart + Category Progress */}
        <section className="xl:col-span-5 glass-card rounded-3xl p-5 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-3 mb-3">
            <div>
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

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center flex-1">
            {/* 12-Month Area Line Chart */}
            <div className="sm:col-span-7 h-[205px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.monthlyPlanVsActual} margin={{ top: 8, right: 6, left: -24, bottom: 0 }}>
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
                    tick={{ fontSize: 10, fill: '#64748B' }}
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
                  />
                  <Area
                    type="monotone"
                    dataKey="actual"
                    name={t.w1ActualName}
                    stroke="#06B6D4"
                    strokeWidth={2.2}
                    fillOpacity={1}
                    fill="url(#actualAreaGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Category Progress List */}
            <div className="sm:col-span-5 space-y-2.5">
              {data.categoryProgress.map((cat) => {
                const label =
                  categoryLabels[cat.key as keyof typeof categoryLabels] || cat.label;
                return (
                  <div key={cat.key} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-medium text-slate-700 truncate pr-2">{label}</span>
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
        <section className="xl:col-span-4 glass-card rounded-3xl p-5 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2 mb-3">
            <div>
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

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center flex-1">
            <div className="sm:col-span-7 h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.beforeAfterSeries} margin={{ top: 10, right: 6, left: -24, bottom: 0 }}>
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
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 105]} tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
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
                  />
                  <Area
                    type="monotone"
                    dataKey="after"
                    name={t.w2After}
                    stroke="#10B981"
                    strokeWidth={2.3}
                    fill="url(#afterGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* 2 Right KPI Cards */}
            <div className="sm:col-span-5 flex flex-col gap-3">
              <div className="rounded-2xl bg-gradient-to-br from-blue-50 via-white to-sky-50/80 border border-white p-3.5 shadow-[0_12px_26px_-8px_rgba(37,99,235,0.2),inset_0_2px_2px_rgba(255,255,255,1)]">
                <div className="flex items-center justify-between text-blue-600 mb-1">
                  <span className="text-[11px] font-semibold text-slate-600">{t.auditedFarms}</span>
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
                <div className="flex items-center justify-between text-amber-600 mb-1">
                  <span className="text-[11px] font-semibold text-slate-600">{t.unrespondedCar}</span>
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
        <section className="xl:col-span-3 glass-card rounded-3xl p-5 flex flex-col justify-between gap-3">
          {/* Top Quick Filters */}
          <div className="flex items-center gap-2">
            <select
              value={filters.weekly}
              onChange={(e) => onUpdateFilter({ weekly: e.target.value })}
              aria-label="Weekly selector"
              className="flex-1 h-9 px-3 rounded-xl bg-white/80 border border-slate-200/80 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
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
              className="flex-1 h-9 px-2.5 rounded-xl bg-white/80 border border-slate-200/80 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/30 truncate"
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
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                <CalendarIcon className="w-3.5 h-3.5 text-blue-600" />
                <span>{t.w3CalendarTitle}</span>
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
              <span className="text-[11px] font-semibold text-blue-100">{t.w3PriorityReminder}</span>
              <span className="text-[11px] font-mono-num text-blue-100">
                {data.gcnSummary.expiredCount + data.gcnSummary.outdated6mUpdate} {t.w3Alerts}
              </span>
            </div>
            <p className="mt-1 text-xs font-medium leading-snug text-white">
              {calendarHighlights[0]?.label} · {t.w3ReminderSuffix} {data.gcnSummary.outdated6mUpdate}{' '}
              {t.w3ReminderTail}
            </p>
          </div>
        </section>
      </div>

      {/* =================================================================
          ROW 2 (3 WIDGETS): Cobalt Glowing Dual Line | 3-Step & 10 Clauses | NC & Grade Gauges
      ================================================================== */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Widget 4: Cobalt Gradient Card - Glowing Dual Line Chart Breeder vs Finisher */}
        <section className="xl:col-span-5 cobalt-card rounded-3xl p-5 text-white flex flex-col justify-between relative overflow-hidden">
          <div className="flex items-start justify-between gap-3 mb-3 relative z-10">
            <div>
              <h2 className="font-display text-[15px] font-bold text-white">{t.w4Title}</h2>
              <p className="text-xs text-blue-100/85 mt-0.5">{t.w4Sub}</p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-medium text-blue-100 shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 bg-cyan-300 inline-block" /> {t.w4BreederShort}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 bg-amber-300 inline-block" /> {t.w4FinisherShort}
              </span>
            </div>
          </div>

          {/* Floating Callout Badge at Peak */}
          <div className="relative flex-1 min-h-[220px]">
            <div className="absolute top-2 right-4 z-20 rounded-2xl bg-white/95 text-slate-900 px-3 py-1.5 shadow-lg border border-white flex items-center gap-2.5">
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

            <ResponsiveContainer width="100%" height={225}>
              <LineChart data={localizedBreederSeries} margin={{ top: 28, right: 12, left: -20, bottom: 0 }}>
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
                  tick={{ fontSize: 11, fill: 'rgba(239,246,255,0.85)' }}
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
                  dot={{ r: 4, fill: '#67E8F9', strokeWidth: 2, stroke: '#1D63ED' }}
                  activeDot={{ r: 6 }}
                  filter="url(#glowCyan)"
                />
                <Line
                  type="monotone"
                  dataKey="finisherScore"
                  name={t.w4FinisherFull}
                  stroke="#FCD34D"
                  strokeWidth={2.8}
                  dot={{ r: 4, fill: '#FCD34D', strokeWidth: 2, stroke: '#1D63ED' }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Widget 5: 3-Step Control Bar + NC Table + 10 Clauses Capsule Bar Chart */}
        <section className="xl:col-span-4 glass-card rounded-3xl p-5 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <h2 className="font-display text-[15px] font-bold text-slate-900">{t.w5Title}</h2>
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
                  className={`rounded-xl px-2.5 py-2 border text-left ${
                    s.done
                      ? 'bg-blue-50/80 border-blue-200/80 text-blue-900'
                      : 'bg-slate-50/70 border-slate-200/70 text-slate-600'
                  }`}
                >
                  <div className="text-[10px] font-semibold truncate">{s.step}</div>
                  <div className="font-mono-num text-xs font-bold mt-0.5">{s.val}</div>
                </div>
              ))}
            </div>

            {/* NC Summary Strip (CR / MA / Mi) */}
            <div className="grid grid-cols-3 gap-2 text-center rounded-2xl juicy-tile py-2 px-3">
              <div>
                <div className="text-[10px] font-semibold text-rose-600">Critical (CR)</div>
                <div className="font-mono-num text-sm font-extrabold text-slate-900">{data.ncBreakdown.CR}</div>
              </div>
              <div className="border-x border-slate-200/70">
                <div className="text-[10px] font-semibold text-amber-600">Major (MA)</div>
                <div className="font-mono-num text-sm font-extrabold text-slate-900">{data.ncBreakdown.MA}</div>
              </div>
              <div>
                <div className="text-[10px] font-semibold text-sky-600">Minor (Mi)</div>
                <div className="font-mono-num text-sm font-extrabold text-slate-900">{data.ncBreakdown.Mi}</div>
              </div>
            </div>
          </div>

          {/* 10 Clauses Capsule Bar Chart */}
          <div className="h-[148px] mt-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={clauseChartData} margin={{ top: 6, right: 4, left: -28, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,0.18)" />
                <XAxis
                  dataKey="short"
                  tick={{ fontSize: 9.5, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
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
                <Bar dataKey="ncCount" barSize={14} shape={<CapsuleBarShape />}>
                  {clauseChartData.map((entry, idx) => (
                    <Cell
                      key={entry.short}
                      fill={idx === 3 || idx === 2 || idx === 8 ? '#2563EB' : '#60A5FA'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Widget 6: 2 Aggregate Metrics + Vertical Grade Bar Chart (A -> B -> C -> [D] -> F) */}
        <section className="xl:col-span-3 glass-card rounded-3xl p-5 flex flex-col justify-between gap-3">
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
          <div className="flex-1 min-h-[210px] w-full pt-1">
            <ResponsiveContainer width="100%" height={212}>
              <BarChart
                key={gradeChartKey}
                data={gradeBarData}
                margin={{ top: 36, right: 4, left: 4, bottom: 30 }}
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
                  maxBarSize={42}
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
                        <g className="pointer-events-none">
                          <text
                            x={cx}
                            y={y - 16}
                            textAnchor="middle"
                            fill="#0F172A"
                            fontSize={12}
                            fontWeight={800}
                            className="font-mono-num"
                          >
                            {item.pct}%
                          </text>
                          <text
                            x={cx}
                            y={y - 5}
                            textAnchor="middle"
                            fill="#64748B"
                            fontSize={9.5}
                            fontWeight={600}
                            className="font-mono-num"
                          >
                            {item.count} {farmsUnit}
                          </text>
                        </g>
                      );
                    }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* =================================================================
          ROW 3 (4 WIDGETS): PIC Stream Chart | Radial Burst | Cobalt Liquid Ring | GCN Donut
      ================================================================== */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-5 items-stretch">
        {/* Widget 7: Multi-layer Stream / Spline Chart by 3 PICs */}
        <section className="md:col-span-2 xl:col-span-5 glass-card rounded-3xl p-5 flex flex-col justify-between">
          <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
            <div>
              <h2 className="font-display text-[15px] font-bold text-slate-900">{t.w7Title}</h2>
              <p className="text-xs text-slate-500 mt-0.5">{t.w7Sub}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-600">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-blue-600 inline-block" /> Hồng Nhung
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-cyan-500 inline-block" /> Thúy Quyên
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-indigo-500 inline-block" /> คุณลดารัตน์
              </span>
            </div>
          </div>

          <div className="h-[195px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.picWorkloadMonths} margin={{ top: 10, right: 6, left: -24, bottom: 0 }}>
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
                <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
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
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Widget 8: Radial Burst Gauge - Total 2027 Activities */}
        <section className="xl:col-span-2 glass-card rounded-3xl p-5 flex flex-col items-center justify-between text-center">
          <div className="w-full text-left">
            <h2 className="font-display text-sm font-bold text-slate-900">{t.w8Title}</h2>
            <p className="text-[11px] text-slate-500">{t.w8Sub}</p>
          </div>

          <div className="relative w-36 h-36 flex items-center justify-center my-2">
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

          <div className="text-[11px] text-slate-600 font-medium">
            {data.filteredPlanItems.length} {t.w8FooterSuffix}
          </div>
        </section>

        {/* Widget 9: Deep Cobalt Card - Liquid Ring Gauge for ATDB/ATTP Compliance */}
        <section className="xl:col-span-2 cobalt-deep-card rounded-3xl p-5 text-white flex flex-col items-center justify-between text-center">
          <div className="w-full text-left flex items-start justify-between gap-1">
            <div>
              <h2 className="font-display text-sm font-bold text-white">{t.w9Title}</h2>
              <p className="text-[11px] text-blue-100/85">{t.w9Sub}</p>
            </div>
            <ShieldCheck className="w-4 h-4 text-cyan-300 shrink-0" />
          </div>

          {/* 3D Glossy Liquid Ring Gauge */}
          <div className="relative w-32 h-32 rounded-full border-4 border-white/45 bg-blue-950/45 overflow-hidden flex items-center justify-center my-2 shadow-[0_14px_30px_rgba(15,23,42,0.4),inset_0_4px_12px_rgba(15,23,42,0.5),inset_0_-4px_10px_rgba(103,232,249,0.28)]">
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

          <button
            onClick={() => onNavigateTab('gcn', 'validOver1Yr')}
            className="text-[11px] font-semibold text-cyan-200 hover:text-white underline underline-offset-2 cursor-pointer"
          >
            {data.gcnSummary.validOver1Yr + data.gcnSummary.expiring6to12m}/{data.gcnSummary.totalFarms}{' '}
            {t.w9FooterSuffix}
          </button>
        </section>

        {/* Widget 10: Donut Chart GCN Status + Legend with "Xem chi tiết" */}
        <section className="md:col-span-2 xl:col-span-3 glass-card rounded-3xl p-5 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2 mb-2">
            <div>
              <h2 className="font-display text-[15px] font-bold text-slate-900">{t.w10Title}</h2>
              <p className="text-xs text-slate-500 mt-0.5">{t.w10Sub}</p>
            </div>
            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
          </div>

          <div className="grid grid-cols-12 gap-2 items-center flex-1">
            <div className="col-span-5 h-[160px] relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={gcnDonutItems}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={36}
                    outerRadius={58}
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

            <div className="col-span-7 space-y-1.5">
              {gcnDonutItems.map((item) => (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-1.5 text-[11px] py-0.5 border-b border-slate-200/50 last:border-b-0"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-slate-700 truncate" title={item.name}>
                      {item.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-mono-num font-bold text-slate-900">{item.value}</span>
                    <button
                      onClick={() => onNavigateTab('gcn', item.key)}
                      className="text-[10px] font-semibold text-blue-600 hover:text-blue-800 hover:underline whitespace-nowrap cursor-pointer"
                    >
                      {t.w10ViewDetail}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-2 pt-2 border-t border-slate-200/60 flex items-center justify-between text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              {t.w10Missing}:{' '}
              <strong className="font-mono-num text-slate-800">{data.gcnSummary.missingCert}</strong>
            </span>
            <button
              onClick={() => onNavigateTab('gcn', 'all')}
              className="font-semibold text-blue-600 hover:underline cursor-pointer"
            >
              {t.w10OpenAll}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
