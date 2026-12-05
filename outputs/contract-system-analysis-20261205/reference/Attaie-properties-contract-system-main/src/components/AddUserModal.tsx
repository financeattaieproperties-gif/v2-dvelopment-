import React, { useState } from 'react';
import { AuthUser, UserRole } from '../types';
import { User, Mail, Lock, ShieldCheck, CreditCard, X, Check, Building2 } from 'lucide-react';
import { useTranslation } from '../i18n';

interface AddUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddUser: (user: AuthUser) => void;
  lang: 'dari' | 'en';
}

export const AddUserModal: React.FC<AddUserModalProps> = ({
  isOpen,
  onClose,
  onAddUser,
  lang,
}) => {
  const { t } = useTranslation(lang);

  const [name, setName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [role, setRole] = useState<UserRole>('user');
  const [titleFa, setTitleFa] = useState<string>('کارمند رسمی فروش و ایجنت');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!name.trim() || !email.trim() || !password.trim()) {
      setErrorMsg('لطفاً تمامی فیلدهای نام، ایمیل و رمز عبور را پر کنید.');
      return;
    }

    const newUser: AuthUser = {
      id: `user-agent-${Date.now()}`,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password: password.trim(),
      role,
      titleFa: titleFa.trim(),
      titleEn: role === 'admin' ? 'Administrator' : role === 'finance' ? 'Finance Officer' : 'Sales Agent',
      avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&h=150&fit=crop&crop=faces',
      permissions: role === 'admin' 
        ? ['manage_inventory', 'approve_contracts', 'lock_contracts', 'edit_clauses', 'view_audit', 'view_all_contracts', 'view_payments', 'manage_settings']
        : role === 'finance'
        ? ['view_payments', 'record_payments', 'view_all_contracts', 'print_receipts', 'verify_qr']
        : ['create_contracts', 'view_own_contracts', 'submit_contracts', 'print_deeds', 'verify_qr'],
    };

    onAddUser(newUser);
    setName('');
    setEmail('');
    setPassword('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-xs p-4 animate-fadeIn">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden text-slate-900" dir="rtl">
        <div className="bg-gradient-to-r from-emerald-900 via-slate-900 to-slate-800 text-white p-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-600/30 rounded-xl text-emerald-400">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-sm text-white">افزودن کارمند یا ایجنت جدید</h3>
              <p className="text-[11px] text-slate-300">تعریف حساب کاربری جدید برای سیستم املاک عطایی</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {errorMsg && (
            <div className="p-3 bg-rose-50 text-rose-700 text-xs font-semibold rounded-xl border border-rose-200">
              {errorMsg}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">نام و تخلص کامل:</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثلا: احمد فرید عزیزی"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 bg-white"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">ایمیل سازمانی (نام کاربری):</label>
            <div className="relative">
              <span className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-400">
                <Mail className="w-4 h-4" />
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="agent@attaieproperties.com"
                className="w-full pr-10 pl-3 py-2 text-xs font-mono rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 bg-white text-left"
                dir="ltr"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">رمز عبور اولیه:</label>
            <div className="relative">
              <span className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-400">
                <Lock className="w-4 h-4" />
              </span>
              <input
                type="text"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter a secure password"
                className="w-full pr-10 pl-3 py-2 text-xs font-mono rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 bg-white text-left"
                dir="ltr"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">نقش کاربری در سیستم:</label>
            <select
              value={role}
              onChange={(e) => {
                const r = e.target.value as UserRole;
                setRole(r);
                if (r === 'admin') setTitleFa('مسول ارشد سیستم (مدیر)');
                else if (r === 'finance') setTitleFa('مسول امور مالی و خزانه‌دار');
                else setTitleFa('کارمند رسمی فروش و ایجنت');
              }}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 bg-white font-medium"
            >
              <option value="user">کارمند فروش / ایجنت (Sales Agent)</option>
              <option value="finance">مسول امور مالی (Finance Officer)</option>
              <option value="admin">مدیر سیستم (Administrator)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">عنوان شغلی (توضیح فارسی):</label>
            <input
              type="text"
              required
              value={titleFa}
              onChange={(e) => setTitleFa(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 bg-white"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="flex items-center gap-1.5 px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>ثبت و ایجاد حساب کاربری</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
