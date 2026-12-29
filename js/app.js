/* app.js — masuk, kerangka, router, prefetch. */
'use strict';
const MENU_IKON = { beranda: 'rumah', warga: 'orang', iuran: 'uang', kas: 'dompet', surat: 'surat', lapor: 'toa', pengurus: 'tim', pengaturan: 'atur' };

const Router = {
  id: '', tahun: 0, bulan: 0, seq: 0,
  async tampil(diam) {
    if (!Sesi.boot) return;
    let id = location.hash.replace(/^#\//, '');
    if (!Sesi.boot.menu.some(m => m[0] === id)) id = 'beranda';
    if (Sesi.boot.me.wajib_ganti) id = 'pengaturan';
    const h = HAL[id], seq = ++this.seq, isi = $('#isi');
    if (!isi) return;
    const baru = id !== this.id; this.id = id;
    if (baru) {
      $$('.menu a').forEach(a => a.classList.toggle('aktif', a.hash === '#/' + id));
      $('#judul').textContent = h.judul; $('#subjudul').textContent = h.sub(); $('#periode').hidden = !h.periode;
      $('.cangkang').classList.remove('buka'); scrollTo(0, 0);
    }
    const tunda = baru && !diam ? setTimeout(() => { if (seq === this.seq) isi.innerHTML = '<div class="rangka"></div><div class="rangka" style="height:240px"></div>'; }, 90) : 0;
    try {
      const data = await Promise.all(h.muat().map(([a, p]) => Data.ambil(a, p)));
      if (seq !== this.seq) return;
      isi.innerHTML = (Sesi.boot.me.wajib_ganti ? '<div class="peringatan"><b>Ganti PIN awal Anda</b> untuk membuka menu lain.</div>' : '') + h.gambar(...data);
      h.pasang?.(isi);
    } catch (x) {
      if (seq === this.seq && x.code !== 'AUTH_REQUIRED') isi.innerHTML = `<div class="kartu kosong"><p>${e(x.message)}</p><button class="btn utm" data-a="ulang">Coba lagi</button></div>`;
    } finally { clearTimeout(tunda); }
  },
  segarkan() { clearTimeout(this.t); this.t = setTimeout(() => this.tampil(true), 0); }
};

async function muatBoot() {
  Sesi.boot = (await API.kirim('auth.boot', {}, { baca: true })).data;
  Sesi.taruh('erte_boot', JSON.stringify(Sesi.boot));
}
function keluar() {
  if (!Sesi.token && !Sesi.boot) return;
  Sesi.taruh('erte_token', null); Sesi.taruh('erte_boot', null); Sesi.taruh('erte_tahun', null); Sesi.taruh('erte_bulan', null); Router.tahun = Router.bulan = 0; Sesi.boot = null; Data.hapus(); Router.id = ''; $('#lapis').innerHTML = '';
  Object.values(HAL).forEach(h => delete h.d); Object.keys(Daftar).forEach(k => typeof Daftar[k] === 'object' && delete Daftar[k]);
  location.hash = ''; halamanMasuk();
}

function gambarCangkang() {
  const b = Sesi.boot, [y, m] = b.hariIni.split('-').map(Number);
  Router.tahun = Router.tahun || +Sesi.ambil('erte_tahun') || y; Router.bulan = Router.bulan || +Sesi.ambil('erte_bulan') || m; Router.id = '';
  document.title = b.info.nama_app + ' — Smart RT';
  $('#app').innerHTML = `<div class="cangkang">
  <aside class="samping"><div class="logo">${ikon('rumah')}<span>ERTE'TIGA<em>SQUAD</em></span></div>
    <nav class="menu" aria-label="Menu utama">${b.menu.map(([id, l]) => `<a href="#/${id}">${ikon(MENU_IKON[id])}${e(l)}</a>`).join('')}<button data-a="keluar">${ikon('keluar')}Keluar</button></nav>
    <div class="kutipan">${ikon('piala')}<div>“${e(b.info.kutipan)}”</div></div>${OMBAK}</aside>
  <div class="tabir" data-a="tabir"></div>
  <main class="utama"><header class="kepala">
    <button class="tbl-ikon burger" data-a="menu" aria-label="Buka menu">${ikon('garis')}</button>
    <div class="judul"><h1 id="judul"></h1><p id="subjudul"></p></div>
    <div id="periode" style="display:flex;gap:8px">
      <label class="pilih"><span>Tahun</span><select data-per="tahun">${b.tahun.map(t => `<option ${+t === Router.tahun ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <label class="pilih"><span>Bulan</span><select data-per="bulan">${BLN.map((n, i) => `<option value="${i + 1}" ${i + 1 === Router.bulan ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
    <button class="tbl-ikon" data-a="cetak" aria-label="Cetak halaman">${ikon('cetak')}</button></header>
    ${API.demo ? '<div class="peringatan">Mode demo: semua nama dan angka adalah data contoh fiktif, tersimpan hanya di browser ini. <button class="btn kecil" data-a="reset-demo">Reset data demo</button></div>' : ''}
    <div id="isi"></div></main></div>`;
  /* ambil lebih dulu saat browser senggang: menu yang paling sering dibuka */
  (window.requestIdleCallback || setTimeout)(() => prefetch(b.menu.slice(0, 4).map(x => x[0])));
}
function prefetch(ids) {
  if (!Sesi.boot || Sesi.boot.me.wajib_ganti) return;
  ids.forEach(id => HAL[id]?.muat().forEach(([a, p]) => Data.ambil(a, p).catch(() => { })));
}

function halamanMasuk() {
  if (location.hash.startsWith('#verifikasi')) return halamanVerifikasi(location.hash.split('=')[1] || '');
  document.title = "Masuk — ERTE'TIGA SQUAD";
  $('#app').innerHTML = `<div class="masuk-hal"><div class="masuk-kiri"><div class="logo" style="padding:0">${ikon('rumah')}<span>ERTE'TIGA<em>SQUAD</em></span></div><h1>Portal warga & pengurus RT</h1><p class="panjang">Kelola iuran, pantau kas secara transparan, ajukan surat pengantar dari HP, dan laporkan kondisi lingkungan.</p><p class="panjang">“Gotong royong dan transparansi adalah kunci kerukunan.”</p>${OMBAK}</div>
  <div class="masuk-kanan"><div class="kartu"><h2 style="text-transform:none;font-size:20px">Masuk akun</h2><form id="fm">
    ${isian({ n: 'kode', l: 'Kode rumah / akun', req: 1, ex: 'autocomplete="username" placeholder="Contoh: A-04" autocapitalize="characters"' })}
    ${isian({ n: 'warna', l: 'Warna kesukaan', t: 'warna' })}
    ${isian({ n: 'pin', l: 'PIN 6 digit', t: 'password', req: 1, ex: 'autocomplete="current-password" inputmode="numeric" maxlength="6" pattern="\\d{6}"' })}
    <div class="galat" role="alert"></div><button class="btn utm" style="width:100%">Masuk</button></form>
    <p><small>Lupa PIN? Hubungi Admin IT RT.</small><br><a href="#verifikasi">Cek keaslian surat</a></p>
    ${API.demo ? `<div class="demo"><b>Mode demo</b> — pilih peran (warna Biru, PIN 135790):<br>${[['A-04', 'Warga'], ['BENDAHARA', 'Bendahara'], ['SEKRETARIS', 'Sekretaris'], ['KETUA', 'Ketua RT'], ['ADMIN', 'Admin IT']].map(([k, l]) => `<button type="button" class="btn kecil" data-demo="${k}">${l}</button>`).join('')}</div>` : ''}</div></div></div>`;
  const f = $('#fm');
  $$('[data-demo]').forEach(b => b.addEventListener('click', () => { f.kode.value = b.dataset.demo; f.querySelector('[value=Biru]').checked = true; f.pin.value = '135790'; f.requestSubmit(); }));
  f.addEventListener('submit', async ev => {
    ev.preventDefault();
    const tombol = $('button.utm', f); tombol.disabled = true; tombol.textContent = 'Memeriksa…'; $('.galat', f).textContent = '';
    try {
      Sesi.taruh('erte_token', null); Data.hapus();
      const now = new Date(), per = { tahun: now.getFullYear(), bulan: now.getMonth() + 1 };
      const sesudah = [['auth.boot', {}], ['dash.data', per]];
      const res = await API.kirim('auth.login', { ...Object.fromEntries(new FormData(f)), _sesudah: sesudah });
      Sesi.taruh('erte_token', res.data.token);
      (res.sesudah || []).forEach((r, i) => r.ok && Data.c.set(Data.k(...sesudah[i]), { d: r.data, t: Date.now() }));
      if (res.sesudah?.[0].ok) { Sesi.boot = res.sesudah[0].data; Sesi.taruh('erte_boot', JSON.stringify(Sesi.boot)); } else await muatBoot();
      Router.tahun = Router.bulan = 0; history.replaceState(null, '', '#/beranda'); gambarCangkang(); Router.tampil();
    } catch (x) { $('.galat', f).textContent = x.message; tombol.disabled = false; tombol.textContent = 'Masuk'; }
  });
}

function halamanVerifikasi(kode) {
  document.title = 'Verifikasi surat';
  $('#app').innerHTML = `<div class="masuk-kanan" style="min-height:100vh"><div class="kartu"><h2>Verifikasi keaslian surat RT</h2><form id="fv">${isian({ n: 'kode', l: 'Kode verifikasi', v: kode, req: 1 })}<button class="btn utm" style="width:100%">Periksa</button></form><div id="hasil" aria-live="polite"></div><p><a href="#">← Masuk portal</a></p></div></div>`;
  const periksa = async k => {
    $('#hasil').innerHTML = '<div class="rangka"></div>';
    try {
      const d = (await API.kirim('surat.verifikasi', { kode: k }, { baca: true })).data;
      $('#hasil').innerHTML = d.sah ? `<h3 class="masuk-t">✔ Surat terverifikasi</h3>${tabel(['Keterangan', 'Isi'], [['Nomor', e(d.nomor)], ['Jenis', e(d.jenis)], ['Terbit', tgl(d.tanggal)], ['Penerbit', `RT ${e(d.rt)} / RW ${e(d.rw)}`]])}<p><small>Data pribadi tidak ditampilkan. Ini bukan tanda tangan elektronik tersertifikasi.</small></p>` : '<h3 class="keluar-t">✖ Kode tidak ditemukan</h3><p>Kode tidak cocok dengan arsip surat resmi. Hubungi pengurus RT.</p>';
    } catch (x) { $('#hasil').innerHTML = `<p class="galat">${e(x.message)}</p>`; }
  };
  $('#fv').addEventListener('submit', ev => { ev.preventDefault(); periksa(ev.target.kode.value.trim()); });
  if (kode) periksa(kode);
}

/* ---------- satu set pendengar untuk seluruh aplikasi ---------- */
document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-a]'); if (!b) return;
  const a = b.dataset.a;
  if (a === 'keluar') return keluar();
  if (a === 'menu') return $('.cangkang').classList.add('buka');
  if (a === 'tabir') return $('.cangkang').classList.remove('buka');
  if (a === 'cetak') return print();
  if (a === 'ulang') return Router.tampil();
  if (a === 'reset-demo') { keluar(); return window.DEMO?.reset(); }
  if (a === 'hal') { Daftar[b.dataset.id].hal += +b.dataset.n; return Daftar.ulang(b.dataset.id); }
  HAL[Router.id]?.aksi?.[a]?.(b);
});
document.addEventListener('input', ev => { const id = ev.target.dataset?.cari; if (id) { Daftar[id].q = ev.target.value; Daftar[id].hal = 0; Daftar.ulang(id); } });
document.addEventListener('change', ev => {
  const d = ev.target.dataset || {};
  if (d.per) { Router[d.per] = +ev.target.value; Sesi.taruh('erte_' + d.per, ev.target.value); Router.id = ''; Router.tampil(); }
  if (d.ubah) HAL[Router.id].ubah[d.ubah](ev.target.value);
});
['pointerover', 'focusin'].forEach(n => document.addEventListener(n, ev => { const a = ev.target.closest?.('.menu a'); if (a) prefetch([a.hash.slice(2)]); }, { passive: true }));
addEventListener('hashchange', () => { if (location.hash.startsWith('#verifikasi') && !Sesi.boot) return halamanMasuk(); if (Sesi.boot) Router.tampil(); else halamanMasuk(); });

(async function mulai() {
  if (location.hash.startsWith('#verifikasi')) return halamanMasuk();
  if (!API.demo) { fetch(CONFIG.GAS_URL + '?w=1', { mode: 'no-cors' }).catch(() => { }); if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js'); }
  const lama = Sesi.ambil('erte_boot');
  if (Sesi.token && lama) {           // muat ulang tab: tampilkan dulu, periksa di latar
    Sesi.boot = JSON.parse(lama); Data.pulih(); gambarCangkang(); Router.tampil();
    muatBoot().catch(() => { });
  } else halamanMasuk();
})();
