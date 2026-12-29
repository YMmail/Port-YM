// ===== JAVASCRIPT =====
// Toriyami Portfolio — ใช้ร่วมกันทุกหน้า (Home / Works / About)
// ดึงงานจาก /api/works (Home = เฉพาะ Featured, Works = ทั้งหมด + ตัวกรอง)
// ลิงก์ติดต่อจาก /api/settings และปุ่มสลับภาษา TH / EN
// 💡 ส่วนไหนไม่มีในหน้านั้น (เช่น About ไม่มีการ์ดงาน) จะข้ามไปเอง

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
  langStorageKey: 'lang',      // ชื่อที่ใช้จำภาษาที่เลือกไว้ในเครื่องผู้ชม
};

// 💡 คำแปลภาษาไทย (หัวข้อ ปุ่ม เมนู ป้ายหมวด คงเป็นอังกฤษทุกภาษา)
// key ตรงกับ data-i18n ใน index.html / ภาษาอังกฤษใช้ข้อความเดิมในหน้า
const TEXT_TH = {
  aboutText: 'ฉันเป็นนักศึกษามหาวิทยาลัยชั้นปี 3 สาขาวิทยาการคอมพิวเตอร์ประยุกต์ – มัลติมีเดีย มหาวิทยาลัยเทคโนโลยีพระจอมเกล้าธนบุรี ถนัดปั้นโมเดล 3D ตัวละครและพร็อพสำหรับเกม จุดแข็งคือการเรนเดอร์และการจัดองค์ประกอบภาพ และดีไซน์คาแรคเตอร์',
  copyright: 'ผลงานทั้งหมดในเว็บนี้เป็นของฉันเอง ห้ามนำไปใช้โดยไม่ได้รับอนุญาต',
  loadError: 'โหลดผลงานไม่สำเร็จ ลองใหม่อีกครั้งภายหลัง',
  noWorks: 'ยังไม่มีผลงานในหมวดนี้',   // 🚨 ร่าง รอเจ้าของเกลาคำ
  workNotFound: 'ไม่พบผลงานนี้',          // 🚨 ร่าง รอเจ้าของเกลาคำ
};
const TEXT_EN = {
  loadError: 'Could not load works. Please try again later.',
  noWorks: 'No works in this category yet.',
  workNotFound: 'Work not found.',
};

// --- 2. DOM refs ---
const featuredGrid = document.getElementById('featuredGrid');     // Home
const featuredStatus = document.getElementById('featuredStatus');
const worksGrid = document.getElementById('worksGrid');           // Works
const worksStatus = document.getElementById('worksStatus');
const filterButtons = document.querySelectorAll('.filter-btn');
const lineLink = document.getElementById('lineLink');
const emailLink = document.getElementById('emailLink');
const instagramLink = document.getElementById('instagramLink');
const langButton = document.getElementById('langButton');
const i18nElements = document.querySelectorAll('[data-i18n]');

// --- 2.1 สถานะ ---
let currentLang = getStartLang();
let shownWorks = [];           // งานที่โหลดมาแล้ว เก็บไว้วาดการ์ดใหม่ตอนสลับภาษา / เปลี่ยนตัวกรอง
let worksFailed = false;       // โหลดงานไม่สำเร็จ → ต้องเปลี่ยนภาษาข้อความ error ด้วย
let currentFilter = 'all';     // หมวดที่เลือกในหน้า Works
// จำข้อความอังกฤษเดิม (รวม <br>) ไว้ใช้ตอนสลับกลับ
const originalNodes = new Map(
  [...i18nElements].map((element) => [element, [...element.childNodes].map((node) => node.cloneNode(true))])
);

// --- 3. สร้างการ์ดงาน 1 ใบ ---
// 💡 ใช้ textContent ทั้งหมด ไม่ใช้ innerHTML กับข้อมูลจากฐานข้อมูล
function createWorkCard(work) {
  const card = document.createElement('a');
  card.className = 'card';
  card.href = `/work/${encodeURIComponent(work.slug)}`; // 💡 หน้า Project detail จะมาใน Phase 2

  // 3.1 ภาพ + ป้ายหมวดย่อย (มุมซ้ายบน) + ป้าย 360° (เฉพาะงานที่มีวิดีโอ turntable)
  const mediaWrap = document.createElement('div');
  mediaWrap.className = 'card-media-wrap';
  mediaWrap.appendChild(createCardMedia(work));
  const category = CONFIG.categoryLabels[work.category] || work.category || '';
  if (category) {
    const tag = document.createElement('span');
    tag.className = 'card-tag';
    tag.textContent = category;
    mediaWrap.appendChild(tag);
  }
  if (work.turntable_url) {
    const badge = document.createElement('span');
    badge.className = 'badge-360';
    badge.textContent = '360°';
    mediaWrap.appendChild(badge);
  }

  // 3.2 ชื่องาน / หมวด · ปี / ลิงก์
  const title = document.createElement('span');
  title.className = 'card-title';
  title.textContent = getWorkTitle(work);

  const meta = document.createElement('span');
  meta.className = 'card-meta';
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
    img.alt = getWorkTitle(work, '');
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

// --- 4. โหลดงาน ---
// 4.1 ใช้ร่วมกัน: เลือก grid / ข้อความสถานะของหน้านี้
const worksTarget = featuredGrid
  ? { grid: featuredGrid, status: featuredStatus, featuredOnly: true }
  : worksGrid
    ? { grid: worksGrid, status: worksStatus, featuredOnly: false }
    : null;

async function loadWorks() {
  if (!worksTarget) return;   // หน้านี้ไม่มีการ์ดงาน
  try {
    const response = await fetch(CONFIG.worksApi);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const works = await response.json();

    shownWorks = worksTarget.featuredOnly
      ? works.filter((work) => work.featured).slice(0, CONFIG.featuredLimit)
      : works;

    if (shownWorks.length === 0) {
      showPlaceholderCards();   // 💡 ยังไม่มีงาน → โชว์การ์ดตัวอย่างตามดีไซน์ไว้ดู layout
      return;
    }
    renderWorks();
  } catch (error) {
    console.error('loadWorks:', error);
    // 💡 เปิดในเครื่อง (ไม่มี /api) → โชว์การ์ดตัวอย่างแทน / บนเว็บจริงยังแจ้ง error ตามเดิม
    if (isLocalPreview()) {
      showPlaceholderCards();
      return;
    }
    worksFailed = true;
    worksTarget.status.textContent = getText('loadError');
  }
}

// 4.2 วาดการ์ด (หน้า Works กรองตามหมวดที่เลือก)
function renderWorks() {
  const categories = currentFilter.split(',');
  const visible = currentFilter === 'all'
    ? shownWorks
    : shownWorks.filter((work) => categories.includes(work.category));

  worksTarget.grid.replaceChildren(...visible.map(createWorkCard));
  worksTarget.status.textContent = visible.length === 0 ? getText('noWorks') : '';
}

// 4.3 ปุ่มกรองหมวด (หน้า Works)
function selectFilter(button) {
  currentFilter = button.dataset.filter;
  filterButtons.forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
  if (shownWorks.length > 0) renderWorks();
}

// 4.4 การ์ดตัวอย่าง 3 ใบตาม home-design.webp (Name Work 1–3)
function showPlaceholderCards() {
  const cards = [1, 2, 3].map((number) => createPlaceholderCard(number));
  worksTarget.grid.replaceChildren(...cards);
  worksTarget.status.textContent = '';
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

// --- 6. สลับภาษา TH / EN ---
// ภาษาเริ่มต้น: ที่เคยเลือกไว้ > ภาษาของเครื่อง (ไทย = TH) > อังกฤษ
function getStartLang() {
  try {
    const saved = localStorage.getItem(CONFIG.langStorageKey);
    if (saved === 'th' || saved === 'en') return saved;
  } catch {
    // 💡 บางเบราว์เซอร์ปิด localStorage ไว้ ใช้ภาษาเครื่องแทน
  }
  return (navigator.language || '').toLowerCase().startsWith('th') ? 'th' : 'en';
}

function getText(key) {
  return (currentLang === 'th' ? TEXT_TH[key] : TEXT_EN[key]) || '';
}

// ชื่องาน: ภาษาไทยใช้ title_th ถ้ามี ไม่มีก็ใช้อังกฤษ
function getWorkTitle(work, fallback = '[TITLE]') {
  if (currentLang === 'th' && work.title_th) return work.title_th;
  return work.title_en || fallback;
}

function applyLanguage() {
  document.documentElement.lang = currentLang === 'th' ? 'th' : 'en-GB';
  langButton.setAttribute('aria-label', currentLang === 'th' ? 'Switch to English' : 'เปลี่ยนเป็นภาษาไทย');

  // 6.1 ข้อความในหน้า
  i18nElements.forEach((element) => {
    const key = element.dataset.i18n;
    if (currentLang === 'th' && TEXT_TH[key]) {
      element.textContent = TEXT_TH[key];
    } else {
      element.replaceChildren(...originalNodes.get(element).map((node) => node.cloneNode(true)));
    }
  });

  // 6.2 การ์ดงาน + ข้อความ error
  if (shownWorks.length > 0) renderWorks();
  if (worksFailed) worksTarget.status.textContent = getText('loadError');

  // 6.3 แจ้งหน้าอื่น (เช่น work.js) ให้เปลี่ยนภาษาตาม
  document.dispatchEvent(new CustomEvent('langchange'));
}

function toggleLanguage() {
  currentLang = currentLang === 'th' ? 'en' : 'th';
  try {
    localStorage.setItem(CONFIG.langStorageKey, currentLang);
  } catch {
    // จำไม่ได้ก็ไม่เป็นไร สลับได้ปกติ
  }
  applyLanguage();
}

// --- 7. เริ่มทำงาน ---
langButton.addEventListener('click', toggleLanguage);
filterButtons.forEach((button) => button.addEventListener('click', () => selectFilter(button)));
applyLanguage();
loadWorks();
loadContactLinks();
