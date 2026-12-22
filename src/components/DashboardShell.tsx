import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Building2,
  Calendar,
  CalendarCheck2,
  ClipboardCheck,
  ExternalLink,
  FileBadge2,
  LayoutDashboard,
  LightbulbOff,
  Menu,
  RefreshCw,
  RotateCcw,
  Settings,
  X,
} from 'lucide-react';
import {
  FarmGroupFilter,
  GcnStatusFilter,
  GlobalFilters,
  NavTab,
} from '../types/qms';
import {
  ComputedQmsData,
  formatShortDayMonth,
  getWeek2027DateRange,
} from '../utils/qmsFilters';
import { Language, TRANSLATIONS } from '../i18n/translations';
import { LanguageSwitcher, ThaiVietLogo, ThaiVietLotusSvg } from './BrandAssets';

interface DashboardShellProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  activeTab: NavTab;
  onSelectTab: (tab: NavTab, gcnStatus?: GcnStatusFilter) => void;
  filters: GlobalFilters;
  onUpdateFilter: (patch: Partial<GlobalFilters>) => void;
  data: ComputedQmsData;
  isSyncing: boolean;
  apiUrl: string;
  sheetUrl?: string;
  onRefresh: () => void;
  onSaveApiUrl: (newUrl: string) => void;
  onLogout: () => void;
  children: React.ReactNode;
}

export const DashboardShell: React.FC<DashboardShellProps> = ({
  lang,
  onChangeLang,
  activeTab,
  onSelectTab,
  filters,
  onUpdateFilter,
  data,
  isSyncing,
  apiUrl,
  sheetUrl,
  onRefresh,
  onSaveApiUrl,
  onLogout,
  children,
}) => {
  const t = TRANSLATIONS[lang];
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [apiModalOpen, setApiModalOpen] = useState(false);
  const [draftApiUrl, setDraftApiUrl] = useState(apiUrl);

  const navItems: Array<{
    id: NavTab;
    label: string;
    shortDesc: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: 'overview',
      label: t.nav.overview.label,
      shortDesc: t.nav.overview.desc,
      icon: LayoutDashboard,
    },
    {
      id: 'outsourced',
      label: t.nav.outsourced.label,
      shortDesc: t.nav.outsourced.desc,
      icon: Building2,
    },
    {
      id: 'annual-plan',
      label: t.nav.annualPlan.label,
      shortDesc: t.nav.annualPlan.desc,
      icon: CalendarCheck2,
    },
    {
      id: 'iqa-car',
      label: t.nav.iqaCar.label,
      shortDesc: t.nav.iqaCar.desc,
      icon: ClipboardCheck,
    },
    {
      id: 'clauses',
      label: t.nav.clauses.label,
      shortDesc: t.nav.clauses.desc,
      icon: BarChart3,
    },
    {
      id: 'gcn',
      label: t.nav.gcn.label,
      shortDesc: t.nav.gcn.desc,
      icon: FileBadge2,
    },
  ];

  const activeNav = navItems.find((n) => n.id === activeTab) || navItems[0];

  const weekFilterOptions = useMemo(() => {
    return Array.from({ length: 52 }, (_, idx) => {
      const weekNum = idx + 1;
      const { start, end } = getWeek2027DateRange(weekNum);
      return {
        value: weekNum,
        label: `${t.shell.weekPrefix} ${weekNum} (${formatShortDayMonth(start)}–${formatShortDayMonth(end)})`,
      };
    });
  }, [t.shell.weekPrefix]);

  const activeWeeklyText =
    filters.weekFilter !== 'all' ? `WEEKLY ${filters.weekFilter}/52` : filters.weekly;

  const handleSaveUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (draftApiUrl.trim()) {
      onSaveApiUrl(draftApiUrl.trim());
    }
    setApiModalOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between p-4">
      <div>
        {/* Thai Viet Corporation Logo & Brand at Top of Left Sidebar */}
        <div className="px-2 pt-1 pb-5 border-b border-slate-200/70">
          <ThaiVietLogo variant="horizontal" />
        </div>

        {/* Navigation Links */}
        <nav className="mt-5 space-y-1.5" aria-label="QMS Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.id === activeTab;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onSelectTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-left transition-all cursor-pointer ${
                  isActive
                    ? 'cobalt-card text-white shadow-md'
                    : 'text-slate-700 hover:bg-white/75 hover:text-slate-900'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${isActive ? 'text-cyan-200' : 'text-slate-500'}`}
                />
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate">{item.label}</div>
                  <div
                    className={`text-[10px] truncate ${
                      isActive ? 'text-blue-100/85' : 'text-slate-400'
                    }`}
                  >
                    {item.shortDesc}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Sidebar Summary Footer */}
      <div className="mt-6 rounded-2xl juicy-tile p-3.5 text-xs space-y-2">
        <div className="font-display font-bold text-slate-800">{t.shell.filterSummaryTitle}</div>
        <div className="flex items-center justify-between text-slate-600">
          <span>{t.shell.totalTargetFarms}</span>
          <strong className="font-mono-num text-slate-900">
            {data.totalTargetFarms} {t.shell.farmsUnit}
          </strong>
        </div>
        <div className="flex items-center justify-between text-slate-600">
          <span>{t.shell.plan2027}</span>
          <strong className="font-mono-num text-blue-700">
            {data.totalPlanCount} {t.shell.turnsUnit}
          </strong>
        </div>
        <div className="flex items-center justify-between text-slate-600">
          <span>{t.shell.gcnCert}</span>
          <strong className="font-mono-num text-emerald-700">
            {data.gcnValidCompliancePct}% {t.shell.achievedUnit}
          </strong>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen qms-dashboard-bg text-slate-900 flex">
      {/* Desktop Left Glass Sidebar */}
      <aside className="hidden lg:block w-[264px] shrink-0 glass-sidebar sticky top-0 h-screen z-30">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-slate-950/45 backdrop-blur-sm flex"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-[272px] h-full glass-sidebar bg-white/95"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-end p-3 pb-0">
              <button
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="p-2 rounded-xl hover:bg-slate-100"
              >
                <X className="w-5 h-5 text-slate-700" />
              </button>
            </div>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Single-Row Compact Top Header + Slim Filter Strip */}
        <header className="sticky top-0 z-20 px-4 sm:px-6 pt-2.5 pb-1.5 bg-[#edf4ff]/86 backdrop-blur-md border-b border-white/75">
          <div className="flex items-center justify-between gap-3">
            {/* Left Brand + Page Title */}
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden p-1.5 rounded-xl glass-card text-slate-700 cursor-pointer shrink-0"
              >
                <Menu className="w-4 h-4" />
              </button>

              {/* Compact Header Brand Mark */}
              <div className="hidden sm:flex items-center justify-center w-11 h-8 rounded-xl bg-gradient-to-b from-white to-slate-50 shadow-[0_6px_14px_-4px_rgba(30,64,175,0.2),inset_0_1.5px_1.5px_rgba(255,255,255,1)] border border-white p-1 shrink-0">
                <ThaiVietLotusSvg className="w-full h-full" />
              </div>

              <div className="min-w-0 flex flex-col justify-center">
                <h1 className="font-display text-base sm:text-lg font-extrabold text-slate-900 leading-tight truncate">
                  {activeNav.label}
                </h1>
                <div className="text-[11px] text-slate-500 flex items-center gap-1.5 truncate leading-tight">
                  <span className="font-semibold text-slate-700">{t.shell.systemName}</span>
                  <span aria-hidden="true">•</span>
                  <span className="font-mono-num">{activeWeeklyText}</span>
                </div>
              </div>
            </div>

            {/* Top-Right Compact Action Cluster */}
            <div className="flex items-center gap-2 shrink-0">
              <LanguageSwitcher lang={lang} onChangeLang={onChangeLang} theme="light" compact />

              <button
                onClick={onRefresh}
                disabled={isSyncing}
                title={t.shell.refreshBtn}
                aria-label={t.shell.refreshBtn}
                className="h-8 w-8 rounded-xl juicy-btn-blue disabled:opacity-60 text-white flex items-center justify-center transition-all shrink-0 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              </button>

              <button
                onClick={() => {
                  setDraftApiUrl(apiUrl);
                  setApiModalOpen(true);
                }}
                aria-label={t.shell.apiModalTitle}
                title={t.shell.apiModalTitle}
                className="h-8 w-8 rounded-xl glass-card flex items-center justify-center text-slate-700 hover:text-blue-700 transition-colors cursor-pointer shrink-0"
              >
                <Settings className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={onLogout}
                title={t.shell.logoutBtn}
                className="inline-flex items-center gap-1.5 h-8 px-2.5 sm:px-3 rounded-xl bg-gradient-to-b from-slate-800 to-slate-950 hover:from-slate-700 hover:to-slate-900 text-white text-[11px] font-semibold shadow-[0_8px_16px_-6px_rgba(15,23,42,0.5),inset_0_1px_1px_rgba(255,255,255,0.22)] transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LightbulbOff className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span className="hidden sm:inline">{t.shell.logoutBtn}</span>
              </button>
            </div>
          </div>

          {/* Slim Synchronized Global Filter Ribbon (Farm Group + Weekly & Date Range) */}
          <div className="mt-2 pt-1.5 pb-1.5 border-t border-white/60 flex flex-wrap items-center justify-between gap-2">
            {/* Farm Group Segmented Switch */}
            <div className="flex flex-wrap items-center gap-1 p-0.5 rounded-xl juicy-tile">
              {(
                [
                  { id: 'all', label: t.shell.allFarms45 },
                  { id: 'breeder', label: t.shell.breederFarms23 },
                  { id: 'finisher', label: t.shell.finisherFarms22 },
                ] as Array<{ id: FarmGroupFilter; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => onUpdateFilter({ farmGroup: opt.id })}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all whitespace-nowrap cursor-pointer ${
                    filters.farmGroup === opt.id
                      ? 'juicy-btn-blue text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Weekly & Date Range Time Filters */}
            <div className="flex flex-wrap items-center gap-1.5">
              {/* Week Dropdown */}
              <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-xl juicy-tile h-8">
                <Calendar className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <select
                  value={filters.weekFilter === 'all' ? 'all' : String(filters.weekFilter)}
                  onChange={(e) => {
                    const val = e.target.value;
                    onUpdateFilter({
                      weekFilter: val === 'all' ? 'all' : Number(val),
                    });
                  }}
                  aria-label={t.shell.allWeeks}
                  className="bg-transparent text-[11px] font-semibold text-slate-800 focus:outline-none cursor-pointer pr-1"
                >
                  <option value="all">{t.shell.allWeeks}</option>
                  {weekFilterOptions.map((opt) => (
                    <option key={opt.value} value={String(opt.value)}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Date Range: From -> To */}
              <div className="flex flex-wrap items-center gap-1.5 px-2.5 py-0.5 rounded-xl juicy-tile h-8">
                <label className="flex items-center gap-1 text-[10.5px] font-semibold text-slate-500">
                  <span className="whitespace-nowrap">{t.shell.dateFromLabel}</span>
                  <input
                    type="date"
                    value={filters.dateFrom}
                    onChange={(e) => onUpdateFilter({ dateFrom: e.target.value })}
                    aria-label={t.shell.dateFromLabel}
                    className="bg-transparent text-[11px] font-mono-num font-semibold text-slate-800 focus:outline-none cursor-pointer w-[112px]"
                  />
                </label>
                <span className="text-slate-300 text-xs" aria-hidden="true">
                  –
                </span>
                <label className="flex items-center gap-1 text-[10.5px] font-semibold text-slate-500">
                  <span className="whitespace-nowrap">{t.shell.dateToLabel}</span>
                  <input
                    type="date"
                    value={filters.dateTo}
                    onChange={(e) => onUpdateFilter({ dateTo: e.target.value })}
                    aria-label={t.shell.dateToLabel}
                    className="bg-transparent text-[11px] font-mono-num font-semibold text-slate-800 focus:outline-none cursor-pointer w-[112px]"
                  />
                </label>
              </div>

              {/* Reset Time Filter Button */}
              {data.isTimeFiltered && (
                <button
                  type="button"
                  onClick={() =>
                    onUpdateFilter({
                      weekFilter: 'all',
                      dateFrom: '',
                      dateTo: '',
                    })
                  }
                  className="inline-flex items-center gap-1 h-8 px-2.5 rounded-xl bg-rose-50/90 hover:bg-rose-100 border border-rose-200/80 text-rose-700 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3 h-3 shrink-0" />
                  <span>{t.shell.resetFilter}</span>
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 px-4 sm:px-6 pt-4 pb-6 max-w-[1600px] w-full mx-auto">{children}</main>
      </div>

      {/* API & Google Sheet Configuration Modal */}
      {apiModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setApiModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="cobalt-card px-6 py-4 text-white flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-bold">{t.shell.apiModalTitle}</h3>
                <p className="text-xs text-blue-100">{t.shell.apiModalDesc}</p>
              </div>
              <button
                onClick={() => setApiModalOpen(false)}
                aria-label={t.shell.cancel}
                className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveUrl} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {t.shell.apiEndpointLabel}
                </label>
                <input
                  type="url"
                  required
                  value={draftApiUrl}
                  onChange={(e) => setDraftApiUrl(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl border border-slate-300 text-xs font-mono-num text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                />
              </div>

              {sheetUrl && (
                <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-600 truncate">{sheetUrl}</span>
                  <a
                    href={sheetUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-800 whitespace-nowrap shrink-0"
                  >
                    <span>{t.annualPlan.openSheetBtn}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setApiModalOpen(false)}
                  className="h-9 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  {t.shell.cancel}
                </button>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white cursor-pointer"
                >
                  {t.shell.saveAndSync}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
