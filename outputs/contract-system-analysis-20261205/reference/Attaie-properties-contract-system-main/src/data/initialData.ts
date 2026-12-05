import { Contract, Project, Property, AuditLog, AuthUser } from '../types';

export const INITIAL_PROJECTS: Project[] = [];

export const INITIAL_PROPERTIES: Property[] = [];

export const STANDARD_CLAUSES = [
  'جانبین بیانه خط متعهد و مکلف به رعایت کامل اصول، مقررات و کلیه مندرجات این بیانه خط رهایشی می‌باشند.',
  'بایع و مسول اعمار متعهد است جایداد موصوف را مطابق با نقشه مهندسی، اسکلت کانکریتی و مشخصات فنی تعهد شده تکمیل و تسلیم نماید.',
  'مشتری متعهد است مبالغ اقساط را دقیقا طبق جدول زمان‌بندی اقساط مندرج در این بیانه خط به حساب بانکی یا دفتر رهنمایی تادیه نماید.',
  'در صورت تاخیر بیش از ۱۵ روز در تادیه هر قسط توسط مشتری، بایع حق دارد روزانه مبلغ ۵۰ دالر جبران تاخیر دریافت نماید.',
  'در صورت تاخیر غیرموجه در تکمیل و تسلیمی جایداد از تاریخ معین، مسول اعمار موظف به تادیه جبران خسارت متقابل به مشتری می‌باشد.',
  'هرگونه تغییر و تعدیل در دیزاین داخلی یا مواد ساختمانی صرفاً با موافقت کتبی مهندس پروژه و تصفیه نقدی مصارف اضافی میسر خواهد بود.',
  'طی مراحل قباله شرعی و اسناد رسمی پس از تصفیه کامل حساب مالی و تادیه آخرین قسط توسط مراجع رسمی دولتی صورت خواهد پذیرفت.',
  'مصارف برق، آب، جنراتور مشترک، محافظت (پره‌داری) و لفت پس از تسلیمی کلید مطابق اساسنامه نمایندگان مالکین ساختمان محاسبه می‌گردد.',
  'تا قبل از تصفیه حساب نهایی و تادیه صد فیصدی قیمت، مشتری حق انتقال و فروش جایداد به شخص ثالث را بدون رضایت مکتوب شرکت ندارد.',
  'در صورت بروز هرگونه اختلاف نظر بین جانبین، قضیه در وهله اول از طریق مصالحه و مصلحت دفتر رهنمای معاملات عطایی و در صورت عدم توافق از طریق محاکم ذیصلاح شهر کابل حل و فصل می‌گردد.',
  'این بیانه خط در ۳ نقل متحدالمال و دارای اعتبار شرعی و قانونی یکسان تحریر، امضاء و بین جانبین مبادله گردید.',
];

export const STANDARD_NOTE =
  'نوت: مساحت در نظر گرفته شده در بیانه خط تخمینی بوده و مساحت دقیق جایداد در هنگام تسلیمی برای مشتری محترم تعیین خواهد گردید.';

export const INITIAL_AUDIT_LOGS: AuditLog[] = [];

export const INITIAL_CONTRACTS: Contract[] = [];

export const SYSTEM_USERS: AuthUser[] = [
  {
    id: 'user-admin-1',
    name: 'الحاج بشیر احمد عطایی',
    email: 'admin@attaieproperties.com',
    password: '',
    role: 'admin',
    titleFa: 'مسول عمومی و صاحب امتیاز (مسولیت کل)',
    titleEn: 'Executive Director & Chief Administrator',
    avatarUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=faces',
    permissions: [
      'manage_inventory',
      'approve_contracts',
      'lock_contracts',
      'edit_clauses',
      'view_audit',
      'view_all_contracts',
      'view_payments',
      'manage_settings',
    ],
  },
  {
    id: 'user-finance-1',
    name: 'سید عبدالجلیل حسینی',
    email: 'finance@attaieproperties.com',
    password: '',
    role: 'finance',
    titleFa: 'مسول امور مالی و خزانه‌دار (مسول مالی)',
    titleEn: 'Chief Financial Officer & Treasury (Finance User)',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&h=150&fit=crop&crop=faces',
    permissions: [
      'view_payments',
      'record_payments',
      'view_all_contracts',
      'print_receipts',
      'verify_qr',
    ],
  },
  {
    id: 'user-agent-1',
    name: 'احمد شاکر رحیمی',
    email: 'agent@attaieproperties.com',
    password: '',
    role: 'user',
    titleFa: 'کارمند رسمی فروش و ایجنت',
    titleEn: 'Sales Agent (Normal User)',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=faces',
    permissions: [
      'create_contracts',
      'view_own_contracts',
      'submit_contracts',
      'print_deeds',
      'verify_qr',
    ],
  },
  {
    id: 'user-agent-2',
    name: 'وحیدالله همدرد',
    email: 'shakir@attaieproperties.af',
    password: '',
    role: 'user',
    titleFa: 'کارمند امور مشتریان (کارمند فروش ۲)',
    titleEn: 'Client Specialist (Normal User 2)',
    avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&h=150&fit=crop&crop=faces',
    permissions: [
      'create_contracts',
      'view_own_contracts',
      'submit_contracts',
      'print_deeds',
      'verify_qr',
    ],
  },
];
