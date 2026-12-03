import { useState, useEffect, type FormEvent } from 'react';
import { ShieldCheck, Eye, EyeOff, Mail, Lock, Globe, Calendar, Clock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getAdminServerUrl, isDesktopClient, setAdminServerUrl } from '../api';
import { V1 } from '../components/variant1';

const S = {
  inputWrap: {
    position: 'relative' as const,
    display: 'flex',
    alignItems: 'center',
    width: '100%',
    marginBottom: '0.85rem',
  } as const,
  inputIcon: {
    position: 'absolute' as const,
    insetInlineStart: 14,
    top: '50%',
    transform: 'translateY(-50%)',
    color: 'var(--ap-muted)',
    pointerEvents: 'none' as const,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  } as const,
  input: {
    width: '100%',
    paddingBlock: '0.75rem',
    paddingInline: '2.75rem 1rem',
    border: '1px solid var(--admin-control-border)',
    borderRadius: 8,
    fontSize: '0.9rem',
    outline: 'none',
    background: '#FFFFFF',
    color: 'var(--ap-ink)',
    boxSizing: 'border-box' as const,
    transition: 'border-color 0.2s, box-shadow 0.2s',
  } as const,
  passwordInput: {
    width: '100%',
    paddingBlock: '0.75rem',
    paddingInline: '2.75rem 3.5rem',
    minHeight: 48,
    border: '1px solid var(--admin-control-border)',
    borderRadius: 8,
    fontSize: '0.9rem',
    outline: 'none',
    background: '#FFFFFF',
    color: 'var(--ap-ink)',
    boxSizing: 'border-box' as const,
    transition: 'border-color 0.2s, box-shadow 0.2s',
  } as const,
  passwordToggle: {
    position: 'absolute' as const,
    insetInlineEnd: 2,
    top: '50%',
    transform: 'translateY(-50%)',
    width: 44,
    height: 44,
    borderRadius: 8,
    border: 'none',
    background: 'transparent',
    color: 'var(--ap-muted)',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    padding: 0,
  } as const,
  utilRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap' as const,
    gap: '0.6rem',
    margin: '0.2rem 0 1.15rem',
    fontSize: '0.82rem',
    color: 'var(--ap-muted)',
  } as const,
  rememberLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: 7,
    cursor: 'pointer',
    userSelect: 'none' as const,
    color: 'var(--ap-muted)',
  } as const,
  checkbox: {
    accentColor: 'var(--ap-primary)',
    width: 15,
    height: 15,
    borderRadius: 4,
    cursor: 'pointer',
  } as const,
  forgotBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--admin-link)',
    fontSize: '0.82rem',
    fontWeight: 600,
    cursor: 'pointer',
    padding: 0,
    textDecoration: 'none',
  } as const,
  notice: {
    background: 'var(--ap-primary-soft)',
    color: 'var(--admin-link)',
    border: '1px solid var(--admin-info-border)',
    padding: '0.65rem 0.85rem',
    borderRadius: 8,
    marginBottom: '1rem',
    fontSize: '0.78rem',
    lineHeight: 1.4,
  } as const,
  btn: {
    width: '100%',
    padding: '0.78rem 1rem',
    background: 'var(--ap-primary)',
    border: 'none',
    borderRadius: 10,
    color: 'var(--ap-on-primary)',
    fontWeight: 600,
    fontSize: '0.92rem',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    transition: 'background-color 0.15s, transform 0.1s',
  } as const,
  googleBtn: {
    width: '100%',
    marginTop: '0.75rem',
    padding: '0.78rem 1rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    border: '1px solid var(--admin-control-border)',
    borderRadius: 10,
    background: '#FFFFFF',
    color: 'var(--ap-ink)',
    fontWeight: 600,
    fontSize: '0.92rem',
    cursor: 'pointer',
  } as const,
  err: {
    background: V1.dangerSoft,
    color: V1.danger,
    border: `1px solid ${V1.dangerBorder}`,
    padding: '0.65rem 1rem',
    borderRadius: 10,
    marginBottom: '1rem',
    fontSize: '0.82rem',
    textAlign: 'center' as const,
  } as const,
  footer: {
    marginTop: '1.75rem',
    fontSize: 11,
    color: 'var(--ap-muted)',
    textAlign: 'center' as const,
  } as const,
};

function GoogleMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}

export default function Login() {
  const { login, loginWithGoogle } = useAuth();
  const desktopMode = isDesktopClient();
  const [serverUrl, setServerUrl] = useState(() => getAdminServerUrl());
  const [editingServer, setEditingServer] = useState(false);
  const [serverDraft, setServerDraft] = useState(() => getAdminServerUrl());
  const [u, setU] = useState('');
  const [rememberedUser] = useState(() => {
    try {
      return localStorage.getItem('attaie_admin_last_user') || '';
    } catch {
      return '';
    }
  });
  const [p, setP] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [showForgotNotice, setShowForgotNotice] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [bgUrl, setBgUrl] = useState<string | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    const base = import.meta.env.VITE_API_URL
      ? import.meta.env.VITE_API_URL.replace(/\/api\/?$/, '') + '/visual-config'
      : '/visual-config';
    fetch(`${base}/read.php`)
      .then((r) => (r.ok ? r.json() : null))
      .then((cfg) => {
        if (!active) return;
        const url = cfg?.loginBackgrounds?.admin;
        if (typeof url === 'string' && url) setBgUrl(url);
      })
      .catch(() => {
        try {
          const raw = localStorage.getItem('attaie_visual_config_draft');
          const parsed = raw ? JSON.parse(raw) : null;
          if (active && parsed?.loginBackgrounds?.admin) {
            setBgUrl(parsed.loginBackgrounds.admin);
          }
        } catch {
          // ignore
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const saveServer = () => {
    try {
      const normalized = setAdminServerUrl(serverDraft);
      setServerUrl(normalized);
      setServerDraft(normalized);
      setEditingServer(false);
      setErr('');
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Invalid server URL.');
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      await login(u, p);
      try {
        const cleanName = u.includes('@') ? u.split('@')[0] : u;
        if (cleanName.trim()) localStorage.setItem('attaie_admin_last_user', cleanName.trim());
      } catch {
        // ignore storage errors
      }
    } catch {
      setErr('Invalid username or password.');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setGoogleBusy(true);
    setErr('');
    try {
      await loginWithGoogle();
    } catch (error) {
      sessionStorage.removeItem('attaie_admin_play_entrance');
      const message = error instanceof Error ? error.message : 'Google sign-in failed.';
      setErr(
        message.includes('popup-closed-by-user')
          ? 'Google sign-in popup was closed before completing.'
          : message
      );
    } finally {
      setGoogleBusy(false);
    }
  };

  const dateLabel = now.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  const timeLabel = now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  const pageStyle = bgUrl ? { backgroundImage: `url(${JSON.stringify(bgUrl)})` } : undefined;

  return (
    <main className="admin-login" style={pageStyle} data-panel-id="admin">
      <div className="admin-loginContent">
        <div className="admin-loginTime">
          <span><Calendar size={13} aria-hidden="true" />{dateLabel}</span>
          <span><Clock size={13} aria-hidden="true" />{timeLabel}</span>
        </div>
        <div className="admin-loginCard">
          <img
            src={new URL('../../../public/login-logo.png', import.meta.url).href}
            alt="Attaie Properties"
            className="admin-loginLogo"
          />
          <h1>{rememberedUser ? `Welcome back, ${rememberedUser}` : 'Sign in to Admin CRM'}</h1>

          {desktopMode && (
            <div style={{ marginBottom: '1rem', padding: '8px 10px', borderRadius: 8, background: V1.canvas, border: `1px solid ${V1.border}`, fontSize: 11, color: V1.slate }}>
              {!editingServer ? (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: V1.ink }}>
                    <Globe size={13} color={V1.blue} />
                    <span>{serverUrl.replace(/^https?:\/\//, '')}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => { setServerDraft(serverUrl); setEditingServer(true); }}
                    style={{ background: 'none', border: 'none', color: V1.link, fontSize: 11, fontWeight: 600, cursor: 'pointer', padding: 0, flexShrink: 0 }}
                  >
                    Change Server
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <input
                    type="url"
                    aria-label="Server URL"
                    value={serverDraft}
                    onChange={e => setServerDraft(e.target.value)}
                    placeholder="https://attaieproperties.com"
                    style={{ width: '100%', padding: '6px 8px', borderRadius: 6, border: `1px solid ${V1.border}`, background: V1.surface, color: V1.ink, fontSize: 11, boxSizing: 'border-box' }}
                  />
                  <div style={{ display: 'flex', gap: 6, justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button type="button" onClick={() => setServerDraft('https://attaieproperties.com')} style={{ background: V1.slateSoft, border: `1px solid ${V1.border}`, color: V1.ink, fontSize: 10, padding: '3px 6px', borderRadius: 4, cursor: 'pointer' }}>Main</button>
                      <button type="button" onClick={() => setServerDraft('https://www.attaieproperties.com')} style={{ background: V1.slateSoft, border: `1px solid ${V1.border}`, color: V1.ink, fontSize: 10, padding: '3px 6px', borderRadius: 4, cursor: 'pointer' }}>WWW</button>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button type="button" onClick={() => setEditingServer(false)} style={{ background: 'none', border: 'none', color: V1.slate, fontSize: 11, cursor: 'pointer' }}>Cancel</button>
                      <button type="button" onClick={saveServer} style={{ background: V1.blue, border: 'none', color: 'var(--ap-on-primary)', fontSize: 11, fontWeight: 600, padding: '4px 9px', minHeight: 44, borderRadius: 5, cursor: 'pointer' }}>Save</button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {err && <div style={S.err} role="alert">{err}</div>}

          <form onSubmit={submit}>
            <label htmlFor="admin-login-username">Email address or username</label>
            <div style={S.inputWrap}>
              <span style={S.inputIcon}>
                <Mail size={17} />
              </span>
              <input
                id="admin-login-username"
                style={S.input}
                value={u}
                onChange={e => setU(e.target.value)}
                autoComplete="username"
                required
              />
            </div>

            <label htmlFor="admin-login-password">Password</label>
            <div style={S.inputWrap}>
              <span style={S.inputIcon}>
                <Lock size={17} />
              </span>
              <input
                id="admin-login-password"
                style={S.passwordInput}
                type={showPassword ? 'text' : 'password'}
                value={p}
                onChange={e => setP(e.target.value)}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                style={S.passwordToggle}
                onClick={() => setShowPassword(prev => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>

            <div style={S.utilRow}>
              <label style={S.rememberLabel}>
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={e => setRememberMe(e.target.checked)}
                  style={S.checkbox}
                />
                <span>Remember me</span>
              </label>
              <button
                type="button"
                style={S.forgotBtn}
                onClick={() => setShowForgotNotice(prev => !prev)}
                aria-expanded={showForgotNotice}
              >
                Forgot password?
              </button>
            </div>

            {showForgotNotice && (
              <div style={S.notice}>
                Please contact Attaie IT Administration (Kabul Head Office) to reset credentials.
              </div>
            )}

            <button style={S.btn} disabled={busy || googleBusy}>
              {busy ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
          {!desktopMode && (
            <button
              type="button"
              style={S.googleBtn}
              disabled={busy || googleBusy}
              onClick={handleGoogleSignIn}
            >
              <GoogleMark />
              {googleBusy ? 'Connecting to Google…' : 'Continue with Google'}
            </button>
          )}
        </div>
        <footer style={S.footer}>Attaie Properties 2026 - Developed By Mohammad Roheen Ahmadi</footer>
      </div>
    </main>
  );
}
