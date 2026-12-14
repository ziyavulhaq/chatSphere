# ChatSphere — Full-Stack Social Messaging & Discovery Platform

ChatSphere is organized into separate `frontend/` (React + Vite for **Vercel**) and `backend/` (Express API + Supabase SQL migrations for **Render**) directories.

## Repository Structure

```text
├── frontend/                  # React 18 + Vite + Tailwind CSS (Deploy to Vercel)
│   ├── public/
│   ├── src/
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   ├── vercel.json
│   └── vite.config.js
├── backend/                   # Node.js + Express API + Supabase Migrations (Deploy to Render)
│   ├── supabase/migrations/
│   │   ├── 001_initial_schema.sql
│   │   ├── 002_rls_and_realtime.sql
│   │   └── 003_storage_buckets.sql
│   ├── package.json
│   └── server.js
└── render.yaml                # Render Blueprint configuration
```

---

## Local Development

### 1. Frontend (`frontend/`)
```bash
cd frontend
npm install
npm run dev
```

### 2. Backend (`backend/`)
```bash
cd backend
npm install
npm run dev
```

---

## Deployment

### Host Frontend on Vercel
1. Import this GitHub repository in [Vercel](https://vercel.com).
2. Set **Root Directory** to `frontend`.
3. Vercel automatically detects Vite (`npm run build`, output `dist`, SPA rewrites via `frontend/vercel.json`).
4. Optional Environment Variables in Vercel:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_APP_URL` (your deployed `https://...vercel.app` URL)

### Host Backend on Render
1. Create a new **Web Service** on [Render](https://render.com) connected to this repository (or use `render.yaml`).
2. Set **Root Directory** to `backend`.
3. Set **Build Command** to `npm install` and **Start Command** to `npm start`.
4. Set **Health Check Path** to `/health`.
5. Add Environment Variable:
   - `CORS_ORIGIN` = your deployed Vercel URL (e.g., `https://chatsphere.vercel.app`)
