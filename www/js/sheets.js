/* ===== السجل الزمني + الملف الشخصي + الإعدادات + الجسم + الخطط ===== */

/* ---------------- السجل الزمني ---------------- */
// الأسبوع يبدأ السبت
const WEEK_ORDER = [6, 0, 1, 2, 3, 4, 5];

function openTimeline(sel = UI.date) {
  UI.calSel = sel;
  const d = parseKey(sel);
  UI.calMonth = new Date(d.getFullYear(), d.getMonth(), 1);
  const sh = openSheet('السجل الزمني', `<div id="tl"></div>`, { full: true });
  drawTimeline(sh);
}
ACT['timeline'] = () => openTimeline();

function drawTimeline(sh) {
  const box = sh.querySelector('#tl');
  const m = UI.calMonth, y = m.getFullYear(), mo = m.getMonth();
  const first = new Date(y, mo, 1), daysIn = new Date(y, mo + 1, 0).getDate();
  const lead = WEEK_ORDER.indexOf(first.getDay());
  const t = todayKey();
  const lvCount = [0, 0, 0, 0, 0, 0];
  let cells = '';
  for (let i = 0; i < lead; i++) cells += `<div class="d out"></div>`;
  for (let day = 1; day <= daysIn; day++) {
    const k = dkey(new Date(y, mo, day));
    const s = Calc.day(k);
    lvCount[s.level]++;
    const L = LEVELS[s.level];
    cells += `<button class="d ${L ? 'lv lv' + s.level : ''} ${k === t ? 'today' : ''} ${k === UI.calSel ? 'sel' : ''} ${k > t ? 'future' : ''}" data-k="${k}" ${L ? `style="background:${L.color}"` : ''} ${k > t ? 'disabled' : ''}>${day}</button>`;
  }
  const canNext = new Date(y, mo + 1, 1) <= new Date();
  box.innerHTML = `
    <div class="cal-h">
      <button class="icon-btn" data-x="prev" aria-label="الشهر اللي فات">${ic('right')}</button>
      <b>${AR_MONTHS[mo]} ${y}</b>
      <button class="icon-btn" data-x="next" ${canNext ? '' : 'disabled style="opacity:.3"'} aria-label="الشهر الجاي">${ic('left')}</button>
    </div>
    <div class="cal">
      ${WEEK_ORDER.map(i => `<div class="dn">${AR_SHORT[i]}</div>`).join('')}
      ${cells}
    </div>
    <div class="legend">${[5, 4, 3, 2, 1].map(l => `<span><i style="background:${LEVELS[l].color}"></i>${LEVELS[l].name} (${lvCount[l]})</span>`).join('')}<span><i style="background:var(--card2)"></i>مفيش تسجيل</span></div>
    <div id="tl-day" class="mt"></div>`;
  box.querySelector('[data-x="prev"]').onclick = () => { UI.calMonth = new Date(y, mo - 1, 1); drawTimeline(sh); };
  box.querySelector('[data-x="next"]').onclick = () => { if (canNext) { UI.calMonth = new Date(y, mo + 1, 1); drawTimeline(sh); } };
  box.querySelector('.cal').onclick = e => {
    const b = e.target.closest('[data-k]'); if (!b || b.disabled) return;
    UI.calSel = b.dataset.k;
    box.querySelectorAll('.cal .sel').forEach(x => x.classList.remove('sel'));
    b.classList.add('sel');
    drawDayDetail(sh);
    haptic();
  };
  drawDayDetail(sh);
}

function drawDayDetail(sh) {
  const k = UI.calSel, s = Calc.day(k), t = Calc.targets();
  const el = sh.querySelector('#tl-day');
  const meals = Object.entries(MEALS).map(([mk, mn]) => {
    const it = s.foods.filter(f => (f.meal || 'snack') === mk);
    return it.length ? `<div class="li"><div class="t"><b>${mn}</b><span>${it.map(f => esc(f.name)).join('، ')}</span></div><div class="v num">${fmt(it.reduce((a, f) => a + num(f.kcal), 0))}</div></div>` : '';
  }).join('');
  el.innerHTML = `
    <div class="card">
      <div class="card-h">${esc(longDate(k))} ${levelPill(s.level, s.hasData ? s.score : undefined)}</div>
      <div class="grid3 wide4">
        <div><div class="tiny">أكل</div><b class="num">${fmt(s.kcalIn)}</b> <span class="tiny">/${fmt(t.kcal)}</span></div>
        <div><div class="tiny">حرق</div><b class="num">${fmt(s.burn)}</b></div>
        <div><div class="tiny">دقايق</div><b class="num">${fmt1(s.minutes)}</b></div>
        <div><div class="tiny">عدّات</div><b class="num">${fmt(s.reps)}</b></div>
        <div><div class="tiny">بروتين</div><b class="num">${fmt(s.p)}ج</b></div>
        <div><div class="tiny">مياه</div><b class="num">${s.water}</b></div>
      </div>
    </div>
    ${s.works.length ? `<div class="section-h"><h3>التمارين</h3></div><div class="list">${s.works.map(w => `
      <div class="li"><span class="badge" style="background:${CATEGORIES[w.cat]?.color || '#888'}">${ic(w.cat === 'cardio' ? 'pulse' : 'dumbbell')}</span>
      <div class="t"><b>${esc(w.name)}</b><span class="num">${w.type === 'reps' ? (w.sets || []).map(x => x.reps + (num(x.weight) ? '×' + x.weight + 'كجم' : '')).join(' / ') : ''}${w.minutes ? ' ' + w.minutes + ' د' : ''}${w.distance ? ' · ' + w.distance + ' كم' : ''}</span></div>
      <div class="v num">${Calc.workoutKcal(w)}</div></div>`).join('')}</div>` : ''}
    ${meals ? `<div class="section-h"><h3>الأكل</h3></div><div class="list">${meals}</div>` : ''}
    ${s.body.length ? `<div class="section-h"><h3>القياسات</h3></div><div class="list">${s.body.map(b => `<div class="li"><div class="t"><b class="num">${fmt1(b.weight)} كجم</b><span class="num">${b.bodyFat ? 'دهون ' + b.bodyFat + '% · ' : ''}${b.muscle ? 'عضل ' + b.muscle : ''}</span></div></div>`).join('')}</div>` : ''}
    ${!s.hasData ? `<div class="empty">مفيش حاجة متسجّلة اليوم ده</div>` : ''}
    <button class="btn primary block mt" data-x="open">افتح اليوم ده وعدّل فيه</button>`;
  el.querySelector('[data-x="open"]').onclick = () => { closeAllSheets(); UI.date = k; go('summary'); };
}

/* ---------------- الملف الشخصي ---------------- */
ACT['profile'] = () => openProfile();
function openProfile(welcome = false) {
  const p = Store.db.profile, t = Calc.targets();
  const sh = openSheet(welcome ? 'أهلاً بيك في نبض' : 'الملف الشخصي', `
    ${welcome ? `<div class="welcome"><div class="logo">${ic('heart')}</div><p class="muted">دخّل بياناتك عشان أحسبلك احتياجك من السعرات وأظبط الأهداف. تقدر تغيّرها بعدين.</p></div>` : ''}
    <div style="display:flex;align-items:center;gap:14px" class="mb">
      <button class="avatar" style="width:68px;height:68px;font-size:26px" data-x="av">${p.avatar ? `<img src="${p.avatar}" alt="">` : esc((p.name || 'ن').charAt(0))}</button>
      <div style="flex:1"><div class="field" style="margin:0"><label>الاسم</label><input class="inp" id="pf-name" value="${esc(p.name)}" placeholder="اسمك"></div></div>
    </div>
    <div class="fgrid">
      <div class="field"><label>النوع</label><select class="inp" id="pf-gender"><option value="male" ${p.gender === 'male' ? 'selected' : ''}>ذكر</option><option value="female" ${p.gender === 'female' ? 'selected' : ''}>أنثى</option></select></div>
      <div class="field"><label>تاريخ الميلاد</label><input class="inp" id="pf-birth" type="date" value="${esc(p.birth)}"></div>
      <div class="field"><label>الطول (سم)</label><input class="inp num" id="pf-height" type="number" inputmode="decimal" value="${p.height || ''}"></div>
      <div class="field"><label>الوزن (كجم)</label><input class="inp num" id="pf-weight" type="number" inputmode="decimal" value="${p.weight || ''}"></div>
      <div class="field"><label>الوزن المستهدف</label><input class="inp num" id="pf-target" type="number" inputmode="decimal" value="${p.targetWeight || ''}"></div>
      <div class="field"><label>هدفك</label><select class="inp" id="pf-goal">${Object.entries(GOALS).map(([k, g]) => `<option value="${k}" ${p.goal === k ? 'selected' : ''}>${g.name}</option>`).join('')}</select></div>
    </div>
    <div class="field"><label>مستوى نشاطك العادي</label><select class="inp" id="pf-act">${Object.entries(ACTIVITY_FACTORS).map(([k, a]) => `<option value="${k}" ${p.activity === k ? 'selected' : ''}>${a.name}</option>`).join('')}</select></div>

    <div class="section-h"><h3>الأهداف اليومية</h3></div>
    <div class="fgrid">
      <div class="field"><label>حرق التمارين (سعرة)</label><input class="inp num" id="pf-burn" type="number" inputmode="numeric" value="${p.burnGoal}"></div>
      <div class="field"><label>دقايق التمرين</label><input class="inp num" id="pf-min" type="number" inputmode="numeric" value="${p.minutesGoal}"></div>
      <div class="field"><label>المياه (كوبايات)</label><input class="inp num" id="pf-water" type="number" inputmode="numeric" value="${p.waterGoal}"></div>
      <div class="field"><label>سعرات الأكل (فاضي = تلقائي)</label><input class="inp num" id="pf-kcal" type="number" inputmode="numeric" value="${p.kcalOverride || ''}" placeholder="${t.kcal}"></div>
    </div>
    <div class="card">
      <div class="grid3">
        <div><div class="tiny">الحرق وقت الراحة BMR</div><b class="num">${fmt(Calc.bmr())}</b></div>
        <div><div class="tiny">احتياجك اليومي TDEE</div><b class="num">${fmt(Calc.tdee())}</b></div>
        <div><div class="tiny">BMI</div><b class="num">${Calc.bmi() || '—'}</b></div>
      </div>
      <div class="tiny mt">بروتين ${t.protein}ج · كارب ${t.carbs}ج · دهون ${t.fat}ج — تقديرات بمعادلة Mifflin-St Jeor مش تشخيص طبي.</div>
    </div>
    <button class="btn green block" id="pf-save">${ic('check')} حفظ</button>

    ${welcome ? '' : `
    <div class="section-h"><h3>الإعدادات</h3></div>
    <div class="list">
      <div class="li tap" data-x="ai"><span class="badge" style="background:var(--purple)">${ic('spark')}</span><div class="t"><b>الذكاء الاصطناعي</b><span>${AI.ready() ? esc(PROVIDERS[Store.db.settings.ai.provider]?.name) : 'مش متظبط'}</span></div>${ic('left')}</div>
      <div class="li tap" data-x="theme"><span class="badge" style="background:#333">${ic('gear')}</span><div class="t"><b>المظهر</b><span>${Store.db.settings.theme === 'dark' ? 'داكن (أسود OLED)' : 'فاتح'}</span></div>${ic('left')}</div>
      <div class="li tap" data-x="export"><span class="badge" style="background:var(--blue)">${ic('file')}</span><div class="t"><b>نسخة احتياطية</b><span>صدّر كل بياناتك في ملف</span></div>${ic('left')}</div>
      <div class="li tap" data-x="import"><span class="badge" style="background:var(--green)">${ic('repeat')}</span><div class="t"><b>استرجاع نسخة</b><span>من ملف JSON</span></div>${ic('left')}</div>
      <div class="li tap" data-x="reset"><span class="badge" style="background:var(--red)">${ic('trash')}</span><div class="t"><b style="color:var(--red)">مسح كل البيانات</b></div></div>
    </div>`}
  `, { noClose: welcome });
  const g = id => sh.querySelector(id);
  g('[data-x="av"]').onclick = () => pickFile('avatar', 'avatar');
  g('#pf-save').onclick = () => {
    Object.assign(p, {
      name: g('#pf-name').value.trim(), gender: g('#pf-gender').value, birth: g('#pf-birth').value,
      height: num(g('#pf-height').value), weight: num(g('#pf-weight').value), targetWeight: num(g('#pf-target').value),
      goal: g('#pf-goal').value, activity: g('#pf-act').value,
      burnGoal: num(g('#pf-burn').value, 400), minutesGoal: num(g('#pf-min').value, 30), waterGoal: num(g('#pf-water').value, 8),
      kcalOverride: num(g('#pf-kcal').value)
    });
    if (!p.name) return toast('اكتب اسمك الأول');
    Store.save(); closeSheet(); render(); toast('اتحفظ ✓');
  };
  if (!welcome) {
    g('[data-x="ai"]').onclick = () => openAISettings();
    g('[data-x="theme"]').onclick = () => {
      Store.db.settings.theme = Store.db.settings.theme === 'dark' ? 'light' : 'dark';
      applyTheme(); Store.save(); closeSheet(); openProfile();
    };
    g('[data-x="export"]').onclick = exportBackup;
    g('[data-x="import"]').onclick = () => pickFile('backup', 'backup');
    g('[data-x="reset"]').onclick = async () => {
      if (!(await confirmBox('ده هيمسح كل الأكل والتمارين والقياسات والإعدادات نهائياً. اعمل نسخة احتياطية الأول لو محتاجها.', 'امسح كل حاجة'))) return;
      localStorage.removeItem(KEY); location.reload();
    };
  }
}

function applyTheme() {
  const th = Store.db.settings.theme;
  document.documentElement.dataset.theme = th;
  $('meta[name="theme-color"]').content = th === 'dark' ? '#000000' : '#F2F2F7';
  const SB = window.Capacitor?.Plugins?.StatusBar;
  if (SB) {
    SB.setStyle({ style: th === 'dark' ? 'DARK' : 'LIGHT' }).catch(() => { });
    SB.setBackgroundColor({ color: th === 'dark' ? '#000000' : '#F2F2F7' }).catch(() => { });
  }
}

/* ---------------- إعدادات الذكاء الاصطناعي ---------------- */
ACT['ai-settings'] = () => openAISettings();
function openAISettings() {
  const c = Store.db.settings.ai;
  const sh = openSheet('الذكاء الاصطناعي', `
    <p class="muted mb">المفتاح بيتخزّن على جهازك بس، والطلبات بتروح مباشرة من التطبيق لمزوّد الخدمة اللي هتختاره.</p>
    <div class="field"><label>المزوّد</label><select class="inp" id="ai-prov">${Object.entries(PROVIDERS).map(([k, p]) => `<option value="${k}" ${c.provider === k ? 'selected' : ''}>${p.name}</option>`).join('')}</select></div>
    <div class="field"><label>مفتاح الـ API <span class="tiny" id="ai-hint"></span></label><input class="inp" id="ai-key" type="password" value="${esc(c.key)}" placeholder="الصق المفتاح هنا" autocomplete="off" style="direction:ltr;text-align:left"></div>
    <div class="field" id="ai-base-f"><label>عنوان الـ API (للخدمات المتوافقة مع OpenAI زي OpenRouter)</label><input class="inp" id="ai-base" value="${esc(c.baseUrl)}" style="direction:ltr;text-align:left"></div>
    <div class="field"><label>الموديل</label>
      <div style="display:flex;gap:8px"><input class="inp" id="ai-model" list="ai-models" value="${esc(c.model)}" style="direction:ltr;text-align:left"><button class="btn sm" id="ai-list" style="white-space:nowrap">جيب الموديلات</button></div>
      <datalist id="ai-models"></datalist>
      <div class="tiny" style="margin:6px 4px 0">اختار موديل بيدعم الصور (Vision). Gemini هو الوحيد هنا اللي بيقرا الفيديو كامل؛ الباقيين بياخدوا لقطات منه.</div>
    </div>
    <div class="row-btns">
      <button class="btn" id="ai-test">جرّب الاتصال</button>
      <button class="btn green" id="ai-save">${ic('check')} حفظ</button>
    </div>
    <div id="ai-res" class="tiny mt"></div>`);
  const g = id => sh.querySelector(id);
  const sync = () => {
    const pv = g('#ai-prov').value;
    g('#ai-base-f').classList.toggle('hidden', pv !== 'openai');
    g('#ai-hint').textContent = '(' + PROVIDERS[pv].keyHint + ')';
  };
  sync();
  g('#ai-prov').onchange = () => { g('#ai-model').value = PROVIDERS[g('#ai-prov').value].model; sync(); };
  const collect = () => ({ provider: g('#ai-prov').value, key: g('#ai-key').value.trim(), model: g('#ai-model').value.trim(), baseUrl: g('#ai-base').value.trim() || 'https://api.openai.com/v1' });
  g('#ai-list').onclick = async () => {
    const old = { ...c }; Object.assign(c, collect());
    g('#ai-res').textContent = 'بجيب الموديلات…';
    try {
      const list = await AI.listModels();
      g('#ai-models').innerHTML = list.map(m => `<option value="${esc(m)}">`).join('');
      g('#ai-res').textContent = `لقيت ${list.length} موديل — اضغط على خانة الموديل واختار.`;
    } catch (e) { g('#ai-res').textContent = '⚠️ ' + e.message; Object.assign(c, old); }
  };
  g('#ai-test').onclick = async () => {
    const old = { ...c }; Object.assign(c, collect());
    g('#ai-res').innerHTML = '<span class="spin"></span>';
    try {
      const r = await AI.send([{ role: 'user', text: 'رد بكلمة واحدة: تمام' }]);
      g('#ai-res').textContent = '✓ شغال: ' + r.slice(0, 80);
    } catch (e) { g('#ai-res').textContent = '⚠️ ' + e.message; }
    Object.assign(c, old);
  };
  g('#ai-save').onclick = () => {
    Object.assign(c, collect());
    Store.save(); closeSheet(); render(); toast('اتحفظ ✓');
  };
}

/* ---------------- قياسات الجسم ---------------- */
ACT['body'] = () => openBody();
function openBody() {
  const list = [...Store.db.body].sort((a, b) => b.date.localeCompare(a.date));
  const last = list[0];
  const asc = [...list].reverse().slice(-30);
  const sh = openSheet('قياسات الجسم', `
    <div class="row-btns mb">
      <button class="btn" data-x="okok">${ic('file')} استيراد من OKOK</button>
      <button class="btn" data-x="add">${ic('plus')} قياس يدوي</button>
    </div>
    ${last ? `<div class="grid3 wide4 mb">
      ${statBox('الوزن', fmt1(last.weight), 'كجم', '#BF5AF2')}
      ${last.bodyFat ? statBox('دهون', fmt1(last.bodyFat), '%', '#FFD60A') : ''}
      ${last.muscle ? statBox('عضل', fmt1(last.muscle), '', '#30D158') : ''}
      ${last.water ? statBox('مياه الجسم', fmt1(last.water), '%', '#64D2FF') : ''}
      ${last.visceral ? statBox('دهون حشوية', fmt1(last.visceral), '', '#FF9F0A') : ''}
      ${last.bmr ? statBox('BMR', fmt(last.bmr), 'سعرة', '#FF375F') : ''}
      ${statBox('BMI', last.bmi ? fmt1(last.bmi) : Calc.bmi() || '—', '', '#5E5CE6')}
      ${last.bodyAge ? statBox('عمر الجسم', fmt(last.bodyAge), 'سنة', '#66D4CF') : ''}
    </div>
    <div class="card"><div class="card-h">${ic('pulse')} الوزن</div>${lineChartSVG([{ vals: asc.map(b => num(b.weight) || null), color: '#BF5AF2' }], asc.map(b => shortLbl(b.date)))}</div>` : `<div class="empty">مفيش قياسات لسه. صدّر ملف من تطبيق OKOK International (Excel أو PDF) واستورده هنا.</div>`}
    ${list.length ? `<div class="section-h"><h3>كل القياسات</h3>${AI.ready() ? `<button class="link" data-x="ai">حلّلها بالذكاء</button>` : ''}</div>
    <div class="list">${list.map(b => `<div class="li"><div class="t"><b class="num">${fmt1(b.weight)} كجم</b><span class="num">${esc(b.date)}${b.bodyFat ? ' · دهون ' + b.bodyFat + '%' : ''}${b.muscle ? ' · عضل ' + b.muscle : ''}${b.src ? ' · ' + esc(b.src) : ''}</span></div>
      <button class="icon-btn" style="width:32px;height:32px" data-del="${b.id}">${ic('trash')}</button></div>`).join('')}</div>` : ''}`, { full: true });
  sh.querySelector('[data-x="okok"]').onclick = () => pickFile('okok', 'file');
  sh.querySelector('[data-x="add"]').onclick = () => openBodyForm();
  const aiBtn = sh.querySelector('[data-x="ai"]');
  if (aiBtn) aiBtn.onclick = () => { closeAllSheets(); aiQuick('حلّل قياسات جسمي المتسجّلة (الوزن والدهون والعضل والمياه والدهون الحشوية) واتجاهها، وقولي محتاج أعدّل إيه في أكلي وتمريني.'); };
  sh.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
    if (!(await confirmBox('تحذف القياس ده؟', 'حذف'))) return;
    Store.db.body = Store.db.body.filter(x => x.id !== b.dataset.del);
    Store.save(); closeAllSheets(); render(); openBody();
  });
}

function openBodyForm() {
  const F = [['weight', 'الوزن (كجم)'], ['bodyFat', 'دهون %'], ['muscle', 'كتلة العضل'], ['water', 'مياه الجسم %'], ['visceral', 'دهون حشوية'], ['bmr', 'BMR'], ['bone', 'كتلة العظم'], ['bodyAge', 'عمر الجسم']];
  const sh = openSheet('قياس جديد', `
    <div class="field"><label>التاريخ</label><input class="inp" id="bf-date" type="date" value="${UI.date}" max="${todayKey()}"></div>
    <div class="fgrid">${F.map(([k, n]) => `<div class="field"><label>${n}</label><input class="inp num" data-f="${k}" type="number" inputmode="decimal"></div>`).join('')}</div>
    <button class="btn green block" id="bf-save">${ic('check')} حفظ</button>`);
  sh.querySelector('#bf-save').onclick = () => {
    const rec = { date: sh.querySelector('#bf-date').value || todayKey(), src: 'يدوي' };
    sh.querySelectorAll('[data-f]').forEach(i => { if (num(i.value)) rec[i.dataset.f] = num(i.value); });
    if (!rec.weight) return toast('اكتب الوزن على الأقل');
    const h = num(Store.db.profile.height) / 100;
    if (h) rec.bmi = round(rec.weight / (h * h), 1);
    saveBodyRecords([rec]);
    Store.save(); closeAllSheets(); render(); openBody(); toast('اتحفظ ✓');
  };
}

/* استيراد ملف OKOK */
async function importOkok(file) {
  toast('بقرا الملف…');
  let att;
  try { att = await prepareAttachment(file); }
  catch (e) { return toast('مقدرتش أقرا الملف: ' + e.message); }
  let recs = att.kind === 'sheet' ? parseBodySheets(att.sheets) : [];
  if (recs.length) return previewBody(recs, file.name);
  // PDF أو جدول مش واضح → الذكاء الاصطناعي
  if (!AI.ready()) return toast('الملف ده محتاج الذكاء الاصطناعي يقراه — ضيف مفتاح API');
  closeAllSheets();
  aiQuick(`ده ملف مُصدَّر من تطبيق الميزان الذكي OKOK International. استخرج كل القياسات بالتواريخ في بلوك add_body، وبعدين حلّلها باختصار (اتجاه الوزن والدهون والعضل والمياه والحشوية).`, [att]);
}

function previewBody(recs, name) {
  recs.sort((a, b) => b.date.localeCompare(a.date));
  const sh = openSheet('لقيت قياسات', `
    <p class="muted mb">${recs.length} قياس في "${esc(name)}". راجعهم واحفظ.</p>
    <div class="list">${recs.slice(0, 50).map(r => `<div class="li"><div class="t"><b class="num">${esc(r.date)} — ${fmt1(r.weight)} كجم</b>
      <span class="num">${['bodyFat', 'muscle', 'water', 'visceral', 'bmr'].filter(f => r[f]).map(f => ({ bodyFat: 'دهون', muscle: 'عضل', water: 'مياه', visceral: 'حشوية', bmr: 'BMR' }[f] + ' ' + r[f])).join(' · ')}</span></div></div>`).join('')}
      ${recs.length > 50 ? `<div class="empty">+ ${recs.length - 50} كمان</div>` : ''}</div>
    <button class="btn green block" id="pb-save">${ic('check')} احفظ الكل</button>`);
  sh.querySelector('#pb-save').onclick = () => {
    const n = saveBodyRecords(recs);
    Store.save(); closeAllSheets(); render(); toast(`اتحفظ ${n} قياس جديد ✓`); openBody();
  };
}

/* ---------------- الخطط ---------------- */
ACT['plans'] = () => openPlans();
function openPlans() {
  const plans = Store.db.plans;
  const sh = openSheet('خططي', `
    <div class="row-btns mb">
      <button class="btn" data-q="اعملي خطة تمارين أسبوعية مناسبة لهدفي ومستوايا، بالتمارين والجولات والعدّات لكل يوم.">${ic('dumbbell')} خطة تمارين</button>
      <button class="btn" data-q="اعملي خطة غذائية أسبوعية بأكل مصري سهل ومتاح، بالسعرات والماكروز لكل وجبة على حسب احتياجي.">${ic('food')} خطة أكل</button>
    </div>
    ${plans.length ? `<div class="list">${plans.map(p => `<div class="li tap" data-id="${p.id}"><span class="badge" style="background:${p.kind === 'meal' ? 'var(--green)' : 'var(--orange)'}">${ic(p.kind === 'meal' ? 'food' : 'dumbbell')}</span>
      <div class="t"><b>${esc(p.title || 'خطة')}</b><span>${(p.days || []).length} يوم · ${esc(p.created || '')}</span></div>${ic('left')}</div>`).join('')}</div>`
      : `<div class="empty">لسه مفيش خطط. اضغط فوق والمساعد هيعملك خطة على مقاسك.</div>`}`, { full: true });
  sh.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { closeAllSheets(); aiQuick(b.dataset.q); });
  sh.querySelectorAll('[data-id]').forEach(li => li.onclick = () => openPlan(li.dataset.id));
}

function openPlan(id) {
  const p = Store.db.plans.find(x => x.id === id); if (!p) return;
  const isMeal = p.kind === 'meal';
  const sh = openSheet(esc(p.title || 'خطة'), `
    ${p.summary ? `<div class="card"><div class="msg" style="max-width:100%;padding:0;background:none;border:0">${md(p.summary)}</div></div>` : ''}
    ${(p.days || []).map((d, i) => `
      <div class="section-h"><h3>${esc(d.title || 'يوم ' + (i + 1))}</h3><button class="link" data-day="${i}">${isMeal ? 'سجّلها النهاردة' : 'ضيفها للجدول'}</button></div>
      <div class="list">${(d.items || []).map(it => `<div class="li"><div class="t"><b>${esc(it.name)}</b><span>${esc(it.detail || '')}${!isMeal && num(it.sets) ? ` ${it.sets} جولات${it.reps ? ' × ' + it.reps + ' عدّة' : ''}` : ''}${!isMeal && num(it.minutes) ? ` ${it.minutes} د` : ''}${isMeal && it.meal ? ' · ' + (MEALS[it.meal] || '') : ''}</span></div>${isMeal && it.kcal ? `<div class="v num">${fmt(it.kcal)}</div>` : ''}</div>`).join('') || '<div class="empty">راحة</div>'}</div>`).join('')}
    <button class="btn danger block mt" data-x="del">${ic('trash')} حذف الخطة</button>`, { full: true });
  sh.querySelectorAll('[data-day]').forEach(b => b.onclick = () => {
    const d = p.days[+b.dataset.day];
    if (isMeal) {
      (d.items || []).forEach(x => Store.db.foods.push({ id: uid(), date: UI.date, time: nowTime(), meal: MEALS[x.meal] ? x.meal : 'snack', name: x.name, qty: 1, unit: x.detail || '', kcal: num(x.kcal), p: num(x.protein), c: num(x.carbs), f: num(x.fat), src: 'plan' }));
    } else {
      (d.items || []).forEach(x => addWorkoutFromAI(x, UI.date));
    }
    Store.save(); render(); toast(`اتضاف لـ ${prettyDate(UI.date)} ✓`);
  });
  sh.querySelector('[data-x="del"]').onclick = async () => {
    if (!(await confirmBox('تحذف الخطة دي؟', 'حذف'))) return;
    Store.db.plans = Store.db.plans.filter(x => x.id !== id);
    Store.save(); closeAllSheets(); render(); openPlans();
  };
}

/* ---------------- النسخ الاحتياطي ---------------- */
async function exportBackup() {
  const json = JSON.stringify(Store.db);
  const name = `nabd-backup-${todayKey()}.json`;
  const P = window.Capacitor?.Plugins;
  try {
    if (window.Capacitor?.isNativePlatform?.() && P?.Filesystem && P?.Share) {
      const r = await P.Filesystem.writeFile({ path: name, data: json, directory: 'CACHE', encoding: 'utf8' });
      await P.Share.share({ title: 'نسخة احتياطية من نبض', files: [r.uri] });
      return;
    }
  } catch (e) { if (!String(e.message || e).toLowerCase().includes('cancel')) toast('مشكلة في المشاركة: ' + (e.message || e)); return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

async function importBackup(file) {
  try {
    const data = JSON.parse(await file.text());
    if (!data || !data.profile || !Array.isArray(data.foods)) throw new Error('الملف مش نسخة احتياطية من نبض');
    if (!(await confirmBox('ده هيستبدل بياناتك الحالية بالنسخة دي. نكمل؟', 'استرجاع', false))) return;
    Store.db = deepMerge(structuredClone(DEFAULT_DB), data);
    Store.save(); Store.saveNow(); applyTheme(); closeAllSheets(); render(); toast('اترجعت البيانات ✓');
  } catch (e) { toast('⚠️ ' + e.message); }
}
