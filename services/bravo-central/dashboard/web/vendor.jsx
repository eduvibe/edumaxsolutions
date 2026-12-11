import { canDecline } from '../shared/billing.mjs';
import { money, InvoiceReview, RenewalStatus } from './billing.jsx';
import { planOptions, planLabel, licenseDate } from '../shared/license-plans.mjs';
import React, { useState } from 'react';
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
      onSave={(v) => d.mut('register', v)}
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
                {r.plan === 'yearly' ? '12 months' : '4 months'}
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
    </Form>,
  );
}
function rows(d, list) {
  return list.map((t) => [
    t.id,
    <Link className="linked-identity" to={'/schools/' + t.id}>
      <Identity name={t.name} sub={t.id} />
    </Link>,
    <Badge>{t.registered ? 'Bound' : 'Unbound'}</Badge>,
    <div>
      <Badge>{t.status}</Badge>
      {['Pending', 'Awaiting transfer review'].includes(t.renewal?.status) && (
        <small> · Renewal requested</small>
      )}
    </div>,
    licenseDate(t.paid),
    <Link className="text-link" to={'/schools/' + t.id}>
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
          desc="School accounts, server registration and development entitlements."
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
                  <Identity name={t.name} sub={t.id} />,
                  <Badge>{t.keyState}</Badge>,
                  t.registered ? 'Redeemed' : licenseDate(t.keyEnd),
                  <Link to={'/schools/' + t.id} className="text-link">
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
  function cmd(op, title, copy) {
    d.open(
      title,
      <Confirm
        submit={title}
        copy={copy}
        run={() =>
          d.mut(op, {
            school: t.id,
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
            {!d.cfg.liveRegistry && (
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
                  'This is a distinct security denial. The school will hold active access until a newer verified decision.',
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
