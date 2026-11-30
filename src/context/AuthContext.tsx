// context/AuthContext.tsx
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User, Company } from '../types';
import { authApi } from '../api/authApi';
import { companyApi } from '../api/companyApi';
import { modulesApi } from '../api/modulesApi';

interface AuthContextType {
  user: User | null;
  company: Company | null;
  token: string | null;
  enabledModules: string[];
  modulesLoaded: boolean;
  isLoading: boolean;
  isAuthenticated: boolean;
  isOwner: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  refreshModules: () => Promise<void>;
  hasPermission: (permissionCode: string) => boolean;
  hasModule: (moduleCode: string) => boolean;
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
    if (typeof item === 'string') {
      codes.push(item);
      continue;
    }
    if (item && typeof item === 'object') {
      const rec = item as Record<string, unknown>;
      const activeFlag =
        rec.is_enabled === true ||
        rec.enabled === true ||
        rec.is_active === true ||
        rec.status === 'active' ||
        rec.status === 'enabled';
      const hasExplicitFlag =
        rec.is_enabled !== undefined ||
        rec.enabled !== undefined ||
        rec.is_active !== undefined ||
        rec.status !== undefined;

      const code =
        (typeof rec.module_code === 'string' && rec.module_code) ||
        (typeof rec.code === 'string' && rec.code) ||
        (typeof rec.module === 'string' && rec.module) ||
        (typeof rec.key === 'string' && rec.key) ||
        (typeof rec.slug === 'string' && rec.slug) ||
        '';

      if (code && (!hasExplicitFlag || activeFlag)) {
        codes.push(code);
      }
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
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const fetchCurrentCompany = useCallback(async () => {
    try {
      const comp = await companyApi.getCurrent();
      setCompany(comp);
    } catch {
      // Non-fatal or company context not ready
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
      setEnabledModules([]);
      setModulesFailed(false);
      setModulesLoaded(true);
      setIsLoading(false);
      return;
    }

    setModulesLoaded(false);
    try {
      const userData = await authApi.getMe();
      setUser(userData);
      localStorage.setItem('pharmacore_user', JSON.stringify(userData));
      await Promise.all([fetchCurrentCompany(), refreshModules()]);
    } catch {
      setToken(null);
      setUser(null);
      setCompany(null);
      setEnabledModules([]);
      setModulesFailed(false);
      setModulesLoaded(true);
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
      setEnabledModules([]);
      setModulesFailed(false);
      setModulesLoaded(true);
      setIsLoading(false);
    };

    const handleModulesUpdated = () => {
      refreshModules();
    };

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
      const userData = await authApi.getMe();
      setUser(userData);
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
    setEnabledModules([]);
    setModulesFailed(false);
    setModulesLoaded(true);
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

  return (
    <AuthContext.Provider
      value={{
        user,
        company,
        token,
        enabledModules,
        modulesLoaded,
        isLoading,
        isAuthenticated: !!token && !!user,
        isOwner,
        login,
        logout,
        refreshUser,
        refreshModules,
        hasPermission,
        hasModule,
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