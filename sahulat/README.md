# Sahulat: services platform (MERN)

FemHack 2026 task MWAD-F. Customers book home and health services, providers manage jobs, admins run the marketplace.
Every sensitive action is checked on the backend by **role and ownership**.

> **AI tools declared:** this project was generated with Claude (Anthropic). I reviewed the code and can explain it.
> **Real-time:** Socket.IO was intentionally left out. Live updates use short polling (5 to 8 s) plus notifications stored in MongoDB.

## Stack
React + Vite, Tailwind CSS, React Router, Context API, Axios, React Hook Form, Node.js + Express, JWT, bcrypt (bcryptjs), Multer (+ optional Cloudinary), MongoDB + Mongoose.

## Run it
Requirements: Node 18+, MongoDB running locally (or an Atlas URI).

```bash
# 1. API
cd server
npm install
cp .env.example .env        # edit MONGO_URI / JWT_SECRET if needed
npm run seed                # demo users, services, sample bookings
npm run dev                 # http://localhost:5000

# 2. Web app (new terminal)
cd client
npm install
npm run dev                 # http://localhost:5173  (proxies /api to :5000)
```

## Seeded logins
| Role | Email | Password |
|---|---|---|
| Admin | admin@sahulat.pk | Admin@123 |
| Customer | customer@sahulat.pk | Customer@123 |
| Provider (verified plumber) | provider@sahulat.pk | Provider@123 |
| Provider (pending review) | pending@sahulat.pk | Provider@123 |

Admin sign-up on the register page needs the invite code from `server/.env` (`ADMIN_INVITE_CODE`, default `SAHULAT-ADMIN-2026`).

## Task requirements and where they live
| # | Requirement | Implementation |
|---|---|---|
| 1 | JWT login, bcrypt, 3 roles, admin invite code, role + ownership middleware | `middleware/auth.js` (protect, authorize), `middleware/bookingAccess.js` (ownership), `controllers/authController.js` |
| 2 | Provider applies with Multer documents, admin verifies/rejects, Verified badge | `controllers/providerController.js`, `middleware/upload.js`, `AdminProviders.jsx`, `VerifiedBadge` |
| 3 | Booking with `SH-2026-0001`, 6 statuses, permanent history | `services/bookingService.js` (atomic counter), `models/BookingStatusHistory.js` (update/delete blocked), `controllers/bookingController.js` |
| 4 | Live status + new-job alerts + stored notifications, unread count, mark as read | `models/Notification.js`, `controllers/notificationController.js`, `hooks/usePolling.js`, bell in `Navbar.jsx` |
| 5 | Wallet payment with idempotency, receipt per booking | `controllers/paymentController.js` (Idempotency-Key header + unique indexes), `Receipt.jsx` |
| 6 | Admin dashboard: status, category, area, revenue, search + filters | `controllers/adminController.js`, `AdminDashboard.jsx`, `AdminBookings.jsx` |

Stretch goals included: QR code on the receipt that opens the public tracking page (`/track/:trackingNo`, limited info only), CSV export of bookings.

## Security notes
- Passwords hashed with bcrypt; JWT in `Authorization: Bearer`; login/register are rate limited; helmet + CORS allow-list.
- Role checked by `authorize(...)`; booking ownership checked by `bookingAccess` (customer = owner, provider = assigned or matching open job, admin = all).
- Providers only see an open job's area, price and time. The address and phone are revealed after they accept.
- Status transitions are validated by a state machine and applied with an atomic `findOneAndUpdate`, so two providers cannot claim the same job.
- Uploaded documents are served only through an authenticated route (admin or the owner). File names are random.
- Wallet: atomic balance update (`$gte` guard), unique `(customer, idempotencyKey)` and unique payment per booking. Cancelling a paid booking refunds the wallet.

## Architecture
```mermaid
flowchart LR
  subgraph Browser
    UI[React + Vite + Tailwind]
    CTX[Auth and Toast context]
    POLL[usePolling every 5-8 s]
  end
  subgraph Server[Express API]
    MW[Middleware: protect, authorize, bookingAccess, multer]
    CTRL[Controllers]
    SVC[Services: tracking no, wallet, notify]
  end
  DB[(MongoDB)]
  FS[(uploads or Cloudinary)]
  UI --> CTX --> POLL
  POLL -- REST + JWT --> MW --> CTRL --> SVC --> DB
  CTRL -- documents --> FS
```

## Known limitations (honest report)
- Real-time uses polling instead of sockets, so updates can take up to a few seconds.
- Wallet money and revenue are simulated.
- Documents on local disk are not backed up. Set the Cloudinary variables for hosted storage.
- Stretch goals not built: reviews and provider availability calendar.
