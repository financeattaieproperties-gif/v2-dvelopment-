import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, Bell, Building2, ChevronLeft, ChevronRight, CircleAlert, CircleCheck, CircleMinus, Clock3, FilePenLine, Files, Heart, House, LayoutDashboard, LoaderCircle, MessageSquareText, Search, ShieldCheck, UserRound } from 'lucide-react';
import { CustomerApiError, type Page, type AgencyStatus, type ListingStatus, type Category } from './api';
import { type TextKey } from './i18n';
import { useSession } from './session';
import { mountSwipeNavigation, setupArchitecturalMotion } from '../../../packages/customer-design-system/interactions.mjs';

export function errorText(error: unknown, t: ReturnType<typeof useSession>['t']): string {
  const code = error && typeof error === 'object' && 'code' in error ? error.code : '';
  if (code === 'NETWORK_ERROR') return t(typeof navigator !== 'undefined' && !navigator.onLine ? 'You are offline. Reconnect and try again.' : 'Could not reach the service. Try again.');
  if (code === 'AUTH_UNAVAILABLE') return t('Sign-in verification is temporarily unavailable. Try again shortly.');
  if (code === 'VERSION_CONFLICT') return t('This record has changed. Reload it before saving again.');
  if (code === 'LISTING_LIMIT_NOT_CONFIGURED') return t('Individual listing intake is awaiting an active listing allowance.');
  if (code === 'INTAKE_NOT_CONFIGURED') return t('Listing intake is not open yet.');
  if (code === 'LISTING_LIMIT_REACHED') return t('You have reached your active listing allowance.');
  if (code === 'AGENCY_APPROVAL_REQUIRED') return t('An approved company application is required before listing submission.');
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found' || code === 'auth/invalid-email') return t('Check your email and password.');
  if (code === 'auth/email-already-in-use' || code === 'auth/account-exists-with-different-credential') return t('An account already uses this email. Sign in or reset your password.');
  if (code === 'auth/weak-password') return t('Choose a stronger password.');
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return t('The sign-in window was closed.');
  if (code === 'auth/popup-blocked') return t('This browser blocked the sign-in window.');
  if (code === 'auth/network-request-failed') return t('Could not reach the service. Try again.');
  if (code === 'auth/too-many-requests') return t('Too many requests. Wait a moment and try again.');
  if (error instanceof CustomerApiError) {
    if (error.status === 404) return t('This item is unavailable.');
    if (error.status === 401) return t('Sign in to continue.');
    if (error.status === 429) return t('Too many requests. Wait a moment and try again.');
    if (String(code).includes('VERIFY') || String(code).includes('VERIFIED')) return t('Verify your email to continue.');
    if (error.status === 403 || error.status === 409) return t('This action is currently unavailable for this account.');
    if (code === 'INVALID_MEDIA' || error.status === 413 || error.status === 415) return t('The upload failed. Check the file type and size, then try again.');
    if (error.status === 400 || error.status === 422) return t('Review the form and try again.');
  }
  return t('Could not complete the request. Try again.');
}

export function Button({ primary = false, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { primary?: boolean }) {
  return <button type="button" {...props} className={`${primary ? 'ap-ui-primary' : 'ap-ui-secondary'} c-button ${props.className || ''}`} />;
}

export function ActionLink({ to, children, primary = false, state }: { to: string; children: ReactNode; primary?: boolean; state?: unknown }) {
  return <Link to={to} state={state} className={`${primary ? 'ap-ui-primary' : 'ap-ui-secondary'} c-button`}>{children}</Link>;
}

export function ErrorNotice({ error, retry }: { error: unknown; retry?: () => void }) {
  const { t } = useSession();
  if (!error) return null;
  return <div className="c-alert" role="alert"><CircleAlert size={18} aria-hidden="true" /><div>{errorText(error, t)}{error instanceof CustomerApiError && error.requestId && <small className="c-request-id" dir="ltr">{error.requestId}</small>}</div>{retry && <Button onClick={retry}>{t('Retry')}</Button>}</div>;
}

export function Busy() {
  const { t } = useSession();
  return <div className="c-loading" role="status"><LoaderCircle size={18} aria-hidden="true" />{t('Loading…')}</div>;
}

export function Empty({ title, details, action }: { title: TextKey; details?: TextKey; action?: ReactNode }) {
  const { t } = useSession();
  const { pathname } = useLocation();
  const Icon = customerRouteIcon(pathname);
  return <section className="ap-ui-panel c-empty"><span className="c-section-icon"><Icon size={24} strokeWidth={1.75} aria-hidden="true" /></span><h2>{t(title)}</h2>{details && <p>{t(details)}</p>}{action}</section>;
}

function customerRouteIcon(pathname: string) {
  if (/^\/(search|results|filters)/.test(pathname)) return Search;
  if (pathname.startsWith('/saved')) return Heart;
  if (pathname.startsWith('/notifications')) return Bell;
  if (pathname.startsWith('/inquiries')) return MessageSquareText;
  if (pathname.startsWith('/agency')) return ShieldCheck;
  if (pathname.startsWith('/listings')) return Files;
  if (pathname.startsWith('/dashboard')) return LayoutDashboard;
  if (/^\/(profile|login|register|reset-password|verify|account-type)/.test(pathname)) return UserRound;
  if (pathname.startsWith('/properties')) return Building2;
  return House;
}

export function Header({ title, children, subtitle, back }: { title: string; children?: ReactNode; subtitle?: string; back?: string }) {
  const { t } = useSession();
  const { pathname } = useLocation();
  const Icon = customerRouteIcon(pathname);
  return <header className="c-page-heading" data-ap-motion><div>{back && <Link className="c-back" to={back}><ArrowLeft size={16} className="c-directional" aria-hidden="true" />{t('Back')}</Link>}<div className="c-heading-title"><span className="c-section-icon"><Icon size={23} strokeWidth={1.75} aria-hidden="true" /></span><h1>{title}</h1></div>{subtitle && <p>{subtitle}</p>}</div>{children && <div className="c-actions">{children}</div>}</header>;
}

export function Field({ label, hint, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  return <label className="c-field"><span>{label}</span><input className="ap-ui-input" {...props} />{hint && <small>{hint}</small>}</label>;
}

export function TextArea({ label, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string }) {
  return <label className="c-field"><span>{label}</span><textarea className="ap-ui-input" rows={4} {...props} /></label>;
}

export function Select({ label, children, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { label: string }) {
  const labelId = useId();
  return <label className="c-field"><span id={labelId}>{label}</span><select aria-labelledby={labelId} className="ap-ui-input" {...props}>{children}</select></label>;
}

export function StatusIcon({ status, size = 15 }: { status: ListingStatus | AgencyStatus; size?: number }) {
  const Icon = ['published', 'sold', 'rented', 'approved'].includes(status) ? CircleCheck
    : status === 'draft' ? FilePenLine
      : ['submitted', 'pending_review'].includes(status) ? Clock3
        : status === 'changes_requested' ? MessageSquareText : CircleMinus;
  return <Icon size={size} strokeWidth={1.75} aria-hidden="true" />;
}

export function Status({ status }: { status: ListingStatus | AgencyStatus }) {
  const { t } = useSession();
  const names: Record<ListingStatus | AgencyStatus, TextKey> = {
    draft: 'Draft', pending_review: 'Pending review', published: 'Published', changes_requested: 'Changes requested', rejected: 'Rejected',
    sold: 'Sold', rented: 'Rented', withdrawn: 'Withdrawn', submitted: 'Submitted', approved: 'Approved',
  };
  const positive = ['published', 'sold', 'rented', 'approved'].includes(status);
  return <span className={`c-status ${positive ? 'ap-ui-status-positive' : ''}`}><StatusIcon status={status} />{t(names[status])}</span>;
}

export const categories: Record<Category, TextKey> = { villa: 'Villa', apartment: 'Apartment', house: 'House', commercial: 'Commercial', land: 'Land' };
export { customerDateLabel as dateLabel } from './format';

export function useRead<T>(path: string | null, publicAccess = false) {
  const { api } = useSession();
  const [retry, setRetry] = useState(0);
  const [result, setResult] = useState<{ path: string; retry: number; data?: T; error?: unknown }>();
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    api.request<T>(path, { public: publicAccess, signal: controller.signal }).then(data => {
      if (!controller.signal.aborted) setResult({ path, retry, data });
    }, error => {
      if (!controller.signal.aborted) setResult({ path, retry, error });
    });
    return () => controller.abort();
  }, [api, path, publicAccess, retry]);
  const current = result?.path === path && result.retry === retry ? result : undefined;
  return { data: current?.data, error: current?.error, pending: !!path && !current, reload: () => setRetry(value => value + 1) };
}

export function usePage<T>(path: string | null, publicAccess = false) {
  const { api } = useSession();
  const read = useRead<Page<T>>(path, publicAccess);
  const [state, setState] = useState<{ base: Page<T>; busy?: boolean; page?: Page<T>; error?: unknown }>();
  const current = state?.base === read.data ? state : undefined;
  const page = current?.page || read.data;
  const more = async () => {
    const base = read.data;
    if (!path || !base || page?.nextOffset == null || current?.busy) return;
    setState({ base, page, busy: true });
    try {
      const next = await api.request<Page<T>>(`${path}${path.includes('?') ? '&' : '?'}offset=${page.nextOffset}`, { public: publicAccess });
      setState({ base, page: { items: [...page.items, ...next.items], nextOffset: next.nextOffset } });
    } catch (error) {
      setState({ base, page, error });
    }
  };
  return { ...read, data: page, more, moreError: current?.error, loadingMore: !!current?.busy };
}

export function Pagination({ page }: { page: { data?: Page<unknown>; more: () => void; moreError?: unknown; loadingMore: boolean } }) {
  const { t } = useSession();
  if (page.data?.nextOffset == null) return null;
  return <div className="c-pagination"><ErrorNotice error={page.moreError} /><Button onClick={page.more} disabled={page.loadingMore}>{t(page.loadingMore ? 'Loading…' : 'Load more')}</Button></div>;
}

export function useMutation() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const lock = useRef(false);
  const run = async (action: () => Promise<void>) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError(undefined);
    try { await action(); } catch (failure) { setError(failure); } finally { lock.current = false; setBusy(false); }
  };
  return { busy, error, run };
}

export function useRouteFocus() {
  const ref = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  useEffect(() => {
    const root = ref.current;
    root?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
    return setupArchitecturalMotion(root);
  }, [pathname]);
  return ref;
}

export function SwipeGallery({ images, name }: { images: string[]; name: string }) {
  const { t } = useSession();
  const slider = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const count = images.length;
  useEffect(() => {
    if (count < 2) return;
    return mountSwipeNavigation(slider.current, {
      slidesPerView: 1, freeMode: false, mousewheel: false, label: t('Photos'),
      on: { slideChange: (swiper: { activeIndex: number }) => setActive(swiper.activeIndex) },
    });
  }, [count, t]);
  const move = (direction: number) => {
    const swiper = (slider.current as (HTMLDivElement & { swiper?: { slideNext: () => void; slidePrev: () => void } }) | null)?.swiper;
    if (direction > 0) swiper?.slideNext(); else swiper?.slidePrev();
  };
  if (!count) return <div className="c-image-fallback c-gallery"><Building2 size={34} aria-hidden="true" /><span>{t('No listing photos')}</span></div>;
  return <div className="c-gallery"><div ref={slider} className="ap-swipe-navigation"><div className="swiper-wrapper">{images.map((image, index) => <div key={`${image}-${index}`} className="swiper-slide"><img src={image} alt={index === 0 ? name : `${name} ${index + 1}`} loading={index ? 'lazy' : 'eager'} /></div>)}</div></div>{count > 1 && <div className="c-gallery-buttons"><Button aria-label={t('Previous photo')} disabled={active === 0} onClick={() => move(-1)}><ChevronLeft className="c-directional" size={20} aria-hidden="true" /></Button><span dir="ltr">{active + 1} / {count}</span><Button aria-label={t('Next photo')} disabled={active === count - 1} onClick={() => move(1)}><ChevronRight className="c-directional" size={20} aria-hidden="true" /></Button></div>}</div>;
}
