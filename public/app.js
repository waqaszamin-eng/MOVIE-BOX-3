const grid = document.getElementById('movieGrid');
const search = document.getElementById('search');
const count = document.getElementById('count');
const adminModal = document.getElementById('adminModal');
const playerModal = document.getElementById('playerModal');
let allMovies = [];

function escapeHtml(value='') { return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function renderMovies() {
  const q = search.value.trim().toLowerCase();
  const movies = allMovies.filter(m => `${m.title} ${m.category} ${m.description}`.toLowerCase().includes(q));
  count.textContent = `${movies.length} MOVIE${movies.length === 1 ? '' : 'S'}`;
  if (!movies.length) {
    grid.innerHTML = `<div class="empty">${q ? 'No movies match your search.' : 'No movies uploaded yet. Use Admin Upload to add your first movie.'}</div>`;
    return;
  }
  grid.innerHTML = movies.map(m => `<article class="movie-card" data-id="${escapeHtml(m.id)}"><div class="poster">${m.posterUrl ? `<img src="${escapeHtml(m.posterUrl)}" alt="${escapeHtml(m.title)} poster" loading="lazy">` : `<div class="poster-placeholder">MB3</div>`}<div class="play-overlay"><span>▶</span></div></div><h3>${escapeHtml(m.title)}</h3><div class="movie-meta">${escapeHtml(m.category || 'Other')}${m.year ? ` · ${escapeHtml(m.year)}` : ''}</div></article>`).join('');
  grid.querySelectorAll('.movie-card').forEach(card => card.addEventListener('click', () => playMovie(card.dataset.id)));
}
async function loadMovies() {
  try { const r = await fetch('/api/movies'); if (!r.ok) throw new Error(); allMovies = await r.json(); renderMovies(); }
  catch { grid.innerHTML = '<div class="empty">Could not load movies. Please refresh the page.</div>'; }
}
function playMovie(id) {
  const m = allMovies.find(x => x.id === id); if (!m) return;
  const player = document.getElementById('player');
  player.src = m.videoUrl; document.getElementById('playerTitle').textContent = m.title;
  document.getElementById('playerDescription').textContent = m.description || `${m.category || 'Movie'}${m.year ? ' · ' + m.year : ''}`;
  playerModal.classList.remove('hidden'); player.play().catch(() => {});
}
function closePlayer() { const p = document.getElementById('player'); p.pause(); p.removeAttribute('src'); p.load(); playerModal.classList.add('hidden'); }
search.addEventListener('input', renderMovies);
document.getElementById('adminOpen').addEventListener('click', () => adminModal.classList.remove('hidden'));
document.getElementById('adminClose').addEventListener('click', () => adminModal.classList.add('hidden'));
document.getElementById('playerClose').addEventListener('click', closePlayer);
adminModal.addEventListener('click', e => { if (e.target === adminModal) adminModal.classList.add('hidden'); });
playerModal.addEventListener('click', e => { if (e.target === playerModal) closePlayer(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { adminModal.classList.add('hidden'); closePlayer(); } });
document.getElementById('uploadForm').addEventListener('submit', async e => {
  e.preventDefault();
  const form = e.currentTarget; const data = new FormData(form);
  const password = data.get('password'); data.delete('password');
  const status = document.getElementById('uploadStatus'); const button = form.querySelector('.submit');
  button.disabled = true; button.textContent = 'UPLOADING...'; status.textContent = 'Uploading movie. Large files may take a while...';
  try {
    const r = await fetch('/api/movies', { method:'POST', headers:{'x-admin-password':password}, body:data });
    const result = await r.json(); if (!r.ok) throw new Error(result.error || 'Upload failed.');
    status.textContent = 'Movie uploaded successfully!'; form.reset(); await loadMovies();
  } catch (err) { status.textContent = err.message; }
  finally { button.disabled = false; button.textContent = 'UPLOAD MOVIE'; }
});
loadMovies();