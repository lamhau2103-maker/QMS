import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  Building2,
  Clock,
  Inbox,
  Search,
  TrendingUp,
} from 'lucide-react';
import {
  OutsourcedFarmGroupKpi,
  OutsourcedFarmRecord,
  OutsourcedFilter,
} from '../types/qms';
import { ComputedQmsData, parseLocalDate } from '../utils/qmsFilters';
import { Language, TRANSLATIONS } from '../i18n/translations';

interface OutsourcedFarmsViewProps {
  lang: Language;
  data: ComputedQmsData;
}

function avgPositive(values: number[]): number {
  const valid = values.filter((v) => typeof v === 'number' && Number.isFinite(v) && v > 0);
  if (valid.length === 0) return 0;
  return Number((valid.reduce((s, v) => s + v, 0) / valid.length).toFixed(1));
}

function combineKpis(
  preKpi: OutsourcedFarmGroupKpi,
  newKpi: OutsourcedFarmGroupKpi,
  allFarms: OutsourcedFarmRecord[]
): OutsourcedFarmGroupKpi {
  if (allFarms.length > 0) {
    const ncCR = allFarms.reduce((s, f) => s + f.nc.CR, 0);
    const ncMA = allFarms.reduce((s, f) => s + f.nc.MA, 0);
    const ncMi = allFarms.reduce((s, f) => s + f.nc.Mi, 0);
    const totalNC = allFarms.reduce((s, f) => s + f.nc.total, 0) || ncCR + ncMA + ncMi;
    return {
      totalFarms: Math.max(allFarms.length, preKpi.totalFarms + newKpi.totalFarms),
      auditedFarms: Math.max(allFarms.length, preKpi.auditedFarms + newKpi.auditedFarms),
      avgScoreBefore: avgPositive(allFarms.map((f) => f.scoreBefore)),
      avgScoreAfter: avgPositive(allFarms.map((f) => f.scoreAfter)),
      totalNC,
      ncCR,
      ncMA,
      ncMi,
      avgReportDays: avgPositive(allFarms.map((f) => f.reportDays)),
      avgReplyDaysMA: avgPositive(allFarms.map((f) => f.replyDaysMA)),
      avgReplyDaysMi: avgPositive(allFarms.map((f) => f.replyDaysMi)),
    };
  }

  return {
    totalFarms: preKpi.totalFarms + newKpi.totalFarms,
    auditedFarms: preKpi.auditedFarms + newKpi.auditedFarms,
    avgScoreBefore: avgPositive([preKpi.avgScoreBefore, newKpi.avgScoreBefore]),
    avgScoreAfter: avgPositive([preKpi.avgScoreAfter, newKpi.avgScoreAfter]),
    totalNC: preKpi.totalNC + newKpi.totalNC,
    ncCR: preKpi.ncCR + newKpi.ncCR,
    ncMA: preKpi.ncMA + newKpi.ncMA,
    ncMi: preKpi.ncMi + newKpi.ncMi,
    avgReportDays: avgPositive([preKpi.avgReportDays, newKpi.avgReportDays]),
    avgReplyDaysMA: avgPositive([preKpi.avgReplyDaysMA, newKpi.avgReplyDaysMA]),
    avgReplyDaysMi: avgPositive([preKpi.avgReplyDaysMi, newKpi.avgReplyDaysMi]),
  };
}

function formatDisplayDate(dateStr: string | null): string {
  if (!dateStr) return '—';
  const parsed = parseLocalDate(dateStr);
  if (!parsed) return dateStr;
  const dd = String(parsed.getDate()).padStart(2, '0');
  const mm = String(parsed.getMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${parsed.getFullYear()}`;
}

function shortenFarmLabel(name: string, maxLen = 14): string {
  const clean = name.trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1)}…`;
}

function getLegalBadgeTone(rawValue: string): string {
  const val = rawValue.trim().toLowerCase();
  if (!val || val === '—' || val === '-') {
    return 'bg-slate-100 text-slate-400 border-slate-200/80';
  }
  if (
    val.includes('không') ||
    val.includes('chưa') ||
    val.includes('hết hạn') ||
    val.includes('fail') ||
    val.includes('no') ||
    val.includes('ขาด') ||
    val.includes('หมดอายุ') ||
    val.includes('ยังไม่') ||
    val.includes('ไม่มี')
  ) {
    return 'bg-rose-50 text-rose-700 border-rose-200';
  }
  if (
    val.includes('chờ') ||
    val.includes('đang') ||
    val.includes('sắp') ||
    val.includes('pending') ||
    val.includes('wait') ||
    val.includes('รอ') ||
    val.includes('ใกล้')
  ) {
    return 'bg-amber-50 text-amber-800 border-amber-200';
  }
  if (
    val.includes('đạt') ||
    val.includes('có') ||
    val.includes('sẵn sàng') ||
    val.includes('còn hạn') ||
    val.includes('ok') ||
    val.includes('yes') ||
    val.includes('pass') ||
    val.includes('พร้อม') ||
    val.includes('ผ่าน') ||
    val.includes('มี')
  ) {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  }
  return 'bg-blue-50 text-blue-700 border-blue-200';
}

const CLAUSE_COLORS = ['#2563EB', '#0EA5E9', '#10B981', '#F59E0B', '#8B5CF6'];

export const OutsourcedFarmsView: React.FC<OutsourcedFarmsViewProps> = ({ lang, data }) => {
  const t = TRANSLATIONS[lang].outsourced;
  const [sourceFilter, setSourceFilter] = useState<OutsourcedFilter>('all');
  const [ncChartMode, setNcChartMode] = useState<'severity' | 'clause'>('severity');
  const [searchQuery, setSearchQuery] = useState('');

  const allFarmsCombined = useMemo(
    () => [...data.preStockingFarms, ...data.newIntakeFarms],
    [data.preStockingFarms, data.newIntakeFarms]
  );

  const activeFarms = useMemo(() => {
    const list =
      sourceFilter === 'preStocking'
        ? data.preStockingFarms
        : sourceFilter === 'newIntake'
        ? data.newIntakeFarms
        : allFarmsCombined;
    return [...list].sort((a, b) => {
      const da = a.auditDate ? parseLocalDate(a.auditDate)?.getTime() ?? Number.POSITIVE_INFINITY : Number.POSITIVE_INFINITY;
      const db = b.auditDate ? parseLocalDate(b.auditDate)?.getTime() ?? Number.POSITIVE_INFINITY : Number.POSITIVE_INFINITY;
      if (da !== db) return da - db;
      return a.farmName.localeCompare(b.farmName, 'vi');
    });
  }, [sourceFilter, data.preStockingFarms, data.newIntakeFarms, allFarmsCombined]);

  const activeKpi = useMemo<OutsourcedFarmGroupKpi>(() => {
    if (sourceFilter === 'preStocking') return data.preStockingKpi;
    if (sourceFilter === 'newIntake') return data.newIntakeKpi;
    return combineKpis(data.preStockingKpi, data.newIntakeKpi, allFarmsCombined);
  }, [sourceFilter, data.preStockingKpi, data.newIntakeKpi, allFarmsCombined]);

  const filteredTableFarms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return activeFarms;
    return activeFarms.filter(
      (f) =>
        f.farmName.toLowerCase().includes(q) ||
        f.ownerName.toLowerCase().includes(q) ||
        f.region.toLowerCase().includes(q)
    );
  }, [activeFarms, searchQuery]);

  const scoreDelta = Number((activeKpi.avgScoreAfter - activeKpi.avgScoreBefore).toFixed(1));

  const formatChartFarmLabel = (farm: OutsourcedFarmRecord, maxLen = 22) => {
    const base = shortenFarmLabel(farm.farmName, maxLen);
    if (sourceFilter !== 'all') return base;
    const tag = farm.sourceGroup === 'preStocking' ? t.sourceBadgePre : t.sourceBadgeNew;
    return `${base} (${tag})`;
  };

  const scoreChartData = useMemo(
    () =>
      activeFarms.map((f) => ({
        shortName: shortenFarmLabel(f.farmName, 22),
        fullName: `${f.farmName} · ${f.sourceGroup === 'preStocking' ? t.sourceBadgePre : t.sourceBadgeNew} (${formatDisplayDate(f.auditDate)})`,
        before: f.scoreBefore,
        after: f.scoreAfter,
      })),
    [activeFarms, t.sourceBadgePre, t.sourceBadgeNew]
  );

  const ncChartData = useMemo(
    () =>
      activeFarms.map((f) => ({
        shortName: shortenFarmLabel(f.farmName, 22),
        fullName: `${f.farmName} · ${f.sourceGroup === 'preStocking' ? t.sourceBadgePre : t.sourceBadgeNew} (${formatDisplayDate(f.auditDate)})`,
        CR: f.nc.CR,
        MA: f.nc.MA,
        Mi: f.nc.Mi,
        c1: f.clauses[0],
        c2: f.clauses[1],
        c3: f.clauses[2],
        c4: f.clauses[3],
        c5: f.clauses[4],
      })),
    [activeFarms, t.sourceBadgePre, t.sourceBadgeNew]
  );

  const replyChartData = useMemo(
    () =>
      activeFarms.map((f) => ({
        shortName: formatChartFarmLabel(f, 26),
        fullName: `${f.farmName} (${formatDisplayDate(f.auditDate)})`,
        reportDays: f.reportDays,
        replyDaysMA: f.replyDaysMA,
        replyDaysMi: f.replyDaysMi,
      })),
    [activeFarms, sourceFilter, t.sourceBadgePre, t.sourceBadgeNew]
  );

  const replyChartHeight = Math.max(280, replyChartData.length * 48);

  const filterCounts = {
    all: allFarmsCombined.length,
    preStocking: data.preStockingFarms.length,
    newIntake: data.newIntakeFarms.length,
  };

  const renderChartEmpty = () => (
    <div className="h-full flex flex-col items-center justify-center text-center px-4 py-8 rounded-2xl bg-slate-50/70 border border-dashed border-slate-200/90">
      <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-2.5">
        <Inbox className="w-5 h-5" />
      </div>
      <div className="text-xs font-bold text-slate-700">
        {data.hasOutsourcedSource ? t.filteredEmptyTitle : t.awaitingApiTitle}
      </div>
      <p className="text-[11px] text-slate-500 mt-1 max-w-xs leading-relaxed">
        {data.hasOutsourcedSource ? t.filteredEmptyDesc : t.awaitingApiDesc}
      </p>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Top Segmented Control Filter */}
      <div className="glass-card rounded-2xl p-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: t.filterAll, count: filterCounts.all },
              { id: 'preStocking', label: t.filterPreStocking, count: filterCounts.preStocking },
              { id: 'newIntake', label: t.filterNewIntake, count: filterCounts.newIntake },
            ] as Array<{ id: OutsourcedFilter; label: string; count: number }>
          ).map((opt) => {
            const isActive = sourceFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSourceFilter(opt.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'juicy-btn-blue text-white shadow-sm'
                    : 'text-slate-600 hover:bg-white/80 hover:text-slate-900'
                }`}
              >
                <span>{opt.label}</span>
                <span
                  className={`font-mono-num text-[10.5px] px-1.5 py-0.5 rounded-lg ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-200/70 text-slate-600'
                  }`}
                >
                  {opt.count}
                </span>
              </button>
            );
          })}
        </div>

        {!data.hasOutsourcedSource && (
          <div className="px-3 py-1 rounded-xl bg-amber-50 border border-amber-200/90 text-[11px] font-semibold text-amber-800">
            {t.awaitingApiTitle}
          </div>
        )}
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {/* KPI 1: Audited / Total Farms */}
        <div className="glass-card rounded-2xl p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-600 truncate">
              {t.kpiAuditedTitle}
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="font-mono-num text-2xl font-extrabold text-slate-900 leading-none">
            {activeKpi.auditedFarms}
            <span className="text-sm font-semibold text-slate-400"> / {activeKpi.totalFarms}</span>
          </div>
          <div className="text-[11px] text-slate-500">{t.kpiAuditedSub}</div>
        </div>

        {/* KPI 2: Avg Score Before -> After */}
        <div className="glass-card rounded-2xl p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-600 truncate">
              {t.kpiScoreTitle}
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline flex-wrap gap-2 leading-none">
            <span className="font-mono-num text-xl font-extrabold text-slate-900">
              {activeKpi.avgScoreBefore}% → {activeKpi.avgScoreAfter}%
            </span>
            <span
              className={`font-mono-num text-xs font-bold px-1.5 py-0.5 rounded-lg ${
                scoreDelta > 0
                  ? 'bg-emerald-50 text-emerald-600'
                  : scoreDelta < 0
                  ? 'bg-rose-50 text-rose-600'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              {scoreDelta > 0 ? `+${scoreDelta}%` : `${scoreDelta}%`}
            </span>
          </div>
          <div className="text-[11px] text-slate-500">{t.kpiScoreSub}</div>
        </div>

        {/* KPI 3: Total NC with CR / MA / Mi */}
        <div className="glass-card rounded-2xl p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-600 truncate">{t.kpiNcTitle}</span>
            <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="font-mono-num text-2xl font-extrabold text-slate-900 leading-none">
            {activeKpi.totalNC}
          </div>
          <div className="text-[11px] font-mono-num font-semibold flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="text-rose-600">CR: {activeKpi.ncCR}</span>
            <span className="text-slate-300">·</span>
            <span className="text-amber-600">MA: {activeKpi.ncMA}</span>
            <span className="text-slate-300">·</span>
            <span className="text-sky-600">Mi: {activeKpi.ncMi}</span>
          </div>
        </div>

        {/* KPI 4: Avg Reply Time */}
        <div className="cobalt-card rounded-2xl p-4 text-white flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-blue-100 truncate">{t.kpiReplyTitle}</span>
            <div className="w-8 h-8 rounded-xl bg-white/15 text-cyan-200 flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-[11.5px] font-mono-num font-bold leading-snug text-white space-y-0.5">
            <div>
              {t.kpiReportLabel}:{' '}
              <span className="text-cyan-200">{activeKpi.avgReportDays}</span> {t.daysUnit}
            </div>
            <div className="text-blue-100">
              {t.kpiMaLabel}: <span className="text-amber-200">{activeKpi.avgReplyDaysMA}</span>{' '}
              {t.daysUnit} · {t.kpiMiLabel}:{' '}
              <span className="text-emerald-200">{activeKpi.avgReplyDaysMi}</span> {t.daysUnit}
            </div>
          </div>
        </div>
      </div>

      {/* 3 Full-Width Visual Charts (1 Chart per Horizontal Row) */}
      <div className="grid grid-cols-1 gap-4">
        {/* Chart 1: Grouped Vertical Bar - Score Before vs After */}
        <section className="glass-card rounded-3xl p-5 sm:p-6 flex flex-col justify-between min-w-0">
          <div className="mb-3">
            <h2 className="font-display text-[15.5px] font-bold text-slate-900">{t.chart1Title}</h2>
            <p className="text-xs text-slate-500 mt-0.5">{t.chart1Sub}</p>
          </div>
          <div className="h-[310px] w-full min-w-0">
            {scoreChartData.length === 0 ? (
              renderChartEmpty()
            ) : (
              <ResponsiveContainer width="100%" height="100%" debounce={180}>
                <BarChart
                  data={scoreChartData}
                  margin={{ top: 26, right: 20, left: -12, bottom: 16 }}
                  barGap={8}
                  barCategoryGap="24%"
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="rgba(148,163,184,0.25)"
                  />
                  <XAxis
                    dataKey="shortName"
                    tick={{ fontSize: 11.5, fill: '#334155', fontWeight: 600 }}
                    axisLine={false}
                    tickLine={false}
                    interval={0}
                    angle={scoreChartData.length > 9 ? -18 : 0}
                    textAnchor={scoreChartData.length > 9 ? 'end' : 'middle'}
                    height={scoreChartData.length > 9 ? 46 : 32}
                  />
                  <YAxis
                    domain={[0, 110]}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(val: any, name: any) => [`${val}%`, name]}
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName || ''}
                    contentStyle={{
                      backgroundColor: 'rgba(255,255,255,0.96)',
                      borderRadius: '12px',
                      border: '1px solid rgba(226,232,240,0.9)',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '6px' }} />
                  <Bar
                    dataKey="before"
                    name={t.chart1Before}
                    fill="#60A5FA"
                    radius={[7, 7, 2, 2]}
                    maxBarSize={42}
                  >
                    <LabelList
                      dataKey="before"
                      position="top"
                      formatter={(v: any) => `${v}%`}
                      fill="#1D4ED8"
                      fontSize={10.5}
                      fontWeight={700}
                    />
                  </Bar>
                  <Bar
                    dataKey="after"
                    name={t.chart1After}
                    fill="#10B981"
                    radius={[7, 7, 2, 2]}
                    maxBarSize={42}
                  >
                    <LabelList
                      dataKey="after"
                      position="top"
                      formatter={(v: any) => `${v}%`}
                      fill="#047857"
                      fontSize={10.5}
                      fontWeight={700}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        {/* Chart 2: Stacked Bar - NC by Severity (CR/MA/Mi) vs 5 Clauses (CU-CY) */}
        <section className="glass-card rounded-3xl p-5 sm:p-6 flex flex-col justify-between min-w-0">
          <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
            <div className="min-w-0">
              <h2 className="font-display text-[15.5px] font-bold text-slate-900">
                {t.chart2Title}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {ncChartMode === 'severity' ? t.chart2SubSeverity : t.chart2SubClause}
              </p>
            </div>

            <div className="inline-flex rounded-xl bg-slate-100/90 border border-slate-200/80 p-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setNcChartMode('severity')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  ncChartMode === 'severity'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.chart2ToggleSeverity}
              </button>
              <button
                type="button"
                onClick={() => setNcChartMode('clause')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  ncChartMode === 'clause'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.chart2ToggleClause}
              </button>
            </div>
          </div>

          <div className="h-[310px] w-full min-w-0">
            {ncChartData.length === 0 ? (
              renderChartEmpty()
            ) : (
              <ResponsiveContainer width="100%" height="100%" debounce={180}>
                <BarChart
                  data={ncChartData}
                  margin={{ top: 18, right: 20, left: -12, bottom: 16 }}
                  barCategoryGap="26%"
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="rgba(148,163,184,0.25)"
                  />
                  <XAxis
                    dataKey="shortName"
                    tick={{ fontSize: 11.5, fill: '#334155', fontWeight: 600 }}
                    axisLine={false}
                    tickLine={false}
                    interval={0}
                    angle={ncChartData.length > 9 ? -18 : 0}
                    textAnchor={ncChartData.length > 9 ? 'end' : 'middle'}
                    height={ncChartData.length > 9 ? 46 : 32}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName || ''}
                    contentStyle={{
                      backgroundColor: 'rgba(255,255,255,0.96)',
                      borderRadius: '12px',
                      border: '1px solid rgba(226,232,240,0.9)',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '6px' }} />

                  {ncChartMode === 'severity' ? (
                    <>
                      <Bar dataKey="CR" name="CR" stackId="nc" fill="#EF4444" maxBarSize={54} />
                      <Bar dataKey="MA" name="MA" stackId="nc" fill="#F59E0B" maxBarSize={54} />
                      <Bar
                        dataKey="Mi"
                        name="Mi"
                        stackId="nc"
                        fill="#0EA5E9"
                        radius={[7, 7, 0, 0]}
                        maxBarSize={54}
                      />
                    </>
                  ) : (
                    <>
                      {(['c1', 'c2', 'c3', 'c4', 'c5'] as const).map((key, idx) => (
                        <Bar
                          key={key}
                          dataKey={key}
                          name={t.clauseShortLabels[idx]}
                          stackId="clause"
                          fill={CLAUSE_COLORS[idx]}
                          radius={idx === 4 ? [7, 7, 0, 0] : [0, 0, 0, 0]}
                          maxBarSize={54}
                        />
                      ))}
                    </>
                  )}
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        {/* Chart 3: Horizontal Bar - Reply Time per Farm (Days) */}
        <section className="glass-card rounded-3xl p-5 sm:p-6 flex flex-col justify-between min-w-0">
          <div className="mb-3">
            <h2 className="font-display text-[15.5px] font-bold text-slate-900">{t.chart3Title}</h2>
            <p className="text-xs text-slate-500 mt-0.5">{t.chart3Sub}</p>
          </div>
          <div className="w-full min-w-0">
            {replyChartData.length === 0 ? (
              <div className="h-[260px]">{renderChartEmpty()}</div>
            ) : (
              <div style={{ height: `${replyChartHeight}px`, minHeight: '280px' }}>
                <ResponsiveContainer width="100%" height="100%" debounce={180}>
                  <BarChart
                    data={replyChartData}
                    layout="vertical"
                    margin={{ top: 8, right: 36, left: 10, bottom: 8 }}
                    barGap={3}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      horizontal={false}
                      stroke="rgba(148,163,184,0.22)"
                    />
                    <XAxis
                      type="number"
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="shortName"
                      width={190}
                      tick={{ fontSize: 11.5, fill: '#334155', fontWeight: 600 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      formatter={(val: any, name: any) => [`${val} ${t.daysUnit}`, name]}
                      labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName || ''}
                      contentStyle={{
                        backgroundColor: 'rgba(255,255,255,0.96)',
                        borderRadius: '12px',
                        border: '1px solid rgba(226,232,240,0.9)',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '6px' }} />
                    <Bar
                      dataKey="reportDays"
                      name={t.chart3Report}
                      fill="#2563EB"
                      radius={[0, 5, 5, 0]}
                      barSize={11}
                    >
                      <LabelList
                        dataKey="reportDays"
                        position="right"
                        fill="#1D4ED8"
                        fontSize={10}
                        fontWeight={700}
                      />
                    </Bar>
                    <Bar
                      dataKey="replyDaysMA"
                      name={t.chart3Ma}
                      fill="#F59E0B"
                      radius={[0, 5, 5, 0]}
                      barSize={11}
                    >
                      <LabelList
                        dataKey="replyDaysMA"
                        position="right"
                        fill="#B45309"
                        fontSize={10}
                        fontWeight={700}
                      />
                    </Bar>
                    <Bar
                      dataKey="replyDaysMi"
                      name={t.chart3Mi}
                      fill="#10B981"
                      radius={[0, 5, 5, 0]}
                      barSize={11}
                    >
                      <LabelList
                        dataKey="replyDaysMi"
                        position="right"
                        fill="#047857"
                        fontSize={10}
                        fontWeight={700}
                      />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Detailed Searchable Farm Table */}
      <section className="glass-card rounded-3xl overflow-hidden">
        <div className="p-5 pb-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200/70">
          <div className="min-w-0">
            <h2 className="font-display text-[15px] font-bold text-slate-900">{t.tableTitle}</h2>
            <p className="text-xs text-slate-500 mt-0.5">{t.tableSub}</p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="h-9 w-56 sm:w-64 pl-8.5 pr-3 rounded-xl bg-white/85 border border-slate-200/90 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/25"
              />
            </div>

            <div className="hidden sm:inline-flex items-center px-2.5 h-9 rounded-xl bg-slate-100/90 text-[11px] font-semibold text-slate-600 font-mono-num whitespace-nowrap">
              {t.showingPrefix} {filteredTableFarms.length} {t.showingSuffix}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1200px] text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200/80 text-slate-600 text-left">
                <th className="py-3 px-3 font-bold text-center w-12">{t.colSeq}</th>
                <th className="py-3 px-3.5 font-bold min-w-[200px]">{t.colFarmOwner}</th>
                <th className="py-3 px-3 font-bold">{t.colRegion}</th>
                <th className="py-3 px-3 font-bold text-right">{t.colScale}</th>
                <th className="py-3 px-3 font-bold text-center">{t.colAuditDate}</th>
                <th className="py-3 px-3 font-bold text-center">{t.colScoreBefore}</th>
                <th className="py-3 px-3 font-bold text-center">{t.colScoreAfter}</th>
                <th className="py-3 px-3 font-bold text-center">{t.colNcBreakdown}</th>
                <th className="py-3 px-3 font-bold text-center min-w-[170px]">{t.colClauses5}</th>
                <th className="py-3 px-3 font-bold text-center min-w-[140px]">{t.colReplyDays}</th>
                <th className="py-3 px-3.5 font-bold min-w-[210px]">{t.colLegal}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/65">
              {filteredTableFarms.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-12 px-4 text-center">
                    <div className="inline-flex flex-col items-center justify-center max-w-md mx-auto">
                      <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-2">
                        <Inbox className="w-5 h-5" />
                      </div>
                      <div className="text-xs font-bold text-slate-700">
                        {data.hasOutsourcedSource ? t.filteredEmptyTitle : t.awaitingApiTitle}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        {data.hasOutsourcedSource ? t.filteredEmptyDesc : t.awaitingApiDesc}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredTableFarms.map((farm, idx) => {
                  const rowDelta = Number((farm.scoreAfter - farm.scoreBefore).toFixed(1));
                  return (
                    <tr
                      key={`${farm.sourceGroup}-${farm.farmName}-${idx}`}
                      className="hover:bg-blue-50/45 transition-colors bg-white/40"
                    >
                      <td className="py-3 px-3 text-center font-mono-num text-slate-500 font-semibold">
                        {idx + 1}
                      </td>
                      <td className="py-3 px-3.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-slate-900">{farm.farmName}</span>
                          <span
                            className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold border ${
                              farm.sourceGroup === 'preStocking'
                                ? 'bg-sky-50 text-sky-700 border-sky-200'
                                : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                            }`}
                          >
                            {farm.sourceGroup === 'preStocking'
                              ? t.sourceBadgePre
                              : t.sourceBadgeNew}
                          </span>
                        </div>
                        {farm.ownerName && (
                          <div className="text-[11px] text-slate-500 mt-0.5">{farm.ownerName}</div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-slate-700 font-medium">{farm.region || '—'}</td>
                      <td className="py-3 px-3 text-right font-mono-num font-semibold text-slate-800">
                        {farm.scale > 0 ? farm.scale.toLocaleString('en-US') : '—'}
                      </td>
                      <td className="py-3 px-3 text-center font-mono-num text-slate-700">
                        {formatDisplayDate(farm.auditDate)}
                      </td>
                      <td className="py-3 px-3 text-center font-mono-num font-bold text-blue-700">
                        {farm.scoreBefore}%
                      </td>
                      <td className="py-3 px-3 text-center font-mono-num">
                        <span className="font-bold text-emerald-700">{farm.scoreAfter}%</span>
                        {rowDelta !== 0 && (
                          <span
                            className={`ml-1 text-[10px] font-bold ${
                              rowDelta > 0 ? 'text-emerald-600' : 'text-rose-600'
                            }`}
                          >
                            ({rowDelta > 0 ? `+${rowDelta}` : rowDelta})
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-center font-mono-num whitespace-nowrap">
                        <span className="text-rose-600 font-bold">{farm.nc.CR}</span>
                        <span className="text-slate-300 mx-1">/</span>
                        <span className="text-amber-600 font-bold">{farm.nc.MA}</span>
                        <span className="text-slate-300 mx-1">/</span>
                        <span className="text-sky-600 font-bold">{farm.nc.Mi}</span>
                        <span className="text-slate-300 mx-1">/</span>
                        <span className="px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-900 font-extrabold">
                          {farm.nc.total}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center font-mono-num">
                        <div className="inline-flex items-center gap-1">
                          {farm.clauses.map((cVal, cIdx) => (
                            <span
                              key={cIdx}
                              title={t.clauseFullLabels[cIdx]}
                              className={`w-6 h-6 rounded-md inline-flex items-center justify-center text-[10.5px] font-bold border ${
                                cVal > 0
                                  ? 'bg-blue-50 text-blue-800 border-blue-200'
                                  : 'bg-slate-50 text-slate-400 border-slate-200/70'
                              }`}
                            >
                              {cVal}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-center font-mono-num whitespace-nowrap text-slate-700">
                        <span className="font-semibold text-blue-700">{farm.reportDays}</span>
                        <span className="text-slate-300 mx-1">/</span>
                        <span className="font-semibold text-amber-700">{farm.replyDaysMA}</span>
                        <span className="text-slate-300 mx-1">/</span>
                        <span className="font-semibold text-emerald-700">{farm.replyDaysMi}</span>
                      </td>
                      <td className="py-3 px-3.5">
                        <div className="flex flex-wrap gap-1">
                          <span
                            className={`px-1.5 py-0.5 rounded-md text-[10px] font-semibold border ${getLegalBadgeTone(
                              farm.legalDocs.envPermit
                            )}`}
                          >
                            {t.legalMt}: {farm.legalDocs.envPermit || t.notAvailable}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded-md text-[10px] font-semibold border ${getLegalBadgeTone(
                              farm.legalDocs.readiness
                            )}`}
                          >
                            {t.legalReady}: {farm.legalDocs.readiness || t.notAvailable}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded-md text-[10px] font-semibold border ${getLegalBadgeTone(
                              farm.legalDocs.atdb
                            )}`}
                          >
                            {t.legalAtdb}: {farm.legalDocs.atdb || t.notAvailable}
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
