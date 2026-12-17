// The vendor dashboard, mounted on its own.
//
// In the repository the registry is one role of the full application (web/registry-entry.jsx ->
// index.jsx -> all three workspaces). A hosted vendor never renders a school office or a student
// desk, so this entry mounts the registry directly: nine files and ~2,000 lines instead of
// sixty files and ~18,700. Nothing here is a reimplementation - the screens, the shell, the
// transport and the state object are the same modules the full application uses.
//
// What is deliberately absent, compared with web/index.jsx:
//   - the student client, the paper runner, the staff office, notices, forms, the device
//     readiness checks and the prepared-paper cache;
//   - the school's session/sign-in machinery: a vendor's identity is the operator key in
//     web/connection.js, not a school account;
//   - the "wrong application bundle" guard, which exists to stop a student shell from opening
//     a registry. That guard needs the school roles, and the vendor bundle is served only by
//     the registry process on its own loopback port (src/service.mjs, role vendor).
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Desk, Btn, Link, Modal } from './ui.jsx';
import { Shell, vendorGroups, registryBody, labels } from './registry-shell.jsx';
import { Wordmark } from './identity.jsx';
import {
  configure,
  request,
  readVendorCredential,
  readVendorLastActivity,
  setVendorCredential,
  setVendorLastActivity,
  VENDOR_IDLE_TIMEOUT_MS,
} from './connection.js';
import * as registry from './vendor.jsx';
import './styles.css';
import './brand/splash.css';

const EMPTY = Object.freeze({ tenants: [], now: 0 });

function dashboardPath(basePath) {
  const pathname = location.pathname;
  const page = basePath && (pathname === basePath || pathname.startsWith(basePath + '/'))
    ? pathname.slice(basePath.length) || '/'
    : pathname;
  return page + location.search;
}

// The vendor's state object. It mirrors the keys the screens read from the full application's
// Desk context (s, cfg, call, mut, action, open, close, go, toast, routeKey, path, hasModal,
// logo, appUrl); anything a school role needs and the registry does not is simply absent,
// which is why the screens are written against `s?.` rather than `s.`.
export function Dashboard({ basePath = '' } = {}) {
  const [path, Path] = useState(() => dashboardPath(basePath));
  const [state, SetState] = useState(null);
  const [busy, Busy] = useState(true);
  const [error, E] = useState('');
  const [toastMsg, T] = useState('');
  const [modal, M] = useState(null);
  const [cfg, SetCfg] = useState(null);
  const [staffToken, StaffToken] = useState(readVendorCredential());
  const [loginToken, LoginToken] = useState('');
  const timer = useRef();
  const modseq = useRef(0);
  const alive = useRef(true);
  const releaseSyncAttempted = useRef(false);

  const call = useCallback((route, body) => request(route, body), []);
  const close = () => M(null);
  const open = (title, body, wide = false) => M({ title, body, wide, serial: ++modseq.current });
  const toast = useCallback((msg) => {
    T(msg);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => T(''), 4200);
  }, []);
  function go(to) {
    close();
    const path = to.startsWith('/') ? to : `/${to}`;
    history.pushState(null, '', `${basePath}${path}` || '/');
    Path(dashboardPath(basePath));
    window.scrollTo(0, 0);
  }
  const load = useCallback(async () => {
    if (!readVendorCredential()) {
      Busy(false);
      return;
    }
    const v = await call('state', {});
    if (!alive.current) return;
    SetState({ tenants: v.tenants || [], now: v.now || 0 });
    Busy(false);
    E('');
  }, [call]);
  const syncGithubRelease = useCallback(async ({ manual = false, force = false } = {}) => {
    if (!readVendorCredential()) return null;
    if (!manual && !force && releaseSyncAttempted.current) return null;
    releaseSyncAttempted.current = true;
    try {
      const result = await call('action', { op: 'syncGithubRelease' });
      if (result.skipped) {
        if (manual) toast('Release sync skipped: this staff account is not allowlisted to publish releases.');
        return result;
      }
      await load();
      if (!result.unchanged) toast(`Bravo Central ${result.release?.version || 'release'} published. Licensed school servers will receive it on their next registry check.`);
      else if (manual) toast(`Bravo Central ${result.release?.version || 'release'} is already current in the registry.`);
      return result;
    } catch (e) {
      if (manual) releaseSyncAttempted.current = false;
      if (manual) throw e;
      toast(`Automatic GitHub release sync could not complete: ${e.message}`);
      return null;
    }
  }, [call, load, toast]);
  async function signIn(event) {
    event.preventDefault();
    const credential = loginToken.trim();
    if (!credential) {
      E('Enter your Bravo Central staff token.');
      return;
    }
    setVendorCredential(credential);
    setVendorLastActivity(Date.now());
    StaffToken(credential);
    Busy(true);
    E('');
    try {
      await load();
      if (cfg?.githubReleaseSync) await syncGithubRelease();
    } catch (e) {
      setVendorCredential('');
      StaffToken('');
      Busy(false);
      E(e.message || 'Staff authentication failed.');
    }
  }
  const signOut = useCallback((message = '') => {
    releaseSyncAttempted.current = false;
    setVendorCredential('');
    StaffToken('');
    SetState(null);
    LoginToken('');
    E('');
    T(message);
  }, []);
  // One action round trip: the registry returns the whole new state, so nothing is patched by
  // hand and two screens cannot disagree.
  const action = (body) => call('action', body);
  async function perform(fn, after) {
    try {
      const v = await fn();
      if (after) toast(typeof after === 'function' ? after(v) : after);
      return v;
    } catch (e) {
      E(e.message);
      throw e;
    }
  }
  // Mutate and reload: screens pass the operation separately so browser input cannot
  // accidentally replace the operation name or authenticated operator identity.
  const mut = async (op, body = {}, note) => {
    const v = await perform(() => action({ ...body, op }), note);
    await load().catch(() => {});
    return v;
  };
  async function sign(body, note) {
    const v = await mut(body, note);
    return v;
  }

  useEffect(() => {
    alive.current = true;
    configure('vendor');
    const bootstrapToken = readVendorCredential();
    fetch('/bravo-central/api/app', {
      headers: { Accept: 'application/json', ...(bootstrapToken ? { Authorization: `Bearer ${bootstrapToken}` } : {}) },
      cache: 'no-store',
    })
      .then(async (r) => {
        let v;
        try {
          v = await r.json();
        } catch {
          v = null;
        }
        if (!r.ok) {
          const reason = typeof v?.error === 'string' ? v.error.slice(0, 180) : `HTTP ${r.status}`;
          throw Error(`Registry connection failed: ${reason}`);
        }
        if (!v || typeof v !== 'object' || Array.isArray(v)) {
          throw Error('Registry connection failed: invalid response.');
        }
        return v;
      })
      .then((v) => {
        if (v.role !== 'vendor') throw Error('Wrong application bundle');
        SetCfg(v);
        return load().then(() => v);
      })
      .then((v) => {
        if (v?.githubReleaseSync && readVendorCredential()) return syncGithubRelease();
        return null;
      })
      .catch((e) => {
        E(e.message);
        if (e.status === 401) {
          setVendorCredential('');
          StaffToken('');
        }
        Busy(false);
      });
    const onPop = () => Path(dashboardPath(basePath));
    window.addEventListener('popstate', onPop);
    return () => {
      alive.current = false;
      clearTimeout(timer.current);
      window.removeEventListener('popstate', onPop);
    };
  }, [basePath, load, syncGithubRelease]);

  // Operators are signed out after ten minutes without local activity. The timestamp lives
  // beside the tab-scoped credential so a refresh cannot silently restart the idle window.
  useEffect(() => {
    if (!staffToken) return undefined;

    let lastActivityAt = readVendorLastActivity();
    if (!lastActivityAt) {
      lastActivityAt = Date.now();
      setVendorLastActivity(lastActivityAt);
    }
    let timer;
    let signedOut = false;

    const checkIdle = () => {
      if (signedOut) return;
      lastActivityAt = Math.max(lastActivityAt, readVendorLastActivity());
      const remaining = VENDOR_IDLE_TIMEOUT_MS - (Date.now() - lastActivityAt);
      if (remaining <= 0) {
        signedOut = true;
        signOut('You were signed out after 10 minutes of inactivity.');
        return;
      }
      clearTimeout(timer);
      timer = setTimeout(checkIdle, remaining);
    };

    const onActivity = () => {
      if (signedOut) return;
      lastActivityAt = Date.now();
      setVendorLastActivity(lastActivityAt);
      clearTimeout(timer);
      timer = setTimeout(checkIdle, VENDOR_IDLE_TIMEOUT_MS);
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') checkIdle();
    };

    checkIdle();
    window.addEventListener('pointerdown', onActivity, { passive: true });
    window.addEventListener('keydown', onActivity);
    window.addEventListener('scroll', onActivity, { passive: true });
    window.addEventListener('touchstart', onActivity, { passive: true });
    window.addEventListener('mousemove', onActivity, { passive: true });
    window.addEventListener('focus', checkIdle);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('pointerdown', onActivity);
      window.removeEventListener('keydown', onActivity);
      window.removeEventListener('scroll', onActivity);
      window.removeEventListener('touchstart', onActivity);
      window.removeEventListener('mousemove', onActivity);
      window.removeEventListener('focus', checkIdle);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [staffToken, signOut]);

  // Keep checking while an authorized operator leaves the dashboard open. With no browser
  // session there is no caller; the manual update-page action remains available.
  useEffect(() => {
    if (!staffToken || !cfg?.githubReleaseSync) return undefined;
    const interval = setInterval(() => {
      void syncGithubRelease({ force: true });
    }, 30 * 60 * 1000);
    return () => clearInterval(interval);
  }, [staffToken, cfg?.githubReleaseSync, syncGithubRelease]);

  const value = {
    cfg: cfg || { role: 'vendor', ports: {} },
    logo: '/media/icon-512.png',
    staffToken,
    signOut,
    syncGithubRelease: () => syncGithubRelease({ manual: true }),
    s: state || EMPTY,
    routeKey: path,
    path: path.split('?')[0],
    hasModal: !!modal,
    go,
    open,
    close,
    toast,
    reload: () => load(),
    call,
    action,
    mut,
    sign,
    perform,
    appUrl: location.origin,
  };
  return (
    <Desk.Provider value={value}>
      {busy ? (
        document.getElementById('bravo-launch') ? null : (
          <div className="opening">
            <Wordmark />
            <p>Connecting to vendor registry…</p>
          </div>
        )
      ) : !cfg ? (
        <main className="opening">
          <h1>Registry unavailable</h1>
          <p>Check that the registry process is running, then refresh.</p>
        </main>
      ) : !staffToken ? (
        <main className="vendor-login wrap">
          <Wordmark />
          <section className="vendor-login-card" aria-labelledby="vendor-login-title">
            <h1 id="vendor-login-title">Sign in to Bravo Central</h1>
            <p>Sign in with your Bravo CBT staff token. Edumax’s staff-authentication service verifies the token and its registry permission; registry records are then read from the separate Bravo Central registry database. The token is not a registry-database password.</p>
            <form onSubmit={signIn}>
              <label htmlFor="vendor-staff-token">Staff access token</label>
              <input
                id="vendor-staff-token"
                type="password"
                autoComplete="current-password"
                value={loginToken}
                onChange={(event) => LoginToken(event.target.value)}
                required
              />
              <button className="btn primary" type="submit">Continue</button>
            </form>
            {error && <p className="vendor-login-error" role="alert">{error}</p>}
          </section>
        </main>
      ) : (
        <Shell
          groups={vendorGroups}
          account="Registry operator"
          tenant={cfg.hostedIssuer ? 'Hosted registry' : 'Enrollment services'}
          selected={path.split('?')[0]}
        >
          {Body({ path })}
        </Shell>
      )}
      {error && (
        <div className="notification bad" role="alert">
          <span>{error}</span>
          <Btn small onClick={() => (E(''), load())}>
            Retry
          </Btn>
          <Btn tone="plain" aria-label="Dismiss error" onClick={() => E('')}>
            Close
          </Btn>
        </div>
      )}
      {toastMsg && (
        <div className="notification" role="status">
          {toastMsg}
          <button onClick={() => T('')} aria-label="Dismiss message">
            Dismiss
          </button>
        </div>
      )}
      <Modal data={modal} close={close} />
    </Desk.Provider>
  );
}

function Body({ path }) {
  const [, page = '', id] = path.split('/');
  return (
    registryBody(registry, page, id) || (
      <p className="empty">
        Page not available in this workspace. <Link to="/">Return to the overview</Link>
      </p>
    )
  );
}

export function mount() {
  const root = createRoot(document.getElementById('root'));
  root.render(<Dashboard />);
  return root;
}

void labels; // The shell owns the label table; imported here so a rename fails one build, not three.

// A page always has #root (web/index.html). Without one this module is being imported, not
// loaded - a test, or a build that only wants the component - so it must not mount itself.
if (typeof document !== 'undefined' && document.getElementById('root')) mount();
