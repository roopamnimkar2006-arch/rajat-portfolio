// server.js — Main Express server
const express = require('express');
const cors = require('cors');
const path = require('path');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'rajat_portfolio_secret_2024_change_in_prod';

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Serve frontend and admin
app.use(express.static(path.join(__dirname)));
app.use('/admin', express.static(path.join(__dirname, 'admin')));

// ── AUTH MIDDLEWARE ──
function auth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return res.status(401).json({ error: 'Unauthorized' });
  try {
    req.user = jwt.verify(header.slice(7), JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
}

// ════════════════════════════════════════
// AUTH ROUTES
// ════════════════════════════════════════
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ error: 'Username and password required' });
  const admin = db.prepare('SELECT * FROM admin WHERE username=?').get(username);
  if (!admin || !bcrypt.compareSync(password, admin.password))
    return res.status(401).json({ error: 'Invalid credentials' });
  const token = jwt.sign({ id: admin.id, username: admin.username }, JWT_SECRET, { expiresIn: '24h' });
  res.json({ token, username: admin.username });
});

app.post('/api/auth/change-password', auth, (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!newPassword || newPassword.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });
  const admin = db.prepare('SELECT * FROM admin WHERE id=?').get(req.user.id);
  if (!bcrypt.compareSync(currentPassword, admin.password)) return res.status(401).json({ error: 'Current password incorrect' });
  db.prepare('UPDATE admin SET password=? WHERE id=?').run(bcrypt.hashSync(newPassword, 10), req.user.id);
  res.json({ success: true });
});

// ════════════════════════════════════════
// PUBLIC API — Portfolio Data
// ════════════════════════════════════════
app.get('/api/portfolio', (req, res) => {
  try {
    const profile = db.prepare('SELECT * FROM profile WHERE id=1').get();
    const experience = db.prepare('SELECT * FROM experience ORDER BY sort_order').all()
      .map(e => ({ ...e, bullets: JSON.parse(e.bullets) }));
    const education = db.prepare('SELECT * FROM education ORDER BY sort_order').all();
    const skills = db.prepare('SELECT * FROM skills ORDER BY sort_order').all()
      .map(s => ({ ...s, items: JSON.parse(s.items) }));
    const projects = db.prepare('SELECT * FROM projects WHERE visible=1 ORDER BY sort_order').all()
      .map(p => ({ ...p, chips: JSON.parse(p.chips) }));
    const certifications = db.prepare('SELECT * FROM certifications ORDER BY sort_order').all();
    const skill_rings = db.prepare('SELECT * FROM skill_rings ORDER BY sort_order').all();
    const gallery = db.prepare('SELECT * FROM gallery ORDER BY sort_order').all();
    const process_steps = db.prepare('SELECT * FROM process_steps ORDER BY sort_order').all();
    const tools = db.prepare('SELECT * FROM tools ORDER BY sort_order').all();
    const custom_sections = db.prepare('SELECT * FROM custom_sections WHERE visible=1 ORDER BY sort_order').all()
      .map(s => ({ ...s, content: JSON.parse(s.content) }));
    const settings = db.prepare('SELECT * FROM site_settings').all()
      .reduce((acc, r) => { acc[r.key] = r.value; return acc; }, {});

    res.json({ profile, experience, education, skills, projects, certifications,
      skill_rings, gallery, process_steps, tools, custom_sections, settings });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// ════════════════════════════════════════
// ADMIN API — Profile
// ════════════════════════════════════════
app.put('/api/admin/profile', auth, (req, res) => {
  const f = req.body;
  db.prepare(`UPDATE profile SET name=?,title=?,tagline=?,bio=?,bio2=?,highlight=?,
    email=?,phone=?,linkedin=?,location=?,status=?,years_exp=?,projects_count=?,
    certs_count=?,companies_count=?,updated_at=CURRENT_TIMESTAMP WHERE id=1`)
    .run(f.name,f.title,f.tagline,f.bio,f.bio2,f.highlight,f.email,f.phone,
      f.linkedin,f.location,f.status,f.years_exp,f.projects_count,f.certs_count,f.companies_count);
  res.json({ success: true });
});

// ════════════════════════════════════════
// ADMIN API — Generic CRUD helper
// ════════════════════════════════════════
function crudRoutes(app, table, fields, jsonFields = []) {
  // GET all
  app.get(`/api/admin/${table}`, auth, (req, res) => {
    const rows = db.prepare(`SELECT * FROM ${table} ORDER BY sort_order, id`).all();
    res.json(rows.map(r => {
      jsonFields.forEach(f => { if (r[f]) r[f] = JSON.parse(r[f]); });
      return r;
    }));
  });

  // POST create
  app.post(`/api/admin/${table}`, auth, (req, res) => {
    const body = { ...req.body };
    jsonFields.forEach(f => { if (body[f] && typeof body[f] !== 'string') body[f] = JSON.stringify(body[f]); });
    const cols = fields.filter(f => body[f] !== undefined);
    const stmt = db.prepare(`INSERT INTO ${table} (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`);
    const info = stmt.run(cols.map(c => body[c]));
    res.json({ id: info.lastInsertRowid, success: true });
  });

  // PUT update
  app.put(`/api/admin/${table}/:id`, auth, (req, res) => {
    const body = { ...req.body };
    jsonFields.forEach(f => { if (body[f] && typeof body[f] !== 'string') body[f] = JSON.stringify(body[f]); });
    const cols = fields.filter(f => body[f] !== undefined);
    if (!cols.length) return res.status(400).json({ error: 'No fields to update' });
    db.prepare(`UPDATE ${table} SET ${cols.map(c => `${c}=?`).join(',')} WHERE id=?`)
      .run([...cols.map(c => body[c]), req.params.id]);
    res.json({ success: true });
  });

  // DELETE
  app.delete(`/api/admin/${table}/:id`, auth, (req, res) => {
    db.prepare(`DELETE FROM ${table} WHERE id=?`).run(req.params.id);
    res.json({ success: true });
  });

  // Reorder
  app.post(`/api/admin/${table}/reorder`, auth, (req, res) => {
    const { order } = req.body; // array of ids
    const stmt = db.prepare(`UPDATE ${table} SET sort_order=? WHERE id=?`);
    order.forEach((id, i) => stmt.run(i + 1, id));
    res.json({ success: true });
  });
}

crudRoutes(app, 'experience', ['period','company','role','bullets','color','sort_order'], ['bullets']);
crudRoutes(app, 'education', ['icon','degree','college','score','sort_order']);
crudRoutes(app, 'skills', ['category','icon','title','type','items','sort_order'], ['items']);
crudRoutes(app, 'projects', ['category','role','title','description','result','emoji','canvas_type','canvas_color','chips','sort_order','live_link','photos','visible','show_mockup'], ['chips','photos']);
crudRoutes(app, 'certifications', ['icon','name','org','year','sort_order']);
crudRoutes(app, 'skill_rings', ['label','pct','color','sort_order']);
crudRoutes(app, 'gallery', ['badge','title','description','image','canvas_type','canvas_color','grid_class','sort_order']);
crudRoutes(app, 'process_steps', ['num','icon','title','description','sort_order']);
crudRoutes(app, 'tools', ['name','sort_order']);

// ════════════════════════════════════════
// ADMIN API — Custom Sections
// ════════════════════════════════════════
app.get('/api/admin/custom_sections', auth, (req, res) => {
  const rows = db.prepare('SELECT * FROM custom_sections ORDER BY sort_order').all();
  res.json(rows.map(r => ({ ...r, content: JSON.parse(r.content) })));
});

app.post('/api/admin/custom_sections', auth, (req, res) => {
  const { section_id, title, label, content_type, content, bg, sort_order, visible } = req.body;
  if (!section_id || !title || !content_type || !content) return res.status(400).json({ error: 'Missing required fields' });
  const info = db.prepare(`INSERT INTO custom_sections (section_id,title,label,content_type,content,bg,sort_order,visible)
    VALUES (?,?,?,?,?,?,?,?)`)
    .run(section_id, title, label||'', content_type, JSON.stringify(content), bg||'bg', sort_order||100, visible!==false?1:0);
  res.json({ id: info.lastInsertRowid, success: true });
});

app.put('/api/admin/custom_sections/:id', auth, (req, res) => {
  const { title, label, content_type, content, bg, sort_order, visible } = req.body;
  db.prepare(`UPDATE custom_sections SET title=?,label=?,content_type=?,content=?,bg=?,sort_order=?,visible=? WHERE id=?`)
    .run(title, label||'', content_type, JSON.stringify(content), bg||'bg', sort_order||100, visible?1:0, req.params.id);
  res.json({ success: true });
});

app.delete('/api/admin/custom_sections/:id', auth, (req, res) => {
  db.prepare('DELETE FROM custom_sections WHERE id=?').run(req.params.id);
  res.json({ success: true });
});

// ════════════════════════════════════════
// ADMIN API — Site Settings
// ════════════════════════════════════════
app.get('/api/admin/settings', auth, (req, res) => {
  const rows = db.prepare('SELECT * FROM site_settings').all();
  res.json(rows.reduce((acc, r) => { acc[r.key] = r.value; return acc; }, {}));
});

app.put('/api/admin/settings', auth, (req, res) => {
  const stmt = db.prepare('INSERT OR REPLACE INTO site_settings (key,value) VALUES (?,?)');
  Object.entries(req.body).forEach(([k, v]) => stmt.run(k, v));
  res.json({ success: true });
});

// ════════════════════════════════════════
// PUBLIC API — Contact Form
// ════════════════════════════════════════
app.post('/api/contact', (req, res) => {
  const { name, email, company, project_type, message } = req.body;
  if (!name || !email || !message) return res.status(400).json({ error: 'Name, email and message are required' });
  const emailRx = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRx.test(email)) return res.status(400).json({ error: 'Invalid email address' });
  db.prepare('INSERT INTO contact_messages (name,email,company,project_type,message) VALUES (?,?,?,?,?)')
    .run(name, email, company||'', project_type||'', message);
  res.json({ success: true, message: 'Message received! I\'ll get back to you soon.' });
});

// ════════════════════════════════════════
// ADMIN API — Messages
// ════════════════════════════════════════
app.get('/api/admin/messages', auth, (req, res) => {
  const messages = db.prepare('SELECT * FROM contact_messages ORDER BY created_at DESC').all();
  res.json(messages);
});

app.put('/api/admin/messages/:id/read', auth, (req, res) => {
  db.prepare('UPDATE contact_messages SET read=1 WHERE id=?').run(req.params.id);
  res.json({ success: true });
});

app.delete('/api/admin/messages/:id', auth, (req, res) => {
  db.prepare('DELETE FROM contact_messages WHERE id=?').run(req.params.id);
  res.json({ success: true });
});

app.get('/api/admin/messages/unread-count', auth, (req, res) => {
  const row = db.prepare('SELECT COUNT(*) as count FROM contact_messages WHERE read=0').get();
  res.json({ count: row.count });
});

// ════════════════════════════════════════
// ADMIN API — Dashboard Stats
// ════════════════════════════════════════
app.get('/api/admin/stats', auth, (req, res) => {
  res.json({
    projects: db.prepare('SELECT COUNT(*) as c FROM projects').get().c,
    messages: db.prepare('SELECT COUNT(*) as c FROM contact_messages').get().c,
    unread: db.prepare('SELECT COUNT(*) as c FROM contact_messages WHERE read=0').get().c,
    skills: db.prepare('SELECT COUNT(*) as c FROM skills').get().c,
    custom_sections: db.prepare('SELECT COUNT(*) as c FROM custom_sections').get().c,
    last_message: db.prepare('SELECT created_at FROM contact_messages ORDER BY created_at DESC LIMIT 1').get()?.created_at || null
  });
});

// Catch-all: serve frontend
app.get('/{*path}', (req, res) => {
  if (req.path.startsWith('/admin')) {
    res.sendFile(path.join(__dirname, 'admin', 'index.html'));
  } else {
    res.sendFile(path.join(__dirname, 'index.html'));
  }
});

app.listen(PORT, () => {
  console.log(`\n🚀 Portfolio server running at http://localhost:${PORT}`);
  console.log(`📊 Admin panel at http://localhost:${PORT}/admin`);
  console.log(`🔑 Login: admin / admin123\n`);
});
