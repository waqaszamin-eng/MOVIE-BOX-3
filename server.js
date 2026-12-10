const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
if (!ADMIN_PASSWORD) {
  console.error('Set ADMIN_PASSWORD before starting Movie Box 3.');
  process.exit(1);
}
const ROOT = __dirname;
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(ROOT, 'uploads');
const DATA_DIR = process.env.DATA_DIR || path.join(ROOT, 'data');
const DB_FILE = path.join(DATA_DIR, 'movies.json');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });
fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, '[]');

app.use(express.json());
app.use(express.static(path.join(ROOT, 'public')));
app.use('/uploads', express.static(UPLOAD_DIR, { acceptRanges: true, maxAge: '1h' }));

function readMovies() {
  try { return JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); } catch { return []; }
}
function saveMovies(movies) { fs.writeFileSync(DB_FILE, JSON.stringify(movies, null, 2)); }
function adminOnly(req, res, next) {
  const token = req.headers['x-admin-password'];
  if (!token || token !== ADMIN_PASSWORD) return res.status(401).json({ error: 'Incorrect admin password.' });
  next();
}
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, '');
    cb(null, `${Date.now()}-${crypto.randomBytes(5).toString('hex')}${ext}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 * 1024, files: 2 },
  fileFilter: (req, file, cb) => {
    const isVideo = file.fieldname === 'video' && /\\.(mp4|webm|ogg|mov|m4v)$/i.test(file.originalname);
    const isPoster = file.fieldname === 'poster' && /\\.(jpg|jpeg|png|webp)$/i.test(file.originalname);
    if (isVideo || isPoster) cb(null, true); else cb(new Error('Use a video file (MP4, WebM, MOV) and poster image (JPG, PNG, WebP).'));
  }
});

app.get('/api/movies', (req, res) => {
  const q = String(req.query.q || '').toLowerCase();
  const movies = readMovies().filter(m => !q || `${m.title} ${m.category} ${m.description}`.toLowerCase().includes(q));
  res.json(movies.sort((a,b) => b.createdAt - a.createdAt));
});
app.post('/api/movies', adminOnly, (req, res, next) => {
  upload.fields([{ name: 'video', maxCount: 1 }, { name: 'poster', maxCount: 1 }])(req, res, err => {
    if (err) return res.status(400).json({ error: err.message });
    try {
      const video = req.files?.video?.[0];
      const poster = req.files?.poster?.[0];
      const title = String(req.body.title || '').trim();
      if (!video || !title) {
        for (const f of [video, poster]) if (f) fs.unlinkSync(f.path);
        return res.status(400).json({ error: 'Movie title and video file are required.' });
      }
      const movie = {
        id: crypto.randomUUID(), title,
        category: String(req.body.category || 'Other').trim().slice(0, 40),
        year: String(req.body.year || '').trim().slice(0, 4),
        description: String(req.body.description || '').trim().slice(0, 1000),
        videoUrl: `/uploads/${video.filename}`,
        posterUrl: poster ? `/uploads/${poster.filename}` : '',
        createdAt: Date.now()
      };
      const movies = readMovies(); movies.push(movie); saveMovies(movies);
      res.status(201).json(movie);
    } catch (e) { next(e); }
  });
});
app.delete('/api/movies/:id', adminOnly, (req, res) => {
  const movies = readMovies();
  const movie = movies.find(m => m.id === req.params.id);
  if (!movie) return res.status(404).json({ error: 'Movie not found.' });
  for (const url of [movie.videoUrl, movie.posterUrl]) {
    if (url) { const file = path.join(UPLOAD_DIR, path.basename(url)); if (fs.existsSync(file)) fs.unlinkSync(file); }
  }
  saveMovies(movies.filter(m => m.id !== movie.id));
  res.json({ ok: true });
});
app.get('*', (req, res) => res.sendFile(path.join(ROOT, 'public', 'index.html')));
app.use((err, req, res, next) => { console.error(err); res.status(500).json({ error: 'Server error.' }); });
app.listen(PORT, () => console.log(`Movie Box 3 running on port ${PORT}`));
