import { useTranslation } from '../i18n';
import React, { useState, useEffect, useRef } from 'react';
import { Contract } from '../types';
import { apiService } from '../services/api';
import {
  Download,
  ArrowLeft,
  ShieldCheck,
  CheckCircle2,
  Lock,
  Camera,
  Upload,
  Trash2,
  Image as ImageIcon,
  User,
  Sliders,
  HelpCircle,
  Check,
  QrCode,
  ExternalLink,
  Copy,
  Edit3,
} from 'lucide-react';
import { UserRole } from '../types';
import { formatCurrencyWithWords, formatPersianDigits } from '../utils/numberToPersianWords';
import { formatAfghanDate, formatAfghanNumericDate } from '../utils/jalaliDate';
import { generateContractQRCode } from '../utils/contractQr.ts';
import { downloadPdfBlob, exportContractPagesToPdf } from '../utils/pdfExport';
import { ContractVerificationModal } from './ContractVerificationModal';
import { AttaieLogo } from './AttaieLogo';

interface ContractPrintViewProps {
  contract: Contract;
  onBack: () => void;
  lang: 'dari' | 'en';
  onUpdateBuyerPhoto?: (newPhotoUrl: string) => void;
  onUpdateContract?: (updatedContract: Contract) => void;
  allContracts?: Contract[];
  userRole?: UserRole;
}

const SAMPLE_BUYER_PHOTOS = [
  {
    label: 'عکس نمونه ۱',
    url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=300&h=400&fit=crop&crop=faces',
  },
  {
    label: 'عکس نمونه ۲',
    url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&h=400&fit=crop&crop=faces',
  },
  {
    label: 'عکس نمونه ۳',
    url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&h=400&fit=crop&crop=faces',
  },
  {
    label: 'عکس نمونه ۴',
    url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&h=400&fit=crop&crop=faces',
  },
];

/**
 * Utility to center-crop any uploaded picture into an exact 3:4 aspect ratio (3x4 cm standard ID)
 */
const process3x4Image = (file: File, onComplete: (dataUrl: string) => void) => {
  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 300;
      canvas.height = 400;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const sourceAspect = img.width / img.height;
        const targetAspect = 3 / 4;
        let sWidth = img.width;
        let sHeight = img.height;
        let sx = 0;
        let sy = 0;

        if (sourceAspect > targetAspect) {
          sWidth = img.height * targetAspect;
          sx = (img.width - sWidth) / 2;
        } else {
          sHeight = img.width / targetAspect;
          sy = (img.height - sHeight) / 2;
        }

        ctx.drawImage(img, sx, sy, sWidth, sHeight, 0, 0, 300, 400);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
        onComplete(dataUrl);
      } else {
        onComplete(e.target?.result as string);
      }
    };

    img.src = e.target?.result as string;
  };

  reader.readAsDataURL(file);
};

export const ContractPrintView: React.FC<ContractPrintViewProps> = ({
  contract,
  onBack,
  lang,
  onUpdateBuyerPhoto,
  onUpdateContract,
  allContracts = [],
  userRole = 'admin',
}) => {
  const isDari = lang === 'dari';
  const { t } = useTranslation(lang);
  const isAdmin = userRole === 'admin';
  const fileInputRef = useRef<HTMLInputElement>(null);
  const printableContractRef = useRef<HTMLDivElement>(null);

  const [buyerPhoto, setBuyerPhoto] = useState<string | undefined>(
    contract?.buyerPhotoUrl || contract?.buyer?.photoUrl
  );
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [showPresets, setShowPresets] = useState<boolean>(false);
  const [enforcePageBreaks, setEnforcePageBreaks] = useState<boolean>(true);
  const [showA4Guides, setShowA4Guides] = useState<boolean>(false);
  const [showPrintAssistant, setShowPrintAssistant] = useState<boolean>(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState<boolean>(false);
  const [pdfError, setPdfError] = useState<string>('');

  // Admin Quick-Edit Modals for Property Details and Clauses
  const [showEditPropertyModal, setShowEditPropertyModal] = useState<boolean>(false);
  const [tempPropertyDesc, setTempPropertyDesc] = useState<string>('');
  const [showEditClausesModal, setShowEditClausesModal] = useState<boolean>(false);
  const [tempClauses, setTempClauses] = useState<string>('');

  // Authenticity QR Code state
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [showVerificationModal, setShowVerificationModal] = useState<boolean>(false);

  // Print Preview Settings overlay state
  const [showPrintSettingsModal, setShowPrintSettingsModal] = useState<boolean>(false);
  const [printSettings, setPrintSettings] = useState({
    showQrCode: true,
    showSellerSignature: true,
    showBuyerSignature: true,
    showConstructionSignature: true,
    showCompanyStamp: true,
  });

  useEffect(() => {
    if (!contract) return;
    setBuyerPhoto(contract.buyerPhotoUrl || contract.buyer?.photoUrl);
  }, [contract, contract?.buyerPhotoUrl, contract?.buyer?.photoUrl]);

  // Generate crisp QR Code linking back to the system's contract status check
  useEffect(() => {
    if (!contract) return;
    const codeIdentifier = contract.contractNumber || contract.id;
    generateContractQRCode(codeIdentifier, { width: 280 })
      .then((url) => setQrDataUrl(url))
      .catch((err) => console.error('Failed to generate authenticity QR Code:', err));
  }, [contract?.id, contract?.contractNumber]);

  const handleApplyPhoto = (photoUrl: string) => {
    setBuyerPhoto(photoUrl);
    if (onUpdateBuyerPhoto) {
      onUpdateBuyerPhoto(photoUrl);
    }
    if (onUpdateContract) {
      onUpdateContract({
        ...contract,
        buyerPhotoUrl: photoUrl,
        buyer: {
          ...contract.buyer,
          photoUrl: photoUrl,
        },
      });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    process3x4Image(file, async (dataUrl) => {
      const response = await fetch(dataUrl);
      const blob = await response.blob();
      const uploadedUrl = await apiService.uploadContractFile(
        blob,
        `${contract.contractNumber}_buyer_photo.jpg`,
        'buyer_photo'
      );
      handleApplyPhoto(uploadedUrl || dataUrl);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    });
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      process3x4Image(file, async (dataUrl) => {
        const response = await fetch(dataUrl);
        const blob = await response.blob();
        const uploadedUrl = await apiService.uploadContractFile(
          blob,
          `${contract.contractNumber}_buyer_photo.jpg`,
          'buyer_photo'
        );
        handleApplyPhoto(uploadedUrl || dataUrl);
      });
    }
  };

  const handleRemovePhoto = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setBuyerPhoto(undefined);
    if (onUpdateBuyerPhoto) {
      onUpdateBuyerPhoto('');
    }
    if (onUpdateContract) {
      onUpdateContract({
        ...contract,
        buyerPhotoUrl: undefined,
        buyer: {
          ...contract.buyer,
          photoUrl: undefined,
        },
      });
    }
  };

  const handleDownloadPdf = async () => {
    setPdfError('');
    if (!contract) {
      setPdfError(isDari ? 'هیچ قراردادی برای ساخت PDF انتخاب نشده است.' : 'No contract is selected for PDF export.');
      return;
    }

    const root = printableContractRef.current;
    const pages: HTMLElement[] = root
      ? Array.from(root.querySelectorAll<HTMLElement>('.print-page'))
      : [];
    if (pages.length === 0) {
      const message = 'No printable contract pages were found.';
      console.error(message);
      setPdfError(isDari ? 'صفحات قرارداد برای ساخت PDF آماده نیستند.' : message);
      return;
    }

    setIsDownloadingPdf(true);
    root?.classList.add('pdf-capture-mode');
    try {
      const fileName = `${contract.contractNumber}_contract.pdf`;
      const { blob: pdfBlob, pageCount } = await exportContractPagesToPdf(pages, fileName);
      downloadPdfBlob(pdfBlob, fileName);

      if (pageCount !== 2) {
        setPdfError(
          isDari
            ? `PDF دانلود شد (${pageCount} صفحه). این سند معمولاً دو صفحه است.`
            : `PDF downloaded with ${pageCount} page(s). This deed is normally two pages.`
        );
      }

      // Download must not depend on API availability. Archive the file when the
      // contract already exists in the database; unsaved wizard previews still download locally.
      if (contract.id !== 'preview-id' && contract.id !== 'pdf-export-smoke-test') {
        try {
          const pdfUrl = await apiService.uploadContractFile(pdfBlob, fileName, 'signed_contract');
          if (pdfUrl) {
            const updatedContract = {
              ...contract,
              documents: [
                ...(contract.documents || []).filter((document) => document.category !== 'signed_contract'),
                {
                  id: `document-${Date.now()}`,
                  contractId: contract.id,
                  name: fileName,
                  category: 'signed_contract' as const,
                  fileSize: `${Math.round(pdfBlob.size / 1024)} KB`,
                  uploadDate: new Date().toISOString(),
                  url: pdfUrl,
                },
              ],
              updatedAt: new Date().toISOString(),
            };
            const saved = await apiService.updateContract(updatedContract);
            if (saved === true) {
              onUpdateContract?.(updatedContract);
            }
          }
        } catch (archiveError) {
          console.warn('PDF downloaded, but server archival was unavailable:', archiveError);
          setPdfError(
            isDari
              ? 'PDF دانلود شد؛ ذخیره نسخه آرشیف در سرور انجام نشد.'
              : 'PDF downloaded; server archival was unavailable.'
          );
        }
      }
    } catch (error) {
      console.error('Failed to generate contract PDF:', error);
      setPdfError(
        isDari
          ? 'ساخت PDF دو صفحه‌ای انجام نشد. لطفاً دوباره تلاش کنید.'
          : 'The two-page PDF could not be generated. Please try again.'
      );
    } finally {
      root?.classList.remove('pdf-capture-mode');
      setIsDownloadingPdf(false);
    }
  };

  const handleDownloadJson = () => {
    const dataStr =
      'data:text/json;charset=utf-8,' +
      encodeURIComponent(JSON.stringify(contract, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `${contract.contractNumber}_contract.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  if (!contract) {
    return (
      <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-4 max-w-md mx-auto my-12 shadow-sm">
        <p className="text-sm font-bold text-slate-700">
          {isDari ? 'هیچ قراردادی برای نمایش انتخاب نشده است.' : 'No contract selected for viewing.'}
        </p>
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl cursor-pointer"
        >
          {isDari ? 'بازگشت به لیست قراردادها' : 'Back to Contracts'}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Custom CSS Print Media Queries Scoped for A4 Legal Deed Formatting */}
      <style>{`
        .party-info-card {
          display: flex;
          flex-direction: row-reverse;
          align-items: stretch;
          gap: 0.75rem;
        }

        .party-info-photo {
          flex: 0 0 auto;
          margin: 0;
        }

        .party-info-table-wrap {
          display: flex;
          flex: 1 1 0%;
          min-width: 0;
        }

        .party-info-table {
          width: 100%;
          height: 100%;
          table-layout: fixed;
        }

        .party-info-table tbody {
          height: 100%;
        }

        .party-info-table tr {
          height: 25%;
        }

        .party-info-table td {
          box-sizing: border-box;
          padding: 6px 8px;
          font-size: 13px;
          line-height: 1.35;
          overflow-wrap: anywhere;
          vertical-align: middle;
        }

        .party-info-label-column {
          width: 18%;
        }

        .party-info-value-column {
          width: 32%;
        }

        .pdf-capture-mode .no-print,
        .pdf-capture-mode .no-print * {
          display: none !important;
        }

        @media print {
          @page {
            size: A4 portrait;
            margin: 5mm 8mm 5mm 8mm; /* Tighter margins to fit 2 pages */
          }

          html, body {
            background-color: #ffffff !important;
            color: #0f172a !important;
            direction: rtl !important;
            font-size: 8.5pt !important; /* Smaller baseline font */
            line-height: 1.35 !important; /* Tighter line height */
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          /* Compress standard paddings and margins for print to prevent overflow */
          .p-1\\.5, .p-2, .py-2, .px-2\\.5, .p-3, .py-1 {
            padding: 0.2rem 0.35rem !important;
          }
          .mb-2, .mb-3, .my-2, .my-6, .mt-6, .mt-2, .mb-4 {
            margin-bottom: 0.25rem !important;
            margin-top: 0.25rem !important;
          }
          .space-y-1 > :not([hidden]) ~ :not([hidden]) {
            margin-top: 0.15rem !important;
          }
          
          /* Reduce flex and grid gaps */
          .gap-2, .gap-3 {
            gap: 0.15rem !important;
          }
          
          /* Keep deed text at a real print size. rem-based utilities must not
             shrink against the 8.5pt page root or the tables become unreadable. */
          .text-xs {
            font-size: 8.5pt !important;
            line-height: 1.4 !important;
          }

          .text-sm {
            font-size: 9pt !important;
            line-height: 1.4 !important;
          }

          /* Table cells read like a filled form, not like text floating in the cell */
          #printable-contract table td,
          #printable-contract table th {
            font-size: 8.5pt !important;
            line-height: 1.45 !important;
            vertical-align: middle !important;
          }

          /* The ID tables sit beside the 3x4 cm photo, so stretch each row to
             that height and let the larger text fill the whole cell. */
          #printable-contract .party-info-table {
            height: 4cm !important;
            min-height: 4cm !important;
          }

          #printable-contract .party-info-table td {
            height: 25% !important;
            font-size: 10pt !important;
          }

          /* Hide all screen interface elements */
          .no-print,
          .no-print * {
            display: none !important;
          }

          /* Reset layout wrapper specifically for A4 paper */
          #printable-contract {
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 auto !important;
            padding: 0 !important;
            border: 1.5pt solid #047857 !important;
            box-shadow: none !important;
            border-radius: 0 !important;
            background: #ffffff !important;
          }

          .print-page {
            min-height: 287mm !important;
            box-sizing: border-box !important;
            padding: 4mm !important;
            display: flex !important;
            flex-direction: column !important;
            justify-content: space-between !important;
            gap: 2mm !important;
          }

          .print-page-two {
            break-before: page !important;
            page-break-before: always !important;
          }

          .print-page-break {
            display: none !important;
          }

          .print-page > .print-avoid-break {
            flex: 0 0 auto !important;
          }

          .print-page .mb-4,
          .print-page .mb-5,
          .print-page .mb-6 {
            margin-bottom: 0 !important;
          }

          .print-page .p-3 {
            padding: 0.45rem 0.55rem !important;
          }

          .print-page .p-1\\.5,
          .print-page .p-2 {
            padding: 0.3rem 0.4rem !important;
          }

          .seller-print-card {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }

          .seller-print-list {
            display: flex !important;
            flex-direction: column !important;
            gap: 2mm !important;
          }

          .seller-print-card table,
          .buyer-print-card table {
            height: 100% !important;
          }

          /* Force exact physical 3cm x 4cm ID photo frame */
          .photo-3x4-frame {
            width: 3cm !important;
            height: 4cm !important;
            min-width: 3cm !important;
            min-height: 4cm !important;
            max-width: 3cm !important;
            max-height: 4cm !important;
            box-sizing: border-box !important;
            border: 1pt solid #475569 !important;
          }

          /* Avoid breaking critical legal sections across pages */
          .print-avoid-break {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }

          .print-break-before {
            break-before: page !important;
            page-break-before: always !important;
          }

          table {
            width: 100% !important;
            border-collapse: collapse !important;
          }

          tr, td, th {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }

          /* Clean background colors for tables and headers */
          .bg-slate-50 {
            background-color: #f8fafc !important;
          }
          .bg-slate-100 {
            background-color: #f1f5f9 !important;
          }
          .bg-emerald-800 {
            background-color: #065f46 !important;
            color: #ffffff !important;
          }
          .bg-emerald-50 {
            background-color: #ecfdf5 !important;
          }
        }
      `}</style>

      {/* Top Action Bar (Hidden during Print) */}
      <div className="no-print bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-600 transition-colors cursor-pointer"
            title="بازگشت به لیست"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-slate-900 text-sm">
                {(t('Official_Deed_of_Purchase_Sale'))}
              </span>
              <span className="text-xs font-mono font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-sm">
                {contract.contractNumber}
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              {(t('A4_print_ready_legal_deed_with'))}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Quick Buyer 3x4 Photo Indicator & Trigger */}
          {buyerPhoto ? (
            <div className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>{(t('Buyer_3x4_Photo_Attached'))}</span>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-[11px] font-bold underline mr-1 text-emerald-700 hover:text-emerald-900 cursor-pointer"
                title="تغییر یا بارگذاری عکس جدید"
              >
                {(t('Change'))}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-lg transition-colors cursor-pointer"
              title="انتخاب عکس ۳×۴ پرسنلی برای خریدار"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>{(t('Attach_Buyer_3x4_Photo'))}</span>
            </button>
          )}

          {/* Verify Authenticity QR Button */}
          <button
            type="button"
            onClick={() => setShowVerificationModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-lg transition-colors cursor-pointer shadow-2xs"
            title="استعلام آنلاین اصالت سند و بررسی وضعیت QR"
          >
            <QrCode className="w-3.5 h-3.5 text-emerald-700" />
            <span>{(t('Verify_Status_QR'))}</span>
          </button>

          {/* A4 Settings & Print Assistant Toggle */}
          <button
            type="button"
            onClick={() => setShowPrintAssistant(!showPrintAssistant)}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
              showPrintAssistant
                ? 'bg-emerald-100 text-emerald-900 border-emerald-300 font-bold'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border-slate-200'
            }`}
            title="راهنما و تنظیمات چاپ A4"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>{(t('A4_Settings'))}</span>
          </button>

          {/* Print Preview Settings Overlay Toggle Button */}
          <button
            type="button"
            onClick={() => setShowPrintSettingsModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded-lg transition-colors cursor-pointer shadow-2xs"
            title="تنظیمات پیش‌نمایش چاپ و انتخاب نمایش QR و امضاها"
          >
            <Sliders className="w-3.5 h-3.5 text-amber-700" />
            <span>تنظیمات پیش‌نمایش چاپ</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadJson}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            title="دریافت نسخه داده‌ای JSON"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{(t('Export_JSON'))}</span>
          </button>

          <button
            type="button"
            data-testid="download-contract-pdf"
            onClick={handleDownloadPdf}
            disabled={isDownloadingPdf}
            className="flex items-center gap-2 px-4 py-1.5 text-xs font-black text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 disabled:cursor-wait rounded-lg shadow-sm transition-all cursor-pointer ring-2 ring-emerald-600/30"
            title="دریافت فایل PDF دو صفحه‌ای قرارداد"
          >
            <Download className="w-4 h-4" />
            <span>{isDownloadingPdf ? 'در حال ساخت PDF...' : 'دانلود PDF دو صفحه‌ای'}</span>
          </button>
        </div>
        {pdfError && (
          <p className="mt-2 text-xs font-semibold text-rose-700" role="alert">
            {pdfError}
          </p>
        )}
      </div>

      {/* Print Assistant Drawer / Options Box (Hidden during Print) */}
      {showPrintAssistant && (
        <div className="no-print bg-emerald-50/70 border border-emerald-200 rounded-xl p-4 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-emerald-800" />
                <span className="font-bold text-xs text-emerald-950">
                  {(t('A4_Print_Formatting_Guide'))}
                </span>
              </div>
              <p className="text-[11px] text-emerald-800 leading-relaxed">
                {(t('Document_is_formatted_for_stan'))}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer select-none bg-white px-3 py-1.5 rounded-lg border border-emerald-200 shadow-2xs">
                <input
                  type="checkbox"
                  checked={enforcePageBreaks}
                  onChange={(e) => setEnforcePageBreaks(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                />
                <span>{(t('A4_2_Page_Split'))}</span>
              </label>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer select-none bg-white px-3 py-1.5 rounded-lg border border-emerald-200 shadow-2xs">
                <input
                  type="checkbox"
                  checked={showA4Guides}
                  onChange={(e) => setShowA4Guides(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4 cursor-pointer"
                />
                <span>{(t('A4_Preview_Guide'))}</span>
              </label>

            </div>
          </div>
        </div>
      )}

      {/* Official Printable Legal Document Container */}
      <div
        className={`bg-white mx-auto p-6 sm:p-10 rounded-xl shadow-md border-2 border-slate-300 max-w-[850px] text-right text-slate-900 leading-relaxed font-sans transition-all print:p-4 print:border-2 print:border-emerald-800 print:shadow-none print:max-w-none print:w-full ${
          showA4Guides ? 'ring-4 ring-emerald-500/30 ring-offset-4' : ''
        }`}
        id="printable-contract"
        ref={printableContractRef}
        dir="rtl"
      >
        <div className="print-page print-page-one">
        {/* Document Header with Logo & Brand */}
        <div className="border-b-2 border-emerald-800 pb-4 mb-5 print-avoid-break">
          <div className="flex items-center justify-between">
            {/* Right: Company Title with AttaieLogo */}
            <div>
              <AttaieLogo size="md" />
              <div className="text-[10px] text-slate-600 font-medium mt-1">
                مجری پروژه‌های لوکس ساختمانی و رهایشی در افغانستان
              </div>
            </div>

            {/* Center: Official Title */}
            <div className="text-center px-2">
              <div className="inline-block bg-emerald-800 text-white font-naskh font-bold px-4 py-1.5 rounded-md text-base sm:text-lg shadow-xs">
                بیانه خط فروش جایداد
              </div>
              <div className="text-[11px] font-semibold text-slate-600 mt-1">
                (بیانه خط رسمی پیش‌فروش آپارتمان)
              </div>
            </div>

            {/* Left: Contract Identifiers & Smart Authenticity QR Code */}
            <div className="flex items-center gap-2.5 bg-slate-50 p-2 rounded-lg border border-slate-200 shadow-2xs">
              {/* Scannable Authenticity QR Code */}
              {printSettings.showQrCode && (
                <div
                  className="flex flex-col items-center justify-center shrink-0 cursor-pointer group"
                  onClick={() => setShowVerificationModal(true)}
                  title={(t('Click_to_verify_deed_authentic'))}
                >
                  <div className="w-[66px] h-[66px] sm:w-[74px] sm:h-[74px] print:w-[2.2cm] print:h-[2.2cm] p-0.5 sm:p-1 bg-white border-2 border-emerald-800 rounded-md overflow-hidden flex items-center justify-center group-hover:border-emerald-950 group-hover:shadow-xs transition-all relative">
                    {qrDataUrl ? (
                      <img
                        src={qrDataUrl}
                        alt={`Authenticity QR for ${contract.contractNumber}`}
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-slate-100 text-[8px] font-mono text-slate-400">
                        QR CODE
                      </div>
                    )}
                    {/* Small badge in screen mode */}
                    <span
                      className="no-print absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-emerald-500 ring-1 ring-white"
                      title="QR Code اصالت‌سنجی هوشمند فعال است"
                    ></span>
                  </div>
                  <span className="text-[7.5px] font-sans font-extrabold text-emerald-900 mt-0.5 text-center leading-tight">
                    {(t('Scan_to_Verify'))}
                  </span>
                </div>
              )}

              {/* Contract Identifiers */}
              <div className="text-left font-mono text-xs space-y-0.5 border-r border-slate-200 pr-2">
                <div>
                  <span className="text-slate-500 font-sans text-[10px]">شماره: </span>
                  <span className="font-bold text-slate-900 text-xs">{contract.contractNumber}</span>
                </div>
                <div>
                  <span className="text-slate-500 font-sans text-[10px]">سریال: </span>
                  <span className="font-bold text-slate-800 text-[11px]">{contract.serialNumber}</span>
                </div>
                <div>
                  <span className="text-slate-500 font-sans text-[10px]">تاریخ شمسی: </span>
                  <span className="font-bold text-emerald-800 font-sans text-[11px]">
                    {formatAfghanDate(contract.contractDate)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 font-sans text-[10px]">Date: </span>
                  <span className="text-slate-700 text-[11px]">{contract.contractDate}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 1: مشخصات جایداد (Single Box containing info entered by Admin, formatted like شرایط و قوانین بیانه خط) */}
        <div className="mb-4 print-avoid-break">
          <div className="bg-slate-100 font-bold text-xs py-1 px-2.5 rounded-md border-r-4 border-emerald-700 text-slate-800 mb-2 font-naskh text-sm flex items-center justify-between">
            <span>۱. مشخصات جایداد</span>
            {isAdmin && onUpdateContract && (
              <button
                type="button"
                onClick={() => {
                  setTempPropertyDesc(
                    contract.propertyDescription ||
                      `یک باب آپارتمان رهایشی واقع در مجتمع ${contract.project?.name || ''}، منزل ${contract.property?.floor || ''}، آپارتمان نمبر ${contract.property?.apartmentNumber || ''}، به مساحت ${contract.areaSqm} متر مربع، دارای ${contract.property?.rooms || ''} اتاق، واقع در ${contract.project?.address || contract.property?.address || ''} با نمبر سریال ${contract.serialNumber || contract.property?.serialNumber || ''}`
                  );
                  setShowEditPropertyModal(true);
                }}
                className="no-print text-[10px] text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-0.5 rounded-md border border-emerald-300 cursor-pointer font-sans flex items-center gap-1 font-semibold transition-all"
                title="ویرایش مستقیم مشخصات جایداد توسط مسول کل"
              >
                <Edit3 className="w-3 h-3" />
                <span>{(t('Edit_Property_Details_Admin'))}</span>
              </button>
            )}
          </div>
          <div className="text-[11px] leading-relaxed text-slate-800 bg-slate-50 p-3 rounded-lg border border-slate-200 font-naskh whitespace-pre-line">
            {contract.propertyDescription ||
              `یک باب آپارتمان رهایشی واقع در مجتمع ${contract.project?.name || ''}، منزل ${contract.property?.floor || ''}، آپارتمان نمبر ${contract.property?.apartmentNumber || ''}، به مساحت ${contract.areaSqm} متر مربع، دارای ${contract.property?.rooms || ''} اتاق، واقع در ${contract.project?.address || contract.property?.address || ''} با نمبر سریال ${contract.serialNumber || contract.property?.serialNumber || ''}`}
          </div>
        </div>

        {/* SECTION 2: مشخصات فروشندگان (Sellers with 3x4 Photo & Info Table) */}
        <div className="mb-4 print-avoid-break">
          <div className="bg-slate-100 font-bold text-xs py-1 px-2.5 rounded-md border-r-4 border-emerald-700 text-slate-800 mb-2 font-naskh text-sm flex items-center justify-between">
            <span>۲. مشخصات فروشنده(ها) / مالکین زمین (همراه با عکس ۳×۴)</span>
            {contract.sellers.length > 1 && (
              <span className="text-[11px] font-normal text-slate-500">
                (تعداد {contract.sellers.length} نفر مالک)
              </span>
            )}
          </div>
          <div className="space-y-2">
            {contract.sellers.map((seller, idx) => (
              <div
                key={seller.id || idx}
                className="seller-print-card party-info-card border border-slate-300 p-2 rounded-md bg-white shadow-xs overflow-hidden"
              >
                {/* Photo Frame (Forced to Left) */}
                <div className="photo-3x4-frame party-info-photo w-[84px] h-[112px] sm:w-[96px] sm:h-[128px] print:w-[3cm] print:h-[4cm] rounded border-2 border-slate-300 bg-slate-100 flex flex-col items-center justify-center overflow-hidden shadow-xs relative">
                  {seller.photoUrl ? (
                    <img
                      src={seller.photoUrl}
                      alt={seller.fullName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="text-center p-1">
                      <span className="text-[10px] text-slate-400 font-bold block">عکس رسمی</span>
                      <span className="text-[9px] text-slate-400">۳×۴ سانتی‌متر</span>
                    </div>
                  )}
                  <div className="absolute bottom-0 inset-x-0 bg-slate-900/60 text-[8px] text-white text-center py-0.5 font-mono print:hidden">
                    3x4 cm
                  </div>
                </div>

                {/* Info Table */}
                <div className="party-info-table-wrap overflow-hidden">
                  <table className="party-info-table w-full text-xs border border-slate-300 bg-white">
                    <colgroup>
                      <col className="party-info-label-column" />
                      <col className="party-info-value-column" />
                      <col className="party-info-label-column" />
                      <col className="party-info-value-column" />
                    </colgroup>
                    <tbody>
                      <tr className="border-b border-slate-200">
                        <td className="bg-slate-50 font-bold p-1.5 w-24 border-l border-slate-200">نام و تخلص:</td>
                        <td className="p-1.5 font-bold text-slate-900">{seller.fullName}</td>
                        <td className="bg-slate-50 font-bold p-1.5 w-24 border-l border-slate-200">نمبر تذکره:</td>
                        <td className="p-1.5 font-mono font-semibold" dir="rtl">{seller.nationalId}</td>
                      </tr>
                      <tr className="border-b border-slate-200">
                        <td className="bg-slate-50 font-bold p-1.5 w-24 border-l border-slate-200">نام پدر:</td>
                        <td className="p-1.5">{seller.fatherName}</td>
                        <td className="bg-slate-50 font-bold p-1.5 w-24 border-l border-slate-200">تخلص / جد:</td>
                        <td className="p-1.5">{seller.lineageName}</td>
                      </tr>
                      <tr className="border-b border-slate-200">
                        <td className="bg-slate-50 font-bold p-1.5 w-24 border-l border-slate-200">تاریخ تولد:</td>
                        <td colSpan={3} className="p-1.5">{seller.birthDate}</td>
                      </tr>
                      <tr>
                        <td className="bg-slate-50 font-bold p-1.5 w-24 border-l border-slate-200">سکونت اصلی:</td>
                        <td className="p-1.5">{seller.permanentResidence}</td>
                        <td className="bg-slate-50 font-bold p-1.5 w-24 border-l border-slate-200">سکونت فعلی:</td>
                        <td className="p-1.5">{seller.currentResidence}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* SECTION 3: مشخصات مسول ساخت و ساز */}
        <div className="mb-4 print-avoid-break">
          <div className="bg-slate-100 font-bold text-xs py-1 px-2.5 rounded-md border-r-4 border-emerald-700 text-slate-800 mb-2 font-naskh text-sm">
            ۳. مشخصات مسول ساخت و ساز
          </div>
          <div className="party-info-card border border-slate-300 p-2 rounded-md bg-white shadow-xs overflow-hidden">
            {/* Photo Frame (Forced to Left) */}
            <div className="photo-3x4-frame party-info-photo w-[84px] h-[112px] sm:w-[96px] sm:h-[128px] print:w-[3cm] print:h-[4cm] rounded border-2 border-slate-300 bg-slate-100 flex flex-col items-center justify-center overflow-hidden shadow-xs relative">
              {contract.constructionResponsible.photoUrl ? (
                <img
                  src={contract.constructionResponsible.photoUrl}
                  alt={contract.constructionResponsible.fullName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-center p-1">
                  <span className="text-[10px] text-slate-400 font-bold block">عکس رسمی</span>
                  <span className="text-[9px] text-slate-400">۳×۴ سانتی‌متر</span>
                </div>
              )}
              <div className="absolute bottom-0 inset-x-0 bg-slate-900/60 text-[8px] text-white text-center py-0.5 font-mono print:hidden">
                3x4 cm
              </div>
            </div>

            {/* Info Table */}
            <div className="party-info-table-wrap overflow-hidden">
              <table className="party-info-table w-full text-xs border border-slate-300 bg-white">
                <colgroup>
                  <col className="party-info-label-column" />
                  <col className="party-info-value-column" />
                  <col className="party-info-label-column" />
                  <col className="party-info-value-column" />
                </colgroup>
                <tbody>
                  <tr className="border-b border-slate-200">
                    <td className="bg-slate-50 font-bold p-1.5 w-24 border-l border-slate-200">نام و تخلص:</td>
                    <td className="p-1.5 font-bold text-slate-900">{contract.constructionResponsible.fullName}</td>
                    <td className="bg-slate-50 font-bold p-1.5 w-24 border-l border-slate-200">نمبر تذکره:</td>
                    <td className="p-1.5 font-mono" dir="rtl">{contract.constructionResponsible.nationalId}</td>
                  </tr>
                  <tr className="border-b border-slate-200">
                    <td className="bg-slate-50 font-bold p-1.5 w-24 border-l border-slate-200">نام پدر:</td>
                    <td className="p-1.5">{contract.constructionResponsible.fatherName}</td>
                    <td className="bg-slate-50 font-bold p-1.5 w-24 border-l border-slate-200">تخلص / جد:</td>
                    <td className="p-1.5">{contract.constructionResponsible.lineageName}</td>
                  </tr>
                  <tr className="border-b border-slate-200">
                    <td className="bg-slate-50 font-bold p-1.5 w-24 border-l border-slate-200">تاریخ تولد:</td>
                    <td colSpan={3} className="p-1.5">{contract.constructionResponsible.birthDate}</td>
                  </tr>
                  <tr>
                    <td className="bg-slate-50 font-bold p-1.5 w-24 border-l border-slate-200">سکونت اصلی:</td>
                    <td className="p-1.5">{contract.constructionResponsible.permanentResidence}</td>
                    <td className="bg-slate-50 font-bold p-1.5 w-24 border-l border-slate-200">سکونت فعلی:</td>
                    <td className="p-1.5">{contract.constructionResponsible.currentResidence}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* SECTION 4: مشخصات خریدار(ها) (Buyers with 3x4 Photo & Contact Info) */}
        <div className="mb-4 print-avoid-break">
          <div className="bg-slate-100 font-bold text-xs py-1 px-2.5 rounded-md border-r-4 border-emerald-700 text-slate-800 mb-2 font-naskh text-sm flex items-center justify-between">
            <span>
              ۴. مشخصات طرف دوم / خریدار{(contract.buyers && contract.buyers.length > 1) ? 'ان' : ''} (همراه با عکس ۳×۴)
            </span>
            {contract.buyers && contract.buyers.length > 1 && (
              <span className="text-[11px] font-normal text-slate-500">
                (تعداد {contract.buyers.length} نفر خریدار)
              </span>
            )}
          </div>

          {/* Hidden Input for Buyer 3x4 Photo Upload */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileChange}
          />

          <div className="seller-print-list space-y-2">
            {(contract.buyers && contract.buyers.length > 0 ? contract.buyers : [contract.buyer]).map((buyerItem, bIdx) => {
              const currentItemPhoto = bIdx === 0 ? (buyerPhoto || buyerItem.photoUrl) : buyerItem.photoUrl;

              return (
                <div
                  key={buyerItem.id || bIdx}
                  className="buyer-print-card party-info-card border border-slate-300 p-2 rounded-md bg-white shadow-xs overflow-hidden"
                >
                  {/* Official 3x4 cm Photo Frame */}
                  <div className="photo-3x4-frame party-info-photo shrink-0 flex flex-col items-center relative z-10">
                    {currentItemPhoto ? (
                      /* 1. Photo is Present: Exactly 3x4 cm */
                      <div
                        className="w-[84px] h-[112px] sm:w-[96px] sm:h-[128px] print:w-[3cm] print:h-[4cm] rounded border-2 border-slate-300 print:border-slate-500 bg-slate-100 flex flex-col items-center justify-center overflow-hidden shadow-xs relative group"
                        title="عکس رسمی ۳×۴ خریدار"
                      >
                        <img
                          src={currentItemPhoto}
                          alt={buyerItem.fullName}
                          className="w-full h-full object-cover"
                        />

                        {/* Screen-only overlay buttons on hover */}
                        {bIdx === 0 && (
                          <div className="no-print absolute inset-0 bg-slate-950/70 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1.5 p-1 text-white">
                            <button
                              type="button"
                              onClick={() => fileInputRef.current?.click()}
                              className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[10px] font-bold flex items-center gap-1 w-full justify-center transition-colors cursor-pointer"
                              title="تغییر عکس خریدار"
                            >
                              <Camera className="w-3 h-3" />
                              <span>تغییر</span>
                            </button>
                            <button
                              type="button"
                              onClick={handleRemovePhoto}
                              className="px-2 py-1 bg-rose-600/90 hover:bg-rose-700 text-white rounded text-[10px] font-bold flex items-center gap-1 w-full justify-center transition-colors cursor-pointer"
                              title="حذف عکس"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>حذف</span>
                            </button>
                          </div>
                        )}

                        {/* 3x4 cm Badge on screen */}
                        <div className="no-print absolute bottom-0 inset-x-0 bg-slate-900/75 text-[8px] text-white text-center py-0.5 font-mono group-hover:hidden">
                          3x4 cm
                        </div>
                      </div>
                    ) : (
                      /* 2. Photo is Missing: Official 3x4 cm Placeholder Field */
                      <div className="relative">
                        {/* Screen View: Interactive Drag/Click Upload Box */}
                        <div
                          onClick={() => {
                            if (bIdx === 0) fileInputRef.current?.click();
                          }}
                          onDragOver={(e) => {
                            e.preventDefault();
                            if (bIdx === 0) setIsDragging(true);
                          }}
                          onDragLeave={() => setIsDragging(false)}
                          onDrop={bIdx === 0 ? handleDrop : undefined}
                          className={`no-print w-[84px] h-[112px] sm:w-[96px] sm:h-[128px] rounded-lg border-2 border-dashed transition-all flex flex-col items-center justify-center text-center p-2 cursor-pointer group select-none ${
                            isDragging && bIdx === 0
                              ? 'border-emerald-500 bg-emerald-100/70 scale-105 shadow-md'
                              : 'border-emerald-400/80 hover:border-emerald-600 bg-emerald-50/40 hover:bg-emerald-50 text-slate-600'
                          }`}
                          title="جهت بارگذاری عکس ۳×۴ خریدار کلیک کنید"
                        >
                          <div className="w-7 h-7 rounded-full bg-emerald-100 group-hover:bg-emerald-200 flex items-center justify-center text-emerald-700 transition-colors mb-1">
                            <Camera className="w-4 h-4 group-hover:scale-110 transition-transform" />
                          </div>
                          <span className="text-[10px] font-bold text-slate-800 leading-tight block">
                            عکس ۳×۴ خریدار {contract.buyers && contract.buyers.length > 1 ? (bIdx + 1) : ''}
                          </span>
                          <span className="text-[8.5px] text-emerald-700 font-medium mt-0.5 block">
                            بارگذاری تصویر
                          </span>
                          <span className="text-[7.5px] font-mono text-slate-400 mt-1 px-1 bg-white/80 rounded border border-slate-200">
                            3x4 cm
                          </span>
                        </div>

                        {/* Print View: Official Legal Stamp / Photo Attachment Box */}
                        <div className="photo-3x4-frame hidden print:flex print:w-[3cm] print:h-[4cm] print:border-2 print:border-dashed print:border-slate-500 print:bg-white flex-col items-center justify-center p-2 text-center shrink-0">
                          <div className="w-7 h-7 border border-slate-400 rounded-full flex items-center justify-center text-[10px] text-slate-500 mb-1">
                            👤
                          </div>
                          <span className="text-[9px] font-bold text-slate-800 block">
                            محل الصاق عکس رسمی
                          </span>
                          <span className="text-[8.5px] font-bold text-slate-700 block mt-0.5">
                            ۳ × ۴ سانتی‌متر
                          </span>
                          <span className="text-[8px] text-slate-500 block mt-0.5">
                            (خریدار {contract.buyers && contract.buyers.length > 1 ? (bIdx + 1) : ''})
                          </span>
                        </div>

                        {/* Quick Preset Selector for Easy Testing */}
                        {bIdx === 0 && (
                          <div className="no-print mt-1 flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setShowPresets(!showPresets);
                              }}
                              className="text-[9px] text-slate-500 hover:text-emerald-700 underline font-medium cursor-pointer"
                            >
                              {showPresets ? 'بستن نمونه‌ها' : 'عکس‌های نمونه'}
                            </button>
                          </div>
                        )}

                        {showPresets && bIdx === 0 && (
                          <div className="no-print absolute top-full mt-1 right-0 z-30 bg-white border border-slate-200 rounded-lg shadow-xl p-2 w-48">
                            <span className="text-[10px] font-bold text-slate-700 block mb-1">
                              انتخاب عکس پرسنلی آماده:
                            </span>
                            <div className="grid grid-cols-2 gap-1.5">
                              {SAMPLE_BUYER_PHOTOS.map((sample, sIdx) => (
                                <button
                                  key={sIdx}
                                  type="button"
                                  onClick={() => {
                                    handleApplyPhoto(sample.url);
                                    setShowPresets(false);
                                  }}
                                  className="flex items-center gap-1 p-1 rounded hover:bg-emerald-50 border border-slate-200 text-right cursor-pointer"
                                >
                                  <img
                                    src={sample.url}
                                    alt={sample.label}
                                    className="w-5 h-6 object-cover rounded"
                                  />
                                  <span className="text-[9px] text-slate-700 font-medium">
                                    {sample.label}
                                  </span>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Buyer Details Table */}
                  <div className="party-info-table-wrap overflow-hidden relative z-0">
                    <table className="party-info-table w-full text-xs border border-slate-300 bg-white">
                      <colgroup>
                        <col className="party-info-label-column" />
                        <col className="party-info-value-column" />
                        <col className="party-info-label-column" />
                        <col className="party-info-value-column" />
                      </colgroup>
                      <tbody>
                        <tr className="border-b border-slate-200">
                          <td className="bg-slate-50 font-bold p-1.5 w-24 border-l border-slate-200">
                            نام و تخلص:
                          </td>
                          <td className="p-1.5 font-bold text-slate-900">
                            {buyerItem.fullName}
                            {contract.buyers && contract.buyers.length > 1 && (
                              <span className="text-[10px] font-normal text-emerald-800 mr-2">
                                (خریدار شماره {bIdx + 1})
                              </span>
                            )}
                          </td>
                          <td className="bg-slate-50 font-bold p-1.5 w-24 border-l border-slate-200">نمبر تذکره:</td>
                          <td className="p-1.5 font-mono font-semibold" dir="rtl">{buyerItem.nationalId}</td>
                        </tr>
                        <tr className="border-b border-slate-200">
                          <td className="bg-slate-50 font-bold p-1.5 w-24 border-l border-slate-200">نام پدر:</td>
                          <td className="p-1.5">{buyerItem.fatherName}</td>
                          <td className="bg-slate-50 font-bold p-1.5 w-24 border-l border-slate-200">تخلص / جد:</td>
                          <td className="p-1.5">{buyerItem.lineageName}</td>
                        </tr>
                        <tr className="border-b border-slate-200">
                          <td className="bg-slate-50 font-bold p-1.5 w-24 border-l border-slate-200">تاریخ تولد:</td>
                          <td className="p-1.5">{buyerItem.birthDate}</td>
                          <td className="bg-slate-50 font-bold p-1.5 w-24 border-l border-slate-200">شماره تماس:</td>
                          <td className="p-1.5 font-mono font-bold text-slate-800" dir="ltr">{buyerItem.phone}</td>
                        </tr>
                        <tr>
                          <td className="bg-slate-50 font-bold p-1.5 w-24 border-l border-slate-200">سکونت اصلی:</td>
                          <td className="p-1.5">{buyerItem.permanentResidence}</td>
                          <td className="bg-slate-50 font-bold p-1.5 w-24 border-l border-slate-200">سکونت فعلی:</td>
                          <td className="p-1.5">{buyerItem.currentResidence}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* SECTION 5: مشخصات آپارتمان و حدود اربعه */}
        <div className="mb-4 print-avoid-break">
          <div className="bg-slate-100 font-bold text-xs py-1 px-2.5 rounded-md border-r-4 border-emerald-700 text-slate-800 mb-2 font-naskh text-sm">
            ۵. مشخصات آپارتمان و حدود اربعه
          </div>
          <table className="w-full text-xs border border-slate-300">
            <tbody>
              <tr className="border-b border-slate-200">
                <td className="bg-slate-50 font-bold p-1.5 w-28 border-l border-slate-200">نمبر سریال آپارتمان:</td>
                <td className="p-1.5 font-mono font-bold text-emerald-800">{contract.property.serialNumber || contract.serialNumber}</td>
                <td className="bg-slate-50 font-bold p-1.5 w-28 border-l border-slate-200">نمبر آپارتمان:</td>
                <td className="p-1.5 font-mono font-bold text-slate-900">{contract.property.apartmentNumber}</td>
              </tr>
              <tr className="border-b border-slate-200">
                <td className="bg-slate-50 font-bold p-1.5 border-l border-slate-200">منزل:</td>
                <td className="p-1.5 font-semibold">{contract.property.floor}</td>
                <td className="bg-slate-50 font-bold p-1.5 border-l border-slate-200">تعداد اتاق‌ها:</td>
                <td className="p-1.5">{contract.property.rooms}</td>
              </tr>
              <tr className="border-b border-slate-200">
                <td className="bg-slate-50 font-bold p-1.5 border-l border-slate-200">مساحت کل:</td>
                <td className="p-1.5 font-bold font-mono">{contract.areaSqm} متر مربع</td>
                <td className="bg-slate-50 font-bold p-1.5 border-l border-slate-200">جهت آپارتمان:</td>
                <td className="p-1.5">{contract.property.direction}</td>
              </tr>
              <tr>
                <td className="bg-slate-50 font-bold p-1.5 border-l border-slate-200">آدرس دقیق جایداد:</td>
                <td colSpan={3} className="p-1.5 text-slate-800">{contract.property.address}</td>
              </tr>
            </tbody>
          </table>

          {/* Boundaries (حدود اربعه) */}
          <div className="mt-2 text-xs grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-50 p-2 rounded-md border border-slate-200">
            <div>
              <span className="font-bold text-slate-700">شرقاً: </span>
              <span className="text-slate-900">{contract.property.eastBoundary}</span>
            </div>
            <div>
              <span className="font-bold text-slate-700">غرباً: </span>
              <span className="text-slate-900">{contract.property.westBoundary}</span>
            </div>
            <div>
              <span className="font-bold text-slate-700">شمالاً: </span>
              <span className="text-slate-900">{contract.property.northBoundary}</span>
            </div>
            <div>
              <span className="font-bold text-slate-700">جنوباً: </span>
              <span className="text-slate-900">{contract.property.southBoundary}</span>
            </div>
          </div>
        </div>

        {/* A4 Page Break Divider (splits deed neatly into Page 1 and Page 2 on A4) */}
        {enforcePageBreaks && (
          <div className="print-page-break print-break-before">
            <div className="no-print my-6 py-2 border-y-2 border-dashed border-slate-300 bg-slate-50 rounded-lg flex items-center justify-between px-4 text-slate-500 text-xs font-semibold">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>{(t('A4_Standard_Sheet_1_Sheet_2_Bo'))}</span>
              </div>
              <span className="font-mono text-[11px] text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200">
                A4 Page 1 ➜ Page 2
              </span>
            </div>
          </div>
        )}
        </div>

        <div className="print-page print-page-two">
        {/* SECTION 6: قیمت و شرایط مالی (Pricing & Words) */}
        <div className="mb-4 print-avoid-break">
          <div className="bg-slate-100 font-bold text-xs py-1 px-2.5 rounded-md border-r-4 border-emerald-700 text-slate-800 mb-2 font-naskh text-sm">
            ۶. قیمت کل و شرایط مالی معامله
          </div>
          <table className="w-full text-xs border border-slate-300">
            <tbody>
              <tr className="border-b border-slate-200">
                <td className="bg-slate-50 font-bold p-2 w-32 border-l border-slate-200">
                  قیمت فی متر مربع:
                </td>
                <td className="p-2 font-mono font-bold text-slate-900">
                  ${contract.pricePerSqm.toLocaleString()} {contract.currency}
                </td>
                <td className="bg-slate-50 font-bold p-2 w-32 border-l border-slate-200">
                  قیمت مجموعی کل:
                </td>
                <td className="p-2 font-mono font-extrabold text-emerald-800 text-sm">
                  ${contract.totalPrice.toLocaleString()} {contract.currency}
                </td>
              </tr>
              <tr>
                <td className="bg-slate-50 font-bold p-2 border-l border-slate-200">
                  قیمت مجموعی به حروف:
                </td>
                <td colSpan={3} className="p-2 font-bold font-naskh text-emerald-900 text-sm">
                  {formatCurrencyWithWords(contract.totalPrice, contract.currency)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* SECTION 7: جدول اقساط ۵‌گانه (Installment Schedule) */}
        <div className="mb-5 print-avoid-break">
          <div className="bg-slate-100 font-bold text-xs py-1 px-2.5 rounded-md border-r-4 border-emerald-700 text-slate-800 mb-2 font-naskh text-sm">
            ۷. جدول زمان‌بندی و تادیه اقساط ۵‌گانه
          </div>
          <table className="w-full text-xs border border-slate-300 text-right">
            <thead className="bg-slate-50 font-bold text-slate-700 border-b border-slate-200">
              <tr>
                <th className="p-1.5 w-12 text-center">قسط</th>
                <th className="p-1.5">مرحله تادیه و شرح تعهد</th>
                <th className="p-1.5 w-20 text-center">فیصدی</th>
                <th className="p-1.5 w-28 text-center">تاریخ موعد</th>
                <th className="p-1.5 w-32 text-left">مبلغ قسط</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {(contract.installments || []).map((inst) => (
                <tr key={inst.id}>
                  <td className="p-1.5 text-center font-bold text-slate-700">
                    {inst.installmentNumber}
                  </td>
                  <td className="p-1.5">{inst.description}</td>
                  <td className="p-1.5 text-center font-mono font-bold">
                    {inst.percentage}٪
                  </td>
                  <td className="p-1.5 text-center font-mono">
                    {inst.dueDate ? formatAfghanNumericDate(inst.dueDate) : 'طبق پیشرفت کار'}
                  </td>
                  <td className="p-1.5 text-left font-mono font-bold">
                    ${inst.scheduledAmount.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* SECTION 8: شرایط و قوانین بیانه خط (11 Legal Clauses) */}
        <div className="mb-6 print-avoid-break">
          <div className="bg-slate-100 font-bold text-xs py-1 px-2.5 rounded-md border-r-4 border-emerald-700 text-slate-800 mb-2 font-naskh text-sm flex items-center justify-between">
            <span>۸. شرایط، مقررات و تعهدات قانونی بیانه خط</span>
            {isAdmin && onUpdateContract && (
              <button
                type="button"
                onClick={() => {
                  setTempClauses(contract.clauses.join('\n'));
                  setShowEditClausesModal(true);
                }}
                className="no-print text-[10px] text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-0.5 rounded-md border border-emerald-300 cursor-pointer font-sans flex items-center gap-1 font-semibold transition-all"
                title="ویرایش مستقیم بندهای بیانه خط توسط مسول عمومی"
              >
                <Edit3 className="w-3 h-3" />
                <span>{(t('Edit_Terms_Admin'))}</span>
              </button>
            )}
          </div>
          <div className="text-[11px] leading-relaxed text-slate-800 space-y-1 bg-slate-50 p-3 rounded-lg border border-slate-200">
            {contract.clauses.map((clause, idx) => (
              <p key={idx}>
                <span className="font-bold text-slate-900 ml-1">ماده {idx + 1}:</span>
                {clause}
              </p>
            ))}
            <p className="font-bold text-amber-900 pt-1 border-t border-slate-200 mt-2">
              {contract.clausesNote}
            </p>
          </div>
        </div>

        {/* SECTION 9: محل امضاء و شصت (Signatures & Official Seal) */}
        {(printSettings.showSellerSignature || printSettings.showBuyerSignature || printSettings.showConstructionSignature || printSettings.showCompanyStamp) && (
          <div className="border-t-2 border-slate-300 pt-4 print-avoid-break">
            <div className="text-xs font-bold text-slate-700 mb-3 text-center">
              محل امضاء، شصت و تایید طرفین بیانه خط
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center text-xs">
              {/* Sellers Signatures */}
              {printSettings.showSellerSignature && (
                <div className="border border-slate-300 p-2.5 rounded-lg bg-slate-50 min-h-[90px] print:min-h-[70px] flex flex-col justify-between">
                  <span className="font-bold text-slate-800">امضاء و شصت فروشنده(ها)</span>
                  <div className="text-[10px] text-slate-400">
                    {contract.sellers.map((s) => s.fullName).join(' / ')}
                  </div>
                </div>
              )}

              {/* Buyer(s) Signature */}
              {printSettings.showBuyerSignature && (
                <div className="border border-slate-300 p-2.5 rounded-lg bg-slate-50 min-h-[90px] print:min-h-[70px] flex flex-col justify-between">
                  <span className="font-bold text-slate-800">
                    امضاء و شصت خریدار{(contract.buyers && contract.buyers.length > 1) ? 'ان' : ''}
                  </span>
                  <div className="text-[10px] text-slate-400">
                    {contract.buyers && contract.buyers.length > 0
                      ? contract.buyers.map((b) => b.fullName).filter(Boolean).join(' / ')
                      : contract.buyer.fullName}
                  </div>
                </div>
              )}

              {/* Construction Responsible */}
              {printSettings.showConstructionSignature && (
                <div className="border border-slate-300 p-2.5 rounded-lg bg-slate-50 min-h-[90px] print:min-h-[70px] flex flex-col justify-between">
                  <span className="font-bold text-slate-800">امضاء مسول ساخت و ساز</span>
                  <div className="text-[10px] text-slate-400">
                    {contract.constructionResponsible.fullName}
                  </div>
                </div>
              )}

              {/* Realtor & Attaie Properties Seal */}
              {printSettings.showCompanyStamp && (
                <div className="border-2 border-emerald-700 p-2 rounded-lg bg-emerald-50/50 min-h-[90px] print:min-h-[70px] flex flex-col justify-between items-center relative overflow-hidden">
                  <span className="font-bold text-emerald-900 text-[11px]">
                    مهر و امضای خدمات املاک عطایی
                  </span>
                  <div className="flex items-center justify-center gap-2 my-1">
                    <div className="w-11 h-11 rounded-full border-2 border-dashed border-emerald-600 flex items-center justify-center text-[8px] font-bold text-emerald-700 rotate-[-12deg] opacity-80 shrink-0">
                      ATTAIE PROP
                    </div>
                    {qrDataUrl && (
                      <div
                        className="w-10 h-10 border border-emerald-700 rounded bg-white p-0.5 shrink-0 cursor-pointer"
                        title="اسکن بارکد اصالت مهر اداری"
                        onClick={() => setShowVerificationModal(true)}
                      >
                        <img src={qrDataUrl} alt="Verify Seal" className="w-full h-full object-contain" />
                      </div>
                    )}
                  </div>
                  <div className="text-[8.5px] text-emerald-800 font-mono text-center">
                    <span>SEC-VER-{contract.contractNumber}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Footer Note */}
        <div className="text-center text-[10px] text-slate-400 mt-6 border-t border-slate-200 pt-2 flex items-center justify-between print-avoid-break">
          <span>{contract.realtorOffice}</span>
          <span>تماس: {contract.realtorPhone}</span>
          <span>نسخه سیستم: {contract.templateVersion}</span>
        </div>
        </div>
      </div>

      {/* Bottom Action Bar (Hidden during Print) */}
      <div className="no-print max-w-[850px] mx-auto bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mt-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            {(t('Back_to_List'))}
          </button>
          <span className="text-xs text-slate-500">
            {(t('Deed_is_formatted_for_standard'))}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadJson}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{(t('Export_JSON'))}</span>
          </button>

          <button
            type="button"
            data-testid="download-contract-pdf"
            onClick={handleDownloadPdf}
            disabled={isDownloadingPdf}
            className="flex items-center gap-2 px-5 py-2 text-xs font-black text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 disabled:cursor-wait rounded-lg shadow-sm transition-all cursor-pointer ring-2 ring-emerald-600/30"
          >
            <Download className="w-4 h-4" />
            <span>{isDownloadingPdf ? 'در حال ساخت PDF...' : 'دانلود PDF دو صفحه‌ای'}</span>
          </button>
        </div>
        {pdfError && (
          <p className="mt-2 text-xs font-semibold text-rose-700" role="alert">
            {pdfError}
          </p>
        )}
      </div>

      {/* Contract Authenticity Verification Modal */}
      <ContractVerificationModal
        isOpen={showVerificationModal}
        onClose={() => setShowVerificationModal(false)}
        contractNumber={contract.contractNumber}
        allContracts={allContracts.length > 0 ? allContracts : [contract]}
        lang={lang}
      />

      {/* Admin Edit Property Details Modal */}
      {showEditPropertyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-fadeIn no-print">
          <div className="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden text-slate-900">
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="p-1.5 bg-emerald-600/30 text-emerald-400 rounded-lg">
                  <ShieldCheck className="w-4 h-4" />
                </span>
                <h3 className="text-sm font-bold">
                  {(t('Edit_Property_Details_Admin'))}
                </h3>
              </div>
              <button
                onClick={() => setShowEditPropertyModal(false)}
                className="text-slate-400 hover:text-white text-xs px-2 py-1 rounded bg-slate-800 cursor-pointer"
              >
                {(t('Cancel'))}
              </button>
            </div>
            <div className="p-5 space-y-3">
              <p className="text-xs text-slate-600 font-medium">
                {(t('This_text_will_be_printed_in_B'))}
              </p>
              <textarea
                rows={5}
                className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 font-naskh leading-relaxed"
                value={tempPropertyDesc}
                onChange={(e) => setTempPropertyDesc(e.target.value)}
                placeholder="مشخصات کامل آپارتمان و موقعیت..."
              />
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-[11px] text-emerald-700 font-medium flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {(t('Changes_apply_directly_to_deed'))}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowEditPropertyModal(false)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
                  >
                    {(t('Cancel'))}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (onUpdateContract) {
                        onUpdateContract({
                          ...contract,
                          propertyDescription: tempPropertyDesc,
                        });
                      }
                      setShowEditPropertyModal(false);
                    }}
                    className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>{(t('Save_Details'))}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Admin Edit Clauses Modal */}
      {showEditClausesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-fadeIn no-print">
          <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden text-slate-900">
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="p-1.5 bg-emerald-600/30 text-emerald-400 rounded-lg">
                  <ShieldCheck className="w-4 h-4" />
                </span>
                <h3 className="text-sm font-bold">
                  {(t('Edit_Terms_Clauses_Admin'))}
                </h3>
              </div>
              <button
                onClick={() => setShowEditClausesModal(false)}
                className="text-slate-400 hover:text-white text-xs px-2 py-1 rounded bg-slate-800 cursor-pointer"
              >
                {(t('Cancel'))}
              </button>
            </div>
            <div className="p-5 space-y-3">
              <p className="text-xs text-slate-600 font-medium">
                {(t('Write_each_clause_on_a_separat'))}
              </p>
              <textarea
                rows={8}
                className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 font-naskh leading-relaxed"
                value={tempClauses}
                onChange={(e) => setTempClauses(e.target.value)}
                placeholder="هر بند را در یک خط جدید بنویسید..."
              />
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-[11px] text-emerald-700 font-medium flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {(t('Changes_save_to_deed'))}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowEditClausesModal(false)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
                  >
                    {(t('Cancel'))}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (onUpdateContract) {
                        const splitted = tempClauses
                          .split('\n')
                          .map((line) => line.trim())
                          .filter((line) => line.length > 0);
                        onUpdateContract({
                          ...contract,
                          clauses: splitted,
                        });
                      }
                      setShowEditClausesModal(false);
                    }}
                    className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>{(t('Save_Clauses'))}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Print Preview Settings Modal Overlay */}
      {showPrintSettingsModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4 no-print animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full p-6 space-y-5 text-right" dir="rtl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <Sliders className="w-5 h-5 text-emerald-700" />
                <h3 className="font-black text-slate-900 text-base">
                  تنظیمات پیش‌نمایش و چاپ سند
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowPrintSettingsModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              پیش از ارسال سند به چاپگر یا خروجی PDF، می‌توانید نمایش اجزای کلیدی مانند بارکد QR یا بلوک‌های امضا را سفارشی‌سازی کنید:
            </p>

            <div className="space-y-3">
              <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer hover:bg-slate-100 transition-colors select-none">
                <div className="space-y-0.5">
                  <div className="font-bold text-xs text-slate-800">نمایش بارکد QR اصالت‌سنجی</div>
                  <div className="text-[10px] text-slate-500">بارکد هوشمند بالا برای استعلام آنی سند</div>
                </div>
                <input
                  type="checkbox"
                  checked={printSettings.showQrCode}
                  onChange={(e) => setPrintSettings({ ...printSettings, showQrCode: e.target.checked })}
                  className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer hover:bg-slate-100 transition-colors select-none">
                <div className="space-y-0.5">
                  <div className="font-bold text-xs text-slate-800">نمایش امضا و شصت فروشنده(ها)</div>
                  <div className="text-[10px] text-slate-500">بلاک رسمی امضا و اثر انگشت فروشندگان</div>
                </div>
                <input
                  type="checkbox"
                  checked={printSettings.showSellerSignature}
                  onChange={(e) => setPrintSettings({ ...printSettings, showSellerSignature: e.target.checked })}
                  className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer hover:bg-slate-100 transition-colors select-none">
                <div className="space-y-0.5">
                  <div className="font-bold text-xs text-slate-800">نمایش امضا و شصت خریدار(ان)</div>
                  <div className="text-[10px] text-slate-500">بلاک رسمی امضا و اثر انگشت خریدار</div>
                </div>
                <input
                  type="checkbox"
                  checked={printSettings.showBuyerSignature}
                  onChange={(e) => setPrintSettings({ ...printSettings, showBuyerSignature: e.target.checked })}
                  className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer hover:bg-slate-100 transition-colors select-none">
                <div className="space-y-0.5">
                  <div className="font-bold text-xs text-slate-800">نمایش امضای مسئول ساخت و ساز</div>
                  <div className="text-[10px] text-slate-500">تاییدیه مهندسی و ساختمانی پروژه</div>
                </div>
                <input
                  type="checkbox"
                  checked={printSettings.showConstructionSignature}
                  onChange={(e) => setPrintSettings({ ...printSettings, showConstructionSignature: e.target.checked })}
                  className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer hover:bg-slate-100 transition-colors select-none">
                <div className="space-y-0.5">
                  <div className="font-bold text-xs text-slate-800">نمایش مهر و امضای املاک عطایی</div>
                  <div className="text-[10px] text-slate-500">مهر رسمی شرکت و امضای مدیریت دفتر</div>
                </div>
                <input
                  type="checkbox"
                  checked={printSettings.showCompanyStamp}
                  onChange={(e) => setPrintSettings({ ...printSettings, showCompanyStamp: e.target.checked })}
                  className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                />
              </label>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setShowPrintSettingsModal(false)}
                className="px-4 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl transition-colors cursor-pointer shadow-sm"
              >
                اعمال تنظیمات و بازگشت به سند
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
