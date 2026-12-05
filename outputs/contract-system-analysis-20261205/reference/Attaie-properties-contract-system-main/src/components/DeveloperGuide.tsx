import React, { useState, useEffect } from 'react';
import {
  Code2,
  Database,
  Server,
  FileCheck,
  CheckCircle,
  HelpCircle,
  ExternalLink,
  Layers,
  Terminal,
  Search,
  Activity,
  AlertTriangle,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Globe,
  Save,
  Copy,
  Sparkles,
} from 'lucide-react';
import { useTranslation } from "../i18n";
import { apiService, getApiBaseUrl, setCustomApiBaseUrl, SetupDatabaseResult } from '../services/api';

interface DeveloperGuideProps {
  lang: 'dari' | 'en';
}

export const DeveloperGuide: React.FC<DeveloperGuideProps> = ({ lang }) => {
  const isDari = lang === 'dari';
  const { t } = useTranslation(lang);
  const [activeSection, setActiveSection] = useState<
    'clarifications' | 'api' | 'schema' | 'cpanel' | 'diagnostics'
  >('clarifications');
  const [apiSearch, setApiSearch] = useState('');
  const [copiedSql, setCopiedSql] = useState(false);

  // Diagnostic state
  const [currentApiUrl, setCurrentApiUrl] = useState(getApiBaseUrl());
  const [inputApiUrl, setInputApiUrl] = useState(getApiBaseUrl());
  const [testLoading, setTestLoading] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string; data?: any } | null>(null);

  // Automated Database Table & Column Creation state
  const [autoSetupLoading, setAutoSetupLoading] = useState(false);
  const [autoSetupResult, setAutoSetupResult] = useState<SetupDatabaseResult | null>(null);

  const handleExecuteAutoSetup = async () => {
    setAutoSetupLoading(true);
    setAutoSetupResult(null);
    try {
      const res = await apiService.autoSetupDatabase();
      setAutoSetupResult(res);
    } catch (e: any) {
      setAutoSetupResult({
        success: false,
        message: e?.message || 'خطا در ارتباط با سرور جهت ایجاد جداول',
      });
    } finally {
      setAutoSetupLoading(false);
    }
  };

  const handleTestConnection = async () => {
    setTestLoading(true);
    setTestResult(null);
    try {
      const res = await apiService.checkBackendConnection();
      setTestResult(res);
    } catch (e: any) {
      setTestResult({
        success: false,
        message: e.message || 'خطای ناشناخته در ارسال درخواست',
      });
    } finally {
      setTestLoading(false);
    }
  };

  const handleSaveApiUrl = () => {
    setCustomApiBaseUrl(inputApiUrl.trim());
    setCurrentApiUrl(getApiBaseUrl());
    handleTestConnection();
  };

  const handleResetApiUrl = () => {
    setCustomApiBaseUrl('');
    const def = getApiBaseUrl();
    setInputApiUrl(def);
    setCurrentApiUrl(def);
    handleTestConnection();
  };

  const API_ROUTES = [
    { method: 'POST', path: '/api/auth/login', role: 'Public', desc: 'کاربر لاگین و شروع سشن ایمن' },
    { method: 'POST', path: '/api/auth/logout', role: 'Auth', desc: 'خروج و ابطال سشن' },
    { method: 'GET', path: '/api/auth/me', role: 'Auth', desc: 'مشخصات کاربر احراز هویت شده جاری' },
    { method: 'GET', path: '/api/dashboard/summary', role: 'Auth', desc: 'آمار تجمیعی کاردها و مبالغ' },
    { method: 'GET', path: '/api/contracts', role: 'Auth', desc: 'لیست بیانه خطها با فیلتر و صفحه‌بندی' },
    { method: 'POST', path: '/api/contracts', role: 'Auth', desc: 'ایجاد پیش‌نویس جدید بیانه خط' },
    { method: 'GET', path: '/api/contracts/{id}', role: 'Auth', desc: 'دریافت کامل آبجکت بیانه خط و طرفین' },
    { method: 'PUT', path: '/api/contracts/{id}', role: 'Owner/Admin', desc: 'ویرایش پیش‌نویس بیانه خط' },
    { method: 'POST', path: '/api/contracts/{id}/submit', role: 'Owner', desc: 'ارسال جهت تایید مسولیت' },
    { method: 'POST', path: '/api/contracts/{id}/approve', role: 'Admin', desc: 'تایید نهایی، قفل مالی و صدور شماره' },
    { method: 'POST', path: '/api/contracts/{id}/reject', role: 'Admin', desc: 'رد بیانه خط همراه با ذکر دلیل' },
    { method: 'POST', path: '/api/contracts/{id}/lock', role: 'Admin', desc: 'قفل ویرایش بیانه خط' },
    { method: 'POST', path: '/api/contracts/{id}/unlock', role: 'Admin', desc: 'باز کردن قفل با ثبت دلیل در لاگ' },
    { method: 'GET', path: '/api/contracts/{id}/preview', role: 'Auth', desc: 'رندر پیش‌نمایش HTML بیانه خط' },
    { method: 'GET', path: '/api/contracts/{id}/pdf', role: 'Auth', desc: 'تولید فایل PDF رسمی توسط mPDF' },
    { method: 'GET', path: '/api/contracts/{id}/payments', role: 'Auth', desc: 'لیست تادیهی‌ها و رسیدها' },
    { method: 'POST', path: '/api/contracts/{id}/payments', role: 'Auth', desc: 'ثبت رسید تادیه جدید' },
    { method: 'POST', path: '/api/files/upload', role: 'Auth', desc: 'آپلود امن فایل (تذکره، عکس، سند)' },
    { method: 'GET', path: '/api/files/{id}', role: 'Auth', desc: 'دانلود امن فایل خارج از وب روت' },
    { method: 'GET', path: '/api/contracts/{id}/history', role: 'Admin', desc: 'تاریخچه تغییرات و ممیزی' },
  ];

  const filteredRoutes = API_ROUTES.filter(
    (r) =>
      r.path.toLowerCase().includes(apiSearch.toLowerCase()) ||
      r.method.toLowerCase().includes(apiSearch.toLowerCase()) ||
      r.desc.toLowerCase().includes(apiSearch.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
            <Code2 className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-900">
                {(t('Developer_Onboarding_Architect'))}
              </h2>
              <span className="bg-purple-100 text-purple-800 text-[11px] font-bold px-2 py-0.5 rounded-full">
                cPanel + PHP 8.2 + MySQL
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {(t('Resolving_specification_ambigu'))}
            </p>
          </div>
        </div>

        {/* Section Navigation Tabs */}
        <div className="flex items-center flex-wrap gap-1.5 bg-slate-100 p-1.5 rounded-xl text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveSection('clarifications')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              activeSection === 'clarifications'
                ? 'bg-white text-purple-800 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {(t('Key_Questions'))}
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('api')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              activeSection === 'api'
                ? 'bg-white text-purple-800 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {(t('REST_API_20'))}
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('schema')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              activeSection === 'schema'
                ? 'bg-white text-purple-800 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {(t('MySQL_Schema'))}
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('cpanel')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              activeSection === 'cpanel'
                ? 'bg-white text-purple-800 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {(t('cPanel_Setup'))}
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveSection('diagnostics');
              if (!testResult && !testLoading) {
                handleTestConnection();
              }
            }}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
              activeSection === 'diagnostics'
                ? 'bg-emerald-600 text-white shadow-xs font-bold'
                : 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100 font-bold'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>{isDari ? 'تست و عیب‌یابی اتصال سرور' : 'API Connection & Diagnostics'}</span>
          </button>
        </div>
      </div>

      {/* SECTION 1: Clarifications and Architectural Decisions */}
      {activeSection === 'clarifications' && (
        <div className="space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-purple-600" />
              <span>
                {(t('Critical_Technical_Clarificati'))}
              </span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {/* Card 1: Multi-seller architecture */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="font-bold text-slate-900 text-sm mb-1 flex items-center gap-1.5">
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                  <span>پشتیبانی قطعی از چند فروشنده (Multi-Seller)</span>
                </div>
                <p className="text-slate-600 leading-relaxed">
                  در اکسل قدیمی فقط یک فروشنده وجود داشت، اما در مشخصات فنی (بخش ۱۲ و ۳۲) جدول رابطه‌ای{' '}
                  <code className="text-purple-700 font-mono">contract_sellers</code> تعبیه شده است. فیلدهای سهم مالکیت (
                  <code className="font-mono">share_percentage</code>) و وکالت خط برای هر فروشنده اضافه شده‌اند تا در سند نهایی تمام امضاءها چاپ شوند.
                </p>
              </div>

              {/* Card 2: Financial calculation & number to words */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="font-bold text-slate-900 text-sm mb-1 flex items-center gap-1.5">
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                  <span>محاسبات مالی سمت سرور و تبدیل به حروف</span>
                </div>
                <p className="text-slate-600 leading-relaxed">
                  هرگز به ارقام ارسالی از کلاینت اعتماد نمی‌شود. سرور با استفاده از فرمول{' '}
                  <code className="text-purple-700 font-mono">total_price = area_sqm × price_per_sqm</code> قیمت کل را محاسبه و سپس با سرویس{' '}
                  <code className="text-purple-700 font-mono">NumberToWordsService</code> به حروف رسمی دری تبدیل می‌کند.
                </p>
              </div>

              {/* Card 3: Concurrency protection */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="font-bold text-slate-900 text-sm mb-1 flex items-center gap-1.5">
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                  <span>جلوگیری از فروش همزمان یک آپارتمان (Concurrency)</span>
                </div>
                <p className="text-slate-600 leading-relaxed">
                  در هنگام تایید، ترنزکشن دیتابیس با دستور{' '}
                  <code className="text-purple-700 font-mono">SELECT ... FOR UPDATE</code> قفل ردیف آپارتمان را فعال می‌کند تا هیچ دو کاربری نتوانند یک واحد را همزمان ثبت نهایی کنند.
                </p>
              </div>

              {/* Card 4: mPDF Arabic font & cPanel memory limits */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="font-bold text-slate-900 text-sm mb-1 flex items-center gap-1.5">
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                  <span>مسولیت رم و فونت‌های mPDF روی سرور اشتراکی</span>
                </div>
                <p className="text-slate-600 leading-relaxed">
                  برای تولید PDF با خط فارسی، استفاده از فونت استاندارد{' '}
                  <code className="font-mono">Noto Naskh Arabic</code> الزامی است. جهت جلوگیری از خطای Memory Exhausted در هاست اشتراکی، سایز تصاویر تذکره قبل از ذخیره‌سازی ریسایز و فشرده می‌گردد.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: REST API Endpoints Table */}
      {activeSection === 'api' && (
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {(t('REST_API_Route_Table'))}
              </h3>
              <span className="text-xs text-slate-500 font-mono">
                Base URL: https://crm.attaieproperties.com/api
              </span>
            </div>

            <div className="relative max-w-xs w-full">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
              <input
                type="text"
                value={apiSearch}
                onChange={(e) => setApiSearch(e.target.value)}
                placeholder="فیلتر اندپوینت..."
                className="w-full pr-9 pl-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-hidden"
              />
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 w-20">Method</th>
                  <th className="py-2.5 px-3">Endpoint Path</th>
                  <th className="py-2.5 px-3 w-24">Role</th>
                  <th className="py-2.5 px-3">Purpose & Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {filteredRoutes.map((route, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="py-2 px-3 font-bold">
                      <span
                        className={`px-2 py-0.5 rounded-sm text-[10px] ${
                          route.method === 'GET'
                            ? 'bg-blue-100 text-blue-800'
                            : route.method === 'POST'
                            ? 'bg-emerald-100 text-emerald-800'
                            : route.method === 'PUT'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-purple-100 text-purple-800'
                        }`}
                      >
                        {route.method}
                      </span>
                    </td>
                    <td className="py-2 px-3 font-bold text-slate-900 font-mono" dir="ltr">
                      {route.path}
                    </td>
                    <td className="py-2 px-3">
                      <span className="bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded-sm text-[10px]">
                        {route.role}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-slate-700 font-sans font-medium text-xs">
                      {route.desc}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SECTION 3: MySQL Schema */}
      {activeSection === 'schema' && (
        <div className="space-y-4">
          {/* Automated Setup Feature Card */}
          <div className="bg-gradient-to-br from-purple-900 via-indigo-950 to-slate-900 rounded-2xl p-5 text-white border border-purple-500/30 shadow-lg space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-purple-500/20 border border-purple-400/30 text-purple-200 text-[11px] font-semibold">
                  <Sparkles className="w-3.5 h-3.5 text-purple-300" />
                  <span>{isDari ? 'قابلیت هوشمند و خودکار' : 'Automated Migration Feature'}</span>
                </div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Database className="w-5 h-5 text-purple-400" />
                  <span>{isDari ? 'ساخت و راه‌اندازی خودکار تمامی جداول، ستون‌ها و ردیف‌ها' : 'Automatic Database Tables, Columns & Rows Generator'}</span>
                </h3>
                <p className="text-xs text-purple-200/80 max-w-2xl leading-relaxed">
                  {isDari
                    ? 'برای امنیت تولید، اندپوینت عمومی setup_database.php غیرفعال است. جداول را از طریق phpMyAdmin و فایل database_schema.sql ایجاد کنید و کاربران را با رمز عبور هش‌شده بسازید.'
                    : 'Automatically generates all 7 MySQL tables, columns, indexes, safe foreign keys, and seeds initial system users and projects without manual phpMyAdmin queries.'}
                </p>
              </div>

              <button
                type="button"
                onClick={handleExecuteAutoSetup}
                disabled={autoSetupLoading}
                className="shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-purple-500 hover:bg-purple-600 active:bg-purple-700 text-white rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer disabled:opacity-50"
              >
                <Sparkles className={`w-4 h-4 ${autoSetupLoading ? 'animate-spin' : ''}`} />
                <span>{autoSetupLoading ? (isDari ? 'در حال ایجاد خودکار جداول...' : 'Building Tables & Rows...') : (isDari ? 'ساخت خودکار جداول و ردیف‌ها' : 'Auto-Build Tables & Rows')}</span>
              </button>
            </div>

            {/* Auto-setup Execution Result */}
            {autoSetupResult && (
              <div className={`p-4 rounded-xl text-xs border ${autoSetupResult.success ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-100' : 'bg-rose-950/60 border-rose-500/40 text-rose-100'} space-y-3`}>
                <div className="flex items-center gap-2 font-bold">
                  {autoSetupResult.success ? <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" /> : <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />}
                  <span>{autoSetupResult.message}</span>
                </div>

                {autoSetupResult.tables && autoSetupResult.tables.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                    {autoSetupResult.tables.map((t) => (
                      <div key={t.table} className="bg-black/30 border border-white/10 rounded-lg p-2.5 text-center">
                        <div className="font-mono text-purple-300 font-bold text-xs">{t.table}</div>
                        <div className="text-[11px] text-slate-300 mt-1">
                          <span>{t.columns} ستون</span> | <span className="text-emerald-400 font-bold">{t.rows} ردیف</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Database className="w-4 h-4 text-purple-600" />
                <span>{isDari ? 'اسکریپت کامل و امن دیتابیس MySQL (جهت استفاده دستی در phpMyAdmin)' : 'Manual Sanitized MySQL Schema Script'}</span>
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                {isDari 
                  ? 'این اسکریپت با کلیدهای خارجی امن و غیرفعال‌سازی موقت چک‌ها از خطای errno 150 جلوگیری می‌کند.'
                  : 'This sanitized migration script disables foreign key checks during creation and adds constraints safely.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const sqlScript = `-- ====================================================================
-- Attaie Properties - Pre-Sale Apartment Contract Management System
-- Clean, Sanitized MySQL Migration Script for cPanel / phpMyAdmin
-- Compatible with MySQL 5.7+, MySQL 8.0+, and MariaDB
-- ====================================================================

SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0;
SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0;
SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO';
SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`users\` (
  \`id\` VARCHAR(64) NOT NULL,
  \`name\` VARCHAR(150) NOT NULL,
  \`email\` VARCHAR(150) NOT NULL,
  \`password\` VARCHAR(255) DEFAULT NULL,
  \`role\` ENUM('admin', 'finance', 'user') NOT NULL DEFAULT 'user',
  \`title_fa\` VARCHAR(150) DEFAULT NULL,
  \`title_en\` VARCHAR(150) DEFAULT NULL,
  \`avatar_url\` TEXT DEFAULT NULL,
  \`permissions\` JSON DEFAULT NULL,
  \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  \`updated_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`idx_users_email\` (\`email\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`projects\` (
  \`id\` VARCHAR(64) NOT NULL,
  \`name\` VARCHAR(255) NOT NULL,
  \`code\` VARCHAR(50) NOT NULL,
  \`address\` TEXT NOT NULL,
  \`description\` TEXT DEFAULT NULL,
  \`logo_url\` TEXT DEFAULT NULL,
  \`sellers\` JSON DEFAULT NULL,
  \`construction_responsible\` JSON DEFAULT NULL,
  \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  \`updated_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`idx_projects_code\` (\`code\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`properties\` (
  \`id\` VARCHAR(64) NOT NULL,
  \`project_id\` VARCHAR(64) NOT NULL,
  \`serial_number\` VARCHAR(100) NOT NULL,
  \`apartment_number\` VARCHAR(50) NOT NULL,
  \`rooms\` VARCHAR(100) DEFAULT NULL,
  \`address\` TEXT DEFAULT NULL,
  \`area_sqm\` DECIMAL(10,2) NOT NULL DEFAULT 150.00,
  \`floor\` VARCHAR(50) DEFAULT NULL,
  \`direction\` VARCHAR(150) DEFAULT NULL,
  \`east_boundary\` VARCHAR(255) DEFAULT NULL,
  \`west_boundary\` VARCHAR(255) DEFAULT NULL,
  \`north_boundary\` VARCHAR(255) DEFAULT NULL,
  \`south_boundary\` VARCHAR(255) DEFAULT NULL,
  \`price_per_sqm\` DECIMAL(12,2) DEFAULT 750.00,
  \`total_price\` DECIMAL(15,2) DEFAULT 112500.00,
  \`sellers\` JSON DEFAULT NULL,
  \`construction_responsible\` JSON DEFAULT NULL,
  \`status\` ENUM('available', 'reserved', 'contracted', 'sold') NOT NULL DEFAULT 'available',
  \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  \`updated_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`idx_properties_serial\` (\`serial_number\`),
  KEY \`idx_properties_project_id\` (\`project_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`contracts\` (
  \`id\` VARCHAR(64) NOT NULL,
  \`contract_number\` VARCHAR(100) NOT NULL,
  \`serial_number\` VARCHAR(100) NOT NULL,
  \`project_id\` VARCHAR(64) DEFAULT NULL,
  \`property_id\` VARCHAR(64) DEFAULT NULL,
  \`contract_date\` DATE NOT NULL,
  \`jalali_date\` VARCHAR(50) DEFAULT NULL,
  \`project_data\` JSON DEFAULT NULL,
  \`property_data\` JSON DEFAULT NULL,
  \`property_description\` TEXT DEFAULT NULL,
  \`sellers\` JSON NOT NULL,
  \`construction_responsible\` JSON NOT NULL,
  \`buyer\` JSON NOT NULL,
  \`buyers\` JSON DEFAULT NULL,
  \`buyer_photo_url\` LONGTEXT DEFAULT NULL,
  \`area_sqm\` DECIMAL(10,2) NOT NULL,
  \`price_per_sqm\` DECIMAL(12,2) NOT NULL,
  \`total_price\` DECIMAL(15,2) NOT NULL,
  \`price\` DECIMAL(15,2) DEFAULT NULL,
  \`currency\` ENUM('USD', 'AFN', 'EUR') NOT NULL DEFAULT 'USD',
  \`status\` ENUM('draft', 'submitted', 'under_review', 'rejected', 'approved', 'signed', 'active', 'completed', 'cancelled', 'archived') NOT NULL DEFAULT 'draft',
  \`rejection_reason\` TEXT DEFAULT NULL,
  \`clauses\` JSON DEFAULT NULL,
  \`locked\` TINYINT(1) DEFAULT 0,
  \`locked_at\` DATETIME DEFAULT NULL,
  \`locked_by\` VARCHAR(150) DEFAULT NULL,
  \`approved_at\` DATETIME DEFAULT NULL,
  \`approved_by\` VARCHAR(150) DEFAULT NULL,
  \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  \`updated_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`idx_contracts_number\` (\`contract_number\`),
  KEY \`idx_contracts_serial\` (\`serial_number\`),
  KEY \`idx_contracts_project_id\` (\`project_id\`),
  KEY \`idx_contracts_property_id\` (\`property_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`installments\` (
  \`id\` VARCHAR(64) NOT NULL,
  \`contract_id\` VARCHAR(64) NOT NULL,
  \`installment_number\` INT NOT NULL,
  \`description\` VARCHAR(255) DEFAULT NULL,
  \`percentage\` DECIMAL(5,2) NOT NULL,
  \`due_date\` DATE DEFAULT NULL,
  \`scheduled_amount\` DECIMAL(12,2) NOT NULL,
  \`paid_amount\` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  \`status\` ENUM('pending', 'partially_paid', 'paid', 'overdue') NOT NULL DEFAULT 'pending',
  \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  \`updated_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (\`id\`),
  KEY \`idx_installments_contract_id\` (\`contract_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`payments\` (
  \`id\` VARCHAR(64) NOT NULL,
  \`contract_id\` VARCHAR(64) NOT NULL,
  \`installment_id\` VARCHAR(64) DEFAULT NULL,
  \`receipt_number\` VARCHAR(100) NOT NULL,
  \`amount\` DECIMAL(15,2) NOT NULL,
  \`payment_date\` VARCHAR(50) NOT NULL,
  \`payment_method\` ENUM('cash', 'bank_transfer', 'cheque', 'other') NOT NULL DEFAULT 'cash',
  \`method\` VARCHAR(50) DEFAULT 'cash',
  \`notes\` TEXT DEFAULT NULL,
  \`recorded_by\` VARCHAR(150) DEFAULT NULL,
  \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`idx_payments_receipt\` (\`receipt_number\`),
  KEY \`idx_payments_contract_id\` (\`contract_id\`),
  KEY \`idx_payments_installment_id\` (\`installment_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS \`audit_logs\` (
  \`id\` VARCHAR(64) NOT NULL,
  \`contract_id\` VARCHAR(64) DEFAULT NULL,
  \`user_role\` VARCHAR(50) DEFAULT NULL,
  \`user\` VARCHAR(150) DEFAULT NULL,
  \`role\` ENUM('admin', 'finance', 'user') DEFAULT NULL,
  \`action\` VARCHAR(150) NOT NULL,
  \`details\` TEXT NOT NULL,
  \`log_timestamp\` VARCHAR(50) DEFAULT NULL,
  \`timestamp\` VARCHAR(100) DEFAULT NULL,
  \`ip\` VARCHAR(45) DEFAULT NULL,
  \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (\`id\`),
  KEY \`idx_audit_contract_id\` (\`contract_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DELIMITER //
DROP PROCEDURE IF EXISTS AddForeignKeySafe //
CREATE PROCEDURE AddForeignKeySafe(
    IN p_table_name VARCHAR(64),
    IN p_constraint_name VARCHAR(64),
    IN p_foreign_key_column VARCHAR(64),
    IN p_reference_table VARCHAR(64),
    IN p_reference_column VARCHAR(64),
    IN p_on_delete VARCHAR(32)
)
BEGIN
    DECLARE v_count INT DEFAULT 0;
    SELECT COUNT(*) INTO v_count
    FROM information_schema.TABLE_CONSTRAINTS
    WHERE CONSTRAINT_SCHEMA = DATABASE()
      AND TABLE_NAME = p_table_name
      AND CONSTRAINT_NAME = p_constraint_name;
    IF v_count = 0 THEN
        SET @sql_cmd = CONCAT(
            'ALTER TABLE \`', p_table_name, '\` ADD CONSTRAINT \`', p_constraint_name, 
            '\` FOREIGN KEY (\`', p_foreign_key_column, '\`) REFERENCES \`', 
            p_reference_table, '\` (\`', p_reference_column, '\`) ON DELETE ', p_on_delete
        );
        PREPARE stmt FROM @sql_cmd;
        EXECUTE stmt;
        DEALLOCATE PREPARE stmt;
    END IF;
END //
DELIMITER ;

CALL AddForeignKeySafe('properties', 'fk_property_project', 'project_id', 'projects', 'id', 'CASCADE');
CALL AddForeignKeySafe('contracts', 'fk_contract_project', 'project_id', 'projects', 'id', 'SET NULL');
CALL AddForeignKeySafe('contracts', 'fk_contract_property', 'property_id', 'properties', 'id', 'SET NULL');
CALL AddForeignKeySafe('installments', 'fk_installment_contract', 'contract_id', 'contracts', 'id', 'CASCADE');
CALL AddForeignKeySafe('payments', 'fk_payment_contract', 'contract_id', 'contracts', 'id', 'CASCADE');

DROP PROCEDURE IF EXISTS AddForeignKeySafe;

INSERT INTO \`users\` (\`id\`, \`name\`, \`email\`, \`password\`, \`role\`, \`title_fa\`, \`title_en\`, \`avatar_url\`, \`permissions\`) VALUES
('user-admin-1', 'الحاج بشیر احمد عطایی', 'admin@attaieproperties.com', NULL, 'admin', 'مسول عمومی و صاحب امتیاز (مسولیت کل)', 'Executive Director & Chief Administrator', 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=faces', '["manage_inventory","approve_contracts","lock_contracts","edit_clauses","view_audit","view_all_contracts","view_payments","manage_settings"]'),
('user-finance-1', 'سید عبدالجلیل حسینی', 'finance@attaieproperties.com', NULL, 'finance', 'مسول امور مالی و خزانه‌دار (مسول مالی)', 'Chief Financial Officer & Treasury', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&h=150&fit=crop&crop=faces', '["view_payments","record_payments","view_all_contracts","print_receipts","verify_qr"]'),
('user-agent-1', 'احمد شاکر رحیمی', 'agent@attaieproperties.com', NULL, 'user', 'کارمند رسمی فروش و ایجنت', 'Sales Agent (Normal User)', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=faces', '["create_contracts","view_own_contracts","submit_contracts","print_deeds","verify_qr"]')
ON DUPLICATE KEY UPDATE \`name\` = VALUES(\`name\`), \`role\` = VALUES(\`role\`), \`title_fa\` = VALUES(\`title_fa\`), \`permissions\` = VALUES(\`permissions\`);

SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS;
SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS;
SET SQL_MODE=@OLD_SQL_MODE;
`;
                navigator.clipboard.writeText(sqlScript);
                setCopiedSql(true);
                setTimeout(() => setCopiedSql(false), 2500);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer shadow-xs"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{copiedSql ? (isDari ? 'کپی شد!' : 'Copied!') : (isDari ? 'کپی اسکریپت SQL' : 'Copy SQL Script')}</span>
            </button>
          </div>

          <div className="bg-slate-900 text-slate-100 p-4 rounded-xl text-xs font-mono overflow-x-auto leading-relaxed max-h-96" dir="ltr">
            <pre>{`-- ====================================================================
-- Attaie Properties - Pre-Sale Apartment Contract Management System
-- Clean, Sanitized MySQL Migration Script for cPanel / phpMyAdmin
-- Compatible with MySQL 5.7+, MySQL 8.0+, and MariaDB
-- ====================================================================

SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0;
SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0;
SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO';
SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 1. Users
CREATE TABLE IF NOT EXISTS \`users\` (
  \`id\` VARCHAR(64) NOT NULL PRIMARY KEY,
  \`name\` VARCHAR(150) NOT NULL,
  \`email\` VARCHAR(150) NOT NULL UNIQUE,
  \`password\` VARCHAR(255) DEFAULT NULL,
  \`role\` ENUM('admin', 'finance', 'user') NOT NULL DEFAULT 'user',
  \`title_fa\` VARCHAR(150) DEFAULT NULL,
  \`title_en\` VARCHAR(150) DEFAULT NULL,
  \`avatar_url\` TEXT DEFAULT NULL,
  \`permissions\` JSON DEFAULT NULL,
  \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  \`updated_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Projects
CREATE TABLE IF NOT EXISTS \`projects\` (
  \`id\` VARCHAR(64) NOT NULL PRIMARY KEY,
  \`name\` VARCHAR(255) NOT NULL,
  \`code\` VARCHAR(50) NOT NULL UNIQUE,
  \`address\` TEXT NOT NULL,
  \`description\` TEXT DEFAULT NULL,
  \`logo_url\` TEXT DEFAULT NULL,
  \`sellers\` JSON DEFAULT NULL,
  \`construction_responsible\` JSON DEFAULT NULL,
  \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  \`updated_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Properties (with project_id index)
CREATE TABLE IF NOT EXISTS \`properties\` (
  \`id\` VARCHAR(64) NOT NULL PRIMARY KEY,
  \`project_id\` VARCHAR(64) NOT NULL,
  \`serial_number\` VARCHAR(100) NOT NULL UNIQUE,
  \`apartment_number\` VARCHAR(50) NOT NULL,
  \`rooms\` VARCHAR(100) DEFAULT NULL,
  \`address\` TEXT DEFAULT NULL,
  \`area_sqm\` DECIMAL(10,2) NOT NULL DEFAULT 150.00,
  \`floor\` VARCHAR(50) DEFAULT NULL,
  \`direction\` VARCHAR(150) DEFAULT NULL,
  \`east_boundary\` VARCHAR(255) DEFAULT NULL,
  \`west_boundary\` VARCHAR(255) DEFAULT NULL,
  \`north_boundary\` VARCHAR(255) DEFAULT NULL,
  \`south_boundary\` VARCHAR(255) DEFAULT NULL,
  \`price_per_sqm\` DECIMAL(12,2) DEFAULT 750.00,
  \`total_price\` DECIMAL(15,2) DEFAULT 112500.00,
  \`sellers\` JSON DEFAULT NULL,
  \`construction_responsible\` JSON DEFAULT NULL,
  \`status\` ENUM('available', 'reserved', 'contracted', 'sold') NOT NULL DEFAULT 'available',
  \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  \`updated_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY \`idx_properties_project_id\` (\`project_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Contracts (with indices)
CREATE TABLE IF NOT EXISTS \`contracts\` (
  \`id\` VARCHAR(64) NOT NULL PRIMARY KEY,
  \`contract_number\` VARCHAR(100) NOT NULL UNIQUE,
  \`serial_number\` VARCHAR(100) NOT NULL,
  \`project_id\` VARCHAR(64) DEFAULT NULL,
  \`property_id\` VARCHAR(64) DEFAULT NULL,
  \`contract_date\` DATE NOT NULL,
  \`jalali_date\` VARCHAR(50) DEFAULT NULL,
  \`project_data\` JSON DEFAULT NULL,
  \`property_data\` JSON DEFAULT NULL,
  \`property_description\` TEXT DEFAULT NULL,
  \`sellers\` JSON NOT NULL,
  \`construction_responsible\` JSON NOT NULL,
  \`buyer\` JSON NOT NULL,
  \`buyers\` JSON DEFAULT NULL,
  \`buyer_photo_url\` LONGTEXT DEFAULT NULL,
  \`area_sqm\` DECIMAL(10,2) NOT NULL,
  \`price_per_sqm\` DECIMAL(12,2) NOT NULL,
  \`total_price\` DECIMAL(15,2) NOT NULL,
  \`price\` DECIMAL(15,2) DEFAULT NULL,
  \`currency\` ENUM('USD', 'AFN', 'EUR') NOT NULL DEFAULT 'USD',
  \`status\` ENUM('draft', 'submitted', 'under_review', 'rejected', 'approved', 'signed', 'active', 'completed', 'cancelled', 'archived') NOT NULL DEFAULT 'draft',
  \`rejection_reason\` TEXT DEFAULT NULL,
  \`clauses\` JSON DEFAULT NULL,
  \`locked\` TINYINT(1) DEFAULT 0,
  \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  \`updated_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY \`idx_contracts_project_id\` (\`project_id\`),
  KEY \`idx_contracts_property_id\` (\`property_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Installments
CREATE TABLE IF NOT EXISTS \`installments\` (
  \`id\` VARCHAR(64) NOT NULL PRIMARY KEY,
  \`contract_id\` VARCHAR(64) NOT NULL,
  \`installment_number\` INT NOT NULL,
  \`description\` VARCHAR(255) DEFAULT NULL,
  \`percentage\` DECIMAL(5,2) NOT NULL,
  \`due_date\` DATE DEFAULT NULL,
  \`scheduled_amount\` DECIMAL(12,2) NOT NULL,
  \`paid_amount\` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  \`status\` ENUM('pending', 'partially_paid', 'paid', 'overdue') NOT NULL DEFAULT 'pending',
  \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  \`updated_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY \`idx_installments_contract_id\` (\`contract_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Payments
CREATE TABLE IF NOT EXISTS \`payments\` (
  \`id\` VARCHAR(64) NOT NULL PRIMARY KEY,
  \`contract_id\` VARCHAR(64) NOT NULL,
  \`installment_id\` VARCHAR(64) DEFAULT NULL,
  \`receipt_number\` VARCHAR(100) NOT NULL UNIQUE,
  \`amount\` DECIMAL(15,2) NOT NULL,
  \`payment_date\` VARCHAR(50) NOT NULL,
  \`payment_method\` ENUM('cash', 'bank_transfer', 'cheque', 'other') NOT NULL DEFAULT 'cash',
  \`method\` VARCHAR(50) DEFAULT 'cash',
  \`notes\` TEXT DEFAULT NULL,
  \`recorded_by\` VARCHAR(150) DEFAULT NULL,
  \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  KEY \`idx_payments_contract_id\` (\`contract_id\`),
  KEY \`idx_payments_installment_id\` (\`installment_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Audit Logs
CREATE TABLE IF NOT EXISTS \`audit_logs\` (
  \`id\` VARCHAR(64) NOT NULL PRIMARY KEY,
  \`contract_id\` VARCHAR(64) DEFAULT NULL,
  \`user_role\` VARCHAR(50) DEFAULT NULL,
  \`user\` VARCHAR(150) DEFAULT NULL,
  \`role\` ENUM('admin', 'finance', 'user') DEFAULT NULL,
  \`action\` VARCHAR(150) NOT NULL,
  \`details\` TEXT NOT NULL,
  \`log_timestamp\` VARCHAR(50) DEFAULT NULL,
  \`timestamp\` VARCHAR(100) DEFAULT NULL,
  \`ip\` VARCHAR(45) DEFAULT NULL,
  \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  KEY \`idx_audit_contract_id\` (\`contract_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Safe Foreign Key Addition (Prevents errno: 150)
DELIMITER //
DROP PROCEDURE IF EXISTS AddForeignKeySafe //
CREATE PROCEDURE AddForeignKeySafe(
    IN p_table_name VARCHAR(64),
    IN p_constraint_name VARCHAR(64),
    IN p_foreign_key_column VARCHAR(64),
    IN p_reference_table VARCHAR(64),
    IN p_reference_column VARCHAR(64),
    IN p_on_delete VARCHAR(32)
)
BEGIN
    DECLARE v_count INT DEFAULT 0;
    SELECT COUNT(*) INTO v_count
    FROM information_schema.TABLE_CONSTRAINTS
    WHERE CONSTRAINT_SCHEMA = DATABASE()
      AND TABLE_NAME = p_table_name
      AND CONSTRAINT_NAME = p_constraint_name;
    IF v_count = 0 THEN
        SET @sql_cmd = CONCAT(
            'ALTER TABLE \`', p_table_name, '\` ADD CONSTRAINT \`', p_constraint_name, 
            '\` FOREIGN KEY (\`', p_foreign_key_column, '\`) REFERENCES \`', 
            p_reference_table, '\` (\`', p_reference_column, '\`) ON DELETE ', p_on_delete
        );
        PREPARE stmt FROM @sql_cmd;
        EXECUTE stmt;
        DEALLOCATE PREPARE stmt;
    END IF;
END //
DELIMITER ;

CALL AddForeignKeySafe('properties', 'fk_property_project', 'project_id', 'projects', 'id', 'CASCADE');
CALL AddForeignKeySafe('contracts', 'fk_contract_project', 'project_id', 'projects', 'id', 'SET NULL');
CALL AddForeignKeySafe('contracts', 'fk_contract_property', 'property_id', 'properties', 'id', 'SET NULL');
CALL AddForeignKeySafe('installments', 'fk_installment_contract', 'contract_id', 'contracts', 'id', 'CASCADE');
CALL AddForeignKeySafe('payments', 'fk_payment_contract', 'contract_id', 'contracts', 'id', 'CASCADE');

DROP PROCEDURE IF EXISTS AddForeignKeySafe;

-- Restore State
SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS;
SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS;
SET SQL_MODE=@OLD_SQL_MODE;`}</pre>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 4: cPanel Setup */}
      {activeSection === 'cpanel' && (
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Server className="w-4 h-4 text-purple-600" />
            <span>{(t('cPanel_Deployment_Setup'))}</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <h4 className="font-bold text-slate-900">ساختار پوشه‌ها در سرور cPanel:</h4>
              <p className="text-slate-600">
                جهت حفظ امنیت، فایل‌های حساس و آپلودها خارج از وب روت عمومی قرار می‌گیرند:
              </p>
              <div className="bg-slate-900 text-emerald-400 p-2.5 rounded-lg font-mono text-[11px]" dir="ltr">
                /home/attaie/crm_app/ (کدهای اصلی PHP)<br />
                /home/attaie/crm_storage/ (اسناد و PDFهای محرمانه)<br />
                /home/attaie/public_html/ (فقط فایل‌های استاتیک و index.php)
              </div>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <h4 className="font-bold text-slate-900">تنظیم Cron Jobs در cPanel:</h4>
              <p className="text-slate-600">
                محاسبه خودکار اقساط معوقه و پشتیبان‌گیری روزانه از دیتابیس MySQL:
              </p>
              <div className="bg-slate-900 text-amber-300 p-2.5 rounded-lg font-mono text-[11px]" dir="ltr">
                0 2 * * * /usr/bin/mysqldump -u user -pPass db &gt; backup.sql<br />
                0 7 * * * /usr/bin/php /home/attaie/crm_app/cron/check_overdue.php
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 5: API Connection & Diagnostics */}
      {activeSection === 'diagnostics' && (
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-600" />
                <span>{isDari ? 'مرکز عیب‌یابی و آزمایش ارتباط API سرور PHP' : 'PHP API Diagnostics & Testing'}</span>
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                {isDari
                  ? 'بررسی صحت ارتباط فرانت‌اند ری‌اکت با فایل‌های PHP در سرور cPanel و دیتابیس MySQL'
                  : 'Verify connectivity between React frontend, cPanel PHP scripts, and MySQL database.'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleTestConnection}
              disabled={testLoading}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${testLoading ? 'animate-spin' : ''}`} />
              <span>{testLoading ? (isDari ? 'در حال تست...' : 'Testing...') : (isDari ? 'آزمایش مجدد اتصال' : 'Run Connection Test')}</span>
            </button>
          </div>

          {/* Current API URL Configuration */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-slate-500" />
                <span>{isDari ? 'آدرس پایه API (Base URL):' : 'API Base URL:'}</span>
              </label>
              <span className="text-[11px] font-mono text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200">
                {isDari ? 'فعال:' : 'Active:'} {currentApiUrl}
              </span>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                dir="ltr"
                value={inputApiUrl}
                onChange={(e) => setInputApiUrl(e.target.value)}
                placeholder="https://contract.attaieproperties.com/api"
                className="flex-1 px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleSaveApiUrl}
                  className="px-3 py-2 bg-slate-900 hover:bg-black text-white text-xs font-bold rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Save className="w-3 h-3" />
                  <span>{isDari ? 'ذخیره و تست' : 'Save & Test'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetApiUrl}
                  className="px-3 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  {isDari ? 'پیش‌فرض' : 'Reset'}
                </button>
              </div>
            </div>
            <p className="text-[11px] text-slate-500">
              {isDari
                ? 'در صورتی که برنامه را روی هاست یا دامنه جداگانه قرار داده‌اید، آدرس فولدر api را در کادر بالا وارد کنید.'
                : 'If hosted on another domain or subfolder, specify the full URL to the PHP api directory above.'}
            </p>
          </div>

          {/* Test Status Output Card */}
          {testResult && (
            <div
              className={`p-4 rounded-xl border transition-all ${
                testResult.success
                  ? 'bg-emerald-50/80 border-emerald-300 text-emerald-950'
                  : 'bg-amber-50/80 border-amber-300 text-amber-950'
              }`}
            >
              <div className="flex items-start gap-3">
                {testResult.success ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                )}
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold">
                      {testResult.success
                        ? (isDari ? 'اتصال کامل با سرور و دیتابیس MySQL برقرار است' : 'API Connection Succeeded')
                        : (isDari ? 'پاسخ سرور نیازمند توجه است' : 'Server Response Needs Attention')}
                    </h4>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        testResult.success
                          ? 'bg-emerald-200 text-emerald-800'
                          : 'bg-amber-200 text-amber-900'
                      }`}
                    >
                      {testResult.success ? 'ONLINE' : 'DIAGNOSTIC'}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed font-mono bg-white/70 p-2.5 rounded-lg border border-black/5">
                    {testResult.message}
                  </p>
                  {testResult.data && (
                    <div className="mt-2 text-[11px] space-y-1">
                      <span className="font-bold text-slate-700">{isDari ? 'اطلاعات پاسخ سرور:' : 'Server Response Payload:'}</span>
                      <pre className="bg-slate-900 text-emerald-400 p-2 rounded text-[10px] font-mono overflow-x-auto" dir="ltr">
                        {JSON.stringify(testResult.data, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Explanation of Unexpected token < and Prevention */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <span>{isDari ? 'علت خطای "Unexpected token <"' : 'Root Cause of "Unexpected token <"'}</span>
              </h4>
              <p className="text-slate-600 leading-relaxed">
                {isDari
                  ? 'این خطا زمانی رخ می‌دهد که کدهای PHP با اخطار (Warning) یا خطای عدم اتصال به دیتابیس مواجه شوند و تگ‌های HTML مانند <br /> یا <b>Error</b> را قبل از هدر JSON چاپ کنند یا وب‌سرور آپاچی صفحه خطای 404/500 HTML برگرداند.'
                  : 'Occurs when PHP scripts emit warnings or HTML error pages before JSON headers, or Apache serves an HTML 404/500 page.'}
              </p>
              <div className="bg-white p-2 rounded border border-slate-200 font-mono text-[11px] text-slate-700" dir="ltr">
                ini_set('display_errors', '0'); // Applied in config.php
              </div>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{isDari ? 'راه‌حل پیاده‌سازی شده در فرانت‌اند' : 'Frontend Graceful Fallback'}</span>
              </h4>
              <p className="text-slate-600 leading-relaxed">
                {isDari
                  ? 'یک متد اعتبارسنجی هوشمند به لایه API اضافه شد که قبل از پارس کردن، فرمت پاسخ را بررسی می‌کند. در صورت دریافت HTML، پیام خطای متنی استخراج شده و برنامه بدون کرش کردن به حالت محلی (Local Cache) سوئیچ می‌کند.'
                  : 'A dedicated response validator inspects payloads before JSON.parse. If HTML is detected, diagnostic text is extracted and the app safely falls back to local data without crashing.'}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
