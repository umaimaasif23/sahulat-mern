import logo from '../assets/logo.jpeg';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Bell, LogOut, Menu, Wallet, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import usePolling from '../hooks/usePolling.js';
import api from '../api/client.js';
import { homeFor } from '../utils/constants.js';
import { money, timeAgo } from '../utils/format.js';

export function Logo() {
  return (
    <span className="flex items-center">
      <img
        src={logo}
        alt="Sahulat"
        className="h-10 w-auto object-contain"
      />
    </span>
  );
}
const LINKS = {
  customer: [['/dashboard', 'My bookings'], ['/book', 'Book a service'], ['/providers', 'Providers'], ['/wallet', 'Wallet']],
  provider: [['/provider', 'Job board'], ['/provider/apply', 'My profile']],
  admin: [['/admin', 'Overview'], ['/admin/bookings', 'Bookings'], ['/admin/providers', 'Providers'], ['/admin/users', 'Users']],
};

function Bell_({ user }) {
  const toast = useToast();
  const navigate = useNavigate();
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const prev = useRef(null);
  const box = useRef(null);

  const loadList = useCallback(async () => {
    const { data } = await api.get('/notifications', { params: { limit: 6 } });
    setItems(data.notifications);
    setUnread(data.unread);
    return data;
  }, []);

  // Live updates: check the unread counter every few seconds, toast when it grows
  usePolling(async () => {
    const { data } = await api.get('/notifications/unread-count');
    if (prev.current !== null && data.unread > prev.current) {
      const latest = await loadList();
      const n = latest.notifications[0];
      if (n) toast.info(`${n.title}: ${n.message}`);
    }
    prev.current = data.unread;
    setUnread(data.unread);
  }, 6000, [user._id]);

  useEffect(() => {
    if (!open) return undefined;
    loadList().catch(() => {});
    const onDown = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open, loadList]);

  const markAll = async () => { await api.patch('/notifications/read-all'); prev.current = 0; setUnread(0); setItems((l) => l.map((n) => ({ ...n, isRead: true }))); };
  const openItem = async (n) => {
    setOpen(false);
    if (!n.isRead) { await api.patch(`/notifications/${n._id}/read`).catch(() => {}); setUnread((c) => Math.max(0, c - 1)); prev.current = Math.max(0, (prev.current || 1) - 1); }
    if (n.booking) navigate(`/bookings/${n.booking}`);
  };

  return (
    <div className="relative" ref={box}>
      <button onClick={() => setOpen((o) => !o)} className="btn-ghost relative !p-2" aria-label={`Notifications, ${unread} unread`} aria-expanded={open}>
        <Bell className="h-5 w-5" />
        {unread > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-saffron-500 px-1 text-[11px] font-bold text-ink">{unread > 99 ? '99+' : unread}</span>}
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-line bg-white shadow-card">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="text-sm font-bold">Notifications</p>
            {unread > 0 && <button onClick={markAll} className="text-xs font-semibold text-brand-700 hover:underline">Mark all as read</button>}
          </div>
          <ul className="max-h-80 divide-y divide-line overflow-y-auto">
            {items.length === 0 && <li className="px-4 py-8 text-center text-sm text-ink/55">You are all caught up.</li>}
            {items.map((n) => (
              <li key={n._id}>
                <button onClick={() => openItem(n)} className={`flex w-full gap-3 px-4 py-3 text-left hover:bg-brand-50 ${n.isRead ? '' : 'bg-brand-50/60'}`}>
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.isRead ? 'bg-transparent' : 'bg-brand-600'}`} />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold">{n.title}</span>
                    <span className="line-clamp-2 block text-xs text-ink/65">{n.message}</span>
                    <span className="mt-0.5 block text-[11px] text-ink/45">{timeAgo(n.createdAt)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <Link to="/notifications" onClick={() => setOpen(false)} className="block border-t border-line px-4 py-2.5 text-center text-sm font-semibold text-brand-700 hover:bg-brand-50">View all</Link>
        </div>
      )}
    </div>
  );
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menu, setMenu] = useState(false);
  const links = user ? LINKS[user.role] : [];
  const cls = ({ isActive }) => `rounded-lg px-3 py-2 text-sm font-semibold transition ${isActive ? 'bg-brand-50 text-brand-700' : 'text-ink/70 hover:bg-brand-50 hover:text-brand-700'}`;
  const doLogout = () => { logout(); setMenu(false); navigate('/'); };

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/90 backdrop-blur print:hidden">
      <div className="container-page flex h-16 items-center justify-between gap-3">
        <Link to={user ? homeFor(user.role) : '/'} aria-label="Sahulat home"><Logo /></Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {!user && <><NavLink to="/" end className={cls}>Services</NavLink><NavLink to="/track" className={cls}>Track booking</NavLink></>}
          {links.map(([to, label]) => <NavLink key={to} to={to} end={to === '/admin' || to === '/provider'} className={cls}>{label}</NavLink>)}
        </nav>

        <div className="flex items-center gap-1.5">
          {user ? (
            <>
              {user.role === 'customer' && (
                <Link to="/wallet" className="hidden items-center gap-1.5 rounded-xl bg-saffron-100 px-3 py-2 text-sm font-semibold sm:flex" aria-label="Wallet balance">
                  <Wallet className="h-4 w-4 text-saffron-600" />{money(user.walletBalance)}
                </Link>
              )}
              <Bell_ user={user} />
              <div className="ml-1 hidden items-center gap-2 lg:flex">
                <div className="text-right leading-tight">
                  <p className="max-w-[9rem] truncate text-sm font-semibold">{user.name}</p>
                  <p className="text-xs capitalize text-ink/50">{user.role}</p>
                </div>
              </div>
              <button onClick={doLogout} className="btn-ghost hidden !p-2 md:inline-flex" aria-label="Log out"><LogOut className="h-5 w-5" /></button>
            </>
          ) : (
            <div className="hidden items-center gap-2 md:flex">
              <Link to="/login" className="btn-ghost">Log in</Link>
              <Link to="/register" className="btn-primary">Create account</Link>
            </div>
          )}
          <button className="btn-ghost !p-2 md:hidden" onClick={() => setMenu((m) => !m)} aria-label="Menu" aria-expanded={menu}>
            {menu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {menu && (
        <div className="border-t border-line bg-white px-4 pb-4 pt-2 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile">
            {!user && <><NavLink to="/" end className={cls} onClick={() => setMenu(false)}>Services</NavLink><NavLink to="/track" className={cls} onClick={() => setMenu(false)}>Track booking</NavLink></>}
            {links.map(([to, label]) => <NavLink key={to} to={to} end={to === '/admin' || to === '/provider'} className={cls} onClick={() => setMenu(false)}>{label}</NavLink>)}
          </nav>
          <div className="mt-3 border-t border-line pt-3">
            {user ? (
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold">{user.name}</p>
                  <p className="text-xs capitalize text-ink/50">{user.role}{user.role === 'customer' ? ` · ${money(user.walletBalance)}` : ''}</p>
                </div>
                <button onClick={doLogout} className="btn-outline btn-sm"><LogOut className="h-4 w-4" />Log out</button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link to="/login" onClick={() => setMenu(false)} className="btn-outline">Log in</Link>
                <Link to="/register" onClick={() => setMenu(false)} className="btn-primary">Sign up</Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
