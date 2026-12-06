import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { User, Wrench, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { errMsg } from '../api/client.js';
import { Field, Spinner } from '../components/ui.jsx';
import { homeFor } from '../utils/constants.js';

const ROLES = [
  ['customer', 'Customer', 'Book services', User],
  ['provider', 'Provider', 'Offer services', Wrench],
  ['admin', 'Admin', 'Invite code needed', ShieldCheck],
];

export default function Register() {
  const { user, register: signUp } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const initial = ['customer', 'provider', 'admin'].includes(params.get('role')) ? params.get('role') : 'customer';
  const [role, setRole] = useState(initial);
  const [error, setError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm();

  if (user) return <Navigate to={homeFor(user.role)} replace />;

  const onSubmit = async (v) => {
    setError('');
    try {
      const payload = { name: v.name.trim(), email: v.email.trim(), phone: v.phone?.trim() || '', password: v.password, role };
      if (role === 'admin') payload.inviteCode = v.inviteCode;
      const u = await signUp(payload);
      navigate(u.role === 'provider' ? '/provider/apply' : homeFor(u.role), { replace: true });
    } catch (e) { setError(errMsg(e)); }
  };

  return (
    <div className="container-page flex justify-center py-10 sm:py-14">
      <div className="w-full max-w-lg">
        <h1 className="text-3xl font-bold">Create your account</h1>
        <p className="mt-1 text-sm text-ink/60">New customers get Rs. 5,000 of simulated wallet credit to try the platform.</p>

        <div className="mt-6 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Account type">
          {ROLES.map(([key, label, hint, Icon]) => (
            <button key={key} type="button" role="radio" aria-checked={role === key} onClick={() => setRole(key)}
              className={`rounded-2xl border p-3 text-left transition sm:p-4 ${role === key ? 'border-brand-600 bg-brand-50 ring-2 ring-brand-600/20' : 'border-line bg-white hover:border-brand-300'}`}>
              <Icon className={`h-5 w-5 ${role === key ? 'text-brand-700' : 'text-ink/50'}`} />
              <p className="mt-2 text-sm font-bold">{label}</p>
              <p className="text-xs text-ink/55">{hint}</p>
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="card mt-4 space-y-4 p-6" noValidate>
          {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700">{error}</div>}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" htmlFor="name" error={errors.name?.message}>
              <input id="name" autoComplete="name" className={`input ${errors.name ? 'input-error' : ''}`} {...register('name', { required: 'Enter your name', minLength: { value: 2, message: 'At least 2 characters' } })} />
            </Field>
            <Field label="Phone (optional)" htmlFor="phone" error={errors.phone?.message}>
              <input id="phone" type="tel" autoComplete="tel" placeholder="03XX XXXXXXX" className={`input ${errors.phone ? 'input-error' : ''}`} {...register('phone', { pattern: { value: /^[0-9+\-\s]{10,15}$/, message: 'Enter a valid phone number' } })} />
            </Field>
          </div>
          <Field label="Email" htmlFor="email" error={errors.email?.message}>
            <input id="email" type="email" autoComplete="email" className={`input ${errors.email ? 'input-error' : ''}`} {...register('email', { required: 'Enter your email', pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email address' } })} />
          </Field>
          <Field label="Password" htmlFor="password" hint="At least 8 characters with a letter and a number" error={errors.password?.message}>
            <input id="password" type="password" autoComplete="new-password" className={`input ${errors.password ? 'input-error' : ''}`}
              {...register('password', { required: 'Create a password', minLength: { value: 8, message: 'At least 8 characters' }, validate: (v) => (/[A-Za-z]/.test(v) && /\d/.test(v)) || 'Use at least one letter and one number' })} />
          </Field>
          {role === 'admin' && (
            <Field label="Admin invite code" htmlFor="inviteCode" hint="Ask the platform owner for the secret code" error={errors.inviteCode?.message}>
              <input id="inviteCode" autoComplete="off" className={`input font-mono ${errors.inviteCode ? 'input-error' : ''}`} {...register('inviteCode', { required: 'The invite code is required for admin accounts' })} />
            </Field>
          )}
          <button className="btn-primary w-full py-3" disabled={isSubmitting}>{isSubmitting ? <Spinner className="h-4 w-4 !text-white" /> : 'Create account'}</button>
        </form>
        <p className="mt-6 text-center text-sm text-ink/60">Already have an account? <Link to="/login" className="font-semibold text-brand-700 hover:underline">Log in</Link></p>
      </div>
    </div>
  );
}
