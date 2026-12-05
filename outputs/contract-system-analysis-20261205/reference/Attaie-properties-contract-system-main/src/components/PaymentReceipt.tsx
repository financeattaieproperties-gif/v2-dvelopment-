import React, { useEffect } from 'react';
import { Contract, Payment } from '../types';
import { useTranslation } from '../i18n';
import { AttaieLogo } from './AttaieLogo';

interface PaymentReceiptProps {
  contract: Contract;
  payment: Payment;
  lang: 'dari' | 'en';
  onClose: () => void;
}

export const PaymentReceipt: React.FC<PaymentReceiptProps> = ({
  contract,
  payment,
  lang,
  onClose,
}) => {
  const isDari = lang === 'dari';
  const { t } = useTranslation(lang);
  const installment = (contract.installments || []).find((item) => item.id === payment.installmentId);
  const paidBefore = Math.max(
    0,
    (contract.payments || [])
      .filter((item) => item.id !== payment.id)
      .reduce((sum, item) => sum + item.amount, 0)
  );
  const balanceAfter = Math.max(0, contract.totalPrice - paidBefore - payment.amount);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = `${payment.receiptNumber} - Payment Receipt`;
    const timer = window.setTimeout(() => window.print(), 120);
    const handleAfterPrint = () => {
      document.title = previousTitle;
      onClose();
    };

    window.addEventListener('afterprint', handleAfterPrint);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('afterprint', handleAfterPrint);
      document.title = previousTitle;
    };
  }, [onClose, payment.receiptNumber]);

  return (
    <div className="payment-receipt-overlay fixed inset-0 z-[100] bg-slate-950/70 p-4 flex items-center justify-center">
      <style>{`
        @media print {
          @page {
            size: A5 portrait;
            margin: 10mm;
          }

          body * {
            visibility: hidden !important;
          }

          .payment-receipt-overlay,
          .payment-receipt-overlay * {
            visibility: visible !important;
          }

          .payment-receipt-overlay {
            position: absolute !important;
            inset: 0 !important;
            display: block !important;
            padding: 0 !important;
            background: white !important;
          }

          .payment-receipt-card {
            width: 100% !important;
            max-width: none !important;
            min-height: 0 !important;
            border: 1px solid #0f172a !important;
            border-radius: 0 !important;
            box-shadow: none !important;
          }

          .payment-receipt-actions {
            display: none !important;
          }
        }
      `}</style>

      <div
        className="payment-receipt-card bg-white w-full max-w-[560px] rounded-2xl shadow-2xl border border-emerald-900/20 overflow-hidden text-slate-900"
        dir={isDari ? 'rtl' : 'ltr'}
      >
        <div className="bg-emerald-950 text-white px-7 py-6 relative overflow-hidden">
          <div className="absolute -right-12 -top-16 w-40 h-40 rounded-full border border-emerald-400/20" />
          <div className="absolute -left-20 -bottom-24 w-48 h-48 rounded-full border border-emerald-400/10" />
          <div className="relative flex items-start justify-between gap-4">
            <div>
              <div className="inline-flex bg-white rounded-lg px-2 py-1.5 shadow-sm">
                <AttaieLogo size="md" />
              </div>
              <h1 className="mt-2 text-2xl font-black">
                {isDari ? 'رسید رسمی تادیه' : 'Official Payment Receipt'}
              </h1>
              <p className="mt-1 text-xs text-emerald-100/80">
                {isDari ? 'دفتر مالی و خزانه‌داری' : 'Finance & Treasury Office'}
              </p>
            </div>
            <div className="text-left shrink-0">
              <span className="text-[10px] text-emerald-300 block">
                {isDari ? 'نمبر رسید' : 'Receipt No.'}
              </span>
              <span className="font-mono font-black text-lg">{payment.receiptNumber}</span>
            </div>
          </div>
        </div>

        <div className="p-7 space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <div className="border border-slate-200 rounded-xl p-3">
              <span className="text-[10px] uppercase tracking-wide text-slate-500 block">
                {isDari ? 'خریدار' : 'Buyer'}
              </span>
              <strong className="text-sm block mt-1">{contract.buyer.fullName}</strong>
              <span className="text-xs text-slate-500">{contract.buyer.phone || '—'}</span>
            </div>
            <div className="border border-slate-200 rounded-xl p-3">
              <span className="text-[10px] uppercase tracking-wide text-slate-500 block">
                {isDari ? 'بیانه خط' : 'Contract'}
              </span>
              <strong className="text-sm font-mono block mt-1">{contract.contractNumber}</strong>
              <span className="text-xs text-slate-500">
                {contract.project.name} · {contract.property.apartmentNumber}
              </span>
            </div>
          </div>

          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 text-center">
            <span className="text-xs text-emerald-800 font-semibold block">
              {isDari ? 'مبلغ دریافت‌شده' : 'Amount Received'}
            </span>
            <strong className="font-mono text-3xl text-emerald-950 block mt-1">
              {payment.amount.toLocaleString()} {contract.currency}
            </strong>
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-xs">
            <div>
              <span className="text-slate-500 block">{isDari ? 'تاریخ تادیه' : 'Payment date'}</span>
              <strong>{payment.paymentDate}</strong>
            </div>
            <div>
              <span className="text-slate-500 block">{isDari ? 'روش تادیه' : 'Payment method'}</span>
              <strong>{t(payment.paymentMethod === 'bank_transfer' ? 'Bank_Transfer' : payment.paymentMethod === 'cash' ? 'Cash' : payment.paymentMethod === 'cheque' ? 'Cheque' : 'Other')}</strong>
            </div>
            <div>
              <span className="text-slate-500 block">{isDari ? 'قسط' : 'Installment'}</span>
              <strong>{installment?.description || '—'}</strong>
            </div>
            <div>
              <span className="text-slate-500 block">{isDari ? 'ثبت‌کننده' : 'Recorded by'}</span>
              <strong>{payment.recordedBy}</strong>
            </div>
          </div>

          <div className="border-t border-dashed border-slate-300 pt-4 grid grid-cols-2 gap-4 text-xs">
            <div>
              <span className="text-slate-500 block">{isDari ? 'پرداخت‌شده تا اکنون' : 'Paid to date'}</span>
              <strong className="font-mono">{(paidBefore + payment.amount).toLocaleString()} {contract.currency}</strong>
            </div>
            <div className={isDari ? 'text-left' : 'text-right'}>
              <span className="text-slate-500 block">{isDari ? 'باقی‌مانده قرارداد' : 'Remaining balance'}</span>
              <strong className="font-mono">{balanceAfter.toLocaleString()} {contract.currency}</strong>
            </div>
          </div>

          {payment.notes && (
            <div className="text-xs bg-slate-50 rounded-xl p-3 border border-slate-200">
              <span className="text-slate-500 block mb-1">{isDari ? 'یادداشت' : 'Notes'}</span>
              <span>{payment.notes}</span>
            </div>
          )}

          <div className="pt-4 border-t border-slate-200 flex items-end justify-between gap-5 text-[10px] text-slate-500">
            <span>{isDari ? 'این رسید پس از ثبت موفق صادر گردید.' : 'Issued after successful payment recording.'}</span>
            <span className="text-center min-w-[130px] border-t border-slate-400 pt-2">
              {isDari ? 'مهر و امضای امور مالی' : 'Finance stamp & signature'}
            </span>
          </div>

          <div className="payment-receipt-actions flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-100"
            >
              {t('Close')}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 rounded-lg text-xs font-bold bg-emerald-800 text-white hover:bg-emerald-900"
            >
              {isDari ? 'صدور PDF' : 'Export PDF'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
