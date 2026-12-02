import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertOctagon, Award, TrendingUp } from 'lucide-react';
import { ComputedQmsData } from '../utils/qmsFilters';
import { CLAUSE_TITLES_I18N, Language, TRANSLATIONS } from '../i18n/translations';

interface ClausesAnalysisViewProps {
  lang: Language;
  data: ComputedQmsData;
}

export const ClausesAnalysisView: React.FC<ClausesAnalysisViewProps> = ({ lang, data }) => {
  const t = TRANSLATIONS[lang].clauses;
  const clauseTitles = CLAUSE_TITLES_I18N[lang];

  const rankedClauses = useMemo(() => {
    const total = data.clauses.reduce((s, c) => s + c.ncCount, 0) || 1;
    return [...data.clauses]
      .map((c, idx) => ({
        ...c,
        title: clauseTitles[idx] || c.title,
        pct: Math.round((c.ncCount / total) * 1000) / 10,
      }))
      .sort((a, b) => b.ncCount - a.ncCount);
  }, [data.clauses, clauseTitles]);

  const totalClauseNc = rankedClauses.reduce((s, c) => s + c.ncCount, 0);
  const top1 = rankedClauses[0];
  const top3Sum = rankedClauses.slice(0, 3).reduce((s, c) => s + c.ncCount, 0);
  const top3Pct = totalClauseNc > 0 ? Math.round((top3Sum / totalClauseNc) * 100) : 0;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="cobalt-card rounded-2xl p-4 text-white flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-blue-100">{t.top1Title}</div>
            <div className="font-display text-base font-bold mt-1 line-clamp-1">
              {top1?.title || '—'}
            </div>
            <div className="font-mono-num text-xs text-cyan-200 mt-0.5">
              {top1?.ncCount || 0} {t.ncPointsUnit} ({top1?.pct || 0}%)
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
            <AlertOctagon className="w-5 h-5" />
          </div>
        </div>

        <div className="glass-card rounded-2xl p-4 flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">{t.top3Title}</div>
            <div className="font-mono-num text-2xl font-extrabold text-slate-900 mt-0.5">
              {top3Pct}%
              <span className="text-xs font-medium text-slate-500 ml-1.5">
                ({top3Sum}/{totalClauseNc} {t.errorsUnit})
              </span>
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        <div className="glass-card rounded-2xl p-4 flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">{t.totalTitle}</div>
            <div className="font-mono-num text-2xl font-extrabold text-slate-900 mt-0.5">
              {totalClauseNc} <span className="text-xs font-medium text-slate-500">{t.ncPointsUnit}</span>
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <section className="xl:col-span-7 glass-card rounded-3xl p-5">
          <div className="mb-4">
            <h2 className="font-display text-base font-bold text-slate-900">{t.chartTitle}</h2>
            <p className="text-xs text-slate-500 mt-0.5">{t.chartSub}</p>
          </div>

          <div className="h-[420px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={rankedClauses}
                layout="vertical"
                margin={{ top: 4, right: 28, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(148,163,184,0.22)" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis
                  type="category"
                  dataKey="title"
                  width={230}
                  tick={{ fontSize: 11.5, fill: '#1E293B', fontWeight: 500 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(val: any) => [`${val} ${t.ncPointsUnit}`, t.totalNcSeries]}
                  contentStyle={{
                    backgroundColor: 'rgba(255,255,255,0.96)',
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="ncCount" barSize={20} radius={[0, 10, 10, 0]}>
                  {rankedClauses.map((entry, idx) => (
                    <Cell
                      key={entry.clauseNumber}
                      fill={
                        idx === 0
                          ? '#EF4444'
                          : idx < 3
                          ? '#2563EB'
                          : idx < 6
                          ? '#0EA5E9'
                          : '#94A3B8'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="xl:col-span-5 glass-card rounded-3xl p-5 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 mb-1">{t.tableTitle}</h2>
            <p className="text-xs text-slate-500 mb-4">{t.tableSub}</p>

            <div className="overflow-x-auto rounded-2xl border border-slate-200/70 bg-white/60">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100/80 border-b border-slate-200/80 text-[11px] font-bold text-slate-600">
                    <th className="py-2.5 px-3 w-12 text-center">{t.colRank}</th>
                    <th className="py-2.5 px-3">{t.colClause}</th>
                    <th className="py-2.5 px-3 text-right">{t.colTotalNc}</th>
                    <th className="py-2.5 px-3 text-right">{t.colShare}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/60 text-xs">
                  {rankedClauses.map((c, idx) => (
                    <tr key={c.clauseNumber} className="hover:bg-blue-50/40">
                      <td className="py-2.5 px-3 text-center font-mono-num font-bold text-slate-500">
                        #{idx + 1}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-slate-800">{c.title}</td>
                      <td className="py-2.5 px-3 text-right font-mono-num font-bold text-slate-900">
                        {c.ncCount}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num font-semibold text-blue-700">
                        {c.pct}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
