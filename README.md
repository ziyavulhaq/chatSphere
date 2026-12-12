# ChatSphere — Full-Stack Social Messaging & Discovery Platform

ChatSphere combines real-time 1-to-1 and group messaging, 24-hour ephemeral stories, an Instagram-style social feed, vertical reels, creator discovery, live notifications, and privacy controls in a deep-violet glassmorphic interface.

## Tech Stack
- **Frontend**: React 18, Vite, Tailwind CSS, Lucide React, Framer Motion, React Router
- **Backend**: Supabase (Authentication, PostgreSQL, Realtime, Storage, Row-Level Security)
- **Deployment**: Vercel (`vercel.json` SPA rewrites included)

## Setup & Supabase Configuration

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Create a free Supabase project** at [supabase.com](https://supabase.com).

3. **Run the SQL migrations** in the Supabase SQL Editor in order:
   - `supabase/migrations/001_initial_schema.sql` (18 core tables + triggers + indexes)
   - `supabase/migrations/002_rls_and_realtime.sql` (RLS policies, atomic RPCs, Realtime publication)
   - `supabase/migrations/003_storage_buckets.sql` (Media buckets & storage RLS)

4. **Configure environment variables**:
   Copy `.env.example` to `.env` and fill in your Supabase URL and anon public key:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-public-key
   VITE_APP_URL=http://localhost:5173
   ```

5. **Run locally**:
   ```bash
   npm run dev
   ```

6. **Build for production**:
   ```bash
   npm run build
   ```
