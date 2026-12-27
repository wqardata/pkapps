// يحوّل games.json إلى بيانات العرض: نصوص نظيفة، وروابط http(s) فقط، وصور خفيفة، والأحدث أولًا.
// تستعمله الصفحة الرئيسية (api/home.js) ومتجر الألعاب (عبر api/list.js).
const crypto = require('crypto');
const { slug } = require('./_net');
const { SOCIAL } = require('../link.js');
const ver = (v) => crypto.createHash('md5').update(String(v || '')).digest('hex').slice(0, 8);
const str = (v) => (typeof v === 'string' || typeof v === 'number' ? String(v).trim() : '');
const link = (u) => { try { return /^https?:$/.test(new URL(str(u)).protocol) ? str(u) : ''; } catch (e) { return ''; } };
const DATA_IMG = /^data:(image\/[a-z0-9.+-]+);base64,(.+)$/i;

// نسخ خفيفة من صور اليوم، محفوظة في /img. تُعرف برابط الصورة نفسه: إن تغيّر الرابط من اللوحة عُرضت الصورة الجديدة كما هي
const gm = (h, p) => ['https://' + h + '-gm.vercel.app/' + p, '/img/g-' + h + '.webp'];
const LIGHT = Object.fromEntries([
  gm('trkeez', 'og-image.jpg'), gm('cleanhouse', 'img/og-image.jpg'), gm('ahlnabc', 'images/og.jpg'), gm('horoofy', 'img/og-image.jpg'),
  gm('hitmouse', 'og.jpg'), gm('abtalghaba', 'og-image.jpg'), gm('atleqbom', 'og-image.png'), gm('tlwenaty', 'og-image.jpg'),
  gm('a3dady', 'img/og-image.png'), gm('remshapes', 'og-image.png'), gm('fakohat', 'og-image.jpg'), gm('bsbsqtta', 'og-image.jpg'),
  ['https://nazm.wqargroup.com/icon-512.png', '/img/i-nazm.webp'],
  ['https://kids.wqargroup.com/wp-content/uploads/2026/11/logo.webp', '/img/i-kids.webp'],
  ['https://edu.wqargroup.com/wp-content/uploads/2026/10/cropped-%D9%84%D9%88%D8%AC%D9%88-%D8%B1%D9%88%D8%A7%D9%82-%D9%84%D9%88%D9%86%D9%8A%D9%86.png', '/img/i-edu.webp'],
  ['https://radio.wqargroup.com/wp-content/uploads/2026/11/cropped-%D9%84%D9%88%D8%AC%D9%88-%D8%A5%D8%B0%D8%A7%D8%B9%D8%A9-1.png', '/img/i-radio.webp']
]);
// الشعاران المحفوظان في games.json، ببصمتهما: أي شعار جديد من اللوحة يُعرض من /api/logo
const LOGOS = { fa358bdf: '/img/logo-games.webp', '6df7abfa': '/img/logo-store.webp' };
// شاشة كل تطبيق ولونه ما لم يحددهما games.json ‏(shot وcolor)
const APPS = {
  'nazm.wqargroup.com': ['#0f6e63', '/img/s-nazm.webp'], 'kids.wqargroup.com': ['#0b6f9c', '/img/s-kids.webp'],
  'edu.wqargroup.com': ['#14506a', '/img/s-edu.webp'], 'radio.wqargroup.com': ['#1d2b31', '/img/s-radio.webp']
};
const APPC = ['#0f6e63', '#0b6f9c', '#14506a', '#3b4f7a'];
// لون لكل نوع بترتيب التبويبات: الخلفية ثم الخط
const TABC = [['#0a6fb5', '#fff'], ['#f2c21a', '#3b2d00'], ['#7446c9', '#fff'], ['#0b7a52', '#fff'], ['#c93a28', '#fff'], ['#b52d72', '#fff']];

// صورة عنصر: النسخة الخفيفة، أو الرابط، أو المرفوعة من اللوحة (data:) عبر /api/pic
function pic(o, k) {
  const v = str(o[k]);
  if (DATA_IMG.test(v)) return '/api/pic?id=' + encodeURIComponent(slug(o.url)) + '&k=' + k + '&v=' + ver(v);
  return LIGHT[v] || link(v);
}
function logo(v, which) {
  v = str(v);
  if (DATA_IMG.test(v)) return LOGOS[ver(v)] || '/api/logo?' + (which ? 'which=' + which + '&' : '') + 'v=' + ver(v);
  return link(v);
}
// الخط فوق البطاقة أبيض: اللون الفاتح يُغمَّق حتى يبقى النص واضحًا
function dark(c) {
  if (!/^#[0-9a-f]{6}$/i.test(str(c))) return '';
  let p = [1, 3, 5].map((i) => parseInt(str(c).slice(i, i + 2), 16));
  const lum = () => p.map((x) => (x /= 255) <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4).reduce((s, x, i) => s + x * [0.2126, 0.7152, 0.0722][i], 0);
  while (lum() > 0.16) p = p.map((x) => Math.floor(x * 0.94));
  return '#' + p.map((x) => x.toString(16).padStart(2, '0')).join('');
}
const time = (v) => { const t = typeof v === 'number' ? (v < 1e11 ? v * 1000 : v) : Date.parse(str(v)); return t > 0 ? t : 0; };
// تاريخ الإضافة (added) إن وُجد، وإلا ترتيب القائمة: اللوحة تضيف الجديد في أعلاها
function items(L) {
  const seen = new Set();
  return (Array.isArray(L) ? L : []).filter((o) => {
    const id = o && link(o.url) && slug(o.url);
    return id && !seen.has(id) && seen.add(id);
  }).map((o) => ({ o, t: time(o.added) })).sort((a, b) => b.t - a.t).map((x) => x.o);
}

// منصات الفوتر: ما في اللوحة، وإلا الافتراضي (link.js)
function social(h) {
  const v = (k) => str(h[k] == null ? SOCIAL[k] : h[k]);
  const yt = [['yt1n', 'yt1u'], ['yt2n', 'yt2u']].map(([n, u]) => ({ name: v(n) || 'يوتيوب', url: link(v(u)) })).filter((y) => y.url);
  return { yt, tg: link(v('tg')), x: link(v('x')) };
}

module.exports = (d) => {
  if (Array.isArray(d)) d = { games: d };
  d = d || {};
  const site = d.site || {}, home = d.home || {};
  const base = (o) => ({ id: slug(o.url), name: str(o.name) || new URL(o.url).hostname, desc: str(o.desc), url: link(o.url) });
  const games = items(d.games).map((o) => ({ ...base(o), tab: str(o.tab), image: pic(o, 'image') }));
  const tabs = [...new Set((Array.isArray(site.tabs) ? site.tabs : []).map(str).concat(games.map((g) => g.tab)))].filter(Boolean);
  games.forEach((g) => { g.c = TABC[Math.max(0, tabs.indexOf(g.tab)) % TABC.length]; });
  const apps = items(d.apps).map((o, i) => {
    const def = APPS[new URL(o.url).hostname] || [];
    return { ...base(o), app: 1, icon: pic(o, 'icon') || pic(o, 'image'), shot: pic(o, 'shot') || def[1] || '', c: dark(o.color) || def[0] || APPC[i % APPC.length] };
  });
  const name = str(site.name) || 'ألعاب الصغار';
  return {
    site: { name, desc: str(site.desc), logo: logo(site.logo), tabs: tabs.filter((t) => games.some((g) => g.tab === t)), featured: str(site.featured) },
    home: { title: str(home.title) || name, desc: str(home.desc) || str(site.desc), logo: logo(home.logo, 'homelogo') || logo(site.logo), social: social(home) },
    games, apps
  };
};
module.exports.ver = ver;
module.exports.DATA_IMG = DATA_IMG;
