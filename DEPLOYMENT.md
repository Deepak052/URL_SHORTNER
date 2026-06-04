# Trimly - Production Deployment Guide

This guide provides step-by-step instructions for deploying Trimly to production: the **Node.js/Express backend** on Render, the **Vite/React frontend** on Netlify, and the **MongoDB database** on MongoDB Atlas.

---

## Prerequisites
- A GitHub repository containing the Trimly codebase.
- A [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) account.
- A [Render](https://render.com/) account.
- A [Netlify](https://www.netlify.com/) account.
- A Google Cloud Console project with OAuth credentials configured.

---

## Step 1: Database Setup (MongoDB Atlas)
1. Log in to **MongoDB Atlas** and create a new database cluster.
2. Under **Network Access**, add a rule to allow connections from anywhere (`0.0.0.0/0`) since hosting platforms like Render use dynamic IP addresses.
3. Under **Database Access**, create a database user with read and write permissions. Note the username and password.
4. Click **Connect** -> **Drivers** -> Copy the connection string. Replace `<password>` with your database user's password:
   ```text
   mongodb+srv://<username>:<password>@cluster.mongodb.net/trimly?retryWrites=true&w=majority
   ```

---

## Step 2: Backend Deployment (Render)
Express backend hosts the API endpoints and processes the redirections.

1. Log in to **Render** and click **New +** -> **Web Service**.
2. Connect your GitHub repository.
3. Set the following configuration parameters:
   * **Name**: `trimly-api` (or custom name)
   * **Runtime**: `Node`
   * **Root Directory**: `backend`
   * **Build Command**: `npm install`
   * **Start Command**: `node index.js`
4. Under **Advanced**, click **Add Environment Variable** and add the following keys:
   * `NODE_ENV`: `production`
   * `PORT`: `10000` (Render's internal port mapping)
   * `MONGO_URL`: *Your MongoDB Atlas connection string from Step 1*
   * `JWT_SECRET`: *A secure random string (e.g. `your-long-secure-signing-key`)*
   * `IP_SALT`: *A secure random string (e.g. `your-ip-anonymization-salt`)*
   * `GOOGLE_CLIENT_ID`: *Your Google OAuth Client ID*
5. Click **Create Web Service**.
6. Once the build succeeds and the service is live, copy the service URL (e.g. `https://trimly-api.onrender.com`).

---

## Step 3: Frontend Deployment (Netlify)
Vite/React client is statically hosted on Netlify.

1. Log in to **Netlify** and click **Add new site** -> **Import an existing project**.
2. Connect your GitHub repository.
3. Set the following build and deploy settings:
   * **Base Directory**: `frontend`
   * **Build Command**: `npm run build`
   * **Publish Directory**: `dist`
4. Click **Add Environment Variable** and configure the client-side variable:
   * `VITE_GOOGLE_CLIENT_ID`: *Your Google OAuth Client ID*
5. **SPA Redirect Rules**:
   * The project has a `_redirects` file pre-configured under `frontend/public/_redirects`. During compilation, Vite copies this file directly into the `/dist` root folder. 
   * This handles SPA routes on refresh (e.g., redirecting `/p/:shortCode` back to `index.html` client-side).
6. **Cross-Origin API Redirection (Proxying)**:
   * To direct all client `/api/*` fetch queries from Netlify to your Render backend without CORS blocks, add a proxy mapping to the top of the [frontend/public/_redirects](frontend/public/_redirects) file:
     ```text
     /api/*  https://your-render-url.onrender.com/api/:splat  200
     /*      /index.html                                     200
     ```
     *(Replace `https://your-render-url.onrender.com` with the actual Render service URL copied from Step 2)*.
7. Click **Deploy site**.
8. Once live, open your Netlify site URL. Go to your Google Cloud Console and ensure your live Netlify site URL (e.g. `https://trimly.netlify.app`) is added to the **Authorized JavaScript origins** for your OAuth Client ID.
