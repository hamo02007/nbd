/* ===== الإحصائيات ===== */

const RANGES = [
  { d: 7, n: 'أسبوع' }, { d: 30, n: 'شهر' }, { d: 90, n: '3 شهور' }, { d: 365, n: 'سنة' }, { d: 0, n: 'الكل' }
];

function firstDataDate() {
  const db = Store.db;
  const all = [...db.foods, ...db.workouts, ...db.body].map(x => x.date).concat(Object.keys(db.water));
  return all.length ? all.sort()[0] : todayKey();
}

function rangeDays(n) {
  const end = todayKey();
  let start = n ? addDays(end, -(n - 1)) : firstDataDate();
  const out = [];
  for (let k = start; k <= end && out.length < 3660; k = addDays(k, 1)) out.push(k);
  return out;
}

/* تجميع الأيام في أعمدة (يومي لحد 45 يوم، بعد كده أسبوعي، وبعد سنة شهري) */
function buckets(days) {
  const size = days.length <= 45 ? 1 : days.length <= 400 ? 7 : 30;
  const out = [];
  for (let i = 0; i < days.length; i += size) out.push(days.slice(i, i + size));
  return { size, groups: out };
}

const shortLbl = k => { const d = parseKey(k); return `${d.getDate()}/${d.getMonth() + 1}`; };

function barChartSVG(values, labels, color, target) {
  const W = 340, H = 160, pb = 18, pt = 8;
  const max = Math.max(1, target || 0, ...values) * 1.1;
  const n = values.length, gap = n > 20 ? 1.5 : 4;
  const bw = (W - gap * (n - 1)) / n;
  const y = v => pt + (H - pb - pt) * (1 - v / max);
  const step = Math.ceil(n / 7);
  let s = `<svg class="chart" viewBox="0 0 ${W} ${H}">`;
  values.forEach((v, i) => {
    const x = W - (i + 1) * bw - i * gap; // من اليمين للشمال
    const h = Math.max(v > 0 ? 2 : 0, H - pb - y(v));
    s += `<rect x="${x.toFixed(1)}" y="${(H - pb - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(4, bw / 2).toFixed(1)}" fill="${color}" opacity="${v > 0 ? 1 : .2}"/>`;
    if (i % step === 0) s += `<text x="${(x + bw / 2).toFixed(1)}" y="${H - 4}" text-anchor="middle">${labels[i]}</text>`;
  });
  if (target) s += `<line x1="0" x2="${W}" y1="${y(target).toFixed(1)}" y2="${y(target).toFixed(1)}" stroke="currentColor" stroke-opacity=".35" stroke-dasharray="4 4"/>`;
  return s + '</svg>';
}

function lineChartSVG(series, labels) {
  // series: [{vals:[], color}]
  const W = 340, H = 160, pb = 18, pt = 10, pl = 4;
  const all = series.flatMap(s => s.vals.filter(v => v !== null));
  if (!all.length) return '<div class="empty">مفيش بيانات كفاية</div>';
  const min = Math.min(...all), max = Math.max(...all), pad = (max - min) * 0.15 || 1;
  const lo = min - pad, hi = max + pad;
  const n = labels.length;
  const x = i => n === 1 ? W / 2 : W - pl - (W - 2 * pl) * (i / (n - 1));
  const y = v => pt + (H - pb - pt) * (1 - (v - lo) / (hi - lo));
  let s = `<svg class="chart" viewBox="0 0 ${W} ${H}">`;
  series.forEach(se => {
    const pts = se.vals.map((v, i) => v === null ? null : `${x(i).toFixed(1)},${y(v).toFixed(1)}`).filter(Boolean);
    if (pts.length > 1) s += `<polyline points="${pts.join(' ')}" fill="none" stroke="${se.color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`;
    se.vals.forEach((v, i) => { if (v !== null) s += `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="3" fill="${se.color}"/>`; });
  });
  s += `<text x="2" y="${(y(max) - 4).toFixed(1)}" direction="ltr" text-anchor="start">${fmt1(max)}</text>`;
  if (max !== min) s += `<text x="2" y="${(y(min) + 12).toFixed(1)}" direction="ltr" text-anchor="start">${fmt1(min)}</text>`;
  const step = Math.ceil(n / 6);
  labels.forEach((l, i) => { if (i % step === 0) s += `<text x="${x(i).toFixed(1)}" y="${H - 4}" text-anchor="middle">${l}</text>`; });
  return s + '</svg>';
}

function donutSVG(parts) {
  const tot = parts.reduce((a, p) => a + p.v, 0) || 1;
  const r = 40, c = 2 * Math.PI * r;
  let acc = 0;
  return `<svg viewBox="0 0 100 100" style="width:110px;height:110px;flex-shrink:0">${parts.map(p => {
    const len = c * p.v / tot;
    const el = `<circle cx="50" cy="50" r="${r}" fill="none" stroke="${p.color}" stroke-width="14" stroke-dasharray="${len.toFixed(2)} ${(c - len).toFixed(2)}" stroke-dashoffset="${(-acc).toFixed(2)}" transform="rotate(-90 50 50)"/>`;
    acc += len; return el;
  }).join('')}</svg>`;
}

VIEWS.stats = el => {
  const days = rangeDays(UI.statsRange);
  const sums = days.map(k => Calc.day(k));
  const t = Calc.targets();
  const withFood = sums.filter(s => s.foods.length);
  const withWork = sums.filter(s => s.works.length);
  const T = sums.reduce((a, s) => {
    a.reps += s.reps; a.sets += s.sets; a.minutes += s.minutes; a.burn += s.burn; a.volume += s.volume; a.distance += s.distance; a.works += s.works.length;
    a.kcal += s.kcalIn; a.p += s.p; a.c += s.c; a.f += s.f; a.water += s.water;
    return a;
  }, { reps: 0, sets: 0, minutes: 0, burn: 0, volume: 0, distance: 0, works: 0, kcal: 0, p: 0, c: 0, f: 0, water: 0 });
  const avg = (v, n) => n ? v / n : 0;

  // عدّات كل تمرين
  const per = {};
  sums.forEach(s => s.works.forEach(w => {
    const k = w.name;
    per[k] = per[k] || { name: k, cat: w.cat, reps: 0, sets: 0, sessions: 0, maxW: 0, minutes: 0, distance: 0 };
    per[k].reps += Calc.workoutReps(w); per[k].sets += (w.sets || []).length; per[k].sessions++;
    per[k].minutes += Calc.workoutMinutes(w); per[k].distance += num(w.distance);
    (w.sets || []).forEach(st => { per[k].maxW = Math.max(per[k].maxW, num(st.weight)); });
  }));
  const perList = Object.values(per).sort((a, b) => b.reps - a.reps || b.minutes - a.minutes);
  const maxReps = Math.max(1, ...perList.map(p => p.reps));

  // توزيع المستويات
  const lvCount = [0, 0, 0, 0, 0, 0];
  sums.forEach(s => lvCount[s.level]++);
  // توزيع العضلات
  const catCount = {};
  sums.forEach(s => s.works.forEach(w => { catCount[w.cat] = (catCount[w.cat] || 0) + 1; }));

  // الرسوم
  const { size, groups } = buckets(days);
  const gSums = groups.map(g => g.map(k => sums[days.indexOf(k)]));
  const lbls = groups.map(g => shortLbl(g[0]));
  const kcalBars = gSums.map(g => { const f = g.filter(s => s.foods.length); return f.length ? f.reduce((a, s) => a + s.kcalIn, 0) / f.length : 0; });
  const burnBars = gSums.map(g => g.reduce((a, s) => a + s.burn, 0) / (size === 1 ? 1 : g.length));
  const repBars = gSums.map(g => g.reduce((a, s) => a + s.reps, 0));

  // الوزن
  const bodies = [...Store.db.body].filter(b => b.date >= days[0]).sort((a, b) => a.date.localeCompare(b.date));
  const macroTot = T.p * 4 + T.c * 4 + T.f * 9;

  el.innerHTML = headerHTML('الإحصائيات', false) + `
  <div class="wrap">
    <div class="seg">${RANGES.map(r => `<button class="${UI.statsRange === r.d ? 'on' : ''}" data-act="range" data-d="${r.d}">${r.n}</button>`).join('')}</div>

    <div class="grid3 wide4 mb">
      ${statBox('إجمالي العدّات', fmt(T.reps), '', '#FF9F0A')}
      ${statBox('الجولات', fmt(T.sets), '', '#FF375F')}
      ${statBox('التمارين', fmt(T.works), '', '#BF5AF2')}
      ${statBox('دقايق تمرين', fmt(T.minutes), '', '#30D158')}
      ${statBox('سعرات اتحرقت', fmt(T.burn), '', '#FF453A')}
      ${statBox('الحجم المرفوع', fmt(T.volume), 'كجم', '#64D2FF')}
      ${statBox('أيام تمرين', withWork.length, '/' + days.length, '#5E5CE6')}
      ${statBox('متوسط أكل يومي', fmt(avg(T.kcal, withFood.length)), 'سعرة', '#30D158')}
      ${statBox('متوسط بروتين', fmt(avg(T.p, withFood.length)), 'جم', '#FF375F')}
      ${T.distance ? statBox('مسافة', fmt1(T.distance), 'كم', '#66D4CF') : ''}
      ${statBox('أطول سلسلة حالية', Calc.streak(), 'يوم', '#FFD60A')}
      ${statBox('مياه', fmt1(avg(T.water, sums.filter(s => s.water).length)), 'كوباية/يوم', '#64D2FF')}
    </div>

    <div class="grid-wide">
      <div class="card"><div class="card-h" style="color:var(--green)">${ic('food')} السعرات اللي أكلتها <span class="meta">${size > 1 ? 'متوسط يومي' : 'يومي'} · الخط = هدفك</span></div>${barChartSVG(kcalBars, lbls, '#30D158', t.kcal)}</div>
      <div class="card"><div class="card-h" style="color:#FF375F">${ic('flame')} حرق التمارين <span class="meta">${size > 1 ? 'متوسط يومي' : 'يومي'}</span></div>${barChartSVG(burnBars, lbls, '#FF375F', t.burn)}</div>
      <div class="card"><div class="card-h" style="color:var(--orange)">${ic('repeat')} العدّات <span class="meta">${size === 1 ? 'لكل يوم' : size === 7 ? 'لكل أسبوع' : 'لكل شهر'}</span></div>${barChartSVG(repBars, lbls, '#FF9F0A')}</div>

    </div>
    <div class="section-h"><h3>عدّات كل تمرين</h3><span class="tiny">${perList.length} تمرين</span></div>
    <div class="card">${perList.length ? perList.slice(0, UI.repsAll ? 999 : 8).map(p => `
      <div class="rep-row">
        <div><b>${esc(p.name)}</b> <span class="tiny">${CATEGORIES[p.cat]?.name || ''}</span>
          <div class="tiny num">${p.sessions} مرة${p.sets ? ` · ${p.sets} جولة` : ''}${p.maxW ? ` · أعلى وزن ${fmt1(p.maxW)} كجم` : ''}${p.distance ? ` · ${fmt1(p.distance)} كم` : ''}${!p.reps ? ` · ${fmt1(p.minutes)} د` : ''}</div></div>
        <div class="big num" style="font-size:22px">${p.reps ? fmt(p.reps) : '—'}<small>${p.reps ? 'عدّة' : ''}</small></div>
        ${bar(p.reps / maxReps, CATEGORIES[p.cat]?.color || 'var(--orange)')}
      </div>`).join('') + (perList.length > 8 ? `<button class="btn sm block mt" data-act="reps-all">${UI.repsAll ? 'عرض أقل' : 'عرض كل التمارين (' + perList.length + ')'}</button>` : '') : '<div class="empty">لسه مفيش تمارين في الفترة دي</div>'}
    </div>

    <div class="grid-wide">
      <div class="card"><div class="card-h">${ic('trophy')} مستويات النشاط</div>
        ${[5, 4, 3, 2, 1].map(l => `<div class="rep-row"><div><span class="pill"><span class="dot" style="background:${LEVELS[l].color}"></span>${LEVELS[l].name}</span></div><b class="num">${lvCount[l]} يوم</b>${bar(lvCount[l] / Math.max(1, days.length), LEVELS[l].color)}</div>`).join('')}
      </div>

      <div class="card"><div class="card-h">${ic('food')} توزيع الماكروز</div>
        ${macroTot ? `<div style="display:flex;align-items:center;gap:18px">
          ${donutSVG([{ v: T.p * 4, color: '#FF375F' }, { v: T.c * 4, color: '#FF9F0A' }, { v: T.f * 9, color: '#FFD60A' }])}
          <div class="ring-legend">
            <div><span class="lbl" style="color:#FF375F">بروتين</span> <b class="num">${Math.round(T.p * 400 / macroTot)}%</b></div>
            <div><span class="lbl" style="color:#FF9F0A">كارب</span> <b class="num">${Math.round(T.c * 400 / macroTot)}%</b></div>
            <div><span class="lbl" style="color:#FFD60A">دهون</span> <b class="num">${Math.round(T.f * 900 / macroTot)}%</b></div>
          </div></div>` : '<div class="empty">مفيش أكل متسجّل</div>'}
      </div>

      <div class="card"><div class="card-h">${ic('dumbbell')} العضلات اللي اشتغلت عليها</div>
        ${Object.keys(catCount).length ? Object.entries(catCount).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="rep-row"><span>${CATEGORIES[k]?.name || k}</span><b class="num">${v}</b>${bar(v / Math.max(...Object.values(catCount)), CATEGORIES[k]?.color || '#888')}</div>`).join('') : '<div class="empty">—</div>'}
      </div>

      <div class="card tap" data-act="body"><div class="card-h" style="color:var(--purple)">${ic('scale')} الوزن ونسبة الدهون <span class="meta"><span style="color:#BF5AF2">● وزن</span> <span style="color:#FFD60A">● دهون</span></span></div>
        ${bodies.length ? lineChartSVG([{ vals: bodies.map(b => num(b.weight) || null), color: '#BF5AF2' }], bodies.map(b => shortLbl(b.date))) +
          (bodies.some(b => b.bodyFat) ? lineChartSVG([{ vals: bodies.map(b => num(b.bodyFat) || null), color: '#FFD60A' }], bodies.map(b => shortLbl(b.date))) : '')
          : '<div class="empty">مفيش قياسات في الفترة دي</div>'}
      </div>
    </div>

    <button class="btn block mt" data-act="ai-stats">${ic('spark')} خلّي المساعد يحلل الإحصائيات دي</button>
  </div>`;
};

function statBox(k, v, unit, color) {
  return `<div class="stat"><div class="k"><i style="background:${color}"></i>${k}</div><div class="v num">${v}<small> ${unit}</small></div></div>`;
}

ACT['range'] = el => { UI.statsRange = +el.dataset.d; render(); };
ACT['reps-all'] = () => { UI.repsAll = !UI.repsAll; render(); };
ACT['ai-stats'] = () => {
  const r = RANGES.find(x => x.d === UI.statsRange)?.n || '';
  aiQuick(`حلّلي إحصائياتي في آخر ${r}: الأكل والتمارين والعدّات والوزن. قولي إيه الكويس وإيه محتاج يتحسن، وادّيني 3 خطوات عملية للأسبوع الجاي.`);
};
