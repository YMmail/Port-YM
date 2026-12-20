// ===== JAVASCRIPT =====
// Toriyami Portfolio — หน้า Home
// ดึงงาน Featured จาก /api/works และลิงก์ติดต่อจาก /api/settings แล้ววาดลงหน้า

// --- 1. ตั้งค่า ---
const CONFIG = {
  worksApi: '/api/works',
  settingsApi: '/api/settings',
  featuredLimit: 3,            // จำนวนการ์ด Featured บน Home
  // ชื่อหมวดที่แสดงบนการ์ด (key ตรงกับคอลัมน์ category ในตาราง works)
  categoryLabels: {
    '3d-character': '3D Character',
    'props': 'Props',
    'graphic': 'Graphic',
    'game': 'Game asset',
  },
};

// --- 2. DOM refs ---
const menuButton = document.getElementById('menuButton');
const navMenu = document.getElementById('navMenu');
const featuredGrid = document.getElementById('featuredGrid');
const featuredStatus = document.getElementById('featuredStatus');
const instagramLink = document.getElementById('instagramLink');
const lineLink = document.getElementById('lineLink');
const emailLink = document.getElementById('emailLink');

// --- 3. เมนูมือถือ (ปุ่ม ☰) ---
function toggleMobileMenu() {
  const isOpen = navMenu.classList.toggle('is-open');
  menuButton.setAttribute('aria-expanded', String(isOpen));
  menuButton.setAttribute('aria-label', isOpen ? 'Close menu' : 'Open menu');
}

// กดลิงก์ในเมนูแล้วปิดเมนู
function closeMobileMenu() {
  navMenu.classList.remove('is-open');
  menuButton.setAttribute('aria-expanded', 'false');
  menuButton.setAttribute('aria-label', 'Open menu');
}

// --- 4. สร้างการ์ดงาน 1 ใบ ---
// 💡 ใช้ textContent ทั้งหมด ไม่ใช้ innerHTML กับข้อมูลจากฐานข้อมูล
function createWorkCard(work) {
  const card = document.createElement('a');
  card.className = 'card';
  card.href = `/work/${encodeURIComponent(work.slug)}`; // 💡 หน้า Project detail จะมาใน Phase 2

  card.appendChild(createCardMedia(work));

  // ป้าย 360° แสดงเฉพาะงานที่มีวิดีโอ turntable
  if (work.turntable_url) {
    const badge = document.createElement('span');
    badge.className = 'badge-360';
    badge.textContent = '360°';
    card.appendChild(badge);
  }

  const info = document.createElement('div');
  info.className = 'card-info';

  const text = document.createElement('div');
  text.className = 'card-text';

  const title = document.createElement('span');
  title.className = 'card-title';
  title.textContent = work.title_en || '[TITLE]';

  const meta = document.createElement('span');
  meta.className = 'card-meta';
  const category = CONFIG.categoryLabels[work.category] || work.category || '';
  meta.textContent = `${category} · ${work.year || '[YEAR]'}`;

  text.append(title, meta);

  const link = document.createElement('span');
  link.className = 'card-link';
  link.textContent = 'View project →';

  info.append(text, link);
  card.appendChild(info);
  return card;
}

// ส่วนภาพของการ์ด: วิดีโอ turntable > ภาพปก > ช่องว่างมีป้าย
// 🚨 ห้ามโหลดโมเดล 3D บน Home ใช้วิดีโอแทน
function createCardMedia(work) {
  if (work.turntable_url) {
    const video = document.createElement('video');
    video.className = 'card-media';
    video.src = work.turntable_url;
    video.muted = true;
    video.loop = true;
    video.autoplay = true;
    video.playsInline = true;
    video.preload = 'metadata';
    if (work.cover_url) video.poster = work.cover_url;
    video.setAttribute('aria-hidden', 'true');
    return video;
  }

  if (work.cover_url) {
    const img = document.createElement('img');
    img.className = 'card-media';
    img.src = work.cover_url;
    img.alt = work.title_en || '';
    img.loading = 'lazy';
    img.width = 600;   // กันหน้ากระตุกตอนภาพโหลด (การ์ดเป็นสี่เหลี่ยมจัตุรัส)
    img.height = 600;
    return img;
  }

  const placeholder = document.createElement('div');
  placeholder.className = 'card-media placeholder';
  placeholder.textContent = 'Turntable loop';
  return placeholder;
}

// --- 5. โหลดงาน Featured ---
async function loadFeaturedWorks() {
  try {
    const response = await fetch(CONFIG.worksApi);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const works = await response.json();

    const featured = works.filter((work) => work.featured).slice(0, CONFIG.featuredLimit);

    if (featured.length === 0) {
      featuredStatus.textContent = 'No featured works yet.';
      return;
    }

    featuredGrid.replaceChildren(...featured.map(createWorkCard));
    featuredStatus.textContent = '';
  } catch (error) {
    console.error('loadFeaturedWorks:', error);
    featuredStatus.textContent = 'Could not load works. Please try again later.';
  }
}

// --- 6. โหลดลิงก์ติดต่อใน footer ---
async function loadContactLinks() {
  try {
    const response = await fetch(CONFIG.settingsApi);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const settings = await response.json();

    setContactLink(instagramLink, toSafeUrl(settings.instagram));
    setContactLink(lineLink, toSafeUrl(settings.line));
    setContactLink(emailLink, settings.email ? `mailto:${settings.email}` : '');
  } catch (error) {
    // ถ้าโหลดไม่ได้ ปุ่มติดต่อจะซ่อนอยู่เหมือนเดิม
    console.error('loadContactLinks:', error);
  }
}

// ใส่ href แล้วแสดงปุ่ม (ไม่มีค่า = ซ่อนไว้)
function setContactLink(linkElement, href) {
  if (!href) return;
  linkElement.href = href;
  linkElement.hidden = false;
}

// รับเฉพาะลิงก์ http/https กันค่าแปลกๆ อย่าง javascript:
function toSafeUrl(value) {
  if (!value) return '';
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '';
  } catch {
    return '';
  }
}

// --- 7. เริ่มทำงาน ---
menuButton.addEventListener('click', toggleMobileMenu);
navMenu.addEventListener('click', (event) => {
  if (event.target.closest('a')) closeMobileMenu();
});

loadFeaturedWorks();
loadContactLinks();
