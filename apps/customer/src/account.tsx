import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Bell, Check, Inbox, LogOut, Send } from 'lucide-react';
import { signOut } from 'firebase/auth';
import { customerId, type Inquiry, type InquiryDetail, type InquiryMessage, type Language, type Notification, type Preferences, type Profile } from './api';
import { VerificationRequired } from './auth';
import { type TextKey } from './i18n';
import { customerAuth, useSession } from './session';
import { ActionLink, Busy, Button, Empty, ErrorNotice, Field, Header, Pagination, Select, TextArea, dateLabel, useMutation, usePage, useRead } from './ui';

export function InquiriesPage() {
  const { language, t } = useSession();
  const [params] = useSearchParams();
  const tab = params.get('direction') === 'sent' ? 'sent' : 'received';
  const page = usePage<Inquiry>('/inquiries');
  const data = page.data?.items.filter(inquiry => inquiry.direction === tab);
  return <div className="c-page"><Header title={t('Inquiries')} back="/dashboard" subtitle={t('Received inquiries are about your listings. Sent inquiries are requests you made about other properties.')} />
    <nav className="c-tabs" aria-label={t('Inquiries')}>{(['received', 'sent'] as const).map(direction => { const Icon = direction === 'sent' ? Send : Inbox; return <Link key={direction} to={`/inquiries?direction=${direction}`} aria-current={direction === tab ? 'page' : undefined}><Icon size={17} aria-hidden="true" />{t(direction === 'sent' ? 'Sent' : 'Received')}</Link>; })}</nav>
    {page.pending && <Busy />}<ErrorNotice error={page.error} retry={page.reload} />
    {data?.length === 0 && page.data?.nextOffset == null && <Empty title="No inquiries yet." />}
    {!!data?.length && <div className="ap-ui-panel c-record-list">{data.map(inquiry => <Link className="c-record-row" to={`/inquiries/${customerId(inquiry.id)}`} key={inquiry.id}><span><strong dir="auto">{inquiry.listingTitle}</strong><small dir="auto">{inquiry.direction === 'received' ? inquiry.senderName : t('Sent')}</small></span><time dateTime={inquiry.createdAt}>{dateLabel(inquiry.updatedAt || inquiry.createdAt, language)}</time></Link>)}</div>}
    <Pagination page={page} />
  </div>;
}

export function InquiryPage() {
  const { id = '' } = useParams();
  const { t } = useSession();
  const path = `/inquiries/${customerId(id)}`;
  const data = useRead<InquiryDetail>(path);
  return <div className="c-page"><Header title={t('Conversation')} back="/inquiries" />{data.pending && <Busy />}<ErrorNotice error={data.error} retry={data.reload} />
    {data.data && <InquiryThread key={data.data.id} record={data.data} path={path} />}
  </div>;
}

function InquiryThread({ record, path }: { record: InquiryDetail; path: string }) {
  const { api, language, verified, t } = useSession();
  const [messages, setMessages] = useState(record.messages);
  const [message, setMessage] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [awaitingRefresh, setAwaitingRefresh] = useState(false);
  const reply = useMutation();
  const pagination = useMutation();
  const more = () => void pagination.run(async () => {
    if (messages.nextOffset == null) return;
    const result = await api.request<InquiryDetail>(`${path}?offset=${messages.nextOffset}`);
    setMessages(previous => ({ items: [...previous.items, ...result.messages.items], nextOffset: result.messages.nextOffset }));
  });
  const refresh = () => void pagination.run(async () => {
    const result = await api.request<InquiryDetail>(`${path}?limit=100`);
    setMessages(result.messages);
    setAwaitingRefresh(false);
  });
  const send = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!message.trim()) return;
    void reply.run(async () => {
      const result = await api.request<InquiryMessage | InquiryDetail>(`${path}/replies`, { method: 'POST', body: { message: message.trim() } });
      setConfirmed(true);
      setMessage('');
      if ('messages' in result) setMessages(result.messages);
      else if ('message' in result && 'direction' in result && (result.direction === 'owner' || result.direction === 'buyer') && messages.nextOffset == null) {
        setMessages(previous => ({ ...previous, items: [...previous.items, result] }));
      } else setAwaitingRefresh(true);
    });
  };
  return <article className="ap-ui-panel c-status-panel c-thread"><h2 dir="auto">{record.listingTitle}</h2>
    {record.direction === 'received' && <div className="c-thread-contact"><p dir="auto">{record.senderName}</p><a className="c-text-link" href={`tel:${record.senderPhone.replace(/[^\d+]/g, '')}`} dir="ltr">{record.senderPhone}</a></div>}
    <ol className="c-messages">{messages.items.map(entry => <li key={entry.id} className={`c-message ${entry.direction === 'owner' ? 'c-owner-message' : ''}`}><div><strong>{t(entry.direction === 'owner' ? 'Listing owner' : 'Buyer')}</strong><time dateTime={entry.createdAt}>{dateLabel(entry.createdAt, language)}</time></div><p dir="auto" className="c-preline">{entry.message}</p></li>)}</ol>
    {messages.items.length === 0 && record.message && <p dir="auto" className="c-preline">{record.message}</p>}
    <Pagination page={{ data: messages, more, moreError: pagination.error, loadingMore: pagination.busy }} />
    {awaitingRefresh && <div className="c-form-actions"><Button onClick={refresh} disabled={pagination.busy}>{t('Reload record')}</Button><ErrorNotice error={pagination.error} /></div>}
    {record.direction === 'received' && (verified ? <form className="c-form" onSubmit={send}><TextArea label={t('Reply')} value={message} onChange={event => { setMessage(event.target.value); setConfirmed(false); }} maxLength={2000} required dir="auto" />
      <ErrorNotice error={reply.error} />{confirmed && <p role="status" className="c-success">{t('Reply sent.')}</p>}<Button type="submit" primary disabled={reply.busy || !message.trim()}>{t(reply.busy ? 'Working…' : 'Send reply')}</Button></form> : <VerificationRequired />)}
  </article>;
}

const notificationLabels: Record<Notification['kind'], TextKey> = {
  listing_review: 'Listing review update', agency_review: 'Company verification update', inquiry_received: 'New property inquiry', inquiry_reply: 'Reply to your inquiry',
};

export function NotificationsPage() {
  const { api, language, t } = useSession();
  const navigate = useNavigate();
  const alerts = usePage<Notification>('/notifications');
  const mutation = useMutation();
  const [read, setRead] = useState<string[]>([]);
  const mark = (notice: Notification, to?: string) => void mutation.run(async () => {
    if (!notice.readAt && !read.includes(notice.id)) {
      await api.request(`/notifications/${customerId(notice.id)}/read`, { method: 'PUT' });
      setRead(previous => [...previous, notice.id]);
    }
    if (to) navigate(to);
  });
  return <div className="c-page"><Header title={t('Notifications')} back="/dashboard" />{alerts.pending && <Busy />}<ErrorNotice error={alerts.error} retry={alerts.reload} /><ErrorNotice error={mutation.error} />
    {alerts.data?.items.length === 0 && <Empty title="No notifications yet." />}
    {!!alerts.data?.items.length && <ul className="ap-ui-panel c-record-list c-notifications">{alerts.data.items.map(notice => {
      const unread = !notice.readAt && !read.includes(notice.id);
      const target = notice.kind === 'listing_review' ? `/listings/${customerId(notice.targetId)}/review` : notice.kind === 'agency_review' ? '/agency/status' : `/inquiries/${customerId(notice.targetId)}`;
      return <li className={`c-record-row ${unread ? 'c-unread' : ''}`} key={notice.id}><Bell size={20} aria-hidden="true" /><Link to={target} onClick={event => {
        if (!unread || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        mark(notice, target);
      }}><strong>{t(notificationLabels[notice.kind])}</strong><time dateTime={notice.createdAt}>{dateLabel(notice.createdAt, language)}{unread && ` · ${t('Unread')}`}</time></Link>
        {unread && <Button aria-label={t('Mark as read')} disabled={mutation.busy} onClick={() => mark(notice)}><Check size={18} aria-hidden="true" /></Button>}</li>;
    })}</ul>}
    <Pagination page={alerts} />
  </div>;
}

export function ProfilePage() {
  const { api, language, user, profile, setProfile, verified, t } = useSession();
  const preferences = useRead<Preferences>('/preferences');
  const details = useMutation();
  const identity = useMutation();
  const navigate = useNavigate();
  const [saved, setSaved] = useState(false);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void details.run(async () => {
      setSaved(false);
      const result = await api.request<Profile>('/profile', { method: 'PUT', body: { fullName: String(form.get('fullName')).trim(), phone: String(form.get('phone')).trim() } });
      setProfile(result);
      setSaved(true);
    });
  };
  const logout = () => void identity.run(async () => { await signOut(customerAuth); navigate('/login', { replace: true }); });
  return <div className="c-page"><Header title={t('Profile')} />
    <div className="c-dashboard-grid c-profile-grid"><section className="ap-ui-panel c-status-panel"><h2>{t('Account details')}</h2>
      <div className="c-identity"><span dir="ltr">{user?.email}</span><span className="c-status">{t(profile?.accountType === 'company' ? 'Company' : 'Individual')}</span>{verified ? <span className="c-status ap-ui-status-positive">{t('Email verified')}</span> : <ActionLink to="/verify" state={{ returnTo: '/profile' }}>{t('Verify your email')}</ActionLink>}</div>
      <form className="c-form" onSubmit={submit} onChange={() => setSaved(false)}>
        <Field name="fullName" label={t('Full name')} defaultValue={profile?.fullName} required maxLength={120} autoComplete="name" dir="auto" /><Field name="phone" label={t('Contact phone')} defaultValue={profile?.phone || ''} type="tel" maxLength={24} autoComplete="tel" dir="ltr" />
        {profile?.accountType === 'individual' && profile.policy.individualActiveLimit != null && <p className="c-muted">{t('Individual active listing allowance')} <strong>{new Intl.NumberFormat(language === 'fa' ? 'fa-AF' : 'en', { numberingSystem: 'latn' }).format(profile.policy.individualActiveLimit)}</strong></p>}
        <ErrorNotice error={details.error} />{saved && <p className="c-success" role="status">{t('Profile saved.')}</p>}
        <Button primary type="submit" disabled={details.busy}>{t(details.busy ? 'Working…' : 'Save profile')}</Button>
      </form>
    </section><div className="c-profile-sections"><section className="ap-ui-panel c-status-panel"><h2>{t('Preferences')}</h2>
      {preferences.pending && <Busy />}<ErrorNotice error={preferences.error} retry={preferences.reload} />{preferences.data && <PreferenceForm preferences={preferences.data} />}
    </section><section className="ap-ui-panel c-status-panel"><div className="c-form-actions"><Button disabled={identity.busy} onClick={logout}><LogOut size={18} aria-hidden="true" />{t('Sign out')}</Button></div><ErrorNotice error={identity.error} /></section></div></div>
  </div>;
}

function PreferenceForm({ preferences }: { preferences: Preferences }) {
  const { api, setLanguage, t } = useSession();
  const mutation = useMutation();
  const [languageChoice, setLanguageChoice] = useState<Language>(preferences.language);
  const [enabled, setEnabled] = useState(preferences.notificationsEnabled);
  const [saved, setSaved] = useState(false);
  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void mutation.run(async () => {
      const result = await api.request<Preferences>('/preferences', { method: 'PUT', body: { language: languageChoice, notificationsEnabled: enabled } });
      setLanguage(result.language);
      setLanguageChoice(result.language);
      setEnabled(result.notificationsEnabled);
      setSaved(true);
    });
  };
  return <form className="c-form" onSubmit={save} onChange={() => setSaved(false)}><Select label={t('Saved account language')} value={languageChoice} onChange={event => setLanguageChoice(event.target.value as Language)}><option value="en">English</option><option value="fa">دری</option></Select>
    <p className="c-muted">{t('The header changes the current display language. Save preferences to choose the language restored after reloading or signing in again.')}</p>
    <label className="c-checkbox"><input type="checkbox" checked={enabled} onChange={event => setEnabled(event.target.checked)} />{t('In-app notifications')}</label><ErrorNotice error={mutation.error} />{saved && <p className="c-success" role="status">{t('Preferences saved.')}</p>}
    <Button type="submit" disabled={mutation.busy}>{t(mutation.busy ? 'Working…' : 'Save preferences')}</Button>
  </form>;
}
