import React, { useRef, useState } from 'react';
import { Contract, Payment, AuthUser } from '../types';
import {
  Printer,
  Download,
  X,
  CheckCircle2,
  Share2,
  Copy,
  Check,
  ShieldCheck,
  CreditCard,
  Building,
  Calendar,
  DollarSign,
  FileSpreadsheet,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { formatAfghanDate, formatAfghanNumericDate } from '../utils/jalaliDate';
import { formatCurrencyWithWords, formatPersianDigits } from '../utils/numberToPersianWords';
import { AttaieLogo } from './AttaieLogo';
import { useTranslation } from '../i18n';

interface PaymentSlipModalProps {
  isOpen: boolean;
  onClose: () => void;
  contract: Contract;
  payment: Payment;
  lang?: 'dari' | 'en';
  currentUser?: AuthUser;
}

export const PaymentSlipModal: React.FC<PaymentSlipModalProps> = ({
  isOpen,
  onClose,
  contract,
  payment,
  lang = 'dari',
  currentUser,
}) => {
  const currentLang: 'dari' | 'en' = lang === 'en' ? 'en' : 'dari';
  const isDari = currentLang === 'dari';
  const { t } = useTranslation(currentLang);
  const [copiedLink, setCopiedLink] = useState(false);
  const slipRef = useRef<HTMLDivElement>(null);

  if (!isOpen) return null;

  // Build verification URL for this receipt
  const verificationUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}?verify=${encodeURIComponent(
          contract.contractNumber
        )}&receipt=${encodeURIComponent(payment.receiptNumber)}`
      : `https://contract.attaieproperties.com/?verify=${encodeURIComponent(contract.contractNumber)}&receipt=${encodeURIComponent(
          payment.receiptNumber
        )}`;

  // Find related installment if applicable
  const relatedInstallment = payment.installmentId
    ? (contract.installments || []).find((i) => i.id === payment.installmentId)
    : null;

  // Calculate prior payments and running balance
  const paymentIndex =   (contract.payments || []).findIndex((p) => p.id === payment.id);
  const previousPaymentsTotal =
    paymentIndex >= 0
      ? (contract.payments || []).slice(0, paymentIndex).reduce((sum, p) => sum + (p.amount || 0), 0)
      : (contract.payments || [])
          .filter((p) => p.id !== payment.id && new Date(p.paymentDate) <= new Date(payment.paymentDate))
          .reduce((sum, p) => sum + (p.amount || 0), 0);

  const totalPaidThroughThisPayment = previousPaymentsTotal + payment.amount;
  const balanceAfterThisPayment = Math.max(0, contract.totalPrice - totalPaidThroughThisPayment);

  // Afghan Jalali Date conversion
  const jalaliPaymentDate = formatAfghanDate(payment.paymentDate);
  const jalaliPaymentDateNumeric = formatAfghanNumericDate(payment.paymentDate);

  // Amount in Persian words
  const amountInWords = formatCurrencyWithWords(payment.amount, contract.currency || 'USD');

  // Primary buyer
  const primaryBuyer = contract.buyers?.[0] || contract.buyer;

  // Payment method label
  const paymentMethodLabel =
    payment.paymentMethod === 'cash'
      ? isDari ? 'نقد (تحویل به صندوق خزانه‌داری)' : 'Cash'
      : payment.paymentMethod === 'bank_transfer'
      ? isDari ? 'حواله بانکی / صرافی' : 'Bank Transfer'
      : payment.paymentMethod === 'cheque'
      ? isDari ? 'چک تضمینی بانکی' : 'Cheque'
      : isDari ? 'سایر روش‌های تادیه' : 'Other';

  const handlePrint = () => {
    document.body.classList.add('printing-slip');
    window.print();
    setTimeout(() => {
      document.body.classList.remove('printing-slip');
    }, 1000);
  };

  const handleCopyVerificationLink = () => {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(verificationUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  return (
    <div
      id="payment-slip-print-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-3 sm:p-4 backdrop-blur-xs overflow-y-auto"
      dir="rtl"
    >
      <div className="bg-white rounded-2xl max-w-2xl w-full my-auto shadow-2xl border border-slate-300 overflow-hidden animate-in fade-in zoom-in-95">
        {/* Top Control Action Bar (Hidden in Print) */}
        <div className="no-print bg-slate-900 text-white px-4 sm:px-6 py-3.5 flex items-center justify-between gap-2 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white font-bold">
              <CreditCard className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-white">
                {isDari ? 'سند رسمی رسید دریافت وجه و تادیه' : 'Official Payment Receipt Voucher'}
              </h3>
              <p className="text-[11px] text-slate-300 font-mono">
                {payment.receiptNumber} | {contract.contractNumber}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyVerificationLink}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-700"
              title={isDari ? 'کپی لینک اصالت‌سنجی رسید' : 'Copy Verification Link'}
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{copiedLink ? (isDari ? 'کپی شد' : 'Copied') : (isDari ? 'لینک تایید' : 'Copy Link')}</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-md cursor-pointer"
              title={isDari ? 'چاپ سند رسید یا ذخیره به صورت PDF' : 'Print Receipt or Save as PDF'}
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{isDari ? 'چاپ / خروجی PDF' : 'Print / Export PDF'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Receipt Voucher Document Canvas */}
        <div
          ref={slipRef}
          id="payment-slip-printable-area"
          className="p-6 sm:p-8 bg-white text-slate-900 selection:bg-emerald-100"
        >
          {/* Outer Decorative Security Border */}
          <div className="border-2 border-emerald-900/80 rounded-2xl p-4 sm:p-6 relative bg-gradient-to-b from-emerald-50/20 via-white to-slate-50/40">
            {/* Corner Decorative Ornaments */}
            <div className="absolute -top-1.5 -right-1.5 w-3 h-3 border-t-2 border-r-2 border-emerald-800"></div>
            <div className="absolute -top-1.5 -left-1.5 w-3 h-3 border-t-2 border-l-2 border-emerald-800"></div>
            <div className="absolute -bottom-1.5 -right-1.5 w-3 h-3 border-b-2 border-r-2 border-emerald-800"></div>
            <div className="absolute -bottom-1.5 -left-1.5 w-3 h-3 border-b-2 border-l-2 border-emerald-800"></div>

            {/* Header: Company Identity & Voucher Title */}
            <div className="flex flex-col sm:flex-row items-center justify-between pb-4 border-b-2 border-emerald-900/30 gap-4">
              <div className="flex items-center gap-3">
                <AttaieLogo size="md" showText={true} />
              </div>

              <div className="text-center">
                <span className="inline-block bg-emerald-800 text-white font-black text-xs sm:text-sm px-4 py-1 rounded-full shadow-2xs tracking-wide">
                  {isDari ? 'سند رسمی رسید دریافت وجه (تادیه)' : 'OFFICIAL PAYMENT VOUCHER'}
                </span>
                <h4 className="text-[11px] font-bold text-slate-600 mt-1 font-naskh">
                  {isDari ? 'معتمدیت مالی و حسابداری املاک عطایی' : 'Attaie Properties Finance & Treasury Department'}
                </h4>
              </div>

              <div className="text-left font-mono text-[11px] text-slate-700 space-y-0.5 shrink-0 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-500 font-sans">{isDari ? 'نمبر رسید:' : 'Receipt #:'}</span>
                  <span className="font-bold text-emerald-800 text-xs">{payment.receiptNumber}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-500 font-sans">{isDari ? 'نمبر بیانه:' : 'Contract #:'}</span>
                  <span className="font-bold text-slate-900">{contract.contractNumber}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-500 font-sans">{isDari ? 'تاریخ تادیه:' : 'Date:'}</span>
                  <span className="font-bold text-slate-900">{jalaliPaymentDateNumeric}</span>
                </div>
              </div>
            </div>

            {/* Sub-Header: Dates in Gregorian and Solar Hijri */}
            <div className="mt-3 flex flex-wrap items-center justify-between text-[11px] text-slate-600 bg-emerald-50/60 px-3 py-1.5 rounded-lg border border-emerald-200/60">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                <span>
                  {isDari ? 'تاریخ هجری شمسی:' : 'Solar Hijri Date:'}{' '}
                  <strong className="text-slate-900 font-medium">{jalaliPaymentDate}</strong>
                </span>
              </div>
              <div className="flex items-center gap-1.5 font-mono text-[10.5px]">
                <span className="text-slate-500">Gregorian:</span>
                <span className="text-slate-800 font-bold">{payment.paymentDate}</span>
              </div>
            </div>

            {/* Payer and Property Details Grid */}
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {/* Box 1: Payer Details */}
              <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-200 space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold text-slate-900 border-b border-slate-200 pb-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
                  <span>{isDari ? 'مشخصات پرداخت‌کننده / خریدار:' : 'Payer / Buyer Details:'}</span>
                </div>
                <div className="space-y-1 text-slate-700 text-[11.5px]">
                  <div className="flex items-baseline justify-between">
                    <span className="text-slate-500">{isDari ? 'نام و تخلص:' : 'Full Name:'}</span>
                    <strong className="text-slate-900">{primaryBuyer?.fullName || '---'}</strong>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-slate-500">{isDari ? 'نام پدر:' : 'Father Name:'}</span>
                    <span>{primaryBuyer?.fatherName || '---'}</span>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-slate-500">{isDari ? 'نمبر تذکره:' : 'National ID:'}</span>
                    <span className="font-mono">{primaryBuyer?.nationalId || '---'}</span>
                  </div>
                  {primaryBuyer?.phone && (
                    <div className="flex items-baseline justify-between">
                      <span className="text-slate-500">{isDari ? 'شماره تماس:' : 'Phone:'}</span>
                      <span className="font-mono">{primaryBuyer.phone}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Box 2: Property & Contract Reference */}
              <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-200 space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold text-slate-900 border-b border-slate-200 pb-1">
                  <Building className="w-3.5 h-3.5 text-emerald-700" />
                  <span>{isDari ? 'مشخصات جایداد و پروژه:' : 'Property & Project:'}</span>
                </div>
                <div className="space-y-1 text-slate-700 text-[11.5px]">
                  <div className="flex items-baseline justify-between">
                    <span className="text-slate-500">{isDari ? 'پروژه:' : 'Project:'}</span>
                    <strong className="text-slate-900">{contract.project?.name || 'پروژه عمومی'}</strong>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-slate-500">{isDari ? 'شماره آپارتمان:' : 'Apartment #:'}</span>
                    <strong className="text-emerald-800 font-mono text-xs">
                      {contract.property?.apartmentNumber || '---'} (منزل {contract.property?.floor || '---'})
                    </strong>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-slate-500">{isDari ? 'نمبر سریال جایداد:' : 'Property Serial:'}</span>
                    <span className="font-mono text-slate-900 font-bold">
                      {contract.serialNumber || contract.property?.serialNumber || '---'}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-slate-500">{isDari ? 'مساحت واحد:' : 'Area:'}</span>
                    <span>{contract.property?.areaSqm || contract.areaSqm} متر مربع</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Main Financial Payment Highlight Box */}
            <div className="mt-4 p-4 rounded-xl bg-emerald-800 text-white shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-emerald-700/80 pb-2.5">
                <div>
                  <span className="text-emerald-200 text-xs block font-medium">
                    {isDari ? 'مبلغ وصول شده در این رسید:' : 'Amount Received in this Voucher:'}
                  </span>
                  <div className="text-2xl sm:text-3xl font-black font-mono tracking-tight text-white mt-0.5">
                    ${payment.amount.toLocaleString()}{' '}
                    <span className="text-sm font-sans font-bold text-emerald-200">
                      {contract.currency || 'USD'}
                    </span>
                  </div>
                </div>

                <div className="text-right sm:text-left text-xs space-y-0.5">
                  <span className="inline-block bg-emerald-700/80 text-emerald-100 px-2.5 py-0.5 rounded-md font-semibold text-[11px]">
                    {paymentMethodLabel}
                  </span>
                  <p className="text-[11px] text-emerald-200 font-mono mt-0.5">
                    {isDari ? 'ثبت در حساب رسمی خزانه‌داری' : 'Verified Treasury Credit'}
                  </p>
                </div>
              </div>

              {/* Amount in Words */}
              <div className="pt-2.5 flex items-baseline gap-2 text-xs">
                <span className="text-emerald-300 font-semibold shrink-0">
                  {isDari ? 'مبلغ به حروف:' : 'In Words:'}
                </span>
                <span className="font-bold text-emerald-50 text-sm font-naskh leading-relaxed">
                  {amountInWords}
                </span>
              </div>

              {/* Reason / Installment Description */}
              <div className="pt-1.5 flex items-baseline gap-2 text-xs border-t border-emerald-700/50 mt-2">
                <span className="text-emerald-300 shrink-0 font-medium">
                  {isDari ? 'بابت (شرح تادیه):' : 'Payment For:'}
                </span>
                <span className="text-white font-medium">
                  {relatedInstallment
                    ? `قسط شماره ${relatedInstallment.installmentNumber} (${relatedInstallment.description})`
                    : payment.notes || (isDari ? 'تادیه نقدی بابت اقساط بیانه خط آپارتمان' : 'Apartment contract installment')}
                </span>
              </div>
            </div>

            {/* Financial Ledger Balance Breakdown */}
            <div className="mt-4 border border-slate-200 rounded-xl overflow-hidden text-xs">
              <div className="bg-slate-100 font-bold px-3 py-1.5 text-slate-700 border-b border-slate-200 flex items-center justify-between">
                <span>{isDari ? 'خلاصه وضعیت مالی قرارداد پس از این تادیه:' : 'Contract Financial Balance Summary:'}</span>
                <span className="font-mono font-normal text-[11px] text-slate-500">Currency: {contract.currency || 'USD'}</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-y sm:divide-y-0 divide-slate-200 bg-slate-50/50 text-center">
                <div className="p-2.5">
                  <span className="text-[11px] text-slate-500 block">{isDari ? 'ارزش کل معامله' : 'Total Price'}</span>
                  <span className="font-bold font-mono text-slate-900 text-xs sm:text-sm">
                    ${contract.totalPrice.toLocaleString()}
                  </span>
                </div>
                <div className="p-2.5">
                  <span className="text-[11px] text-slate-500 block">{isDari ? 'مجموع قبلی' : 'Prior Paid'}</span>
                  <span className="font-bold font-mono text-slate-700 text-xs sm:text-sm">
                    ${previousPaymentsTotal.toLocaleString()}
                  </span>
                </div>
                <div className="p-2.5 bg-emerald-50/60">
                  <span className="text-[11px] text-emerald-800 font-semibold block">{isDari ? 'پرداختی این رسید' : 'This Slip'}</span>
                  <span className="font-black font-mono text-emerald-800 text-xs sm:text-sm">
                    +${payment.amount.toLocaleString()}
                  </span>
                </div>
                <div className="p-2.5 bg-amber-50/60">
                  <span className="text-[11px] text-amber-900 font-semibold block">{isDari ? 'باقیمانده حساب' : 'Remaining Balance'}</span>
                  <span className="font-extrabold font-mono text-amber-800 text-xs sm:text-sm">
                    ${balanceAfterThisPayment.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            {/* QR Code & Verification Authenticity Notice */}
            <div className="mt-4 p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center gap-4">
              <div className="p-1.5 bg-white rounded-lg border border-slate-300 shadow-2xs shrink-0">
                <QRCodeSVG
                  value={verificationUrl}
                  size={76}
                  level="H"
                  marginSize={1}
                  fgColor="#064e3b"
                  title="بارکد اصالت‌سنجی رسید تادیه املاک عطایی"
                />
              </div>
              <div className="text-xs text-slate-600 space-y-1">
                <div className="flex items-center gap-1.5 font-bold text-emerald-900">
                  <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>{isDari ? 'اصالت‌سنجی دیجیتال و بارکد معتبر رسمی' : 'Digital Verification & Authentic QR Code'}</span>
                </div>
                <p className="text-[11px] leading-relaxed text-slate-600">
                  {isDari
                    ? 'این رسید به صورت کامپیوتری در سیستم مرکزی املاک عطایی ثبت و دارای اعتبار قانونی می‌باشد. با اسکن بارکد فوق توسط کمره مبایل هوشمند، صحت و اعتبار سند فوراً قابل استعلام است.'
                    : 'This payment voucher is digitally registered in Attaie Properties core ledger. Scan this QR code with any smartphone camera to instantly verify its authenticity.'}
                </p>
                <div className="text-[10px] font-mono text-slate-400 truncate max-w-md">
                  Verification URL: {verificationUrl}
                </div>
              </div>
            </div>

            {/* Official Legal Signatures, Fingerprints, and Stamps Section */}
            <div className="mt-6 pt-4 border-t-2 border-dashed border-slate-300 grid grid-cols-3 gap-3 text-center text-xs">
              {/* Signature 1: Payer */}
              <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-200 flex flex-col justify-between h-28">
                <div>
                  <span className="font-bold text-slate-800 text-[11.5px] block">
                    {isDari ? 'امضا و اثر انگشت پرداخت‌کننده' : 'Payer Signature & Thumbprint'}
                  </span>
                  <span className="text-[10px] text-slate-500 font-medium">
                    {primaryBuyer?.fullName || 'خریدار محترم'}
                  </span>
                </div>
                <div className="border-b border-dotted border-slate-400 w-3/4 mx-auto my-1"></div>
                <span className="text-[10px] text-slate-400">{isDari ? 'محل امضا / شست' : 'Signature / Thumb'}</span>
              </div>

              {/* Signature 2: Finance Officer */}
              <div className="p-3 bg-emerald-50/50 rounded-xl border border-emerald-200 flex flex-col justify-between h-28">
                <div>
                  <span className="font-bold text-emerald-900 text-[11.5px] block">
                    {isDari ? 'امضا و مهر معتمد مالی و خزانه‌دار' : 'Finance Officer & Cashier'}
                  </span>
                  <span className="text-[10px] text-emerald-700 font-medium">
                    {payment.recordedBy || currentUser?.name || 'مدیریت مالی'}
                  </span>
                </div>
                <div className="border-b border-dotted border-emerald-400 w-3/4 mx-auto my-1"></div>
                <span className="text-[10px] text-emerald-700 font-semibold">{isDari ? 'مهر و امضای صندوق' : 'Cashier Stamp'}</span>
              </div>

              {/* Signature 3: General Director */}
              <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-200 flex flex-col justify-between h-28">
                <div>
                  <span className="font-bold text-slate-800 text-[11.5px] block">
                    {isDari ? 'مهر و تایید مدیریت عمومی' : 'General Management Seal'}
                  </span>
                  <span className="text-[10px] text-slate-500 font-medium">
                    {isDari ? 'شرکت خدمات املاک عطایی' : 'Attaie Properties Ltd.'}
                  </span>
                </div>
                <div className="border-b border-dotted border-slate-400 w-3/4 mx-auto my-1"></div>
                <span className="text-[10px] text-slate-400">{isDari ? 'مهر رسمی شرکت' : 'Official Seal'}</span>
              </div>
            </div>

            {/* Footer Legal Notes */}
            <div className="mt-4 pt-2 border-t border-slate-200 text-center text-[10px] text-slate-500 leading-tight">
              {isDari
                ? 'آدرس: کابل، افغانستان - خدمات املاک عطایی | شماره تماس: ۰۷۹۹۱۱۱۱۱۱ | هرگونه خط‌خوردگی یا تغییر در ارقام این سند بدون مهر رسمی فاقد اعتبار است.'
                : 'Attaie Properties, Kabul, Afghanistan | Tel: +93 799 111111 | Any unauthorized alterations without official seal render this voucher void.'}
            </div>
          </div>
        </div>

        {/* Bottom Action Footer (Hidden in Print) */}
        <div className="no-print bg-slate-50 px-6 py-3.5 border-t border-slate-200 flex items-center justify-between">
          <span className="text-xs text-slate-500">
            {isDari
              ? 'با کلیک بر روی چاپ، رسید رسمی در قالب استاندارد آماده پرینت یا ذخیره به شکل PDF می‌گردد.'
              : 'Click Print to output the official receipt voucher to printer or Save as PDF.'}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
            >
              {isDari ? 'بستن' : 'Close'}
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="px-5 py-2 text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl shadow-xs flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{isDari ? 'چاپ رسید / دانلود PDF' : 'Print Slip / PDF'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
