import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, BellRing, CheckCheck, CreditCard, RefreshCw, ShieldCheck } from 'lucide-react';
import api from '../api/client.js';
import usePolling from '../hooks/usePolling.js';
import { EmptyState, LiveDot, PageHeader, PageLoader } from '../components/ui.jsx';
import { timeAgo } from '../utils/format.js';

const ICON = { new_job: BellRing, status: RefreshCw, payment: CreditCard, provider: ShieldCheck };

export default function Notifications() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);

  usePolling(async () => { setData((await api.get('/notifications', { params: { limit: 100 } })).data); }, 8000);

  const open = async (n) => {
    if (!n.isRead) {
      await api.patch(`/notifications/${n._id}/read`).catch(() => {});
      setData((d) => ({ unread: Math.max(0, d.unread - 1), notifications: d.notifications.map((x) => (x._id === n._id ? { ...x, isRead: true } : x)) }));
    }
    if (n.booking) navigate(`/bookings/${n.booking}`);
  };
  const markAll = async () => {
    await api.patch('/notifications/read-all');
    setData((d) => ({ unread: 0, notifications: d.notifications.map((x) => ({ ...x, isRead: true })) }));
  };

  if (!data) return <div className="container-page py-8"><PageLoader /></div>;

  return (
    <div className="container-page max-w-3xl py-8">
      <PageHeader title="Notifications" subtitle={data.unread ? `${data.unread} unread` : 'You are all caught up'}
        action={<div className="flex items-center gap-3"><LiveDot />{data.unread > 0 && <button onClick={markAll} className="btn-outline btn-sm"><CheckCheck className="h-4 w-4" />Mark all as read</button>}</div>} />
      {data.notifications.length === 0 ? (
        <EmptyState icon={Bell} title="Nothing here yet" text="Booking updates, new jobs and payment alerts will show up here." />
      ) : (
        <ul className="card divide-y divide-line overflow-hidden">
          {data.notifications.map((n) => {
            const Icon = ICON[n.type] || Bell;
            return (
              <li key={n._id}>
                <button onClick={() => open(n)} className={`flex w-full items-start gap-3 px-4 py-4 text-left transition hover:bg-brand-50 sm:px-5 ${n.isRead ? '' : 'bg-brand-50/60'}`}>
                  <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${n.isRead ? 'bg-slate-100 text-slate-500' : 'bg-brand-600 text-white'}`}><Icon className="h-4 w-4" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold">{n.title}</span>
                    <span className="block text-sm text-ink/65">{n.message}</span>
                    <span className="mt-1 block text-xs text-ink/45">{timeAgo(n.createdAt)}</span>
                  </span>
                  {!n.isRead && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-brand-600" aria-label="Unread" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
