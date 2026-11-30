// pages/ProvisioningPage.tsx
import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2, Circle, Loader2, AlertCircle, RefreshCw, Clock,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { provisioningApi } from '../api/authApi';
import { ProvisioningStatus, ProvisioningStep } from '../types';
import { ApiError } from '../api/client';

const POLL_INTERVAL_MS = 3000;
const MAX_POLL_DURATION_MS = 5 * 60 * 1000; // 5 دقائق

export const ProvisioningPage: React.FC = () => {
  const { companyId } = useParams<{ companyId: string }>();
  const navigate = useNavigate();
  const {
    token, user, refreshProvisioningToken,
    updateProvisioningStatus, isProvisioning,
  } = useAuth();

  const [status, setStatus] = useState<ProvisioningStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const startTimeRef = useRef<number>(Date.now());
  const pollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // حماية: يجب أن يكون هناك token
  useEffect(() => {
    if (!token) {
      navigate('/login', { replace: true });
    }
  }, [token, navigate]);

  // إذا اكتمل الـ provisioning قبل دخول الصفحة
  useEffect(() => {
    if (!isProvisioning && token && user) {
      navigate('/dashboard', { replace: true });
    }
  }, [isProvisioning, token, user, navigate]);

  const stopPolling = () => {
    if (pollTimerRef.current) {
      clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  const poll = async () => {
    if (!companyId) return;
    if (Date.now() - startTimeRef.current > MAX_POLL_DURATION_MS) {
      setTimedOut(true);
      stopPolling();
      return;
    }
    try {
      const data = await provisioningApi.getStatus(companyId);
      setStatus(data);
      updateProvisioningStatus(data.status);
      setError(null);

      if (data.status === 'completed') {
        stopPolling();
        await refreshProvisioningToken();
        navigate('/dashboard', { replace: true });
        return;
      }

      if (data.status === 'failed') {
        stopPolling();
        return;
      }

      // استمر
      pollTimerRef.current = setTimeout(poll, POLL_INTERVAL_MS);
    } catch (err: any) {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          navigate('/login', { replace: true });
          return;
        }
        setError(err.message || 'فشل جلب حالة التجهيز');
      } else {
        setError('فشل جلب حالة التجهيز');
      }
      // استمر بالـ polling رغم الخطأ (قد يكون شبكة)
      pollTimerRef.current = setTimeout(poll, POLL_INTERVAL_MS);
    }
  };

  useEffect(() => {
    if (!companyId) return;
    startTimeRef.current = Date.now();
    poll();
    return () => { stopPolling(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyId]);

  const handleRetry = async () => {
    if (!companyId) return;
    setRetrying(true);
    try {
      await provisioningApi.retry(companyId);
      setTimedOut(false);
      startTimeRef.current = Date.now();
      setError(null);
      poll();
    } catch (err: any) {
      setError(err?.message || 'فشل إعادة المحاولة');
    } finally {
      setRetrying(false);
    }
  };

  const steps = status?.steps || [];
  const percent = status?.progress.percent ?? 0;
  const jobStatus = status?.status || 'pending';

  const renderStepIcon = (s: ProvisioningStep) => {
    if (s.status === 'completed') return <CheckCircle2 className="w-5 h-5 text-emerald-400" />;
    if (s.status === 'processing') return <Loader2 className="w-5 h-5 text-blue-400 animate-spin" />;
    if (s.status === 'failed') return <AlertCircle className="w-5 h-5 text-red-400" />;
    return <Circle className="w-5 h-5 text-slate-600" />;
  };

  return (
    <div dir="rtl" className="min-h-screen bg-slate-950 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-2xl">
        <div className="text-center mb-8">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-600 shadow-xl shadow-emerald-500/20 text-white">
            {jobStatus === 'failed'
              ? <AlertCircle className="w-8 h-8" />
              : <Loader2 className="w-8 h-8 animate-spin" />}
          </div>
          <h1 className="mt-4 text-2xl font-black text-white">
            {jobStatus === 'failed' ? 'تعثر تجهيز الشركة' : 'جاري تجهيز شركتك'}
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            {jobStatus === 'failed'
              ? 'حدث خطأ أثناء التجهيز. يمكنك إعادة المحاولة.'
              : 'نقوم الآن بإعداد بيئة العمل الخاصة بشركتك، يمكنك الانتظار قليلاً.'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 backdrop-blur-xl">
          {/* شريط التقدم */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-bold text-slate-300">التقدم</span>
              <span className="text-sm font-bold text-emerald-400">{percent}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full bg-emerald-500 transition-all duration-500"
                style={{ width: `${percent}%` }}
              />
            </div>
            <p className="mt-1.5 text-xs text-slate-500">
              {status?.progress.completed_steps ?? 0} من {status?.progress.total_steps ?? 10} خطوات
            </p>
          </div>

          {/* قائمة الخطوات */}
          <div className="space-y-2 mb-6">
            {steps.length === 0 && (
              <div className="text-center text-slate-500 text-sm py-4">
                جاري تحميل حالة التجهيز...
              </div>
            )}
            {steps.map((s) => (
              <div
                key={s.key}
                className={`flex items-start gap-3 rounded-xl border p-3 transition ${
                  s.status === 'processing'
                    ? 'border-blue-500/30 bg-blue-500/5'
                    : s.status === 'failed'
                      ? 'border-red-500/30 bg-red-500/5'
                      : s.status === 'completed'
                        ? 'border-emerald-500/20 bg-emerald-500/5'
                        : 'border-slate-800 bg-slate-800/30'
                }`}
              >
                <div className="mt-0.5">{renderStepIcon(s)}</div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-200">{s.label_ar}</p>
                  {s.last_error && (
                    <p className="text-xs text-red-400 mt-1 break-words">{s.last_error}</p>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* رسائل */}
          {error && (
            <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-400">
              {error}
            </div>
          )}

          {timedOut && jobStatus !== 'completed' && jobStatus !== 'failed' && (
            <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-400 flex items-center gap-2">
              <Clock className="w-4 h-4 shrink-0" />
              <span>التجهيز يستغرق وقتاً أطول من المتوقع. يمكنك متابعة من هنا لاحقاً.</span>
            </div>
          )}

          {/* أزرار */}
          <div className="flex gap-2 justify-end">
            {jobStatus === 'failed' && (
              <button
                type="button"
                onClick={handleRetry}
                disabled={retrying}
                className="flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-sm font-bold text-white disabled:opacity-60"
              >
                {retrying ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                إعادة المحاولة
              </button>
            )}
            {timedOut && jobStatus !== 'failed' && (
              <button
                type="button"
                onClick={() => {
                  setTimedOut(false);
                  startTimeRef.current = Date.now();
                  poll();
                }}
                className="flex items-center gap-2 rounded-xl bg-slate-700 hover:bg-slate-600 px-4 py-2 text-sm font-bold text-white"
              >
                <RefreshCw className="w-4 h-4" />
                تحديث
              </button>
            )}
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-slate-500">
          يمكنك إغلاق هذه الصفحة والعودة لاحقاً — التجهيز يستمر في الخلفية
        </p>
      </div>
    </div>
  );
};