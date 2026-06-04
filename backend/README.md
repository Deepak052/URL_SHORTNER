# Trimly Backend - API & Services Documentation

The backend engine of Trimly is built on **Node.js**, **Express**, and **Mongoose (MongoDB)**. It features a layered architecture (Routing -> Controllers -> Services -> Models) to handle URL shortening, user authentication, session management, rate limiting, and password gate authorization.

---

## Technical Features

1. **Secure Session Engine (HTTPOnly Cookies)**: Authenticates user sessions using signed JSON Web Tokens (JWT) stored in secure, `httpOnly`, `sameSite: "lax"` cookies named `token`. This completely blocks client-side scripts from reading the token, preventing XSS-based hijacking.
2. **Google OAuth Token Validation**: Integrates `google-auth-library` to securely verify ID Token credentials returned from the Google Identity Services client. 
3. **Caching Engine**: Redirection paths are cached in-memory. On URL updates or deletions, the cache is invalidated to maintain data consistency.
4. **Native Cryptographic Hashing**: Locked link passwords are secured by salting and hashing using Node's native `crypto` module (SHA-256 algorithm). No cleartext passwords are saved in the database.
5. **Aggregated Analytics**: Uses MongoDB's `$group` and `$sort` aggregation pipelines to compute visitor operating systems, browsers, referrers, and device category counts in real time.
6. **Geo/Agent Parse**: Analyzes client headers (`User-Agent` and `Referer`) to track visitor browsers, device families (e.g. Mobile vs Desktop), and originating host domains.
7. **Robust Error Handler**: Implements Express error middleware using a custom `AppError` class, converting MongoDB validation or duplicate key errors into human-readable messages.

---

## Database Schemas

### 1. User Schema (`User`)
Stores account information and identifiers for local and Google OAuth accounts:
```javascript
{
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, index: true },
  password: { type: String, default: null }, // hashed (null for Google accounts)
  avatar: { type: String, default: null },   // picture URL from Google
  googleId: { type: String, default: null, unique: true, sparse: true }
}
```

### 2. URL Schema (`Url`)
Tracks the shortcode, original destination URL, owner ID, expiration date, active state, custom title, and password hash:
```javascript
{
  originalUrl: { type: String, required: true },
  shortUrl: { type: String, required: true, unique: true, index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
  hitCount: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
  title: { type: String, default: null },
  password: { type: String, default: null }, // salted SHA-256 hash
  expirationDate: { type: Date, default: null },
  lastAccessedAt: { type: Date, default: null }
}
```
*Index: `{ shortUrl: 1, isActive: 1 }` for faster redirections.*

### 3. Click Analytics Schema (`ClickAnalytics`)
Logs metadata for every hit:
```javascript
{
  urlId: { type: mongoose.Schema.Types.ObjectId, ref: "Url", required: true },
  shortCode: { type: String, required: true, index: true },
  referer: { type: String, default: "Direct" },
  userAgent: { type: String, default: "Unknown" },
  browser: { type: String, default: "Unknown" },
  os: { type: String, default: "Unknown" },
  device: { type: String, default: "Desktop" },
  ipHash: { type: String, default: null }, // hashed IP for rate limiting audits
  clickedAt: { type: Date, default: Date.now, index: true }
}
```

---

## Setup & Running

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure `.env`:
   ```env
   PORT=8000
   MONGO_URL=your_mongodb_connection_string
   NODE_ENV=development
   JWT_SECRET=your_custom_jwt_secret
   IP_SALT=custom_unique_hash_salt
   GOOGLE_CLIENT_ID=your_google_oauth_client_id
   ```
3. Start the application:
   - **Development**: `npm run dev` (starts nodemon auto-restart)
   - **Production**: `npm start` (starts simple node server)

---

## API Endpoints List

### Authentication (`/api/auth/*`)
- `POST /api/auth/register` - Create a new local account. Parameters: `name`, `email`, `password`. Sets session cookie.
- `POST /api/auth/login` - Sign in using credentials. Parameters: `email`, `password`. Sets session cookie.
- `POST /api/auth/google` - Sign in / sign up using Google Identity. Parameters: `credential` (JWT). Sets session cookie.
- `POST /api/auth/logout` - Clears the session cookie.
- `GET /api/auth/me` - Validates the session cookie and returns the active user profile (if logged in).

### URL Management (`/api/url/*`)
- `POST /api/url/shorten` - Shorten a URL. If logged in, links the URL to the account. If logged out, options like custom alias, expiration, title, and password are blocked.
- `PUT /api/url/:shortCode` - Update destination URL, active status, expiration date, title, or set/clear password. Blocks unauthorized edits.
- `DELETE /api/url/:shortCode` - Deletes the link mapping. Blocks unauthorized deletions.
- `POST /api/url/batch` - Synchronizes clicks count and active states for a batch of shortcodes. Adopts anonymous links into the profile if the user just logged in.
- `GET /api/url/my-links` - Fetches all links associated with the logged-in user profile. (Requires login).

### Verification & Redirection
- `GET /:shortCode` - Redirection redirect gateway. Performs checks:
  - If inactive/expired: Redirects to `/inactive` page.
  - If password-locked: Redirects to password gate page `/p/:shortCode`.
  - If open: Logs click details and redirects `302` to the destination URL.
- `POST /api/url/verify-password/:shortCode` - Validates the password, registers analytics, and returns the target original URL.

### Analytics
- `GET /api/url/analytics/:shortCode` - Fetches metrics distribution (OS, Browser, Device, Referrers, and 30-day timeline chart) for a short link.

---

## Deployment Guide

For detailed step-by-step instructions on deploying the backend to production, please refer to the main [DEPLOYMENT.md](../DEPLOYMENT.md) guide in the repository root.
