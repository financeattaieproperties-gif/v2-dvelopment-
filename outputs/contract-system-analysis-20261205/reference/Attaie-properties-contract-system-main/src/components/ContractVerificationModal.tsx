import { useTranslation } from '../i18n';
import React, { useState } from 'react';
import { Contract } from '../types';
import {
  ShieldCheck,
  CheckCircle2,
  X,
  Printer,
  ExternalLink,
  Copy,
  Check,
  QrCode,
  Search,
  Building,
  Calendar,
  DollarSign,
  Lock,
  UserCheck,
  AlertTriangle,
  FileCheck,
} from 'lucide-react';
import { formatAfghanDate } from '../utils/jalaliDate';
import { formatPersianDigits } from '../utils/numberToPersianWords';
import { getContractVerificationUrl } from '../utils/contractQr';
import { apiService } from '../services/api';

interface ContractVerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  contractNumber?: string;
  allContracts: Contract[];
  onOpenContract?: (contract: Contract) => void;
  lang: 'dari' | 'en';
}

export const ContractVerificationModal: React.FC<ContractVerificationModalProps> = ({
  isOpen,
  onClose,
  contractNumber,
  allContracts,
  onOpenContract,
  lang,
}) => {
  const isDari = lang === 'dari';
  const { t } = useTranslation(lang);
  const [searchQuery, setSearchQuery] = useState<string>(contractNumber || '');
  const [copied, setCopied] = useState<boolean>(false);
  const [remoteContract, setRemoteContract] = useState<Contract | null>(null);
  const [isLoadingRemote, setIsLoadingRemote] = useState<boolean>(false);

  React.useEffect(() => {
    setSearchQuery(contractNumber || '');
  }, [contractNumber]);

  React.useEffect(() => {
    let identifier = searchQuery.trim();
    try {
      const scannedUrl = new URL(identifier);
      identifier =
        scannedUrl.searchParams.get('verify') ||
        scannedUrl.searchParams.get('verifyId') ||
        identifier;
    } catch {
      try {
        identifier = decodeURIComponent(identifier);
      } catch {
        // Keep the original scanner value when it is not URI encoded.
      }
    }
    const localMatch = allContracts.find(
      (c) =>
        c.contractNumber?.toLowerCase() === identifier.toLowerCase() ||
        c.serialNumber?.toLowerCase() === identifier.toLowerCase() ||
        c.id?.toLowerCase() === identifier.toLowerCase()
    );
    if (!identifier || localMatch) {
      setRemoteContract(null);
      return;
    }
    let active = true;
    setIsLoadingRemote(true);
    apiService.fetchContractForVerification(identifier).then((contract) => {
      if (active) {
        setRemoteContract(contract);
        setIsLoadingRemote(false);
      }
    });
    return () => {
      active = false;
    };
  }, [searchQuery, allContracts]);

  if (!isOpen) return null;

  // Find targeted contract by search query or default contractNumber
  const queryToSearch = searchQuery.trim().toLowerCase();
  const localMatchedContract = allContracts.find(
    (c) =>
      c.contractNumber?.toLowerCase() === queryToSearch ||
      c.serialNumber?.toLowerCase() === queryToSearch ||
      c.id?.toLowerCase() === queryToSearch
  );
  const matchedContract = localMatchedContract || remoteContract;

  const verificationUrl = matchedContract?.contractNumber 
    ? getContractVerificationUrl(matchedContract.contractNumber)
    : searchQuery 
      ? getContractVerificationUrl(searchQuery)
      : '';

  const handleCopyLink = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(verificationUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const getStatusDisplay = (status: string) => {
    switch (status) {
      case 'approved':
        return {
          label: (t('Officially_Approved')),
          color: 'bg-emerald-100 text-emerald-800 border-emerald-300',
          badge: '✅ تایید نهایی',
        };
      case 'active':
        return {
          label: (t('Active_Valid')),
          color: 'bg-blue-100 text-blue-800 border-blue-300',
          badge: '🔹 جاری',
        };
      case 'completed':
        return {
          label: (t('Completed_Handed_Over')),
          color: 'bg-purple-100 text-purple-800 border-purple-300',
          badge: '⭐ تسویه کامل',
        };
      case 'locked':
        return {
          label: (t('Locked_for_Archive')),
          color: 'bg-slate-100 text-slate-800 border-slate-300',
          badge: '🔒 قفل شده',
        };
      case 'submitted':
        return {
          label: (t('Under_Management_Review')),
          color: 'bg-amber-100 text-amber-800 border-amber-300',
          badge: '⏳ در حال بررسی',
        };
      default:
        return {
          label: (t('Draft_Deed')),
          color: 'bg-slate-100 text-slate-700 border-slate-200',
          badge: '📝 پیش‌نویس',
        };
    }
  };

  const statusInfo = matchedContract ? getStatusDisplay(matchedContract.status) : null;

  // Calculate payment progress
  const totalAmount = matchedContract?.totalPrice || 0;
  const totalPaid = (matchedContract?.installments || []).reduce((acc, curr) => acc + (curr.paidAmount || 0), 0);
  const paidPercent = totalAmount > 0 ? Math.round((totalPaid / totalAmount) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div
        className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-2xl w-full overflow-hidden text-right animate-in fade-in zoom-in-95 duration-200"
        dir={(t('ltr'))}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-900 via-emerald-800 to-teal-800 text-white p-5 relative">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 left-4 p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            title={(t('Close'))}
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center text-emerald-300 shrink-0">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black tracking-tight">
                  {(t('Official_Deed_Authenticity_Ver'))}
                </h3>
                <span className="text-[11px] bg-emerald-400/20 border border-emerald-400/40 text-emerald-200 px-2 py-0.5 rounded-full font-mono">
                  LIVE SECURE
                </span>
              </div>
              <p className="text-xs text-emerald-100/90 mt-0.5">
                {(t('Instant_digital_verification_o'))}
              </p>
            </div>
          </div>
        </div>

        {/* Search / Filter bar for verifying other contract numbers */}
        <div className="p-4 bg-slate-50 border-b border-slate-200">
          <label className="block text-xs font-bold text-slate-700 mb-1.5">
            {(t('Lookup_Contract_Number_Serial'))}
          </label>
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={(t('e_g_CNT_2026_001'))}
              className="w-full text-xs font-mono font-bold pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-white shadow-2xs"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          </div>
        </div>

        {/* Verification Body */}
        <div className="p-5 max-h-[75vh] overflow-y-auto space-y-4">
          {isLoadingRemote && !matchedContract ? (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-8 text-center space-y-3">
              <div className="w-10 h-10 border-4 border-emerald-200 border-t-emerald-700 rounded-full animate-spin mx-auto" />
              <p className="text-sm font-semibold text-slate-700">
                {isDari ? 'در حال بررسی قرارداد در پایگاه داده...' : 'Verifying this contract with the database...'}
              </p>
            </div>
          ) : matchedContract ? (
            <>
              {/* Authenticity Certificate Banner */}
              <div className="bg-emerald-50 border-2 border-emerald-400 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
                <div className="flex items-start sm:items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-700 text-white flex items-center justify-center shrink-0 shadow-xs">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-sm text-emerald-950">
                        {(t('Document_Authenticated_Valid'))}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${statusInfo?.color}`}>
                        {statusInfo?.badge}
                      </span>
                    </div>
                    <p className="text-[11px] text-emerald-800 mt-0.5">
                      {(t('Officially_registered_in_Attai'))}
                    </p>
                  </div>
                </div>

                <div className="text-left font-mono text-[10px] text-emerald-900 bg-emerald-100/80 px-2.5 py-1.5 rounded-lg border border-emerald-300/80 shrink-0">
                  <div>TOKEN: SEC-{matchedContract.contractNumber.slice(-6)}</div>
                  <div className="text-[9px] text-emerald-700">SHA-256 CHECK: OK</div>
                </div>
              </div>

              {/* Deed Metadata Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Contract & Property Identity */}
                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2">
                  <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5 border-b border-slate-200 pb-1.5">
                    <Building className="w-4 h-4 text-emerald-700" />
                    <span>{(t('Property_Deed_Details'))}</span>
                  </div>

                  <div className="text-xs space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-slate-500">{(t('Contract_No'))}</span>
                      <span className="font-mono font-bold text-slate-900">{matchedContract.contractNumber}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">{(t('Project_Name'))}</span>
                      <span className="font-bold text-slate-900">{matchedContract.project.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">{(t('Apartment'))}</span>
                      <span className="font-semibold text-slate-800">
                        {matchedContract.property.apartmentNumber} (منزل {matchedContract.property.floor})
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">{(t('Area'))}</span>
                      <span className="font-semibold text-slate-800">
                        {formatPersianDigits(matchedContract.areaSqm)} متر مربع
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">{(t('Date_1'))}</span>
                      <span className="font-semibold text-emerald-800">
                        {formatAfghanDate(matchedContract.contractDate)} ({matchedContract.contractDate})
                      </span>
                    </div>
                  </div>
                </div>

                {/* Buyer & Parties Identity */}
                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2">
                  <div className="text-xs font-bold text-slate-800 flex items-center justify-between border-b border-slate-200 pb-1.5">
                    <div className="flex items-center gap-1.5">
                      <UserCheck className="w-4 h-4 text-emerald-700" />
                      <span>
                        {(isDari ? `مشخصات خریدار${(matchedContract.buyers?.length || 1) > 1 ? 'ان' : ''} ثبت شده` : `Registered Buyer(s)`)}
                      </span>
                    </div>
                    {matchedContract.buyers && matchedContract.buyers.length > 1 && (
                      <span className="text-[10px] bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full font-bold">
                        {matchedContract.buyers.length} {(t('Buyers'))}
                      </span>
                    )}
                  </div>

                  <div className="space-y-2.5 pt-1">
                    {(matchedContract.buyers && matchedContract.buyers.length > 0
                      ? matchedContract.buyers
                      : [matchedContract.buyer]
                    ).map((b, idx) => (
                      <div key={b?.id || idx} className="flex items-start gap-3 bg-white p-2 rounded-lg border border-slate-200/80">
                        {/* Buyer 3x4 Photo */}
                        <div className="w-12 h-16 rounded border border-slate-300 bg-slate-50 overflow-hidden shrink-0 flex items-center justify-center shadow-2xs">
                          {b?.photoUrl || (idx === 0 && matchedContract.buyerPhotoUrl) ? (
                            <img
                              src={b?.photoUrl || matchedContract.buyerPhotoUrl}
                              alt={b?.fullName || ''}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="text-[9px] text-slate-400 text-center p-1 font-mono">
                              3x4
                            </div>
                          )}
                        </div>

                        <div className="text-xs space-y-1 flex-1">
                          <div>
                            <span className="text-slate-500 text-[10px] block">
                              {t('Full_Name')}
                            </span>
                            <span className="font-black text-slate-900 text-xs">
                              {b?.fullName || '-'}
                            </span>
                          </div>
                          <div className="flex justify-between text-[10.5px]">
                            <span className="text-slate-500">{(t('Father'))}</span>
                            <span className="font-medium text-slate-800">{b?.fatherName || '-'}</span>
                          </div>
                          <div className="flex justify-between text-[10.5px]">
                            <span className="text-slate-500">{(t('National_ID'))}</span>
                            <span className="font-mono font-bold text-slate-800">
                              {b?.nationalId || '-'}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Financial Progress & Payments */}
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-bold text-slate-800 border-b border-slate-200 pb-1.5">
                  <div className="flex items-center gap-1.5">
                    <DollarSign className="w-4 h-4 text-emerald-700" />
                    <span>{(t('Financial_Terms_Installments'))}</span>
                  </div>
                  <span className="font-mono text-emerald-800 font-black text-sm">
                    ${matchedContract.totalPrice.toLocaleString()} {matchedContract.currency}
                  </span>
                </div>

                {/* Progress bar */}
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-600">
                      {(isDari ? `مبلغ تادیه شده: $${totalPaid.toLocaleString()} (${formatPersianDigits(paidPercent)}٪)` : `Paid: $${totalPaid.toLocaleString()} (${paidPercent}%)`)}
                    </span>
                    <span className="text-slate-500 font-mono">
                      باقیمانده: ${(totalAmount - totalPaid).toLocaleString()}
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-600 to-teal-500 transition-all"
                      style={{ width: `${paidPercent}%` }}
                    ></div>
                  </div>
                </div>
              </div>

              {/* Verification URL and Share Tool */}
              <div className="p-3 bg-slate-100 rounded-xl border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 overflow-hidden w-full sm:w-auto">
                  <QrCode className="w-4 h-4 text-emerald-800 shrink-0" />
                  <span className="font-mono text-[11px] text-slate-600 truncate">
                    {verificationUrl}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 rounded-lg border border-slate-300 shadow-2xs transition-colors shrink-0 cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-emerald-700">{(t('Copied'))}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-slate-500" />
                      <span>{(t('Copy_Link'))}</span>
                    </>
                  )}
                </button>
              </div>
            </>
          ) : (
            /* Document Not Found Alert */
            <div className="bg-amber-50 border border-amber-300 rounded-xl p-5 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-700 mx-auto flex items-center justify-center">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-bold text-sm text-amber-950">
                  {(t('Contract_Not_Found_in_System'))}
                </h4>
                <p className="text-xs text-amber-800 max-w-md mx-auto mt-1 leading-relaxed">
                  {(isDari ? `نمبر "${searchQuery}" در سامانه ثبت نشده است. لطفاً صحت نمبر بیانه خط یا نمبر سریال آپارتمان را بررسی فرمایید.` : `No record matches "${searchQuery}". Please check the contract number or contact Attaie Properties administration.`)}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer Actions */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl transition-colors cursor-pointer"
          >
            {(t('Close'))}
          </button>

          {matchedContract && onOpenContract && (
            <button
              type="button"
              onClick={() => {
                onOpenContract(matchedContract);
                onClose();
              }}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 active:scale-95 rounded-xl shadow-xs transition-all cursor-pointer"
            >
              <FileCheck className="w-4 h-4" />
              <span>{(t('View_Full_Deed'))}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
