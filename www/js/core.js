/* ===== أدوات الواجهة الأساسية ===== */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = (id, cls = '') => `<svg class="i ${cls}"><use href="#i-${id}"/></svg>`;
const fmt = n => Math.round(num(n)).toLocaleString('en-US');
const fmt1 = n => (Math.round(num(n) * 10) / 10).toLocaleString('en-US');

const UI = {
  view: 'summary',
  date: todayKey(),
  statsRange: 7,
  exCat: 'all',
  exSearch: '',
  pending: [],        // مرفقات الشات
  busy: false,
  fileTarget: 'chat',
  fileMeta: {},
  calMonth: null,
  calSel: null
};

/* ---------- توست ---------- */
let _toastT;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(_toastT);
  _toastT = setTimeout(() => t.classList.remove('show'), 2200);
}

function haptic(ms = 8) { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { } }

/* ---------- التنقل ---------- */
const VIEWS = {};
function go(v) {
  UI.view = v;
  $$('.view').forEach(el => el.classList.toggle('active', el.id === 'v-' + v));
  $$('.tab').forEach(el => el.classList.toggle('on', el.dataset.v === v));
  render();
}
function render() {
  const fn = VIEWS[UI.view];
  if (fn) fn($('#v-' + UI.view));
}
function setDate(k) {
  if (k > todayKey()) k = todayKey();
  UI.date = k;
  render();
}

/* ---------- الهيدر ---------- */
function headerHTML(title, withDate = true) {
  const p = Store.db.profile;
  const av = p.avatar ? `<img src="${p.avatar}" alt="">` : esc((p.name || 'ن').trim().charAt(0));
  const isToday = UI.date === todayKey();
  return `
  <div class="wrap">
    <div class="top">
      <div>
        <div class="eyebrow">${esc(longDate(UI.date))}</div>
        <div class="title">${title}</div>
      </div>
      <div class="actions">
        <button class="icon-btn" data-act="timeline" aria-label="السجل الزمني">${ic('cal')}</button>
        <button class="avatar" data-act="profile" aria-label="الملف الشخصي">${av}</button>
      </div>
    </div>
    ${withDate ? `
    <div class="datebar">
      <button data-act="day-prev" aria-label="اليوم اللي قبله">${ic('right')}</button>
      <span class="d">${esc(prettyDate(UI.date))}</span>
      <button data-act="day-next" aria-label="اليوم اللي بعده" ${isToday ? 'style="opacity:.25"' : ''}>${ic('left')}</button>
      ${isToday ? '' : `<button class="today-chip" data-act="day-today">النهاردة</button>`}
    </div>` : '<div style="height:12px"></div>'}
  </div>`;
}

/* ---------- الشيت ---------- */
const sheets = [];
function openSheet(title, bodyHTML, opts = {}) {
  const scrim = document.createElement('div');
  scrim.className = 'scrim';
  const sh = document.createElement('div');
  sh.className = 'sheet' + (opts.full ? ' full' : '');
  sh.innerHTML = `
    <div class="grab"></div>
    <div class="sheet-h"><h2>${title}</h2>${opts.noClose ? '' : `<button class="icon-btn" data-act="sheet-close" aria-label="قفل">${ic('x')}</button>`}</div>
    <div class="sheet-b">${bodyHTML}</div>`;
  document.body.append(scrim, sh);
  if (!opts.noClose) scrim.addEventListener('click', closeSheet);
  const rec = { scrim, sh, onClose: opts.onClose, noClose: opts.noClose };
  sheets.push(rec);
  requestAnimationFrame(() => requestAnimationFrame(() => { scrim.classList.add('show'); sh.classList.add('show'); }));
  // سحب لتحت للقفل
  if (!opts.noClose) enableDrag(sh);
  return sh;
}
function closeSheet() {
  const rec = sheets.pop();
  if (!rec) return;
  rec.scrim.classList.remove('show');
  rec.sh.classList.remove('show');
  setTimeout(() => { rec.scrim.remove(); rec.sh.remove(); }, 320);
  rec.onClose && rec.onClose();
}
function closeAllSheets() { while (sheets.length) closeSheet(); }
function topSheet() { return sheets[sheets.length - 1]?.sh; }

function enableDrag(sh) {
  const grab = sh.querySelector('.grab'), head = sh.querySelector('.sheet-h');
  let y0 = null, dy = 0;
  const start = e => { y0 = e.touches[0].clientY; dy = 0; sh.style.transition = 'none'; };
  const move = e => { if (y0 === null) return; dy = Math.max(0, e.touches[0].clientY - y0); sh.style.transform = `translateY(${dy}px)`; };
  const end = () => {
    if (y0 === null) return;
    sh.style.transition = ''; sh.style.transform = '';
    if (dy > 110) closeSheet();
    y0 = null;
  };
  [grab, head].forEach(el => {
    el.addEventListener('touchstart', start, { passive: true });
    el.addEventListener('touchmove', move, { passive: true });
    el.addEventListener('touchend', end);
  });
}

/* ---------- تأكيد ---------- */
function confirmBox(msg, okText = 'تأكيد', danger = true) {
  return new Promise(res => {
    let done = false;
    const sh = openSheet('متأكد؟', `
      <p class="muted mb">${esc(msg)}</p>
      <div class="row-btns">
        <button class="btn" data-x="no">إلغاء</button>
        <button class="btn ${danger ? 'accent' : 'primary'}" data-x="yes">${esc(okText)}</button>
      </div>`, { onClose: () => { if (!done) res(false); } });
    sh.querySelector('[data-x="yes"]').onclick = () => { done = true; res(true); closeSheet(); };
    sh.querySelector('[data-x="no"]').onclick = () => { done = true; res(false); closeSheet(); };
  });
}

/* ---------- اختيار مصدر الصورة/الفيديو ---------- */
function pickFile(target, kind, meta = {}) {
  UI.fileTarget = target;
  UI.fileMeta = meta;
  const map = { camera: '#in-camera', gallery: '#in-gallery', video: '#in-video', file: '#in-file', avatar: '#in-avatar', backup: '#in-backup' };
  const el = $(map[kind]);
  el.value = '';
  el.click();
}
function chooseSource(target, type, meta = {}) {
  const isVideo = type === 'video';
  const sh = openSheet(isVideo ? 'فيديو التمرين' : 'صورة الأكل', `
    <div class="list">
      <div class="li tap" data-x="cam"><span class="badge" style="background:var(--blue)">${ic(isVideo ? 'video' : 'camera')}</span><div class="t"><b>${isVideo ? 'صوّر فيديو دلوقتي' : 'صوّر بالكاميرا'}</b></div></div>
      <div class="li tap" data-x="gal"><span class="badge" style="background:var(--purple)">${ic('image')}</span><div class="t"><b>اختار من الملفات / المعرض</b></div></div>
    </div>`);
  sh.querySelector('[data-x="cam"]').onclick = () => { closeSheet(); pickFile(target, isVideo ? 'video' : 'camera', meta); };
  sh.querySelector('[data-x="gal"]').onclick = () => { closeSheet(); pickFile(target, isVideo ? 'file' : 'gallery', meta); };
}

/* ---------- الحلقات ---------- */
function ringsSVG(vals) {
  // vals: [{p, color}] من بره لجوه
  const R = [58, 43, 28], W = 12;
  return `<svg class="rings" viewBox="0 0 132 132">${vals.map((v, i) => {
    const r = R[i], c = 2 * Math.PI * r, off = c * (1 - Math.min(Math.max(v.p, 0), 1));
    return `<circle cx="66" cy="66" r="${r}" stroke="${v.color}" stroke-opacity=".2" stroke-width="${W}"/>
            <circle cx="66" cy="66" r="${r}" stroke="${v.color}" stroke-width="${W}" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${off.toFixed(2)}"/>`;
  }).join('')}</svg>`;
}

function levelPill(level, score) {
  const L = LEVELS[level];
  if (!L) return `<span class="pill"><span class="dot" style="background:var(--text3)"></span>مفيش تسجيلات</span>`;
  return `<span class="pill"><span class="dot" style="background:${L.color}"></span>${L.name}${score !== undefined ? ` · ${score}/100` : ''}</span>`;
}

function bar(p, color) {
  return `<div class="bar"><i style="width:${Math.min(100, Math.max(0, p * 100)).toFixed(1)}%;background:${color}"></i></div>`;
}

/* ---------- ماركداون مبسّط لردود المساعد ---------- */
function md(src) {
  const lines = esc(src).split('\n');
  let html = '', list = null, table = [];
  const inline = s => s
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/(^|\s)\*(\S[^*]*?)\*(?=\s|$)/g, '$1<i>$2</i>');
  const flushList = () => { if (list) { html += `</${list}>`; list = null; } };
  const flushTable = () => {
    if (!table.length) return;
    const rows = table.filter(r => !/^\s*\|?\s*:?-{2,}/.test(r));
    html += '<table>' + rows.map((r, i) => '<tr>' + r.replace(/^\s*\||\|\s*$/g, '').split('|').map(c => i === 0 ? `<th>${inline(c.trim())}</th>` : `<td>${inline(c.trim())}</td>`).join('') + '</tr>').join('') + '</table>';
    table = [];
  };
  for (const raw of lines) {
    const l = raw.trimEnd();
    if (/^\s*\|.*\|\s*$/.test(l)) { flushList(); table.push(l); continue; }
    flushTable();
    let m;
    if ((m = l.match(/^\s*#{1,4}\s+(.*)/))) { flushList(); html += `<h3>${inline(m[1])}</h3>`; }
    else if ((m = l.match(/^\s*[-•*]\s+(.*)/))) { if (list !== 'ul') { flushList(); html += '<ul>'; list = 'ul'; } html += `<li>${inline(m[1])}</li>`; }
    else if ((m = l.match(/^\s*\d+[.)]\s+(.*)/))) { if (list !== 'ol') { flushList(); html += '<ol>'; list = 'ol'; } html += `<li>${inline(m[1])}</li>`; }
    else if (!l.trim()) { flushList(); }
    else { flushList(); html += `<p>${inline(l)}</p>`; }
  }
  flushList(); flushTable();
  return html;
}

/* ---------- أوامر الأزرار (delegation) ---------- */
const ACT = {};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const fn = ACT[el.dataset.act];
  if (fn) { e.preventDefault(); fn(el, e); }
});

ACT['sheet-close'] = () => closeSheet();
ACT['day-prev'] = () => setDate(addDays(UI.date, -1));
ACT['day-next'] = () => { if (UI.date < todayKey()) setDate(addDays(UI.date, 1)); };
ACT['day-today'] = () => setDate(todayKey());
ACT['go'] = el => go(el.dataset.v);
