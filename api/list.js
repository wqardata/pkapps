// GET /api/list -> بيانات العرض الخفيفة لمتجر الألعاب /play وصفحة التشغيل /game (بلا الشعارات المحفوظة داخل games.json)
const store = require('./_store');
const { canonical } = require('./_net');
module.exports = (req, res) => {
  if (canonical(req, res, [])) return;
  let data = {};
  try { data = require('../games.json'); } catch (e) {}
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=300');
  res.status(200).json(store(data));
};
