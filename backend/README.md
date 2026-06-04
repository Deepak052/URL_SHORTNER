# Trimly Backend - API & Services Documentation

The backend engine of Trimly is built on **Node.js**, **Express**, and **Mongoose (MongoDB)**. It features a layer-based structure (Routing -> Controllers -> Services -> Models) to handle URL shortening, custom routing/aliases, expiration checks, click log tracking, rate limiting, and password gate authorization.

---

## Technical Features

1. **Caching Engine**: Redirection paths are cached in-memory using a lightweight cache helper. On URL updates or deletions, the cache is automatically invalidated to maintain data consistency.
2. **Native Cryptographic Hashing**: Locked link passwords are secure by salting and hashing using Node's native `crypto` module (SHA-256 algorithm). No cleartext passwords are saved in the database.
3. **Aggregated Analytics**: Uses MongoDB's `$group` and `$sort` aggregation pipelines to compute visitor operating systems, browsers, referrers, and device category counts in real time.
4. **Geo/Agent Parse**: Analyzes client headers (`User-Agent` and `Referer`) to track visitor browsers, device families (e.g., Mobile vs Desktop), and originating host domains.
5. **Robust Error Handler**: Implements a centralized Express error middleware using a custom `AppError` class, converting MongoDB validation or duplicate key errors into human-readable messages.

---

## Database Schemas

### 1. URL Schema (`Url`)
Tracks the shortcode, original destination URL, expiration date, active state, custom title, and password hash:
```javascript
{
  originalUrl: { type: String, required: true },
  shortUrl: { type: String, required: true, unique: true, index: true },
  hitCount: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
  title: { type: String, default: null },
  password: { type: String, default: null }, // salted SHA-256 hash
  expirationDate: { type: Date, default: null },
  lastAccessedAt: { type: Date, default: null }
}
```
*Index: `{ shortUrl: 1, isActive: 1 }` for faster redirections.*

### 2. Click Analytics Schema (`ClickAnalytics`)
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
   BASE_URL=http://localhost:8000
   NODE_ENV=development
   IP_SALT=custom_unique_hash_salt
   ```
3. Start the application:
   - **Development**: `npm run dev` (starts nodemon auto-restart)
   - **Production**: `npm start` (starts simple node server)

---

## API Endpoints List

### URL Management
- `POST /api/url/shorten` - Shorten a URL. Supported inputs: `originalUrl` (required), `customAlias`, `expirationDate`, `title`, and `password`.
- `PUT /api/url/:shortCode` - Update destination URL, active status, expiration date, title, or set/clear password.
- `DELETE /api/url/:shortCode` - Deletes the link mapping and cleans up all associated visitor logs.
- `POST /api/url/batch` - Fetch up-to-date click counts and active states for a list of shortcodes. Used during frontend load.

### Verification & Redirection
- `GET /:shortCode` - Redirection redirect gateway. Performs checks:
  - If inactive/expired: Redirects to `/inactive` page.
  - If password-locked: Redirects to password gate page `/p/:shortCode`.
  - If open: Logs click details and redirects `302` to the destination URL.
- `POST /api/url/verify-password/:shortCode` - Validates the password, registers analytics, and returns the target original URL.

### Analytics
- `GET /api/url/analytics/:shortCode` - Fetches metric data for a short link:
  - Total clicks.
  - Browser distribution count.
  - Device distribution count (e.g. Mobile, Desktop).
  - Operating System shares.
  - Referrer domains.
  - 30-day daily click volumes.
