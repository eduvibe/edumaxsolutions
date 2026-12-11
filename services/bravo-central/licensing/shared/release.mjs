// A release is a statement the vendor signs: this build exists, this is what it
// weighs, and this is where to fetch it. The school verifies it with the same
// public key already in its installer, so trusting an update needs no new key and
// no new ceremony - a bundle that does not carry the vendor's signature is refused
// before anything is unpacked, which is the point.
//
// Shared by the vendor (who signs) and the school (who checks), so the two can
// never drift into disagreeing about what a valid release looks like.
import { sign, verify, createPublicKey } from 'node:crypto';
import { PRODUCT } from './product.mjs';

const PREFIX = 'BRAVO-REL1-';
const need = (ok, msg) => {
  if (!ok) throw Object.assign(Error(msg), { status: 400 });
};

export const isRelease = (r) => typeof r === 'string' && r.trim().startsWith(PREFIX);

// A plain three-part version, so "is this newer" is answered without guessing.
// Deliberately not semver ranges: a school asks "is there something newer than me",
// which needs only ordering, and ordering needs only whole numbers.
export function readVersion(v) {
  const m = /^(\d{1,4})\.(\d{1,4})\.(\d{1,4})$/.exec(String(v || '').trim());
  if (!m) return null;
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

// -1, 0 or 1. Two unreadable versions are equal rather than newer, so a build with
// no version stamp is never told it is out of date on the strength of a typo.
export function compareVersions(a, b) {
  const x = readVersion(a),
    y = readVersion(b);
  if (!x || !y) return 0;
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1;
  return 0;
}

export const newerThan = (candidate, current) => compareVersions(candidate, current) > 0;

// The descriptor. `sha256` and `bytes` are what the school checks the download
// against; the version is what it compares to its own; `notes` is what the operator
// reads in the notification, so it is short by construction.
export function makeRelease(r, privateKey) {
  const body = {
    v: 1,
    product: PRODUCT,
    version: String(r.version || '').trim(),
    bytes: Math.floor(Number(r.bytes)),
    sha256: String(r.sha256 || '').toLowerCase(),
    // Only ever an https URL: the school refuses to follow anything else, and this
    // is the one place that decision is made.
    url: String(r.url || '').trim(),
    ...(r.notes ? { notes: String(r.notes).trim().slice(0, 300) } : {}),
    // When the vendor published it, so a school can tell a fresh release from an old
    // one it is only now hearing about.
    published: Math.floor(Number(r.published)),
  };
  need(
    readVersion(body.version) &&
      Number.isSafeInteger(body.bytes) &&
      body.bytes > 0 &&
      /^[0-9a-f]{64}$/.test(body.sha256) &&
      body.url.startsWith('https://') &&
      Number.isSafeInteger(body.published) &&
      body.published > 0,
    'A release needs a version, a size, a sha256 and an https download address.',
  );
  const payload = Buffer.from(JSON.stringify(body)).toString('base64url'),
    sig = sign(null, Buffer.from(payload), privateKey).toString('base64url');
  return PREFIX + payload + '.' + sig;
}

export function readRelease(release, publicKey) {
  need(isRelease(release), 'This is not a Bravo update.');
  const [payload, sig] = String(release).trim().slice(PREFIX.length).split('.');
  need(payload && sig, 'This update notice is incomplete. Ask the vendor to publish it again.');
  const pub = typeof publicKey === 'string' ? createPublicKey(publicKey) : publicKey;
  need(
    verify(null, Buffer.from(payload), pub, Buffer.from(sig, 'base64url')),
    'This update was not signed by your vendor. Do not install it.',
  );
  let b;
  try {
    b = JSON.parse(Buffer.from(payload, 'base64url'));
  } catch {
    throw Error('This update notice is damaged. Ask the vendor to publish it again.');
  }
  need(
    b.v === 1 &&
      b.product === PRODUCT &&
      readVersion(b.version) &&
      Number.isSafeInteger(b.bytes) &&
      b.bytes > 0 &&
      /^[0-9a-f]{64}$/.test(b.sha256) &&
      // Checked again on reading, not only on signing: a descriptor is data, and data
      // that arrived over a network is not trusted just because it is well formed.
      typeof b.url === 'string' &&
      b.url.startsWith('https://') &&
      !/[\s"'<>]/.test(b.url) &&
      Number.isSafeInteger(b.published) &&
      b.published > 0 &&
      (b.notes === undefined || typeof b.notes === 'string'),
    'This update is not for Bravo Central.',
  );
  return b;
}
