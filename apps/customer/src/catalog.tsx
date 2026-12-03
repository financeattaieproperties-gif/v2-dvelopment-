import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowUpRight, Building2, ChevronLeft, ChevronRight, Heart, House, KeyRound, MapPin, Search as SearchIcon, SlidersHorizontal } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import type { Property, Project } from '../../../src/lib/dbService';
import { mountSwipeNavigation } from '../../../packages/customer-design-system/interactions.mjs';
import welcomeImage from '../../../src/assets/images/stitch_hero_kabul_panorama.jpg';
import { customerId, type CatalogListing, type Inquiry, type Page } from './api';
import { VerificationRequired } from './auth';
import { localized } from './i18n';
import { useSession } from './session';
import { ActionLink, Busy, Button, Empty, ErrorNotice, Field, Header, Pagination, Select, Status, SwipeGallery, TextArea, categories, useMutation, usePage, useRead } from './ui';

const recentSearchKey = 'attaie-customer-recent-searches';
function getRecentSearches(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(recentSearchKey) || '[]');
    return Array.isArray(parsed) ? parsed.filter((value): value is string => typeof value === 'string').slice(0, 5) : [];
  } catch { return []; }
}

function saveRecentSearch(query: string) {
  try {
    const recent = getRecentSearches().filter(value => value !== query);
    localStorage.setItem(recentSearchKey, JSON.stringify([query, ...recent].slice(0, 5)));
  } catch { /* Search stays available if local storage is disabled. */ }
}

export function Welcome() {
  const { t, user, authReady } = useSession();
  const reduce = useReducedMotion();
  return <section className="c-welcome">
    <img className="c-welcome-image" src={welcomeImage} alt="" fetchPriority="high" />
    <motion.div className="c-welcome-content" initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .3 }}>
      <h1>{t('Gateway of Transparent Dealings')}</h1>
      <div className="c-actions"><ActionLink to="/" primary>{t('Explore properties')}<ArrowUpRight size={18} aria-hidden="true" /></ActionLink>
        {authReady && (user ? <ActionLink to="/dashboard">{t('Dashboard')}</ActionLink> : <><ActionLink to="/login">{t('Sign in')}</ActionLink><ActionLink to="/register">{t('Create account')}</ActionLink></>)}
      </div>
    </motion.div>
  </section>;
}

function useWebsiteList<T>(path: string | null) {
  const [state, setState] = useState<{ path: string; revision: number; data?: T[]; error?: unknown }>();
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    fetch(path, { signal: controller.signal, credentials: 'omit' }).then(async response => {
      if (!response.ok) throw new Error(String(response.status));
      const data: unknown = await response.json();
      if (!Array.isArray(data)) throw new Error('Invalid catalog');
      if (!controller.signal.aborted) setState({ path, revision, data });
    }).catch(error => { if (!controller.signal.aborted) setState({ path, revision, error }); });
    return () => controller.abort();
  }, [path, revision]);
  const active = state?.path === path && state.revision === revision ? state : undefined;
  return { data: active?.data, error: active?.error, pending: !!path && !active, reload: () => setRevision(value => value + 1) };
}

const mediaUrl = (image?: string | null) => image && /^(?:\/(?!\/)|https?:\/\/)/i.test(image) ? image : null;

export function listingTitle(listing: CatalogListing, language: ReturnType<typeof useSession>['language'], fallback: string) {
  return localized(language, listing.titleEn, listing.titleDa) || fallback;
}

function priceLabel(amount: string | null, currency: string, language: string) {
  return amount !== null && Number.isFinite(Number(amount))
    ? new Intl.NumberFormat(language === 'fa' ? 'fa-AF' : 'en', { numberingSystem: 'latn', style: 'currency', currency, maximumFractionDigits: 2 }).format(Number(amount)) : null;
}

function PropertyImage({ image, alt = '', priority = false }: { image?: string | null; alt?: string; priority?: boolean }) {
  const { t } = useSession();
  const [failed, setFailed] = useState<string>();
  const src = mediaUrl(image);
  return src && failed !== src ? <img alt={alt} src={src} loading={priority ? 'eager' : 'lazy'} onError={() => setFailed(src)} /> : <span className="c-image-fallback"><Building2 size={30} aria-hidden="true" /><span className="c-sr-only">{t('No listing photos')}</span></span>;
}

function MediaCard({ image, title, location, children, to, href, featured = false }: {
  image?: string | null; title: string; location?: string; children?: ReactNode; to?: string; href?: string; featured?: boolean;
}) {
  const content = <><div className="c-card-image"><PropertyImage image={image} priority={featured} /></div><div className="c-card-body"><h3 dir="auto">{title}</h3>{location && <p dir="auto"><MapPin size={14} aria-hidden="true" />{location}</p>}{children}<ArrowUpRight className="c-card-arrow c-directional" size={17} aria-hidden="true" /></div></>;
  const classes = `ap-ui-panel c-property-card ${featured ? 'c-featured-card' : ''}`;
  return to ? <Link to={to} className={classes}>{content}</Link> : <a href={href} className={classes}>{content}</a>;
}

export function CatalogCard({ listing, featured }: { listing: CatalogListing; featured?: boolean }) {
  const { language, t } = useSession();
  const title = listingTitle(listing, language, t('Property'));
  const place = [localized(language, listing.districtEn, listing.districtDa), localized(language, listing.cityEn, listing.cityDa)].filter(Boolean).join(' · ');
  return <MediaCard to={`/properties/${customerId(listing.id)}`} image={listing.imageUrls[0]} title={title} location={place} featured={featured}>
    <strong>{priceLabel(listing.price, listing.currency, language) || t('No price provided')}</strong>
  </MediaCard>;
}

function WebsiteCard({ property, featured }: { property: Property; featured?: boolean }) {
  return <MediaCard href={`/properties/${encodeURIComponent(property.id)}`} image={property.image_url || property.gallery_images?.[0]} title={property.title} location={property.location} featured={featured} />;
}

function SearchForm({ params, showFilters, label }: { params: URLSearchParams; showFilters: boolean; label?: string }) {
  const { t } = useSession();
  const navigate = useNavigate();
  const category = params.get('category') || '';
  const deal = params.get('dealType') || '';
  const query = params.get('q') || '';
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const next = new URLSearchParams();
    for (const key of ['q', 'category', 'dealType']) {
      const value = String(fields.get(key) || '').trim();
      if (value) next.set(key, value);
    }
    const term = next.get('q');
    if (term) saveRecentSearch(term);
    navigate(`/results?${next}`);
  };
  const editFilters = new URLSearchParams(params);

  return <form key={`${query}/${category}/${deal}/${showFilters}`} className={`c-catalog-search ${showFilters ? 'c-advanced-search' : ''}`} onSubmit={submit}>
    <div className="c-search-row"><label className="c-search-input"><SearchIcon size={19} aria-hidden="true" /><span className="c-sr-only">{label || t('Search by title, city or district')}</span><input name="q" autoComplete="off" defaultValue={query} placeholder={t('Search by title, city or district')} maxLength={100} /></label><Button primary type="submit">{t(showFilters ? 'Apply filters' : 'Search')}</Button>{!showFilters && <Link className="ap-ui-secondary c-button c-filter-button" to={`/filters?${editFilters}`}><SlidersHorizontal size={18} aria-hidden="true" /><span>{t('Advanced filters')}</span></Link>}</div>
    {showFilters ? <div className="c-form-grid"><Select label={t('Sale or rent')} defaultValue={deal} name="dealType"><option value="">{t('Any transaction')}</option><option value="sale">{t('Buy')}</option><option value="rent">{t('Rent')}</option></Select><Select label={t('Category')} defaultValue={category} name="category"><option value="">{t('Any category')}</option>{Object.entries(categories).map(([value, key]) => <option key={value} value={value}>{t(key)}</option>)}</Select><Link className="c-text-link" to="/filters">{t('Clear filters')}</Link></div> : <><input type="hidden" name="dealType" value={deal} /><input type="hidden" name="category" value={category} /></>}
  </form>;
}

function DealLinks({ params = new URLSearchParams() }: { params?: URLSearchParams }) {
  const { t } = useSession();
  return <div className="c-tabs">{(['', 'sale', 'rent'] as const).map(deal => {
    const next = new URLSearchParams(params);
    if (deal) next.set('dealType', deal); else next.delete('dealType');
    const Icon = deal === 'rent' ? KeyRound : deal === 'sale' ? House : Building2;
    return <Link key={deal} to={`/results?${next}`} aria-current={(params.get('dealType') || '') === deal ? 'page' : undefined}><Icon size={17} aria-hidden="true" />{t(deal === 'sale' ? 'Buy' : deal === 'rent' ? 'Rent' : 'All properties')}</Link>;
  })}</div>;
}

function SignatureProjects() {
  const { t } = useSession();
  const projects = useWebsiteList<Project>('/api/get-projects.php?limit=6');
  const slider = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ previous: true, next: false });
  useEffect(() => {
    if (!projects.data?.length) return;
    const update = (swiper: { isBeginning: boolean; isEnd: boolean }) => setEdge({ previous: swiper.isBeginning, next: swiper.isEnd });
    return mountSwipeNavigation(slider.current, { spaceBetween: 16, label: t('Signature projects'), on: { init: update, slideChange: update, resize: update, reachEnd: update, fromEdge: update } });
  }, [projects.data, t]);
  const move = (direction: number) => {
    const instance = (slider.current as (HTMLDivElement & { swiper?: { slideNext: () => void; slidePrev: () => void } }) | null)?.swiper;
    if (direction > 0) instance?.slideNext(); else instance?.slidePrev();
  };
  return <section className="c-section"><div className="c-section-heading"><h2>{t('Signature projects')}</h2>{(projects.data?.length ?? 0) > 1 && <div className="c-actions"><Button disabled={edge.previous} aria-label={t('Previous project')} onClick={() => move(-1)}><ChevronLeft size={18} className="c-directional" aria-hidden="true" /></Button><Button disabled={edge.next} aria-label={t('Next project')} onClick={() => move(1)}><ChevronRight size={18} className="c-directional" aria-hidden="true" /></Button></div>}</div>
    {projects.pending && <Busy />}<ErrorNotice error={projects.error} retry={projects.reload} />
    {projects.data?.length === 0 && <p className="c-muted">{t('No published projects yet.')}</p>}
    {!!projects.data?.length && <div ref={slider} className="ap-swipe-navigation c-project-strip"><div className="swiper-wrapper">{projects.data.map(project => <div key={`web-project:${project.id}`} className="swiper-slide"><MediaCard href={`/projects/${encodeURIComponent(project.id)}`} image={project.image_url || project.gallery_images?.[0]} title={project.name} location={project.location} /></div>)}</div></div>}
  </section>;
}

export function Home() {
  const { profile, user, t } = useSession();
  const listings = useRead<Page<CatalogListing>>('/catalog?limit=4', true);
  const website = useWebsiteList<Property>('/api/get-properties.php?status=available');
  const [flagship, ...recommended] = listings.data?.items ?? [];
  const [siteFlagship, ...siteRecommended] = website.data ?? [];
  return <div className="c-page">
    <Header title={t('Find your next property')} subtitle={profile?.fullName ? `${t('Welcome')}, ${profile.fullName}` : undefined}>
      {user ? <ActionLink to="/notifications">{t('Notifications')}</ActionLink> : <ActionLink to="/welcome">{t('Welcome')}</ActionLink>}
    </Header>
    <SearchForm params={new URLSearchParams()} showFilters={false} /><DealLinks />
    {(listings.pending || website.pending) && <Busy />}
    <ErrorNotice error={listings.error} retry={listings.reload} /><ErrorNotice error={website.error} retry={website.reload} />
    {(flagship || siteFlagship) && <div className="c-discovery"><section><h2>{t('Featured property')}</h2>{flagship ? <CatalogCard listing={flagship} featured /> : <WebsiteCard property={siteFlagship} featured />}</section>
      {(recommended.length > 0 || (flagship ? !!siteFlagship : !!siteRecommended.length)) && <section className="c-recommended"><h2>{t('Recommended properties')}</h2>{recommended.map(listing => <CatalogCard key={`customer:${listing.id}`} listing={listing} />)}{(flagship ? website.data || [] : siteRecommended).slice(0, Math.max(0, 3 - recommended.length)).map(property => <WebsiteCard key={`web-property:${property.id}`} property={property} />)}</section>}
    </div>}
    {listings.data && website.data && !flagship && !siteFlagship && <Empty title="No properties found." action={<ActionLink to="/search">{t('Search')}</ActionLink>} />}
    <SignatureProjects />
  </div>;
}

export function SearchPage({ mode = 'search' }: { mode?: 'search' | 'results' | 'filters' }) {
  const { t } = useSession();
  const [params] = useSearchParams();
  const showFilters = mode === 'filters';
  const hasSearch = mode === 'results';
  const query = new URLSearchParams();
  const websiteQuery = new URLSearchParams({ status: 'available' });
  const q = params.get('q')?.trim().slice(0, 100);
  const deal = params.get('dealType');
  const category = params.get('category');
  if (q) { query.set('q', q); websiteQuery.set('search', q); }
  if (deal === 'sale' || deal === 'rent') { query.set('dealType', deal); websiteQuery.set('listing_type', deal); }
  if (category && Object.hasOwn(categories, category)) { query.set('category', category); websiteQuery.set('type', categories[category as keyof typeof categories]); }
  const customer = usePage<CatalogListing>(hasSearch ? `/catalog?${query}` : null, true);
  const website = useWebsiteList<Property>(hasSearch ? `/api/get-properties.php?${websiteQuery}` : null);
  const [recent, setRecent] = useState(getRecentSearches);
  const [websiteLimit, setWebsiteLimit] = useState({ query: '', count: 12 });
  const count = websiteLimit.query === String(websiteQuery) ? websiteLimit.count : 12;
  return <div className="c-page"><Header title={t(showFilters ? 'Advanced filters' : hasSearch ? 'Property results' : 'Search')} back={showFilters ? '/search' : undefined} />
    <SearchForm params={params} showFilters={showFilters} />{!showFilters && <DealLinks params={params} />}
    {mode === 'search' && recent.length > 0 && <section className="c-section">
      <div className="c-section-heading"><h2>{t('Recent searches')}</h2><Button onClick={() => {
        try { localStorage.removeItem(recentSearchKey); } catch { /* Clear visible history when storage is disabled. */ }
        setRecent([]);
      }}>{t('Clear history')}</Button></div>
      <div className="c-tabs">{recent.map(term => <Link key={term} to={`/results?${new URLSearchParams({ q: term })}`} dir="auto">{term}</Link>)}</div>
    </section>}
    {hasSearch && <>{(customer.pending || website.pending) && <Busy />}<ErrorNotice error={customer.error} retry={customer.reload} /><ErrorNotice error={website.error} retry={website.reload} />
      {customer.data && website.data && customer.data.items.length + website.data.length === 0 && <Empty title="No properties found." details="Try a different search or remove a filter." />}
      <div className="c-property-grid">{customer.data?.items.map(listing => <CatalogCard key={`customer:${listing.id}`} listing={listing} />)}{website.data?.slice(0, count).map(property => <WebsiteCard key={`web-property:${property.id}`} property={property} />)}</div>
      <Pagination page={customer} />{(website.data?.length ?? 0) > count && <div className="c-pagination"><Button onClick={() => setWebsiteLimit({ query: String(websiteQuery), count: count + 12 })}>{t('Load more')}</Button></div>}
    </>}
  </div>;
}

export function DetailPage() {
  const { id = '' } = useParams();
  const { t } = useSession();
  const listing = useRead<CatalogListing>(`/catalog/${customerId(id)}`, true);
  return <div className="c-page"><Header title={t('Property details')} back="/search" />
    {listing.pending && <Busy />}<ErrorNotice error={listing.error} retry={listing.reload} />
    {listing.data && <ListingDetail key={listing.data.id} listing={listing.data} />}
  </div>;
}

function ListingDetail({ listing }: { listing: CatalogListing }) {
  const { user, profile, verified, api, language, t } = useSession();
  const location = useLocation();
  const favorite = useMutation();
  const inquiry = useMutation();
  const [savedOverride, setSaved] = useState<boolean>();
  const [conversation, setConversation] = useState<Inquiry>();
  const encoded = customerId(listing.id);
  const hasAccount = !!profile;
  const savedRead = useRead<{ listingId: string; saved: boolean }>(hasAccount ? `/favorites/${encoded}` : null);
  const owned = useRead(hasAccount ? `/listings/${encoded}` : null);
  const saved = savedOverride ?? savedRead.data?.saved;
  const title = listingTitle(listing, language, t('Property'));
  const description = localized(language, listing.descriptionEn, listing.descriptionDa);
  const place = [localized(language, listing.districtEn, listing.districtDa), localized(language, listing.cityEn, listing.cityDa)].filter(Boolean).join(' · ');
  const loginState = { returnTo: location.pathname };
  const toggle = () => void favorite.run(async () => {
    const result = await api.request<{ listingId: string; saved: boolean }>(`/favorites/${encoded}`, { method: saved ? 'DELETE' : 'PUT' });
    setSaved(result.saved);
  });
  const send = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void inquiry.run(async () => {
      setConversation(await api.request<Inquiry>('/inquiries', { method: 'POST', body: {
        listingId: listing.id, senderName: String(form.get('senderName')).trim(), senderPhone: String(form.get('senderPhone')).trim(), message: String(form.get('message')).trim(),
      } }));
    });
  };
  return <><SwipeGallery images={listing.imageUrls.map(mediaUrl).filter((value): value is string => !!value)} name={title} /><div className="c-detail-grid">
    <article className="ap-ui-panel c-detail-description"><div className="c-section-heading"><h2 dir="auto">{title}</h2><Status status={listing.status} /></div>
      {place && <p className="c-location" dir="auto"><MapPin size={17} aria-hidden="true" />{place}</p>}
      <div className="c-detail-price">{priceLabel(listing.price, listing.currency, language) || t('No price provided')}</div>
      <dl className="c-specifications">{(listing.beds != null || listing.baths != null || listing.areaSqm != null || listing.floor != null) && <>
        {listing.areaSqm != null && <div><dt>{t('Area (m²)')}</dt><dd>{listing.areaSqm}</dd></div>}{listing.beds != null && <div><dt>{t('Bedrooms')}</dt><dd>{listing.beds}</dd></div>}{listing.baths != null && <div><dt>{t('Bathrooms')}</dt><dd>{listing.baths}</dd></div>}{listing.floor != null && <div><dt>{t('Floor')}</dt><dd>{listing.floor}</dd></div>}
      </>}{listing.category && <div><dt>{t('Category')}</dt><dd>{t(categories[listing.category])}</dd></div>}</dl>
      {description && <><h3>{t('Description')}</h3><p className="c-preline" dir="auto">{description}</p></>}
    </article>
    <aside className="ap-ui-panel c-detail-actions"><div className="c-form">
      {!profile ? <ActionLink to={user ? '/account-type' : '/login'} state={loginState}><Heart size={18} aria-hidden="true" />{t('Save property')}</ActionLink> : <Button onClick={toggle} disabled={saved === undefined || favorite.busy} aria-pressed={saved}><Heart size={18} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />{t(saved ? 'Remove saved property' : 'Save property')}</Button>}
      <ErrorNotice error={savedRead.error} retry={savedRead.reload} /><ErrorNotice error={favorite.error} />
      {!!owned.data ? <ActionLink to={`/listings/${encoded}/review`}>{t('View status')}</ActionLink> : <>
        <h2>{t('Send inquiry')}</h2>
        {conversation ? <><p className="c-success" role="status">{t('Inquiry sent.')}</p><ActionLink to={`/inquiries/${customerId(conversation.id)}`}>{t('Conversation')}</ActionLink></> : !profile ? <ActionLink to={user ? '/account-type' : '/login'} state={loginState} primary>{t('Sign in to continue.')}</ActionLink> : !verified ? <VerificationRequired /> : owned.pending ? <Busy /> : <form className="c-form" onSubmit={send}>
          <Field name="senderName" label={t('Full name')} defaultValue={profile.fullName} required maxLength={120} autoComplete="name" /><Field name="senderPhone" label={t('Contact phone')} type="tel" dir="ltr" defaultValue={profile.phone ?? ''} required maxLength={24} autoComplete="tel" /><TextArea name="message" label={t('Message')} required maxLength={2000} />
          <ErrorNotice error={inquiry.error} /><Button type="submit" primary disabled={inquiry.busy}>{t(inquiry.busy ? 'Working…' : 'Send inquiry')}</Button>
        </form>}
      </>}
    </div></aside>
  </div></>;
}

export function SavedPage() {
  const { api, t } = useSession();
  const page = usePage<CatalogListing>('/favorites');
  const mutation = useMutation();
  const [removed, setRemoved] = useState<string[]>([]);
  const listings = page.data?.items.filter(listing => !removed.includes(listing.id));
  return <div className="c-page"><Header title={t('Saved')} />{page.pending && <Busy />}<ErrorNotice error={page.error} retry={page.reload} /><ErrorNotice error={mutation.error} />
    {listings?.length === 0 && <Empty title="No saved properties yet." details="Save a property from its detail page to find it here." action={<ActionLink to="/search">{t('Explore properties')}</ActionLink>} />}
    <div className="c-property-grid">{listings?.map(listing => <article key={listing.id} className="c-saved-card"><CatalogCard listing={listing} /><Button disabled={mutation.busy} onClick={() => void mutation.run(async () => {
      await api.request(`/favorites/${customerId(listing.id)}`, { method: 'DELETE' });
      setRemoved(previous => [...previous, listing.id]);
    })}>{t('Remove saved property')}</Button></article>)}</div><Pagination page={page} />
  </div>;
}
