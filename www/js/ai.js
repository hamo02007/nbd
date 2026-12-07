/* ===== الذكاء الاصطناعي + معالجة الملفات ===== */

const PROVIDERS = {
  gemini:    { name: 'Google Gemini',          model: 'gemini-2.5-flash',  keyHint: 'من aistudio.google.com' },
  openai:    { name: 'OpenAI / متوافق معاه',    model: 'gpt-4.1-mini',      keyHint: 'من platform.openai.com أو أي خدمة متوافقة' },
  anthropic: { name: 'Anthropic Claude',       model: 'claude-sonnet-4-5', keyHint: 'من console.anthropic.com' }
};

/* ---------- تحميل المكتبات وقت الحاجة ---------- */
const Libs = {
  _xlsx: null, _pdf: null,
  loadScript(src) {
    return new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src; s.onload = res; s.onerror = rej;
      document.head.appendChild(s);
    });
  },
  async xlsx() {
    if (window.XLSX) return window.XLSX;
    try { await this.loadScript('lib/xlsx.full.min.js'); }
    catch { await this.loadScript('https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js'); }
    return window.XLSX;
  },
  async pdf() {
    if (this._pdf) return this._pdf;
    const base = new URL('lib/', location.href).href;
    const mod = await import(base + 'pdf.min.js');
    mod.GlobalWorkerOptions.workerSrc = base + 'pdf.worker.min.js';
    this._pdf = mod;
    return mod;
  }
};

/* ---------- تجهيز المرفقات ---------- */
function fileToDataURL(file) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result); r.onerror = rej;
    r.readAsDataURL(file);
  });
}

async function compressImage(src, max = 1280, q = 0.82) {
  const img = await new Promise((res, rej) => {
    const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src;
  });
  const sc = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', q);
}

async function videoFrames(file, count = 6) {
  const url = URL.createObjectURL(file);
  const v = document.createElement('video');
  v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
  await new Promise((res, rej) => { v.onloadeddata = res; v.onerror = rej; setTimeout(res, 8000); });
  const dur = isFinite(v.duration) && v.duration > 0 ? v.duration : 5;
  const frames = [];
  const c = document.createElement('canvas');
  const sc = Math.min(1, 640 / Math.max(v.videoWidth || 640, v.videoHeight || 480));
  c.width = Math.round((v.videoWidth || 640) * sc); c.height = Math.round((v.videoHeight || 480) * sc);
  const ctx = c.getContext('2d');
  for (let i = 0; i < count; i++) {
    v.currentTime = Math.min(dur - 0.05, (dur * (i + 0.5)) / count);
    await new Promise(res => { v.onseeked = res; setTimeout(res, 3000); });
    ctx.drawImage(v, 0, 0, c.width, c.height);
    frames.push(c.toDataURL('image/jpeg', 0.7));
  }
  URL.revokeObjectURL(url);
  return { frames, duration: Math.round(dur) };
}

async function readSpreadsheet(file) {
  const XLSX = await Libs.xlsx();
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array', cellDates: true });
  const sheets = wb.SheetNames.map(n => ({ name: n, rows: XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: false, defval: '' }) }));
  const text = sheets.map(s => `### ورقة: ${s.name}\n` + s.rows.map(r => r.join(' | ')).join('\n')).join('\n\n');
  return { sheets, text };
}

async function readPdf(file) {
  const pdfjs = await Libs.pdf();
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  let text = '';
  for (let i = 1; i <= Math.min(doc.numPages, 40); i++) {
    const page = await doc.getPage(i);
    const tc = await page.getTextContent();
    let line = '', lastY = null;
    tc.items.forEach(it => {
      const y = Math.round(it.transform[5]);
      if (lastY !== null && Math.abs(y - lastY) > 3) { text += line.trim() + '\n'; line = ''; }
      line += it.str + ' '; lastY = y;
    });
    text += line.trim() + '\n\n';
  }
  return text.trim();
}

/* يحوّل أي ملف لمرفق جاهز للإرسال
   {kind:'image'|'video'|'sheet'|'pdf'|'text', name, mime, data(base64 dataURL)?, text?, frames?, thumb, size, raw} */
async function prepareAttachment(file) {
  const name = file.name || 'ملف';
  const mime = file.type || '';
  const ext = name.split('.').pop().toLowerCase();
  if (mime.startsWith('image/')) {
    const data = await compressImage(await fileToDataURL(file));
    return { kind: 'image', name, mime: 'image/jpeg', data, thumb: await compressImage(data, 160, 0.6) };
  }
  if (mime.startsWith('video/')) {
    const { frames, duration } = await videoFrames(file);
    const att = { kind: 'video', name, mime: mime || 'video/mp4', frames, duration, thumb: await compressImage(frames[0], 160, 0.6), size: file.size };
    if (file.size <= 14 * 1024 * 1024) att.data = await fileToDataURL(file);
    return att;
  }
  if (['xlsx', 'xls', 'csv', 'ods'].includes(ext) || mime.includes('sheet') || mime.includes('excel') || mime === 'text/csv') {
    const { sheets, text } = await readSpreadsheet(file);
    return { kind: 'sheet', name, sheets, text: text.slice(0, 40000) };
  }
  if (ext === 'pdf' || mime === 'application/pdf') {
    let text = '';
    try { text = await readPdf(file); } catch (e) { console.warn(e); }
    const att = { kind: 'pdf', name, text: text.slice(0, 40000) };
    if (text.length < 40 && file.size <= 15 * 1024 * 1024) att.data = await fileToDataURL(file); // PDF مصوّر
    return att;
  }
  const text = await file.text();
  return { kind: 'text', name, text: text.slice(0, 30000) };
}

/* ---------- قراءة ملف OKOK محلياً (من غير ذكاء اصطناعي) ---------- */
const BODY_FIELDS = {
  date:     /date|time|日期|时间|تاريخ|وقت/i,
  visceral: /visceral|内脏|حشو/i,
  bodyFat:  /body\s*fat|fat\s*(rate|%|ratio)|^fat|体脂|نسبة.?الدهون|الدهون/i,
  weight:   /^\s*weight|体重|الوزن/i,
  bmi:      /bmi/i,
  muscle:   /muscle|肌肉|عضل/i,
  water:    /water|moisture|水分|ماء|مياه|سوائل/i,
  bone:     /bone|骨|عظ/i,
  bmr:      /bmr|metabol|代谢|أيض|حرق/i,
  protein:  /protein|蛋白|بروتين/i,
  bodyAge:  /body\s*age|age|年龄|عمر/i
};

function parseLooseDate(v) {
  if (!v) return '';
  if (v instanceof Date && !isNaN(v)) return dkey(v);
  const s = String(v).trim();
  let m = s.match(/(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  m = s.match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/);
  if (m) { // نفترض يوم/شهر/سنة، ولو الشهر > 12 نبدّل
    let d = +m[1], mo = +m[2];
    if (mo > 12) [d, mo] = [mo, d];
    return `${m[3]}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }
  const d = new Date(s);
  return isNaN(d) ? '' : dkey(d);
}

function parseBodySheets(sheets) {
  const out = [];
  for (const sh of sheets) {
    const rows = sh.rows;
    const hIdx = rows.findIndex(r => r.some(c => BODY_FIELDS.weight.test(String(c))));
    if (hIdx < 0) continue;
    const header = rows[hIdx].map(String);
    const map = {};
    header.forEach((h, i) => {
      for (const [f, re] of Object.entries(BODY_FIELDS)) {
        if (map[f] !== undefined) continue;
        if (f === 'bodyFat' && BODY_FIELDS.visceral.test(h)) continue;
        if (f === 'bodyAge' && /bmi|weight/i.test(h)) continue;
        if (f === 'bmr' && /age|عمر|年龄/i.test(h)) continue;
        if (re.test(h)) { map[f] = i; break; }
      }
    });
    if (map.weight === undefined) continue;
    for (const r of rows.slice(hIdx + 1)) {
      const w = num(String(r[map.weight]).replace(/[^\d.,]/g, ''));
      if (!w) continue;
      const rec = { id: uid(), date: parseLooseDate(r[map.date]) || todayKey(), src: 'OKOK' };
      for (const f of Object.keys(BODY_FIELDS)) {
        if (f === 'date' || map[f] === undefined) continue;
        const v = num(String(r[map[f]]).replace(/[^\d.,-]/g, ''));
        if (v) rec[f] = v;
      }
      out.push(rec);
    }
  }
  return out;
}

/* ---------- السياق اللي بيتبعت للنموذج ---------- */
function buildSystemPrompt() {
  const db = Store.db, p = db.profile, t = Calc.targets();
  const today = Calc.day(todayKey());
  const last = [];
  for (let i = 13; i >= 0; i--) {
    const d = Calc.day(addDays(todayKey(), -i));
    if (!d.hasData) continue;
    last.push(`${d.date}: أكل ${d.kcalIn} سعرة (بروتين ${d.p}ج، كارب ${d.c}ج، دهون ${d.f}ج) | تمارين: ${d.works.map(w => `${w.name}${w.sets?.length ? ` ${w.sets.length}×${Calc.workoutReps(w)}عدّة` : ''}${w.minutes ? ` ${w.minutes}د` : ''}`).join('، ') || 'لا يوجد'} | حرق ${d.burn} | مستوى ${LEVELS[d.level]?.name || '-'}`);
  }
  const bodies = [...db.body].sort((a, b) => a.date.localeCompare(b.date)).slice(-10)
    .map(b => `${b.date}: وزن ${b.weight ?? '-'}، دهون ${b.bodyFat ?? '-'}%، عضل ${b.muscle ?? '-'}، مياه ${b.water ?? '-'}%، حشوية ${b.visceral ?? '-'}، BMR ${b.bmr ?? '-'}`);
  const exNames = allExercises().map(e => e.name).join('، ');

  return `إنت مساعد لياقة وتغذية جوّه تطبيق اسمه "نبض". اتكلم بالعامية المصرية ببساطة ووضوح، ومن غير إطالة إلا لو المستخدم طلب تفاصيل أو خطة.
- النهارده: ${todayKey()}.
- المستخدم: ${p.name || 'غير معروف'}، ${p.gender === 'female' ? 'أنثى' : 'ذكر'}، العمر ${Calc.age()}، الطول ${p.height || '?'} سم، الوزن الحالي ${Calc.weight()} كجم، الوزن المستهدف ${p.targetWeight || '?'}، الهدف: ${GOALS[p.goal]?.name}، مستوى النشاط: ${ACTIVITY_FACTORS[p.activity]?.name}.
- الأهداف اليومية: ${t.kcal} سعرة، بروتين ${t.protein}ج، كارب ${t.carbs}ج، دهون ${t.fat}ج، حرق تمارين ${t.burn} سعرة، ${t.minutes} دقيقة تمرين. BMR=${Calc.bmr()}، TDEE=${Calc.tdee()}.
- ملخص النهارده: أكل ${today.kcalIn} سعرة، حرق ${today.burn}، ${today.reps} عدّة.
- آخر 14 يوم:\n${last.join('\n') || 'لا توجد بيانات'}
- قياسات الجسم (OKOK / يدوي):\n${bodies.join('\n') || 'لا توجد'}
- أسماء التمارين الموجودة في التطبيق: ${exNames}

قواعد مهمة:
1) لو المستخدم بعت صورة أكل أو وصف أكل وعايز يسجّله، قدّر الكميات والسعرات والماكروز بشكل واقعي، واذكر إنها تقديرية، وضيف بلوك إجراء.
2) لو بعت فيديو/صور تمرين: حدّد التمرين وعِدّ العدّات قدر الإمكان، وقيّم الأداء، واقترح تسجيله ببلوك إجراء.
3) لو بعت ملف من تطبيق OKOK International أو أي ميزان ذكي: استخرج كل القياسات بالتواريخ وحلّلها (اتجاه الوزن والدهون والعضل…) وضيف بلوك add_body.
4) الخطط: لما يطلب خطة تمارين أو أكل، اعمل خطة واقعية مبنية على بياناته، واكتب ملخصها كنص، وضيف بلوك save_plan فيه الأيام بالتفصيل.
5) استخدم أسماء التمارين الموجودة في التطبيق لما تقدر بنفس الكتابة.
6) مش بديل عن دكتور؛ لو في أعراض أو حالة صحية انصحه يكشف.

صيغة بلوك الإجراء (JSON صحيح فقط، ممكن أكتر من بلوك):
\`\`\`action
{"type":"add_food","date":"YYYY-MM-DD","items":[{"name":"","qty":1,"unit":"","meal":"breakfast|lunch|dinner|snack","kcal":0,"protein":0,"carbs":0,"fat":0}]}
\`\`\`
\`\`\`action
{"type":"add_workout","date":"YYYY-MM-DD","items":[{"name":"","category":"chest|back|legs|shoulders|arms|core|cardio|full|flex","type":"reps|time|distance","sets":[{"reps":10,"weight":0}],"minutes":0,"distance":0}]}
\`\`\`
\`\`\`action
{"type":"add_body","items":[{"date":"YYYY-MM-DD","weight":0,"bmi":0,"bodyFat":0,"muscle":0,"water":0,"bone":0,"visceral":0,"bmr":0,"protein":0,"bodyAge":0}]}
\`\`\`
\`\`\`action
{"type":"save_plan","plan":{"kind":"workout|meal","title":"","summary":"","days":[{"title":"اليوم 1 - صدر وتراي","items":[{"name":"","detail":"","category":"","type":"reps","sets":3,"reps":12,"minutes":0,"meal":"breakfast","kcal":0,"protein":0,"carbs":0,"fat":0}]}]}}
\`\`\`
لو التاريخ مش متحدد استخدم تاريخ النهارده. سيب الحقول اللي مش معروفة بصفر أو احذفها.`;
}

/* ---------- الإرسال للنماذج ---------- */
function splitDataURL(d) {
  const m = /^data:([^;]+);base64,(.*)$/.exec(d || '');
  return m ? { mime: m[1], b64: m[2] } : null;
}

function attachmentText(a) {
  if (a.kind === 'sheet') return `[ملف إكسل: ${a.name}]\n${a.text}`;
  if (a.kind === 'pdf' && a.text) return `[ملف PDF: ${a.name}]\n${a.text}`;
  if (a.kind === 'pdf') return `[ملف PDF مصوّر: ${a.name}]`;
  if (a.kind === 'text') return `[ملف: ${a.name}]\n${a.text}`;
  if (a.kind === 'video') return `[فيديو مدته حوالي ${a.duration} ثانية${a.data ? '' : ' — مبعوت كإطارات متتابعة'}]`;
  return '';
}

const AI = {
  cfg() { return Store.db.settings.ai; },
  ready() { return !!this.cfg().key; },

  async send(history, attachments = []) {
    const c = this.cfg();
    if (!c.key) throw new Error('حط مفتاح الـ API الأول من الإعدادات');
    const sys = buildSystemPrompt();
    if (c.provider === 'gemini') return this.gemini(c, sys, history, attachments);
    if (c.provider === 'anthropic') return this.anthropic(c, sys, history, attachments);
    return this.openai(c, sys, history, attachments);
  },

  async gemini(c, sys, history, atts) {
    const contents = history.slice(0, -1).map(m => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.text || ' ' }] }));
    const last = history[history.length - 1];
    const parts = [];
    for (const a of atts) {
      const t = attachmentText(a); if (t) parts.push({ text: t });
      if (a.kind === 'image') { const s = splitDataURL(a.data); parts.push({ inline_data: { mime_type: s.mime, data: s.b64 } }); }
      if (a.kind === 'video') {
        if (a.data) { const s = splitDataURL(a.data); parts.push({ inline_data: { mime_type: a.mime || s.mime, data: s.b64 } }); }
        else a.frames.forEach(f => { const s = splitDataURL(f); parts.push({ inline_data: { mime_type: 'image/jpeg', data: s.b64 } }); });
      }
      if (a.kind === 'pdf' && a.data) { const s = splitDataURL(a.data); parts.push({ inline_data: { mime_type: 'application/pdf', data: s.b64 } }); }
    }
    parts.push({ text: last.text || 'حلّل المرفقات' });
    contents.push({ role: 'user', parts });
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(c.model || PROVIDERS.gemini.model)}:generateContent`;
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': c.key },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: sys }] }, contents, generationConfig: { temperature: 0.6 } })
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error?.message || `خطأ ${r.status}`);
    const txt = (j.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
    if (!txt) throw new Error('النموذج مرجّعش رد (ممكن المحتوى اتمنع أو الملف كبير)');
    return txt;
  },

  async openai(c, sys, history, atts) {
    const base = (c.baseUrl || 'https://api.openai.com/v1').replace(/\/+$/, '');
    const messages = [{ role: 'system', content: sys }];
    history.slice(0, -1).forEach(m => messages.push({ role: m.role === 'user' ? 'user' : 'assistant', content: m.text || ' ' }));
    const last = history[history.length - 1];
    const content = [];
    for (const a of atts) {
      const t = attachmentText(a); if (t) content.push({ type: 'text', text: t });
      if (a.kind === 'image') content.push({ type: 'image_url', image_url: { url: a.data } });
      if (a.kind === 'video') a.frames.forEach(f => content.push({ type: 'image_url', image_url: { url: f } }));
    }
    content.push({ type: 'text', text: last.text || 'حلّل المرفقات' });
    messages.push({ role: 'user', content });
    const r = await fetch(base + '/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + c.key },
      body: JSON.stringify({ model: c.model || PROVIDERS.openai.model, messages })
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error?.message || `خطأ ${r.status}`);
    return j.choices?.[0]?.message?.content || '';
  },

  async anthropic(c, sys, history, atts) {
    const messages = [];
    history.slice(0, -1).forEach(m => messages.push({ role: m.role === 'user' ? 'user' : 'assistant', content: m.text || ' ' }));
    // Claude لازم يبدأ برسالة user ومايتكررش نفس الدور ورا بعض
    while (messages.length && messages[0].role !== 'user') messages.shift();
    const merged = [];
    messages.forEach(m => { const p = merged[merged.length - 1]; if (p && p.role === m.role) p.content += '\n' + m.content; else merged.push({ ...m }); });
    if (merged.length && merged[merged.length - 1].role === 'user') merged.push({ role: 'assistant', content: 'تمام.' });
    const last = history[history.length - 1];
    const content = [];
    for (const a of atts) {
      const t = attachmentText(a); if (t) content.push({ type: 'text', text: t });
      if (a.kind === 'image') { const s = splitDataURL(a.data); content.push({ type: 'image', source: { type: 'base64', media_type: s.mime, data: s.b64 } }); }
      if (a.kind === 'video') a.frames.forEach(f => { const s = splitDataURL(f); content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: s.b64 } }); });
      if (a.kind === 'pdf' && a.data) { const s = splitDataURL(a.data); content.push({ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: s.b64 } }); }
    }
    content.push({ type: 'text', text: last.text || 'حلّل المرفقات' });
    merged.push({ role: 'user', content });
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json', 'x-api-key': c.key,
        'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({ model: c.model || PROVIDERS.anthropic.model, max_tokens: 4096, system: sys, messages: merged })
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error?.message || `خطأ ${r.status}`);
    return (j.content || []).map(b => b.text || '').join('');
  },

  /* جلب أسماء الموديلات المتاحة لمفتاحك */
  async listModels() {
    const c = this.cfg();
    if (!c.key) throw new Error('حط المفتاح الأول');
    if (c.provider === 'gemini') {
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': c.key } });
      const j = await r.json(); if (!r.ok) throw new Error(j.error?.message || r.status);
      return (j.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent')).map(m => m.name.replace('models/', ''));
    }
    if (c.provider === 'anthropic') {
      const r = await fetch('https://api.anthropic.com/v1/models', { headers: { 'x-api-key': c.key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' } });
      const j = await r.json(); if (!r.ok) throw new Error(j.error?.message || r.status);
      return (j.data || []).map(m => m.id);
    }
    const base = (c.baseUrl || 'https://api.openai.com/v1').replace(/\/+$/, '');
    const r = await fetch(base + '/models', { headers: { Authorization: 'Bearer ' + c.key } });
    const j = await r.json(); if (!r.ok) throw new Error(j.error?.message || r.status);
    return (j.data || []).map(m => m.id).sort();
  }
};

/* استخراج بلوكات الإجراءات من رد النموذج */
function extractActions(text) {
  const actions = [];
  const clean = text.replace(/```(?:action|json)\s*([\s\S]*?)```/g, (m, body) => {
    try {
      const o = JSON.parse(body.trim());
      if (o && o.type) { actions.push(o); return ''; }
    } catch (e) { /* مش JSON صالح — نسيبه في النص */ }
    return m;
  });
  return { text: clean.trim(), actions };
}
