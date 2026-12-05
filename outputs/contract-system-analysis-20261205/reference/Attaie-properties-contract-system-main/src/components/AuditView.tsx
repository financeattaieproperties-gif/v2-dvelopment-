import React from 'react';
import { AuditLog } from '../types';
import { History, ShieldAlert, CheckCircle2, Lock, FilePlus, DollarSign, UserCheck } from 'lucide-react';
import { useTranslation } from "../i18n";

interface AuditViewProps {
  logs: AuditLog[];
  lang: 'dari' | 'en';
}

export const AuditView: React.FC<AuditViewProps> = ({ logs, lang }) => {
  const isDari = lang === 'dari';
  const { t } = useTranslation(lang);

  const getActionIcon = (action: string) => {
    switch (action) {
      case 'CONTRACT_CREATED':
        return <FilePlus className="w-4 h-4 text-blue-600" />;
      case 'CONTRACT_APPROVED':
        return <CheckCircle2 className="w-4 h-4 text-emerald-600" />;
      case 'PAYMENT_RECORDED':
        return <DollarSign className="w-4 h-4 text-amber-600" />;
      case 'CONTRACT_LOCKED':
        return <Lock className="w-4 h-4 text-slate-700" />;
      default:
        return <History className="w-4 h-4 text-slate-500" />;
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-800 flex items-center justify-center">
            <History className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              {(t('System_Audit_Log'))}
            </h2>
            <p className="text-xs text-slate-500">
              {(t('Immutable_audit_logs_tracking_'))}
            </p>
          </div>
        </div>

        <span className="text-xs bg-slate-100 text-slate-700 px-3 py-1 rounded-lg font-mono font-bold">
          {logs.length} {(t('events_logged'))}
        </span>
      </div>

      {/* Audit Log Timeline */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="divide-y divide-slate-100">
          {logs.map((log) => (
            <div key={log.id} className="p-4 hover:bg-slate-50/70 transition-colors flex items-start gap-3">
              <div className="p-2 rounded-lg bg-slate-100 mt-0.5">
                {getActionIcon(log.action)}
              </div>
              <div className="flex-1 text-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 font-mono">{log.action}</span>
                    <span className="text-[11px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full font-medium">
                      کاربر: {log.user} ({log.role})
                    </span>
                  </div>
                  <span className="text-slate-400 font-mono text-[11px]">{log.timestamp}</span>
                </div>
                <p className="text-slate-700 mt-1 font-medium leading-relaxed">{log.details}</p>
                {log.ip && (
                  <span className="text-[10px] text-slate-400 font-mono mt-1 inline-block">
                    IP Address: {log.ip}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
