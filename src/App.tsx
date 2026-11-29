import { useCallback, useEffect, useState } from 'react';
import { AboutPartnershipPage } from './components/AboutPartnershipPage';
import { ConfirmationPage } from './components/ConfirmationPage';
import { Footer } from './components/Footer';
import { HomePage } from './components/HomePage';
import { Navbar } from './components/Navbar';
import { OfficerPortalPage } from './components/OfficerPortalPage';
import { ReportFormPage } from './components/ReportFormPage';
import { TrackReportPage } from './components/TrackReportPage';
import { TreeMapPage } from './components/TreeMapPage';
import type {
  PageView,
  PublicReport,
  PublicStats,
  ReportDraftPrefill,
} from './types';

function readInitialPageFromHash(): PageView {
  const hash = window.location.hash.replace('#', '');
  const valid: PageView[] = ['home', 'map', 'report', 'confirmation', 'track', 'about', 'officer'];
  if (valid.includes(hash as PageView)) {
    return hash === 'confirmation' ? 'home' : (hash as PageView);
  }
  return 'home';
}

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageView>(readInitialPageFromHash);
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [reportPrefill, setReportPrefill] = useState<ReportDraftPrefill | null>(null);
  const [confirmedReport, setConfirmedReport] = useState<PublicReport | null>(null);
  const [trackingCode, setTrackingCode] = useState<string | null>(null);

  const fetchStats = useCallback(() => {
    fetch('/api/stats')
      .then((res) => (res.ok ? (res.json() as Promise<PublicStats>) : null))
      .then((data) => {
        if (data) setStats(data);
      })
      .catch(() => {
        // Ignore non-blocking stats failure
      });
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    const onHashChange = () => {
      const next = readInitialPageFromHash();
      setCurrentPage(next);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = (page: PageView) => {
    setCurrentPage(page);
    if (page !== 'confirmation') {
      window.location.hash = page === 'home' ? '' : page;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleReportFromMap = (prefill: ReportDraftPrefill) => {
    setReportPrefill(prefill);
    navigate('report');
  };

  const handleReportSuccess = (report: PublicReport) => {
    setConfirmedReport(report);
    setReportPrefill(null);
    fetchStats();
    setCurrentPage('confirmation');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleTrackTicket = (code: string) => {
    setTrackingCode(code);
    navigate('track');
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F8F5] text-[#132018]">
      <Navbar currentPage={currentPage} onNavigate={navigate} />

      <main className="flex-1">
        {currentPage === 'home' && (
          <HomePage
            stats={stats}
            onNavigate={navigate}
            onQuickTrack={handleTrackTicket}
          />
        )}

        {currentPage === 'map' && (
          <TreeMapPage onReportTree={handleReportFromMap} />
        )}

        {currentPage === 'report' && (
          <ReportFormPage
            prefill={reportPrefill}
            onClearPrefill={() => setReportPrefill(null)}
            onSuccess={handleReportSuccess}
          />
        )}

        {currentPage === 'confirmation' && confirmedReport && (
          <ConfirmationPage
            report={confirmedReport}
            onTrackTicket={handleTrackTicket}
            onNavigate={navigate}
          />
        )}

        {currentPage === 'track' && (
          <TrackReportPage initialTicketCode={trackingCode} />
        )}

        {currentPage === 'about' && (
          <AboutPartnershipPage onNavigate={navigate} />
        )}

        {currentPage === 'officer' && <OfficerPortalPage />}
      </main>

      <Footer onNavigate={navigate} />
    </div>
  );
}
