// المزامنة مع وقار. تُستدعى من وقار بعد كل حفظ وكل ساعة (GET)، ومن لوحة التحكم عند الدخول (POST بكلمة المرور).
// لا تأخذ أي بيانات من الطلب: تقرأ عنوان وقار الثابت، وتدمج، ولا تحفظ إلا إن تغيّر شيء. الرد هو حال المتجر بعد الدمج.
const { admin, canonical } = require('./_net');
const GH = require('./_gh');
const K = require('./_link');
const { read: readMeta } = require('./meta');

const MSG = {
  'store-off': 'الربط موقوف من إعدادات Vercel (WQAR_LINK).',
  'wqar-off': 'الربط موقوف من لوحة وقار.',
  'wqar-old': 'موقع وقار لم يُحدَّث بعد إلى النسخة التي فيها الربط.',
  wqar: 'تعذر الوصول إلى موقع وقار. ستُعاد المحاولة وحدها.',
  'wqar-bad': 'رد موقع وقار غير مكتمل، فلم يتغير شيء. ستُعاد المحاولة وحدها.'
};
const no = (why, more) => ({ ok: false, why, error: MSG[why] || GH.MSG[why] || why, ...more });

// full: يعيد ملف المتجر كله للوحة التحكم، فهو أحدث من games.json المنشور (Vercel يتأخر دقيقة)
async function run(full) {
  if (!K.on()) return no('store-off');
  const [f, g] = await Promise.all([K.feed(), GH.read()]);
  if (!g.ok) return no(g.why);
  if (!f.ok) return no(f.why, { exp: g.exp, ...(full && { data: g.data }) });
  let extra = null, err = '';
  const now = Date.now();
  const r = await GH.update('Sync games.json with wqar', async (cur) => {
    let m = K.mergeW(cur, f.w, now, extra || {});
    if (m.fresh && m.fresh.length && !extra) {
      extra = {}; // الأيقونة وحال التثبيت من صفحة العنصر الجديد نفسها، مرة واحدة
      await Promise.all(m.fresh.slice(0, 6).map(async (x) => { try { const d = await readMeta(x.url); extra[x.id] = { icon: d.icon, image: d.image, pwa: d.pwa }; } catch (e) {} }));
      m = K.mergeW(cur, f.w, now, extra);
    }
    if (m.stop) return m;
    err = K.valid(m.data);
    return err ? { stop: err } : m;
  }, g);
  if (!r.ok) return r.why === 'stop' ? { ok: false, why: err ? 'invalid' : 'review', error: r.stop, exp: r.exp, ...(full && { data: g.data }) } : no(r.why, { exp: r.exp });
  return { ok: true, changed: r.changed, now: Date.now(), ...K.view(r.made.data, f.w, r.made.skip), exp: r.exp, ...(full && { data: r.made.data }) };
}

let busy = null; // طلبان معًا في النسخة نفسها: عمل واحد
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'POST') {
    if (!(await admin(req))) return res.status(401).json({ error: 'unauthorized' });
    const o = await run(true);
    if (o.ok && o.changed) await K.ping();
    return res.status(200).json(o);
  }
  if (req.method !== 'GET') return res.status(405).json({ error: 'method not allowed' });
  if (canonical(req, res, [])) return;
  // عشر ثوانٍ في ذاكرة Vercel: مهما كثرت الطلبات تعمل الدالة مرة واحدة فيها
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=10');
  busy = busy || run().finally(() => { busy = null; });
  const { exp, ...o } = await busy; // موعد انتهاء المفتاح للوحة وحدها
  res.status(200).json(o);
};
