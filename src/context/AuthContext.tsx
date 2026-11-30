// context/AuthContext.tsx
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User, Company, ProvisioningJobStatus } from '../types';
import { authApi, OnboardingSummary } from '../api/authApi';
import { companyApi } from '../api/companyApi';
import { modulesApi } from '../api/modulesApi';

interface AuthContextType {
  user: User | null;
  company: Company | null;
  token: string | null;
  enabledModules: string[];
  modulesLoaded: boolean;
  onboarding: OnboardingSummary | null;
  needsOnboarding: boolean;
  isLoading: boolean;
  isAuthenticated: boolean;
  isOwner: boolean;
  provisioningStatus: ProvisioningJobStatus | null;
  isProvisioning: boolean;

  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  refreshModules: () => Promise<void>;
  hasPermission: (permissionCode: string) => boolean;
  hasModule: (moduleCode: string) => boolean;

  // للاستخدام من ProvisioningPage
  refreshProvisioningToken: () => Promise<void>;
  setAuthFromProvisioning: (token: string, user: User) => void;
  updateProvisioningStatus: (status: ProvisioningJobStatus) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function parseModuleCodes(payload: unknown): string[] {
  if (!payload) return [];
  if (
    typeof payload === 'object' &&
    payload !== null &&
    Array.isArray((payload as { enabled_codes?: unknown[] }).enabled_codes)
  ) {
    return [
      ...new Set(
        (payload as { enabled_codes: unknown[] }).enabled_codes.filter(
          (c): c is string => typeof c === 'string' && c.trim().length > 0
        )
      ),
    ];
  }
  const rawList = Array.isArray(payload)
    ? payload
    : Array.isArray((payload as { items?: unknown[] })?.items)
      ? (payload as { items: unknown[] }).items
      : Array.isArray((payload as { modules?: unknown[] })?.modules)
        ? (payload as { modules: unknown[] }).modules
        : Array.isArray((payload as { data?: unknown[] })?.data)
          ? (payload as { data: unknown[] }).data
          : [];
  const codes: string[] = [];
  for (const item of rawList) {
    if (typeof item === 'string') { codes.push(item); continue; }
    if (item && typeof item === 'object') {
      const rec = item as Record<string, unknown>;
      const activeFlag =
        rec.is_enabled === true || rec.enabled === true ||
        rec.is_active === true || rec.status === 'active' || rec.status === 'enabled';
      const hasExplicitFlag =
        rec.is_enabled !== undefined || rec.enabled !== undefined ||
        rec.is_active !== undefined || rec.status !== undefined;
      const code =
        (typeof rec.module_code === 'string' && rec.module_code) ||
        (typeof rec.code === 'string' && rec.code) ||
        (typeof rec.module === 'string' && rec.module) ||
        (typeof rec.key === 'string' && rec.key) ||
        (typeof rec.slug === 'string' && rec.slug) || '';
      if (code && (!hasExplicitFlag || activeFlag)) codes.push(code);
    }
  }
  return [...new Set(codes)];
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('pharmacore_token'));
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('pharmacore_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [company, setCompany] = useState<Company | null>(null);
  const [enabledModules, setEnabledModules] = useState<string[]>([]);
  const [modulesLoaded, setModulesLoaded] = useState<boolean>(false);
  const [modulesFailed, setModulesFailed] = useState<boolean>(false);
  const [onboarding, setOnboarding] = useState<OnboardingSummary | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [provisioningStatus, setProvisioningStatus] = useState<ProvisioningJobStatus | null>(null);

  const fetchCurrentCompany = useCallback(async () => {
    try {
      const comp = await companyApi.getCurrent();
      setCompany(comp);
    } catch {
      // Non-fatal
    }
  }, []);

  const refreshModules = useCallback(async () => {
    const storedToken = localStorage.getItem('pharmacore_token');
    if (!storedToken) {
      setEnabledModules([]);
      setModulesFailed(false);
      setModulesLoaded(true);
      return;
    }
    try {
      const res = await modulesApi.getMyModules();
      setEnabledModules(parseModuleCodes(res));
      setModulesFailed(false);
    } catch {
      setModulesFailed(true);
    } finally {
      setModulesLoaded(true);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const storedToken = localStorage.getItem('pharmacore_token');
    if (!storedToken) {
      setUser(null);
      setCompany(null);
      setOnboarding(null);
      setEnabledModules([]);
      setModulesFailed(false);
      setModulesLoaded(true);
      setIsLoading(false);
      setProvisioningStatus(null);
      return;
    }

    setModulesLoaded(false);
    try {
      const userData = await authApi.getMe();

      // إذا كان provisioning، لا نحمّل modules/company
      const provStatus = userData.provisioning?.status || null;
      setProvisioningStatus(provStatus);

      setUser(userData);
      setOnboarding(userData.onboarding ?? null);
      localStorage.setItem('pharmacore_user', JSON.stringify(userData));

      if (provStatus === 'completed' || provStatus === null) {
        await Promise.all([fetchCurrentCompany(), refreshModules()]);
      } else {
        // أثناء provisioning — لا modules
        setEnabledModules([]);
        setModulesFailed(false);
        setModulesLoaded(true);
        setCompany(null);
      }
    } catch {
      setToken(null);
      setUser(null);
      setCompany(null);
      setOnboarding(null);
      setEnabledModules([]);
      setModulesFailed(false);
      setModulesLoaded(true);
      setProvisioningStatus(null);
      localStorage.removeItem('pharmacore_token');
      localStorage.removeItem('pharmacore_user');
    } finally {
      setIsLoading(false);
    }
  }, [fetchCurrentCompany, refreshModules]);

  useEffect(() => {
    refreshUser();

    const handleUnauthorized = () => {
      setToken(null);
      setUser(null);
      setCompany(null);
      setOnboarding(null);
      setEnabledModules([]);
      setModulesFailed(false);
      setModulesLoaded(true);
      setIsLoading(false);
      setProvisioningStatus(null);
    };

    const handleModulesUpdated = () => { refreshModules(); };

    window.addEventListener('pharmacore:unauthorized', handleUnauthorized);
    window.addEventListener('modules:updated', handleModulesUpdated);
    return () => {
      window.removeEventListener('pharmacore:unauthorized', handleUnauthorized);
      window.removeEventListener('modules:updated', handleModulesUpdated);
    };
  }, [refreshUser, refreshModules]);

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    setModulesLoaded(false);
    try {
      const res = await authApi.login(email, password);
      localStorage.setItem('pharmacore_token', res.token);
      setToken(res.token);

      const provStatus = res.provisioning?.status || null;
      setProvisioningStatus(provStatus);

      if (provStatus && provStatus !== 'completed') {
        // provisioning — استخدم user من الاستجابة مباشرة
        setUser(res.user);
        localStorage.setItem('pharmacore_user', JSON.stringify(res.user));
        setOnboarding(null);
        setEnabledModules([]);
        setModulesLoaded(true);
        setCompany(null);
        return;
      }

      // completed — المسار العادي
      const userData = await authApi.getMe();
      setUser(userData);
      setOnboarding(userData.onboarding ?? res.onboarding ?? null);
      localStorage.setItem('pharmacore_user', JSON.stringify(userData));
      await Promise.all([fetchCurrentCompany(), refreshModules()]);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('pharmacore_token');
    localStorage.removeItem('pharmacore_user');
    setToken(null);
    setUser(null);
    setCompany(null);
    setOnboarding(null);
    setEnabledModules([]);
    setModulesFailed(false);
    setModulesLoaded(true);
    setProvisioningStatus(null);
  };

  const setAuthFromProvisioning = (newToken: string, newUser: User) => {
    localStorage.setItem('pharmacore_token', newToken);
    localStorage.setItem('pharmacore_user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
    setProvisioningStatus('pending');
    setOnboarding(null);
    setEnabledModules([]);
    setModulesLoaded(true);
    setCompany(null);
  };

  const updateProvisioningStatus = (status: ProvisioningJobStatus) => {
    setProvisioningStatus(status);
  };

  const refreshProvisioningToken = async () => {
    const res = await authApi.refreshProvisioningToken();
    localStorage.setItem('pharmacore_token', res.token);
    setToken(res.token);
    setProvisioningStatus(res.provisioning.status);
    // أعد تحميل البيانات الكاملة
    await refreshUser();
  };

  const isOwner =
    user?.roles?.some((r: any) => {
      const roleName = typeof r === 'string' ? r : r?.name;
      return typeof roleName === 'string' && roleName.toLowerCase() === 'owner';
    }) || false;

  const hasPermission = (permissionCode: string): boolean => {
    if (!user) return false;
    if (isOwner) return true;
    return user.permissions?.includes(permissionCode) || false;
  };

  const hasModule = (moduleCode: string): boolean => {
    if (!moduleCode) return true;
    if (!modulesLoaded || modulesFailed) return true;
    return enabledModules.includes(moduleCode);
  };

  const isProvisioning =
    provisioningStatus !== null && provisioningStatus !== 'completed';

  const needsOnboarding = Boolean(
    token &&
      user &&
      user.user_type !== 'external' &&
      isOwner &&
      !isProvisioning &&
      onboarding?.needs_onboarding
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        company,
        token,
        enabledModules,
        modulesLoaded,
        onboarding,
        needsOnboarding,
        isLoading,
        isAuthenticated: !!token && !!user,
        isOwner,
        provisioningStatus,
        isProvisioning,
        login,
        logout,
        refreshUser,
        refreshModules,
        hasPermission,
        hasModule,
        refreshProvisioningToken,
        setAuthFromProvisioning,
        updateProvisioningStatus,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};