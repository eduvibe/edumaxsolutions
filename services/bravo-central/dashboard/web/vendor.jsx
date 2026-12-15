import { canDecline } from '../shared/billing.mjs';
import { money, InvoiceReview, RenewalStatus } from './billing.jsx';
import { planOptions, planLabel, licenseDate } from '../shared/license-plans.mjs';
import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Building2,
  Clipboard,
  FileKey2,
  KeyRound,
  Landmark,
  Plus,
  Radio,
  Server,
} from './icons.jsx';
import {
  useDesk,
  Btn,
  Panel,
  PageTitle,
  Link,
  Badge,
  MetricStrip,
  RowLink,
  Empty,
  SearchBox,
  Filters,
  Table,
  Form,
  Field,
  Confirm,
  Identity,
  Timeline,
} from './ui.jsx';
function Receipt({ r }) {
  let d = useDesk(),
    [copied, C] = useState(false);
  return (
    <div className="stack">
      <div className="verified">
        <FileKey2 />
        <div>
          <b>{r.renewal ? 'Renewal key is ready' : 'Enrollment is ready'}</b>
          <small>Single use · expires {licenseDate(r.renewal?.redeemBy || r.keyEnd)}</small>
        </div>
      </div>
      <p>
        Copy the key before closing and deliver it privately to the school superadmin. Only its hash
        is retained.{' '}
        {r.renewal && (
          <>
            This {planLabel(r.renewal.plan)} grant is paid through{' '}
            {licenseDate(r.renewal.paidThrough)} only after the school activates it.
          </>
        )}
      </p>
      {!r.renewal && r.paid && (
        <p>
          {planLabel(r.plan)} · License expires {licenseDate(r.paid)}
        </p>
      )}
      <div className="key-slip">
        <small>School ID</small>
        <code>{r.school}</code>
        <small>{r.renewal ? 'Renewal key' : 'Enrollment key'}</small>
        <code>{r.key}</code>
      </div>
      <Btn
        onClick={() =>
          d.perform(
            async () => {
              await navigator.clipboard.writeText(r.renewal ? r.key : r.school + '\n' + r.key);
              C(true);
            },
            r.renewal ? 'Renewal key copied.' : 'Enrollment details copied.',
          )
        }
      >
        <Clipboard />
        {copied ? 'Copied' : r.renewal ? 'Copy renewal key' : 'Copy enrollment details'}
      </Btn>
      {!r.renewal && !d.cfg.hostedIssuer && (
        <a
          className="btn btn-primary"
          target="_blank"
          rel="noreferrer"
          href={d.appUrl('school', r.school, '/commission')}
        >
          Open school setup <ArrowUpRight />
        </a>
      )}
      <Btn
        onClick={() => {
          d.close();
          d.go('/schools/' + r.school);
        }}
      >
        View school record
      </Btn>
    </div>
  );
}
function register(d) {
  d.open(
    'Issue a key for a school',
    <Form
      submit="Issue activation key"
      note="Paste the product ID the school shows on its own screen, then choose the term. The school does not have to reach this PC, and this PC does not have to reach the school: send the key by any channel and the school activates itself."
      onSave={(v, form) => {
        const body = { ...v };
        delete body.seats;
        delete body.testData;
        if (form.has('testData')) body.testData = true;
        if (v.seats !== '') {
          const seats = Number(v.seats);
          if (!Number.isSafeInteger(seats) || seats <= 0) throw Error('Student limit must be a positive whole number.');
          body.seats = seats;
        }
        return d.mut('register', body);
      }}
      after={(r) =>
        d.open(
          'Activation key for ' + r.school,
          <div className="stack">
            <p>
              Send this to the school. They paste it under Administration → Server &amp; license →
              Activate a key, or at commissioning.
            </p>
            <code className="recovery-code">{r.key}</code>
            <p>
              <small>
                Paid through {new Date(r.end * 1000).toLocaleDateString()} ·{' '}
                {r.plan === 'yearly' ? '12 months' : '4 months'} ·{' '}
                {Number.isSafeInteger(r.seats) && r.seats > 0 ? `maximum ${r.seats} students` : 'no student cap'}
              </small>
            </p>
          </div>,
        )
      }
    >
      <Field
        label="School product ID"
        name="product"
        maxLength={40}
        placeholder="SCH-1A2B3C4D"
        help="From the school's install panel or Administration → Server & license."
      />
      <div className="field">
        <div><input type="checkbox" name="testData" value="true" /> Mark as temporary test data</div>
        <small>This flag does not sandbox the production registry or payment provider. Mark only records you intend to use for testing; an explicitly marked record can be removed after server-ID, activation, and billing-flow tests. Use payment-provider test mode for charges.</small>
      </div>
      <Field label="School name (for your records)" name="name" maxLength={90} />
      <Field label="License term" name="plan" options={planOptions} />
      <Field label="Maximum student accounts (optional)" name="seats" type="number" min="1" step="1" required={false} placeholder="Leave blank for no cap" help="This count is embedded in the signed activation key and restated in registry leases." />
    </Form>,
  );
}
function schoolPrice(d, t) {
  d.open(
    'Set school-specific renewal pricing',
    <Form
      submit="Save agreed prices"
      note="These prices override the published price table for this school's next activation checkout or renewal checkout. Enter the agreed discounted amount in naira; leave a plan blank to keep its published price. An in-progress payment invoice is immutable, so settle or decline it before repricing."
      onSave={(v) => {
        const price = {};
        for (const plan of ['termly', 'yearly']) {
          if (v[plan] !== '') {
            const amount = Number(v[plan]);
            if (!Number.isSafeInteger(amount * 100) || amount <= 0) throw Error('Enter whole or two-decimal naira amounts above zero.');
            price[plan] = Math.round(amount * 100);
          }
        }
        if (!Object.keys(price).length) throw Error('Enter at least one plan price.');
        return d.mut('setPrice', { school: t.id, price, why: v.why });
      }}
    >
      <Field label="Termly activation / renewal price (NGN)" name="termly" type="number" min="0.01" step="0.01" required={false} defaultValue={t.price?.termly ? (t.price.termly / 100).toFixed(2) : ''} />
      <Field label="Yearly activation / renewal price (NGN)" name="yearly" type="number" min="0.01" step="0.01" required={false} defaultValue={t.price?.yearly ? (t.price.yearly / 100).toFixed(2) : ''} />
      <Field label="Reason / promotion reference" name="why" maxLength={200} defaultValue={t.priceNote?.why || ''} />
    </Form>,
  );
}
function holdSchool(d, t) {
  d.open(
    'Suspend school access',
    <Form
      submit="Place on hold"
      note="A hold pauses the license without deleting the registration. The signed decision blocks access on the school server; resuming restores the days spent on hold. Record a reason for the audit trail."
      onSave={(v) => d.mut('hold', { school: t.id, reason: v.reason })}
    >
      <Field label="Reason for suspension" name="reason" area maxLength={200} />
    </Form>,
  );
}
function rows(d, list) {
  return list.map((t) => [
    t.id,
    <Link key={t.id + '-identity'} className="linked-identity" to={'/schools/' + t.id}>
      <Identity name={t.name} sub={t.testData ? `${t.id} · TEST DATA` : t.id} />
    </Link>,
    <Badge key={t.id + '-bound'}>{t.registered ? 'Bound' : 'Unbound'}</Badge>,
    <div key={t.id + '-status'}>
      <Badge>{t.status}</Badge>
      <small> · {Number.isSafeInteger(t.seats) && t.seats > 0 ? `${t.seats} student cap` : 'No student cap'}</small>
      {['Pending', 'Awaiting transfer review'].includes(t.renewal?.status) && (
        <small> · Renewal requested</small>
      )}
    </div>,
    licenseDate(t.paid),
    <Link key={t.id + '-record'} className="text-link" to={'/schools/' + t.id}>
      Record <ArrowRight />
    </Link>,
  ]);
}
export function VendorHome() {
  const d = useDesk(),
    ts = d.s.tenants,
    bound = ts.filter((t) => t.registered),
    keys = ts.filter((t) => t.keyState === 'Available'),
    events = ts.flatMap((t) => t.events).sort((a, b) => b.at - a.at);
  return (
    <>
      <div className="folio registry-folio">
        <PageTitle
          label="Enrollment services"
          title="Registry overview"
          desc="School accounts, server registration, billing terms and operational decisions."
          action={
            <Btn tone="primary" onClick={() => register(d)}>
              <Plus />
              Register school
            </Btn>
          }
        />
        <MetricStrip
          items={[
            [Landmark, ts.length, 'School accounts', '/schools'],
            [Server, bound.length, 'Bound servers', '/schools'],
            [KeyRound, keys.length, 'Unused keys', '/keys'],
            [Radio, ts.filter((t) => t.status === 'active').length, 'Active terms', '/schools'],
          ]}
        />
      </div>
      <div className="columns overview-grid">
        <Panel
          title="School directory"
          info="Accounts in your private testing workspace"
          action={
            <Link to="/schools" className="text-link">
              View all <ArrowRight />
            </Link>
          }
        >
          {ts.length ? (
            ts
              .slice(-4)
              .reverse()
              .map((t) => (
                <RowLink
                  key={t.id}
                  title={t.name}
                  sub={t.id}
                  icon={Building2}
                  end={<Badge>{t.status}</Badge>}
                  to={'/schools/' + t.id}
                />
              ))
          ) : (
            <div className="padded stack">
              <h3>Register your first school</h3>
              <p>
                Create a School ID and an enrollment key, then commission the server in the school
                office.
              </p>
              <Btn onClick={() => register(d)}>
                Register school <Plus />
              </Btn>
            </div>
          )}
        </Panel>
        <Panel title="Registry activity">
          {events.length ? (
            <Timeline items={events.slice(0, 3)} />
          ) : (
            <Empty title="Awaiting first registration">
              Enrollment and lease decisions appear here.
            </Empty>
          )}
        </Panel>
      </div>
    </>
  );
}
export function Directory({ keys = false }) {
  const d = useDesk(),
    [q, Q] = useState(''),
    [f, F] = useState('All');
  let ts = d.s.tenants.filter(
    (t) =>
      [t.id, t.name].join(' ').toLowerCase().includes(q.toLowerCase()) &&
      (f === 'All' ||
        (f === 'Renewal requested'
          ? ['Pending', 'Awaiting transfer review'].includes(t.renewal?.status)
          : (f === 'Registered') === t.registered)),
  );
  return (
    <>
      <PageTitle
        label="Vendor registry"
        title={keys ? 'Enrollment keys' : 'School directory'}
        desc={
          keys
            ? 'Single-use credentials are displayed once. Rotate an unused key to get a new one.'
            : 'Manage the registration and entitlement for each school.'
        }
        action={
          <Btn tone="primary" onClick={() => register(d)}>
            <Plus />
            Register school
          </Btn>
        }
      />
      <div className="filter-bar">
        <Filters
          items={['All', 'Registered', 'Unbound', ...(!keys ? ['Renewal requested'] : [])]}
          value={f}
          set={F}
        />
        <SearchBox value={q} set={Q} placeholder="Find school name or ID" />
      </div>
      <Panel title={keys ? 'Key register' : 'Registered accounts'}>
        <Table
          head={
            keys
              ? ['School', 'Key state', 'Validity', '']
              : ['School', 'Server', 'Entitlement', 'Paid through', '']
          }
          rows={
            keys
              ? ts.map((t) => [
                  t.id,
                  <Identity key={t.id + '-identity'} name={t.name} sub={t.id} />,
                  <Badge key={t.id + '-key-state'}>{t.keyState}</Badge>,
                  t.registered ? 'Redeemed' : licenseDate(t.keyEnd),
                  <Link key={t.id + '-manage'} to={'/schools/' + t.id} className="text-link">
                    Manage <ArrowRight />
                  </Link>,
                ])
              : rows(d, ts)
          }
          empty="No school records match"
        />
      </Panel>
    </>
  );
}
function removeTestSchool(d, t) {
  d.open(
    'Remove temporary test school',
    <Form
      submit="Remove test record"
      danger
      note="This permanently removes the marked test school and its school-specific invoices, pending key deliveries, and payment-review entries, even if a server was bound. Minimal global payment-reference guards remain to prevent replay; the payment provider's own history, the school's local database, and cached signed leases are not deleted. A bound test server may need to re-register after cleanup."
      onSave={(v) => {
        if (v.confirmation !== t.id) throw Error('Type the exact school ID shown below.');
        return d.mut('deleteTestSchool', { school: t.id, confirmation: v.confirmation });
      }}
      after={() => {
        d.close();
        d.go('/schools');
        d.toast('Temporary test record and its registry-side data were removed.');
      }}
    >
      <p><b>{t.name}</b> · <code>{t.id}</code></p>
      <Field label="Type the exact school ID to confirm" name="confirmation" autoComplete="off" />
    </Form>,
  );
}

export function Tenant({ id }) {
  const d = useDesk(),
    t = d.s.tenants.find((t) => t.id === id);
  if (!t) return <Empty title="School not found in this registry workspace" />;
  function cmd(op, title, copy, extra = {}) {
    d.open(
      title,
      <Confirm
        submit={title}
        danger={op === 'revoke'}
        copy={copy}
        run={() =>
          d.mut(op, {
            school: t.id,
            ...extra,
            ...(t.renewal ? { request: t.renewal.id, issue: t.renewal.issue } : {}),
          })
        }
        after={(v) => {
          if (v.key)
            d.open(
              v.renewal ? 'One-time renewal key' : 'Replacement enrollment details',
              <Receipt r={v} />,
            );
          else {
            d.close();
            d.toast('Registry record updated. The school applies the next verified decision.');
          }
        }}
      />,
    );
  }
  return (
    <>
      <Link to="/schools" className="back">
        <ArrowLeft />
        School directory
      </Link>
      <PageTitle
        label="School record"
        title={t.name}
        desc={t.id}
        action={<Badge>{t.status}</Badge>}
      />
      <div className="columns">
        <Panel title="Registration record">
          <div className="padded">
            <dl className="facts">
              {[
                ['School ID', t.id],
                ['Record type', t.testData ? 'Temporary test data' : 'Production record'],
                ['Registered server', t.server || 'Awaiting commissioning'],
                ['Enrollment key', t.keyState],
                ['License term', planLabel(t.plan)],
                ['Maximum student accounts', Number.isSafeInteger(t.seats) && t.seats > 0 ? t.seats : 'No limit'],
                ['Last reported student count', Number.isSafeInteger(t.students?.count) ? t.students.count : 'Not reported'],
                ['Paid through', licenseDate(t.paid)],
                ['Last school check', licenseDate(t.lastCheck)],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            {t.testData && (
              <aside className="info-box">
                <b>Temporary test record</b>
                <p>A marked test record can be removed even after its server ID has bound or renewal/billing flows were exercised. School-specific registry data is removed; global payment replay guards, external gateway history, the server's local data, and its cached lease remain.</p>
                <Btn tone="danger" onClick={() => removeTestSchool(d, t)}>Remove test record</Btn>
              </aside>
            )}
            {!t.registered && (
              <div className="inline">
                <Btn
                  onClick={() =>
                    cmd(
                      'reissue',
                      'Rotate enrollment key',
                      'The old unused key will no longer work. A new secret is shown once.',
                    )
                  }
                >
                  <KeyRound />
                  Rotate key
                </Btn>
                <Btn
                  onClick={() =>
                    cmd(
                      'cancelKey',
                      'Cancel enrollment key',
                      'Invalidate the outstanding enrollment credential.',
                    )
                  }
                >
                  Cancel key
                </Btn>
              </div>
            )}
          </div>
        </Panel>
        <Panel title="Entitlement controls">
          <div className="padded stack">
            {t.reconciliation?.length > 0 && (
              <aside className="info-box">
                <b>Paid orders requiring reconciliation</b>
                <p>
                  No entitlement was applied to these charges. Match them in the merchant ledger and
                  resolve with the school before accepting another payment.
                </p>
                <ul>
                  {t.reconciliation.map((x) => (
                    <li key={x.order}>
                      {x.order} · {money(x.amount, x.currency)} · charge {x.charge}
                    </li>
                  ))}
                </ul>
              </aside>
            )}
            {t.renewal && (
              <div className="info-box">
                <b>School renewal request · {t.renewal.status}</b>
                <p>
                  {planLabel(t.renewal.plan || 'termly')} · {t.renewal.id} ·{' '}
                  {licenseDate(t.renewal.requested)}
                </p>
                <RenewalStatus r={t.renewal} />
                <InvoiceReview t={t} />
                {canDecline(t.renewal, d.s.now) && (
                  <Btn
                    small
                    onClick={() =>
                      cmd(
                        'declineRenewal',
                        'Decline renewal',
                        'Decline this request without changing the current term.',
                      )
                    }
                  >
                    Decline request
                  </Btn>
                )}
              </div>
            )}
            <p>
              These decisions are signed by the registry. A verified renewal restores entry without
              reinstalling clients.
            </p>
            <div className="info-box">
              <b>School-specific activation and renewal pricing</b>
              <p>
                {t.price
                  ? `Termly ${t.price.termly ? money(t.price.termly, 'NGN') : 'published rate'} · Yearly ${t.price.yearly ? money(t.price.yearly, 'NGN') : 'published rate'}`
                  : 'Published activation and renewal prices apply.'}
                {t.priceNote?.why ? ` Reason: ${t.priceNote.why}` : ''}
              </p>
              <Btn small onClick={() => schoolPrice(d, t)}>Set discounted / agreed price</Btn>{' '}
              {t.price && <Btn small onClick={() => cmd('setPrice', 'Restore published pricing', 'This removes the school-specific renewal quote and restores the published price table.', { price: null })}>Restore published pricing</Btn>}
            </div>
            {t.status === 'held' ? (
              <div className="info-box">
                <b>Access suspended</b>
                <p>{t.hold?.reason || 'The registry has placed this school on hold.'}</p>
                <Btn tone="primary" onClick={() => cmd('resume', 'Resume school access', 'Lift the hold. The license term will be extended by whole days spent suspended.')}>Resume access</Btn>
              </div>
            ) : t.status !== 'revoked' ? (
              <Btn tone="danger" onClick={() => holdSchool(d, t)}>Suspend access</Btn>
            ) : (
              <div className="info-box"><b>Registration revoked</b><p>Revocation is a security denial. It is distinct from a reversible suspension.</p></div>
            )}
            {['Pending', 'Key issued'].includes(t.renewal?.status) && (
              <Btn
                tone="primary"
                onClick={() => {
                  const rotate = t.renewal.status === 'Key issued';
                  cmd(
                    rotate ? 'rotateRenewal' : 'issueRenewal',
                    rotate ? 'Replace renewal key' : 'Issue renewal key',
                    rotate
                      ? 'Replace the outstanding key for the same expiry. For a verified bank transfer, delivery is queued again.'
                      : 'Create a single-use key for the requested term. Issuing it does not renew access.',
                  );
                }}
              >
                <KeyRound />
                {t.renewal.status === 'Pending' ? 'Issue renewal key' : 'Replace renewal key'}
              </Btn>
            )}
            {!d.cfg.hostedIssuer && !d.cfg.liveRegistry && (
              <Btn
                onClick={() =>
                  cmd(
                    'expire',
                    'Confirm expiry',
                    'New admissions will be blocked after the school verifies the signed expiry. Existing committed attempts keep their original deadline.',
                  )
                }
              >
                Test confirmed expiry
              </Btn>
            )}
            <Btn
              tone="danger"
              onClick={() =>
                cmd(
                  'revoke',
                  'Revoke registration',
                  'This permanently revokes this registry registration and cancels any outstanding renewal. The school blocks access at its next signed check, and this dashboard has no restore action. For a temporary suspension, use Suspend access instead.',
                )
              }
            >
              Revoke registration
            </Btn>
          </div>
        </Panel>
      </div>
      <Panel title="School activity">
        <Timeline items={t.events} />
      </Panel>
    </>
  );
}
export function RegistryUpdates() {
  const d = useDesk();
  const behind = d.s.tenants.filter((t) => t.buildBehind);
  return (
    <>
      <PageTitle
        label="Operations"
        title="Server updates"
        desc="Publish server builds from GitHub. With GitHub sync configured, the registry reads the latest stable release, retrieves the asset URL, exact byte count and SHA-256 digest, then signs that metadata. School servers receive the notice on their next registry check and handle the download in the background; applying/restarting remains a school-side decision."
        action={d.cfg.githubReleaseSync ? <Btn onClick={() => d.syncGithubRelease().catch((e) => d.toast(e.message))}>Check GitHub and sync</Btn> : null}
      />
      {d.cfg.githubReleaseSync ? (
        <aside className="info-box"><b>GitHub release sync is available</b><p>Publish a stable GitHub Release with the configured asset (default <code>BravoCentral.exe</code>) and a three-part tag such as <code>v1.2.3</code>. The sync button reads the release asset URL, size and SHA-256 digest from GitHub and signs them; you do not calculate or type those values manually.</p></aside>
      ) : (
        <aside className="info-box"><b>GitHub release sync is not configured</b><p>Set <code>BRAVO_CENTRAL_GITHUB_REPOSITORY=owner/repository</code> (and optionally <code>BRAVO_CENTRAL_GITHUB_ASSET</code>, default <code>BravoCentral.exe</code>), then configure <code>BRAVO_RELEASE_OPERATORS</code> for the authorized publisher. Publish a stable release tagged <code>v1.2.3</code> with the exact asset name. Once configured, the dashboard fetches the asset URL, byte count and SHA-256 digest from GitHub.</p></aside>
      )}
      <div className="columns">
        <Panel title="Manual server release (fallback)" info="Use this only when GitHub release sync is unavailable. Release publication is restricted to configured operators and the allowlisted HTTPS download host.">
          <div className="padded">
            <Form
              submit="Publish signed release"
              note="These are integrity metadata for one exact binary, not settings to guess. File size is the asset's exact byte count; SHA-256 is its 64-character fingerprint. The school verifies both after download before staging the update. For a GitHub Release, use the sync action above instead. Re-publishing the same version for a corrected upload is allowed; downgrades are refused."
              onSave={(v) => {
                const bytes = Number(v.bytes);
                if (!Number.isSafeInteger(bytes) || bytes <= 0) throw Error('File size must be a positive whole number of bytes.');
                return d.mut('publishRelease', { ...v, bytes });
              }}
            >
              <Field label="Server version (for example 1.2.3)" name="version" placeholder="1.2.3" />
              <Field label="Download URL (HTTPS, approved host only)" name="url" type="url" placeholder="https://github.com/owner/repo/releases/download/v1.2.3/BravoCentral.exe" help="Use the direct GitHub release asset URL, not the release page URL. The configured host must allow github.com." />
              <Field label="File size in bytes" name="bytes" type="number" min="1" step="1" help="Exact asset size. Windows: (Get-Item .\\BravoCentral.exe).Length. Linux/macOS: wc -c < BravoCentral.exe." />
              <Field label="SHA-256 checksum" name="sha256" minLength={64} maxLength={64} placeholder="64 hexadecimal characters" help="Windows PowerShell: (Get-FileHash .\\BravoCentral.exe -Algorithm SHA256).Hash. Linux/macOS: sha256sum BravoCentral.exe. Hash the exact file uploaded to GitHub." />
              <Field label="Release notes" name="notes" area maxLength={300} required={false} />
            </Form>
          </div>
        </Panel>
        <Panel title="Minimum supported client version" info="This is a compatibility policy only—not a download link or client release. The school server compares it with the client build it already serves; client binaries arrive bundled with the server build and remain hosted by the school." >
          <div className="padded">
            <Form
              submit="Publish client policy"
              note="This publishes the minimum client version your product supports. It does not download or deliver a client binary. A school checks the policy against the version of the client it serves; a lower policy than the current minimum is rejected."
              onSave={(v) => d.mut('publishClientRelease', v)}
            >
              <Field label="Required client version" name="version" placeholder="0.23.0" />
              <Field label="Notice (optional)" name="notes" area maxLength={300} required={false} />
            </Form>
          </div>
        </Panel>
      </div>
      <Panel title="Schools behind the published server release" info="The status is based on the version reported by each connected school server. A server that has never reported a build is treated as unknown / behind, not current.">
        {behind.length ? (
          <Table head={['School', 'Reported server version', 'Last check', '']} rows={behind.map((t) => [
            <Identity key={t.id + '-identity'} name={t.name} sub={t.id} />,
            t.build || 'Not reported',
            licenseDate(t.buildSeen),
            <Link key={t.id + '-review'} to={'/schools/' + t.id} className="text-link">Review <ArrowRight /></Link>,
          ])} empty="No schools are behind the published release" />
        ) : <Empty title="No reported servers are behind">There may not be a release yet, or all reported servers are current.</Empty>}
      </Panel>
    </>
  );
}

async function staffApi(token, path = '', body) {
  const response = await fetch('/api/staff' + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { Authorization: `Bearer ${token}`, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    cache: 'no-store',
    credentials: 'same-origin',
  });
  const value = await response.json().catch(() => ({}));
  if (!response.ok) throw Error(value.message || (response.status === 403 ? 'Super-admin access is required to manage staff accounts.' : 'Staff account request failed.'));
  return value;
}

export function StaffAdmins() {
  const d = useDesk();
  const [staff, setStaff] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [issued, setIssued] = useState(null);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let mounted = true;
    setLoading(true);
    staffApi(d.staffToken).then((v) => { if (mounted) { setStaff(v.staff || []); setError(''); } })
      .catch((e) => { if (mounted) setError(e.message); })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [d.staffToken, refresh]);
  return (
    <>
      <PageTitle label="Access control" title="Staff administrators" desc="Create and rotate credentials, revoke access immediately, or delete a revoked account. Only the bootstrap super-admin can manage accounts; tokens are shown once and stored only as hashes. Rotate BRAVO_STAFF_TOKEN in hosting settings to replace the bootstrap credential." />
      {error ? <Panel title="Staff administration unavailable"><div className="padded"><p className="error" role="alert">{error}</p><p>Only the configured Bravo staff super-admin can create or revoke staff accounts. Ask your super-admin to grant this token the registry_manage permission if you only need registry access.</p></div></Panel> : (
        <>
          {issued && <Panel title={issued.kind === 'rotated' ? 'Save the replacement staff token now' : 'Copy the new staff token now'}><div className="padded stack"><p>{issued.kind === 'rotated' ? `The previous credential for ${issued.name} is invalid immediately.` : 'This secret is shown once.'} Send it to the administrator using a secure channel; it will not be shown again.</p><code className="recovery-code">{issued.token}</code><Btn onClick={async () => { await navigator.clipboard.writeText(issued.token); d.toast('Staff token copied.'); }}>Copy token</Btn><Btn onClick={() => setIssued(null)}>I have saved it</Btn></div></Panel>}
          <Panel title="Create a registry administrator" info="Creates a separate staff identity with only registry access. It does not create another super-admin.">
            <div className="padded"><Form submit="Create staff account" onSave={async (v, form) => {
              const perms = form.getAll('permissions');
              if (!perms.includes('registry_manage')) throw Error('Select registry management permission.');
              const result = await staffApi(d.staffToken, '', { name: v.name, permissions: ['registry_manage'] });
              setIssued({ token: result.token, kind: 'created', name: v.name });
              setRefresh((n) => n + 1);
              return result;
            }} after={() => {}}>
              <Field label="Administrator name" name="name" maxLength={80} />
              <div className="field"><span>Permission</span><label><input type="checkbox" name="permissions" value="registry_manage" defaultChecked /> Manage Bravo Central registry</label></div>
            </Form></div>
          </Panel>
          <Panel title="Staff accounts">
            {loading ? <div className="padded">Loading staff accounts…</div> : staff.length ? <Table head={['Name', 'Permissions', 'Status', 'Created', '']} rows={staff.map((person) => [
              person.name,
              person.permissions.join(', '),
              person.active ? 'Active' : 'Revoked',
              licenseDate(Date.parse(person.created_at) / 1000),
              person.active ? <div className="inline"><Btn small onClick={async () => {
                try {
                  const result = await staffApi(d.staffToken, `/${encodeURIComponent(person.id)}/rotate`, {});
                  setIssued({ token: result.token, kind: 'rotated', name: person.name });
                  setRefresh((n) => n + 1);
                } catch (e) { d.toast(e.message); }
              }}>Rotate token</Btn><Btn small tone="danger" onClick={() => d.open('Revoke staff access', <Confirm submit="Revoke staff account" danger copy={`Immediately disable ${person.name}'s staff token? The account row remains as a revoked audit record until you delete it.`} run={() => staffApi(d.staffToken, `/${encodeURIComponent(person.id)}/revoke`, {}).then(() => setRefresh((n) => n + 1))} />)}>Revoke</Btn></div> : <div className="inline"><span>Revoked</span><Btn small tone="danger" onClick={() => d.open('Delete revoked staff account', <Confirm submit="Delete staff account" danger copy={`Permanently remove ${person.name}'s revoked account and stored token hash? Existing registry activity keeps its actor ID, but the named account will no longer appear here.`} run={() => staffApi(d.staffToken, `/${encodeURIComponent(person.id)}/delete`, {}).then(() => setRefresh((n) => n + 1))} />)}>Delete</Btn></div>,
            ])} empty="No staff accounts" /> : <Empty title="No staff accounts yet">Use the form above to add named administrators.</Empty>}
          </Panel>
        </>
      )}
    </>
  );
}

export function RegistryAudit() {
  const { s } = useDesk();
  return (
    <>
      <PageTitle
        label="Vendor registry"
        title="Registry activity"
        desc="Commercial and enrollment events only. The registry receives no candidate, question or result records."
      />
      <Panel title="Decision history">
        <Timeline
          items={s.tenants
            .flatMap((t) =>
              t.events.map((e) => ({
                ...e,
                detail: t.name + ' / ' + e.detail,
              })),
            )
            .sort((a, b) => b.at - a.at)}
        />
      </Panel>
    </>
  );
}
