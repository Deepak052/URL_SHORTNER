# Trimly - Production Deployment Guide

This guide describes how to deploy Trimly to production with the **Node.js/Express backend** on Render (`https://trimly-api-hs38.onrender.com`), the **Vite/React frontend** on Netlify (`https://trimlyshortner.netlify.app`), and **MongoDB Atlas**.

---

## Step 1: Database Setup (MongoDB Atlas)
1. Create a cluster on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Under **Network Access**, allow `0.0.0.0/0` (Render uses dynamic outbound IPs).
3. Under **Database Access**, create a read/write user and copy your connection string:
   ```text
   mongodb+srv://<username>:<password>@cluster.mongodb.net/trimly?retryWrites=true&w=majority
   ```

---

## Step 2: Backend Deployment (Render)
1. Create a **Web Service** on [Render](https://render.com/) connected to this repository.
2. Configure:
   - **Root Directory**: `backend`
   - **Build Command**: `npm install`
   - **Start Command**: `node index.js`
   - **Health Check Path**: `/api/health`
3. Set Environment Variables (see [backend/.env.example](backend/.env.example)):
   - `NODE_ENV`: `production`
   - `PORT`: `10000`
   - `MONGO_URL`: Your MongoDB Atlas connection string
   - `JWT_SECRET`: Long random signing secret
   - `IP_SALT`: Long random hashing salt
   - `BASE_URL`: `https://trimly-api-hs38.onrender.com` *(or your own short custom domain like `https://trm.ly` — see below)*
   - `SHORT_CODE_LENGTH`: `4` *(default; auto-expands to 5/6+ on collision)*
   - `FRONTEND_URL`: `https://trimlyshortner.netlify.app`
   - `CORS_ORIGINS`: *(optional)* comma-separated extra allowed origins
   - `GOOGLE_CLIENT_ID`: *(optional)* Google OAuth Client ID

---

## Step 3: Frontend Deployment (Netlify)
1. Import the repository into [Netlify](https://www.netlify.com/).
2. Configure:
   - **Base Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Publish Directory**: `dist`
3. Proxy & SPA routing are pre-configured in both [frontend/public/_redirects](frontend/public/_redirects) and [frontend/netlify.toml](frontend/netlify.toml) to proxy `/api/*` directly to `https://trimly-api-hs38.onrender.com/api/:splat`.
4. Optional Environment Variables (see [frontend/.env.example](frontend/.env.example)):
   - `VITE_API_URL`: Leave unset when using Netlify's `/api/*` proxy, or set to `https://trimly-api-hs38.onrender.com` for direct cross-origin requests.
   - `VITE_GOOGLE_CLIENT_ID`: Your Google OAuth Client ID.
5. In Google Cloud Console (if using Google Sign-In), add your Netlify URL to **Authorized JavaScript origins**.

---

## Custom Short Domain (Bitly-style URLs)
The shortest part you control in code is the short code (`4` characters by default, e.g. `/a9K2`). To remove the long `trimly-api-hs38.onrender.com` hostname:
1. Buy or pick a short domain or subdomain (e.g. `trm.ly` or `go.yoursite.com`).
2. Add it in **Render → `trimly-api` → Settings → Custom Domains** and follow the DNS instructions.
3. Set `BASE_URL=https://trm.ly` in **Render → Environment** (no trailing slash). Every new link generated will look like `https://trm.ly/a9K2`.

---

## Key Features & API Endpoints
- **Health**: `GET /api/health`
- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/google`, `POST /api/auth/logout`, `GET /api/auth/me`, `PUT /api/auth/profile`
- **URLs**: `POST /api/url/shorten`, `POST /api/url/bulk-shorten`, `GET /api/url/check-alias/:alias`, `GET /api/url/preview/:shortCode`, `GET /api/url/info/:shortCode`, `GET /api/url/stats/overview`, `GET /api/url/my-links`, `POST /api/url/batch`, `GET /api/url/analytics/:shortCode`, `POST /api/url/verify-password/:shortCode`, `PUT /api/url/:shortCode`, `DELETE /api/url/:shortCode`
- **Link-in-Bio Collections**: `GET /api/collections`, `POST /api/collections`, `PUT /api/collections/:id`, `DELETE /api/collections/:id`, `GET /api/collections/public/:slug`
- **Short URL Redirects**: `GET /:shortCode` (supports 301/302, expiration, max clicks, password lock, and anonymized click analytics)

> **Authentication note:** Auth uses both `HttpOnly` cookies (`SameSite=None; Secure` in production) and an `Authorization: Bearer <token>` fallback so sessions work reliably across all browsers.
