import { useEffect, useState } from 'react';
import { MapPin, Briefcase, Users } from 'lucide-react';
import api, { errMsg } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import { EmptyState, PageHeader, PageLoader, VerifiedBadge } from '../components/ui.jsx';
import { AREAS, CATEGORIES } from '../utils/constants.js';
import { iconFor } from '../utils/categoryIcons.js';

export default function Providers() {
  const toast = useToast();
  const [list, setList] = useState(null);
  const [category, setCategory] = useState('');
  const [area, setArea] = useState('');

  useEffect(() => {
    setList(null);
    api.get('/providers', { params: { category: category || undefined, area: area || undefined } })
      .then((r) => setList(r.data.providers)).catch((e) => { toast.error(errMsg(e)); setList([]); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, area]);

  return (
    <div className="container-page py-8">
      <PageHeader title="Verified providers" subtitle="Everyone listed here has uploaded documents that a Sahulat admin has reviewed." />
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:max-w-xl">
        <select aria-label="Filter by category" value={category} onChange={(e) => setCategory(e.target.value)} className="input"><option value="">All categories</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
        <select aria-label="Filter by area" value={area} onChange={(e) => setArea(e.target.value)} className="input"><option value="">All areas</option>{AREAS.map((a) => <option key={a}>{a}</option>)}</select>
      </div>
      {!list ? <PageLoader /> : list.length === 0 ? (
        <EmptyState icon={Users} title="No providers match" text="Try a different category or area." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((p) => {
            const Icon = iconFor(p.category);
            return (
              <article key={p.id} className="card p-5">
                <div className="flex items-start gap-3">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><Icon className="h-6 w-6" /></span>
                  <div className="min-w-0">
                    <h2 className="truncate text-base font-bold">{p.name}</h2>
                    <p className="text-sm text-ink/60">{p.category}</p>
                  </div>
                </div>
                <div className="mt-3"><VerifiedBadge /></div>
                {p.bio && <p className="mt-3 line-clamp-3 text-sm text-ink/65">{p.bio}</p>}
                <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 border-t border-line pt-3 text-xs text-ink/60">
                  <span className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" />{p.area}</span>
                  <span className="flex items-center gap-1.5"><Briefcase className="h-3.5 w-3.5" />{p.experienceYears} years</span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
