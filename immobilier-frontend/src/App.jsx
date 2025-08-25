import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import './App.css';
import './i18n';
import { Toaster, toast } from 'sonner';
import getSocket from './lib/socket';

// Services
import authService from './services/authService';

// Components
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './components/Home';
import Login from './components/Login';
import Register from './components/Register';
import ForgotPassword from './components/ForgotPassword';
import ResetPassword from './components/ResetPassword';
import Dashboard from './components/Dashboard';
import MesAnnonces from './components/MesAnnonces';
import AjouterMeuble from './components/AjouterMeuble';
import AjouterLocation from './components/AjouterLocation';
import RechercherMeubles from './components/RechercherMeubles';
import RechercherLocations from './components/RechercherLocations';
import Chat from './components/chat';
import Notifications from './components/Notifications';
import MeubleDetail from './components/MeubleDetail';
import LocationDetail from './components/LocationDetail';
import Profile from './components/Profile';
import SimpleCaptchaGate from './components/SimpleCaptchaGate';
import ActivityLogs from './components/ActivityLogs';
import AdminActivityLogs from './components/admin/AdminActivityLogs';

// Composant pour protéger les routes
const ProtectedRoute = ({ children, requireAuth = true, requireAdmin = false }) => {
  const isAuthenticated = authService.isAuthenticated();
  const isAdmin = authService.isAdmin();

  if (requireAuth && !isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (requireAdmin && !isAdmin) {
    return <Navigate to="/" replace />;
  }

  return children;
};

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [verified, setVerified] = useState(false);
  const [unread, setUnread] = useState(() => {
    const saved = localStorage.getItem('unreadNotifications');
    return saved ? parseInt(saved) : 0;
  });

  // Initialize theme (dark/light) once on app mount
  useEffect(() => {
    const saved = localStorage.getItem('theme');
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const theme = saved || (prefersDark ? 'dark' : 'light');
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, []);

  // Persist verification status for 30 minutes in sessionStorage
  useEffect(() => {
    const ts = sessionStorage.getItem('captchaVerifiedAt');
    if (ts) {
      const age = Date.now() - parseInt(ts, 10);
      if (age < 30 * 60 * 1000) {
        setVerified(true);
      }
    }
  }, []);

  const handleVerificationPassed = () => {
    sessionStorage.setItem('captchaVerifiedAt', String(Date.now()));
    setVerified(true);
  };

  useEffect(() => {
    const currentUser = authService.getCurrentUser();
    setUser(currentUser);
    setLoading(false);
    // Abonnement temps réel aux nouvelles annonces
    const socket = getSocket();
    const handler = (payload) => {
      const type = payload.kind === 'location' ? 'Location' : 'Meuble';
      toast.success(`Nouvelle annonce ${type}: ${payload.titre || ''}`);
      // Incrémente le badge non lus
      setUnread((prev) => {
        const next = (prev || 0) + 1;
        localStorage.setItem('unreadNotifications', String(next));
        return next;
      });
    };
    socket.on('announcement:new', handler);
    return () => {
      socket.off('announcement:new', handler);
    };
  }, []);

  const handleLogin = (userData) => {
    setUser(userData);
  };

  const handleLogout = () => {
    authService.logout();
    setUser(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // Gate the entire app behind simple verification; persists for 30 minutes this session
  if (!verified) {
    return <SimpleCaptchaGate onPassed={handleVerificationPassed} />;
  }

  return (
    <Router>
      <div className="flex flex-col min-h-screen bg-gray-50 dark:bg-gray-900 dark:text-gray-100">
        <Navbar 
          user={user} 
          onLogout={handleLogout} 
          unreadCount={unread} 
          onNotificationsOpen={() => { setUnread(0); localStorage.setItem('unreadNotifications', '0'); }}
        />
        
        <main className="flex-grow container mx-auto px-4 py-8">
          <Routes>
            {/* Routes publiques */}
            <Route path="/" element={<Home />} />
            <Route path="/rechercher-meubles" element={<RechercherMeubles />} />
            <Route path="/rechercher-locations" element={<RechercherLocations />} />
            
            {/* Routes d'authentification */}
            <Route 
              path="/login" 
              element={
                authService.isAuthenticated() ? 
                <Navigate to="/" replace /> : 
                <Login onLogin={handleLogin} />
              } 
            />
            <Route 
              path="/register" 
              element={
                authService.isAuthenticated() ? 
                <Navigate to="/" replace /> : 
                <Register onRegister={handleLogin} />
              } 
            />
            
            {/* Routes protégées */}
            <Route 
              path="/profile" 
              element={
                <ProtectedRoute>
                  <Profile />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/mes-annonces" 
              element={
                <ProtectedRoute>
                  <MesAnnonces />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/meuble/:id" 
              element={
                <ProtectedRoute>
                  <MeubleDetail />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/location/:id" 
              element={
                <ProtectedRoute>
                  <LocationDetail />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/activity-logs" 
              element={
                <ProtectedRoute>
                  <ActivityLogs />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/admin/activity-logs" 
              element={
                <ProtectedRoute requireAdmin={true}>
                  <AdminActivityLogs />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/ajouter-meuble" 
              element={
                <ProtectedRoute>
                  <AjouterMeuble />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/ajouter-location" 
              element={
                <ProtectedRoute>
                  <AjouterLocation />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/chat" 
              element={
                <ProtectedRoute>
                  <Chat />
                </ProtectedRoute>
              } 
            />
            {/* Détails */}
            <Route 
              path="/meubles/:id" 
              element={<MeubleDetail />} 
            />
            <Route 
              path="/locations/:id" 
              element={<LocationDetail />} 
            />
            <Route 
              path="/login" 
              element={user ? <Navigate to="/dashboard" /> : <Login />} 
            />
            <Route 
              path="/register" 
              element={user ? <Navigate to="/dashboard" /> : <Register />} 
            />
            <Route 
              path="/forgot-password" 
              element={user ? <Navigate to="/dashboard" /> : <ForgotPassword />} 
            />
            <Route 
              path="/reset-password/:token" 
              element={user ? <Navigate to="/dashboard" /> : <ResetPassword />} 
            />
            <Route 
              path="/notifications" 
              element={
                <ProtectedRoute requireAuth={false}>
                  <Notifications onOpen={() => { setUnread(0); localStorage.setItem('unreadNotifications', '0'); }} />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/dashboard" 
              element={
                <ProtectedRoute requireAdmin={true}>
                  <Dashboard />
                </ProtectedRoute>
              } 
            />
            
            {/* Route 404 */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>

        <Footer /> {/* Ajout du Footer ici */}
        <Toaster richColors position="top-right" />
      </div>
    </Router>
  );
}

export default App;