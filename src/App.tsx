import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppProvider } from './contexts/AppContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { DynamicDomainModal } from './components/DynamicDomainModal';
import { MobileMoneyModal } from './components/MobileMoneyModal';
import { BecomeProviderModal } from './components/BecomeProviderModal';
import { HomePage } from './pages/HomePage';
import { DomainPage } from './pages/DomainPage';
import { EducationHubPage } from './pages/EducationHubPage';
import { ChatPage } from './pages/ChatPage';
import { AuthPage } from './pages/AuthPage';
import { ProfilePage } from './pages/ProfilePage';

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
};

export function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <ScrollToTop />
        <div className="min-h-screen flex flex-col bg-[#F7FAF8] text-[#0F1A17]">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/domain/:slug" element={<DomainPage />} />
              <Route path="/education-hub" element={<EducationHubPage />} />
              <Route path="/chat" element={<ChatPage />} />
              <Route path="/chat/:providerId" element={<ChatPage />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          <Footer />

          {/* Global Interactive Modals */}
          <DynamicDomainModal />
          <MobileMoneyModal />
          <BecomeProviderModal />
        </div>
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;
