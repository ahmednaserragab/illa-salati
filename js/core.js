/* إلا صلاتي — المنطق الأساسي (بدون واجهة) */
(function () {
  'use strict';

  var P = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  var PLAN_DAYS = 40;
  var DIG = '٠١٢٣٤٥٦٧٨٩';

  function ar(x) { return String(x).replace(/[0-9]/g, function (d) { return DIG[d]; }); }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  /* ---------- التواريخ بالتوقيت المحلي ---------- */
  function dkey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseKey(k) { var a = k.split('-'); return new Date(+a[0], +a[1] - 1, +a[2]); }
  function addDays(k, n) { var d = parseKey(k); return dkey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)); }
  function diffDays(a, b) {
    var x = parseKey(a), y = parseKey(b);
    return Math.round((Date.UTC(y.getFullYear(), y.getMonth(), y.getDate()) - Date.UTC(x.getFullYear(), x.getMonth(), x.getDate())) / 86400000);
  }
  function dow(k) { return parseKey(k).getDay(); } // 0 = الأحد

  var DAY_NAMES = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  var MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  function fmtDate(k, withYear) {
    var d = parseKey(k);
    return DAY_NAMES[d.getDay()] + ' ' + ar(d.getDate()) + ' ' + MONTHS[d.getMonth()] + (withYear ? ' ' + ar(d.getFullYear()) : '');
  }
  function fmtShort(k) { var d = parseKey(k); return ar(d.getDate()) + ' ' + MONTHS[d.getMonth()]; }
  function fmtTime(t) {
    if (!t || isNaN(t)) return '—';
    var h = t.getHours(), m = t.getMinutes();
    var s = h < 12 ? 'ص' : 'م';
    h = h % 12 || 12;
    return ar(h) + ':' + ar(pad(m)) + ' ' + s;
  }

  /* ---------- مواقيت الصلاة (مكتبة adhan محليًا) ---------- */
  var cache = {};
  function sig(st) { return [st.city.lat, st.city.lng, st.method, st.madhab, P.map(function (p) { return st.adjust[p] || 0; }).join(',')].join('|'); }
  function times(st, k) {
    var id = k + '|' + sig(st);
    if (cache[id]) return cache[id];
    var A = window.adhan;
    var params = (A.CalculationMethod[st.method] || A.CalculationMethod.Egyptian)();
    params.madhab = st.madhab === 'hanafi' ? A.Madhab.Hanafi : A.Madhab.Shafi;
    var pt = new A.PrayerTimes(new A.Coordinates(st.city.lat, st.city.lng), parseKey(k), params);
    var r = { sunrise: pt.sunrise };
    P.forEach(function (p) { r[p] = new Date(pt[p].getTime() + (st.adjust[p] || 0) * 60000); });
    cache[id] = r;
    return r;
  }
  /* هل دخل وقت الصلاة؟ الأذكار تُفتح بدخول الفجر */
  function entered(st, k, p, now) {
    var t = times(st, k)[p === 'adhkar' ? 'fajr' : p];
    return now.getTime() >= t.getTime();
  }

  /* ---------- الخطة ---------- */
  function planDays(plan) { var a = []; for (var i = 0; i < PLAN_DAYS; i++) a.push(addDays(plan.start, i)); return a; }
  function planEnd(plan) { return addDays(plan.start, PLAN_DAYS - 1); }
  function dayNumber(plan, today) { return diffDays(plan.start, today) + 1; }
  /* الأسابيع من الأحد إلى السبت، الأول والأخير قد يكونان ناقصين */
  function weeks(plan) {
    var out = [], cur = null;
    planDays(plan).forEach(function (k) {
      var ws = addDays(k, -dow(k));
      if (!cur || cur.ws !== ws) { cur = { ws: ws, keys: [], index: out.length }; out.push(cur); }
      cur.keys.push(k);
    });
    return out;
  }
  function weekIndexOf(plan, k) {
    var w = weeks(plan);
    for (var i = 0; i < w.length; i++) if (w[i].keys.indexOf(k) >= 0) return i;
    return -1;
  }
  function hadithIndex(dayNum, count) {
    var d = Math.min(Math.max(dayNum, 1), PLAN_DAYS);
    return Math.floor((d - 1) / 3) % (count || 13);
  }

  /* ---------- الإحصاءات ---------- */
  function emptyCount() { return { g: 0, o: 0, r: 0, u: 0, total: 0 }; }
  function stats(plan, keys, st, now) {
    var today = dkey(now);
    var s = emptyCount();
    s.byPrayer = {}; P.forEach(function (p) { s.byPrayer[p] = emptyCount(); });
    s.adhkar = emptyCount();
    s.excusedDays = 0; s.days = [];
    keys.forEach(function (k) {
      if (k > today) return;
      var m = plan.marks[k] || {};
      var ex = !!(plan.excused && plan.excused[k]);
      var day = { key: k, g: 0, total: 0, excused: ex };
      if (ex) s.excusedDays++;
      else P.forEach(function (p) {
        if (!entered(st, k, p, now)) return;
        var v = m[p] || 'u';
        s.total++; s[v]++; s.byPrayer[p].total++; s.byPrayer[p][v]++;
        day.total++; if (v === 'g') day.g++;
      });
      if (entered(st, k, 'adhkar', now)) {
        var a = m.adhkar || 'u';
        s.adhkar.total++; s.adhkar[a]++;
      }
      s.days.push(day);
    });
    s.pct = s.total ? Math.round(s.g / s.total * 100) : null;
    s.adhkarPct = s.adhkar.total ? Math.round(s.adhkar.g / s.adhkar.total * 100) : null;
    /* أكثر صلاة فيها تقصير */
    var worst = null;
    P.forEach(function (p) {
      var b = s.byPrayer[p]; if (!b.total) return;
      var miss = b.total - b.g;
      if (miss > 0 && (!worst || miss > worst.miss)) worst = { p: p, miss: miss };
    });
    s.worst = worst ? worst.p : null;
    /* أفضل يوم */
    var best = null;
    s.days.forEach(function (d) { if (d.total && (!best || d.g / d.total > best.g / best.total || (d.g / d.total === best.g / best.total && d.g > best.g))) best = d; });
    s.best = best && best.g ? best.key : null;
    return s;
  }

  /* السلسلة: أيام متتالية كل صلواتها ✓. أيام العذر لا تكسرها، واليوم الحالي غير المكتمل لا يكسرها */
  function streaks(plan, now) {
    var today = dkey(now), run = 0, best = 0;
    var keys = planDays(plan).filter(function (k) { return k <= today; });
    keys.forEach(function (k) {
      if (plan.excused && plan.excused[k]) return;
      var m = plan.marks[k] || {};
      var full = P.every(function (p) { return m[p] === 'g'; });
      if (k === today && !full) {
        if (P.some(function (p) { return m[p] === 'o' || m[p] === 'r'; })) run = 0;
        return;
      }
      if (full) { run++; if (run > best) best = run; } else run = 0;
    });
    return { current: run, best: best };
  }

  /* يوم ناقص التسجيل (للتنبيه "كمّل تسجيل أمس") */
  function dayIncomplete(plan, k, st, now) {
    var m = plan.marks[k] || {};
    var ex = plan.excused && plan.excused[k];
    if (!ex) for (var i = 0; i < P.length; i++) if (entered(st, k, P[i], now) && !m[P[i]]) return true;
    return entered(st, k, 'adhkar', now) && !m.adhkar;
  }

  /* ---------- الجمل والتوصيات ---------- */
  function G(g, m, f) { return g === 'f' ? f : m; }

  function summary(s, g, name) {
    if (!s.total && !s.adhkar.total) return G(g, 'لا توجد صلوات مسجلة في هذه الفترة بعد.', 'لا توجد صلوات مسجلة في هذه الفترة بعد.');
    if (!s.total) return G(g, 'فترة عذر، وتظل الأذكار متاحة لك.', 'فترة عذر، وتظل الأذكار متاحة لكِ.');
    var p = s.pct, lead;
    if (p >= 90) lead = G(g, 'أسبوع ممتاز يا ' + name + '!', 'أسبوع ممتاز يا ' + name + '!');
    else if (p >= 70) lead = G(g, 'أسبوع جيد جدًا، أنت قريب من هدفك.', 'أسبوع جيد جدًا، أنتِ قريبة من هدفك.');
    else if (p >= 40) lead = G(g, 'بداية طيبة، وكل صلاة تضيفها خطوة للأمام.', 'بداية طيبة، وكل صلاة تضيفينها خطوة للأمام.');
    else lead = G(g, 'كل أسبوع فرصة جديدة، ابدأ بصلاة واحدة وثبّتها.', 'كل أسبوع فرصة جديدة، ابدئي بصلاة واحدة وثبّتيها.');
    var detail = G(g,
      'صليت ' + ar(s.g) + ' من ' + ar(s.total) + ' صلاة جماعة في المسجد.',
      'صليتِ ' + ar(s.g) + ' من ' + ar(s.total) + ' صلاة في وقتها.');
    return lead + ' ' + detail;
  }

  /* قواعد واضحة حسب بيانات الأسبوع والنوع. ترجع ٣ توصيات دائمًا */
  function recommend(s, g) {
    var out = [];
    function add(id, text) { if (out.length < 3 && !out.some(function (x) { return x.id === id; })) out.push({ id: id, text: text }); }
    var bp = s.byPrayer, f = bp.fajr;
    var weak = function (p) { return bp[p].total > 0 && bp[p].g / bp[p].total < 0.6; };
    var late = function (p) { return bp[p].o + bp[p].r >= 2; };
    var excellent = s.total > 0 && s.pct >= 90 && (s.adhkarPct === null || s.adhkarPct >= 70);

    if (f.o + f.r >= 2)
      add('fajr', G(g, 'للفجر: نم أبكر قليلًا، وضع المنبه بعيدًا عن السرير حتى تقوم لإطفائه.',
                      'للفجر: نامي أبكر قليلًا، وضعي المنبه بعيدًا عن السرير حتى تقومي لإطفائه.'));
    if (g === 'm') {
      if (weak('dhuhr') || weak('asr'))
        add('work', 'حدّد أقرب مسجد لمكان عملك، وتحرّك قبل الأذان بـ١٠ دقائق.');
      if (s.o > s.g)
        add('one', 'ثبّت صلاة واحدة في المسجد الأسبوع القادم، ثم زِد صلاة أخرى بعدها.');
    } else {
      if (late('dhuhr') || late('asr') || weak('dhuhr') || weak('asr'))
        add('wudu', 'توضئي قبل الأذان، وصلّي أول الوقت قبل أن تبدئي أي مهمة جديدة.');
      if (s.o > s.g)
        add('one', 'ثبّتي صلاة واحدة في أول وقتها الأسبوع القادم، ثم زيدي صلاة أخرى بعدها.');
    }
    if (s.adhkarPct !== null && s.adhkarPct < 70)
      add('adhkar', G(g, 'اربط الأذكار بوقت ثابت: أذكار الصباح بعد الفجر، وأذكار المساء بعد العصر.',
                         'اربطي الأذكار بوقت ثابت: أذكار الصباح بعد الفجر، وأذكار المساء بعد العصر.'));
    if (excellent)
      add('great', G(g, 'أسبوع ممتاز، استمر! هدفك القادم: الوصول إلى المسجد قبل الإقامة في كل صلاة.',
                        'أسبوع ممتاز، استمري! هدفك القادم: الصلاة في أول الوقت في كل الصلوات.'));
    /* توصيات عامة مشجعة لإكمال الثلاث */
    if (s.u > 0)
      add('log', G(g, 'سجّل كل صلاة بعد أدائها مباشرة، ليكون تقريرك أدق.', 'سجّلي كل صلاة بعد أدائها مباشرة، ليكون تقريرك أدق.'));
    if (s.worst)
      add('focus', G(g, 'ركّز الأسبوع القادم على صلاة ' + NAMES[s.worst] + '، فتحسّنها يرفع نسبتك كلها.',
                        'ركّزي الأسبوع القادم على صلاة ' + NAMES[s.worst] + '، فتحسّنها يرفع نسبتك كلها.'));
    add('keep', G(g, 'حافظ على ما نجحت فيه هذا الأسبوع، فالثبات على القليل خطوة نحو الكثير.',
                     'حافظي على ما نجحتِ فيه هذا الأسبوع، فالثبات على القليل خطوة نحو الكثير.'));
    add('family', G(g, 'شارك أسرتك هدف الأسبوع القادم ليشجّع بعضكم بعضًا.', 'شاركي أسرتك هدف الأسبوع القادم ليشجّع بعضكم بعضًا.'));
    add('ready', G(g, 'جهّز ملابس الصلاة ومكانها مسبقًا لتكون أسرع عند الأذان.', 'جهّزي ملابس الصلاة ومكانها مسبقًا لتكوني أسرع عند الأذان.'));
    return out;
  }
  var NAMES = { fajr: 'الفجر', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' };

  /* ---------- ملف ICS للتقويم ---------- */
  function icsDate(d) {
    return d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) + 'T' + pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + '00Z';
  }
  function fold(line) { /* طيّ الأسطر عند ٧٥ بايت بدون كسر الحروف */
    var out = [], cur = '', bytes = 0, limit = 75;
    for (var i = 0; i < line.length; i++) {
      var ch = line[i], code = line.charCodeAt(i);
      if (code >= 0xD800 && code <= 0xDBFF) { ch += line[++i]; }
      var b = code < 0x80 ? 1 : code < 0x800 ? 2 : code >= 0xD800 && code <= 0xDBFF ? 4 : 3;
      if (bytes + b > limit) { out.push(cur); cur = ' '; bytes = 1; limit = 75; }
      cur += ch; bytes += b;
    }
    out.push(cur);
    return out.join('\r\n');
  }
  function esc(t) { return String(t).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n'); }
  function buildICS(st, fromKey, days, gender, remindMin, now) {
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Illa Salati//PWA//AR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:' + esc('إلا صلاتي')];
    var stamp = icsDate(now);
    var seq = Math.floor(now.getTime() / 60000) - 29000000; /* رقم متزايد ليحدّث التقويم الأحداث القديمة */
    for (var i = 0; i < days; i++) {
      var k = addDays(fromKey, i), t = times(st, k);
      P.forEach(function (p) {
        var name = (p === 'dhuhr' && dow(k) === 5 && gender === 'm') ? 'الجمعة' : NAMES[p];
        var start = t[p], end = new Date(start.getTime() + 20 * 60000);
        L.push('BEGIN:VEVENT',
          'UID:' + k.replace(/-/g, '') + '-' + p + '@illa-salati',
          'DTSTAMP:' + stamp, 'SEQUENCE:' + seq,
          'DTSTART:' + icsDate(start), 'DTEND:' + icsDate(end),
          'SUMMARY:' + esc('صلاة ' + name),
          'DESCRIPTION:' + esc('تذكير من تطبيق إلا صلاتي'),
          'TRANSP:TRANSPARENT',
          'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc('صلاة ' + name + ' بعد ' + ar(remindMin) + ' دقائق'),
          'TRIGGER:-PT' + remindMin + 'M', 'END:VALARM',
          'END:VEVENT');
      });
    }
    L.push('END:VCALENDAR');
    return L.map(fold).join('\r\n') + '\r\n';
  }

  window.Core = {
    P: P, PLAN_DAYS: PLAN_DAYS, NAMES: NAMES, DAY_NAMES: DAY_NAMES, MONTHS: MONTHS,
    ar: ar, pad: pad, dkey: dkey, parseKey: parseKey, addDays: addDays, diffDays: diffDays, dow: dow,
    fmtDate: fmtDate, fmtShort: fmtShort, fmtTime: fmtTime,
    times: times, entered: entered,
    planDays: planDays, planEnd: planEnd, dayNumber: dayNumber, weeks: weeks, weekIndexOf: weekIndexOf, hadithIndex: hadithIndex,
    stats: stats, streaks: streaks, dayIncomplete: dayIncomplete,
    G: G, summary: summary, recommend: recommend, buildICS: buildICS, fold: fold
  };
})();
