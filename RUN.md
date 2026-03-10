# How to run the project

## One command (recommended)

From the project root:

```bash
npm start
```

This builds the backend (Cloud Functions) and starts the frontend at **http://localhost:5173/**.

---

## Quick start (frontend only)

1. **Install dependencies** (if you haven’t):
   ```bash
   npm install
   cd backend/functions && npm install && cd ../..
   ```

2. **Start the app**:
   ```bash
   npm run dev
   ```
   Open **http://localhost:5173/** in your browser.

The app uses **production** Firebase (Auth, Firestore, Cloud Functions). Sign in with your Google account or email; creating blood requests calls the deployed Cloud Functions.

3. **To deploy the backend** (so SOS blood requests work without CORS):
   - **Upgrade the Firebase project to the Blaze plan** (pay-as-you-go; required for Cloud Functions):  
     https://console.firebase.google.com/project/blood-b5985/usage/details  
   - Then from the project root:
     ```bash
     npm run backend:build
     firebase deploy --only functions
     ```
     If the predeploy step fails, run `npm run backend:build` first, then deploy again.

---

## Hybrid mode (Firebase Auth + own API)

Firebase Auth and Firestore only; SOS create/respond handled by a local Express server. No Blaze, no Cloud Functions.

1. **Service account key** (one-time): Firebase Console → Project Settings → Service accounts → Generate new private key. Save the JSON (e.g. `server/blood-b5985-key.json`). Do not commit it.

2. **Server env** – in `server/` create `.env` or set:
   ```
   PORT=3001
   FIREBASE_SERVICE_ACCOUNT_PATH=./blood-b5985-key.json
   ```
   Optional: `SENDGRID_API_KEY`, `APP_URL`, `CORS_ORIGIN` (default `http://localhost:5173`).

3. **Frontend env** – in project root `.env` or `.env.local`:
   ```
   VITE_API_URL=http://localhost:3001
   ```

4. **Install and run the API server** (from project root):
   ```bash
   cd server && npm install && npm run dev
   ```
   Keep this terminal open. Server runs at http://localhost:3001.

5. **In another terminal**, start the app:
   ```bash
   npm run dev
   ```
   Open http://localhost:5173, sign in (Firebase Auth), create an SOS blood request; the app calls the local API with your Firebase ID token.

   **Note:** The Vite dev server proxies `/api/*` to `http://localhost:3001`, so you can leave `VITE_API_URL` unset in dev. Ensure the API server is running first or SOS requests will fail (connection refused).

---

## SOS blood request without Blaze (Functions emulator only)

No upgrade and no deploy. Auth and Firestore stay on production; only Cloud Functions run locally.

1. **Enable the Functions emulator** in `.env.local`:
   ```
   VITE_USE_FIREBASE_EMULATORS=true
   ```

2. **Build the backend** (once):
   ```bash
   npm run backend:build
   ```

3. **Start the Functions emulator** (keep this terminal open):
   ```bash
   firebase emulators:start --only functions
   ```

4. **In another terminal**, start the app:
   ```bash
   npm run dev
   ```
   Open http://localhost:5173, sign in (production Auth), and create an SOS blood request; it will call the local function. No Java required.

5. **If you get 500 when creating a request**, ensure Firestore indexes exist (one-time, no Blaze needed):
   ```bash
   firebase deploy --only firestore:indexes
   ```
   Then restart the Functions emulator and try again.

---

## Full local stack (emulators, no production)

Requires **Java** (for the Firebase Emulator Suite).

1. **Enable emulators** in `.env.local`:
   ```
   VITE_USE_FIREBASE_EMULATORS=true
   ```

2. **Build the backend**:
   ```bash
   npm run backend:build
   ```

3. **Start emulators** (Auth, Firestore, Functions):
   ```bash
   npm run emulators
   ```
   Keep this terminal open. Emulator UI: http://127.0.0.1:4000

4. **In another terminal**, start the app:
   ```bash
   npm run dev
   ```
   Open http://localhost:5173 and use the app; it will talk to the emulators.

---

## Scripts

| Command | Description |
|--------|--------------|
| `npm start` | Build backend + start app at http://localhost:5173 (single run script) |
| `npm run dev` | Start React app only at http://localhost:5173 |
| `npm run server` | Start hybrid API server (from project root; runs `server` package) |
| `npm run backend:build` | Build backend Cloud Functions (TypeScript → `backend/functions/lib`) |
| `npm run emulators` | Start Firebase emulators (auth, firestore, functions); needs Java |
