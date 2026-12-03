import { useMemo, useState, type FC } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  BookOpen,
  Boxes,
  Building2,
  Calculator,
  ChevronDown,
  ClipboardList,
  CreditCard,
  Factory,
  Pill,
  Search,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Users,
  Warehouse,
  type LucideIcon,
} from 'lucide-react';
import { matchesSearchQuery } from '../utils/search';
import { useAuth } from '../context/AuthContext';

interface GuideStep {
  title: string;
  description: string;
  tab?: string;
  permission?: string;
  module?: string;
}

interface GuideSection {
  id: string;
  title: string;
  summary: string;
  icon: LucideIcon;
  steps: GuideStep[];
}

const guideSections: GuideSection[] = [
  {
    id: 'start',
    title: 'البدء وتجهيز المنشأة',
    summary: 'ابدأ بتهيئة بيانات المنشأة والمستخدمين والمنتجات قبل تسجيل الحركات اليومية.',
    icon: Building2,
    steps: [
      {
        title: 'راجع إعدادات المنشأة',
        description: 'أدخل البيانات الأساسية، العملة، الفروع، المستودعات، وإعدادات العمل التي تحتاجها منشأتك.',
        tab: 'settings',
        permission: 'companies.view',
      },
      {
        title: 'إدارة الفروع',
        description: 'أضف الفروع وتأكد من اختيار الفرع الصحيح للمستخدمين والحركات اليومية.',
        tab: 'branches',
        permission: 'branches.view',
      },
      {
        title: 'أضف المستخدمين وحدد صلاحياتهم',
        description: 'أنشئ حسابًا لكل موظف، وامنحه أقل مجموعة صلاحيات تكفي لمهامه.',
        tab: 'users',
        permission: 'users.view',
      },
      {
        title: 'عرّف المنتجات ووحداتها',
        description: 'أدخل اسم المنتج ورمزه وباركوده ووحدات البيع والشراء ومعاملات التحويل، ثم راجع بياناته قبل استخدامه.',
        tab: 'products',
        permission: 'products.view',
      },
      {
        title: 'أضف العملاء',
        description: 'احفظ بيانات التواصل والبيانات التجارية لتسهيل ربطها بأوامر البيع والفواتير.',
        tab: 'customers',
        permission: 'customers.view',
      },
      {
        title: 'أضف الموردين',
        description: 'سجّل بيانات الموردين لتسهيل ربطهم بأوامر الشراء ومستندات التوريد.',
        tab: 'suppliers',
        permission: 'suppliers.view',
      },
      {
        title: 'تحقق من المستودعات والفروع',
        description: 'تأكد من اختيار الفرع والمستودع الصحيحين قبل إدخال أو صرف المخزون.',
        tab: 'warehouses',
        permission: 'warehouses.view',
      },
    ],
  },
  {
    id: 'sales',
    title: 'المبيعات ونقاط البيع',
    summary: 'أنشئ طلبات العملاء أو نفّذ البيع المباشر، ثم تابع الفواتير والتحصيل.',
    icon: ShoppingCart,
    steps: [
      {
        title: 'إعداد عرض سعر للعميل',
        description: 'أنشئ عرضًا واربطه بالعميل والمنتجات، ثم تابع حالته قبل تحويله إلى طلب عند الحاجة.',
        tab: 'sales-quotations',
        permission: 'sales_quotations.view',
      },
      {
        title: 'إنشاء أمر بيع',
        description: 'اختر العميل والمنتجات والكميات والوحدات والأسعار، ثم احفظ الأمر وتابع حالته من قائمة أوامر البيع.',
        tab: 'sales-orders',
        permission: 'sales_orders.view',
      },
      {
        title: 'إعداد جلسة نقطة البيع',
        description: 'افتح جلسة نقطة البيع أو تحقق من وجود جلسة مفتوحة قبل الانتقال إلى شاشة البيع.',
        tab: 'pos-sessions',
        permission: 'pos.view',
        module: 'pos',
      },
      {
        title: 'البيع المباشر عبر POS',
        description: 'تأكد من وجود جلسة صندوق مفتوحة، أضف المنتجات إلى السلة، راجع الوحدة والكمية والسعر، ثم اختر طريقة الدفع وأكمل البيع.',
        tab: 'pos-terminal',
        permission: 'pos.operate',
        module: 'pos',
      },
      {
        title: 'مراجعة الفواتير والمدفوعات',
        description: 'تحقق من إجمالي الفاتورة وحالتها والمدفوع والمتبقي، وسجّل التحصيل في الشاشة المناسبة.',
        tab: 'invoices',
        permission: 'invoices.view',
      },
      {
        title: 'معالجة المرتجعات',
        description: 'راجع الفاتورة الأصلية والكميات المرتجعة قبل حفظ العملية، ثم تحقق من أثرها على المخزون والحساب.',
        tab: 'returns',
        permission: 'invoices.view',
      },
    ],
  },
  {
    id: 'purchasing',
    title: 'المشتريات والاستلام',
    summary: 'تابع دورة التوريد من طلب الاحتياج إلى استلام البضاعة.',
    icon: ShoppingBag,
    steps: [
      {
        title: 'تسجيل الاحتياج أو طلب عروض الأسعار',
        description: 'استخدم طلبات الشراء لتوثيق الاحتياج، وطلبات عروض الأسعار لمقارنة عروض الموردين عند توفر هذه الدورة.',
        tab: 'purchase-requests',
        permission: 'purchase_requests.view',
        module: 'purchasing',
      },
      {
        title: 'مقارنة عروض الموردين',
        description: 'أنشئ طلب عرض سعر وتابع العروض المستلمة قبل اختيار المورد المناسب.',
        tab: 'rfqs',
        permission: 'rfqs.view',
        module: 'purchasing',
      },
      {
        title: 'إنشاء أمر شراء',
        description: 'حدد المورد والمنتجات والكميات والوحدات وشروط الدفع، ثم راجع الأمر قبل إرساله أو اعتماده.',
        tab: 'purchase-orders',
        permission: 'purchase_orders.view',
      },
      {
        title: 'متابعة الطلبات الواردة',
        description: 'افتح الطلبات الواردة لمراجعة الطلبات التي أرسلها شركاء شبكة الأعمال واتخاذ الإجراء المناسب.',
        tab: 'incoming-purchase-orders',
        permission: 'purchase_orders.view',
      },
      {
        title: 'تسجيل استلام البضاعة',
        description: 'طابق الكميات المستلمة مع المستندات، وانتبه للدفعات وتواريخ الانتهاء قبل اعتماد الاستلام.',
        tab: 'goods-receipts',
        permission: 'goods_receipts.view',
      },
    ],
  },
  {
    id: 'inventory',
    title: 'المخزون والمستودعات',
    summary: 'تابع الرصيد والحركة بين المستودعات، وسجّل التعديلات بمستند واضح.',
    icon: Warehouse,
    steps: [
      {
        title: 'مراجعة المنتجات والأرصدة',
        description: 'استخدم شاشة المنتجات والمستودعات لمراجعة بيانات الأصناف والأرصدة المتاحة.',
        tab: 'products',
        permission: 'products.view',
      },
      {
        title: 'تحويل المخزون',
        description: 'استخدم إذن التحويل لتوثيق نقل المنتجات بين المستودعات ومراجعة حالته.',
        tab: 'stock-transfers',
        permission: 'stock_transfers.view',
      },
      {
        title: 'تسوية الجرد',
        description: 'وثّق فروقات الجرد في شاشة التسويات مع سبب واضح قبل اعتمادها.',
        tab: 'stock-adjustments',
        permission: 'stock_adjustments.view',
      },
      {
        title: 'تسليم البضاعة',
        description: 'أنشئ مذكرة تسليم مرتبطة بالطلب عند تجهيز البضاعة للتسليم، ثم تابع حالتها.',
        tab: 'delivery-notes',
        permission: 'delivery_notes.view',
      },
      {
        title: 'مراجعة المستندات',
        description: 'ارجع إلى المستندات المرتبطة بالحركة عند الحاجة إلى تتبع مصدرها أو مراجعتها.',
        tab: 'documents',
        permission: 'documents.view',
      },
    ],
  },
  {
    id: 'finance',
    title: 'المالية والمحاسبة',
    summary: 'سجّل الحركات المالية في المستندات المخصصة لها، ثم راجع أثرها وتقاريرها.',
    icon: Calculator,
    steps: [
      {
        title: 'متابعة القبض والصرف',
        description: 'سجّل المقبوضات والمدفوعات في سنداتها، واربطها بالطرف أو المستند المناسب.',
        tab: 'payments',
        permission: 'payments.view',
      },
      {
        title: 'إدارة المصروفات',
        description: 'سجّل المصروف مع تاريخه وتصنيفه والحساب المرتبط به، واحتفظ بمستنده المؤيد.',
        tab: 'expenses',
        permission: 'expenses.view',
      },
      {
        title: 'مراجعة الحسابات والقيود',
        description: 'استخدم شجرة الحسابات والقيود اليومية لمراجعة الترحيلات والأرصدة وفق صلاحياتك.',
        tab: 'accounts',
        permission: 'accounts.view',
      },
      {
        title: 'متابعة القيود اليومية',
        description: 'راجع تفاصيل القيود وتواريخها وحساباتها قبل اعتمادها أو متابعة أثرها.',
        tab: 'journal-entries',
        permission: 'journal_entries.view',
      },
      {
        title: 'استخراج التقارير',
        description: 'حدد التقرير والفترة المطلوبة، ثم راجع نطاق البيانات قبل التصدير أو الطباعة.',
        tab: 'reports',
        permission: 'reports.view_financial',
      },
    ],
  },
  {
    id: 'treasury',
    title: 'الخزينة والبنوك',
    summary: 'تابع النقدية والحركات البنكية والورديات والتسويات من الشاشات المالية المخصصة.',
    icon: CreditCard,
    steps: [
      {
        title: 'إدارة الصناديق والورديات',
        description: 'راجع الصندوق والوردية النشطة قبل تسجيل عمليات النقدية، ثم طابق الرصيد عند الإغلاق.',
        tab: 'cash-registers',
        permission: 'cash_registers.view',
      },
      {
        title: 'إدارة الحسابات البنكية',
        description: 'أضف الحساب البنكي وراجع بياناته قبل تسجيل الحركات المرتبطة به.',
        tab: 'bank-accounts',
        permission: 'bank_accounts.view',
      },
      {
        title: 'الحركات والشيكات والتسوية البنكية',
        description: 'سجل الحركات البنكية، تابع الشيكات، ثم طابق كشف البنك مع السجلات في النظام.',
        tab: 'bank-transactions',
        permission: 'bank_transactions.view',
      },
      {
        title: 'متابعة ورديات الصناديق',
        description: 'راجع الورديات وحركات الصندوق المرتبطة بها.',
        tab: 'cash-shifts',
        permission: 'cash_registers.view',
      },
      {
        title: 'مراجعة الحركات المالية',
        description: 'استخدم لوحة الخزينة لمراجعة ملخصات البنوك والصناديق وفق صلاحيتك.',
        tab: 'treasury-dashboard',
        permission: 'financial_reports.view',
      },
    ],
  },
  {
    id: 'approvals',
    title: 'الموافقات والميزانيات',
    summary: 'تابع المعاملات التي تتطلب اعتمادًا، وراقب الميزانيات ومراكز التكلفة عند تفعيلها.',
    icon: ClipboardList,
    steps: [
      {
        title: 'متابعة طلبات الاعتماد',
        description: 'افتح مركز الموافقات لمراجعة الطلبات المسندة إليك، واتخذ الإجراء مع إدخال الملاحظات المطلوبة.',
        tab: 'approvals',
        permission: 'approvals.view',
      },
      {
        title: 'إعداد مسارات الموافقة',
        description: 'يُعد المشرف مسارات الاعتماد المناسبة للوثائق والأدوار قبل بدء استخدامها.',
        tab: 'approval-workflows',
        permission: 'approvals.workflows_manage',
      },
      {
        title: 'مراجعة الميزانيات ومراكز التكلفة',
        description: 'أنشئ الميزانية ومراكز التكلفة المطلوبة، ثم راجع المصروفات مقابل الخطة.',
        tab: 'budgets',
        permission: 'budgeting.view',
        module: 'budgeting',
      },
      {
        title: 'متابعة مراكز التكلفة',
        description: 'استخدم مراكز التكلفة لتصنيف المصروفات ومراجعة نتائجها.',
        tab: 'cost-centers',
        permission: 'cost_centers.view',
        module: 'cost_centers',
      },
    ],
  },
  {
    id: 'pharmacy',
    title: 'السلامة الدوائية',
    summary: 'استخدم فحص التداخلات والتنبيهات كجزء من مراجعة البيع الدوائي.',
    icon: Pill,
    steps: [
      {
        title: 'مراجعة قواعد السلامة والفحوصات',
        description: 'راجع التنبيهات وسجل الفحوصات والأسماء غير المحلولة، ولا تتجاوز تنبيهًا إلا حسب سياسة المنشأة وصلاحيتك.',
        tab: 'pharma-safety',
        permission: 'pharma.view',
        module: 'pharma_safety',
      },
      {
        title: 'إكمال بيانات المريض والوصفة عند الحاجة',
        description: 'إذا كانت الوصفة مسجلة ومتاحة للاختيار، حدد العميل والوصفة في شاشة POS قبل إتمام البيع. إذا لم تظهر، راجع مسؤول النظام.',
        tab: 'pos-terminal',
        permission: 'pos.operate',
        module: 'pos',
      },
      {
        title: 'التعامل مع نتيجة الفحص',
        description: 'اقرأ تفاصيل التنبيه وتأكد من المنتج والكمية والمريض قبل المتابعة. بعض التنبيهات قد تمنع إتمام البيع.',
        tab: 'pos-terminal',
        permission: 'pos.operate',
        module: 'pos',
      },
    ],
  },
  {
    id: 'relationships',
    title: 'العملاء المحتملون وشبكة B2B',
    summary: 'تابع فرص البيع والأنشطة، وتواصل مع الشركات عبر سوق الأعمال عند تفعيل الوحدة.',
    icon: Users,
    steps: [
      {
        title: 'تسجيل العملاء المحتملين والفرص',
        description: 'أدخل بيانات العميل المحتمل، ثم تابع الفرصة والأنشطة المرتبطة بها.',
        tab: 'crm-leads',
        permission: 'crm.leads.view',
        module: 'crm',
      },
      {
        title: 'متابعة الفرص والأنشطة',
        description: 'حدّث مراحل الفرص وسجّل المكالمات والاجتماعات والمهام المرتبطة بالعملاء.',
        tab: 'crm-opportunities',
        permission: 'crm.opportunities.view',
        module: 'crm',
      },
      {
        title: 'استخدام سوق B2B',
        description: 'راجع المنتجات والعروض المتاحة من الشركات الأخرى، وتأكد من بيانات الطرف وشروط العملية قبل الطلب.',
        tab: 'b2b',
      },
      {
        title: 'تسجيل أنشطة CRM',
        description: 'دوّن المهام والاجتماعات والمتابعات حتى يبقى سجل التواصل مع العميل محدثًا.',
        tab: 'crm-activities',
        permission: 'crm.activities.view',
        module: 'crm',
      },
    ],
  },
  {
    id: 'people-assets',
    title: 'الموارد البشرية والأصول',
    summary: 'إدارة الموظفين والأصول والعهد متاحة للمستخدمين المخولين.',
    icon: Users,
    steps: [
      {
        title: 'إدارة بيانات الموظفين',
        description: 'استخدم شاشة الموارد البشرية لإدارة سجلات الموظفين بحسب إجراءات المنشأة.',
        tab: 'hr',
        permission: 'employees.view',
      },
      {
        title: 'متابعة الأصول الثابتة',
        description: 'سجّل الأصول وراجع بياناتها وحركتها من شاشة الأصول الثابتة.',
        tab: 'fixed-assets',
        permission: 'fixed_assets.view',
      },
      {
        title: 'إدارة العهد والسلف',
        description: 'وثّق العهد والسلف والجهة أو الموظف المسؤول، وتابع التسوية.',
        tab: 'custody-advances',
        permission: 'custody.read',
      },
    ],
  },
  {
    id: 'specialized',
    title: 'التصنيع والمشاريع والخدمات',
    summary: 'تظهر هذه الوحدات عند تفعيلها، وتساعد على إدارة العمليات المتخصصة.',
    icon: Factory,
    steps: [
      {
        title: 'التصنيع وضبط الجودة',
        description: 'جهّز قوائم المواد ومراكز العمل قبل إنشاء أوامر الإنتاج، ثم سجل فحوصات الجودة.',
        tab: 'mfg-orders',
        permission: 'manufacturing.view',
        module: 'manufacturing',
      },
      {
        title: 'إعداد قوائم المواد ومراكز العمل',
        description: 'راجع قوائم المواد ومراكز العمل قبل تخطيط أو تنفيذ الإنتاج.',
        tab: 'mfg-boms',
        permission: 'manufacturing.view',
        module: 'manufacturing',
      },
      {
        title: 'المشاريع والمواد',
        description: 'تابع المشروع ومستخلصاته ومقاولي الباطن، وسجّل مواد الموقع من الشاشات المخصصة.',
        tab: 'projects-list',
        permission: 'projects.view',
        module: 'projects_contracting',
      },
      {
        title: 'عقود الخدمات وأوامر العمل',
        description: 'راجع عقد الخدمة قبل تسجيل أمر العمل، ثم حدّث حالة التنفيذ حسب الإجراءات المتبعة.',
        tab: 'services-contracts',
        permission: 'services.view',
        module: 'services',
      },
      {
        title: 'متابعة أوامر العمل',
        description: 'افتح أمر العمل لمتابعة تفاصيل التنفيذ والتحديثات المرتبطة به.',
        tab: 'services-work-orders',
        permission: 'services.view',
        module: 'services',
      },
    ],
  },
];

interface UserGuidePageProps {
  onNavigate?: (tab: string) => void;
}

export const UserGuidePage: FC<UserGuidePageProps> = ({ onNavigate }) => {
  const [query, setQuery] = useState('');
  const [openSection, setOpenSection] = useState('start');
  const { hasPermission, hasModule, isOwner } = useAuth();

  const visibleSections = useMemo(() => {
    const normalizedQuery = query.trim();
    return guideSections
      .map((section) => ({
        ...section,
        steps: section.steps.filter((step) =>
          matchesSearchQuery(
            normalizedQuery,
            `${section.title} ${section.summary} ${step.title} ${step.description}`
          )
        ),
      }))
      .filter((section) => section.steps.length > 0);
  }, [query]);

  const canOpenStep = (step: GuideStep) => {
    if (!step.tab || !onNavigate) return false;
    if (step.module && !hasModule(step.module)) return false;
    if (step.permission && !isOwner && !hasPermission(step.permission)) return false;
    return true;
  };

  return (
    <div dir="rtl" className="space-y-6 pb-8">
      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-700 via-emerald-600 to-teal-600 p-6 text-white shadow-lg md:p-9">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-3xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold">
              <BookOpen className="h-4 w-4" />
              دليل المستخدم
            </div>
            <h1 className="text-2xl font-black md:text-3xl">كيف تستخدم PharmaCore؟</h1>
            <p className="mt-3 text-sm leading-7 text-emerald-50 md:text-base">
              خطوات عملية للبدء وإدارة المبيعات والمشتريات والمخزون والمالية.
              تظهر الشاشات المتاحة بحسب وحدات منشأتك وصلاحيات حسابك.
            </p>
          </div>
          <div className="hidden h-24 w-24 shrink-0 items-center justify-center rounded-3xl bg-white/15 md:flex">
            <ClipboardList className="h-12 w-12" />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
        <label htmlFor="user-guide-search" className="mb-2 block text-sm font-bold text-slate-800">
          ابحث في الدليل
        </label>
        <div className="relative">
          <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            id="user-guide-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="مثال: فاتورة، مورد، وصفة، مخزون..."
            className="w-full rounded-xl border border-slate-300 py-3 pl-4 pr-10 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
          />
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'جهّز بيانات المنشأة', icon: Building2, tab: 'settings', permission: 'companies.view' },
          { label: 'أضف منتجاتك', icon: Boxes, tab: 'products', permission: 'products.view' },
          { label: 'ابدأ البيع', icon: ShoppingCart, tab: 'sales-orders', permission: 'sales_orders.view' },
          { label: 'تابع المخزون', icon: Warehouse, tab: 'warehouses', permission: 'warehouses.view' },
        ].map((item) => {
          const Icon = item.icon;
          const allowed = onNavigate && (isOwner || hasPermission(item.permission));
          const contents = (
            <>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <Icon className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1 text-sm font-bold text-slate-800">{item.label}</span>
              <ArrowUpRight className="h-4 w-4 text-emerald-600" />
            </>
          );
          return onNavigate ? (
            <button
              key={item.tab}
              type="button"
              onClick={() => allowed && onNavigate(item.tab)}
              disabled={!allowed}
              className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-right shadow-sm transition hover:border-emerald-300 hover:bg-emerald-50 disabled:cursor-default disabled:hover:border-slate-200 disabled:hover:bg-white"
            >
              {contents}
            </button>
          ) : (
            <Link
              key={item.tab}
              to="/login"
              className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-right shadow-sm transition hover:border-emerald-300 hover:bg-emerald-50"
            >
              {contents}
            </Link>
          );
        })}
      </section>

      <div className="space-y-3">
        {visibleSections.map((section) => {
          const Icon = section.icon;
          const isOpen = Boolean(query.trim()) || openSection === section.id;
          return (
            <section key={section.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <button
                type="button"
                aria-expanded={isOpen}
                disabled={Boolean(query.trim())}
                onClick={() => setOpenSection(isOpen ? '' : section.id)}
                className="flex w-full items-center gap-3 p-4 text-right transition hover:bg-slate-50 disabled:cursor-default md:p-5"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-black text-slate-900">{section.title}</span>
                  <span className="mt-1 block text-xs leading-6 text-slate-500">{section.summary}</span>
                </span>
                <ChevronDown className={`h-5 w-5 shrink-0 text-slate-400 transition ${isOpen ? 'rotate-180' : ''}`} />
              </button>

              {isOpen && (
                <div className="divide-y divide-slate-100 border-t border-slate-100 px-4 md:px-5">
                  {section.steps.map((step) => {
                    const canOpen = canOpenStep(step);
                    return (
                      <article key={step.title} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex gap-3">
                          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                            <span className="text-xs font-black">✓</span>
                          </span>
                          <div>
                            <h3 className="text-sm font-bold text-slate-800">{step.title}</h3>
                            <p className="mt-1 text-sm leading-7 text-slate-600">{step.description}</p>
                          </div>
                        </div>
                        {canOpen ? (
                          <button
                            type="button"
                            onClick={() => onNavigate?.(step.tab!)}
                            className="shrink-0 self-start rounded-lg px-3 py-2 text-xs font-bold text-emerald-700 transition hover:bg-emerald-50"
                          >
                            افتح الشاشة
                          </button>
                        ) : !onNavigate && step.tab ? (
                          <Link
                            to="/login"
                            className="shrink-0 self-start rounded-lg px-3 py-2 text-xs font-bold text-emerald-700 transition hover:bg-emerald-50"
                          >
                            سجّل الدخول للوصول
                          </Link>
                        ) : null}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
        {visibleSections.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center">
            <Search className="mx-auto h-7 w-7 text-slate-400" />
            <p className="mt-3 text-sm font-bold text-slate-700">ما لقينا نتيجة لهذا البحث</p>
            <p className="mt-1 text-xs text-slate-500">جرّب كلمة أقصر أو ابحث عن اسم الشاشة.</p>
          </div>
        )}
      </div>

      <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4 md:p-5">
        <div className="flex gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <div>
            <h2 className="text-sm font-black text-amber-900">نصائح مهمة</h2>
            <ul className="mt-2 list-inside list-disc space-y-1 text-sm leading-7 text-amber-900/90">
              <li>تأكد من الفرع والمستودع والعملة قبل حفظ المستند.</li>
              <li>راجع الكمية والوحدة والسعر والخصم قبل اعتماد البيع أو الشراء.</li>
              <li>لا تشارك كلمة المرور، واطلب من المشرف منحك الصلاحية اللازمة بدل استخدام حساب شخص آخر.</li>
              <li>إذا لم تظهر لك شاشة، فقد تكون الوحدة غير مفعّلة أو لا تملك صلاحيتها.</li>
              <li>بيانات ملف المريض والوصفة تتطلب تفعيل ميزة الصرف الآمن ومنح صلاحياتها من مسؤول النظام.</li>
              <li>يجب أن تكون الوصفة مسجلة في النظام مسبقًا حتى يمكن اختيارها عند البيع.</li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
};
