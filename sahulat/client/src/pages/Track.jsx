import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Search, MapPin, CalendarClock } from 'lucide-react';
import api, { errMsg } from '../api/client.js';
import Timeline from '../components/Timeline.jsx';
import { LiveDot, PageLoader, StatusBadge } from '../components/ui.jsx';
import usePolling from '../hooks/usePolling.js';
import { dateTime } from '../utils/format.js';

// Public page: limited information only (no address, price or personal details)
export default function Track() {
  const { trackingNo } = useParams();
  const navigate = useNavigate();
  const [input, setInput] = useState(trackingNo || '');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(!!trackingNo);

  useEffect(() => { setInput(trackingNo || ''); setData(null); setError(''); setLoading(!!trackingNo); }, [trackingNo]);

  usePolling(async () => {
    if (!trackingNo) return;
    try {
      const res = await api.get(`/public/track/${encodeURIComponent(trackingNo)}`);
      setData(res.data); setError('');
    } catch (e) { setError(errMsg(e)); setData(null); } finally { setLoading(false); }
  }, 8000, [trackingNo]);

  const submit = (e) => { e.preventDefault(); if (input.trim()) navigate(`/track/${input.trim().toUpperCase()}`); };

  return (
    <div className="container-page max-w-2xl py-10 sm:py-14">
      <h1 className="text-3xl font-bold">Track a booking</h1>
      <p className="mt-1 text-sm text-ink/60">Enter the tracking number from your receipt, for example SH-2026-0001.</p>
      <form onSubmit={submit} className="mt-5 flex gap-2" role="search">
        <label htmlFor="trk" className="sr-only">Tracking number</label>
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" />
          <input id="trk" value={input} onChange={(e) => setInput(e.target.value)} placeholder="SH-2026-0001" className="input !pl-10 font-mono" />
        </div>
        <button className="btn-primary">Track</button>
      </form>

      {loading && <PageLoader />}
      {error && !loading && <div role="alert" className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">{error}</div>}
      {data && (
        <div className="card mt-6 p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-mono text-sm font-semibold text-brand-700">{data.booking.trackingNo}</p>
              <h2 className="mt-0.5 text-xl font-bold">{data.booking.serviceName}</h2>
              <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink/65">
                <span className="flex items-center gap-1.5"><MapPin className="h-4 w-4 text-ink/40" />{data.booking.area}</span>
                <span className="flex items-center gap-1.5"><CalendarClock className="h-4 w-4 text-ink/40" />{dateTime(data.booking.scheduledAt)}</span>
              </div>
            </div>
            <div className="flex flex-col items-end gap-2"><StatusBadge status={data.booking.status} /><LiveDot label="Auto-updating" /></div>
          </div>
          <div className="mt-6 border-t border-line pt-5"><Timeline items={data.history} /></div>
        </div>
      )}
    </div>
  );
}
