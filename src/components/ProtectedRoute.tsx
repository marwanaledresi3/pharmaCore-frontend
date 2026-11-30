import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function ProtectedRoute({ permission }: { permission?: string } = {}) {
  const { user, isLoading, hasPermission } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500">
        جارٍ التحميل...
      </div>
    );
  }

  // غير مسجّل → إلى /login مع حفظ "من أين جاء"
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  // مسجّل لكن لا يملك الصلاحية
  if (permission && !hasPermission(permission)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}