# Trimly Frontend - React & Redux UI Documentation

The client dashboard of Trimly is designed as a single-page application built on **React 19**, **Redite/Redux Toolkit**, and styled using **Tailwind CSS v4**'s utility framework. The frontend is organized into a modular **Feature-Based Architecture** to keep the project clean, scalable, and easy to maintain.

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
  │       └── Modal.jsx       # Centered popups with viewport locks
  │
  ├── features/
  │   ├── urls/               # Link Directory Feature
  │   │   ├── components/
  │   │   │   ├── UrlForm.jsx       # Main shortener layout with Options drawer
  │   │   │   ├── UrlItem.jsx       # Link list row for metrics and actions
  │   │   │   ├── UrlList.jsx       # Container coordinating tab filter logic
  │   │   │   └── UrlEditModal.jsx  # Edit destination, title, expiration, and password locks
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
  ├── App.jsx                 # Routing mappings
  └── main.jsx                # core mounting
```

---

## State Management (Redux)

### 1. `urlSlice.js`
- **Initial State**: Loads the user's previously generated links array from the browser's `localStorage` to allow instant, offline-first dashboard loads.
- **Thunks**:
  - `shortenUrl`: Calls the backend API and prepends the new link to the directory list.
  - `updateUrl`: Updates fields (title, URL, active state, expiration, password) and syncs local storage.
  - `deleteUrl`: Deletes the item locally and sends a request to clean up server data.
  - `fetchBatchUrls`: Executes on mount. Sends a list of local shortcodes to the server to synchronize click counts and active states. If a link has been deleted from the database in the meantime, it filters it out from the client's storage.

### 2. `analyticsSlice.js`
- Manages loading state and holds the visitor statistics payload for the currently selected short link.

---

## Key Custom Components

### 1. Clicks Timeline Chart (`ClicksTimeline.jsx`)
A lightweight, custom SVG-based Area Chart.
- Plots data coordinates on a `viewBox` dynamically, scaling vertical points relative to the peak clicks recorded over the last 30 days.
- Colored with rich purple-indigo gradients and features hover markers showing precise dates and counts.

### 2. Lock screen Prompt (`PasswordPage.jsx`)
A secure gateway page that mounts when visitors load a password-protected link:
- Collects the visitor's password.
- Submits it to `POST /api/url/verify-password/:shortCode`.
- On success, the API yields the destination URL and the browser relocates the visitor.

---

## Setup & Run Guide

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```
   *The server runs on `http://localhost:5173`. General APIs point to `/api/*` and are proxied to port 8000 via Vite's proxy configurations.*
3. Build the production build:
   ```bash
   npm run build
   ```
   *Compiles the frontend assets into `/frontend/dist` for direct hosting from the backend.*
