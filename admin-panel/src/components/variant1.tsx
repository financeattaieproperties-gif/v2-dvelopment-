import type { CSSProperties } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';

export const V1 = {
  blue: 'var(--ap-primary)',
  blueHover: 'var(--admin-link)',
  link: 'var(--admin-link)',
  blueSoft: 'var(--ap-primary-soft)',
  green: 'var(--ap-positive)',
  positiveText: 'var(--admin-positive-text)',
  greenSoft: 'var(--ap-positive-soft)',
  slate: 'var(--ap-muted)',
  slateSoft: 'var(--ap-canvas)',
  canvas: 'var(--ap-canvas)',
  surface: 'var(--ap-surface)',
  rail: 'var(--alabaster-rail-bg, #FBFBFD)',
  border: 'var(--ap-border)',
  borderSoft: 'var(--admin-control-border)',
  ink: 'var(--ap-ink)',
  danger: '#B91C1C',
  dangerSoft: '#FEF2F2',
  dangerBorder: '#FECACA',
} as const;

export type V1Tone = 'green' | 'blue' | 'slate' | 'danger';

export function v1BadgeStyle(tone: V1Tone): CSSProperties {
  const map: Record<V1Tone, { bg: string; color: string; border: string }> = {
    green: { bg: V1.greenSoft, color: '#0F7A3A', border: '#BDE8CE' },
    blue: { bg: V1.blueSoft, color: V1.blueHover, border: 'var(--admin-info-border)' },
    slate: { bg: V1.slateSoft, color: 'var(--ap-muted)', border: V1.border },
    danger: { bg: V1.dangerSoft, color: V1.danger, border: V1.dangerBorder },
  };
  const c = map[tone];
  return {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 5,
    padding: '0.22rem 0.6rem',
    borderRadius: 6,
    fontSize: '0.74rem',
    fontWeight: 600,
    background: c.bg,
    color: c.color,
    border: `1px solid ${c.border}`,
    fontVariantNumeric: 'tabular-nums',
    whiteSpace: 'nowrap',
  };
}

export const V1_STYLES = {
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1.25rem',
    flexWrap: 'wrap' as const,
    gap: '0.75rem',
  } as const,
  title: {
    fontSize: 'clamp(1.45rem, 3vw, 1.9rem)',
    fontWeight: 700,
    margin: 0,
    color: V1.ink,
    fontVariantNumeric: 'tabular-nums',
    letterSpacing: '-0.015em',
  } as const,
  subtitle: {
    fontSize: '0.84rem',
    color: V1.slate,
    margin: '0.22rem 0 0',
  } as const,
  primaryBtn: {
    padding: '0.6rem 1rem',
    minHeight: 44,
    background: V1.blue,
    color: 'var(--ap-on-primary)',
    border: 'none',
    borderRadius: 6,
    fontWeight: 600,
    cursor: 'pointer',
    fontSize: '0.84rem',
    whiteSpace: 'nowrap' as const,
  } as const,
  secondaryBtn: {
    padding: '0.52rem 0.95rem',
    minHeight: 44,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.45rem',
    background: V1.surface,
    color: V1.ink,
    border: `1px solid ${V1.border}`,
    borderRadius: 6,
    fontWeight: 600,
    cursor: 'pointer',
    fontSize: '0.82rem',
    whiteSpace: 'nowrap' as const,
  } as const,
  dangerBtn: {
    minHeight: 44,
    padding: '0.32rem 0.75rem',
    background: V1.surface,
    color: V1.danger,
    border: `1px solid ${V1.dangerBorder}`,
    borderRadius: 6,
    cursor: 'pointer',
    fontSize: '0.78rem',
    fontWeight: 600,
  } as const,
  toolbar: {
    display: 'flex',
    flexWrap: 'wrap' as const,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '0.75rem',
    marginBottom: '1rem',
  } as const,
  searchInput: {
    minHeight: 44,
    padding: '0.55rem 0.85rem',
    border: `1px solid ${V1.border}`,
    borderRadius: 8,
    fontSize: '0.84rem',
    color: V1.ink,
    background: V1.surface,
    width: 'min(100%, 360px)',
    outline: 'none',
  } as const,
  filterRow: {
    display: 'flex',
    gap: '0.45rem',
    flexWrap: 'wrap' as const,
    alignItems: 'center',
  } as const,
  filterPill: (active: boolean): CSSProperties => ({
    minHeight: 44,
    padding: '0.38rem 0.8rem',
    borderRadius: 999,
    border: `1px solid ${active ? V1.blue : V1.border}`,
    background: active ? V1.blueSoft : V1.surface,
    color: active ? V1.blueHover : V1.slate,
    fontWeight: 600,
    fontSize: '0.78rem',
    cursor: 'pointer',
    fontVariantNumeric: 'tabular-nums',
    whiteSpace: 'nowrap',
  }),
  card: {
    background: V1.surface,
    borderRadius: 8,
    border: `1px solid ${V1.border}`,
    overflow: 'hidden',
  } as const,
  table: {
    width: '100%',
    borderCollapse: 'collapse' as const,
    background: V1.surface,
  } as const,
  th: {
    padding: '0.7rem 1rem',
    background: V1.canvas,
    textAlign: 'start' as const,
    fontSize: '0.75rem',
    fontWeight: 600,
    color: V1.slate,
    borderBottom: `1px solid ${V1.border}`,
    whiteSpace: 'nowrap' as const,
  } as const,
  td: {
    padding: '0.75rem 1rem',
    borderBottom: `1px solid ${V1.slateSoft}`,
    fontSize: '0.84rem',
    verticalAlign: 'middle' as const,
    color: V1.ink,
    fontVariantNumeric: 'tabular-nums',
  } as const,
};

export function V1Pagination({
  page,
  pageSize,
  total,
  onPageChange,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (nextPage: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = total === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const end = Math.min(total, safePage * pageSize);

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '0.75rem',
        flexWrap: 'wrap',
        padding: '0.75rem 1rem',
        background: V1.surface,
        borderTop: `1px solid ${V1.border}`,
        fontSize: '0.8rem',
        color: V1.slate,
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      <span>
        Showing <strong style={{ color: V1.ink }}>{start}</strong>–<strong style={{ color: V1.ink }}>{end}</strong> of{' '}
        <strong style={{ color: V1.ink }}>{total}</strong>
      </span>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
        <button
          type="button"
          onClick={() => onPageChange(safePage - 1)}
          disabled={safePage <= 1}
          style={{
            ...V1_STYLES.secondaryBtn,
            padding: '0.34rem 0.7rem',
            fontSize: '0.78rem',
            opacity: safePage <= 1 ? 0.45 : 1,
            cursor: safePage <= 1 ? 'not-allowed' : 'pointer',
          }}
        >
          <ArrowLeft size={16} className="admin-directionalIcon" aria-hidden="true" /> Previous
        </button>
        <span style={{ padding: '0 0.4rem', fontWeight: 600, color: V1.ink }}>
          Page {safePage} / {totalPages}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(safePage + 1)}
          disabled={safePage >= totalPages}
          style={{
            ...V1_STYLES.secondaryBtn,
            padding: '0.34rem 0.7rem',
            fontSize: '0.78rem',
            opacity: safePage >= totalPages ? 0.45 : 1,
            cursor: safePage >= totalPages ? 'not-allowed' : 'pointer',
          }}
        >
          Next <ArrowRight size={16} className="admin-directionalIcon" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
