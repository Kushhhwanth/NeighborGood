# NeighborGood

NeighborGood is a full-stack donation platform that connects donors, receivers, organisations, and admins.

## What The App Supports

- Food and item donations with geo-location
- Receiver booking and collection flow
- Organisation application and admin verification
- Donation payments via Stripe
- In-app notifications
- Role-based dashboards (donor, receiver, admin)

## Latest Behavior (Important)

- Atomic booking protection:
  - Two receivers cannot book the same donation at the same time.
  - Booking uses an atomic backend reservation, so only one request can move a donation from `available` to `booked`.
- Contact visibility:
  - Receiver `My Bookings` cards show donor name and phone.
  - Donor cards/detail show receiver name and phone for `booked` and `collected` donations.
- Legacy data handling:
  - Older booking/donation records are auto-resolved and backfilled with donor/receiver snapshots where possible.

## Tech Stack

Frontend:
- React 19
- Vite
- Tailwind CSS
- React Router
- React Hook Form
- Axios
- Leaflet

Backend:
- Node.js + Express
- MongoDB + Mongoose
- JWT auth
- Cloudinary uploads
- Nodemailer email workflows
- Stripe payments
- node-cron (donation expiry job)
- Helmet + rate limiting

## Monorepo Structure

```text
neighborgood/
  backend/
    config/
    controllers/
    middleware/
    models/
    routes/
    services/
    scripts/
    server.js
  frontend/
    public/
    src/
      components/
      context/
      hooks/
      pages/
      services/
      utils/
    vite.config.js
```

## Core User Flows

Donor:
- Register/login
- Post donation with images and pickup coordinates
- View and manage own donations
- See receiver contact on booked/collected donations
- Donate money to organisations

Receiver:
- Register/login (requires admin approval)
- Browse nearby donations on map/list
- Book and mark collection
- See donor contact in bookings
- Apply as organisation
- View received payments

Admin:
- Review pending receivers
- Manage users
- Manage organisation applications

## Local Setup

### 1) Prerequisites

- Node.js 18+
- npm
- MongoDB Atlas/local MongoDB
- Cloudinary account
- Stripe account
- SMTP/Gmail account (for OTP and password recovery emails)

### 2) Install Dependencies

```bash
cd backend
npm install

cd ../frontend
npm install
```

### 3) Environment Variables

Create `backend/.env`:

```env
PORT=5000
MONGO_URI=<your_mongodb_connection_string>
JWT_SECRET=<your_jwt_secret>

CLOUD_NAME=<cloudinary_cloud_name>
CLOUD_API_KEY=<cloudinary_api_key>
CLOUD_API_SECRET=<cloudinary_api_secret>

EMAIL_USER=<smtp_email_or_gmail>
EMAIL_PASS=<smtp_password_or_app_password>

STRIPE_SECRET_KEY=<stripe_secret_key>
STRIPE_WEBHOOK_SECRET=<stripe_webhook_secret>

CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

Create `frontend/.env`:

```env
VITE_API_URL=/api
```

Notes:
- `VITE_API_URL=/api` works with Vite proxy and backend on `http://localhost:5000`.
- If frontend/backend are hosted separately, set `VITE_API_URL` to your full backend URL.

### 4) Run The Apps

Backend:

```bash
cd backend
npm run dev
```

Frontend:

```bash
cd frontend
npm run dev
```

Defaults:
- Frontend: `http://localhost:5173`
- Backend: `http://localhost:5000`

### 5) Optional One-Time Setup

Create Mongo indexes:

```bash
cd backend
npm run indexes
```

Create/update default admin:

```bash
cd backend
npm run create-admin
```

## Available Scripts

Backend (`backend/package.json`):
- `npm run dev` - start API server
- `npm run start` - start API server
- `npm run indexes` - create geo indexes
- `npm run create-admin` - seed admin account

Frontend (`frontend/package.json`):
- `npm run dev` - start Vite dev server
- `npm run build` - production build
- `npm run preview` - preview production build
- `npm run lint` - lint frontend files

## API Route Overview

Base URL (dev): `http://localhost:5000/api`

Auth:
- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/login/request-otp`
- `POST /auth/login/verify-otp`
- `POST /auth/forgot-password`
- `POST /auth/change-password-with-old`
- `POST /auth/reset-password-with-code`

Users:
- `GET /users/profile`
- `PATCH /users/profile`
- `PATCH /users/location`

Donations:
- `POST /donations`
- `GET /donations/my`
- `PATCH /donations/:id`
- `DELETE /donations/:id`

Receiver:
- `GET /receiver/nearby`
- `POST /receiver/book/:donationId`
- `GET /receiver/my-bookings`
- `PATCH /receiver/collect/:donationId`

Admin:
- `GET /admin/pending-receivers`
- `GET /admin/receivers`
- `GET /admin/donors`
- `PATCH /admin/approve/:userId`
- `PATCH /admin/reject/:userId`
- `DELETE /admin/users/:userId`

Organisations:
- `GET /organisations`
- `GET /organisations/search`
- `GET /organisations/nearby`
- `GET /organisations/:id`
- `GET /organisations/all` (admin)
- `GET /organisations/my-application` (receiver)
- `POST /organisations` (admin)
- `POST /organisations/apply` (receiver)
- `PATCH /organisations/:id` (admin)
- `PATCH /organisations/:id/toggle-active` (admin)
- `PATCH /organisations/:id/logo` (admin)
- `DELETE /organisations/:id` (admin)

Payments:
- `POST /payments`
- `GET /payments/my`
- `GET /payments/received` (admin)
- `GET /payments/received/me` (receiver)
- `GET /payments/verify`
- `POST /payments/webhook`

Notifications:
- `GET /notifications/my`
- `PATCH /notifications/read/:id`
- `PATCH /notifications/read-all`
- `DELETE /notifications/:id`

## Security Notes

- Never commit real secrets in `.env` files.
- Rotate credentials immediately if exposed.
- Keep `JWT_SECRET`, Stripe keys, Cloudinary keys, and SMTP credentials private.
- Configure production CORS and HTTPS.

## Build and Production

Frontend:

```bash
cd frontend
npm run build
npm run preview
```

Backend:

```bash
cd backend
npm run start
```

Recommended production setup:
- Host frontend static build on a CDN/static host
- Host backend on a Node runtime with a process manager
- Use managed MongoDB
- Configure HTTPS and strict CORS

## Troubleshooting

- Frontend says backend unavailable:
  - Ensure backend is running on port `5000`
  - Verify `VITE_API_URL` and Vite proxy

- Auth fails with `401`:
  - Check JWT flow and `JWT_SECRET`

- Upload errors:
  - Verify Cloudinary credentials
  - Check type/size validation in upload middleware

- Stripe webhook issues:
  - Verify `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`
  - Ensure `/api/payments/webhook` receives raw body

- Race booking tests:
  - Send concurrent `POST /api/receiver/book/:donationId` requests
  - Exactly one should succeed, others should fail with booked/unavailable

## License

No license file is currently defined in the repository.
