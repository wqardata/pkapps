// Vercel Serverless Function: POST /api/publish  -> يحدّث games.json في مستودع GitHub
// الطلب: {data: المسودة، base: النسخة التي بدأت منها، ages: كم مضى على كل تعديل}. تُدمج مع ما على الخادم الآن ولا تحل محله،
// والرد {ok, data, kept, gone}: تعتمده لوحة التحكم كما هو.
const { admin } = require('./_net');
const GH = require('./_gh');
const K = require('./_link');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method not allowed' });

  if (!(await admin(req))) {
    return res.status(401).json({ error: 'unauthorized' });
  }

  let q = req.body;
  if (typeof q === 'string') { try { q = JSON.parse(q); } catch { q = null; } }
  if (!q || typeof q !== 'object') return res.status(400).json({ error: 'بيانات غير صالحة' });
  // صفحة مفتوحة من قبل التحديث ترسل الملف وحده، فلا نعرف ما حذفته مما أضافه غيرها
  if (q.site && !q.data) return res.status(409).json({ error: 'حُدّثت لوحة التحكم. أعد تحميل الصفحة ثم انشر، ومسودتك محفوظة.' });
  const shape = (d) => d && typeof d === 'object' && d.site && Array.isArray(d.games);
  if (!shape(q.data) || !shape(q.base)) return res.status(400).json({ error: 'بيانات غير صالحة' });
  const bad = K.valid(q.data);
  if (bad) return res.status(bad.startsWith('الملف كبير') ? 413 : 400).json({ error: bad });

  let err = '';
  const now = Date.now(), ages = q.ages && typeof q.ages === 'object' ? q.ages : {};
  const r = await GH.update('Update games.json from admin', (cur) => {
    const m = K.L.merge3(q.base, q.data, cur, { now, ages: K.L.clone(ages), stamp: true });
    err = K.valid(m.data);
    return err ? { stop: err } : m;
  });
  if (!r.ok) return res.status(r.why === 'stop' ? 400 : 502).json({ why: r.why, error: r.stop || GH.MSG[r.why] });
  if (r.changed && K.on()) await K.ping();
  res.status(200).json({ ok: true, changed: r.changed, data: r.made.data, kept: r.made.kept, gone: r.made.gone, exp: r.exp });
};
