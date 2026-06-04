# Trimly - Production Ready URL Shortener

Trimly is a feature-rich, high-performance URL shortener application engineered with a clean **feature-based React/Redux frontend** and a robust **Node/Express/MongoDB backend**. The project features advanced options such as custom aliases, date expirations, access password protection, custom titles, user session management, and real-time visitor analytics.

---

## Key Features

- **User Accounts & Secure Session (Local & Google OAuth)**: Secure email registration/login, alongside one-tap Google Identity Sign-In. Utilizes secure, HTTPOnly JWT session cookies to prevent XSS attacks.
- **Freemium Feature Gate**: Advanced options (custom aliases, password locks, expirations, titles) are reserved for signed-in accounts. Features are styled as previewable but locked in the UI.
- **Interactive QR Code Studio**: Instantly generates theme-matched QR codes for shortened links. Premium users can choose from a palette of custom branding colors and share QR codes via native sharing sheets. Guest QR codes are blurred/locked to encourage sign-ups.
- **Privacy-First Data Segregation**: Local storage only saves anonymous guest links, which are automatically migrated to your database profile on login. Logging out completely resets the Redux store and clears browser history caches to prevent leaks in shared environments.
- **Storage Capacity Capping**: Guest link history is strictly capped to the latest 10 links, preventing local storage bloat.
- **Descriptive Link Titles**: Tag your shortened links with descriptive metadata for organized dashboards and campaign tracking.
- **Custom Short Aliases**: Choose personalized, readable short codes (e.g. `/promo-2026`) instead of randomly generated hashes.
- **Expiration Dates**: Configure links to self-deactivate after a specified date and time.
- **Access Password Protection**: Lock redirects behind a secure password gate. Passwords are salted and hashed on the server using Node's native `crypto` module.
- **Dynamic 30-Day Clicks Timeline**: A responsive, pure SVG area chart plotting peak traffic and daily click metrics over the past 30 days.
- **Visitor Metrics Tracking**: Aggregates visitor distribution parameters including Referrers, Browsers, and Devices (Desktop vs Mobile).
- **IP-Based Rate Limiting**: Protects shortening, deletion, and redirect endpoints using `express-rate-limit` to prevent denial-of-service and brute force operations.
- **Custom Inactive Landing Screen**: Displays user-friendly, responsive screens for expired or disabled links rather than raw API JSON outputs.

---

## System Architecture

Trimly utilizes a structured, modular separation of concerns between client and server layers.

### Backend Structure (`/backend`)
Adheres to the Controller-Service-Repository architecture pattern:
```
backend/
  ├── src/
  │   ├── db/
  │   │   └── db.js               # MongoDB connection handler
  │   │
  │   ├── models/
  │   │   ├── userModel.js        # Mongoose schema for User profiles
  │   │   └── urlModel.js         # Mongoose schema for shortcodes, titles, and password hashes
  │   │   └── analyticsModel.js   # Mongoose schema for visitor clicks log
  │   │
  │   ├── controllers/
  │   │   ├── authController.js   # User registration, login, session validation endpoints
  │   │   └── urlController.js    # Express route request handlers
  │   │
  │   ├── services/
  │   │   ├── authService.js      # Password salting/hashing & Google token verification
  │   │   ├── urlService.js       # Business logic (hashing, nanoid generation, DB filters)
  │   │   └── cacheService.js     # Redirection local cache logic
  │   │
  │   ├── middleware/
  │   │   ├── authMiddleware.js   # optionalAuth and requireAuth JWT session guards
  │   │   ├── rateLimiter.js      # API call frequency controls
  │   │   └── errorHandler.js     # Centralized app error handling
  │   │
  │   └── utils/
  │       ├── generateShortCode.js # Nanoid shortcode builder
  │       └── urlValidator.js     # URL sanitization and regex validation
  │
  ├── index.js                    # Server startup script (loads env variables at line 1)
  └── .env                        # Environment configurations
```

### Frontend Structure (`/frontend`)
Implements a modular **Feature-Based Architecture**:
```
frontend/src/
  ├── components/
  │   └── common/
  │       ├── Alert.jsx           # Floating warning and validation banners
  │       ├── Button.jsx          # Primary, secondary, and disabled-loader layouts
  │       ├── Input.jsx           # Form controls with password visibility toggles
  │       ├── Modal.jsx           # Center popups with viewport locks
  │       └── Toast.jsx           # Stacked, floating toast notification items
  │
  ├── context/
  │   └── NotificationContext.jsx # Global Toast Notifications hook provider
  │
  ├── features/
  │   ├── auth/                   # Authentication Feature
  │   │   ├── components/
  │   │   │   ├── LoginModal.jsx  # Sign-in drawer with credentials and Google GSI
  │   │   │   └── SignupModal.jsx # Profile creation form
  │   │   └── authSlice.js        # Auth state slice, registration/login thunks
  │   │
  │   ├── urls/                   # Link Directory Feature
  │   │   ├── components/
  │   │   │   ├── UrlForm.jsx       # Shortening form with Premium Lock overlays
  │   │   │   ├── UrlItem.jsx       # Click stats row with QR Studio button
  │   │   │   ├── UrlList.jsx       # Tabbed filters container with sync indicators
  │   │   │   ├── UrlEditModal.jsx  # Edit destination, title, expiration, and password locks
  │   │   │   └── QRStudioModal.jsx # Large-screen preview, styling picker, and sharing triggers
  │   │   └── urlSlice.js         # URL Redux async thunks, storage logic, and auth sync
  │   │
  │   └── analytics/              # Analytics Dashboard Feature
  │       ├── components/
  │       │   ├── AnalyticsPanel.jsx # Side panel container for link metrics
  │       │   ├── ClicksTimeline.jsx # Custom SVG area chart for daily hits
  │       │   ├── MetricCard.jsx     # Numerical summary widgets
  │       │   └── StatBar.jsx        # Click distribution share progress bars
  │       └── analyticsSlice.js      # Analytics Redux fetcher
  │
  ├── pages/
  │   ├── DashboardPage.jsx       # Primary grid assembly page
  │   ├── PasswordPage.jsx        # Lock prompt screen for password-protected links
  │   └── InactivePage.jsx        # Error details screen for dead or disabled links
  │
  ├── store/
  │   └── store.js                # Combined Redux Toolkit store configurations
  │
  ├── App.jsx                     # Global providers routing
  └── main.jsx                    # Core DOM mounting
```

---

## Setup & Run Guide

### Prerequisites
- Node.js (v18+)
- MongoDB (Local instance or MongoDB Atlas Connection string)
- Google Developer Account (For Google OAuth Client ID credentials)

### 1. Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install server dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` configuration file in `/backend` and define the parameters:
   ```env
   PORT=8000
   MONGO_URL=your_mongodb_connection_string
   NODE_ENV=development
   JWT_SECRET=your_custom_jwt_signing_secret
   IP_SALT=custom_unique_hash_salt
   GOOGLE_CLIENT_ID=your_google_oauth_client_id
   ```
4. Start the server in hot-reload mode:
   ```bash
   npm run dev
   ```
   *The backend will run on `http://localhost:8000`.*

### 2. Frontend Setup
1. Navigate to the frontend directory:
   ```bash
   cd ../frontend
   ```
2. Install client dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` configuration file in `/frontend` and define the client-side environment:
   ```env
   VITE_GOOGLE_CLIENT_ID=your_google_oauth_client_id
   ```
4. Start the Vite hot-reloading dev server:
   ```bash
   npm run dev
   ```
   *The client will run on `http://localhost:5173`. Any requests directed to `/api/*` are automatically proxied to the backend running on port 8000.*

---

## CI/CD Pipeline (GitHub Actions)

This repository includes two separate GitHub Actions pipelines located under `.github/workflows/` to automatically audit, lint, and build commits:

- **Frontend pipeline** ([.github/workflows/frontend-ci.yml](.github/workflows/frontend-ci.yml)): Monitors edits under `/frontend`, installs dependencies, runs ESLint audits, and triggers a Vite build checking for syntax or compilation errors.
- **Backend pipeline** ([.github/workflows/backend-ci.yml](.github/workflows/backend-ci.yml)): Monitors edits under `/backend`, installs dependencies, and runs Node checks to verify syntax consistency.

---

## Deployment Guide

For a detailed step-by-step guide on how to deploy this application to production (Vite React frontend on Netlify, Node Express backend on Render, and MongoDB database on MongoDB Atlas), please refer to the [DEPLOYMENT.md](DEPLOYMENT.md) guide.
