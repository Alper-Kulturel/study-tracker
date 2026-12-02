import express from 'express';
import cors from 'cors';
import compression from 'compression';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 8787);
const JWT_SECRET = process.env.JWT_SECRET || 'focus-local-dev-secret-change-me';
if (!process.env.JWT_SECRET) console.warn('⚠️ JWT_SECRET is not set — using a development secret.');
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

fs.mkdirSync(DATA_DIR, { recursive: true });

// Tiny JSON store — fine for a small private study app with a Railway volume.
let db = { users: [], states: {} };
try {
  if (fs.existsSync(DB_FILE)) db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
} catch (err) {
  console.error('Could not read database, starting empty:', err.message);
  db = { users: [], states: {} };
}
if (!Array.isArray(db.users)) db.users = [];
if (!db.states || typeof db.states !== 'object') db.states = {};

let writeChain = Promise.resolve();
function persist() {
  writeChain = writeChain.then(async () => {
    const tmp = `${DB_FILE}.${process.pid}.tmp`;
    await fs.promises.writeFile(tmp, JSON.stringify(db), 'utf8');
    await fs.promises.rename(tmp, DB_FILE);
  }).catch((err) => console.error('Database write failed:', err.message));
  return writeChain;
}

const app = express();
app.set('trust proxy', 1);
app.use(compression());
app.use(express.json({ limit: '256kb' }));
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

const allowedOrigins = new Set([
  'http://localhost:5173',
  'http://localhost:8787',
  'https://alper-kulturel.github.io',
  process.env.FRONTEND_URL
].filter(Boolean));

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    try {
      const host = new URL(origin).hostname;
      if (host === 'localhost' || host === '127.0.0.1') return callback(null, true);
    } catch { /* ignore */ }
    return callback(new Error('Not allowed by CORS'));
  }
}));

// Rate limit auth attempts by IP.
const attempts = new Map();
function authLimiter(req, res, next) {
  const key = String(req.headers['x-forwarded-for'] || req.ip || 'unknown').split(',')[0].trim();
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || now > entry.reset) {
    attempts.set(key, { count: 1, reset: now + 15 * 60 * 1000 });
    return next();
  }
  if (entry.count >= 20) {
    return res.status(429).json({ error: 'Too many attempts. Try again in a few minutes.' });
  }
  entry.count += 1;
  return next();
}

const isEmail = (v) => typeof v === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
const signToken = (user) => jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, { expiresIn: '30d' });

function auth(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return res.status(401).json({ error: 'Not signed in' });
  try {
    const decoded = jwt.verify(header.slice(7), JWT_SECRET);
    const user = db.users.find((u) => u.id === decoded.userId);
    if (!user) return res.status(401).json({ error: 'Account not found' });
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: 'Session expired. Please sign in again.' });
  }
}

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.post('/api/auth/signup', authLimiter, async (req, res) => {
  const { email, password } = req.body || {};
  if (!isEmail(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
  if (typeof password !== 'string' || password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters.' });
  }
  const normalized = email.trim().toLowerCase();
  if (db.users.some((u) => u.email === normalized)) {
    return res.status(409).json({ error: 'An account with that email already exists.' });
  }
  const hash = await bcrypt.hash(password, 12);
  const user = { id: `u_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`, email: normalized, passwordHash: hash, createdAt: new Date().toISOString() };
  db.users.push(user);
  db.states[user.id] = db.states[user.id] || { tasks: [], log: {}, settings: {} };
  await persist();
  res.status(201).json({ token: signToken(user), user: { id: user.id, email: user.email } });
});

app.post('/api/auth/login', authLimiter, async (req, res) => {
  const { email, password } = req.body || {};
  if (!isEmail(email) || typeof password !== 'string') {
    return res.status(400).json({ error: 'Email and password are required.' });
  }
  const user = db.users.find((u) => u.email === email.trim().toLowerCase());
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ error: 'Incorrect email or password.' });
  }
  res.json({ token: signToken(user), user: { id: user.id, email: user.email } });
});

app.get('/api/auth/me', auth, (req, res) => {
  res.json({ user: { id: req.user.id, email: req.user.email } });
});

app.get('/api/state', auth, (req, res) => {
  res.json({ state: db.states[req.user.id] || { tasks: [], log: {}, settings: {} } });
});

app.put('/api/state', auth, async (req, res) => {
  const state = req.body && req.body.state;
  if (!state || typeof state !== 'object') return res.status(400).json({ error: 'Invalid state.' });
  const serialized = JSON.stringify(state);
  if (serialized.length > 200_000) return res.status(413).json({ error: 'State is too large.' });
  db.states[req.user.id] = state;
  await persist();
  res.json({ ok: true });
});

// Serve the built frontend (same origin, so no CORS in production).
const dist = path.join(__dirname, '..', 'dist');
app.use('/assets', express.static(path.join(dist, 'assets'), { maxAge: '1y', immutable: true }));
app.use(express.static(dist, { maxAge: '1h', etag: true }));
app.use((req, res) => {
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.sendFile(path.join(dist, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Focus server running on http://localhost:${PORT}`);
  console.log(`Data file: ${DB_FILE}`);
});
