import React, { useMemo, useState } from 'react';
import { Contract, Payment, Project, Property, Party, UserRole } from '../types';
import {
  Building2,
  Plus,
  Home,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Search,
  Filter,
  Layers,
  ArrowRight,
  Upload,
  User,
  Users,
  DollarSign,
  MapPin,
  Compass,
  FileCheck,
  Trash2,
  HardHat,
} from 'lucide-react';
import { useTranslation } from "../i18n";
import {
  calculateProjectFinanceSummary,
} from '../utils/projectInventory';

interface ProjectApartmentManagerProps {
  projects: Project[];
  properties: Property[];
  contracts: Contract[];
  payments: Payment[];
  onAddProject: (project: Project) => Promise<boolean>;
  onAddProperty: (property: Property) => void;
  onUpdateProperty: (property: Property) => void;
  onSelectPropertyForContract: (property: Property) => void;
  userRole: UserRole;
  onOpenLoginModal?: () => void;
  lang: 'dari' | 'en';
}

const PRESET_PHOTOS = [
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&h=400&fit=crop&crop=faces',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&h=400&fit=crop&crop=faces',
  'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=300&h=400&fit=crop&crop=faces',
  'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=300&h=400&fit=crop&crop=faces',
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&h=400&fit=crop&crop=faces',
  'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=300&h=400&fit=crop&crop=faces',
];

const process3x4Image = (file: File, onComplete: (dataUrl: string) => void) => {
  if (!file || !file.type.startsWith('image/')) {
    console.warn('Selected file is not an image');
    return;
  }
  const reader = new FileReader();
  reader.onload = (e) => {
    const result = e.target?.result as string;
    if (!result) return;
    const img = new Image();
    img.onload = () => {
      try {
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
          const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
          onComplete(dataUrl);
        } else {
          onComplete(result);
        }
      } catch (err) {
        console.warn('Canvas cropping fallback:', err);
        onComplete(result);
      }
    };
    img.onerror = () => {
      onComplete(result);
    };
    img.src = result;
  };
  reader.onerror = (err) => {
    console.error('Error reading file:', err);
  };
  reader.readAsDataURL(file);
};

export const ProjectApartmentManager: React.FC<ProjectApartmentManagerProps> = ({
  projects,
  properties,
  contracts,
  payments,
  onAddProject,
  onAddProperty,
  onUpdateProperty,
  onSelectPropertyForContract,
  userRole,
  onOpenLoginModal,
  lang,
}) => {
  const isDari = lang === 'dari';
  const { t } = useTranslation(lang);
  const isAdmin = userRole === 'admin';

  const [selectedProjectId, setSelectedProjectId] = useState<string>(projects[0]?.id || '');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modals state
  const [showAddProjectModal, setShowAddProjectModal] = useState<boolean>(false);
  const [showAddApartmentModal, setShowAddApartmentModal] = useState<boolean>(false);
  const [isSavingProject, setIsSavingProject] = useState(false);
  const [projectSaveError, setProjectSaveError] = useState('');

  // New Project Form State
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectCode, setNewProjectCode] = useState('');
  const [newProjectAddress, setNewProjectAddress] = useState('');
  const [newProjectDesc, setNewProjectDesc] = useState('');
  const [projectSellerMode, setProjectSellerMode] = useState<'single' | 'multiple'>('single');
  const [newProjectSellers, setNewProjectSellers] = useState<Party[]>([
    {
      id: `seller-${Date.now()}-1`,
      fullName: '',
      nationalId: '',
      fatherName: '',
      lineageName: '',
      birthDate: '1982-01-01',
      permanentResidence: '',
      currentResidence: '',
      photoUrl: PRESET_PHOTOS[0],
    },
  ]);
  const [newProjectCR, setNewProjectCR] = useState<Party>({
    id: `cr-${Date.now()}`,
    fullName: '',
    nationalId: '',
    fatherName: '',
    lineageName: '',
    birthDate: '1980-01-01',
    permanentResidence: '',
    currentResidence: '',
    phone: '',
    photoUrl: PRESET_PHOTOS[3],
  });

  // New Apartment Form State
  const [serialNumber, setSerialNumber] = useState('');
  const [apartmentNumber, setApartmentNumber] = useState('');
  const [rooms, setRooms] = useState('۳ اتاقه لوکس');
  const [floor, setFloor] = useState('۴');
  const [areaSqm, setAreaSqm] = useState<number>(180);
  const [pricePerSqm, setPricePerSqm] = useState<number>(750);
  const [direction, setDirection] = useState('طرف سرک عمومی - آفتاب رخ');
  const [eastBoundary, setEastBoundary] = useState('ملکیت مجاور');
  const [westBoundary, setWestBoundary] = useState('سرک عمومی ۱۲ متره');
  const [northBoundary, setNorthBoundary] = useState('اپارتمان همجوار');
  const [southBoundary, setSouthBoundary] = useState('صحن حویلی و فضای سبز');
  const [apartmentAddress, setApartmentAddress] = useState('');

  // Auto-fill apartment address and generate serial when project changes
  const activeProject = projects.find((p) => p.id === selectedProjectId) || projects[0] || null;
  const financeSummary = useMemo(
    () => activeProject
      ? calculateProjectFinanceSummary(activeProject.id, properties, contracts, payments)
      : null,
    [activeProject, properties, contracts, payments]
  );

  const handleOpenAddApartment = () => {
    if (!activeProject) return;
    const count = properties.filter((p) => p.projectId === activeProject.id).length + 1;
    const generatedSerial = `SN-${activeProject.code}-${100 + count}`;
    setSerialNumber(generatedSerial);
    setApartmentNumber(`A${100 + count}`);
    setApartmentAddress(activeProject.address);
    setShowAddApartmentModal(true);
  };

  const handleSaveApartment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject) return;

    const newProp: Property = {
      id: `prop-${Date.now()}`,
      projectId: activeProject.id,
      serialNumber: serialNumber.trim() || `SN-${activeProject.code}-${Date.now().toString().slice(-4)}`,
      apartmentNumber: apartmentNumber.trim() || 'A101',
      rooms,
      floor,
      areaSqm: Number(areaSqm) || 150,
      pricePerSqm: Number(pricePerSqm) || 750,
      totalPrice: (Number(areaSqm) || 150) * (Number(pricePerSqm) || 750),
      direction,
      eastBoundary,
      westBoundary,
      northBoundary,
      southBoundary,
      address: apartmentAddress.trim() || activeProject.address,
      sellers: activeProject.sellers || [],
      constructionResponsible: activeProject.constructionResponsible,
      status: 'available', // available for sale per requirements
    };

    onAddProperty(newProp);
    setShowAddApartmentModal(false);
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingProject || !newProjectName.trim() || !newProjectCode.trim()) return;

    const newProj: Project = {
      id: `proj-${Date.now()}`,
      name: newProjectName.trim(),
      code: newProjectCode.trim().toUpperCase(),
      address: newProjectAddress.trim(),
      description: newProjectDesc.trim(),
      sellers: newProjectSellers.filter((s) => s.fullName.trim().length > 0),
      constructionResponsible: newProjectCR.fullName.trim() ? newProjectCR : undefined,
    };

    setProjectSaveError('');
    setIsSavingProject(true);
    try {
      const saved = await onAddProject(newProj);
      if (!saved) {
        setProjectSaveError(
          isDari
            ? 'پروژه ذخیره نشد. پس از بررسی دوباره تلاش کنید.'
            : 'The project was not saved. Review the details and try again.'
        );
        return;
      }

      setSelectedProjectId(newProj.id);
      setShowAddProjectModal(false);
      setNewProjectName('');
      setNewProjectCode('');
      setNewProjectAddress('');
      setNewProjectDesc('');
    } finally {
      setIsSavingProject(false);
    }
  };

  // Filter properties
  const filteredProperties = properties.filter((p) => {
    const matchProject = selectedProjectId ? p.projectId === selectedProjectId : true;
    const matchStatus = filterStatus === 'all' ? true : p.status === filterStatus;
    const matchSearch =
      searchQuery === '' ||
      p.serialNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.apartmentNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.rooms.includes(searchQuery);
    return matchProject && matchStatus && matchSearch;
  });

  const availableCount = properties.filter(
    (p) => p.projectId === activeProject?.id && p.status === 'available'
  ).length;
  const contractedCount = properties.filter(
    (p) => p.projectId === activeProject?.id && p.status === 'contracted'
  ).length;

  return (
    <div className="space-y-6">
      {/* Top Banner / Role Notice */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-emerald-50 text-emerald-800">
                <Building2 className="w-5 h-5" />
              </span>
              <h1 className="text-xl font-black text-slate-900">
                {(t('Projects_Apartment_Inventory'))}
              </h1>
              {isAdmin ? (
                <span className="bg-emerald-100 text-emerald-800 text-xs px-2.5 py-0.5 rounded-full font-bold flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {(t('Admin_Full_Access'))}
                </span>
              ) : (
                <span className="bg-blue-100 text-blue-800 text-xs px-2.5 py-0.5 rounded-full font-bold">
                  {(t('Sales_Agent_View'))}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {(t('Admins_list_projects_and_apart'))}
            </p>
          </div>

          {/* Action Buttons for Admin */}
          {isAdmin ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setProjectSaveError('');
                  setShowAddProjectModal(true);
                }}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold shadow-xs transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>{(t('Add_Project'))}</span>
              </button>
              <button
                type="button"
                onClick={handleOpenAddApartment}
                className="flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold shadow-xs transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>{(t('Add_Apartment_with_Serial'))}</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <div className="text-xs text-slate-600 bg-slate-100 px-3.5 py-2 rounded-xl border border-slate-200 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-slate-500" />
                <span>
                  {(t('Adding_projects_and_apartments'))}
                </span>
              </div>
              {onOpenLoginModal && (
                <button
                  type="button"
                  onClick={onOpenLoginModal}
                  className="px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  {(t('Admin_Login'))}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Project Selector Chips */}
        {projects.length > 0 ? (
          <div className="mt-6 border-t border-slate-100 pt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-600 ml-2">
              {(t('Select_Project'))}
            </span>
            {projects.map((proj) => {
              const isSelected = proj.id === selectedProjectId;
              const projectUnits = properties.filter((p) => p.projectId === proj.id);
              return (
                <button
                  key={proj.id}
                  type="button"
                  onClick={() => setSelectedProjectId(proj.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 border ${
                    isSelected
                      ? 'bg-emerald-700 text-white border-emerald-700 shadow-xs'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span>{proj.name}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                      isSelected ? 'bg-emerald-900/50 text-emerald-100' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {projectUnits.length} {(t('units'))}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="mt-6 border-t border-slate-100 pt-4 text-center py-4 bg-slate-50 rounded-xl border border-dashed border-slate-200">
            <p className="text-xs text-slate-600 font-medium">
              هنوز پروژه‌ای در پایگاه داده ثبت نشده است. لطفاً برای شروع، با کلیک بر روی دکمه «ثبت پروژه جدید»، اولین پروژه را در دیتابیس ایجاد نمایید.
            </p>
          </div>
        )}
      </div>

      {/* Selected Project Overview Card */}
      {activeProject && (
        <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl p-6 text-white shadow-md">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="bg-emerald-500/20 text-emerald-400 font-mono text-xs font-bold px-2 py-0.5 rounded border border-emerald-500/30">
                  {activeProject.code}
                </span>
                <h2 className="text-xl font-extrabold">{activeProject.name}</h2>
              </div>
              <p className="text-xs text-slate-300 mt-1.5 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                {activeProject.address}
              </p>
              {activeProject.description && (
                <p className="text-xs text-slate-400 mt-1 max-w-2xl">{activeProject.description}</p>
              )}
            </div>

            {/* Quick Metrics */}
            <div className="flex items-center gap-3">
              <div className="bg-white/10 rounded-xl p-3 border border-white/10 text-center min-w-[100px]">
                <span className="text-[10px] text-slate-300 block">{(t('Total_Units'))}</span>
                <span className="text-lg font-black font-mono">
                  {properties.filter((p) => p.projectId === activeProject.id).length}
                </span>
              </div>
              <div className="bg-emerald-500/20 rounded-xl p-3 border border-emerald-500/30 text-center min-w-[100px]">
                <span className="text-[10px] text-emerald-300 block">{(t('Available'))}</span>
                <span className="text-lg font-black font-mono text-emerald-400">{availableCount}</span>
              </div>
              <div className="bg-amber-500/20 rounded-xl p-3 border border-amber-500/30 text-center min-w-[100px]">
                <span className="text-[10px] text-amber-300 block">{(t('Contracted'))}</span>
                <span className="text-lg font-black font-mono text-amber-400">{contractedCount}</span>
              </div>
            </div>
          </div>

          {/* Project Sellers (Land owners) with 3x4 photos, NO phone, NO percentage */}
          <div className="mt-4 pt-4 border-t border-slate-700/60">
            <span className="text-xs font-bold text-slate-300 block mb-2">
              {(t('Project_Sellers_Land_Owners'))}
            </span>
            <div className="flex flex-wrap gap-3">
              {activeProject.sellers && activeProject.sellers.length > 0 ? (
                activeProject.sellers.map((seller, idx) => (
                  <div
                    key={seller.id || idx}
                    className="flex items-center gap-3 bg-white/10 p-2 rounded-xl border border-white/10 pr-3"
                  >
                    {/* 3x4 cm Photo Thumbnail */}
                    <div className="w-10 h-13 rounded border border-white/20 overflow-hidden bg-slate-700 shrink-0">
                      {seller.photoUrl ? (
                        <img
                          src={seller.photoUrl}
                          alt={seller.fullName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User className="w-5 h-5 text-slate-400 m-auto mt-3" />
                      )}
                    </div>
                    <div className="text-xs">
                      <span className="font-bold text-white block">{seller.fullName}</span>
                      <span className="text-[10px] text-slate-300 block">
                        تذکره: {seller.nationalId} | ولد: {seller.fatherName}
                      </span>
                      <span className="text-[9px] text-emerald-400">عکس رسمی ۳×۴ درج در بیانه خط</span>
                    </div>
                  </div>
                ))
              ) : (
                <span className="text-xs text-slate-400">فروشنده‌ای برای این پروژه ثبت نشده است.</span>
              )}
            </div>
          </div>
        </div>
      )}

      {financeSummary && (isAdmin || userRole === 'finance') && (
        <section className="space-y-4 rounded-2xl border border-emerald-200 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-black text-slate-900">
                {isDari ? 'بیلانس مالی پروژه' : 'Project balance sheet'}
              </h3>
              <p className="mt-1 text-[11px] text-slate-500">
                {isDari
                  ? 'خلاصه فروش، تادیات و کمیشن قراردادهای این پروژه'
                  : 'Sales, payments, and commission totals for this project'}
              </p>
            </div>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-bold text-emerald-800">
              {activeProject?.name}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[
              {
                label: isDari ? 'مجموع واحدها' : 'Total units',
                value: financeSummary.totalUnits,
                style: 'bg-slate-50 text-slate-900',
              },
              {
                label: isDari ? 'فروخته‌شده' : 'Sold',
                value: financeSummary.soldUnits,
                style: 'bg-amber-50 text-amber-900',
              },
              {
                label: isDari ? 'قابل فروش' : 'Available',
                value: financeSummary.availableUnits,
                style: 'bg-emerald-50 text-emerald-900',
              },
              {
                label: isDari ? 'رزرو شده' : 'Reserved',
                value: financeSummary.reservedUnits,
                style: 'bg-blue-50 text-blue-900',
              },
            ].map((metric) => (
              <div key={metric.label} className={`rounded-xl p-3 ${metric.style}`}>
                <span className="block text-[10px] font-semibold opacity-70">{metric.label}</span>
                <strong className="mt-1 block text-lg font-black font-mono">{metric.value}</strong>
              </div>
            ))}
          </div>

          {financeSummary.currencySummaries.length > 0 ? (
            <div className="space-y-3">
              {financeSummary.currencySummaries.map((currencySummary) => (
                <div
                  key={currencySummary.currency}
                  className="space-y-3 rounded-xl border border-slate-200 p-3"
                >
                  <h4 className="text-xs font-black text-slate-800">{currencySummary.currency}</h4>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                      {
                        label: isDari ? 'مجموع دریافت‌شده' : 'Collected',
                        value: currencySummary.collectedAmount,
                        style: 'text-emerald-800',
                      },
                      {
                        label: isDari ? 'باقی‌مانده قراردادها' : 'Pending',
                        value: currencySummary.pendingAmount,
                        style: 'text-amber-800',
                      },
                      {
                        label: isDari ? 'کمیشن شرکت (۱٫۵٪)' : 'Company commission (1.5%)',
                        value: currencySummary.companyCommission,
                        style: 'text-slate-900',
                      },
                      {
                        label: isDari ? 'سهم نمایندگان (۱۰٪ از کمیشن)' : 'Agent share (10% of company commission)',
                        value: currencySummary.salesAgentCommission,
                        style: 'text-blue-800',
                      },
                    ].map((metric) => (
                      <div key={metric.label} className="rounded-lg bg-slate-50 p-2.5">
                        <span className="block text-[9px] font-semibold leading-tight text-slate-500">{metric.label}</span>
                        <strong className={`mt-1 block text-sm font-black font-mono ${metric.style}`}>
                          {metric.value.toLocaleString()} {currencySummary.currency}
                        </strong>
                      </div>
                    ))}
                  </div>

                  {currencySummary.agentCommissions.length > 0 && (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-[11px]">
                        <thead className="border-b border-slate-200 text-slate-500">
                          <tr>
                            <th className="px-2 py-2">{isDari ? 'نماینده فروش' : 'Sales agent'}</th>
                            <th className="px-2 py-2">{isDari ? 'تعداد قرارداد' : 'Contracts'}</th>
                            <th className="px-2 py-2">{isDari ? 'کمیشن شرکت' : 'Company commission'}</th>
                            <th className="px-2 py-2">{isDari ? 'سهم نماینده' : 'Agent commission'}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {currencySummary.agentCommissions.map((agent) => (
                            <tr key={agent.salesAgentName} className="border-b border-slate-100 last:border-0">
                              <td className="px-2 py-2 font-bold text-slate-800">{agent.salesAgentName}</td>
                              <td className="px-2 py-2 font-mono">{agent.contractCount}</td>
                              <td className="px-2 py-2 font-mono">
                                {agent.companyCommission.toLocaleString()} {currencySummary.currency}
                              </td>
                              <td className="px-2 py-2 font-mono font-bold text-blue-800">
                                {agent.salesAgentCommission.toLocaleString()} {currencySummary.currency}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500">
              {isDari ? 'تا اکنون قرارداد مالی ثبت نشده است.' : 'No eligible contracts have been recorded for this project yet.'}
            </p>
          )}
        </section>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1 max-w-md">
          <div className="relative w-full">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={(t('Search_by_serial_number'))}
              className="w-full pr-9 pl-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1.5 text-xs font-semibold">
          <span className="text-slate-500 ml-1">{(t('Status'))}</span>
          <button
            type="button"
            onClick={() => setFilterStatus('all')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              filterStatus === 'all'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {(t('All'))}
          </button>
          <button
            type="button"
            onClick={() => setFilterStatus('available')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              filterStatus === 'available'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {(t('Available'))}
          </button>
          <button
            type="button"
            onClick={() => setFilterStatus('contracted')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              filterStatus === 'contracted'
                ? 'bg-amber-700 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {(t('Contracted'))}
          </button>
        </div>
      </div>

      {/* Apartments Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredProperties.length > 0 ? (
          filteredProperties.map((prop) => {
            const isAvailable = prop.status === 'available';
            const priceSqm = prop.pricePerSqm || 750;
            const calculatedTotal = prop.totalPrice || prop.areaSqm * priceSqm;

            return (
              <div
                key={prop.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  {/* Top Badges */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-1.5">
                      <span className="bg-emerald-50 text-emerald-800 text-xs font-mono font-bold px-2.5 py-1 rounded-lg border border-emerald-200">
                        {prop.serialNumber}
                      </span>
                      <span className="text-xs font-bold text-slate-900">واحد {prop.apartmentNumber}</span>
                    </div>

                    {isAvailable && userRole !== 'finance' ? (
                      <span className="bg-emerald-100 text-emerald-800 text-[11px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        {(t('Available'))}
                      </span>
                    ) : (
                      <span className="bg-amber-100 text-amber-800 text-[11px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                        <FileCheck className="w-3 h-3" />
                        {(t('Contracted'))}
                      </span>
                    )}
                  </div>

                  {/* Specs */}
                  <div className="space-y-1.5 text-xs text-slate-600 my-3 bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <div className="flex justify-between">
                      <span className="text-slate-400">{(t('Rooms'))}</span>
                      <span className="font-bold text-slate-800">{prop.rooms}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">{(t('Floor'))}</span>
                      <span className="font-semibold text-slate-800">{prop.floor}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">{(t('Area'))}</span>
                      <span className="font-bold font-mono text-slate-900">{prop.areaSqm} متر مربع</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">{(t('Price_sqm'))}</span>
                      <span className="font-bold font-mono text-emerald-800">${priceSqm.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between border-t border-slate-200 pt-1.5 mt-1.5">
                      <span className="font-bold text-slate-700">{(t('Total_Price'))}</span>
                      <span className="font-extrabold font-mono text-emerald-900 text-sm">
                        ${calculatedTotal.toLocaleString()} USD
                      </span>
                    </div>
                  </div>

                  {/* Direction & Boundaries Preview */}
                  <div className="text-[11px] text-slate-500 mb-3 space-y-1">
                    <p className="flex items-center gap-1">
                      <Compass className="w-3 h-3 text-slate-400" />
                      <span>{prop.direction}</span>
                    </p>
                    <p className="line-clamp-1">
                      <span className="font-semibold">{(t('East'))}</span> {prop.eastBoundary} |{' '}
                      <span className="font-semibold">{(t('West'))}</span> {prop.westBoundary}
                    </p>
                  </div>
                </div>

                {/* Card Bottom Actions */}
                <div className="pt-3 border-t border-slate-100">
                  {isAvailable ? (
                    <button
                      type="button"
                      onClick={() => onSelectPropertyForContract(prop)}
                      className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold shadow-xs transition-all"
                    >
                      <span>{(t('Create_Contract_for_Unit'))}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="italic">{(t('Already_contracted'))}</span>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateProperty({ ...prop, status: 'available' });
                          }}
                          className="text-emerald-700 hover:underline text-[11px] font-bold"
                        >
                          {(t('Mark_Available'))}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        ) : (
          <div className="col-span-full py-12 text-center bg-white rounded-2xl border border-slate-200">
            <Home className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-700">
              {(t('No_apartments_found'))}
            </p>
            {isAdmin && (
              <button
                type="button"
                onClick={handleOpenAddApartment}
                className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>{(t('Add_First_Apartment'))}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* MODAL: ADD APARTMENT (Admin Only) */}
      {showAddApartmentModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-emerald-100 text-emerald-800">
                  <Home className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-base">
                    {(t('Add_Apartment_with_Unique_Seri'))}
                  </h3>
                  <p className="text-xs text-slate-500">پروژه: {activeProject?.name}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddApartmentModal(false)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveApartment} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Serial Number (Critical per requirement) */}
                <div>
                  <label className="block text-xs font-bold text-emerald-800 mb-1">
                    نمبر سریال اختصاصی واحد (Serial Number) *
                  </label>
                  <input
                    type="text"
                    required
                    value={serialNumber}
                    onChange={(e) => setSerialNumber(e.target.value)}
                    placeholder="مثال: SN-TT3-105"
                    className="w-full px-3 py-2 text-xs font-mono font-bold bg-emerald-50/50 border border-emerald-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <span className="text-[10px] text-slate-400">
                    خریدار و کاربر این آپارتمان را بر اساس این نمبر سریال انتخاب خواهند کرد.
                  </span>
                </div>

                {/* Apartment Number */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    نمبر آپارتمان (Apartment Number) *
                  </label>
                  <input
                    type="text"
                    required
                    value={apartmentNumber}
                    onChange={(e) => setApartmentNumber(e.target.value)}
                    placeholder="مثال: A1203"
                    className="w-full px-3 py-2 text-xs font-bold border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                {/* Rooms */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">تعداد اتاق‌ها</label>
                  <input
                    type="text"
                    value={rooms}
                    onChange={(e) => setRooms(e.target.value)}
                    placeholder="مثال: ۴ اتاقه + سالون"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                {/* Floor */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">منزل</label>
                  <input
                    type="text"
                    value={floor}
                    onChange={(e) => setFloor(e.target.value)}
                    placeholder="مثال: ۸ (هشتم)"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                {/* Area Sqm */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    مساحت (متر مربع) *
                  </label>
                  <input
                    type="number"
                    required
                    min={20}
                    max={1500}
                    value={areaSqm}
                    onChange={(e) => setAreaSqm(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs font-mono font-bold border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                {/* Price Per Sqm */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    قیمت فی متر مربع ($ USD) *
                  </label>
                  <input
                    type="number"
                    required
                    min={100}
                    max={10000}
                    value={pricePerSqm}
                    onChange={(e) => setPricePerSqm(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs font-mono font-bold border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              {/* Total Price preview */}
              <div className="bg-emerald-50 p-3 rounded-xl border border-emerald-200 flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-900">قیمت کل محاسبه شده جایداد:</span>
                <span className="text-sm font-black font-mono text-emerald-900">
                  ${(areaSqm * pricePerSqm).toLocaleString()} USD
                </span>
              </div>

              {/* Direction */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  جهت و موقعیت آپارتمان
                </label>
                <input
                  type="text"
                  value={direction}
                  onChange={(e) => setDirection(e.target.value)}
                  placeholder="مثال: طرف سرک عمومی (جنوبی-شرقی)"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              {/* Boundaries (حدود اربعه) */}
              <div className="border-t border-slate-200 pt-3">
                <span className="text-xs font-bold text-slate-800 block mb-2">حدود اربعه جایداد:</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">شرقاً:</label>
                    <input
                      type="text"
                      value={eastBoundary}
                      onChange={(e) => setEastBoundary(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">غرباً:</label>
                    <input
                      type="text"
                      value={westBoundary}
                      onChange={(e) => setWestBoundary(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">شمالاً:</label>
                    <input
                      type="text"
                      value={northBoundary}
                      onChange={(e) => setNorthBoundary(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">جنوباً:</label>
                    <input
                      type="text"
                      value={southBoundary}
                      onChange={(e) => setSouthBoundary(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
              </div>

              {/* Address */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">آدرس کامل واحد</label>
                <input
                  type="text"
                  value={apartmentAddress}
                  onChange={(e) => setApartmentAddress(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl"
                />
              </div>

              <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddApartmentModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl shadow-xs"
                >
                  ثبت آپارتمان و افزودن به لیست فروش
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD PROJECT (Admin Only) */}
      {showAddProjectModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-slate-800 text-white">
                  <Building2 className="w-5 h-5" />
                </span>
                <h3 className="font-extrabold text-slate-900 text-base">
                  {(t('Register_New_Project'))}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddProjectModal(false)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveProject} className="space-y-4">
                <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    نام پروژه ساختمانی *
                  </label>
                  <input
                    type="text"
                    required
                    value={newProjectName}
                    onChange={(e) => setNewProjectName(e.target.value)}
                    placeholder="مثال: مروارید کابل (Morwarid Kabul)"
                    className="w-full px-3 py-2 text-xs font-bold border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    کد اختصاری پروژه (Project Code) *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={5}
                    value={newProjectCode}
                    onChange={(e) => setNewProjectCode(e.target.value)}
                    placeholder="مثال: MK1"
                    className="w-full px-3 py-2 text-xs font-mono font-bold uppercase border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">آدرس موقعیت پروژه *</label>
                <input
                  type="text"
                  required
                  value={newProjectAddress}
                  onChange={(e) => setNewProjectAddress(e.target.value)}
                  placeholder="مثال: کابل، شهر نو، سرک انصاری"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">توضیحات مجتمع</label>
                <textarea
                  rows={2}
                  value={newProjectDesc}
                  onChange={(e) => setNewProjectDesc(e.target.value)}
                  placeholder="توضیحات اسکلت، پارکینگ، تعداد منازل..."
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl"
                />
              </div>

              {/* Sellers & Ownership Section for this Project */}
              <div className="border-t border-slate-200 pt-3 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <label className="text-xs font-bold text-slate-800 block">
                      {(t('Ownership_Sellers_Option'))}
                    </label>
                    <span className="text-[10px] text-slate-500">
                      {(t('Select_Single_Seller_1_owner_1'))}
                    </span>
                  </div>

                  {/* Dropdown for Seller vs Sellers */}
                  <div className="flex items-center gap-2">
                    <select
                      value={projectSellerMode}
                      onChange={(e) => {
                        const mode = e.target.value as 'single' | 'multiple';
                        setProjectSellerMode(mode);
                        if (mode === 'single') {
                          // Keep only the first seller
                          setNewProjectSellers((prev) => [prev[0]]);
                        } else if (newProjectSellers.length < 2) {
                          // Ensure at least 2 sellers for multiple mode
                          setNewProjectSellers((prev) => [
                            prev[0],
                            {
                              id: `seller-${Date.now()}-2`,
                              fullName: '',
                              nationalId: '',
                              fatherName: '',
                              lineageName: '',
                              birthDate: '1985-02-15',
                              permanentResidence: '',
                              currentResidence: '',
                              photoUrl: PRESET_PHOTOS[1],
                            },
                          ]);
                        }
                      }}
                      className="px-3 py-1.5 text-xs font-bold bg-emerald-50 text-emerald-900 border-2 border-emerald-500 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600 shadow-xs cursor-pointer"
                    >
                      <option value="single">
                        {(t('Seller_Single_Property_Owner'))}
                      </option>
                      <option value="multiple">
                        {(t('Sellers_Multiple_Co_Owners'))}
                      </option>
                    </select>

                    {projectSellerMode === 'multiple' && (
                      <button
                        type="button"
                        onClick={() => {
                          setNewProjectSellers((prev) => [
                            ...prev,
                            {
                              id: `seller-${Date.now()}-${prev.length + 1}`,
                              fullName: '',
                              nationalId: '',
                              fatherName: '',
                              lineageName: '',
                              birthDate: '1986-04-10',
                              permanentResidence: '',
                              currentResidence: '',
                              photoUrl: PRESET_PHOTOS[prev.length % PRESET_PHOTOS.length],
                            },
                          ]);
                        }}
                        className="flex items-center gap-1 px-2.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-[11px] font-bold shadow-xs transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{(t('Add_Seller'))}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Seller Mode Guidance Banner */}
                <div className={`p-2.5 rounded-xl border text-xs flex items-center justify-between ${
                  projectSellerMode === 'single'
                    ? 'bg-blue-50 border-blue-200 text-blue-900'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                }`}>
                  <span className="font-semibold">
                    {projectSellerMode === 'single'
                      ? ((t('Seller_mode_1_Property_Owner_a')))
                      : ((isDari ? `حالت «چندین فروشنده»: ${newProjectSellers.length} فروشنده و ۱ مسول ساخت و ساز درج می‌شود.` : `Sellers mode: ${newProjectSellers.length} Sellers and 1 Construction Supervisor registered.`))}
                  </span>
                  <span className="text-[10px] bg-white px-2 py-0.5 rounded border font-mono">
                    {(t('No_phone_No_share'))}
                  </span>
                </div>

                {/* Render Sellers Forms */}
                <div className="space-y-3">
                  {newProjectSellers.map((seller, idx) => (
                    <div key={seller.id || idx} className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-3">
                      <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-full bg-emerald-700 text-white text-xs font-bold flex items-center justify-center">
                            {idx + 1}
                          </span>
                          <span className="text-xs font-bold text-slate-800">
                            {projectSellerMode === 'single'
                              ? ((t('Property_Owner_Details')))
                              : ((isDari ? `مشخصات فروشنده / مالک جایداد شماره ${idx + 1}:` : `Seller / Owner #${idx + 1}:`))}
                          </span>
                        </div>

                        {projectSellerMode === 'multiple' && newProjectSellers.length > 2 && (
                          <button
                            type="button"
                            onClick={() => {
                              setNewProjectSellers((prev) => prev.filter((_, sIdx) => sIdx !== idx));
                            }}
                            className="text-rose-600 hover:text-rose-700 text-xs font-bold flex items-center gap-1 p-1"
                            title="حذف این فروشنده"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{(t('Remove'))}</span>
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-3">
                        {/* 3x4 cm Photo Box with Drag-and-Drop */}
                        <label
                          htmlFor={`seller-photo-input-${idx}`}
                          onDragOver={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            const file = e.dataTransfer.files?.[0];
                            if (file) {
                              process3x4Image(file, (dataUrl) => {
                                const updated = [...newProjectSellers];
                                updated[idx].photoUrl = dataUrl;
                                setNewProjectSellers(updated);
                              });
                            }
                          }}
                          className="w-14 h-18 rounded border-2 border-dashed border-slate-300 hover:border-emerald-600 bg-white overflow-hidden shrink-0 relative cursor-pointer group transition-all"
                          title="کلیک یا رها کردن عکس (Drag & Drop)"
                        >
                          {seller.photoUrl ? (
                            <img src={seller.photoUrl} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <div className="flex flex-col items-center justify-center h-full text-slate-300 group-hover:text-emerald-600">
                              <User className="w-6 h-6" />
                              <span className="text-[7px] text-slate-400 mt-1">انتخاب</span>
                            </div>
                          )}
                          <div className="absolute bottom-0 inset-x-0 bg-slate-900/60 text-[7.5px] text-white text-center py-0.5 font-mono">
                            3x4 cm
                          </div>
                        </label>

                        <div className="flex-1 text-xs">
                          <span className="font-bold text-slate-800 block">عکس رسمی ۳×۴ فروشنده</span>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            <label
                              htmlFor={`seller-photo-input-${idx}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-[10px] font-bold cursor-pointer shadow-xs transition-colors"
                            >
                              <Upload className="w-3 h-3" />
                              <span>آپلود عکس از سیستم</span>
                            </label>
                            <input
                              id={`seller-photo-input-${idx}`}
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  process3x4Image(file, (dataUrl) => {
                                    const updated = [...newProjectSellers];
                                    updated[idx].photoUrl = dataUrl;
                                    setNewProjectSellers(updated);
                                  });
                                }
                                e.target.value = '';
                              }}
                            />
                            {seller.photoUrl && (
                              <button
                                type="button"
                                onClick={() => {
                                  const updated = [...newProjectSellers];
                                  updated[idx].photoUrl = undefined;
                                  setNewProjectSellers(updated);
                                }}
                                className="text-[9px] px-1.5 py-1 rounded border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 font-medium"
                              >
                                حذف عکس
                              </button>
                            )}
                            {PRESET_PHOTOS.slice(0, 4).map((photo, pIdx) => (
                              <button
                                key={pIdx}
                                type="button"
                                onClick={() => {
                                  const updated = [...newProjectSellers];
                                  updated[idx].photoUrl = photo;
                                  setNewProjectSellers(updated);
                                }}
                                className={`text-[9px] px-1.5 py-1 rounded border transition-all ${
                                  seller.photoUrl === photo
                                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800 font-bold'
                                    : 'bg-white border-slate-300 hover:border-emerald-600'
                                }`}
                              >
                                نمونه {pIdx + 1}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="text-[11px] font-semibold text-slate-600 block mb-0.5">نام و تخلص *</label>
                          <input
                            type="text"
                            required
                            value={seller.fullName}
                            onChange={(e) => {
                              const updated = [...newProjectSellers];
                              updated[idx].fullName = e.target.value;
                              setNewProjectSellers(updated);
                            }}
                            placeholder="مثال: حاجی عبدالمجید صفا"
                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-semibold text-slate-600 block mb-0.5">نمبر تذکره *</label>
                          <input
                            type="text"
                            required
                            value={seller.nationalId}
                            onChange={(e) => {
                              const updated = [...newProjectSellers];
                              updated[idx].nationalId = e.target.value;
                              setNewProjectSellers(updated);
                            }}
                            placeholder="1400-0101-123"
                            className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-semibold text-slate-600 block mb-0.5">نام پدر</label>
                          <input
                            type="text"
                            value={seller.fatherName}
                            onChange={(e) => {
                              const updated = [...newProjectSellers];
                              updated[idx].fatherName = e.target.value;
                              setNewProjectSellers(updated);
                            }}
                            placeholder="نام پدر"
                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-semibold text-slate-600 block mb-0.5">تخلص / جد</label>
                          <input
                            type="text"
                            value={seller.lineageName}
                            onChange={(e) => {
                              const updated = [...newProjectSellers];
                              updated[idx].lineageName = e.target.value;
                              setNewProjectSellers(updated);
                            }}
                            placeholder="تخلص یا نام جد"
                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-semibold text-slate-600 block mb-0.5">سکونت اصلی</label>
                          <input
                            type="text"
                            value={seller.permanentResidence}
                            onChange={(e) => {
                              const updated = [...newProjectSellers];
                              updated[idx].permanentResidence = e.target.value;
                              setNewProjectSellers(updated);
                            }}
                            placeholder="کابل"
                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-semibold text-slate-600 block mb-0.5">سکونت فعلی</label>
                          <input
                            type="text"
                            value={seller.currentResidence}
                            onChange={(e) => {
                              const updated = [...newProjectSellers];
                              updated[idx].currentResidence = e.target.value;
                              setNewProjectSellers(updated);
                            }}
                            placeholder="کابل، تایمنی"
                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Construction Responsible Section (مسول ساخت و ساز) - Mandatory 1 person */}
              <div className="border-t border-slate-200 pt-3 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="p-1 rounded bg-amber-100 text-amber-800">
                      <HardHat className="w-4 h-4" />
                    </span>
                    <span className="text-xs font-bold text-slate-800">
                      {(t('Construction_Supervisor_Mandat'))}
                    </span>
                  </div>
                  <span className="text-[10px] bg-amber-50 text-amber-900 border border-amber-200 px-2 py-0.5 rounded font-bold">
                    {(t('Required_1_Person'))}
                  </span>
                </div>

                <div className="bg-amber-50/40 p-3.5 rounded-xl border border-amber-200 space-y-3">
                  <div className="flex items-center gap-3">
                    {/* 3x4 cm Photo Box with Drag-and-Drop */}
                    <label
                      htmlFor="cr-photo-input"
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        const file = e.dataTransfer.files?.[0];
                        if (file) {
                          process3x4Image(file, (dataUrl) => {
                            setNewProjectCR({ ...newProjectCR, photoUrl: dataUrl });
                          });
                        }
                      }}
                      className="w-14 h-18 rounded border-2 border-dashed border-amber-300 hover:border-amber-600 bg-white overflow-hidden shrink-0 relative cursor-pointer group transition-all"
                      title="کلیک یا رها کردن عکس (Drag & Drop)"
                    >
                      {newProjectCR.photoUrl ? (
                        <img src={newProjectCR.photoUrl} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="flex flex-col items-center justify-center h-full text-amber-400 group-hover:text-amber-600">
                          <User className="w-6 h-6" />
                          <span className="text-[7px] text-slate-400 mt-1">انتخاب</span>
                        </div>
                      )}
                      <div className="absolute bottom-0 inset-x-0 bg-slate-900/60 text-[7.5px] text-white text-center py-0.5 font-mono">
                        3x4 cm
                      </div>
                    </label>

                    <div className="flex-1 text-xs">
                      <span className="font-bold text-slate-800 block">عکس رسمی ۳×۴ مسول ساخت و ساز</span>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        <label
                          htmlFor="cr-photo-input"
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-700 hover:bg-amber-800 text-white rounded-lg text-[10px] font-bold cursor-pointer shadow-xs transition-colors"
                        >
                          <Upload className="w-3 h-3" />
                          <span>آپلود عکس از سیستم</span>
                        </label>
                        <input
                          id="cr-photo-input"
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              process3x4Image(file, (dataUrl) => {
                                setNewProjectCR({ ...newProjectCR, photoUrl: dataUrl });
                              });
                            }
                            e.target.value = '';
                          }}
                        />
                        {newProjectCR.photoUrl && (
                          <button
                            type="button"
                            onClick={() => setNewProjectCR({ ...newProjectCR, photoUrl: undefined })}
                            className="text-[9px] px-1.5 py-1 rounded border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 font-medium"
                          >
                            حذف عکس
                          </button>
                        )}
                        {PRESET_PHOTOS.slice(2, 6).map((photo, pIdx) => (
                          <button
                            key={pIdx}
                            type="button"
                            onClick={() => setNewProjectCR({ ...newProjectCR, photoUrl: photo })}
                            className={`text-[9px] px-1.5 py-1 rounded border transition-all ${
                              newProjectCR.photoUrl === photo
                                ? 'border-amber-600 bg-amber-100 text-amber-900 font-bold'
                                : 'bg-white border-slate-300 hover:border-amber-600'
                            }`}
                          >
                            نمونه {pIdx + 1}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-semibold text-slate-700 block mb-0.5">
                        نام و تخلص مسول ساخت و ساز *
                      </label>
                      <input
                        type="text"
                        required
                        value={newProjectCR.fullName}
                        onChange={(e) => setNewProjectCR({ ...newProjectCR, fullName: e.target.value })}
                        placeholder="مثال: انجنیر فرهاد امینی"
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:ring-1 focus:ring-amber-500"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-700 block mb-0.5">
                        نمبر تذکره مسول ساخت *
                      </label>
                      <input
                        type="text"
                        required
                        value={newProjectCR.nationalId}
                        onChange={(e) => setNewProjectCR({ ...newProjectCR, nationalId: e.target.value })}
                        placeholder="مثال: 1395-0101-987"
                        className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg focus:ring-1 focus:ring-amber-500"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-700 block mb-0.5">نام پدر</label>
                      <input
                        type="text"
                        value={newProjectCR.fatherName}
                        onChange={(e) => setNewProjectCR({ ...newProjectCR, fatherName: e.target.value })}
                        placeholder="نام پدر"
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-700 block mb-0.5">تخلص / جد</label>
                      <input
                        type="text"
                        value={newProjectCR.lineageName}
                        onChange={(e) => setNewProjectCR({ ...newProjectCR, lineageName: e.target.value })}
                        placeholder="تخلص یا نام جد"
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-700 block mb-0.5">شماره تماس مسول ساخت</label>
                      <input
                        type="text"
                        value={newProjectCR.phone || ''}
                        onChange={(e) => setNewProjectCR({ ...newProjectCR, phone: e.target.value })}
                        placeholder="0700123456"
                        className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-700 block mb-0.5">سکونت فعلی</label>
                      <input
                        type="text"
                        value={newProjectCR.currentResidence}
                        onChange={(e) => setNewProjectCR({ ...newProjectCR, currentResidence: e.target.value })}
                        placeholder="کابل، کلوله پشته"
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>
                </div>
              </div>

                </div>

              {projectSaveError && (
                <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
                  {projectSaveError}
                </p>
              )}

              <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddProjectModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  {isDari ? 'انصراف' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={isSavingProject}
                  className="px-5 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-black disabled:opacity-50 rounded-xl shadow-xs"
                >
                  {isSavingProject
                    ? (isDari ? '?? ??? ?????...' : 'Saving...')
                    : (isDari ? '????? ?????' : 'Create project')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
