// الربط مع موقع وقار (الألعاب والتطبيقات). المتجر وحده يحكم عند الاختلاف، ووقار يأخذ بحكمه:
// وقار لا يرسل وقت التعديل بل «كم مضى عليه» (p) وآخر وقت رآه من المتجر (b)، فلا أثر لاختلاف ساعتي الخادمين.
const crypto = require('crypto');
const L = require('../link.js');
const { readCapped } = require('./_net');
const WQAR = 'https://www.wqargroup.com/wp-admin/admin-ajax.php';
const SELF = 'store.wqargroup.com';
const NAMES = { games: 'الألعاب', apps: 'التطبيقات' };
const MAP = { name: 'name', desc: 'desc', tab: 'tab', url: 'url' };
const field = (k, f) => (f === 'img' ? (k === 'games' ? 'image' : 'icon') : MAP[f] || f);
const hash = (k, u) => crypto.createHash('sha256').update(k + ':' + L.slug(u)).digest('hex').slice(0, 16);
const okUrl = (v) => { try { return new URL(v).protocol === 'https:'; } catch (e) { return false; } };
const okImg = (v) => !v || /^https?:\/\//i.test(v) || /^data:image\/(png|jpe?g|gif|webp);base64,/i.test(v);
const isSelf = (u) => { try { return new URL(u).hostname === SELF; } catch (e) { return true; } };

// يفحص الملف كله قبل حفظه. يعيد رسالة خطأ أو ''
function valid(data) {
  if (!data || typeof data !== 'object' || !data.site || !Array.isArray(data.games)) return 'بيانات غير صالحة';
  const parked = data.parked || {};
  for (const k of L.KINDS) {
    const show = Array.isArray(data[k]) ? data[k] : [], seen = new Set();
    // الروابط تُفتح في المتصفح مباشرة: نقبل https فقط، وhttp(s) أو صورة data: للصور
    const bad = show.concat(Array.isArray(parked[k]) ? parked[k] : []).find((g) => !g || !okUrl(g.url) || !okImg(g.image) || !okImg(g.icon));
    if (bad !== undefined) return 'رابط غير صالح: ' + String((bad && (bad.name || bad.url)) || '').slice(0, 80);
    // كل لعبة تُعرف برابطها: لعبتان بنفس المعرّف في نفس القائمة تجعل الثانية لا تُفتح أبدًا
    for (const g of show) { const id = L.slug(g.url); if (seen.has(id)) return 'رابط مكرر: ' + String(g.name || g.url).slice(0, 80); seen.add(id); }
  }
  const site = data.site || {}, home = data.home || {};
  if (![site.logo, home.logo, home.image].every(okImg)) return 'رابط شعار أو صورة غير صالح';
  if (Buffer.byteLength(JSON.stringify(data, null, 2)) > 900000) return 'الملف كبير جداً (صغّر الشعار)';
  return '';
}

// ما ينشره وقار. أي رد ناقص أو غير صالح يُرفض كله
async function feed() {
  let r, w;
  try {
    r = await fetch(WQAR + '?action=wqar_store_feed', { cache: 'no-store', redirect: 'manual', headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(9000) });
  } catch (e) { return { ok: false, why: 'wqar' }; }
  if (r.status === 400) return { ok: false, why: 'wqar-old' }; // قالب وقار قبل الربط
  if (r.status !== 200) return { ok: false, why: 'wqar' };
  try { w = JSON.parse((await readCapped(r, 1500000)).toString('utf8')); } catch (e) { return { ok: false, why: 'wqar-bad' }; }
  if (w && w.v === 1 && w.off === true) return { ok: false, why: 'wqar-off' };
  return check(w) ? { ok: true, w } : { ok: false, why: 'wqar-bad' };
}
function check(w) {
  if (!w || w.v !== 1 || typeof w.rev !== 'string' || !w.items || !w.hidden || !Array.isArray(w.del)) return false;
  let n = w.del.length;
  for (const k of L.KINDS) {
    if (!Array.isArray(w.items[k]) || !Array.isArray(w.hidden[k])) return false;
    n += w.items[k].length + w.hidden[k].length;
    if (!w.items[k].concat(w.hidden[k]).every((x) => x && L.okId(x.id))) return false;
  }
  return w.count === n && w.del.every((d) => d && L.okId(d.id) && L.KINDS.includes(d.k));
}

/* يدمج ما عند وقار في بيانات المتجر. extra: أيقونة العنصر الجديد وحال تثبيته (من صفحته).
   يعيد {data, skip, fresh} أو {stop: سبب} إن بدا أول ربط غير متوقع. */
function mergeW(cur, W, now, extra) {
  const S = L.prep(L.clone(cur)), skip = [], fresh = [], n = { add: 0, del: 0, name: 0, miss: 0 }, first = !(S.link && S.link.on);
  const count = { games: S.games.length, apps: S.apps.length };
  const eff = (p) => now - Math.max(0, Number(p) || 0);
  for (const k of L.KINDS) {
    const ids = new Set(W.items[k].concat(W.hidden[k]).map((x) => x.id));
    const free = (x) => !ids.has(x.wid);
    // حذف صريح من وقار وحده يحذف. ما أُضيف هنا بعد الحذف لا يمسه
    for (const d of W.del) {
      if (d.k !== k) continue;
      const x = L.find(S, k, d.id) || (d.h && L.all(S, k).find((y) => free(y) && hash(k, y.url) === d.h && (Number(y.added) || 0) * 1000 < eff(d.p)));
      if (x) { L.drop(S, k, x); L.bury(S, k, d.id, now); n.del++; }
    }
    const apply = (x, w, names, link) => {
      for (const f of names) {
        const g = w.f && Array.isArray(w.f[f]) ? w.f[f] : [0, null], s = field(k, f), t = L.at(x, s), had = L.get(x, s);
        let v = f === 'hide' || f === 'off' ? !!w[f] : String(w[f] == null ? '' : w[f]).trim();
        if (f === 'name') v = L.clip(v, 60);
        if (f === 'desc') v = L.clip(v, 400);
        if (f === 'tab') { if (k !== 'games') continue; v = L.clip(v, 80); }
        if (v === had || (f === 'url' && L.key(v) === L.key(had))) continue;
        if ((f === 'name' || f === 'url' || f === 'img') && !v) continue; // الفارغ لا يمحو اسمًا ولا رابطًا ولا صورة
        if (f === 'img' && !okImg(v)) continue;
        const pending = g[1] !== null && g[1] !== undefined;
        let win, stamp = 0;
        if (pending) { win = (!link && Number(g[0]) === t) || eff(g[1]) > t; stamp = Math.max(eff(g[1]), t + 1); if (link && !v && typeof v === 'string') win = false; }
        else if (!link || t || typeof v === 'boolean') win = false;
        else if (f === 'desc') win = !!v && (!had || (k === 'apps' && L.slug(x.url) !== 'nazm-wqargroup-com')); // وصف الألعاب ونظم من المتجر، والبقية من وقار
        else if (f === 'img') win = !had;
        else win = !!v;
        if (!win) continue;
        if (f === 'url' && (!okUrl(v) || isSelf(v) || L.all(S, k).some((y) => y !== x && L.slug(y.url) === L.slug(v)))) { skip.push({ k, id: w.id, f, name: x.name }); continue; }
        if (f === 'name') n.name++;
        L.set(x, s, v); if (stamp) L.stamp(x, s, stamp);
      }
    };
    for (const w of W.items[k].slice().reverse()) {
      if (!okUrl(w.url) || !L.slug(w.url) || isSelf(w.url) || !String(w.name || '').trim()) continue;
      if (S.link && S.link.del && S.link.del[k + ':' + w.id]) continue; // حُذف من المتجر، ووقار سيحذفه بعد هذا الرد
      let x = L.find(S, k, w.id);
      const link = !x;
      if (!x) x = L.all(S, k).find((y) => free(y) && L.key(y.url) === L.key(w.url)) || L.all(S, k).find((y) => free(y) && L.slug(y.url) === L.slug(w.url));
      if (!x) {
        if (L.all(S, k).some((y) => L.slug(y.url) === L.slug(w.url))) { skip.push({ k, id: w.id, f: 'dup', name: L.clip(w.name, 60) }); continue; }
        const e = (extra && extra[w.id]) || {};
        x = { name: '', desc: '', ...(k === 'games' ? { tab: '' } : {}), url: w.url, image: '', icon: '', pwa: e.pwa !== false, wid: w.id, added: Math.min(Number(w.added) || Math.floor(now / 1000), Math.floor(now / 1000)) };
        S[k].unshift(x); n.add++; fresh.push({ id: w.id, url: w.url });
        apply(x, { ...w, f: Object.fromEntries(['name', 'desc', 'tab', 'img'].map((f) => [f, [0, (w.f && w.f[f] && w.f[f][1]) || 0]])) }, ['name', 'desc', 'tab', 'img'], true);
        if (!x.image && okImg(e.image)) x.image = e.image || '';
        if (!x.icon && okImg(e.icon)) x.icon = e.icon || '';
        continue;
      }
      x.wid = w.id;
      if (!x.added && Number(w.added) > 0) x.added = Math.min(Number(w.added), Math.floor(now / 1000));
      apply(x, w, ['name', 'desc', 'tab', 'url', 'img', 'hide', 'off'], link);
      L.place(S, k, x);
    }
    for (const w of W.hidden[k]) {
      const x = L.find(S, k, w.id) || (w.h && L.all(S, k).find((y) => free(y) && hash(k, y.url) === w.h));
      if (!x) continue;
      const link = x.wid !== w.id; x.wid = w.id;
      apply(x, w, ['hide', 'off'], link); L.place(S, k, x);
    }
    n.miss += L.all(S, k).filter(free).length;
    for (const x of S.parked[k].slice()) if (!x.hide && !x.off) L.place(S, k, x);
  }
  for (const g of S.games) if (g.tab && !S.site.tabs.includes(g.tab)) S.site.tabs.push(g.tab); // نوع جديد
  if (first && W.approve !== true) {
    const stop = (t) => ({ stop: t });
    for (const k of L.KINDS) {
      const w = W.items[k].length + W.hidden[k].length;
      if (!w && count[k]) return stop(`قائمة ${NAMES[k]} في وقار فارغة`);
      if (w && !count[k]) return stop(`قائمة ${NAMES[k]} في المتجر فارغة`);
    }
    if (n.del > 3) return stop(`سيُحذف ${n.del} من المتجر`);
    if (n.add > 3) return stop(`سيُضاف ${n.add} إلى المتجر`);
    if (n.miss > 3) return stop(`${n.miss} في المتجر ليست في وقار`);
    if (n.name > 3) return stop(`ستتغير أسماء ${n.name} في المتجر`);
  }
  if (first) S.link = { ...(S.link || {}), on: Math.floor(now / 1000) };
  return { data: L.done(S), skip, fresh };
}

// ما يأخذه وقار: الظاهر كاملًا، والمخفي بمعرّفه فقط بلا اسم ولا رابط
function view(data, W, skip) {
  const S = L.prep(L.clone(data)), items = {}, hidden = {}, del = Object.keys((S.link && S.link.del) || {});
  let count = del.length;
  const t = (k, x, a) => { const o = {}; for (const f of a) { const v = L.at(x, field(k, f)); if (v) o[f] = v; } return o; };
  for (const k of L.KINDS) {
    items[k] = S[k].map((x) => ({ id: x.wid, name: String(x.name || ''), desc: String(x.desc || ''), tab: String(x.tab || ''), url: x.url, img: String((k === 'games' ? x.image : x.icon) || ''), added: Number(x.added) || 0, t: t(k, x, ['name', 'desc', 'tab', 'url', 'img', 'hide', 'off']) }));
    hidden[k] = S.parked[k].map((x) => ({ id: x.wid, hide: !!x.hide, off: !!x.off, t: t(k, x, ['hide', 'off']) }));
    count += items[k].length + hidden[k].length;
  }
  return { v: 1, seen: W.rev, items, hidden, del, count, skip: skip || [], wq: L.KINDS.flatMap((k) => W.items[k].concat(W.hidden[k]).map((x) => k + ':' + x.id)) };
}

// ينبّه وقار ليأخذ الجديد بنفسه. بلا بيانات ولا سر، ولا يؤثر فشله: وقار يفحص كل ساعة
async function ping() {
  try { await fetch(WQAR, { method: 'POST', redirect: 'manual', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'action=wqar_store_ping', signal: AbortSignal.timeout(3000) }); return true; } catch (e) { return false; }
}
const on = () => process.env.WQAR_LINK !== 'off';
module.exports = { L, WQAR, valid, feed, check, mergeW, view, ping, hash, on };
