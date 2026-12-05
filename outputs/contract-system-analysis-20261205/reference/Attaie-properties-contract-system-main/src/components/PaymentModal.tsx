import { useTranslation } from '../i18n';
import React, { useState } from 'react';
import { Contract, PaymentMethod, Payment, AuthUser, UserRole } from '../types';
import { DollarSign, CheckCircle2, AlertCircle, X, Receipt, Calendar, CreditCard, Lock } from 'lucide-react';

interface PaymentModalProps {
  contract: Contract;
  isOpen: boolean;
  onClose: () => void;
  onRecordPayment: (contractId: string, payment: Omit<Payment, 'id' | 'createdAt'>) => void;
  lang: 'dari' | 'en';
  currentUser?: AuthUser;
  userRole?: UserRole;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({
  contract,
  isOpen,
  onClose,
  onRecordPayment,
  lang,
  currentUser,
  userRole,
}) => {
  const isDari = lang === 'dari';
  const { t } = useTranslation(lang);
  const isFinance = userRole === 'finance';

  const [selectedInstallmentId, setSelectedInstallmentId] = useState<string>(
    contract.installments[0]?.id || ''
  );
  const [receiptNumber, setReceiptNumber] = useState<string>(
    `REC-2026-${Math.floor(100 + Math.random() * 900)}`
  );
  const [amount, setAmount] = useState<number>(10000);
  const [paymentDate, setPaymentDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [notes, setNotes] = useState<string>((t('Cash_payment_to_company_treasu')));

  if (!isOpen) return null;

  const totalPaid = (contract.payments || []).reduce((sum, p) => sum + (p.amount || 0), 0);
  const remainingTotal = contract.totalPrice - totalPaid;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFinance) {
      alert((t('Only_Finance_user_can_record_p')));
      return;
    }
    if (amount <= 0) return;

    onRecordPayment(contract.id, {
      contractId: contract.id,
      installmentId: selectedInstallmentId,
      receiptNumber,
      amount,
      paymentDate,
      paymentMethod,
      notes,
      recordedBy: currentUser ? `${currentUser.name} (${(t('Finance'))})` : ((t('Finance_Officer'))),
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div
        className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 text-right text-slate-900"
        dir="rtl"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900">
                {(t('Record_New_Payment'))}
              </h3>
              <span className="text-xs text-slate-500 font-mono">
                {contract.contractNumber} ({contract.buyer.fullName})
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Financial Overview Pill */}
        <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs mb-4">
          <div>
            <span className="text-slate-500 block">
              {(t('Total_Price'))}
            </span>
            <span className="font-bold font-mono text-slate-900">
              ${contract.totalPrice.toLocaleString()} {contract.currency}
            </span>
          </div>
          <div>
            <span className="text-slate-500 block">
              {(t('Remaining'))}
            </span>
            <span className="font-extrabold font-mono text-amber-700">
              ${remainingTotal.toLocaleString()} {contract.currency}
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          {/* Installment Selector */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              {(t('Select_Installment'))}
            </label>
            <select
              value={selectedInstallmentId}
              onChange={(e) => setSelectedInstallmentId(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:ring-1 focus:ring-emerald-600 font-medium"
            >
              {(contract.installments || []).map((inst) => (
                <option key={inst.id} value={inst.id}>
                  {(isDari ? `قسط ${inst.installmentNumber}: ${inst.description} (مبلغ: $${inst.scheduledAmount.toLocaleString()})` : `Installment ${inst.installmentNumber}: ${inst.description} ($${inst.scheduledAmount.toLocaleString()})`)}
                </option>
              ))}
            </select>
          </div>

          {/* Amount & Receipt */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {(t('Payment_Amount_USD'))}
              </label>
              <input
                type="number"
                min="1"
                max={remainingTotal > 0 ? remainingTotal : undefined}
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="w-full font-mono font-bold text-sm px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:ring-1 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {(t('Receipt_Number'))}
              </label>
              <input
                type="text"
                value={receiptNumber}
                onChange={(e) => setReceiptNumber(e.target.value)}
                className="w-full font-mono px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:ring-1 focus:ring-emerald-600"
              />
            </div>
          </div>

          {/* Date & Method */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {(t('Payment_Date'))}
              </label>
              <input
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:ring-1 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                {(t('Payment_Method'))}
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as any)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:ring-1 focus:ring-emerald-600"
              >
                <option value="cash">{(t('Cash'))}</option>
                <option value="bank_transfer">{(t('Bank_Transfer'))}</option>
                <option value="cheque">{(t('Cheque'))}</option>
                <option value="other">{(t('Other'))}</option>
              </select>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              {(t('Notes_Remarks'))}
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={(t('e_g_Deposited_to_company_accou'))}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:ring-1 focus:ring-emerald-600"
            />
          </div>

          {/* Operator Role Tag */}
          <div className="bg-slate-50 border border-slate-200 p-2.5 rounded-xl text-xs flex items-center justify-between text-slate-700">
            <span className="text-slate-500">{(t('Recording_Officer'))}</span>
            <span className="font-bold flex items-center gap-1 text-emerald-800">
              <CreditCard className="w-3.5 h-3.5 text-emerald-700" />
              {currentUser?.name || ((t('Finance_Officer')))}
              <span className="text-[10px] bg-emerald-100 text-emerald-800 font-extrabold px-1.5 py-0.2 rounded-full border border-emerald-200">
                {(t('Finance'))}
              </span>
            </span>
          </div>

          {/* Submit Actions */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-100">
            {!isFinance && (
              <span className="text-[11px] text-rose-600 font-semibold flex items-center gap-1">
                <Lock className="w-3 h-3" />
                {(t('Finance_user_only'))}
              </span>
            )}
            <div className="flex items-center gap-2 mr-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-1.5 font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                {(t('Cancel'))}
              </button>
              <button
                type="submit"
                disabled={!isFinance}
                className={`flex items-center gap-1.5 px-4 py-1.5 text-white font-bold rounded-lg shadow-xs transition-all ${
                  isFinance
                    ? 'bg-emerald-700 hover:bg-emerald-800 cursor-pointer'
                    : 'bg-slate-400 cursor-not-allowed opacity-70'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{(t('Record_Payment_Issue_Receipt'))}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
