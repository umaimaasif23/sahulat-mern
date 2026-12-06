import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, ShieldCheck, Wallet, Radio, Check } from 'lucide-react';
import api from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { iconFor } from '../utils/categoryIcons.js';
import { money } from '../utils/format.js';
import { homeFor } from '../utils/constants.js';
import { Spinner } from '../components/ui.jsx';

const DEMO_STEPS = [
  ['Requested', '10:02', true], ['Accepted', '10:04', true], ['On the way', '10:31', true], ['In Progress', 'Now', false], ['Completed', '', false],
];

function TrackerCard() {
  return (
    <div className="card relative mx-auto w-full max-w-sm p-5 sm:p-6" aria-hidden="true">
      <div className="flex items-start justify-between">
        <div>
          <p className="font-mono text-xs font-semibold text-brand-700">SH-2026-0001</p>
          <p className="mt-0.5 text-lg font-bold">AC Service and Cleaning</p>
          <p className="text-sm text-ink/55">DHA · Today, 11:00</p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700 ring-1 ring-inset ring-brand-200"><Check className="h-3 w-3" />Verified</span>
      </div>
      <ol className="mt-5 space-y-3">
        {DEMO_STEPS.map(([s, t, done]) => (
          <li key={s} className="flex items-center gap-3 text-sm">
            <span className={`flex h-5 w-5 items-center justify-center rounded-full ${done ? 'bg-brand-600 text-white' : s === 'In Progress' ? 'bg-saffron-500 text-ink' : 'bg-line text-transparent'}`}><Check className="h-3 w-3" /></span>
            <span className={done || s === 'In Progress' ? 'font-semibold' : 'text-ink/45'}>{s}</span>
            <span className="ml-auto text-xs text-ink/45">{t}</span>
          </li>
        ))}
      </ol>
      <div className="mt-5 flex items-center justify-between rounded-xl bg-brand-50 px-3.5 py-2.5 text-sm">
        <span className="text-ink/65">Paid from wallet</span><span className="font-bold">Rs. 3,500</span>
      </div>
    </div>
  );
}

export default function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [services, setServices] = useState(null);
  const [tn, setTn] = useState('');

  useEffect(() => {
    api.get('/services').then((r) => setServices(r.data.services)).catch(() => setServices([]));
  }, []);

  const go = (e) => { e.preventDefault(); if (tn.trim()) navigate(`/track/${tn.trim().toUpperCase()}`); };
  const bookLink = (s) => (user?.role === 'customer' ? `/book?service=${s._id}` : user ? homeFor(user.role) : '/login');
  const groups = [['home', 'Home services'], ['health', 'Health services']];

  return (
    <>
      <section className="border-b border-line bg-white">
        <div className="container-page grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-[1.1fr_.9fr] lg:py-20">
          <div>
            <h1 className="text-4xl font-bold leading-[1.08] sm:text-5xl lg:text-6xl">Book a plumber or a doctor, and watch it happen.</h1>
            <p className="mt-5 max-w-xl text-base text-ink/65 sm:text-lg">Sahulat connects Karachi households with verified service providers. Pick a service, pay from your wallet and follow every status change until the job is done.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              {user ? (
                <Link to={user.role === 'customer' ? '/book' : homeFor(user.role)} className="btn-primary px-5 py-3 text-base">{user.role === 'customer' ? 'Book a service' : 'Go to dashboard'}</Link>
              ) : (
                <>
                  <Link to="/register" className="btn-primary px-5 py-3 text-base">Create free account</Link>
                  <Link to="/login" className="btn-outline px-5 py-3 text-base">Log in</Link>
                </>
              )}
            </div>
            <form onSubmit={go} className="mt-8 flex max-w-md items-center gap-2" role="search">
              <label htmlFor="tn" className="sr-only">Tracking number</label>
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" />
                <input id="tn" value={tn} onChange={(e) => setTn(e.target.value)} placeholder="Track with SH-2026-0001" className="input !pl-10 font-mono" />
              </div>
              <button className="btn-outline">Track</button>
            </form>
          </div>
          <TrackerCard />
        </div>
      </section>

      <section className="container-page py-12 sm:py-16" id="services">
        <h2 className="text-2xl font-bold sm:text-3xl">What do you need today?</h2>
        <p className="mt-1 text-sm text-ink/60">Prices are fixed per visit. You pay only when you confirm.</p>
        {services === null && <div className="flex justify-center py-12"><Spinner className="h-7 w-7" /></div>}
        {services && services.length === 0 && <p className="mt-6 text-sm text-ink/60">Services are not available right now. Please try again shortly.</p>}
        {services && groups.map(([type, title]) => {
          const list = services.filter((s) => s.type === type);
          if (!list.length) return null;
          return (
            <div key={type} className="mt-8">
              <h3 className="mb-3 text-lg font-bold">{title}</h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {list.map((s) => {
                  const Icon = iconFor(s.category);
                  return (
                    <Link key={s._id} to={bookLink(s)} className="card group flex flex-col p-5 transition hover:border-brand-300">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700 transition group-hover:bg-brand-600 group-hover:text-white"><Icon className="h-5 w-5" /></span>
                      <h4 className="mt-4 text-base font-bold">{s.name}</h4>
                      <p className="mt-1 flex-1 text-sm text-ink/60">{s.description}</p>
                      <p className="mt-4 text-sm font-bold text-brand-700">{money(s.basePrice)} <span className="font-normal text-ink/45">· {s.durationMins} min</span></p>
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </section>

      <section className="border-t border-line bg-white">
        <div className="container-page grid gap-8 py-12 sm:py-14 md:grid-cols-3">
          {[
            [ShieldCheck, 'Providers are checked', 'Every provider uploads a CNIC and credentials. An admin reviews them before the Verified badge appears.'],
            [Radio, 'Live status', 'Requested, accepted, on the way, in progress, completed. Your screen refreshes on its own and you get a notification at each step.'],
            [Wallet, 'Safe wallet payments', 'Pay from your Sahulat Wallet. Retrying a payment never charges you twice, and a receipt is saved for every booking.'],
          ].map(([Icon, t, d]) => (
            <div key={t} className="flex gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-saffron-100 text-saffron-600"><Icon className="h-5 w-5" /></span>
              <div><h3 className="text-base font-bold">{t}</h3><p className="mt-1 text-sm text-ink/60">{d}</p></div>
            </div>
          ))}
        </div>
      </section>

      {!user && (
        <section className="bg-brand-800">
          <div className="container-page flex flex-col items-start justify-between gap-4 py-10 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-2xl font-bold text-white">Do you offer home or health services?</h2>
              <p className="mt-1 text-sm text-brand-100">Join as a provider, upload your documents and start receiving jobs once you are verified.</p>
            </div>
            <Link to="/register?role=provider" className="btn-accent px-5 py-3">Become a provider</Link>
          </div>
        </section>
      )}
    </>
  );
}
