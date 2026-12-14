import React, { Suspense, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppProvider, useApp } from './contexts/AppContext';
import { MobileBottomBar, Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { NotificationBannerAndToast } from './components/NotificationBannerAndToast';
import { FloatingEdgeExitArrow } from './components/PageExitArrow';
import { DynamicDomainModal } from './components/DynamicDomainModal';
import { MobileMoneyModal } from './components/MobileMoneyModal';
import { BecomeProviderModal } from './components/BecomeProviderModal';
import { HomePage } from './pages/HomePage';
import { DomainPage } from './pages/DomainPage';
import { EducationHubPage } from './pages/EducationHubPage';
import { ChatPage } from './pages/ChatPage';
import { AuthPage } from './pages/AuthPage';
import { ProfilePage } from './pages/ProfilePage';
import { NewsOpportunitiesPage } from './pages/NewsOpportunitiesPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { CommunityFeedPage } from './pages/CommunityFeedPage';

const LazyOwnerAdminPage = React.lazy(() =>
  import('./pages/OwnerAdminPage').then((mod) => ({ default: mod.OwnerAdminPage }))
);

const HiddenOwnerRoute: React.FC = () => {
  const { user, isOwner, authLoading } = useApp();
  if (authLoading) return null;
  if (!user || !isOwner) return <Navigate to="/" replace />;
  return (
    <Suspense fallback={null}>
      <LazyOwnerAdminPage />
    </Suspense>
  );
};

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    const scroller = document.getElementById('app-scroll-container');
    if (scroller) {
      scroller.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [pathname]);
  return null;
};

const AppShell: React.FC = () => {
  const { pathname } = useLocation();
  const isHomePage = pathname === '/';
  const isFullViewportWorkspace = pathname.startsWith('/chat');
  const [scrolledDown, setScrolledDown] = useState(false);

  useEffect(() => {
    setScrolledDown(false);
  }, [pathname]);

  const handleBoardScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const next = e.currentTarget.scrollTop > 56;
    if (next !== scrolledDown) {
      setScrolledDown(next);
    }
  };

  return (
    <div className="h-[100dvh] w-full max-w-[100vw] overflow-hidden flex flex-col bg-gradient-to-br from-[#ECF5F0] via-[#F7FAF8] to-[#EEF4F1] text-[#0F1A17]">
      {/* Top Head Band shown on Home; Entered pages occupy the FULL page right from the top edge */}
      {isHomePage ? (
        <div className="shrink-0 z-40">
          <Navbar />
          <NotificationBannerAndToast />
        </div>
      ) : (
        <div className="shrink-0 z-40">
          <div className="h-[3px] w-full cam-tricolore-bar" />
          <NotificationBannerAndToast />
        </div>
      )}

      {/* Left-Edge Floating Exit Arrow when scrolled deep inside any entered page */}
      <FloatingEdgeExitArrow
        visible={!isHomePage && !isFullViewportWorkspace && scrolledDown}
      />

      {/* Full-Page Workspace + Rolling-Down Footer Information Band */}
      <div
        id="app-scroll-container"
        onScroll={handleBoardScroll}
        className={`flex-1 min-h-0 w-full flex flex-col ${
          isFullViewportWorkspace
            ? 'overflow-hidden'
            : 'overflow-y-auto overflow-x-hidden overscroll-contain'
        }`}
      >
        <main
          className={`flex-1 w-full min-w-0 flex flex-col ${
            isFullViewportWorkspace ? 'min-h-0 h-full' : 'min-h-full'
          }`}
        >
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/domain/:slug" element={<DomainPage />} />
            <Route path="/actualites" element={<NewsOpportunitiesPage />} />
            <Route path="/communaute" element={<CommunityFeedPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/education-hub" element={<EducationHubPage />} />
            <Route path="/chat" element={<ChatPage />} />
            <Route path="/chat/:providerId" element={<ChatPage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/owner-admin" element={<HiddenOwnerRoute />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        {/* Restored Joyful Dark-Emerald Rolling-Down Information Band across all scrollable pages */}
        {!isFullViewportWorkspace && <Footer />}
      </div>

      {/* Static Down Band Function — Always active on entered full pages (all viewports) and mobile Home */}
      <MobileBottomBar alwaysVisible={!isHomePage} />

      {/* Global Interactive Modals */}
      <DynamicDomainModal />
      <MobileMoneyModal />
      <BecomeProviderModal />
    </div>
  );
};

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Unexpected error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#F7FAF8] text-[#0F1A17]">
          <div className="max-w-md w-full bg-white rounded-3xl p-8 shadow-xl border border-slate-200 text-center space-y-4">
            <div className="h-2 w-full rounded-full cam-tricolore-bar" />
            <h1 className="font-display font-bold text-xl">CAM-E-ECOSYSTEM</h1>
            <p className="text-sm text-slate-600">
              Une erreur d&apos;affichage s&apos;est produite / A display error occurred.
            </p>
            {this.state.message && (
              <p className="text-xs font-mono bg-slate-100 text-slate-700 rounded-xl p-2.5 break-all">
                {this.state.message}
              </p>
            )}
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl bg-[#007A5E] text-white font-semibold text-sm hover:bg-[#005B45] transition-colors cursor-pointer"
            >
              Recharger / Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function App() {
  return (
    <AppErrorBoundary>
      <AppProvider>
        <BrowserRouter>
          <ScrollToTop />
          <AppShell />
        </BrowserRouter>
      </AppProvider>
    </AppErrorBoundary>
  );
}

export default App;
