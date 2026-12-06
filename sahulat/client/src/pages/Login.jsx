import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { errMsg } from '../api/client.js';
import { Field, Spinner } from '../components/ui.jsx';
import { homeFor } from '../utils/constants.js';

const DEMO = [
  ['Customer', 'customer@sahulat.pk', 'Customer@123'],
  ['Provider', 'provider@sahulat.pk', 'Provider@123'],
  ['Admin', 'admin@sahulat.pk', 'Admin@123'],
];

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm();

  if (user) return <Navigate to={homeFor(user.role)} replace />;

  const onSubmit = async ({ email, password }) => {
    setError('');
    try {
      const u = await login(email, password);
      navigate(location.state?.from || homeFor(u.role), { replace: true });
    } catch (e) { setError(errMsg(e)); }
  };

  return (
    <div className="container-page flex justify-center py-10 sm:py-16">
      <div className="w-full max-w-md">
        <h1 className="text-3xl font-bold">Welcome back</h1>
        <p className="mt-1 text-sm text-ink/60">Log in to book services, manage jobs or run the marketplace.</p>
        <form onSubmit={handleSubmit(onSubmit)} className="card mt-6 space-y-4 p-6" noValidate>
          {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700">{error}</div>}
          <Field label="Email" htmlFor="email" error={errors.email?.message}>
            <input id="email" type="email" autoComplete="email" className={`input ${errors.email ? 'input-error' : ''}`} {...register('email', { required: 'Enter your email', pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email address' } })} />
          </Field>
          <Field label="Password" htmlFor="password" error={errors.password?.message}>
            <div className="relative">
              <input id="password" type={show ? 'text' : 'password'} autoComplete="current-password" className={`input !pr-11 ${errors.password ? 'input-error' : ''}`} {...register('password', { required: 'Enter your password' })} />
              <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-ink/50 hover:text-ink" aria-label={show ? 'Hide password' : 'Show password'}>
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </Field>
          <button className="btn-primary w-full py-3" disabled={isSubmitting}>{isSubmitting ? <Spinner className="h-4 w-4 !text-white" /> : 'Log in'}</button>
        </form>

        <div className="mt-5 rounded-2xl border border-dashed border-line bg-white p-4">
          <p className="text-sm font-semibold">Demo accounts (after running the seed)</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {DEMO.map(([r, e, p]) => (
              <button key={r} type="button" className="btn-outline btn-sm" onClick={() => { setValue('email', e); setValue('password', p); }}>{r}</button>
            ))}
          </div>
        </div>
        <p className="mt-6 text-center text-sm text-ink/60">New to Sahulat? <Link to="/register" className="font-semibold text-brand-700 hover:underline">Create an account</Link></p>
      </div>
    </div>
  );
}
