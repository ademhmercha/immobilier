# Immobilier Project (Furniture & Rentals)

A full-stack MERN application for furniture (Meubles) and rental (Locations) listings with real-time notifications, authentication, and a simple human verification gate.

## Features

- Listings
  - Add, edit, delete furniture (Meuble) and rental (Location) listings
  - Search/browse Meubles and Locations
  - Detail pages for each listing
- Authentication & Roles
  - Login/Register
  - Protected routes for logged-in users
  - Admin-only dashboard
- Real-time Notifications (Socket.IO)
  - All users see live notifications when a new listing is posted
  - Navbar unread badge updates in real time
  - Compact dropdown in the navbar showing recent notifications with: owner, type, and price
- Chat (basic)
  - Authenticated users can access the chat page
- User Profile
  - View/update profile details
  - Change password (with email notification)
- Simple Human Verification (no external keys required)
  - Lightweight math challenge displayed at site entry
  - 30-minute session persistence (no repeat prompt during the session)
- Multilingual UI (i18n)
  - Arabic (ar), French (fr), English (en)
  - Auto-detect + manual switch in the UI

## Tech Stack

- Frontend: React, Vite, React Router, Tailwind CSS (if configured), Sonner (toasts)
- Backend: Node.js, Express, MongoDB (Mongoose), Socket.IO
- DB: MongoDB (local)

## Prerequisites

- Node.js 18+
- npm 9+
- MongoDB running locally (default port 27017)

## Project Structure

```
immobilier-project/
├── immobilier-backend/
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   ├── socket.js
│   ├── server.js
│   └── .env (local only, not required for simple captcha)
├── immobilier-frontend/
│   ├── src/
│   ├── index.html
│   └── vite.config.js
└── README.md
```

## Environment Variables

Simple captcha does NOT require any keys.

Recommended .env variables for backend (immobilier-backend/.env):

```
MONGO_URI=mongodb://127.0.0.1:27017/immobilier
JWT_SECRET=your_jwt_secret_key_here_for_testing_123456789
PORT=5000
FRONTEND_URL=http://localhost:5173

# Email (optional, if email features are used)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=youremail@gmail.com
EMAIL_PASS=your_app_password
```



## Installation

1. Install backend dependencies (use legacy peer deps)

```
cd immobilier-backend
npm install --legacy-peer-deps
```

2. Install frontend dependencies (use legacy peer deps)

```
cd ../immobilier-frontend
npm install --legacy-peer-deps
```

## Running Locally

In two terminals:

1) Backend (port 5000)
```
cd immobilier-backend
node server.js
```

2) Frontend (Vite, port 5173)
```
cd immobilier-frontend
npm run dev
```

- Open http://localhost:5173 in the browser.
- On first load, you will see the simple verification (math challenge). After success, you won’t be prompted again for 30 minutes.

## Internationalization (ar / fr / en)

- The app ships with three languages: Arabic (ar), French (fr), and English (en).
- i18n auto-detects the browser language. You can also switch language manually from the UI (language selector).
- To add/edit translations, update the translation JSON files under `immobilier-frontend/src/locales/` (ar, fr, en).

Example structure:
```
immobilier-frontend/src/locales/
├── ar/translation.json
├── fr/translation.json
└── en/translation.json
```

## Real-Time Notifications

- Implemented with Socket.IO.
- When a new listing (Meuble or Location) is created, a notification is emitted to all connected clients.
- The navbar displays an unread count badge. Opening the notifications dropdown resets the count.
- The dropdown shows: who added it (owner name/email), type, and price.

## Security & Verification

- Uses an internal, stateless simple captcha gate 
- Server signs a short-lived challenge; client answers it before accessing the app.
- You can customize expiry or difficulty in `immobilier-backend/controllers/simpleCaptchaController.js`.

## Common Issues

- If the frontend doesn’t connect to the backend, verify `FRONTEND_URL` in backend .env and CORS settings if present.
- Ensure MongoDB is running on 127.0.0.1:27017 and `MONGO_URI` matches.
- If notifications don’t arrive, check backend logs for Socket.IO connections and ensure the frontend is served from http://localhost:5173.

## Building for Production 

- Frontend build
```
cd immobilier-frontend
npm run build
```
- Serve backend as usual and configure it to serve the dist (if needed) or deploy separately.

fzfzf