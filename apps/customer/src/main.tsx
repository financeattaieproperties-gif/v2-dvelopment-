import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { ArrowUpRight, Bell, Files, Heart, House, LayoutDashboard, Menu, MessageSquareText, Search, UserRound } from 'lucide-react';
import { MotionConfig } from 'motion/react';
import '../../../packages/customer-design-system/styles.css';
import './customer.css';
import { ChooseAccount, RequireAccount, SignIn, VerifyEmail } from './auth';
import { DetailPage, Home, SavedPage, SearchPage, Welcome } from './catalog';
import { Dashboard, ListingEditorPage, ListingsPage, ListingStatusPage } from './listings';
import { AgencyPage } from './agency';
import { InquiriesPage, InquiryPage, NotificationsPage, ProfilePage } from './account';
import { CustomerSession, useSession } from './session';
import { ActionLink, Button, Empty, useRouteFocus } from './ui';
import type { TextKey } from './i18n';
import logo from '../../../public/logo.png';

const navigation = [
  { to: '/', name: 'Home', icon: House }, { to: '/search', name: 'Search', icon: Search }, { to: '/saved', name: 'Saved', icon: Heart },
  { to: '/dashboard', name: 'Dashboard', icon: LayoutDashboard }, { to: '/profile', name: 'Profile', icon: UserRound },
] as const satisfies { to: string; name: TextKey; icon: typeof House }[];

function Navigation({ className }: { className: string }) {
  const { t } = useSession();
  const { pathname } = useLocation();
  return <nav aria-label={t('Main navigation')} className={className}>{navigation.map(({ to, name, icon: Icon }) => {
    const current = pathname === to || (to === '/dashboard' && /^\/(?:listings|agency|inquiries|notifications)(?:\/|$)/.test(pathname)) || (to === '/search' && (/^\/(?:results|filters|properties)(?:\/|$)/.test(pathname)));
    return <NavLink to={to} end className={current ? 'c-nav-active' : undefined} aria-current={current ? 'page' : undefined} key={to}><Icon size={18} aria-hidden="true" /><span>{t(name)}</span></NavLink>;
  })}</nav>;
}

function CustomerApp() {
  const { t, language, setLanguage } = useSession();
  const { pathname } = useLocation();
  const intro = pathname.replace(/\/$/, '') === '/welcome';
  const auth = ['/login', '/register', '/reset-password', '/verify', '/account-type'].includes(pathname.replace(/\/$/, ''));
  const workspace = !intro && !auth;
  const focus = useRouteFocus();
  const [menu, setMenu] = useState<string>();
  return <div className={`c-shell ${workspace ? 'c-shell-workspace' : ''}`}>
    <a className="c-skip" href="#customer-main">{t('Skip to content')}</a>
    <header className="c-topbar"><div className="c-topbar-inner">
      <Link to={workspace ? '/' : '/welcome'} className="c-logo" aria-label={t('Attaie Properties')}><img src={logo} alt="" width={132} height={46} decoding="async" /></Link>
      {workspace && <Navigation className="c-top-nav" />}
      <div className="c-top-actions"><Button className="c-language" onClick={() => setLanguage(language === 'fa' ? 'en' : 'fa')} title={t('The header changes the current display language. Save preferences to choose the language restored after reloading or signing in again.')} aria-label={`${t('Language')} ${language === 'fa' ? 'English' : 'دری'}`}><span lang={language === 'fa' ? 'en' : 'fa-AF'}>{language === 'fa' ? 'English' : 'دری'}</span></Button>
        <a className="c-external c-text-link" href="/">{t('Visit website')}<ArrowUpRight size={15} className="c-directional" aria-hidden="true" /></a>
        {workspace && <Button className="c-mobile-menu" aria-label={t('Open menu')} aria-expanded={menu === pathname} onClick={() => setMenu(menu === pathname ? undefined : pathname)}><Menu size={19} aria-hidden="true" /></Button>}
      </div>
    </div>{workspace && menu === pathname && <div className="c-mobile-secondary"><ActionLink to="/listings"><Files size={18} aria-hidden="true" />{t('My listings')}</ActionLink><ActionLink to="/inquiries"><MessageSquareText size={18} aria-hidden="true" />{t('Inquiries')}</ActionLink><ActionLink to="/notifications"><Bell size={18} aria-hidden="true" />{t('Notifications')}</ActionLink><a className="c-text-link" href="/"><ArrowUpRight size={18} className="c-directional" aria-hidden="true" />{t('Visit website')}</a></div>}</header>
    <main id="customer-main" ref={focus} className={intro ? 'c-main c-main-intro' : 'c-main'} tabIndex={-1}><Routes>
      <Route path="/welcome" element={<Welcome />} /><Route path="/" element={<Home />} /><Route path="/search" element={<SearchPage key="search" />} /><Route path="/results" element={<SearchPage key="results" mode="results" />} /><Route path="/filters" element={<SearchPage key="filters" mode="filters" />} /><Route path="/properties/:id" element={<DetailPage />} />
      <Route path="/login" element={<SignIn key="login" mode="sign-in" />} /><Route path="/register" element={<SignIn key="create" mode="create-account" />} /><Route path="/reset-password" element={<SignIn key="reset" mode="reset" />} /><Route path="/verify" element={<VerifyEmail />} /><Route path="/account-type" element={<ChooseAccount />} />
      <Route path="/saved" element={<RequireAccount><SavedPage /></RequireAccount>} /><Route path="/dashboard" element={<RequireAccount><Dashboard /></RequireAccount>} />
      <Route path="/listings" element={<RequireAccount><ListingsPage /></RequireAccount>} /><Route path="/listings/new" element={<RequireAccount><ListingEditorPage key="new" create /></RequireAccount>} /><Route path="/listings/:id/edit" element={<RequireAccount><ListingEditorPage key="edit" /></RequireAccount>} /><Route path="/listings/:id/review" element={<RequireAccount><ListingStatusPage /></RequireAccount>} />
      <Route path="/agency/:stage?" element={<RequireAccount><AgencyPage /></RequireAccount>} /><Route path="/inquiries" element={<RequireAccount><InquiriesPage /></RequireAccount>} /><Route path="/inquiries/:id" element={<RequireAccount><InquiryPage /></RequireAccount>} />
      <Route path="/notifications" element={<RequireAccount><NotificationsPage /></RequireAccount>} /><Route path="/profile" element={<RequireAccount><ProfilePage /></RequireAccount>} />
      <Route path="*" element={<div className="c-page"><Empty title="Page unavailable" action={<ActionLink to="/">{t('Back to Home')}</ActionLink>} /></div>} />
    </Routes></main>
    {workspace && <Navigation className="c-mobile-nav" />}
  </div>;
}

const root = document.getElementById('root');
if (root) createRoot(root).render(<StrictMode><BrowserRouter basename="/customer"><MotionConfig reducedMotion="user"><CustomerSession><CustomerApp /></CustomerSession></MotionConfig></BrowserRouter></StrictMode>);
