import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { FileText, Plus, Trash2, Upload } from 'lucide-react';
import api, { errMsg } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import { Field, PageHeader, PageLoader, Spinner, StatusBadge } from '../components/ui.jsx';
import { AREAS, CATEGORIES } from '../utils/constants.js';

const LABELS = ['CNIC (front and back)', 'Professional certificate', 'Licence or registration', 'Experience letter', 'Other'];
const OK_TYPES = ['image/jpeg', 'image/png', 'application/pdf'];
const MAX = 5 * 1024 * 1024;

export default function ProviderApply() {
  const navigate = useNavigate();
  const toast = useToast();
  const [profile, setProfile] = useState(undefined);
  const [rows, setRows] = useState([{ label: LABELS[0], file: null }]);
  const [fileError, setFileError] = useState('');
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({ defaultValues: { category: '', area: '', experienceYears: 0, bio: '' } });

  useEffect(() => {
    api.get('/providers/me').then((r) => {
      setProfile(r.data.profile);
      if (r.data.profile) reset({ category: r.data.profile.category, area: r.data.profile.area, experienceYears: r.data.profile.experienceYears, bio: r.data.profile.bio });
    }).catch((e) => { toast.error(errMsg(e)); setProfile(null); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setRow = (i, patch) => setRows((r) => r.map((x, idx) => (idx === i ? { ...x, ...patch } : x)));
  const pick = (i, file) => {
    if (!file) return setRow(i, { file: null });
    if (!OK_TYPES.includes(file.type)) { toast.error('Only JPG, PNG or PDF files are allowed'); return undefined; }
    if (file.size > MAX) { toast.error('Each file must be 5 MB or smaller'); return undefined; }
    setFileError('');
    return setRow(i, { file });
  };

  const onSubmit = async (v) => {
    const files = rows.filter((r) => r.file);
    if (!profile && files.length === 0) { setFileError('Upload at least one document (your CNIC is required)'); return; }
    const fd = new FormData();
    fd.append('category', v.category); fd.append('area', v.area);
    fd.append('experienceYears', v.experienceYears || 0); fd.append('bio', v.bio || '');
    files.forEach((r) => { fd.append('labels', r.label); fd.append('documents', r.file); });
    try {
      await api.post('/providers/apply', fd);
      toast.success('Application submitted. An admin will review it soon.');
      navigate('/provider');
    } catch (e) { toast.error(errMsg(e)); }
  };

  if (profile === undefined) return <div className="container-page py-8"><PageLoader /></div>;
  const locked = profile?.status === 'verified';

  return (
    <div className="container-page max-w-3xl py-8">
      <PageHeader title="Provider profile" subtitle="Tell customers what you do and upload documents so we can verify you."
        action={profile && <StatusBadge status={profile.status} />} />

      {profile?.status === 'rejected' && <div role="alert" className="mb-5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm"><p className="font-bold text-red-800">Rejected: please fix and resubmit</p><p className="mt-1 text-red-700">{profile.rejectionReason}</p></div>}
      {locked && <div className="mb-5 rounded-2xl border border-brand-200 bg-brand-50 p-4 text-sm font-medium text-brand-800">You are verified. Your profile is locked. Contact an admin to change your details.</div>}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
        <section className="card space-y-4 p-5 sm:p-6">
          <h2 className="text-lg font-bold">Your service</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Service category" htmlFor="category" error={errors.category?.message}>
              <select id="category" disabled={locked} className={`input ${errors.category ? 'input-error' : ''}`} {...register('category', { required: 'Choose a category' })}>
                <option value="" disabled>Select category</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Main area" htmlFor="area" error={errors.area?.message}>
              <select id="area" disabled={locked} className={`input ${errors.area ? 'input-error' : ''}`} {...register('area', { required: 'Choose an area' })}>
                <option value="" disabled>Select area</option>{AREAS.map((a) => <option key={a}>{a}</option>)}
              </select>
            </Field>
            <Field label="Years of experience" htmlFor="exp" error={errors.experienceYears?.message}>
              <input id="exp" type="number" min={0} max={60} disabled={locked} className={`input ${errors.experienceYears ? 'input-error' : ''}`}
                {...register('experienceYears', { valueAsNumber: true, min: { value: 0, message: 'Cannot be negative' }, max: { value: 60, message: 'Maximum 60 years' } })} />
            </Field>
          </div>
          <Field label="About you (optional)" htmlFor="bio" error={errors.bio?.message}>
            <textarea id="bio" rows={3} disabled={locked} className="input" {...register('bio', { maxLength: { value: 500, message: 'Keep it under 500 characters' } })} />
          </Field>
        </section>

        <section className="card p-5 sm:p-6">
          <h2 className="text-lg font-bold">Documents</h2>
          <p className="mt-1 text-sm text-ink/60">JPG, PNG or PDF, up to 5 MB each. Only you and Sahulat admins can open them.</p>

          {profile?.documents?.length > 0 && (
            <ul className="mt-4 space-y-2">
              {profile.documents.map((d) => <li key={d._id} className="flex items-center gap-2 rounded-xl bg-paper px-3 py-2 text-sm"><FileText className="h-4 w-4 text-brand-600" /><span className="font-semibold">{d.label}</span><span className="truncate text-ink/50">{d.originalName}</span></li>)}
              {!locked && <li className="text-xs text-ink/50">Uploading new files below replaces the files above.</li>}
            </ul>
          )}

          {!locked && (
            <div className="mt-4 space-y-3">
              {rows.map((r, i) => (
                <div key={i} className="flex flex-col gap-2 rounded-xl border border-line p-3 sm:flex-row sm:items-center">
                  <select aria-label="Document type" value={r.label} onChange={(e) => setRow(i, { label: e.target.value })} className="input sm:w-56">{LABELS.map((l) => <option key={l}>{l}</option>)}</select>
                  <label className="btn-outline flex-1 cursor-pointer justify-start overflow-hidden">
                    <Upload className="h-4 w-4 shrink-0" /><span className="truncate">{r.file ? r.file.name : 'Choose file'}</span>
                    <input type="file" accept=".jpg,.jpeg,.png,.pdf" className="sr-only" onChange={(e) => { pick(i, e.target.files[0]); e.target.value = ''; }} />
                  </label>
                  {rows.length > 1 && <button type="button" onClick={() => setRows((x) => x.filter((_, idx) => idx !== i))} className="btn-ghost !p-2.5 text-red-600" aria-label="Remove document"><Trash2 className="h-4 w-4" /></button>}
                </div>
              ))}
              {rows.length < 5 && <button type="button" onClick={() => setRows((x) => [...x, { label: LABELS[1], file: null }])} className="btn-ghost btn-sm"><Plus className="h-4 w-4" />Add another document</button>}
              {fileError && <p className="text-xs font-medium text-red-600" role="alert">{fileError}</p>}
            </div>
          )}
        </section>

        {!locked && <button className="btn-primary w-full py-3 sm:w-auto sm:px-8" disabled={isSubmitting}>{isSubmitting ? <Spinner className="h-4 w-4 !text-white" /> : profile ? 'Resubmit for review' : 'Submit application'}</button>}
      </form>
    </div>
  );
}
