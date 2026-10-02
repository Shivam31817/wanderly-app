# Wanderly: AI Travel & Tourism Platform (MERN)

MSc IT final-year project. MongoDB, Express, React (Vite) and Node.js, with four AI features.

## Features
- JWT authentication with user and admin roles
- Destination catalogue: semantic search, type and budget filters, sorting
- Destination page: highlights, reviews, similar places, live price, booking
- Booking system: server-side price calculation, date validation, cancellation, boarding-pass style tickets
- Reviews and ratings with automatic average-rating update
- Favourites and personal interests
- Admin dashboard: revenue, bookings, top destinations, sentiment overview, destination add/edit/delete

## AI features
| Feature | Where | How it works |
|---|---|---|
| Smart search and "similar places" | `server/utils/recommender.js` | TF-IDF vectors plus cosine similarity over destination text |
| Personalised feed | `/api/ai/recommendations` | Builds a profile vector from interests, favourites and booked trips |
| AI itinerary planner | `server/utils/planner.js` | Claude generates the plan if a key is set, otherwise a rule-based planner. Budget is always computed on the server |
| Travel assistant (chat) | `server/utils/chat.js` | Retrieval-augmented: top matching destinations from MongoDB are passed to the LLM. Rule-based fallback without a key |
| Review sentiment analysis | `server/utils/sentiment.js` | Lexicon NLP with negation and intensifier handling |

The app works fully without any API key. Add `ANTHROPIC_API_KEY` in `server/.env` to switch the planner and chat to Claude.

## Setup
Requirements: Node.js 18+ and MongoDB running locally (or a MongoDB Atlas URI in `MONGO_URI`).

```bash
npm run install-all     # installs root, server and client dependencies
npm run seed            # fills the database with 14 destinations, users, reviews, bookings
npm run dev             # API on :5000 and React app on :5173
```

Open http://localhost:5173

| Role | Email | Password |
|---|---|---|
| Admin | admin@wanderly.com | admin123 |
| User | demo@wanderly.com | demo123 |

`server/.env` is already created from `.env.example`. Change `JWT_SECRET` before deploying.

## Folder structure
```
wanderly/
  server/
    config/db.js            MongoDB connection
    models/                 User, Destination, Booking, Review, Itinerary
    middleware/             JWT auth, admin guard, error handling
    routes/                 auth, destinations, bookings, reviews, ai, admin
    utils/                  recommender, sentiment, planner, chat, llm
    seed.js                 demo data
    server.js
  client/src/
    context/AuthContext.jsx
    components/             Navbar, Footer, Cover, DestinationCard, Stars, ChatWidget
    pages/                  Home, Destinations, DestinationDetail, Planner, Trips, Auth, Admin
    styles.css
```

## API summary
- `POST /api/auth/register`, `POST /api/auth/login`, `GET/PUT /api/auth/me`, `POST /api/auth/favorites/:id`
- `GET /api/destinations?q=&category=&maxPrice=&sort=`, `GET /api/destinations/:id`, admin: `POST/PUT/DELETE`
- `POST /api/bookings`, `GET /api/bookings/mine`, `PATCH /api/bookings/:id/cancel`
- `POST /api/reviews/:destinationId`, `DELETE /api/reviews/:id`
- `POST /api/ai/itinerary`, `GET /api/ai/itineraries`, `GET /api/ai/recommendations`, `POST /api/ai/chat`, `GET /api/ai/status`
- Admin: `GET /api/admin/stats`, `/api/admin/bookings`, `/api/admin/users`

## Ideas to extend for your viva
Payment gateway (Razorpay), map view with Leaflet using the stored lat/lng, image uploads, email confirmations, and unit tests for the AI modules.
