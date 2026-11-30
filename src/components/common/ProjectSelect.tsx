// components/common/ProjectSelect.tsx
import React, { useEffect, useState } from 'react';
import { projectsApi } from '../../api/projectsApi';
import type { Project } from '../../types/projects';
import { useAuth } from '../../context/AuthContext';

interface ProjectSelectProps {
  label?: string;
  value: string | null | undefined;
  onChange: (id: string | null, project?: Project) => void;
  customerId?: string | null;
  status?: string;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
}

export const ProjectSelect: React.FC<ProjectSelectProps> = ({
  label = 'المشروع',
  value,
  onChange,
  customerId,
  status = 'active',
  required = false,
  disabled = false,
  placeholder = '— غير مرتبط بمشروع —',
  className = '',
}) => {
  const auth = useAuth() as any;
  const enabledModules: string[] | undefined = auth?.enabledModules;
  const companyId: string | undefined = auth?.user?.company_id || auth?.company?.id;
  const isEnabled = !enabledModules || enabledModules.includes('projects_contracting');

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isEnabled) return;
    let mounted = true;
    setLoading(true);

    projectsApi
      .listProjects({
        status,
        ...(customerId ? { customer_id: customerId } : {}),
        limit: 100,
      } as any)
      .then((res) => {
        if (mounted) setProjects(res.items || []);
      })
      .catch(() => {
        if (mounted) setProjects([]);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [isEnabled, customerId, status, companyId]);

  if (!isEnabled) return null;

  return (
    <div className={className}>
      {label && (
        <label className="block text-xs font-bold text-slate-700 mb-1">
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
      )}
      <select
        value={value || ''}
        required={required}
        disabled={disabled || loading}
        onChange={(e) => {
          const val = e.target.value || null;
          const found = projects.find((p) => p.id === val);
          onChange(val, found);
        }}
        className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs text-slate-800 focus:border-emerald-500 focus:outline-none disabled:bg-slate-50"
      >
        <option value="">{loading ? 'جاري تحميل المشاريع...' : placeholder}</option>
        {projects.map((p) => (
          <option key={p.id} value={p.id}>
            {p.project_number} — {p.name}
          </option>
        ))}
      </select>
    </div>
  );
};