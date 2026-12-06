import { Check } from 'lucide-react';
import { dateTime } from '../utils/format.js';

// Vertical status history. `items`: [{ status, at, by?, note? }]
export default function Timeline({ items }) {
  return (
    <ol className="relative">
      {items.map((it, i) => {
        const last = i === items.length - 1;
        const cancelled = it.status === 'Cancelled';
        return (
          <li key={i} className="relative flex gap-3 pb-6 last:pb-0">
            {!last && <span className="absolute left-[11px] top-6 h-[calc(100%-1.5rem)] w-px bg-line" aria-hidden="true" />}
            <span className={`z-10 mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${cancelled ? 'bg-red-100 text-red-700' : last ? 'bg-brand-600 text-white' : 'bg-brand-100 text-brand-700'}`}>
              <Check className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0">
              <p className={`text-sm font-semibold ${last ? 'text-ink' : 'text-ink/80'}`}>{it.status}</p>
              <p className="text-xs text-ink/55">{dateTime(it.at)}{it.by ? ` · ${it.by}` : ''}</p>
              {it.note && <p className="mt-0.5 text-xs text-ink/70">{it.note}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
