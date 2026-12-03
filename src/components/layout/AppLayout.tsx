import React, { useState, useEffect } from 'react';
import { Navbar } from './Navbar';
import { Sidebar } from './Sidebar';

// Pages
import { DashboardPage } from '../../pages/DashboardPage';
import { SalesOrdersPage } from '../../pages/SalesOrdersPage';
import { PurchaseOrdersPage } from '../../pages/purchaseOrders/PurchaseOrdersPage';
import { IncomingPurchaseOrdersPage } from '../../pages/IncomingPurchaseOrdersPage';
import { InvoicesPage } from '../../pages/InvoicesPage';
import { CustomersPage } from '../../pages/CustomersPage';
import { SuppliersPage } from '../../pages/SuppliersPage';
import { ProductsPage } from '../../pages/ProductsPage';
import { WarehousesPage } from '../../pages/WarehousesPage';
import { PaymentsPage } from '../../pages/PaymentsPage';
import { PaymentGroupsPage } from '../../pages/paymentGroups/PaymentGroupsPage';
import { ExpensesPage } from '../../pages/ExpensesPage1';
import { ReturnsPage } from '../../pages/ReturnsPage';
import { AccountsPage } from '../../pages/AccountsPage';
import { JournalEntriesPage } from '../../pages/JournalEntriesPage';
import { CostCentersPage } from '../../pages/CostCentersPage';
import { FiscalPeriodsPage } from '../../pages/FiscalPeriodsPage';
import { CurrenciesPage } from '../../pages/CurrenciesPage';
import { ReportsPage } from '../../pages/reports/ReportsPage';
import { B2BMarketplacePage } from '../../pages/B2BMarketplacePage';
import { UsersPage } from '../../pages/UsersPage';
import { SettingsLayout } from '../../pages/settings/SettingsLayout';
import { BranchesPage } from '../../pages/BranchesPage';
import { DocumentsPage } from '../../pages/DocumentsPage';
import { StockTransfersPage } from '../../pages/StockTransfersPage';
import { StockAdjustmentsPage } from '../../pages/StockAdjustmentsPage';
import { DeliveryNotesPage } from '../../pages/DeliveryNotesPage';
import { GoodsReceiptsPage } from '../../pages/GoodsReceiptsPage';
import { CashRegistersPage } from '../../pages/CashRegistersPage';
import { CashRegisterStatementPage } from '../../pages/CashRegisterStatementPage';

import { HRPage } from '../../pages/hr/HRPage';
import { FixedAssetsPage } from '../../pages/fixedAssets/FixedAssetsPage';
import { CustodyAdvancesPage } from '../../pages/custody/CustodyAdvancesPage';

import { TreasuryDashboardPage } from '../../pages/treasury/TreasuryDashboardPage';
import { BankAccountsPage } from '../../pages/treasury/BankAccountsPage';
import { CashShiftsPage } from '../../pages/treasury/CashShiftsPage';
import { BankTransactionsPage } from '../../pages/treasury/BankTransactionsPage';
import ChequesPage from '../../pages/treasury/ChequesPage';
import { BankReconciliationsPage } from '../../pages/treasury/BankReconciliationsPage';

import { ApprovalsCenterPage } from '../../pages/approvals/ApprovalsCenterPage';
import { ApprovalWorkflowsPage } from '../../pages/approvals/ApprovalWorkflowsPage';

import { ProductionOrdersPage } from '../../pages/manufacturing/ProductionOrdersPage';
import { BomsPage } from '../../pages/manufacturing/BomsPage';
import { WorkCentersPage } from '../../pages/manufacturing/WorkCentersPage';
import { QualityInspectionsPage } from '../../pages/manufacturing/QualityInspectionsPage';

import { ProjectsPage } from '../../pages/projects/ProjectsPage';
import { ProjectDetailPage } from '../../pages/projects/ProjectDetailPage';
import { ProgressClaimsPage } from '../../pages/projects/ProgressClaimsPage';
import { SubcontractorsPage } from '../../pages/projects/SubcontractorsPage';
import { SiteMaterialsPage } from '../../pages/projects/SiteMaterialsPage';

import { ServiceContractsPage } from '../../pages/services/ServiceContractsPage';
import { WorkOrdersPage } from '../../pages/services/WorkOrdersPage';
import ExecutiveAnalyticsPage from '@/src/pages/ExecutiveAnalyticsPage';

import { PurchaseRequestsPage } from '../../pages/purchaseRequests/PurchaseRequestsPage';
import { RfqsPage } from '../../pages/rfqs/RfqsPage';
import { SalesQuotationsPage } from '../../pages/salesQuotations/SalesQuotationsPage';

import { LeadsPage } from '../../pages/crm/LeadsPage';
import { OpportunitiesPage } from '../../pages/crm/OpportunitiesPage';
import { ActivitiesPage } from '../../pages/crm/ActivitiesPage';
import { BudgetsPage } from '../../pages/budgets/BudgetsPage';
import { BudgetDetailPage } from '../../pages/budgets/BudgetDetailPage';
import { PosSessionsPage } from '../../pages/pos/PosSessionsPage';
import { PosTerminalPage } from '../../pages/pos/PosTerminalPage';
import { PharmaSafetyPage } from '../../pages/pharma/PharmaSafetyPage';
import { UserGuidePage } from '../../pages/UserGuidePage';

export const AppLayout: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);

 const [selectedBudgetId, setSelectedBudgetId] = useState<string | null>(null);

useEffect(() => {
  const handleNavigateTab = (event: Event) => {
    const customEvent = event as CustomEvent<{
      tab?: string;
      projectId?: string;
      purchaseRequestId?: string;
      rfqId?: string;
      quotationId?: string;
      budgetId?: string;          // ← جديد
    }>;
    const detail = customEvent.detail;
    if (!detail?.tab) return;

    if (detail.projectId) setSelectedProjectId(detail.projectId);

    // ↓↓↓ جديد: تفاصيل الميزانية ↓↓↓
    if (detail.budgetId) {
      setSelectedBudgetId(detail.budgetId);
    }

    if (detail.purchaseRequestId) sessionStorage.setItem('pending_purchase_request_id', detail.purchaseRequestId);
    if (detail.rfqId) sessionStorage.setItem('pending_rfq_id', detail.rfqId);
    if (detail.quotationId) sessionStorage.setItem('pending_quotation_id', detail.quotationId);

    if (detail.tab === 'prj-projects') {
      setActiveTab('projects-list');
    } else {
      setActiveTab(detail.tab);
    }
    setIsSidebarOpen(false);
  };
  window.addEventListener('onix:navigate-tab', handleNavigateTab);
  return () => window.removeEventListener('onix:navigate-tab', handleNavigateTab);
}, []);

  const renderActivePage = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardPage onNavigate={(tab) => setActiveTab(tab)} />;
      case 'user-guide':
        return (
          <UserGuidePage
            onNavigate={(tab) => {
              setActiveTab(tab);
              setIsSidebarOpen(false);
            }}
          />
        );
      case 'sales-orders':
        return <SalesOrdersPage />;
      case 'purchase-orders':
        return <PurchaseOrdersPage />;
      case 'incoming-purchase-orders':
        return <IncomingPurchaseOrdersPage />;
      case 'invoices':
        return <InvoicesPage />;
      case 'customers':
        return <CustomersPage />;
      case 'suppliers':
        return <SuppliersPage />;
      case 'products':
        return <ProductsPage />;
      case 'warehouses':
        return <WarehousesPage />;
      case 'payments':
        return <PaymentsPage />;
      case 'payment-groups':
        return <PaymentGroupsPage />;
      case 'cash-registers':
        return <CashRegistersPage />;
      case 'cash-statement':
        return <CashRegisterStatementPage />;

      // ── CRM + Budgeting + POS (2026-12-03) ──
      case 'crm-leads':
        return <LeadsPage />;
      case 'crm-opportunities':
        return <OpportunitiesPage />;
      case 'crm-activities':
        return <ActivitiesPage />;

      case 'budgets':
        return <BudgetsPage />;
      case 'budget-detail':
        return (
          <BudgetDetailPage
            budgetIdOverride={selectedBudgetId || undefined}
            onBack={() => setActiveTab('budgets')}
          />
        );

      case 'pos-sessions':
        return <PosSessionsPage />;
      case 'pos-terminal':
        return <PosTerminalPage />;
      case 'pharma-safety':
        return <PharmaSafetyPage />;

      case 'treasury-dashboard':
        return <TreasuryDashboardPage onNavigate={(tab) => setActiveTab(tab)} />;
      case 'bank-accounts':
        return <BankAccountsPage />;
      case 'cash-shifts':
        return <CashShiftsPage />;
      case 'bank-transactions':
        return <BankTransactionsPage />;
      case 'cheques':
        return <ChequesPage />;
      case 'bank-reconciliations':
        return <BankReconciliationsPage />;

      case 'approvals':
        return <ApprovalsCenterPage />;
      case 'approval-workflows':
        return <ApprovalWorkflowsPage />;

      case 'expenses':
        return <ExpensesPage />;
      case 'returns':
        return <ReturnsPage />;
      case 'accounts':
        return <AccountsPage />;
      case 'journal-entries':
        return <JournalEntriesPage />;
      case 'cost-centers':
        return <CostCentersPage />;
      case 'fiscal-periods':
        return <FiscalPeriodsPage />;
      case 'currencies':
        return <CurrenciesPage />;
      case 'reports':
        return <ReportsPage />;
      case 'documents':
        return <DocumentsPage />;
      case 'stock-transfers':
        return <StockTransfersPage />;
      case 'stock-adjustments':
        return <StockAdjustmentsPage />;
      case 'delivery-notes':
        return <DeliveryNotesPage />;
      case 'b2b':
        return <B2BMarketplacePage />;
      case 'goods-receipts':
        return <GoodsReceiptsPage />;
      case 'users':
        return <UsersPage />;
      case 'settings':
        return <SettingsLayout />;
      case 'hr':
        return <HRPage />;
      case 'fixed-assets':
        return <FixedAssetsPage />;
      case 'custody-advances':
        return <CustodyAdvancesPage />;
      case 'mfg-orders':
        return <ProductionOrdersPage />;
      case 'mfg-boms':
        return <BomsPage />;
      case 'mfg-work-centers':
        return <WorkCentersPage />;
      case 'mfg-qc':
        return <QualityInspectionsPage />;
      case 'projects-list':
        return <ProjectsPage />;
      case 'project-detail':
        return <ProjectDetailPage projectIdOverride={selectedProjectId || undefined} />;
      case 'projects-claims':
        return <ProgressClaimsPage />;
      case 'projects-subcontractors':
        return <SubcontractorsPage />;
      case 'projects-materials':
        return <SiteMaterialsPage />;
      case 'services-contracts':
        return <ServiceContractsPage />;
      case 'services-work-orders':
        return <WorkOrdersPage />;
      case 'executive-analytics':
        return <ExecutiveAnalyticsPage />;

      // ── دورة مستندات المبيعات والمشتريات (2026-12-02) ──
      case 'purchase-requests':
        return <PurchaseRequestsPage />;
      case 'rfqs':
        return <RfqsPage />;
      case 'sales-quotations':
        return <SalesQuotationsPage />;

      case 'branches':
        return <BranchesPage />;
      default:
        return <DashboardPage onNavigate={(tab) => setActiveTab(tab)} />;
    }
  };

  return (
    <div className="flex h-screen bg-slate-100 overflow-hidden font-sans" dir="rtl">
      {/* Sidebar (Desktop & Mobile) */}
      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          setIsSidebarOpen(false);
        }}
      />

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
        {/* Top Navbar */}
        <Navbar
          onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
          activeTab={activeTab}
        />

        {/* Scrollable Page Body */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">{renderActivePage()}</div>
        </main>
      </div>
    </div>
  );
};