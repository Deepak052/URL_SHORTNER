# Trimly - Production Ready URL Shortener

Trimly is a feature-rich, high-performance URL shortener application engineered with a clean **feature-based React/Redux frontend** and a robust **Node/Express/MongoDB backend**. The project features advanced options such as custom aliases, date expirations, access password protection, custom titles, and real-time visitor analytics.

---

## Key Features

- **Custom Link Titles**: Tag your shortened links with descriptive metadata for organized dashboards and campaign tracking.
- **Custom Short Aliases**: Choose personalized, readable short codes (e.g. `/promo-2026`) instead of randomly generated hashes.
- **Expiration Dates**: Configure links to self-deactivate after a specified date and time.
- **Access Password Protection**: Lock redirects behind a secure password gate. Passwords are salted and hashed on the server using Node's native `crypto` module.
- **Dynamic 30-Day Clicks Timeline**: A responsive, pure SVG area chart plotting peak traffic and daily click metrics over the past 30 days.
- **Sync Startup Optimization**: On dashboard load, the client polls active states and clicks for all user links stored in local storage in a single batch query.
- **Visitor Metrics Tracking**: Aggregates visitor distribution parameters including Referrers, Browsers, and Devices (Desktop vs Mobile).
- **IP-Based Rate Limiting**: Protects shortening, deletion, and redirect endpoints using `express-rate-limit` to prevent denial-of-service and bruteforce operations.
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
  │   │   ├── urlModel.js         # Mongoose schema for shortcodes, titles, and password hashes
  │   │   └── analyticsModel.js   # Mongoose schema for visitor clicks log
  │   │
  │   ├── controllers/
  │   │   └── urlController.js    # Express route request handlers
  │   │
  │   ├── services/
  │   │   ├── urlService.js       # Business logic (hashing, nanoid generation, DB filters)
  │   │   └── cacheService.js     # Redirection local cache logic
  │   │
  │   ├── middleware/
  │   │   ├── rateLimiter.js      # API call frequency controls
  │   │   └── errorHandler.js     # Centralized app error handling
  │   │
  │   └── utils/
  │       ├── generateShortCode.js # Nanoid shortcode builder
  │       └── urlValidator.js     # URL sanitization and regex validation
  │
  ├── index.js                    # Server startup script and built frontend static hosting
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
  │       └── Modal.jsx           # Center popups with viewport locks
  │
  ├── features/
  │   ├── urls/                   # Link Directory Feature
  │   │   ├── components/
  │   │   │   ├── UrlForm.jsx       # Shortening form with Advanced Settings drawer
  │   │   │   ├── UrlItem.jsx       # Single list entry displaying badges and action buttons
  │   │   │   ├── UrlList.jsx       # tabbed filters container
  │   │   │   └── UrlEditModal.jsx  # Edit destination, title, expiration, and password locks
  │   │   └── urlSlice.js         # URL Redux async thunks and mutations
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
  │   └── PasswordPage.jsx        # Lock prompt screen for password-protected links
  │   └── InactivePage.jsx        # Error details screen for dead or disabled links
  │
  ├── store/
  │   └── store.js                # Combined Redux Toolkit store configurations
  │
  ├── App.jsx                     # Router mappings
  └── main.jsx                    # Core DOM mounting
```

---

## Setup & Run Guide

### Prerequisites
- Node.js (v18+)
- MongoDB (Local instance or MongoDB Atlas Connection string)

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
   BASE_URL=http://localhost:8000
   NODE_ENV=development
   IP_SALT=custom_unique_hash_salt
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
3. Start the Vite hot-reloading dev server:
   ```bash
   npm run dev
   ```
   *The client will run on `http://localhost:5173`. Any requests directed to `/api/*` are automatically proxied to the backend running on port 8000.*

### 3. Production Deployment Build
To package and serve the full application locally from the single backend port:
1. Compile the frontend production bundle:
   ```bash
   cd frontend
   npm run build
   ```
   *This generates a compiled distribution folder in `/frontend/dist`.*
2. Start the backend production server:
   ```bash
   cd ../backend
   NODE_ENV=production npm start
   ```
   *Navigate to `http://localhost:8000` in your browser. The backend will statically host the frontend files and handle the routing and redirects.*

---

## Backend API Specification

All API endpoints return standard JSON responses:
```json
{
  "success": true,
  "message": "Action description",
  "data": { ... }
}
```

### 1. Shorten URL
- **Endpoint**: `POST /api/url/shorten`
- **Rate Limit**: 100 requests / minute
- **Body Parameters**:
  | Parameter | Type | Required | Description |
  | :--- | :--- | :--- | :--- |
  | `originalUrl` | String | Yes | The long URL destination |
  | `customAlias` | String | No | Custom code segment (3-30 chars, alphanumeric/hyphens) |
  | `expirationDate` | DateString | No | ISO datetime indicating link self-destruction |
  | `title` | String | No | Custom display label |
  | `password` | String | No | Password required for client redirect |

### 2. Update URL Details
- **Endpoint**: `PUT /api/url/:shortCode`
- **Rate Limit**: 100 requests / minute
- **Body Parameters**:
  | Parameter | Type | Required | Description |
  | :--- | :--- | :--- | :--- |
  | `originalUrl` | String | No | Modify link destination |
  | `expirationDate` | DateString/Null| No | Update or clear (`null`) expiration date |
  | `isActive` | Boolean | No | Toggle redirect availability |
  | `title` | String | No | Update display label |
  | `password` | String/Null | No | Change or clear (`null`) password restriction |

### 3. Delete URL
- **Endpoint**: `DELETE /api/url/:shortCode`
- **Rate Limit**: 100 requests / minute

### 4. Fetch Link Analytics
- **Endpoint**: `GET /api/url/analytics/:shortCode`
- **Rate Limit**: 100 requests / minute
- **Returns**: Contains aggregated metrics arrays for operating systems, browsers, referrers, device models, and date click timeline logs.

### 5. Startup Batch Sync
- **Endpoint**: `POST /api/url/batch`
- **Rate Limit**: 100 requests / minute
- **Body Parameters**:
  ```json
  {
    "shortCodes": ["alias1", "code2", "promo3"]
  }
  ```
- **Returns**: Lists current status, titles, click counts, password protection, and expiration parameters for all requested codes.

### 6. Verify Lock Password
- **Endpoint**: `POST /api/url/verify-password/:shortCode`
- **Rate Limit**: 100 requests / minute
- **Body Parameters**:
  ```json
  {
    "password": "user_entered_password"
  }
  ```
- **Returns**: Validates entry. On match, registers redirect analytics and returns target `originalUrl` to the client.
