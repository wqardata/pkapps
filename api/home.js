// GET /  (عبر rewrite في vercel.json) -> الصفحة الرئيسية: واجهة المتجر، والتطبيق المختار، وبقية التطبيقات، ثم مدخل متجر الألعاب /play.
// النصوص والعناصر كلها من games.json عبر _store.js. والتنسيق المشترك في store.css، والأزرار وصفحة التفاصيل في store.js
const store = require('./_store');
const { T, art, face, bPlay, bWin } = require('../store.js');
const { ver } = store;
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const CSS = `
/* الواجهة: لغة وقار نفسها بشعار المتجر واسمه */
.hero{position:relative;overflow:hidden;background:linear-gradient(225deg,#006d49,#006b8c);color:#fff}
.hero .bg{position:absolute;right:30%;top:-10px;width:600px;opacity:.06}
.hero .top{position:relative}
.he{position:relative;display:grid;grid-template-columns:1.05fr 1fr;align-items:center;gap:30px;padding:22px 0 118px}
.he.solo{grid-template-columns:1fr}.he.solo .fan{display:none}
.id h1{font-size:3.3rem;font-weight:700;line-height:1.25}.id p{font-size:1.25rem;line-height:1.6;opacity:.94;text-wrap:balance}
.fan{position:relative;height:370px}
:is(.fan,.k) .phone{position:absolute;top:0;left:50%;width:196px;height:360px;border:7px solid var(--frame);border-radius:32px;overflow:hidden;background:var(--frame);box-shadow:0 24px 50px -12px rgba(0,20,25,.65)}
:is(.fan,.k) .phone img{width:100%;height:auto;aspect-ratio:390/800;object-fit:cover;object-position:top;border-radius:25px}
.fan .phone:nth-child(1){transform:translateX(-50%);z-index:2}.fan .phone:nth-child(2){transform:translateX(14%) rotate(9deg) scale(.86)}.fan .phone:nth-child(3){transform:translateX(-114%) rotate(-9deg) scale(.86)}
/* التطبيق المختار: بطاقة بيضاء تتراكب مع الواجهة */
.feat{position:relative;z-index:3;margin-top:-58px;display:flex;align-items:center;gap:20px;padding:20px 24px;border-radius:20px;background:var(--sf);box-shadow:0 14px 36px -10px rgba(0,50,60,.28)}
.feat .o{flex:1;min-width:0;display:flex;align-items:center;gap:18px;padding:0;border:0;background:none;text-align:start;cursor:pointer}
.feat .ic0{width:76px;height:76px;object-fit:contain;flex:none}.feat .o b{display:block;font-size:1.55rem;font-weight:700;line-height:1.4}.feat .o span span{display:block;text-wrap:balance;color:var(--muted);font-size:1.05rem;line-height:1.6}
/* بطاقات التطبيقات */
.hd{margin:64px 0 22px}.hd h2{font-size:1.75rem;font-weight:700;line-height:1.4}
/* الصف كامل دائمًا: 3 في الصف، وما زاد تكبر له البطاقات الأولى فلا يبقى فراغ */
.grid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:24px}.k{grid-column:span 2}.r2 .k:nth-child(-n+2),.r1 .k:nth-child(-n+4){grid-column:span 3}.n1 .k:nth-child(n){grid-column:1/-1}
.k{position:relative;height:390px;border-radius:24px;overflow:hidden;color:#fff;background:linear-gradient(225deg,var(--c),color-mix(in srgb,var(--c) 62%,#00141a));isolation:isolate}
.k .bgk{position:absolute;z-index:-1;width:125%;max-width:none;right:-8%;top:-40%;rotate:-8deg;mix-blend-mode:soft-light;opacity:.42;filter:blur(1.5px)}
.k .hit{position:absolute;inset:0;width:100%;border:0;background:none;cursor:pointer;border-radius:24px}.k .hit:focus-visible{outline-offset:-5px;outline-color:#fff}
.k .phone{top:26px;width:226px;height:470px;border-width:8px;border-radius:38px;transform:translateX(-50%) rotate(-7deg)}.k .phone img{border-radius:30px}
.k:nth-child(even) .phone{transform:translateX(-50%) rotate(7deg)}
/* كما في وقار: الشاشة وحدها تنزلق داخل إطار الهاتف، والبطاقة ثابتة */
.k .phone img{transition:transform 1.1s cubic-bezier(.2,.7,.2,1)}
@media(hover:hover){.k:hover .phone img{transform:translateY(-34px)}}.k:has(:focus-visible) .phone img{transform:translateY(-34px)}
@media(prefers-reduced-motion:reduce){.k .phone img{transform:none!important}}
.bar{position:absolute;inset:auto 14px 14px;display:flex;align-items:center;gap:12px;padding:12px;border-radius:20px;background:color-mix(in srgb,color-mix(in srgb,var(--c) 58%,#001a20) 96%,transparent);box-shadow:inset 0 0 0 1px rgba(255,255,255,.16)}
.bar>img{width:56px;height:56px;border-radius:14px;background:#fff;object-fit:contain;padding:4px;flex:none}
.bar>span{flex:1;min-width:0}.bar small{-webkit-line-clamp:3}.bar b{font-size:1.2rem;font-weight:700;line-height:1.45}.bar small{font-size:.88rem;line-height:1.5;opacity:.94}
.bar .b{min-height:44px;padding:0 18px}.bar .b svg{display:none}
.k .win{position:absolute;top:14px;left:14px;width:44px;min-height:44px;border-radius:14px;background:rgba(0,26,32,.5);color:#fff}
/* إعلان ألعاب الصغار: سماوي الشعار، والأغلفة من البيانات والأحدث أولا */
.door{position:relative;display:grid;grid-template:minmax(0,1fr)/372px minmax(0,1fr);height:400px;margin-top:72px;border-radius:24px;overflow:hidden;color:#04222b;background:linear-gradient(225deg,#3cc6ea,#23bde5 55%)}
.door:focus-visible{outline-offset:4px}
.door .tx{display:flex;flex-direction:column;align-items:flex-start;justify-content:center;padding-inline-start:48px;z-index:1}
.door .lg{width:112px;height:112px;object-fit:contain}.door h2{font-size:2.6rem;font-weight:800;line-height:1.35;margin-top:8px;text-wrap:balance}.door p{font-size:1.15rem;font-weight:500}.door .b{margin-top:20px;min-height:52px;padding:0 42px;font-size:1.1rem}
.wall{display:grid;grid-template-columns:repeat(3,248px);gap:18px;rotate:-6deg;align-content:start;justify-content:center;padding-top:44px}
.wall>*{width:100%;height:auto;aspect-ratio:640/336;object-fit:cover;border-radius:18px;border:3px solid #fff;box-shadow:0 10px 20px -8px rgba(0,50,70,.45)}
.wall>:nth-child(3n+2){translate:0 26px}.wall .noimg{font-size:18px;padding:10px;--c:#0b5a80;--ct:#fff}
.wall.w1,.wall.w2{align-content:center;padding:0;rotate:-4deg;grid-template-columns:minmax(0,440px)}.wall.w2{grid-template-columns:repeat(2,minmax(0,330px))}.wall.w1>*,.wall.w2>*{translate:none}.wall.w3,.wall.w6{align-content:center;padding:0!important}
@media(max-width:1024px){.wall.w3>:nth-child(3){display:none}.k .phone{width:200px;height:420px}.grid .k:nth-child(n){grid-column:span 3}.grid.odd .k:first-child{grid-column:1/-1}.door h2{font-size:2.2rem}.wall{padding-top:58px!important}.door{grid-template-columns:310px minmax(0,1fr)}.door .tx{padding-inline-start:32px}.wall{grid-template-columns:repeat(2,220px);padding-top:26px}.wall>:nth-child(n){translate:none}.wall>:nth-child(2n){translate:0 26px}.wall>:nth-child(n+7){display:none}.id img{width:96px;height:96px}.id h1{font-size:2.3rem}.id p{font-size:1.05rem}.fan .phone{width:160px;height:300px}.fan{height:310px}.grid{gap:16px}.k{height:320px}.bar{gap:10px;padding:10px;inset:auto 10px 10px}.bar>img{width:46px;height:46px}.bar small{font-size:.84rem}}
@media(max-width:700px){
 .hero .bg{right:auto;left:-70px;top:60px;width:430px}
 .he{display:block;padding:0 0 70px}.id h1{font-size:1.95rem}.id p{font-size:.98rem;line-height:1.55;max-width:320px;margin-inline:auto}
 .fan{height:206px;margin-top:16px}.fan .phone{width:138px;height:236px;border-width:5px;border-radius:24px}.fan .phone img{border-radius:19px}
 .feat{margin-top:-62px;flex-wrap:wrap;gap:14px;padding:16px;border-radius:20px}.feat .o{flex:1 1 100%;gap:12px}.feat .ic0{width:58px;height:58px}.feat .o b{font-size:1.25rem}.feat .o span span{font-size:.95rem;line-height:1.5}
 .feat .acts{width:100%}.feat .acts .play{flex:1}.feat .acts .sec{flex:1.5;padding:0 8px;font-size:15px}
 .hd{margin:38px 0 14px}.hd h2{font-size:1.4rem}
 .grid,.grid[class]{grid-template-columns:minmax(0,1fr);gap:16px}.grid .k:nth-child(n),.grid.odd .k:first-child{grid-column:auto}.wall{padding-top:0!important}.k{height:284px}.k .phone{top:16px;width:190px;height:400px;border-width:7px;border-radius:32px}.k .phone img{border-radius:25px}.bar b{font-size:1.08rem}
 .door{display:block;height:auto;margin-top:44px;padding:26px 0 34px}.door .tx{align-items:center;text-align:center;padding:0 16px}.door .lg{width:92px;height:92px}.door h2{font-size:2.1rem}.door p{font-size:1.05rem}.door .b{margin-top:14px;min-height:50px}
 .wall,.wall[class]{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;padding:0 20px;margin-top:34px;rotate:-4deg}.wall.w1{grid-template-columns:minmax(0,1fr)}.wall>*{border-radius:14px}.wall>:nth-child(n){translate:none}.wall>:nth-child(n+5){display:none}
}
@media(max-width:370px){.feat .acts{gap:8px}.feat .acts .play{padding:0 10px}.feat .acts .sec svg{display:none}.feat .acts .sec{font-size:14px}.bar small{-webkit-line-clamp:3}.bar .b{padding:0 13px}}`;

const card = (a) => `<div class="k" style="--c:${a.c}">${a.shot ? `<img class="bgk" src="${T(a.shot)}" alt="" loading="lazy" decoding="async">` : ''}${face(a)}<button class="hit" type="button" data-d="${T(a.id)}" aria-label="تفاصيل ${T(a.name)}"></button>${bWin(a, 0, 'win')}<div class="bar">${a.icon ? `<img src="${T(a.icon)}" alt="" width="56" height="56" loading="lazy">` : ''}<span><b class="clamp">${T(a.name)}</b>${a.desc ? `<small class="clamp">${T(a.desc)}</small>` : ''}</span>${bPlay(a)}</div></div>`;

const page = (d) => {
  const { site, home, games, apps } = d;
  // التطبيق المختار: site.featured (رابطه أو معرّفه) إن وُجد، وإلا أحدث تطبيق له شاشة، وإلا الأحدث
  const f = (site.featured && apps.find((a) => a.id === site.featured || a.url === site.featured)) || apps.find((a) => a.shot) || apps[0];
  const rest = apps.filter((a) => a !== f), n = rest.length;
  const fan = (f ? [f] : []).concat(rest).filter((a) => a.shot).slice(0, 3);
  // أغلفة الألعاب: الأحدث أولًا، وما لا صورة له يتأخر. صفوف كاملة من ثلاثة
  const w = games.length < 3 ? games.length : Math.min(9, games.length - games.length % 3);
  const wall = games.slice().sort((a, b) => !a.image - !b.image).slice(0, w);
  return `<div class="hero"><img class="bg" src="/img/wqar-white.webp" alt=""><header class="wrap top"><span class="wl"><img src="/img/wqar-white.webp" alt="وقار"></span><nav aria-label="أقسام المتجر"><a href="/" aria-current="page">تطبيقات</a><a href="/play">${T(site.name)}</a></nav></header>
<div class="wrap he${fan.length ? '' : ' solo'}"><div class="id">${home.logo ? `<img src="${T(home.logo)}" alt="" width="128" height="128">` : ''}<div><h1>${T(home.title)}</h1>${home.desc ? `<p>${T(home.desc)}</p>` : ''}</div></div><div class="fan" aria-hidden="true">${fan.map((a) => face(a, 1)).join('')}</div></div></div>
<main class="wrap">
${f ? `<div class="feat"><button class="o" type="button" data-d="${T(f.id)}">${f.icon ? `<img class="ic0" src="${T(f.icon)}" alt="" width="76" height="76">` : ''}<span><b>${T(f.name)}</b>${f.desc ? `<span>${T(f.desc)}</span>` : ''}<span class="vh"> تفاصيل</span></span></button><div class="acts">${bPlay(f)}${bWin(f, 1)}</div></div>` : ''}
${n ? `<div class="hd"><h2>تطبيقات</h2></div><div class="grid n${n} r${n % 3}${n % 2 ? ' odd' : ''}">${rest.map(card).join('\n')}</div>` : ''}
${w ? `<a class="door" href="/play"><div class="tx">${site.logo ? `<img class="lg" src="${T(site.logo)}" alt="" width="112" height="112" loading="lazy">` : ''}<h2 class="clamp">${T(site.name)}</h2>${site.desc ? `<p class="clamp">${T(site.desc)}</p>` : ''}<span class="b y">دخول</span></div><div class="wall w${w}" aria-hidden="true">${wall.map((g) => art(g)).join('')}</div></a>` : ''}
</main>
<footer class="ft"><div class="wrap"><img src="/img/wqar-white.webp" alt="وقار" loading="lazy"></div></footer>`;
};

module.exports = (req, res) => {
  let data = {};
  try { data = require('../games.json'); } catch (e) {}
  const d = store(data);
  const home = (data && data.home) || {};

  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
  const origin = /^[a-z0-9.-]+(:\d+)?$/i.test(host) ? 'https://' + host : 'https://store.wqargroup.com';
  const { title, desc } = d.home;
  const img = String(home.image || '');
  // صورة المشاركة: رابط مباشر، أو data: تُقدَّم عبر /api/logo?which=home، أو الصورة الافتراضية
  const imgSrc = /^https?:\/\//i.test(img) ? img : /^data:image\//i.test(img) ? '/api/logo?which=home&v=' + ver(home.image) : '';
  let ogImg = origin + '/og-image.jpg';
  try { if (imgSrc) ogImg = new URL(imgSrc, origin).href; } catch (e) {}
  const headImg = d.home.logo;

  const html = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="#006c66">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(title)}">
<meta property="og:locale" content="ar_AR">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(origin)}/">
<meta property="og:image" content="${esc(ogImg)}">
<meta property="og:image:alt" content="${esc(title)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${esc(ogImg)}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cairo:wght@700..900&family=IBM+Plex+Sans+Arabic:wght@400;500&display=swap">
${headImg ? `<link rel="icon" href="${esc(headImg)}">` : ''}
<link rel="stylesheet" href="/store.css?v=5">
<style>${CSS}</style>
</head>
<body>
${page(d)}
<script src="/store.js?v=5"></script>
<script>S.start({games:[],apps:${JSON.stringify(d.apps).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, '')}})</script>
</body>
</html>`;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=300');
  res.status(200).send(html);
};
