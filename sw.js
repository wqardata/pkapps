// Service worker: يجعل المتجر (/play) والصفحة الرئيسية (/) وصفحة التشغيل (/game) تعمل بلا إنترنت.
// ملاحظة: الألعاب والتطبيقات نفسها مواقع مستقلة تُعرض داخل إطار على نطاقات أخرى، ولا يستطيع هذا الملف تخزينها؛
// تعمل بلا إنترنت فقط إن كان لكل منها service worker خاص بها.
// عند أي تعديل على store.css أو store.js أو صورة في /img أو منطق التخزين ارفع رقم VERSION ليُحذف الكاش القديم،
// ومعه الرقم نفسه في ?v= داخل play.html وapi/home.js.
const VERSION = 'v5';
const MAIN = 'pk-main-' + VERSION;   // صفحات المتجر وملفاتها وصورها + /api/list|manifest|icon|logo|pic
const CROSS = 'pk-cross-' + VERSION; // صور وخطوط وأنماط من نطاقات أخرى (صور الألعاب، Google Fonts)
const MAX_CROSS = 50;                // أقصى عدد عناصر في كاش النطاقات الأخرى (كروم يحسب كل استجابة opaque ≈ 7MB من المساحة)
const MAX_API = 60;                  // أقصى عدد ردود /api/* في الكاش الرئيسي (كل تغيير للشعار يضيف /api/logo?v=... جديدًا)
const NET_TIMEOUT = 4000;            // بعد هذه المدة (مللي ثانية) نعرض النسخة المخزّنة ونكمل التحديث في الخلفية
const PAGES = ['/', '/play', '/game'];
const Q = '?v=' + VERSION.slice(1);
const CORE = PAGES.concat(['/api/list', '/store.css' + Q, '/store.js' + Q]); // لا تعمل الصفحات بدونها
const PRECACHE = ['/api/manifest', '/img/wqar-white.webp'];
const SAME_API = ['/api/manifest', '/api/icon', '/api/logo', '/api/pic'];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(MAIN);
    // الصفحات وملفاتها تُحفظ كلها أو لا شيء: إن فشل واحد منها بقيت النسخة السابقة تعمل ويعيد المتصفح المحاولة، فلا تختلط نسختان
    await Promise.all(CORE.map(async (p) => {
      const r = await fetch(p, { cache: 'reload' });
      if (!r.ok || r.redirected) throw new Error(p);
      await c.put(p, r);
    }));
    self.skipWaiting();
    // وهذه فشلها لا يُفشل التثبيت
    await Promise.all(PRECACHE.map(async (p) => {
      try {
        const r = await fetch(p, { cache: 'reload' });
        if (r.ok && !r.redirected) await c.put(p, r);
      } catch (err) {}
    }));
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) {
      if (k.startsWith('pk-') && k !== MAIN && k !== CROSS) await caches.delete(k);
    }
    await self.clients.claim();
    await warm();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  let url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  if (url.origin === self.location.origin) {
    if (req.mode === 'navigate') {
      // صفحات المتجر فقط؛ لوحة التحكم /Muder وغيرها تذهب للشبكة كما هي
      if (PAGES.includes(url.pathname)) e.respondWith(page(e, url));
    } else if (url.pathname === '/api/list') {
      e.respondWith(networkFirst(e, req, url.origin + url.pathname));
    } else if (/^\/(img\/|store\.(css|js)$)/.test(url.pathname)) {
      e.respondWith(cacheFirst(e, req));
    } else if (SAME_API.includes(url.pathname)) {
      e.respondWith(swr(e, req, MAIN, false));
    }
  } else if (req.destination === 'image' || req.destination === 'font' || req.destination === 'style') {
    e.respondWith(swr(e, req, CROSS, true));
  }
});

// الشبكة أولًا (ليرى المستخدم آخر تحديث)، وإن فشلت أو تأخرت نعرض النسخة المخزّنة
async function networkFirst(e, req, key) {
  const c = await caches.open(MAIN);
  const net = fetch(req).then(async (r) => {
    if (r.ok && !r.redirected) { try { await c.put(key, r.clone()); } catch (err) {} }
    return r;
  });
  net.catch(() => {});
  const timer = new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), NET_TIMEOUT));
  try {
    const r = await Promise.race([net, timer]);
    // ردّ الخادم بخطأ (نشر معطوب أو 500): النسخة المخزّنة الجيدة أفضل من صفحة الخطأ
    if (!r.ok) { const hit = await c.match(key); if (hit) return hit; }
    return r;
  } catch (err) {
    const hit = await c.match(key);
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net; // لا نسخة مخزّنة: ننتظر الشبكة (وترمي الخطأ إن كنا بلا إنترنت)
  }
}

// صفحات المتجر: تُخزَّن بمسارها دون query (/game?id=.. و /game?id=..&from=store نفس الملف)
async function page(e, url) {
  try {
    return await networkFirst(e, e.request, url.origin + url.pathname);
  } catch (err) {
    const c = await caches.open(MAIN);
    return (await c.match(url.origin + '/play')) || (await c.match(url.origin + '/')) || offline();
  }
}

// ملفات الشكل وصور /img: لا تتغير إلا مع رقم نسخة جديد، فالمخزّن منها يكفي بلا أي طلب
async function cacheFirst(e, req) {
  const c = await caches.open(MAIN);
  const hit = await c.match(req);
  if (hit) return hit;
  const r = await fetch(req);
  if (r.ok) { try { await c.put(req, r.clone()); } catch (err) {} }
  return r;
}

// النسخة المخزّنة فورًا، وتُحدَّث في الخلفية للمرة القادمة
async function swr(e, req, name, cross) {
  const c = await caches.open(name);
  const hit = await c.match(req);
  const net = (cross ? fetchCross(req.url) : fetch(req)).then(async (r) => {
    if (worthKeeping(r, hit)) {
      try {
        await c.put(req, r.clone());
        if (cross) await trim(c, MAX_CROSS); else await trimApi(c);
      } catch (err) {}
    }
    return r;
  });
  if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
  return net;
}

// نطلب بـ CORS أولًا (استجابة حقيقية تُحسب مساحتها بدقة)، وإن لم يسمح الموقع نرجع لطلب عادي (opaque)
function fetchCross(url) {
  return fetch(url, { mode: 'cors', credentials: 'omit' }).catch(() => fetch(url, { mode: 'no-cors' }));
}

// هل نحفظ هذا الرد؟ الرد الناجح دائمًا. أما opaque (من موقع لا يسمح بـ CORS) فلا نعرف هل هو صورة أم صفحة خطأ،
// لذلك لا يحلّ أبدًا محل نسخة مؤكدة النجاح، ويُحفظ فقط إن لم تكن هناك نسخة أو كانت النسخة القديمة opaque أيضًا
function worthKeeping(r, old) {
  if (r.ok) return true;
  return r.type === 'opaque' && (!old || old.type === 'opaque');
}

async function trim(c, max) {
  const keys = await c.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - max)).map((k) => c.delete(k)));
}
// في الكاش الرئيسي نقلّم ردود /api/* فقط (الأقدم أولًا)، ولا نلمس الصفحات وملفاتها و/api/list
async function trimApi(c) {
  const api = (await c.keys()).filter((k) => new URL(k.url).pathname.startsWith('/api/') && !k.url.endsWith('/api/list'));
  await Promise.all(api.slice(0, Math.max(0, api.length - MAX_API)).map((k) => c.delete(k)));
}

function offline() {
  return new Response('<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>لا يوجد اتصال</title></head>' +
    '<body style="font-family:Tahoma,Arial,sans-serif;text-align:center;padding:48px 20px;background:#1b1636;color:#fff"><h2>لا يوجد اتصال بالإنترنت</h2>' +
    '<p>افتح الصفحة مرة واحدة وأنت متصل لتعمل بعدها بلا إنترنت.</p>' +
    '<button onclick="location.reload()" style="font:inherit;padding:10px 24px;border:0;border-radius:99px">إعادة المحاولة</button></body></html>',
  { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

// تسخين الكاش بعد التفعيل: ما يُعرض فعلًا في الصفحتين (الأغلفة والأيقونات والشاشات والشعارات) والخط، كي تظهر بلا إنترنت.
// أيقونة صفحة التشغيل /api/icon لا تُحمَّل هنا: تُحفظ وحدها عند فتح اللعبة أول مرة، فلا يُستهلك من بيانات الزائر ما لم يطلبه
async function warm() {
  try {
    const c = await caches.open(MAIN);
    const x = await caches.open(CROSS);
    const hit = await c.match('/api/list');
    const d = hit ? await hit.json() : {};
    const same = new Set();
    const cross = new Set();
    const add = (u) => { if (/^https?:\/\//i.test(u || '')) cross.add(u); else if (/^\/[a-z]/i.test(u || '')) same.add(u); };
    [].concat(d.games || [], d.apps || []).forEach((g) => { add(g.image); add(g.icon); add(g.shot); });
    if (d.home) add(d.home.logo);
    if (d.site) add(d.site.logo);
    const home = await c.match('/');
    if (home) ((await home.text()).match(/https:\/\/fonts\.googleapis\.com\/css2?\?[^"'\s<>]+/g) || []).forEach((u) => cross.add(u.replace(/&amp;/g, '&')));
    const fonts = new Set();
    const grab = async (urls, cache, isCross) => {
      await Promise.all(Array.from(urls).slice(0, MAX_CROSS).map(async (u) => {
        try {
          if (await cache.match(u)) return;
          const r = isCross ? await fetchCross(u) : await fetch(u);
          if (!(r.ok || r.type === 'opaque')) return;
          if (isCross && r.type !== 'opaque' && /fonts\.googleapis\.com/.test(u)) {
            const css = await r.clone().text();
            // العربية واللاتينية فقط: بقية اللغات لا تستعملها الصفحات
            css.split('/*').filter((p) => /^ (arabic|latin) \*\//.test(p)).forEach((p) => (p.match(/https:\/\/fonts\.gstatic\.com\/[^)'"\s]+/g) || []).forEach((f) => fonts.add(f)));
          }
          await cache.put(u, r);
        } catch (err) {}
      }));
    };
    await grab(same, c, false);
    await grab(cross, x, true);
    await grab(fonts, x, true);
    await trimApi(c);
    await trim(x, MAX_CROSS);
  } catch (err) {}
}
