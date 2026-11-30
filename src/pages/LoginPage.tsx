// pages/LoginPage.tsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  Lock,
  Mail,
  Pill,
  CheckCircle2,
  Briefcase,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../api/authApi';
import { ErrorAlert } from '../components/common/ErrorAlert';
import { LoadingSpinner } from '../components/common/LoadingSpinner';

interface PublicIndustry {
  id: string;
  code: string;
  name: string;
  name_en?: string;
  description?: string;
}

const FALLBACK_INDUSTRIES: PublicIndustry[] = [
  {
    id: '',
    code: 'commercial',
    name: 'الشركات التجارية والتوزيع',
    description: 'إدارة المشتريات والمبيعات والمخازن والتوصيل',
  },
  {
    id: '',
    code: 'manufacturing',
    name: 'الشركات الصناعية والتصنيع',
    description: 'قوائم المواد BOM، أوامر الإنتاج، المواد الخام، والجودة',
  },
  {
    id: '',
    code: 'services',
    name: 'الشركات الخدمية',
    description: 'إدارة الخدمات، عقود العملاء، أوامر العمل، والفوترة الدورية',
  },
  {
    id: '',
    code: 'contracting',
    name: 'شركات المقاولات والإنشاءات',
    description: 'المشاريع، جداول الكميات، المستخلصات، ومقاولو الباطن',
  },
  {
    id: '',
    code: 'pharmacy',
    name: 'الصيدليات والمستودعات الطبية',
    description: 'إدارة الأدوية، الصلاحية، الدفعات، والكتالوج الطبي',
  },
];

export const LoginPage: React.FC = () => {
  const { login, setAuthFromProvisioning } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const searchParams = new URLSearchParams(window.location.search);

  // Login
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Industries
  const [industries, setIndustries] = useState<PublicIndustry[]>(FALLBACK_INDUSTRIES);
  const [selectedIndustryCode, setSelectedIndustryCode] = useState<string>('commercial');

  // Register
  const [companyName, setCompanyName] = useState('');
  const [companyNameEnglish, setCompanyNameEnglish] = useState('');
  const [currencyCode, setCurrencyCode] = useState('YER');
  const [taxNumber, setTaxNumber] = useState('');
  const [companyAddress, setCompanyAddress] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');

  useEffect(() => {
    authApi
      .getIndustries()
      .then((list) => {
        if (Array.isArray(list) && list.length > 0) {
          setIndustries(list);
          setSelectedIndustryCode(list[0].code);
        }
      })
      .catch(() => {
        /* keep fallback */
      });
  }, []);

  const selectedIndustryObj = industries.find((i) => i.code === selectedIndustryCode);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('يرجى إدخال البريد الإلكتروني وكلمة المرور');
      return;
    }
    setError(null);
    setIsLoading(true);
    try {
      await login(email.trim(), password);

      // إذا لم يكن provisioning، نتحقق من redirect أو ننتقل إلى dashboard
      const redirect = searchParams.get('redirect');
      if (redirect && redirect.startsWith('/')) {
        window.location.href = redirect;
      }
      // في حالة provisioning، ProtectedApp سيتولى التوجيه
    } catch (err: any) {
      setError(err.message || 'فشل تسجيل الدخول. تحقق من بيانات الدخول.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName || !companyNameEnglish || !ownerName || !ownerEmail || !ownerPassword) {
      setError('يرجى ملء جميع الحقول المطلوبة');
      return;
    }
    if (ownerPassword.length < 8) {
      setError('كلمة المرور يجب أن تكون 8 أحرف على الأقل');
      return;
    }
    setError(null);
    setIsLoading(true);
    try {
      const response = await authApi.registerCompany({
        company: {
          name: companyName.trim(),
          name_english: companyNameEnglish.trim(),
          currency_code: currencyCode.trim().toUpperCase(),
          tax_number: taxNumber.trim() || undefined,
          address: companyAddress.trim() || undefined,
          industry_id: selectedIndustryObj?.id || undefined,
          industry_code: selectedIndustryCode || 'commercial',
        },
        owner: {
          name: ownerName.trim(),
          email: ownerEmail.trim(),
          password: ownerPassword,
        },
      });

      // حفظ الـ token في AuthContext
      setAuthFromProvisioning(response.token, {
        id: response.user.id,
        company_id: response.user.company_id,
        name: response.user.name,
        email: response.user.email,
        user_type: response.user.user_type,
        is_active: response.user.is_active,
        roles: [],
        permissions: [],
      });

      // الانتقال إلى شاشة التجهيز
      navigate(`/provisioning/${response.company.id}`, { replace: true });
    } catch (err: any) {
      setError(err.message || 'فشل تسجيل الشركة. يرجى المحاولة لاحقاً.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      dir="rtl"
      className="flex min-h-screen items-center justify-center bg-radial from-slate-900 via-slate-950 to-slate-950 px-4 py-12 sm:px-6 lg:px-8 font-sans"
    >
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-600 shadow-xl shadow-emerald-500/20 text-white font-black text-2xl">
            <Pill className="w-8 h-8" />
          </div>
          <h1 className="mt-4 text-3xl font-black tracking-tight text-white">
            PharmaCore ERP
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            نظام تخطيط موارد المؤسسات المتكامل لجميع القطاعات
          </p>
        </div>

        <div className="rounded-3xl border border-slate-800 bg-slate-900/90 p-8 shadow-2xl backdrop-blur-xl">
          <div className="flex border-b border-slate-800 pb-4 mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`flex-1 text-center py-2 text-sm font-bold border-b-2 transition ${
                mode === 'login'
                  ? 'border-emerald-500 text-emerald-400'
                  : 'border-transparent text-slate-400 hover:text-slate-300'
              }`}
            >
              تسجيل الدخول
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`flex-1 text-center py-2 text-sm font-bold border-b-2 transition ${
                mode === 'register'
                  ? 'border-emerald-500 text-emerald-400'
                  : 'border-transparent text-slate-400 hover:text-slate-300'
              }`}
            >
              تسجيل شركة جديدة
            </button>
          </div>

          {error && <ErrorAlert error={error} className="mb-6" />}

          {mode === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-5">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  البريد الإلكتروني
                </label>
                <div className="relative">
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-500">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    dir="ltr"
                    className="w-full rounded-xl border border-slate-700 bg-slate-800/80 pr-10 pl-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  كلمة المرور
                </label>
                <div className="relative">
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-500">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    dir="ltr"
                    className="w-full rounded-xl border border-slate-700 bg-slate-800/80 pr-10 pl-10 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400 hover:text-slate-200 transition"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-600/30 transition disabled:opacity-60 disabled:pointer-events-none cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <LoadingSpinner size="sm" message="" />
                    <span>جاري التحقق...</span>
                  </>
                ) : (
                  <span>تسجيل الدخول</span>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    اسم الشركة / المنشأة *
                  </label>
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="مثال: شركة الأمل للتجارة / المقاولات"
                    className="w-full rounded-xl border border-slate-700 bg-slate-800/80 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    اسم الشركة بالإنجليزية *
                  </label>
                  <input
                    type="text"
                    required
                    value={companyNameEnglish}
                    onChange={(e) => setCompanyNameEnglish(e.target.value)}
                    placeholder="مثال: Al-Amal Trading Co."
                    className="w-full rounded-xl border border-slate-700 bg-slate-800/80 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div className="col-span-2">
                  <label className="flex items-center gap-1.5 text-xs font-bold text-emerald-400 mb-1">
                    <Briefcase className="w-3.5 h-3.5" />
                    نوع النشاط / القطاع التجاري *
                  </label>
                  <select
                    required
                    value={selectedIndustryCode}
                    onChange={(e) => setSelectedIndustryCode(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  >
                    {industries.map((ind) => (
                      <option key={ind.code} value={ind.code}>
                        {ind.name}
                      </option>
                    ))}
                  </select>
                  {selectedIndustryObj?.description && (
                    <p className="mt-1.5 text-[11px] text-slate-400 leading-relaxed">
                      {selectedIndustryObj.description}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    العملة الأساسية
                  </label>
                  <select
                    value={currencyCode}
                    onChange={(e) => setCurrencyCode(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="YER">ريال يمني (YER)</option>
                    <option value="SAR">ريال سعودي (SAR)</option>
                    <option value="USD">دولار أمريكي (USD)</option>
                    <option value="EGP">جنيه مصري (EGP)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    الرقم الضريبي
                  </label>
                  <input
                    type="text"
                    value={taxNumber}
                    onChange={(e) => setTaxNumber(e.target.value)}
                    placeholder="اختياري"
                    className="w-full rounded-xl border border-slate-700 bg-slate-800/80 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  العنوان
                </label>
                <input
                  type="text"
                  value={companyAddress}
                  onChange={(e) => setCompanyAddress(e.target.value)}
                  placeholder="المدينة، الشارع"
                  className="w-full rounded-xl border border-slate-700 bg-slate-800/80 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="pt-2 border-t border-slate-800">
                <span className="block text-xs font-bold text-emerald-400 mb-2">
                  بيانات حساب المالك (مدير النظام)
                </span>

                <div className="space-y-3">
                  <div>
                    <input
                      type="text"
                      required
                      value={ownerName}
                      onChange={(e) => setOwnerName(e.target.value)}
                      placeholder="الاسم الكامل"
                      className="w-full rounded-xl border border-slate-700 bg-slate-800/80 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <input
                      type="email"
                      required
                      value={ownerEmail}
                      onChange={(e) => setOwnerEmail(e.target.value)}
                      placeholder="البريد الإلكتروني"
                      dir="ltr"
                      className="w-full rounded-xl border border-slate-700 bg-slate-800/80 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={ownerPassword}
                      onChange={(e) => setOwnerPassword(e.target.value)}
                      placeholder="كلمة المرور (8 أحرف كحد أدنى)"
                      dir="ltr"
                      className="w-full rounded-xl border border-slate-700 bg-slate-800/80 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full mt-4 flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-600/30 transition disabled:opacity-60 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <LoadingSpinner size="sm" message="" />
                    <span>جاري التأسيس والتهيئة...</span>
                  </>
                ) : (
                  <span>تأسيس الشركة والدخول</span>
                )}
              </button>
            </form>
          )}
        </div>

        <div className="mt-6 text-center text-xs text-slate-500">
          <p>ربط مباشر مع قاعدة بيانات PharmaCore الرسمية على السحابة</p>
        </div>
      </div>
    </div>
  );
};