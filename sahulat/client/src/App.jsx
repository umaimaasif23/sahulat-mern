import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Track from './pages/Track.jsx';
import NotFound from './pages/NotFound.jsx';
import CustomerDashboard from './pages/CustomerDashboard.jsx';
import NewBooking from './pages/NewBooking.jsx';
import Providers from './pages/Providers.jsx';
import Wallet from './pages/Wallet.jsx';
import BookingDetail from './pages/BookingDetail.jsx';
import Receipt from './pages/Receipt.jsx';
import Notifications from './pages/Notifications.jsx';
import ProviderDashboard from './pages/ProviderDashboard.jsx';
import ProviderApply from './pages/ProviderApply.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import AdminProviders from './pages/AdminProviders.jsx';
import AdminBookings from './pages/AdminBookings.jsx';
import AdminUsers from './pages/AdminUsers.jsx';

const guard = (roles, el) => <ProtectedRoute roles={roles}>{el}</ProtectedRoute>;

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/track" element={<Track />} />
        <Route path="/track/:trackingNo" element={<Track />} />

        <Route path="/dashboard" element={guard(['customer'], <CustomerDashboard />)} />
        <Route path="/book" element={guard(['customer'], <NewBooking />)} />
        <Route path="/providers" element={guard(['customer', 'admin'], <Providers />)} />
        <Route path="/wallet" element={guard(['customer'], <Wallet />)} />

        <Route path="/bookings/:id" element={guard(['customer', 'provider', 'admin'], <BookingDetail />)} />
        <Route path="/receipt/:bookingId" element={guard(['customer', 'provider', 'admin'], <Receipt />)} />
        <Route path="/notifications" element={guard(['customer', 'provider', 'admin'], <Notifications />)} />

        <Route path="/provider" element={guard(['provider'], <ProviderDashboard />)} />
        <Route path="/provider/apply" element={guard(['provider'], <ProviderApply />)} />

        <Route path="/admin" element={guard(['admin'], <AdminDashboard />)} />
        <Route path="/admin/providers" element={guard(['admin'], <AdminProviders />)} />
        <Route path="/admin/bookings" element={guard(['admin'], <AdminBookings />)} />
        <Route path="/admin/users" element={guard(['admin'], <AdminUsers />)} />

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
