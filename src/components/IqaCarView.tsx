import React, { useMemo, useState } from 'react';
import { CheckCircle2, ClipboardList, Clock, Eye, Search, X } from 'lucide-react';
import { ComputedQmsData } from '../utils/qmsFilters';
import { FarmAuditRecord } from '../types/qms';
import { CLAUSE_TITLES_I18N, Language, TRANSLATIONS } from '../i18n/translations';

interface IqaCarViewProps {
  lang: Language;
  data: ComputedQmsData;
  gradeFilter?: string;
  onChangeGradeFilter?: (grade: string) => void;
}

export const IqaCarView: React.FC<IqaCarViewProps> = ({
  lang,
  data,
  gradeFilter: controlledGradeFilter,
  onChangeGradeFilter,
}) => {
  const t = TRANSLATIONS[lang].iqaCar;
  const farmsUnit = TRANSLATIONS[lang].shell.farmsUnit;
  const clauseTitles = CLAUSE_TITLES_I18N[lang];

  const [internalGradeFilter, setInternalGradeFilter] = useState<string>('all');
  const gradeFilter = controlledGradeFilter ?? internalGradeFilter;
  const setGradeFilter = onChangeGradeFilter ?? setInternalGradeFilter;

  const [modeFilter, setModeFilter] = useState<string>('all');
  const [carFilter, setCarFilter] = useState<'all' | 'responded' | 'pending'>('all');
  const [search, setSearch] = useState('');
  const [selectedFarm, setSelectedFarm] = useState<FarmAuditRecord | null>(null);

  const filteredFarms = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = data.filteredAllFarms.filter((f) => {
      if (gradeFilter !== 'all' && (f.grade || '').trim().toUpperCase() !== gradeFilter) return false;
      if (modeFilter !== 'all' && f.auditMode !== modeFilter) return false;
      const hasResponded =
        f.replyDaysCR > 0 || f.replyDaysMA > 0 || f.replyDaysMi > 0 || Boolean(f.reportSentDate);
      if (carFilter === 'responded' && !hasResponded) return false;
      if (carFilter === 'pending' && hasResponded) return false;
      if (q && !f.farmName.toLowerCase().includes(q) && !f.farmType.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    // Sort: Responded (has reportSentDate or reply days) first, pending/waiting reply last
    list.sort((a, b) => {
      const aResponded = Boolean(a.reportSentDate || a.replyDaysCR > 0 || a.replyDaysMA > 0 || a.replyDaysMi > 0);
      const bResponded = Boolean(b.reportSentDate || b.replyDaysCR > 0 || b.replyDaysMA > 0 || b.replyDaysMi > 0);
      if (aResponded !== bResponded) {
        return aResponded ? -1 : 1;
      }
      if (a.reportSentDate && b.reportSentDate) {
        return a.reportSentDate.localeCompare(b.reportSentDate);
      }
      return a.seq - b.seq;
    });

    return list;
  }, [data.filteredAllFarms, gradeFilter, modeFilter, carFilter, search]);

  const gradeBadgeStyle = (grade: string) => {
    const g = (grade || '').trim().toUpperCase();
    if (g === 'A') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (g === 'B') return 'bg-blue-50 text-blue-700 border-blue-200';
    if (g === 'C') return 'bg-amber-50 text-amber-700 border-amber-200';
    if (g === 'D') return 'bg-orange-50 text-orange-700 border-orange-200';
    return 'bg-rose-50 text-rose-700 border-rose-200';
  };

  return (
    <div className="space-y-5">
      {/* Top KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs font-medium text-slate-500">{t.audited}</div>
          <div className="font-mono-num text-2xl font-extrabold text-slate-900 mt-1">
            {data.auditedFarmsCount}
            <span className="text-sm font-semibold text-slate-400">
              {' '}
              / {data.totalTargetFarms} {farmsUnit}
            </span>
          </div>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs font-medium text-slate-500">{t.respondedCar}</div>
          <div className="font-mono-num text-2xl font-extrabold text-emerald-600 mt-1">
            {data.respondedFarmsCount}{' '}
            <span className="text-xs font-medium text-slate-500">{farmsUnit}</span>
          </div>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs font-medium text-slate-500">{t.unrespondedCar}</div>
          <div className="font-mono-num text-2xl font-extrabold text-amber-600 mt-1">
            {data.unrespondedFarmsCount}{' '}
            <span className="text-xs font-medium text-slate-500">{farmsUnit}</span>
          </div>
        </div>
        <div className="cobalt-card rounded-2xl p-4 text-white">
          <div className="text-xs font-medium text-blue-100">{t.avgReply}</div>
          <div className="font-mono-num text-xl font-extrabold mt-1">
            {data.avgReplyDays.CR}
            {t.dayShort} · {data.avgReplyDays.MA}
            {t.dayShort} · {data.avgReplyDays.Mi}
            {t.dayShort}
          </div>
        </div>
      </div>

      {/* Filters & Farm Table */}
      <div className="glass-card rounded-3xl p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">{t.tableTitle}</h2>
            <p className="text-xs text-slate-500 mt-0.5">{t.tableSub}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="h-9 pl-9 pr-3 rounded-xl bg-white/80 border border-slate-200/80 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30 w-44"
              />
            </div>

            <select
              value={gradeFilter}
              onChange={(e) => setGradeFilter(e.target.value)}
              aria-label={t.allGrades}
              className="h-9 px-3 rounded-xl bg-white/80 border border-slate-200/80 text-xs font-semibold text-slate-700"
            >
              <option value="all">{t.allGrades}</option>
              <option value="A">Grade A</option>
              <option value="B">Grade B</option>
              <option value="C">Grade C</option>
              {(data.gradeCounts.D || 0) > 0 && <option value="D">Grade D</option>}
              <option value="F">Grade F</option>
            </select>

            <select
              value={modeFilter}
              onChange={(e) => setModeFilter(e.target.value)}
              aria-label={t.allModes}
              className="h-9 px-3 rounded-xl bg-white/80 border border-slate-200/80 text-xs font-semibold text-slate-700"
            >
              <option value="all">{t.allModes}</option>
              <option value="Onsite">Onsite</option>
              <option value="Online">Online</option>
            </select>

            <select
              value={carFilter}
              onChange={(e) => setCarFilter(e.target.value as 'all' | 'responded' | 'pending')}
              aria-label={t.allCar}
              className="h-9 px-3 rounded-xl bg-white/80 border border-slate-200/80 text-xs font-semibold text-slate-700"
            >
              <option value="all">{t.allCar}</option>
              <option value="responded">{t.carResponded}</option>
              <option value="pending">{t.carPending}</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-slate-200/70 bg-white/60">
          <table className="w-full text-left border-collapse min-w-[920px]">
            <thead>
              <tr className="bg-slate-100/80 border-b border-slate-200/80 text-[11px] font-bold text-slate-600">
                <th className="py-3 px-3 w-12 text-center">#</th>
                <th className="py-3 px-3">{t.colFarm}</th>
                <th className="py-3 px-3">{t.colGroup}</th>
                <th className="py-3 px-3">{t.colRegion}</th>
                <th className="py-3 px-3">{t.colMode}</th>
                <th className="py-3 px-3 text-center">Grade</th>
                <th className="py-3 px-3 text-right">{t.colScore}</th>
                <th className="py-3 px-3 text-right">NC (CR / MA / Mi)</th>
                <th className="py-3 px-3 text-center">{t.colReply}</th>
                <th className="py-3 px-3 text-center">{t.colDetail}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/60 text-xs">
              {filteredFarms.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-10 text-center text-slate-500">
                    {t.empty}
                  </td>
                </tr>
              ) : (
                filteredFarms.map((farm, idx) => {
                  const responded =
                    farm.replyDaysCR > 0 ||
                    farm.replyDaysMA > 0 ||
                    farm.replyDaysMi > 0 ||
                    Boolean(farm.reportSentDate);
                  return (
                    <tr
                      key={`${farm.farmType}-${farm.farmName}-${idx}`}
                      className="hover:bg-blue-50/45 transition-colors"
                    >
                      <td className="py-3 px-3 text-center font-mono-num text-slate-400 font-semibold">
                        {farm.seq}
                      </td>
                      <td className="py-3 px-3">
                        <button
                          onClick={() => setSelectedFarm(farm)}
                          className="font-bold text-blue-700 hover:text-blue-900 hover:underline text-left cursor-pointer"
                        >
                          {farm.farmName}
                        </button>
                      </td>
                      <td className="py-3 px-3 text-slate-700">{farm.farmType}</td>
                      <td className="py-3 px-3 text-slate-600">{farm.region || 'South'}</td>
                      <td className="py-3 px-3 font-medium text-slate-700">{farm.auditMode}</td>
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-lg border font-mono-num font-bold text-xs ${gradeBadgeStyle(
                            farm.grade
                          )}`}
                        >
                          {farm.grade}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num font-semibold">
                        <span className="text-slate-900">{farm.scoreBefore}</span>
                        <span className="text-slate-400 mx-1">/</span>
                        <span className="text-emerald-600">
                          {farm.scoreAfter > 0 ? farm.scoreAfter : t.updating}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono-num">
                        <span className="text-rose-600 font-bold">{farm.nc.CR}</span>
                        <span className="text-slate-300 mx-1">/</span>
                        <span className="text-amber-600 font-bold">{farm.nc.MA}</span>
                        <span className="text-slate-300 mx-1">/</span>
                        <span className="text-sky-600 font-bold">{farm.nc.Mi}</span>
                      </td>
                      <td className="py-3 px-3 text-center">
                        {responded ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span className="font-mono-num">{farm.reportSentDate || t.sentFallback}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-amber-600 font-medium">
                            <Clock className="w-3.5 h-3.5" /> {t.waitingReply}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <button
                          onClick={() => setSelectedFarm(farm)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{t.btn10Clauses}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Modal: 10 Clause Groups for Selected Farm */}
      {selectedFarm && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedFarm(null)}
        >
          <div
            className="w-full max-w-2xl rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="cobalt-card px-6 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
                  <ClipboardList className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display text-lg font-bold">
                    {t.modalTitle} · {selectedFarm.farmName}
                  </h3>
                  <p className="text-xs text-blue-100">
                    {selectedFarm.farmType} · {selectedFarm.auditMode} · Grade {selectedFarm.grade}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedFarm(null)}
                aria-label="Close"
                className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3">
                  <div className="text-[11px] text-slate-500">{t.modalScore}</div>
                  <div className="font-mono-num text-base font-extrabold text-slate-900 mt-0.5">
                    {selectedFarm.scoreBefore} / {selectedFarm.scoreAfter || '—'}
                  </div>
                </div>
                <div className="rounded-2xl bg-rose-50/70 border border-rose-200/80 p-3">
                  <div className="text-[11px] text-rose-700">{t.modalReplyCR}</div>
                  <div className="font-mono-num text-base font-extrabold text-rose-800 mt-0.5">
                    {selectedFarm.replyDaysCR} {t.daysUnit}
                  </div>
                </div>
                <div className="rounded-2xl bg-amber-50/70 border border-amber-200/80 p-3">
                  <div className="text-[11px] text-amber-700">{t.modalReplyMA}</div>
                  <div className="font-mono-num text-base font-extrabold text-amber-800 mt-0.5">
                    {selectedFarm.replyDaysMA} {t.daysUnit}
                  </div>
                </div>
                <div className="rounded-2xl bg-sky-50/70 border border-sky-200/80 p-3">
                  <div className="text-[11px] text-sky-700">{t.modalReplyMi}</div>
                  <div className="font-mono-num text-base font-extrabold text-sky-800 mt-0.5">
                    {selectedFarm.replyDaysMi} {t.daysUnit}
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-display text-sm font-bold text-slate-900 mb-3">
                  {t.modalClausesTitle}
                </h4>
                <div className="space-y-2.5">
                  {clauseTitles.map((title, idx) => {
                    const val = selectedFarm.clauses?.[idx] || 0;
                    const maxClause = Math.max(...(selectedFarm.clauses || [1]), 1);
                    const pct = Math.round((val / maxClause) * 100);
                    return (
                      <div key={title} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-700">{title}</span>
                          <span className="font-mono-num font-bold text-slate-900">{val} NC</span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5 text-xs text-slate-600 grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <span className="text-slate-400">{t.farmManager}:</span>{' '}
                  <strong className="text-slate-800">{selectedFarm.farmManager || t.notUpdated}</strong>
                </div>
                <div>
                  <span className="text-slate-400">{t.seniorManager}:</span>{' '}
                  <strong className="text-slate-800">{selectedFarm.seniorManager || t.notUpdated}</strong>
                </div>
                <div>
                  <span className="text-slate-400">{t.farmVet}:</span>{' '}
                  <strong className="text-slate-800">{selectedFarm.farmVet || t.notUpdated}</strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
