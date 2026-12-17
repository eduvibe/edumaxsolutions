const args = new URLSearchParams(location.hash.slice(1));
const valid = (x) => /^[a-f0-9]{48}$/.test(x || '');
const newKey = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(24)), (n) =>
    n.toString(16).padStart(2, '0'),
  ).join('');
export let space = '';
const entry = new URLSearchParams(location.search);
const identity = entry.get('secure') === 'windows' ? entry : args;
export const offered = identity.get('school') || '';
const linkedServer = identity.get('server');
// A mismatch catches a misrouted paired link. The fragment is not a trust anchor or device ID.
export const matchesLink = (id, server) =>
  !linkedServer || (id === offered && server === linkedServer);
export function stash(k, v) {
  if (!space) return '';
  try {
    let key = space + ':' + k;
    if (v === undefined) return sessionStorage.getItem(key) || '';
    if (!v) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, v);
  } catch {
    return '';
  }
}
export function other(cfg, role, sid, paired = space) {
  const external = role === 'client' && cfg.studentOrigin;
  const u = new URL(external || location.href),
    pt = cfg.ports[role];
  if (!external) {
    if (/^\d+-[a-z0-9-]+\.e2b\.app$/i.test(u.hostname))
      u.hostname = u.hostname.replace(/^\d+-/, pt + '-');
    else u.port = pt;
  }
  u.pathname = sid ? '/signin' : '/';
  u.search = '';
  u.hash = new URLSearchParams({
    ...(paired ? { workspace: paired } : {}),
    ...(sid ? { school: sid } : {}),
  });
  return u.href;
}
let operatorKey = '';
let activeRole = '';
let vendorCredential = '';
const VENDOR_CREDENTIAL = 'bravo-registry-staff-token';
const VENDOR_LAST_ACTIVITY = 'bravo-registry-last-activity';
export const VENDOR_IDLE_TIMEOUT_MS = 10 * 60 * 1000;

export function readVendorLastActivity() {
  try {
    const timestamp = Number(sessionStorage.getItem(VENDOR_LAST_ACTIVITY));
    return Number.isFinite(timestamp) && timestamp > 0 ? timestamp : 0;
  } catch {
    return 0;
  }
}

export function setVendorLastActivity(timestamp) {
  try {
    if (Number.isFinite(timestamp) && timestamp > 0) sessionStorage.setItem(VENDOR_LAST_ACTIVITY, String(timestamp));
    else sessionStorage.removeItem(VENDOR_LAST_ACTIVITY);
  } catch {}
}

export function readVendorCredential() {
  if (vendorCredential) return vendorCredential;
  try {
    vendorCredential = sessionStorage.getItem(VENDOR_CREDENTIAL) || '';
  } catch {}
  return vendorCredential;
}

export function setVendorCredential(value) {
  vendorCredential = String(value || '').trim();
  try {
    if (vendorCredential) sessionStorage.setItem(VENDOR_CREDENTIAL, vendorCredential);
    else {
      sessionStorage.removeItem(VENDOR_CREDENTIAL);
      sessionStorage.removeItem(VENDOR_LAST_ACTIVITY);
    }
  } catch {}
  return vendorCredential;
}

// Only a recognized academic surface may initialize a workspace or send RPCs.
export function configure(role) {
  activeRole = role;
  if (role === 'vendor') {
    space = '';
    operatorKey = '';
    readVendorCredential();
    return;
  }
  const supplied = args.get('workspace');
  let stored;
  try {
    stored = localStorage.getItem('bravo-studio-workspace');
  } catch {}
  space = valid(supplied) ? supplied : valid(stored) ? stored : newKey();
  try {
    localStorage.setItem('bravo-studio-workspace', space);
  } catch {}
}
export async function request(route, body, session = '') {
  if (activeRole !== 'vendor' && !space) throw Error('No workspace is open.');
  let ctl = new AbortController(),
    tm = setTimeout(() => ctl.abort(), ['signals', 'still'].includes(route) ? 4000 : 16000);
  try {
    const vendor = activeRole === 'vendor';
    let r = await fetch(vendor ? '/bravo-central/api/' + route : '/api/' + route, {
      method: 'POST',
      ...(['signals', 'still', 'prepare'].includes(route) ? { priority: 'low' } : {}),
      headers: {
        'Content-Type': 'application/json',
        ...(!vendor ? { 'X-Studio-Space': space } : {}),
        ...(!vendor && operatorKey ? { 'X-Registry-Operator': operatorKey } : {}),
        Authorization: 'Bearer ' + (session || (vendor ? readVendorCredential() : '')),
      },
      body: JSON.stringify(body || {}),
      credentials: 'same-origin',
      cache: 'no-store',
      signal: ctl.signal,
    });
    let v = await r.json();
    if (!r.ok)
      throw Object.assign(new Error(v.error || 'Action was not accepted.'), { status: r.status });
    return v;
  } catch (e) {
    if (!e.status)
      throw new Error(
        'No confirmation from the local service. Check the connection before retrying.',
      );
    throw e;
  } finally {
    clearTimeout(tm);
  }
}
