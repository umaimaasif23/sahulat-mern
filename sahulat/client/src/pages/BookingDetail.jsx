import { useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarClock, CreditCard, MapPin, Phone, Receipt as ReceiptIcon, StickyNote, User } from 'lucide-react';
import api, { errMsg } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import usePolling from '../hooks/usePolling.js';
import Timeline from '../components/Timeline.jsx';
import { LiveDot, Modal, PageLoader, Spinner, StatusBadge, VerifiedBadge } from '../components/ui.jsx';
import { FLOW, NEXT_STEP } from '../utils/constants.js';
import { dateTime, money } from '../utils/format.js';

// Works on plain http too (crypto.randomUUID needs a secure context)
const makeKey = () => (window.crypto?.randomUUID ? window.crypto.randomUUID() : `k-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`);

function Row({ icon: Icon, label, children }) {
  return (
    <div className="flex gap-3">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-ink/40" />
      <div className="min-w-0"><p className="text-xs text-ink/50">{label}</p><div className="text-sm font-medium">{children}</div></div>
    </div>
  );
}

export default function BookingDetail() {
  const { id } = useParams();
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [adminNext, setAdminNext] = useState('');
  const lastStatus = useRef(null);
  const payKey = useRef(null); // reused on retry so a repeated click can never double-charge

  const load = async () => {
    try {
      const res = await api.get(`/bookings/${id}`);
      const s = res.data.booking.status;
      if (lastStatus.current && lastStatus.current !== s && user.role === 'customer') toast.info(`Your booking is now: ${s}`);
      lastStatus.current = s;
      setData(res.data);
      setError('');
    } catch (e) { setError(errMsg(e)); }
  };
  usePolling(load, 5000, [id]);

  const changeStatus = async (status, note = '') => {
    setBusy(true);
    try {
      await api.patch(`/bookings/${id}/status`, { status, note });
      toast.success(`Status changed to ${status}`);
      setCancelOpen(false); setReason(''); setAdminNext('');
      await load();
      if (status === 'Cancelled') refreshUser().catch(() => {});
    } catch (e) { toast.error(errMsg(e)); await load(); } finally { setBusy(false); }
  };

  const pay = async () => {
    setBusy(true);
    if (!payKey.current) payKey.current = makeKey();
    try {
      const res = await api.post('/payments/pay', { bookingId: id }, { headers: { 'Idempotency-Key': payKey.current } });
      toast.success(res.data.replayed ? 'Payment was already completed' : 'Payment successful');
      payKey.current = null;
      await Promise.all([load(), refreshUser()]);
    } catch (e) {
      const code = e.response?.status;
      if (code === 402 || code === 409 || code === 400 || code === 403) payKey.current = null; // definite failure: a new attempt gets a new key
      toast.error(errMsg(e));
    } finally { setBusy(false); }
  };

  if (error && !data) {
    return (
      <div className="container-page max-w-xl py-16 text-center">
        <p className="text-lg font-bold">Cannot open this booking</p>
        <p className="mt-1 text-sm text-ink/60">{error}</p>
        <button onClick={() => navigate(-1)} className="btn-outline mt-5"><ArrowLeft className="h-4 w-4" />Go back</button>
      </div>
    );
  }
  if (!data) return <div className="container-page py-8"><PageLoader /></div>;

  const { booking: b, history, payment, providerVerified } = data;
  const isCustomer = user.role === 'customer';
  const isProvider = user.role === 'provider';
  const isAdmin = user.role === 'admin';
  const open = !['Completed', 'Cancelled'].includes(b.status);
  const next = NEXT_STEP[b.status];
  const canPay = isCustomer && b.paymentStatus === 'Unpaid' && b.status !== 'Cancelled';
  const customerCanCancel = isCustomer && ['Requested', 'Accepted'].includes(b.status);
  const providerCanCancel = isProvider && b.provider && ['Accepted', 'On the way'].includes(b.status);
  const unassignedForProvider = isProvider && !b.provider;
  const back = isAdmin ? '/admin/bookings' : isProvider ? '/provider' : '/dashboard';

  return (
    <div className="container-page py-8">
      <Link to={back} className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-ink/60 hover:text-brand-700"><ArrowLeft className="h-4 w-4" />Back</Link>

      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-sm font-semibold text-brand-700">{b.trackingNo}</p>
          <h1 className="text-2xl font-bold sm:text-3xl">{b.serviceName}</h1>
        </div>
        <div className="flex flex-col items-end gap-2">
          <StatusBadge status={b.status} className="!px-3.5 !py-1.5 !text-sm" />
          {open && <LiveDot label="Auto-updating" />}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <section className="card p-5 sm:p-6">
            <h2 className="mb-4 text-lg font-bold">Booking details</h2>
            <div className="grid gap-5 sm:grid-cols-2">
              <Row icon={CalendarClock} label="Scheduled for">{dateTime(b.scheduledAt)}</Row>
              <Row icon={MapPin} label="Address">{b.address}<span className="block text-xs font-normal text-ink/55">{b.area}</span></Row>
              {b.notes && <Row icon={StickyNote} label="Notes">{b.notes}</Row>}
              {!isCustomer && b.customer && (
                <Row icon={User} label="Customer">{b.customer.name}{b.customer.phone && <span className="mt-0.5 flex items-center gap-1 text-xs font-normal text-ink/60"><Phone className="h-3 w-3" />{b.customer.phone}</span>}</Row>
              )}
              <Row icon={User} label="Provider">
                {b.provider ? (
                  <span className="flex flex-wrap items-center gap-2">{b.provider.name}{providerVerified && <VerifiedBadge />}</span>
                ) : <span className="text-ink/55">Waiting for a verified provider to accept</span>}
                {b.provider?.phone && !isProvider && <span className="mt-0.5 flex items-center gap-1 text-xs font-normal text-ink/60"><Phone className="h-3 w-3" />{b.provider.phone}</span>}
              </Row>
            </div>
          </section>

          <section className="card p-5 sm:p-6">
            <h2 className="mb-1 text-lg font-bold">Status history</h2>
            <p className="mb-5 text-xs text-ink/50">This log is permanent. Entries cannot be edited or deleted.</p>
            <Timeline items={history.map((h) => ({ status: h.status, at: h.createdAt, by: `${h.changedBy?.name || 'System'} (${h.role})`, note: h.note && h.note !== 'Booking created' ? h.note : '' }))} />
          </section>
        </div>

        <aside className="space-y-6">
          <section className="card p-5">
            <h2 className="text-lg font-bold">Payment</h2>
            <div className="mt-3 flex items-end justify-between">
              <span className="font-display text-3xl font-bold">{money(b.price)}</span>
              <StatusBadge status={b.paymentStatus} />
            </div>
            {canPay && (
              <>
                <button onClick={pay} disabled={busy} className="btn-primary mt-4 w-full py-3">{busy ? <Spinner className="h-4 w-4 !text-white" /> : <CreditCard className="h-4 w-4" />}Pay {money(b.price)} from wallet</button>
                <p className="mt-2 text-center text-xs text-ink/50">Wallet balance: {money(user.walletBalance)}. Retrying never charges twice.</p>
              </>
            )}
            {payment && payment.status !== 'Pending' && (
              <Link to={`/receipt/${b._id}`} className="btn-outline mt-4 w-full"><ReceiptIcon className="h-4 w-4" />View receipt</Link>
            )}
            {isProvider && b.paymentStatus === 'Unpaid' && <p className="mt-3 text-xs text-ink/55">The customer has not paid yet.</p>}
          </section>

          {(unassignedForProvider || (isProvider && next && b.provider) || customerCanCancel || providerCanCancel || (isAdmin && FLOW[b.status].length > 0)) && (
            <section className="card p-5">
              <h2 className="text-lg font-bold">Actions</h2>
              <div className="mt-3 space-y-2.5">
                {unassignedForProvider && <button onClick={() => changeStatus('Accepted')} disabled={busy} className="btn-primary w-full py-3">{busy && <Spinner className="h-4 w-4 !text-white" />}Accept job</button>}
                {isProvider && b.provider && next && b.status !== 'Requested' && <button onClick={() => changeStatus(next.to)} disabled={busy} className="btn-primary w-full py-3">{busy && <Spinner className="h-4 w-4 !text-white" />}{next.label}</button>}
                {(customerCanCancel || providerCanCancel) && <button onClick={() => setCancelOpen(true)} disabled={busy} className="btn-outline w-full !border-red-200 !text-red-700 hover:!bg-red-50">Cancel booking</button>}
                {isAdmin && FLOW[b.status].length > 0 && (
                  <div className="space-y-2">
                    <label htmlFor="adm" className="label">Admin override</label>
                    <select id="adm" value={adminNext} onChange={(e) => setAdminNext(e.target.value)} className="input">
                      <option value="">Move to status...</option>
                      {FLOW[b.status].map((s) => <option key={s}>{s}</option>)}
                    </select>
                    <button onClick={() => changeStatus(adminNext, 'Changed by admin')} disabled={!adminNext || busy} className="btn-primary w-full">Apply status</button>
                  </div>
                )}
              </div>
              {customerCanCancel && b.paymentStatus === 'Paid' && <p className="mt-3 text-xs text-ink/55">Cancelling refunds the amount to your wallet.</p>}
            </section>
          )}
        </aside>
      </div>

      <Modal open={cancelOpen} onClose={() => setCancelOpen(false)} title="Cancel this booking?">
        <p className="text-sm text-ink/65">{b.trackingNo} will be marked as cancelled. This cannot be undone.</p>
        <label htmlFor="why" className="label mt-4">Reason (optional)</label>
        <textarea id="why" rows={3} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} className="input" />
        <div className="mt-5 flex justify-end gap-2">
          <button onClick={() => setCancelOpen(false)} className="btn-outline">Keep booking</button>
          <button onClick={() => changeStatus('Cancelled', reason)} disabled={busy} className="btn-danger">{busy && <Spinner className="h-4 w-4 !text-white" />}Cancel booking</button>
        </div>
      </Modal>
    </div>
  );
}
