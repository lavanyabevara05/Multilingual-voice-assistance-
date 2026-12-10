import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { LanguageProvider } from './context/LanguageContext';
import { DemoStateProvider } from './context/DemoStateContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import Assistant from './pages/Assistant';
import Information from './pages/Information';
import Helpdesk from './pages/Helpdesk';
import About from './pages/About';
import Emergency from './pages/Emergency';
import AdminLogin from './pages/AdminLogin';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <LanguageProvider>
      <DemoStateProvider>
        <BrowserRouter>
          <ScrollToTop />
          <div className="flex min-h-screen flex-col festival-pattern text-indigo-950">
            <Navbar />
            <main className="flex-1">
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/assistant" element={<Assistant />} />
                <Route path="/information" element={<Information />} />
                <Route path="/helpdesk" element={<Helpdesk />} />
                <Route path="/about" element={<About />} />
                <Route path="/emergency" element={<Emergency />} />
                <Route path="/dashboard" element={<Helpdesk />} />
                <Route path="/admin/login" element={<AdminLogin />} />
                <Route path="/admin-login" element={<Navigate to="/admin/login" replace />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
            <Footer />
          </div>
        </BrowserRouter>
      </DemoStateProvider>
    </LanguageProvider>
  );
}
