import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CircleDollarSign, ClipboardList, ShieldQuestion, Users } from 'lucide-react';
import api from '../api/client.js';
import usePolling from '../hooks/usePolling.js';
import { LiveDot, PageHeader, PageLoader, StatCard, StatusBadge } from '../components/ui.jsx';
import { money, dateTime } from '../utils/format.js';

function Bars({ title, rows, labelFor }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <section className="card p-5">
      <h2 className="text-base font-bold">{title}</h2>
      {rows.length === 0 ? <p className="mt-4 text-sm text-ink/50">No data yet.</p> : (
        <ul className="mt-4 space-y-3">
          {rows.map((r) => (
            <li key={r._id}>
              <div className="mb-1 flex items-center justify-between text-sm"><span className="truncate font-medium">{labelFor ? labelFor(r._id) : r._id}</span><span className="font-bold">{r.count}</span></div>
              <div className="h-2 overflow-hidden rounded-full bg-brand-50"><div className="h-full rounded-full bg-brand-600" style={{ width: `${(r.count / max) * 100}%` }} /></div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function RevenueChart({ rows }) {
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - (13 - i));
    const key = d.toISOString().slice(0, 10);
    return { key, label: d.toLocaleDateString('en-PK', { day: 'numeric', month: 'short' }), total: rows.find((r) => r._id === key)?.total || 0 };
  });
  const max = Math.max(1, ...days.map((d) => d.total));
  return (
    <section className="card p-5">
      <h2 className="text-base font-bold">Revenue, last 14 days</h2>
      <div className="mt-4 flex h-44 items-end gap-1.5 sm:gap-2" role="img" aria-label="Daily revenue bar chart">
        {days.map((d) => (
          <div key={d.key} className="group flex h-full flex-1 flex-col justify-end" title={`${d.label}: ${money(d.total)}`}>
            <div className="w-full rounded-t-md bg-saffron-400 transition group-hover:bg-saffron-500" style={{ height: `${Math.max((d.total / max) * 100, d.total ? 4 : 1)}%` }} />
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[11px] text-ink/50"><span>{days[0].label}</span><span>{days[13].label}</span></div>
    </section>
  );
}

export default function AdminDashboard() {
  const [s, setS] = useState(null);
  usePolling(async () => { setS((await api.get('/admin/stats')).data); }, 10000);
  if (!s) return <div className="container-page py-8"><PageLoader /></div>;
  const totalUsers = Object.values(s.users).reduce((a, b) => a + b, 0);

  return (
    <div className="container-page py-8">
      <PageHeader title="Marketplace overview" subtitle="Bookings, revenue and provider verification at a glance." action={<LiveDot label="Refreshes every 10 s" />} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={ClipboardList} label="Total bookings" value={s.totalBookings} />
        <StatCard icon={CircleDollarSign} label="Revenue (simulated)" value={money(s.revenue)} hint={`${s.paidCount} paid bookings`} tone="saffron" />
        <StatCard icon={Users} label="Users" value={totalUsers} hint={`${s.users.customer || 0} customers · ${s.users.provider || 0} providers`} tone="slate" />
        <Link to="/admin/providers" className="block rounded-2xl"><StatCard icon={ShieldQuestion} label="Providers awaiting review" value={s.pendingProviders} hint="Open the verification queue" /></Link>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Bars title="Bookings by status" rows={s.byStatus} />
        <Bars title="Bookings by category" rows={s.byCategory} />
        <Bars title="Bookings by area" rows={s.byArea} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <RevenueChart rows={s.revenueByDay} />
        <section className="card p-5">
          <div className="flex items-center justify-between"><h2 className="text-base font-bold">Latest bookings</h2><Link to="/admin/bookings" className="text-sm font-semibold text-brand-700 hover:underline">See all</Link></div>
          <ul className="mt-3 divide-y divide-line">
            {s.recent.length === 0 && <li className="py-6 text-center text-sm text-ink/50">No bookings yet.</li>}
            {s.recent.map((b) => (
              <li key={b._id}>
                <Link to={`/bookings/${b._id}`} className="flex items-center justify-between gap-3 py-2.5 hover:bg-brand-50/50">
                  <div className="min-w-0"><p className="truncate text-sm font-semibold">{b.serviceName}</p><p className="truncate text-xs text-ink/50">{b.trackingNo} · {b.customer?.name} · {dateTime(b.createdAt)}</p></div>
                  <StatusBadge status={b.status} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
