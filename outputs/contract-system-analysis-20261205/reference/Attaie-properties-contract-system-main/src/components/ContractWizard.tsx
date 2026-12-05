import { useTranslation } from '../i18n';
import React, { useState, useEffect } from 'react';
import { Contract, Party, Installment, Project, Property, UserRole, AuthUser } from '../types';
import {
  Building2,
  Home,
  User,
  Users,
  DollarSign,
  Calendar,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  Upload,
  Image as ImageIcon,
  Save,
  FileCheck,
  ShieldCheck,
  Sparkles,
  Lock,
  Plus,
  Trash2,
  FileText,
} from 'lucide-react';
import { formatCurrencyWithWords } from '../utils/numberToPersianWords';
import { formatAfghanDate, formatAfghanNumericDate } from '../utils/jalaliDate';
import { STANDARD_CLAUSES, STANDARD_NOTE } from '../data/initialData';
import { ContractPrintView } from './ContractPrintView';

interface ContractWizardProps {
  initialContract?: Contract | null;
  projects?: Project[];
  properties?: Property[];
  preSelectedProperty?: Property | null;
  onSaveContract: (contract: Contract, shouldSubmit?: boolean) => Promise<boolean | void>;
  onCancel: () => void;
  lang: 'dari' | 'en';
  userRole?: UserRole;
  currentUser?: AuthUser;
}

const PRESET_PHOTOS = [
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&h=400&fit=crop&crop=faces',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&h=400&fit=crop&crop=faces',
  'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=300&h=400&fit=crop&crop=faces',
  'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=300&h=400&fit=crop&crop=faces',
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&h=400&fit=crop&crop=faces',
  'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=300&h=400&fit=crop&crop=faces',
];

const LiveValue: React.FC<{ value: string | number; className?: string }> = ({ value, className }) => {
  const [displayValue, setDisplayValue] = useState(value);
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    if (value === displayValue) return;
    setIsAnimating(true);
    setDisplayValue(value);
    const timer = window.setTimeout(() => setIsAnimating(false), 300);
    return () => window.clearTimeout(timer);
  }, [value, displayValue]);

  return (
    <span className={`${className ?? ''} transition-all duration-300 ${isAnimating ? 'opacity-50 translate-y-1' : 'opacity-100 translate-y-0'}`}>
      {displayValue}
    </span>
  );
};

export const ContractWizard: React.FC<ContractWizardProps> = ({
  initialContract,
  projects = [],
  properties = [],
  preSelectedProperty,
  onSaveContract,
  onCancel,
  lang,
  userRole = 'admin',
  currentUser,
}) => {
  const isDari = lang === 'dari';
  const { t } = useTranslation(lang);
  const isAdmin = userRole === 'admin';
  const [currentStep, setCurrentStep] = useState<number>(1);

  // Determine starting project and property from database
  const startingProject =
    preSelectedProperty
      ? projects.find((p) => p.id === preSelectedProperty.projectId) || projects[0] || null
      : initialContract?.project || projects[0] || null;

  const [selectedProjectId, setSelectedProjectId] = useState<string>(startingProject?.id || '');

  // Available properties for selected project
  const availableProperties = properties.filter((p) => p.projectId === selectedProjectId);

  const startingProperty =
    preSelectedProperty ||
    availableProperties.find((p) => p.id === initialContract?.property?.id) ||
    availableProperties[0] ||
    properties[0] ||
    null;

  const [selectedPropertyId, setSelectedPropertyId] = useState<string>(startingProperty?.id || '');

  // Form State
  const [contractNumber, setContractNumber] = useState(
    initialContract?.contractNumber || `AP-2026-${String(Math.floor(100000 + Math.random() * 900000))}`
  );
  const [serialNumber, setSerialNumber] = useState(
    startingProperty?.serialNumber || initialContract?.serialNumber || 'SN-TT3-101'
  );
  const [contractDate, setContractDate] = useState(
    initialContract?.contractDate || new Date().toISOString().split('T')[0]
  );
  const [propertyDescription, setPropertyDescription] = useState(
    initialContract?.propertyDescription || 'یک باب آپارتمان رهایشی با مشخصات مندرج در این بیانه خط'
  );
  
  // Custom clauses and terms
  const [clauses, setClauses] = useState<string[]>(initialContract?.clauses || STANDARD_CLAUSES);
  const [clausesNote, setClausesNote] = useState<string>(initialContract?.clausesNote || STANDARD_NOTE);
  const [showPreviewModal, setShowPreviewModal] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // Sellers (auto-filled from selected project / property; NO phone, NO share percentage!)
  const [sellers, setSellers] = useState<Party[]>(
    initialContract?.sellers || startingProperty?.sellers || startingProject.sellers || []
  );

  // Construction supervisor (auto-filled)
  const [constructionResponsible, setConstructionResponsible] = useState<Party>(
    initialContract?.constructionResponsible ||
      startingProperty?.constructionResponsible ||
      startingProject.constructionResponsible || {
        id: `cr-${Date.now()}`,
        fullName: 'انجینیر احمد شاه رحیمی',
        nationalId: '1398-0504-987',
        fatherName: 'محمد رحیم',
        lineageName: 'رحیمی',
        birthDate: '1980-01-01',
        permanentResidence: 'کابل',
        currentResidence: 'کابل، تایمنی',
        phone: '0700123456',
        photoUrl: PRESET_PHOTOS[3],
      }
  );

  // Property Details (auto-filled)
  const [apartmentNumber, setApartmentNumber] = useState(
    startingProperty?.apartmentNumber || initialContract?.property?.apartmentNumber || 'A1203'
  );
  const [rooms, setRooms] = useState(
    startingProperty?.rooms || initialContract?.property?.rooms || '۴ اتاقه'
  );
  const [floor, setFloor] = useState(
    startingProperty?.floor || initialContract?.property?.floor || '۱۲'
  );
  const [direction, setDirection] = useState(
    startingProperty?.direction || initialContract?.property?.direction || 'طرف سرک عمومی'
  );
  const [propertyAddress, setPropertyAddress] = useState(
    startingProperty?.address || initialContract?.property?.address || startingProject.address
  );
  const [eastBoundary, setEastBoundary] = useState(
    startingProperty?.eastBoundary || initialContract?.property?.eastBoundary || 'ملکیت مجاور'
  );
  const [westBoundary, setWestBoundary] = useState(
    startingProperty?.westBoundary || initialContract?.property?.westBoundary || 'سرک ۱۲ متره'
  );
  const [northBoundary, setNorthBoundary] = useState(
    startingProperty?.northBoundary || initialContract?.property?.northBoundary || 'اپارتمان همجوار'
  );
  const [southBoundary, setSouthBoundary] = useState(
    startingProperty?.southBoundary || initialContract?.property?.southBoundary || 'صحن حویلی و فضای سبز'
  );

  // Financial (auto-filled from property, fully editable by user)
  const [areaSqm, setAreaSqm] = useState<number>(
    startingProperty?.areaSqm || initialContract?.areaSqm || 250
  );
  const [pricePerSqm, setPricePerSqm] = useState<number>(
    startingProperty?.pricePerSqm || initialContract?.pricePerSqm || 750
  );
  const [currency, setCurrency] = useState<'USD' | 'AFN' | 'EUR'>(
    initialContract?.currency || 'USD'
  );

  const safePricePerSqm = typeof pricePerSqm === 'number' && !isNaN(pricePerSqm) ? pricePerSqm : 0;
  const safeAreaSqm = typeof areaSqm === 'number' && !isNaN(areaSqm) ? areaSqm : 0;
  const totalPrice = Math.round(safeAreaSqm * safePricePerSqm);

  // Buyer Mode & Buyers List
  const [buyerMode, setBuyerMode] = useState<'single' | 'multiple'>(
    initialContract?.buyers && initialContract.buyers.length > 1 ? 'multiple' : 'single'
  );

  const initialBuyersList: Party[] = (initialContract?.buyers && initialContract.buyers.length > 0)
    ? initialContract.buyers
    : [
        initialContract?.buyer || {
          id: `buyer-${Date.now()}`,
          fullName: '',
          nationalId: '',
          fatherName: '',
          lineageName: '',
          birthDate: '1992-05-15',
          permanentResidence: 'کابل',
          currentResidence: 'کابل، کارته ۴',
          phone: '0799887766',
          photoUrl: PRESET_PHOTOS[1],
        },
      ];

  const [buyers, setBuyers] = useState<Party[]>(initialBuyersList);
  const [salesAgentName, setSalesAgentName] = useState(initialContract?.salesAgentName || '');

  const createEmptyBuyer = (idx: number): Party => ({
    id: `buyer-${Date.now()}-${idx}`,
    fullName: '',
    nationalId: '',
    fatherName: '',
    lineageName: '',
    birthDate: '1990-01-01',
    permanentResidence: 'کابل',
    currentResidence: 'کابل',
    phone: '',
    photoUrl: PRESET_PHOTOS[idx % PRESET_PHOTOS.length],
  });

  const handleAddBuyer = () => {
    setBuyers((prev) => [...prev, createEmptyBuyer(prev.length)]);
  };

  const handleRemoveBuyer = (index: number) => {
    if (buyers.length <= 1) return;
    setBuyers((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpdateBuyer = (index: number, field: keyof Party, value: string) => {
    setBuyers((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const handleBuyerModeChange = (mode: 'single' | 'multiple') => {
    setBuyerMode(mode);
    if (mode === 'single' && buyers.length > 1) {
      setBuyers([buyers[0]]);
    } else if (mode === 'multiple' && buyers.length < 2) {
      setBuyers([...buyers, createEmptyBuyer(buyers.length)]);
    }
  };

  // 5-Installment Schedule (auto-calculated from total price, editable)
  const [installments, setInstallments] = useState<Installment[]>(
    initialContract?.installments || [
      {
        id: `inst-1-${Date.now()}`,
        contractId: initialContract?.id || '',
        installmentNumber: 1,
        description: 'هنگام عقد بیانه خط (پیش‌تادیه اول)',
        percentage: 50,
        dueDate: new Date().toISOString().split('T')[0],
        scheduledAmount: Math.round(totalPrice * 0.5),
        paidAmount: 0,
        status: 'pending',
      },
      {
        id: `inst-2-${Date.now()}`,
        contractId: initialContract?.id || '',
        installmentNumber: 2,
        description: 'در هنگام گچ و خاک و دیوال‌کاری',
        percentage: 30,
        dueDate: '2026-12-30',
        scheduledAmount: Math.round(totalPrice * 0.3),
        paidAmount: 0,
        status: 'pending',
      },
      {
        id: `inst-3-${Date.now()}`,
        contractId: initialContract?.id || '',
        installmentNumber: 3,
        description: 'هنگام تسلیمی کلید جایداد',
        percentage: 20,
        dueDate: '2027-05-01',
        scheduledAmount: Math.round(totalPrice * 0.2),
        paidAmount: 0,
        status: 'pending',
      },
      {
        id: `inst-4-${Date.now()}`,
        contractId: initialContract?.id || '',
        installmentNumber: 4,
        description: 'قسط چهارم (اختیاری)',
        percentage: 0,
        dueDate: null,
        scheduledAmount: 0,
        paidAmount: 0,
        status: 'pending',
      },
      {
        id: `inst-5-${Date.now()}`,
        contractId: initialContract?.id || '',
        installmentNumber: 5,
        description: 'قسط پنجم (اختیاری)',
        percentage: 0,
        dueDate: null,
        scheduledAmount: 0,
        paidAmount: 0,
        status: 'pending',
      },
    ]
  );

  // Whenever project selection changes, update property selection
  const handleProjectChange = (projId: string) => {
    setSelectedProjectId(projId);
    const targetProject = projects.find((p) => p.id === projId);
    const units = properties.filter((p) => p.projectId === projId);
    if (units.length > 0) {
      handleApartmentChange(units[0].id, targetProject, units);
    } else if (targetProject) {
      // Fallback if no units yet
      setSellers(
        (targetProject.sellers || []).map((s) => ({
          ...s,
          phone: undefined,
          sharePercentage: undefined,
        }))
      );
      if (targetProject.constructionResponsible) {
        setConstructionResponsible(targetProject.constructionResponsible);
      }
      setPropertyAddress(targetProject.address);
    }
  };

  // Whenever apartment selection changes according to serial number, AUTO-FILL everything
  const handleApartmentChange = (
    propId: string,
    overrideProject?: Project,
    overridePropsList?: Property[]
  ) => {
    setSelectedPropertyId(propId);
    const pool = overridePropsList || properties;
    const prop = pool.find((p) => p.id === propId);
    const proj =
      overrideProject || projects.find((p) => p.id === (prop?.projectId || selectedProjectId));

    if (prop) {
      setSerialNumber(prop.serialNumber);
      setApartmentNumber(prop.apartmentNumber);
      setRooms(prop.rooms);
      setFloor(prop.floor);
      setDirection(prop.direction);
      setAreaSqm(prop.areaSqm);
      const unitPrice = prop.pricePerSqm || 750;
      setPricePerSqm(unitPrice);
      setPropertyAddress(prop.address || proj?.address || '');
      setEastBoundary(prop.eastBoundary);
      setWestBoundary(prop.westBoundary);
      setNorthBoundary(prop.northBoundary);
      setSouthBoundary(prop.southBoundary);

      // Auto-insert sellers without phone or percentage
      const sellerSource =
        prop.sellers && prop.sellers.length > 0 ? prop.sellers : proj?.sellers || [];
      const cleanSellers = sellerSource.map((s) => ({
        ...s,
        phone: undefined,
        sharePercentage: undefined,
      }));
      setSellers(cleanSellers);

      // Auto-insert construction responsible
      if (prop.constructionResponsible || proj?.constructionResponsible) {
        setConstructionResponsible(
          prop.constructionResponsible || proj?.constructionResponsible!
        );
      }

      // Auto-insert property description if fresh
      if (!initialContract || !initialContract.propertyDescription) {
        setPropertyDescription(
          `یک باب آپارتمان رهایشی واقع در مجتمع ${proj?.name || ''}، منزل ${prop.floor}، آپارتمان نمبر ${prop.apartmentNumber}، به مساحت ${prop.areaSqm} متر مربع، دارای ${prop.rooms} اتاق، واقع در ${prop.address || proj?.address || ''} با نمبر سریال ${prop.serialNumber}`
        );
      }

      // Recalculate installments amounts
      const newTotal = Math.round(prop.areaSqm * unitPrice);
      setInstallments((prev) =>
        prev.map((inst) => ({
          ...inst,
          scheduledAmount: Math.round((newTotal * (inst.percentage || 0)) / 100),
        }))
      );
    }
  };

  // Recalculate scheduled installment amounts whenever totalPrice or percentage changes
  useEffect(() => {
    setInstallments((prev) =>
      prev.map((inst) => ({
        ...inst,
        scheduledAmount: Math.round((totalPrice * (inst.percentage || 0)) / 100),
      }))
    );
  }, [totalPrice]);

  const totalPercentage = installments.reduce((sum, inst) => sum + (inst.percentage || 0), 0);
  const isPercentageValid = totalPercentage === 100;

  // Handle Photo Upload (for Buyer at index)
  const handleBuyerPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>, buyerIndex: number) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        handleUpdateBuyer(buyerIndex, 'photoUrl', reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Quick Fill Sample Buyer for testing & fast creation
  const handleQuickFillSampleBuyer = (buyerIndex: number = 0) => {
    const sampleBuyers: Party[] = [
      {
        id: `buyer-${Date.now()}-0`,
        fullName: 'حاجی محمد ابراهیم ناصری',
        nationalId: '1402-0921-55412',
        fatherName: 'حاجی غلام سخی',
        lineageName: 'ناصری',
        birthDate: '1985-05-14',
        permanentResidence: 'ولایت هرات، ولسوالی گذره',
        currentResidence: 'کابل، کارته چهار، سرک پنجم',
        phone: '0799887766',
        photoUrl: PRESET_PHOTOS[0],
      },
      {
        id: `buyer-${Date.now()}-1`,
        fullName: 'احمد ضیاء فیاض',
        nationalId: '1401-0819-33214',
        fatherName: 'عبدالکریم',
        lineageName: 'فیاض',
        birthDate: '1990-11-20',
        permanentResidence: 'ولایت پروان، جبل السراج',
        currentResidence: 'کابل، تایمنی، کوچه ۸',
        phone: '0788112233',
        photoUrl: PRESET_PHOTOS[2],
      },
    ];

    const sample = sampleBuyers[buyerIndex % sampleBuyers.length];
    setBuyers((prev) => {
      const next = [...prev];
      next[buyerIndex] = { ...sample, id: next[buyerIndex]?.id || sample.id };
      return next;
    });
  };

  // Active project and property representations
  const activeProject = projects.find((p) => p.id === selectedProjectId) || projects[0] || null;
  const previewProject: Project = activeProject || {
    id: 'preview-project',
    name: 'پروژه جدید',
    code: 'PREVIEW',
    address: propertyAddress || '',
    sellers,
    constructionResponsible,
  };

  const currentProperty: Property = {
    id: selectedPropertyId || `prop-${Date.now()}`,
    projectId: activeProject?.id || '',
    serialNumber,
    apartmentNumber,
    rooms,
    floor,
    areaSqm,
    pricePerSqm,
    totalPrice,
    direction,
    eastBoundary,
    westBoundary,
    northBoundary,
    southBoundary,
    address: propertyAddress,
    sellers,
    constructionResponsible,
    status: 'contracted',
  };

  // Build and submit contract object
  const handleSubmitContract = async (shouldSubmit: boolean) => {
    const primaryBuyer = buyers[0] || {
      id: `buyer-${Date.now()}`,
      fullName: '',
      nationalId: '',
      fatherName: '',
      lineageName: '',
      birthDate: '1992-05-15',
      permanentResidence: 'کابل',
      currentResidence: 'کابل',
      phone: '',
      photoUrl: PRESET_PHOTOS[0],
    };

    const finalContract: Contract = {
      id: initialContract?.id || `contract-${Date.now()}`,
      contractNumber,
      serialNumber,
      contractDate,
      jalaliDate: formatAfghanNumericDate(contractDate),
      project: previewProject,
      property: currentProperty,
      propertyDescription,
      sellers,
      constructionResponsible,
      buyer: primaryBuyer,
      buyers: buyers,
      buyerPhotoUrl: primaryBuyer.photoUrl,
      areaSqm,
      pricePerSqm,
      totalPrice,
      currency,
      salesAgentName: salesAgentName.trim(),
      installments,
      payments: initialContract?.payments || [],
      status: shouldSubmit ? (isAdmin ? 'approved' : 'submitted') : initialContract?.status || 'draft',
      approvedAt: shouldSubmit && isAdmin ? new Date().toISOString() : initialContract?.approvedAt,
      approvedBy: shouldSubmit && isAdmin ? 'الحاج بشیر احمد عطایی (مسولیت کل)' : initialContract?.approvedBy,
      clauses: clauses,
      clausesNote: clausesNote,
      realtorName: initialContract?.realtorName || 'خدمات املاک عطایی',
      realtorPhone: initialContract?.realtorPhone || '0799123456',
      realtorOffice: initialContract?.realtorOffice || 'کابل، تایمنی، پروژه تکتاز',
      createdBy:
        initialContract?.createdBy ||
        (currentUser
          ? `${currentUser.name} (${
              currentUser.role === 'admin'
                ? 'مسول کل'
                : currentUser.role === 'finance'
                ? 'مسول مالی'
                : 'کارمند فروش'
            })`
          : isAdmin
          ? 'مسولیت کل سیستم'
          : 'کارمند فروش'),
      createdById: initialContract?.createdById || currentUser?.id,
      assignedTo: initialContract?.assignedTo || currentUser?.name,
      assignedToId: initialContract?.assignedToId || currentUser?.id,
      templateVersion: initialContract?.templateVersion || 'v1.0',
      documents: initialContract?.documents || [],
      createdAt: initialContract?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setIsSaving(true);
    try {
      await onSaveContract(finalContract, shouldSubmit);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
      {/* Wizard Progress Steps Header */}
      <div className="bg-slate-900 text-white p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400">
                <FileCheck className="w-5 h-5" />
              </span>
              <h2 className="text-xl font-black">
                {initialContract ? 'ویرایش بیانه خط آپارتمان' : 'فرم عقد بیانه خط آپارتمان'}
              </h2>
            </div>
            <p className="text-xs text-slate-300 mt-1">
              {(t('Streamlined_workflow_Select_Pr'))}
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono">
            <span className="bg-white/10 px-3 py-1.5 rounded-xl border border-white/10">
              نمبر بیانه خط: <span className="font-bold text-emerald-400">{contractNumber}</span>
            </span>
            <span className="bg-emerald-500/20 text-emerald-300 px-3 py-1.5 rounded-xl border border-emerald-500/30">
              نمبر سریال: <span className="font-bold">{serialNumber}</span>
            </span>
          </div>
        </div>

        {/* Step Indicators */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 mt-6 pt-4 border-t border-slate-800">
          <button
            type="button"
            onClick={() => setCurrentStep(1)}
            className={`flex items-center gap-2.5 p-2.5 rounded-xl text-xs font-bold transition-all text-right ${
              currentStep === 1
                ? 'bg-emerald-700 text-white shadow-md'
                : currentStep > 1
                ? 'bg-slate-800 text-emerald-400 hover:bg-slate-700'
                : 'bg-slate-800/60 text-slate-400'
            }`}
          >
            <span className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center text-xs shrink-0">
              ۱
            </span>
            <div className="truncate">
              <span className="block">انتخاب پروژه و واحد</span>
              <span className="text-[10px] opacity-75 font-normal">با نمبر سریال اختصاصی</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setCurrentStep(2)}
            className={`flex items-center gap-2.5 p-2.5 rounded-xl text-xs font-bold transition-all text-right ${
              currentStep === 2
                ? 'bg-emerald-700 text-white shadow-md'
                : currentStep > 2
                ? 'bg-slate-800 text-emerald-400 hover:bg-slate-700'
                : 'bg-slate-800/60 text-slate-400'
            }`}
          >
            <span className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center text-xs shrink-0">
              ۲
            </span>
            <div className="truncate">
              <span className="block">مشخصات خریدار</span>
              <span className="text-[10px] opacity-75 font-normal">همراه با عکس پرسونلی ۳×۴</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setCurrentStep(3)}
            className={`flex items-center gap-2.5 p-2.5 rounded-xl text-xs font-bold transition-all text-right ${
              currentStep === 3
                ? 'bg-emerald-700 text-white shadow-md'
                : currentStep > 3
                ? 'bg-slate-800 text-emerald-400 hover:bg-slate-700'
                : 'bg-slate-800/60 text-slate-400'
            }`}
          >
            <span className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center text-xs shrink-0">
              ۳
            </span>
            <div className="truncate">
              <span className="block">جدول اقساط و مبالغ</span>
              <span className="text-[10px] opacity-75 font-normal">محاسبه ۵ قسط پیش‌فروش</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setCurrentStep(4)}
            className={`flex items-center gap-2.5 p-2.5 rounded-xl text-xs font-bold transition-all text-right ${
              currentStep === 4
                ? 'bg-emerald-700 text-white shadow-md'
                : 'bg-slate-800/60 text-slate-400'
            }`}
          >
            <span className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center text-xs shrink-0">
              ۴
            </span>
            <div className="truncate">
              <span className="block">بازبینی و صدور بیانه خط</span>
              <span className="text-[10px] opacity-75 font-normal">آماده صدور سند رسمی</span>
            </div>
          </button>
        </div>
      </div>

      {/* Main Wizard Form Body */}
      <div className="p-6">
        {/* STEP 1: PROJECT & APARTMENT SELECTION */}
        {currentStep === 1 && (
          <div className="space-y-6">
            <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              <div className="text-xs text-emerald-900">
                <span className="font-bold block text-sm mb-0.5">
                  جریان کار مطابق نیازمندی شما تنظیم گردید:
                </span>
                ابتدا پروژه و سپس آپارتمان را بر اساس <b>نمبر سریال (Serial Number)</b> از منوی کشویی انتخاب فرمایید.
                کلیه مشخصات واحد، حدود اربعه، و اطلاعات فروشنده(ها) به همراه عکس رسمی ۳×۴ به صورت کاملاً اتوماتیک درج می‌شوند.
              </div>
            </div>

            {/* Selection Dropdowns Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50 p-5 rounded-2xl border border-slate-200">
              {/* Dropdown 1: Select Project */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5">
                  ۱. انتخاب پروژه ساختمانی (Project) *
                </label>
                <div className="relative">
                  <select
                    value={selectedProjectId}
                    onChange={(e) => handleProjectChange(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs font-bold bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    {projects.map((proj) => (
                      <option key={proj.id} value={proj.id}>
                        {proj.name} ({proj.code}) - {proj.address}
                      </option>
                    ))}
                  </select>
                </div>
                <span className="text-[11px] text-slate-500 mt-1 block">
                  پروژه‌های ثبت شده توسط مسول سیستم
                </span>
              </div>

              {/* Dropdown 2: Select Apartment by Serial Number */}
              <div>
                <label className="block text-xs font-bold text-emerald-800 mb-1.5">
                  ۲. انتخاب آپارتمان بر اساس «نمبر سریال» (Apartment by Serial Number) *
                </label>
                <div className="relative">
                  <select
                    value={selectedPropertyId}
                    onChange={(e) => handleApartmentChange(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs font-mono font-bold bg-emerald-50/50 border border-emerald-400 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-900"
                  >
                    {availableProperties.length > 0 ? (
                      availableProperties.map((prop) => (
                        <option key={prop.id} value={prop.id}>
                          [{prop.serialNumber}] آپارتمان {prop.apartmentNumber} | منزل {prop.floor} | {prop.rooms} | {prop.areaSqm} متر² | ${prop.pricePerSqm || 750}/متر {prop.status === 'contracted' ? '(بیانه شده)' : '(آماده فروش)'}
                        </option>
                      ))
                    ) : (
                      <option value="">هیچ آپارتمانی برای این پروژه ثبت نشده است</option>
                    )}
                  </select>
                </div>
                <span className="text-[11px] text-emerald-700 font-semibold mt-1 block">
                  با انتخاب آپارتمان، تمامی اطلاعات اینجینیری، آدرس و فروشندگان بلافاصله فراخوانی می‌شوند.
                </span>
              </div>
            </div>

            {/* Auto-Loaded Property Details Preview Card */}
            <div className="border border-slate-200 rounded-2xl p-5 bg-white shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 bg-emerald-100 text-emerald-800 rounded-lg">
                    <Home className="w-4 h-4" />
                  </span>
                  <span className="text-sm font-bold text-slate-900">
                    مشخصات جایداد بارگذاری شده از سیستم (اتوماتیک)
                  </span>
                </div>
                <span className="text-xs font-mono font-bold bg-emerald-50 text-emerald-800 px-3 py-1 rounded-lg border border-emerald-200">
                  نمبر سریال: {serialNumber}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs mb-4">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <span className="text-slate-400 block mb-0.5 font-medium">نمبر آپارتمان:</span>
                  <span className="font-extrabold text-slate-800 text-sm">{apartmentNumber}</span>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <span className="text-slate-400 block mb-0.5 font-medium">منزل:</span>
                  <span className="font-extrabold text-slate-800 text-sm">{floor}</span>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <span className="text-slate-400 block mb-0.5 font-medium">تعداد اتاق‌ها:</span>
                  <span className="font-extrabold text-slate-800 text-sm">{rooms}</span>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <span className="text-slate-400 block mb-0.5 font-medium">جهت و موقعیت:</span>
                  <span className="font-extrabold text-slate-800 text-sm">{direction}</span>
                </div>
              </div>

              {/* Boundaries Preview */}
              <div className="pt-3 pb-4 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-slate-600 mb-4">
                <div className="bg-slate-50/70 p-2 rounded-lg border border-slate-200/60">
                  <span className="font-bold text-slate-800">شرقاً:</span> {eastBoundary}
                </div>
                <div className="bg-slate-50/70 p-2 rounded-lg border border-slate-200/60">
                  <span className="font-bold text-slate-800">غرباً:</span> {westBoundary}
                </div>
                <div className="bg-slate-50/70 p-2 rounded-lg border border-slate-200/60">
                  <span className="font-bold text-slate-800">شمالاً:</span> {northBoundary}
                </div>
                <div className="bg-slate-50/70 p-2 rounded-lg border border-slate-200/60">
                  <span className="font-bold text-slate-800">جنوباً:</span> {southBoundary}
                </div>
              </div>

              {/* Box: مشخصات جایداد (مندرج در بالای بیانه خط) - محدود به مسول */}
              <div className="mb-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-emerald-700" />
                    <span>{(t('Property_Details_Box_Top_of_Co'))}</span>
                  </label>
                  {isAdmin ? (
                    <span className="text-[10px] text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-300 font-bold flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3" />
                      {(t('Admin_Editable'))}
                    </span>
                  ) : (
                    <span className="text-[10px] text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200 font-medium flex items-center gap-1">
                      <Lock className="w-2.5 h-2.5" />
                      {(t('Locked_Admin_Only'))}
                    </span>
                  )}
                </div>
                <textarea
                  rows={3}
                  readOnly={!isAdmin}
                  className={`w-full text-xs p-3 rounded-lg border focus:ring-2 focus:ring-emerald-500 font-naskh leading-relaxed ${
                    !isAdmin
                      ? 'bg-slate-100 border-slate-200 text-slate-600 cursor-not-allowed select-none'
                      : 'bg-white border-slate-300 text-slate-900'
                  }`}
                  value={propertyDescription}
                  onChange={(e) => isAdmin && setPropertyDescription(e.target.value)}
                  placeholder={
                    isAdmin
                      ? 'مشخصات کامل جایداد را در این باکس درج نمایید (این متن دقیقا در بالای سند بیانه خط چاپ می‌شود)...'
                      : 'مشخصات جایداد فقط توسط مسول سیستم قابل درج و ویرایش است.'
                  }
                />
                {!isAdmin ? (
                  <p className="text-[10px] text-amber-700 mt-1.5 flex items-center gap-1 font-medium">
                    <Lock className="w-3 h-3 text-amber-600 shrink-0" />
                    <span>{(t('Only_administrators_can_edit_p'))}</span>
                  </p>
                ) : (
                  <p className="text-[10px] text-slate-500 mt-1.5">
                    {(t('This_information_prints_as_a_s'))}
                  </p>
                )}
              </div>

              {/* Dedicated Financial & Pricing Terms Card (Editable Price per sqm & Area) */}
              <div className="bg-gradient-to-br from-emerald-50 via-emerald-50/50 to-white border-2 border-emerald-300 rounded-2xl p-4 sm:p-5 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-emerald-200/80 pb-3 mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-emerald-700 text-white flex items-center justify-center shadow-2xs shrink-0">
                      <DollarSign className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
                        <span>{(t('Contract_Pricing_Financial_Ter'))}</span>
                        <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-md border border-emerald-200">
                          {(t('Live_Calc'))}
                        </span>
                      </h4>
                      <p className="text-[11px] text-emerald-800 font-medium">
                        {(t('Price_per_sqm_is_auto_loaded_a'))}
                      </p>
                    </div>
                  </div>

                  {/* Currency Selector */}
                  <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-emerald-300 shadow-2xs self-start sm:self-auto">
                    <span className="text-xs font-bold text-slate-600">
                      {(t('Currency'))}
                    </span>
                    <select
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value as any)}
                      className="text-xs font-mono font-bold text-emerald-800 bg-transparent focus:outline-none cursor-pointer"
                    >
                      <option value="USD">USD ($ دالر)</option>
                      <option value="AFN">AFN (افغانی)</option>
                      <option value="EUR">EUR (€ یورو)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Field 1: Price Per Sqm (Editable) */}
                  <div className="bg-white p-4 rounded-xl border-2 border-emerald-400 shadow-xs focus-within:border-emerald-600 transition-all">
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-extrabold text-emerald-950 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
                        <span>{(t('Price_per_sqm'))}</span>
                        <span className="text-emerald-700 font-bold">*</span>
                      </label>
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md">
                        {(t('Editable'))}
                      </span>
                    </div>

                    <div className="relative mt-2">
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={pricePerSqm === 0 ? '' : pricePerSqm}
                        onChange={(e) => {
                          const val = e.target.value === '' ? 0 : parseFloat(e.target.value);
                          setPricePerSqm(isNaN(val) ? 0 : Math.max(0, val));
                        }}
                        placeholder="750"
                        className="w-full pl-16 pr-3.5 py-2.5 text-base font-mono font-black text-emerald-950 bg-emerald-50/40 border border-emerald-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all text-left"
                        dir="ltr"
                      />
                      <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-emerald-800 font-bold text-xs font-mono">
                        {currency} / m²
                      </div>
                    </div>

                    {/* Quick helper buttons for fast adjustment */}
                    <div className="flex items-center gap-1 mt-2.5 pt-2 border-t border-slate-100">
                      <span className="text-[10px] font-medium text-slate-400 ml-1">
                        {(t('Quick'))}
                      </span>
                      <button
                        type="button"
                        onClick={() => setPricePerSqm((p) => Math.max(0, (p || 0) - 50))}
                        className="px-1.5 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[10px] font-mono font-bold transition-colors cursor-pointer"
                        title="کاهش ۵۰ واحد"
                      >
                        -50
                      </button>
                      <button
                        type="button"
                        onClick={() => setPricePerSqm((p) => Math.max(0, (p || 0) - 10))}
                        className="px-1.5 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[10px] font-mono font-bold transition-colors cursor-pointer"
                        title="کاهش ۱۰ واحد"
                      >
                        -10
                      </button>
                      <button
                        type="button"
                        onClick={() => setPricePerSqm((p) => (p || 0) + 10)}
                        className="px-1.5 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[10px] font-mono font-bold transition-colors cursor-pointer"
                        title="افزایش ۱۰ واحد"
                      >
                        +10
                      </button>
                      <button
                        type="button"
                        onClick={() => setPricePerSqm((p) => (p || 0) + 50)}
                        className="px-1.5 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[10px] font-mono font-bold transition-colors cursor-pointer"
                        title="افزایش ۵۰ واحد"
                      >
                        +50
                      </button>
                    </div>
                  </div>

                  {/* Field 2: Area in Sqm (Editable) */}
                  <div className="bg-white p-4 rounded-xl border border-slate-300 shadow-xs focus-within:border-emerald-600 transition-all">
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-slate-400"></span>
                        <span>{(t('Area_in_Sqm'))}</span>
                        <span className="text-emerald-700 font-bold">*</span>
                      </label>
                      <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                        {(t('sqm'))}
                      </span>
                    </div>

                    <div className="relative mt-2">
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={areaSqm === 0 ? '' : areaSqm}
                        onChange={(e) => {
                          const val = e.target.value === '' ? 0 : parseFloat(e.target.value);
                          setAreaSqm(isNaN(val) ? 0 : Math.max(0, val));
                        }}
                        placeholder="250"
                        className="w-full pl-12 pr-3.5 py-2.5 text-base font-mono font-black text-slate-900 bg-slate-50/50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all text-left"
                        dir="ltr"
                      />
                      <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-slate-500 font-bold text-xs font-mono">
                        m²
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-500 mt-2.5 pt-2 border-t border-slate-100">
                      {(t('Unit_area_based_on_engineering'))}
                    </p>
                  </div>

                  {/* Output 3: Total Price Live */}
                  <div className="bg-gradient-to-br from-emerald-800 via-emerald-900 to-slate-900 text-white p-4 rounded-xl shadow-xs flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between text-emerald-200 text-xs mb-1">
                        <span className="font-semibold">{(t('Total_Price_Auto'))}</span>
                        <span className="text-[10px] bg-emerald-700/80 text-emerald-100 px-2 py-0.5 rounded font-mono">
                          {areaSqm} m² × ${pricePerSqm}
                        </span>
                      </div>
                      <div className="text-2xl font-black font-mono tracking-tight text-white mt-1">
                        <LiveValue value={`$${totalPrice.toLocaleString()} ${currency}`} />
                      </div>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-emerald-700/70 text-[11px] text-emerald-100 leading-snug">
                      <span className="text-emerald-300 font-semibold">{(t('In_words'))}</span>
                      <span>{formatCurrencyWithWords(totalPrice, currency)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Auto-Loaded Sellers Card (with 3x4 photos, NO phone, NO percentage) */}
            <div className="border border-slate-200 rounded-2xl p-5 bg-white shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 bg-slate-100 text-slate-700 rounded-lg">
                    <User className="w-4 h-4" />
                  </span>
                  <span className="text-sm font-bold text-slate-900">
                    اطلاعات فروشندگان (اتوماتیک درج شده - فاقد شماره تماس و درصد مشارکت)
                  </span>
                </div>
                <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                  عکس رسمی ۳×۴ سانتی‌متر
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {sellers.map((seller, sIdx) => (
                  <div
                    key={seller.id || sIdx}
                    className="border border-slate-200 bg-slate-50 p-4 rounded-xl flex items-start gap-4"
                  >
                    {/* 3x4 cm Photo Frame (30mm x 40mm ratio ~ 75px x 100px) */}
                    <div className="w-[75px] h-[100px] rounded-lg border-2 border-slate-300 bg-white shadow-xs overflow-hidden shrink-0 flex flex-col items-center justify-center relative">
                      {seller.photoUrl ? (
                        <img
                          src={seller.photoUrl}
                          alt={seller.fullName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User className="w-8 h-8 text-slate-300" />
                      )}
                      <span className="absolute bottom-0 inset-x-0 bg-slate-900/70 text-white text-[8px] text-center py-0.5 font-bold">
                        عکس ۳×۴
                      </span>
                    </div>

                    {/* Seller details */}
                    <div className="text-xs space-y-1 flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-slate-900 text-sm">
                          {seller.fullName}
                        </span>
                        <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
                          طرف اول (فروشنده)
                        </span>
                      </div>
                      <p className="text-slate-600">
                        <span className="text-slate-400">نمبر تذکره:</span>{' '}
                        <span className="font-mono font-bold text-slate-800">{seller.nationalId}</span>
                      </p>
                      <p className="text-slate-600">
                        <span className="text-slate-400">ولد:</span> {seller.fatherName} |{' '}
                        <span className="text-slate-400">تخلص:</span> {seller.lineageName}
                      </p>
                      <p className="text-slate-600">
                        <span className="text-slate-400">سکونت اصلی:</span> {seller.permanentResidence} |{' '}
                        <span className="text-slate-400">سکونت فعلی:</span> {seller.currentResidence}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Next Step Button */}
            <div className="pt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setCurrentStep(2)}
                className="flex items-center gap-2 px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold shadow-md transition-all"
              >
                <span>ادامه به مرحله بعد: مشخصات خریدار (Buyer Info)</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: BUYER INFORMATION & 3x4 PHOTO (Single or Multiple Buyers) */}
        {currentStep === 2 && (
          <div className="space-y-6">
            {/* Header info & quick action */}
            <div className="bg-blue-50 border border-blue-200 p-4 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <Users className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
                <div className="text-xs text-blue-900">
                  <span className="font-bold block text-sm mb-0.5">
                    ورود مشخصات خریدار / خریداران (طرف دوم بیانه خط):
                  </span>
                  شما می‌توانید یک خریدار یا چند خریدار را انتخاب نموده و تمامی فیلدهای هویتی و عکس ۳×۴ رسمی را برای هر خریدار به طور کامل ثبت فرمایید.
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleQuickFillSampleBuyer(0)}
                className="shrink-0 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-xs transition-all cursor-pointer flex items-center gap-1"
                title="تکمیل سریع فیلدهای خریدار اول با داده تستی"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>پر کردن سریع نمونه</span>
              </button>
            </div>

            {/* Buyer Mode Selection Toggle */}
            <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <label className="text-xs font-black text-slate-800 block mb-1">
                    حالت ثبت خریداران (Buyer Selection Mode):
                  </label>
                  <p className="text-[11px] text-slate-500">
                    انتخاب کنید که آیا بیانه خط به نام یک خریدار منفرد تنظیم می‌شود یا شامل خریداران متعدد (شراکتی) است.
                  </p>
                </div>
                <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl border border-slate-200 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleBuyerModeChange('single')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      buyerMode === 'single'
                        ? 'bg-blue-700 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <User className="w-3.5 h-3.5" />
                    <span>یک خریدار (منفرد)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleBuyerModeChange('multiple')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      buyerMode === 'multiple'
                        ? 'bg-blue-700 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>چند خریدار (دو یا بیشتر)</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Buyers List Form Cards */}
            <div className="space-y-6">
              {buyers.map((buyerItem, bIdx) => (
                <div
                  key={buyerItem.id || bIdx}
                  className="bg-white border-2 border-slate-200 hover:border-blue-300 rounded-2xl p-5 shadow-xs transition-all space-y-4 relative"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-800 text-xs font-bold flex items-center justify-center">
                        {bIdx + 1}
                      </span>
                      <span className="font-extrabold text-sm text-slate-900">
                        مشخصات کامل خریدار {buyers.length > 1 ? `شماره ${bIdx + 1}` : ''}
                      </span>
                      {bIdx === 0 && (
                        <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
                          خریدار اصلی
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleQuickFillSampleBuyer(bIdx)}
                        className="text-[10px] text-blue-700 hover:text-blue-900 font-bold bg-blue-50 px-2 py-1 rounded border border-blue-200 cursor-pointer"
                        title="پر کردن این خریدار با اطلاعات تستی"
                      >
                        نمونه تستی {bIdx + 1}
                      </button>
                      {buyerMode === 'multiple' && buyers.length > 2 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveBuyer(bIdx)}
                          className="flex items-center gap-1 text-xs text-rose-600 hover:text-rose-800 font-bold px-2.5 py-1 rounded-lg border border-rose-200 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="حذف این خریدار"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>حذف خریدار</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Buyer Card Body: Photo (Left) + Form Fields (Right) */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Photo Box: Exactly 3x4 cm Frame */}
                    <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl flex flex-col items-center text-center">
                      <span className="text-xs font-bold text-slate-800 mb-2">
                        عکس پرسونلی ۳×۴ خریدار *
                      </span>

                      {/* 3x4 Frame */}
                      <div className="w-[105px] h-[140px] rounded-xl border-2 border-dashed border-blue-500 bg-white p-1 shadow-xs flex flex-col items-center justify-center relative overflow-hidden group">
                        {buyerItem.photoUrl ? (
                          <img
                            src={buyerItem.photoUrl}
                            alt={`Buyer ${bIdx + 1}`}
                            className="w-full h-full object-cover rounded-lg"
                          />
                        ) : (
                          <div className="text-center p-2">
                            <ImageIcon className="w-8 h-8 text-slate-300 mx-auto mb-1" />
                            <span className="text-[10px] text-slate-400 block font-bold">عکس ۳×۴</span>
                          </div>
                        )}
                        <span className="absolute top-1 left-1 bg-blue-700 text-white text-[8px] px-1.5 py-0.2 rounded font-bold">
                          3x4 cm
                        </span>
                      </div>

                      {/* Upload Button */}
                      <div className="mt-3 w-full">
                        <label className="flex items-center justify-center gap-1.5 px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-300 rounded-xl text-xs font-bold cursor-pointer transition-all">
                          <Upload className="w-3.5 h-3.5" />
                          <span>آپلود عکس از کامپیوتر</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleBuyerPhotoUpload(e, bIdx)}
                            className="hidden"
                          />
                        </label>
                      </div>

                      {/* Quick Presets */}
                      <div className="mt-3 w-full border-t border-slate-200 pt-3">
                        <span className="text-[10px] text-slate-500 font-semibold block mb-1.5">
                          یا انتخاب سریع عکس آماده:
                        </span>
                        <div className="flex justify-center gap-2">
                          {PRESET_PHOTOS.slice(0, 4).map((photo, pIdx) => (
                            <button
                              key={pIdx}
                              type="button"
                              onClick={() => handleUpdateBuyer(bIdx, 'photoUrl', photo)}
                              className={`w-9 h-12 rounded border overflow-hidden transition-all ${
                                buyerItem.photoUrl === photo
                                  ? 'ring-2 ring-blue-600 border-blue-600'
                                  : 'border-slate-300 hover:opacity-80'
                              }`}
                            >
                              <img src={photo} alt="" className="w-full h-full object-cover" />
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* All Exact Text Fields for this Buyer */}
                    <div className="lg:col-span-2 space-y-4 bg-slate-50/70 p-4 rounded-xl border border-slate-200">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-slate-800 mb-1">
                            نام و تخلص خریدار (Full Name) *
                          </label>
                          <input
                            type="text"
                            required
                            value={buyerItem.fullName}
                            onChange={(e) => handleUpdateBuyer(bIdx, 'fullName', e.target.value)}
                            placeholder="مثال: انجینیر محمد یوسف احمدی"
                            className="w-full px-3 py-2 text-xs font-bold bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-800 mb-1">
                            نمبر تذکره تابعیت (National ID / Tazkira) *
                          </label>
                          <input
                            type="text"
                            required
                            value={buyerItem.nationalId}
                            onChange={(e) => handleUpdateBuyer(bIdx, 'nationalId', e.target.value)}
                            placeholder="مثال: 1401-0504-786"
                            className="w-full px-3 py-2 text-xs font-mono font-bold bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-800 mb-1">
                            نام پدر (Father Name) *
                          </label>
                          <input
                            type="text"
                            required
                            value={buyerItem.fatherName}
                            onChange={(e) => handleUpdateBuyer(bIdx, 'fatherName', e.target.value)}
                            placeholder="مثال: حاجی عبدالحمید"
                            className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-800 mb-1">
                            نام پدرکلان / تخلص (Grandfather / Lineage)
                          </label>
                          <input
                            type="text"
                            value={buyerItem.lineageName}
                            onChange={(e) => handleUpdateBuyer(bIdx, 'lineageName', e.target.value)}
                            placeholder="مثال: محمد امین / احمدی"
                            className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-blue-800 mb-1">
                            شماره تماس خریدار (Phone Number) *
                          </label>
                          <input
                            type="text"
                            required
                            value={buyerItem.phone || ''}
                            onChange={(e) => handleUpdateBuyer(bIdx, 'phone', e.target.value)}
                            placeholder="مثال: 0799887766"
                            className="w-full px-3 py-2 text-xs font-mono font-bold bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-800 mb-1">
                            تاریخ تولد خریدار
                          </label>
                          <input
                            type="date"
                            value={buyerItem.birthDate}
                            onChange={(e) => handleUpdateBuyer(bIdx, 'birthDate', e.target.value)}
                            className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-800 mb-1">
                            سکونت اصلی خریدار
                          </label>
                          <input
                            type="text"
                            value={buyerItem.permanentResidence}
                            onChange={(e) => handleUpdateBuyer(bIdx, 'permanentResidence', e.target.value)}
                            placeholder="مثال: پروان، چاریکار"
                            className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-800 mb-1">
                            سکونت فعلی خریدار
                          </label>
                          <input
                            type="text"
                            value={buyerItem.currentResidence}
                            onChange={(e) => handleUpdateBuyer(bIdx, 'currentResidence', e.target.value)}
                            placeholder="مثال: کابل، کارته چهار"
                            className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              {/* Add More Buyer button if in multiple mode */}
              {buyerMode === 'multiple' && (
                <div className="text-center pt-2">
                  <button
                    type="button"
                    onClick={handleAddBuyer}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-50 hover:bg-blue-100 text-blue-800 border-2 border-dashed border-blue-400 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs"
                  >
                    <Plus className="w-4 h-4" />
                    <span>افزودن خریدار دیگر (شخص دوم یا بیشتر)</span>
                  </button>
                </div>
              )}
            </div>

            <section className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
              <label className="block text-xs font-bold text-emerald-950 mb-1">
                {isDari ? 'نام نماینده فروش (اختیاری)' : 'Sales agent who conducted this deal (optional)'}
              </label>
              <input
                type="text"
                value={salesAgentName}
                onChange={(event) => setSalesAgentName(event.target.value)}
                placeholder={isDari ? 'نام نماینده فروش' : 'Sales agent name'}
                className="w-full max-w-xl rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <p className="mt-1 text-[11px] text-emerald-800">
                {isDari
                  ? 'کمیشن شرکت ۱٫۵٪ ارزش قرارداد است؛ سهم نماینده فروش ۱۰٪ از کمیشن شرکت می‌باشد.'
                  : 'Company commission is 1.5% of the contract value; the agent receives 10% of the company commission.'}
              </p>
            </section>

            {/* Stepper Navigation */}
            <div className="pt-4 flex justify-between">
              <button
                type="button"
                onClick={() => setCurrentStep(1)}
                className="flex items-center gap-1.5 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>مرحله قبل (واحد و پروژه)</span>
              </button>

              <button
                type="button"
                onClick={() => setCurrentStep(3)}
                className="flex items-center gap-2 px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold shadow-md transition-all"
              >
                <span>ادامه به مرحله بعد: جدول اقساط (Installments)</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: INSTALLMENTS & FINANCIAL SCHEDULE */}
        {currentStep === 3 && (
          <div className="space-y-6">
            <div className="bg-emerald-50 border border-emerald-300 p-5 rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xs">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-extrabold text-sm text-emerald-950">
                    {(t('Payment_Installment_Schedule_5'))}
                  </span>
                  <span className="text-[10px] bg-emerald-200/80 text-emerald-900 font-bold px-2 py-0.5 rounded">
                    {(t('Live_Auto_adjust'))}
                  </span>
                </div>
                <p className="text-xs text-emerald-800">
                  {(isDari ? `مبلغ کل بیانه خط معادل $${totalPrice.toLocaleString()} ${currency} می‌باشد. هرگونه تغییر در قیمت فی متر یا درصدهای اقساط، مبالغ اقساط را بلادرنگ بازتوزیع می‌کند.` : `Total contract value is $${totalPrice.toLocaleString()} ${currency}. Any change in price per sqm or installment percentages updates all amounts live.`)}
                </p>
                <p className="text-xs text-emerald-900 font-bold mt-1">
                  به حروف: {formatCurrencyWithWords(totalPrice, currency)}
                </p>
              </div>

              {/* Quick adjustment controls right inside Step 3 */}
              <div className="flex flex-wrap items-center gap-3 bg-white p-3 rounded-xl border border-emerald-200 shadow-2xs self-stretch md:self-auto">
                <div>
                  <label className="block text-[10px] font-bold text-emerald-900 mb-0.5">
                    {(t('Price_m'))}
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={pricePerSqm === 0 ? '' : pricePerSqm}
                    onChange={(e) => {
                      const val = e.target.value === '' ? 0 : parseFloat(e.target.value);
                      setPricePerSqm(isNaN(val) ? 0 : Math.max(0, val));
                    }}
                    className="w-24 px-2 py-1 text-xs font-mono font-bold text-emerald-950 bg-emerald-50/50 border border-emerald-300 rounded-lg text-left"
                    dir="ltr"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                    {(t('Area_m'))}
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={areaSqm === 0 ? '' : areaSqm}
                    onChange={(e) => {
                      const val = e.target.value === '' ? 0 : parseFloat(e.target.value);
                      setAreaSqm(isNaN(val) ? 0 : Math.max(0, val));
                    }}
                    className="w-20 px-2 py-1 text-xs font-mono font-bold text-slate-800 bg-slate-50 border border-slate-300 rounded-lg text-left"
                    dir="ltr"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-0.5">
                    {(t('Currency'))}
                  </label>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as any)}
                    className="px-2 py-1 text-xs font-mono font-bold bg-white border border-slate-300 rounded-lg"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="AFN">AFN (افغانی)</option>
                    <option value="EUR">EUR (€)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Installments Table */}
            <div className="overflow-x-auto border border-slate-200 rounded-2xl">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-900 text-white">
                  <tr>
                    <th className="p-3">#</th>
                    <th className="p-3">شرح مرحله تادیه</th>
                    <th className="p-3 text-center">فیصدی (%)</th>
                    <th className="p-3">تاریخ سررسید</th>
                    <th className="p-3 text-left">مبلغ قسط ({currency})</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {installments.map((inst, idx) => (
                    <tr key={inst.id || idx} className="hover:bg-slate-50">
                      <td className="p-3 font-bold text-slate-500">{inst.installmentNumber}</td>
                      <td className="p-3">
                        <input
                          type="text"
                          value={inst.description}
                          onChange={(e) => {
                            const updated = [...installments];
                            updated[idx].description = e.target.value;
                            setInstallments(updated);
                          }}
                          className="w-full px-2.5 py-1 text-xs border border-slate-200 rounded-lg bg-white"
                        />
                      </td>
                      <td className="p-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={inst.percentage || 0}
                            onChange={(e) => {
                              const p = Number(e.target.value) || 0;
                              const updated = [...installments];
                              updated[idx].percentage = p;
                              updated[idx].scheduledAmount = Math.round((totalPrice * p) / 100);
                              setInstallments(updated);
                            }}
                            className="w-16 text-center font-mono font-bold px-1.5 py-1 border border-slate-300 rounded-lg"
                          />
                          <span className="text-slate-400">%</span>
                        </div>
                      </td>
                      <td className="p-3">
                        <input
                          type="date"
                          value={inst.dueDate || ''}
                          onChange={(e) => {
                            const updated = [...installments];
                            updated[idx].dueDate = e.target.value || null;
                            setInstallments(updated);
                          }}
                          className="px-2 py-1 text-xs border border-slate-200 rounded-lg bg-white"
                        />
                      </td>
                      <td className="p-3 text-left font-mono font-bold text-slate-900">
                        ${(inst.scheduledAmount || 0).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-slate-50 font-bold border-t border-slate-200">
                  <tr>
                    <td colSpan={2} className="p-3 text-slate-700">
                      مجموع کل اقساط:
                    </td>
                    <td className="p-3 text-center font-mono">
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-bold ${
                          isPercentageValid
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {totalPercentage}%
                      </span>
                    </td>
                    <td></td>
                    <td className="p-3 text-left font-mono text-emerald-900 text-sm">
                      ${totalPrice.toLocaleString()} {currency}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {!isPercentageValid && (
              <div className="bg-rose-50 border border-rose-200 p-3 rounded-xl flex items-center gap-2 text-xs text-rose-800">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>
                  توجه: مجموع درصدهای اقساط باید دقیقاً برابر با ۱۰۰٪ باشد. در حال حاضر مجموع {totalPercentage}٪ است.
                </span>
              </div>
            )}

            {/* Stepper Navigation */}
            <div className="pt-4 flex justify-between">
              <button
                type="button"
                onClick={() => setCurrentStep(2)}
                className="flex items-center gap-1.5 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>مرحله قبل (مشخصات خریدار)</span>
              </button>

              <button
                type="button"
                disabled={!isPercentageValid}
                onClick={() => setCurrentStep(4)}
                className="flex items-center gap-2 px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-md transition-all"
              >
                <span>ادامه به مرحله بعد: بازبینی و تایید نهایی</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: REVIEW & ISSUE CONTRACT */}
        {currentStep === 4 && (
          <div className="space-y-6">
            <div className="bg-emerald-900 text-white p-5 rounded-2xl shadow-md flex items-center justify-between">
              <div>
                <span className="text-emerald-300 text-xs font-bold uppercase tracking-wider block">
                  خلاصه تایید نهایی بیانه خط
                </span>
                <h3 className="text-lg font-black mt-1">
                  بیانه خط شماره {contractNumber} - پروژه {projects.find((p) => p.id === selectedProjectId)?.name}
                </h3>
                <span className="text-xs text-slate-300 font-mono">
                  نمبر سریال واحد: {serialNumber} | آپارتمان: {apartmentNumber}
                </span>
              </div>

              <div className="text-left">
                <span className="text-[10px] text-emerald-300 block">مبلغ کل بیانه خط</span>
                <span className="text-xl font-black font-mono text-emerald-200">
                  <LiveValue value={`$${totalPrice.toLocaleString()} ${currency}`} />
                </span>
              </div>
            </div>

            {/* Parties Summary with Photos 3x4 */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Sellers Box */}
              <div className="border border-slate-200 p-4 rounded-2xl bg-slate-50 space-y-3">
                <span className="text-xs font-bold text-slate-800 block">
                  طرف اول (فروشندگان) - همراه با عکس ۳×۴ رسمی:
                </span>
                {sellers.map((seller, idx) => (
                  <div
                    key={seller.id || idx}
                    className="flex items-center gap-3 bg-white p-3 rounded-xl border border-slate-200 shadow-xs"
                  >
                    <div className="w-[60px] h-[80px] rounded border border-slate-300 overflow-hidden shrink-0 bg-slate-100 relative">
                      {seller.photoUrl ? (
                        <img src={seller.photoUrl} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <User className="w-6 h-6 text-slate-400 m-auto mt-6" />
                      )}
                      <div className="absolute bottom-0 inset-x-0 bg-slate-900/60 text-[8px] text-white text-center py-0.5 font-mono">
                        3x4 cm
                      </div>
                    </div>
                    <div className="text-xs space-y-0.5">
                      <span className="font-extrabold text-slate-900 block">{seller.fullName}</span>
                      <p className="text-slate-500">تذکره: {seller.nationalId} | ولد: {seller.fatherName}</p>
                      <p className="text-slate-500">سکونت: {seller.permanentResidence}</p>
                      <span className="text-[10px] text-emerald-700 font-bold">
                        (فاقد شماره تلفن مطابق درخواست)
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Construction Responsible Box */}
              <div className="border border-slate-200 p-4 rounded-2xl bg-emerald-50/50 space-y-3">
                <span className="text-xs font-bold text-emerald-950 block">
                  مسول ساخت و ساز - همراه با عکس ۳×۴ رسمی:
                </span>
                <div className="flex items-center gap-3 bg-white p-3 rounded-xl border border-emerald-200 shadow-xs">
                  <div className="w-[60px] h-[80px] rounded border border-emerald-300 overflow-hidden shrink-0 bg-slate-100 relative">
                    {constructionResponsible.photoUrl ? (
                      <img src={constructionResponsible.photoUrl} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-6 h-6 text-emerald-400 m-auto mt-6" />
                    )}
                    <div className="absolute bottom-0 inset-x-0 bg-slate-900/60 text-[8px] text-white text-center py-0.5 font-mono">
                      3x4 cm
                    </div>
                  </div>
                  <div className="text-xs space-y-0.5">
                    <span className="font-extrabold text-slate-900 block">{constructionResponsible.fullName}</span>
                    <p className="text-slate-600 font-mono">تذکره: {constructionResponsible.nationalId} | تماس: {constructionResponsible.phone || '-'}</p>
                    <p className="text-slate-500">ولد: {constructionResponsible.fatherName}</p>
                    <p className="text-slate-500 font-bold text-emerald-800">نماینده قانونی و ساخت و ساز</p>
                  </div>
                </div>
              </div>

              {/* Buyer(s) Box */}
              <div className="border border-slate-200 p-4 rounded-2xl bg-blue-50/50 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-blue-950 block">
                    طرف دوم (خریدار{buyers.length > 1 ? 'ان' : ''}) - همراه با عکس ۳×۴ رسمی:
                  </span>
                  {buyers.length > 1 && (
                    <span className="text-[10px] bg-blue-200/80 text-blue-900 font-bold px-2 py-0.5 rounded-full">
                      {buyers.length} نفر خریدار
                    </span>
                  )}
                </div>
                <div className="space-y-2">
                  {buyers.map((bItem, bIdx) => (
                    <div key={bItem.id || bIdx} className="flex items-center gap-3 bg-white p-3 rounded-xl border border-blue-200 shadow-xs">
                      <div className="w-[60px] h-[80px] rounded border border-blue-300 overflow-hidden shrink-0 bg-slate-100 relative">
                        {bItem.photoUrl ? (
                          <img src={bItem.photoUrl} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <User className="w-6 h-6 text-blue-400 m-auto mt-6" />
                        )}
                        <div className="absolute bottom-0 inset-x-0 bg-slate-900/60 text-[8px] text-white text-center py-0.5 font-mono">
                          3x4 cm
                        </div>
                      </div>
                      <div className="text-xs space-y-0.5">
                        <span className="font-extrabold text-slate-900 block">
                          {bItem.fullName || 'نام وارد نشده'}
                          {buyers.length > 1 && (
                            <span className="text-[10px] font-normal text-blue-700 mr-2">
                              (خریدار شماره {bIdx + 1})
                            </span>
                          )}
                        </span>
                        <p className="text-slate-600 font-mono">تذکره: {bItem.nationalId} | تماس: {bItem.phone}</p>
                        <p className="text-slate-500">ولد: {bItem.fatherName} | تخلص: {bItem.lineageName}</p>
                        <p className="text-slate-500">سکونت: {bItem.currentResidence}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            
            {/* Editor for Property Specs and Clauses (Both Limited to Admin) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
              {/* Box 1: مشخصات جایداد (Limited to Admin) */}
              <div className="border border-slate-200 rounded-xl bg-slate-50 p-4">
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <span>مشخصات جایداد (Property Details)</span>
                    <span className="text-[10px] text-slate-400 font-normal">(یک باکس جهت چاپ در بالای بیانه خط)</span>
                  </label>
                  {isAdmin ? (
                    <span className="text-[10px] text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-300 font-bold flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3" />
                      ویرایش آزاد (صلاحیت مسول)
                    </span>
                  ) : (
                    <span className="text-[10px] text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200 font-medium flex items-center gap-1">
                      <Lock className="w-2.5 h-2.5" />
                      مشخصات رسمی (فقط مسول می‌تواند ویرایش کند)
                    </span>
                  )}
                </div>
                <textarea
                  rows={4}
                  readOnly={!isAdmin}
                  className={`w-full text-xs p-3 rounded-lg border focus:ring-2 focus:ring-emerald-500 font-naskh leading-relaxed ${
                    !isAdmin
                      ? 'bg-slate-100 border-slate-200 text-slate-600 cursor-not-allowed select-none'
                      : 'bg-white border-slate-300 text-slate-900'
                  }`}
                  value={propertyDescription}
                  onChange={(e) => isAdmin && setPropertyDescription(e.target.value)}
                  placeholder={
                    isAdmin
                      ? 'مشخصات کامل جایداد را در این باکس درج نمایید (این متن عینا در باکس بالای بیانه خط درج می‌شود)...'
                      : 'مشخصات جایداد فقط توسط مسول سیستم قابل درج و ویرایش است.'
                  }
                />
                {!isAdmin ? (
                  <p className="text-[10px] text-amber-700 mt-1.5 flex items-center gap-1 font-medium">
                    <Lock className="w-3 h-3 text-amber-600 shrink-0" />
                    <span>کاربر عادی امکان ویرایش مشخصات جایداد را ندارد. این باکس فقط توسط مسول کل قابل تنظیم است.</span>
                  </p>
                ) : (
                  <p className="text-[10px] text-slate-500 mt-1.5">
                    اطلاعاتی که در این باکس درج می‌کنید دقیقا مانند «شرایط و قوانین بیانه خط» در یک باکس واحد در ابتدای سند چاپ خواهد شد.
                  </p>
                )}
              </div>

              {/* Box 2: شرایط و قوانین بیانه خط (Limited to Admin) */}
              <div className="border border-slate-200 rounded-xl bg-slate-50 p-4">
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <span>شرایط و قوانین بیانه خط (Terms & Clauses)</span>
                    <span className="text-[10px] text-slate-400 font-normal">(باکس بندهای حقوقی)</span>
                  </label>
                  {isAdmin ? (
                    <span className="text-[10px] text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-300 font-bold flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3" />
                      ویرایش آزاد (صلاحیت مسول)
                    </span>
                  ) : (
                    <span className="text-[10px] text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200 font-medium flex items-center gap-1">
                      <Lock className="w-2.5 h-2.5" />
                      بندهای رسمی (فقط مسول می‌تواند ویرایش کند)
                    </span>
                  )}
                </div>
                <textarea
                  rows={4}
                  readOnly={!isAdmin}
                  className={`w-full text-xs p-3 rounded-lg border focus:ring-2 focus:ring-emerald-500 font-naskh leading-relaxed ${
                    !isAdmin
                      ? 'bg-slate-100 border-slate-200 text-slate-600 cursor-not-allowed select-none'
                      : 'bg-white border-slate-300 text-slate-900'
                  }`}
                  value={clauses.join('\n')}
                  onChange={(e) => isAdmin && setClauses(e.target.value.split('\n'))}
                  placeholder={
                    isAdmin
                      ? 'هر بند را در یک خط جدید بنویسید...'
                      : 'بندهای رسمی بیانه خط فقط توسط مسول سیستم قابل تغییر است.'
                  }
                />
                {!isAdmin ? (
                  <p className="text-[10px] text-amber-700 mt-1.5 flex items-center gap-1 font-medium">
                    <Lock className="w-3 h-3 text-amber-600 shrink-0" />
                    <span>کاربر عادی امکان تغییر شرایط و قوانین بیانه خط را ندارد. این بخش مخصوص مسول است.</span>
                  </p>
                ) : (
                  <p className="text-[10px] text-slate-500 mt-1.5">
                    مسول می‌تواند بندهای رسمی را مستقیماً در این باکس ویرایش، حذف یا اضافه نماید.
                  </p>
                )}
              </div>
            </div>

            <div className="mt-6 flex justify-center">
              <button
                type="button"
                onClick={() => setShowPreviewModal(true)}
                className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold shadow-md transition-all cursor-pointer"
              >
                <Sparkles className="w-5 h-5" />
                <span>بازبینی صفحات بیانه خط (Preview Contract Pages)</span>
              </button>
            </div>

            {/* Action Buttons */}
            <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCurrentStep(3)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition-all flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>بازگشت به اقساط</span>
                </button>
                <button
                  type="button"
                  onClick={onCancel}
                  className="px-4 py-2 text-slate-500 hover:text-slate-800 text-xs font-semibold cursor-pointer"
                >
                  انصراف
                </button>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => handleSubmitContract(false)}
                  disabled={isSaving}
                  className="flex-1 sm:flex-none px-4 py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>ذخیره به عنوان پیش‌نویس (Draft)</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSubmitContract(true)}
                  disabled={isSaving}
                  className="flex-1 sm:flex-none px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-extrabold shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <FileCheck className="w-4 h-4" />
                  <span>
                    {isAdmin
                      ? (t('Approve_Issue_Official_Deed'))
                      : (t('Submit_for_Admin_Approval'))}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Preview Modal */}
      {showPreviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4 overflow-hidden">
          <div className="bg-white w-full max-w-5xl max-h-[95vh] flex flex-col rounded-2xl shadow-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="text-lg font-bold text-slate-800">پیش‌نمایش بیانه خط نهایی</h3>
              <button
                onClick={() => setShowPreviewModal(false)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg text-xs font-bold"
              >
                بستن پیش‌نمایش
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 bg-slate-400/20">
              <div className="bg-white mx-auto shadow-md transform scale-[0.85] origin-top">
                <ContractPrintView
                  contract={{
                    id: 'preview-id',
                    contractNumber,
                    serialNumber,
                    contractDate: new Date().toISOString(),
                    jalaliDate: formatAfghanNumericDate(contractDate),
                    project: activeProject,
                    property: currentProperty,
                    propertyDescription,
                    sellers,
                    constructionResponsible,
                    buyer: buyers[0] || {
                      id: 'buyer-preview',
                      fullName: '',
                      nationalId: '',
                      fatherName: '',
                      lineageName: '',
                      birthDate: '',
                      permanentResidence: '',
                      currentResidence: '',
                      phone: '',
                    },
                    buyers,
                    buyerPhotoUrl: buyers[0]?.photoUrl,
                    areaSqm,
                    pricePerSqm,
                    totalPrice,
                    currency,
                    installments,
                    payments: [],
                    status: 'draft',
                    clauses,
                    clausesNote,
                    realtorName: 'خدمات املاک عطایی',
                    realtorPhone: '0799123456',
                    realtorOffice: 'کابل، تایمنی، پروژه تکتاز',
                    createdBy: 'کارشناس فروش',
                    templateVersion: 'v1.0',
                    documents: [],
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                  }}
                  onBack={() => setShowPreviewModal(false)}
                  lang={lang}
                  userRole={userRole}
                  onUpdateContract={(updated) => {
                    if (updated.propertyDescription) {
                      setPropertyDescription(updated.propertyDescription);
                    }
                    if (updated.clauses) {
                      setClauses(updated.clauses);
                    }
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
