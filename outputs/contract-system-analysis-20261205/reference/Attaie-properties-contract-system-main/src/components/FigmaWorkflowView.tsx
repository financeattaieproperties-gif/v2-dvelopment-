import React, { useState } from 'react';
import {
  Figma,
  Layers,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Users,
  Building2,
  FileText,
  CreditCard,
  Printer,
  ShieldCheck,
  QrCode,
  ZoomIn,
  ZoomOut,
  Maximize2,
  RotateCcw,
  Eye,
  Check,
  Lock,
  ArrowUpRight,
  Smartphone,
  Monitor,
  MousePointer,
  ChevronRight,
  Info,
  Calendar,
  DollarSign,
  UserCheck,
} from 'lucide-react';
import { Contract } from '../types';
import { useTranslation } from "../i18n";

interface FigmaWorkflowViewProps {
  lang: 'dari' | 'en';
  onNavigateTab: (
    tab: 'inventory' | 'list' | 'wizard' | 'preview' | 'payments' | 'audit' | 'dev'
  ) => void;
  contracts: Contract[];
}

export const FigmaWorkflowView: React.FC<FigmaWorkflowViewProps> = ({
  lang,
  onNavigateTab,
  contracts,
}) => {
  const isDari = lang === 'dari';
  const { t } = useTranslation(lang);

  // Figma Canvas Controls state
  const [zoomLevel, setZoomLevel] = useState<number>(100);
  const [activeWorkflowStep, setActiveWorkflowStep] = useState<number>(1);
  const [selectedFrame, setSelectedFrame] = useState<string>('frame-1');
  const [showWireframeLabels, setShowWireframeLabels] = useState<boolean>(true);
  const [canvasTheme, setCanvasTheme] = useState<'figma-dark' | 'figma-light'>('figma-dark');

  // The 6 architectural workflow steps in the app
  const WORKFLOW_STEPS = [
    {
      id: 1,
      frameKey: 'frame-1',
      targetTab: 'inventory' as const,
      number: '01',
      titleFa: 'مسولیت پروژه و فروشندگان (ادمین)',
      titleEn: 'Project & Multi-Seller Setup',
      role: 'Admin',
      roleFa: 'مسول کل (Admin)',
      badge: 'Inventory Hub',
      summaryFa:
        'ادمین حالت فروشنده منفرد یا شراکتی را تعیین نموده و مشخصات مالکین به همراه مسئول ساخت‌وساز و آپارتمان‌ها را ثبت می‌کند.',
      summaryEn:
        'Admin selects Single vs. Multiple Sellers mode, registers land owners, construction supervisor, and apartment inventory.',
      inputs: [
        'حالت فروشندگان (۱ فروشنده یا ۲+ فروشنده شریک)',
        'مسئول ساخت و ساز (CR)',
        'مشخصات آپارتمان و حدود اربعه و متراژ',
      ],
      systemOutput: 'پروژه و آپارتمان با شماره سریال منحصر به فرد در موجودی ثبت و آماده فروش می‌شود.',
      figmaNode: 'Screen / 01-Project-Inventory',
    },
    {
      id: 2,
      frameKey: 'frame-2',
      targetTab: 'wizard' as const,
      number: '02',
      titleFa: 'تنظیم بیانه خط و ثبت خریداران متعدد',
      titleEn: 'Contract Creation & Multi-Buyer Wizard',
      role: 'Sales Agent / Admin',
      roleFa: 'کارشناس فروش / مسول کل',
      badge: '4-Step Wizard',
      summaryFa:
        'انتخاب واحد، تعیین حالت خریدار منفرد یا شریک، بارگذاری عکس رسمی ۳×۴ و محاسبه خودکار جدول ۵ قسط.',
      summaryEn:
        'Select unit, toggle single/multiple buyers mode, upload official 3x4 photos, and auto-calculate 5-installment plan.',
      inputs: [
        'انتخاب پروژه و واحد آزاد',
        'مشخصات هویتی و عکس ۳×۴ تک‌تک خریداران',
        'جدول ۵ مرحله‌ای اقساط با اعتبارسنجی ۱۰۰٪',
      ],
      systemOutput: 'بیانه خط پیش‌نویس (Draft) تولید شده و جهت تایید مسولیت ارسال می‌گردد.',
      figmaNode: 'Screen / 02-Wizard-MultiBuyer',
    },
    {
      id: 3,
      frameKey: 'frame-3',
      targetTab: 'list' as const,
      number: '03',
      titleFa: 'بررسی، تایید و قفل اداری سند',
      titleEn: 'Management Approval & Deed Lock',
      role: 'Admin Only',
      roleFa: 'مسول کل',
      badge: 'Governance & Approval',
      summaryFa:
        'مسول بیانه خط را بررسی، تایید و مهر رسمی نموده و در صورت لزوم جهت جلوگیری از هرگونه دستکاری قفل می‌نماید.',
      summaryEn:
        'Management reviews legal clauses, grants official approval with manager signature, and locks deed against edits.',
      inputs: ['بررسی مدارک خریداران', 'تایید رسمی (Approve)', 'قفل سند (Lock)'],
      systemOutput: 'وضعیت بیانه خط به Approved تغییر یافته و تاریخ و امضای مسول کل بر روی سند ثبت می‌شود.',
      figmaNode: 'Screen / 03-Contract-Master-List',
    },
    {
      id: 4,
      frameKey: 'frame-4',
      targetTab: 'preview' as const,
      number: '04',
      titleFa: 'سند رسمی بیانه خط و پرینت استاندارد',
      titleEn: 'Official Deed Printout (A4 Standard)',
      role: 'All Users / Client',
      roleFa: 'کاربران و خریداران',
      badge: 'Legal A4 Deed Layout',
      summaryFa:
        'تولید فرم استاندارد چاپی با قاب عکس‌های ۳×۴، کد امنیتی QR، بخش امضا و شصت تمامی خریداران و فروشندگان.',
      summaryEn:
        'Render A4 standard legal deed with 3x4 photo frames, QR validation token, and signatures for all parties.',
      inputs: ['انتخاب بیانه خط', 'پیش‌نمایش سند', 'دستور پرینت مرورگر'],
      systemOutput: 'سند بیعانه خط دو یا سه صفحه‌ای آماده امضای فیزیکی و بایگانی رسمی.',
      figmaNode: 'Screen / 04-Printable-Deed-View',
    },
    {
      id: 5,
      frameKey: 'frame-5',
      targetTab: 'payments' as const,
      number: '05',
      titleFa: 'دفتر کل اقساط و ثبت رسید تادیه',
      titleEn: 'Installment Tracking & Receipts',
      role: 'Sales Agent / Admin',
      roleFa: 'کارشناس فروش / حسابداری',
      badge: 'Financial Ledger',
      summaryFa:
        'پیگیری مبالغ تادیهی و سررسید اقساط ۵ گانه با چاپ رسید رسمی تادیه وجه به نام خریدار.',
      summaryEn:
        'Track payment milestones, record installment payouts, and print official cash/bank receipts.',
      inputs: ['شماره قسط سررسید شده', 'مبلغ تادیهی ($)', 'روش تادیه و حساب بانکی'],
      systemOutput: 'رسید رسمی تادیه صادر و درصد پیشرفت مالی بیانه خط آپدیت می‌گردد.',
      figmaNode: 'Screen / 05-Installment-Ledger',
    },
    {
      id: 6,
      frameKey: 'frame-6',
      targetTab: 'audit' as const,
      number: '06',
      titleFa: 'استعلام اصالت QR و ممیزی سیستم',
      titleEn: 'Live QR Verification & Immutable Audit',
      role: 'Public QR / Auditor',
      roleFa: 'عمومی (اسکن QR) / ممیز',
      badge: 'Security & Verification',
      summaryFa:
        'اسکنر آنلاین QR جهت احراز صحت فیزیکی سند و دفتر ثبت تغییرات غیرقابل دستکاری (Audit Trail).',
      summaryEn:
        'Real-time deed authenticity verification via QR scanner token and tamper-evident audit trail.',
      inputs: ['اسکن کیوآرکد سند فیزیکی', 'نمبر بیانه خط', 'لاگ‌های ممیزی'],
      systemOutput: 'تایید اصالت دیجیتال همراه با نمایش عکس خریدار و مشخصات ثبتی.',
      figmaNode: 'Screen / 06-QR-Verification-Audit',
    },
  ];

  const currentStep = WORKFLOW_STEPS.find((s) => s.id === activeWorkflowStep) || WORKFLOW_STEPS[0];

  return (
    <div className="space-y-6" dir={(t('ltr'))}>
      {/* Top Figma Header Toolbar */}
      <div className="bg-slate-900 text-white rounded-2xl p-4 sm:p-5 shadow-lg border border-slate-800 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-purple-600 via-pink-500 to-amber-400 p-0.5 shadow-md flex items-center justify-center shrink-0">
            <div className="w-full h-full bg-slate-900 rounded-[10px] flex items-center justify-center">
              <Figma className="w-6 h-6 text-pink-400" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-black tracking-tight">
                {(t('Interactive_Figma_Workflow_Can'))}
              </h2>
              <span className="text-[10px] bg-purple-500/20 text-purple-300 border border-purple-400/30 px-2 py-0.5 rounded-full font-mono font-bold">
                FIGMA DESIGN SYSTEM v2.4
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              {(t('Complete_interactive_user_jour'))}
            </p>
          </div>
        </div>

        {/* Canvas Controls */}
        <div className="flex items-center flex-wrap gap-2">
          {/* Theme switcher */}
          <div className="flex items-center bg-slate-800 rounded-xl p-1 border border-slate-700 text-xs">
            <button
              type="button"
              onClick={() => setCanvasTheme('figma-dark')}
              className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                canvasTheme === 'figma-dark'
                  ? 'bg-slate-700 text-white shadow-xs'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              تیره (Dark)
            </button>
            <button
              type="button"
              onClick={() => setCanvasTheme('figma-light')}
              className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                canvasTheme === 'figma-light'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              روشن (Light)
            </button>
          </div>

          {/* Zoom controls */}
          <div className="flex items-center bg-slate-800 rounded-xl p-1 border border-slate-700 text-xs">
            <button
              type="button"
              onClick={() => setZoomLevel((z) => Math.max(70, z - 10))}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
              title="Zoom out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="font-mono font-bold px-2 text-[11px] text-slate-300">
              {zoomLevel}%
            </span>
            <button
              type="button"
              onClick={() => setZoomLevel((z) => Math.min(130, z + 10))}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
              title="Zoom in"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoomLevel(100)}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer border-r border-slate-700 mr-1"
              title="Reset zoom"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Wireframe labels toggle */}
          <button
            type="button"
            onClick={() => setShowWireframeLabels(!showWireframeLabels)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
              showWireframeLabels
                ? 'bg-purple-600 hover:bg-purple-700 text-white border-purple-500 shadow-xs'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>{(t('Figma_Labels'))}</span>
          </button>
        </div>
      </div>

      {/* Interactive Workflow Step Indicator Strip */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-purple-600" />
            <span className="text-xs font-black text-slate-900">
              {(t('System_Workflow_Stages'))}
            </span>
          </div>
          <span className="text-[11px] text-slate-500">
            {(t('Click_a_step_to_view_interacti'))}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {WORKFLOW_STEPS.map((step) => {
            const isSelected = activeWorkflowStep === step.id;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => {
                  setActiveWorkflowStep(step.id);
                  setSelectedFrame(step.frameKey);
                }}
                className={`p-3 rounded-xl text-right transition-all cursor-pointer border relative text-xs flex flex-col justify-between ${
                  isSelected
                    ? 'bg-purple-50/80 border-purple-500 text-purple-950 ring-2 ring-purple-500/20 shadow-xs'
                    : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                }`}
              >
                <div className="flex items-center justify-between w-full mb-1.5">
                  <span
                    className={`font-mono text-[10px] font-black px-1.5 py-0.2 rounded-md ${
                      isSelected ? 'bg-purple-600 text-white' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {step.number}
                  </span>
                  <span
                    className={`text-[9px] px-1.5 py-0.2 rounded-full font-bold ${
                      step.role === 'Admin'
                        ? 'bg-emerald-100 text-emerald-800'
                        : step.role === 'Admin Only'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-blue-100 text-blue-800'
                    }`}
                  >
                    {step.role}
                  </span>
                </div>
                <div className="font-extrabold text-[11px] leading-tight mb-1">
                  {isDari ? step.titleFa : step.titleEn}
                </div>
                <div className="text-[10px] text-slate-500 font-medium">
                  {step.badge}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Figma Canvas Workspace */}
      <div
        className={`rounded-2xl p-6 border shadow-inner transition-colors min-h-[550px] relative overflow-hidden ${
          canvasTheme === 'figma-dark'
            ? 'bg-[#1E1E1E] border-[#2C2C2C] text-slate-200'
            : 'bg-[#F5F5F7] border-slate-300 text-slate-800'
        }`}
        style={{
          backgroundImage:
            canvasTheme === 'figma-dark'
              ? 'radial-gradient(circle, #333333 1px, transparent 1px)'
              : 'radial-gradient(circle, #D1D5DB 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      >
        {/* Canvas floating helper pill */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-lg bg-purple-500/20 text-purple-300 border border-purple-500/40 font-mono text-xs font-bold">
              {currentStep.figmaNode}
            </span>
            <span className="text-xs text-slate-400">
              {(isDari ? `مرحله ${currentStep.id} از ۶` : `Stage ${currentStep.id} of 6`)}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab(currentStep.targetTab)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-purple-600 hover:bg-purple-700 active:scale-98 text-white rounded-xl text-xs font-bold shadow-md transition-all cursor-pointer"
          >
            <span>{(t('Go_to_Live_Screen_in_App'))}</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>

        {/* Scaled Figma Frame Container */}
        <div
          className="transition-transform duration-200 origin-top mx-auto"
          style={{ transform: `scale(${zoomLevel / 100})` }}
        >
          {/* STEP 1: Inventory & Multi-Seller Setup Blueprint */}
          {activeWorkflowStep === 1 && (
            <div className="max-w-4xl mx-auto bg-white text-slate-900 rounded-2xl border-2 border-purple-500 shadow-2xl overflow-hidden">
              {/* Figma Window Title Bar */}
              <div className="bg-slate-900 text-slate-300 px-4 py-3 flex items-center justify-between text-xs border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <div className="flex gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-rose-500"></div>
                    <div className="w-3 h-3 rounded-full bg-amber-500"></div>
                    <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
                  </div>
                  <span className="font-mono text-[11px] text-slate-400 mr-2">
                    frame / 01_admin_inventory_sellers
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="bg-emerald-900/60 text-emerald-300 text-[10px] px-2 py-0.5 rounded font-mono">
                    ADMIN PERMISSION REQUIRED
                  </span>
                </div>
              </div>

              {/* Wireframe Body */}
              <div className="p-6 space-y-6">
                <div className="border-b pb-4">
                  <span className="text-[10px] uppercase font-mono font-bold text-purple-600 tracking-wider">
                    MODULE: PROJECT_MANAGEMENT
                  </span>
                  <h3 className="text-lg font-black text-slate-900 mt-1">
                    ثبت پروژه و انتخاب حالت فروشنده (Single vs. Multiple Sellers)
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
                    ادمین مشخص می‌کند که طرف اول بیانه خط (مالک یا مالکین) یک نفر است یا دو یا چند نفر شریک به همراه یک مسئول ساخت و ساز رسمی.
                  </p>
                </div>

                {/* Seller Mode Selection Wireframe Box */}
                <div className="bg-slate-50 p-4 rounded-xl border-2 border-dashed border-purple-400 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-slate-800 flex items-center gap-2">
                      <Users className="w-4 h-4 text-purple-600" />
                      تعداد و نوع فروشندگان (Seller Mode Selection):
                    </span>
                    <div className="flex gap-2">
                      <span className="px-3 py-1 bg-white border border-slate-300 rounded-lg text-xs font-medium text-slate-600">
                        یک فروشنده (۱ مالک جایداد + ۱ مسؤل ساخت و ساز)
                      </span>
                      <span className="px-3 py-1 bg-purple-600 text-white rounded-lg text-xs font-bold shadow-xs">
                        چند فروشنده (۲+ مالک جایداد شریک + ۱ مسؤل ساخت و ساز)
                      </span>
                    </div>
                  </div>
                </div>

                {/* Seller Form Grid Preview */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="border rounded-xl p-4 bg-emerald-50/50 border-emerald-200">
                    <div className="flex items-center gap-2 mb-2 font-bold text-xs text-emerald-900">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>مالکین جایداد (طرف اول - فروشندگان):</span>
                    </div>
                    <p className="text-[11px] text-slate-600">
                      ثبت نام کامل، ولد، تخلص، تذکره، سکونت اصلی و فعلی، و آپلود عکس رسمی ۳×۴ برای هر یک از مالکین.
                    </p>
                  </div>

                  <div className="border rounded-xl p-4 bg-blue-50/50 border-blue-200">
                    <div className="flex items-center gap-2 mb-2 font-bold text-xs text-blue-900">
                      <Building2 className="w-4 h-4 text-blue-600" />
                      <span>مسئول ساخت و ساز (CR Supervisor):</span>
                    </div>
                    <p className="text-[11px] text-slate-600">
                      ثبت شخص مجری و مسئول تعهدات مهندسی پروژه جهت پاسخگویی به تاخیرات و اتمام پروژه طبق بیانه خط.
                    </p>
                  </div>
                </div>

                {/* Apartment Unit Generation */}
                <div className="bg-slate-900 text-white p-4 rounded-xl flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold block text-sm">موجودی واحدها (Apartment Inventory)</span>
                    <span className="text-slate-400 text-[11px]">
                      تولید شماره سریال اختصاصی برای هر آپارتمان (مانند AP-TT3-302) همراه متراژ و حدود چهارگانه.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('inventory')}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold"
                  >
                    مشاهده واحدها
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Contract Creation Wizard & Multi-Buyer Blueprint */}
          {activeWorkflowStep === 2 && (
            <div className="max-w-4xl mx-auto bg-white text-slate-900 rounded-2xl border-2 border-purple-500 shadow-2xl overflow-hidden">
              <div className="bg-slate-900 text-slate-300 px-4 py-3 flex items-center justify-between text-xs border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <div className="flex gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-rose-500"></div>
                    <div className="w-3 h-3 rounded-full bg-amber-500"></div>
                    <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
                  </div>
                  <span className="font-mono text-[11px] text-slate-400 mr-2">
                    frame / 02_wizard_multi_buyer_4steps
                  </span>
                </div>
                <span className="bg-blue-900/60 text-blue-300 text-[10px] px-2 py-0.5 rounded font-mono">
                  STEP 2 OF 4: BUYER SPECIFICATIONS
                </span>
              </div>

              <div className="p-6 space-y-6">
                <div className="border-b pb-4">
                  <span className="text-[10px] uppercase font-mono font-bold text-blue-600 tracking-wider">
                    MODULE: CONTRACT_WIZARD
                  </span>
                  <h3 className="text-lg font-black text-slate-900 mt-1">
                    ویزارد ۴ مرحله‌ای ثبت بیانه خط و خریداران متعدد
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
                    تنظیم بیانه خط توسط کارشناس یا ادمین با پشتیبانی کامل از ثبت چندین خریدار با اطلاعات هویتی یکسان.
                  </p>
                </div>

                {/* 4 Steps Stepper Preview */}
                <div className="grid grid-cols-4 gap-2 text-center text-xs">
                  <div className="p-2.5 rounded-xl bg-slate-100 font-medium text-slate-600">
                    ۱. انتخاب پروژه و واحد
                  </div>
                  <div className="p-2.5 rounded-xl bg-blue-700 text-white font-bold shadow-xs">
                    ۲. خریداران و عکس ۳×۴
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-100 font-medium text-slate-600">
                    ۳. جدول ۵ قسط
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-100 font-medium text-slate-600">
                    ۴. بررسی نهایی و ثبت
                  </div>
                </div>

                {/* Multi-Buyer Mode Toggle Card */}
                <div className="bg-blue-50 border border-blue-200 p-4 rounded-xl flex items-center justify-between">
                  <div>
                    <span className="font-bold text-xs text-blue-950 block">حالت ثبت خریداران:</span>
                    <span className="text-[11px] text-blue-800">
                      کاربر می‌تواند انتخاب کند که بیانه خط به نام ۱ نفر است یا شرکاء متعددی دارد.
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <span className="px-3 py-1 bg-white border border-blue-300 text-blue-900 rounded-lg text-xs font-bold">
                      یک خریدار (منفرد)
                    </span>
                    <span className="px-3 py-1 bg-blue-600 text-white rounded-lg text-xs font-bold">
                      چند خریدار (دو یا بیشتر)
                    </span>
                  </div>
                </div>

                {/* Buyer Cards with 3x4 photos wireframe */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="border border-slate-200 p-4 rounded-xl bg-slate-50 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-slate-900">خریدار اول (اصلی)</span>
                      <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded">
                        تکمیل شده
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-16 bg-slate-200 border border-slate-300 rounded flex items-center justify-center text-[10px] text-slate-500 font-mono">
                        3x4 cm
                      </div>
                      <div className="text-xs space-y-1">
                        <p className="font-bold text-slate-800">حاجی محمد ابراهیم ناصری</p>
                        <p className="text-slate-500 text-[11px]">تذکره: 1402-0921-55412</p>
                        <p className="text-slate-500 text-[11px]">تماس: 0799887766</p>
                      </div>
                    </div>
                  </div>

                  <div className="border border-slate-200 p-4 rounded-xl bg-slate-50 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-slate-900">خریدار دوم (شریک)</span>
                      <span className="text-[10px] bg-blue-100 text-blue-800 font-bold px-2 py-0.5 rounded">
                        اطلاعات هویتی یکسان
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-16 bg-slate-200 border border-slate-300 rounded flex items-center justify-center text-[10px] text-slate-500 font-mono">
                        3x4 cm
                      </div>
                      <div className="text-xs space-y-1">
                        <p className="font-bold text-slate-800">احمد ضیاء فیاض</p>
                        <p className="text-slate-500 text-[11px]">تذکره: 1401-0819-33214</p>
                        <p className="text-slate-500 text-[11px]">تماس: 0788112233</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => onNavigateTab('wizard')}
                    className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
                  >
                    عقد بیانه خط جدید در ویزارد
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Approval & Lock Governance Blueprint */}
          {activeWorkflowStep === 3 && (
            <div className="max-w-4xl mx-auto bg-white text-slate-900 rounded-2xl border-2 border-purple-500 shadow-2xl overflow-hidden">
              <div className="bg-slate-900 text-slate-300 px-4 py-3 flex items-center justify-between text-xs border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <div className="flex gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-rose-500"></div>
                    <div className="w-3 h-3 rounded-full bg-amber-500"></div>
                    <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
                  </div>
                  <span className="font-mono text-[11px] text-slate-400 mr-2">
                    frame / 03_admin_approval_governance
                  </span>
                </div>
                <span className="bg-amber-900/60 text-amber-300 text-[10px] px-2 py-0.5 rounded font-mono">
                  ROLE: ADMIN (الحاج بشیر احمد عطایی)
                </span>
              </div>

              <div className="p-6 space-y-6">
                <div className="border-b pb-4">
                  <span className="text-[10px] uppercase font-mono font-bold text-amber-600 tracking-wider">
                    MODULE: APPROVAL_AND_LOCK
                  </span>
                  <h3 className="text-lg font-black text-slate-900 mt-1">
                    چرخه تایید اداری، بررسی بندها و قفل رسمی سند
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
                    جلوگیری از تغییرات غیرمجاز پس از عقد بیانه خط، مهر اداری و ثبت لاگ ممیزی تغییرات.
                  </p>
                </div>

                {/* State Transition Flow */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs">
                  <div className="p-3 bg-slate-200 rounded-lg text-slate-800 font-bold text-center w-full">
                    📝 پیش‌نویس (Draft)
                  </div>
                  <ArrowRight className="w-5 h-5 text-slate-400 shrink-0 rotate-90 sm:rotate-0" />
                  <div className="p-3 bg-amber-100 rounded-lg text-amber-900 font-bold text-center w-full">
                    ⏳ در دست بررسی (Submitted)
                  </div>
                  <ArrowRight className="w-5 h-5 text-slate-400 shrink-0 rotate-90 sm:rotate-0" />
                  <div className="p-3 bg-emerald-100 rounded-lg text-emerald-900 font-bold text-center w-full">
                    ✅ تایید شده (Approved)
                  </div>
                  <ArrowRight className="w-5 h-5 text-slate-400 shrink-0 rotate-90 sm:rotate-0" />
                  <div className="p-3 bg-slate-900 text-white rounded-lg font-bold text-center w-full">
                    🔒 قفل دایمی (Locked)
                  </div>
                </div>

                {/* Action Buttons Wireframe */}
                <div className="border border-slate-200 p-4 rounded-xl space-y-3">
                  <span className="text-xs font-bold text-slate-800 block">
                    کلیدهای دسترسی ویژه مسول در جدول بیانه خطها:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-bold flex items-center gap-1.5"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>تایید رسمی (Approve)</span>
                    </button>
                    <button
                      type="button"
                      className="px-3 py-1.5 bg-slate-800 text-white rounded-lg text-xs font-bold flex items-center gap-1.5"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>قفل کردن سند (Lock)</span>
                    </button>
                    <button
                      type="button"
                      className="px-3 py-1.5 bg-rose-50 text-rose-700 border border-rose-200 rounded-lg text-xs font-bold"
                    >
                      رد بیانه خط با ذکر دلیل (Reject)
                    </button>
                  </div>
                </div>

                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => onNavigateTab('list')}
                    className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
                  >
                    مشاهده لیست بیانه خطها و تاییدات
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: Official Deed Printout Blueprint */}
          {activeWorkflowStep === 4 && (
            <div className="max-w-4xl mx-auto bg-white text-slate-900 rounded-2xl border-2 border-purple-500 shadow-2xl overflow-hidden">
              <div className="bg-slate-900 text-slate-300 px-4 py-3 flex items-center justify-between text-xs border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <div className="flex gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-rose-500"></div>
                    <div className="w-3 h-3 rounded-full bg-amber-500"></div>
                    <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
                  </div>
                  <span className="font-mono text-[11px] text-slate-400 mr-2">
                    frame / 04_official_deed_a4_print
                  </span>
                </div>
                <span className="bg-emerald-900/60 text-emerald-300 text-[10px] px-2 py-0.5 rounded font-mono">
                  PRINT READY: 210mm x 297mm (A4)
                </span>
              </div>

              <div className="p-6 space-y-6">
                <div className="border-b pb-4">
                  <span className="text-[10px] uppercase font-mono font-bold text-emerald-600 tracking-wider">
                    MODULE: PRINTABLE_DEED
                  </span>
                  <h3 className="text-lg font-black text-slate-900 mt-1">
                    سند رسمی بیانه خط آپارتمان (چاپ استاندارد دو یا سه‌برگ)
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
                    پشتیبانی دقیق از عکس‌های ۳×۴ تمامی فروشندگان و خریداران، کدهای امنیتی، جدول اقساط و محل اثر انگشت.
                  </p>
                </div>

                {/* Printable Document Simulated Layout */}
                <div className="border-2 border-emerald-700 rounded-xl p-5 bg-amber-50/20 space-y-4">
                  {/* Deed Header */}
                  <div className="border-b-2 border-emerald-900 pb-3 text-center">
                    <h4 className="font-black text-sm text-emerald-900">
                      بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ
                    </h4>
                    <p className="font-extrabold text-xs text-slate-900 mt-1">
                      بیانه خط بیعانه خط خرید و فروش آپارتمان رهایشی (عطایی پراپرتیز)
                    </p>
                    <div className="flex justify-between items-center text-[10px] font-mono text-slate-600 mt-2">
                      <span>نمبر بیانه خط: AP-2026-000031</span>
                      <span>نمبر سریال: AP-TT3-302</span>
                      <span>تاریخ: ۱۴۰۴/۱۲/۲۲</span>
                    </div>
                  </div>

                  {/* Section 4 Preview (Buyers with 3x4 photos) */}
                  <div className="border border-slate-300 bg-white p-3 rounded-lg text-xs space-y-2">
                    <span className="font-bold text-slate-900 block">
                      ماده چهارم: مشخصات خریدار / خریداران (طرف دوم):
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="border p-2 rounded flex items-center gap-2">
                        <div className="w-8 h-11 bg-slate-200 border flex items-center justify-center text-[8px] font-mono">
                          ۳×۴
                        </div>
                        <div className="text-[10.5px]">
                          <p className="font-bold">حاجی محمد ابراهیم ناصری</p>
                          <p className="text-slate-500">تذکره: 1402-0921-55412</p>
                        </div>
                      </div>
                      <div className="border p-2 rounded flex items-center gap-2">
                        <div className="w-8 h-11 bg-slate-200 border flex items-center justify-center text-[8px] font-mono">
                          ۳×۴
                        </div>
                        <div className="text-[10.5px]">
                          <p className="font-bold">احمد ضیاء فیاض</p>
                          <p className="text-slate-500">تذکره: 1401-0819-33214</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Signatures & Fingerprints Box */}
                  <div className="border-t-2 border-dashed border-slate-300 pt-3 grid grid-cols-3 gap-2 text-center text-[10px]">
                    <div className="border p-2 rounded bg-white">
                      <span className="font-bold block mb-4">امضاء و شصت فروشندگان</span>
                      <span className="text-slate-400">[ محل مهر و اثر انگشت ]</span>
                    </div>
                    <div className="border p-2 rounded bg-white">
                      <span className="font-bold block mb-4">امضاء و شصت خریداران</span>
                      <span className="text-slate-400">[ محل مهر و اثر انگشت ]</span>
                    </div>
                    <div className="border p-2 rounded bg-white">
                      <span className="font-bold block mb-4">تایید و مهر مسولیت املاک</span>
                      <span className="text-slate-400">[ مهر برجسته رسمی ]</span>
                    </div>
                  </div>
                </div>

                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => onNavigateTab('preview')}
                    className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
                  >
                    مشاهده سند واقعی در قالب پرینت
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 5: Payment Ledger & Receipting Blueprint */}
          {activeWorkflowStep === 5 && (
            <div className="max-w-4xl mx-auto bg-white text-slate-900 rounded-2xl border-2 border-purple-500 shadow-2xl overflow-hidden">
              <div className="bg-slate-900 text-slate-300 px-4 py-3 flex items-center justify-between text-xs border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <div className="flex gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-rose-500"></div>
                    <div className="w-3 h-3 rounded-full bg-amber-500"></div>
                    <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
                  </div>
                  <span className="font-mono text-[11px] text-slate-400 mr-2">
                    frame / 05_payments_ledger_receipts
                  </span>
                </div>
                <span className="bg-blue-900/60 text-blue-300 text-[10px] px-2 py-0.5 rounded font-mono">
                  FINANCIAL LEDGER & RECEIPTS
                </span>
              </div>

              <div className="p-6 space-y-6">
                <div className="border-b pb-4">
                  <span className="text-[10px] uppercase font-mono font-bold text-blue-600 tracking-wider">
                    MODULE: PAYMENT_ENGINE
                  </span>
                  <h3 className="text-lg font-black text-slate-900 mt-1">
                    مسولیت مالی، ثبت رسید اقساط و صدور قبض رسمی
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
                    محاسبه خودکار مانده حساب خریداران و چاپ رسید اختصاصی با مشخصات پروژه و نام خریدار.
                  </p>
                </div>

                {/* Progress bar wireframe */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex justify-between text-xs font-bold">
                    <span>پیشرفت تادیه بیانه خط:</span>
                    <span className="text-emerald-700 font-mono">$150,000 / $187,500 (80%)</span>
                  </div>
                  <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden">
                    <div className="w-4/5 h-full bg-gradient-to-r from-emerald-600 to-teal-500"></div>
                  </div>
                </div>

                {/* 5-Installment Ledger */}
                <div className="border rounded-xl overflow-hidden text-xs">
                  <table className="w-full text-right">
                    <thead className="bg-slate-100 text-slate-700">
                      <tr>
                        <th className="p-2.5">قسط</th>
                        <th className="p-2.5">مرحله ساختمانی</th>
                        <th className="p-2.5">درصد</th>
                        <th className="p-2.5">مبلغ ($)</th>
                        <th className="p-2.5">وضعیت</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y text-[11px]">
                      <tr className="bg-emerald-50/40">
                        <td className="p-2.5 font-bold">قسط ۱</td>
                        <td className="p-2.5">هنگام عقد بیانه خط (پیش‌تادیه)</td>
                        <td className="p-2.5">۵۰٪</td>
                        <td className="p-2.5 font-mono font-bold">$93,750</td>
                        <td className="p-2.5 text-emerald-800 font-bold">تادیه شده</td>
                      </tr>
                      <tr className="bg-emerald-50/40">
                        <td className="p-2.5 font-bold">قسط ۲</td>
                        <td className="p-2.5">گچ و خاک و دیوال‌کاری</td>
                        <td className="p-2.5">۳۰٪</td>
                        <td className="p-2.5 font-mono font-bold">$56,250</td>
                        <td className="p-2.5 text-emerald-800 font-bold">تادیه شده</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-bold">قسط ۳</td>
                        <td className="p-2.5">سنگ‌کاری، کاشی و سرامیک</td>
                        <td className="p-2.5">۱۰٪</td>
                        <td className="p-2.5 font-mono font-bold">$18,750</td>
                        <td className="p-2.5 text-amber-800 font-bold">سررسید شده</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => onNavigateTab('payments')}
                    className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
                  >
                    ورود به دفتر کل اقساط و ثبت تادیه
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 6: QR Authenticity & Audit Trail Blueprint */}
          {activeWorkflowStep === 6 && (
            <div className="max-w-4xl mx-auto bg-white text-slate-900 rounded-2xl border-2 border-purple-500 shadow-2xl overflow-hidden">
              <div className="bg-slate-900 text-slate-300 px-4 py-3 flex items-center justify-between text-xs border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <div className="flex gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-rose-500"></div>
                    <div className="w-3 h-3 rounded-full bg-amber-500"></div>
                    <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
                  </div>
                  <span className="font-mono text-[11px] text-slate-400 mr-2">
                    frame / 06_qr_verify_audit_trail
                  </span>
                </div>
                <span className="bg-emerald-900/60 text-emerald-300 text-[10px] px-2 py-0.5 rounded font-mono">
                  SECURITY & AUTHENTICITY
                </span>
              </div>

              <div className="p-6 space-y-6">
                <div className="border-b pb-4">
                  <span className="text-[10px] uppercase font-mono font-bold text-purple-600 tracking-wider">
                    MODULE: VERIFICATION_AND_AUDIT
                  </span>
                  <h3 className="text-lg font-black text-slate-900 mt-1">
                    استعلام آنلاین اصالت با QR Code و لاگ‌های غیرقابل دستکاری
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
                    خریداران یا بانک‌ها می‌توانند با اسکن کیوآرکد سند چاپی، صحت مندرجات، عکس ۳×۴ و وضعیت بیانه خط را تایید کنند.
                  </p>
                </div>

                {/* QR Scanner Mock Card */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="border border-emerald-300 bg-emerald-50/50 p-4 rounded-xl flex items-center gap-4">
                    <div className="w-20 h-20 bg-white border border-emerald-400 rounded-xl p-2 flex items-center justify-center shrink-0">
                      <QrCode className="w-14 h-14 text-emerald-800" />
                    </div>
                    <div className="text-xs space-y-1">
                      <span className="font-black text-emerald-950 block text-sm">
                        استعلام زنده QR (Live Check)
                      </span>
                      <p className="text-emerald-900 text-[11px]">
                        تطبیق بلادرنگ نسخه فیزیکی چاپ شده با دیتابیس مرکزی شرکت عطایی پراپرتیز.
                      </p>
                      <span className="text-[10px] font-mono text-emerald-700 bg-emerald-100 px-1.5 py-0.2 rounded inline-block">
                        TOKEN: SEC-000031
                      </span>
                    </div>
                  </div>

                  <div className="border border-slate-200 bg-slate-50 p-4 rounded-xl text-xs space-y-2">
                    <span className="font-bold text-slate-900 block flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-700" />
                      دفتر ممیزی سیستم (Immutable Audit Log):
                    </span>
                    <p className="text-slate-600 text-[11px]">
                      ثبت زمان دقیق، آی‌پی، نام کاربر و نقش در تمام اعمال حساس (تغییر وضعیت، قفل سند، تغییر خریدار و ثبت مبالغ).
                    </p>
                  </div>
                </div>

                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => onNavigateTab('audit')}
                    className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
                  >
                    مشاهده لاگ‌های ممیزی سیستم
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Architecture Information Card at Bottom */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-800 flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div className="text-xs">
            <span className="font-bold text-slate-900 block text-sm">
              راهنمای جریان داده‌های نرم‌افزار بیانه خط
            </span>
            <span className="text-slate-500">
              این بوم فیگما تمام تعاملات بین نقش مسول کل (Admin) و کارشناس فروش (Sales Agent) را با شفافیت کامل نمایش می‌دهد.
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveWorkflowStep((s) => (s > 1 ? s - 1 : 6))}
            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold cursor-pointer"
          >
            ← مرحله قبلی
          </button>
          <button
            type="button"
            onClick={() => setActiveWorkflowStep((s) => (s < 6 ? s + 1 : 1))}
            className="px-4 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold cursor-pointer shadow-xs"
          >
            مرحله بعدی →
          </button>
        </div>
      </div>
    </div>
  );
};
