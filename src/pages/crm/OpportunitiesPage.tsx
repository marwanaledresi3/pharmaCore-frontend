// pages/crm/OpportunitiesPage.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  Target, RefreshCw, Plus, DollarSign, Calendar, User,
  TrendingUp, MoreVertical,
} from 'lucide-react';
import { crmApi } from '../../api/crmApi';
import { SalesOpportunity, OpportunityStage } from '../../types/crm';
import { Modal } from '../../components/common/Modal';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { EmptyState } from '../../components/common/EmptyState';
import { useAuth } from '../../context/AuthContext';

export const OpportunitiesPage: React.FC = () => {
  const { company } = useAuth();
  const baseCurrency = company?.currency_code || 'YER';

  const [stages, setStages] = useState<OpportunityStage[]>([]);
  const [opportunities, setOpportunities] = useState<SalesOpportunity[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [form, setForm] = useState({
    opportunity_name: '',
    customer_id: '',
    expected_revenue: '',
    expected_close_date: '',
    stage_id: '',
    description: '',
  });

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [stagesRes, oppsRes] = await Promise.all([
        crmApi.stages.list(),
        crmApi.opportunities.list({ status: 'open', limit: 100 }),
      ]);
      setStages(stagesRes.filter(s => !s.is_lost_stage));
      setOpportunities(oppsRes.items || []);
    } catch (err: any) {
      setError(err?.message || 'فشل تحميل البيانات');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    setFormError(null);
    try {
      await crmApi.opportunities.create({
        opportunity_name: form.opportunity_name.trim(),
        customer_id: form.customer_id || null,
        expected_revenue: form.expected_revenue ? Number(form.expected_revenue) : 0,
        expected_close_date: form.expected_close_date || null,
        stage_id: form.stage_id || undefined,
        description: form.description.trim() || null,
      });
      setIsCreateOpen(false);
      setForm({
        opportunity_name: '', customer_id: '',
        expected_revenue: '', expected_close_date: '',
        stage_id: '', description: '',
      });
      await loadData();
    } catch (err: any) {
      setFormError(err?.message || 'فشل إنشاء الفرصة');
    } finally {
      setFormLoading(false);
    }
  };

  const handleMoveStage = async (opp: SalesOpportunity, newStageId: string) => {
    try {
      await crmApi.opportunities.update(opp.id, { stage_id: newStageId });
      await loadData();
    } catch (err: any) {
      window.alert(err?.message || 'فشل نقل الفرصة');
    }
  };

  const getOppsByStage = (stageId: string) =>
    opportunities.filter(o => o.stage_id === stageId);

  const totalPipelineValue = opportunities.reduce(
    (sum, o) => sum + Number(o.weighted_revenue || 0), 0
  );

  if (isLoading) {
    return <LoadingSpinner message="جاري تحميل خط الأنابيب..." fullHeight />;
  }

  return (
    <div dir="rtl" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            خط الأنابيب البيعي
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {opportunities.length} فرصة — القيمة المتوقعة الموزونة:{' '}
            <span className="font-bold text-emerald-600">
              {totalPipelineValue.toLocaleString()} {baseCurrency}
            </span>
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={loadData}
            className="p-2 text-slate-500 hover:bg-slate-100 rounded-xl"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl shadow-xs"
          >
            <Plus className="w-4 h-4" /> فرصة جديدة
          </button>
        </div>
      </div>

      {error && <ErrorAlert error={error} onRetry={loadData} />}

      {/* Kanban Board */}
      {stages.length === 0 ? (
        <EmptyState
          title="لا توجد مراحل"
          description="يرجى إعداد مراحل خط الأنابيب من الإعدادات"
          icon={<Target className="w-8 h-8" />}
        />
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {stages.map((stage) => {
            const stageOpps = getOppsByStage(stage.id);
            const stageValue = stageOpps.reduce(
              (sum, o) => sum + Number(o.expected_revenue || 0), 0
            );
            return (
              <div
                key={stage.id}
                className="flex-shrink-0 w-80 bg-slate-50 rounded-2xl border border-slate-200"
              >
                {/* Stage Header */}
                <div
                  className="p-3 border-b border-slate-200 rounded-t-2xl"
                  style={{ backgroundColor: stage.color ? `${stage.color}15` : undefined }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: stage.color || '#94a3b8' }}
                      />
                      <h3 className="font-bold text-sm text-slate-900">{stage.stage_name}</h3>
                      <span className="px-1.5 py-0.5 text-[10px] font-bold bg-white rounded-full border border-slate-200">
                        {stageOpps.length}
                      </span>
                    </div>
                    <span className="text-[10px] font-bold text-slate-500">
                      {stage.probability_percentage}%
                    </span>
                  </div>
                  <div className="mt-1 text-[10px] font-bold text-slate-600">
                    {stageValue.toLocaleString()} {baseCurrency}
                  </div>
                </div>

                {/* Stage Cards */}
                <div className="p-2 space-y-2 min-h-[200px]">
                  {stageOpps.length === 0 ? (
                    <div className="text-center py-8 text-[10px] text-slate-400">
                      لا توجد فرص
                    </div>
                  ) : (
                    stageOpps.map((opp) => (
                      <div
                        key={opp.id}
                        className="bg-white rounded-xl border border-slate-200 p-3 hover:shadow-md transition cursor-pointer"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-bold text-xs text-slate-900 flex-1">
                            {opp.opportunity_name}
                          </h4>
                          <button className="text-slate-400 hover:text-slate-600">
                            <MoreVertical className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {opp.customer_name && (
                          <div className="mt-1.5 flex items-center gap-1 text-[10px] text-slate-600">
                            <User className="w-3 h-3" />
                            <span className="truncate">{opp.customer_name}</span>
                          </div>
                        )}

                        <div className="mt-2 flex items-center justify-between">
                          <div className="flex items-center gap-1 text-xs font-bold text-emerald-600">
                            <DollarSign className="w-3 h-3" />
                            <span>{Number(opp.expected_revenue).toLocaleString()}</span>
                          </div>
                          {opp.expected_close_date && (
                            <div className="flex items-center gap-1 text-[10px] text-slate-500">
                              <Calendar className="w-3 h-3" />
                              <span>{String(opp.expected_close_date).slice(0, 10)}</span>
                            </div>
                          )}
                        </div>

                        {opp.assigned_to_name && (
                          <div className="mt-2 pt-2 border-t border-slate-100 text-[10px] text-slate-500">
                            {opp.assigned_to_name}
                          </div>
                        )}

                        {/* Move stage buttons */}
                        <div className="mt-2 flex gap-1">
                          {stages
                            .filter(s => s.id !== stage.id && !s.is_won_stage && !s.is_lost_stage)
                            .slice(0, 3)
                            .map(s => (
                              <button
                                key={s.id}
                                onClick={() => handleMoveStage(opp, s.id)}
                                className="flex-1 px-1.5 py-1 text-[9px] font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded"
                                title={`نقل إلى ${s.stage_name}`}
                              >
                                {s.stage_name.slice(0, 10)}
                              </button>
                            ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Modal */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="فرصة بيعية جديدة"
        maxWidth="2xl"
      >
        {formError && <ErrorAlert error={formError} className="mb-4" />}
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">اسم الفرصة *</label>
            <input
              type="text"
              required
              value={form.opportunity_name}
              onChange={(e) => setForm({ ...form, opportunity_name: e.target.value })}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">القيمة المتوقعة</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.expected_revenue}
                onChange={(e) => setForm({ ...form, expected_revenue: e.target.value })}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">تاريخ الإغلاق المتوقع</label>
              <input
                type="date"
                value={form.expected_close_date}
                onChange={(e) => setForm({ ...form, expected_close_date: e.target.value })}
                className="w-full rounded-xl border border-slate-300 p-2.5 text-xs font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">الوصف</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={3}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
            <button type="button" onClick={() => setIsCreateOpen(false)} className="px-4 py-2 text-xs bg-slate-100 rounded-xl">
              إلغاء
            </button>
            <button type="submit" disabled={formLoading} className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 rounded-xl">
              {formLoading ? 'جاري الحفظ...' : 'حفظ'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};