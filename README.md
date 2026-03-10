# Blood Donation & Emergency SOS

A modern, responsive blood donation and emergency SOS web application (React + TypeScript + Firebase) with an **APT** theme (Alert – Protect – Trust).

## Features

- **Authentication**: Email/password and Google Sign-In (no OTP)
- **Roles**: User, Hospital (verified by admin), Admin
- **Dashboard**: Greeting, donor availability toggle, Request Blood CTA, active request status, request history
- **SOS Blood Request**: Blood group, units, hospital name, urgency (Normal/Urgent/Critical)
- **5km radius alerts**: Cloud Functions find donors within 5km, matching blood group and availability; send email and FCM push; optional SMS with rate limiting
- **Donor response**: Accept/Decline; contact sharing on accept
- **Map**: Google Maps with hospital and approximate donor locations (privacy-preserving)
- **Admin panel**: Donors count, active requests, verify hospitals, block users
- **Security**: One active request per user, 30-minute cooldown, anti-spam, hospital verification

## Setup

### 1. Firebase project

1. Create a project at [Firebase Console](https://console.firebase.google.com).
2. Enable **Authentication** (Email/Password and Google).
3. Create **Firestore** database.
4. Enable **Cloud Messaging** (FCM) for push notifications.
5. In **Project settings** > **General**, add a web app and copy the config.

### 2. Environment

Copy `.env.example` to `.env` and fill in your Firebase config and optional Google Maps API key:

```bash
cp .env.example .env
```

Edit `.env`:

- `VITE_FIREBASE_*`: from Firebase project settings.
- `VITE_GOOGLE_MAPS_API_KEY`: for the map page (optional).
- For FCM in the service worker, either inject config at build time or copy the same values into `public/firebase-messaging-sw.js` (see comment there).

### 3. Firestore indexes

Deploy indexes (or create them in the console when prompted):

```bash
firebase deploy --only firestore:indexes
```

### 4. Cloud Functions

```bash
cd functions
npm install
npm run build
cd ..
firebase deploy --only functions
```

Optional: to send **email** to donors, set Firebase config:

- `firebase functions:config:set sendgrid.api_key="YOUR_SENDGRID_API_KEY"`
- `firebase functions:config:set app.url="https://your-app-url.com"`

Or use environment config in your deployment (e.g. Secret Manager). The code expects `process.env.SENDGRID_API_KEY` and `process.env.APP_URL`.

### 5. Run the app

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

## Project structure

- `src/` – React app (pages, components, contexts, services, styles)
- `functions/` – Firebase Cloud Functions (`createBloodRequest`, `respondToBloodRequest`, `onBloodRequestCreated` for 5km alerts)
- `public/firebase-messaging-sw.js` – FCM service worker (configure Firebase config for background push)
- `firestore.rules` – Security rules
- `firestore.indexes.json` – Composite indexes

## Design (APT theme)

- **Primary**: Deep Red `#B71C1C` (urgency, CTAs, SOS)
- **Secondary**: White (clarity)
- **Accent**: Dark Navy / Gray (trust)
- Rounded cards, large CTAs, mobile-first, accessible, smooth alert animations (with `prefers-reduced-motion` respected)
