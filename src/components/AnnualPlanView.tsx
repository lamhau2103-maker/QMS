import React, { useMemo, useState } from 'react';
import { CalendarRange, CheckCircle2, ExternalLink, Layers, Search } from 'lucide-react';
import { ComputedQmsData, MONTHS_SHORT, cleanPicDisplay } from '../utils/qmsFilters';
import { Language, TRANSLATIONS } from '../i18n/translations';

interface AnnualPlanViewProps {
  lang: Language;
  data: ComputedQmsData;
  sheetUrl: string;
}

export const AnnualPlanView: React.FC<AnnualPlanViewProps> = ({ lang, data, sheetUrl }) => {
  const t = TRANSLATIONS[lang].annualPlan;
  const [search, setSearch] = useState('');
  const [selectedMonthIdx, setSelectedMonthIdx] = useState<number | 'all'>('all');

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.filteredPlanItems.filter((item) => {
      if (!q) return true;
      return (
        item.taskName.toLowerCase().includes(q) ||
        cleanPicDisplay(item.pic).toLowerCase().includes(q)
      );
    });
  }, [data.filteredPlanItems, search]);

  const monthTotals = useMemo(() => {
    return MONTHS_SHORT.map((m, idx) => ({
      month: m,
      plan: rows.reduce((s, r) => s + (r.planMonths[idx] || 0), 0),
      actual: rows.reduce((s, r) => s + (r.actualMonths[idx] || 0), 0),
    }));
  }, [rows]);

  const overallPlan = rows.reduce((s, r) => s + r.totalPlan, 0);
  const overallActual = rows.reduce((s, r) => s + r.totalActual, 0);
  const overallPct = overallPlan > 0 ? Math.round((overallActual / overallPlan) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* Summary Header Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-card rounded-2xl p-4 flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">{t.totalItems}</div>
            <div className="font-mono-num text-2xl font-extrabold text-slate-900 mt-0.5">
              {rows.length} <span className="text-xs font-medium text-slate-500">{t.itemsUnit}</span>
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
            <Layers className="w-5 h-5" />
          </div>
        </div>

        <div className="glass-card rounded-2xl p-4 flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">{t.totalPA}</div>
            <div className="font-mono-num text-2xl font-extrabold text-slate-900 mt-0.5">
              <span className="text-blue-600">{overallPlan}</span>
              <span className="text-slate-400 mx-1.5">/</span>
              <span className="text-emerald-600">{overallActual}</span>
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="cobalt-card rounded-2xl p-4 text-white flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-blue-100">{t.completionRate}</div>
            <div className="font-mono-num text-2xl font-extrabold mt-0.5">{overallPct}%</div>
          </div>
          <a
            href={sheetUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-blue-700 hover:bg-blue-50 text-xs font-bold shadow-sm transition-colors whitespace-nowrap shrink-0"
          >
            <span>{t.openSheetBtn}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Controls & Monthly P/A Matrix Table */}
      <div className="glass-card rounded-3xl p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">{t.tableTitle}</h2>
            <p className="text-xs text-slate-500 mt-0.5">{t.tableSub}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="h-9 pl-9 pr-3 rounded-xl bg-white/80 border border-slate-200/80 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 w-56"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <CalendarRange className="w-4 h-4 text-slate-500" />
              <select
                value={selectedMonthIdx === 'all' ? 'all' : String(selectedMonthIdx)}
                onChange={(e) =>
                  setSelectedMonthIdx(e.target.value === 'all' ? 'all' : Number(e.target.value))
                }
                aria-label={t.all12Months}
                className="h-9 px-3 rounded-xl bg-white/80 border border-slate-200/80 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              >
                <option value="all">{t.all12Months}</option>
                {MONTHS_SHORT.map((m, idx) => (
                  <option key={m} value={idx}>
                    {t.monthPrefix} {m}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-slate-200/70 bg-white/60">
          <table className="w-full text-left border-collapse min-w-[1040px]">
            <thead>
              <tr className="bg-slate-100/80 border-b border-slate-200/80 text-[11px] font-bold text-slate-600">
                <th className="py-3 px-3 w-10 text-center">#</th>
                <th className="py-3 px-3 min-w-[240px]">{t.colTask}</th>
                <th className="py-3 px-3 min-w-[155px]">{t.colPic}</th>
                {MONTHS_SHORT.map((m, idx) => (
                  <th
                    key={m}
                    className={`py-3 px-1.5 text-center w-12 ${
                      selectedMonthIdx === idx ? 'bg-blue-100/80 text-blue-800' : ''
                    }`}
                  >
                    {m}
                  </th>
                ))}
                <th className="py-3 px-3 text-right w-20">P / A</th>
                <th className="py-3 px-3 w-36">{t.colProgress}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/60 text-xs">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={17} className="py-10 text-center text-slate-500">
                    {t.empty}
                  </td>
                </tr>
              ) : (
                rows.map((item) => {
                  const pct =
                    item.totalPlan > 0
                      ? Math.min(100, Math.round((item.totalActual / item.totalPlan) * 100))
                      : 0;
                  return (
                    <tr key={item.seq} className="hover:bg-blue-50/45 transition-colors">
                      <td className="py-2.5 px-3 text-center font-mono-num text-slate-400 font-semibold">
                        {item.seq}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-slate-800">{item.taskName}</td>
                      <td className="py-2.5 px-3 text-slate-600">{cleanPicDisplay(item.pic)}</td>
                      {MONTHS_SHORT.map((m, idx) => {
                        const p = item.planMonths[idx] || 0;
                        const a = item.actualMonths[idx] || 0;
                        const highlighted = selectedMonthIdx === idx;
                        return (
                          <td
                            key={m}
                            className={`py-2.5 px-1.5 text-center font-mono-num ${
                              highlighted ? 'bg-blue-50/70' : ''
                            }`}
                          >
                            {p === 0 && a === 0 ? (
                              <span className="text-slate-300">-</span>
                            ) : (
                              <div className="leading-tight">
                                <span className="font-semibold text-blue-700">{p}</span>
                                <span className="text-slate-300">/</span>
                                <span className={a >= p && p > 0 ? 'text-emerald-600 font-bold' : 'text-slate-500'}>
                                  {a}
                                </span>
                              </div>
                            )}
                          </td>
                        );
                      })}
                      <td className="py-2.5 px-3 text-right font-mono-num font-bold">
                        <span className="text-blue-700">{item.totalPlan}</span>
                        <span className="text-slate-300 mx-0.5">/</span>
                        <span className="text-emerald-600">{item.totalActual}</span>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2 rounded-full bg-slate-200/80 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-500 transition-all duration-500"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="font-mono-num text-[11px] font-bold text-slate-700 w-9 text-right">
                            {pct}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            {rows.length > 0 && (
              <tfoot>
                <tr className="bg-slate-100/90 border-t border-slate-300/70 text-xs font-bold text-slate-900">
                  <td colSpan={3} className="py-3 px-3 text-right">
                    {t.footerTotal}
                  </td>
                  {monthTotals.map((mt, idx) => (
                    <td
                      key={mt.month}
                      className={`py-3 px-1.5 text-center font-mono-num ${
                        selectedMonthIdx === idx ? 'bg-blue-100/70' : ''
                      }`}
                    >
                      <span className="text-blue-700">{mt.plan}</span>
                      <span className="text-slate-400">/</span>
                      <span className="text-emerald-600">{mt.actual}</span>
                    </td>
                  ))}
                  <td className="py-3 px-3 text-right font-mono-num">
                    {overallPlan}/{overallActual}
                  </td>
                  <td className="py-3 px-3 font-mono-num text-right text-blue-700">{overallPct}%</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
};
