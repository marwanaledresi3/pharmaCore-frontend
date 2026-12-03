// App.tsx
import React from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useNavigate,
} from 'react-router-dom';

import { AuthProvider, useAuth } from './context/AuthContext';
import { LoginPage } from './pages/LoginPage';
import { ProvisioningPage } from './pages/ProvisioningPage';
import { DeliveryConfirmPage } from './pages/DeliveryConfirmPage';
import { OnboardingWizardPage } from './pages/OnboardingWizardPage';
import { AppLayout } from './components/layout/AppLayout';
import { LoadingSpinner } from './components/common/LoadingSpinner';
import { WebSocketProvider } from './context/WebSocketContext';
import LandingPage from './pages/LandingPage';
import { UserGuidePage } from './pages/UserGuidePage';

function FullScreenLoader() {
  return (
    <div
      className="flex h-screen w-full items-center justify-center bg-slate-900"
      dir="rtl"
    >
      <div className="text-center space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500 text-white font-black text-2xl shadow-lg">
          PH
        </div>
        <div>
          <h1 className="text-xl font-black text-white">PharmaCore ERP</h1>
          <p className="text-xs text-slate-400 mt-1">
            نظام إدارة سلاسل الإمداد وسوق B2B الدوائي
          </p>
        </div>
        <div className="pt-2">
          <LoadingSpinner message="جاري التحقق من جلسة العمل..." />
        </div>
      </div>
    </div>
  );
}

function PublicOnlyRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading, needsOnboarding, isProvisioning, user } =
    useAuth();

  if (isLoading) return <FullScreenLoader />;

  if (isAuthenticated) {
    if (isProvisioning && user?.company_id) {
      return <Navigate to={`/provisioning/${user.company_id}`} replace />;
    }
    return (
      <Navigate to={needsOnboarding ? '/onboarding' : '/dashboard'} replace />
    );
  }

  return <>{children}</>;
}

function OnboardingRoute() {
  const { isAuthenticated, isLoading, isOwner, refreshUser, isProvisioning, user } =
    useAuth();
  const navigate = useNavigate();

  if (isLoading) return <FullScreenLoader />;

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (isProvisioning && user?.company_id) {
    return <Navigate to={`/provisioning/${user.company_id}`} replace />;
  }

  if (!isOwner) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleFinish = async () => {
    window.dispatchEvent(new Event('modules:updated'));
    await refreshUser();
    navigate('/dashboard', { replace: true });
  };

  return (
    <OnboardingWizardPage
      onCompleted={handleFinish}
      onSkipped={handleFinish}
    />
  );
}

function ProtectedApp() {
  const {
    user,
    isAuthenticated,
    isLoading,
    needsOnboarding,
    isProvisioning,
  } = useAuth();

  if (isLoading) return <FullScreenLoader />;

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (isProvisioning && user?.company_id) {
    return <Navigate to={`/provisioning/${user.company_id}`} replace />;
  }

  if (needsOnboarding) {
    return <Navigate to="/onboarding" replace />;
  }

  return <AppLayout />;
}

export default function App() {
  return (
    <AuthProvider>
      <WebSocketProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/guide" element={<UserGuidePage />} />
            <Route path="/deliveries/confirm" element={<DeliveryConfirmPage />} />

            <Route
              path="/login"
              element={
                <PublicOnlyRoute>
                  <LoginPage />
                </PublicOnlyRoute>
              }
            />

            {/* شاشة التجهيز - محمية بالـ token */}
            <Route
              path="/provisioning/:companyId"
              element={<ProvisioningPage />}
            />

            <Route path="/onboarding" element={<OnboardingRoute />} />

            <Route path="/*" element={<ProtectedApp />} />
          </Routes>
        </BrowserRouter>
      </WebSocketProvider>
    </AuthProvider>
  );
}