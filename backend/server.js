import 'dotenv/config';
import cors from 'cors';
import express from 'express';

const app = express();
const PORT = Number(process.env.PORT) || 5000;

const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Allow server-to-server, curl, or configured frontend origins (Vercel + localhost)
      if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '2mb' }));

app.get('/', (_req, res) => {
  res.json({
    service: 'ChatSphere Backend API',
    status: 'running',
    health: '/health',
  });
});

app.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'chatsphere-backend',
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/status', (_req, res) => {
  const supabaseUrl =
    process.env.SUPABASE_URL || 'https://barhbcbdsqhrvrkbuaon.supabase.co';
  res.status(200).json({
    status: 'ok',
    supabaseUrl,
    supabaseConfigured: Boolean(supabaseUrl),
    timestamp: new Date().toISOString(),
  });
});

app.use((err, _req, res, _next) => {
  const status = err.message?.includes('CORS') ? 403 : 500;
  res.status(status).json({ error: err.message || 'Internal server error' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`ChatSphere backend listening on port ${PORT}`);
});
