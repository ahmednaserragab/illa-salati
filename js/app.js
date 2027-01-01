/* إلا صلاتي — الواجهة */
(function () {
  'use strict';
  var C = window.Core, P = C.P, ar = C.ar, dkey = C.dkey, addDays = C.addDays;
  var KEY = 'illaSalati.v1';
  var NAMES = { fajr: 'الفجر', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء', adhkar: 'أذكار الصباح والمساء' };
  var SHORT = { fajr: 'فجر', dhuhr: 'ظهر', asr: 'عصر', maghrib: 'مغرب', isha: 'عشاء', adhkar: 'أذكار' };
  var SYM = { g: '✓', o: '—', r: '✗' };
  var COLORS = ['#1f7a63', '#2f5fa7', '#8a3b8e', '#b5651d', '#c2185b', '#5d6d1e', '#00838f', '#6d4c41'];
  var METHODS = [
    ['Egyptian', 'الهيئة المصرية العامة للمساحة'], ['UmmAlQura', 'أم القرى (مكة)'], ['MuslimWorldLeague', 'رابطة العالم الإسلامي'],
    ['Karachi', 'جامعة العلوم الإسلامية بكراتشي'], ['Dubai', 'دبي'], ['Kuwait', 'الكويت'], ['Qatar', 'قطر'], ['Turkey', 'تركيا'],
    ['Singapore', 'سنغافورة'], ['NorthAmerica', 'أمريكا الشمالية'], ['MoonsightingCommittee', 'لجنة رؤية الهلال'], ['Tehran', 'طهران']
  ];
  var SCENE_NAMES = { fajr: 'الفجر', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' };

  var MEAN = {
    m: { g: 'صليتها جماعة في المسجد', o: 'صليتها في المنزل أو أخّرتها', r: 'لم أصلّها' },
    f: { g: 'صليتها في المنزل في وقتها', o: 'أخّرتها عن وقتها', r: 'لم أصلّها' },
    adhkar: { g: 'قرأت الأذكار', r: 'لم أقرأها' }
  };
  var COUNT_LBL = {
    m: { g: 'جماعة في المسجد', o: 'في المنزل أو متأخرة', r: 'لم تُصلَّ', u: 'غير مسجلة' },
    f: { g: 'في وقتها بالمنزل', o: 'متأخرة عن وقتها', r: 'لم تُصلَّ', u: 'غير مسجلة' }
  };

  var $ = function (s) { return document.querySelector(s); };
  var app = $('#app'), bgEl = $('#bg');
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function uid() { return Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4); }
  function now() { return new Date(); }
  function today() { return dkey(now()); }

  /* ---------- التخزين ---------- */
  var S = null;
  function defaults() {
    return { v: 1, settings: { city: { name: 'القاهرة', lat: 30.0444, lng: 31.2357 }, method: 'Egyptian', madhab: 'shafi', adjust: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 }, remindMin: 10, bg: 'auto', bgFixed: 'fajr' }, activeId: null, people: [] };
  }
  function load() {
    try { var x = JSON.parse(localStorage.getItem(KEY)); if (x && x.people && x.people.length) return normalize(x); } catch (e) { }
    return null;
  }
  function normalize(x) {
    var d = defaults();
    x.settings = Object.assign(d.settings, x.settings || {});
    x.settings.adjust = Object.assign({ fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 }, x.settings.adjust || {});
    x.people.forEach(function (p) {
      p.plans = p.plans && p.plans.length ? p.plans : [newPlan(today())];
      p.plans.forEach(function (pl) { pl.marks = pl.marks || {}; pl.excused = pl.excused || {}; pl.seen = pl.seen || []; });
    });
    if (!x.people.some(function (p) { return p.id === x.activeId; })) x.activeId = x.people[0].id;
    return x;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('تعذّر الحفظ على الجهاز'); } }
  function newPlan(start) { return { id: uid(), start: start, marks: {}, excused: {}, seen: [], created: Date.now() }; }
  function person() { return S.people.filter(function (p) { return p.id === S.activeId; })[0]; }
  function plan(p) { p = p || person(); return p.plans[p.plans.length - 1]; }
  function gen() { return person().gender; }
  function G(m, f) { return gen() === 'f' ? f : m; }
  function pname(p, k) { return (p === 'dhuhr' && C.dow(k) === 5 && gen() === 'm') ? 'الجمعة' : NAMES[p]; }
  function pshort(p, k) { return (p === 'dhuhr' && C.dow(k) === 5 && gen() === 'm') ? 'جمعة' : SHORT[p]; }
  function isEntered(k, p) { return C.entered(S.settings, k, p, now()); }
  function inPlan(pl, k) { return k >= pl.start && k <= C.planEnd(pl); }

  /* ---------- الحالة المؤقتة للواجهة ---------- */
  var ui = { tab: 'home', settings: false, open: {}, rWeek: null, rPlan: null, details: false, form: null };

  /* ---------- الخلفية ---------- */
  var curScene = null;
  function sceneNow() {
    var n = now(), t = C.times(S ? S.settings : defaults().settings, dkey(n));
    var ms = n.getTime();
    if (ms < t.fajr.getTime()) return 'isha';
    if (ms < t.sunrise.getTime() + 40 * 60000) return 'fajr';
    if (ms < t.asr.getTime()) return 'dhuhr';
    if (ms < t.maghrib.getTime() - 15 * 60000) return 'asr';
    if (ms < t.isha.getTime()) return 'maghrib';
    return 'isha';
  }
  function applyBg() {
    var st = S ? S.settings : defaults().settings;
    var scene = st.bg === 'plain' ? 'plain' : st.bg === 'fixed' ? st.bgFixed : sceneNow();
    if (scene === curScene) return;
    curScene = scene;
    bgEl.className = scene === 'plain' ? 'plain' : '';
    bgEl.innerHTML = scene === 'plain' ? '' : window.Scenes[scene]();
    var tc = { fajr: '#0a0f35', dhuhr: '#3f8fd2', asr: '#c27a28', maghrib: '#2a0a22', isha: '#02061a', plain: '#eef2ee' }[scene];
    var m = document.querySelector('meta[name=theme-color]'); if (m) m.setAttribute('content', tc);
  }

  /* ---------- أيقونات ---------- */
  var ICON_GEAR = '<svg viewBox="0 0 24 24" fill="none" stroke="#181a26" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h0a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h0a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v0a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>';
  var ICON_BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="#181a26" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>';

  /* ================= العرض ================= */
  function render() {
    applyBg();
    if (!S) { renderOnboarding(); return; }
    var body;
    if (ui.settings) body = settingsView();
    else body = ui.tab === 'home' ? homeView() : reportView();
    app.innerHTML = header() + '<main class="view">' + body + '</main>' + (ui.settings ? '' : tabs());
  }

  function header() {
    var chips = S.people.map(function (p) {
      var on = p.id === S.activeId;
      return '<button class="chip' + (on ? ' on' : '') + '" style="--c:' + p.color + '" data-a="switch" data-id="' + p.id + '" aria-pressed="' + on + '"><span class="dot" style="background:' + p.color + '"></span>' + esc(p.name) + '</button>';
    }).join('');
    var btn = ui.settings
      ? '<button class="icon-btn" data-a="closeSettings" aria-label="رجوع">' + ICON_BACK + '</button>'
      : '<button class="icon-btn" data-a="openSettings" aria-label="الإعدادات">' + ICON_GEAR + '</button>';
    return '<header class="top"><div class="people">' + chips + '</div>' + btn + '</header>';
  }
  function tabs() {
    return '<nav class="tabs"><button data-a="tab" data-t="home" class="' + (ui.tab === 'home' ? 'on' : '') + '">صلواتي</button>' +
      '<button data-a="tab" data-t="report" class="' + (ui.tab === 'report' ? 'on' : '') + '">التقرير</button></nav>';
  }

  /* ---------- صلواتي ---------- */
  function homeView() {
    var pr = person(), pl = plan(), t = today(), n = C.dayNumber(pl, t), h = '';
    var stk = C.streaks(pl, now());
    /* التقدم والسلسلة */
    h += '<section class="card">';
    if (n < 1) h += '<div class="big-day">' + G('تبدأ خطتك', 'تبدأ خطتك') + ' بعد ' + ar(1 - n) + ' ' + (1 - n === 1 ? 'يوم' : 'أيام') + '</div><div class="muted small">' + C.fmtDate(pl.start, true) + '</div>';
    else if (n > C.PLAN_DAYS) h += '<div class="big-day">' + G('أتممت', 'أتممتِ') + ' الأربعين يومًا</div>';
    else h += '<div class="big-day">اليوم ' + ar(n) + ' من ' + ar(C.PLAN_DAYS) + '</div>';
    var prog = Math.min(Math.max(n, 0), C.PLAN_DAYS) / C.PLAN_DAYS * 100;
    h += '<div class="bar" role="progressbar" aria-valuenow="' + Math.round(prog) + '" aria-valuemin="0" aria-valuemax="100"><i style="width:' + prog + '%"></i></div>';
    h += '<div class="streaks"><div><span class="muted small">السلسلة الحالية</span><br><b>' + ar(stk.current) + '</b> ' + dayWord(stk.current) + '</div>' +
      '<div><span class="muted small">الأطول</span><br><b>' + ar(stk.best) + '</b> ' + dayWord(stk.best) + '</div></div>';
    var y = addDays(t, -1);
    if (n >= 1 && inPlan(pl, y) && C.dayIncomplete(pl, y, S.settings, now()))
      h += '<button class="linkline" data-a="yesterday">' + G('كمّل تسجيل أمس', 'كمّلي تسجيل أمس') + ' ←</button>';
    h += '</section>';

    /* انتهاء الخطة */
    if (n > C.PLAN_DAYS) {
      h += '<section class="card"><h2>' + G('مبارك! أنهيت خطة الأربعين يومًا', 'مبارك! أنهيتِ خطة الأربعين يومًا') + '</h2>' +
        '<button class="btn" data-a="finalReport">التقرير الختامي</button><button class="btn sec" data-a="newPlan">ابدأ خطة جديدة</button></section>';
    }
    /* تقرير أسبوع انتهى ولم يُعرض */
    var rw = readyWeek(pl);
    if (rw !== null) {
      h += '<section class="card banner"><div class="grow"><b>تقرير الأسبوع ' + ar(rw + 1) + ' جاهز</b><div class="muted small">' + G('شاهد ملخص أسبوعك والتوصيات', 'شاهدي ملخص أسبوعك والتوصيات') + '</div></div>' +
        '<button class="btn" style="width:auto" data-a="openWeekReport" data-w="' + rw + '">اعرضه</button></section>';
    }
    h += todayCard(pl, t);
    h += hadithCard(n);
    /* الأسابيع */
    var ws = C.weeks(pl), cw = C.weekIndexOf(pl, t);
    if (cw < 0) cw = n < 1 ? 0 : ws.length - 1;
    h += weekCard(pl, ws[cw], true);
    ws.forEach(function (w, i) { if (i !== cw) h += weekCard(pl, w, false); });
    return h;
  }
  function dayWord(n) { return n >= 3 && n <= 10 ? 'أيام' : n > 10 ? 'يومًا' : 'يوم'; }

  function readyWeek(pl) {
    var t = today(), ws = C.weeks(pl), found = null;
    ws.forEach(function (w, i) {
      var last = w.keys[w.keys.length - 1];
      var done = last < t || (last === t && isEntered(t, 'isha'));
      if (done && pl.seen.indexOf(i) < 0) found = i;
    });
    return found;
  }

  function nextPrayer() {
    var n = now(), t = today(), tt = C.times(S.settings, t);
    for (var i = 0; i < P.length; i++) if (tt[P[i]] > n) return { p: P[i], k: t, at: tt[P[i]] };
    var tm = addDays(t, 1); return { p: 'fajr', k: tm, at: C.times(S.settings, tm).fajr };
  }
  function remaining(at) {
    var mins = Math.max(0, Math.ceil((at - now()) / 60000)), h = Math.floor(mins / 60), m = mins % 60;
    if (!h) return ar(m) + ' دقيقة';
    return ar(h) + ':' + ar(C.pad(m));
  }

  function todayCard(pl, t) {
    var tt = C.times(S.settings, t), m = pl.marks[t] || {}, np = nextPrayer(), marking = inPlan(pl, t);
    var ex = !!pl.excused[t];
    var h = '<section class="card" id="today"><div class="today-head"><div><h2>اليوم</h2><div class="muted small">' + C.fmtDate(t, true) + ' · ' + esc(S.settings.city.name) + '</div></div>';
    if (gen() === 'f' && marking) h += '<button class="excuse-btn" data-a="excuse">' + (ex ? 'يوم عذر ✓' : 'يوم عذر') + '</button>';
    h += '</div>';
    h += '<div class="next" id="nextline" aria-live="polite">' + nextText(np) + '</div>';
    if (ex) h += '<div class="excused-note">يوم عذر — الصلوات لا تدخل في النسب، والأذكار متاحة</div>';
    else {
      h += '<div class="tiles">';
      P.forEach(function (p) {
        var en = isEntered(t, p), v = m[p];
        var cls = 'tile' + (np.k === t && np.p === p ? ' next-one' : '');
        var act = !marking ? '' : (en ? 'data-a="mark" data-k="' + t + '" data-p="' + p + '"' : 'data-a="locked"');
        h += '<button class="' + cls + '" ' + act + ' aria-label="' + pname(p, t) + ' ' + C.fmtTime(tt[p]) + (v ? ' — ' + meaning(p, v) : '') + '">' +
          '<span class="nm">' + pname(p, t) + '</span><span class="tm">' + C.fmtTime(tt[p]) + '</span>' +
          '<span class="mk ' + (v || (en ? '' : 'lock')) + '">' + (v ? SYM[v] : '') + '</span></button>';
      });
      h += '</div>';
    }
    if (marking) {
      var av = m.adhkar, aen = isEntered(t, 'adhkar');
      h += '<button class="adhkar-tile" ' + (aen ? 'data-a="mark" data-k="' + t + '" data-p="adhkar"' : 'data-a="locked"') + '><span>' + NAMES.adhkar + '</span>' +
        '<span class="mk ' + (av || (aen ? '' : 'lock')) + '">' + (av ? SYM[av] : '') + '</span></button>';
    }
    return h + '</section>';
  }
  function nextText(np) {
    return 'باقي <b>' + remaining(np.at) + '</b> على ' + (np.k !== today() ? 'فجر الغد' : pname(np.p, np.k)) + ' <span class="muted small">(' + C.fmtTime(np.at) + ')</span>';
  }
  function meaning(p, v) { return p === 'adhkar' ? MEAN.adhkar[v] : MEAN[gen()][v]; }

  function hadithCard(n) {
    var H = window.HADITHS[C.hadithIndex(n, window.HADITHS.length)];
    return '<section class="card hadith"><div class="row between"><h3>حديث</h3><span class="tag">الأربعون النووية · الحديث رقم ' + ar(H.num) + '</span></div>' +
      '<p class="txt">' + esc(H.text) + (H.note ? ' <span class="tag">' + esc(H.note) + '</span>' : '') + '</p>' +
      '<div class="meta">الراوي: ' + esc(H.narrator) + '<br>التخريج: ' + esc(H.source) + '</div></section>';
  }

  function weekCard(pl, w, current) {
    var open = current || ui.open[w.index];
    var st = C.stats(pl, w.keys, S.settings, now());
    var range = C.fmtShort(w.keys[0]) + ' – ' + C.fmtShort(w.keys[w.keys.length - 1]);
    var sum = st.total ? '✓ ' + ar(st.pct) + '٪' : '';
    var h = '<section class="card">';
    if (current) h += '<div class="row between"><h3>' + (C.weekIndexOf(pl, today()) === w.index ? 'الأسبوع الحالي' : 'الأسبوع ' + ar(w.index + 1)) + '</h3><span class="wk-sum">' + range + '</span></div>';
    else h += '<button class="week-head" data-a="week" data-w="' + w.index + '" aria-expanded="' + !!open + '"><h3 style="margin:0">الأسبوع ' + ar(w.index + 1) + '</h3><span class="wk-sum">' + range + (sum ? ' · ' + sum : '') + ' <span class="chev">▾</span></span></button>';
    if (open) {
      h += '<div class="grid"><span></span>' + P.map(function (p) { return '<span class="h">' + SHORT[p] + '</span>'; }).join('') + '<span class="h ad">أذكار</span>';
      var t = today();
      w.keys.forEach(function (k) {
        var m = pl.marks[k] || {}, ex = !!pl.excused[k];
        h += '<div class="dl' + (k === t ? ' today' : '') + '" id="d-' + k + '">' + C.DAY_NAMES[C.dow(k)] + '<small>' + C.fmtShort(k) + '</small></div>';
        if (ex) h += '<div class="ex-span">يوم عذر</div>';
        else P.forEach(function (p) { h += cell(k, p, m[p]); });
        h += cell(k, 'adhkar', m.adhkar);
      });
      h += '</div>';
    }
    return h + '</section>';
  }
  function cell(k, p, v) {
    var en = isEntered(k, p);
    var cls = 'cell' + (p === 'adhkar' ? ' ad' : '') + (v ? ' ' + v : (en ? '' : ' lock'));
    var inner = v ? SYM[v] : (p === 'dhuhr' && C.dow(k) === 5 && gen() === 'm' ? '<small>جمعة</small>' : '');
    var label = pname(p, k) + ' ' + C.fmtDate(k) + ': ' + (v ? meaning(p, v) : (en ? 'لم يُسجَّل' : 'لم يدخل وقتها'));
    return '<button class="' + cls + '" ' + (en ? 'data-a="mark" data-k="' + k + '" data-p="' + p + '"' : 'data-a="locked"') + ' aria-label="' + label + '">' + inner + '</button>';
  }

  /* ---------- القائمة السفلية ---------- */
  var sheetWrap = $('#sheet-wrap');
  function openSheet(html) {
    sheetWrap.innerHTML = '<div class="backdrop" data-a="closeSheet"></div><div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>' + html + '</div>';
    sheetWrap.classList.remove('hidden');
  }
  function closeSheet() { sheetWrap.classList.add('hidden'); sheetWrap.innerHTML = ''; }

  function markSheet(k, p) {
    var pl = plan(), v = (pl.marks[k] || {})[p];
    var opts = p === 'adhkar' ? ['g', 'r'] : ['g', 'o', 'r'];
    var time = p === 'adhkar' ? '' : ' · ' + C.fmtTime(C.times(S.settings, k)[p]);
    var h = '<h3>' + pname(p, k) + '</h3><div class="muted small">' + C.fmtDate(k) + time + '</div>';
    opts.forEach(function (o) {
      h += '<button class="opt ' + o + (v === o ? ' cur' : '') + '" data-a="set" data-k="' + k + '" data-p="' + p + '" data-v="' + o + '"><span class="sym">' + SYM[o] + '</span><span>' + meaning(p, o) + '</span></button>';
    });
    h += '<div class="sheet-foot">' + (v ? '<button class="clear" data-a="set" data-k="' + k + '" data-p="' + p + '" data-v="">مسح العلامة</button>' : '') + '<button data-a="closeSheet">إغلاق</button></div>';
    openSheet(h);
  }
  function setMark(k, p, v) {
    var pl = plan(), m = pl.marks[k] || (pl.marks[k] = {}), prev = m[p];
    if (v) m[p] = v; else delete m[p];
    if (!Object.keys(m).length) delete pl.marks[k];
    save(); closeSheet(); render();
    var pid = S.activeId, planId = pl.id;
    toast(v ? (pname(p, k) + ': ' + SYM[v]) : 'تم مسح العلامة', function () {
      var pr = S.people.filter(function (x) { return x.id === pid; })[0]; if (!pr) return;
      var pl2 = pr.plans.filter(function (x) { return x.id === planId; })[0]; if (!pl2) return;
      var mm = pl2.marks[k] || (pl2.marks[k] = {});
      if (prev) mm[p] = prev; else delete mm[p];
      if (!Object.keys(mm).length) delete pl2.marks[k];
      save(); render();
    });
  }

  function excuseSheet() {
    var pl = plan(), t = today();
    var h = '<h3>أيام العذر</h3><div class="muted small">صلوات هذه الأيام لا تدخل في النسب ولا تكسر السلسلة، والأذكار تظل متاحة.</div>';
    h += '<button class="btn" style="margin-top:12px;background:#8a3b8e" data-a="exToggle" data-k="' + t + '">' + (pl.excused[t] ? 'إلغاء: اليوم يوم عذر' : 'اليوم يوم عذر') + '</button>';
    h += '<div class="muted small" style="margin-top:12px">أو اختاري عدة أيام مرة واحدة:</div><div class="days-grid">';
    C.planDays(pl).forEach(function (k, i) {
      h += '<button class="' + (pl.excused[k] ? 'on' : '') + '" data-a="exToggle" data-k="' + k + '" aria-pressed="' + !!pl.excused[k] + '">' + ar(i + 1) + '<small>' + C.fmtShort(k) + '</small></button>';
    });
    h += '</div><div class="sheet-foot"><button data-a="closeSheet">تم</button></div>';
    openSheet(h);
  }

  /* ---------- التنبيه السريع مع "تراجع" ---------- */
  var toastTimer = null, toastEl = $('#toast'), undoFn = null;
  function toast(msg, undo) {
    clearTimeout(toastTimer);
    undoFn = undo || null;
    toastEl.innerHTML = '<span>' + esc(msg) + '</span>' + (undo ? '<button data-a="undo">تراجع</button>' : '');
    toastEl.classList.remove('hidden');
    toastTimer = setTimeout(hideToast, undo ? 5000 : 3000);
  }
  function hideToast() { toastEl.classList.add('hidden'); undoFn = null; }

  /* ---------- التقرير ---------- */
  function reportView() {
    var pr = person(), plans = pr.plans;
    var pi = ui.rPlan == null || ui.rPlan >= plans.length ? plans.length - 1 : ui.rPlan;
    var pl = plans[pi], ws = C.weeks(pl), t = today(), n = C.dayNumber(pl, t);
    var finished = n > C.PLAN_DAYS;
    var avail = ws.filter(function (w) { return w.keys[0] <= t; });
    var h = '';
    if (plans.length > 1) {
      h += '<section class="card"><label class="lbl" for="planSel"><b>الخطة</b></label><select id="planSel" class="input" data-c="plan">' +
        plans.map(function (x, i) { return '<option value="' + i + '"' + (i === pi ? ' selected' : '') + '>الخطة ' + ar(i + 1) + ': ' + C.fmtShort(x.start) + ' – ' + C.fmtShort(C.planEnd(x)) + '</option>'; }).join('') + '</select></section>';
    }
    if (!avail.length) return h + '<section class="card"><h2>التقرير</h2><p class="muted">يظهر التقرير بعد أن تبدأ الخطة.</p></section>';
    var sel = ui.rWeek;
    if (sel == null || (sel !== 'final' && (sel >= avail.length))) sel = finished ? 'final' : avail.length - 1;
    h += '<div class="pills" style="margin-top:10px">' + avail.map(function (w, i) { return '<button data-a="rweek" data-w="' + i + '" class="' + (sel === i ? 'on' : '') + '">الأسبوع ' + ar(i + 1) + '</button>'; }).join('') +
      (finished ? '<button data-a="rweek" data-w="final" class="' + (sel === 'final' ? 'on' : '') + '">الختامي</button>' : '') + '</div>';
    if (sel !== 'final' && pl.seen.indexOf(sel) < 0 && ws[sel].keys[ws[sel].keys.length - 1] < t) { pl.seen.push(sel); save(); }

    var keys = sel === 'final' ? C.planDays(pl) : ws[sel].keys;
    var st = C.stats(pl, keys, S.settings, now());
    var prev = sel !== 'final' && sel > 0 ? C.stats(pl, ws[sel - 1].keys, S.settings, now()) : null;
    var title = sel === 'final' ? 'التقرير الختامي' : 'الأسبوع ' + ar(sel + 1);
    var range = C.fmtShort(keys[0]) + ' – ' + C.fmtShort(keys[keys.length - 1]);
    var g = gen();

    h += '<section class="card"><div class="row between wrap"><h2>' + title + '</h2><span class="muted small">' + range + '</span></div>';
    h += '<p style="margin:6px 0">' + esc(C.summary(st, g, pr.name)) + '</p>';
    h += '<div class="kpis"><div class="kpi g"><b>' + pct(st.pct) + '</b><span class="small">نسبة ✓ في الصلوات</span></div><div class="kpi a"><b>' + pct(st.adhkarPct) + '</b><span class="small">نسبة الأذكار</span></div></div>';
    h += '<div class="muted small">من ' + ar(st.total) + ' صلاة دخل وقتها' + (st.u ? ' · غير مسجلة: ' + ar(st.u) : '') + (st.excusedDays ? ' · أيام عذر: ' + ar(st.excusedDays) : '') + '</div>';
    if (sel === 'final') {
      var sk = C.streaks(pl, now());
      h += '<div class="muted small">أطول سلسلة: ' + ar(sk.best) + ' ' + dayWord(sk.best) + '</div>';
    }
    h += '<h3 style="margin-top:12px">توصيات</h3><ol class="recs">' + C.recommend(st, g).map(function (r, i) { return '<li><span class="n">' + ar(i + 1) + '</span><span>' + esc(r.text) + '</span></li>'; }).join('') + '</ol>';
    h += '<button class="btn sec" style="margin-top:8px" data-a="details" aria-expanded="' + ui.details + '">' + (ui.details ? 'إخفاء التفاصيل' : 'التفاصيل') + '</button></section>';

    if (ui.details) h += detailsView(st, prev, pl, ws, sel, g);
    if (sel === 'final') h += '<section class="card"><button class="btn" data-a="newPlan">ابدأ خطة جديدة</button><p class="muted small" style="margin:8px 0 0">تُحفظ الخطة القديمة ويمكنك الرجوع لتقريرها من هنا.</p></section>';
    return h;
  }
  function pct(v) { return v == null ? '—' : ar(v) + '٪'; }
  function detailsView(st, prev, pl, ws, sel, g) {
    var L = COUNT_LBL[g];
    var h = '<section class="card"><h3>الأعداد</h3><div class="counts">';
    ['g', 'o', 'r', 'u'].forEach(function (k) {
      h += '<div class="count"><span class="sym ' + k + '">' + (SYM[k] || '') + '</span><span class="lbl">' + L[k] + '</span><b>' + ar(st[k]) + '</b></div>';
    });
    h += '</div></section><section class="card"><h3>أداء كل صلاة</h3>';
    P.forEach(function (p) {
      var b = st.byPrayer[p], tot = b.total || 1;
      h += '<div class="row between small"><b>' + NAMES[p] + '</b><span class="muted">✓ ' + ar(b.g) + ' · — ' + ar(b.o) + ' · ✗ ' + ar(b.r) + (b.u ? ' · فارغ ' + ar(b.u) : '') + '</span></div>' +
        '<div class="pbar" aria-hidden="true"><i class="g" style="width:' + b.g / tot * 100 + '%"></i><i class="o" style="width:' + b.o / tot * 100 + '%"></i><i class="r" style="width:' + b.r / tot * 100 + '%"></i></div>';
    });
    h += '</section><section class="card">';
    h += '<div class="fact"><span>أكثر صلاة فيها تقصير</span><b>' + (st.worst ? NAMES[st.worst] : 'لا يوجد') + '</b></div>';
    h += '<div class="fact"><span>أفضل يوم</span><b>' + (st.best ? C.fmtDate(st.best) : '—') + '</b></div>';
    if (sel === 'final') {
      ws.forEach(function (w, i) {
        var s = C.stats(pl, w.keys, S.settings, now());
        if (w.keys[0] <= today()) h += '<div class="fact"><span>الأسبوع ' + ar(i + 1) + '</span><b>' + pct(s.pct) + '</b></div>';
      });
    } else {
      var cmp = '—';
      if (prev && prev.pct != null && st.pct != null) {
        var d = st.pct - prev.pct;
        cmp = d > 0 ? '<span class="up">▲ ' + ar(d) + '٪</span> عن السابق' : d < 0 ? '<span class="down">▼ ' + ar(-d) + '٪</span> عن السابق' : 'نفس مستوى السابق';
      } else if (!prev) cmp = 'أول أسبوع';
      h += '<div class="fact"><span>مقارنة بالأسبوع السابق</span><span>' + cmp + '</span></div>';
    }
    return h + '</section>';
  }

  /* ---------- الإعدادات ---------- */
  function settingsView() {
    var st = S.settings, pr = person(), h = '';
    h += '<section class="card"><h2>الإعدادات</h2><p class="muted small" style="margin:0">بياناتك محفوظة على هذا الجهاز فقط، ولا تخرج منه.</p></section>';
    /* الأسرة */
    h += '<section class="card"><h3>أفراد الأسرة</h3>';
    S.people.forEach(function (p) {
      h += '<div class="member"><span class="dot" style="background:' + p.color + '"></span><div class="grow"><b>' + esc(p.name) + '</b><div class="muted small">' + (p.gender === 'f' ? 'أنثى' : 'ذكر') + ' · بداية ' + C.fmtShort(plan(p).start) + '</div></div><button data-a="editMember" data-id="' + p.id + '">تعديل</button></div>';
    });
    h += '<button class="btn sec" style="margin-top:8px" data-a="addMember">+ إضافة فرد</button></section>';
    /* المواقيت */
    h += '<section class="card"><h3>المدينة والمواقيت</h3><div class="muted small">المدينة الحالية: <b>' + esc(st.city.name) + '</b></div>';
    h += '<button class="btn sec" style="margin-top:8px" data-a="geo">تحديد المدينة بموقعي</button>';
    h += '<div class="field"><label for="citySel">أو اختر من القائمة</label>' + citySelect('citySel', 'city') + '</div>';
    h += '<div class="field"><label for="methodSel">طريقة الحساب</label><select id="methodSel" class="input" data-c="method">' + METHODS.map(function (m) { return '<option value="' + m[0] + '"' + (st.method === m[0] ? ' selected' : '') + '>' + m[1] + '</option>'; }).join('') + '</select></div>';
    h += '<div class="field"><label for="madhabSel">وقت العصر</label><select id="madhabSel" class="input" data-c="madhab"><option value="shafi"' + (st.madhab !== 'hanafi' ? ' selected' : '') + '>مذهب الجمهور</option><option value="hanafi"' + (st.madhab === 'hanafi' ? ' selected' : '') + '>المذهب الحنفي</option></select></div>';
    h += '<div class="field"><span class="lbl">تعديل يدوي بالدقائق (ليطابق مسجدك)</span>';
    var tt = C.times(st, today());
    P.forEach(function (p) {
      h += '<div class="adj"><div><b>' + NAMES[p] + '</b> <span class="muted small">' + C.fmtTime(tt[p]) + '</span></div><div class="stepper"><button data-a="adj" data-p="' + p + '" data-d="-1" aria-label="ناقص دقيقة">−</button><span class="val">' + signed(st.adjust[p]) + '</span><button data-a="adj" data-p="' + p + '" data-d="1" aria-label="زائد دقيقة">+</button></div></div>';
    });
    h += '</div><p class="note">المواقيت محسوبة على جهازك، وتظهر حسب ساعة الجهاز.</p></section>';
    /* التذكيرات */
    h += '<section class="card"><h3>التذكير قبل كل صلاة</h3>';
    h += '<div class="field"><label for="remSel">التنبيه قبل الصلاة بـ</label><select id="remSel" class="input" data-c="remind">' + [5, 10, 15, 20, 30].map(function (x) { return '<option value="' + x + '"' + (st.remindMin === x ? ' selected' : '') + '>' + ar(x) + ' دقائق</option>'; }).join('') + '</select></div>';
    h += '<button class="btn" data-a="ics">أضف التذكيرات لتقويم الآيفون</button>';
    h += '<p class="note">يُنشئ ملفًا بمواعيد صلوات الأربعين يومًا. افتحه واضغط «إضافة الكل» (Add All). <b>لو غيّرت المدينة أو المواقيت، أنشئ ملفًا جديدًا</b> وأضفه، وسيحدّث المواعيد نفسها بدل تكرارها.</p></section>';
    /* الخلفية */
    h += '<section class="card"><h3>الخلفية</h3><div class="seg three">' +
      [['auto', 'تلقائي'], ['fixed', 'ثابتة'], ['plain', 'سادة']].map(function (o) { return '<button data-a="bg" data-v="' + o[0] + '" class="' + (st.bg === o[0] ? 'on' : '') + '">' + o[1] + '</button>'; }).join('') + '</div>';
    if (st.bg === 'fixed') h += '<div class="field"><label for="sceneSel">اختر الخلفية</label><select id="sceneSel" class="input" data-c="scene">' + Object.keys(SCENE_NAMES).map(function (k) { return '<option value="' + k + '"' + (st.bgFixed === k ? ' selected' : '') + '>' + SCENE_NAMES[k] + '</option>'; }).join('') + '</select></div>';
    h += '<p class="note">التلقائي يغيّر الخلفية مع مواقيت الصلاة. الحركة تتوقف إذا فعّلت «تقليل الحركة» في الآيفون.</p></section>';
    /* الخطة */
    h += '<section class="card"><h3>خطة ' + esc(pr.name) + '</h3><p class="muted small" style="margin:0 0 8px">بدأت ' + C.fmtDate(plan().start, true) + '</p><button class="btn sec" data-a="newPlan">ابدأ خطة جديدة</button></section>';
    /* النسخ الاحتياطي */
    h += '<section class="card"><h3>نسخة احتياطية</h3><button class="btn sec" data-a="export">تصدير نسخة احتياطية</button><button class="btn sec" data-a="import">استيراد نسخة احتياطية</button><input type="file" id="importFile" accept="application/json,.json" class="hidden"><p class="note">احفظ الملف في «الملفات» أو أرسله لنفسك، لتسترجع بياناتك على جهاز آخر.</p></section>';
    h += '<section class="card"><h3>التثبيت على الشاشة الرئيسية</h3><p class="muted small" style="margin:0">من Safari: زر المشاركة ثم «إضافة إلى الشاشة الرئيسية». يعمل التطبيق بعدها بدون إنترنت.</p></section>';
    return h;
  }
  function signed(n) { n = n || 0; return (n > 0 ? '+' : n < 0 ? '−' : '') + ar(Math.abs(n)) + ' د'; }
  function citySelect(id, c) {
    var st = S ? S.settings : defaults().settings, cur = st.city.name, found = false;
    var groups = {}, order = [];
    window.CITIES.forEach(function (x, i) { if (!groups[x[3]]) { groups[x[3]] = []; order.push(x[3]); } groups[x[3]].push([x, i]); if (x[0] === cur) found = true; });
    var h = '<select id="' + id + '" class="input" data-c="' + c + '">';
    if (!found) h += '<option value="" selected>' + esc(cur) + '</option>';
    order.forEach(function (g) {
      h += '<optgroup label="' + g + '">' + groups[g].map(function (e) { return '<option value="' + e[1] + '"' + (e[0][0] === cur ? ' selected' : '') + '>' + e[0][0] + '</option>'; }).join('') + '</optgroup>';
    });
    return h + '</select>';
  }

  /* نموذج فرد (إضافة / تعديل) */
  function memberSheet(id) {
    var p = id ? S.people.filter(function (x) { return x.id === id; })[0] : null;
    ui.form = { id: id, name: p ? p.name : '', gender: p ? p.gender : '', color: p ? p.color : COLORS[S.people.length % COLORS.length], start: p ? plan(p).start : today() };
    drawMemberSheet();
  }
  function drawMemberSheet() {
    var f = ui.form;
    var h = '<h3>' + (f.id ? 'تعديل بيانات الفرد' : 'إضافة فرد') + '</h3>';
    h += '<div class="field"><label for="fName">الاسم</label><input id="fName" class="input" maxlength="24" value="' + esc(f.name) + '" autocomplete="off"></div>';
    h += '<div class="field"><span class="lbl">النوع</span><div class="seg"><button data-a="fGender" data-v="m" class="' + (f.gender === 'm' ? 'on' : '') + '">ذكر</button><button data-a="fGender" data-v="f" class="' + (f.gender === 'f' ? 'on' : '') + '">أنثى</button></div></div>';
    h += '<div class="field"><span class="lbl">اللون</span><div class="swatches">' + COLORS.map(function (c) { return '<button data-a="fColor" data-v="' + c + '" class="' + (f.color === c ? 'on' : '') + '" style="background:' + c + '" aria-label="لون"></button>'; }).join('') + '</div></div>';
    h += '<div class="field"><span class="lbl">تاريخ البداية</span>' + stepper('fStart', f.start) + '</div>';
    h += '<div class="err" id="fErr"></div>';
    h += '<button class="btn" data-a="fSave">حفظ</button>';
    if (f.id && S.people.length > 1) h += '<button class="btn warn" data-a="fDelete">حذف هذا الفرد</button>';
    h += '<div class="sheet-foot"><button data-a="closeSheet">إلغاء</button></div>';
    openSheet(h);
  }
  function stepper(name, k) {
    return '<div class="stepper"><button data-a="step" data-n="' + name + '" data-d="1" aria-label="اليوم التالي">+</button><span class="val">' + C.fmtDate(k, true) + '</span><button data-a="step" data-n="' + name + '" data-d="-1" aria-label="اليوم السابق">−</button></div>';
  }

  /* ---------- أول استخدام ---------- */
  var onb = { name: '', gender: '', start: null, city: null };
  function renderOnboarding() {
    if (!onb.start) onb.start = today();
    if (!onb.city) onb.city = defaults().settings.city;
    var h = '<div class="onb"><section class="card">';
    h += '<div class="onb-head" style="text-align:center"><img src="icons/icon-192.png" width="76" height="76" alt="" style="border-radius:18px"><h1 style="margin:6px 0 0;font-size:32px;font-weight:800">إلا صلاتي</h1><p class="muted" style="margin:0">خطة ٤٠ يومًا للمواظبة على الصلوات الخمس</p></div>';
    h += '<div class="field"><label for="oName">الاسم</label><input id="oName" class="input" maxlength="24" value="' + esc(onb.name) + '" autocomplete="off"></div>';
    h += '<div class="field"><span class="lbl">النوع</span><div class="seg"><button data-a="oGender" data-v="m" class="' + (onb.gender === 'm' ? 'on' : '') + '">ذكر</button><button data-a="oGender" data-v="f" class="' + (onb.gender === 'f' ? 'on' : '') + '">أنثى</button></div></div>';
    h += '<div class="field"><span class="lbl">تاريخ البداية</span>' + stepper('oStart', onb.start) + '</div>';
    h += '<div class="field"><label for="oCity">المدينة</label>' + onbCitySelect() + '<button class="btn sec" style="margin-top:8px" data-a="oGeo">تحديد بموقعي</button></div>';
    h += '<div class="err" id="oErr"></div><button class="btn" data-a="start">ابدأ</button></section></div>';
    app.innerHTML = h;
  }
  function onbCitySelect() {
    var saved = S; S = { settings: Object.assign(defaults().settings, { city: onb.city }) };
    var h = citySelect('oCity', 'oCity'); S = saved; return h;
  }

  /* ---------- الموقع ---------- */
  function nearestCity(lat, lng) {
    var best = null, bd = 1e9;
    window.CITIES.forEach(function (c) {
      var dl = (c[1] - lat) * Math.PI / 180, dg = (c[2] - lng) * Math.PI / 180;
      var a = Math.sin(dl / 2) * Math.sin(dl / 2) + Math.cos(lat * Math.PI / 180) * Math.cos(c[1] * Math.PI / 180) * Math.sin(dg / 2) * Math.sin(dg / 2);
      var d = 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      if (d < bd) { bd = d; best = c; }
    });
    return { c: best, km: bd };
  }
  function locate(done) {
    if (!navigator.geolocation) { toast('تحديد الموقع غير متاح، اختر من القائمة'); return; }
    toast('جارٍ تحديد الموقع…');
    navigator.geolocation.getCurrentPosition(function (pos) {
      var lat = +pos.coords.latitude.toFixed(4), lng = +pos.coords.longitude.toFixed(4), n = nearestCity(lat, lng);
      var name = n.km < 30 ? n.c[0] : 'موقعي' + (n.km < 300 ? ' (قرب ' + n.c[0] + ')' : '');
      done({ name: name, lat: lat, lng: lng });
      toast('تم تحديد المدينة: ' + name);
    }, function () { toast('لم يُسمح بالموقع، اختر المدينة من القائمة'); }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 });
  }

  /* ---------- الملفات ---------- */
  function deliver(blob, filename) {
    var file;
    try { file = new File([blob], filename, { type: blob.type }); } catch (e) { file = null; }
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
    return file;
  }
  function exportBackup() {
    var data = JSON.stringify({ app: 'illa-salati', exported: new Date().toISOString(), data: S }, null, 1);
    var blob = new Blob([data], { type: 'application/json' }), name = 'illa-salati-' + today() + '.json';
    var file = null; try { file = new File([blob], name, { type: 'application/json' }); } catch (e) { }
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], title: 'نسخة احتياطية — إلا صلاتي' }).catch(function (e) { if (e && e.name !== 'AbortError') deliver(blob, name); });
    } else deliver(blob, name);
  }
  function importBackup(file) {
    var r = new FileReader();
    r.onload = function () {
      try {
        var x = JSON.parse(r.result); x = x && x.data ? x.data : x;
        if (!x || !Array.isArray(x.people) || !x.people.length || !x.people.every(function (p) { return p.id && p.name && (p.gender === 'm' || p.gender === 'f'); })) throw 0;
        S = normalize(x); save(); closeSheet(); ui.settings = false; ui.tab = 'home'; curScene = null; render();
        toast('تم استيراد النسخة الاحتياطية');
      } catch (e) { toast('الملف غير صالح'); }
    };
    r.readAsText(file);
  }
  function makeICS() {
    var pl = plan(), t = today(), end = C.planEnd(pl);
    var from = pl.start > t ? pl.start : t;
    var days = C.diffDays(from, end) + 1;
    if (days < 1) { from = t; days = C.PLAN_DAYS; }
    var txt = C.buildICS(S.settings, from, days, gen(), S.settings.remindMin, now());
    deliver(new Blob([txt], { type: 'text/calendar;charset=utf-8' }), 'illa-salati.ics');
    toast('افتح الملف ثم اضغط «إضافة الكل»');
  }

  /* ================= الأحداث ================= */
  var A = {
    switch: function (el) { S.activeId = el.dataset.id; save(); ui.rWeek = null; ui.rPlan = null; ui.open = {}; render(); },
    openSettings: function () { ui.settings = true; render(); scrollTo(0, 0); },
    closeSettings: function () { ui.settings = false; render(); scrollTo(0, 0); },
    tab: function (el) { ui.tab = el.dataset.t; render(); scrollTo(0, 0); },
    mark: function (el) { markSheet(el.dataset.k, el.dataset.p); },
    locked: function () { toast('يُفتح التسجيل عند دخول الوقت'); },
    set: function (el) { setMark(el.dataset.k, el.dataset.p, el.dataset.v); },
    closeSheet: closeSheet,
    undo: function () { var f = undoFn; hideToast(); if (f) f(); },
    excuse: excuseSheet,
    exToggle: function (el) {
      var pl = plan(), k = el.dataset.k;
      if (pl.excused[k]) delete pl.excused[k]; else pl.excused[k] = true;
      save(); render(); excuseSheet();
    },
    week: function (el) { var w = +el.dataset.w; ui.open[w] = !ui.open[w]; render(); },
    yesterday: function () {
      var y = addDays(today(), -1), pl = plan(), wi = C.weekIndexOf(pl, y);
      ui.open[wi] = true; render();
      var row = document.getElementById('d-' + y);
      if (row) { row.scrollIntoView({ behavior: 'smooth', block: 'center' }); row.classList.add('flash'); }
    },
    openWeekReport: function (el) { ui.tab = 'report'; ui.rPlan = null; ui.rWeek = +el.dataset.w; ui.details = false; render(); scrollTo(0, 0); },
    finalReport: function () { ui.tab = 'report'; ui.rPlan = null; ui.rWeek = 'final'; render(); scrollTo(0, 0); },
    rweek: function (el) { ui.rWeek = el.dataset.w === 'final' ? 'final' : +el.dataset.w; render(); },
    details: function () { ui.details = !ui.details; render(); },
    newPlan: function () {
      if (!confirm(G('ابدأ خطة جديدة من اليوم؟ ستُحفظ الخطة الحالية في التقرير.', 'تبدئين خطة جديدة من اليوم؟ ستُحفظ الخطة الحالية في التقرير.'))) return;
      person().plans.push(newPlan(today())); save(); ui.settings = false; ui.tab = 'home'; ui.rPlan = null; ui.rWeek = null; ui.open = {}; render(); scrollTo(0, 0);
    },
    geo: function () { locate(function (c) { S.settings.city = c; save(); curScene = null; render(); }); },
    adj: function (el) { var p = el.dataset.p; S.settings.adjust[p] = Math.max(-60, Math.min(60, (S.settings.adjust[p] || 0) + +el.dataset.d)); save(); render(); },
    bg: function (el) { S.settings.bg = el.dataset.v; save(); curScene = null; render(); },
    ics: makeICS,
    export: exportBackup,
    import: function () { var i = $('#importFile'); if (i) i.click(); },
    addMember: function () { memberSheet(null); },
    editMember: function (el) { memberSheet(el.dataset.id); },
    fGender: function (el) { ui.form.name = $('#fName').value; ui.form.gender = el.dataset.v; drawMemberSheet(); },
    fColor: function (el) { ui.form.name = $('#fName').value; ui.form.color = el.dataset.v; drawMemberSheet(); },
    step: function (el) {
      var d = +el.dataset.d;
      if (el.dataset.n === 'fStart') { ui.form.name = $('#fName').value; ui.form.start = clampStart(addDays(ui.form.start, d)); drawMemberSheet(); }
      else { onb.name = $('#oName').value; onb.start = clampStart(addDays(onb.start, d)); renderOnboarding(); }
    },
    fSave: function () {
      var f = ui.form; f.name = $('#fName').value.trim();
      if (!f.name) { $('#fErr').textContent = 'اكتب الاسم'; return; }
      if (!f.gender) { $('#fErr').textContent = 'اختر النوع'; return; }
      if (f.id) {
        var p = S.people.filter(function (x) { return x.id === f.id; })[0];
        p.name = f.name; p.gender = f.gender; p.color = f.color; plan(p).start = f.start;
      } else {
        var np = { id: uid(), name: f.name, gender: f.gender, color: f.color, plans: [newPlan(f.start)] };
        S.people.push(np); S.activeId = np.id;
      }
      save(); closeSheet(); render();
    },
    fDelete: function () {
      var f = ui.form;
      if (!confirm('حذف ' + f.name + ' وكل بياناته؟ لا يمكن التراجع.')) return;
      S.people = S.people.filter(function (x) { return x.id !== f.id; });
      if (S.activeId === f.id) S.activeId = S.people[0].id;
      save(); closeSheet(); render();
    },
    oGender: function (el) { onb.name = $('#oName').value; onb.gender = el.dataset.v; renderOnboarding(); },
    oGeo: function () { onb.name = $('#oName').value; locate(function (c) { onb.city = c; renderOnboarding(); }); },
    start: function () {
      onb.name = $('#oName').value.trim();
      var err = $('#oErr');
      if (!onb.name) { err.textContent = 'اكتب الاسم'; return; }
      if (!onb.gender) { err.textContent = 'اختر النوع'; return; }
      S = defaults(); S.settings.city = onb.city;
      var p = { id: uid(), name: onb.name, gender: onb.gender, color: COLORS[0], plans: [newPlan(onb.start)] };
      S.people.push(p); S.activeId = p.id; save(); curScene = null; render(); scrollTo(0, 0);
    }
  };
  function clampStart(k) { var t = today(); if (C.diffDays(t, k) > 30) return addDays(t, 30); if (C.diffDays(k, t) > 365) return addDays(t, -365); return k; }

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-a]');
    if (!el || !A[el.dataset.a]) return;
    A[el.dataset.a](el, e);
  });
  document.addEventListener('change', function (e) {
    var el = e.target;
    if (el.id === 'importFile' && el.files && el.files[0]) { importBackup(el.files[0]); el.value = ''; return; }
    var c = el.dataset && el.dataset.c; if (!c) return;
    if (c === 'city' && el.value !== '') { var x = window.CITIES[+el.value]; S.settings.city = { name: x[0], lat: x[1], lng: x[2] }; save(); curScene = null; render(); }
    else if (c === 'oCity' && el.value !== '') { var y = window.CITIES[+el.value]; onb.name = $('#oName').value; onb.city = { name: y[0], lat: y[1], lng: y[2] }; }
    else if (c === 'method') { S.settings.method = el.value; save(); curScene = null; render(); }
    else if (c === 'madhab') { S.settings.madhab = el.value; save(); curScene = null; render(); }
    else if (c === 'remind') { S.settings.remindMin = +el.value; save(); }
    else if (c === 'scene') { S.settings.bgFixed = el.value; save(); curScene = null; render(); }
    else if (c === 'plan') { ui.rPlan = +el.value; ui.rWeek = null; render(); }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSheet(); });

  /* تحديث دوري: العدّاد، دخول الأوقات، تغيّر اليوم، الخلفية */
  var lastSig = '';
  function tickSig() {
    if (!S) return '';
    var t = today(); return t + '|' + P.filter(function (p) { return isEntered(t, p); }).length + '|' + nextPrayer().p;
  }
  function tick() {
    if (!S) { applyBg(); return; }
    var s = tickSig();
    if (s !== lastSig) { lastSig = s; if (sheetWrap.classList.contains('hidden') && !ui.settings) render(); else applyBg(); }
    else { applyBg(); var nl = $('#nextline'); if (nl) nl.innerHTML = nextText(nextPrayer()); }
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) tick(); });

  S = load();
  render(); lastSig = tickSig();
  setInterval(tick, 20000);

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () { }); });
  }
  window.__app = { get state() { return S; }, render: render };
})();
