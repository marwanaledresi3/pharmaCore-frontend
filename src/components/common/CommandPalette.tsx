// components/common/CommandPalette.tsx
import React, { useEffect, useMemo, useState } from 'react';
import { Search, Command, ArrowLeft, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export interface CommandItem {
  id: string;
  label: string;
  group: string;
  tab: string;
  moduleCode?: string;
  keywords?: string;
}

interface CommandPaletteProps {
  onSelectTab?: (tab: string) => void;
}

const DEFAULT_COMMANDS: CommandItem[] = [
  { id: 'dash', label: 'لوحة التحكم والمؤشرات', group: 'عام', tab: 'dashboard' },
  { id: 'je', label: 'القيود اليومية', group: 'المحاسبة', tab: 'journal-entries', moduleCode: 'accounting' },
  { id: 'cc', label: 'مراكز التكلفة', group: 'المحاسبة', tab: 'cost-centers', moduleCode: 'cost_centers' },
  { id: 'fp', label: 'الفترات المالية', group: 'المحاسبة', tab: 'fiscal-periods', moduleCode: 'accounting' },
  { id: 'po', label: 'أوامر الشراء', group: 'التشغيل', tab: 'purchase-orders', moduleCode: 'purchases' },
  { id: 'so', label: 'أوامر البيع', group: 'التشغيل', tab: 'sales-orders', moduleCode: 'sales' },
  { id: 'prod', label: 'المنتجات والخدمات', group: 'التشغيل', tab: 'products', moduleCode: 'inventory' },
  { id: 'mfg-wc', label: 'مراكز العمل وخطوط الإنتاج', group: 'التصنيع', tab: 'mfg-work-centers', moduleCode: 'manufacturing' },
  { id: 'mfg-bom', label: 'قوائم المواد (BOM)', group: 'التصنيع', tab: 'mfg-boms', moduleCode: 'manufacturing' },
  { id: 'mfg-po', label: 'أوامر الإنتاج', group: 'التصنيع', tab: 'mfg-production-orders', moduleCode: 'manufacturing' },
  { id: 'mfg-qc', label: 'فحوصات الجودة (QC)', group: 'التصنيع', tab: 'mfg-quality', moduleCode: 'manufacturing' },
  { id: 'prj-list', label: 'المشاريع والمقاولات', group: 'المقاولات', tab: 'prj-projects', moduleCode: 'projects_contracting' },
  { id: 'prj-claims', label: 'مستخلصات العملاء', group: 'المقاولات', tab: 'prj-claims', moduleCode: 'projects_contracting' },
  { id: 'prj-sub', label: 'مقاولو الباطن والعقود', group: 'المقاولات', tab: 'prj-subcontractors', moduleCode: 'projects_contracting' },
  { id: 'prj-bills', label: 'مستخلصات مقاولي الباطن', group: 'المقاولات', tab: 'prj-subcontractor-bills', moduleCode: 'projects_contracting' },
  { id: 'srv-contracts', label: 'عقود الخدمات والفوترة الدورية', group: 'الخدمات', tab: 'srv-contracts', moduleCode: 'services' },
  { id: 'srv-wo', label: 'أوامر العمل وساعات الفنيين', group: 'الخدمات', tab: 'srv-work-orders', moduleCode: 'services' },
  { id: 'rpt', label: 'التقارير والميزانيات', group: 'التقارير', tab: 'reports' },
  { id: 'mod', label: 'الوحدات والأنشطة', group: 'الإعدادات', tab: 'modules' },
  { id: 'set', label: 'إعدادات المنشأة', group: 'الإعدادات', tab: 'settings' },
];

export const CommandPalette: React.FC<CommandPaletteProps> = ({ onSelectTab }) => {
  const { hasModule, enabledModules, user } = useAuth();

  const allowedModules: string[] = useMemo(() => {
    if (Array.isArray(enabledModules) && enabledModules.length > 0) {
      return enabledModules;
    }
    const userMods = (user as { enabled_modules?: unknown } | null)?.enabled_modules;
    return Array.isArray(userMods) ? (userMods as string[]) : [];
  }, [enabledModules, user]);

  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const visibleCommands = useMemo(() => {
    const allowed = DEFAULT_COMMANDS.filter((cmd) => {
      if (!cmd.moduleCode) return true;
      if (typeof hasModule === 'function') return hasModule(cmd.moduleCode);
      return allowedModules.length === 0 || allowedModules.includes(cmd.moduleCode);
    });
    const q = query.trim().toLowerCase();
    if (!q) return allowed;
    return allowed.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        c.group.toLowerCase().includes(q) ||
        (c.keywords || '').toLowerCase().includes(q)
    );
  }, [query, hasModule, allowedModules]);

  const handleSelectCommand = (tab: string) => {
    setIsOpen(false);
    setQuery('');
    onSelectTab?.(tab);
    window.dispatchEvent(new CustomEvent('onix:navigate-tab', { detail: { tab } }));
  };

  if (!isOpen) return null;

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/40 backdrop-blur-xs pt-20 px-4"
      onClick={() => setIsOpen(false)}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-3">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="انتقل بسرعة إلى أي شاشة أو وحدة... (Ctrl+K)"
            className="w-full text-xs text-slate-900 placeholder-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
          {visibleCommands.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">لا توجد نتائج مطابقة</div>
          ) : (
            visibleCommands.map((cmd) => (
              <button
                key={cmd.id}
                type="button"
                onClick={() => handleSelectCommand(cmd.tab)}
                className="w-full flex items-center justify-between px-4 py-2.5 text-right hover:bg-emerald-50/60 transition"
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                    {cmd.group}
                  </span>
                  <span className="text-xs font-bold text-slate-800">{cmd.label}</span>
                </div>
                <ArrowLeft className="w-3.5 h-3.5 text-slate-400" />
              </button>
            ))
          )}
        </div>

        <div className="bg-slate-50 px-4 py-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
          <span className="inline-flex items-center gap-1">
            <Command className="w-3 h-3" /> اختصار لوحة الأوامر السريع
          </span>
          <span>ESC للإغلاق</span>
        </div>
      </div>
    </div>
  );
};