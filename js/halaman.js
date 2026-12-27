/* halaman.js — tiap halaman: muat(periode) = data yang dibutuhkan, gambar(data...) = HTML, aksi = tombol. */
'use strict';
const HAL = {};
const peran = () => Sesi.boot.me.peran;
const P = () => ({ tahun: Router.tahun, bulan: Router.bulan });
/* kirim aksi tulis, muat ulang data halaman ini dalam permintaan yang sama, lalu gambar ulang */
async function simpanDan(aksi, payload, pesan = 'Tersimpan') {
  const r = await Data.tulis(aksi, payload, HAL[Router.id].muat());
  toast(pesan); Router.segarkan(); return r;
}
const coba = fn => Promise.resolve().then(fn).catch(x => toast(x.message, true));
const konfirmasi = (judul, teks, label, ya) => formulir(judul, [], label, ya, `<p>${e(teks)}</p>`);
const wa = (hp, teks) => `https://wa.me/${String(hp).replace(/\D/g, '').replace(/^0/, '62')}${teks ? '?text=' + encodeURIComponent(teks) : ''}`;
const stat = (c, ic, label, nilai, sub) => `<div class="s c${c}"><div class="bulat">${ikon(ic)}</div><div><small>${label}</small><b>${nilai}</b><span>${sub}</span></div></div>`;
const fmt1 = n => Number(n).toLocaleString('id-ID');
const beda = (n, fmt = fmt1) => !n ? 'sama dengan bulan lalu' : `${n > 0 ? '▲' : '▼'} ${fmt(Math.abs(n))} vs bulan lalu`;
const ILUSTRASI = '<svg width="86" height="78" viewBox="0 0 86 78" aria-hidden="true"><path d="M8 40L33 18l25 22v30H8z" fill="#DCE1FF"/><path d="M4 41L33 15l29 26" fill="none" stroke="#2152E0" stroke-width="5" stroke-linecap="round"/><rect x="26" y="50" width="14" height="20" rx="2" fill="#6D28D9"/><circle cx="68" cy="42" r="8" fill="#F59E0B"/><path d="M56 70a12 14 0 0124 0z" fill="#16A34A"/><path d="M2 71h82" stroke="#111A44" stroke-width="2"/></svg>';

HAL.beranda = {
  judul: 'Overview', sub: () => `Ringkasan administrasi RT ${Sesi.boot.info.rt} / RW ${Sesi.boot.info.rw}`, periode: true,
  muat: () => [['dash.data', P()]],
  gambar(d) {
    const png = `<div class="kartu motivasi"><div><h3>${e(d.pengumuman?.judul || 'Pengumuman')}</h3><p>${e(d.pengumuman?.isi || 'Belum ada pengumuman.')}</p><div class="bintang" aria-hidden="true">★★★★★</div></div>${ILUSTRASI}</div>`;
    const kaki = `<p class="kaki">Data diperbarui ${new Date(d.diperbarui).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })} &nbsp;|&nbsp; Sumber: ${API.demo ? 'Data contoh (mode demo)' : 'Google Sheets RT'}</p>`;
    if (d.admin) return `<div class="stat">${stat(1, 'orang', 'Total Akun', d.admin.total, 'terdaftar')}${stat(2, 'cek', 'Akun Aktif', d.admin.aktif, 'bisa masuk')}</div><div class="g2">${png}<div class="kartu"><h2>Akun per peran</h2>${tabel(['Peran', 'Jumlah'], d.admin.perPeran.map(x => [e(x.label), x.nilai]))}</div></div>${kaki}`;
    const k = d.kartu, total = d.alokasi.reduce((a, x) => a + x.nilai, 0), ds = k.saldo.lalu ? (k.saldo.nilai - k.saldo.lalu) / Math.abs(k.saldo.lalu) * 100 : 0;
    const panel3 = d.transaksi ? `<h2>${ikon('piala')} 5 transaksi kas terbaru</h2><ol class="peringkat">${d.transaksi.map((t, i) => `<li><span class="no">${i + 1}</span><span style="min-width:0"><b title="${e(t.keterangan)}">${e(t.keterangan)}</b><small>${tgl(t.tanggal)}</small></span><span class="${t.tipe === 'Masuk' ? 'masuk-t' : 'keluar-t'}">${t.tipe === 'Masuk' ? '+' : '-'}${ringkas(t.nominal)}</span></li>`).join('')}</ol>`
      : d.milik ? `<h2>Tagihan saya</h2>${d.milik.length ? `<ol class="peringkat">${d.milik.map((t, i) => `<li><span class="no">${i + 1}</span><span><b>${periodeLabel(t.periode)}</b><small>${rp(t.nominal)}</small></span>${lencana(t.status)}</li>`).join('')}</ol><p><a class="btn utm" href="#/iuran">Bayar iuran</a></p>` : '<p class="kosong">Tidak ada tunggakan. Terima kasih!</p>'}`
        : `<h2>Pengeluaran bulan ini</h2>${tabel(['Pos', 'Nominal'], d.alokasi.map(x => [x.label, rp(x.nilai)]))}`;
    return `<div class="stat">
      ${stat(1, 'orang', 'Total KK', k.kk.nilai, k.kk.baru ? `+${k.kk.baru} KK bulan ini` : 'tidak ada KK baru')}
      ${stat(2, 'cek', 'KK Lunas Iuran', k.lunas.nilai, `${fmt1(k.lunas.persen)}% kepatuhan · ${beda(k.lunas.selisih, x => x + ' KK')}`)}
      ${stat(3, 'dompet', 'Saldo Kas', ringkas(k.saldo.nilai), beda(Math.round(ds * 10) / 10, x => fmt1(x) + '%'))}
      ${stat(4, 'surat', 'Surat Diproses', k.surat.nilai, beda(k.surat.selisih))}
      ${stat(5, 'persen', 'Tingkat Tunggakan', fmt1(k.tunggakan.persen) + '%', beda(k.tunggakan.selisih, x => fmt1(x) + ' poin'))}</div>
    <div class="g3">
      <div class="kartu"><h2>Alokasi pengeluaran</h2>${donat(d.alokasi, ringkas(total), 'TOTAL')}</div>
      <div class="kartu"><h2>Pemasukan per bulan</h2>${batang(d.pemasukan)}</div>
      <div class="kartu">${panel3}</div></div>
    <div class="gbawah">
      <div class="kartu"><h2>Rekap iuran per blok</h2>${tabel(['Blok', 'Total KK', 'Lunas', 'Kepatuhan', 'Nominal masuk', 'Tren 6 bln'], d.blok.map(b => [`<b>Blok ${e(b.blok)}</b>`, b.total, b.lunas + ' KK', fmt1(b.persen) + '%', rp(b.nominal), b.tren.length > 1 ? sparkline(b.tren) : '-']))}</div>
      <div class="tumpuk"><div class="kartu"><h2>Kepatuhan iuran per blok</h2>${donat(d.blok.map(b => ({ label: 'Blok ' + b.blok, nilai: b.persen })), fmt1(d.persen) + '%', 'LUNAS', { kecil: 1, rata: 1 })}</div>${png}</div></div>${kaki}`;
  }
};

/* tabel dengan cari + halaman, tanpa memanggil server */
const Daftar = {
  set(id, kepala, baris) { this[id] = { kepala, baris, hal: 0, q: this[id]?.q || '' }; return `<div id="d-${id}">${this.isi(id)}</div>`; },
  isi(id) {
    const d = this[id], q = d.q.toLowerCase(), f = d.baris.filter(r => !q || r.cari.toLowerCase().includes(q)), n = Math.max(1, Math.ceil(f.length / 25));
    d.hal = Math.min(d.hal, n - 1);
    return tabel(d.kepala, f.slice(d.hal * 25, d.hal * 25 + 25).map(r => r.sel)) + (n > 1 ? `<div class="alat"><button class="btn kecil" data-a="hal" data-id="${id}" data-n="-1" ${d.hal ? '' : 'disabled'}>‹ Sebelumnya</button><span>Halaman ${d.hal + 1} / ${n} (${f.length} baris)</span><button class="btn kecil" data-a="hal" data-id="${id}" data-n="1" ${d.hal < n - 1 ? '' : 'disabled'}>Berikutnya ›</button></div>` : '');
  },
  kotak: id => `<input type="search" data-cari="${id}" value="${e(Daftar[id]?.q)}" placeholder="Cari nama / rumah…" aria-label="Cari">`,
  ulang(id) { $('#d-' + id).innerHTML = this.isi(id); }
};

HAL.warga = {
  judul: 'Warga & KK', sub: () => 'Kepala keluarga, status hunian, dan kontak darurat', tab: 'kk',
  muat: () => [['warga.list', {}]],
  gambar(d) {
    this.d = d;
    const sek = d.boleh;
    if (peran() === 'warga') return d.kk.map(k => `<div class="kartu"><h2>${e(k.kepala)} · ${e(k.rumah)}</h2><p>No. KK ${e(k.no_kk)} · ${e(k.status)} · ${k.jiwa} jiwa</p>${tabel(['Nama', 'NIK', 'Tgl lahir', 'No. HP'], k.anggota.map(a => [e(a.nama), e(a.nik), tgl(a.tgl_lahir), e(a.no_hp || '-')]))}</div>`).join('') || '<p class="kosong">Data KK belum ditautkan ke akun Anda.</p>';
    const darurat = !d.terbatas && this.tab === 'darurat';
    const baris = d.terbatas ? d.kk.map(k => ({ cari: k.kepala + k.rumah, sel: [e(k.kepala), e(k.rumah)] }))
      : darurat ? d.kk.flatMap(k => k.anggota.filter(a => a.kontak_darurat).map(a => ({ cari: a.nama + k.rumah, sel: [e(k.rumah), e(a.nama), e(a.kontak_darurat)] })))
        : d.kk.map(k => ({ cari: k.kepala + k.rumah + k.status, sel: [e(k.no_kk || '-'), `<b>${e(k.kepala)}</b>`, e(k.rumah), k.jiwa, e(k.status), e(k.no_hp || '-'), `<button class="btn kecil" data-a="anggota" data-id="${k.kk_id}">Anggota</button>${sek ? `<button class="btn kecil" data-a="kk" data-id="${k.kk_id}">Ubah</button>` : ''}`] }));
    const kepala = d.terbatas ? ['Kepala keluarga', 'Rumah'] : darurat ? ['Rumah', 'Warga', 'Kontak darurat'] : ['No. KK', 'Kepala keluarga', 'Rumah', 'Jiwa', 'Status', 'No. HP', 'Aksi'];
    const t = Daftar.set('warga', kepala, baris);
    return `<div class="alat">${d.terbatas ? '' : `<div class="tab"><button class="btn" data-a="tab" data-t="kk" aria-selected="${!darurat}">Daftar KK (${d.kk.length})</button><button class="btn" data-a="tab" data-t="darurat" aria-selected="${darurat}">Kontak darurat</button></div>`}${Daftar.kotak('warga')}${sek ? '<button class="btn utm kanan" data-a="kk">+ Tambah KK</button>' : ''}</div><div class="kartu">${t}</div>`;
  },
  aksi: {
    tab(b) { HAL.warga.tab = b.dataset.t; Router.segarkan(); },
    kk(b) {
      const k = HAL.warga.d.kk.find(x => x.kk_id === b.dataset.id) || {};
      formulir(k.kk_id ? 'Ubah data KK' : 'Tambah KK', [{ n: 'no_kk', l: 'Nomor KK (16 digit)', v: k.no_kk, ex: 'inputmode="numeric" maxlength="16"' }, { n: 'kepala', l: 'Nama kepala keluarga', v: k.kepala }, { n: 'blok', l: 'Blok', v: k.blok, req: 1 }, { n: 'no_rumah', l: 'No. rumah', v: k.no_rumah, req: 1 }, { n: 'status', l: 'Status hunian', t: 'select', o: ['Tetap', 'Kontrak/Kos', 'Rumah Kosong'], v: k.status }, { n: 'no_hp', l: 'No. HP', v: k.no_hp }], 'Simpan data KK', v => simpanDan('warga.simpanKK', { ...v, kk_id: k.kk_id }));
      if (k.kk_id) $('.aksi').insertAdjacentHTML('afterbegin', '<button type="button" class="btn merah" id="nonaktif">Nonaktifkan</button>');
      $('#nonaktif')?.addEventListener('click', () => konfirmasi('Nonaktifkan KK', `${k.kepala} (${k.rumah}) dan akunnya akan dinonaktifkan. Riwayat tetap tersimpan.`, 'Nonaktifkan', () => simpanDan('warga.nonaktif', { tipe: 'kk', id: k.kk_id })));
    },
    anggota(b) {
      const k = HAL.warga.d.kk.find(x => x.kk_id === b.dataset.id), sek = HAL.warga.d.boleh;
      dialog(`Anggota KK ${k.rumah}`, `${tabel(['Nama', 'NIK', ''], k.anggota.map(a => [e(a.nama), e(a.nik), sek ? `<button class="btn kecil" data-u="${a.warga_id}">Ubah</button>` : '']))}<div class="aksi">${sek ? '<button class="btn utm" data-u="">+ Anggota</button>' : ''}<button class="btn" data-tutup>Tutup</button></div>`, t => t.addEventListener('click', ev => {
        const u = ev.target.closest('[data-u]'); if (!u) return;
        const a = k.anggota.find(x => x.warga_id === u.dataset.u) || {};
        formulir(a.warga_id ? 'Ubah anggota' : 'Tambah anggota', [{ n: 'nama', l: 'Nama lengkap', v: a.nama, req: 1 }, { n: 'nik', l: 'NIK (16 digit)', v: a.nik, req: 1, ex: 'inputmode="numeric" maxlength="16"' }, { n: 'tgl_lahir', l: 'Tanggal lahir', t: 'date', v: a.tgl_lahir }, { n: 'no_hp', l: 'No. HP', v: a.no_hp }, { n: 'kontak_darurat', l: 'Kontak darurat (nama · no. HP)', v: a.kontak_darurat }], 'Simpan anggota', v => simpanDan('warga.simpanAnggota', { ...v, kk_id: k.kk_id, warga_id: a.warga_id }));
      }));
    }
  }
};

HAL.iuran = {
  judul: 'Iuran Warga', sub: () => 'Tagihan bulanan, bukti bayar, dan verifikasi', periode: true,
  muat: () => [['iuran.data', P()]],
  gambar(d) {
    this.d = d;
    const n = s => d.list.filter(x => x.status === s).length;
    const aksi = t => {
      if (d.kelola) return t.status === 'Menunggu Verifikasi' ? `<button class="btn kecil utm" data-a="verifikasi" data-id="${t.tagihan_id}">Verifikasi</button>` : t.status === 'Lunas' ? `<small>${e(t.metode)} · ${tgl(t.tgl_bayar)}</small>` : `<button class="btn kecil" data-a="tunai" data-id="${t.tagihan_id}">Terima tunai</button>${t.no_hp ? `<a class="btn kecil" target="_blank" rel="noopener" href="${e(wa(t.no_hp, `Yth. ${t.nama}, mengingatkan iuran ${periodeLabel(t.periode)} sebesar ${rp(t.nominal)}. Terima kasih.`))}">Ingatkan WA</a>` : ''}`;
      if (d.warga && (t.status === 'Belum Bayar' || t.status === 'Ditolak')) return `<button class="btn kecil utm" data-a="bayar" data-id="${t.tagihan_id}">Unggah bukti</button>`;
      return t.bukti ? `<button class="btn kecil" data-a="bukti" data-id="${t.bayar_id}">Lihat bukti</button>` : '';
    };
    const baris = d.list.map(t => ({ cari: t.nama + t.rumah + t.status, sel: [d.warga ? periodeLabel(t.periode) : `<b>${e(t.nama)}</b>`, d.warga ? e(t.jenis) : e(t.rumah), rp(t.nominal), lencana(t.status) + (t.alasan ? `<br><small>${e(t.alasan)}</small>` : ''), aksi(t)] }));
    return `${d.warga ? '' : `<div class="stat">${stat(2, 'cek', 'Lunas', n('Lunas'), 'tagihan')}${stat(4, 'uang', 'Menunggu', n('Menunggu Verifikasi'), 'perlu diverifikasi')}${stat(5, 'persen', 'Belum Bayar', n('Belum Bayar'), 'tagihan')}${stat(3, 'surat', 'Ditolak', n('Ditolak'), 'perlu diunggah ulang')}</div>`}
    <div class="alat">${d.warga ? '' : Daftar.kotak('iuran')}${d.qris ? '<button class="btn" data-a="qris">Lihat QRIS RT</button>' : ''}${d.kelola ? `<button class="btn utm kanan" data-a="terbitkan">Terbitkan tagihan ${periodeLabel(d.periode)}</button>` : ''}</div>
    <div class="kartu"><h2>${d.warga ? 'Tagihan saya' : 'Daftar tagihan ' + periodeLabel(d.periode)}</h2>${Daftar.set('iuran', d.warga ? ['Periode', 'Jenis', 'Nominal', 'Status', 'Aksi'] : ['Kepala keluarga', 'Rumah', 'Nominal', 'Status', 'Aksi'], baris)}</div>`;
  },
  aksi: {
    terbitkan() { konfirmasi('Terbitkan tagihan massal', `Tagihan ${periodeLabel(HAL.iuran.d.periode)} sebesar ${rp(HAL.iuran.d.nominal)} untuk semua rumah berpenghuni. Yang sudah punya tagihan tidak digandakan.`, 'Terbitkan', async () => { const r = await simpanDan('iuran.terbitkan', P()); toast(`${r.dibuat} tagihan dibuat`); }); },
    tunai(b) { const t = HAL.iuran.d.list.find(x => x.tagihan_id === b.dataset.id); konfirmasi('Terima pembayaran tunai', `${t.nama} (${t.rumah}), ${rp(t.nominal)}. Langsung Lunas dan masuk buku kas.`, 'Catat lunas', () => simpanDan('iuran.tunai', { tagihan_id: t.tagihan_id })); },
    bayar(b) { formulir('Unggah bukti bayar', [{ n: 'bukti', l: 'Foto bukti transfer / QRIS', t: 'gambar', req: 1, h: 'JPG atau PNG, otomatis dikompres sekitar 1 MB.' }], 'Kirim bukti bayar', v => simpanDan('iuran.unggah', { tagihan_id: b.dataset.id, ...v }, 'Bukti terkirim, menunggu verifikasi')); },
    qris() { coba(async () => lihatGambar('QRIS RT', (await Data.ambil('iuran.qris')).data)); },
    bukti(b) { coba(async () => lihatGambar('Bukti bayar', (await Data.ambil('iuran.bukti', { bayar_id: b.dataset.id })).data)); },
    verifikasi(b) {
      const t = HAL.iuran.d.list.find(x => x.tagihan_id === b.dataset.id);
      coba(async () => {
        const f = (await Data.ambil('iuran.bukti', { bayar_id: t.bayar_id })).data;
        formulir('Verifikasi bukti bayar', [{ n: 'hasil', l: 'Keputusan', t: 'select', o: [['1', 'Setujui'], ['', 'Tolak']] }, { n: 'alasan', l: 'Alasan penolakan (wajib bila ditolak)' }], 'Simpan keputusan', v => simpanDan('iuran.verifikasi', { bayar_id: t.bayar_id, setuju: !!v.hasil, alasan: v.alasan }),
          `<p><b>${e(t.nama)}</b> (${e(t.rumah)}) · ${rp(t.nominal)}</p>${f ? `<img class="pratinjau" alt="Bukti bayar" src="${e(f)}">` : ''}`);
      });
    }
  }
};

HAL.kas = {
  judul: 'Kas & Laporan', sub: () => 'Buku kas transparan dan laporan bulanan', periode: true, jenis: '',
  muat: () => [['kas.data', P()]],
  gambar(d) {
    this.d = d;
    const b = d.baris.filter(x => !this.jenis || x.tipe === this.jenis);
    const baris = b.map(k => ({ cari: k.keterangan + k.kategori, sel: [tgl(k.tanggal), e(k.kategori), e(k.keterangan), lencana(k.tipe), `<span class="${k.tipe === 'Masuk' ? 'masuk-t' : 'keluar-t'}">${k.tipe === 'Masuk' ? '+' : '-'}${rp(k.nominal)}</span>`, (k.nota ? `<button class="btn kecil" data-a="nota" data-id="${k.kas_id}">Nota</button>` : '') + (d.kelola ? `${k.otomatis ? '' : `<button class="btn kecil" data-a="catat" data-id="${k.kas_id}">Koreksi</button>`}<button class="btn kecil merah" data-a="batal" data-id="${k.kas_id}">Batal</button>` : '')] }));
    return `<div class="stat">${stat(1, 'dompet', 'Saldo Awal', ringkas(d.saldoAwal), periodeLabel(d.periode))}${stat(2, 'uang', 'Total Masuk', ringkas(d.masuk), 'bulan ini')}${stat(4, 'uang', 'Total Keluar', ringkas(d.keluar), 'bulan ini')}${stat(3, 'dompet', 'Saldo Akhir', ringkas(d.saldoAkhir), rp(d.saldoAkhir))}</div>
    <div class="g2"><div class="kartu"><h2>Persentase pemasukan</h2>${donat(d.pemasukan, ringkas(d.masuk), 'MASUK')}</div><div class="kartu"><h2>Persentase pengeluaran</h2>${donat(d.pengeluaran, ringkas(d.keluar), 'KELUAR')}</div></div>
    <div class="alat">${d.rinci ? `<select data-ubah="jenis" aria-label="Jenis transaksi">${[['', 'Semua jenis'], ['Masuk', 'Pemasukan'], ['Keluar', 'Pengeluaran']].map(([v, l]) => `<option value="${v}" ${v === this.jenis ? 'selected' : ''}>${l}</option>`).join('')}</select>${Daftar.kotak('kas')}` : ''}${d.kelola ? '<button class="btn utm kanan" data-a="catat">+ Catat transaksi</button>' : ''}<button class="btn ungu ${d.kelola ? '' : 'kanan'}" data-a="pdf">Unduh PDF laporan</button></div>
    ${d.rinci ? `<div class="kartu">${Daftar.set('kas', ['Tanggal', 'Kategori', 'Keterangan', 'Jenis', 'Nominal', 'Aksi'], baris)}</div>` : '<div class="kartu"><p class="kosong">Rincian transaksi hanya untuk Bendahara dan Ketua RT.</p></div>'}`;
  },
  ubah: { jenis(v) { HAL.kas.jenis = v; Router.segarkan(); } },
  aksi: {
    pdf() { coba(async () => { toast('Menyiapkan laporan…'); const r = await Data.ambil('kas.pdf', P()); unduh(r.data, r.nama); }); },
    nota(b) { coba(async () => lihatGambar('Nota', (await Data.ambil('kas.nota', { kas_id: b.dataset.id })).data)); },
    batal(b) { formulir('Batalkan transaksi', [{ n: 'alasan', l: 'Alasan pembatalan', req: 1 }], 'Batalkan transaksi', v => simpanDan('kas.batal', { kas_id: b.dataset.id, ...v }), '<p>Transaksi tidak dihapus, hanya ditandai batal dan tercatat di Log.</p>'); },
    catat(b) {
      const k = HAL.kas.d.baris.find(x => x.kas_id === b.dataset.id) || {};
      const kat = t => t === 'Masuk' ? ['Iuran Warga', 'Donasi'] : ['Keamanan', 'Kebersihan', 'Infrastruktur', 'Sosial'];
      formulir(k.kas_id ? 'Koreksi transaksi' : 'Catat transaksi kas', [{ n: 'tipe', l: 'Tipe', t: 'select', o: [['Keluar', 'Pengeluaran'], ['Masuk', 'Pemasukan']], v: k.tipe || 'Keluar' }, { n: 'kategori', l: 'Kategori', t: 'select', o: kat(k.tipe || 'Keluar'), v: k.kategori }, { n: 'tanggal', l: 'Tanggal', t: 'date', v: k.tanggal || Sesi.boot.hariIni, req: 1 }, { n: 'nominal', l: 'Nominal (Rp)', t: 'number', v: k.nominal, req: 1, ex: 'min="1" step="1" inputmode="numeric"' }, { n: 'keterangan', l: 'Keterangan', v: k.keterangan, req: 1 }, { n: 'nota', l: 'Foto nota (opsional)', t: 'gambar' }], 'Simpan transaksi', v => simpanDan('kas.simpan', { ...v, nominal: +v.nominal, kas_id: k.kas_id }));
      $('#lapis [name=tipe]').addEventListener('change', ev => $('#lapis [name=kategori]').innerHTML = kat(ev.target.value).map(x => `<option>${x}</option>`).join(''));
    }
  }
};

HAL.surat = {
  judul: 'Surat Pengantar', sub: () => 'Diajukan → Draf Sekretaris → Disetujui Ketua RT → unduh PDF',
  muat: () => [['surat.list', {}]],
  gambar(d) {
    this.d = d;
    const aksi = s => d.peran === 'sekretaris' && s.status === 'Diajukan' ? `<button class="btn kecil utm" data-a="draf" data-id="${s.surat_id}">Buat draf</button>`
      : d.peran === 'ketua' && s.status === 'Draf' ? `<button class="btn kecil utm" data-a="putus" data-id="${s.surat_id}">Tinjau</button>`
        : s.status === 'Disetujui' ? `<button class="btn kecil hijau" data-a="pdf" data-id="${s.surat_id}">Unduh PDF</button>` : '';
    return `${d.peran === 'warga' ? '<div class="alat"><button class="btn utm kanan" data-a="ajukan">+ Ajukan surat</button></div>' : `<div class="alat">${Daftar.kotak('surat')}</div>`}
    <div class="kartu"><h2>${d.peran === 'warga' ? 'Pengajuan saya' : 'Antrean surat'}</h2>${Daftar.set('surat', ['Pemohon', 'Jenis & keperluan', 'Diajukan', 'Nomor', 'Status', 'Aksi'], d.list.map(s => ({ cari: s.nama + s.rumah + s.jenis + s.status, sel: [`<b>${e(s.nama)}</b><br><small>${e(s.rumah)}</small>`, `${e(s.jenis)}<br><small>${e(s.keperluan)}</small>`, tgl(s.tgl), e(s.nomor || '-'), lencana(s.status) + (s.status === 'Ditolak' ? `<br><small>${e(s.catatan)}</small>` : ''), aksi(s)] })))}</div>`;
  },
  aksi: {
    ajukan() { formulir('Ajukan surat pengantar', [{ n: 'jenis', l: 'Jenis surat', t: 'select', o: ['Pengantar KTP', 'Pengantar KK', 'Domisili', 'SKTM', 'Pengantar Nikah'] }, { n: 'warga_id', l: 'Pemohon (anggota KK)', t: 'select', o: HAL.surat.d.anggota.map(a => [a.warga_id, a.nama]) }, { n: 'keperluan', l: 'Keperluan', t: 'area', req: 1, max: 200 }], 'Ajukan surat', v => simpanDan('surat.ajukan', v, 'Surat diajukan')); },
    draf(b) { const s = HAL.surat.d.list.find(x => x.surat_id === b.dataset.id); formulir('Buat draf surat', [{ n: 'keperluan', l: 'Keperluan (rapikan bila perlu)', t: 'area', v: s.keperluan, max: 200 }, { n: 'catatan', l: 'Catatan untuk Ketua RT' }], 'Kirim ke Ketua RT', v => simpanDan('surat.draf', { surat_id: s.surat_id, ...v })); },
    putus(b) { const s = HAL.surat.d.list.find(x => x.surat_id === b.dataset.id); formulir('Tinjau surat', [{ n: 'hasil', l: 'Keputusan', t: 'select', o: [['1', 'Setujui'], ['', 'Tolak']] }, { n: 'alasan', l: 'Alasan (wajib bila ditolak)' }], 'Simpan keputusan', v => simpanDan('surat.putuskan', { surat_id: s.surat_id, setuju: !!v.hasil, alasan: v.alasan }), `<p><b>${e(s.nama)}</b> · ${e(s.jenis)}<br>${e(s.keperluan)}</p>${s.catatan ? `<p>Catatan sekretaris: ${e(s.catatan)}</p>` : ''}`); },
    pdf(b) { coba(async () => { toast('Menyiapkan surat…'); const r = await Data.ambil('surat.pdf', { surat_id: b.dataset.id }); unduh(r.data, r.nama); }); }
  }
};

HAL.lapor = {
  judul: 'Lapor Lingkungan', sub: () => 'Fasilitas, kebersihan, dan keamanan lingkungan',
  muat: () => [['lapor.list', {}]],
  gambar(d) {
    this.d = d;
    return `${d.kirim ? '<div class="alat"><button class="btn utm kanan" data-a="kirim">+ Buat laporan</button></div>' : ''}<div class="gk">${d.list.map(l => `<article class="kartu"><p>${lencana(l.status)} <small>${tgl(l.tanggal)} · ${e(l.kategori)}</small></p><p><b>${e(l.deskripsi)}</b></p><p><small>📍 ${e(l.lokasi)} · ${e(l.pelapor)}</small></p><details><summary>Linimasa</summary>${l.riwayat.map(r => `<p><small>${tgl(r.t)} · <b>${e(r.s)}</b> ${e(r.c)}</small></p>`).join('')}</details><div class="aksi">${l.foto ? `<button class="btn kecil" data-a="foto" data-id="${l.laporan_id}">Foto</button>` : ''}${d.tindak ? `<button class="btn kecil utm" data-a="status" data-id="${l.laporan_id}">Perbarui status</button>` : ''}</div></article>`).join('') || '<p class="kosong">Belum ada laporan.</p>'}</div>`;
  },
  aksi: {
    kirim() { formulir('Buat laporan lingkungan', [{ n: 'kategori', l: 'Kategori', t: 'select', o: ['Infrastruktur', 'Kebersihan', 'Keamanan', 'Sosial'] }, { n: 'lokasi', l: 'Lokasi', req: 1, v: Sesi.boot.me.rumah }, { n: 'deskripsi', l: 'Deskripsi', t: 'area', req: 1 }, { n: 'foto', l: 'Foto (opsional)', t: 'gambar' }], 'Kirim laporan', v => simpanDan('lapor.kirim', v, 'Laporan terkirim')); },
    foto(b) { coba(async () => lihatGambar('Foto laporan', (await Data.ambil('lapor.foto', { laporan_id: b.dataset.id })).data)); },
    status(b) { const l = HAL.lapor.d.list.find(x => x.laporan_id === b.dataset.id); formulir('Perbarui status laporan', [{ n: 'status', l: 'Status', t: 'select', o: ['Baru', 'Diproses', 'Selesai'], v: l.status }, { n: 'catatan', l: 'Catatan tindak lanjut' }], 'Simpan status', v => simpanDan('lapor.status', { laporan_id: l.laporan_id, ...v })); }
  }
};

HAL.pengurus = {
  judul: 'Pengurus & Info', sub: () => 'Struktur pengurus, pengumuman, ronda, dan kerja bakti',
  muat: () => [['konten.list', {}]],
  gambar(d) {
    this.d = d;
    const t = x => d.list.filter(k => k.tipe === x), ubah = k => d.kelola ? `<button class="btn kecil" data-a="ubah" data-id="${k.konten_id}">Ubah</button><button class="btn kecil merah" data-a="hapus" data-id="${k.konten_id}">Hapus</button>` : '';
    return `${d.kelola ? '<div class="alat"><button class="btn utm kanan" data-a="ubah">+ Tambah info</button></div>' : ''}
    <div class="kartu" style="margin-bottom:12px"><h2>Struktur pengurus RT ${e(Sesi.boot.info.rt)}</h2><div class="gk">${t('pengurus').map(k => { const [nama, hp, rumah] = k.isi.split('|'); return `<div class="kartu" style="text-align:center;border:1px solid var(--garis)"><small>${e(k.judul)}</small><h3>${e(nama)}</h3><p>${e(rumah || '')}</p>${hp ? `<a class="btn kecil hijau" target="_blank" rel="noopener" href="${e(wa(hp))}">WhatsApp</a>` : ''} ${ubah(k)}</div>`; }).join('')}</div></div>
    <div class="g2"><div class="kartu"><h2>Papan pengumuman</h2>${t('pengumuman').map(k => `<p><b>${e(k.judul)}</b> <small>${tgl(k.tanggal)}</small><br>${e(k.isi)}<br>${ubah(k)}</p>`).join('') || '<p class="kosong">Belum ada.</p>'}</div>
    <div class="kartu"><h2>Jadwal ronda & kerja bakti</h2>${tabel(['Tanggal', 'Kegiatan', ''], [...t('ronda'), ...t('kerjabakti')].sort((a, b) => a.tanggal.localeCompare(b.tanggal)).map(k => [tgl(k.tanggal), `<b>${e(k.judul)}</b><br><small>${e(k.isi)}</small>`, ubah(k)]))}</div></div>`;
  },
  aksi: {
    ubah(b) {
      const k = HAL.pengurus.d.list.find(x => x.konten_id === b.dataset.id) || {};
      formulir(k.konten_id ? 'Ubah info' : 'Tambah info', [{ n: 'tipe', l: 'Jenis', t: 'select', o: [['pengumuman', 'Pengumuman'], ['ronda', 'Jadwal ronda'], ['kerjabakti', 'Kerja bakti'], ['pengurus', 'Pengurus']], v: k.tipe }, { n: 'judul', l: 'Judul / jabatan', v: k.judul, req: 1 }, { n: 'isi', l: 'Isi', t: 'area', v: k.isi, h: 'Untuk pengurus tulis: Nama|No HP|Rumah' }, { n: 'tanggal', l: 'Tanggal', t: 'date', v: k.tanggal || Sesi.boot.hariIni }], 'Simpan', v => simpanDan('konten.simpan', { ...v, konten_id: k.konten_id, urutan: k.urutan }));
    },
    hapus(b) { konfirmasi('Hapus info', 'Info ini tidak akan tampil lagi.', 'Hapus', () => simpanDan('konten.hapus', { konten_id: b.dataset.id })); }
  }
};

function tampilKredensial(daftar) {
  if (!daftar.length) return toast('Semua rumah sudah punya akun.');
  dialog('Kredensial awal (hanya tampil sekali)', `<p>Catat atau salin sekarang, lalu sampaikan ke masing-masing pemilik secara pribadi. Mereka wajib menggantinya saat pertama masuk.</p>${tabel(['Kode', 'Warna', 'PIN'], daftar.map(x => [e(x.kode), e(x.warna), e(x.pin)]))}<div class="aksi"><button class="btn utm" id="salin">Salin semua</button><button class="btn" data-tutup>Sudah dicatat</button></div>`, t => $('#salin', t).addEventListener('click', () => navigator.clipboard.writeText(daftar.map(x => `${x.kode} | ${x.warna} | ${x.pin}`).join('\n')).then(() => toast('Disalin'))));
}

HAL.pengaturan = {
  judul: 'Pengaturan', sub: () => 'Akun, profil RT, iuran, dan PIN', tab: 'pin',
  muat: () => peran() === 'admin' && Sesi.boot.me.wajib_ganti === false ? [['set.data', {}]] : [],
  gambar(d) {
    this.d = d;
    const admin = !!d, tab = admin ? this.tab : 'pin';
    const tombol = admin ? `<div class="alat tab">${[['pin', 'Ganti PIN'], ['akun', 'Akun & peran'], ['rt', 'Profil RT, iuran & QRIS']].map(([v, l]) => `<button class="btn" data-a="tab" data-t="${v}" aria-selected="${tab === v}">${l}</button>`).join('')}</div>` : '';
    let isi;
    if (tab === 'akun') isi = `<div class="alat">${Daftar.kotak('akun')}<button class="btn kanan" data-a="massal">Buat akun semua rumah</button><button class="btn utm" data-a="akun">+ Akun</button></div><div class="kartu">${Daftar.set('akun', ['Kode', 'Nama', 'Peran', 'No. HP', 'Status', 'Aksi'], d.akun.map(a => ({ cari: a.kode + a.nama + a.peran, sel: [`<b>${e(a.kode)}</b>`, e(a.nama), e(a.peran), e(a.no_hp || '-'), lencana(a.aktif ? 'Aktif' : 'Nonaktif') + (a.terkunci ? ' <small>terkunci</small>' : ''), a.peran === 'admin' && a.kode === Sesi.boot.me.kode ? '' : `<button class="btn kecil" data-a="reset" data-id="${a.user_id}">Reset PIN</button><button class="btn kecil" data-a="status" data-id="${a.user_id}">${a.aktif ? 'Nonaktifkan' : 'Aktifkan'}</button>`] })))}</div>`;
    else if (tab === 'rt') { const s = d.setel; isi = `<div class="kartu"><form id="frt"><div class="g2">${[['nama_app', 'Nama aplikasi'], ['rt', 'RT'], ['rw', 'RW'], ['kelurahan', 'Kelurahan'], ['kecamatan', 'Kecamatan'], ['kota', 'Kota'], ['alamat_sekretariat', 'Alamat sekretariat'], ['nama_ketua', 'Nama Ketua RT'], ['nama_bendahara', 'Nama Bendahara'], ['iuran_nominal', 'Iuran per bulan (Rp)'], ['iuran_jenis', 'Nama iuran'], ['jatuh_tempo_hari', 'Jatuh tempo (tanggal)'], ['saldo_awal', 'Saldo awal kas (Rp)'], ['url_aplikasi', 'URL aplikasi (untuk QR surat)'], ['kutipan', 'Kutipan di sidebar']].map(([n, l]) => isian({ n, l, v: s[n] })).join('')}${isian({ n: 'qris', l: 'Gambar QRIS statis' + (d.qris ? ' (sudah ada)' : ''), t: 'gambar' })}</div><div class="aksi"><button class="btn utm">Simpan pengaturan</button></div></form></div>`; }
    else isi = `<div class="kartu" style="max-width:460px"><h2>Ganti warna & PIN</h2><p>${e(Sesi.boot.me.nama)} · ${e(Sesi.boot.me.kode)} · ${e(Sesi.boot.me.peran)}</p><button class="btn utm" data-a="pin">Ganti sekarang</button></div>`;
    return tombol + isi;
  },
  pasang(el) {
    $('#frt', el)?.addEventListener('submit', ev => {
      ev.preventDefault();
      coba(async () => { const v = Object.fromEntries(new FormData(ev.target)); v.qris = v.qris.size ? await kompres(v.qris) : ''; await simpanDan('set.simpan', v); Sesi.boot = null; await muatBoot(); gambarCangkang(); Router.tampil(); });
    });
  },
  aksi: {
    tab(b) { HAL.pengaturan.tab = b.dataset.t; Router.segarkan(); },
    pin() {
      formulir('Ganti warna & PIN', [{ n: 'warnaLama', l: 'Warna sekarang', t: 'warna' }, { n: 'pinLama', l: 'PIN sekarang', t: 'password', req: 1, ex: 'inputmode="numeric" maxlength="6"' }, { n: 'warnaBaru', l: 'Warna kesukaan baru', t: 'warna' }, { n: 'pinBaru', l: 'PIN baru (6 digit)', t: 'password', req: 1, ex: 'inputmode="numeric" maxlength="6"' }, { n: 'ulang', l: 'Ulangi PIN baru', t: 'password', req: 1, ex: 'inputmode="numeric" maxlength="6"' }], 'Ganti PIN', async v => {
        if (v.pinBaru !== v.ulang) throw new Error('Ulangan PIN tidak sama.');
        const r = await Data.tulis('auth.gantiPin', v); Sesi.taruh('erte_token', r.token); Sesi.boot = null; await muatBoot(); toast('PIN diganti'); Router.tampil();
      });
    },
    akun() { formulir('Tambah akun', [{ n: 'peran', l: 'Peran', t: 'select', o: ['warga', 'bendahara', 'sekretaris', 'ketua', 'admin'] }, { n: 'kk_id', l: 'Rumah (khusus warga)', t: 'select', o: HAL.pengaturan.d.rumah.filter(r => !r.ada).map(r => [r.kk_id, r.kode]) }, { n: 'kode', l: 'Kode akun (selain warga)', h: 'Contoh: KETUA, BENDAHARA' }, { n: 'nama', l: 'Nama' }, { n: 'no_hp', l: 'No. HP' }], 'Buat akun', async v => { const r = await simpanDan('set.akunSimpan', v); setTimeout(() => tampilKredensial(r.daftar)); }); },
    massal() { konfirmasi('Buat akun semua rumah', 'Maksimal 60 akun sekali proses. Ulangi bila masih ada rumah tanpa akun.', 'Buat akun', async () => { const r = await simpanDan('set.akunMassal', {}); setTimeout(() => tampilKredensial(r.daftar)); }); },
    reset(b) { konfirmasi('Reset PIN', 'PIN dan warna lama tidak berlaku lagi.', 'Reset', async () => { const r = await simpanDan('set.akunUbah', { user_id: b.dataset.id, op: 'reset' }); setTimeout(() => tampilKredensial(r.daftar)); }); },
    status(b) { coba(() => simpanDan('set.akunUbah', { user_id: b.dataset.id, op: 'status' })); }
  }
};
