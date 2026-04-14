import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { CRMProvider } from './context/CRMContext';
import { Toaster } from './components/ui/toaster';
import { SidebarProvider } from './hooks/use-mobile';
import { useCRM } from './context/hooks';
import { toast } from './components/ui/use-toast';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Leads from './pages/Leads';
import Customers from './pages/Customers';
import FollowUps from './pages/FollowUps';
import Renewals from './pages/Renewals';
import Reviews from './pages/Reviews';
import RemarksPage from './pages/Remarks';
// import Team from './pages/Team'; // Keep import commented/removed
import NotFound from './pages/NotFound';
import { UserManagementPage } from './pages/UserManagementPage'; // Import UserManagementPage
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { AddAdminPage } from './pages/AddAdminPage'; // Import AddAdminPage
import { AddEmployeePage } from './pages/AddEmployeePage'; // Import AddEmployeePage
import { AddDeveloperPage } from './pages/AddDeveloperPage'; // Import AddDeveloperPage
import EmailHistoryPage from './pages/EmailHistoryPage'; // Import the new page
import { SettingsPage } from './pages/SettingsPage';
import { ProfilePage } from './pages/ProfilePage'; // Import ProfilePage
import ScrollTest from './pages/ScrollTest'; // Import ScrollTest
import PositionsPage from './pages/PositionsPage'; // Import PositionsPage

function FocusRecovery() {
  const { isAuthenticated } = useCRM();
  const location = useLocation();

  // Focus recovery: reload on tab return when authenticated and not on login
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState !== 'visible') return;

      // Only when logged in and not on login page
      if (!isAuthenticated) return;
      if (location.pathname === '/login') return;

      // Prevent immediate re-reload loops: skip if we reloaded this path very recently
      try {
        const key = 'lastFocusReload';
        const raw = sessionStorage.getItem(key);
        const last = raw ? (JSON.parse(raw) as { path: string; ts: number }) : null;
        const now = Date.now();

        if (last && last.path === location.pathname && now - last.ts < 5000) {
          return; // Skip reload if it happened within the last 5s for this path
        }

        sessionStorage.setItem(key, JSON.stringify({ path: location.pathname, ts: now }));
      } catch {
        // If sessionStorage unavailable, proceed without persistence safeguards
      }

      toast({ description: 'Refreshing to restore connection...' });
      // Small delay to allow toast to render before reload
      setTimeout(() => {
        try {
          const fullPath = window.location.pathname + window.location.search + window.location.hash;
          sessionStorage.setItem('focusRestorePath', fullPath);
        } catch {}
        window.location.reload();
      }, 75);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [isAuthenticated, location.pathname]);

  return null;
}

function RouteRestorer() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    try {
      const key = 'focusRestorePath';
      const stored = sessionStorage.getItem(key);
      if (!stored) return;

      // If current location already matches, just clear and exit
      const current = location.pathname + location.search + location.hash;
      if (current === stored) {
        sessionStorage.removeItem(key);
        return;
      }

      // Replace current history entry with the stored path to avoid extra entries
      navigate(stored, { replace: true });
      sessionStorage.removeItem(key);
    } catch {
      // Ignore storage errors
    }
  }, [location.pathname, location.search, location.hash, navigate]);

  return null;
}

function App() {
  return (
    <CRMProvider>
      <SidebarProvider>
        <RouteRestorer />
        <FocusRecovery />
        <AppRoutes />
      </SidebarProvider>
    </CRMProvider>
  );
}

function AppRoutes() {
  const { isLoadingAuth } = useCRM();

  if (isLoadingAuth) {
    return (
      <div className="min-h-screen bg-white" />
    );
  }

  return (
    <>
    <Routes>
          <Route path="/" element={<Navigate to="/login" />} />
          <Route path="/login" element={<Login />} />
          
          <Route path="/dashboard" element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          } />
          
          <Route path="/leads" element={
            <ProtectedRoute>
              <Leads />
            </ProtectedRoute>
          } />
          
          <Route path="/customers" element={
            <ProtectedRoute>
              <Customers />
            </ProtectedRoute>
          } />
          
          <Route path="/email" element={
            <ProtectedRoute>
              <EmailHistoryPage />
            </ProtectedRoute>
          } />
          
          <Route path="/follow-ups" element={
            <ProtectedRoute>
              <FollowUps />
            </ProtectedRoute>
          } />
          
          <Route path="/renewals" element={
            <ProtectedRoute>
              <Renewals />
            </ProtectedRoute>
          } />

          <Route path="/reviews" element={
            <ProtectedRoute>
              <Reviews />
            </ProtectedRoute>
          } />

          <Route path="/remarks" element={
            <ProtectedRoute>
              <RemarksPage />
            </ProtectedRoute>
          } />

          <Route path="/settings" element={
            <ProtectedRoute>
              <SettingsPage />
            </ProtectedRoute>
          } />

          <Route path="/profile" element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          } />

          {/* Add User Management Route */}
          <Route path="/users" element={
            <ProtectedRoute>
              <UserManagementPage />
            </ProtectedRoute>
          } />
          
          {/* Add Routes for Creating Users */}
          <Route
            path="/users/add-developer"
            element={
              <ProtectedRoute allowedRoles={['developer']}>
                <AddDeveloperPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/users/add-admin"
            element={
              <ProtectedRoute allowedRoles={['developer', 'admin']}>
                <AddAdminPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/users/add-employee"
            element={
              <ProtectedRoute allowedRoles={['developer', 'admin']}>
                <AddEmployeePage />
              </ProtectedRoute>
            }
          />
          
          {/* Remove Team Route (Commented out) */}
          {/*
          <Route path="/team" element={
            <ProtectedRoute>
              <Team />
            </ProtectedRoute>
          } />
          */}

          <Route path="/scroll-test" element={<ScrollTest />} />

          <Route path="/positions" element={
            <ProtectedRoute>
              <PositionsPage />
            </ProtectedRoute>
          } />

          <Route path="/404" element={<NotFound />} />
          <Route path="*" element={<Navigate to="/404" />} />
    </Routes>
    <Toaster />
    </>
  );
}

export default App;
