import { Link } from 'react-router-dom';
import { CalendarClock, MapPin, ChevronRight } from 'lucide-react';
import { StatusBadge } from './ui.jsx';
import { dateTime, money } from '../utils/format.js';

export default function BookingCard({ booking, showCustomer = false }) {
  return (
    <Link to={`/bookings/${booking._id}`} className="card group block p-4 transition hover:border-brand-300 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-mono text-xs font-semibold text-brand-700">{booking.trackingNo}</p>
          <h3 className="mt-0.5 truncate text-base font-bold">{booking.serviceName}</h3>
        </div>
        <StatusBadge status={booking.status} />
      </div>
      <div className="mt-3 grid gap-1.5 text-sm text-ink/65 sm:grid-cols-2">
        <p className="flex items-center gap-2"><CalendarClock className="h-4 w-4 shrink-0 text-ink/40" />{dateTime(booking.scheduledAt)}</p>
        <p className="flex items-center gap-2"><MapPin className="h-4 w-4 shrink-0 text-ink/40" />{booking.area}</p>
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-sm">
        <span className="font-semibold">{money(booking.price)} <span className="font-normal text-ink/50">· {booking.paymentStatus}</span></span>
        <span className="flex items-center gap-1 text-xs text-ink/50 group-hover:text-brand-700">
          {showCustomer && booking.customer?.name ? booking.customer.name : booking.provider?.name || 'Awaiting provider'}
          <ChevronRight className="h-4 w-4" />
        </span>
      </div>
    </Link>
  );
}
