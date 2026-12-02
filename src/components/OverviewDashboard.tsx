import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  default: [1, 1, 1],
  w1: [1.45, 0.78, 0.78],
  w2: [0.78, 1.45, 0.78],
  w3: [0.78, 0.78, 1.45],
};

const ROW2_WEIGHTS: Record<'default' | 'w4' | 'w5' | 'w6', [number, number, number]> = {
  default: [1, 1, 1],
  w4: [1.45, 0.78, 0.78],
  w5: [0.78, 1.45, 0.78],
  w6: [0.78, 0.78, 1.45],
};

// Gentle ~1.45x expand / ~0.78x sibling contract proportions tailored for 4-card Row 3
const ROW3_WEIGHTS: Record<'default' | 'w7' | 'w8' | 'w9' | 'w10', [number, number, number, number]> = {
  default: [1.22, 0.82, 0.82, 1.18],
  w7: [1.76, 0.64, 0.64, 0.92],
  w8: [0.95, 1.24, 0.64, 0.92],
  w9: [0.95, 0.64, 1.24, 0.92],
  w10: [0.95, 0.64, 0.64, 1.72],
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

interface GcnDonutItem {
  key: GcnStatusFilter;
  name: string;
  fullName: string;
  value: number;
  color: string;
}

interface CalendarHighlightItem {
  day: number;
  label: string;
  type: 'car' | 'gcn';
}

interface ClauseChartItem {
  short: string;
  fullTitle: string;
  ncCount: number;
}

interface BreederSeriesPoint {
  metric: string;
  breederScore: number;
  finisherScore: number;
  breederDays?: number;
  finisherDays?: number;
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

/* ============================================================================
   MEMOIZED WIDGETS 1–10 (Prevent unrelated re-renders on hover)
============================================================================ */

interface Widget1Props {
  isExpanded: boolean;
  isChartAnimActive: boolean;
  t: (typeof TRANSLATIONS)[Language]['overview'];
  categoryLabels: Record<'iqa_gsf' | 'atdb' | 'attp' | 'vietgap' | 'lab', string>;
  monthlyPlanVsActual: ComputedQmsData['monthlyPlanVsActual'];
  categoryProgress: ComputedQmsData['categoryProgress'];
  totalPlanCount: number;
  totalActualCount: number;
  planCompletionPct: number;
  onNavigateAnnualPlan: () => void;
}

const Widget1AnnualPlan = memo<Widget1Props>(
  ({
    isExpanded,
    isChartAnimActive,
    t,
    categoryLabels,
    monthlyPlanVsActual,
    categoryProgress,
    totalPlanCount,
    totalActualCount,
    planCompletionPct,
    onNavigateAnnualPlan,
  }) => {
    return (
      <section
        className={`w-full glass-card rounded-3xl p-5 flex flex-col justify-between ${
          isExpanded ? 'elastic-card-expanded' : ''
        }`}
      >
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="min-w-0">
            <h2 className="font-display text-[15px] font-bold text-slate-900">{t.w1Title}</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {t.w1SubPrefix}{' '}
              <span className="font-mono-num font-semibold text-blue-600">{totalPlanCount}</span>{' '}
              {t.w1SubMid}{' '}
              <span className="font-mono-num font-semibold text-emerald-600">
                {totalActualCount}
              </span>{' '}
              ({planCompletionPct}%)
            </p>
          </div>
          <button
            onClick={onNavigateAnnualPlan}
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{t.detailBtn}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center flex-1 min-w-0">
          <div className="sm:col-span-7 min-w-0 h-[205px]">
            <ResponsiveContainer width="100%" height="100%" debounce={250}>
              <AreaChart
                data={monthlyPlanVsActual}
                margin={{ top: 18, right: 10, left: -24, bottom: 0 }}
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
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="rgba(148,163,184,0.22)"
                />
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
                  isAnimationActive={isChartAnimActive}
                >
                  <LabelList
                    dataKey="plan"
                    position="top"
                    fill="#1D4ED8"
                    fontSize={10}
                    fontWeight={700}
                    style={{
                      opacity: isExpanded ? 1 : 0,
                      transition: 'opacity 0.35s ease',
                      pointerEvents: 'none',
                    }}
                  />
                </Area>
                <Area
                  type="monotone"
                  dataKey="actual"
                  name={t.w1ActualName}
                  stroke="#06B6D4"
                  strokeWidth={2.2}
                  fillOpacity={1}
                  fill="url(#actualAreaGrad)"
                  isAnimationActive={isChartAnimActive}
                >
                  <LabelList
                    dataKey="actual"
                    position="bottom"
                    fill="#0891B2"
                    fontSize={10}
                    fontWeight={700}
                    style={{
                      opacity: isExpanded ? 1 : 0,
                      transition: 'opacity 0.35s ease',
                      pointerEvents: 'none',
                    }}
                  />
                </Area>
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="sm:col-span-5 space-y-2.5 min-w-0">
            {categoryProgress.map((cat) => {
              const label =
                categoryLabels[cat.key as keyof typeof categoryLabels] || cat.label;
              return (
                <div key={cat.key} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-medium text-slate-700 truncate pr-1" title={label}>
                      {label}
                    </span>
                    <span className="font-mono-num font-bold text-slate-800 shrink-0">
                      {cat.pct}%{' '}
                      <span
                        className="text-slate-400 font-normal elastic-reveal"
                        style={{
                          maxWidth: isExpanded ? '72px' : '44px',
                          opacity: isExpanded ? 1 : 0.78,
                        }}
                      >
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
    );
  }
);

interface Widget2Props {
  isExpanded: boolean;
  isChartAnimActive: boolean;
  t: (typeof TRANSLATIONS)[Language]['overview'];
  farmsUnit: string;
  beforeAfterSeries: ComputedQmsData['beforeAfterSeries'];
  auditedFarmsCount: number;
  totalTargetFarms: number;
  remainingFarmsCount: number;
  unrespondedFarmsCount: number;
  respondedFarmsCount: number;
  onNavigateIqa: () => void;
}

const Widget2IqaBeforeAfter = memo<Widget2Props>(
  ({
    isExpanded,
    isChartAnimActive,
    t,
    farmsUnit,
    beforeAfterSeries,
    auditedFarmsCount,
    totalTargetFarms,
    remainingFarmsCount,
    unrespondedFarmsCount,
    respondedFarmsCount,
    onNavigateIqa,
  }) => {
    return (
      <section
        className={`w-full glass-card rounded-3xl p-5 flex flex-col justify-between ${
          isExpanded ? 'elastic-card-expanded' : ''
        }`}
      >
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="min-w-0">
            <h2 className="font-display text-[15px] font-bold text-slate-900">{t.w2Title}</h2>
            <p className="text-xs text-slate-500 mt-0.5">{t.w2Sub}</p>
          </div>
          <button
            onClick={onNavigateIqa}
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>IQA</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center flex-1 min-w-0">
          <div className="sm:col-span-7 min-w-0 h-[200px]">
            <ResponsiveContainer width="100%" height="100%" debounce={250}>
              <AreaChart
                data={beforeAfterSeries}
                margin={{ top: 20, right: 10, left: -24, bottom: 0 }}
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
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="rgba(148,163,184,0.2)"
                />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 108]}
                  tick={{ fontSize: 10, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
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
                  isAnimationActive={isChartAnimActive}
                >
                  <LabelList
                    dataKey="before"
                    position="bottom"
                    fill="#4F46E5"
                    fontSize={10}
                    fontWeight={700}
                    style={{
                      opacity: isExpanded ? 1 : 0,
                      transition: 'opacity 0.35s ease',
                      pointerEvents: 'none',
                    }}
                  />
                </Area>
                <Area
                  type="monotone"
                  dataKey="after"
                  name={t.w2After}
                  stroke="#10B981"
                  strokeWidth={2.3}
                  fill="url(#afterGrad)"
                  isAnimationActive={isChartAnimActive}
                >
                  <LabelList
                    dataKey="after"
                    position="top"
                    fill="#059669"
                    fontSize={10.5}
                    fontWeight={700}
                    style={{
                      opacity: isExpanded ? 1 : 0,
                      transition: 'opacity 0.35s ease',
                      pointerEvents: 'none',
                    }}
                  />
                </Area>
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="sm:col-span-5 flex flex-col gap-3 min-w-0">
            <div className="rounded-2xl bg-gradient-to-br from-blue-50 via-white to-sky-50/80 border border-white p-3.5 shadow-[0_12px_26px_-8px_rgba(37,99,235,0.2),inset_0_2px_2px_rgba(255,255,255,1)]">
              <div className="flex items-center justify-between text-blue-600 mb-1 gap-1">
                <span className="text-[11px] font-semibold text-slate-600 truncate">
                  {t.auditedFarms}
                </span>
                <ClipboardCheck className="w-4 h-4 shrink-0" />
              </div>
              <div className="font-mono-num text-2xl font-extrabold text-slate-900">
                {auditedFarmsCount}
                <span className="text-sm font-semibold text-slate-400"> / {totalTargetFarms}</span>
              </div>
              <div className="mt-1 text-[11px] text-slate-500">
                {t.remaining}{' '}
                <span className="font-mono-num font-semibold text-slate-700">
                  {remainingFarmsCount}
                </span>{' '}
                {farmsUnit}
              </div>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-amber-50 via-white to-orange-50/70 border border-white p-3.5 shadow-[0_12px_26px_-8px_rgba(217,119,6,0.18),inset_0_2px_2px_rgba(255,255,255,1)]">
              <div className="flex items-center justify-between text-amber-600 mb-1 gap-1">
                <span className="text-[11px] font-semibold text-slate-600 truncate">
                  {t.unrespondedCar}
                </span>
                <Clock className="w-4 h-4 shrink-0" />
              </div>
              <div className="font-mono-num text-2xl font-extrabold text-slate-900">
                {unrespondedFarmsCount}
                <span className="text-xs font-medium text-slate-500 ml-1">{farmsUnit}</span>
              </div>
              <div className="mt-1 text-[11px] text-emerald-700 font-medium">
                {t.responded}: <span className="font-mono-num font-bold">{respondedFarmsCount}</span>{' '}
                {farmsUnit}
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }
);

interface Widget3Props {
  isExpanded: boolean;
  t: (typeof TRANSLATIONS)[Language]['overview'];
  weekly: string;
  weeklyOptions: string[];
  calendarHighlights: CalendarHighlightItem[];
  highlightDaySet: Map<number, 'car' | 'gcn'>;
  expiredCount: number;
  outdated6mUpdate: number;
  onChangeWeekly: (val: string) => void;
}

const CALENDAR_DAYS = Array.from({ length: 31 }, (_, i) => i + 1);

const Widget3QuickCalendar = memo<Widget3Props>(
  ({
    isExpanded,
    t,
    weekly,
    weeklyOptions,
    calendarHighlights,
    highlightDaySet,
    expiredCount,
    outdated6mUpdate,
    onChangeWeekly,
  }) => {
    return (
      <section
        className={`w-full glass-card rounded-3xl p-5 flex flex-col justify-between gap-3 ${
          isExpanded ? 'elastic-card-expanded' : ''
        }`}
      >
        <div className="flex items-center min-w-0">
          <select
            value={weekly}
            onChange={(e) => onChangeWeekly(e.target.value)}
            aria-label="Weekly selector"
            className="w-full h-9 px-3 rounded-xl bg-white/80 border border-slate-200/80 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
          >
            {weeklyOptions.map((w) => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </select>
        </div>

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
            {CALENDAR_DAYS.map((day) => {
              const eventType = highlightDaySet.get(day);
              return (
                <div
                  key={day}
                  title={calendarHighlights.find((e) => e.day === day)?.label || `${day}/01/2027`}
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

        <div className="rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 p-3.5 text-white shadow-md">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-blue-100 truncate">
              {t.w3PriorityReminder}
            </span>
            <span className="text-[11px] font-mono-num text-blue-100 shrink-0">
              {expiredCount + outdated6mUpdate} {t.w3Alerts}
            </span>
          </div>
          <p className="mt-1 text-xs font-medium leading-snug text-white truncate">
            {calendarHighlights[0]?.label} · {t.w3ReminderSuffix} {outdated6mUpdate}{' '}
            {t.w3ReminderTail}
          </p>
          <div
            className="mt-1.5 flex items-center gap-2 text-[10.5px] text-blue-100 overflow-hidden"
            style={{
              opacity: isExpanded && calendarHighlights.length > 1 ? 1 : 0,
              transition: 'opacity 0.35s ease',
            }}
          >
            {calendarHighlights[1] && (
              <span className="inline-flex items-center gap-1.5 truncate">
                <span className="px-1.5 py-0.5 rounded bg-white/15 font-mono-num font-bold text-white shrink-0">
                  {calendarHighlights[1].day}/01
                </span>
                <span className="truncate">{calendarHighlights[1].label}</span>
              </span>
            )}
          </div>
        </div>
      </section>
    );
  }
);

interface Widget4Props {
  isExpanded: boolean;
  isChartAnimActive: boolean;
  t: (typeof TRANSLATIONS)[Language]['overview'];
  localizedBreederSeries: BreederSeriesPoint[];
  peakBreederScore: BreederSeriesPoint | undefined;
  avgReplyDays: ComputedQmsData['avgReplyDays'];
}

const Widget4BreederVsFinisher = memo<Widget4Props>(
  ({
    isExpanded,
    isChartAnimActive,
    t,
    localizedBreederSeries,
    peakBreederScore,
    avgReplyDays,
  }) => {
    return (
      <section
        className={`w-full cobalt-card rounded-3xl p-5 text-white flex flex-col justify-between relative ${
          isExpanded ? 'elastic-card-expanded' : ''
        }`}
      >
        <div className="flex items-start justify-between gap-3 mb-3 relative z-10">
          <div className="min-w-0">
            <h2 className="font-display text-[15px] font-bold text-white">{t.w4Title}</h2>
            <p className="text-xs text-blue-100/85 mt-0.5">{t.w4Sub}</p>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-3 text-[11px] font-medium text-blue-100 shrink-0">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-0.5 bg-cyan-300 inline-block shrink-0" />
              <span>{t.w4BreederShort}</span>
              <span
                className="elastic-reveal text-cyan-200/95"
                style={{
                  maxWidth: isExpanded ? '120px' : '0px',
                  opacity: isExpanded ? 1 : 0,
                }}
              >
                ({t.w4BreederFull})
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-0.5 bg-amber-300 inline-block shrink-0" />
              <span>{t.w4FinisherShort}</span>
              <span
                className="elastic-reveal text-amber-200/95"
                style={{
                  maxWidth: isExpanded ? '120px' : '0px',
                  opacity: isExpanded ? 1 : 0,
                }}
              >
                ({t.w4FinisherFull})
              </span>
            </span>
          </div>
        </div>

        <div className="relative flex-1 h-[225px] min-h-[225px]">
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
                {avgReplyDays.CR}
                {t.dayShort} / {avgReplyDays.MA}
                {t.dayShort} / {avgReplyDays.Mi}
                {t.dayShort}
              </div>
            </div>
          </div>

          <ResponsiveContainer width="100%" height="100%" debounce={250}>
            <LineChart
              data={localizedBreederSeries}
              margin={{ top: 34, right: 18, left: -18, bottom: 4 }}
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
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="rgba(255,255,255,0.14)"
              />
              <XAxis
                dataKey="metric"
                tick={{ fontSize: 11, fill: 'rgba(239,246,255,0.9)' }}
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
                dot={{ r: 4.5, fill: '#67E8F9', strokeWidth: 2, stroke: '#1D63ED' }}
                activeDot={{ r: 6 }}
                filter="url(#glowCyan)"
                isAnimationActive={isChartAnimActive}
              >
                <LabelList
                  dataKey="breederScore"
                  position="top"
                  fill="#A5F3FC"
                  fontSize={11}
                  fontWeight={700}
                  offset={8}
                  style={{
                    opacity: isExpanded ? 1 : 0,
                    transition: 'opacity 0.35s ease',
                    pointerEvents: 'none',
                  }}
                />
              </Line>
              <Line
                type="monotone"
                dataKey="finisherScore"
                name={t.w4FinisherFull}
                stroke="#FCD34D"
                strokeWidth={2.8}
                dot={{ r: 4, fill: '#FCD34D', strokeWidth: 2, stroke: '#1D63ED' }}
                activeDot={{ r: 6 }}
                isAnimationActive={isChartAnimActive}
              >
                <LabelList
                  dataKey="finisherScore"
                  position="bottom"
                  fill="#FDE68A"
                  fontSize={10.5}
                  fontWeight={700}
                  offset={8}
                  style={{
                    opacity: isExpanded ? 1 : 0,
                    transition: 'opacity 0.35s ease',
                    pointerEvents: 'none',
                  }}
                />
              </Line>
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div
          className="mt-2 pt-2 border-t border-white/15 grid grid-cols-2 gap-2 text-[11px] font-mono-num"
          style={{
            opacity: isExpanded ? 1 : 0.72,
            transition: 'opacity 0.35s ease',
          }}
        >
          <div className="rounded-xl bg-white/10 px-2.5 py-1 flex items-center justify-between gap-1.5 min-w-0">
            <span className="text-cyan-200 font-semibold truncate">{t.w4BreederShort}:</span>
            <span className="font-bold text-white whitespace-nowrap">
              CR {localizedBreederSeries[1]?.breederDays ?? 0}
              {t.dayShort} · MA {localizedBreederSeries[2]?.breederDays ?? 0}
              {t.dayShort} · Mi {localizedBreederSeries[3]?.breederDays ?? 0}
              {t.dayShort}
            </span>
          </div>
          <div className="rounded-xl bg-white/10 px-2.5 py-1 flex items-center justify-between gap-1.5 min-w-0">
            <span className="text-amber-200 font-semibold truncate">{t.w4FinisherShort}:</span>
            <span className="font-bold text-white whitespace-nowrap">
              CR {localizedBreederSeries[1]?.finisherDays ?? 0}
              {t.dayShort} · MA {localizedBreederSeries[2]?.finisherDays ?? 0}
              {t.dayShort} · Mi {localizedBreederSeries[3]?.finisherDays ?? 0}
              {t.dayShort}
            </span>
          </div>
        </div>
      </section>
    );
  }
);

interface Widget5Props {
  isExpanded: boolean;
  isChartAnimActive: boolean;
  t: (typeof TRANSLATIONS)[Language]['overview'];
  farmsUnit: string;
  auditedFarmsCount: number;
  respondedFarmsCount: number;
  gradeACount: number;
  gradeBCount: number;
  ncBreakdown: ComputedQmsData['ncBreakdown'];
  clauseChartData: ClauseChartItem[];
  onNavigateClauses: () => void;
}

const Widget5ClausesNc = memo<Widget5Props>(
  ({
    isExpanded,
    isChartAnimActive,
    t,
    farmsUnit,
    auditedFarmsCount,
    respondedFarmsCount,
    gradeACount,
    gradeBCount,
    ncBreakdown,
    clauseChartData,
    onNavigateClauses,
  }) => {
    return (
      <section
        className={`w-full glass-card rounded-3xl p-5 flex flex-col justify-between gap-3 ${
          isExpanded ? 'elastic-card-expanded' : ''
        }`}
      >
        <div>
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <h2 className="font-display text-[15px] font-bold text-slate-900 truncate">
              {t.w5Title}
            </h2>
            <button
              onClick={onNavigateClauses}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{t.w5AnalyzeBtn}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2 mb-3">
            {[
              { step: t.w5Steps[0], val: `${auditedFarmsCount} ${farmsUnit}`, done: true },
              {
                step: t.w5Steps[1],
                val: `${respondedFarmsCount} ${farmsUnit}`,
                done: respondedFarmsCount > 0,
              },
              {
                step: t.w5Steps[2],
                val: `${gradeACount + gradeBCount} ${farmsUnit}`,
                done: gradeACount > 0,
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

          <div className="grid grid-cols-3 gap-2 text-center rounded-2xl juicy-tile py-2 px-3">
            <div className="min-w-0">
              <div className="text-[10px] font-semibold text-rose-600 truncate">Critical (CR)</div>
              <div className="font-mono-num text-sm font-extrabold text-slate-900">
                {ncBreakdown.CR}
              </div>
            </div>
            <div className="border-x border-slate-200/70 min-w-0">
              <div className="text-[10px] font-semibold text-amber-600 truncate">Major (MA)</div>
              <div className="font-mono-num text-sm font-extrabold text-slate-900">
                {ncBreakdown.MA}
              </div>
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-semibold text-sky-600 truncate">Minor (Mi)</div>
              <div className="font-mono-num text-sm font-extrabold text-slate-900">
                {ncBreakdown.Mi}
              </div>
            </div>
          </div>
        </div>

        {/* Fixed-height 10 Clauses BarChart (no height jump) */}
        <div className="mt-1 w-full h-[188px]">
          <ResponsiveContainer width="100%" height="100%" debounce={250}>
            <BarChart
              data={clauseChartData}
              margin={{ top: 18, right: 6, left: -24, bottom: 4 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="rgba(148,163,184,0.18)"
              />
              <XAxis
                dataKey="short"
                axisLine={false}
                tickLine={false}
                interval={0}
                height={52}
                tick={(tickProps: any) => {
                  const { x, y, payload, index } = tickProps;
                  const item =
                    typeof index === 'number' ? clauseChartData[index] : undefined;
                  const fullLabel = item?.fullTitle || String(payload?.value || '');
                  const compactTitle =
                    fullLabel.length > 16 ? `${fullLabel.slice(0, 15)}…` : fullLabel;
                  return (
                    <g transform={`translate(${x},${y})`}>
                      <text
                        x={0}
                        y={12}
                        textAnchor="middle"
                        fill="#64748B"
                        fontSize={9.5}
                        fontWeight={600}
                        style={{
                          opacity: isExpanded ? 0 : 1,
                          transition: 'opacity 0.3s ease',
                        }}
                      >
                        {payload?.value}
                      </text>
                      <text
                        x={0}
                        y={0}
                        dy={8}
                        textAnchor="end"
                        fill="#334155"
                        fontSize={8.5}
                        fontWeight={600}
                        transform="rotate(-24)"
                        style={{
                          opacity: isExpanded ? 1 : 0,
                          transition: 'opacity 0.35s ease',
                        }}
                      >
                        {compactTitle}
                      </text>
                    </g>
                  );
                }}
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
              <Bar
                dataKey="ncCount"
                barSize={16}
                shape={<CapsuleBarShape />}
                isAnimationActive={isChartAnimActive}
              >
                {clauseChartData.map((entry, idx) => (
                  <Cell
                    key={entry.short}
                    fill={idx === 3 || idx === 2 || idx === 8 ? '#2563EB' : '#60A5FA'}
                  />
                ))}
                <LabelList
                  dataKey="ncCount"
                  position="top"
                  fill="#1E293B"
                  fontSize={10.5}
                  fontWeight={800}
                  style={{
                    opacity: isExpanded ? 1 : 0,
                    transition: 'opacity 0.35s ease',
                    pointerEvents: 'none',
                  }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    );
  }
);

interface Widget6Props {
  isExpanded: boolean;
  isChartAnimActive: boolean;
  t: (typeof TRANSLATIONS)[Language]['overview'];
  farmsUnit: string;
  ncTotal: number;
  onTimeReplyRate: number;
  gradeChartKey: string;
  gradeBarData: GradeBarItem[];
  onNavigateIqaGrade: (grade: string) => void;
}

const Widget6GradeAndNc = memo<Widget6Props>(
  ({
    isExpanded,
    isChartAnimActive,
    t,
    farmsUnit,
    ncTotal,
    onTimeReplyRate,
    gradeChartKey,
    gradeBarData,
    onNavigateIqaGrade,
  }) => {
    return (
      <section
        className={`w-full glass-card rounded-3xl p-5 flex flex-col justify-between gap-3 ${
          isExpanded ? 'elastic-card-expanded' : ''
        }`}
      >
        <div>
          <h2 className="font-display text-[15px] font-bold text-slate-900">{t.w6Title}</h2>
          <p className="text-xs text-slate-500 mt-0.5">{t.w6Sub}</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl juicy-tile p-3">
            <div className="text-[11px] font-medium text-slate-500">{t.w6TotalNc}</div>
            <div className="font-mono-num text-2xl font-extrabold text-slate-900 mt-0.5">
              {ncTotal}
            </div>
            <div className="text-[10px] text-rose-600 font-semibold mt-0.5">CR + MA + Mi</div>
          </div>
          <div className="rounded-2xl juicy-tile p-3">
            <div className="text-[11px] font-medium text-slate-500">{t.w6OnTimeRate}</div>
            <div className="font-mono-num text-2xl font-extrabold text-emerald-600 mt-0.5">
              {onTimeReplyRate}%
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">CAR Log IQA</div>
          </div>
        </div>

        {/* Fixed-height Grade Vertical Bar Chart (A -> B -> C [-> D] -> F) */}
        <div className="w-full h-[212px] pt-1">
          <ResponsiveContainer width="100%" height="100%" debounce={250}>
            <BarChart
              key={gradeChartKey}
              data={gradeBarData}
              margin={{ top: 24, right: 4, left: 4, bottom: 30 }}
              barCategoryGap="24%"
              onClick={(state) => {
                if (typeof state?.activeLabel === 'string') {
                  const matched = gradeBarData.find((g) => g.label === state.activeLabel);
                  if (matched) {
                    onNavigateIqaGrade(matched.grade);
                    return;
                  }
                }
                const idx = Number(state?.activeTooltipIndex);
                if (!Number.isNaN(idx) && gradeBarData[idx]) {
                  onNavigateIqaGrade(gradeBarData[idx].grade);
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
                        if (item) onNavigateIqaGrade(item.grade);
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
                maxBarSize={44}
                isAnimationActive={isChartAnimActive}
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
                        if (item) onNavigateIqaGrade(item.grade);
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
                          onNavigateIqaGrade(payload.grade);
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
                    if (
                      !item ||
                      typeof x !== 'number' ||
                      typeof y !== 'number' ||
                      typeof width !== 'number'
                    ) {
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

        <div
          className="text-center text-[11px] font-semibold text-blue-600 bg-blue-50/75 border border-blue-200/70 rounded-xl py-1 px-3"
          style={{
            opacity: isExpanded ? 1 : 0.72,
            transition: 'opacity 0.35s ease',
          }}
        >
          {t.w6ClickHint}
        </div>
      </section>
    );
  }
);

interface Widget7Props {
  isExpanded: boolean;
  isChartAnimActive: boolean;
  t: (typeof TRANSLATIONS)[Language]['overview'];
  picTotals: ComputedQmsData['picTotals'];
  picWorkloadWithTotal: Array<ComputedQmsData['picWorkloadMonths'][number] & { total: number }>;
}

const Widget7PicWorkload = memo<Widget7Props>(
  ({ isExpanded, isChartAnimActive, t, picTotals, picWorkloadWithTotal }) => {
    const picChips = [
      {
        colorClass: 'bg-blue-600',
        short: 'Hồng Nhung',
        full: picTotals[0]?.pic || 'Nguyễn Thị Hồng Nhung',
        total: picTotals[0]?.totalPlan ?? 0,
      },
      {
        colorClass: 'bg-cyan-500',
        short: 'Thúy Quyên',
        full: picTotals[1]?.pic || 'Lê Thị Thúy Quyên',
        total: picTotals[1]?.totalPlan ?? 0,
      },
      {
        colorClass: 'bg-indigo-500',
        short: 'คุณลดารัตน์',
        full: picTotals[2]?.pic || 'คุณลดารัตน์ รัตน์สันเทียะ',
        total: picTotals[2]?.totalPlan ?? 0,
      },
    ];

    return (
      <section
        className={`w-full glass-card rounded-3xl p-5 flex flex-col justify-between ${
          isExpanded ? 'elastic-card-expanded' : ''
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
          <div className="min-w-0">
            <h2 className="font-display text-[15px] font-bold text-slate-900">{t.w7Title}</h2>
            <p className="text-xs text-slate-500 mt-0.5">{t.w7Sub}</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium text-slate-600">
            {picChips.map((chip) => (
              <span key={chip.short} className="inline-flex items-center gap-1.5">
                <span className={`w-2.5 h-2.5 rounded-sm ${chip.colorClass} inline-block shrink-0`} />
                <span>{chip.short}</span>
                <span
                  className="elastic-reveal text-slate-700 font-semibold"
                  style={{
                    maxWidth: isExpanded ? '200px' : '0px',
                    opacity: isExpanded ? 1 : 0,
                  }}
                >
                  · {chip.full} ({chip.total})
                </span>
              </span>
            ))}
          </div>
        </div>

        <div className="w-full h-[195px]">
          <ResponsiveContainer width="100%" height="100%" debounce={250}>
            <AreaChart
              data={picWorkloadWithTotal}
              margin={{ top: 20, right: 10, left: -24, bottom: 0 }}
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
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="rgba(148,163,184,0.2)"
              />
              <XAxis
                dataKey="month"
                tick={{ fontSize: 10, fill: '#64748B' }}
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
                name="Nguyễn Thị Hồng Nhung"
                stroke="#2563EB"
                strokeWidth={2}
                fill="url(#nhungStream)"
                isAnimationActive={isChartAnimActive}
              />
              <Area
                type="monotone"
                dataKey="quyen"
                stackId="1"
                name="Lê Thị Thúy Quyên"
                stroke="#06B6D4"
                strokeWidth={2}
                fill="url(#quyenStream)"
                isAnimationActive={isChartAnimActive}
              />
              <Area
                type="monotone"
                dataKey="ladarat"
                stackId="1"
                name="คุณลดารัตน์ รัตน์สันเทียะ"
                stroke="#6366F1"
                strokeWidth={2}
                fill="url(#ladaratStream)"
                isAnimationActive={isChartAnimActive}
              >
                <LabelList
                  dataKey="total"
                  position="top"
                  fill="#1E293B"
                  fontSize={10.5}
                  fontWeight={800}
                  style={{
                    opacity: isExpanded ? 1 : 0,
                    transition: 'opacity 0.35s ease',
                    pointerEvents: 'none',
                  }}
                />
              </Area>
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>
    );
  }
);

interface Widget8Props {
  isExpanded: boolean;
  t: (typeof TRANSLATIONS)[Language]['overview'];
  burstRays: number[];
  totalPlanCount: number;
  totalActualCount: number;
  planCompletionPct: number;
  filteredPlanItemsLength: number;
}

const Widget8TotalActivities = memo<Widget8Props>(
  ({
    isExpanded,
    t,
    burstRays,
    totalPlanCount,
    totalActualCount,
    planCompletionPct,
    filteredPlanItemsLength,
  }) => {
    return (
      <section
        className={`w-full glass-card rounded-3xl p-5 flex flex-col items-center justify-between text-center ${
          isExpanded ? 'elastic-card-expanded' : ''
        }`}
      >
        <div className="w-full text-left min-w-0">
          <h2 className="font-display text-sm font-bold text-slate-900 truncate">{t.w8Title}</h2>
          <p className="text-[11px] text-slate-500 truncate">{t.w8Sub}</p>
        </div>

        <div className="relative flex items-center justify-center my-2 w-28 h-28 xl:w-32 xl:h-32 max-w-full aspect-square">
          <svg viewBox="0 0 140 140" className="w-full h-full">
            {burstRays.map((deg, idx) => {
              const rad = (deg * Math.PI) / 180;
              const inner = 42;
              const outer = idx % 3 === 0 ? 64 : 55;
              const x1 = 70 + inner * Math.cos(rad);
              const y1 = 70 + inner * Math.sin(rad);
              const x2 = 70 + outer * Math.cos(rad);
              const y2 = 70 + outer * Math.sin(rad);
              const active = idx < Math.max(8, Math.round((totalPlanCount / 280) * 36));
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
            <circle
              cx="70"
              cy="70"
              r="36"
              fill="rgba(255,255,255,0.85)"
              stroke="rgba(37,99,235,0.18)"
              strokeWidth="2"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono-num text-2xl font-extrabold text-slate-900">
              {totalPlanCount}
            </span>
            <span className="text-[10px] font-semibold text-blue-600">{t.w8CenterLabel}</span>
          </div>
        </div>

        <div className="w-full space-y-1">
          <div className="text-[11px] text-slate-600 font-medium">
            {filteredPlanItemsLength} {t.w8FooterSuffix}
          </div>
          <div
            className="rounded-xl bg-blue-50/85 border border-blue-200/70 px-2.5 py-1 text-[10.5px] font-mono-num text-blue-800 font-semibold truncate"
            style={{
              opacity: isExpanded ? 1 : 0,
              transition: 'opacity 0.35s ease',
            }}
          >
            {t.w1ActualName}: {totalActualCount}/{totalPlanCount} ({planCompletionPct}%)
          </div>
        </div>
      </section>
    );
  }
);

interface Widget9Props {
  isExpanded: boolean;
  t: (typeof TRANSLATIONS)[Language]['overview'];
  gcnValidCompliancePct: number;
  validOver1Yr: number;
  expiring6to12m: number;
  expiredCount: number;
  totalFarms: number;
  onNavigateGcnValid: () => void;
}

const Widget9GcnCompliance = memo<Widget9Props>(
  ({
    isExpanded,
    t,
    gcnValidCompliancePct,
    validOver1Yr,
    expiring6to12m,
    expiredCount,
    totalFarms,
    onNavigateGcnValid,
  }) => {
    return (
      <section
        className={`w-full cobalt-deep-card rounded-3xl p-5 text-white flex flex-col items-center justify-between text-center ${
          isExpanded ? 'elastic-card-expanded' : ''
        }`}
      >
        <div className="w-full text-left flex items-start justify-between gap-1 min-w-0">
          <div className="min-w-0">
            <h2 className="font-display text-sm font-bold text-white truncate">{t.w9Title}</h2>
            <p className="text-[11px] text-blue-100/85 truncate">{t.w9Sub}</p>
          </div>
          <ShieldCheck className="w-4 h-4 text-cyan-300 shrink-0" />
        </div>

        <div className="relative rounded-full border-4 border-white/45 bg-blue-950/45 overflow-hidden flex items-center justify-center my-2 w-28 h-28 xl:w-32 xl:h-32 max-w-full aspect-square shadow-[0_14px_30px_rgba(15,23,42,0.4),inset_0_4px_12px_rgba(15,23,42,0.5),inset_0_-4px_10px_rgba(103,232,249,0.28)]">
          <div
            className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-cyan-400 via-sky-400/95 to-cyan-200/85 transition-all duration-700"
            style={{ height: `${Math.max(12, Math.min(96, gcnValidCompliancePct))}%` }}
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
          <div className="pointer-events-none absolute top-1.5 left-4 right-4 h-6 rounded-full bg-gradient-to-b from-white/40 to-transparent" />
          <div className="relative z-10 flex flex-col items-center justify-center drop-shadow">
            <span className="font-mono-num text-2xl font-extrabold text-white">
              {gcnValidCompliancePct}%
            </span>
            <span className="text-[10px] font-medium text-white/90">{t.w9CenterLabel}</span>
          </div>
        </div>

        <div className="w-full space-y-1">
          <button
            onClick={onNavigateGcnValid}
            className="text-[11px] font-semibold text-cyan-200 hover:text-white underline underline-offset-2 cursor-pointer"
          >
            {validOver1Yr + expiring6to12m}/{totalFarms} {t.w9FooterSuffix}
          </button>
          <div
            className="rounded-xl bg-white/15 px-2.5 py-1 text-[10.5px] font-mono-num text-cyan-100 truncate"
            style={{
              opacity: isExpanded ? 1 : 0,
              transition: 'opacity 0.35s ease',
            }}
          >
            {t.w9ValidShort}: <strong className="text-white">{validOver1Yr}</strong> ·{' '}
            {t.w9ExpiredShort}: <strong className="text-rose-200">{expiredCount}</strong>
          </div>
        </div>
      </section>
    );
  }
);

interface Widget10Props {
  isExpanded: boolean;
  isChartAnimActive: boolean;
  t: (typeof TRANSLATIONS)[Language]['overview'];
  farmsUnit: string;
  gcnDonutItems: GcnDonutItem[];
  totalFarms: number;
  missingCert: number;
  onNavigateGcnStatus: (status: GcnStatusFilter) => void;
  onNavigateGcnAll: () => void;
}

const Widget10GcnDonut = memo<Widget10Props>(
  ({
    isExpanded,
    isChartAnimActive,
    t,
    farmsUnit,
    gcnDonutItems,
    totalFarms,
    missingCert,
    onNavigateGcnStatus,
    onNavigateGcnAll,
  }) => {
    return (
      <section
        className={`w-full glass-card rounded-3xl p-5 flex flex-col justify-between ${
          isExpanded ? 'elastic-card-expanded' : ''
        }`}
      >
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="min-w-0">
            <h2 className="font-display text-[15px] font-bold text-slate-900">{t.w10Title}</h2>
            <p className="text-xs text-slate-500 mt-0.5">{t.w10Sub}</p>
          </div>
          <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
        </div>

        <div className="flex items-center gap-3 flex-1 min-w-0">
          {/* Fixed-size Donut wrapper prevents expensive PieChart SVG relayout on flex transition */}
          <div className="relative w-[112px] h-[112px] xl:w-[122px] xl:h-[122px] shrink-0">
            <ResponsiveContainer width="100%" height="100%" debounce={250}>
              <PieChart>
                <Pie
                  data={gcnDonutItems}
                  dataKey="value"
                  nameKey="fullName"
                  cx="50%"
                  cy="50%"
                  innerRadius={33}
                  outerRadius={52}
                  paddingAngle={3}
                  isAnimationActive={isChartAnimActive}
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
                {totalFarms}
              </span>
              <span className="text-[9px] font-semibold text-slate-500">{t.w10FarmsLabel}</span>
            </div>
          </div>

          <div className="flex-1 min-w-0 space-y-1.5">
            {gcnDonutItems.map((item) => {
              const sharePct = totalFarms > 0 ? Math.round((item.value / totalFarms) * 100) : 0;
              return (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-1.5 text-[11px] py-0.5 border-b border-slate-200/50 last:border-b-0"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span
                      className="text-slate-700 truncate font-medium"
                      title={item.fullName}
                    >
                      {isExpanded ? item.fullName : item.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-mono-num font-bold text-slate-900">{item.value}</span>
                    <span
                      className="elastic-reveal font-mono-num text-[10px] text-slate-500"
                      style={{
                        maxWidth: isExpanded ? '46px' : '0px',
                        opacity: isExpanded ? 1 : 0,
                      }}
                    >
                      ({sharePct}%)
                    </span>
                    <button
                      onClick={() => onNavigateGcnStatus(item.key)}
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
              <strong className="font-mono-num text-slate-800">{missingCert}</strong>
            </span>
          </span>
          <button
            onClick={onNavigateGcnAll}
            className="font-semibold text-blue-600 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.w10OpenAll}
          </button>
        </div>
      </section>
    );
  }
);

/* ============================================================================
   MAIN OVERVIEW DASHBOARD CONTAINER
============================================================================ */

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

  // Enable Recharts draw animation only on initial load, then disable permanently for 60fps resize
  const [isChartAnimActive, setIsChartAnimActive] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setIsChartAnimActive(false);
    }, 950);
    return () => window.clearTimeout(timer);
  }, []);

  // Fluid Elastic Reflow on Hover with 220ms hoverIntent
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
      }, 220);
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

  // Stable callbacks so React.memo widgets skip re-renders when other cards hover
  const handleNavAnnualPlan = useCallback(() => onNavigateTab('annual-plan'), [onNavigateTab]);
  const handleNavIqa = useCallback(() => onNavigateTab('iqa-car'), [onNavigateTab]);
  const handleNavClauses = useCallback(() => onNavigateTab('clauses'), [onNavigateTab]);
  const handleNavGcnValid = useCallback(() => onNavigateTab('gcn', 'validOver1Yr'), [onNavigateTab]);
  const handleNavGcnAll = useCallback(() => onNavigateTab('gcn', 'all'), [onNavigateTab]);
  const handleNavGcnStatus = useCallback(
    (status: GcnStatusFilter) => onNavigateTab('gcn', status),
    [onNavigateTab]
  );
  const handleNavIqaGrade = useCallback(
    (grade: string) => onNavigateTab('iqa-car', undefined, grade),
    [onNavigateTab]
  );
  const handleChangeWeekly = useCallback(
    (weekly: string) => onUpdateFilter({ weekly }),
    [onUpdateFilter]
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

  const gcnDonutItems = useMemo<GcnDonutItem[]>(
    () => [
      {
        key: 'validOver1Yr',
        name: t.w10Legend.validOver1Yr,
        fullName: t.w10LegendFull.validOver1Yr,
        value: data.gcnSummary.validOver1Yr,
        color: '#2563EB',
      },
      {
        key: 'expiring6to12m',
        name: t.w10Legend.expiring6to12m,
        fullName: t.w10LegendFull.expiring6to12m,
        value: data.gcnSummary.expiring6to12m,
        color: '#06B6D4',
      },
      {
        key: 'expiringUnder6m',
        name: t.w10Legend.expiringUnder6m,
        fullName: t.w10LegendFull.expiringUnder6m,
        value: data.gcnSummary.expiringUnder6m,
        color: '#F59E0B',
      },
      {
        key: 'expiredCount',
        name: t.w10Legend.expiredCount,
        fullName: t.w10LegendFull.expiredCount,
        value: data.gcnSummary.expiredCount,
        color: '#EF4444',
      },
      {
        key: 'outdated6mUpdate',
        name: t.w10Legend.outdated6mUpdate,
        fullName: t.w10LegendFull.outdated6mUpdate,
        value: data.gcnSummary.outdated6mUpdate,
        color: '#8B5CF6',
      },
    ],
    [data.gcnSummary, t]
  );

  const gradeBarData: GradeBarItem[] = useMemo(() => {
    const hasGradeD = (data.gradeCounts.D || 0) > 0;
    const activeGrades = GRADE_STYLE_CONFIG.filter((cfg) => cfg.grade !== 'D' || hasGradeD);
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
      `grade-${filters.farmGroup}-${gradeBarData
        .map((g) => `${g.grade}${g.count}`)
        .join('-')}`,
    [filters.farmGroup, gradeBarData]
  );

  const calendarHighlights = useMemo<CalendarHighlightItem[]>(() => {
    const events: CalendarHighlightItem[] = [];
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
        {
          day: 9,
          label: `${lang === 'th' ? 'กำหนด CAR ฟาร์ม' : 'Hạn CAR Trại'} PHƯỚC THIỆN`,
          type: 'car',
        },
        {
          day: 17,
          label: `${lang === 'th' ? 'กำหนด CAR ฟาร์ม' : 'Hạn CAR Trại'} VĨNH THỤ`,
          type: 'car',
        },
        {
          day: 21,
          label: lang === 'th' ? 'ต่ออายุ ATTP กลุ่มฟาร์มเช่า' : 'Gia hạn ATTP nhóm trại thuê',
          type: 'gcn',
        }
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

  const localizedBeforeAfterSeries = useMemo(
    () =>
      data.beforeAfterSeries.map((pt) =>
        pt.label === 'Mục tiêu' ? { ...pt, label: t.w2TargetLabel } : pt
      ),
    [data.beforeAfterSeries, t.w2TargetLabel]
  );

  const localizedBreederSeries = useMemo<BreederSeriesPoint[]>(
    () =>
      data.breederVsFinisherSeries.map((pt, idx) => ({
        ...pt,
        metric: t.w4Metrics[idx] || pt.metric,
      })),
    [data.breederVsFinisherSeries, t.w4Metrics]
  );

  const peakBreederScore = useMemo(() => {
    return localizedBreederSeries.reduce(
      (best, cur) => (cur.breederScore > best.breederScore ? cur : best),
      localizedBreederSeries[0]
    );
  }, [localizedBreederSeries]);

  const clauseChartData = useMemo<ClauseChartItem[]>(
    () =>
      data.clauses.map((c, idx) => ({
        short: `${t.w5ClausePrefix} ${c.clauseNumber}`,
        fullTitle: clauseTitles[idx] || c.title,
        ncCount: c.ncCount,
      })),
    [data.clauses, clauseTitles, t.w5ClausePrefix]
  );

  const picWorkloadWithTotal = useMemo(
    () =>
      data.picWorkloadMonths.map((m) => ({
        ...m,
        total: m.nhung + m.quyen + m.ladarat,
      })),
    [data.picWorkloadMonths]
  );

  const burstRays = useMemo(() => Array.from({ length: 36 }, (_, i) => i * 10), []);
  const planCompletionPct =
    data.totalPlanCount > 0 ? Math.round((data.totalActualCount / data.totalPlanCount) * 100) : 0;

  return (
    <div className="space-y-4">
      {/* =================================================================
          ROW 1 (3 WIDGETS): Annual Plan | IQA Before/After | Quick Control & Calendar
      ================================================================== */}
      <div className="elastic-row">
        <div
          onMouseEnter={() => handleCardEnter('w1')}
          onMouseLeave={() => handleCardLeave('w1')}
          style={{ '--elastic-flex': row1Weights[0] } as React.CSSProperties}
          className="elastic-card flex min-w-0"
        >
          <Widget1AnnualPlan
            isExpanded={hoveredWidget === 'w1'}
            isChartAnimActive={isChartAnimActive}
            t={t}
            categoryLabels={categoryLabels}
            monthlyPlanVsActual={data.monthlyPlanVsActual}
            categoryProgress={data.categoryProgress}
            totalPlanCount={data.totalPlanCount}
            totalActualCount={data.totalActualCount}
            planCompletionPct={planCompletionPct}
            onNavigateAnnualPlan={handleNavAnnualPlan}
          />
        </div>

        <div
          onMouseEnter={() => handleCardEnter('w2')}
          onMouseLeave={() => handleCardLeave('w2')}
          style={{ '--elastic-flex': row1Weights[1] } as React.CSSProperties}
          className="elastic-card flex min-w-0"
        >
          <Widget2IqaBeforeAfter
            isExpanded={hoveredWidget === 'w2'}
            isChartAnimActive={isChartAnimActive}
            t={t}
            farmsUnit={farmsUnit}
            beforeAfterSeries={localizedBeforeAfterSeries}
            auditedFarmsCount={data.auditedFarmsCount}
            totalTargetFarms={data.totalTargetFarms}
            remainingFarmsCount={data.remainingFarmsCount}
            unrespondedFarmsCount={data.unrespondedFarmsCount}
            respondedFarmsCount={data.respondedFarmsCount}
            onNavigateIqa={handleNavIqa}
          />
        </div>

        <div
          onMouseEnter={() => handleCardEnter('w3')}
          onMouseLeave={() => handleCardLeave('w3')}
          style={{ '--elastic-flex': row1Weights[2] } as React.CSSProperties}
          className="elastic-card flex min-w-0"
        >
          <Widget3QuickCalendar
            isExpanded={hoveredWidget === 'w3'}
            t={t}
            weekly={filters.weekly}
            weeklyOptions={weeklyOptions}
            calendarHighlights={calendarHighlights}
            highlightDaySet={highlightDaySet}
            expiredCount={data.gcnSummary.expiredCount}
            outdated6mUpdate={data.gcnSummary.outdated6mUpdate}
            onChangeWeekly={handleChangeWeekly}
          />
        </div>
      </div>

      {/* =================================================================
          ROW 2 (3 WIDGETS): Cobalt Glowing Dual Line | 3-Step & 10 Clauses | NC & Grade Bar Chart
      ================================================================== */}
      <div className="elastic-row">
        <div
          onMouseEnter={() => handleCardEnter('w4')}
          onMouseLeave={() => handleCardLeave('w4')}
          style={{ '--elastic-flex': row2Weights[0] } as React.CSSProperties}
          className="elastic-card flex min-w-0"
        >
          <Widget4BreederVsFinisher
            isExpanded={hoveredWidget === 'w4'}
            isChartAnimActive={isChartAnimActive}
            t={t}
            localizedBreederSeries={localizedBreederSeries}
            peakBreederScore={peakBreederScore}
            avgReplyDays={data.avgReplyDays}
          />
        </div>

        <div
          onMouseEnter={() => handleCardEnter('w5')}
          onMouseLeave={() => handleCardLeave('w5')}
          style={{ '--elastic-flex': row2Weights[1] } as React.CSSProperties}
          className="elastic-card flex min-w-0"
        >
          <Widget5ClausesNc
            isExpanded={hoveredWidget === 'w5'}
            isChartAnimActive={isChartAnimActive}
            t={t}
            farmsUnit={farmsUnit}
            auditedFarmsCount={data.auditedFarmsCount}
            respondedFarmsCount={data.respondedFarmsCount}
            gradeACount={data.gradeCounts.A}
            gradeBCount={data.gradeCounts.B}
            ncBreakdown={data.ncBreakdown}
            clauseChartData={clauseChartData}
            onNavigateClauses={handleNavClauses}
          />
        </div>

        <div
          onMouseEnter={() => handleCardEnter('w6')}
          onMouseLeave={() => handleCardLeave('w6')}
          style={{ '--elastic-flex': row2Weights[2] } as React.CSSProperties}
          className="elastic-card flex min-w-0"
        >
          <Widget6GradeAndNc
            isExpanded={hoveredWidget === 'w6'}
            isChartAnimActive={isChartAnimActive}
            t={t}
            farmsUnit={farmsUnit}
            ncTotal={data.ncBreakdown.total}
            onTimeReplyRate={data.onTimeReplyRate}
            gradeChartKey={gradeChartKey}
            gradeBarData={gradeBarData}
            onNavigateIqaGrade={handleNavIqaGrade}
          />
        </div>
      </div>

      {/* =================================================================
          ROW 3 (4 WIDGETS): PIC Stream Chart | Radial Burst | Cobalt Liquid Ring | GCN Donut
      ================================================================== */}
      <div className="elastic-row elastic-row-4">
        <div
          onMouseEnter={() => handleCardEnter('w7')}
          onMouseLeave={() => handleCardLeave('w7')}
          style={{ '--elastic-flex': row3Weights[0] } as React.CSSProperties}
          className="elastic-card md:col-span-2 flex min-w-0"
        >
          <Widget7PicWorkload
            isExpanded={hoveredWidget === 'w7'}
            isChartAnimActive={isChartAnimActive}
            t={t}
            picTotals={data.picTotals}
            picWorkloadWithTotal={picWorkloadWithTotal}
          />
        </div>

        <div
          onMouseEnter={() => handleCardEnter('w8')}
          onMouseLeave={() => handleCardLeave('w8')}
          style={{ '--elastic-flex': row3Weights[1] } as React.CSSProperties}
          className="elastic-card flex min-w-0"
        >
          <Widget8TotalActivities
            isExpanded={hoveredWidget === 'w8'}
            t={t}
            burstRays={burstRays}
            totalPlanCount={data.totalPlanCount}
            totalActualCount={data.totalActualCount}
            planCompletionPct={planCompletionPct}
            filteredPlanItemsLength={data.filteredPlanItems.length}
          />
        </div>

        <div
          onMouseEnter={() => handleCardEnter('w9')}
          onMouseLeave={() => handleCardLeave('w9')}
          style={{ '--elastic-flex': row3Weights[2] } as React.CSSProperties}
          className="elastic-card flex min-w-0"
        >
          <Widget9GcnCompliance
            isExpanded={hoveredWidget === 'w9'}
            t={t}
            gcnValidCompliancePct={data.gcnValidCompliancePct}
            validOver1Yr={data.gcnSummary.validOver1Yr}
            expiring6to12m={data.gcnSummary.expiring6to12m}
            expiredCount={data.gcnSummary.expiredCount}
            totalFarms={data.gcnSummary.totalFarms}
            onNavigateGcnValid={handleNavGcnValid}
          />
        </div>

        <div
          onMouseEnter={() => handleCardEnter('w10')}
          onMouseLeave={() => handleCardLeave('w10')}
          style={{ '--elastic-flex': row3Weights[3] } as React.CSSProperties}
          className="elastic-card md:col-span-2 flex min-w-0"
        >
          <Widget10GcnDonut
            isExpanded={hoveredWidget === 'w10'}
            isChartAnimActive={isChartAnimActive}
            t={t}
            farmsUnit={farmsUnit}
            gcnDonutItems={gcnDonutItems}
            totalFarms={data.gcnSummary.totalFarms}
            missingCert={data.gcnSummary.missingCert}
            onNavigateGcnStatus={handleNavGcnStatus}
            onNavigateGcnAll={handleNavGcnAll}
          />
        </div>
      </div>
    </div>
  );
};
