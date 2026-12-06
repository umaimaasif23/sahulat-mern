import { useCallback, useEffect, useState } from 'react';
import { BadgeCheck, ExternalLink, FileText, MapPin, ShieldQuestion, XCircle } from 'lucide-react';
import api, { errMsg } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import { EmptyState, Modal, PageHeader, PageLoader, Spinner, StatusBadge } from '../components/ui.jsx';
import { dateOnly } from '../utils/format.js';

const TABS = [['pending', 'Pending'], ['verified', 'Verified'], ['rejected', 'Rejected'], ['', 'All']];

export default function AdminProviders() {
  const toast = useToast();
  const [tab, setTab] = useState('pending');
  const [list, setList] = useState(null);
  const [busy, setBusy] = useState('');
  const [rejecting, setRejecting] = useState(null);
  const [reason, setReason] = useState('');

  const load = useCallback(async () => {
    try { setList((await api.get('/providers/admin/all', { params: { status: tab || undefined } })).data.profiles); }
    catch (e) { toast.error(errMsg(e)); setList([]); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);
  useEffect(() => { setList(null); load(); }, [load]);

  const openDoc = async (d) => {
    if (d.url) { window.open(d.url, '_blank', 'noopener,noreferrer'); return; }
    const w = window.open('about:blank', '_blank');
    try {
      const res = await api.get(`/providers/documents/${d.filename}`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      if (w) w.location.href = url;
      else { const a = document.createElement('a'); a.href = url; a.download = d.originalName || 'document'; a.click(); }
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (e) { if (w) w.close(); toast.error(errMsg(e)); }
  };

  const verify = async (p) => {
    setBusy(p._id);
    try { await api.patch(`/providers/${p._id}/verify`); toast.success(`${p.user.name} is now verified`); await load(); }
    catch (e) { toast.error(errMsg(e)); } finally { setBusy(''); }
  };
  const reject = async () => {
    if (reason.trim().length < 5) { toast.error('Write a reason of at least 5 characters'); return; }
    setBusy(rejecting._id);
    try { await api.patch(`/providers/${rejecting._id}/reject`, { reason }); toast.success('Application rejected'); setRejecting(null); setReason(''); await load(); }
    catch (e) { toast.error(errMsg(e)); } finally { setBusy(''); }
  };

  return (
    <div className="container-page py-8">
      <PageHeader title="Provider verification" subtitle="Review documents, then verify or reject. Verified providers get a badge and can accept jobs." />
      <div className="mb-5 flex flex-wrap gap-2" role="tablist">
        {TABS.map(([k, l]) => <button key={l} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-full px-4 py-2 text-sm font-semibold transition ${tab === k ? 'bg-brand-600 text-white' : 'bg-white text-ink/70 ring-1 ring-inset ring-line hover:ring-brand-300'}`}>{l}</button>)}
      </div>

      {!list ? <PageLoader /> : list.length === 0 ? <EmptyState icon={ShieldQuestion} title="Nothing in this list" text="New applications will show up here." /> : (
        <div className="grid gap-4 lg:grid-cols-2">
          {list.map((p) => (
            <article key={p._id} className="card p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0"><h2 className="truncate text-base font-bold">{p.user?.name}</h2><p className="truncate text-sm text-ink/60">{p.user?.email} · {p.user?.phone}</p></div>
                <StatusBadge status={p.status} />
              </div>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink/70">
                <span className="font-semibold">{p.category}</span>
                <span className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" />{p.area}</span>
                <span>{p.experienceYears} yrs experience</span>
                <span className="text-ink/50">Applied {dateOnly(p.updatedAt)}</span>
              </div>
              {p.bio && <p className="mt-3 text-sm text-ink/65">{p.bio}</p>}
              {p.status === 'rejected' && p.rejectionReason && <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">Reason: {p.rejectionReason}</p>}

              <div className="mt-4">
                <p className="mb-2 text-xs font-semibold text-ink/55">Documents ({p.documents.length})</p>
                <ul className="space-y-1.5">
                  {p.documents.map((d) => (
                    <li key={d._id} className="flex items-center gap-2 rounded-xl bg-paper px-3 py-2 text-sm">
                      <FileText className="h-4 w-4 shrink-0 text-brand-600" />
                      <span className="min-w-0 flex-1 truncate"><span className="font-semibold">{d.label}</span> <span className="text-ink/45">{d.originalName}</span></span>
                      <button onClick={() => openDoc(d)} className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline">Open<ExternalLink className="h-3 w-3" /></button>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-line pt-4">
                {p.status !== 'rejected' && <button onClick={() => { setRejecting(p); setReason(''); }} className="btn-outline btn-sm !border-red-200 !text-red-700 hover:!bg-red-50"><XCircle className="h-4 w-4" />Reject</button>}
                {p.status !== 'verified' && <button onClick={() => verify(p)} disabled={busy === p._id} className="btn-primary btn-sm">{busy === p._id ? <Spinner className="h-4 w-4 !text-white" /> : <BadgeCheck className="h-4 w-4" />}Verify provider</button>}
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal open={!!rejecting} onClose={() => setRejecting(null)} title={`Reject ${rejecting?.user?.name || ''}?`}>
        <p className="text-sm text-ink/65">The provider will see this reason and can resubmit.</p>
        <label htmlFor="reason" className="label mt-4">Reason</label>
        <textarea id="reason" rows={3} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} className="input" placeholder="For example: CNIC photo is not readable" />
        <div className="mt-5 flex justify-end gap-2">
          <button onClick={() => setRejecting(null)} className="btn-outline">Cancel</button>
          <button onClick={reject} disabled={!!busy} className="btn-danger">{busy && <Spinner className="h-4 w-4 !text-white" />}Reject application</button>
        </div>
      </Modal>
    </div>
  );
}
