import React, { useState, useMemo } from 'react';
import { Contract, ContractStatus, UserRole, AuthUser } from '../types';
import {
  Search,
  Printer,
  Edit,
  DollarSign,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Unlock,
  Copy,
  Archive,
  Eye,
  Users,
  Building,
  TrendingUp,
  Clock,
  ShieldCheck,
  QrCode,
  Filter,
  X,
  RotateCcw,
  CreditCard,
  User,
} from 'lucide-react';
import { formatAfghanNumericDate } from '../utils/jalaliDate';
import { useTranslation } from "../i18n";

interface ContractListProps {
  contracts: Contract[];
  userRole: UserRole;
  lang: 'dari' | 'en';
  currentUser?: AuthUser;
  onSelectContract: (contract: Contract) => void;
  onEditContract: (contract: Contract) => void;
  onPrintContract: (contract: Contract) => void;
  onOpenPaymentModal: (contract: Contract) => void;
  onUpdateStatus: (contractId: string, newStatus: ContractStatus, reason?: string) => void;
  onToggleLock: (contractId: string) => void;
  onDuplicateContract: (contract: Contract) => void;
  onVerifyContract?: (contract: Contract) => void;
}

export const ContractList: React.FC<ContractListProps> = ({
  contracts,
  userRole,
  lang,
  currentUser,
  onSelectContract,
  onEditContract,
  onPrintContract,
  onOpenPaymentModal,
  onUpdateStatus,
  onToggleLock,
  onDuplicateContract,
  onVerifyContract,
}) => {
  const isDari = lang === 'dari';
  const { t } = useTranslation(lang);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [projectFilter, setProjectFilter] = useState<string>('all');

  // Compute summary stats
  const totalContracts = contracts.length;
  const pendingContracts = contracts.filter(
    (c) => c.status === 'submitted' || c.status === 'under_review'
  ).length;
  const activeContracts = contracts.filter((c) => c.status === 'active' || c.status === 'approved').length;
  const totalValue = contracts.reduce((acc, c) => acc + (c.totalPrice || 0), 0);
  const totalPaid = contracts.reduce(
    (acc, c) => acc + (c.payments || []).reduce((pAcc, p) => pAcc + (p.amount || 0), 0),
    0
  );
  const totalRemaining = totalValue - totalPaid;

  // Dynamic list of unique projects from contracts
  const uniqueProjects = useMemo(() => {
    const map = new Map<string, { id: string; name: string; count: number }>();
    contracts.forEach((c) => {
      const pId = c.project?.id || 'unknown';
      const pName = c.project?.name || ((t('General_Project')));
      const existing = map.get(pId);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(pId, { id: pId, name: pName, count: 1 });
      }
    });
    return Array.from(map.values());
  }, [contracts, isDari]);

  // Status definitions with labels and counts
  const statusOptions = useMemo(
    () => [
      { value: 'all', labelFa: 'همه حالت‌ها', labelEn: 'All Statuses' },
      { value: 'active', labelFa: 'جاری و فعال', labelEn: 'Active' },
      { value: 'approved', labelFa: 'منظور شده', labelEn: 'Approved' },
      { value: 'submitted', labelFa: 'ثبت شده', labelEn: 'Submitted' },
      { value: 'under_review', labelFa: 'تحت بررسی', labelEn: 'Under Review' },
      { value: 'signed', labelFa: 'امضاء شده', labelEn: 'Signed' },
      { value: 'draft', labelFa: 'مسوده (Draft)', labelEn: 'Draft' },
      { value: 'completed', labelFa: 'تکمیل شده', labelEn: 'Completed' },
      { value: 'rejected', labelFa: 'رد شده', labelEn: 'Rejected' },
      { value: 'archived', labelFa: 'آرشیف شده', labelEn: 'Archived' },
      { value: 'cancelled', labelFa: 'فسخ شده', labelEn: 'Cancelled' },
    ],
    []
  );

  const getStatusCount = (status: string) => {
    if (status === 'all') return contracts.length;
    return contracts.filter((c) => c.status === status).length;
  };

  // Filter contracts by search query (serial number, buyer name, contract #, project, etc.) and status
  const filteredContracts = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    return contracts.filter((c) => {
      let matchesSearch = true;
      if (query) {
        const serial = (c.serialNumber || '').toLowerCase();
        const propSerial = (c.property?.serialNumber || '').toLowerCase();
        const buyerName = (c.buyer?.fullName || '').toLowerCase();
        const buyerFather = (c.buyer?.fatherName || '').toLowerCase();
        const buyerId = (c.buyer?.nationalId || '').toLowerCase();
        const buyerPhone = (c.buyer?.phone || '').toLowerCase();
        const contractNum = (c.contractNumber || '').toLowerCase();
        const aptNum = (c.property?.apartmentNumber || '').toLowerCase();
        const projName = (c.project?.name || '').toLowerCase();
        const statusText = (c.status || '').toLowerCase();
        const sellersMatch = c.sellers?.some((s) => (s.fullName || '').toLowerCase().includes(query));
        const buyersMatch = c.buyers?.some(
          (b) =>
            (b.fullName || '').toLowerCase().includes(query) ||
            (b.fatherName || '').toLowerCase().includes(query) ||
            (b.nationalId || '').toLowerCase().includes(query) ||
            (b.phone || '').toLowerCase().includes(query)
        );

        matchesSearch =
          serial.includes(query) ||
          propSerial.includes(query) ||
          buyerName.includes(query) ||
          buyerFather.includes(query) ||
          buyerId.includes(query) ||
          buyerPhone.includes(query) ||
          contractNum.includes(query) ||
          aptNum.includes(query) ||
          projName.includes(query) ||
          statusText.includes(query) ||
          Boolean(sellersMatch) ||
          Boolean(buyersMatch);
      }

      const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
      const matchesProject =
        projectFilter === 'all' || c.project?.id === projectFilter || c.project?.name === projectFilter;

      return matchesSearch && matchesStatus && matchesProject;
    });
  }, [contracts, searchTerm, statusFilter, projectFilter]);

  const getStatusBadge = (status: ContractStatus) => {
    switch (status) {
      case 'draft':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-300">
            {(t('Draft'))}
          </span>
        );
      case 'submitted':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-300">
            {(t('Submitted'))}
          </span>
        );
      case 'under_review':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-300">
            {(t('Under_Review'))}
          </span>
        );
      case 'approved':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-300">
            {(t('Approved'))}
          </span>
        );
      case 'signed':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-teal-100 text-teal-800 border border-teal-300">
            {(t('Signed'))}
          </span>
        );
      case 'active':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-700 text-white border border-emerald-800 shadow-xs">
            {(t('Active'))}
          </span>
        );
      case 'completed':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-800 border border-indigo-300">
            {(t('Completed'))}
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800 border border-rose-300">
            {(t('Rejected'))}
          </span>
        );
      case 'archived':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-200 text-slate-800">
            {(t('Archived'))}
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Role Visibility & Permission Indicator Banner */}
      {userRole === 'user' ? (
        <div className="bg-blue-50/90 border border-blue-200 text-blue-950 p-3.5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
              <User className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-blue-950">
                  {(t('My_Assigned_Contracts_Normal_U'))}
                </span>
                <span className="text-[10px] bg-blue-200/80 text-blue-900 font-extrabold px-2 py-0.5 rounded-full">
                  {currentUser?.name || ((t('Sales_User')))}
                </span>
              </div>
              <p className="text-xs text-blue-800 mt-0.5">
                {(isDari ? `بر اساس لایحه محرمانگی سیستم، تنها بیانه خط‌های ثبت‌شده توسط شما (${contracts.length} مورد) نمایش داده می‌شوند.` : `Showing only contracts created by or assigned to you (${contracts.length} records).`)}
              </p>
            </div>
          </div>
          <div className="text-left sm:text-right">
            <span className="inline-flex items-center gap-1 text-[11px] bg-white border border-blue-200 text-blue-800 font-bold px-2.5 py-1 rounded-lg">
              {contracts.length} {(t('My_Contracts'))}
            </span>
          </div>
        </div>
      ) : userRole === 'finance' ? (
        <div className="bg-amber-50/90 border border-amber-200 text-amber-950 p-3.5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0">
              <CreditCard className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-amber-950">
                  {(t('Finance_Treasury_View'))}
                </span>
                <span className="text-[10px] bg-amber-200/80 text-amber-900 font-extrabold px-2 py-0.5 rounded-full">
                  {(t('Finance_User'))}
                </span>
              </div>
              <p className="text-xs text-amber-800 mt-0.5">
                {(t('You_have_full_financial_visibi'))}
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] bg-white border border-amber-300 text-amber-900 font-bold px-2.5 py-1 rounded-lg shrink-0">
            <DollarSign className="w-3.5 h-3.5 text-amber-700" />
            {(t('Payment_Authority_Active'))}
          </span>
        </div>
      ) : (
        <div className="bg-emerald-50/90 border border-emerald-200 text-emerald-950 p-3.5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm text-emerald-950">
                  {(t('System_Administrator_Global_Ac'))}
                </span>
                <span className="text-[10px] bg-emerald-200/80 text-emerald-900 font-extrabold px-2 py-0.5 rounded-full">
                  {(t('Full_Admin'))}
                </span>
              </div>
              <p className="text-xs text-emerald-800 mt-0.5">
                {(isDari ? `دسترسی به تمامی بیانه خط‌های ثبت شده توسط کارمندان فروش (${contracts.length} بیانه خط). ثبت تادیات به مسول مالی واگذار گردیده است.` : `Full access to all contracts across all sales agents (${contracts.length} contracts). Payment recording is delegated to Finance.`)}
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] bg-white border border-emerald-300 text-emerald-900 font-bold px-2.5 py-1 rounded-lg shrink-0">
            {contracts.length} {(t('Total_Contracts'))}
          </span>
        </div>
      )}

      {/* Clean KPI Overview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="ledger-card bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500 block mb-1">
              {(t('Total_Contracts'))}
            </span>
            <div className="text-2xl font-black text-slate-900">{totalContracts}</div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              {(isDari ? `${pendingContracts} مورد در انتظار منظوری` : `${pendingContracts} pending approval`)}
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
            <Building className="w-5 h-5" />
          </div>
        </div>

        <div className="ledger-card bg-white p-4 rounded-2xl border border-emerald-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-emerald-800 block mb-1">
              {(t('Active_Approved'))}
            </span>
            <div className="text-2xl font-black text-emerald-700">{activeContracts}</div>
            <div className="text-[11px] text-emerald-600 mt-0.5 font-medium">
              {(t('Binding_Legal_Deeds'))}
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>

        <div className="ledger-card bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500 block mb-1">
              {(t('Total_Paid_Amount'))}
            </span>
            <div className="text-2xl font-black text-emerald-700">
              ${totalPaid.toLocaleString()}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {Math.round((totalPaid / (totalValue || 1)) * 100)}% {(t('of_total_value'))}
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>

        <div className="ledger-card bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500 block mb-1">
              {(t('Remaining_Balance'))}
            </span>
            <div className="text-2xl font-black text-amber-700">
              ${totalRemaining.toLocaleString()}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {(isDari ? `از کل $${totalValue.toLocaleString()}` : `of total $${totalValue.toLocaleString()}`)}
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Main Search Bar: Serial Number, Buyer Name, Contract #, Project */}
          <div className="relative flex-1">
            <div className={`absolute top-3 ${(t('left_3'))} pointer-events-none text-slate-400`}>
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={
                (t('Search_by_serial_number_e_g_SN'))
              }
              className={`w-full ${(t('pl_9_pr_9'))} py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-emerald-600 focus:bg-white focus:border-emerald-600 transition-all font-medium text-slate-900 placeholder:text-slate-400 shadow-2xs`}
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className={`absolute top-2.5 ${(t('right_3'))} p-1 text-slate-400 hover:text-slate-700 rounded-full hover:bg-slate-200 transition-colors cursor-pointer`}
                title={(t('Clear_search'))}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filter Dropdowns */}
          <div className="flex items-center flex-wrap gap-2.5 shrink-0">
            {/* Status Filter Dropdown */}
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 bg-slate-50 px-3 py-1 rounded-xl border border-slate-200 shadow-2xs">
              <Filter className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              <label htmlFor="status-filter-dropdown" className="text-slate-600 whitespace-nowrap">
                {(t('Status'))}
              </label>
              <select
                id="status-filter-dropdown"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-transparent text-xs font-bold text-slate-900 focus:outline-hidden cursor-pointer py-1.5 pl-1 pr-2"
              >
                {statusOptions.map((opt) => {
                  const count = getStatusCount(opt.value);
                  return (
                    <option key={opt.value} value={opt.value}>
                      {isDari ? opt.labelFa : opt.labelEn} ({count})
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Project Filter Dropdown */}
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 bg-slate-50 px-3 py-1 rounded-xl border border-slate-200 shadow-2xs">
              <Building className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <label htmlFor="project-filter-dropdown" className="text-slate-600 whitespace-nowrap">
                {(t('Project'))}
              </label>
              <select
                id="project-filter-dropdown"
                value={projectFilter}
                onChange={(e) => setProjectFilter(e.target.value)}
                className="bg-transparent text-xs font-bold text-slate-900 focus:outline-hidden cursor-pointer py-1.5 pl-1 pr-2 max-w-[160px] truncate"
              >
                <option value="all">
                  {(t('All_Projects'))} ({contracts.length})
                </option>
                {uniqueProjects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.count})
                  </option>
                ))}
              </select>
            </div>

            {/* Reset Filters button */}
            {(searchTerm !== '' || statusFilter !== 'all' || projectFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setStatusFilter('all');
                  setProjectFilter('all');
                }}
                className="flex items-center gap-1 px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl text-xs font-bold border border-rose-200 transition-colors cursor-pointer shadow-2xs"
                title={(t('Reset_all_filters'))}
              >
                <RotateCcw className="w-3 h-3" />
                <span>{(t('Clear'))}</span>
              </button>
            )}
          </div>
        </div>

        {/* Quick-Access Status Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-1.5 border-t border-slate-100 text-xs">
          <span className="text-[11px] font-bold text-slate-400 shrink-0 ml-1">
            {(t('Quick_status'))}
          </span>
          {[
            { key: 'all', labelFa: 'همه', labelEn: 'All' },
            { key: 'active', labelFa: 'جاری و فعال', labelEn: 'Active' },
            { key: 'approved', labelFa: 'منظور شده', labelEn: 'Approved' },
            { key: 'under_review', labelFa: 'تحت بررسی', labelEn: 'Under Review' },
            { key: 'submitted', labelFa: 'ثبت شده', labelEn: 'Submitted' },
            { key: 'completed', labelFa: 'تکمیل شده', labelEn: 'Completed' },
            { key: 'draft', labelFa: 'مسوده', labelEn: 'Draft' },
          ].map((item) => {
            const isSelected = statusFilter === item.key;
            const count = getStatusCount(item.key);
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setStatusFilter(item.key)}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-700 text-white shadow-2xs'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                <span>{isDari ? item.labelFa : item.labelEn}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                    isSelected ? 'bg-emerald-900 text-emerald-100' : 'bg-white text-slate-600 border border-slate-200'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}

          {/* Matches Found Badge */}
          <div className="mr-auto text-[11px] text-slate-500 font-medium whitespace-nowrap shrink-0">
            {(isDari ? `${filteredContracts.length} از ${contracts.length} بیانه خط` : `${filteredContracts.length} of ${contracts.length} contracts`)}
          </div>
        </div>
      </div>

      {/* Main Contracts Master Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-4 py-3 bg-slate-50/70 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-bold text-sm text-slate-800">
              {(t('Contracts_Register'))}
            </span>
            <span className="text-xs bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md font-medium">
              {filteredContracts.length} {(t('records'))}
            </span>
          </div>
          <span className="text-xs text-slate-500">
            {(t('Synchronized_Real_Estate_Datab'))}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-100/70 text-slate-700 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-3.5">
                  {(t('Contract_Serial'))}
                </th>
                <th className="py-3 px-3">{(t('Date'))}</th>
                <th className="py-3 px-3">{(t('Project_Unit'))}</th>
                <th className="py-3 px-3">{(t('Seller_s'))}</th>
                <th className="py-3 px-3">{(t('Buyer'))}</th>
                <th className="py-3 px-3">{(t('Financial_Progress'))}</th>
                <th className="py-3 px-3 text-center">{(t('Status_1'))}</th>
                <th className="py-3 px-3.5 text-center">{(t('Actions'))}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredContracts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-14 px-4 text-center">
                    <div className="max-w-md mx-auto flex flex-col items-center justify-center space-y-3">
                      <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center border border-slate-200">
                        <Search className="w-6 h-6" />
                      </div>
                      <div className="space-y-1">
                        <h4 className="text-sm font-bold text-slate-800">
                          {(t('No_contracts_found_matching_yo'))}
                        </h4>
                        <p className="text-xs text-slate-500 leading-relaxed">
                          {searchTerm || statusFilter !== 'all' || projectFilter !== 'all'
                            ? (isDari ? `هیچ موردی مطابق با "${searchTerm || ''}" در فیلتر حالت "${statusFilter !== 'all' ? statusFilter : 'همه'}" پیدا نشد.` : `No results for "${searchTerm || ''}" with status "${statusFilter}".`)
                            : (t('No_contracts_registered_in_the'))}
                        </p>
                      </div>
                      {(searchTerm || statusFilter !== 'all' || projectFilter !== 'all') && (
                        <button
                          type="button"
                          onClick={() => {
                            setSearchTerm('');
                            setStatusFilter('all');
                            setProjectFilter('all');
                          }}
                          className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-xl text-xs font-bold transition-colors cursor-pointer shadow-2xs mt-1"
                        >
                          <RotateCcw className="w-3.5 h-3.5 text-emerald-700" />
                          <span>{(t('Clear_Filters_Show_All'))}</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filteredContracts.map((contract) => {
                  const paidAmount = (contract.payments || []).reduce((sum, p) => sum + (p.amount || 0), 0);
                  const progress = contract.totalPrice > 0
                    ? Math.min(100, Math.round((paidAmount / contract.totalPrice) * 100))
                    : 0;

                  return (
                    <tr
                      key={contract.id}
                      className="hover:bg-slate-50/80 transition-colors group cursor-pointer"
                      onClick={() => onSelectContract(contract)}
                    >
                      {/* Contract & Serial Number */}
                      <td className="py-3 px-3.5 font-bold text-slate-900">
                        <div className="flex items-center gap-1.5">
                          <span>{contract.contractNumber}</span>
                          {contract.lockedAt && (
                            <Lock
                              className="w-3.5 h-3.5 text-emerald-600 inline-block"
                              title={(t('Locked'))}
                            />
                          )}
                        </div>
                        <div className="mt-1">
                          <span className="inline-block text-[11px] font-mono font-bold text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded-md border border-emerald-200/70">
                            {contract.serialNumber}
                          </span>
                        </div>
                      </td>

                      {/* Date */}
                      <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                        <div className="font-medium text-slate-900">
                          {contract.contractDate}
                        </div>
                        <div className="text-[10px] text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded-sm inline-block mt-0.5">
                          {formatAfghanNumericDate(contract.contractDate)}
                        </div>
                      </td>

                      {/* Project & Unit */}
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900">
                          {contract.project.name}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {(t('Unit'))} {contract.property.apartmentNumber} ({contract.areaSqm} {(t('sqm'))})
                        </div>
                      </td>

                      {/* Sellers (Multiple sellers supported!) */}
                      <td className="py-3 px-3">
                        <div className="font-medium text-slate-800">
                          {contract.sellers[0]?.fullName || '-'}
                        </div>
                        {contract.sellers.length > 1 && (
                          <div className="inline-flex items-center gap-1 mt-0.5 text-[10px] bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded-md font-semibold">
                            <Users className="w-3 h-3" />
                            <span>
                              {contract.sellers.length} {(t('Sellers'))}
                            </span>
                          </div>
                        )}
                      </td>

                      {/* Buyer */}
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900">
                          {contract.buyers && contract.buyers.length > 0
                            ? contract.buyers[0].fullName
                            : contract.buyer?.fullName || '-'}
                        </div>
                        {((contract.buyers && contract.buyers[0]?.fatherName) || contract.buyer?.fatherName) && (
                          <div className="text-[11px] text-slate-500">
                            {(isDari ? `ولد: ${contract.buyers?.[0]?.fatherName || contract.buyer?.fatherName}` : `Father: ${contract.buyers?.[0]?.fatherName || contract.buyer?.fatherName}`)}
                          </div>
                        )}
                        <div className="text-[10.5px] text-slate-500 font-mono mt-0.5" dir="ltr">
                          {contract.buyers?.[0]?.phone || contract.buyer?.phone || '-'}
                        </div>
                        {contract.buyers && contract.buyers.length > 1 && (
                          <div className="inline-flex items-center gap-1 mt-1 text-[10px] bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded-md font-semibold border border-blue-200">
                            <Users className="w-3 h-3" />
                            <span>
                              {contract.buyers.length} {(t('Buyers'))}
                            </span>
                          </div>
                        )}
                      </td>

                      {/* Financial Progress */}
                      <td className="py-3 px-3 min-w-[160px]">
                        <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                          <span>${contract.totalPrice.toLocaleString()}</span>
                          <span className="text-[11px] font-semibold text-emerald-700">
                            {progress}%
                          </span>
                        </div>
                        <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden mt-1.5">
                          <div
                            className="bg-emerald-600 h-full rounded-full transition-all"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                        <div className="text-[10px] text-slate-500 flex justify-between mt-1">
                          <span>
                            {(t('Paid'))} ${paidAmount.toLocaleString()}
                          </span>
                          <span>
                            {(t('Rem'))} $
                            {(contract.totalPrice - paidAmount).toLocaleString()}
                          </span>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        {getStatusBadge(contract.status)}
                      </td>

                      {/* Actions */}
                      <td
                        className="py-3 px-3.5 text-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-center gap-1.5">
                          {/* Print / View Deed - Primary Prominent Action */}
                          <button
                            type="button"
                            onClick={() => onPrintContract(contract)}
                            className="flex items-center gap-1 px-2.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold transition-all shadow-2xs cursor-pointer active:scale-95"
                            title={(t('View_Print_Official_Deed_A4'))}
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>{(t('Print_Deed'))}</span>
                          </button>

                          {/* Record Payment - Exclusively for Finance user */}
                          {userRole === 'finance' ? (
                            <button
                              type="button"
                              onClick={() => onOpenPaymentModal(contract)}
                              className="flex items-center gap-1 px-2.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-xs font-bold transition-all shadow-2xs cursor-pointer active:scale-95"
                              title={(t('Record_Payment_Finance_User'))}
                            >
                              <DollarSign className="w-3.5 h-3.5" />
                              <span>{(t('Pay'))}</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onOpenPaymentModal(contract)}
                              className="p-1.5 hover:bg-slate-200 text-slate-400 bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                              title={
                                (t('Only_finance_user_can_add_paym'))
                              }
                            >
                              <DollarSign className="w-3.5 h-3.5 opacity-50" />
                            </button>
                          )}

                          {/* Verify Authenticity QR */}
                          {onVerifyContract && (
                            <button
                              type="button"
                              onClick={() => onVerifyContract(contract)}
                              className="p-1.5 hover:bg-emerald-100 text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg transition-colors cursor-pointer"
                              title={(t('Verify_Authenticity_QR'))}
                            >
                              <QrCode className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {/* Quick Edit: finance users may view/download, but never edit contracts */}
                          {userRole !== 'finance' && <button
                            type="button"
                            onClick={() => onEditContract(contract)}
                            disabled={!!contract.lockedAt && userRole !== 'admin'}
                            className={`p-1.5 rounded-lg border transition-colors ${
                              contract.lockedAt && userRole !== 'admin'
                                ? 'text-slate-300 border-slate-200 cursor-not-allowed bg-slate-50'
                                : 'hover:bg-slate-100 text-slate-700 border-slate-200 bg-white cursor-pointer'
                            }`}
                            title={
                              contract.lockedAt && userRole !== 'admin'
                                ? (t('Document_is_Locked'))
                                : (t('Edit_Contract'))
                            }
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>}

                          {/* Admin Controls */}
                          {userRole === 'admin' && (
                            <>
                              {contract.status === 'submitted' || contract.status === 'under_review' ? (
                                <button
                                  type="button"
                                  onClick={() => onUpdateStatus(contract.id, 'approved')}
                                  className="p-1.5 hover:bg-emerald-100 text-emerald-800 rounded-lg font-bold"
                                  title={(t('Approve_Contract'))}
                                >
                                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                </button>
                              ) : null}

                              {/* Lock / Unlock */}
                              <button
                                type="button"
                                onClick={() => onToggleLock(contract.id)}
                                className="p-1.5 hover:bg-slate-100 text-slate-600 rounded-lg"
                                title={
                                  contract.lockedAt
                                    ? (t('Unlock'))
                                    : (t('Lock'))
                                }
                              >
                                {contract.lockedAt ? (
                                  <Unlock className="w-4 h-4 text-amber-600" />
                                ) : (
                                  <Lock className="w-4 h-4 text-slate-400" />
                                )}
                              </button>

                              {/* Duplicate Contract */}
                              <button
                                type="button"
                                onClick={() => onDuplicateContract(contract)}
                                className="p-1.5 hover:bg-slate-100 text-slate-500 rounded-lg"
                                title={(t('Duplicate'))}
                              >
                                <Copy className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
