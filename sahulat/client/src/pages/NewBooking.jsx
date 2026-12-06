import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Check, Clock } from 'lucide-react';
import api, { errMsg } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import { Field, PageHeader, PageLoader, Spinner, VerifiedBadge } from '../components/ui.jsx';
import { AREAS } from '../utils/constants.js';
import { iconFor } from '../utils/categoryIcons.js';
import { money, toLocalInput } from '../utils/format.js';

export default function NewBooking() {
  const navigate = useNavigate();
  const toast = useToast();
  const [params] = useSearchParams();
  const [services, setServices] = useState(null);
  const [providers, setProviders] = useState([]);
  const [serviceId, setServiceId] = useState(params.get('service') || '');
  const [serviceError, setServiceError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ defaultValues: { preferredProvider: '' } });

  useEffect(() => {
    api.get('/services').then((r) => setServices(r.data.services)).catch((e) => { toast.error(errMsg(e)); setServices([]); });
    api.get('/providers').then((r) => setProviders(r.data.providers)).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const service = useMemo(() => services?.find((s) => s._id === serviceId), [services, serviceId]);
  const matching = providers.filter((p) => service && p.category === service.category);
  const minDate = toLocalInput(new Date(Date.now() + 30 * 60000));

  const onSubmit = async (v) => {
    if (!service) { setServiceError('Choose a service first'); return; }
    try {
      const res = await api.post('/bookings', {
        serviceId: service._id, area: v.area, address: v.address, notes: v.notes,
        scheduledAt: new Date(v.scheduledAt).toISOString(), preferredProvider: v.preferredProvider || undefined,
      });
      toast.success(`Booking ${res.data.booking.trackingNo} placed`);
      navigate(`/bookings/${res.data.booking._id}`);
    } catch (e) { toast.error(errMsg(e)); }
  };

  if (!services) return <div className="container-page py-8"><PageLoader /></div>;

  return (
    <div className="container-page py-8">
      <PageHeader title="Book a service" subtitle="Choose a service, tell us where and when. A verified provider will accept your request." />
      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-6 lg:grid-cols-[1fr_20rem]" noValidate>
        <div className="space-y-6">
          <section className="card p-5 sm:p-6">
            <h2 className="text-lg font-bold">1. Service</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Service">
              {services.map((s) => {
                const Icon = iconFor(s.category);
                const on = s._id === serviceId;
                return (
                  <button key={s._id} type="button" role="radio" aria-checked={on} onClick={() => { setServiceId(s._id); setServiceError(''); }}
                    className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${on ? 'border-brand-600 bg-brand-50 ring-2 ring-brand-600/20' : 'border-line hover:border-brand-300'}`}>
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${on ? 'bg-brand-600 text-white' : 'bg-brand-50 text-brand-700'}`}>{on ? <Check className="h-5 w-5" /> : <Icon className="h-5 w-5" />}</span>
                    <span className="min-w-0">
                      <span className="block text-sm font-bold">{s.name}</span>
                      <span className="block text-xs text-ink/55">{money(s.basePrice)} · {s.durationMins} min</span>
                    </span>
                  </button>
                );
              })}
            </div>
            {serviceError && <p className="mt-2 text-xs font-medium text-red-600" role="alert">{serviceError}</p>}
          </section>

          <section className="card space-y-4 p-5 sm:p-6">
            <h2 className="text-lg font-bold">2. Where and when</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Area" htmlFor="area" error={errors.area?.message}>
                <select id="area" className={`input ${errors.area ? 'input-error' : ''}`} defaultValue="" {...register('area', { required: 'Choose your area' })}>
                  <option value="" disabled>Select area</option>
                  {AREAS.map((a) => <option key={a}>{a}</option>)}
                </select>
              </Field>
              <Field label="Date and time" htmlFor="scheduledAt" error={errors.scheduledAt?.message}>
                <input id="scheduledAt" type="datetime-local" min={minDate} className={`input ${errors.scheduledAt ? 'input-error' : ''}`}
                  {...register('scheduledAt', { required: 'Choose a date and time', validate: (v) => new Date(v).getTime() > Date.now() + 5 * 60000 || 'Choose a time in the future' })} />
              </Field>
            </div>
            <Field label="Full address" htmlFor="address" error={errors.address?.message} hint="House number, street and landmark">
              <textarea id="address" rows={2} className={`input ${errors.address ? 'input-error' : ''}`} {...register('address', { required: 'Enter your address', minLength: { value: 8, message: 'Enter a complete address' }, maxLength: { value: 250, message: 'Keep it under 250 characters' } })} />
            </Field>
            <Field label="Notes for the provider (optional)" htmlFor="notes" error={errors.notes?.message}>
              <textarea id="notes" rows={2} className="input" {...register('notes', { maxLength: { value: 500, message: 'Keep it under 500 characters' } })} />
            </Field>
          </section>

          <section className="card p-5 sm:p-6">
            <h2 className="text-lg font-bold">3. Provider</h2>
            {!service ? <p className="mt-2 text-sm text-ink/55">Choose a service to see verified providers.</p> : (
              <div className="mt-3">
                <Field label="Preferred provider (optional)" htmlFor="pref" hint={matching.length ? 'Leave as "Any" and the first verified provider who accepts will take the job.' : 'No verified providers for this service yet. Your request stays open for the first one who joins.'}>
                  <select id="pref" className="input" {...register('preferredProvider')}>
                    <option value="">Any verified provider (fastest)</option>
                    {matching.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.area} · {p.experienceYears} yrs</option>)}
                  </select>
                </Field>
                {matching.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{matching.slice(0, 4).map((p) => <span key={p.id} className="inline-flex items-center gap-2 rounded-full bg-paper px-3 py-1 text-xs font-semibold">{p.name} <VerifiedBadge /></span>)}</div>}
              </div>
            )}
          </section>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="card p-5">
            <h2 className="text-lg font-bold">Summary</h2>
            {service ? (
              <>
                <p className="mt-3 text-sm font-semibold">{service.name}</p>
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-ink/55"><Clock className="h-3.5 w-3.5" />About {service.durationMins} minutes</p>
                <div className="mt-4 flex items-center justify-between border-t border-line pt-4">
                  <span className="text-sm text-ink/65">Total</span><span className="font-display text-2xl font-bold">{money(service.basePrice)}</span>
                </div>
                <p className="mt-2 text-xs text-ink/50">You pay from your wallet after the booking is created.</p>
              </>
            ) : <p className="mt-3 text-sm text-ink/55">No service selected yet.</p>}
            <button className="btn-primary mt-5 w-full py-3" disabled={isSubmitting}>{isSubmitting ? <Spinner className="h-4 w-4 !text-white" /> : 'Place booking'}</button>
          </div>
        </aside>
      </form>
    </div>
  );
}
