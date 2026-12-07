/* ===== التخزين والحسابات ===== */

const KEY = 'pulse_data_v1';

const DEFAULT_DB = {
  profile: {
    name: '', gender: 'male', birth: '', height: 0, weight: 0, targetWeight: 0,
    goal: 'maintain', activity: 'light', burnGoal: 400, minutesGoal: 30,
    waterGoal: 8, kcalOverride: 0, avatar: ''
  },
  settings: {
    theme: 'dark',
    ai: { provider: 'gemini', key: '', model: 'gemini-2.5-flash', baseUrl: 'https://api.openai.com/v1' }
  },
  foods: [],        // {id,date,time,meal,name,qty,unit,kcal,p,c,f,src}
  workouts: [],     // {id,date,time,exId,name,cat,type,met,sets:[{reps,weight}],minutes,distance,note}
  customExercises: [],
  water: {},        // {date: cups}
  body: [],         // {id,date,weight,bmi,bodyFat,muscle,water,bone,visceral,bmr,protein,bodyAge,src}
  plans: [],        // {id,created,kind,title,summary,days:[...]}
  chat: []          // {role,text,thumbs:[],actions:[]}
};

const Store = {
  db: null,

  load() {
    try {
      const raw = localStorage.getItem(KEY);
      const saved = raw ? JSON.parse(raw) : {};
      this.db = deepMerge(structuredClone(DEFAULT_DB), saved);
    } catch (e) {
      this.db = structuredClone(DEFAULT_DB);
    }
  },

  _t: null,
  save() {
    Calc._idx = null; Calc._tg = null; Calc._w = undefined;
    clearTimeout(this._t);
    this._t = setTimeout(() => this.saveNow(), 150);
  },
  saveNow() {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.db));
    } catch (e) {
      // لو المساحة خلصت: نحذف صور الشات القديمة ونحاول تاني
      this.db.chat.forEach(m => { m.thumbs = []; });
      this.db.chat = this.db.chat.slice(-40);
      try { localStorage.setItem(KEY, JSON.stringify(this.db)); }
      catch (e2) { toast('مساحة التخزين قربت تخلص — اعمل نسخة احتياطية'); }
    }
  }
};

function deepMerge(base, extra) {
  for (const k in extra) {
    if (extra[k] && typeof extra[k] === 'object' && !Array.isArray(extra[k]) && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) {
      deepMerge(base[k], extra[k]);
    } else {
      base[k] = extra[k];
    }
  }
  return base;
}

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const num = (v, d = 0) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) ? n : d; };
const round = (v, d = 0) => { const m = Math.pow(10, d); return Math.round(v * m) / m; };

/* ---- التواريخ ---- */
function dkey(d = new Date()) {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, '0'), dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}
function parseKey(k) { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); }
function addDays(k, n) { const d = parseKey(k); d.setDate(d.getDate() + n); return dkey(d); }
const todayKey = () => dkey(new Date());
const AR_DAYS = ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'];
const AR_SHORT = ['حد', 'اتنين', 'تلات', 'أربع', 'خميس', 'جمعة', 'سبت'];
const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
function prettyDate(k) {
  const d = parseKey(k);
  const t = todayKey();
  if (k === t) return 'النهاردة';
  if (k === addDays(t, -1)) return 'امبارح';
  return `${AR_DAYS[d.getDay()]} ${d.getDate()} ${AR_MONTHS[d.getMonth()]}`;
}
function longDate(k) {
  const d = parseKey(k);
  return `${AR_DAYS[d.getDay()]}، ${d.getDate()} ${AR_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}
const nowTime = () => new Date().toTimeString().slice(0, 5);

/* ---- حسابات الجسم والأهداف ---- */
const Calc = {
  age(p = Store.db.profile) {
    if (!p.birth) return 25;
    const b = new Date(p.birth), n = new Date();
    let a = n.getFullYear() - b.getFullYear();
    if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) a--;
    return Math.max(10, a);
  },
  weight() {
    const latest = Store.db.body.filter(b => b.weight).sort((a, b) => b.date.localeCompare(a.date))[0];
    return num(latest?.weight) || num(Store.db.profile.weight) || 70;
  },
  bmi() {
    const h = num(Store.db.profile.height) / 100;
    return h ? round(this.weight() / (h * h), 1) : 0;
  },
  bmr() {
    const p = Store.db.profile;
    const w = this.weight(), h = num(p.height) || 170, a = this.age();
    return Math.round(10 * w + 6.25 * h - 5 * a + (p.gender === 'female' ? -161 : 5));
  },
  tdee() {
    const f = ACTIVITY_FACTORS[Store.db.profile.activity]?.f || 1.375;
    return Math.round(this.bmr() * f);
  },
  targets() {
    if (this._tg) return this._tg;
    const p = Store.db.profile;
    const kcal = num(p.kcalOverride) || Math.max(1200, this.tdee() + (GOALS[p.goal]?.delta || 0));
    const w = this.weight();
    const protein = Math.round(w * (p.goal === 'maintain' ? 1.4 : 1.8));
    const fat = Math.round(kcal * 0.25 / 9);
    const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
    return this._tg = {
      kcal, protein, carbs, fat,
      burn: num(p.burnGoal) || 400,
      minutes: num(p.minutesGoal) || 30,
      water: num(p.waterGoal) || 8
    };
  },

  /* دقايق ومجهود تمرين واحد */
  workoutMinutes(w) {
    if (w.type === 'reps') {
      if (num(w.minutes)) return num(w.minutes);
      const sets = (w.sets || []).length;
      return round(sets * 1.5, 1); // تقدير: الجولة + الراحة ≈ دقيقة ونص
    }
    return num(w.minutes);
  },
  workoutKcal(w) {
    const met = num(w.met) || 5;
    if (!this._idx || this._w === undefined) this._w = this.weight();
    return Math.round(met * this._w * this.workoutMinutes(w) / 60);
  },
  workoutReps(w) { return (w.sets || []).reduce((s, x) => s + num(x.reps), 0); },
  workoutVolume(w) { return (w.sets || []).reduce((s, x) => s + num(x.reps) * num(x.weight), 0); },

  /* ملخص يوم كامل */
  _idx: null, _tg: null,
  index() {
    if (this._idx) return this._idx;
    const by = arr => arr.reduce((m, x) => ((m[x.date] = m[x.date] || []).push(x), m), {});
    const db = Store.db;
    return (this._idx = { foods: by(db.foods), works: by(db.workouts), body: by(db.body) });
  },
  day(k) {
    const db = Store.db, ix = this.index();
    const foods = ix.foods[k] || [];
    const works = ix.works[k] || [];
    const body = ix.body[k] || [];
    const water = num(db.water[k]);
    const s = {
      date: k, foods, works, body, water,
      kcalIn: 0, p: 0, c: 0, f: 0,
      burn: 0, minutes: 0, reps: 0, sets: 0, volume: 0, distance: 0
    };
    foods.forEach(f => { s.kcalIn += num(f.kcal); s.p += num(f.p); s.c += num(f.c); s.f += num(f.f); });
    works.forEach(w => {
      s.burn += this.workoutKcal(w);
      s.minutes += this.workoutMinutes(w);
      s.reps += this.workoutReps(w);
      s.sets += (w.sets || []).length;
      s.volume += this.workoutVolume(w);
      s.distance += num(w.distance);
    });
    s.kcalIn = Math.round(s.kcalIn); s.p = Math.round(s.p); s.c = Math.round(s.c); s.f = Math.round(s.f);
    s.minutes = round(s.minutes, 1);
    s.hasData = foods.length > 0 || works.length > 0 || body.length > 0 || water > 0;
    const lv = this.level(s);
    s.score = lv.score; s.level = lv.level;
    return s;
  },

  /* درجة النشاط من 100 → 5 مستويات */
  level(s) {
    if (!s.hasData) return { score: 0, level: 0 };
    const t = this.targets();
    const score = Math.round(
      Math.min(s.burn / t.burn, 1) * 50 +
      Math.min(s.minutes / t.minutes, 1) * 35 +
      Math.min(s.reps / 200, 1) * 15
    );
    const level = score >= 80 ? 5 : score >= 60 ? 4 : score >= 40 ? 3 : score >= 20 ? 2 : 1;
    return { score, level };
  },

  streak() {
    let k = todayKey(), n = 0;
    if (!Store.db.workouts.some(w => w.date === k)) k = addDays(k, -1);
    while (Store.db.workouts.some(w => w.date === k)) { n++; k = addDays(k, -1); }
    return n;
  },

  latestBody() {
    return [...Store.db.body].sort((a, b) => b.date.localeCompare(a.date))[0] || null;
  }
};

/* كل التمارين المتاحة (جاهزة + مخصّصة) */
function allExercises() {
  return [...EXERCISE_TEMPLATES, ...Store.db.customExercises];
}
function findExerciseByName(name) {
  const n = String(name || '').trim().toLowerCase();
  if (!n) return null;
  return allExercises().find(e => e.name.toLowerCase() === n) ||
    allExercises().find(e => e.name.toLowerCase().includes(n) || n.includes(e.name.toLowerCase().split(' (')[0]));
}
