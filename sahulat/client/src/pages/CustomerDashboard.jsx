import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, CircleDollarSign, ClipboardList, Plus } from 'lucide-react';
import api from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import usePolling from '../hooks/usePolling.js';
import BookingCard from '../components/BookingCard.jsx';
import { EmptyState, LiveDot, PageHeader, PageLoader, StatCard } from '../components/ui.jsx';
import { STATUSES } from '../utils/constants.js';
import { money } from '../utils/format.js';

export default function CustomerDashboard() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState(null);
  const [filter, setFilter] = useState('all');

  usePolling(async () => {
    const res = await api.get('/bookings');
    setBookings(res.data.bookings);
  }, 6000);

  if (!bookings) return <div className="container-page py-8"><PageLoader /></div>;
  const active = bookings.filter((b) => !['Completed', 'Cancelled'].includes(b.status)).length;
  const spent = bookings.filter((b) => b.paymentStatus === 'Paid').reduce((s, b) => s + b.price, 0);
  const shown = filter === 'all' ? bookings : bookings.filter((b) => b.status === filter);

  return (
    <div className="container-page py-8">
      <PageHeader
        title={`Hello, ${user.name.split(' ')[0]}`}
        subtitle="Your bookings update here automatically as providers make progress."
        action={<Link to="/book" className="btn-primary"><Plus className="h-4 w-4" />New booking</Link>}
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={ClipboardList} label="Active bookings" value={active} />
        <StatCard icon={CalendarCheck} label="Completed" value={bookings.filter((b) => b.status === 'Completed').length} tone="slate" />
        <StatCard icon={CircleDollarSign} label="Paid so far" value={money(spent)} tone="saffron" />
      </div>

      <div className="mb-4 mt-8 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
          {['all', ...STATUSES].map((s) => (
            <button key={s} onClick={() => setFilter(s)} aria-pressed={filter === s}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${filter === s ? 'bg-brand-600 text-white' : 'bg-white text-ink/70 ring-1 ring-inset ring-line hover:ring-brand-300'}`}>
              {s === 'all' ? 'All' : s}
            </button>
          ))}
        </div>
        <LiveDot label="Live updates" />
      </div>

      {shown.length === 0 ? (
        <EmptyState icon={ClipboardList} title={bookings.length ? 'No bookings with this status' : 'No bookings yet'}
          text={bookings.length ? 'Try another filter.' : 'Book your first home or health service in under a minute.'}
          action={!bookings.length && <Link to="/book" className="btn-primary">Book a service</Link>} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{shown.map((b) => <BookingCard key={b._id} booking={b} />)}</div>
      )}
    </div>
  );
}
