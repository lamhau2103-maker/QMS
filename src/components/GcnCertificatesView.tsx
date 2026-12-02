import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  FileBadge2,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  ComputedQmsData,
  isOutdatedUpdate,
  matchesGcnStatusFilter,
} from '../utils/qmsFilters';
import { GcnRecord, GcnStatusFilter } from '../types/qms';
import { GCN_STATUS_LABELS_I18N, Language, TRANSLATIONS } from '../i18n/translations';

interface GcnCertificatesViewProps {
  lang: Language;
  data: ComputedQmsData;
  statusFilter: GcnStatusFilter;
  onChangeStatusFilter: (status: GcnStatusFilter) => void;
}

const STATUS_KEYS: GcnStatusFilter[] = [
  'all',
  'validOver1Yr',
  'expiring6to12m',
  'expiringUnder6m',
  'expiredCount',
  'missingCert',
  'outdated6mUpdate',
];

export const GcnCertificatesView: React.FC<GcnCertificatesViewProps> = ({
  lang,
  data,
  statusFilter,
  onChangeStatusFilter,
}) => {
  const t = TRANSLATIONS[lang].gcn;
  const farmsUnit = TRANSLATIONS[lang].shell.farmsUnit;
  const statusMap = GCN_STATUS_LABELS_I18N[lang];
  const translateStatus = (raw: string | null | undefined) => {
    if (!raw) return statusMap['Chưa có dữ liệu'];
    return statusMap[raw] || raw;
  };

  const [search, setSearch] = useState('');
  const [selectedRecord, setSelectedRecord] = useState<GcnRecord | null>(null);

  const records = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.filteredGcnRecords.filter((rec) => {
      if (!matchesGcnStatusFilter(rec, statusFilter)) return false;
      if (q) {
        const hit =
          rec.farmName.toLowerCase().includes(q) ||
          rec.region.toLowerCase().includes(q) ||
          rec.farmType.toLowerCase().includes(q) ||
          (rec.atdb?.certCode || '').toLowerCase().includes(q) ||
          (rec.attp?.certCode || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [data.filteredGcnRecords, statusFilter, search]);

  const getCertStatusTone = (status: string, daysLeft: number | null) => {
    if (status === 'Đã hết hạn' || (daysLeft !== null && daysLeft < 0)) {
      return 'bg-rose-100 text-rose-800 border-rose-200';
    }
    if (status === 'Sắp hết hạn < 6 tháng' || (daysLeft !== null && daysLeft >= 0 && daysLeft < 180)) {
      return 'bg-orange-100 text-orange-800 border-orange-200';
    }
    if (status === 'Còn hạn 6T - 1 năm') {
      return 'bg-amber-50 text-amber-800 border-amber-200';
    }
    if (status === 'Còn hạn > 1 năm') {
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    }
    return 'bg-slate-100 text-slate-500 border-slate-200';
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card rounded-2xl p-4 flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">{t.validOver1Yr}</div>
            <div className="font-mono-num text-2xl font-extrabold text-emerald-600 mt-0.5">
              {data.gcnSummary.validOver1Yr}
            </div>
          </div>
          <ShieldCheck className="w-7 h-7 text-emerald-500" />
        </div>

        <div className="glass-card rounded-2xl p-4 flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">{t.expiringSoon}</div>
            <div className="font-mono-num text-2xl font-extrabold text-amber-600 mt-0.5">
              {data.gcnSummary.expiring6to12m + data.gcnSummary.expiringUnder6m}
            </div>
          </div>
          <AlertTriangle className="w-7 h-7 text-amber-500" />
        </div>

        <div className="glass-card rounded-2xl p-4 flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">{t.expiredMissing}</div>
            <div className="font-mono-num text-2xl font-extrabold text-rose-600 mt-0.5">
              {data.gcnSummary.expiredCount + data.gcnSummary.missingCert}
            </div>
          </div>
          <ShieldAlert className="w-7 h-7 text-rose-500" />
        </div>

        <div className="cobalt-card rounded-2xl p-4 text-white flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-blue-100">{t.outdated6m}</div>
            <div className="font-mono-num text-2xl font-extrabold mt-0.5">
              {data.gcnSummary.outdated6mUpdate} <span className="text-xs font-normal">{farmsUnit}</span>
            </div>
          </div>
          <FileBadge2 className="w-7 h-7 text-cyan-200" />
        </div>
      </div>

      <div className="glass-card rounded-3xl p-5">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 mb-4">
          <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-2xl bg-slate-100/85 border border-slate-200/70">
            {STATUS_KEYS.map((key) => (
              <button
                key={key}
                onClick={() => onChangeStatusFilter(key)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  statusFilter === key
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                }`}
              >
                {t.tabs[key]}
              </button>
            ))}
          </div>

          <div className="relative shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="h-9 pl-9 pr-3 rounded-xl bg-white/80 border border-slate-200/80 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30 w-56"
            />
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-slate-200/70 bg-white/65">
          <table className="w-full text-left border-collapse min-w-[1060px]">
            <thead>
              <tr className="bg-slate-100/85 border-b border-slate-200/80 text-[11px] font-bold text-slate-600">
                <th className="py-3 px-3 w-10 text-center">#</th>
                <th className="py-3 px-3">{t.colFarm}</th>
                <th className="py-3 px-3">{t.colType}</th>
                <th className="py-3 px-3">{t.colRegion}</th>
                <th className="py-3 px-3">{t.colAtdb}</th>
                <th className="py-3 px-3">{t.colAtdbCode}</th>
                <th className="py-3 px-3">{t.colAttp}</th>
                <th className="py-3 px-3">{t.colAttpCode}</th>
                <th className="py-3 px-3">{t.colUpdate}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/60 text-xs">
              {records.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-slate-500">
                    {t.empty}
                  </td>
                </tr>
              ) : (
                records.map((rec, idx) => {
                  const outdated = isOutdatedUpdate(rec.updateStatus);
                  const hasCritical =
                    rec.atdb?.status === 'Đã hết hạn' ||
                    rec.attp?.status === 'Đã hết hạn' ||
                    (rec.atdb?.daysLeft !== null && rec.atdb.daysLeft < 180) ||
                    (rec.attp?.daysLeft !== null && rec.attp.daysLeft < 180);

                  return (
                    <tr
                      key={`${rec.farmName}-${idx}`}
                      className={`transition-colors ${
                        hasCritical
                          ? 'bg-rose-50/65 hover:bg-rose-100/50'
                          : outdated
                          ? 'bg-amber-50/65 hover:bg-amber-100/50'
                          : 'hover:bg-blue-50/45'
                      }`}
                    >
                      <td className="py-2.5 px-3 text-center font-mono-num text-slate-400 font-semibold">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-slate-900">{rec.farmName}</td>
                      <td className="py-2.5 px-3 text-slate-700 font-medium">{rec.farmType}</td>
                      <td className="py-2.5 px-3 text-slate-600">{rec.region}</td>
                      <td className="py-2.5 px-3">
                        <div className="flex flex-col gap-1">
                          <span
                            className={`inline-block w-fit px-2 py-0.5 rounded-md border text-[11px] font-semibold ${getCertStatusTone(
                              rec.atdb?.status || '',
                              rec.atdb?.daysLeft ?? null
                            )}`}
                          >
                            {translateStatus(rec.atdb?.status)}
                          </span>
                          {rec.atdb?.expiredDate && (
                            <span className="font-mono-num text-[11px] text-slate-500">
                              {t.expiredPrefix}: {rec.atdb.expiredDate} ({rec.atdb.daysLeft}
                              {t.dayShort})
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        {rec.atdb?.certCode ? (
                          <button
                            onClick={() => setSelectedRecord(rec)}
                            className="font-mono-num text-blue-700 hover:text-blue-900 hover:underline font-semibold text-left cursor-pointer"
                          >
                            {rec.atdb.certCode}
                          </button>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex flex-col gap-1">
                          <span
                            className={`inline-block w-fit px-2 py-0.5 rounded-md border text-[11px] font-semibold ${getCertStatusTone(
                              rec.attp?.status || '',
                              rec.attp?.daysLeft ?? null
                            )}`}
                          >
                            {translateStatus(rec.attp?.status)}
                          </span>
                          {rec.attp?.expiredDate && (
                            <span className="font-mono-num text-[11px] text-slate-500">
                              {t.expiredPrefix}: {rec.attp.expiredDate} ({rec.attp.daysLeft}
                              {t.dayShort})
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        {rec.attp?.certCode ? (
                          <button
                            onClick={() => setSelectedRecord(rec)}
                            className="font-mono-num text-blue-700 hover:text-blue-900 hover:underline font-semibold text-left cursor-pointer"
                          >
                            {rec.attp.certCode}
                          </button>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3">
                        {outdated ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-100 text-rose-800 border border-rose-200 text-[11px] font-bold">
                            <AlertTriangle className="w-3 h-3" />
                            {translateStatus(rec.updateStatus)}
                          </span>
                        ) : (
                          <span className="text-slate-600">{translateStatus(rec.updateStatus)}</span>
                        )}
                        {rec.lastUpdated && (
                          <div className="font-mono-num text-[10px] text-slate-400 mt-0.5">
                            {t.updatedPrefix}: {rec.lastUpdated}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedRecord && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedRecord(null)}
        >
          <div
            className="w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="cobalt-card px-6 py-4 text-white flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-bold">
                  {t.modalTitle} · {selectedRecord.farmName}
                </h3>
                <p className="text-xs text-blue-100">
                  {selectedRecord.farmType} · {t.modalRegionPrefix} {selectedRecord.region}
                </p>
              </div>
              <button
                onClick={() => setSelectedRecord(null)}
                aria-label="Close"
                className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 space-y-2">
                <div className="font-display text-sm font-bold text-slate-900">{t.atdbTitle}</div>
                <div className="grid grid-cols-2 gap-2 text-slate-600">
                  <div>
                    {t.certCode}:{' '}
                    <strong className="font-mono-num text-slate-900">
                      {selectedRecord.atdb?.certCode || '—'}
                    </strong>
                  </div>
                  <div>
                    {t.status}:{' '}
                    <strong className="text-slate-900">{translateStatus(selectedRecord.atdb?.status)}</strong>
                  </div>
                  <div>
                    {t.appliedDate}:{' '}
                    <strong className="font-mono-num text-slate-900">
                      {selectedRecord.atdb?.appliedDate || '—'}
                    </strong>
                  </div>
                  <div>
                    {t.expiredDate}:{' '}
                    <strong className="font-mono-num text-slate-900">
                      {selectedRecord.atdb?.expiredDate || '—'}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 space-y-2">
                <div className="font-display text-sm font-bold text-slate-900">{t.attpTitle}</div>
                <div className="grid grid-cols-2 gap-2 text-slate-600">
                  <div>
                    {t.certCode}:{' '}
                    <strong className="font-mono-num text-slate-900">
                      {selectedRecord.attp?.certCode || '—'}
                    </strong>
                  </div>
                  <div>
                    {t.status}:{' '}
                    <strong className="text-slate-900">{translateStatus(selectedRecord.attp?.status)}</strong>
                  </div>
                  <div>
                    {t.appliedDate}:{' '}
                    <strong className="font-mono-num text-slate-900">
                      {selectedRecord.attp?.appliedDate || '—'}
                    </strong>
                  </div>
                  <div>
                    {t.expiredDate}:{' '}
                    <strong className="font-mono-num text-slate-900">
                      {selectedRecord.attp?.expiredDate || '—'}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between text-slate-500 pt-1">
                <span>
                  {t.updateStatusLabel}:{' '}
                  <strong className="text-slate-800">{translateStatus(selectedRecord.updateStatus)}</strong>
                </span>
                <span>
                  {t.lastUpdatedLabel}:{' '}
                  <strong className="font-mono-num text-slate-800">{selectedRecord.lastUpdated || '—'}</strong>
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
