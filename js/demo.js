/* demo.js — adaptor peramban: logika yang SAMA dengan server, data contoh di memori browser. Bukan untuk data asli. */
(() => {
  const KUNCI = 'erte_demo_v1';
  let db, berkas = {};
  const hash = s => { let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { a = (a * 33) ^ s.charCodeAt(i); b = (b * 31) ^ s.charCodeAt(i); } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
  const simpan = () => { try { localStorage.setItem(KUNCI, JSON.stringify({ db, berkas })); } catch (x) { } };
  const env = {
    db: {
      all: t => db[t], get: (t, id) => db[t].find(r => r[SKEMA[t][0]] === id) || null,
      insert: (t, rows) => db[t].push(...rows), update: (t, id, p) => Object.assign(env.db.get(t, id), p)
    },
    now: () => new Date(), tanggal: d => new Date(d.getTime() + 7 * 36e5).toISOString().slice(0, 10),
    uuid: () => crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx'.replace(/x/g, () => (Math.random() * 16 | 0).toString(16)),
    hash: (s, salt) => hash(salt + s), sign: s => hash('demo' + s),
    b64e: s => btoa(unescape(encodeURIComponent(s))), b64d: s => decodeURIComponent(escape(atob(s))),
    simpanBerkas: (j, n, data) => { const id = j + '-' + env.uuid(); berkas[id] = data; return id; },
    ambilBerkas: id => berkas[id] || '',
    pdf: (html, nama) => ({ mime: 'text/html', nama, data: 'data:text/html;charset=utf-8;base64,' + env.b64e(html) }),
    qr: t => { const q = qrcode(0, 'M'); q.addData(t); q.make(); return q.createDataURL(4, 4); },
    tx: fn => fn()
  };
  ENV = env;
  try { const s = JSON.parse(localStorage.getItem(KUNCI)); if (s) ({ db, berkas } = s); } catch (x) { }
  if (!db) { db = Object.fromEntries(Object.keys(SKEMA).map(t => [t, []])); isiContoh_(() => ({ warna: 'Biru', pin: '135790' })); simpan(); }
  const satu = req => { const r = JSON.parse(JSON.stringify(tangani_(req))); delete r.simpan; return r; };
  window.DEMO = {
    async panggil(req) {
      await new Promise(ok => setTimeout(ok, 40));
      req = JSON.parse(JSON.stringify(req));
      if (req.action === 'batch') return { ok: true, data: req.payload.calls.map(c => satu({ action: c.action, token: req.token, payload: c.payload })) };
      const sesudah = req.payload._sesudah; delete req.payload._sesudah;
      const res = satu(req);
      if (res.ok && sesudah) res.sesudah = sesudah.map(c => satu({ action: c[0], token: res.tokenBaru || res.data?.token || req.token, payload: c[1] }));
      simpan();
      return res;
    },
    reset() { try { localStorage.removeItem(KUNCI); } catch (x) { } location.reload(); }
  };
})();
