// The vendor registry's own shell: brand, navigation, page frame and the one modal.
//
// This module lives apart from web/index.jsx because index.jsx carries the whole exam product
// (student desk, paper runner, staff office) and the registry needs none of it. A hosted vendor
// has no school, no students and no papers, so bundling them into its dashboard would ship an
// exam system's code to a machine that must never run one. The vendor screens (web/vendor.jsx,
// web/billing.jsx) and their eight shared modules are ~1,900 lines; index.jsx alone pulls in
// another ~16,800 lines and fifty files.
//
// index.jsx imports Shell from here, so there is one implementation, not two. What differs by
// role is only how the selected tab is worked out, and that is passed in: the school office
// routes by desk, the vendor routes by path.
import React from 'react';
import { Desk, Link, short } from './ui.jsx';
import { Wordmark } from './identity.jsx';
import {
  Bell,
  Building2,
  ChevronDown,
  KeyRound,
  LayoutDashboard,
  Menu,
  ScrollText,
} from './icons.jsx';

export const labels = { school: 'School office', client: 'Student desk', vendor: 'Vendor registry' };

export const useDesk = () => React.useContext(Desk);

// The four vendor pages, in the order the tabs read.
export function vendorGroups() {
  return [
    [
      'Registry',
      [
        ['/', 'Overview', LayoutDashboard],
        ['/schools', 'School directory', Building2],
        ['/keys', 'Enrollment keys', KeyRound],
      ],
    ],
    ['Operations', [
      ['/updates', 'Server updates', Bell],
      ['/activity', 'Registry activity', ScrollText],
      ['/admins', 'Staff administrators', Building2],
    ]],
  ];
}

// `selected` is the tab to mark; `avatar` renders the signed-in person when a role has one.
export function Shell({ children, groups, account, tenant, selected, avatar: Avatar = null }) {
  const d = useDesk(),
    { s, cfg } = d,
    role = cfg.role,
    gs = groups(role, s),
    all = gs.flatMap(([, items]) => items);
  const navItem = ([to, label, I]) => (
    <Link
      key={to}
      className={'desk-tab ' + (selected === to ? 'selected' : '')}
      to={to}
      title={label}
      aria-label={label}
      aria-current={selected === to ? 'page' : undefined}
    >
      <I size={16} />
      {label}
    </Link>
  );
  function pages() {
    d.open(
      'Workspace pages',
      <div className="page-directory">
        {gs.map(([name, items]) => (
          <section key={name}>
            <h3>{name}</h3>
            {items.map(navItem)}
          </section>
        ))}
      </div>,
    );
  }
  return (
    <div
      className={'app-shell ' + role}
      data-palette={s?.school?.palette}
      data-nav={s?.school?.navigation || 'top'}
    >
      <a className="skip" href="#work">
        Skip to content
      </a>
      <header className="mast">
        <div className="wrap mast-inner">
          <Link to="/" className="brand-home" aria-label="Bravo Central home">
            <Wordmark logo={d.logo} />
          </Link>
          <div className="workspace-id">
            <b>{labels[role]}</b>
            <small>{tenant}</small>
          </div>
          <div className="mast-actions">
            {role !== 'vendor' && !s?.restricted && (
              <Link
                to="/notifications"
                className="bell-link"
                aria-label={
                  'Notifications' + (s?.unreadNotices ? ', ' + s.unreadNotices + ' unread' : '')
                }
              >
                <Bell size={21} aria-hidden="true" />
                {s?.unreadNotices > 0 && (
                  <b aria-hidden="true">{s.unreadNotices > 99 ? '99+' : s.unreadNotices}</b>
                )}
              </Link>
            )}
            {role === 'vendor' || !Avatar ? (
              <>
                <span className="account">
                  <span className="avatar">{short(account)}</span>
                  {account}
                </span>
                {role === 'vendor' && d.signOut && (
                  <button className="btn btn-plain" type="button" onClick={d.signOut}>Sign out</button>
                )}
              </>
            ) : (
              <Link to="/profile" className="account" aria-label={'Profile: ' + account}>
                <Avatar person={s?.me} />
                <span>{account}</span>
              </Link>
            )}
          </div>
        </div>
      </header>
      <nav className="desk-nav" aria-label="Workspace navigation">
        <div className="wrap tab-line">
          <div className="desktop-tabs">{all.map(navItem)}</div>
          <button className="desk-tab mobile-menu" aria-label="Open navigation" onClick={pages}>
            <Menu size={17} />
            {all.find((x) => x[0] === selected)?.[1] || 'Pages'}
            <ChevronDown size={14} />
          </button>
        </div>
      </nav>
      <main id="work" className="work wrap" tabIndex={-1} key={d.routeKey}>
        {children}
      </main>
      <footer className="app-footer wrap">
        <span>Bravo Central · {labels[role]}</span>
      </footer>
    </div>
  );
}

// The vendor surface. The four screens are passed in as a namespace so this module never
// imports them (they import ui.jsx, which imports nothing from here): one direction only.
export function registryBody(registry, page, id) {
  if (!registry) return null;
  if (page === '') return <registry.VendorHome />;
  if (page === 'schools') return id ? <registry.Tenant id={id} /> : <registry.Directory />;
  if (page === 'keys') return <registry.Directory keys />;
  if (page === 'activity') return <registry.RegistryAudit />;
  if (page === 'updates') return <registry.RegistryUpdates />;
  if (page === 'admins') return <registry.StaffAdmins />;
  return null;
}
