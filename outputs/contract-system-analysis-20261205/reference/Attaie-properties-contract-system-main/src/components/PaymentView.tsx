import React, { useState } from 'react';
import { Contract, Payment, UserRole } from '../types';
import { CreditCard, DollarSign, Calendar, CheckCircle, Clock, AlertTriangle, Plus, Lock, ShieldCheck, Printer } from 'lucide-react';
import { formatAfghanNumericDate } from '../utils/jalaliDate';
import { useTranslation } from "../i18n";

interface PaymentViewProps {
  contracts: Contract[];
  onOpenPaymentModal: (contract: Contract) => void;
  onPrintPayment?: (contract: Contract, payment: Payment) => void;
  lang: 'dari' | 'en';
  userRole?: UserRole;
}

export const PaymentView: React.FC<PaymentViewProps> = ({
  contracts,
  onOpenPaymentModal,
  onPrintPayment,
  lang,
  userRole,
}) => {
  const isDari = lang === 'dari';
  const { t } = useTranslation(lang);
  const isFinance = userRole === 'finance';
  const isAdmin = userRole === 'admin';
  const [selectedContractId, setSelectedContractId] = useState<string>(contracts[0]?.id || '');

  const activeContract = contracts.find((c) => c.id === selectedContractId) || contracts[0];

  if (!activeContract) {
    return (
      <div className="bg-white p-8 rounded-xl text-center text-slate-500">
        {(t('No_contracts_available_for_pay'))}
      </div>
    );
  }

  const totalPaid = (activeContract.payments || []).reduce((acc, p) => acc + (p.amount || 0), 0);
  const remaining = activeContract.totalPrice - totalPaid;
  const progress = Math.round((totalPaid / (activeContract.totalPrice || 1)) * 100);

  return (
    <div className="space-y-6">
      {/* Role Notice Banner */}
      {isFinance ? (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-950 px-4 py-3 rounded-2xl text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-emerald-700 text-white flex items-center justify-center shrink-0">
              <CreditCard className="w-4 h-4" />
            </div>
            <div>
              <span className="font-bold text-emerald-900 block">
                {(t('Logged_in_as_Finance_User'))}
              </span>
              <span className="text-[11px] text-emerald-800">
                {(t('You_have_exclusive_permission_'))}
              </span>
            </div>
          </div>
          <span className="text-[11px] font-extrabold bg-emerald-200/80 text-emerald-900 px-2.5 py-1 rounded-full shrink-0">
            {(t('Payment_Authorized'))}
          </span>
        </div>
      ) : (
        <div className="bg-amber-50 border border-amber-200 text-amber-950 px-4 py-3 rounded-2xl text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-amber-600 text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <span className="font-bold text-amber-900 block">
                {(t('Admin_View_Only_Mode_for_Payme'))}
              </span>
              <span className="text-[11px] text-amber-800">
                {(t('As_Administrator_you_can_monit'))}
              </span>
            </div>
          </div>
          <span className="text-[11px] font-extrabold bg-amber-200/80 text-amber-900 px-2.5 py-1 rounded-full shrink-0 flex items-center gap-1">
            <Lock className="w-3 h-3 text-amber-800" />
            {(t('Payments_Finance_Only'))}
          </span>
        </div>
      )}

      {/* Header & Contract Switcher */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              {(t('Installments_Payment_Ledger'))}
            </h2>
            <p className="text-xs text-slate-500">
              {(t('Track_installment_schedules_pa'))}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-slate-600">
            {(t('Select_Contract'))}
          </label>
          <select
            value={selectedContractId}
            onChange={(e) => setSelectedContractId(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold text-slate-800 focus:ring-1 focus:ring-emerald-600 font-mono"
          >
            {contracts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.contractNumber} - {c.buyer.fullName} ({c.project.name})
              </option>
            ))}
          </select>

          {isFinance ? (
            <button
              type="button"
              onClick={() => onOpenPaymentModal(activeContract)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-lg shadow-xs transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{(t('Record_Payment'))}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onOpenPaymentModal(activeContract)}
              title={
                (t('Recording_payments_is_restrict'))
              }
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-500 border border-slate-300 text-xs font-semibold rounded-lg shadow-2xs transition-all cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5 text-amber-600" />
              <span>{(t('Payment_Restricted'))}</span>
            </button>
          )}
        </div>
      </div>

      {/* Contract Financial Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-xs font-medium text-slate-500 block">
            {(t('Total_Contract_Price'))}
          </span>
          <div className="text-xl font-black text-slate-900 font-mono mt-1">
            ${activeContract.totalPrice.toLocaleString()} {activeContract.currency}
          </div>
          <span className="text-[11px] text-slate-400">
            {activeContract.areaSqm} {(t('m'))} × ${activeContract.pricePerSqm}
          </span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-xs font-medium text-emerald-700 block">
            {(t('Total_Paid_So_Far'))}
          </span>
          <div className="text-xl font-black text-emerald-700 font-mono mt-1">
            ${totalPaid.toLocaleString()} {activeContract.currency}
          </div>
          <span className="text-[11px] text-emerald-600 font-semibold">
            {progress}٪ {(t('of_total_paid'))}
          </span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-xs font-medium text-amber-700 block">
            {(t('Remaining_Balance_1'))}
          </span>
          <div className="text-xl font-black text-amber-700 font-mono mt-1">
            ${remaining.toLocaleString()} {activeContract.currency}
          </div>
          <span className="text-[11px] text-amber-600 font-semibold">
            {100 - progress}٪ {(t('due'))}
          </span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <span className="text-xs font-medium text-slate-500 block">
            {(t('Settlement_Progress'))}
          </span>
          <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden my-2">
            <div
              className="bg-emerald-600 h-full rounded-full transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
          <span className="text-[11px] text-slate-500">
            {(t('Deed_Status'))} {activeContract.status}
          </span>
        </div>
      </div>

      {/* Grid: 5-Installment Status & Payment Receipts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Scheduled Installments */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 font-bold text-xs text-slate-800 flex items-center justify-between">
            <span>{(t('5_Stage_Installment_Schedule'))}</span>
            <span className="text-[11px] text-slate-500 font-normal font-mono">
              {activeContract.installments.length} {(t('stages'))}
            </span>
          </div>

          <div className="divide-y divide-slate-100 p-2">
            {(activeContract.installments || []).map((inst) => (
              <div key={inst.id} className="p-3 hover:bg-slate-50/70 rounded-lg transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center">
                      {inst.installmentNumber}
                    </span>
                    <div>
                      <span className="font-bold text-xs text-slate-900 block">
                        {inst.description}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {inst.percentage}٪ | {(t('Due'))}{' '}
                        {inst.dueDate ? formatAfghanNumericDate(inst.dueDate) : ((t('Per_agreement')))}
                      </span>
                    </div>
                  </div>

                  <div className="text-left font-mono">
                    <span className="font-bold text-xs text-slate-900 block">
                      ${inst.scheduledAmount.toLocaleString()}
                    </span>
                    <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-sm">
                      {inst.paidAmount >= inst.scheduledAmount
                        ? ((t('Paid_1')))
                        : inst.paidAmount > 0
                        ? `${(t('Paid'))} $${inst.paidAmount.toLocaleString()}`
                        : ((t('Unpaid')))}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recorded Payment Receipts */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 font-bold text-xs text-slate-800 flex items-center justify-between">
            <span>{(t('Payment_Receipts_Ledger'))}</span>
            <span className="text-[11px] text-slate-500 font-normal">
              {activeContract.payments.length} {(t('receipts'))}
            </span>
          </div>

          <div className="p-2">
            {activeContract.payments.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                {(t('No_payments_recorded_for_this_'))}
              </div>
            ) : (
              <div className="space-y-2">
                {activeContract.payments.map((payment) => (
                  <div
                    key={payment.id}
                    className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-slate-900">
                          {payment.receiptNumber}
                        </span>
                        <span className="bg-emerald-100 text-emerald-800 text-[10px] px-1.5 py-0.5 rounded-sm font-semibold">
                          {payment.paymentMethod === 'cash'
                            ? ((t('Cash')))
                            : payment.paymentMethod === 'bank_transfer'
                            ? ((t('Bank_Transfer')))
                            : ((t('Cheque')))}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1">
                        {(t('Date_1'))} {payment.paymentDate} | {(t('By'))} {payment.recordedBy}
                      </div>
                      {payment.notes && (
                        <div className="text-[10px] text-slate-600 mt-0.5 italic">
                          "{payment.notes}"
                        </div>
                      )}
                    </div>

                    <div className="text-left font-mono">
                      <div className="text-sm font-black text-emerald-800">
                        +${payment.amount.toLocaleString()}
                      </div>
                      <div className="flex items-center justify-end gap-2">
                        <div className="text-[10px] text-slate-400">{activeContract.currency}</div>
                        {isFinance && onPrintPayment && (
                          <button
                            type="button"
                            onClick={() => onPrintPayment(activeContract, payment)}
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 hover:text-emerald-950"
                            title={isDari ? 'صدور دوباره رسید PDF' : 'Reprint payment receipt'}
                          >
                            <Printer className="w-3 h-3" />
                            <span>{isDari ? 'PDF' : 'PDF'}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
