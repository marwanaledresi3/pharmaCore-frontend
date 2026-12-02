# تعديلات دمج التوزيع في PaymentsPage و InvoicesPage

## ═══════════════════════════════════════════════════════════
## 1) PaymentsPage.tsx — إضافة زر "توزيع" لكل سند مؤكد
## ═══════════════════════════════════════════════════════════

### 1.1) إضافة الاستيرادات (في أعلى الملف، بعد الاستيرادات الموجودة)

```typescript
// أضف بعد السطر 35 (بعد استيراد BankAccountSelect):
import { ArrowRightLeft } from 'lucide-react';
import { AllocatePaymentModal } from './paymentGroups/AllocatePaymentModal';
```

> ملاحظة: `ArrowRightLeft` يمكن إضافتها لقائمة استيراد `lucide-react` الموجودة في الأعلى.

### 1.2) إضافة State (بعد السطر 79 تقريباً، بعد `formError`)

```typescript
  // Allocate Modal
  const [allocatePayment, setAllocatePayment] = useState<any>(null);
```

### 1.3) إضافة زر "توزيع" في عمود الإجراءات

**الموقع**: داخل `<tr>` للسندات، في الخلية `<td className="py-3.5 px-3 text-left">`،
**بعد** زر "ترحيل" وأي أزرار أخرى، **قبل** `</div>` الذي يغلق `flex items-center justify-end gap-1`

**أضف هذا الكود**:

```tsx
{status === 'confirmed' &&
  Number(p.amount) - Number(p.allocated_amount || 0) > 0.005 && (
  <button
    type="button"
    disabled={actionLoading}
    onClick={() => setAllocatePayment(p)}
    title="توزيع على فواتير"
    className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg"
  >
    <ArrowRightLeft className="w-3.5 h-3.5" />
  </button>
)}
```

### 1.4) إضافة عمود "الموزع" (اختياري — لعرض الرصيد غير الموزع)

**في رأس الجدول** (`<thead>`)، بعد `<th>المبلغ</th>`:

```tsx
<th className="py-3 px-3 text-center">الموزع / المتبقي</th>
```

**في الخلايا** (`<tbody>`), بعد خلية المبلغ:

```tsx
<td className="py-3.5 px-3 text-center text-[10px] font-mono">
  <div className="text-slate-600">{Number(p.allocated_amount || 0).toLocaleString()}</div>
  <div className="text-rose-600">
    {(Number(p.amount) - Number(p.allocated_amount || 0)).toLocaleString()}
  </div>
</td>
```

### 1.5) إضافة النافذة في نهاية الصفحة

**الموقع**: قبل `</div>` الأخير الذي يغلق الصفحة (بعد `<Modal isOpen={isPrintOpen}.../>`)

```tsx
<AllocatePaymentModal
  isOpen={!!allocatePayment}
  onClose={() => setAllocatePayment(null)}
  payment={allocatePayment ? {
    id: allocatePayment.id,
    voucher_number: allocatePayment.voucher_number || '',
    amount: Number(allocatePayment.amount),
    allocated_amount: Number(allocatePayment.allocated_amount || 0),
    payment_type: allocatePayment.payment_type,
    customer_id: allocatePayment.customer_id,
    supplier_id: allocatePayment.supplier_id,
    currency_code: allocatePayment.currency_code,
  } : {
    id: '', voucher_number: '', amount: 0, allocated_amount: 0, payment_type: ''
  }}
  onAllocated={() => {
    loadData();
    setAllocatePayment(null);
  }}
/>
```

---

## ═══════════════════════════════════════════════════════════
## 2) InvoicesPage.tsx — إضافة زر "عرض التوزيعات" في نافذة التفاصيل
## ═══════════════════════════════════════════════════════════

### 2.1) إضافة الاستيرادات (في أعلى الملف)

```typescript
// بعد السطر 18 (بعد استيراد downloadInvoicePdf):
import { InvoiceAllocationsModal } from './paymentGroups/InvoiceAllocationsModal';
import { ArrowRightLeft as AllocationsIcon } from 'lucide-react';
```

> يمكن دمج `ArrowRightLeft` في قائمة الاستيراد الموجودة في السطر 2-5.

### 2.2) إضافة State (بعد السطر 66 تقريباً، بعد `isPrintOpen`)

```typescript
  const [isAllocationsOpen, setIsAllocationsOpen] = useState(false);
```

### 2.3) إضافة زر "عرض التوزيعات" في نافذة التفاصيل

**الموقع**: داخل `<Modal isOpen={isDetailsOpen}...>` → في قسم الأزرار السفلية،
**بعد** زر "تسجيل دفعة" (السطر 491-493)

**أضف هذا الكود** قبل زر "إلغاء الفاتورة":

```tsx
{selectedInvoice.status !== 'cancelled' && Number(selectedInvoice.paid_amount || 0) > 0 && (
  <button
    onClick={() => {
      setIsDetailsOpen(false);
      setIsAllocationsOpen(true);
    }}
    className="px-3 py-1.5 text-[11px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-lg hover:bg-indigo-100 flex items-center gap-1"
  >
    <AllocationsIcon className="w-3.5 h-3.5" />
    عرض التوزيعات
  </button>
)}
```

### 2.4) إضافة النافذة في نهاية الصفحة

**الموقع**: بعد `<PrintPreviewModal ... />` وقبل `</div>` الأخير

```tsx
<InvoiceAllocationsModal
  isOpen={isAllocationsOpen}
  onClose={() => setIsAllocationsOpen(false)}
  invoice={selectedInvoice ? {
    id: selectedInvoice.id,
    invoice_number: selectedInvoice.invoice_number,
    invoice_type: selectedInvoice.invoice_type,
    total: Number(selectedInvoice.total || 0),
    paid_amount: Number(selectedInvoice.paid_amount || 0),
    status: selectedInvoice.status,
    currency_code: (selectedInvoice as any).currency_code,
  } : null}
  onReversed={() => {
    // إعادة تحميل الفواتير لتحديث paid_amount
    loadInvoices(pagination.page);
    // إعادة تحميل تفاصيل الفاتورة الحالية إن لزم
    if (selectedInvoice) {
      invoicesApi.getOne(selectedInvoice.id).then(setSelectedInvoice).catch(() => {});
    }
  }}
/>
```

---

## ═══════════════════════════════════════════════════════════
## 3) تحديث types Payment (إن لزم)
## ═══════════════════════════════════════════════════════════

في ملف الـ types الخاص بـ Payment (غالباً `src/types/index.ts`)،
أضف الحقول الجديدة على واجهة `Payment`:

```typescript
export interface Payment {
  // ... الحقول الموجودة ...
  allocated_amount?: number;        // جديد
  payment_group_id?: string | null; // جديد
}
```

---

## ═══════════════════════════════════════════════════════════
## 4) تحديث paymentsApi.ts (توسيع method)
## ═══════════════════════════════════════════════════════════

في `src/api/paymentsApi.ts`:

**السطر 23** — وسّع `method`:
```typescript
// قبل
method?: 'cash' | 'bank' | 'cheque';
// بعد
method?: 'cash' | 'bank' | 'cheque' | 'card' | 'wallet' | 'credit_balance';
```

**السطر 45** — نفس الشيء في `list`:
```typescript
method?: 'cash' | 'bank' | 'cheque' | 'card' | 'wallet' | 'credit_balance';
```

**السطر 129** — في `refund`:
```typescript
method?: 'cash' | 'bank' | 'cheque' | 'card' | 'wallet' | 'credit_balance';
```

---

## ═══════════════════════════════════════════════════════════
## ملخص التغييرات
## ═══════════════════════════════════════════════════════════

| الملف | التغيير | عدد الأسطر |
|------|---------|-----------|
| `PaymentsPage.tsx` | استيراد + state + زر + عمود + نافذة | ~25 سطر |
| `InvoicesPage.tsx` | استيراد + state + زر + نافذة | ~20 سطر |
| `types/index.ts` | حقلان على Payment | ~2 سطر |
| `api/paymentsApi.ts` | توسيع method (3 أماكن) | ~3 سطر |
| **جديد** `InvoiceAllocationsModal.tsx` | مكون كامل | ملف جديد |
| **موجود** `AllocatePaymentModal.tsx` | مكون كامل (أنشأناه سابقاً) | موجود |

---

## ✅ النتيجة النهائية

### في صفحة المدفوعات (`PaymentsPage`):
- كل سند مؤكد له رصيد غير موزع → يظهر زر **"توزيع"** (أيقونة ArrowRightLeft)
- النقر يفتح نافذة `AllocatePaymentModal`:
  - توزيع تلقائي FIFO
  - توزيع يدوي على فاتورة محددة
- عمود جديد يعرض: الموزع / المتبقي

### في صفحة الفواتير (`InvoicesPage`):
- في نافذة تفاصيل الفاتورة، زر **"عرض التوزيعات"** (إذا كان paid_amount > 0)
- النقر يفتح نافذة `InvoiceAllocationsModal`:
  - جدول بكل التوزيعات النشطة
  - زر عكس كل توزيع نشط
  - ملخص: الإجمالي / المسدد / المتبقي
  - عند العكس → تُحدّث الفاتورة تلقائياً
