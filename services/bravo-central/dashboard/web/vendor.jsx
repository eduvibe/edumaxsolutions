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
      onSave={(v) => {
        const body = { ...v };
        delete body.seats;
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
      <Identity name={t.name} sub={t.id} />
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
        desc="On sign-in, the dashboard checks the configured GitHub repository and signs a newer stable release into the registry. Schools receive that signed notice on their next registry check, then choose when to prepare and apply it."
        action={d.cfg.githubReleaseSync ? <Btn onClick={() => d.syncGithubRelease().catch((e) => d.toast(e.message))}>Check GitHub and sync</Btn> : null}
      />
      {!d.cfg.githubReleaseSync && <aside className="info-box"><b>GitHub release sync is not configured</b><p>Set BRAVO_CENTRAL_GITHUB_REPOSITORY to a public owner/repository and publish the configured Windows installer asset to enable automatic checks.</p></aside>}
      <div className="columns">
        <Panel title="Publish a server release" info="Release publication is restricted to configured release operators and the allowlisted HTTPS download host.">
          <div className="padded">
            <Form
              submit="Publish signed release"
              note="The version, file size, SHA-256 and download URL are signed with the registry key. Publish only a verified build. Re-publishing the same version is allowed for a corrected upload; downgrades are refused."
              onSave={(v) => {
                const bytes = Number(v.bytes);
                if (!Number.isSafeInteger(bytes) || bytes <= 0) throw Error('File size must be a positive whole number of bytes.');
                return d.mut('publishRelease', { ...v, bytes });
              }}
            >
              <Field label="Server version (for example 1.2.3)" name="version" placeholder="1.2.3" />
              <Field label="Download URL (HTTPS, approved host only)" name="url" type="url" placeholder="https://downloads.example.com/bravo-server.zip" />
              <Field label="File size in bytes" name="bytes" type="number" min="1" step="1" />
              <Field label="SHA-256 checksum" name="sha256" minLength={64} maxLength={64} placeholder="64 hexadecimal characters" />
              <Field label="Release notes" name="notes" area maxLength={300} required={false} />
            </Form>
          </div>
        </Panel>
        <Panel title="Minimum supported client version" info="This communicates the minimum version supported; the school server validates it against the client build it actually serves.">
          <div className="padded">
            <Form
              submit="Publish client policy"
              note="Use this to notify school servers that a newer client baseline is required. A lower version than the current policy is rejected."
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
      <PageTitle label="Access control" title="Staff administrators" desc="Bravo CBT authenticates each staff token. Registry access is granted per person through the registry_manage permission; the registry database never stores plaintext staff tokens." />
      {error ? <Panel title="Staff administration unavailable"><div className="padded"><p className="error" role="alert">{error}</p><p>Only the configured Bravo staff super-admin can create or revoke staff accounts. Ask your super-admin to grant this token the registry_manage permission if you only need registry access.</p></div></Panel> : (
        <>
          {issued && <Panel title="Copy the new staff token now"><div className="padded stack"><p>This secret is shown once. Send it to the administrator using a secure channel; it will not be shown again.</p><code className="recovery-code">{issued}</code><Btn onClick={async () => { await navigator.clipboard.writeText(issued); d.toast('Staff token copied.'); }}>Copy token</Btn><Btn onClick={() => setIssued(null)}>I have saved it</Btn></div></Panel>}
          <Panel title="Create a registry administrator" info="Creates a separate staff identity with only registry access. It does not create another super-admin.">
            <div className="padded"><Form submit="Create staff account" onSave={async (v, form) => {
              const perms = form.getAll('permissions');
              if (!perms.includes('registry_manage')) throw Error('Select registry management permission.');
              const result = await staffApi(d.staffToken, '', { name: v.name, permissions: ['registry_manage'] });
              setIssued(result.token);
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
              person.active ? <Btn small tone="danger" onClick={() => d.open('Revoke staff access', <Confirm submit="Revoke staff account" danger copy={`Immediately disable ${person.name}'s staff token?`} run={() => staffApi(d.staffToken, `/${encodeURIComponent(person.id)}/revoke`, {}).then(() => setRefresh((n) => n + 1))} />)}>Revoke</Btn> : '—',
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
