// A client that is behind must be able to SEE that, and must not be able to sit an exam or read
// results on it. This module is the rule, kept pure so the vendor, the school and the client all
// answer the same question the same way.
//
// The rule is deliberately narrow about what stays open. A stale device can log in - so the
// candidate sees the warning on their own screen instead of asking an invigilator why nothing
// works - and can do nothing that produces or reveals academic work.
import { compareVersions, readVersion } from './release.mjs';

// What a stale client may still do. Everything here is either needed to sign in, or needed to
// understand what is wrong and to fetch the update.
export const STALE_ALLOWED = new Set([
  'identify',
  'login',
  'logout',
  'state',
  'inbox',
  'notices-read',
  'device-probe',
  // Needed to report, and to read, the update state itself.
  'device-build',
  'client-version',
  'school-logo',
  'portrait-update',
]);

// What a stale client is refused, and what the person sees instead. Named per activity rather
// than one generic sentence, because "you cannot do this" without the reason is a support call.
export const STALE_BLOCKED = {
  prepare: 'start an examination',
  action: 'answer a paper',
  lesson: 'open a lesson',
  'answer-review': 'read results',
  signals: 'continue a sitting',
  still: 'continue a sitting',
  illustration: 'open a paper',
  'quit-check': 'leave a sitting',
};

/**
 * Is this device allowed to do `op`?
 *
 * `required` null or unreadable means the school is not enforcing a client version, and every
 * device is allowed - the default, so an update can never lock a school out by accident.
 */
export function clientGate({ required, device }) {
  if (!readVersion(required)) return { stale: false, required: null, device: device || null };
  // Never reported: a device that has not told us its build is treated as behind. Silence is not
  // evidence of being current, and this is the one place where guessing wrong opens an exam.
  const behind = !readVersion(device) || compareVersions(device, required) < 0;
  return { stale: behind, required, device: device || null };
}

/** Whether `op` survives for a stale device. */
export const staleAllowed = (op) => STALE_ALLOWED.has(op);

/** The sentence shown on the device, and returned to it with the refusal. */
export function staleMessage({ required, device }) {
  const what = device
    ? `This device is running ${device}, and the school is on ${required}.`
    : 'This device has not reported its version, and the school needs ' + required + '.';
  return (
    what +
    ' Update Bravo Student before starting an examination or opening results. ' +
    'Sign-in still works so you can update from this screen.'
  );
}

/**
 * What the school tells the device, so its dashboard can show the warning before anything fails.
 *
 * There is deliberately **no download URL**. A client build comes from the school that owns the
 * device, at a fixed path on its own address (`/client-update.zip`), which the device derives from
 * the address it is already paired to. A vendor URL here would let a school's device take a build
 * its school never chose, which is the opposite of how this product works.
 */
export function clientUpdateNotice({ required, device, latest, notes }) {
  const g = clientGate({ required, device });
  return {
    ...(g.required ? { required: g.required } : {}),
    ...(device ? { device } : {}),
    stale: g.stale,
    ...(latest ? { latest } : {}),
    // Where to get it is the school it is paired to, not a vendor address: see above.
    from: 'school',
    ...(notes ? { notes: notes } : {}),
    // Stated as a list the UI can render, so the warning names consequences rather than a state.
    blocked: g.stale ? Object.values(STALE_BLOCKED) : [],
  };
}
