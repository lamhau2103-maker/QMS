import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { PullCordLogin } from './components/PullCordLogin';
import { DashboardShell } from './components/DashboardShell';
import { OverviewDashboard } from './components/OverviewDashboard';
import { OutsourcedFarmsView } from './components/OutsourcedFarmsView';
import { AnnualPlanView } from './components/AnnualPlanView';
import { IqaCarView } from './components/IqaCarView';
import { ClausesAnalysisView } from './components/ClausesAnalysisView';
import { GcnCertificatesView } from './components/GcnCertificatesView';
import { DEFAULT_API_URL, DEFAULT_SHEET_URL } from './data/fallbackData';
import { buildQmsApiUrl, computeFilteredQmsData } from './utils/qmsFilters';
import { fetchOutsourcedSheetsFromGoogleSheet } from './utils/outsourcedSheets';
import { GcnStatusFilter, GlobalFilters, NavTab, QmsApiPayload } from './types/qms';
import { Language } from './i18n/translations';

const LANG_STORAGE_KEY = 'qms_vn_2027_lang';

const EMPTY_QMS_DATA: QmsApiPayload = {
  status: 'loading',
  updatedAt: '',
  meta: {
    title: 'QMS VN 2027',
    weekly: 'WEEKLY 1/52',
    spreadsheetUrl: DEFAULT_SHEET_URL,
  },
  annualPlan: {
    items: [],
    monthlyTotals: [],
    picSummary: [],
  },
  iqaSummary: {
    totalFarms: 0,
    auditedFarms: 0,
    remainingFarms: 0,
    respondedFarms: 0,
    unrespondedFarms: 0,
    ncBreakdown: { CR: 0, MA: 0, Mi: 0, total: 0 },
    avgReplyDays: { CR: 0, MA: 0, Mi: 0 },
    clauses: [],
  },
  breederFarms: {
    groupLabel: 'Breeder',
    kpi: {
      totalFarms: 0,
      auditedFarms: 0,
      remainingFarms: 0,
      respondedFarms: 0,
      unrespondedFarms: 0,
      ncCR: 0,
      ncMA: 0,
      ncMi: 0,
      avgScoreBefore: 0,
      avgScoreAfter: 0,
    },
    farms: [],
    gradeCounts: { A: 0, B: 0, C: 0, D: 0, F: 0 },
  },
  finisherFarms: {
    groupLabel: 'Finisher',
    kpi: {
      totalFarms: 0,
      auditedFarms: 0,
      remainingFarms: 0,
      respondedFarms: 0,
      unrespondedFarms: 0,
      ncCR: 0,
      ncMA: 0,
      ncMi: 0,
      avgScoreBefore: 0,
      avgScoreAfter: 0,
    },
    farms: [],
    gradeCounts: { A: 0, B: 0, C: 0, D: 0, F: 0 },
  },
  gcnCertificates: {
    summary: {
      totalFarms: 0,
      validOver1Yr: 0,
      expiring6to12m: 0,
      expiringUnder6m: 0,
      expiredCount: 0,
      missingCert: 0,
      outdated6mUpdate: 0,
    },
    records: [],
  },
};

function appendCacheBuster(urlStr: string): string {
  const ts = String(Date.now());
  try {
    const url = new URL(urlStr);
    url.searchParams.set('_t', ts);
    return url.toString();
  } catch {
    return `${urlStr}${urlStr.includes('?') ? '&' : '?'}_t=${ts}`;
  }
}

function makeRequestKey(
  targetUrl: string,
  timeParams?: Pick<GlobalFilters, 'weekFilter' | 'dateFrom' | 'dateTo'>
): string {
  return `${targetUrl}|${timeParams?.weekFilter ?? 'all'}|${timeParams?.dateFrom ?? ''}|${
    timeParams?.dateTo ?? ''
  }`;
}

export default function App() {
  const [lang, setLang] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      return saved === 'th' ? 'th' : 'vi';
    } catch {
      return 'vi';
    }
  });

  const handleChangeLang = useCallback((nextLang: Language) => {
    setLang(nextLang);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, nextLang);
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    document.title = 'QMS Thai Viet Corporation';
    document.documentElement.lang = lang;
  }, [lang]);

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [gcnStatusFilter, setGcnStatusFilter] = useState<GcnStatusFilter>('all');
  const [iqaGradeFilter, setIqaGradeFilter] = useState<string>('all');

  const [apiUrl, setApiUrl] = useState<string>(DEFAULT_API_URL);
  const [rawData, setRawData] = useState<QmsApiPayload>(EMPTY_QMS_DATA);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const fetchSeqRef = useRef(0);
  const inFlightKeyRef = useRef<string>('');
  const lastFetchedKeyRef = useRef<string>('');
  const lastFetchedAtRef = useRef<number>(0);

  const [filters, setFilters] = useState<GlobalFilters>({
    farmGroup: 'all',
    weekly: 'WEEKLY 1/52',
    weekFilter: 'all',
    dateFrom: '',
    dateTo: '',
  });

  const fetchQmsData = useCallback(
    async (
      targetUrl: string,
      timeParams?: Pick<GlobalFilters, 'weekFilter' | 'dateFrom' | 'dateTo'>,
      force = false
    ) => {
      const reqKey = makeRequestKey(targetUrl, timeParams);
      if (!force && inFlightKeyRef.current === reqKey) {
        return;
      }

      const requestId = ++fetchSeqRef.current;
      inFlightKeyRef.current = reqKey;
      const baseFinalUrl = timeParams ? buildQmsApiUrl(targetUrl, timeParams) : targetUrl;
      const finalUrl = appendCacheBuster(baseFinalUrl);
      setIsSyncing(true);
      try {
        const [apiResult, outsourcedResult] = await Promise.allSettled([
          fetch(finalUrl, {
            method: 'GET',
            redirect: 'follow',
            cache: 'no-store',
          }).then(async (response) => {
            if (!response.ok) {
              throw new Error(`HTTP ${response.status}`);
            }
            return (await response.json()) as QmsApiPayload;
          }),
          fetchOutsourcedSheetsFromGoogleSheet(DEFAULT_SHEET_URL),
        ]);

        if (requestId !== fetchSeqRef.current) return;

        if (apiResult.status !== 'fulfilled') {
          throw apiResult.reason;
        }
        const json = apiResult.value;
        if (json && json.annualPlan && json.iqaSummary && json.gcnCertificates) {
          let sheetOutsourced =
            outsourcedResult.status === 'fulfilled' ? outsourcedResult.value : {};
          const apiHasPre =
            (Array.isArray(json.preStockingFarms?.farms) &&
              json.preStockingFarms!.farms!.length > 0) ||
            (Array.isArray(json.preStockingFarms?.records) &&
              json.preStockingFarms!.records!.length > 0);
          const apiHasNew =
            (Array.isArray(json.newIntakeFarms?.farms) &&
              json.newIntakeFarms!.farms!.length > 0) ||
            (Array.isArray(json.newIntakeFarms?.records) &&
              json.newIntakeFarms!.records!.length > 0);

          if (
            (!apiHasPre || !apiHasNew) &&
            json.meta?.spreadsheetUrl &&
            json.meta.spreadsheetUrl !== DEFAULT_SHEET_URL
          ) {
            try {
              sheetOutsourced = await fetchOutsourcedSheetsFromGoogleSheet(
                json.meta.spreadsheetUrl
              );
              if (requestId !== fetchSeqRef.current) return;
            } catch {
              // keep previous sheet result
            }
          }

          const mergedPayload: QmsApiPayload = {
            ...json,
            preStockingFarms: apiHasPre
              ? json.preStockingFarms
              : sheetOutsourced.preStockingFarms || json.preStockingFarms,
            newIntakeFarms: apiHasNew
              ? json.newIntakeFarms
              : sheetOutsourced.newIntakeFarms || json.newIntakeFarms,
          };

          setRawData(mergedPayload);
          lastFetchedKeyRef.current = reqKey;
          lastFetchedAtRef.current = Date.now();
          if (json.meta?.weekly) {
            setFilters((prev) =>
              prev.weekly === json.meta.weekly ? prev : { ...prev, weekly: json.meta.weekly }
            );
          }
        } else {
          throw new Error('Invalid QMS API payload');
        }
      } catch {
        if (requestId !== fetchSeqRef.current) return;
        // Never fall back to stale cached/static data
      } finally {
        if (requestId === fetchSeqRef.current) {
          inFlightKeyRef.current = '';
          setIsSyncing(false);
        }
      }
    },
    []
  );

  // Pre-fetch fresh uncached data immediately on app load so login is instant with no stale cache
  useEffect(() => {
    const timeParams = {
      weekFilter: filters.weekFilter,
      dateFrom: filters.dateFrom,
      dateTo: filters.dateTo,
    };
    const reqKey = makeRequestKey(apiUrl, timeParams);
    const isFresh =
      lastFetchedKeyRef.current === reqKey && Date.now() - lastFetchedAtRef.current < 5000;

    if (!isAuthenticated) {
      if (lastFetchedKeyRef.current !== reqKey && inFlightKeyRef.current !== reqKey) {
        fetchQmsData(apiUrl, timeParams);
      }
      return;
    }

    if (!isFresh) {
      fetchQmsData(apiUrl, timeParams);
    }
  }, [
    isAuthenticated,
    apiUrl,
    filters.weekFilter,
    filters.dateFrom,
    filters.dateTo,
    fetchQmsData,
  ]);

  const computedData = useMemo(() => computeFilteredQmsData(rawData, filters), [rawData, filters]);

  const weeklyOptions = useMemo(() => {
    const base = rawData.meta?.weekly || 'WEEKLY 1/52';
    const list = [base, 'WEEKLY 1/52', 'WEEKLY 2/52', 'WEEKLY 3/52', 'WEEKLY 4/52'];
    return Array.from(new Set(list));
  }, [rawData.meta?.weekly]);

  const handleUpdateFilter = useCallback((patch: Partial<GlobalFilters>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleNavigateTab = useCallback(
    (tab: NavTab, gcnStatus?: GcnStatusFilter, iqaGrade?: string) => {
      setActiveTab(tab);
      if (tab === 'gcn') {
        setGcnStatusFilter(gcnStatus || 'all');
      }
      if (tab === 'iqa-car') {
        setIqaGradeFilter(iqaGrade || 'all');
      }
    },
    []
  );

  const handleSaveApiUrl = useCallback(
    (newUrl: string) => {
      setApiUrl(newUrl);
      fetchQmsData(
        newUrl,
        {
          weekFilter: filters.weekFilter,
          dateFrom: filters.dateFrom,
          dateTo: filters.dateTo,
        },
        true
      );
    },
    [fetchQmsData, filters.weekFilter, filters.dateFrom, filters.dateTo]
  );

  const handleLogout = useCallback(() => {
    fetchSeqRef.current += 1;
    inFlightKeyRef.current = '';
    setIsSyncing(false);
    setIsAuthenticated(false);
    setActiveTab('overview');
    setRawData(EMPTY_QMS_DATA);
    lastFetchedKeyRef.current = '';
    lastFetchedAtRef.current = 0;
  }, []);

  return (
    <AnimatePresence mode="wait">
      {!isAuthenticated ? (
        <PullCordLogin
          key="pull-cord-login"
          lang={lang}
          onChangeLang={handleChangeLang}
          onLoginSuccess={() => setIsAuthenticated(true)}
        />
      ) : (
        <motion.div
          key="qms-dashboard"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        >
          <DashboardShell
            lang={lang}
            onChangeLang={handleChangeLang}
            activeTab={activeTab}
            onSelectTab={handleNavigateTab}
            filters={filters}
            onUpdateFilter={handleUpdateFilter}
            data={computedData}
            isSyncing={isSyncing}
            apiUrl={apiUrl}
            sheetUrl={rawData.meta?.spreadsheetUrl || DEFAULT_SHEET_URL}
            onRefresh={() =>
              fetchQmsData(
                apiUrl,
                {
                  weekFilter: filters.weekFilter,
                  dateFrom: filters.dateFrom,
                  dateTo: filters.dateTo,
                },
                true
              )
            }
            onSaveApiUrl={handleSaveApiUrl}
            onLogout={handleLogout}
          >
            {activeTab === 'overview' && (
              <OverviewDashboard
                lang={lang}
                data={computedData}
                filters={filters}
                onUpdateFilter={handleUpdateFilter}
                onNavigateTab={handleNavigateTab}
                weeklyOptions={weeklyOptions}
              />
            )}

            {activeTab === 'outsourced' && (
              <OutsourcedFarmsView lang={lang} data={computedData} />
            )}

            {activeTab === 'annual-plan' && (
              <AnnualPlanView
                lang={lang}
                data={computedData}
                sheetUrl={rawData.meta?.spreadsheetUrl || DEFAULT_SHEET_URL}
              />
            )}

            {activeTab === 'iqa-car' && (
              <IqaCarView
                lang={lang}
                data={computedData}
                gradeFilter={iqaGradeFilter}
                onChangeGradeFilter={setIqaGradeFilter}
              />
            )}

            {activeTab === 'clauses' && <ClausesAnalysisView lang={lang} data={computedData} />}

            {activeTab === 'gcn' && (
              <GcnCertificatesView
                lang={lang}
                data={computedData}
                statusFilter={gcnStatusFilter}
                onChangeStatusFilter={setGcnStatusFilter}
              />
            )}
          </DashboardShell>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
