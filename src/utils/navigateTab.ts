// utils/navigateTab.ts
export function navigateTab(
  tab: string,
  extra?: { projectId?: string; budgetId?: string; purchaseRequestId?: string; rfqId?: string; quotationId?: string }
) {
  window.dispatchEvent(
    new CustomEvent('onix:navigate-tab', { detail: { tab, ...extra } })
  );
}