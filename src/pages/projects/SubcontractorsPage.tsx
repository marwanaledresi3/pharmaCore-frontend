// pages/projects/SubcontractorsPage.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  Users,
  Plus,
  RefreshCw,
  CheckCircle2,
  Send,
  FileText,
} from 'lucide-react';
import { projectsApi } from '../../api/projectsApi';
import { Pagination as PaginationType } from '../../types';
import {
  Project,
  Subcontractor,
  SubcontractorBill,
  SubcontractorContract,
} from '../../types/projects';
import { useAuth } from '../../context/AuthContext';
import { Modal } from '../../components/common/Modal';
import { StatusBadge } from '../../components/common/Badge';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { Pagination } from '../../components/common/Pagination';

export const SubcontractorsPage: React.FC = () => {
  const { hasPermission, isOwner, company } = useAuth();
  const canManageSub = isOwner || hasPermission('projects.subcontractors');
  const canPostBill = isOwner || hasPermission('projects.sub_bills.post');
  const currency = company?.currency_code || 'YER';

  const [tab, setTab] = useState<'subcontractors' | 'contracts' | 'bills'>('subcontractors');
  const [subcontractors, setSubcontractors] = useState<Subcontractor[]>([]);
  const [contracts, setContracts] = useState<SubcontractorContract[]>([]);
  const [bills, setBills] = useState<SubcontractorBill[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [pagination, setPagination] = useState<PaginationType>({ page: 1, limit: 20, total: 0, pages: 1 });

  const [isLoading, setIsLoading] = useState(true);
  const [actionBusy, setActionBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Subcontractor Modal
  const [isSubModalOpen, setIsSubModalOpen] = useState(false);
  const [subName, setSubName] = useState('');
  const [subCode, setSubCode] = useState('');
  const [subSpec, setSubSpec] = useState('');
  const [subPhone, setSubPhone] = useState('');

  // Contract Modal
  const [isContractModalOpen, setIsContractModalOpen] = useState(false);
  const [conProjId, setConProjId] = useState('');
  const [conSubId, setConSubId] = useState('');
  const [conTitle, setConTitle] = useState('');
  const [conValue, setConValue] = useState('0');
  const [conRetPct, setConRetPct] = useState('10');
  const [conAdvPct, setConAdvPct] = useState('0');

  // Bill Modal
  const [isBillModalOpen, setIsBillModalOpen] = useState(false);
  const [billProjId, setBillProjId] = useState('');
  const [billSubId, setBillSubId] = useState('');
  const [billConId, setBillConId] = useState('');
  const [billDesc, setBillDesc] = useState('أعمال مقاول باطن منفذة');
  const [billQty, setBillQty] = useState('1');
  const [billPrice, setBillPrice] = useState('0');
  const [billTaxRate, setBillTaxRate] = useState('0');

  const loadRefs = useCallback(async () => {
    try {
      const pRes = await projectsApi.listProjects({ limit: 100 });
      setProjects(pRes.items || []);
    } catch {
      /* ignore */
    }
  }, []);

  const loadData = useCallback(
    async (page = 1) => {
      setIsLoading(true);
      setError(null);
      try {
        const [subs, cons, bRes] = await Promise.all([
          projectsApi.listSubcontractors(),
          projectsApi.listContracts(),
          projectsApi.listBills({ page, limit: 20 }),
        ]);
        setSubcontractors(subs);
        setContracts(cons);
        setBills(bRes.items);
        setPagination(bRes.pagination);
      } catch (err: any) {
        setError(err?.message || 'فشل تحميل بيانات مقاولي الباطن');
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    loadRefs();
    loadData(1);
  }, [loadRefs, loadData]);

  const runAction = async (fn: () => Promise<unknown>, confirmMsg?: string) => {
    if (confirmMsg && !window.confirm(confirmMsg)) return;
    setActionBusy(true);
    try {
      await fn();
      await loadData(pagination.page);
    } catch (err: any) {
      window.alert(err?.message || 'تعذر تنفيذ العملية');
    } finally {
      setActionBusy(false);
    }
  };

  const handleSaveSub = async (e: React.FormEvent) => {
    e.preventDefault();
    await runAction(async () => {
      await projectsApi.createSubcontractor({
        name: subName.trim(),
        code: subCode.trim() || undefined,
        specialty: subSpec.trim() || undefined,
        phone: subPhone.trim() || undefined,
      });
      setIsSubModalOpen(false);
    });
  };

  const handleSaveContract = async (e: React.FormEvent) => {
    e.preventDefault();
    await runAction(async () => {
      await projectsApi.createContract({
        project_id: conProjId,
        subcontractor_id: conSubId,
        title: conTitle.trim(),
        contract_value: Number(conValue || 0),
        retention_percent: Number(conRetPct || 10),
        advance_percent: Number(conAdvPct || 0),
      });
      setIsContractModalOpen(false);
    });
  };

  const handleSaveBill = async (e: React.FormEvent) => {
    e.preventDefault();
    await runAction(async () => {
      await projectsApi.createBill({
        project_id: billProjId,
        subcontractor_id: billSubId,
        contract_id: billConId || null,
        tax_rate: Number(billTaxRate || 0),
        items: [
          {
            description: billDesc.trim(),
            unit_price: Number(billPrice),
            current_quantity: Number(billQty),
          } as any,
        ],
      });
      setIsBillModalOpen(false);
    });
  };

  return (
    <div dir="rtl" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Users className="w-6 h-6 text-indigo-600" />
            مقاولو الباطن والعقود والمستخلصات
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            إدارة مقاولي الباطن وربطهم تلقائياً بالموردين، وعقودهم، ومستخلصاتهم مع استقطاعات الضمان
          </p>
        </div>

        {canManageSub && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setSubName('');
                setSubCode('');
                setSubSpec('');
                setSubPhone('');
                setIsSubModalOpen(true);
              }}
              className="inline-flex items-center gap-1 px-3 py-2 text-xs font-bold bg-white border border-slate-200 rounded-xl hover:bg-slate-50"
            >
              <Plus className="w-4 h-4" /> مقاول جديد
            </button>
            <button
              type="button"
              onClick={() => {
                setConProjId(projects[0]?.id || '');
                setConSubId(subcontractors[0]?.id || '');
                setConTitle('');
                setConValue('0');
                setIsContractModalOpen(true);
              }}
              className="inline-flex items-center gap-1 px-3 py-2 text-xs font-bold text-white bg-indigo-600 rounded-xl"
            >
              <Plus className="w-4 h-4" /> عقد باطن
            </button>
            <button
              type="button"
              onClick={() => {
                setBillProjId(projects[0]?.id || '');
                setBillSubId(subcontractors[0]?.id || '');
                setBillConId('');
                setBillPrice('0');
                setBillQty('1');
                setIsBillModalOpen(true);
              }}
              className="inline-flex items-center gap-1 px-4 py-2 text-xs font-bold text-white bg-emerald-600 rounded-xl"
            >
              <Plus className="w-4 h-4" /> مستخلص مقاول باطن
            </button>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex items-center justify-between bg-white p-3 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex gap-1.5">
          {[
            { id: 'subcontractors', label: `دليل مقاولي الباطن (${subcontractors.length})` },
            { id: 'contracts', label: `عقود الباطن (${contracts.length})` },
            { id: 'bills', label: `مستخلصات مقاولي الباطن (${bills.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as any)}
              className={`px-4 py-2 text-xs font-bold rounded-xl ${
                tab === t.id ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <button type="button" onClick={() => loadData(pagination.page)} className="p-2 text-slate-500 hover:bg-slate-100 rounded-xl">
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {error && <ErrorAlert error={error} onRetry={() => loadData(pagination.page)} />}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {isLoading ? (
          <LoadingSpinner message="جاري التحميل..." fullHeight />
        ) : tab === 'subcontractors' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600">
                <tr>
                  <th className="py-3 px-4">الكود</th>
                  <th className="py-3 px-4">الاسم</th>
                  <th className="py-3 px-4">التخصص</th>
                  <th className="py-3 px-4">الهاتف</th>
                  <th className="py-3 px-4">حساب المورد المرتبط</th>
                  <th className="py-3 px-4 text-center">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {subcontractors.map((s) => (
                  <tr key={s.id}>
                    <td className="py-3 px-4 font-mono">{s.code || '-'}</td>
                    <td className="py-3 px-4 font-bold">{s.name}</td>
                    <td className="py-3 px-4">{s.specialty || '-'}</td>
                    <td className="py-3 px-4 font-mono">{s.phone || '-'}</td>
                    <td className="py-3 px-4 text-slate-600">{s.supplier_name || '-'}</td>
                    <td className="py-3 px-4 text-center"><StatusBadge status={s.is_active ? 'active' : 'inactive'} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : tab === 'contracts' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600">
                <tr>
                  <th className="py-3 px-4">رقم العقد</th>
                  <th className="py-3 px-4">المشروع / المقاول</th>
                  <th className="py-3 px-4 text-center">القيمة</th>
                  <th className="py-3 px-4 text-center">الضمان %</th>
                  <th className="py-3 px-4 text-center">الحالة</th>
                  <th className="py-3 px-4 text-left">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {contracts.map((c) => (
                  <tr key={c.id}>
                    <td className="py-3 px-4 font-mono font-bold">{c.contract_number}</td>
                    <td className="py-3 px-4">
                      <div className="font-bold">{c.title}</div>
                      <div className="text-[10px] text-slate-500">{c.project_name} • {c.subcontractor_name}</div>
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-bold">{Number(c.contract_value).toLocaleString()} {c.currency_code || currency}</td>
                    <td className="py-3 px-4 text-center font-mono">{c.retention_percent}%</td>
                    <td className="py-3 px-4 text-center"><StatusBadge status={c.status} /></td>
                    <td className="py-3 px-4 text-left">
                      {canManageSub && c.status === 'draft' && (
                        <div className="flex justify-end gap-1">
                          <button
                            type="button"
                            disabled={actionBusy}
                            onClick={() => runAction(() => projectsApi.submitContract(c.id))}
                            className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg disabled:opacity-50"
                            title="إرسال للموافقة"
                          >
                            <Send className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            disabled={actionBusy}
                            onClick={() => runAction(() => projectsApi.activateContract(c.id))}
                            className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg disabled:opacity-50"
                            title="تفعيل مباشر"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 font-bold text-slate-600">
                  <tr>
                    <th className="py-3 px-4">رقم المستخلص</th>
                    <th className="py-3 px-4">المشروع / المقاول</th>
                    <th className="py-3 px-4 text-center">الإجمالي</th>
                    <th className="py-3 px-4 text-center">الصافي المستحق</th>
                    <th className="py-3 px-4 text-center">الحالة</th>
                    <th className="py-3 px-4 text-left">إجراء</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bills.map((b) => (
                    <tr key={b.id}>
                      <td className="py-3 px-4 font-mono font-bold">
                        {b.bill_number}
                        <div className="text-[10px] text-slate-400">{String(b.bill_date).slice(0, 10)}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold">{b.subcontractor_name}</div>
                        <div className="text-[10px] text-slate-500">{b.project_name} {b.invoice_number ? `• فاتورة: ${b.invoice_number}` : ''}</div>
                      </td>
                      <td className="py-3 px-4 text-center font-mono">{Number(b.gross_current_amount).toLocaleString()}</td>
                      <td className="py-3 px-4 text-center font-mono font-black text-rose-700">{Number(b.net_payable_amount).toLocaleString()} {b.currency_code || currency}</td>
                      <td className="py-3 px-4 text-center"><StatusBadge status={b.status} /></td>
                      <td className="py-3 px-4 text-left">
                        <div className="flex justify-end gap-1">
                          {canManageSub && ['draft', 'returned_for_edit'].includes(b.status) && (
                            <button
                              type="button"
                              disabled={actionBusy}
                              onClick={() => runAction(() => projectsApi.submitBill(b.id))}
                              className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg disabled:opacity-50"
                            >
                              <Send className="w-4 h-4" />
                            </button>
                          )}
                          {canPostBill && ['draft', 'approved'].includes(b.status) && (
                            <button
                              type="button"
                              disabled={actionBusy}
                              onClick={() =>
                                runAction(
                                  () => projectsApi.postBill(b.id),
                                  'سيتم ترحيل مستخلص مقاول الباطن وإثبات فاتورة المشتريات والقيد. متابعة؟'
                                )
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-600 text-white rounded-lg text-[11px] font-bold disabled:opacity-50"
                            >
                              <FileText className="w-3 h-3" /> ترحيل وفوترة
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pagination={pagination} onPageChange={loadData} />
          </>
        )}
      </div>

      {/* Create Subcontractor Modal */}
      <Modal isOpen={isSubModalOpen} onClose={() => setIsSubModalOpen(false)} title="إضافة مقاول باطن جديد">
        <form onSubmit={handleSaveSub} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block text-xs font-bold mb-1">الاسم *</label><input type="text" required value={subName} onChange={(e) => setSubName(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs" /></div>
            <div><label className="block text-xs font-bold mb-1">الكود</label><input type="text" value={subCode} onChange={(e) => setSubCode(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block text-xs font-bold mb-1">التخصص</label><input type="text" value={subSpec} onChange={(e) => setSubSpec(e.target.value)} placeholder="كهرباء، سباكة، خرسانة..." className="w-full rounded-xl border border-slate-300 p-2 text-xs" /></div>
            <div><label className="block text-xs font-bold mb-1">الهاتف</label><input type="text" value={subPhone} onChange={(e) => setSubPhone(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" /></div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setIsSubModalOpen(false)} className="px-4 py-2 text-xs bg-slate-100 rounded-xl">إلغاء</button>
            <button type="submit" disabled={actionBusy} className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 rounded-xl disabled:opacity-50">حفظ</button>
          </div>
        </form>
      </Modal>

      {/* Create Contract Modal */}
      <Modal isOpen={isContractModalOpen} onClose={() => setIsContractModalOpen(false)} title="إنشاء عقد مقاول باطن">
        <form onSubmit={handleSaveContract} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">المشروع *</label>
              <select required value={conProjId} onChange={(e) => setConProjId(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs">
                {projects.map((p) => <option key={p.id} value={p.id}>{p.project_number} - {p.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">مقاول الباطن *</label>
              <select required value={conSubId} onChange={(e) => setConSubId(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs">
                {subcontractors.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
          </div>
          <div><label className="block text-xs font-bold mb-1">عنوان / نطاق العقد *</label><input type="text" required value={conTitle} onChange={(e) => setConTitle(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs" /></div>
          <div className="grid grid-cols-3 gap-3">
            <div><label className="block text-xs font-bold mb-1">قيمة العقد *</label><input type="number" step="0.01" min="0" required value={conValue} onChange={(e) => setConValue(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" /></div>
            <div><label className="block text-xs font-bold mb-1">نسبة الضمان %</label><input type="number" step="0.1" min="0" max="100" value={conRetPct} onChange={(e) => setConRetPct(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" /></div>
            <div><label className="block text-xs font-bold mb-1">استرداد مقدم %</label><input type="number" step="0.1" min="0" max="100" value={conAdvPct} onChange={(e) => setConAdvPct(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" /></div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setIsContractModalOpen(false)} className="px-4 py-2 text-xs bg-slate-100 rounded-xl">إلغاء</button>
            <button type="submit" disabled={actionBusy} className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 rounded-xl disabled:opacity-50">حفظ العقد</button>
          </div>
        </form>
      </Modal>

      {/* Create Bill Modal */}
      <Modal isOpen={isBillModalOpen} onClose={() => setIsBillModalOpen(false)} title="إنشاء مستخلص مقاول باطن">
        <form onSubmit={handleSaveBill} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">المشروع *</label>
              <select required value={billProjId} onChange={(e) => setBillProjId(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs">
                {projects.map((p) => <option key={p.id} value={p.id}>{p.project_number} - {p.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">مقاول الباطن *</label>
              <select required value={billSubId} onChange={(e) => setBillSubId(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs">
                {subcontractors.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">العقد المرتبط (اختياري)</label>
            <select value={billConId} onChange={(e) => setBillConId(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs">
              <option value="">-- بدون عقد --</option>
              {contracts
                .filter((c) => (!billProjId || c.project_id === billProjId) && (!billSubId || c.subcontractor_id === billSubId))
                .map((c) => <option key={c.id} value={c.id}>{c.contract_number} - {c.title}</option>)}
            </select>
          </div>
          <div><label className="block text-xs font-bold mb-1">وصف الأعمال *</label><input type="text" required value={billDesc} onChange={(e) => setBillDesc(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs" /></div>
          <div className="grid grid-cols-3 gap-3">
            <div><label className="block text-xs font-bold mb-1">الكمية *</label><input type="number" step="0.001" min="0.001" required value={billQty} onChange={(e) => setBillQty(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" /></div>
            <div><label className="block text-xs font-bold mb-1">سعر الوحدة *</label><input type="number" step="0.01" min="0.01" required value={billPrice} onChange={(e) => setBillPrice(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" /></div>
            <div><label className="block text-xs font-bold mb-1">ضريبة %</label><input type="number" step="0.1" min="0" value={billTaxRate} onChange={(e) => setBillTaxRate(e.target.value)} className="w-full rounded-xl border border-slate-300 p-2 text-xs font-mono" /></div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setIsBillModalOpen(false)} className="px-4 py-2 text-xs bg-slate-100 rounded-xl">إلغاء</button>
            <button type="submit" disabled={actionBusy} className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 rounded-xl disabled:opacity-50">حفظ المستخلص</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default SubcontractorsPage;