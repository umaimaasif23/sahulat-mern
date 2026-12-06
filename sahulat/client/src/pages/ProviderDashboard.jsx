import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, BellRing, CalendarCheck, Clock, FileCheck2, MapPin, ShieldAlert, Wrench } from 'lucide-react';
import api, { errMsg } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import usePolling from '../hooks/usePolling.js';
import BookingCard from '../components/BookingCard.jsx';
import { EmptyState, LiveDot, PageHeader, PageLoader, Spinner, StatCard, StatusBadge } from '../components/ui.jsx';
import { dateTime, money } from '../utils/format.js';

function StatusPanel({ profile }) {
  if (!profile) {
    return <EmptyState icon={FileCheck2} title="Complete your provider profile" text="Choose your service, upload your CNIC and credentials, and an admin will verify you. You can accept jobs once verified."
      action={<Link to="/provider/apply" className="btn-primary">Start application</Link>} />;
  }
  if (profile.status === 'pending') {
    return <EmptyState icon={Clock} title="Your application is under review" text="An admin is checking your documents. You will get a notification as soon as a decision is made."
      action={<Link to="/provider/apply" className="btn-outline">View application</Link>} />;
  }
  return (
    <div className="card border-red-200 p-6">
      <div className="flex items-start gap-3">
        <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-red-600" />
        <div>
          <h2 className="text-lg font-bold">Your application was rejected</h2>
          <p className="mt-1 text-sm text-ink/70">{profile.rejectionReason || 'No reason was given.'}</p>
          <Link to="/provider/apply" className="btn-primary mt-4">Fix and resubmit</Link>
        </div>
      </div>
    </div>
  );
}

export default function ProviderDashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const [ready, setReady] = useState(false);
  const [profile, setProfile] = useState(null);
  const [available, setAvailable] = useState([]);
  const [mine, setMine] = useState([]);
  const [tab, setTab] = useState('new');
  const [busyId, setBusyId] = useState('');
  const seen = useRef(null);

  const load = async () => {
    const p = (await api.get('/providers/me')).data.profile;
    setProfile(p);
    if (p?.status === 'verified') {
      const [a, m] = await Promise.all([api.get('/bookings/available'), api.get('/bookings')]);
      const ids = new Set(a.data.bookings.map((b) => b._id));
      if (seen.current) {
        const fresh = a.data.bookings.filter((b) => !seen.current.has(b._id));
        if (fresh.length) toast.info(`New job alert: ${fresh[0].serviceName} in ${fresh[0].area}`);
      }
      seen.current = ids;
      setAvailable(a.data.bookings);
      setMine(m.data.bookings);
    }
    setReady(true);
  };
  usePolling(load, 6000);

  const accept = async (b) => {
    setBusyId(b._id);
    try {
      await api.patch(`/bookings/${b._id}/status`, { status: 'Accepted' });
      toast.success(`You accepted ${b.trackingNo}`);
      setTab('mine');
      await load();
    } catch (e) { toast.error(errMsg(e)); await load().catch(() => {}); } finally { setBusyId(''); }
  };

  if (!ready) return <div className="container-page py-8"><PageLoader /></div>;
  const verified = profile?.status === 'verified';
  const activeJobs = mine.filter((b) => !['Completed', 'Cancelled'].includes(b.status));
  const done = mine.filter((b) => b.status === 'Completed');
  const earned = done.filter((b) => b.paymentStatus === 'Paid').reduce((s, b) => s + b.price, 0);

  return (
    <div className="container-page py-8">
      <PageHeader title={`Welcome, ${user.name.split(' ')[0]}`}
        subtitle={verified ? `Verified ${profile.category} provider in ${profile.area}. New jobs for your category appear below automatically.` : 'Get verified to start receiving jobs.'}
        action={verified && <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 text-sm font-semibold text-brand-700 ring-1 ring-inset ring-brand-200"><BadgeCheck className="h-4 w-4" />Verified provider</span>} />

      {!verified ? <StatusPanel profile={profile} /> : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard icon={BellRing} label="Open jobs for you" value={available.length} tone="saffron" />
            <StatCard icon={Wrench} label="Active jobs" value={activeJobs.length} />
            <StatCard icon={CalendarCheck} label="Completed · earned" value={`${done.length} · ${money(earned)}`} tone="slate" />
          </div>

          <div className="mb-4 mt-8 flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2" role="tablist">
              {[['new', `New jobs (${available.length})`], ['mine', `My jobs (${mine.length})`]].map(([k, l]) => (
                <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
                  className={`rounded-full px-4 py-2 text-sm font-semibold transition ${tab === k ? 'bg-brand-600 text-white' : 'bg-white text-ink/70 ring-1 ring-inset ring-line hover:ring-brand-300'}`}>{l}</button>
              ))}
            </div>
            <LiveDot label="Live job alerts" />
          </div>

          {tab === 'new' ? (
            available.length === 0 ? <EmptyState icon={BellRing} title="No open jobs right now" text="Stay on this page. A new job appears here and you get an alert the moment a customer books." /> : (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {available.map((b) => (
                  <article key={b._id} className="card p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div><p className="font-mono text-xs font-semibold text-brand-700">{b.trackingNo}</p><h3 className="text-base font-bold">{b.serviceName}</h3></div>
                      <StatusBadge status={b.status} />
                    </div>
                    <div className="mt-3 space-y-1.5 text-sm text-ink/65">
                      <p className="flex items-center gap-2"><Clock className="h-4 w-4 text-ink/40" />{dateTime(b.scheduledAt)}</p>
                      <p className="flex items-center gap-2"><MapPin className="h-4 w-4 text-ink/40" />{b.area}</p>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
                      <span className="font-bold">{money(b.price)}</span>
                      <div className="flex gap-2">
                        <Link to={`/bookings/${b._id}`} className="btn-outline btn-sm">Details</Link>
                        <button onClick={() => accept(b)} disabled={busyId === b._id} className="btn-primary btn-sm">{busyId === b._id && <Spinner className="h-3.5 w-3.5 !text-white" />}Accept</button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )
          ) : mine.length === 0 ? <EmptyState icon={Wrench} title="You have no jobs yet" text="Accept a job from the New jobs tab to see it here." /> : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{mine.map((b) => <BookingCard key={b._id} booking={b} showCustomer />)}</div>
          )}
        </>
      )}
    </div>
  );
}
