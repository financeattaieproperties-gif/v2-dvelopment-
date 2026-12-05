import React, { useState } from 'react';
import { AuthUser } from '../types';
import { ShieldCheck, User, Lock, CheckCircle2, ArrowRight, CreditCard, Mail, Eye, EyeOff } from 'lucide-react';
import { useTranslation } from "../i18n";
import { AttaieLogo } from './AttaieLogo';
import { apiService } from '../services/api';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser?: AuthUser | null;
  onSelectUser: (user: AuthUser) => void;
  systemUsers?: AuthUser[];
  lang: 'dari' | 'en';
}

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  onClose,
  currentUser = null,
  onSelectUser,
  systemUsers = [],
  lang,
}) => {
  const { t } = useTranslation(lang);
  const effectiveUser = currentUser || (systemUsers.length > 0 ? systemUsers[0] : null);

  const [email, setEmail] = useState<string>(effectiveUser?.email || '');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const user = await apiService.login(email, password);
    if (!user) {
      setErrorMsg('ایمیل یا رمز عبور نادرست است.');
      return;
    }
    onSelectUser(user);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4 animate-fadeIn">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden text-slate-900" dir="rtl">
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 text-white p-6 relative">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-white rounded-xl px-2.5 py-1.5 shadow-sm shrink-0">
                <AttaieLogo size="md" />
              </div>
              <div>
                <span className="text-[11px] font-bold tracking-widest text-emerald-400 uppercase">
                  {(t('Attaie_Properties_Suite'))}
                </span>
                <h2 className="text-base font-black text-white mt-0.5">
                  ورود به سیستم و احراز هویت نقش‌محور (RBAC)
                </h2>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="text-slate-400 hover:text-white p-1.5 rounded-lg transition-colors cursor-pointer"
            >
              ✕
            </button>
          </div>
          <p className="text-xs text-slate-300 mt-2.5">
            لطفاً ایمیل و رمز عبور خود را وارد نمایید تا به داشبورد و دسترسی‌های اختصاصی نقش خود هدایت شوید.
          </p>
        </div>

        {/* Login Form Body */}
        <form onSubmit={handleLoginSubmit} className="p-6 space-y-5">
          <div className="space-y-4">
            {/* Email Field */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                ایمیل سازمانی (Email Address):
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-400">
                  <Mail className="w-4 h-4" />
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@attaieproperties.af"
                  className="w-full pr-10 pl-3 py-2.5 text-xs font-mono rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-white text-left"
                  dir="ltr"
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                رمز عبور / پین امنیتی (Password):
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pr-10 pl-10 py-2.5 text-xs font-mono rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-white text-left"
                  dir="ltr"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <div className="text-[10px] text-slate-400 flex justify-between">
                <span>پیش‌فرض حساب‌های نمونه: 1234</span>
                <span className="text-emerald-700 font-medium">رمزگذاری امنیتی فعال است</span>
              </div>
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 bg-rose-50 text-rose-700 text-xs font-semibold rounded-xl border border-rose-200">
              {errorMsg}
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              {(t('Cancel'))}
            </button>

            <button
              type="submit"
              className="flex items-center gap-2 px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 active:scale-95 text-white text-xs font-black rounded-xl shadow-md transition-all cursor-pointer"
            >
              <span>ورود به سیستم و هدایت به داشبورد</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
