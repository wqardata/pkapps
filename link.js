/* دمج بيانات المتجر: ملف واحد يستعمله الخادم (api/publish وapi/sync) ولوحة التحكم، فلا يختلف حكمهما.
   كل عنصر له wid (معرّفه الثابت، وهو معرّف وقار إن كان في الموقعين) وadded (وقت الإضافة بالثواني)
   وt (وقت آخر تعديل لكل خانة بالمللي ثانية وبساعة الخادم).
   المخفي (hide) والمحذوف من المتجر وحده (off) يُحفظان في parked بكل بياناتهما ومكانهما (at)، فلا تعرضهما الصفحات. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.LINK = make(); })(this, function () {
  'use strict';
  /* أيقونات الفوتر ما لم تُحدَّد في home من اللوحة. الخانة الفارغة تُخفي أيقونتها */
  var SOCIAL = { yt1n: 'وقار للمعرفة', yt1u: 'https://www.youtube.com/@wqargroup', yt2n: 'رواق العلم', yt2u: 'https://www.youtube.com/@edu.wqargroup', tg: 'https://t.me/wqargroup', x: 'https://x.com/wqargroup' };
  var KINDS = ['games', 'apps'], TEXT = ['name', 'desc', 'tab', 'url', 'image', 'icon'], FLAGS = ['pwa', 'hide', 'off'];
  var FIELDS = TEXT.concat(FLAGS);
  var clone = function (o) { return JSON.parse(JSON.stringify(o)); }, same = function (a, b) { return JSON.stringify(a) === JSON.stringify(b); };
  var slug = function (u) { try { var x = new URL(u), p = x.pathname.replace(/\/+$/, ''); return (x.hostname + (p ? '-' + p : '')).replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '').toLowerCase(); } catch (e) { return ''; } };
  /* المفتاح الكامل: يشمل ما بعد ؟ بخلاف slug */
  var key = function (u) { try { var x = new URL(u); return x.hostname.toLowerCase() + x.pathname.replace(/\/+$/, '') + x.search; } catch (e) { return ''; } };
  var clip = function (v, n) { return Array.from(String(v == null ? '' : v).trim()).slice(0, n).join(''); };
  var okId = function (v) { return typeof v === 'string' && /^[a-z0-9][a-z0-9_-]{0,39}$/.test(v); };
  /* معرّف ثابت من الرابط لما أُضيف قبل الربط: النتيجة نفسها في كل مكان */
  function idOf(s) { var a = 0x811c9dc5, b = 0x1b873593; for (var i = 0; i < s.length; i++) { a = Math.imul(a ^ s.charCodeAt(i), 0x01000193); b = Math.imul(b ^ s.charCodeAt(i), 0x5bd1e995); } return 's' + (a >>> 0).toString(36) + (b >>> 0).toString(36); }
  function newId() { return 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  function get(x, f) { return FLAGS.indexOf(f) >= 0 ? !!x[f] : String(x[f] == null ? '' : x[f]); }
  function set(x, f, v) { if (f === 'hide' || f === 'off') { if (v) x[f] = true; else delete x[f]; } else x[f] = v; }
  function at(x, f) { return Number(x && x.t && x.t[f]) || 0; }
  function stamp(x, f, t) { if (!x.t || typeof x.t !== 'object') x.t = {}; x.t[f] = t; }
  function all(d, k) { return d[k].concat(d.parked[k]); }
  function find(d, k, id) { return all(d, k).find(function (x) { return x.wid === id; }); }

  /* يكمل البنية ويعطي كل عنصر معرّفًا. يعدّل d نفسه */
  function prep(d) {
    if (!d.site || typeof d.site !== 'object') d.site = {}; if (!Array.isArray(d.site.tabs)) d.site.tabs = [];
    if (!d.home || typeof d.home !== 'object') d.home = {};
    if (!d.parked || typeof d.parked !== 'object') d.parked = {};
    KINDS.forEach(function (k) {
      if (!Array.isArray(d[k])) d[k] = []; if (!Array.isArray(d.parked[k])) d.parked[k] = [];
      var seen = {};
      all(d, k).forEach(function (x) { if (okId(x.wid) && !seen[x.wid]) { seen[x.wid] = 1; return; } var i = idOf(slug(x.url)); while (seen[i]) i += 'x'; seen[i] = 1; x.wid = i; });
    });
    return d;
  }
  /* يزيل parked الفارغ قبل الحفظ */
  function done(d) { if (d.parked && KINDS.every(function (k) { return !(d.parked[k] || []).length; })) delete d.parked; return d; }
  /* يضع العنصر في مكانه الصحيح: ظاهرًا أو محفوظًا جانبًا، ويرجع إلى مكانه السابق */
  function place(d, k, x) {
    var i = d[k].indexOf(x), show = !x.hide && !x.off;
    if (i >= 0 && !show) { x.at = i; d[k].splice(i, 1); d.parked[k].push(x); }
    else if (i < 0 && show) {
      if (d[k].some(function (y) { return slug(y.url) === slug(x.url); })) return false; /* رابطه مستعمل الآن */
      var p = d.parked[k].indexOf(x); if (p >= 0) d.parked[k].splice(p, 1);
      d[k].splice(Math.min(Number(x.at) >= 0 ? Number(x.at) : 0, d[k].length), 0, x); delete x.at;
    }
    return true;
  }
  function drop(d, k, x) { [d[k], d.parked[k]].forEach(function (l) { var i = l.indexOf(x); if (i >= 0) l.splice(i, 1); }); }
  function bury(d, k, id, now) {
    if (!d.link || typeof d.link !== 'object') d.link = {}; if (!d.link.del || typeof d.link.del !== 'object') d.link.del = {};
    d.link.del[k + ':' + id] = now;
    var a = Object.keys(d.link.del); if (a.length > 400) a.sort(function (x, y) { return d.link.del[x] - d.link.del[y]; }).slice(0, a.length - 400).forEach(function (x) { delete d.link.del[x]; });
  }

  /* دمج ثلاثي: base ما بدأت منه المسودة، mine المسودة، cur ما على الخادم الآن.
     ما لم يتغير في المسودة يؤخذ من الخادم. وما تغيّر في الجهتين فالأحدث وقتًا (ages: كم مضى على التعديل بالمللي ثانية).
     الحذف لا يُستنتج إلا مما كان في base وأزاله صاحب المسودة، والحذف يغلب التعديل. stamp: يكتب أوقات التعديل (الخادم وحده). */
  function merge3(base, mine, cur, o) {
    var B = prep(clone(base)), M = prep(clone(mine)), C = prep(clone(cur)), now = o.now, ages = o.ages || {}, kept = [], gone = [];
    ['site', 'home'].forEach(function (s) {
      Object.keys(Object.assign({}, B[s], M[s])).forEach(function (f) { if (f !== 'tabs' && String(B[s][f] || '') !== String(M[s][f] || '')) C[s][f] = M[s][f]; });
    });
    if (!same(B.site.tabs, M.site.tabs)) C.site.tabs = M.site.tabs.concat(C.site.tabs.filter(function (t) { return B.site.tabs.indexOf(t) < 0 && M.site.tabs.indexOf(t) < 0; }));
    KINDS.forEach(function (k) {
      /* الربط بوقار يبدّل المعرّف: نتبع العنصر برابطه */
      all(B, k).forEach(function (b) {
        if (find(C, k, b.wid)) return;
        var c = all(C, k).find(function (x) { return slug(x.url) === slug(b.url) && !find(B, k, x.wid); });
        if (c) { var m = find(M, k, b.wid), g = ages[b.wid]; b.wid = c.wid; if (m) m.wid = c.wid; if (g) ages[c.wid] = g; }
      });
      /* حُذف ثم أُضيف بالرابط نفسه: هو العنصر نفسه لا عنصر جديد */
      M[k].slice().forEach(function (m) {
        if (find(B, k, m.wid)) return;
        var b = all(B, k).find(function (x) { var y = find(M, k, x.wid); return slug(x.url) === slug(m.url) && (!y || M.parked[k].indexOf(y) >= 0); });
        var c = b || all(C, k).find(function (x) { return slug(x.url) === slug(m.url) && !find(M, k, x.wid); });
        if (!c) return;
        var y = b && find(M, k, b.wid); if (y) drop(M, k, y);
        if (ages[m.wid]) ages[c.wid] = ages[m.wid]; m.wid = c.wid;
      });
      var fresh = [];
      all(M, k).forEach(function (m) {
        var b = find(B, k, m.wid), c = find(C, k, m.wid), g = ages[m.wid] || {}, eff = function (f) { return now - Math.max(0, Number(g[f]) || 0); };
        if (!c) {
          if (b) { gone.push(m.name); return; }
          var x = clone(m); delete x.t; x.name = clip(x.name, 60); x.added = Number(x.added) || Math.floor(now / 1000);
          if (o.stamp) FIELDS.forEach(function (f) { if (get(x, f)) stamp(x, f, eff(f)); });
          if (M.parked[k].indexOf(m) >= 0) C.parked[k].push(x); else fresh.push(x);
          return;
        }
        FIELDS.forEach(function (f) {
          var v = get(m, f), cv = get(c, f), ct = at(c, f); if (f === 'name') v = clip(v, 60);
          if (b ? get(m, f) === get(b, f) : !v) return;
          if (v === cv) return;
          if (b && at(b, f) === ct || eff(f) > ct) { set(c, f, v); if (o.stamp) stamp(c, f, Math.max(eff(f), ct + 1)); }
          else kept.push(c.name || m.name);
        });
        if (c.hide || c.off) { var was = C[k].indexOf(c) >= 0; place(C, k, c); if (was && Number(m.at) >= 0) c.at = m.at; } else { if (Number(m.at) >= 0) c.at = m.at; place(C, k, c); }
      });
      all(B, k).forEach(function (b) {
        if (find(M, k, b.wid)) return;
        var c = find(C, k, b.wid); if (c) drop(C, k, c);
        if (o.stamp) bury(C, k, b.wid, now);
      });
      C[k] = fresh.concat(C[k]);
      /* الترتيب: ترتيب المسودة إن غيّره صاحبها، وإلا ترتيب الخادم. وما أضافه الخادم بعدها في الأعلى */
      var ids = function (l) { return l.map(function (x) { return x.wid; }); }, bo = ids(B[k]), mo = ids(M[k]), nw = ids(fresh);
      if (!same(mo, nw.concat(bo.filter(function (i) { return mo.indexOf(i) >= 0; })))) {
        var rest = C[k].filter(function (x) { return mo.indexOf(x.wid) < 0; });
        C[k] = rest.concat(mo.map(function (i) { return C[k].find(function (x) { return x.wid === i; }); }).filter(Boolean));
      }
    });
    return { data: done(C), kept: kept.filter(function (x, i) { return kept.indexOf(x) === i; }), gone: gone };
  }

  /* مسودة قديمة لا نعرف من أي نسخة بدأت: ما فيها يُعدّ تعديلًا، وما ليس فيها لا يُعدّ حذفًا */
  function looseBase(cur, mine) {
    var B = prep(clone(cur)), M = prep(clone(mine));
    KINDS.forEach(function (k) { var has = {}; all(M, k).forEach(function (x) { has[slug(x.url)] = 1; }); [B, B.parked].forEach(function (o) { o[k] = o[k].filter(function (x) { return has[slug(x.url)]; }); }); });
    return done(B);
  }

  return { SOCIAL: SOCIAL, KINDS: KINDS, FIELDS: FIELDS, clone: clone, same: same, slug: slug, key: key, clip: clip, okId: okId, newId: newId, get: get, set: set, at: at, stamp: stamp, all: all, find: find, prep: prep, done: done, place: place, drop: drop, bury: bury, merge3: merge3, looseBase: looseBase };
});
