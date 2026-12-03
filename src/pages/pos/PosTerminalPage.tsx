// pages/pos/PosTerminalPage.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  ShoppingCart, Search, Plus, Minus, Trash2, CreditCard,
  Banknote, Wallet, CheckCircle2, X, Package,
} from 'lucide-react';
import { posApi } from '../../api/posApi';
import { PosSession, PosCartItem, PosPaymentMethod } from '../../types/pos';
import { productsApi } from '../../api/productsApi';
import { customersApi } from '../../api/customersApi';
import { Product, Customer } from '../../types';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { ErrorAlert } from '../../components/common/ErrorAlert';
import { useAuth } from '../../context/AuthContext';
import { pharmaApi, PharmaCheckResult } from '../../api/pharmaApi';
import { InteractionAlertModal } from '../../components/pharma/InteractionAlertModal';
import type { PharmaPatientProfile, PharmaPrescription } from '../../types/pharma';

type PatientProfileDraft = Pick<
  PharmaPatientProfile,
  'is_pregnant' | 'is_breastfeeding' | 'allergies' | 'chronic_conditions'
>;

const EMPTY_PATIENT_PROFILE: PatientProfileDraft = {
  is_pregnant: false,
  is_breastfeeding: false,
  allergies: [],
  chronic_conditions: [],
};

export const PosTerminalPage: React.FC = () => {
  const { company, user, hasModule, hasPermission } = useAuth();
  const baseCurrency = company?.currency_code || 'YER';

  const [session, setSession] = useState<PosSession | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [cart, setCart] = useState<PosCartItem[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [patientProfile, setPatientProfile] = useState<PatientProfileDraft>(EMPTY_PATIENT_PROFILE);
  const [patientProfileDirty, setPatientProfileDirty] = useState(false);
  const [patientDataLoading, setPatientDataLoading] = useState(false);
  const [patientProfileSaving, setPatientProfileSaving] = useState(false);
  const [patientProfileError, setPatientProfileError] = useState<string | null>(null);
  const [patientProfileLoadError, setPatientProfileLoadError] = useState<string | null>(null);
  const [prescriptionError, setPrescriptionError] = useState<string | null>(null);
  const [prescriptions, setPrescriptions] = useState<PharmaPrescription[]>([]);
  const [selectedPrescriptionId, setSelectedPrescriptionId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PosPaymentMethod>('cash');
  const [paidAmount, setPaidAmount] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastTransaction, setLastTransaction] = useState<any>(null);
  const [interactionCheck, setInteractionCheck] = useState<PharmaCheckResult | null>(null);
  const [isInteractionModalOpen, setIsInteractionModalOpen] = useState(false);
  const canOverridePharma = hasPermission('pharma.override_interaction');
  const canViewPatientProfile = hasPermission('pharma.patient.view');
  const canManagePatientProfile = hasPermission('pharma.patient.manage');
  const canViewPrescriptions = hasPermission('pharma.prescriptions.view');
  const pharmaSafetyEnabled = hasModule('pharma_safety');

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      // Load open session
      const sessionsRes = await posApi.sessions.list({ status: 'open' });
      const openSession = sessionsRes.items?.[0] || null;
      setSession(openSession);

      // Load products & customers
      const [prodsRes, custsRes] = await Promise.all([
        productsApi.list({ is_active: true, limit: 100 }),
        customersApi.list({ is_active: true, limit: 100 }),
      ]);
      setProducts(prodsRes.items || []);
      setCustomers(custsRes.items || []);
    } catch (err: any) {
      setError(err?.message || 'فشل تحميل البيانات');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    let cancelled = false;
    setPatientProfile(EMPTY_PATIENT_PROFILE);
    setPatientProfileDirty(false);
    setPrescriptions([]);
    setSelectedPrescriptionId('');
    setPatientProfileError(null);
    setPatientProfileLoadError(null);
    setPrescriptionError(null);

    if (!selectedCustomerId || !pharmaSafetyEnabled ||
        (!canViewPatientProfile && !canViewPrescriptions)) {
      setPatientDataLoading(false);
      return () => { cancelled = true; };
    }

    const loadPatientData = async () => {
      setPatientDataLoading(true);
      if (canViewPatientProfile) {
        try {
          const profile = await pharmaApi.patientProfile(selectedCustomerId);
          if (!cancelled && profile) {
            setPatientProfile({
              is_pregnant: profile.is_pregnant,
              is_breastfeeding: profile.is_breastfeeding,
              allergies: profile.allergies || [],
              chronic_conditions: profile.chronic_conditions || [],
            });
          }
        } catch (err: any) {
          if (!cancelled) setPatientProfileLoadError(err?.message || 'تعذر تحميل ملف المريض');
        }
      }
      if (canViewPrescriptions) {
        try {
          const records = await pharmaApi.prescriptions({ customer_id: selectedCustomerId });
          if (!cancelled) setPrescriptions(records);
        } catch (err: any) {
          if (!cancelled) setPrescriptionError(err?.message || 'تعذر تحميل الوصفات');
        }
      }
      if (!cancelled) {
        setPatientDataLoading(false);
      }
    };

    loadPatientData();
    return () => { cancelled = true; };
  }, [
    selectedCustomerId,
    pharmaSafetyEnabled,
    canViewPatientProfile,
    canViewPrescriptions,
  ]);

  const filteredProducts = products.filter(p =>
    !search ||
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    p.sku?.toLowerCase().includes(search.toLowerCase()) ||
    p.barcode?.includes(search)
  );

  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(i => i.product_id === product.id);
      if (existing) {
        return prev.map(i =>
          i.product_id === product.id
            ? { ...i, quantity: i.quantity + 1 }
            : i
        );
      }
      const baseUnitName = product.base_unit_name || product.unit || 'وحدة';
      return [
        ...prev,
        {
          product_id: product.id,
          product_name: product.name,
          sku: product.sku || null,
          barcode: product.barcode || null,
          unit_id: (product as any).base_unit_id || null,
          unit_name: baseUnitName,
          conversion_factor: 1,
          quantity: 1,
          unit_price: Number(product.selling_price || 0),
          discount_rate: 0,
          batch_id: null,
        },
      ];
    });
  };

  const updateUnit = (productId: string, unitId: string | null) => {
    setCart(prev => prev.map(item => {
      if (item.product_id !== productId) return item;

      const product = products.find(p => p.id === productId);
      if (!product) return item;

      if (!unitId) {
        return {
          ...item,
          unit_id: product.base_unit_id || null,
          unit_name: product.base_unit_name || product.unit || 'وحدة',
          conversion_factor: 1,
          unit_price: Number(product.selling_price || 0),
        };
      }

      const unit = product.units?.find(u => u.unit_id === unitId);
      if (!unit) return item;

      const factor = Number(unit.conversion_factor || 1);
      const basePrice = Number(product.selling_price || 0);
      const unitPrice = unit.sale_price != null && Number(unit.sale_price) > 0
        ? Number(unit.sale_price)
        : basePrice * factor;

      return {
        ...item,
        unit_id: unitId,
        unit_name: unit.unit_name,
        conversion_factor: factor,
        unit_price: unitPrice,
      };
    }));
  };

  const updateQuantity = (productId: string, delta: number) => {
    setCart(prev =>
      prev
        .map(i =>
          i.product_id === productId
            ? { ...i, quantity: Math.max(0, i.quantity + delta) }
            : i
        )
        .filter(i => i.quantity > 0)
    );
  };

  const removeItem = (productId: string) => {
    setCart(prev => prev.filter(i => i.product_id !== productId));
  };

  const updatePatientProfile = (changes: Partial<PatientProfileDraft>) => {
    setPatientProfile((current) => ({ ...current, ...changes }));
    setPatientProfileDirty(true);
  };

  const savePatientProfile = async (): Promise<boolean> => {
    if (!selectedCustomerId || !canManagePatientProfile) return true;
    setPatientProfileSaving(true);
    setPatientProfileError(null);
    try {
      const saved = await pharmaApi.savePatientProfile(selectedCustomerId, patientProfile);
      setPatientProfile({
        is_pregnant: saved.is_pregnant,
        is_breastfeeding: saved.is_breastfeeding,
        allergies: saved.allergies || [],
        chronic_conditions: saved.chronic_conditions || [],
      });
      setPatientProfileDirty(false);
      setPatientProfileError(null);
      return true;
    } catch (err: any) {
      setPatientProfileError(err?.message || 'تعذر حفظ ملف المريض');
      return false;
    } finally {
      setPatientProfileSaving(false);
    }
  };

  const subtotal = cart.reduce(
    (sum, i) => sum + i.quantity * i.unit_price * (1 - i.discount_rate / 100),
    0
  );
  const tax = 0; // TODO: compute from product tax rates
  const total = subtotal + tax;
  const paid = Number(paidAmount || total);
  const change = Math.max(0, paid - total);

  const submitTransaction = async (pharmaOverride?: {
    check_id: string;
    reason: string;
    ack_keys: string[];
  }) => {
    if (!session || cart.length === 0) return;

    setIsSubmitting(true);
    try {
      const tx = await posApi.transactions.create({
        pos_session_id: session.id,
        customer_id: selectedCustomerId,
        prescription_id: selectedPrescriptionId || null,
        payment_method: paymentMethod,
        paid_amount: paid,
        patient: {},
        pharma_override: pharmaOverride || null,
        items: cart.map(i => ({
          product_id: i.product_id,
          unit_id: i.unit_id,
          quantity: i.quantity,
          unit_price: i.unit_price,
          discount_rate: i.discount_rate,
          batch_id: i.batch_id,
        })),
      });
      setLastTransaction(tx);
      setCart([]);
      setSelectedCustomerId(null);
      setSelectedPrescriptionId('');
      setPaidAmount('');
      setInteractionCheck(null);
      setIsInteractionModalOpen(false);
      setTimeout(() => setLastTransaction(null), 5000);
    } catch (err: any) {
      window.alert(err?.message || 'فشل إتمام العملية');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCheckout = async () => {
    if (!session) {
      window.alert('لا توجد جلسة POS مفتوحة');
      return;
    }
    if (cart.length === 0) {
      window.alert('السلة فارغة');
      return;
    }
    setIsSubmitting(true);
    try {
      if (patientProfileDirty && canManagePatientProfile) {
        const saved = await savePatientProfile();
        if (!saved) return;
      }
      if (hasModule('pharma_safety') && hasPermission('pharma.check')) {
        const result = await pharmaApi.check({
          product_ids: [...new Set(cart.map(item => item.product_id))],
          items: cart.map(item => ({
            product_id: item.product_id,
            quantity: item.quantity * item.conversion_factor,
          })),
          customer_id: selectedCustomerId,
          prescription_id: selectedPrescriptionId || null,
          patient: {},
          source_type: 'pos_transaction',
          persist: true,
        });
        if (!result.skipped && (result.alerts.length > 0 || (result.summary.unmapped_count || 0) > 0)) {
          setInteractionCheck(result);
          setIsInteractionModalOpen(true);
          return;
        }
      }
      await submitTransaction();
    } catch (err: any) {
      window.alert(err?.message || 'تعذر فحص السلامة الدوائية');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return <LoadingSpinner message="جاري تحميل نقطة البيع..." fullHeight />;
  }

  if (!session) {
    return (
      <div dir="rtl" className="flex items-center justify-center h-96">
        <div className="text-center">
          <ShoppingCart className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <h2 className="text-lg font-bold text-slate-700">لا توجد جلسة POS مفتوحة</h2>
          <p className="text-xs text-slate-500 mt-2">يرجى فتح جلسة من صفحة الجلسات أولاً</p>
        </div>
      </div>
    );
  }

  return (
    <div dir="rtl" className="h-[calc(100vh-8rem)] flex gap-4">
      {/* Products Panel */}
      <div className="flex-1 flex flex-col bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-200">
          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث بالاسم أو الباركود أو SKU..."
              className="w-full rounded-xl border border-slate-300 pr-9 pl-3 py-2.5 text-sm"
              autoFocus
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {filteredProducts.map((p) => (
              <button
                key={p.id}
                onClick={() => addToCart(p)}
                className="bg-slate-50 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-300 rounded-xl p-3 text-right transition"
              >
                <div className="font-bold text-xs text-slate-900 line-clamp-2 h-8">
                  {p.name}
                </div>
                {p.sku && (
                  <div className="text-[10px] text-slate-500 font-mono mt-1">{p.sku}</div>
                )}
                <div className="mt-2 text-sm font-black text-emerald-600">
                  {Number(p.selling_price || 0).toLocaleString()} {baseCurrency}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Cart Panel */}
      <div className="w-96 flex flex-col bg-white rounded-2xl border border-slate-200 overflow-hidden">
        {/* Session Info */}
        <div className="p-3 bg-indigo-50 border-b border-indigo-100">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[10px] text-indigo-600 font-bold">جلسة POS</div>
              <div className="text-xs font-bold text-slate-900">{session.session_number}</div>
            </div>
            <div className="text-left">
              <div className="text-[10px] text-indigo-600 font-bold">الصندوق</div>
              <div className="text-xs font-bold text-slate-900">{session.cash_register_name}</div>
            </div>
          </div>
        </div>

        {/* Customer */}
        <div className="p-3 border-b border-slate-200">
          <select
            value={selectedCustomerId || ''}
            onChange={(e) => {
              setSelectedCustomerId(e.target.value || null);
              setSelectedPrescriptionId('');
            }}
            className="w-full rounded-xl border border-slate-300 p-2 text-xs"
          >
            <option value="">عميل نقدي (بدون عميل)</option>
            {customers.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          {selectedCustomerId && pharmaSafetyEnabled && (
            <div className="mt-2 space-y-2">
              {canViewPrescriptions && (
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-1">الوصفة الطبية</label>
                  <select
                    value={selectedPrescriptionId}
                    onChange={(e) => setSelectedPrescriptionId(e.target.value)}
                    disabled={patientDataLoading || prescriptions.length === 0}
                    className="w-full rounded-lg border border-slate-300 p-2 text-[11px] disabled:bg-slate-100"
                  >
                    <option value="">بدون وصفة</option>
                    {prescriptions.map((prescription) => (
                      <option key={prescription.id} value={prescription.id}>
                        {prescription.prescription_number} — {prescription.patient_name}
                      </option>
                    ))}
                  </select>
                  {!patientDataLoading && prescriptions.length === 0 && (
                    <p className="mt-1 text-[10px] text-slate-500">لا توجد وصفات فعالة لهذا العميل.</p>
                  )}
                  {prescriptionError && (
                    <p role="alert" className="mt-1 text-[10px] text-rose-700">{prescriptionError}</p>
                  )}
                </div>
              )}

              {canViewPatientProfile && (
                <details className="rounded-lg border border-slate-200 bg-slate-50 p-2">
                  <summary className="cursor-pointer text-[10px] font-bold text-slate-700">
                    بيانات المريض الصيدلانية
                  </summary>
                  <div className="mt-2 space-y-2">
                    {patientDataLoading && (
                      <p className="text-[10px] text-slate-500">جاري تحميل بيانات المريض...</p>
                    )}
                    {patientProfileError && (
                      <p role="alert" className="text-[10px] text-rose-700">{patientProfileError}</p>
                    )}
                    {patientProfileLoadError && (
                      <p role="alert" className="text-[10px] text-rose-700">{patientProfileLoadError}</p>
                    )}
                    <label className="flex items-center gap-2 text-[10px] text-slate-700">
                      <input
                        type="checkbox"
                        checked={patientProfile.is_pregnant}
                        disabled={!canManagePatientProfile || patientDataLoading || Boolean(patientProfileLoadError)}
                        onChange={(e) => updatePatientProfile({ is_pregnant: e.target.checked })}
                      />
                      المريضة حامل
                    </label>
                    <label className="flex items-center gap-2 text-[10px] text-slate-700">
                      <input
                        type="checkbox"
                        checked={patientProfile.is_breastfeeding}
                        disabled={!canManagePatientProfile || patientDataLoading || Boolean(patientProfileLoadError)}
                        onChange={(e) => updatePatientProfile({ is_breastfeeding: e.target.checked })}
                      />
                      المريضة مرضع
                    </label>
                    <label className="block text-[10px] font-bold text-slate-600">
                      الحساسية (افصل بين العناصر بفاصلة)
                      <textarea
                        value={patientProfile.allergies.join(', ')}
                        disabled={!canManagePatientProfile || patientDataLoading || Boolean(patientProfileLoadError)}
                        onChange={(e) => updatePatientProfile({
                          allergies: e.target.value.split(/[,\n]/).map((value) => value.trim()).filter(Boolean),
                        })}
                        rows={2}
                        className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-[10px] font-normal disabled:bg-slate-100"
                      />
                    </label>
                    <label className="block text-[10px] font-bold text-slate-600">
                      الأمراض المزمنة (افصل بين العناصر بفاصلة)
                      <textarea
                        value={patientProfile.chronic_conditions.join(', ')}
                        disabled={!canManagePatientProfile || patientDataLoading || Boolean(patientProfileLoadError)}
                        onChange={(e) => updatePatientProfile({
                          chronic_conditions: e.target.value.split(/[,\n]/).map((value) => value.trim()).filter(Boolean),
                        })}
                        rows={2}
                        className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-[10px] font-normal disabled:bg-slate-100"
                      />
                    </label>
                    {canManagePatientProfile && (
                      <button
                        type="button"
                        onClick={savePatientProfile}
                        disabled={patientProfileSaving || patientDataLoading || Boolean(patientProfileLoadError) || !patientProfileDirty}
                        className="w-full rounded-lg bg-indigo-600 px-2 py-1.5 text-[10px] font-bold text-white disabled:bg-slate-300"
                      >
                        {patientProfileSaving ? 'جاري حفظ بيانات المريض...' : 'حفظ بيانات المريض'}
                      </button>
                    )}
                  </div>
                </details>
              )}
            </div>
          )}
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {cart.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <ShoppingCart className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p className="text-xs">السلة فارغة</p>
            </div>
          ) : (
            cart.map(item => (
              <div key={item.product_id} className="bg-slate-50 rounded-xl p-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-bold text-slate-900 truncate">
                      {item.product_name}
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono">
                      {item.unit_price.toLocaleString()} × {item.quantity}
                    </div>
                  </div>
                  <button
                    onClick={() => removeItem(item.product_id)}
                    className="text-rose-500 hover:bg-rose-50 p-1 rounded"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex items-center justify-between mt-2">
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => updateQuantity(item.product_id, -1)}
                      className="w-6 h-6 bg-white border border-slate-300 rounded flex items-center justify-center hover:bg-slate-100"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-8 text-center text-xs font-bold">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item.product_id, 1)}
                      className="w-6 h-6 bg-white border border-slate-300 rounded flex items-center justify-center hover:bg-slate-100"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="text-left">
                    {(() => {
                      const product = products.find(p => p.id === item.product_id);
                      const units = product?.units || [];
                      return units.length > 0 ? (
                        <select
                          value={item.unit_id || ''}
                          onChange={(e) => updateUnit(item.product_id, e.target.value || null)}
                          className="max-w-28 rounded-lg border border-slate-300 bg-white px-2 py-1 text-[10px] font-bold text-slate-700"
                        >
                          <option value={product?.base_unit_id || ''}>
                            {product?.base_unit_name || product?.unit || 'أساسية'}
                          </option>
                          {units
                            .filter(u => !u.is_base_unit)
                            .map(u => (
                              <option key={u.unit_id} value={u.unit_id}>
                                {u.unit_name} (×{u.conversion_factor})
                              </option>
                            ))}
                        </select>
                      ) : (
                        <span className="text-[10px] font-bold text-slate-500">
                          {item.unit_name || product?.unit || 'وحدة'}
                        </span>
                      );
                    })()}
                    <div className="mt-1 text-xs font-black text-emerald-600">
                      {(item.quantity * item.unit_price * (1 - item.discount_rate / 100)).toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Totals */}
        <div className="p-3 border-t border-slate-200 bg-slate-50 space-y-1.5">
          <div className="flex justify-between text-xs text-slate-600">
            <span>المجموع الفرعي</span>
            <span className="font-mono font-bold">{subtotal.toLocaleString()}</span>
          </div>
          <div className="flex justify-between text-sm font-black text-slate-900 pt-1.5 border-t border-slate-200">
            <span>الإجمالي</span>
            <span className="font-mono">{total.toLocaleString()} {baseCurrency}</span>
          </div>
        </div>

        {/* Payment Method */}
        <div className="p-3 border-t border-slate-200">
          <div className="grid grid-cols-3 gap-1.5">
            <button
              onClick={() => setPaymentMethod('cash')}
              className={`p-2 rounded-lg border-2 text-[10px] font-bold flex flex-col items-center gap-1 ${
                paymentMethod === 'cash' ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-slate-200 text-slate-600'
              }`}
            >
              <Banknote className="w-4 h-4" />
              نقدي
            </button>
            <button
              onClick={() => setPaymentMethod('card')}
              className={`p-2 rounded-lg border-2 text-[10px] font-bold flex flex-col items-center gap-1 ${
                paymentMethod === 'card' ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-slate-200 text-slate-600'
              }`}
            >
              <CreditCard className="w-4 h-4" />
              بطاقة
            </button>
            <button
              onClick={() => setPaymentMethod('wallet')}
              className={`p-2 rounded-lg border-2 text-[10px] font-bold flex flex-col items-center gap-1 ${
                paymentMethod === 'wallet' ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-slate-200 text-slate-600'
              }`}
            >
              <Wallet className="w-4 h-4" />
              محفظة
            </button>
          </div>
        </div>

        {/* Paid & Change */}
        <div className="p-3 border-t border-slate-200 space-y-2">
          <div>
            <label className="block text-[10px] font-bold text-slate-600 mb-1">المبلغ المدفوع</label>
            <input
              type="number"
              step="0.01"
              value={paidAmount}
              onChange={(e) => setPaidAmount(e.target.value)}
              placeholder={total.toString()}
              className="w-full rounded-xl border border-slate-300 p-2 text-sm font-mono font-bold"
            />
          </div>
          {change > 0 && (
            <div className="flex justify-between text-xs bg-emerald-50 p-2 rounded-lg">
              <span className="font-bold text-emerald-700">الباقي</span>
              <span className="font-mono font-black text-emerald-700">
                {change.toLocaleString()} {baseCurrency}
              </span>
            </div>
          )}
        </div>

        {/* Checkout Button */}
        <div className="p-3 border-t border-slate-200">
          <button
            onClick={handleCheckout}
            disabled={isSubmitting || cart.length === 0}
            className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-300 text-white font-black text-sm rounded-xl flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <>جاري المعالجة...</>
            ) : (
              <>
                <CheckCircle2 className="w-5 h-5" />
                إتمام البيع — {total.toLocaleString()} {baseCurrency}
              </>
            )}
          </button>
        </div>

        {/* Success Toast */}
        {lastTransaction && (
          <div className="absolute top-4 left-4 right-4 bg-emerald-500 text-white p-3 rounded-xl shadow-lg animate-pulse">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5" />
              <div>
                <div className="font-bold text-xs">تمت العملية بنجاح</div>
                <div className="text-[10px] opacity-90">
                  رقم المعاملة: {lastTransaction.transaction_number}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
      <InteractionAlertModal
        isOpen={isInteractionModalOpen}
        result={interactionCheck}
        canOverride={canOverridePharma}
        onCancel={() => {
          setIsInteractionModalOpen(false);
          setInteractionCheck(null);
        }}
        onProceed={submitTransaction}
      />
    </div>
  );
};