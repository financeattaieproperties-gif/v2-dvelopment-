import { useEffect, useState } from 'react';
import { api, type SubmissionPost } from '../api';
import { V1, V1_STYLES, v1BadgeStyle, type V1Tone } from '../components/variant1';

const S = {
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: '1rem',
    flexWrap: 'wrap' as const,
    marginBottom: '1.5rem',
  } as const,
  title: {
    fontSize: '1.35rem',
    fontWeight: 700,
    color: V1.ink,
    margin: 0,
  } as const,
  subtitle: {
    fontSize: '0.85rem',
    color: V1.slate,
    marginTop: '0.25rem',
  } as const,
  isolationBanner: {
    background: '#FFFFFF',
    border: '1px solid var(--ap-border)',
    borderRadius: 8,
    padding: '0.85rem 1.1rem',
    marginBottom: '1.25rem',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap' as const,
    gap: '0.75rem',
    color: 'var(--ap-ink)',
    fontSize: '0.84rem',
  } as const,
  filterRow: {
    display: 'flex',
    gap: '0.5rem',
    flexWrap: 'wrap' as const,
    marginBottom: '1.25rem',
  } as const,
  pill: (active: boolean) => V1_STYLES.filterPill(active),
  card: {
    background: '#FFFFFF',
    border: '1px solid var(--ap-border)',
    borderRadius: 8,
    padding: '1.25rem',
    marginBottom: '1rem',
  } as const,
  serialBadge: {
    display: 'inline-block',
    background: 'var(--ap-canvas)',
    color: 'var(--ap-ink)',
    border: '1px solid var(--ap-border)',
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
    fontWeight: 700,
    fontSize: '0.78rem',
    padding: '0.22rem 0.6rem',
    borderRadius: 6,
    letterSpacing: '0.03em',
    fontVariantNumeric: 'tabular-nums',
  } as const,
  statusBadge: (status: SubmissionPost['submission_status']) => {
    const map: Record<SubmissionPost['submission_status'], V1Tone> = {
      Submitted: 'slate',
      Approved: 'blue',
      Published: 'green',
      Rejected: 'danger',
    };
    return v1BadgeStyle(map[status] || 'slate');
  },
  photoGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))',
    gap: '0.6rem',
    marginTop: '0.85rem',
  } as const,
  photoThumb: {
    width: '100%',
    height: 86,
    objectFit: 'cover' as const,
    borderRadius: 6,
    border: '1px solid var(--ap-border)',
    background: 'var(--ap-canvas)',
  } as const,
  btnApprove: {
    padding: '0.5rem 0.95rem',
    background: V1.blue,
    color: 'var(--ap-on-primary)',
    border: 'none',
    borderRadius: 6,
    fontWeight: 600,
    fontSize: '0.8rem',
    cursor: 'pointer',
    whiteSpace: 'nowrap' as const,
  } as const,
  btnPublish: {
    padding: '0.5rem 1rem',
    background: V1.blue,
    color: 'var(--ap-on-primary)',
    border: 'none',
    borderRadius: 6,
    fontWeight: 600,
    fontSize: '0.8rem',
    cursor: 'pointer',
    whiteSpace: 'nowrap' as const,
  } as const,
  btnReject: {
    padding: '0.5rem 0.9rem',
    background: '#FFFFFF',
    color: '#DC2626',
    border: '1px solid #FECACA',
    borderRadius: 6,
    fontWeight: 600,
    fontSize: '0.8rem',
    cursor: 'pointer',
    whiteSpace: 'nowrap' as const,
  } as const,
  input: {
    padding: '0.45rem 0.7rem',
    border: '1px solid var(--ap-border)',
    borderRadius: 6,
    fontSize: '0.82rem',
    color: 'var(--ap-ink)',
  } as const,
};

export default function PublishingTasks() {
  const [submissions, setSubmissions] = useState<SubmissionPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'ALL' | SubmissionPost['submission_status']>('ALL');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [publishingId, setPublishingId] = useState<number | null>(null);
  const [publishPrice, setPublishPrice] = useState<Record<number, string>>({});
  const [publishListingType, setPublishListingType] = useState<Record<number, 'sale' | 'rent'>>({});
  const [rejectReason, setRejectReason] = useState<Record<number, string>>({});

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const list = await api.getSubmissions();
      setSubmissions(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load submission queue.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleAction = async (
    item: SubmissionPost,
    action: 'approve' | 'publish' | 'reject'
  ) => {
    setNotice('');
    setError('');
    setPublishingId(item.id);
    try {
      const priceVal = Number(publishPrice[item.id] ?? '');
      const lType = publishListingType[item.id];
      const reason = rejectReason[item.id]?.trim() || '';
      if (action === 'publish' && (!(priceVal > 0) || !Number.isFinite(priceVal) || !lType))
        throw new Error('Enter the verified listing price and select sale or rent before publishing.');
      if (action === 'reject' && !reason) throw new Error('Enter a reason for rejection.');
      const res = await api.updateSubmissionStatus({
        id: item.id,
        version: item.version,
        action,
        price: action === 'publish' ? priceVal : undefined,
        listing_type: lType,
        reason,
      });
      setNotice(
        action === 'publish'
          ? `Published ${item.property_serial} to Public Website Database (Property #${res.website_property_id ?? 'new'}).`
          : `Updated ${item.property_serial} status to ${res.submission_status}.`
      );
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update submission.');
    } finally {
      setPublishingId(null);
    }
  };

  const filtered = submissions.filter(
    (s) => filter === 'ALL' || s.submission_status === filter
  );

  return (
    <div>
      <div style={S.header}>
        <div>
          <h1 style={S.title}>Publishing tasks</h1>
          <p style={S.subtitle}>
            Review submitted marketing content and publish approved listings to the website.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          style={{
            padding: '0.5rem 0.95rem',
            borderRadius: 6,
            border: '1px solid var(--ap-border)',
            background: '#FFFFFF',
            color: 'var(--ap-ink)',
            fontWeight: 600,
            fontSize: '0.8rem',
            cursor: 'pointer',
            whiteSpace: 'nowrap',
          }}
        >
          Refresh Queue
        </button>
      </div>

      <div style={S.isolationBanner}>
        <div>
          <strong>Review before publishing:</strong> Approve submitted content before publishing it to the public website.
        </div>
        <span
          style={{
            background: 'var(--ap-canvas)',
            color: 'var(--ap-ink)',
            border: '1px solid var(--ap-border)',
            padding: '0.25rem 0.65rem',
            borderRadius: 6,
            fontWeight: 600,
            fontSize: '0.74rem',
            whiteSpace: 'nowrap',
          }}
        >
          Submitted → Published
        </span>
      </div>

      {notice && (
        <div
          style={{
            background: '#DCFCE7',
            border: '1px solid #86EFAC',
            color: '#166534',
            padding: '0.75rem 1rem',
            borderRadius: 10,
            marginBottom: '1rem',
            fontWeight: 600,
            fontSize: '0.86rem',
          }}
        >
          ✓ {notice}
        </div>
      )}

      {error && (
        <div
          style={{
            background: '#FEE2E2',
            border: '1px solid #FCA5A5',
            color: '#991B1B',
            padding: '0.75rem 1rem',
            borderRadius: 10,
            marginBottom: '1rem',
            fontWeight: 600,
            fontSize: '0.86rem',
          }}
        >
          ⚠ {error}
        </div>
      )}

      <div style={S.filterRow}>
        {(['ALL', 'Submitted', 'Approved', 'Published', 'Rejected'] as const).map((st) => (
          <button
            key={st}
            type="button"
            style={S.pill(filter === st)}
            onClick={() => setFilter(st)}
          >
            {st === 'ALL' ? `All Submissions (${submissions.length})` : `${st} (${submissions.filter((s) => s.submission_status === st).length})`}
          </button>
        ))}
      </div>

      {loading ? (
        <p style={{ color: 'var(--ap-muted)', fontSize: '0.9rem' }}>Loading isolated submission queue…</p>
      ) : filtered.length === 0 ? (
        <div style={{ ...S.card, textAlign: 'center', color: 'var(--ap-muted)', padding: '2.5rem' }}>
          No submission posts match the selected status filter.
        </div>
      ) : (
        filtered.map((item) => (
          <div key={item.id} style={S.card} data-testid={`submission-card-${item.id}`}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                flexWrap: 'wrap',
                gap: '0.75rem',
                marginBottom: '0.85rem',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                  <span style={S.serialBadge}>{item.property_serial}</span>
                  <span style={S.statusBadge(item.submission_status)}>{item.submission_status}</span>
                  <span style={{ fontSize: '0.8rem', color: 'var(--ap-muted)', fontWeight: 600 }}>
                    Platform: {item.social_platform}
                  </span>
                </div>
                <h3 style={{ margin: '0.5rem 0 0.2rem', fontSize: '1.05rem', color: 'var(--ap-ink)', fontWeight: 700 }}>
                  {item.property_type} — {item.address}
                </h3>
                <div style={{ fontSize: '0.82rem', color: 'var(--ap-muted)', fontVariantNumeric: 'tabular-nums' }}>
                  Customer / Owner: <strong>{item.customer_name}</strong> · Submitted by:{' '}
                  <strong>{item.submitted_by}</strong>
                  {item.website_property_id ? (
                    <>
                      {' '}
                      · Website Listing ID: <strong>#{item.website_property_id}</strong>
                    </>
                  ) : null}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                {item.submission_status === 'Submitted' && (
                  <button
                    type="button"
                    style={S.btnApprove}
                    disabled={publishingId === item.id}
                    onClick={() => void handleAction(item, 'approve')}
                  >
                    Approve Submission
                  </button>
                )}
                {item.submission_status === 'Approved' && (
                  <>
                    <input
                      type="number"
                      placeholder="Verified price USD"
                      value={publishPrice[item.id] ?? ''}
                      min="0.01"
                      step="0.01"
                      onChange={(e) =>
                        setPublishPrice((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      style={{ ...S.input, width: 135 }}
                      aria-label="Listing price USD"
                    />
                    <select
                      value={publishListingType[item.id] ?? ''}
                      onChange={(e) =>
                        setPublishListingType((prev) => ({
                          ...prev,
                          [item.id]: e.target.value as 'sale' | 'rent',
                        }))
                      }
                      style={S.input}
                      aria-label="Listing type"
                    >
                      <option value="" disabled>Select listing type</option>
                      <option value="sale">For Sale</option>
                      <option value="rent">For Rent</option>
                    </select>
                    <button
                      type="button"
                      style={S.btnPublish}
                      disabled={publishingId === item.id}
                      onClick={() => void handleAction(item, 'publish')}
                    >
                      Publish to Website
                    </button>
                  </>
                )}
                {item.submission_status !== 'Published' && item.submission_status !== 'Rejected' && (
                  <>
                    <input
                      type="text"
                      placeholder="Reason for rejection"
                      value={rejectReason[item.id] ?? ''}
                      onChange={(e) =>
                        setRejectReason((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      style={{ ...S.input, width: 170 }}
                      aria-label="Rejection reason"
                    />
                    <button
                      type="button"
                      style={S.btnReject}
                      disabled={publishingId === item.id}
                      onClick={() => void handleAction(item, 'reject')}
                    >
                      Reject
                    </button>
                  </>
                )}
              </div>
            </div>

            <div
              style={{
                background: 'var(--ap-canvas)',
                border: '1px solid var(--ap-canvas)',
                borderRadius: 8,
                padding: '0.75rem 0.95rem',
                fontSize: '0.85rem',
                color: 'var(--ap-ink)',
                lineHeight: 1.5,
              }}
            >
              <strong>Property Information Note:</strong> {item.property_info_note}
            </div>

            {item.rejected_reason && (
              <div
                style={{
                  marginTop: '0.6rem',
                  color: '#991B1B',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                }}
              >
                Rejected Reason: {item.rejected_reason}
              </div>
            )}

            <div style={S.photoGrid}>
              {(item.photos || []).map((photoUrl, idx) => (
                <div key={idx} style={{ position: 'relative' }}>
                  <img
                    src={photoUrl}
                    alt={`${item.property_serial} photo ${idx + 1}`}
                    style={S.photoThumb}
                  />
                  <span
                    style={{
                      position: 'absolute',
                      bottom: 6,
                      right: 6,
                      background: 'rgba(26,35,53,0.82)',
                      color: '#FFFFFF',
                      fontSize: '0.68rem',
                      fontWeight: 700,
                      padding: '0.1rem 0.4rem',
                      borderRadius: 4,
                    }}
                  >
                    #{idx + 1}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
