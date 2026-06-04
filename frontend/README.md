# Trimly Frontend - React & Redux UI Documentation

The client dashboard of Trimly is designed as a single-page application built on **React 19**, **Redux Toolkit**, and styled using **Tailwind CSS v4**'s utility framework. The frontend is organized into a modular **Feature-Based Architecture** to keep the project clean, scalable, and easy to maintain.

---

## Folder Architecture

The codebase is split into shared layouts and specialized feature buckets:

```
src/
  ├── components/
  │   └── common/             # Reusable pure UI elements
  │       ├── Alert.jsx       # Floating error and validation banners
  │       ├── Button.jsx      # Glowing primary/secondary buttons with spin loaders
  │       ├── Input.jsx       # Input fields supporting show/hide password buttons
  │       ├── Modal.jsx       # Centered popups with viewport locks
  │       └── Toast.jsx       # Custom stacked floating toast notification alert
  │
  ├── context/
  │   └── NotificationContext.jsx # Toast Provider Context exposing showNotification
  │
  ├── features/
  │   ├── auth/               # User Authentication Feature
  │   │   ├── components/
  │   │   │   ├── LoginModal.jsx  # Credentials form & Google GIS capsule button
  │   │   │   └── SignupModal.jsx # Register credentials form
  │   │   └── authSlice.js        # Auth session slice and checkSession thunks
  │   │
  │   ├── urls/               # Link Directory Feature
  │   │   ├── components/
  │   │   │   ├── UrlForm.jsx       # Shortening form with premium blur lock overlays
  │   │   │   ├── UrlItem.jsx       # Link row for action buttons & QR studio button
  │   │   │   ├── UrlList.jsx       # Tabbed filter list with Sync indicators
  │   │   │   ├── UrlEditModal.jsx  # Edit destination, title, expiration, and password locks
  │   │   │   └── QRStudioModal.jsx # Color picker customization modal
  │   │   └── urlSlice.js         # Redux Async Thunks (create, update, delete, sync)
  │   │
  │   └── analytics/          # Metrics Dashboard Feature
  │       ├── components/
  │       │   ├── AnalyticsPanel.jsx # Side panel for Link metrics details
  │       │   ├── ClicksTimeline.jsx # Custom SVG Area Chart for daily hits
  │       │   ├── MetricCard.jsx     # Numerical summary widgets
  │       │   └── StatBar.jsx        # Glassmorphic progress bars
  │       └── analyticsSlice.js      # Fetch analytics Redux actions
  │
  ├── pages/
  │   ├── DashboardPage.jsx   # Primary directory grid view
  │   ├── PasswordPage.jsx    # Glassmorphic lock screen prompt
  │   └── InactivePage.jsx    # Dead/Expired link information panel
  │
  ├── store/
  │   └── store.js            # Combined Redux Toolkit store configurations
  │
  ├── App.jsx                 # Global context provider & Routing mappings
  └── main.jsx                # DOM mounting entry point
```

---

## State Management (Redux)

### 1. `urlSlice.js`
- **Initial State**: Loads the user's previously generated links array from `localStorage` (only when logged out).
- **Session Privacy Integration**: 
  - If logged in, `localStorage` is completely cleared (`localStorage.removeItem("shortened_links")`) to prevent account data leakage.
  - On login, any temporary local links are automatically synced/adopted into the database profile, and the local cache is cleared.
  - On logout, the Redux store is fully reset and browser cache is cleared.
- **Thunks**:
  - `shortenUrl`: Calls the backend API and prepends the new link to the directory list.
  - `updateUrl`: Updates fields (title, URL, active state, expiration, password).
  - `deleteUrl`: Deletes the item locally and sends a request to clean up server data.
  - `fetchBatchUrls`: Synchronizes clicks count and active states for a batch of shortcodes.
  - `fetchMyLinks`: Loads all links associated with the logged-in user profile from the database.

### 2. `authSlice.js`
- Tracks the currently logged-in user context.
- Handles registration, credentials login, Google Login credential verification, checking session state, and secure logout.

---

## Key Custom Features

### 1. Freemium Blur Lock
- For guest users, the QR Code images in both the shortening result card and the QR Studio modal are rendered with a **CSS blur filter** (`blur-[4px]` and `blur-[6px]`) and overlayed with a **pulsing Lock icon**, making them unscannable and unscreenshottable.
- Clicking the locked QR code or attempting to download/share it immediately triggers a sliding premium toast notification and opens the Sign In modal.

### 2. QR Code Studio (`QRStudioModal.jsx`)
- Premium users can open the QR Studio Modal to view the QR Code, select from a palette of custom branding colors (Indigo, Emerald, Rose, Amber, Sky Blue), download the QR, or share it via the native share sheet.

### 3. Global Notification Provider
- An in-house global notification hook (`useNotification`) managing multiple stacked slide-in toast notifications. Provides styled indicators for success, warning, info, and custom premium-exclusive warnings with actions (e.g. "Sign In Now").

---

## Setup & Run Guide

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure `.env`:
   ```env
   VITE_GOOGLE_CLIENT_ID=your_google_oauth_client_id
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
   *The server runs on `http://localhost:5173`. General APIs point to `/api/*` and are proxied to port 8000 via Vite's proxy configurations.*
4. Build the production bundle:
   ```bash
   npm run build
   ```
   *Compiles the frontend assets into `/frontend/dist`. Also generates `/dist/_redirects` which handles client-side SPA routing redirection on Netlify.*

---

## Deployment Guide

For detailed step-by-step instructions on deploying the frontend to production, please refer to the main [DEPLOYMENT.md](../DEPLOYMENT.md) guide in the repository root.
