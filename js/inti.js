/* inti.js — utilitas, ikon, klien API, lapisan data SWR, komponen UI. */
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const e = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const rp = n => (n < 0 ? '-' : '') + 'Rp ' + Math.abs(Math.round(n || 0)).toLocaleString('id-ID');
const ringkas = n => Math.abs(n) >= 1e6 ? 'Rp ' + (n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' Jt' : rp(n);
const tgl = t => t ? `${+String(t).slice(8, 10)} ${BLN[+String(t).slice(5, 7) - 1].slice(0, 3)} ${String(t).slice(0, 4)}` : '-';
const periodeLabel = p => BLN[+p.slice(5) - 1] + ' ' + p.slice(0, 4);
const WRN = { Merah: '#dc2626', Jingga: '#f97316', Kuning: '#facc15', Hijau: '#16a34a', Tosca: '#14b8a6', Biru: '#2152e0', Ungu: '#6d28d9', 'Merah Muda': '#ec4899', Cokelat: '#8b5a2b', Hitam: '#111827' };
const CAT = ['#2152E0', '#16A34A', '#6D28D9', '#F97316', '#0E7F96', '#DC2626'];
const PATHS = {
  rumah: 'M3 11l9-8 9 8M5 10v11h5v-6h4v6h5V10', orang: 'M9 11a4 4 0 100-8 4 4 0 000 8zM2 21v-1a6 6 0 0114 0v1M17 11a3 3 0 100-6M22 20a5 5 0 00-4-5',
  uang: 'M3 6h18v12H3zM12 14a2 2 0 100-4 2 2 0 000 4zM6 9v.1M18 15v.1', dompet: 'M4 7h15a1 1 0 011 1v11H4a1 1 0 01-1-1V6a2 2 0 012-2h12v3M16 13h1', surat: 'M6 3h9l4 4v14H6zM9 11h7M9 15h7M9 7h3',
  toa: 'M3 11v3l13 5V6L3 11zM19 9a4 4 0 010 6M6 15v5h4v-4', tim: 'M12 8a3 3 0 100-6 3 3 0 000 6zM5 22v-4a4 4 0 014-4h6a4 4 0 014 4v4M4 12a2.5 2.5 0 100-.1M20 12a2.5 2.5 0 100-.1',
  atur: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19 13l2 1-2 4-2-1-2 1v3h-6v-3l-2-1-2 1-2-4 2-1v-2L3 9l2-4 2 1 2-1V2h6v3l2 1 2-1 2 4-2 2z', keluar: 'M9 4H4v16h5M15 8l4 4-4 4M19 12H9',
  cetak: 'M7 8V3h10v5M7 17H4v-8h16v8h-3M7 14h10v7H7z', piala: 'M8 4h8v6a4 4 0 01-8 0zM8 6H4a4 4 0 004 5M16 6h4a4 4 0 01-4 5M12 14v4M8 21h8M9 18h6',
  persen: 'M19 5L5 19M7 9a2 2 0 100-4 2 2 0 000 4zM17 19a2 2 0 100-4 2 2 0 000 4z', cek: 'M12 22a10 10 0 100-20 10 10 0 000 20zM8 12l3 3 5-6', garis: 'M4 6h16M4 12h16M4 18h16'
};
const ikon = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${PATHS[n]}"/></svg>`;
const OMBAK = '<svg class="ombak" viewBox="0 0 220 60" preserveAspectRatio="none" height="60" aria-hidden="true"><path d="M0 30C45 5 80 55 130 38S195 8 220 22v38H0z" fill="#6D28D9" opacity=".75"/><path d="M0 45C55 25 95 62 150 48s55-8 70-4v16H0z" fill="#2152E0"/></svg>';

const Sesi = {
  get token() { return this.ambil('erte_token') || ''; },
  ambil(k) { try { return sessionStorage.getItem(k); } catch (x) { return this['_' + k]; } },
  taruh(k, v) { this['_' + k] = v; try { v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch (x) { } },
  boot: null
};

const API = {
  get demo() { return !CONFIG.GAS_URL; },
  aktif: 0,
  bilah(d) { this.aktif += d; $('#bilah').classList.toggle('jalan', this.aktif > 0); },
  async kirim(action, payload = {}, { diam, coba = 0, baca } = {}) {
    const req = { action, token: Sesi.token, payload };
    if (!diam) this.bilah(1);
    try {
      let res;
      if (this.demo) res = await (await muatDemo()).panggil(req);
      else {
        const ctrl = new AbortController(), t = setTimeout(() => ctrl.abort(), 45000);
        try {
          const r = await fetch(CONFIG.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req), signal: ctrl.signal });
          res = await r.json();
        } catch (x) {
          if (baca && coba < 2) { await new Promise(ok => setTimeout(ok, 700)); return await this.kirim(action, payload, { diam, baca, coba: coba + 1 }); }
          throw new Error('Tidak dapat terhubung ke server. Periksa koneksi. Bila tadi menyimpan, cek datanya sebelum mengulang.');
        } finally { clearTimeout(t); }
      }
      if (!res.ok && res.error.code === 'SERVER_BUSY' && coba < 2) { await new Promise(ok => setTimeout(ok, 900)); return await this.kirim(action, payload, { diam, baca, coba: coba + 1 }); }
      if (res.tokenBaru) Sesi.taruh('erte_token', res.tokenBaru);
      if (!res.ok) { const err = new Error(res.error.message); err.code = res.error.code; if (err.code === 'AUTH_REQUIRED') keluar(); throw err; }
      return res;
    } finally { if (!diam) this.bilah(-1); }
  }
};

/* Baca: cache seketika lalu segarkan di latar; baca pada tik yang sama digabung jadi 1 batch. */
const Data = {
  c: new Map(), jalan: new Map(), antre: null, epoch: 0,
  k: (a, p) => a + '|' + JSON.stringify(p || {}),
  ambil(a, p = {}) {
    const k = this.k(a, p), x = this.c.get(k);
    if (x) { if (Date.now() - x.t > 30000) this.jaringan(a, p, k, true).catch(() => { }); return Promise.resolve(x.d); }
    return this.jaringan(a, p, k, false);
  },
  jaringan(a, p, k, latar) {
    if (this.jalan.has(k)) return this.jalan.get(k);
    const ep = this.epoch;
    const pr = new Promise((ok, gagal) => {
      if (!this.antre) { this.antre = []; setTimeout(() => this.kirimAntre(), 0); }
      this.antre.push({ a, p, ok, gagal, latar });
    }).then(d => {
      if (ep === this.epoch) { const lama = this.c.get(k); this.c.set(k, { d, t: Date.now() }); this.simpan(); if (latar && lama && JSON.stringify(lama.d) !== JSON.stringify(d)) Router.segarkan(); }
      return d;
    }).finally(() => this.jalan.delete(k));
    this.jalan.set(k, pr); return pr;
  },
  async kirimAntre() {
    const q = this.antre; this.antre = null;
    while (q.length) {
      const paket = q.splice(0, 10), diam = paket.every(j => j.latar);
      try {
        if (paket.length === 1) paket[0].ok((await API.kirim(paket[0].a, paket[0].p, { diam, baca: true })).data);
        else (await API.kirim('batch', { calls: paket.map(j => ({ action: j.a, payload: j.p })) }, { diam, baca: true })).data.forEach((r, i) => {
          if (r.ok) paket[i].ok(r.data); else { if (r.error.code === 'AUTH_REQUIRED') keluar(); paket[i].gagal(new Error(r.error.message)); }
        });
      } catch (x) { paket.forEach(j => j.gagal(x)); }
    }
  },
  /* Tulis + muat ulang dalam SATU permintaan (_sesudah). */
  async tulis(a, p, sesudah = []) {
    const res = await API.kirim(a, sesudah.length ? { ...p, _sesudah: sesudah } : p);
    this.hapus();
    (res.sesudah || []).forEach((r, i) => { if (r.ok) this.c.set(this.k(...sesudah[i]), { d: r.data, t: Date.now() }); });
    this.simpan();
    return res.data;
  },
  /* F5 tidak mulai dari nol: disimpan per tab, dipulihkan sebagai basi lalu disegarkan di latar. */
  simpan() { clearTimeout(this.ts); this.ts = setTimeout(() => this.tulisSesi(), 200); },
  tulisSesi() { Sesi.taruh('erte_data', JSON.stringify([...this.c].filter(([k]) => !/^(kas\.pdf|kas\.nota|iuran\.(qris|bukti)|lapor\.foto|surat\.pdf)\|/.test(k)).slice(-20))); },
  pulih() { try { JSON.parse(Sesi.ambil('erte_data') || '[]').forEach(([k, x]) => this.c.set(k, { d: x.d, t: 0 })); } catch (err) { } },
  hapus() { this.epoch++; this.c.clear(); this.jalan.clear(); clearTimeout(this.ts); Sesi.taruh('erte_data', null); }
};

/* ---------- komponen ---------- */
function toast(pesan, galat) { const d = document.createElement('div'); d.textContent = pesan; if (galat) d.className = 'g'; $('#toast').replaceChildren(d); clearTimeout(toast.t); toast.t = setTimeout(() => d.remove(), galat ? 5000 : 2600); }
function dialog(judul, isi, pasang) {
  const asal = document.activeElement;
  $('#lapis').innerHTML = `<div class="tirai"><div class="dialog" role="dialog" aria-modal="true" aria-label="${e(judul)}"><h2>${e(judul)}</h2>${isi}</div></div>`;
  const t = $('#lapis .tirai');
  const tutup = () => { $('#lapis').innerHTML = ''; removeEventListener('keydown', esc); asal?.focus?.(); };
  const esc = ev => ev.key === 'Escape' && tutup();
  addEventListener('keydown', esc);
  t.addEventListener('click', ev => { if (ev.target === t || ev.target.closest('[data-tutup]')) tutup(); });
  pasang?.(t, tutup);
  $('input,select,textarea,button', t)?.focus();
  return tutup;
}
function isian(f) {
  const a = `name="${f.n}" ${f.req ? 'required' : ''}`;
  let c;
  if (f.t === 'select') c = `<select ${a}>${f.o.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${e(v)}" ${v === f.v ? 'selected' : ''}>${e(l)}</option>`; }).join('')}</select>`;
  else if (f.t === 'area') c = `<textarea ${a} rows="3" maxlength="${f.max || 500}">${e(f.v)}</textarea>`;
  else if (f.t === 'gambar') c = `<input ${a} type="file" accept="image/jpeg,image/png">`;
  else if (f.t === 'warna') return `<div class="f"><span>${e(f.l)}</span><div class="warna-pilih">${Object.entries(WRN).map(([n, h]) => `<label><input type="radio" name="${f.n}" value="${n}" required><i style="background:${h}"></i>${n}</label>`).join('')}</div></div>`;
  else c = `<input ${a} type="${f.t || 'text'}" value="${e(f.v)}" ${f.ex || ''}>`;
  return `<label class="f">${e(f.l)}${c}${f.h ? `<small>${e(f.h)}</small>` : ''}</label>`;
}
/* Form dalam dialog. kirim(nilai) harus mengembalikan Promise; galat tampil di dalam form. */
function formulir(judul, fields, label, kirim, atas = '') {
  dialog(judul, `${atas}<form>${fields.map(isian).join('')}<div class="galat" role="alert"></div><div class="aksi"><button type="button" class="btn" data-tutup>Batal</button><button class="btn utm">${e(label)}</button></div></form>`, (t, tutup) => {
    const form = $('form', t);
    form.addEventListener('submit', async ev => {
      ev.preventDefault();
      const b = $('button.utm', form), v = Object.fromEntries(new FormData(form));
      b.disabled = true; $('.galat', form).textContent = '';
      try {
        for (const f of fields.filter(f => f.t === 'gambar')) v[f.n] = v[f.n]?.size ? await kompres(v[f.n]) : '';
        const r = await kirim(v); if (r !== false) tutup();
      } catch (x) { $('.galat', form).textContent = x.message; }
      b.disabled = false;
    });
  });
}
function kompres(file) {
  return new Promise((ok, gagal) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      let skala = Math.min(1, 1280 / Math.max(img.width, img.height)), q = .82, out;
      const c = document.createElement('canvas');
      do { c.width = img.width * skala; c.height = img.height * skala; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); out = c.toDataURL('image/jpeg', q); q -= .12; if (q < .4) { q = .7; skala *= .75; } } while (out.length > 1400000);
      URL.revokeObjectURL(url); ok(out);
    };
    img.onerror = () => gagal(new Error('Gambar tidak dapat dibaca. Pakai JPG atau PNG.'));
    img.src = url;
  });
}
function unduh(dataUrl, nama) {
  const [h, b] = dataUrl.split(','), tipe = h.slice(5).split(';')[0], bytes = Uint8Array.from(atob(b), c => c.charCodeAt(0));
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([bytes], { type: tipe }));
  a.download = nama + (tipe === 'application/pdf' ? '.pdf' : '.html'); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function lihatGambar(judul, data) { dialog(judul, `${data ? `<img class="pratinjau" alt="${e(judul)}" src="${e(data)}">` : '<p class="kosong">Tidak ada gambar.</p>'}<div class="aksi"><button class="btn" data-tutup>Tutup</button></div>`); }

const lencana = s => `<span class="lencana ${{ Lunas: 'l-hijau', Selesai: 'l-hijau', Disetujui: 'l-hijau', Aktif: 'l-hijau', 'Menunggu Verifikasi': 'l-oranye', Diproses: 'l-oranye', Draf: 'l-oranye', 'Belum Bayar': 'l-merah', Ditolak: 'l-merah', Baru: 'l-biru', Diajukan: 'l-biru' }[s] || ''}">${e(s)}</span>`;
const tabel = (kepala, baris, kosong = 'Belum ada data.') => baris.length ? `<div class="gulir"><table><thead><tr>${kepala.map(k => `<th>${k}</th>`).join('')}</tr></thead><tbody>${baris.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : `<p class="kosong">${kosong}</p>`;
function donat(data, tengah, sub, { format = ringkas, kecil, rata } = {}) {
  const total = data.reduce((a, d) => a + d.nilai, 0); let mulai = 25, ring = '';
  data.forEach((d, i) => {
    const p = total ? d.nilai / total * 100 : 0; if (!p) return;
    ring += `<circle r="15.9155" cx="21" cy="21" fill="none" stroke="${CAT[i % 6]}" stroke-width="9" stroke-dasharray="${Math.max(0, p - .5)} ${100 - Math.max(0, p - .5)}" stroke-dashoffset="${mulai}"/>`;
    if (!rata && p >= 7) { const a = ((25 - mulai + p / 2) / 100) * 2 * Math.PI - Math.PI / 2; ring += `<text x="${21 + 15.9 * Math.cos(a)}" y="${22 + 15.9 * Math.sin(a)}" text-anchor="middle" style="font-size:2.6px;fill:#fff">${p.toFixed(0)}%</text>`; }
    mulai -= p;
  });
  return `<div class="donat ${kecil ? 'kcl' : ''}"><svg viewBox="0 0 42 42" role="img" aria-label="${e(sub)} ${e(tengah)}">${total ? ring : '<circle r="15.9155" cx="21" cy="21" fill="none" stroke="#e8ebf6" stroke-width="9"/>'}<text x="21" y="21.5" text-anchor="middle" style="font-size:${String(tengah).length > 8 ? 3.4 : 4.6}px">${e(tengah)}</text><text x="21" y="25.5" text-anchor="middle" style="font-size:2.4px">${e(sub)}</text></svg>
  <ul class="legenda">${data.map((d, i) => `<li><i style="background:${CAT[i % 6]}"></i><span>${e(d.label)}${rata ? '' : `<small>${format(d.nilai)} (${total ? (d.nilai / total * 100).toFixed(1) : 0}%)</small>`}</span><b>${rata ? d.nilai + '%' : ''}</b></li>`).join('')}</ul></div>`;
}
function batang(data) {
  const maks = Math.max(1, ...data.map(d => d.nilai)), atas = Math.ceil(maks / 5e6) * 5e6, w = 330, h = 205;
  let s = '';
  for (let i = 0; i <= 4; i++) { const y = 170 - i * 36; s += `<line x1="34" x2="${w}" y1="${y}" y2="${y}" stroke="#e8ebf6"/><text x="30" y="${y + 4}" text-anchor="end">${(atas * i / 4 / 1e6).toLocaleString('id-ID')}</text>`; }
  data.forEach((d, i) => { const x = 48 + i * 57, t = d.nilai / atas * 144; s += `<rect x="${x}" y="${170 - t}" width="28" height="${t}" rx="3" fill="${CAT[i % 5]}"><title>${periodeLabel(d.periode)}: ${rp(d.nilai)}</title></rect><text x="${x + 14}" y="${164 - t}" text-anchor="middle" font-weight="600">${(d.nilai / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 })}</text><text x="${x + 14}" y="188" text-anchor="middle">${BLN[+d.periode.slice(5) - 1].slice(0, 3)}</text>`; });
  return `<svg class="batang" viewBox="0 0 ${w} ${h}" role="img" aria-label="Pemasukan per bulan dalam juta rupiah"><text x="0" y="12">Juta Rp</text>${s}</svg>`;
}
function sparkline(v) {
  const min = Math.min(...v), r = Math.max(...v) - min || 1, turun = v.at(-1) < v.at(-2);
  return `<svg width="90" height="24" viewBox="0 0 90 24" role="img" aria-label="Tren 6 bulan ${turun ? 'turun' : 'naik atau tetap'}"><polyline fill="none" stroke="${turun ? '#dc2626' : '#16a34a'}" stroke-width="1.8" points="${v.map((x, i) => `${2 + i * 17.2},${21 - (x - min) / r * 18}`).join(' ')}"/></svg>`;
}

/* ---------- mode demo dimuat hanya bila GAS_URL kosong ---------- */
let demoPr;
function muatDemo() {
  return demoPr || (demoPr = ['js/qr.js', 'js/logika.js', 'js/demo.js'].reduce((p, src) => p.then(() => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src + '?v=1.0.0'; s.onload = ok; s.onerror = no; document.head.append(s); })), Promise.resolve()).then(() => window.DEMO));
}
