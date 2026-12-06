// Run: npm run seed   (wipes and re-creates demo data)
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Service = require('./models/Service');
const ProviderProfile = require('./models/ProviderProfile');
const Booking = require('./models/Booking');
const BookingStatusHistory = require('./models/BookingStatusHistory');
const Payment = require('./models/Payment');
const Notification = require('./models/Notification');
const WalletTransaction = require('./models/WalletTransaction');
const Counter = require('./models/Counter');
const { nextTrackingNo } = require('./services/bookingService');
const { AREAS } = require('./config/constants');

const SERVICES = [
  ['Plumber Visit', 'Plumbing', 'home', 'Leak repair, tap and pipe fitting, drain unblocking.', 1500, 60],
  ['Electrician Visit', 'Electrician', 'home', 'Wiring faults, switches, fans, lights and breakers.', 1500, 60],
  ['AC Service and Cleaning', 'AC Repair', 'home', 'Deep cleaning, gas check and performance tune-up.', 3500, 90],
  ['Full Home Cleaning', 'Home Cleaning', 'home', 'Kitchen, bathrooms, floors and rooms by a trained team.', 6000, 240],
  ['Doctor Home Visit', 'Doctor Visit', 'health', 'A licensed general physician examines you at home.', 2500, 45],
  ['Lab Sample Collection', 'Lab Tests', 'health', 'Phlebotomist collects samples, reports delivered online.', 1200, 30],
  ['Nursing Care (per visit)', 'Nursing Care', 'health', 'Injections, dressing, vitals and post-surgery care.', 2000, 60],
  ['Physiotherapy Session', 'Physiotherapy', 'health', 'One-on-one session with a qualified physiotherapist.', 3000, 60],
];

(async () => {
  await connectDB();
  await Promise.all([User, Service, ProviderProfile, Booking, Payment, Notification, WalletTransaction, Counter].map((m) => m.deleteMany({})));
  // history is protected from deleteMany at schema level, so use the raw collection for a full reset
  await BookingStatusHistory.collection.deleteMany({});

  const services = await Service.insertMany(SERVICES.map(([name, category, type, description, basePrice, durationMins]) => ({ name, category, type, description, basePrice, durationMins })));
  const admin = await User.create({ name: 'Sahulat Admin', email: 'admin@sahulat.pk', phone: '03000000000', password: 'Admin@123', role: 'admin' });
  const customer = await User.create({ name: 'Ayesha Khan', email: 'customer@sahulat.pk', phone: '03111111111', password: 'Customer@123', role: 'customer', walletBalance: 20000 });
  const other = await User.create({ name: 'Bilal Ahmed', email: 'bilal@sahulat.pk', phone: '03222222222', password: 'Customer@123', role: 'customer', walletBalance: 8000 });
  const mk = async (name, email, category, area, exp, bio, status, reason = '') => {
    const u = await User.create({ name, email, phone: '03331234567', password: 'Provider@123', role: 'provider' });
    await ProviderProfile.create({ user: u._id, category, area, experienceYears: exp, bio, status, rejectionReason: reason, reviewedBy: status === 'pending' ? undefined : admin._id, documents: [{ label: 'CNIC', originalName: 'cnic-demo.pdf', url: 'https://example.com/demo-cnic.pdf', mimeType: 'application/pdf' }] });
    return u;
  };
  const plumber = await mk('Imran Plumbing Works', 'provider@sahulat.pk', 'Plumbing', 'Gulshan-e-Iqbal', 8, 'Eight years fixing leaks and fittings across Karachi East.', 'verified');
  const doctor = await mk('Dr. Sana Malik', 'doctor@sahulat.pk', 'Doctor Visit', 'DHA', 11, 'MBBS, general physician with home-visit experience.', 'verified');
  await mk('Rizwan Electric', 'electrician@sahulat.pk', 'Electrician', 'North Nazimabad', 5, 'Domestic wiring and appliance repair.', 'verified');
  await mk('Cool Care AC', 'pending@sahulat.pk', 'AC Repair', 'Clifton', 3, 'AC servicing and gas refill.', 'pending');
  await mk('Fast Clean Co', 'rejected@sahulat.pk', 'Home Cleaning', 'Saddar', 1, 'Cleaning crew.', 'rejected', 'CNIC photo was not readable. Please upload a clearer copy.');

  // Demo bookings across statuses so the admin dashboard has data
  const plan = [
    ['Completed', 0, plumber], ['Completed', 4, doctor], ['In Progress', 0, plumber], ['On the way', 4, doctor],
    ['Accepted', 0, plumber], ['Requested', 1, null], ['Cancelled', 2, null], ['Completed', 0, plumber],
  ];
  const path = ['Requested', 'Accepted', 'On the way', 'In Progress', 'Completed'];
  for (let i = 0; i < plan.length; i++) {
    const [status, si, prov] = plan[i];
    const svc = services[si];
    const when = new Date(Date.now() - (i + 1) * 86400000 * (status === 'Completed' ? 1 : 0) + 86400000);
    const b = await Booking.create({
      trackingNo: await nextTrackingNo(), customer: i % 3 === 2 ? other._id : customer._id, provider: prov ? prov._id : null,
      service: svc._id, serviceName: svc.name, category: svc.category, area: AREAS[i % AREAS.length],
      address: `House ${10 + i}, Street ${i + 3}, ${AREAS[i % AREAS.length]}, Karachi`, scheduledAt: when, price: svc.basePrice, status,
      paymentStatus: status === 'Completed' ? 'Paid' : 'Unpaid',
    });
    const steps = status === 'Cancelled' ? ['Requested', 'Cancelled'] : path.slice(0, path.indexOf(status) + 1);
    for (const s of steps) await BookingStatusHistory.create({ booking: b._id, status: s, changedBy: s === 'Requested' || s === 'Cancelled' ? b.customer : (prov || admin)._id, role: s === 'Requested' || s === 'Cancelled' ? 'customer' : 'provider' });
    if (status === 'Completed') {
      await Payment.create({ booking: b._id, customer: b.customer, provider: b.provider, amount: b.price, idempotencyKey: `seed-key-${i}-${Date.now()}`, receiptNo: `RC-${b.trackingNo}`, status: 'Paid', paidAt: new Date(Date.now() - i * 86400000) });
    }
  }
  console.log('\nSeeded. Demo logins:');
  console.log('  Admin     admin@sahulat.pk       Admin@123');
  console.log('  Customer  customer@sahulat.pk    Customer@123');
  console.log('  Provider  provider@sahulat.pk    Provider@123  (verified plumber)');
  console.log('  Provider  pending@sahulat.pk     Provider@123  (awaiting verification)');
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
