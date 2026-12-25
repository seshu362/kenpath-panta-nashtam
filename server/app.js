import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cookieParser from 'cookie-parser';
import { rateLimit } from 'express-rate-limit';
import { login, logout, me, mustLogin } from './auth.js';
import applications from './applications.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const clientFolder = path.join(here, '..', 'client', 'dist');

const app = express();
app.set('trust proxy', 1); // Render runs the app behind one proxy
app.use(express.json({ limit: '3mb' })); // photos are sent as text inside JSON
app.use(cookieParser());

// Stops someone from guessing passwords again and again
const loginLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  skipSuccessfulRequests: true,
  message: { error: 'too_many_tries' },
});

app.post('/api/login', loginLimit, login);
app.post('/api/logout', logout);
// This is a demo with made-up data, so the login page shows the password. Remove this for real use.
app.get('/api/demo-login', (req, res) => res.json({ password: process.env.DEMO_PASSWORD }));
app.get('/api/me', mustLogin, me);
app.use('/api/applications', mustLogin, applications);
app.use('/api', (req, res) => res.status(404).json({ error: 'not_found' }));

// The React app
app.use(express.static(clientFolder));
app.use((req, res) => res.sendFile(path.join(clientFolder, 'index.html')));

app.use((err, req, res, next) => {
  if (err.status === 413) return res.status(413).json({ error: 'photo_too_big' });
  if (err.status === 400) return res.status(400).json({ error: 'server_error' });
  console.log(err);
  res.status(500).json({ error: 'server_error' });
});

export default app;
