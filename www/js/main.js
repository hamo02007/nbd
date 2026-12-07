/* ===== التشغيل ===== */

/* توجيه الملفات اللي المستخدم اختارها */
async function onFiles(files) {
  files = [...files];
  if (!files.length) return;
  const target = UI.fileTarget, meta = UI.fileMeta || {};

  if (target === 'avatar') {
    const d = await compressImage(await fileToDataURL(files[0]), 256, 0.8);
    Store.db.profile.avatar = d; Store.save();
    $$('[data-x="av"]').forEach(b => b.innerHTML = `<img src="${d}" alt="">`);
    render(); return;
  }
  if (target === 'backup') return importBackup(files[0]);
  if (target === 'okok') return importOkok(files[0]);

  toast(files.length > 1 ? `بجهّز ${files.length} ملفات…` : 'بجهّز الملف…');
  const atts = [];
  for (const f of files) {
    try { atts.push(await prepareAttachment(f)); }
    catch (e) { toast(`مقدرتش أقرا ${f.name}: ${e.message}`); }
  }
  if (!atts.length) return;

  if (target === 'food-photo') {
    const meal = meta.meal || guessMeal();
    return aiQuick(`دي صورة أكلي في ${MEALS[meal]} (meal=${meal}) بتاريخ ${UI.date}. حدّد الأصناف وقدّر الكميات والسعرات والماكروز لكل صنف وسجّلها.`, atts);
  }
  if (target === 'workout-video') {
    return aiQuick(`ده فيديو تمرين ليا بتاريخ ${UI.date}. حدّد التمرين، عِدّ العدّات والجولات، قيّم الأداء (الفورمة والسرعة والأخطاء)، وسجّله.`, atts);
  }
  // الشات
  UI.pending.push(...atts);
  renderPending();
  // لو ملف ميزان واضح، ننبّه المستخدم
  const sheet = atts.find(a => a.kind === 'sheet');
  if (sheet && parseBodySheets(sheet.sheets).length) toast('ده شكله ملف ميزان — ابعته وأنا أحلله وأسجّله');
}

['#in-camera', '#in-gallery', '#in-video', '#in-file', '#in-avatar', '#in-backup'].forEach(id => {
  $(id).addEventListener('change', e => onFiles(e.target.files));
});

/* التاب بار */
$('#tabbar').addEventListener('click', e => {
  const t = e.target.closest('.tab'); if (!t) return;
  if (UI.view === t.dataset.v) { $('#v-' + UI.view).scrollTo({ top: 0, behavior: 'smooth' }); return; }
  go(t.dataset.v);
});

/* زرار الرجوع في أندرويد */
(function nativeSetup() {
  const P = window.Capacitor?.Plugins;
  if (!P) return;
  P.App?.addListener('backButton', () => {
    if (sheets.length) { if (!sheets[sheets.length - 1].noClose) closeSheet(); return; }
    if (UI.view !== 'summary') { go('summary'); return; }
    P.App.exitApp();
  });
  // لما التطبيق يرجع من الخلفية في يوم جديد
  P.App?.addListener('appStateChange', st => {
    if (st.isActive && UI.date < todayKey() && UI._lastToday !== todayKey()) { UI.date = todayKey(); UI._lastToday = todayKey(); render(); }
  });
})();

/* البداية */
Store.load();
applyTheme();
UI._lastToday = todayKey();
go('summary');
if (!Store.db.profile.name) setTimeout(() => openProfile(true), 350);
