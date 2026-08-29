import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { connectDB } from './db.js';
import { seedIfEmpty } from './seed.js';
import authRoutes from './routes/auth.js';
import flightRoutes from './routes/flights.js';
import bookingRoutes from './routes/bookings.js';
import adminRoutes from './routes/admin.js';
import staffRoutes from './routes/staff.js';
import aiRoutes from './routes/ai.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;

async function main() {
  await connectDB();
  await seedIfEmpty();

  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'AeroReserve API', time: new Date() }));
  app.use('/api/auth', authRoutes);
  app.use('/api', flightRoutes);
  app.use('/api', bookingRoutes);
  app.use('/api/admin', adminRoutes);
  app.use((req, res, next) => {
  console.log(req.method, req.originalUrl);
  next();
});
  app.use('/api', staffRoutes);
  app.use('/api/ai', aiRoutes);

  app.use('/api', (_req, res) => res.status(404).json({ error: 'API route not found' }));

  // Serve the built frontend (production / preview mode)
  const dist = path.join(__dirname, '..', 'dist');
  if (fs.existsSync(dist)) {
    app.use(express.static(dist));
    app.get(/^(?!\/api\/).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));
  }

  app.listen(PORT, () => console.log(`AeroReserve server running on http://localhost:${PORT}`));
}

main().catch((e) => {
  console.error('Fatal startup error:', e);
  process.exit(1);
});
