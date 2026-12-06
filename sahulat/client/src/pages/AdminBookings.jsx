import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Download, Search, SearchX } from 'lucide-react';
import api, { errMsg } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import { EmptyState, PageHeader, PageLoader, Spinner, StatusBadge } from '../components/ui.jsx';
import { AREAS, CATEGORIES, STATUSES } from '../utils/constants.js';
import { dateTime, downloadCsv, money } from '../utils/format.js';

const EMPTY = { q: '', status: '', category: '', area: '', from: '', to: '' };

export default function AdminBookings() {
  const toast = useToast();
  const [f, setF] = useState(EMPTY);
  const [applied, setApplied] = useState(EMPTY);
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [exporting, setExporting] = useState(false);

  const set = (k) => (e) => { setF((x) => ({ ...x, [k]: e.target.value })); if (k !== 'q') { setApplied((x) => ({ ...x, [k]: e.target.value })); setPage(1); } };

  // Search box is debounced; the dropdowns apply instantly
  useEffect(() => {
    const t = setTimeout(() => { setApplied((x) => (x.q === f.q ? x : { ...x, q: f.q })); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [f.q]);

  useEffect(() => {
    let live = true;
    api.get('/admin/bookings', { params: { ...applied, page, limit: 10 } })
      .then((r) => live && setData(r.data)).catch((e) => { toast.error(errMsg(e)); if (live) setData({ bookings: [], total: 0, page: 1, pages: 1 }); });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applied, page]);

  const exportCsv = async () => {
    setExporting(true);
    try {
      const { data: d } = await api.get('/admin/bookings', { params: { ...applied, page: 1, limit: 1000 } });
      downloadCsv(`sahulat-bookings-${new Date().toISOString().slice(0, 10)}.csv`, [
        ['Tracking no', 'Service', 'Category', 'Area', 'Customer', 'Provider', 'Status', 'Payment', 'Price', 'Scheduled', 'Created'],
        ...d.bookings.map((b) => [b.trackingNo, b.serviceName, b.category, b.area, b.customer?.name, b.provider?.name || '', b.status, b.paymentStatus, b.price, dateTime(b.scheduledAt), dateTime(b.createdAt)]),
      ]);
    } catch (e) { toast.error(errMsg(e)); } finally { setExporting(false); }
  };
  const clear = () => { setF(EMPTY); setApplied(EMPTY); setPage(1); };
  const dirty = Object.values(applied).some(Boolean) || f.q;

  return (
    <div className="container-page py-8">
      <PageHeader title="All bookings" subtitle="Search by tracking number, service, customer or provider, then filter."
        action={<button onClick={exportCsv} disabled={exporting} className="btn-outline">{exporting ? <Spinner className="h-4 w-4" /> : <Download className="h-4 w-4" />}Export CSV</button>} />

      <div className="card mb-5 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" />
          <input aria-label="Search bookings" value={f.q} onChange={set('q')} placeholder="Search..." className="input !pl-10" />
        </div>
        <select aria-label="Status" value={f.status} onChange={set('status')} className="input"><option value="">All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
        <select aria-label="Category" value={f.category} onChange={set('category')} className="input"><option value="">All categories</option>{CATEGORIES.map((s) => <option key={s}>{s}</option>)}</select>
        <select aria-label="Area" value={f.area} onChange={set('area')} className="input"><option value="">All areas</option>{AREAS.map((s) => <option key={s}>{s}</option>)}</select>
        <div className="flex gap-2">
          <input aria-label="From date" type="date" value={f.from} onChange={set('from')} className="input" />
          <input aria-label="To date" type="date" value={f.to} onChange={set('to')} className="input" />
        </div>
        {dirty && <button onClick={clear} className="btn-ghost btn-sm justify-self-start sm:col-span-2 lg:col-span-6">Clear filters</button>}
      </div>

      {!data ? <PageLoader /> : data.bookings.length === 0 ? (
        <EmptyState icon={SearchX} title="No bookings found" text="Change or clear the filters to see more results." />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px]">
              <thead className="border-b border-line bg-paper"><tr>{['Tracking no', 'Service', 'Customer', 'Provider', 'Area', 'Scheduled', 'Status', 'Amount'].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-line">
                {data.bookings.map((b) => (
                  <tr key={b._id} className="hover:bg-brand-50/40">
                    <td className="td"><Link to={`/bookings/${b._id}`} className="font-mono text-xs font-bold text-brand-700 hover:underline">{b.trackingNo}</Link></td>
                    <td className="td font-medium">{b.serviceName}</td>
                    <td className="td">{b.customer?.name}</td>
                    <td className="td text-ink/70">{b.provider?.name || '—'}</td>
                    <td className="td text-ink/70">{b.area}</td>
                    <td className="td whitespace-nowrap text-ink/70">{dateTime(b.scheduledAt)}</td>
                    <td className="td"><StatusBadge status={b.status} /></td>
                    <td className="td whitespace-nowrap font-semibold">{money(b.price)}<span className="ml-1 text-xs font-normal text-ink/45">{b.paymentStatus}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between border-t border-line px-4 py-3 text-sm">
            <span className="text-ink/60">{data.total} booking{data.total === 1 ? '' : 's'}</span>
            <div className="flex items-center gap-2">
              <button className="btn-outline btn-sm" disabled={data.page <= 1} onClick={() => setPage((p) => p - 1)} aria-label="Previous page"><ChevronLeft className="h-4 w-4" /></button>
              <span className="font-medium">Page {data.page} of {data.pages}</span>
              <button className="btn-outline btn-sm" disabled={data.page >= data.pages} onClick={() => setPage((p) => p + 1)} aria-label="Next page"><ChevronRight className="h-4 w-4" /></button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
