import React, { useState, useRef, useEffect } from 'react';
import { AuthUser } from '../types';
import {
  FileText,
  PlusCircle,
  ShieldCheck,
  User,
  Printer,
  CreditCard,
  History,
  Code2,
  Building2,
  Globe2,
  QrCode,
  MoreHorizontal,
  ChevronDown,
  Lock,
  ArrowRight,
  Database,
} from 'lucide-react';
import { useTranslation } from "../i18n";
import { AttaieLogo } from './AttaieLogo';

interface HeaderProps {
  currentTab: 'list' | 'inventory' | 'wizard' | 'preview' | 'payments' | 'audit' | 'dev';
  setCurrentTab: (tab: 'list' | 'inventory' | 'wizard' | 'preview' | 'payments' | 'audit' | 'dev') => void;
  currentUser?: AuthUser | null;
  onOpenLoginModal?: () => void;
  onOpenAddUserModal?: () => void;
  onLogout?: () => void;
  onEditProfile?: () => void;
  onRestrictedTabClick?: (tabName: string) => void;
  lang: 'dari' | 'en';
  setLang: (lang: 'dari' | 'en') => void;
  onNewContract: () => void;
  onVerifyClick?: () => void;
  activeContractNumber?: string;
  totalContractsCount?: number;
  isDbConnected?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  setCurrentTab,
  currentUser = null,
  onOpenLoginModal = () => {},
  onOpenAddUserModal = () => {},
  onLogout = () => {},
  onEditProfile = () => {},
  onRestrictedTabClick,
  lang,
  setLang,
  onNewContract,
  onVerifyClick,
  activeContractNumber,
  totalContractsCount,
  isDbConnected = true,
}) => {
  const isDari = lang === 'dari';
  const { t } = useTranslation(lang);
  const effectiveUser = currentUser;
  const isAdmin = effectiveUser?.role === 'admin';
  const isFinance = effectiveUser?.role === 'finance';
  const canViewPayments = isAdmin || isFinance;
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const moreMenuRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // Close dropdowns when clicked outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setShowMoreMenu(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="bg-white/90 border-b border-slate-200 sticky top-0 z-30 shadow-xs no-print backdrop-blur-xl">
      {/* Top Brand and Primary Actions */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5">
        <div className="flex items-center justify-between gap-3">
          {/* Logo and System Title */}
          <div
            onClick={() => setCurrentTab('list')}
            className="flex items-center gap-3 cursor-pointer select-none group"
            title={(t('Go_to_Contracts_List'))}
          >
            <AttaieLogo size="md" />
            <span className="bg-emerald-100 text-emerald-800 text-[11px] px-2.5 py-1 rounded-full font-bold ml-2 tracking-wide">
              {(t('Contract_Suite'))}
            </span>
          </div>

          {/* Right Header Controls: Authenticated Profile, Language, Primary Actions */}
          <div className="flex items-center gap-2">
            {/* Quick QR Authenticity Verification */}
            {onVerifyClick && (
              <button
                type="button"
                onClick={onVerifyClick}
                className="hidden md:flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold rounded-xl border border-emerald-300 transition-colors shadow-2xs cursor-pointer"
                title={(t('Verify_Authenticity_QR_1'))}
              >
                <QrCode className="w-3.5 h-3.5 text-emerald-700" />
                <span>{(t('Verify_QR'))}</span>
              </button>
            )}

            {/* Live Database Indicator Badge */}
            <div className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-bold border ${
              isDbConnected
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-amber-50 text-amber-800 border-amber-200'
            }`}>
              <Database className={`w-3.5 h-3.5 ${isDbConnected ? 'text-emerald-600 animate-pulse' : 'text-amber-600'}`} />
              <span>{isDbConnected ? (isDari ? 'پایگاه داده MySQL' : 'MySQL Database') : (isDari ? 'عدم اتصال دیتابیس' : 'DB Offline')}</span>
            </div>

            {/* Authenticated User Profile Pill (Role-Based Access) */}
            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => (effectiveUser ? setShowUserMenu(!showUserMenu) : onOpenLoginModal())}
                className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border transition-all cursor-pointer select-none ${
                  isAdmin
                    ? 'bg-emerald-50/90 hover:bg-emerald-100 border-emerald-300 text-emerald-950'
                    : effectiveUser
                    ? 'bg-blue-50/90 hover:bg-blue-100 border-blue-300 text-blue-950'
                    : 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700'
                }`}
                title={effectiveUser ? (t('User_Profile_System_Role')) : 'ورود به حساب کاربری'}
              >
                <div className="relative shrink-0">
                  {effectiveUser?.avatarUrl ? (
                    <img
                      src={effectiveUser.avatarUrl}
                      alt={effectiveUser.name}
                      className="w-7 h-7 rounded-full object-cover border border-white shadow-2xs"
                    />
                  ) : (
                    <div className="w-7 h-7 rounded-full bg-slate-700 text-white flex items-center justify-center text-xs font-bold">
                      {effectiveUser ? effectiveUser.name.charAt(0) : <User className="w-3.5 h-3.5" />}
                    </div>
                  )}
                  <span
                    className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-white ${
                      isAdmin ? 'bg-emerald-500' : effectiveUser ? 'bg-blue-500' : 'bg-slate-400'
                    }`}
                  />
                </div>

                <div className="text-right hidden sm:block">
                  <div className="text-xs font-black text-slate-900 leading-tight">
                    {effectiveUser ? effectiveUser.name : (isDari ? 'ورود کاربر' : 'Sign In')}
                  </div>
                  <div className="flex items-center gap-1 text-[10px] mt-0.5">
                    {isAdmin ? (
                      <span className="font-extrabold text-emerald-800 flex items-center gap-0.5">
                        <ShieldCheck className="w-3 h-3 text-emerald-700" />
                        {(t('Admin'))}
                      </span>
                    ) : isFinance ? (
                      <span className="font-extrabold text-amber-800 flex items-center gap-0.5">
                        <CreditCard className="w-3 h-3 text-amber-700" />
                        {(t('Finance_User'))}
                      </span>
                    ) : effectiveUser ? (
                      <span className="font-extrabold text-blue-800 flex items-center gap-0.5">
                        <User className="w-3 h-3 text-blue-700" />
                        {(t('Sales_Agent'))}
                      </span>
                    ) : (
                      <span className="text-slate-500 font-medium">
                        {isDari ? 'کاربر احراز هویت نشده' : 'Not Authenticated'}
                      </span>
                    )}
                  </div>
                </div>

                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {/* User Dropdown Menu */}
              {showUserMenu && effectiveUser && (
                <div
                  className={`absolute ${
                    (t('right_0'))
                  } mt-1.5 w-72 bg-white rounded-2xl shadow-xl border border-slate-200 p-3.5 z-50 text-xs animate-fadeIn`}
                >
                  <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
                    <img
                      src={effectiveUser.avatarUrl}
                      alt={effectiveUser.name}
                      className="w-11 h-11 rounded-xl object-cover border border-slate-200 shadow-2xs shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="font-black text-slate-900 text-sm truncate">{effectiveUser.name}</p>
                      <p className="text-[11px] text-slate-500 font-medium truncate">{effectiveUser.titleFa}</p>
                      <p className="text-[10px] font-mono text-slate-400 truncate">{effectiveUser.email}</p>
                    </div>
                  </div>

                  <div className="py-2.5 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-slate-600 px-1">
                      <span>{(t('Permission_Role'))}</span>
                      <span
                        className={`font-bold px-2 py-0.5 rounded-full text-[10px] flex items-center gap-1 ${
                          isAdmin
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : isFinance
                            ? 'bg-amber-100 text-amber-900 border border-amber-300'
                            : 'bg-blue-100 text-blue-800 border border-blue-200'
                        }`}
                      >
                        {isAdmin ? (
                          <ShieldCheck className="w-3 h-3" />
                        ) : isFinance ? (
                          <CreditCard className="w-3 h-3" />
                        ) : (
                          <User className="w-3 h-3" />
                        )}
                        {isAdmin
                          ? (t('Administrator'))
                          : isFinance
                          ? (t('Finance_Officer'))
                          : (t('Sales_Agent'))}
                      </span>
                    </div>

                    <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200/80 text-[11px] text-slate-600 space-y-1">
                      <p className="font-bold text-slate-800 text-[11px]">
                        {(t('Role_Privileges'))}
                      </p>
                      {isAdmin ? (
                        <p className="text-[10.5px] leading-relaxed text-slate-600">
                          {(t('Full_administrative_rights_acr'))}
                        </p>
                      ) : isFinance ? (
                        <p className="text-[10.5px] leading-relaxed text-slate-600">
                          {(t('Exclusive_payment_recording_an'))}
                        </p>
                      ) : (
                        <p className="text-[10.5px] leading-relaxed text-slate-600">
                          {(t('Contract_drafting_viewing_own_'))}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 space-y-1.5">
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowUserMenu(false);
                          onOpenAddUserModal();
                        }}
                        className="w-full flex items-center justify-between px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-xl text-xs font-bold transition-colors cursor-pointer border border-emerald-200"
                      >
                        <span className="flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-emerald-700" />
                          <span>افزودن کارمند / ایجنت جدید</span>
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 text-emerald-600" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setShowUserMenu(false);
                        onEditProfile();
                      }}
                      className="w-full flex items-center justify-between px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-slate-600" />
                        <span>ویرایش پروفایل</span>
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setShowUserMenu(false);
                        onLogout();
                      }}
                      className="w-full flex items-center justify-between px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-800 rounded-xl text-xs font-bold transition-colors cursor-pointer border border-rose-200"
                    >
                      <span className="flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-rose-700" />
                        <span>خروج از سیستم</span>
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-rose-600" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Language Switch */}
            <button
              type="button"
              onClick={() => setLang((t('dari')))}
              className="flex items-center gap-1 px-2 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold rounded-xl border border-slate-200 transition-colors cursor-pointer"
              title="تغییر زبان / Switch Language"
            >
              <Globe2 className="w-3 h-3 text-slate-500" />
              <span>{(t('str_216'))}</span>
            </button>

            {/* Primary Action: + New Contract */}
            {!isFinance && <button
              type="button"
              onClick={onNewContract}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 active:scale-98 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span className="hidden sm:inline">{(t('New_Contract'))}</span>
              <span className="sm:hidden">{(t('New'))}</span>
            </button>}
          </div>
        </div>

        {/* Clean, Focused Workflow Tabs */}
        <div className="flex items-center justify-between overflow-x-auto no-scrollbar gap-1.5 mt-2.5 pt-2 border-t border-slate-100 text-xs">
          <div className="flex items-center gap-1">
            {/* 1. All Contracts List (Primary Hub) */}
            <button
              type="button"
              onClick={() => setCurrentTab('list')}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                currentTab === 'list'
                  ? 'bg-emerald-700 text-white font-bold shadow-2xs'
                  : 'text-slate-700 hover:bg-slate-100 font-medium'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>{(t('Contracts'))}</span>
              {typeof totalContractsCount === 'number' && (
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                    currentTab === 'list' ? 'bg-emerald-900 text-white' : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {totalContractsCount}
                </span>
              )}
            </button>

            {/* 2. New Contract Creation */}
            {!isFinance && <button
              type="button"
              onClick={() => setCurrentTab('wizard')}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                currentTab === 'wizard'
                  ? 'bg-emerald-700 text-white font-bold shadow-2xs'
                  : 'text-slate-700 hover:bg-slate-100 font-medium'
              }`}
            >
              <PlusCircle className="w-4 h-4 text-emerald-600" />
              <span>{(t('New_Contract_1'))}</span>
            </button>}

            {/* 3. Official Deed Printout */}
            <button
              type="button"
              onClick={() => setCurrentTab('preview')}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                currentTab === 'preview'
                  ? 'bg-emerald-700 text-white font-bold shadow-2xs'
                  : 'text-slate-700 hover:bg-slate-100 font-medium'
              }`}
            >
              <Printer className="w-4 h-4" />
              <span>{(t('Official_Deed'))}</span>
              {activeContractNumber && (
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.2 rounded-md ${
                    currentTab === 'preview' ? 'bg-emerald-900 text-emerald-100' : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {activeContractNumber}
                </span>
              )}
            </button>

            {/* 4. Payments & Installments - ONLY Finance user and Admin */}
            {canViewPayments && (
              <button
                type="button"
                onClick={() => setCurrentTab('payments')}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                  currentTab === 'payments'
                    ? 'bg-emerald-700 text-white font-bold shadow-2xs'
                    : 'text-slate-700 hover:bg-slate-100 font-medium'
                }`}
              >
                <CreditCard className="w-4 h-4" />
                <span>{(t('Payments'))}</span>
                {isFinance && (
                  <span className="text-[10px] bg-amber-100 text-amber-900 border border-amber-300 font-bold px-1.5 py-0.2 rounded-md">
                    {(t('Finance'))}
                  </span>
                )}
              </button>
            )}

            {/* 5. Projects & Inventory Units */}
            <button
              type="button"
              onClick={() => setCurrentTab('inventory')}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                currentTab === 'inventory'
                  ? 'bg-emerald-700 text-white font-bold shadow-2xs'
                  : 'text-slate-700 hover:bg-slate-100 font-medium'
              }`}
            >
              <Building2 className="w-4 h-4" />
              <span>{(t('Projects_Units'))}</span>
            </button>

          </div>

          {/* Secondary Tools Dropdown (Audit & Dev Guide) */}
          <div className="relative" ref={moreMenuRef}>
            <button
              type="button"
              onClick={() => setShowMoreMenu(!showMoreMenu)}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                currentTab === 'audit' || currentTab === 'dev'
                  ? 'bg-slate-800 text-white border-slate-800 font-bold'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200'
              }`}
              title={(t('More_Tools'))}
            >
              <MoreHorizontal className="w-3.5 h-3.5" />
              <span>{(t('More'))}</span>
              <ChevronDown className="w-3 h-3 opacity-60" />
            </button>

            {showMoreMenu && (
              <div
                className={`absolute ${
                  (t('right_0'))
                } mt-1 w-60 bg-white rounded-xl shadow-lg border border-slate-200 py-1.5 z-40 text-xs`}
              >
                <button
                  type="button"
                  onClick={() => {
                    if (!isAdmin) {
                      if (onRestrictedTabClick) onRestrictedTabClick('audit');
                      setShowMoreMenu(false);
                      return;
                    }
                    setCurrentTab('audit');
                    setShowMoreMenu(false);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2 text-right hover:bg-slate-50 transition-colors cursor-pointer ${
                    currentTab === 'audit' ? 'text-emerald-700 font-bold bg-emerald-50/50' : 'text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <History className="w-3.5 h-3.5 text-slate-500" />
                    <span>{(t('Audit_Logs'))}</span>
                  </div>
                  {!isAdmin && (
                    <span className="flex items-center gap-1 text-[10px] text-amber-800 bg-amber-50 border border-amber-200 px-1.5 py-0.2 rounded font-medium">
                      <Lock className="w-2.5 h-2.5" />
                      <span>{(t('Admin'))}</span>
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (!isAdmin) {
                      if (onRestrictedTabClick) onRestrictedTabClick('dev');
                      setShowMoreMenu(false);
                      return;
                    }
                    setCurrentTab('dev');
                    setShowMoreMenu(false);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2 text-right hover:bg-slate-50 transition-colors cursor-pointer ${
                    currentTab === 'dev' ? 'text-purple-700 font-bold bg-purple-50/50' : 'text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Code2 className="w-3.5 h-3.5 text-purple-600" />
                    <span>{(t('Developer_API'))}</span>
                  </div>
                  {!isAdmin && (
                    <span className="flex items-center gap-1 text-[10px] text-amber-800 bg-amber-50 border border-amber-200 px-1.5 py-0.2 rounded font-medium">
                      <Lock className="w-2.5 h-2.5" />
                      <span>{(t('Admin'))}</span>
                    </span>
                  )}
                </button>

                {onVerifyClick && (
                  <button
                    type="button"
                    onClick={() => {
                      if (onVerifyClick) onVerifyClick();
                      setShowMoreMenu(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2 text-right hover:bg-slate-50 transition-colors border-t border-slate-100 text-emerald-800 font-medium cursor-pointer"
                  >
                    <QrCode className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{(t('Verify_Authenticity'))}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
