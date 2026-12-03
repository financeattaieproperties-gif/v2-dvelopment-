import React, { useEffect, useState } from 'react';
import { CalendarClock, CircleCheck, Clock3, FileCheck2, Receipt, Wallet } from 'lucide-react';
import { contractPaymentSummary, receiptSummary } from '../../../../packages/staff-contracts/documents.mjs';
import './staff-documents.css';
import { buildFinanceMetrics, formatFinanceAmount } from '../financeMetrics';
import type {
  FinanceDeposit,
  HrContract,
  Role,
} from '../../../../packages/staff-contracts/types';

export interface FinanceWorkspaceProps {
  contracts: HrContract[];
  deposits: FinanceDeposit[];
  actorRole: Role;
  lang?: 'en' | 'fa';
  onManageDeposit: (payload: {
    action: 'draft' | 'approve' | 'return' | 'reverse';
    contractId: number;
    installmentId: number;
    depositId?: number;
    amount?: number;
    paymentMethod?: 'Cash' | 'Bank Transfer' | 'Cheque';
    receiptNumber?: string;
    notes?: string;
    reason?: string;
    version?: number;
    paymentDate?: string;
  }) => Promise<unknown>;
  onNotice: (msg: string) => void;
  onError: (err: string) => void;
}

function financeLabel(value: string, lang: 'en' | 'fa'): string {
  const labels: Record<string, [string, string]> = {
    pending: ['Pending', 'در انتظار'],
    partially_paid: ['Partially paid', 'بخشی پرداخت شده'],
    paid: ['Paid', 'پرداخت شده'],
    overdue: ['Overdue', 'معوقه'],
    draft: ['Draft', 'پیش‌نویس'],
    posted: ['Posted', 'ثبت شده'],
    returned: ['Returned', 'مسترد شده'],
    reversed: ['Reversed', 'برگشت داده شده'],
    'Cash': ['Cash', 'نقد'],
    'Bank Transfer': ['Bank transfer', 'انتقال بانکی'],
    'Cheque': ['Cheque', 'چک'],
  };
  return labels[value]?.[lang === 'fa' ? 1 : 0] || value;
}

export function FinanceWorkspace({
  contracts,
  deposits,
  actorRole,
  lang = 'en',
  onManageDeposit,
  onNotice,
  onError,
}: FinanceWorkspaceProps) {
  const canDraft = actorRole === 'finance_manager';
  const canApprove = actorRole === 'finance_manager';
  const t = (en: string, fa: string) => lang === 'fa' ? fa : en;
  const [busy, setBusy] = useState(false);
  const [summaryCurrency, setSummaryCurrency] = useState<'USD' | 'AFN'>(contracts[0]?.currency || deposits[0]?.currency || 'USD');
  const money = (amount: number, currency = summaryCurrency) => formatFinanceAmount(amount, currency, lang);
  const [receipt, setReceipt] = useState<FinanceDeposit | null>(null);
  const [paymentDate, setPaymentDate] = useState(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kabul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()));

  const [selectedContractId, setSelectedContractId] = useState<number>(
    contracts[0]?.id || 1
  );
  const selectedContract =
    contracts.find((c) => c.id === selectedContractId) || contracts[0];
  const [selectedInstallmentId, setSelectedInstallmentId] = useState<number>(
    selectedContract?.installments.find((i) => i.status !== 'paid')?.id ||
      selectedContract?.installments[0]?.id ||
      1
  );

  const [amount, setAmount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<
    'Cash' | 'Bank Transfer' | 'Cheque'
  >('Cash');
  const [receiptNumber, setReceiptNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [reversalReasons, setReversalReasons] = useState<Record<number, string>>({});

  const summary = selectedContract ? contractPaymentSummary(selectedContract, deposits.filter((deposit) => deposit.currency === selectedContract.currency)) : null;
  const selectedDeposits = deposits.filter(d => d.contractId === selectedContract?.id);
  const draftCount = selectedDeposits.filter((d) => d.status === 'draft').length;
  const selectedPostedCount = selectedDeposits.filter((deposit) => deposit.status === 'posted').length;

  // Dashboard 6 KPI aggregates
  const metrics = buildFinanceMetrics(contracts, deposits, summaryCurrency);
  const { postedDeposits, collectedTotal, pendingDeposits, pendingTotal, overdueInstallments, overdueTotal } = metrics;
  const issuedContractsCount = metrics.issuedContracts.length;

  // Build 6-month cashflow series (Scheduled var(--ap-primary) vs Collected var(--ap-positive))
  const monthlyCashflow = metrics.monthlyCashflow.map((month) => ({
    ...month,
    label: new Date(`${month.key}-01T12:00:00Z`).toLocaleString(lang === 'fa' ? 'fa-AF-u-ca-gregory-nu-latn' : 'en-US', { month: 'short', timeZone: 'Asia/Kabul' }),
  }));
  const cashflowMax = Math.max(
    1,
    ...monthlyCashflow.flatMap((m) => [m.scheduled, m.collected])
  );
  const chartW = 560;
  const chartH = 148;
  const padL = 12;
  const padR = 12;
  const padT = 14;
  const padB = 24;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;
  const toX = (idx: number) => padL + (idx / Math.max(1, monthlyCashflow.length - 1)) * plotW;
  const toY = (val: number) => padT + plotH - (val / cashflowMax) * plotH;
  const scheduledPts = monthlyCashflow.map((m, i) => `${toX(i).toFixed(1)},${toY(m.scheduled).toFixed(1)}`);
  const collectedPts = monthlyCashflow.map((m, i) => `${toX(i).toFixed(1)},${toY(m.collected).toFixed(1)}`);
  const scheduledArea = `M ${toX(0).toFixed(1)},${(padT + plotH).toFixed(1)} L ${scheduledPts.join(' L ')} L ${toX(monthlyCashflow.length - 1).toFixed(1)},${(padT + plotH).toFixed(1)} Z`;
  const collectedArea = `M ${toX(0).toFixed(1)},${(padT + plotH).toFixed(1)} L ${collectedPts.join(' L ')} L ${toX(monthlyCashflow.length - 1).toFixed(1)},${(padT + plotH).toFixed(1)} Z`;

  const kpiCards = [
    {
      key: 'issued',
      icon: FileCheck2,
      label: t('Issued contracts', 'قراردادهای صادرشده'),
      value: issuedContractsCount.toLocaleString(),
      delta: `${metrics.currencyContracts.length} ${t('total', 'مجموع')}`,
      deltaBg: 'var(--ap-canvas)',
      deltaColor: 'var(--ap-muted)',

    },
    {
      key: 'collected',
      icon: Wallet,
      label: t('Collected deposits', 'سپرده\u200cهای وصول\u200cشده'),
      value: money(collectedTotal),
      delta: `${postedDeposits.length} ${t('posted', 'ثبت شده')}`,
      deltaBg: 'var(--ap-canvas)',
      deltaColor: 'var(--ap-muted)',

    },
    {
      key: 'pending',
      icon: Clock3,
      label: t('Pending approvals', 'در انتظار تأیید'),
      value: pendingDeposits.length.toLocaleString(),
      delta: money(pendingTotal),
      deltaBg: 'var(--ap-canvas)',
      deltaColor: 'var(--ap-muted)',

    },
    {
      key: 'overdue',
      icon: CalendarClock,
      label: t('Overdue', 'معوقه'),
      value: overdueInstallments.length.toLocaleString(),
      delta: overdueInstallments.length > 0 ? money(overdueTotal) : t('None recorded', 'ثبت نشده'),
      deltaBg: overdueInstallments.length > 0 ? '#FEF2F2' : 'var(--ap-canvas)',
      deltaColor: overdueInstallments.length > 0 ? '#B91C1C' : 'var(--ap-muted)',

    },
  ];
  useEffect(() => {
    if (selectedContract && !selectedContract.installments.some(i => i.id === selectedInstallmentId))
      setSelectedInstallmentId(selectedContract.installments.find(i => i.status !== 'paid')?.id || selectedContract.installments[0]?.id || 0);
  }, [selectedContract, selectedInstallmentId]);

  const handleDraftSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedContract) return;
    setBusy(true);
    try {
      await onManageDeposit({
        action: 'draft',
        contractId: selectedContract.id,
        installmentId: selectedInstallmentId,
        amount: Number(amount),
        paymentMethod,
        receiptNumber,
        notes,
        paymentDate,
      });
      onNotice(
        `${t('Deposit submitted for Finance Manager approval', 'سپرده برای تأیید مدیر مالی ارسال شد')}: ${receiptNumber} — ${money(Number(amount), selectedContract.currency)}`
      );
      setAmount(0); setReceiptNumber(''); setNotes('');
    } catch (err) {
      onError((err as Error).message);
    } finally { setBusy(false); }
  };

  const handleDepositAction = async (
    dep: FinanceDeposit,
    action: 'approve' | 'return' | 'reverse'
  ) => {
    setBusy(true);
    try {
      const reason = reversalReasons[dep.id] || '';
      await onManageDeposit({
        action,
        contractId: dep.contractId,
        installmentId: dep.installmentId,
        depositId: dep.id,
        reason,
        version: dep.version,
      });
      onNotice(`${t('Deposit updated', 'سپرده به‌روز شد')}: ${dep.receiptNumber}`);
    } catch (err) {
      onError((err as Error).message);
    } finally { setBusy(false); }
  };

  return (
    <section
      className="panel"
      data-testid="finance-workspace"
      dir={lang === 'fa' ? 'rtl' : 'ltr'}
      style={{ background: 'var(--ap-canvas)', border: '1px solid var(--ap-border)', borderRadius: 10 }}
    >
      <div className="panel-heading" style={{ borderBottom: '1px solid var(--ap-border)', paddingBottom: 14, marginBottom: 16 }}>
        <div>
          <p className="eyebrow" style={{ color: 'var(--ap-muted)', fontSize: 12, fontWeight: 600, letterSpacing: 0, textTransform: 'none' }}>
            {t('Finance department', 'بخش مالی')} · {canApprove ? t('Approvals and ledger', 'تأییدها و دفتر حساب') : t('Read-only ledger', 'دفتر حساب فقط خواندنی')}
          </p>
          <h2 className="staff-section-title" style={{ color: 'var(--ap-ink)', marginTop: 2 }}><Wallet size={22} aria-hidden="true" />{t('Installment and payment tracker','پیگیری اقساط و پرداخت‌ها')}</h2>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <span
            className="badge active"
            style={{ background: 'var(--ap-primary-soft)', color: 'var(--staff-link)', borderRadius: 999, padding: '3px 10px', fontSize: 12, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}
          >
            <FileCheck2 size={14} aria-hidden="true" />{t('Contracts','قراردادها')}: {contracts.length}
          </span>
          <span
            className="badge closed"
            style={{ background: selectedPostedCount > 0 ? 'var(--ap-positive-soft)' : 'var(--ap-canvas)', color: selectedPostedCount > 0 ? 'var(--staff-positive-text)' : 'var(--ap-muted)', borderRadius: 999, padding: '3px 10px', fontSize: 12, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}
          >
            <CircleCheck size={14} aria-hidden="true" />{t('Posted receipts','رسیدهای ثبت‌شده')}: {selectedPostedCount}
          </span>
          <span
            className="badge pending"
            style={{ background: 'var(--ap-canvas)', color: 'var(--ap-muted)', borderRadius: 999, padding: '3px 10px', fontSize: 12, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}
          >
            <Receipt size={14} aria-hidden="true" />{t('Draft deposits', 'سپرده‌های پیش‌نویس')}: {draftCount}
          </span>
        </div>
      </div>

      <div className="finance-summary-controls">
        <label htmlFor="finance-summary-currency">{t('Summary currency', 'واحد پول خلاصه')}</label>
        <select id="finance-summary-currency" data-testid="finance-summary-currency" value={summaryCurrency} onChange={(event) => setSummaryCurrency(event.target.value as 'USD' | 'AFN')}>
          <option value="USD">USD</option>
          <option value="AFN">AFN</option>
        </select>
        <p>{t('Applies to summary totals and cashflow only. Currencies are not converted.', 'فقط برای مجموع خلاصه و جریان نقدی است. واحدهای پول تبدیل نمی‌شوند.')}</p>
      </div>
      <p className="metric-snapshot-note">{t('Current records; historical snapshots are not available', 'اطلاعات فعلی؛ تاریخچهٔ آمار ذخیره نشده است')}</p>
      {/* Dashboard 6: 4 KPI Cards with inline SVG sparklines + delta pills */}
      <div
        data-testid="finance-kpi-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))',
          gap: 12,
          marginBottom: 16,
        }}
      >
        {kpiCards.map((kpi) => (
          <article
            key={kpi.key}
            style={{
              background: '#FFFFFF',
              border: '1px solid var(--ap-border)',
              borderRadius: 10,
              padding: '12px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span className="staff-inline-label" style={{ color: 'var(--ap-muted)', fontSize: 12, fontWeight: 600, textTransform: 'none', letterSpacing: 0 }}>
                <kpi.icon size={18} aria-hidden="true" />
                {kpi.label}
              </span>
              <span
                style={{
                  background: kpi.deltaBg,
                  color: kpi.deltaColor,
                  fontSize: 12,
                  fontWeight: 600,
                  padding: '2px 7px',
                  borderRadius: 999,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {kpi.delta}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 8 }}>
              <strong style={{ color: 'var(--ap-ink)', fontSize: 22, lineHeight: 1.1, fontVariantNumeric: 'tabular-nums' }}>
                {kpi.value}
              </strong>
              <span className="metric-history-note">{t('History unavailable', 'تاریخچه موجود نیست')}</span>
            </div>
          </article>
        ))}
      </div>

      {/* Monthly Cashflow SVG Area Chart (var(--ap-primary) Scheduled / var(--ap-positive) Collected) */}
      <div
        data-testid="finance-cashflow-chart"
        style={{
          background: '#FFFFFF',
          border: '1px solid var(--ap-border)',
          borderRadius: 10,
          padding: 14,
          marginBottom: 16,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
          <div>
            <span style={{ fontSize: 12, fontWeight: 600, textTransform: 'none', letterSpacing: 0, color: 'var(--ap-muted)' }}>
              {t('Monthly Cashflow (6 Months)', 'جریان نقدی ماهانه (۶ ماه)')}
            </span>
            <p className="metric-snapshot-note">
              <bdi dir="ltr">{monthlyCashflow[0].key} – {monthlyCashflow[monthlyCashflow.length - 1].key}</bdi>
              {' · '}<bdi dir="ltr">{summaryCurrency}</bdi>
            </p>
          </div>
          <div style={{ display: 'flex', gap: 12, fontSize: 12, fontWeight: 600 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--staff-link)' }}>
              <span style={{ width: 8, height: 8, borderRadius: 999, background: 'var(--ap-primary)', display: 'inline-block' }} />
              {t('Scheduled', 'برنامه‌ریزی‌شده')}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--staff-positive-text)' }}>
              <span style={{ width: 8, height: 8, borderRadius: 999, background: 'var(--ap-positive)', display: 'inline-block' }} />
              {t('Collected', 'وصول‌شده')}
            </span>
          </div>
        </div>
        <svg
          viewBox={`0 0 ${chartW} ${chartH}`}
          style={{ width: '100%', height: 150, display: 'block' }}
          role="img"
          aria-label={t('Monthly Cashflow Area Chart', 'نمودار جریان نقدی ماهانه')}
        >
          {[0.25, 0.5, 0.75, 1].map((ratio) => {
            const y = padT + plotH * (1 - ratio);
            return <line key={ratio} x1={padL} y1={y} x2={chartW - padR} y2={y} stroke="var(--ap-border)" strokeWidth="1" />;
          })}
          <line x1={padL} y1={padT + plotH} x2={chartW - padR} y2={padT + plotH} stroke="var(--ap-border)" strokeWidth="1" />
          <path d={scheduledArea} fill="var(--ap-primary-soft)" fillOpacity="0.65" />
          <polyline fill="none" stroke="var(--ap-primary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" points={scheduledPts.join(' ')} />
          <path d={collectedArea} fill="var(--ap-positive-soft)" fillOpacity="0.7" />
          <polyline fill="none" stroke="var(--ap-positive)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" points={collectedPts.join(' ')} />
          {monthlyCashflow.map((m, i) => (
            <g key={m.key}>
              <circle cx={toX(i)} cy={toY(m.scheduled)} r="3" fill="var(--ap-primary)" />
              <circle cx={toX(i)} cy={toY(m.collected)} r="3" fill="var(--ap-positive)" />
              <text
                x={toX(i)}
                y={chartH - 6}
                textAnchor="middle"
                fill="var(--ap-muted)"
                fontSize="12"
                fontWeight="600"
              >
                {m.label}
              </text>
            </g>
          ))}
        </svg>
      </div>

      {!contracts.length && <p style={{ color: 'var(--ap-muted)' }}>{t('Contracts and installments issued by HR will appear here.','قراردادها و اقساط صادرشده توسط منابع بشری اینجا نمایش داده می‌شود.')}</p>}
      {selectedContract && summary && <>
        <label className="field">{t('Select agreement','انتخاب قرارداد')}<select data-testid="finance-contract-selector" value={selectedContract.id} onChange={e => setSelectedContractId(Number(e.target.value))}>
          {contracts.map(c => <option key={c.id} value={c.id}>{c.contractSerial} — {c.buyers.map(b => b.name).join(', ')} ({c.apartmentNumber})</option>)}
        </select></label>
        <div className="finance-summary">
          <article style={{ background: '#FFFFFF', border: '1px solid var(--ap-border)', borderRadius: 10 }}>
            <span style={{ color: 'var(--ap-muted)' }}>{t('Agreement value','ارزش قرارداد')}</span>
            <strong style={{ color: 'var(--ap-ink)', fontVariantNumeric: 'tabular-nums' }}>{summary.total.toLocaleString()} {summary.currency}</strong>
          </article>
          <article style={{ background: '#FFFFFF', border: '1px solid var(--ap-border)', borderRadius: 10 }}>
            <span style={{ color: 'var(--ap-muted)' }}>{t('Total paid','مجموع پرداخت‌شده')}</span>
            <strong style={{ color: 'var(--staff-positive-text)', fontVariantNumeric: 'tabular-nums' }}>{summary.paid.toLocaleString()} {summary.currency}</strong>
          </article>
          <article style={{ background: '#FFFFFF', border: '1px solid var(--ap-border)', borderRadius: 10 }}>
            <span style={{ color: 'var(--ap-muted)' }}>{t('Remaining balance','باقی‌مانده')}</span>
            <strong style={{ color: 'var(--ap-ink)', fontVariantNumeric: 'tabular-nums' }}>{summary.remaining.toLocaleString()} {summary.currency}</strong>
          </article>
        </div>
        <label style={{ color: 'var(--ap-muted)', fontVariantNumeric: 'tabular-nums' }}>{t('Payment progress','پیشرفت پرداخت')} {summary.progress}%<progress className="finance-progress" value={summary.progress} max={100}/></label>
      </>}

      {/* Draft Customer Deposit Form (Finance Manager) */}
      {canDraft && selectedContract && (
        <form
          className="panel"
          style={{ marginTop: 14, marginBottom: 18, background: '#FFFFFF', border: '1px solid var(--ap-border)', borderRadius: 10 }}
          onSubmit={handleDraftSubmit}
          data-testid="finance-draft-deposit-form"
        >
          <h3 style={{ marginTop: 0, color: 'var(--ap-ink)' }}>
            {t('Record received payment','ثبت پرداخت دریافتی')}
          </h3>
          <div className="form-grid">
            <div className="field">
              <label>{t('Select agreement', 'انتخاب قرارداد')}</label>
              <select
                value={selectedContract.id}
                onChange={(e) => {
                  const nextId = Number(e.target.value);
                  setSelectedContractId(nextId);
                  const nextC = contracts.find((c) => c.id === nextId);
                  if (nextC?.installments[0]) {
                    setSelectedInstallmentId(nextC.installments[0].id);
                  }
                }}
              >
                {contracts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.contractSerial} — {c.buyers.map((b) => b.name).join(', ')} ({c.projectName} {c.apartmentNumber})
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>{t('Target installment', 'قسط مورد نظر')}</label>
              <select
                value={selectedInstallmentId}
                onChange={(e) => setSelectedInstallmentId(Number(e.target.value))}
              >
                {selectedContract.installments.map((inst) => (
                  <option key={inst.id} value={inst.id}>
                    #{inst.number} {inst.description} ({t('Scheduled', 'برنامه‌ریزی شده')}: {money(inst.scheduledAmount, selectedContract.currency)} • {t('Paid', 'پرداخت شده')}: {money(inst.paidAmount, selectedContract.currency)} • {financeLabel(inst.status, lang)})
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>{t('Deposit amount', 'مبلغ سپرده')} ({selectedContract.currency})</label>
              <input
                type="number"
                min={0.01}
                step="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
              />
            </div>
            <div className="field">
              <label>{t('Payment method', 'روش پرداخت')}</label>
              <select
                value={paymentMethod}
                onChange={(e) =>
                  setPaymentMethod(e.target.value as 'Cash' | 'Bank Transfer' | 'Cheque')
                }
              >
                <option value="Cash">{financeLabel('Cash', lang)}</option>
                <option value="Bank Transfer">{financeLabel('Bank Transfer', lang)}</option>
                <option value="Cheque">{financeLabel('Cheque', lang)}</option>
              </select>
            </div>
            <div className="field">
              <label>{t('Official receipt number', 'شماره رسمی رسید')}</label>
              <input
                value={receiptNumber}
                required
                onChange={(e) => setReceiptNumber(e.target.value)}
              />
            </div>
            <label className="field">{t('Payment date','تاریخ پرداخت')}<input type="date" required value={paymentDate} onChange={e => setPaymentDate(e.target.value)}/></label>
            <div className="field">
              <label>{t('Deposit verification notes', 'یادداشت‌های بررسی سپرده')}</label>
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>
          <div className="modal-actions" style={{ marginTop: 12 }}>
            <button
              type="submit"
              className="button"
              data-testid="submit-draft-deposit-btn"
              style={{ background: 'var(--ap-primary)', color: 'var(--ap-on-primary, #FFFFFF)', border: '1px solid var(--ap-primary)', borderRadius: 8 }}
              disabled={busy}
            >
              <Receipt size={17} aria-hidden="true" />{busy ? t('Saving…','در حال ذخیره…') : t('Save payment draft','ذخیره پیش‌نویس پرداخت')}
            </button>
          </div>
        </form>
      )}

      {/* Contract Installment Schedules */}
      <h3 style={{ marginTop: 14, marginBottom: 8, color: 'var(--ap-ink)', fontSize: 15 }}>
        {t('Active HR contract installment schedules', 'جدول اقساط قراردادهای فعال منابع بشری')} ({contracts.length})
      </h3>
      <div
        className="table-scroll"
        style={{
          marginBottom: 18,
          background: '#FFFFFF',
          border: '1px solid var(--ap-border)',
          borderRadius: 10,
          overflowX: 'auto',
        }}
      >
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--ap-border)', background: 'var(--ap-canvas)' }}>
              <th style={{ color: 'var(--ap-muted)', fontSize: 12, fontWeight: 600, textTransform: 'none', letterSpacing: 0 }}>{t('Contract', 'قرارداد')}</th>
              <th style={{ color: 'var(--ap-muted)', fontSize: 12, fontWeight: 600, textTransform: 'none', letterSpacing: 0 }}>{t('Buyer', 'خریدار')}</th>
              <th style={{ color: 'var(--ap-muted)', fontSize: 12, fontWeight: 600, textTransform: 'none', letterSpacing: 0 }}>{t('Installment', 'قسط')}</th>
              <th style={{ color: 'var(--ap-muted)', fontSize: 12, fontWeight: 600, textTransform: 'none', letterSpacing: 0 }}>{t('Due date', 'تاریخ سررسید')}</th>
              <th style={{ color: 'var(--ap-muted)', fontSize: 12, fontWeight: 600, textTransform: 'none', letterSpacing: 0 }}>{t('Scheduled', 'برنامه‌ریزی شده')}</th>
              <th style={{ color: 'var(--ap-muted)', fontSize: 12, fontWeight: 600, textTransform: 'none', letterSpacing: 0 }}>{t('Paid', 'پرداخت شده')}</th>
              <th style={{ color: 'var(--ap-muted)', fontSize: 12, fontWeight: 600, textTransform: 'none', letterSpacing: 0 }}>{t('Remaining', 'باقی‌مانده')}</th>
              <th style={{ color: 'var(--ap-muted)', fontSize: 12, fontWeight: 600, textTransform: 'none', letterSpacing: 0 }}>{t('Status', 'وضعیت')}</th>
            </tr>
          </thead>
          <tbody>
            {(selectedContract ? [selectedContract] : []).flatMap((c) =>
              c.installments.map((inst) => {
                const remaining = Math.max(0, inst.scheduledAmount - inst.paidAmount);
                const isPaid = inst.status === 'paid';
                const isOverdue = inst.status === 'overdue';
                return (
                  <tr key={`${c.id}-${inst.number}`} style={{ borderBottom: '1px solid var(--ap-border)' }}>
                    <td style={{ fontVariantNumeric: 'tabular-nums' }}>
                      <strong style={{ color: 'var(--ap-ink)' }}>{c.contractSerial}</strong>
                      <small style={{ color: 'var(--ap-muted)' }}>{c.projectName} • {c.apartmentNumber}</small>
                    </td>
                    <td style={{ color: 'var(--ap-ink)' }}>{c.buyers.map((b) => b.name).join(', ')}</td>
                    <td>
                      <strong style={{ color: 'var(--ap-ink)' }}>#{inst.number} {inst.description}</strong>{' '}
                      <span style={{ color: 'var(--ap-muted)', fontVariantNumeric: 'tabular-nums' }}>({inst.percentage}%)</span>
                    </td>
                    <td style={{ color: 'var(--ap-muted)', fontVariantNumeric: 'tabular-nums' }}>{inst.dueDate || t('Milestone', 'مرحله پروژه')}</td>
                    <td style={{ color: 'var(--ap-ink)', fontVariantNumeric: 'tabular-nums' }}>{money(inst.scheduledAmount, c.currency)}</td>
                    <td style={{ color: 'var(--staff-positive-text)', fontVariantNumeric: 'tabular-nums' }}><strong>{money(inst.paidAmount, c.currency)}</strong></td>
                    <td style={{ color: 'var(--ap-ink)', fontVariantNumeric: 'tabular-nums' }}>{money(remaining, c.currency)}</td>
                    <td>
                      <span
                        className={`badge ${inst.status}`}
                        style={{
                          background: isPaid ? 'var(--ap-positive-soft)' : isOverdue ? '#FEF2F2' : 'var(--ap-canvas)',
                          color: isPaid ? 'var(--ap-positive)' : isOverdue ? '#B91C1C' : 'var(--ap-muted)',
                          border: isOverdue ? '1px solid #FECACA' : '1px solid transparent',
                          borderRadius: 999,
                          padding: '2px 8px',
                          fontSize: 12,
                          fontWeight: 600,
                        }}
                      >
                        {financeLabel(inst.status, lang)}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Customer Deposits Ledger & Finance Manager Approval Queue */}
      <h3 style={{ marginBottom: 8, color: 'var(--ap-ink)', fontSize: 15 }}>
        {t('Customer deposits and approval ledger', 'دفتر سپرده‌های مشتریان و تأیید پرداخت‌ها')} ({deposits.length})
      </h3>
      <div
        className="table-scroll"
        data-testid="finance-deposit-ledger"
        style={{
          background: '#FFFFFF',
          border: '1px solid var(--ap-border)',
          borderRadius: 10,
          overflowX: 'auto',
        }}
      >
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--ap-border)', background: 'var(--ap-canvas)' }}>
              <th style={{ color: 'var(--ap-muted)', fontSize: 12, fontWeight: 600, textTransform: 'none', letterSpacing: 0 }}>{t('Receipt number', 'شماره رسید')}</th>
              <th style={{ color: 'var(--ap-muted)', fontSize: 12, fontWeight: 600, textTransform: 'none', letterSpacing: 0 }}>{t('Contract and installment', 'قرارداد و قسط')}</th>
              <th style={{ color: 'var(--ap-muted)', fontSize: 12, fontWeight: 600, textTransform: 'none', letterSpacing: 0 }}>{t('Customer', 'مشتری')}</th>
              <th style={{ color: 'var(--ap-muted)', fontSize: 12, fontWeight: 600, textTransform: 'none', letterSpacing: 0 }}>{t('Amount and method', 'مبلغ و روش پرداخت')}</th>
              <th style={{ color: 'var(--ap-muted)', fontSize: 12, fontWeight: 600, textTransform: 'none', letterSpacing: 0 }}>{t('Recorded / approved by', 'ثبت‌کننده / تأییدکننده')}</th>
              <th style={{ color: 'var(--ap-muted)', fontSize: 12, fontWeight: 600, textTransform: 'none', letterSpacing: 0 }}>{t('Status', 'وضعیت')}</th>
              {canApprove && <th style={{ color: 'var(--ap-muted)', fontSize: 12, fontWeight: 600, textTransform: 'none', letterSpacing: 0 }}>{t('Finance manager action', 'اقدام مدیر مالی')}</th>}
            </tr>
          </thead>
          <tbody>
            {selectedDeposits.map((dep) => {
              const isPosted = dep.status === 'posted';
              const isReversedOrReturned = dep.status === 'reversed' || dep.status === 'returned';
              return (
              <tr key={dep.id} data-testid={`deposit-row-${dep.id}`} style={{ borderBottom: '1px solid var(--ap-border)' }}>
                <td style={{ fontVariantNumeric: 'tabular-nums' }}>
                  <strong style={{ color: 'var(--ap-ink)' }}>{dep.receiptNumber}</strong>
                  <small style={{ color: 'var(--ap-muted)' }}>{dep.notes}</small>
                  {(dep.status === 'posted' || dep.status === 'reversed') && (
                    <button
                      className="button secondary"
                      type="button"
                      style={{ marginTop: 4, background: '#FFFFFF', border: '1px solid var(--ap-border)', color: 'var(--ap-ink)', borderRadius: 6 }}
                      onClick={() => setReceipt(dep)}
                    >
                      {t('Receipt','رسید')}
                    </button>
                  )}
                </td>
                <td style={{ fontVariantNumeric: 'tabular-nums' }}>
                  <strong style={{ color: 'var(--ap-ink)' }}>{dep.contractSerial}</strong>
                  <small style={{ color: 'var(--ap-muted)' }}>{t('Installment', 'قسط')} #{dep.installmentNumber}</small>
                </td>
                <td style={{ color: 'var(--ap-ink)' }}>{dep.customerName}</td>
                <td style={{ fontVariantNumeric: 'tabular-nums' }}>
                  <strong style={{ color: 'var(--ap-ink)' }}>{money(dep.amount, dep.currency)}</strong>
                  <small style={{ color: 'var(--ap-muted)' }}>{financeLabel(dep.paymentMethod, lang)}</small>
                </td>
                <td>
                  <strong style={{ color: 'var(--ap-ink)' }}>{dep.enteredBy}</strong>
                  <small style={{ color: 'var(--ap-muted)' }}>{dep.approvedBy ? `${t('Approved', 'تأیید شده')}: ${dep.approvedBy}` : t('Awaiting approval', 'در انتظار تأیید')}</small>
                </td>
                <td>
                  <span
                    className={`badge ${dep.status}`}
                    style={{
                      background: isPosted ? 'var(--ap-positive-soft)' : isReversedOrReturned ? '#FEF2F2' : 'var(--ap-canvas)',
                      color: isPosted ? 'var(--ap-positive)' : isReversedOrReturned ? '#B91C1C' : 'var(--ap-muted)',
                      border: isReversedOrReturned ? '1px solid #FECACA' : '1px solid transparent',
                      borderRadius: 999,
                      padding: '2px 8px',
                      fontSize: 12,
                      fontWeight: 600,
                    }}
                  >
                    {financeLabel(dep.status, lang)}
                  </span>
                  {dep.reversalReason && (
                    <small style={{ display: 'block', marginTop: 4, color: '#B91C1C' }}>
                      {t('Reason', 'دلیل')}: {dep.reversalReason}
                    </small>
                  )}
                </td>
                {canApprove && (
                  <td>
                    {dep.status === 'draft' && (
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="button"
                          data-testid={`approve-deposit-btn-${dep.id}`}
                          style={{ borderRadius: 6 }}
                          onClick={() => handleDepositAction(dep, 'approve')}
                          disabled={busy}
                        >
                          {t('Approve and post', 'تأیید و ثبت')}
                        </button>
                        <button
                          type="button"
                          className="button secondary"
                          style={{ background: '#FFFFFF', color: 'var(--ap-ink)', border: '1px solid var(--ap-border)', borderRadius: 6 }}
                          onClick={() => handleDepositAction(dep, 'return')}
                          disabled={busy}
                        >
                          {t('Return', 'مسترد کردن')}
                        </button>
                      </div>
                    )}
                    {dep.status === 'posted' && (
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                        <input
                          placeholder={t('Reversal reason', 'دلیل برگشت پرداخت')}
                          aria-label={t('Reversal reason','دلیل برگشت پرداخت')}
                          value={reversalReasons[dep.id] || ''}
                          onChange={(e) =>
                            setReversalReasons((prev) => ({
                              ...prev,
                              [dep.id]: e.target.value,
                            }))
                          }
                          style={{ padding: '5px 8px', border: '1px solid var(--ap-border)', borderRadius: 6, fontSize: 12, color: 'var(--ap-ink)', background: '#FFFFFF' }}
                        />
                        <button
                          type="button"
                          className="button secondary"
                          data-testid={`reverse-deposit-btn-${dep.id}`}
                          style={{ background: '#FEF2F2', color: '#B91C1C', border: '1px solid #FECACA', borderRadius: 6 }}
                          onClick={() => handleDepositAction(dep, 'reverse')}
                          disabled={busy || !reversalReasons[dep.id]?.trim()}
                        >
                          {t('Reverse posted deposit', 'برگشت دادن سپرده ثبت شده')}
                        </button>
                      </div>
                    )}
                  </td>
                )}
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {receipt && <PaymentReceipt contract={contracts.find(c => c.id === receipt.contractId)!} payment={receipt} lang={lang} onClose={() => setReceipt(null)}/>}
    </section>
  );
}

function PaymentReceipt({contract, payment, lang, onClose}: {contract:HrContract;payment:FinanceDeposit;lang:'en'|'fa';onClose:()=>void}) {
  const totals=receiptSummary(contract,payment); const t=(en:string,fa:string)=>lang==='fa'?fa:en;
  return <section className="receipt-sheet" data-testid="finance-payment-receipt" dir={lang==='fa'?'rtl':'ltr'}>
    <div className="no-print modal-actions"><button className="button" type="button" onClick={()=>window.print()}>{t('Print / Save PDF','چاپ / ذخیره PDF')}</button><button className="button secondary" type="button" onClick={onClose}>{t('Close','بستن')}</button></div>
    <h2>{t('Attaie Properties — Payment receipt','املاک عطایی — رسید پرداخت')}</h2>
    <strong>{payment.receiptNumber}</strong> <span className="badge">{financeLabel(payment.status, lang)}</span>
    <dl>
      <dt>{t('Agreement','قرارداد')}</dt><dd>{contract.contractSerial}</dd>
      <dt>{t('Buyer','خریدار')}</dt><dd>{contract.buyers.map(b=>b.name).join(', ')}</dd>
      <dt>{t('Project / apartment','پروژه / آپارتمان')}</dt><dd>{contract.projectName} / {contract.apartmentNumber}</dd>
      <dt>{t('Installment','قسط')}</dt><dd>{payment.installmentNumber}</dd>
      <dt>{t('Amount received','مبلغ دریافتی')}</dt><dd>{payment.amount.toLocaleString()} {payment.currency}</dd>
      <dt>{t('Payment date / method','تاریخ / روش پرداخت')}</dt><dd>{payment.paymentDate || payment.postedAt?.slice(0,10)} / {financeLabel(payment.paymentMethod, lang)}</dd>
      <dt>{t('Recorded by','ثبت‌کننده')}</dt><dd>{payment.enteredBy}</dd>
      {totals.historical && <><dt>{t('Paid at receipt issuance','پرداخت‌شده هنگام صدور رسید')}</dt><dd>{totals.paid?.toLocaleString()} {payment.currency}</dd>
        <dt>{t('Balance at receipt issuance','باقی‌مانده هنگام صدور رسید')}</dt><dd>{totals.remaining?.toLocaleString()} {payment.currency}</dd></>}
    </dl>
    {payment.status==='reversed'&&<p>{t('Reversed receipt','رسید برگشت‌شده')}: {payment.reversalReason}</p>}
    {!totals.historical&&<p>{t('Historical balance was not recorded for this legacy receipt.','باقی‌مانده تاریخی برای این رسید قدیمی ثبت نشده است.')}</p>}
    <p>{payment.notes}</p><p>{t('Finance signature and company seal','امضای مالی و مهر شرکت')}: __________________</p>
  </section>;
}
