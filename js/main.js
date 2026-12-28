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
    'game': 'Game Asset',
  },
};

// --- 2. DOM refs ---
const featuredGrid = document.getElementById('featuredGrid');
const featuredStatus = document.getElementById('featuredStatus');
const lineLink = document.getElementById('lineLink');
const emailLink = document.getElementById('emailLink');
const instagramLink = document.getElementById('instagramLink');

// --- 3. สร้างการ์ดงาน 1 ใบ ---
// 💡 ใช้ textContent ทั้งหมด ไม่ใช้ innerHTML กับข้อมูลจากฐานข้อมูล
function createWorkCard(work) {
  const card = document.createElement('a');
  card.className = 'card';
  card.href = `/work/${encodeURIComponent(work.slug)}`; // 💡 หน้า Project detail จะมาใน Phase 2

  // 3.1 ภาพ + ป้าย 360° (เฉพาะงานที่มีวิดีโอ turntable)
  const mediaWrap = document.createElement('div');
  mediaWrap.className = 'card-media-wrap';
  mediaWrap.appendChild(createCardMedia(work));
  if (work.turntable_url) {
    const badge = document.createElement('span');
    badge.className = 'badge-360';
    badge.textContent = '360°';
    mediaWrap.appendChild(badge);
  }

  // 3.2 ชื่องาน / หมวด · ปี / ลิงก์
  const title = document.createElement('span');
  title.className = 'card-title';
  title.textContent = work.title_en || '[TITLE]';

  const meta = document.createElement('span');
  meta.className = 'card-meta';
  const category = CONFIG.categoryLabels[work.category] || work.category || '';
  meta.textContent = `${category} · ${work.year || '[YEAR]'}`;

  const link = document.createElement('span');
  link.className = 'card-link';
  link.textContent = 'View Project →';

  card.append(mediaWrap, title, meta, link);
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
    img.width = 386;   // กันหน้ากระตุกตอนภาพโหลด (สัดส่วนตามต้นแบบ 386 × 327)
    img.height = 327;
    return img;
  }

  const placeholder = document.createElement('div');
  placeholder.className = 'card-media placeholder';
  placeholder.textContent = 'Turntable loop';
  return placeholder;
}

// --- 4. โหลดงาน Featured ---
async function loadFeaturedWorks() {
  try {
    const response = await fetch(CONFIG.worksApi);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const works = await response.json();

    const featured = works.filter((work) => work.featured).slice(0, CONFIG.featuredLimit);

    if (featured.length === 0) {
      showPlaceholderCards();   // 💡 ยังไม่มีงาน → โชว์การ์ดตัวอย่างตามดีไซน์ไว้ดู layout
      return;
    }

    featuredGrid.replaceChildren(...featured.map(createWorkCard));
    featuredStatus.textContent = '';
  } catch (error) {
    console.error('loadFeaturedWorks:', error);
    // 💡 เปิดในเครื่อง (ไม่มี /api) → โชว์การ์ดตัวอย่างแทน / บนเว็บจริงยังแจ้ง error ตามเดิม
    if (isLocalPreview()) {
      showPlaceholderCards();
      return;
    }
    featuredStatus.textContent = 'Could not load works. Please try again later.';
  }
}

// 4.1 การ์ดตัวอย่าง 3 ใบตาม home-design.webp (Name Work 1–3)
function showPlaceholderCards() {
  const cards = [1, 2, 3].map((number) => createPlaceholderCard(number));
  featuredGrid.replaceChildren(...cards);
  featuredStatus.textContent = '';
}

function createPlaceholderCard(number) {
  const card = document.createElement('div');   // 🚨 ไม่ใช่ลิงก์ เพราะยังไม่มีหน้างานจริง
  card.className = 'card';

  const mediaWrap = document.createElement('div');
  mediaWrap.className = 'card-media-wrap';
  mediaWrap.appendChild(createCardMedia({}));

  const title = document.createElement('span');
  title.className = 'card-title';
  title.textContent = `Name Work ${number}`;

  const meta = document.createElement('span');
  meta.className = 'card-meta';
  meta.textContent = 'Details Work';

  const link = document.createElement('span');
  link.className = 'card-link';
  link.textContent = 'View Project →';

  card.append(mediaWrap, title, meta, link);
  return card;
}

function isLocalPreview() {
  return ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
}

// --- 5. โหลดลิงก์ติดต่อใน footer ---
// 💡 ไอคอนแสดงเสมอตามดีไซน์ ถ้ายังไม่มีค่าใน settings จะกดไม่ได้ (ไม่มี href)
async function loadContactLinks() {
  try {
    const response = await fetch(CONFIG.settingsApi);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const settings = await response.json();

    setContactLink(lineLink, toSafeUrl(settings.line));
    setContactLink(emailLink, settings.email ? `mailto:${settings.email}` : '');
    setContactLink(instagramLink, toSafeUrl(settings.instagram));
  } catch (error) {
    console.error('loadContactLinks:', error);
  }
}

// ใส่ href ให้ปุ่ม (ไม่มีค่า = ปล่อยไว้แบบกดไม่ได้)
function setContactLink(linkElement, href) {
  if (href) linkElement.href = href;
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

// --- 6. เริ่มทำงาน ---
loadFeaturedWorks();
loadContactLinks();
