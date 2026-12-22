import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { PullCordLogin } from './components/PullCordLogin';
import { DashboardShell } from './components/DashboardShell';
import { OverviewDashboard } from './components/OverviewDashboard';
import { AnnualPlanView } from './components/AnnualPlanView';
import { IqaCarView } from './components/IqaCarView';
import { ClausesAnalysisView } from './components/ClausesAnalysisView';
import { GcnCertificatesView } from './components/GcnCertificatesView';
import { DEFAULT_API_URL, DEFAULT_SHEET_URL, FALLBACK_QMS_DATA } from './data/fallbackData';
import { buildQmsApiUrl, computeFilteredQmsData } from './utils/qmsFilters';
import { GcnStatusFilter, GlobalFilters, NavTab, QmsApiPayload } from './types/qms';
import { Language } from './i18n/translations';

const LANG_STORAGE_KEY = 'qms_vn_2027_lang';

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
  const [rawData, setRawData] = useState<QmsApiPayload>(FALLBACK_QMS_DATA);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const fetchSeqRef = useRef(0);

  const [filters, setFilters] = useState<GlobalFilters>({
    farmGroup: 'all',
    weekly: FALLBACK_QMS_DATA.meta.weekly || 'WEEKLY 1/52',
    weekFilter: 'all',
    dateFrom: '',
    dateTo: '',
  });

  const fetchQmsData = useCallback(
    async (
      targetUrl: string,
      timeParams?: Pick<GlobalFilters, 'weekFilter' | 'dateFrom' | 'dateTo'>
    ) => {
      const requestId = ++fetchSeqRef.current;
      const finalUrl = timeParams ? buildQmsApiUrl(targetUrl, timeParams) : targetUrl;
      setIsSyncing(true);
      try {
        const response = await fetch(finalUrl, {
          method: 'GET',
          redirect: 'follow',
        });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const json = (await response.json()) as QmsApiPayload;
        if (requestId !== fetchSeqRef.current) return;
        if (json && json.annualPlan && json.iqaSummary && json.gcnCertificates) {
          setRawData(json);
          if (json.meta?.weekly) {
            setFilters((prev) => ({ ...prev, weekly: json.meta.weekly }));
          }
        } else {
          throw new Error('Invalid QMS API payload');
        }
      } catch {
        if (requestId !== fetchSeqRef.current) return;
        setRawData((prev) => prev || FALLBACK_QMS_DATA);
      } finally {
        if (requestId === fetchSeqRef.current) {
          setIsSyncing(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    if (isAuthenticated) {
      fetchQmsData(apiUrl, {
        weekFilter: filters.weekFilter,
        dateFrom: filters.dateFrom,
        dateTo: filters.dateTo,
      });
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
      fetchQmsData(newUrl, {
        weekFilter: filters.weekFilter,
        dateFrom: filters.dateFrom,
        dateTo: filters.dateTo,
      });
    },
    [fetchQmsData, filters.weekFilter, filters.dateFrom, filters.dateTo]
  );

  const handleLogout = useCallback(() => {
    setIsAuthenticated(false);
    setActiveTab('overview');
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
              fetchQmsData(apiUrl, {
                weekFilter: filters.weekFilter,
                dateFrom: filters.dateFrom,
                dateTo: filters.dateTo,
              })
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
