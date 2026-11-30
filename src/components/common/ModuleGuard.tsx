// components/common/ModuleGuard.tsx
import React from 'react';
import { Lock, Settings } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface ModuleGuardProps {
  moduleCode: string;
  moduleTitle?: string;
  children: React.ReactNode;
}

export const ModuleGuard: React.FC<ModuleGuardProps> = ({
  moduleCode,
  moduleTitle,
  children,
}) => {
  const auth = useAuth() as any;
  const enabledModules: string[] =
    auth?.enabledModules || auth?.user?.enabled_modules || [];

  const isEnabled =
    typeof auth?.hasModule === 'function'
      ? auth.hasModule(moduleCode)
      : enabledModules.length === 0 || enabledModules.includes(moduleCode);

  if (isEnabled) {
    return <>{children}</>;
  }

  return (
    <div dir="rtl" className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs space-y-4">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
          <Lock className="w-7 h-7" />
        </div>
        <h2 className="text-lg font-black text-slate-900">
          الوحدة غير مفعّلة ({moduleTitle || moduleCode})
        </h2>
        <p className="text-xs text-slate-500 leading-relaxed">
          هذه الوحدة غير مفعّلة حالياً في إعدادات شركتك. يمكنك تفعيلها في أي وقت من صفحة إدارة الأنشطة والوحدات دون التأثير على بياناتك الحالية.
        </p>
        <div className="pt-2">
          <button
            type="button"
            onClick={() =>
              window.dispatchEvent(
                new CustomEvent('onix:navigate-tab', { detail: { tab: 'modules' } })
              )
            }
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-xs transition"
          >
            <Settings className="w-4 h-4" />
            الانتقال إلى إدارة الوحدات
          </button>
        </div>
      </div>
    </div>
  );
};