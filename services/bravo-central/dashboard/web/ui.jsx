import React, { useState, useRef, useContext, createContext } from 'react';
import { Button } from './components/ui/button.jsx';
import { Dialog, DialogContent, DialogTitle, DialogClose } from './components/ui/dialog.jsx';
import { X, Search, Inbox, ChevronRight, LoaderCircle, BookOpen } from './icons.jsx';
export const Desk = createContext(null),
  useDesk = () => useContext(Desk);
export function Btn({ tone = 'quiet', small = false, children, ...p }) {
  return (
    <Button
      type="button"
      variant={
        {
          primary: 'default',
          quiet: 'outline',
          plain: 'ghost',
          danger: 'destructive',
        }[tone]
      }
      size={small ? 'sm' : 'default'}
      {...p}
    >
      {children}
    </Button>
  );
}
export function Link({ to, children, className = '', ...p }) {
  const { go } = useDesk();
  return (
    <a
      href={to}
      className={className}
      onClick={(e) => {
        if (!e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) {
          e.preventDefault();
          go(to);
        }
      }}
      {...p}
    >
      {children}
    </a>
  );
}
export function Badge({ children }) {
  let v = String(children || '');
  let tone =
    /^active$|Passed|Supported|Published|^Open$|Released|^Bound$|Preview confirmed|Received|Verified|Writing|Saved|Approved/i.test(
      v,
    )
      ? 'good'
      : /review|Awaiting|Limited|Slow link|Required|Paused|offline|Unbound|Scheduled|Planned/i.test(
            v,
          )
        ? 'warm'
        : /expire|revoked|unavailable|Check needed|Not verified|disabled/i.test(v)
          ? 'bad'
          : 'neutral';
  return (
    <span className={'badge ' + tone}>
      <i />
      {v}
    </span>
  );
}
export function PageTitle({ label, title, desc, action }) {
  return (
    <div className="page-title">
      <div>
        {label && (
          <div className="kicker">
            <i />
            {label}
          </div>
        )}
        <h1>{title}</h1>
        {desc && <p>{desc}</p>}
      </div>
      {action && <div className="title-actions">{action}</div>}
    </div>
  );
}
export function Panel({ title, info, action, children, className = '' }) {
  return (
    <section className={'panel ' + className}>
      {(title || action) && (
        <header className="panel-head">
          <div>
            <h2>{title}</h2>
            {info && <p>{info}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}
export function MetricStrip({ items }) {
  return (
    <section className="metric-strip" aria-label="Workspace totals">
      {items.map(([I, n, label, to]) => (
        <Link className="metric" key={label} to={to}>
          <span className="metric-icon">
            <I size={18} />
          </span>
          <div>
            <strong>{n}</strong>
            <span>{label}</span>
          </div>
        </Link>
      ))}
    </section>
  );
}
export function Empty({ title = 'Nothing here yet', children }) {
  return (
    <div className="empty">
      <Inbox size={25} />
      <b>{title}</b>
      {children && <p>{children}</p>}
    </div>
  );
}
export function SearchBox({ value, set, placeholder }) {
  return (
    <label className="search">
      <Search size={17} />
      <input
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  );
}
export function Filters({ items, value, set }) {
  return (
    <div className="filters" aria-label="Filter records">
      {items.map((t) => (
        <button key={t} type="button" aria-pressed={t === value} onClick={() => set(t)}>
          {t}
        </button>
      ))}
    </div>
  );
}
export function Modal({ data, close }) {
  const opener = useRef(null);
  return (
    <Dialog
      open={!!data}
      onOpenChange={(v) => {
        if (!v) close();
      }}
    >
      <DialogContent
        className={data?.wide ? 'wide' : ''}
        aria-describedby={undefined}
        onOpenAutoFocus={() => {
          opener.current = document.activeElement;
        }}
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          const target = opener.current?.isConnected
            ? opener.current
            : document.querySelector('#work,.exam-work');
          target?.focus({ preventScroll: true });
          opener.current = null;
        }}
      >
        <div className="dialog-head">
          <DialogTitle>{data?.title}</DialogTitle>
          <DialogClose asChild>
            <Btn tone="plain" aria-label="Close dialog">
              <X size={20} />
            </Btn>
          </DialogClose>
        </div>
        <div className="dialog-body" key={data?.serial}>
          {data?.body}
        </div>
      </DialogContent>
    </Dialog>
  );
}
export function Form({
  children,
  onSave,
  submit = 'Save changes',
  note,
  after,
  onCancel,
  disabled = false,
  danger = false,
}) {
  let [pending, setPending] = useState(false),
    [error, setError] = useState('');
  const d = useDesk();
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (pending || disabled) return;
        setPending(true);
        setError('');
        const f = new FormData(e.currentTarget);
        try {
          let v = await onSave(Object.fromEntries(f), f);
          if (after) await after(v);
          else {
            d.close();
            d.toast('Changes saved.');
          }
        } catch (e) {
          setError(e.message);
        } finally {
          setPending(false);
        }
      }}
    >
      {note && <p className="form-note">{note}</p>}
      {children}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="form-end">
        {d.hasModal && <Btn onClick={onCancel || d.close}>Cancel</Btn>}
        <Btn type="submit" tone={danger ? 'danger' : 'primary'} disabled={pending || disabled}>
          {pending ? (
            <>
              <LoaderCircle className="spin" />
              Working…
            </>
          ) : (
            submit
          )}
        </Btn>
      </div>
    </form>
  );
}
export function Field({ label, help, options, area = false, children, ...p }) {
  const id = React.useId(),
    a = {
      'aria-labelledby': id,
      'aria-describedby': help ? id + '-help' : undefined,
    };
  return (
    <label className="field">
      <span id={id}>{label}</span>
      {children ||
        (options ? (
          <select required {...a} {...p}>
            {options.map((o) => {
              const [value, text] = Array.isArray(o) ? o : [o, o];
              return (
                <option key={value} value={value}>
                  {text}
                </option>
              );
            })}
          </select>
        ) : area ? (
          <textarea rows="3" required {...a} {...p} />
        ) : (
          <input required autoComplete="off" {...a} {...p} />
        ))}
      {help && <small id={id + '-help'}>{help}</small>}
    </label>
  );
}
export const Grid = ({ children }) => <div className="form-grid">{children}</div>;
export const cls = (s, k) => {
  let g = s?.groups?.find((x) => x.id === k);
  return g ? g.year + ' ' + g.name : 'School-wide';
};
export const short = (s) =>
  s
    ?.split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('') || 'BR';
export const date = (t, zone = 'Africa/Lagos', withTime = false) =>
  t
    ? new Intl.DateTimeFormat('en-GB', {
        timeZone: zone,
        day: 'numeric',
        month: 'short',
        ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
      }).format(t * 1000)
    : '—';
export const time = (t, z = 'Africa/Lagos') =>
  new Intl.DateTimeFormat('en-GB', {
    timeZone: z,
    hour: '2-digit',
    minute: '2-digit',
  }).format(t * 1000);
export const roleName = {
  owner: 'School superadmin',
  registrar: 'Exams officer',
  teacher: 'Subject teacher',
  invigilator: 'Invigilator',
  student: 'Student',
};
export function RowLink({ title, sub, icon: I = BookOpen, end, to, onClick }) {
  let inner = (
    <>
      <span className="row-icon">
        <I size={20} />
      </span>
      <span className="row-name">
        <b>{title}</b>
        {sub && <small>{sub}</small>}
      </span>
      {end}
      <ChevronRight size={16} />
    </>
  );
  return to ? (
    <Link className="row-link" to={to}>
      {inner}
    </Link>
  ) : (
    <button type="button" className="row-link" onClick={onClick}>
      {inner}
    </button>
  );
}
export function Timeline({ items }) {
  return items.length ? (
    <ol className="timeline">
      {items.map((e) => (
        <li key={e.id}>
          <i />
          <div>
            <b>{e.label}</b>
            <p>{e.detail}</p>
            <small>
              {e.actor} · {date(e.at, undefined, true)}
            </small>
          </div>
        </li>
      ))}
    </ol>
  ) : (
    <Empty title="No activity recorded" />
  );
}
export function Table({ head, rows, empty = 'No matching records' }) {
  return rows.length ? (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([key, ...cells]) => (
            <tr key={key}>
              {cells.map((c, i) => (
                <td key={i}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <Empty title={empty} />
  );
}
export function Identity({ name, sub, avatar }) {
  return (
    <div className="identity">
      {avatar || <span className="avatar">{short(name)}</span>}
      <div>
        <b>{name}</b>
        <small>{sub}</small>
      </div>
    </div>
  );
}
export function FileOut(obj, name) {
  let url = URL.createObjectURL(
    new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' }),
  );
  let a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function Confirm({ copy, run, submit = 'Confirm', after, danger = false }) {
  return <Form note={copy} submit={submit} onSave={run} after={after} danger={danger} />;
}
export function Statement({ r }) {
  return (
    <div className="stack">
      <div className="verified">
        <BookOpen />
        <div>
          <b>
            {r.subject} · {r.score.toFixed(1)}%
          </b>
          <small>
            {r.title} · Statement v{r.version}
          </small>
        </div>
      </div>
      <p>
        Weighted mean of released paper percentages within each category. Every weighted category is
        present.
      </p>
      {r.components.map((c) => (
        <div className="info-box" key={c.category}>
          <b>
            {c.category} · {c.weight}% weight
          </b>
          {c.sources.map((a) => (
            <p key={a.receipt}>
              {a.paper}: {a.score}/{a.max} · {a.receipt}
            </p>
          ))}
        </div>
      ))}
      <small>
        Scheme v{r.scheme.revision} · {r.score >= r.scheme.pass ? 'Pass' : 'Below threshold'} (
        {r.scheme.pass}
        %) · Released by {r.approver}
      </small>
    </div>
  );
}
