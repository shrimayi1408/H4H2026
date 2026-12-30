# H4H2026
# FriendZone – Schedule-Based Friend Finder

## What It Does

FriendZone helps you find friends who share your interests and have free time when you do. It reads your Google Calendar, works out when you're free over the coming week, and ranks other users by compatibility.

## Tech Stack

- **Frontend:** React, Vite
- **Backend:** Node.js, Express
- **Database:** Firestore (via the Firebase Admin SDK on the backend)
- **Auth:** Firebase Authentication with Google Sign-In
- **APIs:** Google Calendar API

## Features

- [x] Google Sign-In
- [x] Profile questionnaire (interests and MBTI type)
- [x] Google Calendar sync
- [x] Free-time overlap for actual dates, from today through one week ahead (9 AM – 9 PM)
- [x] Match ranking by interests, schedule, and MBTI, weighted equally by default
- [x] Explore page with match details

## Running Locally

### Prerequisites

- Node.js (developed with Node 24)
- A Firebase project with:
  - Google Sign-In enabled under **Authentication**, with a valid web client ID and secret
  - A **Firestore** database
- The **Google Calendar API** enabled in the same Google Cloud project
- If your OAuth app is in testing mode, each user's Google account added as a test user

### 1. Install dependencies

From the project root:

```bash
npm install
npm install --prefix backend
npm install --prefix FriendZone
```

### 2. Add the backend secrets

Copy `backend/.env.example` to `backend/.env` and fill it in:

```
PORT=5000
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=http://localhost:5000/api/calendar/auth/callback
```

Then, in the Firebase Console, go to **Project settings → Service accounts → Generate new private key** and save the file as `backend/serviceAccountKey.json`.

> **Keep both files private.** They're ignored by git. The service account key gives full access to your Firebase project.

If you're using your own Firebase project, also update the web config in `backend/firebase.js` and `FriendZone/src/firebase.js`.

### 3. Start the app

Use two terminals.

```bash
# Terminal 1 (project root): backend on http://localhost:5000
npm start

# Terminal 2: frontend on http://localhost:5173
cd FriendZone
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The backend doesn't reload on its own, so restart it after changing backend code, or run `npm run dev` inside `backend/` instead.

On macOS, AirPlay Receiver can occupy port 5000. If requests fail, turn it off in System Settings.

### Trying out matching

Matching needs at least two users. Sign in with a second Google account in another browser and complete the questionnaire for both.

## How Matching Works

```
Explore page (App.jsx)
  → GET /api/matches/:userId
  → getMatches                     backend/controllers/matchController.js
      ├─ getUserAvailability       fetch busy times from Google Calendar
      ├─ calculateFreeSlots        turn busy times into free slots
      └─ findBestMatches           backend/algorithms/combinedScore.js
           ├─ interests
           ├─ schedule overlap     backend/algorithms/gcalAlgorithm.js
           └─ MBTI
```

## Project Structure

```
backend/
  server.js       Express app and route setup
  routes/         API endpoints
  controllers/    Request handling
  services/       Calendar availability
  algorithms/     Matching and Google Calendar logic
  firebase.js     Firebase Admin and Auth setup
FriendZone/
  src/App.jsx     Home, Explore and Profile pages
  src/login.jsx   Google Sign-In
  src/components/signup.jsx   Profile questionnaire
  src/services/api.js         Backend requests
```

## Known Limitations

- Only your **primary** Google Calendar is read. Events on other calendars you own or share aren't counted.
- **All-day events** don't block time correctly.
- Calendar access **expires after about an hour**. Sign in again to restore schedule matching.
- The API **doesn't verify who is calling it**, so it isn't ready for real user data.

## Roadmap

- [ ] Include all calendars you own
- [ ] Refresh calendar access automatically
- [ ] Verify Firebase ID tokens on the backend
- [ ] Real-time notifications
