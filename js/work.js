// ===== JAVASCRIPT =====
// Toriyami Portfolio — หน้ารายละเอียดงาน /work/[slug]
// ดึงงานจาก /api/works?slug= แล้ววาด: โมเดล 3D, คำอธิบาย, tools,
// แถบเทียบ wireframe ⇄ render, แกลเลอรี + lightbox, ปุ่มงานก่อนหน้า / ถัดไป
// 💡 ใช้ CONFIG, getText, getWorkTitle, currentLang, isLocalPreview, toSafeUrl จาก main.js (โหลดก่อนไฟล์นี้)

// --- 1. ตั้งค่า ---
const WORK_CONFIG = {
  // 🚨 model-viewer ของ Google โหลดเฉพาะงานที่มีไฟล์ GLB (ไม่ถ่วงหน้าที่ไม่มีโมเดล)
  modelViewerSrc: 'https://ajax.googleapis.com/ajax/libs/model-viewer/3.5.0/model-viewer.min.js',
  slugPattern: /^[a-z0-9-]{1,100}$/,
};

// --- 2. DOM refs ---
const workTitle = document.getElementById('workTitle');
const workMeta = document.getElementById('workMeta');
const workStatus = document.getElementById('workStatus');
const workContent = document.getElementById('workContent');
const viewerBox = document.getElementById('viewerBox');
const workDesc = document.getElementById('workDesc');
const workTools = document.getElementById('workTools');
const compareBox = document.getElementById('compareBox');
const gallery = document.getElementById('gallery');
const prevWork = document.getElementById('prevWork');
const nextWork = document.getElementById('nextWork');
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightboxImg');
const lightboxClose = document.getElementById('lightboxClose');
const lightboxPrev = document.getElementById('lightboxPrev');
const lightboxNext = document.getElementById('lightboxNext');

// --- 2.1 สถานะ ---
let currentWork = null;
let workNotFound = false;
let galleryImages = [];     // [{ url, alt }]
let lightboxIndex = 0;

// --- 3. อ่าน slug จาก URL ---
// /work/freya → 'freya' (ในเครื่องทดสอบใช้ /work.html?slug=freya ได้)
function getSlug() {
  const fromQuery = new URLSearchParams(location.search).get('slug');
  const fromPath = location.pathname.split('/').filter(Boolean)[1];
  const slug = (fromQuery || fromPath || '').toLowerCase();
  return WORK_CONFIG.slugPattern.test(slug) ? slug : '';
}

// --- 4. โหลดงาน ---
async function loadWork() {
  const slug = getSlug();
  if (!slug) return showNotFound();

  try {
    const response = await fetch(`${CONFIG.worksApi}?slug=${encodeURIComponent(slug)}`);
    if (response.status === 404 && !isLocalPreview()) return showNotFound();   // 💡 ในเครื่องไม่มี /api เลยได้ 404 เสมอ
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    currentWork = await response.json();
  } catch (error) {
    console.error('loadWork:', error);
    // 💡 เปิดในเครื่อง (ไม่มี /api) → ใช้งานตัวอย่างไว้ดู layout
    if (!isLocalPreview()) {
      workTitle.textContent = 'Oops';
      workStatus.textContent = getText('loadError');
      return;
    }
    currentWork = createSampleWork(slug);
  }

  renderWork();
  loadNeighbours(currentWork.slug);
}

// งานตัวอย่างสำหรับดูในเครื่องเท่านั้น
function createSampleWork(slug) {
  return {
    slug, title_en: 'Name Work', title_th: '', desc_en: '[SAMPLE DATA]', desc_th: '',
    category: '3d-character', year: null, tools: ['Blender'], gallery: [{}, {}, {}],
  };
}

function showNotFound() {
  workNotFound = true;
  workTitle.textContent = 'Not Found';
  workStatus.textContent = getText('workNotFound');
  document.title = 'Not Found — Toriyami';
}

// --- 5. วาดหน้างาน ---
function renderWork() {
  const work = currentWork;
  const title = getWorkTitle(work);
  workTitle.textContent = title;
  document.title = `${title} — Toriyami`;

  const category = CONFIG.categoryLabels[work.category] || work.category || '';
  workMeta.textContent = `${category} · ${work.year || '[YEAR]'}`;

  renderDescription();
  renderTools(work.tools);
  renderViewer(work);
  renderCompare(work);
  renderGallery(work);
  workContent.hidden = false;
}

// 5.1 คำอธิบาย: ภาษาไทยใช้ desc_th ถ้ามี
function renderDescription() {
  const desc = currentLang === 'th' && currentWork.desc_th ? currentWork.desc_th : currentWork.desc_en;
  workDesc.textContent = desc || '[DESCRIPTION]';
}

// 5.2 tools เป็นป้ายเล็กๆ
function renderTools(tools) {
  const list = Array.isArray(tools) && tools.length > 0 ? tools : ['[TOOLS]'];
  workTools.replaceChildren(...list.map((name) => {
    const item = document.createElement('li');
    item.className = 'tool-tag';
    item.textContent = name;
    return item;
  }));
}

// 5.3 โมเดล 3D: มีไฟล์ GLB → <model-viewer> / ไม่มี → ภาพปก / ไม่มีอะไรเลย → ช่องมีป้าย
function renderViewer(work) {
  const modelUrl = toSafeUrl(work.model_url);
  const posterUrl = toSafeUrl(work.model_poster_url) || toSafeUrl(work.cover_url);

  if (modelUrl) {
    loadModelViewerScript();
    const viewer = document.createElement('model-viewer');
    viewer.className = 'viewer';
    viewer.setAttribute('src', modelUrl);
    if (posterUrl) viewer.setAttribute('poster', posterUrl);
    viewer.setAttribute('alt', `3D model of ${work.title_en || 'this work'}`);
    viewer.setAttribute('camera-controls', '');
    viewer.setAttribute('loading', 'lazy');
    viewer.setAttribute('reveal', 'interaction');   // 💡 โหลดโมเดลเมื่อผู้ชมกด ประหยัดเน็ต
    viewer.setAttribute('touch-action', 'pan-y');
    viewerBox.replaceChildren(viewer);
    return;
  }

  if (posterUrl) {
    viewerBox.replaceChildren(createImage(posterUrl, work.title_en || '', 'viewer'));
    return;
  }

  viewerBox.replaceChildren(createPlaceholder('3D model (GLB)', 'viewer'));
}

function loadModelViewerScript() {
  if (document.querySelector('script[data-model-viewer]')) return;
  const script = document.createElement('script');
  script.type = 'module';
  script.src = WORK_CONFIG.modelViewerSrc;
  script.dataset.modelViewer = '';
  document.head.appendChild(script);
}

// 5.4 เทียบ wireframe ⇄ render: ภาพ render อยู่ล่าง ภาพ wireframe ทับด้านบนแล้วตัดตามแถบ
function renderCompare(work) {
  const wireframeUrl = toSafeUrl(work.wireframe_url);
  const renderUrl = toSafeUrl(work.render_url);

  const frame = document.createElement('div');
  frame.className = 'compare';
  frame.style.setProperty('--pos', '50%');

  const bottom = renderUrl ? createImage(renderUrl, 'Final render', 'compare-img') : createPlaceholder('Render', 'compare-img');
  const top = wireframeUrl ? createImage(wireframeUrl, 'Wireframe', 'compare-img') : createPlaceholder('Wireframe', 'compare-img');
  top.classList.add('compare-top');

  const handle = document.createElement('div');
  handle.className = 'compare-handle';
  handle.setAttribute('aria-hidden', 'true');

  const slider = document.createElement('input');
  slider.type = 'range';
  slider.className = 'compare-slider';
  slider.min = '0';
  slider.max = '100';
  slider.value = '50';
  slider.setAttribute('aria-label', 'Drag to compare wireframe and render');
  slider.addEventListener('input', () => frame.style.setProperty('--pos', `${slider.value}%`));

  frame.append(bottom, top, handle, slider);
  compareBox.replaceChildren(frame);
}

// 5.5 แกลเลอรี: gallery ในฐานข้อมูลเป็น array ของ "url" หรือ { url, alt }
function renderGallery(work) {
  const items = Array.isArray(work.gallery) ? work.gallery : [];
  galleryImages = items
    .map((item) => (typeof item === 'string' ? { url: item, alt: '' } : { url: item?.url, alt: item?.alt || '' }))
    .map((item) => ({ url: toSafeUrl(item.url), alt: item.alt }));

  // 💡 ยังไม่มีภาพจริง → ช่องมีป้าย 3 ช่อง (กดไม่ได้)
  if (galleryImages.length === 0 || galleryImages.every((item) => !item.url)) {
    gallery.replaceChildren(...[1, 2, 3].map((number) => {
      const li = document.createElement('li');
      li.appendChild(createPlaceholder(`Gallery image ${number}`, 'gallery-thumb'));
      return li;
    }));
    galleryImages = [];
    return;
  }

  galleryImages = galleryImages.filter((item) => item.url);
  gallery.replaceChildren(...galleryImages.map((item, index) => {
    const li = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'gallery-btn';
    button.setAttribute('aria-label', `Open image ${index + 1} of ${galleryImages.length}`);
    button.appendChild(createImage(item.url, item.alt, 'gallery-thumb'));
    button.addEventListener('click', () => openLightbox(index));
    li.appendChild(button);
    return li;
  }));
}

// 5.6 ตัวช่วยสร้างภาพ / ช่องมีป้าย
function createImage(url, alt, className) {
  const img = document.createElement('img');
  img.className = className;
  img.src = url;
  img.alt = alt;
  img.loading = 'lazy';
  img.decoding = 'async';
  return img;
}

function createPlaceholder(label, className) {
  const box = document.createElement('div');
  box.className = `${className} placeholder`;
  box.textContent = label;
  return box;
}

// --- 6. งานก่อนหน้า / ถัดไป (ตามลำดับเดียวกับหน้า Works) ---
let neighbourWorks = { prev: null, next: null };

async function loadNeighbours(slug) {
  try {
    const response = await fetch(CONFIG.worksApi);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const works = await response.json();
    const index = works.findIndex((work) => work.slug === slug);
    if (index === -1) return;
    neighbourWorks = { prev: works[index - 1] || null, next: works[index + 1] || null };
    renderPager();
  } catch (error) {
    console.error('loadNeighbours:', error);   // ไม่มีปุ่มก่อนหน้า/ถัดไปก็ยังดูงานได้
  }
}

function renderPager() {
  setPagerLink(prevWork, neighbourWorks.prev);
  setPagerLink(nextWork, neighbourWorks.next);
}

function setPagerLink(link, work) {
  link.hidden = !work;
  if (!work) return;
  link.href = `/work/${encodeURIComponent(work.slug)}`;
  link.querySelector('.pager-label').textContent = getWorkTitle(work);
}

// --- 7. Lightbox ---
function openLightbox(index) {
  showLightboxImage(index);
  lightbox.showModal();
}

function showLightboxImage(index) {
  lightboxIndex = (index + galleryImages.length) % galleryImages.length;   // วนรอบ
  const item = galleryImages[lightboxIndex];
  lightboxImg.src = item.url;
  lightboxImg.alt = item.alt || `Image ${lightboxIndex + 1} of ${galleryImages.length}`;
  const single = galleryImages.length < 2;
  lightboxPrev.hidden = single;
  lightboxNext.hidden = single;
}

lightboxClose.addEventListener('click', () => lightbox.close());
lightboxPrev.addEventListener('click', () => showLightboxImage(lightboxIndex - 1));
lightboxNext.addEventListener('click', () => showLightboxImage(lightboxIndex + 1));
lightbox.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft') showLightboxImage(lightboxIndex - 1);
  if (event.key === 'ArrowRight') showLightboxImage(lightboxIndex + 1);
});
// กดพื้นมืดรอบภาพ = ปิด
lightbox.addEventListener('click', (event) => {
  if (event.target === lightbox) lightbox.close();
});

// --- 8. เปลี่ยนภาษา ---
document.addEventListener('langchange', () => {
  if (workNotFound) {
    workStatus.textContent = getText('workNotFound');
    return;
  }
  if (!currentWork) return;
  const title = getWorkTitle(currentWork);
  workTitle.textContent = title;
  document.title = `${title} — Toriyami`;
  renderDescription();
  renderPager();
});

// --- 9. เริ่มทำงาน ---
loadWork();
