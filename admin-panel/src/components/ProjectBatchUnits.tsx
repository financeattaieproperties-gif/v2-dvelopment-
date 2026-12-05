import type { ProjectUnitInput } from '../api';
import { Copy, FileText, Trash2 } from 'lucide-react';
import { V1 } from './variant1';
import { batchRowLabel, MAX_PROJECT_BATCH, projectBatchLabels, type StagedProjectUnit } from './projectBatch';

const control = { width: '100%', minWidth: 82, minHeight: 44, padding: '0.5rem', color: V1.ink, background: V1.surface, border: `1px solid ${V1.border}`, borderRadius: 6, font: 'inherit' };
const action = { minHeight: 40, padding: '0.4rem 0.7rem', color: V1.ink, background: V1.surface, border: `1px solid ${V1.border}`, borderRadius: 6, cursor: 'pointer', font: 'inherit' };
type Props = {
  rows: StagedProjectUnit[];
  onChange: (rows: StagedProjectUnit[]) => void;
  onAdd: () => void;
  onDetails: (row: StagedProjectUnit) => void;
  disabled: boolean;
  actionsDisabled?: boolean;
};

export default function ProjectBatchUnits({ rows, onChange, onAdd, onDetails, disabled, actionsDisabled = false }: Props) {
  const t = projectBatchLabels();
  const update = (id: string, key: keyof ProjectUnitInput, value: unknown) => {
    if (!disabled) onChange(rows.map(row => row._tempId === id ? { ...row, [key]: value } : row));
  };
  const numericFields = [
    ['floor', t.floor, -128, 127, 1], ['beds', t.beds, 0, 127, 1], ['baths', t.baths, 0, 127, 1],
    ['area', t.area, 0, 999999.99, 0.01], ['price', t.price, 0, 9999999999.99, 0.01],
  ] as const;
  return <section data-project-batch dir={localStorage.getItem('lang') === 'fa' ? 'rtl' : 'ltr'} aria-label={t.title} style={{ marginBlock: '1.5rem', minWidth: 0 }}>
    <div style={{ display: 'flex', gap: '0.7rem', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center' }}>
      <h2 style={{ fontSize: '1rem', color: V1.ink }}>{t.title} ({rows.length})</h2>
      <button type="button" style={{ ...action, color: 'var(--ap-on-primary)', background: V1.blue }} disabled={disabled || actionsDisabled || rows.length >= MAX_PROJECT_BATCH} onClick={onAdd}>{t.add}</button>
    </div>
    <p style={{ fontSize: '0.82rem', color: V1.slate }}>{rows.length ? t.hint : t.empty}</p>
    {rows.length > 0 && <div role="region" aria-label={t.title} tabIndex={0} style={{ overflowX: 'auto', maxWidth: '100%', border: `1px solid ${V1.border}`, borderRadius: 6 }}>
      <table style={{ width: '100%', minWidth: 1200, borderCollapse: 'collapse', textAlign: 'start', fontSize: '0.82rem', fontVariantNumeric: 'tabular-nums' }}>
        <thead><tr style={{ background: V1.canvas, color: V1.slate }}>
          {[t.unit, t.titleField, ...numericFields.map(field => field[1]), t.currency, t.status, t.actions].map((label, index) => <th key={label} scope="col" style={{ textAlign: 'start', padding: '0.7rem 0.4rem', fontWeight: 600, ...(index === 0 ? { position: 'sticky', insetInlineStart: 0, zIndex: 2, background: V1.canvas } as const : {}) }}>{label}</th>)}
        </tr></thead>
        <tbody>{rows.map((row, index) => <tr key={row._tempId} style={{ borderTop: `1px solid ${V1.border}` }}>
          <td style={{ padding: 4, position: 'sticky', insetInlineStart: 0, zIndex: 1, background: V1.surface }}><input form="project-form" style={{ ...control, minWidth: 115 }} aria-label={batchRowLabel(t.unit, index + 1)} required maxLength={80} value={row.unit_number} onChange={event => update(row._tempId, 'unit_number', event.target.value)} disabled={disabled} /></td>
          <td style={{ padding: 4 }}><input form="project-form" style={{ ...control, minWidth: 150 }} aria-label={batchRowLabel(t.titleField, index + 1)} maxLength={255} value={row.title ?? ''} onChange={event => update(row._tempId, 'title', event.target.value || null)} disabled={disabled} /></td>
          {numericFields.map(([key, label, min, max, step]) => <td key={key} style={{ padding: 4 }}><input form="project-form" style={{ ...control, minWidth: key === 'price' ? 145 : key === 'area' ? 110 : 82 }} aria-label={batchRowLabel(label, index + 1)} type="number" min={min} max={max} step={step} value={row[key] ?? ''} onChange={event => update(row._tempId, key, event.target.value === '' ? null : Number(event.target.value))} disabled={disabled} /></td>)}
          <td style={{ padding: 4 }}><input form="project-form" style={control} aria-label={batchRowLabel(t.currency, index + 1)} required pattern="[A-Z]{3}" maxLength={3} value={row.currency} onChange={event => update(row._tempId, 'currency', event.target.value.toUpperCase())} disabled={disabled} /></td>
          <td style={{ padding: 4 }}><select form="project-form" style={control} aria-label={batchRowLabel(t.status, index + 1)} value={row.status} onChange={event => update(row._tempId, 'status', event.target.value)} disabled={disabled}>
            {(['available', 'reserved', 'sold', 'rented'] as const).map(status => <option key={status} value={status}>{t[status]}</option>)}
          </select></td>
          <td style={{ padding: 4 }}><div style={{ display: 'flex', gap: 4 }}>
            <button type="button" style={action} title={t.duplicate} aria-label={`${t.duplicate} ${index + 1}`} disabled={disabled || actionsDisabled || rows.length >= MAX_PROJECT_BATCH} onClick={() => onChange([...rows, { ...row, unit_number: '', gallery_images: [...(row.gallery_images ?? [])], _tempId: crypto.randomUUID() }])}><Copy size={16} aria-hidden="true" /></button>
            <button type="button" style={action} title={t.remove} aria-label={`${t.remove} ${index + 1}`} disabled={disabled || actionsDisabled} onClick={() => onChange(rows.filter(item => item._tempId !== row._tempId))}><Trash2 size={16} aria-hidden="true" /></button>
            <button type="button" style={action} title={t.details} aria-label={`${t.details} ${index + 1}`} aria-controls="project-unit-editor" disabled={disabled || actionsDisabled} onClick={() => onDetails(row)}><FileText size={16} aria-hidden="true" /></button>
          </div></td>
        </tr>)}</tbody>
      </table>
    </div>}
  </section>;
}
