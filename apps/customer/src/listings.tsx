import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { BadgeCheck, Bell, Files, ImagePlus, MessageSquareText, Plus } from 'lucide-react';
import { CustomerApiError, customerId, type Agency, type ListingFields, type ListingStatus, type OwnedListing, type Page } from './api';
import { VerificationRequired } from './auth';
import { listingTitle } from './catalog';
import { localized, type TextKey } from './i18n';
import { useSession } from './session';
import { ActionLink, Busy, Button, Empty, ErrorNotice, Field, Header, Pagination, Select, Status, StatusIcon, TextArea, categories, dateLabel, useMutation, usePage, useRead } from './ui';
import { PrivatePhoto, UploadControl } from './uploads';

const editable = (status: ListingStatus) => ['draft', 'changes_requested', 'rejected'].includes(status);
const steps = ['Listing basics', 'Listing location', 'Listing pricing', 'Property specifications', 'Photos', 'Review and submit'] satisfies TextKey[];
const blank: ListingFields = {
  titleEn: '', titleDa: '', descriptionEn: '', descriptionDa: '', cityEn: '', cityDa: '', districtEn: '', districtDa: '',
  category: '', dealType: '', price: null, currency: 'USD', areaSqm: null, beds: null, baths: null, floor: null, photoIds: [],
};

function fieldsOf(listing?: OwnedListing): ListingFields {
  if (!listing) return blank;
  return {
    titleEn: listing.titleEn ?? '', titleDa: listing.titleDa ?? '', descriptionEn: listing.descriptionEn ?? '', descriptionDa: listing.descriptionDa ?? '',
    cityEn: listing.cityEn ?? '', cityDa: listing.cityDa ?? '', districtEn: listing.districtEn ?? '', districtDa: listing.districtDa ?? '',
    category: listing.category ?? '', dealType: listing.dealType ?? '', price: listing.price ?? null, currency: listing.currency ?? 'USD',
    areaSqm: listing.areaSqm ?? null, beds: listing.beds ?? null, baths: listing.baths ?? null, floor: listing.floor ?? null, photoIds: listing.photoIds ?? [],
  };
}

export function Dashboard() {
  const { profile, t, verified, language } = useSession();
  const listings = useRead<Page<OwnedListing>>('/listings?limit=100');
  const agency = useRead<Agency | null>(profile?.accountType === 'company' ? '/agency' : null);
  const metrics = [['draft', 'Draft'], ['pending_review', 'Pending review'], ['published', 'Published']] as const;
  const recent = listings.data?.items.slice().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 3);
  return <div className="c-page">
    <Header title={t('Dashboard')} subtitle={t('Manage listings and keep track of your inquiries.')}><ActionLink to="/listings/new" primary><Plus size={18} aria-hidden="true" />{t('Add listing')}</ActionLink></Header>
    <div className="ap-ui-panel c-account-summary"><div><strong dir="auto">{profile?.fullName}</strong><p>{t(profile?.accountType === 'company' ? 'Company' : 'Individual')} · {t('Free account')}</p></div>{verified ? <span className="c-status ap-ui-status-positive"><BadgeCheck size={16} aria-hidden="true" />{t('Email verified')}</span> : <ActionLink to="/verify" state={{ returnTo: '/dashboard' }}>{t('Verify your email')}</ActionLink>}</div>
    {!verified && <p className="c-muted">{t('Email verification enables uploads, listing submission and messages. You can prepare a draft before verifying.')}</p>}
    {listings.pending && <Busy />}<ErrorNotice error={listings.error} retry={listings.reload} />
    {listings.data && <div className="c-metrics">{metrics.map(([state, label]) => <Link className="ap-ui-panel c-metric" to={`/listings?status=${state}`} key={state}><span><StatusIcon status={state} size={20} />{t(label)}</span><strong dir="ltr">{listings.data?.nextOffset != null ? '≥ ' : ''}{listings.data?.items.filter(listing => listing.status === state).length}</strong></Link>)}</div>}
    <div className="c-dashboard-grid"><section className="ap-ui-panel c-dashboard-section"><h2>{t('Recent activity')}</h2>{recent?.length === 0 && <p className="c-muted">{t('No recent activity.')}</p>}
      {recent?.map(listing => <Link className="c-record-row" to={`/listings/${customerId(listing.id)}/review`} key={listing.id}><span><strong dir="auto">{listingTitle(listing, language, t('Untitled listing'))}</strong><small>{dateLabel(listing.updatedAt, language)}</small></span><Status status={listing.status} /></Link>)}</section>
    <section className="ap-ui-panel c-dashboard-section"><h2>{t('Customer workspace')}</h2><div className="c-workspace-links"><ActionLink to="/listings"><Files size={18} aria-hidden="true" />{t('My listings')}</ActionLink><ActionLink to="/inquiries"><MessageSquareText size={18} aria-hidden="true" />{t('Inquiries')}</ActionLink><ActionLink to="/notifications"><Bell size={18} aria-hidden="true" />{t('Notifications')}</ActionLink></div>
      {profile?.accountType === 'company' && <div className="c-company-verification"><div className="c-section-heading"><h3>{t('Company verification')}</h3>{agency.data && <Status status={agency.data.status} />}</div><p className="c-muted">{t('Company approval is separate from email verification and is required before submitting company listings.')}</p>{agency.pending && <Busy />}<ErrorNotice error={agency.error} retry={agency.reload} /><ActionLink to="/agency/status">{t('View status')}</ActionLink></div>}
    </section></div>
  </div>;
}

export function ListingsPage() {
  const { language, t } = useSession();
  const [params] = useSearchParams();
  const filter = params.get('status');
  const page = usePage<OwnedListing>('/listings?limit=50');
  const statuses = ['draft', 'pending_review', 'published'] as const;
  const rows = page.data?.items.filter(listing => !filter || listing.status === filter);
  return <div className="c-page"><Header title={t('My listings')} back="/dashboard"><ActionLink to="/listings/new" primary><Plus size={18} aria-hidden="true" />{t('Add listing')}</ActionLink></Header>
    <nav className="c-tabs" aria-label={t('Status')}><Link to="/listings" aria-current={!filter ? 'page' : undefined}><Files size={17} aria-hidden="true" />{t('All properties')}</Link>{statuses.map((value, index) => <Link key={value} to={`/listings?status=${value}`} aria-current={filter === value ? 'page' : undefined}><StatusIcon status={value} size={17} />{t((['Draft', 'Pending review', 'Published'] as const)[index])}</Link>)}</nav>
    {page.pending && <Busy />}<ErrorNotice error={page.error} retry={page.reload} />
    {rows?.length === 0 && page.data?.nextOffset == null && <Empty title="No listings yet." action={<ActionLink to="/listings/new">{t('Add listing')}</ActionLink>} />}
    {!!rows?.length && <div className="ap-ui-panel c-record-list">{rows.map(listing => <Link className="c-record-row" to={`/listings/${customerId(listing.id)}/review`} key={listing.id}><span><strong dir="auto">{listingTitle(listing, language, t('Untitled listing'))}</strong><small>{dateLabel(listing.updatedAt, language)}</small></span><Status status={listing.status} /></Link>)}</div>}
    <Pagination page={page} />
  </div>;
}

export function ListingEditorPage({ create = false }: { create?: boolean }) {
  const { id } = useParams();
  const { t } = useSession();
  const source = useRead<OwnedListing>(create || !id ? null : `/listings/${customerId(id)}`);
  return <div className="c-page"><Header title={t(create ? 'Add listing' : 'Edit listing')} back={id && !create ? `/listings/${customerId(id)}/review` : '/listings'} />
    {source.pending && <Busy />}<ErrorNotice error={source.error} retry={source.reload} />
    {(create || source.data) && (source.data && !editable(source.data.status) ? <ActionLink to={`/listings/${customerId(source.data.id)}/review`}>{t('View status')}</ActionLink> : <ListingEditor key={source.data?.id || 'new'} listing={source.data} reload={source.reload} />)}
  </div>;
}

function ListingEditor({ listing, reload }: { listing?: OwnedListing; reload: () => void }) {
  const { api, t, language, verified, profile } = useSession();
  const agency = useRead<Agency | null>(profile?.accountType === 'company' ? '/agency' : null);
  const [params, setParams] = useSearchParams();
  const requested = Number(params.get('step') || '1');
  const step = Number.isInteger(requested) && requested >= 1 && requested <= steps.length ? requested - 1 : 0;
  const [draft, setDraft] = useState(() => fieldsOf(listing));
  const [record, setRecord] = useState(listing);
  const [saved, setSaved] = useState(false);
  const [uploading, setUploading] = useState(false);
  const mutation = useMutation();
  const navigate = useNavigate();
  const disabled = uploading || mutation.busy;
  const set = <Key extends keyof ListingFields>(key: Key, value: ListingFields[Key]) => {
    setDraft(previous => ({ ...previous, [key]: value }));
    setSaved(false);
  };
  const goTo = (index: number) => setParams({ step: String(index + 1) }, { replace: true });
  const save = (next?: number) => void mutation.run(async () => {
    const body = { ...draft, category: draft.category || null, dealType: draft.dealType || null };
    const changed = !record || JSON.stringify(draft) !== JSON.stringify(fieldsOf(record));
    const result = changed ? record
      ? await api.request<OwnedListing>(`/listings/${customerId(record.id)}`, { method: 'PATCH', body: { ...body, version: record.version } })
      : await api.request<OwnedListing>('/listings', { method: 'POST', body }) : record;
    setRecord(result);
    setDraft(fieldsOf(result));
    setSaved(true);
    if (!record) navigate(`/listings/${customerId(result.id)}/edit?step=${(next ?? step) + 1}`, { replace: true });
    else if (next !== undefined) goTo(next);
  });
  const complete = !!((draft.titleEn.trim() || draft.titleDa.trim()) && (draft.descriptionEn.trim() || draft.descriptionDa.trim()) && (draft.cityEn.trim() || draft.cityDa.trim()) && (draft.districtEn.trim() || draft.districtDa.trim()) && draft.category && draft.dealType && Number(draft.price) > 0 && Number(draft.areaSqm) > 0 && draft.photoIds.length);
  const dirty = !record || JSON.stringify(draft) !== JSON.stringify(fieldsOf(record));
  const intakeOpen = !!profile?.policy.intakeConfigured;
  const eligible = profile?.accountType === 'company' ? agency.data?.status === 'approved' : profile?.policy.individualActiveLimit != null;
  const submit = () => void mutation.run(async () => {
    if (!record || dirty) return;
    const result = await api.request<OwnedListing>(`/listings/${customerId(record.id)}/submit`, { method: 'POST', body: { version: record.version } });
    navigate(`/listings/${customerId(result.id)}/review`, { replace: true });
  });
  const text = (key: 'titleEn' | 'titleDa' | 'cityEn' | 'cityDa' | 'districtEn' | 'districtDa', label: TextKey, maxLength = 120) => <Field label={t(label)} value={draft[key]} disabled={disabled} onChange={event => set(key, event.target.value)} maxLength={maxLength} dir={key.endsWith('Da') ? 'rtl' : 'ltr'} />;
  const numeric = (key: 'beds' | 'baths' | 'floor', label: TextKey) => <Field label={t(label)} type="number" inputMode="numeric" min={key === 'floor' ? -10 : 0} max={key === 'floor' ? 300 : 100} step="1" disabled={disabled} value={draft[key] ?? ''} onChange={event => set(key, event.target.value === '' ? null : event.target.valueAsNumber)} dir="ltr" />;

  return <div className="c-editor"><ol className="c-step-list" aria-label={t('Edit listing')}>{steps.map((label, index) => <li key={label} aria-current={step === index ? 'step' : undefined}><span>{index + 1}</span>{t(label)}</li>)}</ol>
    <form className="ap-ui-panel c-editor-form c-form" onSubmit={event => { event.preventDefault(); save(step < steps.length - 1 ? step + 1 : undefined); }}>
      <h2>{t(steps[step])}</h2>
      {!!record?.reviewNote && <div className="c-callout"><div><strong>{t('Review note')}</strong><p dir="auto">{record.reviewNote}</p></div></div>}
      {step === 0 && <><div className="c-form-grid">{text('titleEn', 'Title in English', 180)}{text('titleDa', 'Title in Dari', 180)}
        <Select label={t('Category')} value={draft.category} disabled={disabled} onChange={event => set('category', event.target.value as ListingFields['category'])}><option value="">{t('Choose an option')}</option>{Object.entries(categories).map(([key, label]) => <option key={key} value={key}>{t(label)}</option>)}</Select>
        <Select label={t('Sale or rent')} value={draft.dealType} disabled={disabled} onChange={event => set('dealType', event.target.value as ListingFields['dealType'])}><option value="">{t('Choose an option')}</option><option value="sale">{t('Buy')}</option><option value="rent">{t('Rent')}</option></Select></div>
        <TextArea label={t('Description in English')} value={draft.descriptionEn} disabled={disabled} maxLength={4000} onChange={event => set('descriptionEn', event.target.value)} dir="ltr" /><TextArea label={t('Description in Dari')} value={draft.descriptionDa} disabled={disabled} maxLength={4000} onChange={event => set('descriptionDa', event.target.value)} dir="rtl" />
      </>}
      {step === 1 && <div className="c-form-grid">{text('cityEn', 'City in English', 100)}{text('cityDa', 'City in Dari', 100)}{text('districtEn', 'District in English')}{text('districtDa', 'District in Dari')}</div>}
      {step === 2 && <div className="c-form-grid"><Field label={t('Price')} type="number" min="0.01" step="0.01" value={draft.price ?? ''} onChange={event => set('price', event.target.value || null)} disabled={disabled} dir="ltr" /><Select label={t('Currency')} value={draft.currency} onChange={event => set('currency', event.target.value as ListingFields['currency'])} disabled={disabled}><option value="USD">USD</option><option value="AFN">AFN</option></Select></div>}
      {step === 3 && <div className="c-form-grid"><Field label={t('Area (m²)')} type="number" min="0.01" step="0.01" value={draft.areaSqm ?? ''} onChange={event => set('areaSqm', event.target.value || null)} disabled={disabled} dir="ltr" />{numeric('beds', 'Bedrooms')}{numeric('baths', 'Bathrooms')}{numeric('floor', 'Floor')}</div>}
      {step === 4 && <><div className="c-photo-grid">{draft.photoIds.map(id => <PrivatePhoto id={id} key={id} disabled={disabled} onRemove={() => set('photoIds', draft.photoIds.filter(photo => photo !== id))} />)}</div>
        <p className="c-muted"><ImagePlus size={17} aria-hidden="true" /> {t('Up to 12 JPEG, PNG or WebP images, 5 MB each.')}</p>{verified ? <UploadControl purpose="listing_photo" label={t('Add photos')} onUpload={id => set('photoIds', [...draft.photoIds, id])} onBusyChange={setUploading} disabled={disabled || draft.photoIds.length >= 12} /> : <VerificationRequired />}
      </>}
      {step === 5 && <><h3 dir="auto">{localized(language, draft.titleEn, draft.titleDa) || t('Untitled listing')}</h3><p className="c-preline" dir="auto">{localized(language, draft.descriptionEn, draft.descriptionDa)}</p>
        <dl className="c-specifications"><div><dt>{t('Location')}</dt><dd>{[localized(language, draft.cityEn, draft.cityDa), localized(language, draft.districtEn, draft.districtDa)].filter(Boolean).join(' · ') || '—'}</dd></div><div><dt>{t('Price')}</dt><dd dir="ltr">{draft.price ? `${draft.price} ${draft.currency}` : '—'}</dd></div><div><dt>{t('Area (m²)')}</dt><dd>{draft.areaSqm || '—'}</dd></div><div><dt>{t('Photos')}</dt><dd>{draft.photoIds.length}</dd></div></dl>
        {!complete && <p className="c-callout">{t('Complete a title, description, location, category, price, area and photo before submitting.')}</p>}
        {!verified && <VerificationRequired />}{!intakeOpen && <p className="c-callout">{t('Listing intake is not open yet.')}</p>}
        {!eligible && (profile?.accountType === 'company' ? <div className="c-callout"><div><p>{t('An approved company application is required before listing submission.')}</p><ActionLink to="/agency/status">{t('Finish company verification')}</ActionLink></div></div> : <p className="c-callout">{t('Individual listing intake is awaiting an active listing allowance.')}</p>)}
        <ErrorNotice error={agency.error} retry={agency.reload} />
      </>}
      <ErrorNotice error={mutation.error} />
      {mutation.error instanceof CustomerApiError && mutation.error.code === 'VERSION_CONFLICT' && record && <Button onClick={reload}>{t('Reload record')}</Button>}
      {saved && <p className="c-success" role="status">{t('Draft saved.')}</p>}
      <div className="c-form-actions">
        {step > 0 && <Button disabled={disabled} onClick={() => goTo(step - 1)}>{t('Back')}</Button>}
        <Button disabled={disabled} onClick={event => { if (event.currentTarget.form?.reportValidity()) save(); }}>{t('Save draft')}</Button>
        {step < steps.length - 1 ? <Button type="submit" primary disabled={disabled}>{t(mutation.busy ? 'Working…' : 'Continue')}</Button> : <Button primary disabled={disabled || !complete || !verified || !intakeOpen || !eligible || dirty} onClick={submit}>{t(mutation.busy ? 'Working…' : 'Submit for review')}</Button>}
      </div>
    </form>
  </div>;
}

export function ListingStatusPage() {
  const { id = '' } = useParams();
  const { t } = useSession();
  const source = useRead<OwnedListing>(`/listings/${customerId(id)}`);
  return <div className="c-page"><Header title={t('Listing review')} back="/listings" />{source.pending && <Busy />}<ErrorNotice error={source.error} retry={source.reload} />
    {source.data && <ListingStatusDetails key={`${source.data.id}:${source.data.version}`} listing={source.data} reload={source.reload} />}
  </div>;
}

function ListingStatusDetails({ listing, reload }: { listing: OwnedListing; reload: () => void }) {
  const { api, t, language, verified } = useSession();
  const mutation = useMutation();
  const [confirmation, setConfirmation] = useState<{ label: TextKey; value: ListingStatus }>();
  const actions: { label: TextKey; value: ListingStatus }[] = [];
  if (listing.status === 'published') actions.push(listing.dealType === 'rent' ? { label: 'Mark rented', value: 'rented' } : { label: 'Mark sold', value: 'sold' });
  if (listing.status === 'published' || listing.status === 'pending_review' || editable(listing.status)) actions.push({ label: 'Withdraw listing', value: 'withdrawn' });
  return <div className="ap-ui-panel c-status-panel"><div className="c-section-heading"><h2 dir="auto">{listingTitle(listing, language, t('Untitled listing'))}</h2><Status status={listing.status} /></div>
    <p className="c-muted">{t('Updated')} {dateLabel(listing.updatedAt, language)}</p>
    {listing.reviewNote && <div className="c-callout"><div><strong>{t('Review note')}</strong><p dir="auto" className="c-preline">{listing.reviewNote}</p></div></div>}
    <div className="c-photo-grid">{listing.photoIds?.map(id => <PrivatePhoto key={id} id={id} />)}</div>
    <ErrorNotice error={mutation.error} />
    {mutation.error instanceof CustomerApiError && mutation.error.code === 'VERSION_CONFLICT' && <Button onClick={reload}>{t('Reload record')}</Button>}
    <div className="c-form-actions">{editable(listing.status) && <ActionLink to={`/listings/${customerId(listing.id)}/edit`} primary>{t('Edit listing')}</ActionLink>}
      {listing.status === 'published' && <ActionLink to={`/properties/${customerId(listing.id)}`}>{t('View property')}</ActionLink>}
      {!confirmation && verified && actions.map(action => <Button key={action.value} onClick={() => setConfirmation(action)}>{t(action.label)}</Button>)}
    </div>
    {confirmation && <div className="c-callout" role="group" aria-label={t('Confirm status change')}><div><strong>{t(confirmation.label)}</strong><div className="c-form-actions"><Button disabled={mutation.busy} onClick={() => setConfirmation(undefined)}>{t('Cancel')}</Button><Button primary disabled={mutation.busy} onClick={() => void mutation.run(async () => {
      await api.request(`/listings/${customerId(listing.id)}/status`, { method: 'PATCH', body: { version: listing.version, status: confirmation.value } });
      reload();
    })}>{t('Confirm status change')}</Button></div></div></div>}
    {!verified && actions.length > 0 && <VerificationRequired />}
  </div>;
}
