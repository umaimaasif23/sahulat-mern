import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { ArrowLeft, CheckCircle2, Printer } from 'lucide-react';
import api, { errMsg } from '../api/client.js';
import { PageLoader } from '../components/ui.jsx';
import { Logo } from '../components/Navbar.jsx';
import { dateTime, money } from '../utils/format.js';

export default function Receipt() {
  const { bookingId } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get(`/payments/receipt/${bookingId}`).then((r) => setData(r.data)).catch((e) => setError(errMsg(e)));
  }, [bookingId]);

  if (error) return (
    <div className="container-page max-w-xl py-16 text-center">
      <p className="text-lg font-bold">Receipt not available</p><p className="mt-1 text-sm text-ink/60">{error}</p>
      <Link to={`/bookings/${bookingId}`} className="btn-outline mt-5"><ArrowLeft className="h-4 w-4" />Back to booking</Link>
    </div>
  );
  if (!data) return <div className="container-page py-8"><PageLoader /></div>;

  const { payment: p, booking: b } = data;
  const trackUrl = `${window.location.origin}/track/${b.trackingNo}`;
  const rows = [
    ['Service', b.serviceName], ['Category', b.category], ['Area', b.area], ['Scheduled', dateTime(b.scheduledAt)],
    ['Customer', b.customer?.name], ['Provider', b.provider?.name || 'Not assigned'], ['Payment method', 'Sahulat Wallet (simulated)'],
  ];

  return (
    <div className="container-page max-w-2xl py-8">
      <div className="mb-4 flex items-center justify-between print:hidden">
        <Link to={`/bookings/${bookingId}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink/60 hover:text-brand-700"><ArrowLeft className="h-4 w-4" />Back to booking</Link>
        <button onClick={() => window.print()} className="btn-outline btn-sm"><Printer className="h-4 w-4" />Print</button>
      </div>

      <article className="card overflow-hidden print:border-0 print:shadow-none">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-dashed border-line bg-brand-50 px-6 py-5">
          <Logo />
          <div className="text-right"><p className="text-xs text-ink/55">Receipt</p><p className="font-mono text-sm font-bold">{p.receiptNo}</p></div>
        </header>
        <div className="p-6">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-9 w-9 text-brand-600" />
            <div>
              <p className="text-sm text-ink/60">{p.status === 'Refunded' ? 'Refunded to wallet' : 'Payment received'}</p>
              <p className="font-display text-3xl font-bold">{money(p.amount)}</p>
            </div>
          </div>
          <dl className="mt-6 divide-y divide-line text-sm">
            <div className="flex justify-between gap-4 py-2.5"><dt className="text-ink/55">Tracking number</dt><dd className="font-mono font-bold">{b.trackingNo}</dd></div>
            {rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-2.5"><dt className="text-ink/55">{k}</dt><dd className="text-right font-medium">{v}</dd></div>)}
            <div className="flex justify-between gap-4 py-2.5"><dt className="text-ink/55">Paid on</dt><dd className="font-medium">{dateTime(p.paidAt || p.createdAt)}</dd></div>
          </dl>
          <div className="mt-6 flex items-center gap-4 rounded-2xl bg-paper p-4">
            <QRCodeSVG value={trackUrl} size={96} level="M" aria-label={`QR code for ${b.trackingNo}`} />
            <p className="text-sm text-ink/65">Scan to open the public tracking page. It shows the live status only, never your address or phone number.</p>
          </div>
        </div>
      </article>
    </div>
  );
}
