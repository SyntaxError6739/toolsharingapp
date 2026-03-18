# SeedShare Platform

Community Seed and Tool Sharing app split into:

- `mobile` frontend (Expo React Native in this root folder)
- `backend` API service (`backend/`)

## Frontend (`Expo`)

### Implemented screens

- `home`
- `listings`
- `booking` (3-step flow)
- `chama`
- `ussd`
- `profile`

### Frontend file structure

- `App.js` (root composition/state)
- `src/data/mockData.js`
- `src/styles/appStyles.js`
- `src/components/NavBar.js`
- `src/components/ScreenHeader.js`
- `src/screens/HomeScreen.js`
- `src/screens/ListingsScreen.js`
- `src/screens/BookingScreen.js`
- `src/screens/ChamaScreen.js`
- `src/screens/UssdScreen.js`
- `src/screens/ProfileScreen.js`

### Run frontend

```bash
cd /home/astarico/Desktop/Projects/toolsharinginnovation
npm install
npm run start
```

Optional web export check:

```bash
cd /home/astarico/Desktop/Projects/toolsharinginnovation
npx expo export --platform web --output-dir dist-web-check
```

## Backend (`Express`)

### Backend file structure

- `backend/package.json`
- `backend/src/server.js`
- `backend/src/data/database.js`
- `backend/src/data/store.js` (seed data)
- `backend/src/utils/reference.js`

### Run backend

```bash
cd /home/astarico/Desktop/Projects/toolsharinginnovation/backend
npm install
npm start
```

Server runs on `http://localhost:4000` by default.

Database is SQLite and persists at:

- local default: `backend/data/farmlink.db`
- override with env: `DB_PATH`

### API endpoints

- `GET /health`
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/listings?category=all|seeds|tools`
- `GET /api/listings/:id`
- `POST /api/bookings`
- `GET /api/bookings`
- `GET /api/chamas`
- `POST /api/chamas/:id/contribute`
- `POST /api/loans/request`
- `POST /api/payments/registration`
- `GET /api/ussd/step/:step`
- `GET /api/transactions`

## Deploy (Frontend on Netlify + Backend on Render)

### 1) Deploy backend to Render

- Create a new Render Blueprint from this repo, or create a Web Service manually.
- If manual settings:
	- **Root Directory**: `backend`
	- **Build Command**: `npm install`
	- **Start Command**: `npm start`
	- **Health Check Path**: `/health`
- Add environment variable:
	- `DB_PATH=/var/data/farmlink.db`
- Attach a persistent disk:
	- Mount path: `/var/data`
- Optional one-click setup file is included: `render.yaml`.

### 2) Deploy frontend to Netlify

- Create a Netlify site from this repo root.
- Netlify reads `netlify.toml`:
	- build command: `npm run netlify-build`
	- publish directory: `dist-web-check`
- Add environment variable in Netlify:
	- `EXPO_PUBLIC_API_BASE_URL` = your Render backend URL (for example `https://toolsharing-backend.onrender.com`)

### 3) Verify

- Backend health check: `https://<render-backend-domain>/health`
- Frontend should call `${EXPO_PUBLIC_API_BASE_URL}/api/*` successfully.
