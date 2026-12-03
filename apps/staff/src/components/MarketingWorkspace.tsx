import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Camera, CircleCheck, Film, Inbox, Send, Video } from 'lucide-react';
import { readUpload } from './readUpload';
import type {
  DirectMarketingSubmissionInput,
  MarketingProductionEntry,
  Role,
  StaffUser,
  SubmissionPost,
} from '../../../../packages/staff-contracts/types';

export interface MarketingWorkspaceProps {
  entries: MarketingProductionEntry[];
  submissions: SubmissionPost[];
  staffUsers: StaffUser[];
  actorRole: Role;
  onUpload: (dataUrl: string, fileName: string, purpose: string) => Promise<{url: string}>;
  onCreateEntry: (payload: {
    customerName: string;
    address: string;
    propertyType: 'Villa' | 'Block' | 'Building' | 'Apartment';
  }) => Promise<unknown>;
  onDirectSubmit?: (payload: DirectMarketingSubmissionInput, key: string) => Promise<unknown>;
  onAdvanceEntry: (
    entryId: number,
    action:
      | 'schedule_filming'
      | 'complete_filming'
      | 'schedule_editing'
      | 'ready_for_post'
      | 'mark_posted',
    payload: Record<string, unknown>
  ) => Promise<unknown>;
  onNotice: (msg: string) => void;
  onError: (err: string) => void;
  t?: (s: string) => string;
}

const STAGE_LABELS: Record<MarketingProductionEntry['stage'], string> = {
  submitted: 'Submitted',
  filming_scheduled: 'Filming scheduled',
  filming_completed: 'Filming completed',
  editing_scheduled: 'Editing scheduled',
  ready_for_post: 'Ready for publishing',
  posted: 'Sent for publishing',
};

function getStageBadgeStyle(stage: MarketingProductionEntry['stage']): React.CSSProperties {
  if (stage === 'posted') {
    return {
      background: 'var(--ap-positive-soft)',
      color: 'var(--staff-positive-text)',
      border: '1px solid #BBF7D0',
    };
  }
  if (stage === 'submitted') {
    return {
      background: 'var(--ap-canvas)',
      color: 'var(--ap-muted)',
      border: '1px solid var(--ap-border)',
    };
  }
  return {
    background: 'var(--ap-primary-soft)',
    color: 'var(--staff-link)',
    border: '1px solid #BAE6FD',
  };
}

function getPublishBadgeStyle(status: SubmissionPost['publishStatus']): React.CSSProperties {
  if (status === 'Published' || status === 'Approved') {
    return {
      background: 'var(--ap-positive-soft)',
      color: 'var(--staff-positive-text)',
      border: '1px solid #BBF7D0',
    };
  }
  if (status === 'Rejected') {
    return {
      background: '#FEF2F2',
      color: '#B91C1C',
      border: '1px solid #FECACA',
    };
  }
  return {
    background: 'var(--ap-primary-soft)',
    color: 'var(--staff-link)',
    border: '1px solid #BAE6FD',
  };
}

export function MarketingWorkspace({
  entries,
  submissions,
  staffUsers,
  actorRole,
  onUpload,
  onCreateEntry,
  onAdvanceEntry,
  onDirectSubmit,
  onNotice,
  onError,
  t = (s: string) => s,
}: MarketingWorkspaceProps) {
  const [customerName, setCustomerName] = useState('');
  const [address, setAddress] = useState('');
  const [propertyType, setPropertyType] = useState<
    'Villa' | 'Block' | 'Building' | 'Apartment'
  >('Villa');
  const [stageFilter, setStageFilter] = useState<'all' | MarketingProductionEntry['stage']>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [directOpen, setDirectOpen] = useState(false);

  // Editor "Mark Posted" drawer state
  const [postingEntryId, setPostingEntryId] = useState<number | null>(null);
  const [postSerial, setPostSerial] = useState('');
  const [postNote, setPostNote] = useState('');
  const [postPlatform, setPostPlatform] = useState<
    'Facebook' | 'YouTube' | 'Instagram'
  >('Instagram');
  const [postPhotos, setPostPhotos] = useState<string[]>([]);
  const [postingUploadBusy, setPostingUploadBusy] = useState(false);
  const [postingBusy, setPostingBusy] = useState(false);

  // Manager / Marketing Manager "Schedule Filming" inline state per entry
  const [filmingDrafts, setFilmingDrafts] = useState<
    Record<number, { filmingDate: string; videographerId: number }>
  >({});

  const videographers = staffUsers.filter(
    (u) => u.role === 'videographer'
  );

  const canScheduleFilming = [
    'marketing_manager',
    'manager',
  ].includes(actorRole);
  const canCompleteFilming = [
    'videographer',
    'marketing_manager',
  ].includes(actorRole);
  const isEditor = actorRole === 'editor';

  // KPI metrics
  const submittedCount = entries.filter((e) => e.stage === 'submitted').length;
  const filmingScheduledCount = entries.filter((e) => e.stage === 'filming_scheduled').length;
  const editingScheduledCount = entries.filter((e) => e.stage === 'editing_scheduled').length;
  const postedCount = entries.filter((e) => e.stage === 'posted').length;

  // Channel Donut distribution from posted entries + submissions
  const channelStats = useMemo(() => {
    const counts = { Instagram: 0, YouTube: 0, Facebook: 0 };
    entries.forEach((e) => {
      if (e.platform) counts[e.platform] += 1;
    });
    if (counts.Instagram + counts.YouTube + counts.Facebook === 0) {
      submissions.forEach((s) => {
        if (s.socialPlatform) counts[s.socialPlatform] += 1;
      });
    }
    const total = counts.Instagram + counts.YouTube + counts.Facebook;
    return {
      total,
      segments: [
        { name: 'Instagram', count: counts.Instagram, color: 'var(--staff-link)' },
        { name: 'YouTube', count: counts.YouTube, color: 'var(--staff-positive-text)' },
        { name: 'Facebook', count: counts.Facebook, color: 'var(--ap-muted)' },
      ],
    };
  }, [entries, submissions]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((entry) => {
      if (stageFilter !== 'all' && entry.stage !== stageFilter) return false;
      if (!q) return true;
      return (
        entry.customerName.toLowerCase().includes(q) ||
        entry.address.toLowerCase().includes(q) ||
        entry.propertyType.toLowerCase().includes(q) ||
        (entry.serialNumber || '').toLowerCase().includes(q)
      );
    });
  }, [entries, stageFilter, searchQuery]);

  const handleSubmitProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await onCreateEntry({ customerName, address, propertyType });
      setCustomerName('');
      setAddress('');
      onNotice(t('Property submitted to Marketing & Production queue.'));
    } catch (err) {
      onError((err as Error).message);
    }
  };

  const handleCompletePosted = async (entryId: number) => {
    if (!isEditor || postingBusy || postingUploadBusy) return;
    setPostingBusy(true);
    try {
      await onAdvanceEntry(entryId, 'mark_posted', {
        version: entries.find(e => e.id === entryId)?.version,
        serialNumber: postSerial,
        propertyInfoNote: postNote,
        photos: postPhotos,
        platform: postPlatform,
      });
      setPostingEntryId(null);
      onNotice(
        `${t('Sent for publishing')}: ${postSerial}`
      );
    } catch (err) {
      onError((err as Error).message);
    } finally { setPostingBusy(false); }
  };

  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  let cumulativeFraction = 0;

  const kpiCards = [
    {
      label: t('Submitted'),
      icon: Inbox,
      value: submittedCount,
      delta: `${entries.length} ${t('total')}`,
      deltaBg: 'var(--ap-canvas)',
      deltaColor: 'var(--ap-muted)',

    },
    {
      label: t('Filming scheduled'),
      icon: Video,
      value: filmingScheduledCount,
      delta: `${entries.filter((e) => e.stage === 'filming_completed').length} ${t('filmed')}`,
      deltaBg: 'var(--ap-primary-soft)',
      deltaColor: 'var(--ap-primary)',

    },
    {
      label: t('Editing scheduled'),
      icon: Film,
      value: editingScheduledCount,
      delta: `${entries.filter((e) => e.stage === 'ready_for_post').length} ${t('ready')}`,
      deltaBg: 'var(--ap-primary-soft)',
      deltaColor: 'var(--ap-primary)',

    },
    {
      label: t('Sent for publishing'),
      icon: Send,
      value: postedCount,
      delta: `${submissions.length} ${t('submissions')}`,
      deltaBg: postedCount > 0 ? 'var(--ap-positive-soft)' : 'var(--ap-canvas)',
      deltaColor: postedCount > 0 ? 'var(--staff-positive-text)' : 'var(--ap-muted)',

    },
  ];

  return (
    <section
      className="panel"
      data-testid="marketing-workspace"
      style={{
        background: 'var(--ap-canvas)',
        border: '1px solid var(--ap-border)',
        borderRadius: 12,
        padding: 20,
        color: 'var(--ap-ink)',
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      {/* Header */}
      <div
        className="panel-heading"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 16,
          flexWrap: 'wrap',
          paddingBottom: 16,
          borderBottom: '1px solid var(--ap-border)',
        }}
      >
        <div>
          <p
            className="eyebrow"
            style={{ color: 'var(--ap-muted)', fontSize: 12, fontWeight: 600, letterSpacing: 0, textTransform: 'none' }}
          >
            {t('Marketing and media')}
          </p>
          <h2 className="staff-section-title" style={{ color: 'var(--ap-ink)', fontSize: 20, fontWeight: 600, marginTop: 4 }}>
            <Camera size={22} aria-hidden="true" />
            {t('Production pipeline')}
          </h2>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {isEditor && onDirectSubmit && <button type="button" className="button" data-testid="open-direct-submission-btn" aria-expanded={directOpen} onClick={() => setDirectOpen(value => !value)}><Send size={17} aria-hidden="true" />{t('Direct website submission')}</button>}
          <span
            style={{
              background: 'var(--ap-primary-soft)',
              color: 'var(--staff-link)',
              border: '1px solid #BAE6FD',
              borderRadius: 999,
              padding: '5px 12px',
              fontSize: 12,
              fontWeight: 600,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {t('Active production')}: {entries.filter((e) => e.stage !== 'posted').length}
          </span>
          <span
            style={{
              background: postedCount > 0 ? 'var(--ap-positive-soft)' : 'var(--ap-canvas)',
              color: postedCount > 0 ? 'var(--staff-positive-text)' : 'var(--ap-muted)',
              border: '1px solid var(--ap-border)',
              borderRadius: 999,
              padding: '5px 12px',
              fontSize: 12,
              fontWeight: 600,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {t('Sent for publishing')}: {postedCount}
          </span>
        </div>
      </div>

      {directOpen && isEditor && onDirectSubmit && <DirectWebsiteSubmissionForm actorRole={actorRole} onSubmit={onDirectSubmit} onUpload={onUpload} onNotice={onNotice} onError={onError} t={t} onCancel={() => setDirectOpen(false)} />}

      <p className="metric-snapshot-note">{t('Current records; historical snapshots are not available')}</p>
      {/* 4 KPI Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))',
          gap: 12,
          marginTop: 16,
        }}
      >
        {kpiCards.map((kpi) => (
          <div
            key={kpi.label}
            style={{
              background: '#FFFFFF',
              border: '1px solid var(--ap-border)',
              borderRadius: 10,
              padding: 16,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span className="staff-inline-label" style={{ color: 'var(--ap-muted)', fontSize: 12, fontWeight: 600 }}>
                <kpi.icon size={18} aria-hidden="true" />
                {kpi.label}
              </span>
              <span
                style={{
                  background: kpi.deltaBg,
                  color: kpi.deltaColor,
                  borderRadius: 999,
                  padding: '2px 8px',
                  fontSize: 12,
                  fontWeight: 600,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {kpi.delta}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
              <strong style={{ fontSize: 28, lineHeight: 1, color: 'var(--ap-ink)', fontVariantNumeric: 'tabular-nums' }}>
                {kpi.value}
              </strong>
              <span className="metric-history-note">{t('History unavailable')}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Top Split: Submit Property Form + Channel Donut Chart */}
      <div className="staff-workspace-split"
        style={{
          display: 'grid',
          gap: 16,
          marginTop: 16,
          alignItems: 'stretch',
        }}
      >
        <form
          onSubmit={handleSubmitProperty}
          data-testid="marketing-submit-property-form"
          style={{
            background: '#FFFFFF',
            border: '1px solid var(--ap-border)',
            borderRadius: 10,
            padding: 16,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <h3 style={{ marginTop: 0, marginBottom: 12, fontSize: 15, fontWeight: 600, color: 'var(--ap-ink)' }}>
              {t('Submit Property for Filming & Media Production')}
            </h3>
            <div className="form-grid">
              <div className="field">
                <label style={{ color: 'var(--ap-muted)', fontSize: 12, fontWeight: 600 }}>{t('Customer / Owner Name')}</label>
                <input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder={t('Customer name')}
                  style={{ border: '1px solid var(--ap-border)', borderRadius: 8, background: '#FFFFFF', color: 'var(--ap-ink)' }}
                />
              </div>
              <div className="field">
                <label style={{ color: 'var(--ap-muted)', fontSize: 12, fontWeight: 600 }}>{t('Property Address')}</label>
                <input
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder={t('Property Address')}
                  style={{ border: '1px solid var(--ap-border)', borderRadius: 8, background: '#FFFFFF', color: 'var(--ap-ink)' }}
                />
              </div>
              <div className="field">
                <label style={{ color: 'var(--ap-muted)', fontSize: 12, fontWeight: 600 }}>{t('Property Type')}</label>
                <select
                  value={propertyType}
                  onChange={(e) =>
                    setPropertyType(
                      e.target.value as 'Villa' | 'Block' | 'Building' | 'Apartment'
                    )
                  }
                  style={{ border: '1px solid var(--ap-border)', borderRadius: 8, background: '#FFFFFF', color: 'var(--ap-ink)' }}
                >
                  <option value="Villa">{t('Villa')}</option>
                  <option value="Block">{t('Block')}</option>
                  <option value="Building">{t('Building')}</option>
                  <option value="Apartment">{t('Apartment')}</option>
                </select>
              </div>
            </div>
          </div>
          <div className="modal-actions" style={{ marginTop: 14 }}>
            <button
              type="submit"
              className="button"
              data-testid="submit-marketing-property-btn"
              style={{
                background: 'var(--ap-primary)',
                color: 'var(--ap-on-primary, #FFFFFF)',
                border: '1px solid var(--ap-primary)',
                borderRadius: 8,
                padding: '9px 16px',
                fontWeight: 600,
              }}
            >
              <Send size={17} aria-hidden="true" />{t('Submit Property to Marketing Queue')}
            </button>
          </div>
        </form>

        {/* Channel Donut Chart */}
        <div
          data-testid="marketing-channel-donut"
          style={{
            background: '#FFFFFF',
            border: '1px solid var(--ap-border)',
            borderRadius: 10,
            padding: 16,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <p style={{ color: 'var(--ap-muted)', fontSize: 12, fontWeight: 600, textTransform: 'none', letterSpacing: 0 }}>
                {t('Channel Distribution')}
              </p>
              <h3 style={{ fontSize: 15, fontWeight: 600, color: 'var(--ap-ink)', marginTop: 2 }}>
                {t('Published Social Mix')}
              </h3>
            </div>
            <span
              style={{
                background: 'var(--ap-canvas)',
                color: 'var(--ap-muted)',
                borderRadius: 999,
                padding: '3px 9px',
                fontSize: 12,
                fontWeight: 600,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {channelStats.total} {t('posts')}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 18, marginTop: 12 }}>
            <svg width="120" height="120" viewBox="0 0 120 120" aria-label="Channel Donut Chart">
              <circle
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                stroke="var(--ap-canvas)"
                strokeWidth="14"
              />
              {channelStats.total > 0 &&
                channelStats.segments.map((seg) => {
                  const fraction = seg.count / channelStats.total;
                  const dashLength = fraction * circumference;
                  const dashOffset = -cumulativeFraction * circumference;
                  cumulativeFraction += fraction;
                  if (seg.count === 0) return null;
                  return (
                    <circle
                      key={seg.name}
                      cx="60"
                      cy="60"
                      r={radius}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth="14"
                      strokeDasharray={`${dashLength} ${circumference}`}
                      strokeDashoffset={dashOffset}
                      transform="rotate(-90 60 60)"
                    />
                  );
                })}
              <text
                x="60"
                y="56"
                textAnchor="middle"
                fill="var(--ap-ink)"
                fontSize="20"
                fontWeight="700"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {channelStats.total}
              </text>
              <text
                x="60"
                y="72"
                textAnchor="middle"
                fill="var(--ap-muted)"
                fontSize="10"
                fontWeight="600"
              >
                {t('CHANNELS')}
              </text>
            </svg>

            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {channelStats.segments.map((seg) => {
                const pct = channelStats.total > 0 ? Math.round((seg.count / channelStats.total) * 100) : 0;
                return (
                  <div
                    key={seg.name}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: 12,
                      paddingBottom: 6,
                      borderBottom: '1px solid var(--ap-canvas)',
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: 'var(--ap-ink)', fontWeight: 500 }}>
                      <span
                        style={{
                          width: 9,
                          height: 9,
                          borderRadius: '50%',
                          background: seg.color,
                          display: 'inline-block',
                        }}
                      />
                      {seg.name}
                    </span>
                    <span style={{ color: 'var(--ap-muted)', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                      {seg.count} ({pct}%)
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Production Pipeline Table */}
      <div
        style={{
          background: '#FFFFFF',
          border: '1px solid var(--ap-border)',
          borderRadius: 10,
          marginTop: 16,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            padding: '12px 16px',
            borderBottom: '1px solid var(--ap-border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {(
              [
                ['all', t('All')],
                ['submitted', t('Submitted')],
                ['filming_scheduled', t('Filming')],
                ['editing_scheduled', t('Editing')],
                ['ready_for_post', t('Ready')],
                ['posted', t('Posted')],
              ] as const
            ).map(([key, label]) => {
              const active = stageFilter === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setStageFilter(key)}
                  aria-pressed={active}
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 6, minHeight: 44,
                    background: active ? 'var(--ap-primary-soft)' : '#FFFFFF',
                    color: active ? 'var(--ap-primary)' : 'var(--ap-muted)',
                    border: active ? '1px solid var(--ap-primary)' : '1px solid var(--ap-border)',
                    borderRadius: 999,
                    padding: '4px 11px',
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  {key === 'filming_scheduled' ? <Video size={15} aria-hidden="true" /> : key === 'editing_scheduled' ? <Film size={15} aria-hidden="true" /> : key === 'posted' || key === 'ready_for_post' ? <Send size={15} aria-hidden="true" /> : <Inbox size={15} aria-hidden="true" />}{label}
                </button>
              );
            })}
          </div>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('Search owner, address, or serial...')}
            aria-label="Search marketing pipeline"
            style={{
              border: '1px solid var(--ap-border)',
              borderRadius: 8,
              padding: '6px 10px',
              fontSize: 12,
              minWidth: 220,
              color: 'var(--ap-ink)',
              background: 'var(--ap-canvas)',
            }}
          />
        </div>

        <div className="table-scroll">
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'var(--ap-canvas)', borderBottom: '1px solid var(--ap-border)' }}>
                <th style={{ color: 'var(--ap-muted)', fontSize: 12, fontWeight: 600, textTransform: 'none', letterSpacing: 0, padding: '10px 14px', textAlign: 'start' }}>{t('Property & Owner')}</th>
                <th style={{ color: 'var(--ap-muted)', fontSize: 12, fontWeight: 600, textTransform: 'none', letterSpacing: 0, padding: '10px 14px', textAlign: 'start' }}>{t('Type')}</th>
                <th style={{ color: 'var(--ap-muted)', fontSize: 12, fontWeight: 600, textTransform: 'none', letterSpacing: 0, padding: '10px 14px', textAlign: 'start' }}>{t('Filming Schedule')}</th>
                <th style={{ color: 'var(--ap-muted)', fontSize: 12, fontWeight: 600, textTransform: 'none', letterSpacing: 0, padding: '10px 14px', textAlign: 'start' }}>{t('Editing & Content Type')}</th>
                <th style={{ color: 'var(--ap-muted)', fontSize: 12, fontWeight: 600, textTransform: 'none', letterSpacing: 0, padding: '10px 14px', textAlign: 'start' }}>{t('Post Serial & Platform')}</th>
                <th style={{ color: 'var(--ap-muted)', fontSize: 12, fontWeight: 600, textTransform: 'none', letterSpacing: 0, padding: '10px 14px', textAlign: 'start' }}>{t('Stage')}</th>
                <th style={{ color: 'var(--ap-muted)', fontSize: 12, fontWeight: 600, textTransform: 'none', letterSpacing: 0, padding: '10px 14px', textAlign: 'start' }}>{t('Role Action')}</th>
              </tr>
            </thead>
            <tbody>
              {filteredEntries.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ padding: '20px 14px', color: 'var(--ap-muted)', fontSize: 13, textAlign: 'center' }}>
                    {t('No marketing production entries match the current filter.')}
                  </td>
                </tr>
              ) : (
                filteredEntries.map((entry) => (
                  <tr
                    key={entry.id}
                    data-testid={`marketing-row-${entry.id}`}
                    style={{ borderBottom: '1px solid var(--ap-border)' }}
                  >
                    <td style={{ padding: '12px 14px' }}>
                      <strong style={{ color: 'var(--ap-ink)', display: 'block' }}>{entry.customerName}</strong>
                      <small style={{ color: 'var(--ap-muted)' }}>{entry.address}</small>
                    </td>
                    <td style={{ padding: '12px 14px', color: 'var(--ap-ink)' }}>{entry.propertyType}</td>
                    <td style={{ padding: '12px 14px' }}>
                      {entry.filmingDate ? (
                        <>
                          <strong style={{ color: 'var(--ap-ink)', fontVariantNumeric: 'tabular-nums' }}>{entry.filmingDate}</strong>
                          <small style={{ color: 'var(--ap-muted)' }}>{t('Videographer')}: {entry.videographerName || 'Jawad Noori'}</small>
                        </>
                      ) : (
                        <small style={{ color: 'var(--ap-muted)' }}>{t('Unscheduled')}</small>
                      )}
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      {entry.editingDeadlineAt ? (
                        <>
                          <strong style={{ color: 'var(--ap-ink)', fontVariantNumeric: 'tabular-nums' }}>{t('Due')}: {entry.editingDeadlineAt}</strong>
                          <small style={{ color: 'var(--ap-muted)' }}>{entry.contentType || t('Editing in progress')}</small>
                        </>
                      ) : (
                        <small style={{ color: 'var(--ap-muted)' }}>{t('Awaiting filming')}</small>
                      )}
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      {entry.serialNumber ? (
                        <>
                          <strong style={{ color: 'var(--ap-ink)', fontVariantNumeric: 'tabular-nums' }}>{entry.serialNumber}</strong>
                          <small style={{ color: 'var(--ap-muted)' }}>{entry.platform} ({entry.photos.length} {t('photos')})</small>
                        </>
                      ) : (
                        <small style={{ color: 'var(--ap-muted)' }}>{t('Not posted yet')}</small>
                      )}
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      <span
                        className={`badge ${entry.stage}`}
                        style={{
                          ...getStageBadgeStyle(entry.stage),
                          borderRadius: 999,
                          padding: '3px 10px',
                          fontSize: 12,
                          fontWeight: 600,
                          display: 'inline-block',
                        }}
                      >
                        {t(STAGE_LABELS[entry.stage] || entry.stage)}
                      </span>
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      {entry.stage === 'submitted' && canScheduleFilming && (() => {
                        const defaultVideographerId = videographers[0]?.id || 0;
                        const draft = filmingDrafts[entry.id] || {
                          filmingDate: new Date().toISOString().slice(0, 10),
                          videographerId: defaultVideographerId,
                        };
                        return (
                          <div
                            data-testid={`schedule-filming-controls-${entry.id}`}
                            style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 190 }}
                          >
                            <input
                              type="date"
                              aria-label={`Filming date for ${entry.customerName}`}
                              value={draft.filmingDate}
                              onChange={(e) =>
                                setFilmingDrafts((prev) => ({
                                   ...prev,
                                  [entry.id]: { ...draft, filmingDate: e.target.value },
                                }))
                              }
                              style={{
                                border: '1px solid var(--ap-border)',
                                borderRadius: 6,
                                padding: '4px 8px',
                                fontSize: 12,
                                color: 'var(--ap-ink)',
                                background: '#FFFFFF',
                              }}
                            />
                            <select
                              aria-label={`Videographer for ${entry.customerName}`}
                              value={draft.videographerId}
                              onChange={(e) =>
                                setFilmingDrafts((prev) => ({
                                  ...prev,
                                  [entry.id]: { ...draft, videographerId: Number(e.target.value) },
                                }))
                              }
                              style={{
                                border: '1px solid var(--ap-border)',
                                borderRadius: 6,
                                padding: '4px 8px',
                                fontSize: 12,
                                color: 'var(--ap-ink)',
                                background: '#FFFFFF',
                              }}
                            >
                              {videographers.length === 0 ? (
                                <option value={0}>{t('Select Videographer')}</option>
                              ) : (
                                videographers.map((u) => (
                                  <option key={u.id} value={u.id}>
                                    {u.name}
                                  </option>
                                ))
                              )}
                            </select>
                            <button
                              type="button"
                              className="button secondary"
                              style={{ border: '1px solid var(--ap-primary)', background: 'var(--ap-primary-soft)', color: 'var(--staff-link)', borderRadius: 8, padding: '6px 10px', fontSize: 12, fontWeight: 600 }}
                              onClick={async () => {
                                try {
                                  const filmingDate =
                                    draft.filmingDate ||
                                    (typeof window !== 'undefined' && typeof window.prompt === 'function'
                                      ? window.prompt('Filming date (YYYY-MM-DD)') || ''
                                      : '');
                                  const videographerId =
                                    draft.videographerId ||
                                    Number(
                                      typeof window !== 'undefined' && typeof window.prompt === 'function'
                                        ? window.prompt(
                                            'Videographer staff ID: ' +
                                              videographers.map((u) => `${u.id}: ${u.name}`).join(', ')
                                          ) || 0
                                        : 0
                                    );
                                  await onAdvanceEntry(entry.id, 'schedule_filming', {
                                    version: entry.version,
                                    filmingDate,
                                    videographerId,
                                  });
                                  onNotice(`Scheduled filming for ${entry.customerName}.`);
                                } catch (err) {
                                  onError((err as Error).message);
                                }
                              }}
                            >
                              {t('Schedule Filming')}
                            </button>
                          </div>
                        );
                      })()}
                      {entry.stage === 'submitted' && !canScheduleFilming && (
                        <small style={{ color: 'var(--ap-muted)' }}>{t('Awaiting Manager filming schedule')}</small>
                      )}
                      {entry.stage === 'filming_scheduled' && canCompleteFilming && (
                        <button
                          type="button"
                          className="button secondary"
                          style={{ border: '1px solid var(--ap-border)', background: '#FFFFFF', color: 'var(--ap-ink)', borderRadius: 8, padding: '6px 10px', fontSize: 12, fontWeight: 600 }}
                          onClick={async () => {
                            try {
                              await onAdvanceEntry(entry.id, 'complete_filming', {version: entry.version});
                              onNotice(`Filming completed for ${entry.customerName}; sent to Editor queue.`);
                            } catch (err) {
                              onError((err as Error).message);
                            }
                          }}
                        >
                          {t('Mark Filming Completed')}
                        </button>
                      )}
                      {entry.stage === 'filming_completed' && isEditor && (
                        <button
                          type="button"
                          className="button secondary"
                          style={{ border: '1px solid var(--ap-border)', background: '#FFFFFF', color: 'var(--ap-ink)', borderRadius: 8, padding: '6px 10px', fontSize: 12, fontWeight: 600 }}
                          onClick={async () => {
                            try {
                              await onAdvanceEntry(entry.id, 'schedule_editing', {
                                version: entry.version,
                                editingDeadlineAt: window.prompt('Editing deadline (YYYY-MM-DD)') || '',
                              });
                              onNotice('Editing deadline set.');
                            } catch (err) {
                              onError((err as Error).message);
                            }
                          }}
                        >
                          {t('Set Editing Date')}
                        </button>
                      )}
                      {entry.stage === 'editing_scheduled' && isEditor && (
                        <button
                          type="button"
                          className="button secondary"
                          style={{ border: '1px solid var(--ap-border)', background: '#FFFFFF', color: 'var(--ap-ink)', borderRadius: 8, padding: '6px 10px', fontSize: 12, fontWeight: 600 }}
                          onClick={async () => {
                            try {
                              await onAdvanceEntry(entry.id, 'ready_for_post', {
                                version: entry.version,
                                contentType: window.prompt('Content type (for example Reel or Ad Video)') || '',
                              });
                              onNotice('Marked Ready for Post.');
                            } catch (err) {
                              onError((err as Error).message);
                            }
                          }}
                        >
                          {t('Mark Ready for Post')}
                        </button>
                      )}
                      {entry.stage === 'ready_for_post' && isEditor && (
                        <button
                          type="button"
                          className="button"
                          data-testid={`open-mark-posted-btn-${entry.id}`}
                          style={{ background: 'var(--ap-primary)', color: 'var(--ap-on-primary, #FFFFFF)', border: '1px solid var(--ap-primary)', borderRadius: 8, padding: '6px 12px', fontSize: 12, fontWeight: 600 }}
                          onClick={() => { setPostingEntryId(entry.id); setPostSerial(''); setPostNote(''); setPostPhotos([]); setPostingUploadBusy(false); }}
                        >
                          {t('Complete & Mark Posted')}
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Editor Complete & Mark Posted Right-Side Drawer (Requires AP - 1765 Serial, Note, 5 Photos, Platform) */}
      {postingEntryId !== null && isEditor && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(23, 26, 31, 0.25)',
            display: 'flex',
            justifyContent: 'flex-end',
            zIndex: 50,
          }}
        >
          <aside
            data-testid="editor-mark-posted-panel"
            style={{
              width: 'min(520px, 100vw)',
              height: '100%',
              background: '#FFFFFF',
              borderLeft: '1px solid var(--ap-border)',
              padding: 20,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
          gap: 16,
            }}
          >
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', paddingBottom: 12, borderBottom: '1px solid var(--ap-border)' }}>
                <div>
                  <p style={{ color: 'var(--ap-muted)', fontSize: 12, fontWeight: 600, textTransform: 'none', letterSpacing: 0 }}>
                    {t('Social Sync Drawer')} • {t('Entry')} #{postingEntryId}
                  </p>
                  <h3 style={{ marginTop: 4, fontSize: 17, fontWeight: 600, color: 'var(--ap-ink)' }}>
                    {t('Complete & Mark Posted')}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPostingEntryId(null)}
                  style={{
                    background: 'var(--ap-canvas)',
                    color: 'var(--ap-muted)',
                    border: '1px solid var(--ap-border)',
                    borderRadius: 8,
                    padding: '4px 10px',
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  {t('Close')}
                </button>
              </div>

              <MarketingPostFields postSerial={postSerial} setPostSerial={setPostSerial} postNote={postNote} setPostNote={setPostNote} postPlatform={postPlatform} setPostPlatform={setPostPlatform} postPhotos={postPhotos} setPostPhotos={setPostPhotos} onUpload={onUpload} onError={onError} t={t} disabled={postingBusy} onBusyChange={setPostingUploadBusy} />
            </div>

            <div
              className="modal-actions"
              style={{
                paddingTop: 14,
                borderTop: '1px solid var(--ap-border)',
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 8,
              }}
            >
              <button
                type="button"
                className="button secondary"
                onClick={() => setPostingEntryId(null)}
                style={{
                  background: '#FFFFFF',
                  color: 'var(--ap-muted)',
                  border: '1px solid var(--ap-border)',
                  borderRadius: 8,
                  padding: '9px 14px',
                  fontWeight: 600,
                }}
              >
                {t('Cancel')}
              </button>
              <button
                type="button"
                className="button"
                disabled={postingBusy || postingUploadBusy || postPhotos.length !== 5 || !postSerial.trim() || !postNote.trim()}
                data-testid="confirm-mark-posted-btn"
                onClick={() => handleCompletePosted(postingEntryId)}
                style={{
                  background: 'var(--ap-primary)',
                  color: 'var(--ap-ink)',
                  border: '1px solid var(--ap-primary)',
                  borderRadius: 8,
                  padding: '9px 16px',
                  fontWeight: 600,
                }}
              >
                {t('Mark Posted & Submit 5 Photos to Submission DB')}
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Read-Only Submission DB Status Preview inside Marketing */}
      <div style={{ marginTop: 20 }}>
        <SubmissionsStatusView submissions={submissions} t={t} />
      </div>
    </section>
  );
}


export function DirectWebsiteSubmissionForm({ actorRole, onSubmit, onUpload, onNotice, onError, onCancel, t = value => value }: {
  actorRole: Role;
  onSubmit: (payload: DirectMarketingSubmissionInput, key: string) => Promise<unknown>;
  onUpload: MarketingWorkspaceProps['onUpload'];
  onNotice: (message: string) => void; onError: (message: string) => void;
  onCancel?: () => void; t?: (value: string) => string;
}) {
  const id = useId();
  const [details, setDetails] = useState({ customerName: '', address: '', propertyType: 'Villa' as DirectMarketingSubmissionInput['propertyType'] });
  const [postSerial, setPostSerial] = useState('');
  const [postNote, setPostNote] = useState('');
  const [postPlatform, setPostPlatform] = useState<DirectMarketingSubmissionInput['platform'] | ''>('');
  const [postPhotos, setPostPhotos] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [photosBusy, setPhotosBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const saving = useRef(false);
  const uploading = useRef(false);
  const current = useRef(true);
  const scope = useRef(0);
  const requestKey = useRef({ body: '', key: crypto.randomUUID() });
  useEffect(() => { current.current = true; scope.current++; return () => { current.current = false; scope.current++; }; }, [actorRole]);
  if (actorRole !== 'editor') return null;
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving.current || uploading.current || actorRole !== 'editor') return;
    setError(''); setNotice('');
    const payload = { ...details, customerName: details.customerName.trim(), address: details.address.trim(), serialNumber: postSerial.trim(), propertyInfoNote: postNote.trim(), photos: postPhotos, platform: postPlatform };
    if (!payload.customerName || !payload.address || !payload.serialNumber || !payload.propertyInfoNote || payload.photos.length !== 5 || !payload.platform) {
      setError(t('Complete the post details, choose a submission channel, and upload exactly five photos.'));
      return;
    }
    const body = JSON.stringify(payload);
    if (requestKey.current.body !== body) requestKey.current = { body, key: crypto.randomUUID() };
    const revision = scope.current;
    saving.current = true; setBusy(true);
    try {
      await onSubmit(payload as DirectMarketingSubmissionInput, requestKey.current.key);
      if (!current.current || scope.current !== revision) return;
      setDetails({ customerName: '', address: '', propertyType: 'Villa' });
      setPostSerial(''); setPostNote(''); setPostPlatform(''); setPostPhotos([]);
      const success = t('Post sent to Website Admin for review.');
      setNotice(success); onNotice(success);
      requestKey.current = { body: '', key: crypto.randomUUID() };
    } catch (err) {
      if (!current.current || scope.current !== revision) return;
      const message = err instanceof Error ? t(err.message) : t('Could not submit this post.');
      setError(message); onError(message);
    } finally { saving.current = false; if (current.current && scope.current === revision) setBusy(false); }
  };
  return <form onSubmit={submit} data-testid="direct-website-submission-form" aria-busy={busy || photosBusy} style={{ background: '#FFFFFF', border: '1px solid var(--ap-border)', borderRadius: 10, padding: 16, marginTop: 16 }}>
    <h3 className="staff-section-title"><Send size={19} aria-hidden="true" />{t('Direct website submission')}</h3>
    <p className="form-note">{t('Send a finished post directly to the Website Admin review queue. The filming and editing workflow remains available below.')}</p>
    <fieldset disabled={busy || photosBusy} style={{ border: 0, padding: 0, margin: 0 }}>
      <div className="form-grid">
        <div className="field"><label htmlFor={`${id}-owner`}>{t('Customer / Owner Name')}</label><input id={`${id}-owner`} name="customerName" required maxLength={160} value={details.customerName} onChange={event => setDetails({ ...details, customerName: event.currentTarget.value })} /></div>
        <div className="field"><label htmlFor={`${id}-address`}>{t('Property Address')}</label><input id={`${id}-address`} name="address" required maxLength={255} value={details.address} onChange={event => setDetails({ ...details, address: event.currentTarget.value })} /></div>
        <div className="field"><label htmlFor={`${id}-type`}>{t('Property Type')}</label><select id={`${id}-type`} name="propertyType" value={details.propertyType} onChange={event => setDetails({ ...details, propertyType: event.currentTarget.value as DirectMarketingSubmissionInput['propertyType'] })}>{(['Villa', 'Block', 'Building', 'Apartment'] as const).map(type => <option key={type} value={type}>{t(type)}</option>)}</select></div>
      </div>
      <MarketingPostFields postSerial={postSerial} setPostSerial={setPostSerial} postNote={postNote} setPostNote={setPostNote} postPlatform={postPlatform} setPostPlatform={setPostPlatform} postPhotos={postPhotos} setPostPhotos={setPostPhotos} onUpload={onUpload} onError={message => { setError(message); onError(message); }} t={t} direct disabled={busy} onBusyChange={value => { uploading.current = value; setPhotosBusy(value); }} />
    </fieldset>
    {error && <p className="form-error" role="alert">{error}</p>}
    {notice && <p className="form-note" role="status" aria-live="polite">{notice}</p>}
    <div className="modal-actions">
      {onCancel && <button type="button" className="button secondary" onClick={onCancel} disabled={busy || photosBusy}>{t('Cancel')}</button>}
      <button type="submit" className="button" disabled={busy || photosBusy} data-testid="submit-direct-post-btn"><Send size={16} aria-hidden="true" />{t(busy ? 'Sending…' : photosBusy ? 'Uploading photos…' : 'Send to Website Admin')}</button>
    </div>
  </form>;
}

export function MarketingPhotoFields({ photos, onChange, onUpload, onError, t, disabled = false, onBusyChange }: {
  photos: string[]; onChange: (urls: string[]) => void; onUpload: MarketingWorkspaceProps['onUpload'];
  onError: (message: string) => void; t: (value: string) => string; disabled?: boolean; onBusyChange?: (busy: boolean) => void;
}) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const operation = useRef(0);
  const pending = useRef(false);
  useEffect(() => () => { operation.current++; }, []);
  return <div className="field">
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
      <label htmlFor={id} style={{ color: 'var(--ap-muted)', fontSize: 12, fontWeight: 600 }}>{t('Five Property Photos (Exactly 5 Required)')}</label>
      <small role="status" aria-live="polite" style={{ color: photos.length === 5 ? 'var(--ap-positive)' : 'var(--ap-muted)', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{photos.length} / 5 {t('photos uploaded')}</small>
    </div>
    <input id={id} name="photos" type="file" accept="image/jpeg,image/png,image/webp" multiple aria-label={t('Five property photos')} aria-describedby={error ? `${id}-error` : undefined} disabled={disabled || busy} onChange={async event => {
      if (pending.current || disabled) return;
      const files = Array.from(event.currentTarget.files || []);
      setError(''); onChange([]);
      const reject = (message: string) => { setError(t(message)); onError(t(message)); };
      if (files.length !== 5) { reject('Select exactly five property photos.'); return; }
      if (files.some(file => !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024)) { reject('Choose JPG, PNG or WebP photos up to 5 MB each.'); return; }
      const revision = ++operation.current;
      pending.current = true; setBusy(true); onBusyChange?.(true);
      try {
        const urls: string[] = [];
        for (const file of files) {
          if (operation.current !== revision) return;
          const data = await readUpload(file);
          if (operation.current !== revision) return;
          const uploaded = await onUpload(data, file.name, 'marketing_photo');
          if (operation.current !== revision) return;
          urls.push(uploaded.url);
        }
        onChange(urls);
      } catch (err) {
        if (operation.current === revision) reject(err instanceof Error ? err.message : 'Could not upload property photos.');
      } finally {
        pending.current = false;
        if (operation.current === revision) { setBusy(false); onBusyChange?.(false); }
      }
    }} />
    {error && <small id={`${id}-error`} role="alert">{error}</small>}
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 8, marginTop: 10 }}>
      {[0, 1, 2, 3, 4].map(slot => <div key={slot} style={{ aspectRatio: '1 / 1', borderRadius: 8, border: photos[slot] ? '1px solid var(--ap-positive)' : '1px dashed var(--ap-border)', background: photos[slot] ? 'var(--ap-positive-soft)' : 'var(--ap-canvas)', overflow: 'hidden', display: 'grid', placeItems: 'center', color: 'var(--ap-muted)', fontSize: 12, fontVariantNumeric: 'tabular-nums' }}>{photos[slot] ? <img src={photos[slot]} alt={`${t('Property photo')} ${slot + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : `#${slot + 1}`}</div>)}
    </div>
  </div>;
}

interface MarketingPostFieldsProps {
  postSerial: string; setPostSerial: (value: string) => void;
  postNote: string; setPostNote: (value: string) => void;
  postPlatform: DirectMarketingSubmissionInput['platform'] | ''; setPostPlatform: (value: DirectMarketingSubmissionInput['platform']) => void;
  postPhotos: string[]; setPostPhotos: (value: string[]) => void;
  onUpload: MarketingWorkspaceProps['onUpload']; onError: (message: string) => void;
  t: (value: string) => string; disabled?: boolean; direct?: boolean; onBusyChange?: (busy: boolean) => void;
}
function MarketingPostFields({ postSerial, setPostSerial, postNote, setPostNote, postPlatform, setPostPlatform, postPhotos, setPostPhotos, onUpload, onError, t, disabled = false, direct = false, onBusyChange }: MarketingPostFieldsProps) {
  const id = useId();
  return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 16 }}>
                <div className="field">
                  <label htmlFor={`${id}-serial`} style={{ color: 'var(--ap-muted)', fontSize: 12, fontWeight: 600 }}>{t('Post Serial Number (Format: AP - 1765)')}</label>
                  <input
                    id={`${id}-serial`} name="serialNumber" required maxLength={80} disabled={disabled}
                    value={postSerial}
                    onChange={(e) => setPostSerial(e.target.value)}
                    placeholder="AP - 1766"
                    style={{ border: '1px solid var(--ap-border)', borderRadius: 8, padding: '8px 10px', color: 'var(--ap-ink)' }}
                  />
                </div>

                <div className="field">
                  <label style={{ color: 'var(--ap-muted)', fontSize: 12, fontWeight: 600 }}>{t(direct ? 'Submission channel' : 'Social Platform')}</label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                    {(['Facebook', 'YouTube', 'Instagram'] as const).map((plat) => {
                      const active = postPlatform === plat;
                      return (
                        <button
                          key={plat}
                          type="button"
                          disabled={disabled}
                          aria-pressed={active}
                          onClick={() => setPostPlatform(plat)}
                          style={{
                            background: active ? 'var(--ap-primary-soft)' : '#FFFFFF',
                            color: active ? 'var(--ap-primary)' : 'var(--ap-muted)',
                            border: active ? '1px solid var(--ap-primary)' : '1px solid var(--ap-border)',
                            borderRadius: 8,
                            padding: '8px 10px',
                            fontSize: 12,
                            fontWeight: 600,
                          }}
                        >
                          {plat}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="field">
                  <label htmlFor={`${id}-note`} style={{ color: 'var(--ap-muted)', fontSize: 12, fontWeight: 600 }}>{t('Property Information Note (Pasted for Admin Website Publishing)')}</label>
                  <textarea
                    id={`${id}-note`} name="propertyInfoNote" required maxLength={4000} disabled={disabled}
                    rows={3}
                    value={postNote}
                    onChange={(e) => setPostNote(e.target.value)}
                    style={{ border: '1px solid var(--ap-border)', borderRadius: 8, padding: '8px 10px', color: 'var(--ap-ink)' }}
                  />
                </div>

                <MarketingPhotoFields photos={postPhotos} onChange={setPostPhotos} onUpload={onUpload} onError={onError} t={t} disabled={disabled} onBusyChange={onBusyChange} />
              </div>
  );
}

export function SubmissionsStatusView({
  submissions,
  t = (s: string) => s,
}: {
  submissions: SubmissionPost[];
  t?: (s: string) => string;
}) {
  return (
    <section
      className="panel"
      data-testid="submissions-status-view"
      style={{
        background: '#FFFFFF',
        border: '1px solid var(--ap-border)',
        borderRadius: 10,
        overflow: 'hidden',
      }}
    >
      <div
        className="panel-heading"
        style={{
          padding: '14px 16px',
          borderBottom: '1px solid var(--ap-border)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <div>
          <p className="eyebrow" style={{ color: 'var(--ap-muted)', fontSize: 12, fontWeight: 600, textTransform: 'none', letterSpacing: 0 }}>
            {t('Publishing status — read only')}
          </p>
          <h2 className="staff-section-title" style={{ color: 'var(--ap-ink)', fontSize: 16, fontWeight: 600, marginTop: 2 }}>
            <CircleCheck size={21} aria-hidden="true" />
            {t('Website publishing')}
          </h2>
        </div>
        <span
          style={{
            background: 'var(--ap-primary-soft)',
            color: 'var(--staff-link)',
            border: '1px solid #BAE6FD',
            borderRadius: 999,
            padding: '4px 10px',
            fontSize: 12,
            fontWeight: 600,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {submissions.length} {t('Submissions')}
        </span>
      </div>
      <div className="table-scroll">
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: 'var(--ap-canvas)', borderBottom: '1px solid var(--ap-border)' }}>
              <th style={{ color: 'var(--ap-muted)', fontSize: 12, fontWeight: 600, textTransform: 'none', letterSpacing: 0, padding: '10px 14px', textAlign: 'start' }}>{t('Post Serial')}</th>
              <th style={{ color: 'var(--ap-muted)', fontSize: 12, fontWeight: 600, textTransform: 'none', letterSpacing: 0, padding: '10px 14px', textAlign: 'start' }}>{t('Customer & Address')}</th>
              <th style={{ color: 'var(--ap-muted)', fontSize: 12, fontWeight: 600, textTransform: 'none', letterSpacing: 0, padding: '10px 14px', textAlign: 'start' }}>{t('Type & Platform')}</th>
              <th style={{ color: 'var(--ap-muted)', fontSize: 12, fontWeight: 600, textTransform: 'none', letterSpacing: 0, padding: '10px 14px', textAlign: 'start' }}>{t('Property Info Note')}</th>
              <th style={{ color: 'var(--ap-muted)', fontSize: 12, fontWeight: 600, textTransform: 'none', letterSpacing: 0, padding: '10px 14px', textAlign: 'start' }}>{t('Photos')}</th>
              <th style={{ color: 'var(--ap-muted)', fontSize: 12, fontWeight: 600, textTransform: 'none', letterSpacing: 0, padding: '10px 14px', textAlign: 'start' }}>{t('Publish Status')}</th>
            </tr>
          </thead>
          <tbody>
            {submissions.map((sub) => (
              <tr
                key={sub.id}
                data-testid={`submission-row-${sub.serialNumber}`}
                style={{ borderBottom: '1px solid var(--ap-border)' }}
              >
                <td style={{ padding: '12px 14px' }}>
                  <strong style={{ color: 'var(--ap-ink)', fontVariantNumeric: 'tabular-nums' }}>{sub.serialNumber}</strong>
                  <small style={{ color: 'var(--ap-muted)' }}>{t('By')} {sub.submittedBy}</small>
                </td>
                <td style={{ padding: '12px 14px' }}>
                  <strong style={{ color: 'var(--ap-ink)' }}>{sub.customerName}</strong>
                  <small style={{ color: 'var(--ap-muted)' }}>{sub.address}</small>
                </td>
                <td style={{ padding: '12px 14px' }}>
                  <strong style={{ color: 'var(--ap-ink)' }}>{sub.propertyType}</strong>
                  <small style={{ color: 'var(--ap-muted)' }}>{sub.socialPlatform}</small>
                </td>
                <td style={{ padding: '12px 14px' }}>
                  <small style={{ color: 'var(--ap-muted)' }}>{sub.propertyInfoNote}</small>
                </td>
                <td style={{ padding: '12px 14px', color: 'var(--ap-ink)', fontVariantNumeric: 'tabular-nums' }}>{sub.photos.length} {t('Photos')}</td>
                <td style={{ padding: '12px 14px' }}>
                  <span
                    className={`badge ${sub.publishStatus}`}
                    style={{
                      ...getPublishBadgeStyle(sub.publishStatus),
                      borderRadius: 999,
                      padding: '3px 10px',
                      fontSize: 12,
                      fontWeight: 600,
                      display: 'inline-block',
                    }}
                  >
                    {t(sub.publishStatus)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
