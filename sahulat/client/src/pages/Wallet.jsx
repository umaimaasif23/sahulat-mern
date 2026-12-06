import { useCallback, useEffect, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Plus, RotateCcw, Wallet as WalletIcon } from 'lucide-react';
import api, { errMsg } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { EmptyState, PageHeader, PageLoader, Spinner } from '../components/ui.jsx';
import { dateTime, money } from '../utils/format.js';

const QUICK = [500, 1000, 2500, 5000];
const ICON = { topup: ArrowDownLeft, payment: ArrowUpRight, refund: RotateCcw };

export default function Wallet() {
  const { refreshUser } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try { setData((await api.get('/wallet')).data); } catch (e) { toast.error(errMsg(e)); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { load(); }, [load]);

  const topup = async (value) => {
    const n = Number(value);
    if (!Number.isInteger(n) || n < 100 || n > 50000) { toast.error('Enter a whole amount between Rs. 100 and Rs. 50,000'); return; }
    setBusy(true);
    try {
      await api.post('/wallet/topup', { amount: n });
      toast.success(`${money(n)} added to your wallet`);
      setAmount('');
      await Promise.all([load(), refreshUser()]);
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  if (!data) return <div className="container-page py-8"><PageLoader /></div>;

  return (
    <div className="container-page max-w-4xl py-8">
      <PageHeader title="Sahulat Wallet" subtitle="This is a simulated wallet for the demo. No real money moves." />
      <div className="grid gap-5 md:grid-cols-[1fr_1.1fr]">
        <div className="card overflow-hidden">
          <div className="bg-brand-700 p-6 text-white">
            <p className="flex items-center gap-2 text-sm text-brand-100"><WalletIcon className="h-4 w-4" />Available balance</p>
            <p className="mt-2 font-display text-4xl font-bold">{money(data.balance)}</p>
          </div>
          <div className="space-y-3 p-5">
            <p className="text-sm font-semibold">Add money</p>
            <div className="flex flex-wrap gap-2">{QUICK.map((q) => <button key={q} disabled={busy} onClick={() => topup(q)} className="btn-outline btn-sm">+ {money(q)}</button>)}</div>
            <form onSubmit={(e) => { e.preventDefault(); topup(amount); }} className="flex gap-2">
              <label htmlFor="amt" className="sr-only">Custom amount</label>
              <input id="amt" type="number" inputMode="numeric" min={100} max={50000} step={1} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Custom amount" className="input" />
              <button className="btn-primary" disabled={busy}>{busy ? <Spinner className="h-4 w-4 !text-white" /> : <Plus className="h-4 w-4" />}Add</button>
            </form>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="text-lg font-bold">Transactions</h2>
          {data.transactions.length === 0 ? <div className="mt-4"><EmptyState title="No transactions yet" text="Top-ups, payments and refunds will appear here." /></div> : (
            <ul className="mt-3 divide-y divide-line">
              {data.transactions.map((t) => {
                const Icon = ICON[t.type] || ArrowUpRight;
                const plus = t.amount > 0;
                return (
                  <li key={t._id} className="flex items-center gap-3 py-3">
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${plus ? 'bg-brand-50 text-brand-700' : 'bg-saffron-100 text-saffron-600'}`}><Icon className="h-4 w-4" /></span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold capitalize">{t.type}{t.reference ? ` · ${t.reference}` : ''}</p>
                      <p className="text-xs text-ink/50">{dateTime(t.createdAt)}</p>
                    </div>
                    <div className="text-right">
                      <p className={`text-sm font-bold ${plus ? 'text-brand-700' : 'text-ink'}`}>{plus ? '+' : '-'}{money(Math.abs(t.amount))}</p>
                      <p className="text-xs text-ink/45">Bal. {money(t.balanceAfter)}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
