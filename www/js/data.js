/* ===== بيانات ثابتة: التصنيفات، قوالب التمارين، مكتبة الأكل ===== */

const CATEGORIES = {
  chest:     { name: 'صدر',       color: '#FF375F' },
  back:      { name: 'ظهر',       color: '#64D2FF' },
  legs:      { name: 'رجل',       color: '#30D158' },
  shoulders: { name: 'أكتاف',     color: '#FF9F0A' },
  arms:      { name: 'ذراع',      color: '#BF5AF2' },
  core:      { name: 'بطن وكور',  color: '#FFD60A' },
  cardio:    { name: 'كارديو',    color: '#FF453A' },
  full:      { name: 'جسم كامل',  color: '#5E5CE6' },
  flex:      { name: 'إطالة',     color: '#66D4CF' }
};

/* type: reps = عدّات وجولات | time = مدة بالدقايق | distance = مسافة + مدة
   met = معامل الحرق التقريبي */
const EXERCISE_TEMPLATES = [
  // صدر
  { id: 't_pushup',      name: 'ضغط (Push-up)',               cat: 'chest', type: 'reps', met: 8.0, reps: 12 },
  { id: 't_wide_pushup', name: 'ضغط واسع',                    cat: 'chest', type: 'reps', met: 8.0, reps: 10 },
  { id: 't_diamond',     name: 'ضغط دايموند',                 cat: 'chest', type: 'reps', met: 8.0, reps: 8 },
  { id: 't_bench',       name: 'بنش برس (Bench Press)',        cat: 'chest', type: 'reps', met: 6.0, reps: 10, weight: 20 },
  { id: 't_incline_db',  name: 'تجميع عالي دمبل',              cat: 'chest', type: 'reps', met: 6.0, reps: 10, weight: 10 },
  { id: 't_fly',         name: 'فراشة (Chest Fly)',            cat: 'chest', type: 'reps', met: 5.0, reps: 12, weight: 8 },
  { id: 't_dips',        name: 'متوازي (Dips)',                cat: 'chest', type: 'reps', met: 8.0, reps: 10 },
  // ظهر
  { id: 't_pullup',      name: 'عقلة (Pull-up)',              cat: 'back', type: 'reps', met: 8.0, reps: 6 },
  { id: 't_chinup',      name: 'عقلة عكسي (Chin-up)',          cat: 'back', type: 'reps', met: 8.0, reps: 6 },
  { id: 't_row',         name: 'سحب بالبار (Barbell Row)',     cat: 'back', type: 'reps', met: 6.0, reps: 10, weight: 30 },
  { id: 't_db_row',      name: 'سحب دمبل بإيد واحدة',          cat: 'back', type: 'reps', met: 6.0, reps: 10, weight: 12 },
  { id: 't_latpull',     name: 'سحب عالي (Lat Pulldown)',      cat: 'back', type: 'reps', met: 6.0, reps: 12, weight: 35 },
  { id: 't_deadlift',    name: 'ديدلفت (Deadlift)',            cat: 'back', type: 'reps', met: 6.0, reps: 6, weight: 50 },
  { id: 't_superman',    name: 'سوبرمان',                     cat: 'back', type: 'reps', met: 3.8, reps: 15 },
  // رجل
  { id: 't_squat',       name: 'سكوات (Squat)',               cat: 'legs', type: 'reps', met: 5.5, reps: 15 },
  { id: 't_bb_squat',    name: 'سكوات بالبار',                 cat: 'legs', type: 'reps', met: 6.0, reps: 10, weight: 40 },
  { id: 't_lunge',       name: 'طعن (Lunges)',                cat: 'legs', type: 'reps', met: 5.0, reps: 12 },
  { id: 't_bulgarian',   name: 'سكوات بلغاري',                cat: 'legs', type: 'reps', met: 6.0, reps: 10 },
  { id: 't_legpress',    name: 'دفع رجل (Leg Press)',          cat: 'legs', type: 'reps', met: 5.5, reps: 12, weight: 80 },
  { id: 't_calf',        name: 'سمانة (Calf Raise)',           cat: 'legs', type: 'reps', met: 4.0, reps: 20 },
  { id: 't_glute',       name: 'جسر الأرداف (Glute Bridge)',   cat: 'legs', type: 'reps', met: 4.0, reps: 15 },
  { id: 't_jump_squat',  name: 'سكوات بالنط',                  cat: 'legs', type: 'reps', met: 8.0, reps: 12 },
  // أكتاف
  { id: 't_ohp',         name: 'ضغط أكتاف (Shoulder Press)',  cat: 'shoulders', type: 'reps', met: 6.0, reps: 10, weight: 10 },
  { id: 't_lateral',     name: 'رفرفة جانبي',                  cat: 'shoulders', type: 'reps', met: 5.0, reps: 12, weight: 6 },
  { id: 't_front_raise', name: 'رفرفة أمامي',                  cat: 'shoulders', type: 'reps', met: 5.0, reps: 12, weight: 6 },
  { id: 't_pike',        name: 'ضغط بايك (Pike Push-up)',      cat: 'shoulders', type: 'reps', met: 7.0, reps: 8 },
  { id: 't_shrug',       name: 'ترابيس (Shrugs)',             cat: 'shoulders', type: 'reps', met: 4.0, reps: 15, weight: 15 },
  // ذراع
  { id: 't_curl',        name: 'باي دمبل (Biceps Curl)',      cat: 'arms', type: 'reps', met: 4.5, reps: 12, weight: 8 },
  { id: 't_hammer',      name: 'باي هامر',                    cat: 'arms', type: 'reps', met: 4.5, reps: 12, weight: 8 },
  { id: 't_tri_ext',     name: 'تراي خلفي (Triceps Ext.)',    cat: 'arms', type: 'reps', met: 4.5, reps: 12, weight: 8 },
  { id: 't_bench_dips',  name: 'تراي على الكرسي',              cat: 'arms', type: 'reps', met: 5.0, reps: 12 },
  // بطن وكور
  { id: 't_plank',       name: 'بلانك (Plank)',               cat: 'core', type: 'time', met: 4.0, minutes: 1 },
  { id: 't_crunch',      name: 'كرانشز (Crunches)',           cat: 'core', type: 'reps', met: 3.8, reps: 20 },
  { id: 't_situp',       name: 'جلوس (Sit-up)',               cat: 'core', type: 'reps', met: 3.8, reps: 15 },
  { id: 't_legraise',    name: 'رفع رجل (Leg Raise)',          cat: 'core', type: 'reps', met: 3.8, reps: 15 },
  { id: 't_russian',     name: 'تويست روسي',                  cat: 'core', type: 'reps', met: 4.0, reps: 20 },
  { id: 't_mountain',    name: 'متسلق الجبل',                  cat: 'core', type: 'reps', met: 8.0, reps: 30 },
  { id: 't_bicycle',     name: 'بطن بسكلتة',                   cat: 'core', type: 'reps', met: 4.0, reps: 20 },
  // كارديو
  { id: 't_walk',        name: 'مشي',                         cat: 'cardio', type: 'distance', met: 3.5, minutes: 30, distance: 2.5 },
  { id: 't_run',         name: 'جري',                         cat: 'cardio', type: 'distance', met: 9.8, minutes: 20, distance: 3 },
  { id: 't_bike',        name: 'عجلة',                        cat: 'cardio', type: 'distance', met: 7.5, minutes: 30, distance: 8 },
  { id: 't_rope',        name: 'نط حبل',                      cat: 'cardio', type: 'time', met: 11.0, minutes: 10 },
  { id: 't_jacks',       name: 'جامبينج جاك',                  cat: 'cardio', type: 'reps', met: 8.0, reps: 30 },
  { id: 't_swim',        name: 'سباحة',                       cat: 'cardio', type: 'time', met: 7.0, minutes: 30 },
  { id: 't_football',    name: 'كورة قدم',                    cat: 'cardio', type: 'time', met: 7.0, minutes: 60 },
  { id: 't_stairs',      name: 'طلوع سلم',                    cat: 'cardio', type: 'time', met: 8.0, minutes: 10 },
  // جسم كامل
  { id: 't_burpee',      name: 'بيربي (Burpees)',             cat: 'full', type: 'reps', met: 10.0, reps: 10 },
  { id: 't_hiit',        name: 'هيت (HIIT)',                  cat: 'full', type: 'time', met: 9.0, minutes: 20 },
  { id: 't_kettle',      name: 'كتل بل سوينج',                 cat: 'full', type: 'reps', met: 9.0, reps: 15, weight: 12 },
  // إطالة
  { id: 't_stretch',     name: 'إطالات',                      cat: 'flex', type: 'time', met: 2.3, minutes: 10 },
  { id: 't_yoga',        name: 'يوجا',                        cat: 'flex', type: 'time', met: 2.5, minutes: 20 }
];

/* مكتبة أكل تقريبية — القيم لكل حصة (تقديرات عامة مش بيانات دقيقة لمنتج معيّن) */
const FOOD_LIBRARY = [
  { name: 'رغيف عيش بلدي',          unit: 'رغيف',      kcal: 250, p: 9,  c: 52, f: 1.5 },
  { name: 'عيش فينو',                unit: 'رغيف',      kcal: 180, p: 6,  c: 35, f: 2 },
  { name: 'طبق فول بالزيت',          unit: 'طبق',       kcal: 300, p: 15, c: 35, f: 11 },
  { name: 'طعمية',                  unit: 'قرص',       kcal: 60,  p: 2,  c: 5,  f: 3.5 },
  { name: 'بيضة مسلوقة',             unit: 'بيضة',      kcal: 78,  p: 6,  c: 0.6, f: 5 },
  { name: 'بيضة مقلية',              unit: 'بيضة',      kcal: 100, p: 6,  c: 0.5, f: 8 },
  { name: 'جبنة بيضا',               unit: '50 جم',     kcal: 130, p: 7,  c: 1,  f: 11 },
  { name: 'جبنة رومي',               unit: '30 جم',     kcal: 120, p: 8,  c: 0.5, f: 10 },
  { name: 'زبادي',                   unit: 'علبة',      kcal: 110, p: 6,  c: 9,  f: 5 },
  { name: 'لبن كامل الدسم',          unit: 'كوباية',    kcal: 150, p: 8,  c: 12, f: 8 },
  { name: 'شوفان',                   unit: '40 جم',     kcal: 150, p: 5,  c: 27, f: 3 },
  { name: 'رز أبيض مطبوخ',           unit: 'كوباية',    kcal: 240, p: 4.5, c: 53, f: 1 },
  { name: 'مكرونة مطبوخة',           unit: 'كوباية',    kcal: 220, p: 8,  c: 43, f: 1.3 },
  { name: 'كشري',                   unit: 'طبق وسط',   kcal: 700, p: 20, c: 120, f: 15 },
  { name: 'محشي',                   unit: '5 صوابع',   kcal: 250, p: 4,  c: 35, f: 10 },
  { name: 'ملوخية',                  unit: 'طبق',       kcal: 120, p: 5,  c: 10, f: 7 },
  { name: 'صدر فراخ مشوي',           unit: '100 جم',    kcal: 165, p: 31, c: 0,  f: 3.6 },
  { name: 'فراخ بانيه',              unit: 'قطعة',      kcal: 280, p: 20, c: 15, f: 16 },
  { name: 'لحمة حمرا مطبوخة',        unit: '100 جم',    kcal: 250, p: 26, c: 0,  f: 15 },
  { name: 'كفتة مشوية',              unit: '100 جم',    kcal: 280, p: 18, c: 4,  f: 21 },
  { name: 'سمك مشوي',               unit: '100 جم',    kcal: 140, p: 25, c: 0,  f: 4 },
  { name: 'تونة مصفّاة',              unit: 'علبة',      kcal: 190, p: 40, c: 0,  f: 2 },
  { name: 'عدس شوربة',               unit: 'طبق',       kcal: 230, p: 14, c: 35, f: 4 },
  { name: 'سلطة خضرا',               unit: 'طبق',       kcal: 50,  p: 2,  c: 9,  f: 0.5 },
  { name: 'بطاطس محمرة',             unit: 'طبق صغير',  kcal: 320, p: 4,  c: 41, f: 15 },
  { name: 'بطاطس مسلوقة',            unit: 'حبة وسط',   kcal: 130, p: 3,  c: 30, f: 0.2 },
  { name: 'موزة',                    unit: 'حبة',       kcal: 105, p: 1.3, c: 27, f: 0.4 },
  { name: 'تفاحة',                   unit: 'حبة',       kcal: 95,  p: 0.5, c: 25, f: 0.3 },
  { name: 'برتقانة',                 unit: 'حبة',       kcal: 62,  p: 1.2, c: 15, f: 0.2 },
  { name: 'تمر',                     unit: '3 حبات',    kcal: 70,  p: 0.6, c: 18, f: 0 },
  { name: 'فول سوداني',              unit: '30 جم',     kcal: 170, p: 7,  c: 5,  f: 14 },
  { name: 'زبدة فول سوداني',         unit: 'معلقة كبيرة', kcal: 95, p: 4,  c: 3,  f: 8 },
  { name: 'عسل',                     unit: 'معلقة كبيرة', kcal: 64, p: 0,  c: 17, f: 0 },
  { name: 'شاي بسكر',                unit: 'كوباية',    kcal: 35,  p: 0,  c: 9,  f: 0 },
  { name: 'قهوة سادة',               unit: 'فنجان',     kcal: 3,   p: 0.3, c: 0,  f: 0 },
  { name: 'بيبسي / كولا',            unit: 'كانز',      kcal: 140, p: 0,  c: 39, f: 0 },
  { name: 'شيبسي',                   unit: 'كيس وسط',   kcal: 250, p: 3,  c: 25, f: 16 },
  { name: 'شوكولاتة',                unit: '40 جم',     kcal: 210, p: 3,  c: 24, f: 12 },
  { name: 'بيتزا',                   unit: 'قطعة',      kcal: 285, p: 12, c: 36, f: 10 },
  { name: 'شاورما فراخ',             unit: 'ساندوتش',   kcal: 450, p: 25, c: 45, f: 18 },
  { name: 'برجر',                    unit: 'ساندوتش',   kcal: 500, p: 25, c: 40, f: 26 },
  { name: 'سكوب واي بروتين',         unit: 'سكوب',      kcal: 120, p: 24, c: 3,  f: 1.5 }
];

const MEALS = {
  breakfast: 'الفطار',
  lunch: 'الغدا',
  dinner: 'العشا',
  snack: 'سناكس'
};

/* 5 مستويات نشاط — من نشيط جداً لكسلان */
const LEVELS = [
  null,
  { n: 1, name: 'كسلان',     color: '#FF453A' },
  { n: 2, name: 'خفيف',      color: '#FF9F0A' },
  { n: 3, name: 'متوسط',     color: '#FFD60A' },
  { n: 4, name: 'نشيط',      color: '#64D2FF' },
  { n: 5, name: 'نشيط جداً', color: '#30D158' }
];

const ACTIVITY_FACTORS = {
  sedentary: { name: 'قاعد أغلب الوقت',     f: 1.2 },
  light:     { name: 'نشاط خفيف (1-3 أيام)', f: 1.375 },
  moderate:  { name: 'متوسط (3-5 أيام)',    f: 1.55 },
  active:    { name: 'عالي (6-7 أيام)',     f: 1.725 },
  athlete:   { name: 'رياضي / شغل مجهود',  f: 1.9 }
};

const GOALS = {
  lose:     { name: 'خسارة وزن',  delta: -500 },
  maintain: { name: 'ثبات الوزن', delta: 0 },
  gain:     { name: 'زيادة عضل',  delta: 300 }
};
