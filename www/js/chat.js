/* ===== المساعد الذكي ===== */

const QUICK = [
  'حلّل يومي النهارده',
  'اعملي خطة تمارين أسبوعية',
  'اعملي خطة غذائية أسبوعية',
  'حلّل قياسات الميزان بتاعتي',
  'أنا ماشي صح ناحية هدفي؟'
];

VIEWS.ai = el => {
  if (!el.dataset.built) {
    el.dataset.built = '1';
    el.innerHTML = `
      <div class="wrap" style="width:100%">
        <div class="top">
          <div><div class="eyebrow" id="ai-sub"></div><div class="title">المساعد</div></div>
          <div class="actions">
            <button class="icon-btn" data-act="chat-clear" aria-label="محادثة جديدة">${ic('trash')}</button>
            <button class="icon-btn" data-act="ai-settings" aria-label="إعدادات الذكاء">${ic('gear')}</button>
          </div>
        </div>
      </div>
      <div class="wrap chat" id="chat" style="width:100%"></div>
      <div class="wrap composer" style="width:100%">
        <div class="att-prev" id="att-prev"></div>
        <div class="chips" id="quick">${QUICK.map(q => `<button class="chip" data-act="quick">${q}</button>`).join('')}</div>
        <div class="input-row">
          <button class="icon-btn" style="width:38px;height:38px;border:0" data-act="att-menu" aria-label="مرفقات">${ic('plus')}</button>
          <textarea id="ai-in" rows="1" placeholder="اكتب رسالتك…"></textarea>
          <button class="send" id="ai-send" data-act="chat-send" aria-label="إرسال">${ic('send')}</button>
        </div>
      </div>`;
    const ta = el.querySelector('#ai-in');
    ta.addEventListener('input', () => { ta.style.height = 'auto'; ta.style.height = Math.min(120, ta.scrollHeight) + 'px'; });
  }
  const c = Store.db.settings.ai;
  el.querySelector('#ai-sub').textContent = c.key ? `${PROVIDERS[c.provider]?.name} · ${c.model}` : 'مفيش مفتاح API لسه';
  renderChat();
  renderPending();
};

function renderChat() {
  const box = $('#chat'); if (!box) return;
  const msgs = Store.db.chat;
  if (!msgs.length) {
    box.innerHTML = `<div class="ai-empty">
      <div class="orb">${ic('spark')}</div>
      <b style="color:var(--text);font-size:18px">أهلاً${Store.db.profile.name ? ' يا ' + esc(Store.db.profile.name.split(' ')[0]) : ''} 👋</b>
      <p class="mt">ابعتلي صورة أكلك، فيديو تمرينك، ملف الميزان من OKOK (Excel أو PDF)، أو اسألني أي حاجة عن أكلك وتمارينك — وأنا أحسب وأحلل وأعملك خطط.</p>
      ${AI.ready() ? '' : `<button class="btn primary mt" data-act="ai-settings">${ic('gear')} ضيف مفتاح الـ API</button>`}
    </div>`;
  } else {
    box.innerHTML = msgs.map((m, i) => msgHTML(m, i)).join('') + (UI.busy ? `<div class="typing"><i></i><i></i><i></i></div>` : '');
  }
  requestAnimationFrame(() => { box.scrollTop = box.scrollHeight; });
  const send = $('#ai-send'); if (send) send.disabled = UI.busy;
}

function msgHTML(m, i) {
  if (m.role === 'user') {
    const th = (m.thumbs || []).map(t => t.img ? `<img src="${t.img}" alt="">` : `<span class="f">${ic('file')} ${esc(t.name)}</span>`).join('');
    return `<div class="msg user">${th ? `<div class="thumbs">${th}</div>` : ''}${esc(m.text).replace(/\n/g, '<br>')}</div>`;
  }
  return `<div class="msg bot ${m.err ? 'err' : ''}">${md(m.text || '')}</div>` + (m.actions || []).map((a, j) => actionHTML(a, i, j)).join('');
}

function actionHTML(a, i, j) {
  const btn = a._done ? `<div class="done">${ic('check')} اتنفّذ</div>` : `<button class="btn sm green block mt" data-act="apply" data-i="${i}" data-j="${j}">${ic('check')} ${a.type === 'save_plan' ? 'احفظ الخطة' : 'سجّل'}</button>`;
  if (a.type === 'add_food') {
    const items = a.items || [];
    const tot = items.reduce((s, x) => s + num(x.kcal), 0);
    return `<div class="action-card"><div class="ah" style="color:var(--green)">${ic('food')} تسجيل أكل · ${fmt(tot)} سعرة</div>
      ${items.map(x => `<div class="ai-li"><span>${esc(x.name)} <span class="tiny">${esc(x.qty ?? '')} ${esc(x.unit || '')} · ${MEALS[x.meal] || ''}</span></span><b class="num">${fmt(x.kcal)}</b></div>`).join('')}${btn}</div>`;
  }
  if (a.type === 'add_workout') {
    return `<div class="action-card"><div class="ah" style="color:var(--orange)">${ic('dumbbell')} تسجيل تمرين</div>
      ${(a.items || []).map(x => `<div class="ai-li"><span>${esc(x.name)}</span><span class="tiny num">${x.sets?.length ? `${x.sets.length} جولات · ${x.sets.map(s => s.reps).join('/')} عدّة` : ''}${x.minutes ? ` ${x.minutes} د` : ''}${x.distance ? ` ${x.distance} كم` : ''}</span></div>`).join('')}${btn}</div>`;
  }
  if (a.type === 'add_body') {
    const items = a.items || [];
    return `<div class="action-card"><div class="ah" style="color:var(--purple)">${ic('scale')} حفظ ${items.length} قياس</div>
      ${items.slice(0, 6).map(x => `<div class="ai-li"><span class="num">${esc(x.date)}</span><span class="tiny num">${x.weight ? x.weight + ' كجم' : ''}${x.bodyFat ? ' · دهون ' + x.bodyFat + '%' : ''}${x.muscle ? ' · عضل ' + x.muscle : ''}</span></div>`).join('')}
      ${items.length > 6 ? `<div class="tiny">+ ${items.length - 6} قياس كمان</div>` : ''}${btn}</div>`;
  }
  if (a.type === 'save_plan') {
    const p = a.plan || {};
    return `<div class="action-card"><div class="ah" style="color:var(--yellow)">${ic('plan')} ${esc(p.title || 'خطة')}</div>
      <div class="tiny">${(p.days || []).length} يوم · ${p.kind === 'meal' ? 'خطة أكل' : 'خطة تمارين'}</div>${btn}</div>`;
  }
  return '';
}

/* تنفيذ إجراء من المساعد */
function applyAction(a) {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(a.date || '') && a.date <= todayKey() ? a.date : UI.date;
  if (a.type === 'add_food') {
    (a.items || []).forEach(x => Store.db.foods.push({
      id: uid(), date, time: nowTime(), meal: MEALS[x.meal] ? x.meal : guessMeal(), name: x.name || 'أكلة',
      qty: num(x.qty, 1), unit: x.unit || '', kcal: num(x.kcal), p: num(x.protein ?? x.p), c: num(x.carbs ?? x.c), f: num(x.fat ?? x.f), src: 'ai'
    }));
    toast('الأكل اتسجّل ✓');
  } else if (a.type === 'add_workout') {
    (a.items || []).forEach(x => addWorkoutFromAI(x, date));
    toast('التمرين اتسجّل ✓');
  } else if (a.type === 'add_body') {
    const n = saveBodyRecords((a.items || []).map(x => ({ ...x, src: x.src || 'AI' })));
    toast(`اتحفظ ${n} قياس ✓`);
  } else if (a.type === 'save_plan') {
    Store.db.plans.unshift({ id: uid(), created: todayKey(), ...(a.plan || {}) });
    toast('الخطة اتحفظت في "خططي" ✓');
  }
  a._done = true;
  Store.save();
}

function guessMeal() {
  const h = new Date().getHours();
  return h < 11 ? 'breakfast' : h < 17 ? 'lunch' : h < 22 ? 'dinner' : 'snack';
}

function addWorkoutFromAI(x, date) {
  let ex = findExerciseByName(x.name);
  if (!ex) {
    ex = {
      id: 'c_' + uid(), name: x.name || 'تمرين', custom: true, cat: CATEGORIES[x.category] ? x.category : 'full',
      type: ['reps', 'time', 'distance'].includes(x.type) ? x.type : (x.sets?.length ? 'reps' : 'time'), met: 5.5, reps: 10, minutes: 20
    };
    Store.db.customExercises.push(ex);
  }
  const ov = {};
  if (Array.isArray(x.sets) && x.sets.length) ov.sets = x.sets;
  else if (num(x.sets)) { ov.setsCount = num(x.sets); if (num(x.reps)) ov.reps = num(x.reps); }
  if (num(x.minutes)) ov.minutes = num(x.minutes);
  if (num(x.distance)) ov.distance = num(x.distance);
  const w = addWorkoutFromExercise(ex, date, ov);
  if (ex.type === 'reps' && num(x.minutes)) w.minutes = num(x.minutes);
  return w;
}

function saveBodyRecords(items) {
  let n = 0;
  items.forEach(x => {
    if (!num(x.weight) && !num(x.bodyFat)) return;
    const date = parseLooseDate(x.date) || todayKey();
    const rec = { id: uid(), date, src: x.src || '' };
    ['weight', 'bmi', 'bodyFat', 'muscle', 'water', 'bone', 'visceral', 'bmr', 'protein', 'bodyAge'].forEach(f => { if (num(x[f])) rec[f] = num(x[f]); });
    const dup = Store.db.body.find(b => b.date === date && num(b.weight) === num(rec.weight));
    if (dup) Object.assign(dup, rec, { id: dup.id }); else { Store.db.body.push(rec); n++; }
  });
  return n;
}

ACT['apply'] = el => {
  const m = Store.db.chat[+el.dataset.i]; const a = m?.actions?.[+el.dataset.j];
  if (!a || a._done) return;
  applyAction(a);
  renderChat();
};

/* ---------- المرفقات ---------- */
ACT['att-menu'] = () => {
  const sh = openSheet('إرفاق', `
    <div class="list">
      <div class="li tap" data-k="camera"><span class="badge" style="background:var(--blue)">${ic('camera')}</span><div class="t"><b>صوّر بالكاميرا</b><span>صورة أكل، جسمك، ورقة…</span></div></div>
      <div class="li tap" data-k="video"><span class="badge" style="background:var(--red)">${ic('video')}</span><div class="t"><b>صوّر فيديو</b><span>تمرين عشان يعدّ ويقيّم</span></div></div>
      <div class="li tap" data-k="gallery"><span class="badge" style="background:var(--purple)">${ic('image')}</span><div class="t"><b>صور من المعرض</b></div></div>
      <div class="li tap" data-k="file"><span class="badge" style="background:var(--green)">${ic('file')}</span><div class="t"><b>ملف (Excel / PDF / فيديو)</b><span>زي تصدير OKOK International</span></div></div>
    </div>`);
  sh.querySelectorAll('[data-k]').forEach(li => li.onclick = () => { closeSheet(); pickFile('chat', li.dataset.k); });
};

function renderPending() {
  const box = $('#att-prev'); if (!box) return;
  box.innerHTML = UI.pending.map((a, i) => `<div class="a">${a.thumb ? `<img src="${a.thumb}" alt="">` : ic('file')}<span>${esc(a.name || a.kind)}</span><button data-act="att-del" data-i="${i}" aria-label="شيل">${ic('x')}</button></div>`).join('');
  const q = $('#quick'); if (q) q.classList.toggle('hidden', Store.db.chat.length > 0 && !UI.pending.length);
}
ACT['att-del'] = el => { UI.pending.splice(+el.dataset.i, 1); renderPending(); };
ACT['quick'] = el => { $('#ai-in').value = el.textContent; sendChat(); };
ACT['chat-send'] = () => sendChat();
ACT['chat-clear'] = async () => {
  if (!Store.db.chat.length) return;
  if (!(await confirmBox('تمسح المحادثة؟ (اللي اتسجّل في السجل هيفضل)', 'مسح'))) return;
  Store.db.chat = []; Store.save(); renderChat(); renderPending();
};

/* إرسال سريع من أي مكان */
function aiQuick(text, atts = []) {
  go('ai');
  if (!AI.ready()) { UI.pending.push(...atts); renderPending(); $('#ai-in').value = text; openAISettings(); return; }
  sendChat(text, atts);
}

async function sendChat(textOverride, attsOverride) {
  if (UI.busy) return;
  const ta = $('#ai-in');
  const text = (textOverride ?? ta?.value ?? '').trim();
  const atts = attsOverride ?? UI.pending;
  if (!text && !atts.length) return;
  if (!AI.ready()) { openAISettings(); return; }

  Store.db.chat.push({
    role: 'user', text: text || (atts.length ? 'حلّل المرفقات' : ''),
    thumbs: atts.map(a => a.thumb ? { img: a.thumb } : { name: a.name })
  });
  if (ta && textOverride === undefined) { ta.value = ''; ta.style.height = 'auto'; }
  if (!attsOverride) UI.pending = [];
  UI.busy = true;
  renderChat(); renderPending();

  const history = Store.db.chat.filter(m => !m.err).slice(-16).map(m => ({
    role: m.role,
    text: m.text + (m.actions?.length ? '\n[اقترحت: ' + m.actions.map(a => a.type + (a._done ? ' (اتنفّذ)' : '')).join('، ') + ']' : '')
  }));

  try {
    const reply = await AI.send(history, atts);
    const { text: clean, actions } = extractActions(reply);
    Store.db.chat.push({ role: 'bot', text: clean || (actions.length ? 'جهزتلك ده — راجعه واضغط سجّل:' : '...'), actions });
  } catch (e) {
    Store.db.chat.push({ role: 'bot', err: true, text: '⚠️ ' + (e.message || 'حصلت مشكلة') + (String(e.message).includes('fetch') ? '\nاتأكد إن النت شغال.' : '') });
  }
  UI.busy = false;
  if (Store.db.chat.length > 120) Store.db.chat = Store.db.chat.slice(-120);
  Store.save();
  if (UI.view === 'ai') renderChat();
  else toast('المساعد ردّ عليك ✓');
}
