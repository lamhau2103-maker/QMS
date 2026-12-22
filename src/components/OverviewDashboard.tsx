import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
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
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Inbox,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  ComputedQmsData,
  formatShortDayMonth,
  getWeek2027DateRange,
  hasActiveTimeFilter,
  isIgnoredEarlyJan2027,
  parseLocalDate,
} from '../utils/qmsFilters';
import {
  FarmGroupFilter,
  GcnStatusFilter,
  GlobalFilters,
  NavTab,
  NormalizedConcentratedComparisonCard,
  NormalizedSingleComparisonCard,
  PriorityAlertCategory,
  PriorityAlertItem,
  PriorityAlertsSummary,
} from '../types/qms';
import {
  CLAUSE_TITLES_I18N,
  GCN_STATUS_LABELS_I18N,
  Language,
  TRANSLATIONS,
} from '../i18n/translations';

type WidgetId = 'w2' | 'w3' | 'w4' | 'w4b' | 'w4c' | 'w5' | 'w6' | 'w9' | 'w10';

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const ROW1_WEIGHTS: Record<'default' | 'w2' | 'w3', [number, number]> = {
  default: [1.28, 0.92],
  w2: [1.55, 0.78],
  w3: [0.85, 1.35],
};

// Row 2: All 3 Quality & Reply Time comparison cards in ONE horizontal row
const ROW2_WEIGHTS: Record<'default' | 'w4' | 'w4b' | 'w4c', [number, number, number]> = {
  default: [1.14, 0.93, 0.93],
  w4: [1.56, 0.72, 0.72],
  w4b: [0.84, 1.44, 0.72],
  w4c: [0.84, 0.72, 1.44],
};

// Row 2B: Control (CAR & 10 Clauses) and Summary (NC & Grade) moved directly below Row 2
const ROW2B_WEIGHTS: Record<'default' | 'w5' | 'w6', [number, number]> = {
  default: [1.06, 0.94],
  w5: [1.36, 0.74],
  w6: [0.76, 1.34],
};

// Balanced 2-card Row 3 (Widget 9 & Widget 10)
const ROW3_WEIGHTS: Record<'default' | 'w9' | 'w10', [number, number]> = {
  default: [1, 1],
  w9: [1.3, 0.8],
  w10: [0.8, 1.3],
};

interface OverviewDashboardProps {
  lang: Language;
  data: ComputedQmsData;
  filters: GlobalFilters;
  onUpdateFilter: (patch: Partial<GlobalFilters>) => void;
  onNavigateTab: (tab: NavTab, gcnStatus?: GcnStatusFilter, iqaGrade?: string) => void;
  weeklyOptions?: string[];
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
  dateKey: string;
  day: number;
  label: string;
  type: 'car' | 'gcn';
}

interface CalendarDayFarmDetail {
  id: string;
  dateKey: string;
  day: number;
  farmName: string;
  farmType: string;
  region: string;
  type: 'car' | 'gcn';
  dateStr: string | null;
  statusTier: 'overdue' | 'expiring' | 'pending' | 'ok';
  grade?: string;
  scoreBefore?: number;
  scoreAfter?: number;
  ncTotal?: number;
  ncCR?: number;
  ncMA?: number;
  ncMi?: number;
  hasRepliedCar?: boolean;
  replyDaysSummary?: string;
  atdbStatus?: string;
  atdbExpiredDate?: string | null;
  atdbDaysLeft?: number | null;
  attpStatus?: string;
  attpExpiredDate?: string | null;
  attpDaysLeft?: number | null;
  updateStatus?: string;
  linkedAlerts: PriorityAlertItem[];
  targetTab: 'iqa-car' | 'gcn';
  targetGcnStatus?: GcnStatusFilter;
}

interface ClauseChartItem {
  short: string;
  fullTitle: string;
  ncCount: number;
}

interface ComparisonBarPoint {
  category: 'CR' | 'MA' | 'Mi';
  breeder: number;
  finisher: number;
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
   MEMOIZED WIDGETS (Prevent unrelated re-renders on hover)
============================================================================ */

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

function getMonth2027DateRange(monthNum: number): {
  from: string;
  to: string;
  labelRange: string;
} {
  const safeMonth = Math.max(1, Math.min(12, Math.floor(monthNum)));
  const mm = String(safeMonth).padStart(2, '0');
  const startDay = safeMonth === 1 ? 4 : 1;
  const lastDay = new Date(2027, safeMonth, 0).getDate();
  const ddStart = String(startDay).padStart(2, '0');
  const ddEnd = String(lastDay).padStart(2, '0');
  return {
    from: `2027-${mm}-${ddStart}`,
    to: `2027-${mm}-${ddEnd}`,
    labelRange: `${ddStart}/${mm}–${ddEnd}/${mm}`,
  };
}

interface Widget3Props {
  isExpanded: boolean;
  t: (typeof TRANSLATIONS)[Language]['overview'];
  farmsUnit: string;
  allWeeksLabel: string;
  weekPrefix: string;
  weekFilter: 'all' | number;
  dateFrom: string;
  dateTo: string;
  calendarHighlights: CalendarHighlightItem[];
  highlightDateMap: Map<string, 'car' | 'gcn'>;
  priorityAlerts: PriorityAlertsSummary;
  onChangeWeekFilter: (val: 'all' | number) => void;
  onChangeMonthFilter: (monthVal: 'all' | number) => void;
  onOpenPriorityModal: () => void;
  onSelectCalendarDate: (dateKey: string) => void;
}

const Widget3QuickCalendar = memo<Widget3Props>(
  ({
    isExpanded,
    t,
    farmsUnit,
    allWeeksLabel,
    weekPrefix,
    weekFilter,
    dateFrom,
    dateTo,
    calendarHighlights,
    highlightDateMap,
    priorityAlerts,
    onChangeWeekFilter,
    onChangeMonthFilter,
    onOpenPriorityModal,
    onSelectCalendarDate,
  }) => {
    const [controlMode, setControlMode] = useState<'week' | 'month'>(() =>
      weekFilter === 'all' && (dateFrom || dateTo) ? 'month' : 'week'
    );
    const [viewYear, setViewYear] = useState<number>(() => {
      if (typeof weekFilter === 'number') {
        return getWeek2027DateRange(weekFilter).start.getFullYear();
      }
      const d = parseLocalDate(dateFrom || dateTo);
      return d ? d.getFullYear() : 2027;
    });
    const [viewMonth, setViewMonth] = useState<number>(() => {
      if (typeof weekFilter === 'number') {
        return getWeek2027DateRange(weekFilter).start.getMonth();
      }
      const d = parseLocalDate(dateFrom || dateTo);
      return d ? d.getMonth() : 0;
    });

    // Automatically jump calendar view & control mode when global week/month/date filters change
    useEffect(() => {
      if (typeof weekFilter === 'number' && Number.isFinite(weekFilter)) {
        const { start } = getWeek2027DateRange(weekFilter);
        setViewYear(start.getFullYear());
        setViewMonth(start.getMonth());
        setControlMode('week');
        return;
      }
      const parsedFrom = dateFrom ? parseLocalDate(dateFrom) : null;
      const parsedTo = dateTo ? parseLocalDate(dateTo) : null;
      const anchor = parsedFrom || parsedTo;
      if (anchor) {
        setViewYear(anchor.getFullYear());
        setViewMonth(anchor.getMonth());
        setControlMode('month');
      }
    }, [weekFilter, dateFrom, dateTo]);

    const weekOpts = useMemo(
      () =>
        Array.from({ length: 52 }, (_, idx) => {
          const w = idx + 1;
          const { start, end } = getWeek2027DateRange(w);
          return {
            value: w,
            label: `${weekPrefix} ${w} (${formatShortDayMonth(start)}–${formatShortDayMonth(end)})`,
          };
        }),
      [weekPrefix]
    );

    const monthOpts = useMemo(
      () =>
        Array.from({ length: 12 }, (_, idx) => {
          const m = idx + 1;
          const range = getMonth2027DateRange(m);
          return {
            value: m,
            from: range.from,
            to: range.to,
            label: `${t.w3MonthPrefix} ${String(m).padStart(2, '0')}/2027 (${range.labelRange})`,
          };
        }),
      [t.w3MonthPrefix]
    );

    const selectedMonthValue = useMemo(() => {
      if (weekFilter !== 'all' || (!dateFrom && !dateTo)) return 'all';
      const match = monthOpts.find(
        (m) =>
          (dateFrom === m.from && dateTo === m.to) ||
          (m.value === 1 && dateFrom === '2027-01-01' && dateTo === m.to)
      );
      return match ? String(match.value) : 'all';
    }, [weekFilter, dateFrom, dateTo, monthOpts]);

    // Selected time range for highlighting exact days on the calendar grid
    const activeRange = useMemo<{ startKey: string; endKey: string } | null>(() => {
      if (typeof weekFilter === 'number' && Number.isFinite(weekFilter)) {
        const { start, end } = getWeek2027DateRange(weekFilter);
        return { startKey: toDateKey(start), endKey: toDateKey(end) };
      }
      const parsedFrom = dateFrom ? parseLocalDate(dateFrom) : null;
      const parsedTo = dateTo ? parseLocalDate(dateTo) : null;
      if (parsedFrom && parsedTo) {
        const a = toDateKey(parsedFrom);
        const b = toDateKey(parsedTo);
        return a <= b ? { startKey: a, endKey: b } : { startKey: b, endKey: a };
      }
      if (parsedFrom) {
        const k = toDateKey(parsedFrom);
        return { startKey: k, endKey: k };
      }
      if (parsedTo) {
        const k = toDateKey(parsedTo);
        return { startKey: k, endKey: k };
      }
      return null;
    }, [weekFilter, dateFrom, dateTo]);

    // Build accurate Monday-first calendar cells for (viewYear, viewMonth)
    const calendarCells = useMemo(() => {
      const firstWeekday = (new Date(viewYear, viewMonth, 1).getDay() + 6) % 7;
      const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
      const cells: Array<{ day: number; dateKey: string } | null> = [];
      for (let i = 0; i < firstWeekday; i++) {
        cells.push(null);
      }
      for (let day = 1; day <= daysInMonth; day++) {
        const d = new Date(viewYear, viewMonth, day, 12, 0, 0, 0);
        cells.push({ day, dateKey: toDateKey(d) });
      }
      return cells;
    }, [viewYear, viewMonth]);

    const handlePrevMonth = useCallback(() => {
      setViewMonth((prev) => {
        if (prev === 0) {
          setViewYear((y) => Math.max(2025, y - 1));
          return 11;
        }
        return prev - 1;
      });
    }, []);

    const handleNextMonth = useCallback(() => {
      setViewMonth((prev) => {
        if (prev === 11) {
          setViewYear((y) => Math.min(2030, y + 1));
          return 0;
        }
        return prev + 1;
      });
    }, []);

    const eventLabelByKey = useMemo(() => {
      const map = new Map<string, string>();
      calendarHighlights.forEach((ev) => {
        if (!map.has(ev.dateKey)) map.set(ev.dateKey, ev.label);
      });
      return map;
    }, [calendarHighlights]);

    const monthTitle = `${t.w3CalendarTitlePrefix} ${String(viewMonth + 1).padStart(2, '0')}/${viewYear}`;
    const totalAlertCount = priorityAlerts.items.length;

    return (
      <section
        className={`w-full glass-card rounded-3xl p-5 flex flex-col justify-between gap-3 ${
          isExpanded ? 'elastic-card-expanded' : ''
        }`}
      >
        <div className="flex flex-col gap-2 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <div className="inline-flex rounded-xl bg-slate-100/90 border border-slate-200/80 p-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setControlMode('week')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                  controlMode === 'week'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.w3ModeWeek}
              </button>
              <button
                type="button"
                onClick={() => setControlMode('month')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                  controlMode === 'month'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.w3ModeMonth}
              </button>
            </div>

            {controlMode === 'week' ? (
              <select
                value={weekFilter === 'all' ? 'all' : String(weekFilter)}
                onChange={(e) => {
                  const v = e.target.value;
                  onChangeWeekFilter(v === 'all' ? 'all' : Number(v));
                }}
                aria-label={allWeeksLabel}
                className="flex-1 min-w-0 h-8.5 px-2.5 rounded-xl bg-white/85 border border-slate-200/80 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30 cursor-pointer"
              >
                <option value="all">{allWeeksLabel}</option>
                {weekOpts.map((w) => (
                  <option key={w.value} value={String(w.value)}>
                    {w.label}
                  </option>
                ))}
              </select>
            ) : (
              <select
                value={selectedMonthValue}
                onChange={(e) => {
                  const v = e.target.value;
                  onChangeMonthFilter(v === 'all' ? 'all' : Number(v));
                }}
                aria-label={t.w3AllMonths}
                className="flex-1 min-w-0 h-8.5 px-2.5 rounded-xl bg-white/85 border border-slate-200/80 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30 cursor-pointer"
              >
                <option value="all">{t.w3AllMonths}</option>
                {monthOpts.map((m) => (
                  <option key={m.value} value={String(m.value)}>
                    {m.label}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        <div className="rounded-2xl bg-white/60 border border-white/80 p-3">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 min-w-0">
              <CalendarIcon className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span className="truncate">{monthTitle}</span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handlePrevMonth}
                title={t.w3PrevMonth}
                aria-label={t.w3PrevMonth}
                className="w-6 h-6 rounded-lg bg-white/80 border border-slate-200/80 text-slate-600 hover:text-blue-700 hover:bg-blue-50 flex items-center justify-center cursor-pointer transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                title={t.w3NextMonth}
                aria-label={t.w3NextMonth}
                className="w-6 h-6 rounded-lg bg-white/80 border border-slate-200/80 text-slate-600 hover:text-blue-700 hover:bg-blue-50 flex items-center justify-center cursor-pointer transition-colors"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-slate-400 mb-1">
            {t.w3Days.map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-mono-num">
            {calendarCells.map((cell, idx) => {
              if (!cell) {
                return <div key={`empty-${idx}`} className="h-6" />;
              }
              const { day, dateKey } = cell;
              const eventType = highlightDateMap.get(dateKey);
              const isInActiveRange =
                activeRange !== null &&
                dateKey >= activeRange.startKey &&
                dateKey <= activeRange.endKey;
              const formattedCellDate = `${String(day).padStart(2, '0')}/${String(
                viewMonth + 1
              ).padStart(2, '0')}/${viewYear}`;
              const tooltipLabel = eventLabelByKey.get(dateKey) || formattedCellDate;

              if (eventType === 'car' || eventType === 'gcn') {
                return (
                  <button
                    key={dateKey}
                    type="button"
                    onClick={() => onSelectCalendarDate(dateKey)}
                    title={tooltipLabel}
                    aria-label={tooltipLabel}
                    className={`h-6 rounded-lg flex items-center justify-center font-bold text-white shadow-sm cursor-pointer transition-all hover:scale-105 hover:brightness-110 active:scale-95 focus:outline-none focus:ring-2 focus:ring-blue-300 ${
                      eventType === 'car' ? 'bg-blue-600' : 'bg-amber-500'
                    } ${isInActiveRange ? 'ring-2 ring-cyan-300 ring-offset-1' : ''}`}
                  >
                    {day}
                  </button>
                );
              }
              return (
                <div
                  key={dateKey}
                  title={tooltipLabel}
                  className={`h-6 rounded-lg flex items-center justify-center transition-colors ${
                    isInActiveRange
                      ? 'bg-blue-100/95 text-blue-800 font-bold ring-1 ring-blue-300/90'
                      : 'text-slate-600 hover:bg-slate-200/60'
                  }`}
                >
                  {day}
                </div>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenPriorityModal}
          className="w-full text-left rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 p-3.5 text-white shadow-md cursor-pointer hover:brightness-105 hover:-translate-y-0.5 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-400/70"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-blue-50 truncate">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="truncate">{t.w3PriorityReminder}</span>
            </span>
            <span className="px-2 py-0.5 rounded-full bg-white/15 text-[10.5px] font-mono-num font-bold text-white shrink-0">
              {totalAlertCount} {t.w3Alerts}
            </span>
          </div>

          <p className="mt-1.5 text-xs font-semibold leading-snug text-white truncate font-mono-num">
            {t.w3OverdueLabel}: {priorityAlerts.overdueFarmCount} {farmsUnit} • {t.w3ExpiringLabel}:{' '}
            {priorityAlerts.expiringFarmCount} {farmsUnit}
          </p>

          <div className="mt-1.5 text-[10.5px] font-medium text-cyan-200 flex items-center justify-between gap-2">
            <span className="truncate">{t.w3ClickToView}</span>
          </div>
        </button>
      </section>
    );
  }
);

interface PriorityAlertsModalProps {
  open: boolean;
  onClose: () => void;
  t: (typeof TRANSLATIONS)[Language]['overview'];
  farmsUnit: string;
  priorityAlerts: PriorityAlertsSummary;
  onNavigateItem: (item: PriorityAlertItem) => void;
}

function formatPriorityDate(dateStr: string | null): string | null {
  const parsed = parseLocalDate(dateStr);
  if (!parsed) return dateStr;
  const dd = String(parsed.getDate()).padStart(2, '0');
  const mm = String(parsed.getMonth() + 1).padStart(2, '0');
  const yyyy = parsed.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

const PriorityAlertsModal: React.FC<PriorityAlertsModalProps> = ({
  open,
  onClose,
  t,
  farmsUnit,
  priorityAlerts,
  onNavigateItem,
}) => {
  const [filterSeverity, setFilterSeverity] = useState<'all' | 'overdue' | 'expiring'>('all');
  const m = t.priorityModal;

  useEffect(() => {
    if (!open) return;
    setFilterSeverity('all');
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  const visibleItems = useMemo(() => {
    if (filterSeverity === 'all') return priorityAlerts.items;
    return priorityAlerts.items.filter((it) => it.severity === filterSeverity);
  }, [priorityAlerts.items, filterSeverity]);

  if (!open) return null;

  const getCategoryLabel = (cat: PriorityAlertCategory) => {
    if (cat === 'ATDB') return m.catAtdb;
    if (cat === 'ATTP') return m.catAttp;
    if (cat === 'OUTDATED_6M') return m.catOutdated6m;
    return m.catCarLog;
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={m.title}
    >
      <div
        className="w-full max-w-3xl rounded-3xl bg-white/92 backdrop-blur-xl border border-white/85 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Glass Header */}
        <div className="cobalt-card px-5 py-4 text-white flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0 mt-0.5">
              <ShieldAlert className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-base sm:text-lg font-extrabold text-white truncate">
                {m.title}
              </h3>
              <p className="text-xs text-blue-100/90 mt-0.5">{m.sub}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={m.closeBtn}
            className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Summary & Quick Severity Filter Bar */}
        <div className="px-5 py-3 bg-slate-50/85 border-b border-slate-200/75 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFilterSeverity('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                filterSeverity === 'all'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              {m.filterAll} ({priorityAlerts.items.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterSeverity('overdue')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                filterSeverity === 'overdue'
                  ? 'bg-red-600 text-white shadow-sm'
                  : 'bg-red-50 text-red-700 border border-red-200 hover:bg-red-100'
              }`}
            >
              {m.filterOverdue}: {priorityAlerts.overdueFarmCount} {farmsUnit} (
              {priorityAlerts.overdueAlertCount})
            </button>
            <button
              type="button"
              onClick={() => setFilterSeverity('expiring')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                filterSeverity === 'expiring'
                  ? 'bg-amber-500 text-white shadow-sm'
                  : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
              }`}
            >
              {m.filterExpiring}: {priorityAlerts.expiringFarmCount} {farmsUnit} (
              {priorityAlerts.expiringAlertCount})
            </button>
          </div>
        </div>

        {/* Prioritized Alert Rows */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-2.5 flex-1">
          {visibleItems.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">{m.empty}</div>
          ) : (
            visibleItems.map((item) => {
              const isOverdue = item.severity === 'overdue';
              const absDays = Math.abs(item.daysDelta);
              const formattedDate = formatPriorityDate(item.expiredDate);

              return (
                <div
                  key={item.id}
                  className={`rounded-2xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all ${
                    isOverdue
                      ? 'bg-red-50/90 border-red-200 hover:border-red-300'
                      : 'bg-amber-50/90 border-amber-200 hover:border-amber-300'
                  }`}
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-[10.5px] font-extrabold tracking-wide text-white shadow-xs ${
                          isOverdue ? 'bg-red-600' : 'bg-amber-500'
                        }`}
                      >
                        {isOverdue ? m.badgeOverdue : m.badgeExpiring}
                        {' · '}
                        {isOverdue
                          ? `${m.overduePrefix} ${absDays} ${m.daysUnit}`
                          : `${m.remainingPrefix} ${absDays} ${m.daysUnit}`}
                      </span>

                      <span className="px-2 py-0.5 rounded-lg bg-white/90 border border-slate-200/80 text-[10.5px] font-bold text-slate-700">
                        {getCategoryLabel(item.category)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="font-display text-sm font-extrabold text-slate-900">
                        {item.farmName}
                      </span>
                      <span className="text-[11px] font-medium text-slate-500">
                        {item.farmType} · {item.region}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-600">
                      <span>
                        {m.expiredDateLabel}:{' '}
                        <strong className="font-mono-num text-slate-800">
                          {formattedDate || m.notAvailable}
                        </strong>
                      </span>
                      <span
                        className={`font-mono-num font-bold ${
                          isOverdue ? 'text-red-700' : 'text-amber-700'
                        }`}
                      >
                        {isOverdue
                          ? `${m.overduePrefix} ${absDays} ${m.daysUnit}`
                          : `${m.remainingPrefix} ${absDays} ${m.daysUnit}`}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigateItem(item)}
                    className={`shrink-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold shadow-xs transition-all cursor-pointer whitespace-nowrap ${
                      isOverdue
                        ? 'bg-red-600 hover:bg-red-700 text-white'
                        : 'bg-amber-500 hover:bg-amber-600 text-white'
                    }`}
                  >
                    <span>{item.targetTab === 'gcn' ? m.openGcnBtn : m.openCarBtn}</span>
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

interface CalendarDayAlertModalProps {
  dateKey: string | null;
  items: CalendarDayFarmDetail[];
  lang: Language;
  t: (typeof TRANSLATIONS)[Language]['overview'];
  farmsUnit: string;
  onClose: () => void;
  onNavigateItem: (tab: 'iqa-car' | 'gcn', gcnStatus?: GcnStatusFilter) => void;
}

const CalendarDayAlertModal: React.FC<CalendarDayAlertModalProps> = ({
  dateKey,
  items,
  lang,
  t,
  farmsUnit,
  onClose,
  onNavigateItem,
}) => {
  const m = t.priorityModal;
  const cm = t.calendarDayModal;
  const gcnStatusLabels = GCN_STATUS_LABELS_I18N[lang];

  useEffect(() => {
    if (dateKey === null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [dateKey, onClose]);

  if (dateKey === null) return null;

  const parsedDate = parseLocalDate(dateKey);
  const formattedDay = parsedDate
    ? `${String(parsedDate.getDate()).padStart(2, '0')}/${String(
        parsedDate.getMonth() + 1
      ).padStart(2, '0')}/${parsedDate.getFullYear()}`
    : dateKey;

  const getCategoryLabel = (cat: PriorityAlertCategory) => {
    if (cat === 'ATDB') return m.catAtdb;
    if (cat === 'ATTP') return m.catAttp;
    if (cat === 'OUTDATED_6M') return m.catOutdated6m;
    return m.catCarLog;
  };

  const translateGcnStatus = (status?: string) => {
    if (!status) return m.notAvailable;
    return gcnStatusLabels[status] || status;
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${cm.titlePrefix} ${formattedDay}`}
    >
      <div
        className="w-full max-w-2xl rounded-3xl bg-white/92 backdrop-blur-xl border border-white/85 shadow-2xl overflow-hidden flex flex-col max-h-[86vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="cobalt-card px-5 py-4 text-white flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0 mt-0.5">
              <CalendarIcon className="w-5 h-5 text-cyan-200" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-base sm:text-lg font-extrabold text-white truncate">
                {cm.titlePrefix} {formattedDay}
              </h3>
              <p className="text-xs text-blue-100/90 mt-0.5">
                {cm.subSuffix} · <span className="font-mono-num font-bold">{items.length}</span>{' '}
                {farmsUnit}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={m.closeBtn}
            className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-3 flex-1">
          {items.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">{cm.empty}</div>
          ) : (
            items.map((item) => {
              const isOverdue = item.statusTier === 'overdue';
              const isExpiring = item.statusTier === 'expiring';
              const isPending = item.statusTier === 'pending';

              const cardStyle = isOverdue
                ? 'bg-red-50/90 border-red-200 hover:border-red-300'
                : isExpiring || isPending
                ? 'bg-amber-50/90 border-amber-200 hover:border-amber-300'
                : 'bg-emerald-50/75 border-emerald-200 hover:border-emerald-300';

              const badgeStyle = isOverdue
                ? 'bg-red-600'
                : isExpiring || isPending
                ? 'bg-amber-500'
                : 'bg-emerald-600';

              const badgeLabel = isOverdue
                ? cm.badgeOverdue
                : isExpiring
                ? cm.badgeExpiring
                : isPending
                ? cm.badgePendingCar
                : cm.badgeOk;

              const btnStyle = isOverdue
                ? 'bg-red-600 hover:bg-red-700 text-white'
                : isExpiring || isPending
                ? 'bg-amber-500 hover:bg-amber-600 text-white'
                : 'bg-blue-600 hover:bg-blue-700 text-white';

              return (
                <div
                  key={item.id}
                  className={`rounded-2xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all ${cardStyle}`}
                >
                  <div className="min-w-0 space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-[10.5px] font-extrabold tracking-wide text-white shadow-xs ${badgeStyle}`}
                      >
                        {badgeLabel}
                      </span>

                      <span
                        className={`px-2 py-0.5 rounded-lg text-[10.5px] font-bold border ${
                          item.type === 'car'
                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                            : 'bg-amber-100/80 text-amber-800 border-amber-200'
                        }`}
                      >
                        {item.type === 'car' ? cm.carTag : cm.gcnTag}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="font-display text-sm font-extrabold text-slate-900">
                        {item.farmName}
                      </span>
                      <span className="text-[11px] font-medium text-slate-500">
                        {item.farmType} · {item.region}
                      </span>
                    </div>

                    {item.type === 'car' ? (
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-700">
                        {item.grade && (
                          <span>
                            Grade:{' '}
                            <strong className="font-mono-num text-slate-900">{item.grade}</strong>
                          </span>
                        )}
                        {typeof item.scoreBefore === 'number' && (
                          <span>
                            {cm.scoreLabel}:{' '}
                            <strong className="font-mono-num text-blue-700">
                              {item.scoreBefore}
                              {item.scoreAfter && item.scoreAfter > 0 ? ` → ${item.scoreAfter}` : ''}
                            </strong>
                          </span>
                        )}
                        {typeof item.ncTotal === 'number' && (
                          <span>
                            {cm.ncLabel}:{' '}
                            <strong className="font-mono-num text-rose-700">
                              {item.ncTotal}
                            </strong>{' '}
                            <span className="text-slate-500 font-mono-num">
                              (CR {item.ncCR ?? 0} / MA {item.ncMA ?? 0} / Mi {item.ncMi ?? 0})
                            </span>
                          </span>
                        )}
                        <span>
                          {cm.reportSentLabel}:{' '}
                          <strong className="font-mono-num text-slate-800">
                            {formatPriorityDate(item.dateStr) || m.notAvailable}
                          </strong>
                        </span>
                        <span>
                          {cm.carReplyLabel}:{' '}
                          <strong
                            className={
                              item.hasRepliedCar ? 'text-emerald-700' : 'text-amber-700'
                            }
                          >
                            {item.hasRepliedCar
                              ? `${cm.respondedPrefix}${
                                  item.replyDaysSummary ? ` (${item.replyDaysSummary})` : ''
                                }`
                              : cm.waitingCarReply}
                          </strong>
                        </span>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-700">
                        <span>
                          {cm.atdbLabel}:{' '}
                          <strong className="text-slate-900">
                            {translateGcnStatus(item.atdbStatus)}
                          </strong>
                          {item.atdbExpiredDate ? (
                            <span className="font-mono-num text-slate-500">
                              {' '}
                              ({formatPriorityDate(item.atdbExpiredDate)})
                            </span>
                          ) : null}
                        </span>
                        {item.attpStatus && (
                          <span>
                            {cm.attpLabel}:{' '}
                            <strong className="text-slate-900">
                              {translateGcnStatus(item.attpStatus)}
                            </strong>
                            {item.attpExpiredDate ? (
                              <span className="font-mono-num text-slate-500">
                                {' '}
                                ({formatPriorityDate(item.attpExpiredDate)})
                              </span>
                            ) : null}
                          </span>
                        )}
                        {item.updateStatus && (
                          <span>
                            {cm.updateStatusLabel}:{' '}
                            <strong className="text-slate-900">
                              {translateGcnStatus(item.updateStatus)}
                            </strong>
                          </span>
                        )}
                      </div>
                    )}

                    {item.linkedAlerts.length > 0 && (
                      <div className="pt-1 flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">
                          {cm.priorityWarningLabel}:
                        </span>
                        {item.linkedAlerts.map((al) => {
                          const alOverdue = al.severity === 'overdue';
                          const absD = Math.abs(al.daysDelta);
                          return (
                            <span
                              key={al.id}
                              className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold font-mono-num ${
                                alOverdue
                                  ? 'bg-red-100 text-red-800 border border-red-200'
                                  : 'bg-amber-100 text-amber-800 border border-amber-200'
                              }`}
                            >
                              {getCategoryLabel(al.category)} ·{' '}
                              {alOverdue
                                ? `${m.overduePrefix} ${absD} ${m.daysUnit}`
                                : `${m.remainingPrefix} ${absD} ${m.daysUnit}`}
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigateItem(item.targetTab, item.targetGcnStatus)}
                    className={`shrink-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold shadow-xs transition-all cursor-pointer whitespace-nowrap ${btnStyle}`}
                  >
                    <span>{item.targetTab === 'gcn' ? m.openGcnBtn : m.openCarBtn}</span>
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

interface MetricComparisonPanelProps {
  title: string;
  subtitle: string;
  badgeText: string;
  data: ComparisonBarPoint[];
  unitSuffix: string;
  tooltipUnit: string;
  yDomainMin: number;
  farmGroup: FarmGroupFilter;
  isChartAnimActive: boolean;
  t: (typeof TRANSLATIONS)[Language]['overview'];
  breederGradId: string;
  finisherGradId: string;
  breederStartColor: string;
  breederEndColor: string;
  finisherStartColor: string;
  finisherEndColor: string;
}

const renderComparisonBarLabel = (
  labelProps: any,
  fill: string,
  dimmed: boolean,
  unitSuffix = ''
) => {
  const { x, y, width, value } = labelProps;
  if (typeof x !== 'number' || typeof y !== 'number' || typeof width !== 'number') {
    return null;
  }
  const numVal = Number(value ?? 0);
  if (Number.isNaN(numVal)) return null;
  return (
    <text
      x={x + width / 2}
      y={y - 6}
      textAnchor="middle"
      fill={fill}
      fillOpacity={dimmed ? 0.4 : 1}
      fontSize={10.5}
      fontWeight={800}
      className="font-mono-num"
      style={{ pointerEvents: 'none' }}
    >
      {numVal}
      {unitSuffix}
    </text>
  );
};

const MetricComparisonPanel: React.FC<MetricComparisonPanelProps> = ({
  title,
  subtitle,
  badgeText,
  data,
  unitSuffix,
  tooltipUnit,
  yDomainMin,
  farmGroup,
  isChartAnimActive,
  t,
  breederGradId,
  finisherGradId,
  breederStartColor,
  breederEndColor,
  finisherStartColor,
  finisherEndColor,
}) => {
  const breederDimmed = farmGroup === 'finisher';
  const finisherDimmed = farmGroup === 'breeder';

  return (
    <div className="rounded-2xl bg-white/10 border border-white/20 p-2.5 flex flex-col justify-between transition-all duration-300 min-w-0">
      <div className="flex items-start justify-between gap-1.5 mb-1.5">
        <div className="min-w-0">
          <div className="text-xs font-bold text-white truncate" title={title}>
            {title}
          </div>
          <div className="text-[10px] text-blue-100/80 truncate">{subtitle}</div>
        </div>

        <div className="rounded-lg bg-white/15 border border-white/20 px-1.5 py-0.5 text-[10px] font-semibold text-blue-50 font-mono-num shrink-0">
          {badgeText}
        </div>
      </div>

      <div className="w-full h-[182px]">
        <ResponsiveContainer width="100%" height="100%" debounce={250}>
          <BarChart
            data={data}
            margin={{ top: 24, right: 4, left: 4, bottom: 2 }}
            barGap={4}
            barCategoryGap="20%"
          >
            <defs>
              <linearGradient id={breederGradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={breederStartColor} />
                <stop offset="100%" stopColor={breederEndColor} />
              </linearGradient>
              <linearGradient id={finisherGradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={finisherStartColor} />
                <stop offset="100%" stopColor={finisherEndColor} />
              </linearGradient>
            </defs>

            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="rgba(255,255,255,0.14)"
            />
            <XAxis
              dataKey="category"
              tick={{ fontSize: 11, fill: '#F8FAFC', fontWeight: 700 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              hide
              domain={[
                0,
                (dataMax: number) => Math.max(yDomainMin, Math.ceil(dataMax * 1.28)),
              ]}
            />
            <Tooltip
              cursor={{ fill: 'rgba(255,255,255,0.08)', radius: 8 }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const pt = payload[0]?.payload as ComparisonBarPoint | undefined;
                if (!pt) return null;
                return (
                  <div className="rounded-xl bg-slate-900/95 border border-white/20 px-3 py-2 text-xs text-white shadow-xl">
                    <div className="font-bold text-cyan-200 mb-1">
                      {title} · {pt.category}
                    </div>
                    <div className="flex items-center justify-between gap-3 font-mono-num">
                      <span className="text-sky-300">{t.w4BreederShort}:</span>
                      <strong>
                        {pt.breeder}
                        {tooltipUnit}
                      </strong>
                    </div>
                    <div className="flex items-center justify-between gap-3 font-mono-num mt-0.5">
                      <span className="text-amber-300">{t.w4FinisherShort}:</span>
                      <strong>
                        {pt.finisher}
                        {tooltipUnit}
                      </strong>
                    </div>
                  </div>
                );
              }}
            />
            <Bar
              dataKey="breeder"
              name={t.w4BreederFull}
              fill={`url(#${breederGradId})`}
              fillOpacity={breederDimmed ? 0.35 : 1}
              maxBarSize={22}
              radius={[6, 6, 2, 2]}
              isAnimationActive={isChartAnimActive}
            >
              <LabelList
                dataKey="breeder"
                content={(props: any) =>
                  renderComparisonBarLabel(props, '#E0F2FE', breederDimmed, unitSuffix)
                }
              />
            </Bar>
            <Bar
              dataKey="finisher"
              name={t.w4FinisherFull}
              fill={`url(#${finisherGradId})`}
              fillOpacity={finisherDimmed ? 0.35 : 1}
              maxBarSize={22}
              radius={[6, 6, 2, 2]}
              isAnimationActive={isChartAnimActive}
            >
              <LabelList
                dataKey="finisher"
                content={(props: any) =>
                  renderComparisonBarLabel(props, '#FEF3C7', finisherDimmed, unitSuffix)
                }
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

interface ComparisonEmptyStateProps {
  title: string;
  hint: string;
  activeFilterLabel: string | null;
}

const ComparisonEmptyState: React.FC<ComparisonEmptyStateProps> = ({
  title,
  hint,
  activeFilterLabel,
}) => (
  <div className="flex-1 min-h-[208px] rounded-2xl bg-white/10 border border-dashed border-white/25 px-5 py-6 flex flex-col items-center justify-center text-center gap-2">
    <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center text-cyan-100">
      <Inbox className="w-5 h-5" />
    </div>
    <div className="text-sm font-bold text-white">{title}</div>
    <p className="text-xs text-blue-100/85 max-w-[360px] leading-relaxed">{hint}</p>
    {activeFilterLabel && (
      <span className="mt-1 inline-flex items-center rounded-lg bg-white/15 border border-white/25 px-2.5 py-1 text-[11px] font-semibold text-cyan-100 font-mono-num">
        {activeFilterLabel}
      </span>
    )}
  </div>
);

interface SingleGroupBarPoint {
  category: 'CR' | 'MA' | 'Mi';
  value: number;
  isNa: boolean;
}

interface SingleMetricBarPanelProps {
  title: string;
  subtitle: string;
  badgeText: string;
  data: SingleGroupBarPoint[];
  tooltipUnit: string;
  yDomainMin: number;
  isChartAnimActive: boolean;
  t: (typeof TRANSLATIONS)[Language]['overview'];
  maGradId: string;
  miGradId: string;
  maStartColor: string;
  maEndColor: string;
  miStartColor: string;
  miEndColor: string;
  maLabelColor: string;
  miLabelColor: string;
  maTooltipClass: string;
  miTooltipClass: string;
}

const renderSingleGroupBarLabel = (
  labelProps: any,
  points: SingleGroupBarPoint[],
  naLabel: string,
  maFill: string,
  miFill: string,
  crFill = '#FECDD3'
) => {
  const { x, y, width, value, index } = labelProps;
  if (typeof x !== 'number' || typeof y !== 'number' || typeof width !== 'number') {
    return null;
  }
  const pt = typeof index === 'number' ? points[index] : undefined;
  if (pt?.isNa) {
    const cx = x + width / 2;
    return (
      <g style={{ pointerEvents: 'none' }}>
        <line
          x1={x + 4}
          x2={x + width - 4}
          y1={y - 2}
          y2={y - 2}
          stroke="rgba(226,232,240,0.65)"
          strokeWidth={2}
          strokeDasharray="4 3"
          strokeLinecap="round"
        />
        <text
          x={cx}
          y={y - 11}
          textAnchor="middle"
          fill="#CBD5E1"
          fontSize={10}
          fontWeight={700}
          className="font-mono-num"
        >
          {naLabel}
        </text>
      </g>
    );
  }
  const numVal = Number(value ?? 0);
  if (Number.isNaN(numVal)) return null;
  const fill = pt?.category === 'CR' ? crFill : pt?.category === 'Mi' ? miFill : maFill;
  return (
    <text
      x={x + width / 2}
      y={y - 7}
      textAnchor="middle"
      fill={fill}
      fontSize={11}
      fontWeight={800}
      className="font-mono-num"
      style={{ pointerEvents: 'none' }}
    >
      {numVal}
    </text>
  );
};

const SingleMetricBarPanel: React.FC<SingleMetricBarPanelProps> = ({
  title,
  subtitle,
  badgeText,
  data,
  tooltipUnit,
  yDomainMin,
  isChartAnimActive,
  t,
  maGradId,
  miGradId,
  maStartColor,
  maEndColor,
  miStartColor,
  miEndColor,
  maLabelColor,
  miLabelColor,
  maTooltipClass,
  miTooltipClass,
}) => (
  <div className="rounded-2xl bg-white/10 border border-white/20 p-2.5 flex flex-col justify-between transition-all duration-300 min-w-0">
    <div className="flex items-start justify-between gap-1.5 mb-1.5">
      <div className="min-w-0">
        <div className="text-xs font-bold text-white truncate" title={title}>
          {title}
        </div>
        <div className="text-[10px] text-blue-100/80 truncate">{subtitle}</div>
      </div>

      <div className="rounded-lg bg-white/15 border border-white/20 px-1.5 py-0.5 text-[10px] font-semibold text-blue-50 font-mono-num shrink-0">
        {badgeText}
      </div>
    </div>

    <div className="w-full h-[182px]">
      <ResponsiveContainer width="100%" height="100%" debounce={250}>
        <BarChart
          data={data}
          margin={{ top: 26, right: 4, left: 4, bottom: 2 }}
          barCategoryGap="24%"
        >
          <defs>
            <linearGradient id={`${maGradId}_cr`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FDA4AF" />
              <stop offset="100%" stopColor="#F43F5E" />
            </linearGradient>
            <linearGradient id={maGradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={maStartColor} />
              <stop offset="100%" stopColor={maEndColor} />
            </linearGradient>
            <linearGradient id={miGradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={miStartColor} />
              <stop offset="100%" stopColor={miEndColor} />
            </linearGradient>
          </defs>

          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="rgba(255,255,255,0.14)"
          />
          <XAxis
            dataKey="category"
            tick={{ fontSize: 11, fill: '#F8FAFC', fontWeight: 700 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            hide
            domain={[
              0,
              (dataMax: number) => Math.max(yDomainMin, Math.ceil(dataMax * 1.28)),
            ]}
          />
          <Tooltip
            cursor={{ fill: 'rgba(255,255,255,0.08)', radius: 8 }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const pt = payload[0]?.payload as SingleGroupBarPoint | undefined;
              if (!pt) return null;
              if (pt.isNa) {
                return (
                  <div className="rounded-xl bg-slate-900/95 border border-white/20 px-3 py-2 text-xs text-white shadow-xl">
                    <div className="font-bold text-slate-200 mb-0.5">
                      {title} · CR ({t.w4NotApplicable})
                    </div>
                    <div className="text-[11px] text-slate-300">{t.w4CrNaTooltip}</div>
                  </div>
                );
              }
              const colorClass =
                pt.category === 'CR'
                  ? 'text-rose-300'
                  : pt.category === 'Mi'
                  ? miTooltipClass
                  : maTooltipClass;
              return (
                <div className="rounded-xl bg-slate-900/95 border border-white/20 px-3 py-2 text-xs text-white shadow-xl">
                  <div className="font-bold text-cyan-200 mb-1">
                    {title} · {pt.category}
                  </div>
                  <div className="flex items-center justify-between gap-3 font-mono-num">
                    <span className={colorClass}>{pt.category}:</span>
                    <strong>
                      {pt.value}
                      {tooltipUnit}
                    </strong>
                  </div>
                </div>
              );
            }}
          />
          <Bar
            dataKey="value"
            maxBarSize={36}
            radius={[8, 8, 2, 2]}
            isAnimationActive={isChartAnimActive}
          >
            {data.map((entry) => (
              <Cell
                key={entry.category}
                fill={
                  entry.isNa
                    ? 'transparent'
                    : entry.category === 'CR'
                    ? `url(#${maGradId}_cr)`
                    : entry.category === 'MA'
                    ? `url(#${maGradId})`
                    : `url(#${miGradId})`
                }
              />
            ))}
            <LabelList
              dataKey="value"
              content={(props: any) =>
                renderSingleGroupBarLabel(
                  props,
                  data,
                  t.w4NotApplicable,
                  maLabelColor,
                  miLabelColor
                )
              }
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  </div>
);

interface Widget4Props {
  isExpanded: boolean;
  isChartAnimActive: boolean;
  isTimeFiltered: boolean;
  activeFilterLabel: string | null;
  t: (typeof TRANSLATIONS)[Language]['overview'];
  farmsUnit: string;
  farmGroup: FarmGroupFilter;
  card: NormalizedConcentratedComparisonCard;
}

const Widget4BreederVsFinisher = memo<Widget4Props>(
  ({
    isExpanded,
    isChartAnimActive,
    isTimeFiltered,
    activeFilterLabel,
    t,
    farmsUnit,
    farmGroup,
    card,
  }) => {
    const breederMetrics = card.breeder;
    const finisherMetrics = card.finisher;

    const ncComparisonData = useMemo<ComparisonBarPoint[]>(
      () => [
        { category: 'CR', breeder: breederMetrics.ncCR, finisher: finisherMetrics.ncCR },
        { category: 'MA', breeder: breederMetrics.ncMA, finisher: finisherMetrics.ncMA },
        { category: 'Mi', breeder: breederMetrics.ncMi, finisher: finisherMetrics.ncMi },
      ],
      [breederMetrics, finisherMetrics]
    );

    const replyComparisonData = useMemo<ComparisonBarPoint[]>(
      () => [
        { category: 'CR', breeder: breederMetrics.replyCR, finisher: finisherMetrics.replyCR },
        { category: 'MA', breeder: breederMetrics.replyMA, finisher: finisherMetrics.replyMA },
        { category: 'Mi', breeder: breederMetrics.replyMi, finisher: finisherMetrics.replyMi },
      ],
      [breederMetrics, finisherMetrics]
    );

    const breederTotalNc = breederMetrics.ncCR + breederMetrics.ncMA + breederMetrics.ncMi;
    const finisherTotalNc = finisherMetrics.ncCR + finisherMetrics.ncMA + finisherMetrics.ncMi;

    return (
      <section
        className={`w-full cobalt-card rounded-3xl p-4 text-white flex flex-col justify-between relative ${
          isExpanded ? 'elastic-card-expanded' : ''
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-2 mb-3 relative z-10">
          <div className="min-w-0">
            <h2 className="font-display text-[14.5px] font-bold text-white leading-snug">{t.w4Title}</h2>
            <p className="text-[11px] text-blue-100/85 mt-0.5">{t.w4Sub}</p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] font-semibold text-blue-50 shrink-0">
            <div
              className={`inline-flex items-center gap-1 rounded-xl bg-white/12 border px-2 py-1 transition-opacity ${
                farmGroup === 'breeder'
                  ? 'border-cyan-300/85 bg-white/20'
                  : farmGroup === 'finisher'
                  ? 'border-white/15 opacity-60'
                  : 'border-white/20'
              }`}
            >
              <span className="w-2 h-2 rounded-sm bg-cyan-300 inline-block shrink-0" />
              <span>{t.w4BreederShort}</span>
              <span className="font-mono-num text-[10px] text-cyan-100/90">
                ({breederMetrics.auditedFarms} {farmsUnit} · {breederMetrics.avgScoreBefore}
                {breederMetrics.avgScoreAfter > 0 ? `→${breederMetrics.avgScoreAfter}` : ''})
              </span>
            </div>

            <div
              className={`inline-flex items-center gap-1 rounded-xl bg-white/12 border px-2 py-1 transition-opacity ${
                farmGroup === 'finisher'
                  ? 'border-amber-300/85 bg-white/20'
                  : farmGroup === 'breeder'
                  ? 'border-white/15 opacity-60'
                  : 'border-white/20'
              }`}
            >
              <span className="w-2 h-2 rounded-sm bg-amber-300 inline-block shrink-0" />
              <span>{t.w4FinisherShort}</span>
              <span className="font-mono-num text-[10px] text-amber-100/90">
                ({finisherMetrics.auditedFarms} {farmsUnit} · {finisherMetrics.avgScoreBefore}
                {finisherMetrics.avgScoreAfter > 0 ? `→${finisherMetrics.avgScoreAfter}` : ''})
              </span>
            </div>
          </div>
        </div>

        {/* Panel 1: NC Count (Breeder vs Finisher) | Panel 2: Reply Time (Breeder vs Finisher) */}
        {!card.hasData ? (
          <ComparisonEmptyState
            title={t.w4EmptyTitle}
            hint={isTimeFiltered ? t.w4EmptyFilteredHint : t.w4EmptySourceHint}
            activeFilterLabel={activeFilterLabel}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 flex-1 min-w-0">
            <MetricComparisonPanel
              title={t.w4NcPanelTitle}
              subtitle={`${t.w4BreederShort} vs ${t.w4FinisherShort} · CR / MA / Mi`}
              badgeText={`${breederTotalNc} vs ${finisherTotalNc}`}
              data={ncComparisonData}
              unitSuffix=""
              tooltipUnit={` ${t.w5NcUnit}`}
              yDomainMin={12}
              farmGroup={farmGroup}
              isChartAnimActive={isChartAnimActive}
              t={t}
              breederGradId="w4NcBreederGrad"
              finisherGradId="w4NcFinisherGrad"
              breederStartColor="#67E8F9"
              breederEndColor="#0EA5E9"
              finisherStartColor="#FDE68A"
              finisherEndColor="#F59E0B"
            />

            <MetricComparisonPanel
              title={t.w4ReplyPanelTitle}
              subtitle={`${t.w4BreederShort} vs ${t.w4FinisherShort} · CR / MA / Mi (${t.priorityModal.daysUnit})`}
              badgeText={t.priorityModal.daysUnit}
              data={replyComparisonData}
              unitSuffix=""
              tooltipUnit={t.dayShort}
              yDomainMin={8}
              farmGroup={farmGroup}
              isChartAnimActive={isChartAnimActive}
              t={t}
              breederGradId="w4ReplyBreederGrad"
              finisherGradId="w4ReplyFinisherGrad"
              breederStartColor="#34D399"
              breederEndColor="#059669"
              finisherStartColor="#F472B6"
              finisherEndColor="#DB2777"
            />
          </div>
        )}
      </section>
    );
  }
);

interface WidgetSingleGroupComparisonProps {
  title: string;
  card: NormalizedSingleComparisonCard;
  isExpanded: boolean;
  isChartAnimActive: boolean;
  isTimeFiltered: boolean;
  activeFilterLabel: string | null;
  t: (typeof TRANSLATIONS)[Language]['overview'];
  farmsUnit: string;
  idPrefix: string;
}

const WidgetSingleGroupComparison = memo<WidgetSingleGroupComparisonProps>(
  ({
    title,
    card,
    isExpanded,
    isChartAnimActive,
    isTimeFiltered,
    activeFilterLabel,
    t,
    farmsUnit,
    idPrefix,
  }) => {
    const ncData = useMemo<SingleGroupBarPoint[]>(
      () => [
        { category: 'CR', value: card.ncCR, isNa: !card.hasCrData },
        { category: 'MA', value: card.ncMA, isNa: false },
        { category: 'Mi', value: card.ncMi, isNa: false },
      ],
      [card.hasCrData, card.ncCR, card.ncMA, card.ncMi]
    );

    const replyData = useMemo<SingleGroupBarPoint[]>(
      () => [
        { category: 'CR', value: card.replyCR, isNa: !card.hasCrData },
        { category: 'MA', value: card.replyMA, isNa: false },
        { category: 'Mi', value: card.replyMi, isNa: false },
      ],
      [card.hasCrData, card.replyCR, card.replyMA, card.replyMi]
    );

    const scoreDelta = Number((card.avgScoreAfter - card.avgScoreBefore).toFixed(1));
    const totalBadgeText = `${card.farmCount} ${farmsUnit} · ${t.w4TotalLabel} ${card.totalNc} ${t.w4NcShortUnit}`;
    const subAxisLabel = card.hasCrData ? 'CR / MA / Mi' : 'CR (N/A) / MA / Mi';
    const avgReplyDisplay = card.avgReplyDaysAll > 0 ? card.avgReplyDaysAll : card.avgReportDays;

    return (
      <section
        className={`w-full cobalt-card rounded-3xl p-4 text-white flex flex-col justify-between relative ${
          isExpanded ? 'elastic-card-expanded' : ''
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-2 mb-2 relative z-10">
          <div className="min-w-0">
            <h2 className="font-display text-[14.5px] font-bold text-white leading-snug">{title}</h2>
            <p className="text-[11px] text-blue-100/85 mt-0.5">{t.w4SingleSub}</p>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 border border-white/25 px-2 py-1 text-[10.5px] font-semibold text-blue-50 font-mono-num shrink-0">
            <span className="w-2 h-2 rounded-full bg-cyan-300 inline-block shrink-0" />
            <span>{totalBadgeText}</span>
          </div>
        </div>

        {/* Compact KPI Strip: Score Before -> After, NC Breakdown, Avg Reply Days */}
        <div className="grid grid-cols-3 gap-1.5 mb-2.5 text-[10.5px] relative z-10">
          <div className="rounded-xl bg-white/10 border border-white/18 px-2 py-1.5 min-w-0">
            <div className="text-[9.5px] text-blue-100/80 truncate">{t.w4ScoreLabel}</div>
            <div className="font-mono-num font-bold text-white truncate">
              {card.avgScoreBefore}%→{card.avgScoreAfter}%
              {scoreDelta > 0 && (
                <span className="ml-1 text-emerald-300 text-[9.5px]">+{scoreDelta}</span>
              )}
            </div>
          </div>

          <div className="rounded-xl bg-white/10 border border-white/18 px-2 py-1.5 min-w-0">
            <div className="text-[9.5px] text-blue-100/80 truncate">
              {t.w4TotalLabel} {t.w4NcShortUnit}
            </div>
            <div className="font-mono-num font-bold text-amber-200 truncate">
              {card.ncCR}/{card.ncMA}/{card.ncMi}
            </div>
          </div>

          <div className="rounded-xl bg-white/10 border border-white/18 px-2 py-1.5 min-w-0">
            <div className="text-[9.5px] text-blue-100/80 truncate">{t.w4AvgReplyShort}</div>
            <div className="font-mono-num font-bold text-cyan-200 truncate">
              {avgReplyDisplay}
              {t.dayShort}
            </div>
          </div>
        </div>

        {!card.hasData && (
          <div className="mb-2 flex items-center justify-between gap-2 rounded-xl bg-white/12 border border-white/20 px-2.5 py-1 text-[10px] text-blue-50/90 relative z-10">
            <span className="truncate">
              {card.hasSource && isTimeFiltered ? t.w4EmptyFilteredHint : t.w4PendingApiHint}
            </span>
            {activeFilterLabel && (
              <span className="font-mono-num font-semibold text-cyan-200 shrink-0">
                {activeFilterLabel}
              </span>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 flex-1 min-w-0">
          <SingleMetricBarPanel
            title={t.w4NcPanelTitle}
            subtitle={subAxisLabel}
            badgeText={`${t.w4TotalLabel} ${card.totalNc} ${t.w4NcShortUnit}`}
            data={ncData}
            tooltipUnit={` ${t.w5NcUnit}`}
            yDomainMin={12}
            isChartAnimActive={isChartAnimActive}
            t={t}
            maGradId={`${idPrefix}NcMaGrad`}
            miGradId={`${idPrefix}NcMiGrad`}
            maStartColor="#67E8F9"
            maEndColor="#0EA5E9"
            miStartColor="#FDE68A"
            miEndColor="#F59E0B"
            maLabelColor="#E0F2FE"
            miLabelColor="#FEF3C7"
            maTooltipClass="text-sky-300"
            miTooltipClass="text-amber-300"
          />

          <SingleMetricBarPanel
            title={t.w4ReplyPanelTitle}
            subtitle={`${subAxisLabel} (${t.priorityModal.daysUnit})`}
            badgeText={t.priorityModal.daysUnit}
            data={replyData}
            tooltipUnit={t.dayShort}
            yDomainMin={8}
            isChartAnimActive={isChartAnimActive}
            t={t}
            maGradId={`${idPrefix}ReplyMaGrad`}
            miGradId={`${idPrefix}ReplyMiGrad`}
            maStartColor="#34D399"
            maEndColor="#059669"
            miStartColor="#F472B6"
            miEndColor="#DB2777"
            maLabelColor="#D1FAE5"
            miLabelColor="#FCE7F3"
            maTooltipClass="text-emerald-300"
            miTooltipClass="text-pink-300"
          />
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

interface Widget9Props {
  isExpanded: boolean;
  t: (typeof TRANSLATIONS)[Language]['overview'];
  gcnValidCompliancePct: number;
  validOver1Yr: number;
  expiring6to12m: number;
  expiringUnder6m: number;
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
    expiringUnder6m,
    expiredCount,
    totalFarms,
    onNavigateGcnValid,
  }) => {
    return (
      <section
        className={`w-full cobalt-deep-card rounded-3xl p-5 text-white flex flex-col justify-between gap-3 ${
          isExpanded ? 'elastic-card-expanded' : ''
        }`}
      >
        <div className="w-full text-left flex items-start justify-between gap-2 min-w-0">
          <div className="min-w-0">
            <h2 className="font-display text-[15px] font-bold text-white truncate">{t.w9Title}</h2>
            <p className="text-xs text-blue-100/85 truncate mt-0.5">{t.w9Sub}</p>
          </div>
          <ShieldCheck className="w-4 h-4 text-cyan-300 shrink-0 mt-0.5" />
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-5 flex-1">
          <div className="relative rounded-full border-4 border-white/45 bg-blue-950/45 overflow-hidden flex items-center justify-center w-32 h-32 shrink-0 aspect-square shadow-[0_14px_30px_rgba(15,23,42,0.4),inset_0_4px_12px_rgba(15,23,42,0.5),inset_0_-4px_10px_rgba(103,232,249,0.28)]">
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

          <div className="flex-1 w-full grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl bg-white/12 border border-white/18 px-3 py-2.5 text-left">
              <div className="text-[10.5px] text-blue-100/85 truncate">
                {t.w10Legend.validOver1Yr}
              </div>
              <div className="font-mono-num text-lg font-extrabold text-white mt-0.5">
                {validOver1Yr}
              </div>
            </div>
            <div className="rounded-2xl bg-white/12 border border-white/18 px-3 py-2.5 text-left">
              <div className="text-[10.5px] text-blue-100/85 truncate">
                {t.w10Legend.expiring6to12m}
              </div>
              <div className="font-mono-num text-lg font-extrabold text-cyan-200 mt-0.5">
                {expiring6to12m}
              </div>
            </div>
            <div className="rounded-2xl bg-white/12 border border-white/18 px-3 py-2.5 text-left">
              <div className="text-[10.5px] text-blue-100/85 truncate">
                {t.w10Legend.expiringUnder6m}
              </div>
              <div className="font-mono-num text-lg font-extrabold text-amber-300 mt-0.5">
                {expiringUnder6m}
              </div>
            </div>
            <div className="rounded-2xl bg-white/12 border border-white/18 px-3 py-2.5 text-left">
              <div className="text-[10.5px] text-blue-100/85 truncate">
                {t.w10Legend.expiredCount}
              </div>
              <div className="font-mono-num text-lg font-extrabold text-rose-200 mt-0.5">
                {expiredCount}
              </div>
            </div>
          </div>
        </div>

        <div className="pt-2 border-t border-white/15 flex items-center justify-between text-[11px] gap-2">
          <span className="text-blue-100/90 font-mono-num">
            {validOver1Yr + expiring6to12m}/{totalFarms} {t.w9FooterSuffix}
          </span>
          <button
            onClick={onNavigateGcnValid}
            className="font-semibold text-cyan-200 hover:text-white underline underline-offset-2 cursor-pointer whitespace-nowrap"
          >
            {t.w10ViewDetail} →
          </button>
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
}) => {
  const t = TRANSLATIONS[lang].overview;
  const shellT = TRANSLATIONS[lang].shell;
  const farmsUnit = shellT.farmsUnit;
  const clauseTitles = CLAUSE_TITLES_I18N[lang];

  // Enable Recharts draw animation only on initial load, then disable permanently for 60fps resize
  const [isChartAnimActive, setIsChartAnimActive] = useState(true);
  const [priorityModalOpen, setPriorityModalOpen] = useState(false);
  const [selectedCalendarDateKey, setSelectedCalendarDateKey] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setIsChartAnimActive(false);
    }, 950);
    return () => window.clearTimeout(timer);
  }, []);

  const handleOpenPriorityModal = useCallback(() => setPriorityModalOpen(true), []);
  const handleClosePriorityModal = useCallback(() => setPriorityModalOpen(false), []);
  const handleNavigatePriorityItem = useCallback(
    (item: PriorityAlertItem) => {
      setPriorityModalOpen(false);
      if (item.targetTab === 'gcn') {
        onNavigateTab('gcn', item.targetGcnStatus || 'all');
      } else {
        onNavigateTab('iqa-car');
      }
    },
    [onNavigateTab]
  );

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

  const handleResetHoverImmediate = useCallback(() => {
    clearHoverTimers();
    setHoveredWidget(null);
  }, [clearHoverTimers]);

  useEffect(() => {
    const onDocLeave = () => handleResetHoverImmediate();
    const onWindowBlur = () => handleResetHoverImmediate();
    document.addEventListener('mouseleave', onDocLeave);
    window.addEventListener('blur', onWindowBlur);
    return () => {
      document.removeEventListener('mouseleave', onDocLeave);
      window.removeEventListener('blur', onWindowBlur);
    };
  }, [handleResetHoverImmediate]);

  useEffect(() => {
    if (priorityModalOpen || selectedCalendarDateKey !== null) {
      handleResetHoverImmediate();
    }
  }, [priorityModalOpen, selectedCalendarDateKey, handleResetHoverImmediate]);

  const handleCardEnter = useCallback(
    (id: WidgetId) => {
      clearHoverTimers();
      hoverTimerRef.current = window.setTimeout(() => {
        setHoveredWidget(id);
      }, 220);
    },
    [clearHoverTimers]
  );

  const handleCardLeave = useCallback(() => {
    clearHoverTimers();
    leaveTimerRef.current = window.setTimeout(() => {
      setHoveredWidget(null);
    }, 70);
  }, [clearHoverTimers]);

  // Stable callbacks so React.memo widgets skip re-renders when other cards hover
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
  const handleChangeWeekFilter = useCallback(
    (weekFilter: 'all' | number) =>
      onUpdateFilter(
        weekFilter === 'all' ? { weekFilter } : { weekFilter, dateFrom: '', dateTo: '' }
      ),
    [onUpdateFilter]
  );
  const handleChangeMonthFilter = useCallback(
    (monthVal: 'all' | number) => {
      if (monthVal === 'all') {
        onUpdateFilter({ dateFrom: '', dateTo: '' });
        return;
      }
      const { from, to } = getMonth2027DateRange(monthVal);
      onUpdateFilter({ weekFilter: 'all', dateFrom: from, dateTo: to });
    },
    [onUpdateFilter]
  );

  const row1Key: 'default' | 'w2' | 'w3' =
    hoveredWidget === 'w2' || hoveredWidget === 'w3' ? hoveredWidget : 'default';
  const row2Key: 'default' | 'w4' | 'w4b' | 'w4c' =
    hoveredWidget === 'w4' || hoveredWidget === 'w4b' || hoveredWidget === 'w4c'
      ? hoveredWidget
      : 'default';
  const row2bKey: 'default' | 'w5' | 'w6' =
    hoveredWidget === 'w5' || hoveredWidget === 'w6' ? hoveredWidget : 'default';
  const row3Key: 'default' | 'w9' | 'w10' =
    hoveredWidget === 'w9' || hoveredWidget === 'w10' ? hoveredWidget : 'default';

  const row1Weights = ROW1_WEIGHTS[row1Key];
  const row2Weights = ROW2_WEIGHTS[row2Key];
  const row2bWeights = ROW2B_WEIGHTS[row2bKey];
  const row3Weights = ROW3_WEIGHTS[row3Key];

  const isTimeFiltered = hasActiveTimeFilter(filters);
  const activeFilterLabel = useMemo(() => {
    if (typeof filters.weekFilter === 'number' && Number.isFinite(filters.weekFilter)) {
      const { start, end } = getWeek2027DateRange(filters.weekFilter);
      return `${shellT.weekPrefix} ${filters.weekFilter} (${formatShortDayMonth(start)}–${formatShortDayMonth(end)})`;
    }
    const fromDate = filters.dateFrom ? parseLocalDate(filters.dateFrom) : null;
    const toDate = filters.dateTo ? parseLocalDate(filters.dateTo) : null;
    if (fromDate && toDate) {
      return `${formatShortDayMonth(fromDate)}/${fromDate.getFullYear()} – ${formatShortDayMonth(toDate)}/${toDate.getFullYear()}`;
    }
    if (fromDate) {
      return `${shellT.dateFromLabel}: ${formatShortDayMonth(fromDate)}/${fromDate.getFullYear()}`;
    }
    if (toDate) {
      return `${shellT.dateToLabel}: ${formatShortDayMonth(toDate)}/${toDate.getFullYear()}`;
    }
    return null;
  }, [filters.weekFilter, filters.dateFrom, filters.dateTo, shellT.weekPrefix, shellT.dateFromLabel, shellT.dateToLabel]);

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
      `grade-${filters.farmGroup}-${filters.weekFilter}-${filters.dateFrom}-${filters.dateTo}-${gradeBarData
        .map((g) => `${g.grade}${g.count}`)
        .join('-')}`,
    [filters.farmGroup, filters.weekFilter, filters.dateFrom, filters.dateTo, gradeBarData]
  );

  const calendarHighlights = useMemo<CalendarHighlightItem[]>(() => {
    const events: CalendarHighlightItem[] = [];
    data.filteredAllFarms.forEach((f) => {
      if (f.reportSentDate) {
        const d = parseLocalDate(f.reportSentDate);
        if (d && !isIgnoredEarlyJan2027(d)) {
          events.push({
            dateKey: toDateKey(d),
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
        const d = parseLocalDate(exp);
        if (d && !isIgnoredEarlyJan2027(d)) {
          events.push({
            dateKey: toDateKey(d),
            day: d.getDate(),
            label: `${lang === 'th' ? 'ต่ออายุ GCN' : 'Gia hạn GCN'} ${g.farmName}`,
            type: 'gcn',
          });
        }
      }
    });
    if (!isTimeFiltered && events.length === 0) {
      events.push(
        {
          dateKey: '2027-01-09',
          day: 9,
          label: `${lang === 'th' ? 'กำหนด CAR ฟาร์ม' : 'Hạn CAR Trại'} PHƯỚC THIỆN`,
          type: 'car',
        },
        {
          dateKey: '2027-01-17',
          day: 17,
          label: `${lang === 'th' ? 'กำหนด CAR ฟาร์ม' : 'Hạn CAR Trại'} VĨNH THỤ`,
          type: 'car',
        },
        {
          dateKey: '2027-01-21',
          day: 21,
          label: lang === 'th' ? 'ต่ออายุ ATTP กลุ่มฟาร์มเช่า' : 'Gia hạn ATTP nhóm trại thuê',
          type: 'gcn',
        }
      );
    }
    return events;
  }, [data.filteredAllFarms, data.filteredGcnRecords, isTimeFiltered, lang]);

  const handleSelectCalendarDate = useCallback(
    (dateKey: string) => setSelectedCalendarDateKey(dateKey),
    []
  );
  const handleCloseCalendarDayModal = useCallback(() => setSelectedCalendarDateKey(null), []);
  const handleNavigateCalendarDayItem = useCallback(
    (tab: 'iqa-car' | 'gcn', gcnStatus?: GcnStatusFilter) => {
      setSelectedCalendarDateKey(null);
      if (tab === 'gcn') {
        onNavigateTab('gcn', gcnStatus || 'all');
      } else {
        onNavigateTab('iqa-car');
      }
    },
    [onNavigateTab]
  );

  const highlightDateMap = useMemo(() => {
    const map = new Map<string, 'car' | 'gcn'>();
    calendarHighlights.forEach((e) => {
      if (!map.has(e.dateKey)) map.set(e.dateKey, e.type);
    });
    return map;
  }, [calendarHighlights]);

  const calendarDayDetailsMap = useMemo(() => {
    const map = new Map<string, CalendarDayFarmDetail[]>();
    const alertsByFarm = new Map<string, PriorityAlertItem[]>();
    data.priorityAlerts.items.forEach((al) => {
      const key = al.farmName.trim().toLowerCase();
      const existing = alertsByFarm.get(key) || [];
      existing.push(al);
      alertsByFarm.set(key, existing);
    });

    const addToDate = (dateKey: string, detail: CalendarDayFarmDetail) => {
      if (!highlightDateMap.has(dateKey)) return;
      const list = map.get(dateKey) || [];
      list.push(detail);
      map.set(dateKey, list);
    };

    data.filteredAllFarms.forEach((f, idx) => {
      if (!f.reportSentDate) return;
      const d = parseLocalDate(f.reportSentDate);
      if (!d || isIgnoredEarlyJan2027(d)) return;
      const dateKey = toDateKey(d);
      const day = d.getDate();
      const linkedAlerts = alertsByFarm.get(f.farmName.trim().toLowerCase()) || [];
      const hasRepliedCar =
        (f.replyDaysCR || 0) > 0 || (f.replyDaysMA || 0) > 0 || (f.replyDaysMi || 0) > 0;
      const statusTier: CalendarDayFarmDetail['statusTier'] = linkedAlerts.some(
        (a) => a.severity === 'overdue'
      )
        ? 'overdue'
        : linkedAlerts.some((a) => a.severity === 'expiring')
        ? 'expiring'
        : !hasRepliedCar
        ? 'pending'
        : 'ok';
      const replyParts = [
        f.replyDaysCR > 0 ? `CR ${f.replyDaysCR}${t.dayShort}` : '',
        f.replyDaysMA > 0 ? `MA ${f.replyDaysMA}${t.dayShort}` : '',
        f.replyDaysMi > 0 ? `Mi ${f.replyDaysMi}${t.dayShort}` : '',
      ].filter(Boolean);

      addToDate(dateKey, {
        id: `cal-car-${f.farmName}-${idx}`,
        dateKey,
        day,
        farmName: f.farmName,
        farmType: f.farmType,
        region: f.region || 'South',
        type: 'car',
        dateStr: f.reportSentDate,
        statusTier,
        grade: f.grade,
        scoreBefore: f.scoreBefore,
        scoreAfter: f.scoreAfter,
        ncTotal: f.nc.total,
        ncCR: f.nc.CR,
        ncMA: f.nc.MA,
        ncMi: f.nc.Mi,
        hasRepliedCar,
        replyDaysSummary: replyParts.join(' · '),
        linkedAlerts,
        targetTab: 'iqa-car',
      });
    });

    data.filteredGcnRecords.forEach((g, idx) => {
      const exp = g.atdb?.expiredDate || g.attp?.expiredDate;
      if (!exp || g.atdb?.daysLeft === null || g.atdb.daysLeft >= 365) return;
      const d = parseLocalDate(exp);
      if (!d || isIgnoredEarlyJan2027(d)) return;
      const dateKey = toDateKey(d);
      const day = d.getDate();
      const linkedAlerts = alertsByFarm.get(g.farmName.trim().toLowerCase()) || [];
      const atdbLeft = g.atdb?.daysLeft ?? null;
      const attpLeft = g.attp?.daysLeft ?? null;
      const minLeft = [atdbLeft, attpLeft]
        .filter((v): v is number => v !== null)
        .sort((a, b) => a - b)[0];

      const statusTier: CalendarDayFarmDetail['statusTier'] =
        linkedAlerts.some((a) => a.severity === 'overdue') ||
        (minLeft !== undefined && minLeft < 0)
          ? 'overdue'
          : linkedAlerts.some((a) => a.severity === 'expiring') ||
            (minLeft !== undefined && minLeft < 180)
          ? 'expiring'
          : 'ok';

      const targetGcnStatus: GcnStatusFilter =
        minLeft !== undefined && minLeft < 0
          ? 'expiredCount'
          : minLeft !== undefined && minLeft < 180
          ? 'expiringUnder6m'
          : 'expiring6to12m';

      addToDate(dateKey, {
        id: `cal-gcn-${g.farmName}-${idx}`,
        dateKey,
        day,
        farmName: g.farmName,
        farmType: g.farmType,
        region: g.region || 'South',
        type: 'gcn',
        dateStr: exp,
        statusTier,
        atdbStatus: g.atdb?.status,
        atdbExpiredDate: g.atdb?.expiredDate,
        atdbDaysLeft: atdbLeft,
        attpStatus: g.attp?.status,
        attpExpiredDate: g.attp?.expiredDate,
        attpDaysLeft: attpLeft,
        updateStatus: g.updateStatus,
        linkedAlerts,
        targetTab: 'gcn',
        targetGcnStatus,
      });
    });

    // Fallback in case highlightDateMap came from fallback events when dataset dates were empty
    calendarHighlights.forEach((ev, idx) => {
      const existing = map.get(ev.dateKey);
      if (existing && existing.length > 0) return;
      addToDate(ev.dateKey, {
        id: `cal-fallback-${ev.dateKey}-${idx}`,
        dateKey: ev.dateKey,
        day: ev.day,
        farmName: ev.label,
        farmType: ev.type === 'car' ? t.w4BreederFull : t.w9Sub,
        region: 'South',
        type: ev.type,
        dateStr: ev.dateKey,
        statusTier: ev.type === 'gcn' ? 'expiring' : 'pending',
        linkedAlerts: [],
        targetTab: ev.type === 'gcn' ? 'gcn' : 'iqa-car',
        targetGcnStatus: ev.type === 'gcn' ? 'expiringUnder6m' : undefined,
      });
    });

    const tierRank: Record<CalendarDayFarmDetail['statusTier'], number> = {
      overdue: 0,
      expiring: 1,
      pending: 2,
      ok: 3,
    };

    map.forEach((list, dateKey) => {
      list.sort(
        (a, b) => tierRank[a.statusTier] - tierRank[b.statusTier] || a.farmName.localeCompare(b.farmName)
      );
      map.set(dateKey, list);
    });

    return map;
  }, [
    calendarHighlights,
    data.filteredAllFarms,
    data.filteredGcnRecords,
    data.priorityAlerts.items,
    highlightDateMap,
    t.dayShort,
    t.w4BreederFull,
    t.w9Sub,
  ]);

  const selectedDayItems = useMemo(
    () =>
      selectedCalendarDateKey !== null
        ? calendarDayDetailsMap.get(selectedCalendarDateKey) || []
        : [],
    [calendarDayDetailsMap, selectedCalendarDateKey]
  );

  const localizedBeforeAfterSeries = useMemo(
    () =>
      data.beforeAfterSeries.map((pt) =>
        pt.label === 'Mục tiêu' ? { ...pt, label: t.w2TargetLabel } : pt
      ),
    [data.beforeAfterSeries, t.w2TargetLabel]
  );

  const clauseChartData = useMemo<ClauseChartItem[]>(
    () =>
      data.clauses.map((c, idx) => ({
        short: `${t.w5ClausePrefix} ${c.clauseNumber}`,
        fullTitle: clauseTitles[idx] || c.title,
        ncCount: c.ncCount,
      })),
    [data.clauses, clauseTitles, t.w5ClausePrefix]
  );

  return (
    <div className="space-y-4" onMouseLeave={handleResetHoverImmediate}>
      {/* =================================================================
          ROW 1 (2 BALANCED WIDGETS): IQA Before/After | Quick Control & Calendar
      ================================================================== */}
      <div className="elastic-row elastic-row-2" onMouseLeave={handleCardLeave}>
        <div
          onMouseEnter={() => handleCardEnter('w2')}
          onMouseLeave={handleCardLeave}
          style={{ '--elastic-flex': row1Weights[0] } as React.CSSProperties}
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
          onMouseLeave={handleCardLeave}
          style={{ '--elastic-flex': row1Weights[1] } as React.CSSProperties}
          className="elastic-card flex min-w-0"
        >
          <Widget3QuickCalendar
            isExpanded={hoveredWidget === 'w3'}
            t={t}
            farmsUnit={farmsUnit}
            allWeeksLabel={shellT.allWeeks}
            weekPrefix={shellT.weekPrefix}
            weekFilter={filters.weekFilter}
            dateFrom={filters.dateFrom}
            dateTo={filters.dateTo}
            calendarHighlights={calendarHighlights}
            highlightDateMap={highlightDateMap}
            priorityAlerts={data.priorityAlerts}
            onChangeWeekFilter={handleChangeWeekFilter}
            onChangeMonthFilter={handleChangeMonthFilter}
            onOpenPriorityModal={handleOpenPriorityModal}
            onSelectCalendarDate={handleSelectCalendarDate}
          />
        </div>
      </div>

      {/* =================================================================
          ROW 2 (3 COBALT CARDS IN ONE HORIZONTAL ROW): Concentrated | Pre-Stocking | New Intake
      ================================================================== */}
      <div className="elastic-row" onMouseLeave={handleCardLeave}>
        <div
          onMouseEnter={() => handleCardEnter('w4')}
          onMouseLeave={handleCardLeave}
          style={{ '--elastic-flex': row2Weights[0] } as React.CSSProperties}
          className="elastic-card flex min-w-0"
        >
          <Widget4BreederVsFinisher
            isExpanded={hoveredWidget === 'w4'}
            isChartAnimActive={isChartAnimActive}
            isTimeFiltered={isTimeFiltered}
            activeFilterLabel={activeFilterLabel}
            t={t}
            farmsUnit={farmsUnit}
            farmGroup={filters.farmGroup}
            card={data.comparisonCards.concentrated}
          />
        </div>

        <div
          onMouseEnter={() => handleCardEnter('w4b')}
          onMouseLeave={handleCardLeave}
          style={{ '--elastic-flex': row2Weights[1] } as React.CSSProperties}
          className="elastic-card flex min-w-0"
        >
          <WidgetSingleGroupComparison
            title={t.w4PreStockingTitle}
            card={data.comparisonCards.preStocking}
            isExpanded={hoveredWidget === 'w4b'}
            isChartAnimActive={isChartAnimActive}
            isTimeFiltered={isTimeFiltered}
            activeFilterLabel={activeFilterLabel}
            t={t}
            farmsUnit={farmsUnit}
            idPrefix="pre"
          />
        </div>

        <div
          onMouseEnter={() => handleCardEnter('w4c')}
          onMouseLeave={handleCardLeave}
          style={{ '--elastic-flex': row2Weights[2] } as React.CSSProperties}
          className="elastic-card flex min-w-0"
        >
          <WidgetSingleGroupComparison
            title={t.w4NewIntakeTitle}
            card={data.comparisonCards.newIntake}
            isExpanded={hoveredWidget === 'w4c'}
            isChartAnimActive={isChartAnimActive}
            isTimeFiltered={isTimeFiltered}
            activeFilterLabel={activeFilterLabel}
            t={t}
            farmsUnit={farmsUnit}
            idPrefix="intake"
          />
        </div>
      </div>

      {/* =================================================================
          ROW 2B (2 BALANCED WIDGETS): Control (CAR & 10 Clauses) | Summary (NC & Grade)
      ================================================================== */}
      <div className="elastic-row elastic-row-2" onMouseLeave={handleCardLeave}>
        <div
          onMouseEnter={() => handleCardEnter('w5')}
          onMouseLeave={handleCardLeave}
          style={{ '--elastic-flex': row2bWeights[0] } as React.CSSProperties}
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
          onMouseLeave={handleCardLeave}
          style={{ '--elastic-flex': row2bWeights[1] } as React.CSSProperties}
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
          ROW 3 (2 BALANCED WIDGETS): Cobalt GCN Compliance | GCN Status Donut
      ================================================================== */}
      <div className="elastic-row elastic-row-2" onMouseLeave={handleCardLeave}>
        <div
          onMouseEnter={() => handleCardEnter('w9')}
          onMouseLeave={handleCardLeave}
          style={{ '--elastic-flex': row3Weights[0] } as React.CSSProperties}
          className="elastic-card flex min-w-0"
        >
          <Widget9GcnCompliance
            isExpanded={hoveredWidget === 'w9'}
            t={t}
            gcnValidCompliancePct={data.gcnValidCompliancePct}
            validOver1Yr={data.gcnSummary.validOver1Yr}
            expiring6to12m={data.gcnSummary.expiring6to12m}
            expiringUnder6m={data.gcnSummary.expiringUnder6m}
            expiredCount={data.gcnSummary.expiredCount}
            totalFarms={data.gcnSummary.totalFarms}
            onNavigateGcnValid={handleNavGcnValid}
          />
        </div>

        <div
          onMouseEnter={() => handleCardEnter('w10')}
          onMouseLeave={handleCardLeave}
          style={{ '--elastic-flex': row3Weights[1] } as React.CSSProperties}
          className="elastic-card flex min-w-0"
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

      {/* Priority Alerts Detail Modal */}
      <PriorityAlertsModal
        open={priorityModalOpen}
        onClose={handleClosePriorityModal}
        t={t}
        farmsUnit={farmsUnit}
        priorityAlerts={data.priorityAlerts}
        onNavigateItem={handleNavigatePriorityItem}
      />

      {/* Calendar Colored Day Farm Status & Alert Modal */}
      <CalendarDayAlertModal
        dateKey={selectedCalendarDateKey}
        items={selectedDayItems}
        lang={lang}
        t={t}
        farmsUnit={farmsUnit}
        onClose={handleCloseCalendarDayModal}
        onNavigateItem={handleNavigateCalendarDayItem}
      />
    </div>
  );
};
