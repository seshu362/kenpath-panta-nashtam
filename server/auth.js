import crypto from 'crypto';
import { query } from './db.js';

const SESSION_DAYS = 7;

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return salt + ':' + hash;
}

function checkPassword(password, saved) {
  const [salt, hash] = saved.split(':');
  const newHash = crypto.scryptSync(password, salt, 64);
  return crypto.timingSafeEqual(newHash, Buffer.from(hash, 'hex'));
}

// Don't send the password hash to the browser
function publicUser(user) {
  return { name_te: user.name_te, name_en: user.name_en, role: user.role, village_en: user.village_en };
}

export async function login(req, res) {
  const { username, password } = req.body || {};
  if (typeof username !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ error: 'wrong_login' });
  }

  const users = await query('SELECT * FROM users WHERE username = $1', [username.trim().toLowerCase()]);
  if (users.length === 0 || !checkPassword(password, users[0].password_hash)) {
    return res.status(401).json({ error: 'wrong_login' });
  }

  const token = crypto.randomBytes(32).toString('hex');
  const maxAge = SESSION_DAYS * 24 * 60 * 60 * 1000;
  await query('INSERT INTO sessions (token, user_id, expires_at) VALUES ($1, $2, $3)', [
    token,
    users[0].id,
    new Date(Date.now() + maxAge),
  ]);

  res.cookie('session', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge,
  });
  res.json(publicUser(users[0]));
}

export async function logout(req, res) {
  await query('DELETE FROM sessions WHERE token = $1', [req.cookies.session || '']);
  res.clearCookie('session');
  res.json({ ok: true });
}

export async function mustLogin(req, res, next) {
  const users = await query(
    `SELECT users.* FROM sessions
     JOIN users ON users.id = sessions.user_id
     WHERE sessions.token = $1 AND sessions.expires_at > now()`,
    [req.cookies.session || '']
  );
  if (users.length === 0) return res.status(401).json({ error: 'login_needed' });
  req.user = users[0];
  next();
}

export function me(req, res) {
  res.json(publicUser(req.user));
}
