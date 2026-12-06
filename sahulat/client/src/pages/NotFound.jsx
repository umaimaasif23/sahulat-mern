import { Link } from 'react-router-dom';
export default function NotFound() {
  return (
    <div className="container-page flex min-h-[55vh] flex-col items-center justify-center text-center">
      <p className="font-display text-6xl font-bold text-brand-600">404</p>
      <h1 className="mt-2 text-2xl font-bold">This page does not exist</h1>
      <p className="mt-1 text-sm text-ink/60">The link may be broken or the page may have moved.</p>
      <Link to="/" className="btn-primary mt-5">Back to home</Link>
    </div>
  );
}
