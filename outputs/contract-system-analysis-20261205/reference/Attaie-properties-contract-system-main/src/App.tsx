import { useTranslation } from './i18n';
/**
 * Attaie Properties - Pre-Sale Apartment Contract Management Platform
 * Interactive Prototype & Visual Contract Builder
 * Conforms to Specification v1.0
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Contract, ContractStatus, UserRole, Payment, AuditLog, Project, Property, AuthUser } from './types';
import { apiService, SetupDatabaseResult } from './services/api';
import { Lock, RefreshCw, Database, AlertTriangle, Layers, CheckCircle2, XCircle, Sparkles, X } from 'lucide-react';
import { Header } from './components/Header';
import { ContractList } from './components/ContractList';
import { ContractWizard } from './components/ContractWizard';
import { ContractPrintView } from './components/ContractPrintView';
import { PaymentView } from './components/PaymentView';
import { PaymentModal } from './components/PaymentModal';
import { PaymentReceipt } from './components/PaymentReceipt';
import { AuditView } from './components/AuditView';
import { DeveloperGuide } from './components/DeveloperGuide';
import { ProjectApartmentManager } from './components/ProjectApartmentManager';
import { ContractVerificationModal } from './components/ContractVerificationModal';
import { LoginModal } from './components/LoginModal';
import { AddUserModal } from './components/AddUserModal';

const getPublicVerificationTarget = (): string => {
  if (typeof window === 'undefined') return '';
  const params = new URLSearchParams(window.location.search);
  return (params.get('verify') || params.get('verifyId') || '').trim();
};

export default function App() {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [systemUsers, setSystemUsers] = useState<AuthUser[]>([]);
  const [isAddUserModalOpen, setIsAddUserModalOpen] = useState<boolean>(false);
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [selectedContract, setSelectedContract] = useState<Contract | null>(null);
  const [editingContract, setEditingContract] = useState<Contract | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [preSelectedProperty, setPreSelectedProperty] = useState<Property | null>(null);
  const [currentTab, setCurrentTab] = useState<
    'list' | 'inventory' | 'wizard' | 'preview' | 'payments' | 'audit' | 'dev'
  >('list');
  const [userRole, setUserRole] = useState<UserRole>('admin');
  const [isLoginModalOpen, setIsLoginModalOpen] = useState<boolean>(false);
  const [lang, setLang] = useState<'dari' | 'en'>('dari');
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [isDbLoading, setIsDbLoading] = useState<boolean>(true);
  const [dbError, setDbError] = useState<string | null>(null);
  const [lastSyncTime, setLastSyncTime] = useState<string>('');

  // Primary database loader - Fetches data directly from MySQL database endpoints
  const refreshFromDatabase = useCallback(async (
    isManual: boolean = false,
    roleForData: UserRole = userRole
  ) => {
    setIsDbLoading(true);
    setDbError(null);
    const canReadFinanceData = roleForData === 'admin' || roleForData === 'finance';
    try {
      const [fetchedUsers, fetchedContracts, fetchedProjects, fetchedProperties, fetchedPayments] = await Promise.all([
        apiService.fetchUsers(),
        apiService.fetchContracts(),
        apiService.fetchProjects(),
        apiService.fetchProperties(),
        canReadFinanceData ? apiService.fetchPayments() : Promise.resolve(null),
      ]);

      if (fetchedUsers && Array.isArray(fetchedUsers)) {
        setSystemUsers(fetchedUsers);
        if (fetchedUsers.length > 0) {
          setCurrentUser((prev) => prev || fetchedUsers[0]);
          setUserRole((prevRole) => (currentUser ? prevRole : fetchedUsers[0].role));
        }
      }

      if (fetchedContracts && Array.isArray(fetchedContracts)) {
        setContracts(fetchedContracts);
        if (fetchedContracts.length > 0) {
          setSelectedContract((prev) =>
            prev ? fetchedContracts.find((c) => c.id === prev.id) || fetchedContracts[0] : fetchedContracts[0]
          );
        } else {
          setSelectedContract(null);
        }
      }

      if (fetchedProjects && Array.isArray(fetchedProjects)) {
        setProjects(fetchedProjects);
      }

      if (fetchedProperties && Array.isArray(fetchedProperties)) {
        setProperties(fetchedProperties);
      }

      if (fetchedPayments && Array.isArray(fetchedPayments)) {
        setPayments(fetchedPayments);
      } else if (!canReadFinanceData) {
        setPayments([]);
      }

      setLastSyncTime(new Date().toLocaleTimeString('fa-AF'));
      if (isManual) {
        showNotification('اطلاعات با موفقیت مستقیماً از پایگاه داده به‌روزرسانی شد.');
      }
    } catch (err: any) {
      console.error('[Attaie Database Connection Error]:', err);
      setDbError(err?.message || 'عدم دسترسی به پایگاه داده MySQL');
    } finally {
      setIsDbLoading(false);
    }
  }, [currentUser, userRole]);

  // Restore the server-side session before loading protected data.
  useEffect(() => {
    apiService.getCurrentUser().then((user) => {
      if (user) {
        setCurrentUser(user);
        setUserRole(user.role);
        setIsAuthenticated(true);
        refreshFromDatabase(false, user.role);
      } else {
        setIsDbLoading(false);
      }
    });
  }, []);

  const [isSettingUpDb, setIsSettingUpDb] = useState<boolean>(false);
  const [setupResultModal, setSetupResultModal] = useState<SetupDatabaseResult | null>(null);

  const handleAutoSetupDatabase = async () => {
    setIsSettingUpDb(true);
    try {
      const res = await apiService.autoSetupDatabase();
      setSetupResultModal(res);
      if (res.success) {
        showNotification(
          isDari
            ? 'تمامی جداول، ستون‌ها و ردیف‌های اولیه پایگاه داده با موفقیت ایجاد شدند.'
            : 'All database tables, columns, and initial rows have been successfully created.'
        );
        await refreshFromDatabase(true);
      } else {
        showNotification(res.message);
      }
    } catch (err: any) {
      showNotification(err?.message || 'خطا در ایجاد خودکار جداول پایگاه داده');
    } finally {
      setIsSettingUpDb(false);
    }
  };

  const handleAddNewUser = async (newUser: AuthUser) => {
    await apiService.saveUser(newUser);
    const updatedUsers = await apiService.fetchUsers();
    if (updatedUsers && Array.isArray(updatedUsers)) {
      setSystemUsers(updatedUsers);
    } else {
      setSystemUsers((prev) => [...prev, newUser]);
    }
    showNotification(
      isDari ? `کاربر جدید "${newUser.name}" در دیتابیس ثبت شد.` : `New user "${newUser.name}" registered in DB.`
    );
  };

  // Payment Modal state
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState<boolean>(false);
  const [paymentTargetContract, setPaymentTargetContract] = useState<Contract | null>(null);
  const [paymentReceipt, setPaymentReceipt] = useState<{ contract: Contract; payment: Payment } | null>(null);

  // Authenticity Verification Modal state
  const [isVerificationModalOpen, setIsVerificationModalOpen] = useState<boolean>(false);
  const [verificationTarget, setVerificationTarget] = useState<string>(getPublicVerificationTarget);
  const publicVerificationTarget = getPublicVerificationTarget();
  const isPublicVerification = Boolean(publicVerificationTarget);

  // Check URL query parameters for direct QR scan verification (?verify=... or ?verifyId=...)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const verifyQuery = getPublicVerificationTarget();
      if (verifyQuery) {
        setVerificationTarget(verifyQuery);
        setIsVerificationModalOpen(true);
        const matched = contracts.find(
          (c) =>
            c.contractNumber?.toLowerCase() === verifyQuery.toLowerCase() ||
            c.serialNumber?.toLowerCase() === verifyQuery.toLowerCase() ||
            c.id?.toLowerCase() === verifyQuery.toLowerCase()
        );
        if (matched) {
          setSelectedContract(matched);
        }
      }
    }
  }, [contracts]);

  // Feedback Notification Toast
  const [notification, setNotification] = useState<string | null>(null);

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => {
      setNotification(null);
    }, 4500);
  };

  // Listen for API error events triggered by safeFetchJson
  useEffect(() => {
    const handleApiError = (event: Event) => {
      const customEvent = event as CustomEvent<{ message: string }>;
      if (customEvent.detail?.message) {
        showNotification(customEvent.detail.message);
      }
    };
    window.addEventListener('attaie:api-error', handleApiError);
    return () => {
      window.removeEventListener('attaie:api-error', handleApiError);
    };
  }, []);

  // Sync document direction with language
  useEffect(() => {
    document.documentElement.dir = (t('ltr'));
    document.documentElement.lang = lang;
  }, [lang]);

  const isDari = lang === 'dari';
  const { t } = useTranslation(lang);

  // Helper for role label in Afghan Dari
  const getRoleLabel = (role: UserRole) => {
    if (role === 'admin') return (t('Admin'));
    if (role === 'finance') return (t('Finance_User'));
    return (t('Sales_User'));
  };

  // Contracts filtered by role permissions
  // Normal user ('user') can ONLY see their own contracts (created by or assigned to them)
  // 'admin' and 'finance' can see all contracts
  const visibleContracts = useMemo(() => {
    if (!currentUser || userRole === 'admin' || userRole === 'finance') {
      return contracts;
    }
    return contracts.filter((c) => {
      if (c.createdById && c.createdById === currentUser.id) return true;
      if (c.assignedToId && c.assignedToId === currentUser.id) return true;
      const userName = currentUser.name?.trim() || '';
      const firstName = userName.split(' ')[0] || '';
      if (c.createdBy && (c.createdBy.includes(userName) || (firstName && c.createdBy.includes(firstName)))) return true;
      if (c.assignedTo && (c.assignedTo.includes(userName) || (firstName && c.assignedTo.includes(firstName)))) return true;
      return false;
    });
  }, [contracts, userRole, currentUser]);

  // Guard: Restrict Payments tab to only Finance and Admin users
  useEffect(() => {
    if (userRole === 'user' && currentTab === 'payments') {
      setCurrentTab('list');
      showNotification(
        (t('Access_Denied_Installments_Pay'))
      );
    }
    if (userRole === 'finance' && currentTab === 'wizard') {
      setCurrentTab('list');
      showNotification(isDari ? 'کاربر مالی اجازه ایجاد یا ویرایش قرارداد را ندارد.' : 'Finance users cannot create or edit contracts.');
    }
  }, [userRole, currentTab, lang]);

  // Adjust selected contract if current selection is not visible to normal user
  useEffect(() => {
    if (userRole === 'user' && selectedContract) {
      const isVisible = visibleContracts.some((c) => c.id === selectedContract.id);
      if (!isVisible && visibleContracts.length > 0) {
        setSelectedContract(visibleContracts[0]);
      }
    }
  }, [userRole, visibleContracts, selectedContract]);

  // Handle user authentication / role switch
  const handleSelectUser = (user: AuthUser) => {
    setCurrentUser(user);
    setUserRole(user.role);
    setIsAuthenticated(true);
    setIsLoginModalOpen(false);
    refreshFromDatabase(false, user.role);
    showNotification(
      (isDari ? `ورود موفق با حساب: ${user.name} (${getRoleLabel(user.role)})` : `Switched user to: ${user.name} (${user.role})`)
    );
    logAuditEvent(
      'USER_LOGIN',
      `ورود موفق کاربر ${user.name} با صلاحیت ${getRoleLabel(user.role)}`
    );
  };

  // Log an audit event
  const logAuditEvent = (action: string, details: string, contractId?: string) => {
    const newLog: AuditLog = {
      id: `log-${Date.now()}`,
      contractId,
      action,
      user: currentUser ? `${currentUser.name} (${getRoleLabel(currentUser.role)})` : 'سیستم دیتابیس',
      role: currentUser?.role || 'admin',
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
      details,
      ip: '192.168.1.10',
    };
    setAuditLogs((prev) => [newLog, ...prev]);
  };

  // Handler: Save or Update contract from wizard
  const handleSaveContract = async (contract: Contract, shouldSubmit: boolean = false) => {
    if (userRole === 'finance') {
      showNotification(isDari ? 'کاربر مالی اجازه ایجاد یا ویرایش قرارداد را ندارد.' : 'Finance users cannot create or edit contracts.');
      return false;
    }
    const existingIndex = contracts.findIndex((c) => c.id === contract.id);
    const saved = existingIndex >= 0
      ? await apiService.updateContract(contract)
      : await apiService.saveContract(contract);
    if (saved !== true) {
      showNotification(
        lang === 'dari'
          ? 'ذخیره قرارداد در پایگاه داده انجام نشد. تغییرات محلی ثبت نشد.'
          : 'The contract was not saved to the database. Local changes were not applied.'
      );
      return false;
    }
    let updatedContracts: Contract[];

    if (existingIndex >= 0) {
      updatedContracts = [...contracts];
      updatedContracts[existingIndex] = contract;
      showNotification(
        lang === 'dari'
          ? shouldSubmit
            ? `بیانه خط ${contract.contractNumber} با موفقیت جهت بررسی مسولیت ارسال شد.`
            : `تغییرات بیانه خط ${contract.contractNumber} ذخیره گردید.`
          : `Contract ${contract.contractNumber} updated successfully.`
      );
      logAuditEvent(
        shouldSubmit ? 'CONTRACT_SUBMITTED' : 'CONTRACT_UPDATED',
        `بیانه خط ${contract.contractNumber} به روز رسانی گردید. حالت: ${contract.status}`,
        contract.id
      );
    } else {
      updatedContracts = [contract, ...contracts];
      showNotification(
        (isDari ? `بیانه خط جدید ${contract.contractNumber} ایجاد شد.` : `New contract ${contract.contractNumber} created.`)
      );
      logAuditEvent(
        'CONTRACT_CREATED',
        `بیانه خط جدید ${contract.contractNumber} برای پروژه ${contract.project.name} ثبت گردید.`,
        contract.id
      );
    }

    setContracts(updatedContracts);
    setSelectedContract(contract);
    setEditingContract(null);
    setPreSelectedProperty(null);

    // Update apartment status to contracted in inventory
    setProperties((prev) =>
      prev.map((p) =>
        p.serialNumber === contract.serialNumber || p.id === contract.property.id
          ? { ...p, status: 'contracted' as const }
          : p
      )
    );

    // Redirect to preview to immediately print/view official deed if submitted, or list if draft
    setCurrentTab(shouldSubmit ? 'preview' : 'list');
    return true;
  };

  // Handler: Status transition (Approve, Reject, etc.)
  const handleUpdateStatus = async (
    contractId: string,
    newStatus: ContractStatus,
    reason?: string
  ) => {
    const updated = contracts.map((c) => {
      if (c.id === contractId) {
        const isApproved = newStatus === 'approved';
        return {
          ...c,
          status: newStatus,
          rejectionReason: reason || c.rejectionReason,
          approvedBy: isApproved ? 'مسولیت عمومی خدمات املاک عطایی' : c.approvedBy,
          approvedAt: isApproved ? new Date().toISOString() : c.approvedAt,
          lockedAt: isApproved ? new Date().toISOString() : c.lockedAt,
          lockedBy: isApproved ? 'مسولیت عمومی' : c.lockedBy,
        };
      }
      return c;
    });

    setContracts(updated);
    const modified = updated.find((c) => c.id === contractId);
    if (modified) {
      setSelectedContract(modified);
      await apiService.updateContract(modified);
    }

    logAuditEvent(
      `STATUS_${newStatus.toUpperCase()}`,
      `حالت بیانه خط به ${newStatus} تغییر یافت. ${reason ? `دلیل: ${reason}` : ''}`,
      contractId
    );

    showNotification(
      (isDari ? `حالت بیانه خط با موفقیت به "${newStatus}" تغییر یافت.` : `Status updated to ${newStatus}.`)
    );
  };

  // Handler: Toggle Lock
  const handleToggleLock = async (contractId: string) => {
    const updated = contracts.map((c) => {
      if (c.id === contractId) {
        const isLocked = !!c.lockedAt;
        return {
          ...c,
          lockedAt: isLocked ? undefined : new Date().toISOString(),
          lockedBy: isLocked ? undefined : 'مسول سیستم',
        };
      }
      return c;
    });

    setContracts(updated);
    const target = updated.find((c) => c.id === contractId);
    const isNowLocked = !!target?.lockedAt;
    if (target) {
      await apiService.updateContract(target);
    }

    logAuditEvent(
      isNowLocked ? 'CONTRACT_LOCKED' : 'CONTRACT_UNLOCKED',
      isNowLocked
        ? `بیانه خط ${target?.contractNumber} توسط مسول قفل شد.`
        : `قفل ویرایش بیانه خط ${target?.contractNumber} باز شد.`,
      contractId
    );

    showNotification(
      lang === 'dari'
        ? isNowLocked
          ? 'بیانه خط قفل شد (ویرایش غیرمجاز است).'
          : 'قفل بیانه خط باز شد (ویرایش مجاز است).'
        : isNowLocked
        ? 'Contract locked.'
        : 'Contract unlocked.'
    );
  };

  // Handler: Duplicate Contract
  const handleDuplicateContract = (contract: Contract) => {
    const newNum = `AP-2026-${Math.floor(100000 + Math.random() * 900000)}`;
    const cloned: Contract = {
      ...contract,
      id: `contract-${Date.now()}`,
      contractNumber: newNum,
      serialNumber: `${contract.serialNumber}-COPY`,
      status: 'draft',
      payments: [],
      lockedAt: undefined,
      lockedBy: undefined,
      approvedAt: undefined,
      approvedBy: undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setContracts([cloned, ...contracts]);
    setSelectedContract(cloned);
    setEditingContract(cloned);
    setCurrentTab('wizard');

    logAuditEvent(
      'CONTRACT_DUPLICATED',
      `کاپی جدید با نمبر ${newNum} از بیانه خط ${contract.contractNumber} ساخته شد.`,
      cloned.id
    );

    showNotification(
      (isDari ? `کاپی جدید با نمبر ${newNum} ایجاد و آماده ویرایش است.` : `Contract duplicated as ${newNum}.`)
    );
  };

  // Handler: Open Payment Modal (Only finance user can add payment)
  const handleOpenPaymentModal = (contract: Contract) => {
    if (userRole !== 'finance') {
      showNotification(
        (t('Access_Denied_Only_Finance_use'))
      );
      return;
    }
    setPaymentTargetContract(contract);
    setIsPaymentModalOpen(true);
  };

  // Handler: Record Payment (Strict server/state-level enforcement)
  const handleRecordPayment = async (
    contractId: string,
    paymentData: Omit<Payment, 'id' | 'createdAt'>
  ) => {
    if (userRole !== 'finance') {
      showNotification(
        (t('Security_Warning_Only_Finance_'))
      );
      return;
    }

    const newPayment: Payment = {
      ...paymentData,
      id: `pay-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };

    const paymentSaved = await apiService.recordPayment(newPayment);
    if (paymentSaved !== true) {
      showNotification(
        isDari ? 'ثبت تادیه در پایگاه داده انجام نشد.' : 'Payment could not be saved to the database.'
      );
      return;
    }
    setPayments((prev) => [newPayment, ...prev]);

    const updated = contracts.map((c) => {
      if (c.id === contractId) {
        // Update installment paidAmount
        const updatedInstallments = c.installments.map((inst) => {
          if (inst.id === paymentData.installmentId) {
            const newPaid = (inst.paidAmount || 0) + paymentData.amount;
            return {
              ...inst,
              paidAmount: newPaid,
              status:
                newPaid >= inst.scheduledAmount
                  ? ('paid' as const)
                  : ('partially_paid' as const),
            };
          }
          return inst;
        });

        return {
          ...c,
          payments: [newPayment, ...c.payments],
          installments: updatedInstallments,
        };
      }
      return c;
    });

    setContracts(updated);
    const target = updated.find((c) => c.id === contractId);
    if (target) setSelectedContract(target);

    logAuditEvent(
      'PAYMENT_RECORDED',
      `رسید نمبر ${newPayment.receiptNumber} به مبلغ $${newPayment.amount.toLocaleString()} ثبت گردید.`,
      contractId
    );

    showNotification(
      (isDari ? `تادیه به مبلغ $${newPayment.amount.toLocaleString()} با موفقیت ثبت شد.` : `Payment of $${newPayment.amount.toLocaleString()} recorded.`)
    );
    if (target) {
      setPaymentReceipt({ contract: target, payment: newPayment });
    }
  };

  const handleUpdateContract = (updatedContract: Contract) => {
    setSelectedContract(updatedContract);
    setContracts((prev) => prev.map((c) => (c.id === updatedContract.id ? updatedContract : c)));
    showNotification(
      (t('Buyer_s_3x4_photo_updated_on_d'))
    );
  };

  const handleStartNewContract = () => {
    if (userRole === 'finance') {
      showNotification(isDari ? 'کاربر مالی اجازه ایجاد قرارداد را ندارد.' : 'Finance users cannot create contracts.');
      return;
    }
    setEditingContract(null);
    setPreSelectedProperty(null);
    setCurrentTab('wizard');
  };

  const handleSelectPropertyForContract = (prop: Property) => {
    if (userRole === 'finance') {
      showNotification(isDari ? 'کاربر مالی اجازه ایجاد قرارداد را ندارد.' : 'Finance users cannot create contracts.');
      return;
    }
    setPreSelectedProperty(prop);
    setEditingContract(null);
    setCurrentTab('wizard');
    showNotification(
      (isDari ? `آپارتمان ${prop.apartmentNumber} (نمبر سریال: ${prop.serialNumber}) جهت عقد بیانه خط انتخاب شد.` : `Apartment ${prop.apartmentNumber} selected for contract creation.`)
    );
  };

  if (!isAuthenticated && isPublicVerification) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <ContractVerificationModal
          isOpen={true}
          onClose={() => {
            window.history.replaceState({}, document.title, window.location.pathname);
          }}
          contractNumber={verificationTarget || publicVerificationTarget}
          allContracts={[]}
          lang={lang}
        />
      </div>
    );
  }

  return (
    <div className="app-shell min-h-screen flex flex-col text-slate-900">
      {/* Top Notification Toast */}
      {notification && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-xl border border-slate-700 flex items-center gap-2 animate-bounce">
          <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
          <span>{notification}</span>
        </div>
      )}

      {/* Mandatory Initial Login Screen Gate */}
      {!isAuthenticated ? (
        <div className="fixed inset-0 z-50 bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 flex items-center justify-center p-4">
          <LoginModal
            isOpen={true}
            onClose={() => {}}
            currentUser={currentUser}
            onSelectUser={handleSelectUser}
            systemUsers={systemUsers}
            lang={lang}
          />
        </div>
      ) : null}

      {/* Global Header */}
      <Header
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        currentUser={currentUser}
        onOpenLoginModal={() => setIsAuthenticated(false)}
        onOpenAddUserModal={() => setIsAddUserModalOpen(true)}
        onLogout={async () => {
          await apiService.logout();
          setCurrentUser(null);
          setIsAuthenticated(false);
          showNotification(isDari ? 'با موفقیت از سیستم خارج شدید.' : 'Successfully logged out.');
        }}
        onEditProfile={() => {
          showNotification(isDari ? 'تنظیمات پروفایل کاربری از طریق مدیر سیستم قابل ویرایش است.' : 'Profile settings are managed by the system administrator.');
        }}
        onRestrictedTabClick={(tabName) => {
          showNotification(
            (t('This_section_requires_Administ'))
          );
          setIsLoginModalOpen(true);
        }}
        lang={lang}
        setLang={setLang}
        onNewContract={handleStartNewContract}
        onVerifyClick={() => {
          setVerificationTarget(selectedContract?.contractNumber || '');
          setIsVerificationModalOpen(true);
        }}
        activeContractNumber={selectedContract?.contractNumber}
        totalContractsCount={visibleContracts.length}
      />

      {/* Main App Container */}
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1">
        {/* Database Status & Sync Ribbon */}
        <div className="mb-5 bg-white border border-slate-200 rounded-xl px-4 py-2.5 shadow-2xs flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5 font-bold text-slate-800">
              <Database className="w-4 h-4 text-emerald-700" />
              <span>پایگاه داده MySQL:</span>
            </div>
            {isDbLoading ? (
              <span className="inline-flex items-center gap-1 text-slate-500 font-medium">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                در حال همگام‌سازی با پایگاه داده...
              </span>
            ) : dbError ? (
              <span className="inline-flex items-center gap-1 text-rose-600 font-semibold">
                <AlertTriangle className="w-3.5 h-3.5" />
                {dbError}
              </span>
            ) : (
              <span className="inline-flex items-center gap-2 text-slate-600 font-medium">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>متصل ({contracts.length} بیانه خط، {projects.length} پروژه، {properties.length} واحد اپارتمان)</span>
                {lastSyncTime && (
                  <span className="text-[11px] text-slate-400">| آخرین بروزرسانی: {lastSyncTime}</span>
                )}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleAutoSetupDatabase}
              disabled={isSettingUpDb || isDbLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-purple-300 bg-purple-50 hover:bg-purple-100 hover:border-purple-400 text-purple-900 font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50 shadow-2xs"
              title="ایجاد خودکار تمام ۷ جدول همراه با ستون‌ها، ایندکس‌ها و ردیف‌های پیش‌فرض"
            >
              <Sparkles className={`w-3.5 h-3.5 ${isSettingUpDb ? 'animate-spin text-purple-700' : 'text-purple-600'}`} />
              <span>{isSettingUpDb ? (isDari ? 'در حال ساخت خودکار جداول...' : 'Creating Tables...') : (isDari ? 'ساخت خودکار جداول و ستون‌ها' : 'Auto-Setup Tables & Rows')}</span>
            </button>

            <button
              type="button"
              onClick={() => refreshFromDatabase(true)}
              disabled={isDbLoading || isSettingUpDb}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-800 text-slate-700 font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50"
              title="فراخوانی مجدد اطلاعات از دیتابیس MySQL"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isDbLoading ? 'animate-spin text-emerald-600' : 'text-slate-500'}`} />
              <span>همگام‌سازی از پایگاه داده (Sync)</span>
            </button>
          </div>
        </div>

        {/* Tab 0: Inventory / Admin Project & Apartment Listing */}
        {currentTab === 'inventory' && (
          <ProjectApartmentManager
            projects={projects}
            properties={properties}
            contracts={contracts}
            payments={payments}
            onAddProject={async (newProj) => {
              const saved = await apiService.saveProject(newProj);
              if (saved !== true) {
                showNotification(
                  isDari
                    ? '????? ????? ???. ??????? ?????? ????? ???.'
                    : 'The project could not be saved. Please review the form and retry.'
                );
                return false;
              }

              const fetchedProjects = await apiService.fetchProjects();
              setProjects(
                fetchedProjects && Array.isArray(fetchedProjects)
                  ? fetchedProjects
                  : (prev) => [newProj, ...prev]
              );
              showNotification(
                isDari
                  ? `????? "${newProj.name}" ?? ??????? ??? ??.`
                  : `Project "${newProj.name}" saved to the database.`
              );
              logAuditEvent(
                'PROJECT_CREATED',
                `????? ${newProj.name} (${newProj.code}) ?? ??????? ??? ?????.`
              );
              return true;
            }}
            onAddProperty={async (newProp) => {
              const saved = await apiService.saveProperty(newProp);
              if (saved !== true) {
                showNotification(
                  isDari ? 'ذخیره آپارتمان در پایگاه داده انجام نشد.' : 'The apartment was not saved to the database.'
                );
                return;
              }
              const fetched = await apiService.fetchProperties();
              if (fetched && Array.isArray(fetched)) {
                setProperties(fetched);
              } else {
                setProperties((prev) => [newProp, ...prev]);
              }
              showNotification(
                (isDari ? `آپارتمان با نمبر سریال ${newProp.serialNumber} در دیتابیس ذخیره شد.` : `Apartment ${newProp.serialNumber} saved to database.`)
              );
              logAuditEvent(
                'APARTMENT_CREATED',
                `واحد ${newProp.apartmentNumber} با سریال ${newProp.serialNumber} در دیتابیس ثبت شد.`
              );
            }}
            onUpdateProperty={async (updatedProp) => {
              const saved = await apiService.updateProperty(updatedProp);
              if (saved !== true) {
                showNotification(
                  isDari ? 'به‌روزرسانی آپارتمان در پایگاه داده انجام نشد.' : 'The apartment was not updated in the database.'
                );
                return;
              }
              setProperties((prev) => prev.map((p) => (p.id === updatedProp.id ? updatedProp : p)));
              showNotification((t('Apartment_updated')));
            }}
            onSelectPropertyForContract={handleSelectPropertyForContract}
            userRole={userRole}
            onOpenLoginModal={() => setIsLoginModalOpen(true)}
            lang={lang}
          />
        )}

        {/* Tab 1: Contracts List - Normal users only see their own contracts */}
        {currentTab === 'list' && (
          <ContractList
            contracts={visibleContracts}
            userRole={userRole}
            currentUser={currentUser}
            lang={lang}
            onSelectContract={(contract) => {
              setSelectedContract(contract);
              setCurrentTab('preview');
            }}
            onEditContract={(contract) => {
              if (userRole === 'finance') return;
              setSelectedContract(contract);
              setEditingContract(contract);
              setCurrentTab('wizard');
            }}
            onPrintContract={(contract) => {
              setSelectedContract(contract);
              setCurrentTab('preview');
            }}
            onOpenPaymentModal={handleOpenPaymentModal}
            onUpdateStatus={handleUpdateStatus}
            onToggleLock={handleToggleLock}
            onDuplicateContract={handleDuplicateContract}
            onVerifyContract={(contract) => {
              setVerificationTarget(contract.contractNumber);
              setIsVerificationModalOpen(true);
            }}
          />
        )}

        {/* Tab 2: Contract Wizard / Builder */}
        {currentTab === 'wizard' && (
          userRole === 'finance' ? null : <ContractWizard
            initialContract={editingContract}
            projects={projects}
            properties={properties}
            preSelectedProperty={preSelectedProperty}
            onSaveContract={handleSaveContract}
            onCancel={() => {
              setEditingContract(null);
              setPreSelectedProperty(null);
              setCurrentTab('list');
            }}
            lang={lang}
            userRole={userRole}
            currentUser={currentUser}
          />
        )}

        {/* Tab 3: Official Printable Contract View */}
        {currentTab === 'preview' && (
          <ContractPrintView
            contract={selectedContract}
            onBack={() => setCurrentTab('list')}
            lang={lang}
            onUpdateContract={handleUpdateContract}
            allContracts={contracts}
            userRole={userRole}
          />
        )}

        {/* Tab 4: Payments & Installment Ledger - Strictly only Finance & Admin users */}
        {currentTab === 'payments' && (
          userRole === 'admin' || userRole === 'finance' ? (
            <PaymentView
              contracts={contracts}
              onOpenPaymentModal={handleOpenPaymentModal}
              onPrintPayment={(contract, payment) => setPaymentReceipt({ contract, payment })}
              lang={lang}
              userRole={userRole}
            />
          ) : (
            <div className="bg-white p-8 sm:p-12 rounded-2xl border border-rose-200 text-center space-y-4 max-w-lg mx-auto my-12 shadow-sm">
              <div className="w-14 h-14 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center mx-auto shadow-xs">
                <Lock className="w-7 h-7" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-base">
                  {(t('Access_Restricted'))}
                </h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  {(t('Installment_Payment_ledger_is_'))}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCurrentTab('list')}
                className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl cursor-pointer shadow-xs transition-all"
              >
                {(t('Back_to_My_Contracts'))}
              </button>
            </div>
          )
        )}

        {/* Tab 5: Immutable Audit Log */}
        {currentTab === 'audit' && <AuditView logs={auditLogs} lang={lang} />}

        {/* Tab 6: Developer Onboarding & API Guide */}
        {currentTab === 'dev' && <DeveloperGuide lang={lang} />}

      </main>

      {/* Payment Modal */}
      {paymentTargetContract && (
        <PaymentModal
          contract={paymentTargetContract}
          isOpen={isPaymentModalOpen}
          onClose={() => {
            setIsPaymentModalOpen(false);
            setPaymentTargetContract(null);
          }}
          onRecordPayment={handleRecordPayment}
          lang={lang}
          currentUser={currentUser}
          userRole={userRole}
        />
      )}

      {paymentReceipt && (
        <PaymentReceipt
          contract={paymentReceipt.contract}
          payment={paymentReceipt.payment}
          lang={lang}
          onClose={() => setPaymentReceipt(null)}
        />
      )}

      {/* Global Contract Authenticity Verification Modal */}
      <ContractVerificationModal
        isOpen={isVerificationModalOpen}
        onClose={() => setIsVerificationModalOpen(false)}
        contractNumber={verificationTarget}
        allContracts={contracts}
        onOpenContract={(contract) => {
          setSelectedContract(contract);
          setCurrentTab('preview');
          setIsVerificationModalOpen(false);
        }}
        lang={lang}
      />

      {/* Role-Based Login / Account Switcher Modal */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        currentUser={currentUser}
        onSelectUser={handleSelectUser}
        systemUsers={systemUsers}
        lang={lang}
      />

      {/* Admin Add New User Modal */}
      <AddUserModal
        isOpen={isAddUserModalOpen}
        onClose={() => setIsAddUserModalOpen(false)}
        onAddUser={handleAddNewUser}
        lang={lang}
      />

      {/* Database Automated Setup Result Modal */}
      {setupResultModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-lg w-full p-6 text-slate-800 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${setupResultModal.success ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                  {setupResultModal.success ? <CheckCircle2 className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {isDari ? 'نتیجه ساخت خودکار جداول دیتابیس' : 'Database Auto-Setup Report'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {setupResultModal.database ? `دیتابیس: ${setupResultModal.database}` : 'MySQL Database Engine'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSetupResultModal(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className={`p-3.5 rounded-xl text-xs leading-relaxed ${setupResultModal.success ? 'bg-emerald-50 border border-emerald-200 text-emerald-900' : 'bg-rose-50 border border-rose-200 text-rose-900'}`}>
              {setupResultModal.message}
            </div>

            {setupResultModal.tables && setupResultModal.tables.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-700">
                  {isDari ? 'جداول، ستون‌ها و ردیف‌های ایجادشده در MySQL:' : 'Tables, Columns & Rows Created in MySQL:'}
                </h4>
                <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100 text-xs">
                  {setupResultModal.tables.map((t) => (
                    <div key={t.table} className="flex items-center justify-between px-3.5 py-2.5 hover:bg-slate-50">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span className="font-mono font-bold text-slate-800">{t.table}</span>
                      </div>
                      <div className="flex items-center gap-3 text-slate-500 text-[11px]">
                        <span className="bg-slate-100 px-2 py-0.5 rounded-md font-medium text-slate-700">
                          {t.columns} ستون (Columns)
                        </span>
                        <span className="bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-md font-bold">
                          {t.rows} ردیف (Rows)
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setSetupResultModal(null);
                  refreshFromDatabase(true);
                }}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer shadow-xs"
              >
                {isDari ? 'تأیید و همگام‌سازی اپلیکیشن' : 'Confirm & Sync App'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="no-print bg-white border-t border-slate-200 py-4 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            © 2026 Attaie Properties (خدمات املاک عطایی) - کلیه حقوق قانونی و شرعی محفوظ است.
          </span>
          <span className="font-mono text-slate-400">
            Target: cPanel + PHP 8.2 + MySQL InnoDB + mPDF Engine
          </span>
        </div>
      </footer>
    </div>
  );
}
