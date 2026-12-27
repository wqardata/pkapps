// GET /api/pic?id=<slug>&k=image|icon|shot&v=<بصمة> -> صورة عنصر رُفعت من لوحة التحكم وحُفظت داخل games.json
const { slug, canonical } = require('./_net');
const { DATA_IMG } = require('./_store');
module.exports = (req, res) => {
  if (canonical(req, res, ['id', 'k', 'v'])) return;
  let data = {};
  try { data = require('../games.json'); } catch (e) {}
  const { id, k } = req.query;
  const g = ['image', 'icon', 'shot'].includes(k) && [].concat(data.games || [], data.apps || []).find((x) => x && slug(x.url) === id && DATA_IMG.test(String(x[k] || '')));
  // الصورة تُقدَّم من نطاق المتجر: نمنع أي سكربت داخلها (SVG) من العمل كأنه جزء من الموقع
  res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox");
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (!g) return res.status(404).end();
  const m = String(g[k]).match(DATA_IMG);
  res.setHeader('Content-Type', m[1]);
  res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800');
  res.status(200).send(Buffer.from(m[2], 'base64'));
};
