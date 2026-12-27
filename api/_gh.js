// قراءة games.json من مستودع GitHub وحفظه. النتيجة إما {ok:true,...} أو {ok:false, why} وwhy من MSG.
const MSG = {
  conf: 'أضف GITHUB_TOKEN و GITHUB_REPO (بصيغة اسمك/المستودع) في Vercel ثم أعد النشر (Redeploy).',
  token: 'مفتاح GitHub (GITHUB_TOKEN) انتهت مدته أو غير صحيح. أنشئ مفتاحًا جديدًا في GitHub وضعه في إعدادات Vercel مكان القديم، ثم اضغط Redeploy.',
  perm: 'مفتاح GitHub يعمل لكنه لا يملك صلاحية التعديل، أو اسم المستودع غير صحيح. أعطه صلاحية Contents: Read and write لمستودع المتجر.',
  limit: 'GitHub أوقف الطلبات مؤقتًا لكثرتها. انتظر قليلًا ثم أعد المحاولة.',
  conflict: 'تغيّر ملف المتجر أثناء الحفظ أكثر من مرة. أعد المحاولة.',
  github: 'تعذر الاتصال بـ GitHub. أعد المحاولة بعد قليل.',
  file: 'ملف games.json في GitHub غير صالح، فلم يتغير شيء.'
};
const conf = () => {
  const token = process.env.GITHUB_TOKEN, repo = process.env.GITHUB_REPO;
  if (!token || !repo || !/^[\w.-]+\/[\w.-]+$/.test(repo)) return null;
  return { url: `https://api.github.com/repos/${repo}/contents/games.json`, h: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'kids-store-admin', 'X-GitHub-Api-Version': '2022-11-28' } };
};
const why = (r) => r.status === 401 ? 'token' : r.status === 429 || (r.status === 403 && r.headers.get('x-ratelimit-remaining') === '0') ? 'limit' : r.status === 403 || r.status === 404 ? 'perm' : 'github';

async function read() {
  const c = conf(); if (!c) return { ok: false, why: 'conf' };
  try {
    const r = await fetch(c.url, { headers: c.h, cache: 'no-store', signal: AbortSignal.timeout(9000) });
    if (!r.ok) return { ok: false, why: why(r) };
    const j = await r.json();
    let data = null; try { data = JSON.parse(Buffer.from(String(j.content || ''), 'base64').toString('utf8')); } catch (e) {}
    if (!data || typeof data !== 'object' || !data.site || !Array.isArray(data.games) || (data.apps != null && !Array.isArray(data.apps))) return { ok: false, why: 'file' };
    return { ok: true, sha: j.sha, data, exp: r.headers.get('github-authentication-token-expiration') || '' };
  } catch (e) { return { ok: false, why: 'github' }; }
}
async function write(data, sha, message) {
  const c = conf(); if (!c) return { ok: false, why: 'conf' };
  try {
    const r = await fetch(c.url, { method: 'PUT', signal: AbortSignal.timeout(15000), headers: { ...c.h, 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, content: Buffer.from(JSON.stringify(data, null, 2)).toString('base64'), sha }) });
    if (r.status === 409 || r.status === 422) return { ok: false, why: 'conflict' };
    return r.ok ? { ok: true } : { ok: false, why: why(r) };
  } catch (e) { return { ok: false, why: 'github' }; }
}
/* يقرأ ثم يغيّر ثم يحفظ. إن حفظ غيرنا في اللحظة نفسها يعيد الحساب على النسخة الجديدة. make تعيد {data} أو {stop} */
async function update(message, make, have) {
  for (let i = 0; i < 4; i++) {
    if (i) await new Promise((r) => setTimeout(r, 400 * i));
    const cur = !i && have ? have : await read(); if (!cur.ok) return cur;
    const m = await make(cur.data);
    if (m.stop) return { ok: false, why: 'stop', stop: m.stop, exp: cur.exp };
    if (JSON.stringify(m.data) === JSON.stringify(cur.data)) return { ok: true, changed: false, made: m, exp: cur.exp };
    const w = await write(m.data, cur.sha, message);
    if (w.ok) return { ok: true, changed: true, made: m, exp: cur.exp };
    if (w.why !== 'conflict') return { ...w, exp: cur.exp };
  }
  return { ok: false, why: 'conflict' };
}
module.exports = { MSG, read, write, update };
