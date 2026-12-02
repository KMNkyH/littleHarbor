const express = require('express');
const Database = require('better-sqlite3');
const crypto = require('node:crypto');
const path = require('node:path');

const app = express();
app.use(express.json({ limit: '20kb' }));
app.use(express.static(path.join(__dirname, 'public')));

const db = new Database(process.env.DB_PATH || path.join(__dirname, 'family.sqlite'));
db.pragma('journal_mode = WAL');
db.exec(`CREATE TABLE IF NOT EXISTS rooms (code TEXT PRIMARY KEY, created_at TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS checkins (
    id TEXT PRIMARY KEY, room_code TEXT NOT NULL, author TEXT NOT NULL, author_key TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('parent','child')), feeling TEXT NOT NULL,
    answer TEXT NOT NULL, shared INTEGER NOT NULL DEFAULT 1,
    day TEXT NOT NULL, created_at TEXT NOT NULL,
    FOREIGN KEY(room_code) REFERENCES rooms(code)
  );`);

const prompts = [
  'What is one little thing that made you smile today?',
  'When did you feel most like yourself today?',
  'What is something you wish your family knew about your day?',
  'What helped you when something felt tricky today?',
  'If your day had a color, what would it be and why?',
  'What is one thing you are looking forward to?',
  'What is something kind you did for yourself today?'
];
const today = () => new Date().toISOString().slice(0, 10);
const promptForToday = () => prompts[Math.floor(Date.now() / 86400000) % prompts.length];

app.get('/api/today', (_req, res) => res.json({ day: today(), prompt: promptForToday() }));

app.post('/api/rooms', (_req, res) => {
  let code;
  do { code = crypto.randomBytes(4).toString('hex').toUpperCase(); }
  while (db.prepare('SELECT 1 FROM rooms WHERE code = ?').get(code));
  db.prepare('INSERT INTO rooms (code, created_at) VALUES (?, ?)').run(code, new Date().toISOString());
  res.status(201).json({ code });
});

app.get('/api/checkins', (req, res) => {
  const { code, role, authorKey } = req.query;
  if (!code || !db.prepare('SELECT 1 FROM rooms WHERE code = ?').get(String(code).toUpperCase()))
    return res.status(404).json({ error: 'That family space could not be found.' });
  const rows = db.prepare(`SELECT id, author, role, feeling, answer, shared, day, created_at
    FROM checkins WHERE room_code = ? AND day = ?
    AND (shared = 1 OR author_key = ?) ORDER BY created_at DESC`)
    .all(String(code).toUpperCase(), today(), String(authorKey || ''));
  res.json({ checkins: rows, role: role === 'parent' ? 'parent' : 'child' });
});

app.post('/api/checkins', (req, res) => {
  const { code, author, authorKey, role, feeling, answer, shared } = req.body || {};
  const safeCode = String(code || '').toUpperCase();
  if (!db.prepare('SELECT 1 FROM rooms WHERE code = ?').get(safeCode))
    return res.status(404).json({ error: 'That family space could not be found.' });
  if (!author || String(author).length > 40 || !/^[a-f0-9-]{36}$/i.test(authorKey || '') || !['parent','child'].includes(role) ||
      !['Great','Good','Okay','Hard','Not sure'].includes(feeling) ||
      typeof answer !== 'string' || answer.length > 1000)
    return res.status(400).json({ error: 'Please check your name and reflection, then try again.' });
  const entry = { id: crypto.randomUUID(), room_code: safeCode, author: String(author).trim(), author_key: authorKey, role,
    feeling, answer: answer.trim(), shared: shared ? 1 : 0, day: today(), created_at: new Date().toISOString() };
  db.prepare(`INSERT INTO checkins (id, room_code, author, author_key, role, feeling, answer, shared, day, created_at)
    VALUES (@id, @room_code, @author, @author_key, @role, @feeling, @answer, @shared, @day, @created_at)`).run(entry);
  res.status(201).json({ ok: true });
});

const port = process.env.PORT || 3000;
app.listen(port, '0.0.0.0', () => console.log(`Little Harbor listening on ${port}`));
