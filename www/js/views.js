/* ===== الملخص + الأكل + التمارين ===== */

/* ---------------- الملخص ---------------- */
VIEWS.summary = el => {
  const s = Calc.day(UI.date), t = Calc.targets();
  const body = Calc.latestBody();
  const streak = Calc.streak();
  // آخر 7 أيام لحد اليوم المختار
  const week = [];
  for (let i = 6; i >= 0; i--) week.push(Calc.day(addDays(UI.date, -i)));

  el.innerHTML = headerHTML('الملخص') + `
  <div class="wrap">
    <div class="card tap" data-act="timeline">
      <div class="card-h">${ic('flame')} النشاط ${levelPill(s.level, s.hasData ? s.score : undefined)}<span class="chev">${ic('left')}</span></div>
      <div class="rings-card">
        ${ringsSVG([
          { p: s.burn / t.burn, color: '#FF375F' },
          { p: s.minutes / t.minutes, color: '#30D158' },
          { p: s.kcalIn / t.kcal, color: '#64D2FF' }
        ])}
        <div class="ring-legend">
          <div><div class="lbl" style="color:#FF375F">حرق التمارين</div><div class="val num">${fmt(s.burn)}<small>/${fmt(t.burn)} سعرة</small></div></div>
          <div><div class="lbl" style="color:#30D158">دقايق التمرين</div><div class="val num">${fmt1(s.minutes)}<small>/${t.minutes} د</small></div></div>
          <div><div class="lbl" style="color:#64D2FF">الأكل</div><div class="val num">${fmt(s.kcalIn)}<small>/${fmt(t.kcal)} سعرة</small></div></div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-h">${ic('cal')} آخر 7 أيام <span class="meta">${streak ? `${streak} يوم تمرين ورا بعض` : ''}</span></div>
      <div class="week">${week.map(d => {
        const L = LEVELS[d.level];
        const dd = parseKey(d.date);
        return `<div class="c ${d.date === todayKey() ? 'today' : ''}" data-act="open-day" data-d="${d.date}">
          <b style="${L ? `background:${L.color};color:#000` : ''}">${dd.getDate()}</b>${AR_SHORT[dd.getDay()]}</div>`;
      }).join('')}</div>
    </div>

    <div class="grid-wide">
      <div class="card tap" data-act="go" data-v="food">
        <div class="card-h" style="color:var(--green)">${ic('food')} التغذية<span class="chev">${ic('left')}</span></div>
        <div class="big num">${fmt(s.kcalIn)}<small>سعرة</small></div>
        <div class="muted">${s.kcalIn > t.kcal ? `زيادة ${fmt(s.kcalIn - t.kcal)} عن هدفك` : `فاضل ${fmt(t.kcal - s.kcalIn)} سعرة`}</div>
        <div class="macros">
          ${macroBox('بروتين', s.p, t.protein, '#FF375F')}
          ${macroBox('كارب', s.c, t.carbs, '#FF9F0A')}
          ${macroBox('دهون', s.f, t.fat, '#FFD60A')}
        </div>
      </div>

      <div class="card tap" data-act="go" data-v="workout">
        <div class="card-h" style="color:var(--orange)">${ic('dumbbell')} التمارين<span class="chev">${ic('left')}</span></div>
        <div class="big num">${s.works.length}<small>تمرين</small></div>
        <div class="grid3 mt">
          <div><div class="tiny">جولات</div><b class="num">${fmt(s.sets)}</b></div>
          <div><div class="tiny">عدّات</div><b class="num">${fmt(s.reps)}</b></div>
          <div><div class="tiny">حجم (كجم)</div><b class="num">${fmt(s.volume)}</b></div>
        </div>
        <div class="muted mt">${s.works.slice(0, 3).map(w => esc(w.name)).join('، ') || 'لسه مفيش تمارين'}</div>
      </div>

      <div class="card">
        <div class="card-h" style="color:var(--cyan)">${ic('drop')} المياه</div>
        <div style="display:flex;align-items:center;gap:12px">
          <div class="big num" style="flex:1">${s.water}<small>/ ${t.water} كوباية</small></div>
          <button class="icon-btn" data-act="water" data-n="-1" aria-label="ناقص">−</button>
          <button class="icon-btn" data-act="water" data-n="1" style="background:var(--cyan);color:#000" aria-label="زود">${ic('plus')}</button>
        </div>
        <div class="mt">${bar(s.water / t.water, 'var(--cyan)')}</div>
      </div>

      <div class="card tap" data-act="body">
        <div class="card-h" style="color:var(--purple)">${ic('scale')} قياسات الجسم<span class="chev">${ic('left')}</span></div>
        ${body ? `
          <div class="big num">${fmt1(body.weight)}<small>كجم</small></div>
          <div class="grid3 mt">
            <div><div class="tiny">دهون</div><b class="num">${body.bodyFat ? fmt1(body.bodyFat) + '%' : '—'}</b></div>
            <div><div class="tiny">عضل</div><b class="num">${body.muscle ? fmt1(body.muscle) : '—'}</b></div>
            <div><div class="tiny">BMI</div><b class="num">${body.bmi ? fmt1(body.bmi) : (Calc.bmi() || '—')}</b></div>
          </div>
          <div class="tiny mt">آخر قياس: ${esc(prettyDate(body.date))}${body.src ? ' · ' + esc(body.src) : ''}</div>`
        : `<div class="muted">سجّل وزنك أو استورد ملف OKOK</div>`}
      </div>

      <div class="card tap" data-act="plans">
        <div class="card-h" style="color:var(--yellow)">${ic('plan')} خططي<span class="chev">${ic('left')}</span></div>
        <div class="big num">${Store.db.plans.length}<small>خطة</small></div>
        <div class="muted">${esc(Store.db.plans[0]?.title || 'اطلب من المساعد خطة تمارين أو أكل')}</div>
      </div>

      <div class="card tap" data-act="go" data-v="ai">
        <div class="card-h" style="color:var(--purple)">${ic('spark')} المساعد الذكي<span class="chev">${ic('left')}</span></div>
        <div class="muted">${AI.ready() ? 'اسأله عن يومك، ابعتله صورة أكلك أو فيديو تمرينك أو ملف الميزان.' : 'ضيف مفتاح الـ API بتاعك عشان يشتغل.'}</div>
      </div>
    </div>
  </div>`;
};

function macroBox(name, v, target, color) {
  return `<div class="macro"><div class="row"><span>${name}</span><span class="num">${fmt(v)}/${fmt(target)}ج</span></div>${bar(v / (target || 1), color)}</div>`;
}

ACT['water'] = el => {
  const k = UI.date, n = parseInt(el.dataset.n, 10);
  Store.db.water[k] = Math.max(0, num(Store.db.water[k]) + n);
  if (!Store.db.water[k]) delete Store.db.water[k];
  Store.save(); haptic(); render();
};
ACT['open-day'] = el => openTimeline(el.dataset.d);

/* ---------------- الأكل ---------------- */
VIEWS.food = el => {
  const s = Calc.day(UI.date), t = Calc.targets();
  const left = t.kcal - s.kcalIn;
  el.innerHTML = headerHTML('الأكل') + `
  <div class="wrap">
    <div class="card">
      <div class="rings-card">
        ${ringsSVG([{ p: s.kcalIn / t.kcal, color: '#30D158' }, { p: s.p / t.protein, color: '#FF375F' }, { p: s.c / t.carbs, color: '#FF9F0A' }])}
        <div class="ring-legend">
          <div><div class="lbl" style="color:var(--green)">${left >= 0 ? 'فاضل' : 'زيادة'}</div><div class="val num">${fmt(Math.abs(left))}<small> سعرة</small></div></div>
          <div class="muted num">أكلت ${fmt(s.kcalIn)} · الهدف ${fmt(t.kcal)}</div>
          <div class="muted num">حرقت في التمرين ${fmt(s.burn)}</div>
        </div>
      </div>
      <div class="macros">
        ${macroBox('بروتين', s.p, t.protein, '#FF375F')}
        ${macroBox('كارب', s.c, t.carbs, '#FF9F0A')}
        ${macroBox('دهون', s.f, t.fat, '#FFD60A')}
      </div>
    </div>

    <div class="row-btns mb">
      <button class="btn" data-act="food-photo">${ic('camera')} صوّر أكلك</button>
      <button class="btn" data-act="food-text">${ic('spark')} اوصف أكلك</button>
    </div>

    ${Object.entries(MEALS).map(([k, name]) => {
      const items = s.foods.filter(f => (f.meal || 'snack') === k);
      const tot = items.reduce((a, f) => a + num(f.kcal), 0);
      return `
      <div class="section-h"><h3>${name} <span class="tiny num">${tot ? fmt(tot) + ' سعرة' : ''}</span></h3><button class="link" data-act="food-add" data-meal="${k}">+ إضافة</button></div>
      <div class="list">${items.length ? items.map(f => `
        <div class="li tap" data-act="food-edit" data-id="${f.id}">
          <div class="t"><b>${esc(f.name)}</b><span class="num">${fmt1(f.qty || 1)} ${esc(f.unit || '')} · ب ${fmt(f.p)} · ك ${fmt(f.c)} · د ${fmt(f.f)}</span></div>
          <div class="v num">${fmt(f.kcal)}</div>
        </div>`).join('') : `<div class="empty">مفيش أكل متسجّل</div>`}
      </div>`;
    }).join('')}

    <div class="card mt">
      <div class="card-h" style="color:var(--cyan)">${ic('drop')} المياه</div>
      <div style="display:flex;align-items:center;gap:12px">
        <div class="big num" style="flex:1">${s.water}<small>/ ${t.water} كوباية</small></div>
        <button class="icon-btn" data-act="water" data-n="-1">−</button>
        <button class="icon-btn" data-act="water" data-n="1" style="background:var(--cyan);color:#000">${ic('plus')}</button>
      </div>
    </div>
  </div>`;
};

ACT['food-add'] = el => openFoodLibrary(el.dataset.meal);
ACT['food-edit'] = el => {
  const f = Store.db.foods.find(x => x.id === el.dataset.id);
  if (f) openFoodForm(f);
};
ACT['food-photo'] = () => {
  const sh = openSheet('الوجبة دي إيه؟', `<div class="list">${Object.entries(MEALS).map(([k, n]) => `<div class="li tap" data-x="${k}"><div class="t"><b>${n}</b></div>${ic('left')}</div>`).join('')}</div>`);
  sh.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { closeSheet(); chooseSource('food-photo', 'image', { meal: b.dataset.x }); });
};
ACT['food-text'] = () => {
  const sh = openSheet('اوصف اللي أكلته', `
    <div class="field"><label>الوجبة</label><select class="inp" id="ft-meal">${Object.entries(MEALS).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></div>
    <div class="field"><label>كتبلي أكلت إيه وبالتقريب قد إيه</label><textarea class="inp" id="ft-text" placeholder="مثلاً: 2 رغيف فينو بجبنة رومي وكوباية شاي بسكر معلقتين"></textarea></div>
    <button class="btn primary block" id="ft-go">${ic('spark')} احسبها وسجّلها</button>`);
  sh.querySelector('#ft-go').onclick = () => {
    const txt = sh.querySelector('#ft-text').value.trim();
    const meal = sh.querySelector('#ft-meal').value;
    if (!txt) return toast('اكتب الأكل الأول');
    closeSheet();
    aiQuick(`سجّلي الأكل ده في ${MEALS[meal]} (meal=${meal}) بتاريخ ${UI.date}: ${txt}\nقدّر السعرات والماكروز لكل صنف.`);
  };
};

function openFoodLibrary(meal = 'snack') {
  const recent = [];
  const seen = new Set();
  [...Store.db.foods].reverse().forEach(f => { if (!seen.has(f.name) && recent.length < 8) { seen.add(f.name); recent.push(f); } });
  const sh = openSheet('إضافة أكل', `
    <div class="field" style="position:relative"><input class="inp" id="fl-q" placeholder="دوّر على أكلة..." autocomplete="off"></div>
    <div class="row-btns mb">
      <button class="btn sm" data-x="manual">${ic('edit')} إدخال يدوي</button>
      <button class="btn sm" data-x="photo">${ic('camera')} بالصورة</button>
    </div>
    <div id="fl-list"></div>`, { full: true });
  const listEl = sh.querySelector('#fl-list');
  const draw = q => {
    q = q.trim();
    const lib = FOOD_LIBRARY.filter(f => !q || f.name.includes(q));
    const rec = recent.filter(f => !q || f.name.includes(q));
    const row = (f, i, src) => `<div class="li tap" data-src="${src}" data-i="${i}"><div class="t"><b>${esc(f.name)}</b><span>${esc(f.unit || '')} · ${fmt(f.kcal)} سعرة</span></div>${ic('plus')}</div>`;
    listEl.innerHTML =
      (rec.length ? `<div class="tiny" style="margin:4px 6px 6px">أكلات سجّلتها قبل كده</div><div class="list">${rec.map((f, i) => row(f, i, 'r')).join('')}</div>` : '') +
      `<div class="tiny" style="margin:10px 6px 6px">المكتبة (قيم تقريبية)</div><div class="list">${lib.map(f => row(f, FOOD_LIBRARY.indexOf(f), 'l')).join('') || '<div class="empty">مش لاقي — جرّب الإدخال اليدوي</div>'}</div>`;
  };
  draw('');
  sh.querySelector('#fl-q').oninput = e => draw(e.target.value);
  listEl.onclick = e => {
    const li = e.target.closest('[data-src]'); if (!li) return;
    const base = li.dataset.src === 'r' ? recent[+li.dataset.i] : FOOD_LIBRARY[+li.dataset.i];
    const per = li.dataset.src === 'r' ? (num(base.qty) || 1) : 1;
    openFoodForm({
      name: base.name, unit: base.unit, qty: 1, meal,
      kcal: num(base.kcal) / per, p: num(base.p) / per, c: num(base.c) / per, f: num(base.f) / per
    }, true);
  };
  sh.querySelector('[data-x="manual"]').onclick = () => openFoodForm({ name: '', unit: 'حصة', qty: 1, meal, kcal: 0, p: 0, c: 0, f: 0 }, true);
  sh.querySelector('[data-x="photo"]').onclick = () => { closeSheet(); chooseSource('food-photo', 'image', { meal }); };
}

/* فورم أكلة — isNew: القيم لكل وحدة واحدة وبتتضرب في الكمية */
function openFoodForm(f, isNew = false) {
  const per = isNew ? { kcal: f.kcal, p: f.p, c: f.c, f: f.f } :
    { kcal: num(f.kcal) / (num(f.qty) || 1), p: num(f.p) / (num(f.qty) || 1), c: num(f.c) / (num(f.qty) || 1), f: num(f.f) / (num(f.qty) || 1) };
  const q = num(f.qty) || 1;
  const sh = openSheet(isNew ? 'تسجيل أكلة' : 'تعديل أكلة', `
    <div class="field"><label>الاسم</label><input class="inp" id="ff-name" value="${esc(f.name)}"></div>
    <div class="fgrid3">
      <div class="field"><label>الكمية</label><input class="inp num" id="ff-qty" type="number" inputmode="decimal" step="0.25" value="${q}"></div>
      <div class="field"><label>الوحدة</label><input class="inp" id="ff-unit" value="${esc(f.unit || '')}"></div>
      <div class="field"><label>الوجبة</label><select class="inp" id="ff-meal">${Object.entries(MEALS).map(([k, n]) => `<option value="${k}" ${k === (f.meal || 'snack') ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
    </div>
    <div class="fgrid4">
      <div class="field"><label>سعرات</label><input class="inp num" id="ff-kcal" type="number" inputmode="decimal" value="${round(per.kcal * q)}"></div>
      <div class="field"><label>بروتين</label><input class="inp num" id="ff-p" type="number" inputmode="decimal" value="${round(per.p * q, 1)}"></div>
      <div class="field"><label>كارب</label><input class="inp num" id="ff-c" type="number" inputmode="decimal" value="${round(per.c * q, 1)}"></div>
      <div class="field"><label>دهون</label><input class="inp num" id="ff-f" type="number" inputmode="decimal" value="${round(per.f * q, 1)}"></div>
    </div>
    <div class="row-btns">
      ${isNew ? '' : `<button class="btn danger" id="ff-del">${ic('trash')} حذف</button>`}
      <button class="btn green" id="ff-save">${ic('check')} حفظ</button>
    </div>`);
  const g = id => sh.querySelector(id);
  g('#ff-qty').oninput = () => {
    const nq = num(g('#ff-qty').value);
    g('#ff-kcal').value = round(per.kcal * nq); g('#ff-p').value = round(per.p * nq, 1);
    g('#ff-c').value = round(per.c * nq, 1); g('#ff-f').value = round(per.f * nq, 1);
  };
  g('#ff-save').onclick = () => {
    const rec = {
      name: g('#ff-name').value.trim() || 'أكلة', qty: num(g('#ff-qty').value, 1), unit: g('#ff-unit').value.trim(),
      meal: g('#ff-meal').value, kcal: num(g('#ff-kcal').value), p: num(g('#ff-p').value), c: num(g('#ff-c').value), f: num(g('#ff-f').value)
    };
    if (isNew) Store.db.foods.push({ id: uid(), date: UI.date, time: nowTime(), src: 'manual', ...rec });
    else Object.assign(f, rec);
    Store.save(); closeAllSheets(); render(); toast(isNew ? 'اتسجّلت ✓' : 'اتعدّلت ✓');
  };
  if (!isNew) g('#ff-del').onclick = () => {
    Store.db.foods = Store.db.foods.filter(x => x.id !== f.id);
    Store.save(); closeAllSheets(); render(); toast('اتحذفت');
  };
}

/* ---------------- التمارين ---------------- */
VIEWS.workout = el => {
  const s = Calc.day(UI.date);
  el.innerHTML = headerHTML('التمارين') + `
  <div class="wrap">
    <div class="grid3 wide4 mb">
      <div class="stat"><div class="k"><i style="background:#FF375F"></i>حرق</div><div class="v num">${fmt(s.burn)}<small> سعرة</small></div></div>
      <div class="stat"><div class="k"><i style="background:#30D158"></i>دقايق</div><div class="v num">${fmt1(s.minutes)}</div></div>
      <div class="stat"><div class="k"><i style="background:#FF9F0A"></i>عدّات</div><div class="v num">${fmt(s.reps)}</div></div>
    </div>

    <div class="section-h"><h3>جدول تمارين ${UI.date === todayKey() ? 'النهاردة' : 'اليوم ده'}</h3><span class="tiny">${s.works.length} تمرين</span></div>
    <div id="wk-list">${workoutListHTML(s.works)}</div>

    <div class="row-btns mt">
      <button class="btn" data-act="wk-video">${ic('video')} حلّل فيديو تمرين</button>
      <button class="btn" data-act="ex-new">${ic('plus')} تمرين مش موجود</button>
    </div>

    <div class="section-h"><h3>تمارين جاهزة</h3><span class="tiny">اضغط عشان تضيف</span></div>
    <div class="field"><input class="inp" id="ex-q" placeholder="دوّر على تمرين..." value="${esc(UI.exSearch)}" autocomplete="off"></div>
    <div class="chips" id="ex-cats">
      <button class="chip ${UI.exCat === 'all' ? 'on' : ''}" data-act="ex-cat" data-c="all">الكل</button>
      <button class="chip ${UI.exCat === 'mine' ? 'on' : ''}" data-act="ex-cat" data-c="mine">تماريني</button>
      ${Object.entries(CATEGORIES).map(([k, c]) => `<button class="chip ${UI.exCat === k ? 'on' : ''}" data-act="ex-cat" data-c="${k}">${c.name}</button>`).join('')}
    </div>
    <div class="ex-grid" id="ex-grid">${exGridHTML()}</div>
  </div>`;
  el.querySelector('#ex-q').oninput = e => { UI.exSearch = e.target.value; el.querySelector('#ex-grid').innerHTML = exGridHTML(); };
};

function exGridHTML() {
  const q = UI.exSearch.trim().toLowerCase();
  let list = allExercises();
  if (UI.exCat === 'mine') list = Store.db.customExercises;
  else if (UI.exCat !== 'all') list = list.filter(e => e.cat === UI.exCat);
  if (q) list = list.filter(e => e.name.toLowerCase().includes(q));
  return list.map(e => {
    const c = CATEGORIES[e.cat] || CATEGORIES.full;
    return `<div class="ex-tile" role="button" data-act="ex-add" data-id="${e.id}">
      ${e.custom ? `<button class="add" data-act="ex-del" data-id="${e.id}" aria-label="حذف">${ic('trash')}</button>` : `<span class="add">${ic('plus')}</span>`}
      <span class="nm">${esc(e.name)}</span>
      <span class="ct"><i style="background:${c.color}"></i>${c.name}${e.custom ? ' · مخصّص' : ''}</span>
    </div>`;
  }).join('') + `<div class="ex-tile new" role="button" data-act="ex-new">${ic('plus')} تمرين جديد</div>`;
}

function workoutListHTML(works) {
  if (!works.length) return `<div class="list"><div class="empty">اختار تمرين من تحت وهيتضاف هنا علطول</div></div>`;
  return works.map(w => {
    const c = CATEGORIES[w.cat] || CATEGORIES.full;
    let body = '';
    if (w.type === 'reps') {
      body = `<table class="sets"><tr><th>#</th><th>عدّات</th><th>وزن (كجم)</th><th></th></tr>
        ${(w.sets || []).map((st, i) => `<tr>
          <td class="n num">${i + 1}</td>
          <td><input type="number" inputmode="numeric" class="num" data-w="${w.id}" data-i="${i}" data-f="reps" value="${st.reps ?? ''}"></td>
          <td><input type="number" inputmode="decimal" class="num" data-w="${w.id}" data-i="${i}" data-f="weight" value="${st.weight || ''}" placeholder="—"></td>
          <td style="width:34px"><button class="icon-btn" style="width:30px;height:30px" data-act="set-del" data-w="${w.id}" data-i="${i}" aria-label="حذف الجولة">${ic('x')}</button></td>
        </tr>`).join('')}</table>`;
    } else {
      body = `<div class="fgrid">
        <div class="field"><label>المدة (دقيقة)</label><input class="inp num" type="number" inputmode="decimal" data-w="${w.id}" data-f="minutes" value="${w.minutes || ''}"></div>
        ${w.type === 'distance' ? `<div class="field"><label>المسافة (كم)</label><input class="inp num" type="number" inputmode="decimal" data-w="${w.id}" data-f="distance" value="${w.distance || ''}"></div>` : ''}
      </div>`;
    }
    return `<div class="card wk" id="wk-${w.id}">
      <div class="wk-h">
        <span class="badge" style="background:${c.color}">${ic(w.cat === 'cardio' ? 'pulse' : 'dumbbell')}</span>
        <div class="t"><b>${esc(w.name)}</b><span>${c.name}${w.time ? ' · ' + esc(w.time) : ''}</span></div>
        <button class="icon-btn" style="width:34px;height:34px" data-act="wk-del" data-w="${w.id}" aria-label="حذف التمرين">${ic('trash')}</button>
      </div>
      ${body}
      <div class="wk-foot">
        ${w.type === 'reps' ? `<button class="btn sm" data-act="set-add" data-w="${w.id}">${ic('plus')} جولة</button>` : ''}
        <span class="muted num" data-sum="${w.id}">${wkSummary(w)}</span>
      </div>
    </div>`;
  }).join('');
}

function wkSummary(w) {
  const parts = [];
  if (w.type === 'reps') parts.push(`${(w.sets || []).length} جولات · ${Calc.workoutReps(w)} عدّة`);
  if (w.distance) parts.push(`${fmt1(w.distance)} كم`);
  parts.push(`~${fmt1(Calc.workoutMinutes(w))} د`, `~${Calc.workoutKcal(w)} سعرة`);
  return parts.join(' · ');
}

function refreshWorkoutList() {
  const s = Calc.day(UI.date);
  const box = $('#wk-list');
  if (box) box.innerHTML = workoutListHTML(s.works);
}

/* تسجيل تعديلات الجولات من غير ما نعيد رسم الصفحة (عشان الكيبورد مايقفلش) */
document.addEventListener('change', e => {
  const inp = e.target.closest('input[data-w]');
  if (!inp) return;
  const w = Store.db.workouts.find(x => x.id === inp.dataset.w);
  if (!w) return;
  const f = inp.dataset.f;
  if (inp.dataset.i !== undefined) w.sets[+inp.dataset.i][f] = num(inp.value);
  else w[f] = num(inp.value);
  Store.save();
  const sum = $(`[data-sum="${w.id}"]`);
  if (sum) sum.textContent = wkSummary(w);
});

function addWorkoutFromExercise(ex, date = UI.date, override = {}) {
  const w = {
    id: uid(), date, time: nowTime(), exId: ex.id, name: ex.name, cat: ex.cat, type: ex.type, met: ex.met,
    sets: [], minutes: 0, distance: 0
  };
  if (ex.type === 'reps') {
    const n = override.setsCount || 3;
    for (let i = 0; i < n; i++) w.sets.push({ reps: override.reps ?? ex.reps ?? 10, weight: override.weight ?? ex.weight ?? 0 });
    if (override.sets) w.sets = override.sets.map(s => ({ reps: num(s.reps), weight: num(s.weight) }));
  } else {
    w.minutes = override.minutes ?? ex.minutes ?? 20;
    if (ex.type === 'distance') w.distance = override.distance ?? ex.distance ?? 0;
  }
  Store.db.workouts.push(w);
  return w;
}

ACT['ex-add'] = el => {
  const ex = allExercises().find(e => e.id === el.dataset.id);
  if (!ex) return;
  addWorkoutFromExercise(ex);
  Store.save(); haptic(12);
  el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
  refreshWorkoutList();
  toast(`اتضاف: ${ex.name}`);
};
ACT['ex-cat'] = el => {
  UI.exCat = el.dataset.c;
  $$('#ex-cats .chip').forEach(c => c.classList.toggle('on', c === el));
  $('#ex-grid').innerHTML = exGridHTML();
};
ACT['set-add'] = el => {
  const w = Store.db.workouts.find(x => x.id === el.dataset.w); if (!w) return;
  const last = w.sets[w.sets.length - 1] || { reps: 10, weight: 0 };
  w.sets.push({ ...last });
  Store.save(); refreshWorkoutList();
};
ACT['set-del'] = el => {
  const w = Store.db.workouts.find(x => x.id === el.dataset.w); if (!w) return;
  w.sets.splice(+el.dataset.i, 1);
  Store.save(); refreshWorkoutList();
};
ACT['wk-del'] = async el => {
  if (!(await confirmBox('تحذف التمرين ده من اليوم؟', 'حذف'))) return;
  Store.db.workouts = Store.db.workouts.filter(x => x.id !== el.dataset.w);
  Store.save(); render();
};
ACT['wk-video'] = () => chooseSource('workout-video', 'video');

ACT['ex-new'] = () => openExerciseForm();
ACT['ex-del'] = async el => {
  const ex = Store.db.customExercises.find(e => e.id === el.dataset.id);
  if (!ex || !(await confirmBox(`تحذف "${ex.name}" من تمارينك؟ (التسجيلات القديمة هتفضل في السجل)`, 'حذف'))) return;
  Store.db.customExercises = Store.db.customExercises.filter(e => e.id !== ex.id);
  Store.save(); render();
};
function openExerciseForm() {
  const sh = openSheet('تمرين جديد', `
    <div class="field"><label>اسم التمرين</label><input class="inp" id="xn-name" placeholder="مثلاً: ضغط على الكرسي"></div>
    <div class="fgrid">
      <div class="field"><label>العضلة / النوع</label><select class="inp" id="xn-cat">${Object.entries(CATEGORIES).map(([k, c]) => `<option value="${k}">${c.name}</option>`).join('')}</select></div>
      <div class="field"><label>طريقة التسجيل</label><select class="inp" id="xn-type">
        <option value="reps">عدّات وجولات</option><option value="time">مدة بالدقايق</option><option value="distance">مسافة + مدة</option></select></div>
    </div>
    <div class="fgrid">
      <div class="field"><label>شدة التمرين</label><select class="inp" id="xn-met">
        <option value="3.5">خفيف</option><option value="5.5" selected>متوسط</option><option value="8">عالي</option><option value="10">عالي جداً</option></select></div>
      <div class="field"><label>عدّات افتراضية</label><input class="inp num" id="xn-reps" type="number" inputmode="numeric" value="10"></div>
    </div>
    <button class="btn primary block" id="xn-save">${ic('check')} حفظ وإضافة للجدول</button>`);
  sh.querySelector('#xn-save').onclick = () => {
    const name = sh.querySelector('#xn-name').value.trim();
    if (!name) return toast('اكتب اسم التمرين');
    const ex = {
      id: 'c_' + uid(), name, custom: true,
      cat: sh.querySelector('#xn-cat').value, type: sh.querySelector('#xn-type').value,
      met: num(sh.querySelector('#xn-met').value, 5), reps: num(sh.querySelector('#xn-reps').value, 10), minutes: 20
    };
    Store.db.customExercises.push(ex);
    addWorkoutFromExercise(ex);
    Store.save(); closeSheet(); render(); toast('اتحفظ واتضاف ✓');
  };
}
