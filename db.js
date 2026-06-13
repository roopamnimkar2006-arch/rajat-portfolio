// db.js — SQLite database setup and seed
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const path = require('path');

const fs = require('fs');

const dbPath = process.env.DATABASE_PATH || path.join(__dirname, 'portfolio.db');
const dbDir = path.dirname(dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new Database(dbPath);

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ── CREATE TABLES ──
db.exec(`
  CREATE TABLE IF NOT EXISTS admin (
    id INTEGER PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS profile (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    title TEXT NOT NULL,
    tagline TEXT,
    bio TEXT,
    bio2 TEXT,
    highlight TEXT,
    email TEXT,
    phone TEXT,
    linkedin TEXT,
    location TEXT,
    status TEXT DEFAULT 'Open to Work',
    years_exp INTEGER DEFAULT 3,
    projects_count INTEGER DEFAULT 3,
    certs_count INTEGER DEFAULT 3,
    companies_count INTEGER DEFAULT 2,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS experience (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    period TEXT NOT NULL,
    company TEXT NOT NULL,
    role TEXT NOT NULL,
    bullets TEXT NOT NULL,
    color TEXT DEFAULT 'accent',
    sort_order INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS education (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    icon TEXT DEFAULT '🎓',
    degree TEXT NOT NULL,
    college TEXT NOT NULL,
    score TEXT,
    sort_order INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS skills (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category TEXT NOT NULL,
    icon TEXT DEFAULT '⚡',
    title TEXT NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('bars','tags')),
    items TEXT NOT NULL,
    sort_order INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category TEXT NOT NULL,
    role TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    result TEXT NOT NULL,
    emoji TEXT DEFAULT '🎨',
    canvas_type TEXT DEFAULT 'particles',
    canvas_color TEXT DEFAULT '#00f2fe',
    chips TEXT NOT NULL,
    live_link TEXT DEFAULT '[ADD_LIVE_LINK_HERE]',
    photos TEXT DEFAULT '["[ADD_PHOTO_1]", "[ADD_PHOTO_2]"]',
    sort_order INTEGER DEFAULT 0,
    visible INTEGER DEFAULT 1,
    show_mockup INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS certifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    icon TEXT DEFAULT '🎓',
    name TEXT NOT NULL,
    org TEXT NOT NULL,
    year TEXT NOT NULL,
    sort_order INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS skill_rings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    label TEXT NOT NULL,
    pct INTEGER NOT NULL,
    color TEXT DEFAULT '#00f2fe',
    sort_order INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS gallery (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    badge TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    image TEXT DEFAULT '[ADD_PHOTO_1]',
    canvas_type TEXT DEFAULT 'particles',
    canvas_color TEXT DEFAULT '#00f2fe',
    grid_class TEXT DEFAULT 'gi-auto',
    sort_order INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS process_steps (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    num TEXT NOT NULL,
    icon TEXT DEFAULT '⚡',
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    sort_order INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS tools (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    sort_order INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS custom_sections (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    section_id TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    label TEXT,
    content_type TEXT NOT NULL CHECK(content_type IN ('cards','list','html','timeline')),
    content TEXT NOT NULL,
    bg TEXT DEFAULT 'bg',
    sort_order INTEGER DEFAULT 100,
    visible INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS contact_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    company TEXT,
    project_type TEXT,
    message TEXT NOT NULL,
    read INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS site_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`);

// ── SEED DEFAULT DATA ──
function seedIfEmpty() {
  // Admin user
  const adminExists = db.prepare('SELECT id FROM admin WHERE id=1').get();
  if (!adminExists) {
    const hash = bcrypt.hashSync('admin123', 10);
    db.prepare('INSERT INTO admin (username, password) VALUES (?,?)').run('admin', hash);
    console.log('✓ Admin created: admin / admin123');
  }

  // Profile
  const profileExists = db.prepare('SELECT id FROM profile WHERE id=1').get();
  if (!profileExists) {
    db.prepare(`INSERT INTO profile (id,name,title,tagline,bio,bio2,highlight,email,phone,linkedin,location,status,years_exp,projects_count,certs_count,companies_count)
      VALUES (1,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
      'Rajat Shahu',
      'UI/UX Designer',
      '3+ years crafting intuitive digital experiences at the intersection of user-centered design and cybersecurity',
      "I'm a UI/UX Designer with a strong specialization in cybersecurity UX — designing highly secure, robust, and intuitive digital experiences. Over the past 3+ years, I have successfully crafted user-centered interfaces for web, mobile, and digital products across key industrial domains.",
      "I focus on merging interface usability with high-level data protection and threat prevention. By designing friction-free authentication mechanisms, secure error handling patterns, and clear privacy settings, I build interfaces that naturally foster trust and user confidence.",
      'Google Certified UX Designer with extensive training in the full design lifecycle — from deep user research and information architecture to interactive high-fidelity prototyping and developer handoff.',
      'Rajatshahu14@gmail.com',
      '+91 8087381496',
      'linkedin.com/in/rajat-shahu-b5a8161b4',
      'Nagpur, India',
      'Open to Work', 3, 3, 3, 2
    );
  }

  // Experience
  if (!db.prepare('SELECT id FROM experience LIMIT 1').get()) {
    const expStmt = db.prepare('INSERT INTO experience (period,company,role,bullets,color,sort_order) VALUES (?,?,?,?,?,?)');
    expStmt.run('2023 – Present','VCF Cyber Solutions Pvt. Ltd.','UI/UX Designer',
      JSON.stringify([
        'Led end-to-end UX for web and mobile — user research, information architecture, wireframing, prototyping, and Figma developer handoff with design tokens',
        'Integrated security and privacy into user flows — authentication, sensitive data handling, and error states in close collaboration with cybersecurity teams',
        'Designed and implemented a component-based UI library to streamline design-to-development workflows and ensure visual consistency',
        'Conducted usability tests and remote tree testing; delivered prioritized UX improvements that reduced user errors and improved task efficiency',
        'Researched cybersecurity usability challenges and developed internal guidelines on secure UX patterns'
      ]),
      'accent', 1);
    expStmt.run('2023 – 2024','Grabage Pvt. Ltd., Gurugram','Project Coordinator & UI/UX Designer',
      JSON.stringify([
        'Led project planning, scope definition, and criteria establishment for digital transformation initiatives',
        'Coordinated between design, development, and research teams to ensure timely, high-quality delivery',
        'Designed intuitive user interfaces and interactive prototypes to enhance workflow efficiency',
        'Supported R&D coordination to drive innovation in digital experiences'
      ]),
      'accent2', 2);
    expStmt.run('2021 – 2022','Mahindra and Mahindra Ltd., Nagpur','Trainee Engineer',
      JSON.stringify([
        'Production department — CNC machine handling and fault finding'
      ]),
      'accent3', 3);
  }

  // Education
  if (!db.prepare('SELECT id FROM education LIMIT 1').get()) {
    const eduStmt = db.prepare('INSERT INTO education (icon,degree,college,score,sort_order) VALUES (?,?,?,?,?)');
    eduStmt.run('🎓','B.E. Mechanical Engineering','KDK College of Engineering, Nagpur · 2019–20','CGPA 8.40',1);
    eduStmt.run('📐','Diploma in Automobile Engineering','Government Polytechnic, Nagpur · 2016–17','72.88%',2);
  }

  // Skills
  if (!db.prepare('SELECT id FROM skills LIMIT 1').get()) {
    const sk = db.prepare('INSERT INTO skills (category,icon,title,type,items,sort_order) VALUES (?,?,?,?,?,?)');
    sk.run('design_bars','🎨','Design Capabilities','bars',JSON.stringify([{label:'UI/UX Design',pct:95},{label:'Information Architecture',pct:90},{label:'Prototyping',pct:92},{label:'Design Systems',pct:88}]),1);
    sk.run('design','🔍','UX Design Skills','tags',JSON.stringify(['User Research', 'Wireframing', 'Prototyping', 'Information Architecture', 'Design Systems', 'Usability Testing', 'Responsive Design', 'Accessibility', 'Journey Mapping', 'Storyboarding', 'UX Research']),2);
    sk.run('tools','🛠️','Tools & Platforms','tags',JSON.stringify(['Figma', 'Adobe XD', 'Sketch', 'Illustrator', 'Photoshop', 'WordPress', 'HTML/CSS', 'Miro', 'Power BI', 'MS Power Apps', 'Canva']),3);
    sk.run('product','📊','Product & Strategy','tags',JSON.stringify(['Product Design', 'Product Strategy', 'Service Design', 'B2B & B2C', 'E-commerce', 'Storytelling', 'QA Testing', 'Graphic Design', 'Design Thinking']),4);
    sk.run('a11y','♿','Accessibility & QA','bars',JSON.stringify([{label:'WCAG Standards',pct:88,color:'accent2'},{label:'Responsive Design',pct:95,color:'accent2'},{label:'QA Testing',pct:85,color:'accent2'}]),5);
  }

  // Projects
  if (!db.prepare('SELECT id FROM projects LIMIT 1').get()) {
    const pj = db.prepare('INSERT INTO projects (category,role,title,description,result,emoji,canvas_type,canvas_color,chips,live_link,photos,sort_order) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)');
    
    pj.run('Web Design','Lead UI/UX Designer','Cooperative Bank Website',
      'End-to-end UX design including information architecture, responsive layout templates, and developer handoff for WordPress implementation. Designed accessible navigation and intuitive account management flows.',
      '📉 Reduced navigation errors by 40% post-launch','🏦','wave','#00f2fe',
      JSON.stringify(['Figma','WordPress']),
      'Tcsbl.bank.in', JSON.stringify(['https://images.unsplash.com/photo-1501167786227-4cba60f6d58f?auto=format&fit=crop&w=800&q=80', 'https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=800&q=80']), 1);
    
    pj.run('Mobile UI','Product UI Designer','QR-Based Café Ordering System',
      'Designed the complete user flow from QR scan to payment — covering menu navigation, item selection, and checkout. Created modular menu components, category filters, and a simplified ordering process.',
      '⚡ 30% faster ordering vs. traditional menu','🍽️','particles','#00f5a0',
      JSON.stringify(['Mobile UI']),
      '[ADD_LIVE_LINK_HERE]', JSON.stringify(['https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80', 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80']), 2);

    pj.run('Corporate Web','UI Designer & Content Architect','Audio-Video Solutions Website',
      'Delivered end-to-end website UI design and content structure to showcase services, portfolios, and contact workflows. Designed clear service pages, an intuitive portfolio gallery, and a seamless lead capture experience.',
      '📈 2× improvement in lead capture rate','🎬','grid','#7c6fff',
      JSON.stringify(['WordPress','Content Architecture']),
      '[ADD_LIVE_LINK_HERE]', JSON.stringify(['https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?auto=format&fit=crop&w=800&q=80', 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=800&q=80']), 3);
  }

  // Certifications
  if (!db.prepare('SELECT id FROM certifications LIMIT 1').get()) {
    const ct = db.prepare('INSERT INTO certifications (icon,name,org,year,sort_order) VALUES (?,?,?,?,?)');
    ct.run('🎓','UX Designer (Certified)','Google / Coursera · TATA Strive','2022',1);
    ct.run('⚙️','NX (Unique Design) Software','Indo German Tool Room, Aurangabad','2020',2);
    ct.run('📐','AutoCAD 2D','AVTS, Govt. of Maharashtra','2016',3);
  }

  // Skill rings
  if (!db.prepare('SELECT id FROM skill_rings LIMIT 1').get()) {
    const rg = db.prepare('INSERT INTO skill_rings (label,pct,color,sort_order) VALUES (?,?,?,?)');
    rg.run('UI Design',95,'#00f2fe',1); rg.run('UX Research',90,'#00f5a0',2);
    rg.run('Design Systems',88,'#7c6fff',3); rg.run('Prototyping',92,'#00f2fe',4);
    rg.run('Accessibility',85,'#00f5a0',5); rg.run('Cyber UX',82,'#7c6fff',6);
  }

  // Gallery
  const firstGalleryItem = db.prepare('SELECT image FROM gallery LIMIT 1').get();
  if (!firstGalleryItem || (firstGalleryItem.image && firstGalleryItem.image.includes('unsplash.com'))) {
    db.prepare('DELETE FROM gallery').run();
    const gl = db.prepare('INSERT INTO gallery (badge,title,description,image,canvas_type,canvas_color,grid_class,sort_order) VALUES (?,?,?,?,?,?,?,?)');
    gl.run('Waste Tech', 'Grabage.co Platform', 'Project coordination & UI/UX design for waste management.', '/img/Grabage.co.png', 'particles', '#00f2fe', 'gi-1', 1);
    gl.run('Logo Design', 'SyncBolt Logo', 'Engage. Educate. Entertain', '/img/Group 60.png', 'wave', '#00f5a0', 'gi-2', 2);
    gl.run('Logo Design', 'Ananda Vrinda Logo', 'Visual identity and branding vector assets.', '/img/Group 9247b.png', 'grid', '#7c6fff', 'gi-3', 3);
    gl.run('Logo Design', 'Niea Solutions Logo', 'Small Changes Lead To Greatness', '/img/Niea.png', 'particles', '#00f2fe', 'gi-4', 4);
    gl.run('Logo Design', 'Farak Logo', 'Visual identity and brand logo concept', '/img/Picsart_24-05-06_21-37-28-049.png', 'wave', '#00f5a0', 'gi-5', 5);
    gl.run('Logo Design', 'ROD\'n Logo', 'Reliable Organic Dietary Nutrients', '/img/RODN.png', 'grid', '#7c6fff', 'gi-6', 6);
    gl.run('Branding', 'Vande E Kit Logo', 'Visual identity and branding vector assets.', '/img/VANDE E KIT logo.png', 'particles', '#00f2fe', 'gi-auto', 7);
    gl.run('Logo Design', 'Personal RS Logo', 'Custom transparent vector logotype concept.', '/img/black logo without background.png', 'wave', '#00f5a0', 'gi-auto', 8);
    gl.run('Logo Design', 'Explorer Enterprise Logo', 'Branding variant optimized for dark layouts.', '/img/black logo without background_1.png', 'grid', '#7c6fff', 'gi-auto', 9);
  }

  // Process steps
  if (!db.prepare('SELECT id FROM process_steps LIMIT 1').get()) {
    const ps = db.prepare('INSERT INTO process_steps (num,icon,title,description,sort_order) VALUES (?,?,?,?,?)');
    ps.run('01','🔭','Discover','User interviews, competitive analysis, stakeholder workshops, and heuristic evaluation to uncover real problems.',1);
    ps.run('02','🎯','Define','Synthesize research into personas, journey maps, problem statements, and clear design goals.',2);
    ps.run('03','✏️','Design','Wireframes, information architecture, high-fidelity mockups, and interactive prototypes in Figma.',3);
    ps.run('04','🧪','Test','Usability testing, remote tree testing, A/B testing, and iterative refinement based on real user feedback.',4);
    ps.run('05','🚀','Deliver','Developer handoff with annotated specs, design tokens, component documentation, and implementation support.',5);
  }

  // Tools
  if (!db.prepare('SELECT id FROM tools LIMIT 1').get()) {
    ['Figma','Adobe XD','Sketch','Illustrator','Photoshop','Miro','WordPress','Power Apps','Canva'].forEach((t,i) => {
      db.prepare('INSERT INTO tools (name,sort_order) VALUES (?,?)').run(t, i+1);
    });
  }

  // Site settings
  const settingsExist = db.prepare("SELECT key FROM site_settings WHERE key='theme'").get();
  if (!settingsExist) {
    db.prepare("INSERT INTO site_settings (key,value) VALUES ('theme','dark')").run();
    db.prepare("INSERT INTO site_settings (key,value) VALUES ('accent','#00f2fe')").run();
    db.prepare("INSERT INTO site_settings (key,value) VALUES ('accent2','#00f5a0')").run();
    db.prepare("INSERT INTO site_settings (key,value) VALUES ('accent3','#7c6fff')").run();
  }
}

seedIfEmpty();

module.exports = db;

