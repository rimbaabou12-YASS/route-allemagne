// Enregistre / relit l'avancement de Yassine (une seule personne). Aucune donnée personnelle : prénom absent, seulement niveau, jours, mots, documents.
const U = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const T = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const KEY = 'yassine:state';
async function redis(cmd) {
  const r = await fetch(U, { method: 'POST', headers: { Authorization: 'Bearer ' + T }, body: JSON.stringify(cmd) });
  return (await r.json()).result;
}
const isDate = (x) => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x);
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!U || !T) return res.status(500).json({ error: 'base de données non connectée' });
  try {
    if (req.method === 'GET') {
      const v = await redis(['GET', KEY]);
      return res.status(200).json({ state: v ? JSON.parse(v) : null });
    }
    if (req.method === 'POST') {
      const b = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      if (!b || typeof b !== 'object') return res.status(400).json({ error: 'invalide' });
      const days = Array.isArray(b.days) ? b.days.filter(isDate).slice(-1000) : [];
      const docs = Array.isArray(b.docs) && b.docs.length === 6 ? b.docs.map(Boolean) : [false, false, false, false, false, false];
      const words = Array.isArray(b.words) ? b.words.filter((w) => typeof w === 'string' && w.length <= 40).slice(0, 100) : [];
      const state = {
        welcomed: !!b.welcomed,
        lvl: Math.max(0, Math.min(3, parseInt(b.lvl, 10) || 0)),
        days, since: Math.max(0, parseInt(b.since, 10) || 0),
        pstart: isDate(b.pstart) ? b.pstart : new Date().toISOString().slice(0, 10),
        docs, words, updated: Date.now(),
      };
      await redis(['SET', KEY, JSON.stringify(state)]);
      return res.status(200).json({ ok: true });
    }
    return res.status(405).json({ error: 'méthode' });
  } catch (e) {
    return res.status(500).json({ error: 'erreur' });
  }
};
