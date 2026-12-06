import { Outlet, Link } from 'react-router-dom';
import Navbar from './Navbar.jsx';

export default function Layout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-line bg-white print:hidden">
        <div className="container-page flex flex-col items-center justify-between gap-2 py-6 text-sm text-ink/55 sm:flex-row">
          <p>Sahulat · one app for everyday services</p>
          <p>Have a tracking number? <Link to="/track" className="font-semibold text-brand-700 hover:underline">Track a booking</Link></p>
        </div>
      </footer>
    </div>
  );
}
