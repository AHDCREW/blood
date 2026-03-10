# Blood Donation SOS – Backend

Firebase Cloud Functions (Node.js + TypeScript) for the Blood Donation SOS web application. The root project's `firebase.json` points to `backend/functions` as the functions source.

## Folder structure

```
backend/
├── functions/
│   ├── src/
│   │   ├── index.ts              # Exports all callables and triggers
│   │   ├── config/
│   │   │   └── firebase.ts       # Admin SDK init, db, auth
│   │   ├── controllers/
│   │   │   ├── requestController.ts   # createBloodRequest, respondToBloodRequest, onBloodRequestCreated
│   │   │   ├── userController.ts       # blockUser, setUserRole, verifyHospital (admin)
│   │   │   └── notificationController.ts # markNotificationRead
│   │   ├── services/
│   │   │   ├── donorFinder.ts    # Find donors within 5km (Haversine)
│   │   │   ├── notificationService.ts  # FCM + optional SMS
│   │   │   └── emailService.ts   # SendGrid
│   │   ├── utils/
│   │   │   ├── distanceCalculator.ts   # Haversine formula
│   │   │   └── validation.ts     # Input validation, assertRole, assertHospitalVerified
│   │   └── types/
│   │       └── index.ts
│   ├── package.json
│   └── tsconfig.json
└── README.md (this file)
```

## Setup

1. From the **project root** (where `firebase.json` lives), ensure Firebase CLI is installed and you're logged in:
   ```bash
   firebase login
   ```

2. Install and build functions:
   ```bash
   cd backend/functions
   npm install
   npm run build
   ```

3. Configure environment (for deployed functions):
   ```bash
   firebase functions:config:set sendgrid.key="YOUR_SENDGRID_API_KEY"
   firebase functions:config:set app.url="https://yourapp.com"
   ```
   Or use Firebase Functions env (Node 18+): set `SENDGRID_API_KEY`, `SENDGRID_FROM`, `APP_URL` in the Firebase console or via `firebase functions:secrets`.

## Environment variables

- **SENDGRID_API_KEY** – SendGrid API key for email notifications. If unset, email is skipped.
- **SENDGRID_FROM** – From address (default: `noreply@bloodsos.app`).
- **APP_URL** – Base URL of the web app (for email links). Default: `https://yourapp.com`.

Optional (for future SMS): Twilio credentials.

## Deploy

From the **project root**:

```bash
firebase deploy --only functions
```

This runs `npm run build` in `backend/functions` (via `firebase.json` predeploy) and deploys the compiled functions.

## Emulators

From the project root:

```bash
firebase emulators:start --only functions
```

Or from `backend/functions`:

```bash
npm run serve
```

Point the React app to the emulator with `VITE_USE_FIREBASE_EMULATORS=true` so it uses the local callables.

## CORS and local development

If you see **"blocked by CORS policy"** or **"No 'Access-Control-Allow-Origin' header"** when calling a callable from `http://localhost:5173`:

1. **Redeploy the functions** – CORS errors often happen when the function throws an unhandled error; the backend now wraps callables in try/catch so responses always include CORS headers. Run `firebase deploy --only functions` from the project root.
2. **Use the emulator for local dev** – To avoid cross-origin requests, run the Functions emulator and set `VITE_USE_FIREBASE_EMULATORS=true` in your env (or `.env.local`). The app will call `http://127.0.0.1:5001` instead of `cloudfunctions.net`, and the emulator allows localhost origins.

## Callables

- **createBloodRequest** – Create a blood request (auth required; hospital must be verified; one active request; 30-min cooldown).
- **respondToBloodRequest** – Donor accept/decline (auth required).
- **blockUser** – Admin only. Set `blocked` on a user.
- **setUserRole** – Admin only. Set `role` to `user` | `hospital` | `admin`.
- **verifyHospital** – Admin only. Set `verified: true` for a user.
- **markNotificationRead** – Mark a notification as read (owner only).

## Triggers

- **onBloodRequestCreated** – Firestore trigger on `bloodRequests/{requestId}` create. Finds donors within 5km, writes notifications, sends FCM and email.
