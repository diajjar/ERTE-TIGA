/* Logika.gs — skema, hak akses, dan seluruh aturan bisnis. MURNI (hanya memakai ENV); disalin ke frontend untuk mode demo. */
var APP_VERSION = '1.0.0';
var SKEMA = {
  Users: ['user_id','kode_login','no_hp','pin_hash','salt','peran','kk_id','aktif','nama','gagal','kunci_sampai','sesi_ver','wajib_ganti'],
  KK: ['kk_id','no_kk','kepala_keluarga','blok','no_rumah','status_hunian','no_hp','aktif','dibuat'],
  Warga: ['warga_id','kk_id','nik','nama','tgl_lahir','no_hp','kontak_darurat','aktif'],
  Tagihan: ['tagihan_id','kk_id','periode','jenis','nominal','status','jatuh_tempo','alasan'],
  Pembayaran: ['bayar_id','tagihan_id','tanggal','bukti_file_id','status','verifikator','metode','alasan'],
  Kas: ['kas_id','tanggal','tipe','kategori','nominal','keterangan','nota_file_id','bayar_id','batal'],
  Surat: ['surat_id','warga_id','jenis','keperluan','status','nomor','pdf_file_id','kode_verifikasi','tgl_ajukan','tgl_selesai','catatan'],
  Laporan: ['laporan_id','user_id','kategori','deskripsi','foto_file_id','lokasi','status','tanggal','riwayat'],
  Konten: ['konten_id','tipe','judul','isi','tanggal','urutan'],
  Pengaturan: ['kunci','nilai'],
  Log: ['log_id','waktu','user_id','aksi','objek']
};
var PERAN = ['warga','bendahara','sekretaris','ketua','admin'];
var WARNA = ['Merah','Jingga','Kuning','Hijau','Tosca','Biru','Ungu','Merah Muda','Cokelat','Hitam'];
var STATUS_HUNIAN = ['Tetap','Kontrak/Kos','Rumah Kosong'];
var KAT_MASUK = ['Iuran Warga','Donasi'];
var KAT_KELUAR = ['Keamanan','Kebersihan','Infrastruktur','Sosial'];
var JENIS_SURAT = ['Pengantar KTP','Pengantar KK','Domisili','SKTM','Pengantar Nikah'];
var KAT_LAPOR = ['Infrastruktur','Kebersihan','Keamanan','Sosial'];
var BULAN = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
var SET_BAWAAN = {
  nama_app: "ERTE'TIGA SQUAD", rt: '03', rw: '07', kelurahan: 'Nama Kelurahan', kecamatan: 'Nama Kecamatan', kota: 'Nama Kota',
  alamat_sekretariat: 'Alamat sekretariat RT', nama_ketua: 'Nama Ketua RT', nama_bendahara: 'Nama Bendahara',
  iuran_nominal: '150000', iuran_jenis: 'Keamanan & Kebersihan', jatuh_tempo_hari: '10', saldo_awal: '0',
  url_aplikasi: '', qris_file_id: '', kutipan: 'Gotong royong adalah kekuatan lingkungan kita. Terus rukun, terus peduli!'
};
var MENU = [
  ['beranda','Beranda',PERAN], ['warga','Warga & KK',['warga','bendahara','sekretaris','ketua']],
  ['iuran','Iuran',['warga','bendahara','ketua']], ['kas','Kas & Laporan',['warga','bendahara','sekretaris','ketua']],
  ['surat','Surat',['warga','sekretaris','ketua']], ['lapor','Lapor Lingkungan',['warga','bendahara','sekretaris','ketua']],
  ['pengurus','Pengurus & Pengumuman',PERAN], ['pengaturan','Pengaturan',PERAN]
];

/* Logika1.gs — inti aksi, hak akses, akun, dashboard, warga. MURNI: hanya memakai ENV. */
var AKSI = {};
var ENV = null;
var SEMUA = PERAN;
var MASA_SESI = 12 * 3600 * 1000;

function galat_(code, message) { var e = new Error(message); e.code = code; return e; }
function aksi_(nama, roles, opsi, fn) { AKSI[nama] = { roles: roles, tulis: !!opsi.tulis, publik: !!opsi.publik, cache: !!opsi.cache, fn: fn }; }
function all_(t) { return ENV.db.all(t); }
function get_(t, id) { return id ? ENV.db.get(t, id) : null; }
function wajib_(t, id) { var r = get_(t, id); if (!r) throw galat_('NOT_FOUND', 'Data tidak ditemukan.'); return r; }
function ubah_(t, id, patch) { ENV.db.update(t, id, patch); }
function tambah_(t, obj) { ENV.db.insert(t, [obj]); return obj; }
function idBaru_(pre) { return pre + '-' + ENV.uuid().replace(/-/g, '').slice(0, 12); }
function teks_(v, max, label) {
  v = String(v === undefined || v === null ? '' : v).trim();
  if (label && !v) throw galat_('VALIDATION', label + ' wajib diisi.');
  return v.slice(0, max || 200);
}
function uang_(v) { var n = Number(v); if (!(n > 0) || n > 1e10 || n !== Math.floor(n)) throw galat_('VALIDATION', 'Nominal harus angka bulat lebih dari 0.'); return n; }
function pilih_(v, daftar, label) { if (daftar.indexOf(v) < 0) throw galat_('VALIDATION', label + ' tidak valid.'); return v; }
function aktif_(r) { return String(r.aktif) !== '0'; }
function hariIni_() { return ENV.tanggal(ENV.now()); }
function geserPeriode_(p, n) { var y = +p.slice(0, 4), m = +p.slice(5, 7) - 1 + n; y += Math.floor(m / 12); m = ((m % 12) + 12) % 12; return y + '-' + ('0' + (m + 1)).slice(-2); }
function periode_(p) { var t = hariIni_(); return (+p.tahun || +t.slice(0, 4)) + '-' + ('0' + (+p.bulan || +t.slice(5, 7))).slice(-2); }
function setel_() { var s = {}; Object.keys(SET_BAWAAN).forEach(function (k) { s[k] = SET_BAWAAN[k]; }); all_('Pengaturan').forEach(function (r) { s[r.kunci] = String(r.nilai); }); return s; }
function simpanSetel_(k, v) { if (get_('Pengaturan', k)) ubah_('Pengaturan', k, { nilai: v }); else tambah_('Pengaturan', { kunci: k, nilai: v }); }
function catat_(ctx, aksi, objek) { tambah_('Log', { log_id: idBaru_('LOG'), waktu: ENV.now().toISOString(), user_id: ctx.user ? ctx.user.user_id : '-', aksi: aksi, objek: String(objek).slice(0, 500) }); }
function samarNo_(v) { v = String(v || ''); return v.length >= 10 ? v.slice(0, 6) + '******' + v.slice(-4) : v; }
function samarHp_(v) { v = String(v || ''); return v.length >= 8 ? v.slice(0, 4) + '-' + v.slice(4, 8) + '-****' : v; }
function rumah_(k) { return k ? k.blok + '-' + ('0' + k.no_rumah).slice(-2) : '-'; }
function peta_(t) { var m = {}, key = SKEMA[t][0]; all_(t).forEach(function (r) { m[r[key]] = r; }); return m; }
function berkasGambar_(dataUrl) {
  var s = String(dataUrl || '');
  if (!/^data:image\/(jpeg;base64,\/9j\/|png;base64,iVBOR)/.test(s)) throw galat_('VALIDATION', 'Berkas harus gambar JPG atau PNG.');
  if (s.length > 1500000) throw galat_('VALIDATION', 'Gambar terlalu besar (maksimal sekitar 1 MB).');
  return s;
}

/* ---------- pintu logika ---------- */
function buatToken_(u) {
  var body = ENV.b64e(JSON.stringify({ u: u.user_id, v: String(u.sesi_ver || 1), x: ENV.now().getTime() + MASA_SESI }));
  return body + '.' + ENV.sign(body);
}
function verifikasiToken_(token) {
  var p = String(token || '').split('.');
  if (p.length !== 2 || !samaAman_(ENV.sign(p[0]), p[1])) return null;
  var d; try { d = JSON.parse(ENV.b64d(p[0])); } catch (e) { return null; }
  if (!d.x || d.x < ENV.now().getTime()) return null;
  var u = get_('Users', d.u);
  if (!u || !aktif_(u) || String(u.sesi_ver || 1) !== d.v) return null;
  return { user: u, exp: d.x };
}
function samaAman_(a, b) { a = String(a); b = String(b); if (a.length !== b.length) return false; var r = 0; for (var i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }

function tangani_(req) {
  try {
    var a = AKSI[req.action];
    if (!a || !Object.prototype.hasOwnProperty.call(AKSI, req.action)) throw galat_('NOT_FOUND', 'Aksi tidak dikenal.');
    var ctx = { user: null, role: 'publik' }, baru = null;
    if (!a.publik) {
      var s = verifikasiToken_(req.token);
      if (!s) throw galat_('AUTH_REQUIRED', 'Sesi berakhir. Silakan masuk kembali.');
      ctx.user = s.user; ctx.role = s.user.peran;
      if (a.roles.indexOf(ctx.role) < 0) throw galat_('FORBIDDEN', 'Peran Anda tidak punya akses ke fitur ini.');
      if (String(s.user.wajib_ganti) === '1' && a.tulis && req.action !== 'auth.gantiPin') throw galat_('FORBIDDEN', 'Ganti PIN awal Anda dulu di menu Pengaturan.');
      if (s.exp - ENV.now().getTime() < MASA_SESI / 2) baru = buatToken_(s.user);
    }
    var data = a.fn(ctx, req.payload || {});
    var res = data && data.__gagal ? { ok: false, error: data.__gagal, simpan: true } : { ok: true, data: data };
    if (baru) res.tokenBaru = baru;
    return res;
  } catch (e) {
    if (e.code) return { ok: false, error: { code: e.code, message: e.message } };
    if (typeof console !== 'undefined') console.error(e && e.stack || e);
    return { ok: false, error: { code: 'SERVER', message: 'Terjadi kesalahan di server. Coba lagi.' } };
  }
}

/* ---------- akun ---------- */
function hashKredensial_(warna, pin, salt) { return ENV.hash(String(warna).toLowerCase() + '|' + pin, salt); }
function buatAkun_(o) {
  var salt = ENV.uuid();
  return tambah_('Users', { user_id: o.user_id || idBaru_('USR'), kode_login: String(o.kode_login).toUpperCase(), no_hp: o.no_hp || '', pin_hash: hashKredensial_(o.warna, o.pin, salt), salt: salt,
    peran: o.peran, kk_id: o.kk_id || '', aktif: '1', nama: o.nama || o.kode_login, gagal: 0, kunci_sampai: '', sesi_ver: 1, wajib_ganti: o.wajib_ganti ? '1' : '0' });
}
function profil_(u) { var k = get_('KK', u.kk_id); return { id: u.user_id, nama: u.nama, peran: u.peran, kode: u.kode_login, kk_id: u.kk_id, rumah: k ? rumah_(k) : '', wajib_ganti: String(u.wajib_ganti) === '1' }; }

aksi_('auth.info', [], { publik: true, cache: true }, function () { var s = setel_(); return { nama_app: s.nama_app, rt: s.rt, rw: s.rw, kutipan: s.kutipan }; });

aksi_('auth.login', [], { publik: true, tulis: true }, function (ctx, p) {
  var kode = teks_(p.kode, 30, 'Kode rumah / akun').toUpperCase().replace(/\s+/g, ''), pin = String(p.pin || '');
  var salah = { __gagal: { code: 'LOGIN', message: 'Kode, warna kesukaan, atau PIN tidak cocok.' } };
  var u = all_('Users').filter(function (x) { return String(x.kode_login).toUpperCase() === kode; })[0];
  if (!u || !aktif_(u)) return salah;
  var now = ENV.now().getTime(), sampai = Number(u.kunci_sampai) || 0;
  if (sampai > now) return { __gagal: { code: 'TERKUNCI', message: 'Akun terkunci sementara. Coba lagi dalam ' + Math.ceil((sampai - now) / 60000) + ' menit.' } };
  if (!/^\d{6}$/.test(pin) || !samaAman_(hashKredensial_(p.warna, pin, u.salt), u.pin_hash)) {
    var g = (Number(u.gagal) || 0) + 1;
    ubah_('Users', u.user_id, g >= 5 ? { gagal: 0, kunci_sampai: now + 15 * 60000 } : { gagal: g });
    if (g >= 5) return { __gagal: { code: 'TERKUNCI', message: '5 kali salah. Akun dikunci 15 menit.' } };
    salah.__gagal.message += ' Sisa percobaan: ' + (5 - g) + '.';
    return salah;
  }
  if (Number(u.gagal) || sampai) ubah_('Users', u.user_id, { gagal: 0, kunci_sampai: '' });
  return { token: buatToken_(u), me: profil_(u) };
});

aksi_('auth.boot', SEMUA, { cache: true }, function (ctx) {
  var s = setel_(), tahun = {};
  tahun[hariIni_().slice(0, 4)] = 1;
  all_('Kas').forEach(function (k) { tahun[String(k.tanggal).slice(0, 4)] = 1; });
  all_('Tagihan').forEach(function (t) { tahun[String(t.periode).slice(0, 4)] = 1; });
  return { me: profil_(ctx.user), hariIni: hariIni_(), tahun: Object.keys(tahun).sort().reverse(),
    menu: MENU.filter(function (m) { return m[2].indexOf(ctx.role) >= 0; }).map(function (m) { return [m[0], m[1]]; }),
    info: { nama_app: s.nama_app, rt: s.rt, rw: s.rw, kutipan: s.kutipan } };
});

aksi_('auth.gantiPin', SEMUA, { tulis: true }, function (ctx, p) {
  var u = ctx.user;
  if (!samaAman_(hashKredensial_(p.warnaLama, p.pinLama, u.salt), u.pin_hash)) {
    var g = (Number(u.gagal) || 0) + 1;
    ubah_('Users', u.user_id, g >= 5 ? { gagal: 0, kunci_sampai: ENV.now().getTime() + 15 * 60000, sesi_ver: (Number(u.sesi_ver) || 1) + 1 } : { gagal: g });
    return { __gagal: { code: 'VALIDATION', message: 'Warna atau PIN lama salah.' } };
  }
  if (!/^\d{6}$/.test(String(p.pinBaru))) throw galat_('VALIDATION', 'PIN baru harus 6 digit angka.');
  if (/^(\d)\1{5}$|^123456$|^654321$/.test(p.pinBaru)) throw galat_('VALIDATION', 'PIN terlalu mudah ditebak.');
  pilih_(p.warnaBaru, WARNA, 'Warna kesukaan');
  var salt = ENV.uuid(), ver = (Number(u.sesi_ver) || 1) + 1;
  ubah_('Users', u.user_id, { salt: salt, pin_hash: hashKredensial_(p.warnaBaru, p.pinBaru, salt), sesi_ver: ver, wajib_ganti: '0', gagal: 0 });
  catat_(ctx, 'ganti_pin', u.user_id);
  return { token: buatToken_(get_('Users', u.user_id)) };
});

/* ---------- ringkasan & dashboard ---------- */
function kasAktif_() { return all_('Kas').filter(function (k) { return String(k.batal) !== '1'; }); }
function saldoSampai_(kas, periode, saldoAwal) {
  return kas.reduce(function (a, k) { return String(k.tanggal).slice(0, 7) <= periode ? a + (k.tipe === 'Masuk' ? 1 : -1) * Number(k.nominal) : a; }, saldoAwal);
}
function statusIuran_(tagihan, periode) {
  var m = {};
  tagihan.forEach(function (t) { if (t.periode !== periode) return; if (m[t.kk_id] === undefined) m[t.kk_id] = true; if (t.status !== 'Lunas') m[t.kk_id] = false; });
  var ids = Object.keys(m), lunas = ids.filter(function (i) { return m[i]; }).length;
  return { map: m, ditagih: ids.length, lunas: lunas, persen: ids.length ? Math.round(lunas / ids.length * 1000) / 10 : 0 };
}
function perKategori_(kas, tipe, daftar, periode) {
  return daftar.map(function (k) { return { label: k, nilai: kas.reduce(function (a, r) { return r.tipe === tipe && r.kategori === k && String(r.tanggal).slice(0, 7) === periode ? a + Number(r.nominal) : a; }, 0) }; });
}

aksi_('dash.data', SEMUA, { cache: true }, function (ctx, p) {
  var per = periode_(p), lalu = geserPeriode_(per, -1), s = setel_();
  var konten = all_('Konten').filter(function (k) { return k.tipe === 'pengumuman'; }).sort(function (a, b) { return String(b.tanggal).localeCompare(String(a.tanggal)); })[0] || null;
  var out = { periode: per, diperbarui: ENV.now().toISOString(), pengumuman: konten };
  if (ctx.role === 'admin') {
    var us = all_('Users');
    out.admin = { total: us.length, aktif: us.filter(aktif_).length, perPeran: PERAN.map(function (r) { return { label: r, nilai: us.filter(function (u) { return u.peran === r; }).length }; }) };
    return out;
  }
  var kk = all_('KK').filter(aktif_), tag = all_('Tagihan'), kas = kasAktif_(), awal = Number(s.saldo_awal) || 0;
  var si = statusIuran_(tag, per), siL = statusIuran_(tag, lalu);
  var surat = all_('Surat'), proses = function (pp) { return surat.filter(function (x) { return x.status !== 'Diajukan' && String(x.tgl_selesai || x.tgl_ajukan).slice(0, 7) === pp; }).length; };
  out.kartu = {
    kk: { nilai: kk.length, baru: kk.filter(function (k) { return String(k.dibuat).slice(0, 7) === per; }).length },
    lunas: { nilai: si.lunas, persen: si.persen, selisih: si.lunas - siL.lunas },
    saldo: { nilai: saldoSampai_(kas, per, awal), lalu: saldoSampai_(kas, lalu, awal) },
    surat: { nilai: proses(per), selisih: proses(per) - proses(lalu) },
    tunggakan: { persen: si.ditagih ? Math.round((100 - si.persen) * 10) / 10 : 0, selisih: si.ditagih && siL.ditagih ? Math.round((siL.persen - si.persen) * 10) / 10 : 0 }
  };
  out.alokasi = perKategori_(kas, 'Keluar', KAT_KELUAR, per);
  out.pemasukan = [-4, -3, -2, -1, 0].map(function (n) { var pp = geserPeriode_(per, n); return { periode: pp, nilai: kas.reduce(function (a, r) { return r.tipe === 'Masuk' && String(r.tanggal).slice(0, 7) === pp ? a + Number(r.nominal) : a; }, 0) }; });
  if (ctx.role === 'bendahara' || ctx.role === 'ketua') {
    out.transaksi = kas.filter(function (r) { return String(r.tanggal).slice(0, 7) <= per; }).sort(function (a, b) { return String(b.tanggal).localeCompare(String(a.tanggal)); }).slice(0, 5)
      .map(function (r) { return { tanggal: r.tanggal, tipe: r.tipe, nominal: Number(r.nominal), keterangan: r.keterangan }; });
  }
  var blok = {}; kk.forEach(function (k) { (blok[k.blok] = blok[k.blok] || []).push(k); });
  var enam = [-5, -4, -3, -2, -1, 0].map(function (n) { return statusIuran_(tag, geserPeriode_(per, n)); });
  var nominalKK = {}; tag.forEach(function (t) { if (t.periode === per && t.status === 'Lunas') nominalKK[t.kk_id] = (nominalKK[t.kk_id] || 0) + Number(t.nominal); });
  out.blok = Object.keys(blok).sort().map(function (b) {
    var ks = blok[b], hit = function (st) { var d = 0, l = 0; ks.forEach(function (k) { if (st.map[k.kk_id] !== undefined) { d++; if (st.map[k.kk_id]) l++; } }); return { d: d, l: l, p: d ? Math.round(l / d * 1000) / 10 : 0 }; };
    var now = hit(si);
    return { blok: b, total: ks.length, lunas: now.l, persen: now.p, nominal: ks.reduce(function (a, k) { return a + (nominalKK[k.kk_id] || 0); }, 0), tren: enam.filter(function (st) { return st.ditagih; }).map(function (st) { return hit(st).p; }) };
  });
  out.persen = si.persen;
  if (ctx.role === 'warga') {
    out.milik = tag.filter(function (t) { return t.kk_id === ctx.user.kk_id && t.status !== 'Lunas'; }).map(function (t) { return { periode: t.periode, nominal: Number(t.nominal), status: t.status }; });
  }
  return out;
});

/* ---------- warga & KK ---------- */
aksi_('warga.list', ['warga', 'bendahara', 'sekretaris', 'ketua'], { cache: true }, function (ctx) {
  var r = ctx.role, anggota = {};
  all_('Warga').filter(aktif_).forEach(function (w) { (anggota[w.kk_id] = anggota[w.kk_id] || []).push(w); });
  var kk = all_('KK').filter(aktif_);
  if (r === 'warga') kk = kk.filter(function (k) { return k.kk_id === ctx.user.kk_id; });
  kk.sort(function (a, b) { return rumah_(a).localeCompare(rumah_(b)); });
  var penuh = r === 'sekretaris' || r === 'warga';
  return { boleh: r === 'sekretaris', terbatas: r === 'bendahara', kk: kk.map(function (k) {
    var o = { kk_id: k.kk_id, kepala: k.kepala_keluarga, blok: k.blok, no_rumah: k.no_rumah, rumah: rumah_(k) };
    if (r === 'bendahara') return o;
    var a = anggota[k.kk_id] || [];
    o.no_kk = penuh ? k.no_kk : samarNo_(k.no_kk); o.status = k.status_hunian; o.jiwa = a.length;
    o.no_hp = penuh ? k.no_hp : samarHp_(k.no_hp);
    o.anggota = a.map(function (w) { return { warga_id: w.warga_id, nama: w.nama, nik: penuh ? w.nik : samarNo_(w.nik), tgl_lahir: w.tgl_lahir, no_hp: w.no_hp, kontak_darurat: w.kontak_darurat }; });
    return o;
  }) };
});

aksi_('warga.simpanKK', ['sekretaris'], { tulis: true }, function (ctx, p) {
  var no = teks_(p.no_kk, 16), status = pilih_(p.status, STATUS_HUNIAN, 'Status hunian'), kosong = status === 'Rumah Kosong';
  if (!kosong && !/^\d{16}$/.test(no)) throw galat_('VALIDATION', 'Nomor KK harus 16 digit.');
  var o = { no_kk: no, kepala_keluarga: teks_(p.kepala, 80, kosong ? null : 'Nama kepala keluarga') || 'Rumah Tidak Dihuni', blok: teks_(p.blok, 3, 'Blok').toUpperCase(),
    no_rumah: teks_(p.no_rumah, 4, 'Nomor rumah'), status_hunian: status, no_hp: teks_(p.no_hp, 15) };
  all_('KK').filter(aktif_).forEach(function (k) {
    if (k.kk_id === p.kk_id) return;
    if (rumah_(k) === rumah_(o)) throw galat_('VALIDATION', 'Rumah ' + rumah_(o) + ' sudah terdaftar.');
    if (no && k.no_kk === no) throw galat_('VALIDATION', 'Nomor KK sudah terdaftar.');
  });
  if (p.kk_id) { wajib_('KK', p.kk_id); ubah_('KK', p.kk_id, o); catat_(ctx, 'ubah_kk', p.kk_id); return { kk_id: p.kk_id }; }
  o.kk_id = idBaru_('KK'); o.aktif = '1'; o.dibuat = hariIni_(); tambah_('KK', o); catat_(ctx, 'tambah_kk', o.kk_id);
  return { kk_id: o.kk_id };
});

aksi_('warga.simpanAnggota', ['sekretaris'], { tulis: true }, function (ctx, p) {
  wajib_('KK', p.kk_id);
  var nik = teks_(p.nik, 20);
  if (!/^\d{16}$/.test(nik)) throw galat_('VALIDATION', 'NIK harus 16 digit angka.');
  if (all_('Warga').some(function (w) { return w.nik === nik && w.warga_id !== p.warga_id && aktif_(w); })) throw galat_('VALIDATION', 'NIK sudah terdaftar.');
  var o = { kk_id: p.kk_id, nik: nik, nama: teks_(p.nama, 80, 'Nama'), tgl_lahir: teks_(p.tgl_lahir, 10), no_hp: teks_(p.no_hp, 15), kontak_darurat: teks_(p.kontak_darurat, 100) };
  if (p.warga_id) { wajib_('Warga', p.warga_id); ubah_('Warga', p.warga_id, o); }
  else { o.warga_id = idBaru_('WRG'); o.aktif = '1'; tambah_('Warga', o); }
  catat_(ctx, 'simpan_warga', p.warga_id || o.warga_id);
  return {};
});

aksi_('warga.nonaktif', ['sekretaris'], { tulis: true }, function (ctx, p) {
  var t = p.tipe === 'kk' ? 'KK' : 'Warga';
  wajib_(t, p.id); ubah_(t, p.id, { aktif: '0' });
  if (t === 'KK') all_('Users').forEach(function (u) { if (u.kk_id === p.id && u.peran === 'warga') ubah_('Users', u.user_id, { aktif: '0' }); });
  catat_(ctx, 'nonaktif_' + t, p.id);
  return {};
});
/* Logika2.gs — iuran, pembayaran, kas, laporan. */
var LIHAT_IURAN = ['warga', 'bendahara', 'ketua'];

aksi_('iuran.data', LIHAT_IURAN, { cache: true }, function (ctx, p) {
  var per = periode_(p), s = setel_(), kk = peta_('KK'), bayar = {};
  all_('Pembayaran').forEach(function (b) { bayar[b.tagihan_id] = b; });   // entri terakhir yang berlaku
  var warga = ctx.role === 'warga';
  var list = all_('Tagihan').filter(function (t) { return warga ? t.kk_id === ctx.user.kk_id : t.periode === per; }).map(function (t) {
    var k = kk[t.kk_id] || {}, b = bayar[t.tagihan_id];
    return { tagihan_id: t.tagihan_id, periode: t.periode, jenis: t.jenis, nominal: Number(t.nominal), status: t.status, alasan: t.alasan, jatuh_tempo: t.jatuh_tempo,
      nama: k.kepala_keluarga || '-', rumah: k.blok ? rumah_(k) : '-', no_hp: ctx.role === 'bendahara' && t.status !== 'Lunas' ? k.no_hp : '',
      bayar_id: b ? b.bayar_id : '', metode: b ? b.metode : '', tgl_bayar: b ? b.tanggal : '', bukti: !!(b && b.bukti_file_id) };
  });
  list.sort(function (a, b) { return warga ? b.periode.localeCompare(a.periode) : a.rumah.localeCompare(b.rumah); });
  return { periode: per, list: list, qris: !!s.qris_file_id, kelola: ctx.role === 'bendahara', warga: warga, nominal: Number(s.iuran_nominal) };
});

aksi_('iuran.qris', LIHAT_IURAN, {}, function () { var id = setel_().qris_file_id; return { data: id ? ENV.ambilBerkas(id) : '' }; });

aksi_('iuran.terbitkan', ['bendahara'], { tulis: true }, function (ctx, p) {
  var per = periode_(p), s = setel_(), ada = {}, nominal = uang_(s.iuran_nominal), jenis = s.iuran_jenis;
  all_('Tagihan').forEach(function (t) { if (t.periode === per && t.jenis === jenis) ada[t.kk_id] = 1; });
  var tempo = per + '-' + ('0' + (Math.min(28, Number(s.jatuh_tempo_hari) || 10))).slice(-2);
  var baru = all_('KK').filter(function (k) { return aktif_(k) && k.status_hunian !== 'Rumah Kosong' && !ada[k.kk_id]; })
    .map(function (k) { return { tagihan_id: idBaru_('TGH'), kk_id: k.kk_id, periode: per, jenis: jenis, nominal: nominal, status: 'Belum Bayar', jatuh_tempo: tempo, alasan: '' }; });
  if (baru.length) ENV.db.insert('Tagihan', baru);
  catat_(ctx, 'terbitkan_tagihan', per + ' x' + baru.length);
  return { dibuat: baru.length, sudahAda: Object.keys(ada).length };
});

aksi_('iuran.unggah', ['warga'], { tulis: true }, function (ctx, p) {
  var t = wajib_('Tagihan', p.tagihan_id);
  if (t.kk_id !== ctx.user.kk_id) throw galat_('FORBIDDEN', 'Bukan tagihan Anda.');
  if (t.status !== 'Belum Bayar' && t.status !== 'Ditolak') throw galat_('VALIDATION', 'Tagihan ini sedang diverifikasi atau sudah lunas.');
  var file = ENV.simpanBerkas('BUKTI', 'bukti-' + t.tagihan_id, berkasGambar_(p.bukti));
  tambah_('Pembayaran', { bayar_id: idBaru_('BYR'), tagihan_id: t.tagihan_id, tanggal: hariIni_(), bukti_file_id: file, status: 'Menunggu Verifikasi', verifikator: '', metode: 'QRIS', alasan: '' });
  ubah_('Tagihan', t.tagihan_id, { status: 'Menunggu Verifikasi', alasan: '' });
  return {};
});

function lunasi_(ctx, t, bayarId) {
  var k = get_('KK', t.kk_id);
  ubah_('Tagihan', t.tagihan_id, { status: 'Lunas', alasan: '' });
  tambah_('Kas', { kas_id: idBaru_('KAS'), tanggal: hariIni_(), tipe: 'Masuk', kategori: 'Iuran Warga', nominal: Number(t.nominal), keterangan: 'Iuran ' + rumah_(k) + ' · ' + BULAN[+t.periode.slice(5) - 1] + ' ' + t.periode.slice(0, 4), nota_file_id: '', bayar_id: bayarId, batal: '0' });
}

aksi_('iuran.tunai', ['bendahara'], { tulis: true }, function (ctx, p) {
  var t = wajib_('Tagihan', p.tagihan_id);
  if (t.status === 'Lunas' || t.status === 'Menunggu Verifikasi') throw galat_('VALIDATION', t.status === 'Lunas' ? 'Sudah lunas.' : 'Verifikasi bukti yang sudah diunggah dulu.');
  var id = idBaru_('BYR');
  tambah_('Pembayaran', { bayar_id: id, tagihan_id: t.tagihan_id, tanggal: hariIni_(), bukti_file_id: '', status: 'Lunas', verifikator: ctx.user.user_id, metode: 'Tunai', alasan: '' });
  lunasi_(ctx, t, id); catat_(ctx, 'bayar_tunai', t.tagihan_id);
  return {};
});

aksi_('iuran.verifikasi', ['bendahara'], { tulis: true }, function (ctx, p) {
  var b = wajib_('Pembayaran', p.bayar_id), t = wajib_('Tagihan', b.tagihan_id);
  if (b.status !== 'Menunggu Verifikasi' || t.status !== 'Menunggu Verifikasi') throw galat_('VALIDATION', 'Pembayaran ini sudah diproses.');
  if (p.setuju) { ubah_('Pembayaran', b.bayar_id, { status: 'Lunas', verifikator: ctx.user.user_id }); lunasi_(ctx, t, b.bayar_id); }
  else {
    var al = teks_(p.alasan, 200, 'Alasan penolakan');
    ubah_('Pembayaran', b.bayar_id, { status: 'Ditolak', verifikator: ctx.user.user_id, alasan: al }); ubah_('Tagihan', t.tagihan_id, { status: 'Ditolak', alasan: al });
  }
  catat_(ctx, p.setuju ? 'setujui_bayar' : 'tolak_bayar', b.bayar_id);
  return {};
});

aksi_('iuran.bukti', ['warga', 'bendahara', 'ketua'], {}, function (ctx, p) {
  var b = wajib_('Pembayaran', p.bayar_id), t = wajib_('Tagihan', b.tagihan_id);
  if (ctx.role === 'warga' && t.kk_id !== ctx.user.kk_id) throw galat_('FORBIDDEN', 'Bukan berkas Anda.');
  return { data: b.bukti_file_id ? ENV.ambilBerkas(b.bukti_file_id) : '' };
});

/* ---------- kas & laporan ---------- */
var LIHAT_KAS = ['warga', 'bendahara', 'sekretaris', 'ketua'];
function laporanKas_(per) {
  var s = setel_(), kas = kasAktif_(), awal = saldoSampai_(kas, geserPeriode_(per, -1), Number(s.saldo_awal) || 0);
  var bln = kas.filter(function (k) { return String(k.tanggal).slice(0, 7) === per; }).sort(function (a, b) { return String(a.tanggal).localeCompare(String(b.tanggal)); });
  var jumlah = function (t) { return bln.reduce(function (a, k) { return k.tipe === t ? a + Number(k.nominal) : a; }, 0); };
  var masuk = jumlah('Masuk'), keluar = jumlah('Keluar');
  return { periode: per, saldoAwal: awal, masuk: masuk, keluar: keluar, saldoAkhir: awal + masuk - keluar,
    pemasukan: perKategori_(kas, 'Masuk', KAT_MASUK, per), pengeluaran: perKategori_(kas, 'Keluar', KAT_KELUAR, per), baris: bln };
}

aksi_('kas.data', LIHAT_KAS, { cache: true }, function (ctx, p) {
  var r = laporanKas_(periode_(p)), rinci = ctx.role === 'bendahara' || ctx.role === 'ketua';
  r.baris = rinci ? r.baris.slice().reverse().map(function (k) { return { kas_id: k.kas_id, tanggal: k.tanggal, tipe: k.tipe, kategori: k.kategori, nominal: Number(k.nominal), keterangan: k.keterangan, nota: !!k.nota_file_id, otomatis: !!k.bayar_id }; }) : [];
  r.rinci = rinci; r.kelola = ctx.role === 'bendahara';
  return r;
});

aksi_('kas.simpan', ['bendahara'], { tulis: true }, function (ctx, p) {
  var tipe = pilih_(p.tipe, ['Masuk', 'Keluar'], 'Tipe'), tgl = teks_(p.tanggal, 10, 'Tanggal');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tgl)) throw galat_('VALIDATION', 'Tanggal tidak valid.');
  var o = { tanggal: tgl, tipe: tipe, kategori: pilih_(p.kategori, tipe === 'Masuk' ? KAT_MASUK : KAT_KELUAR, 'Kategori'), nominal: uang_(p.nominal), keterangan: teks_(p.keterangan, 200, 'Keterangan') };
  var lama = p.kas_id ? wajib_('Kas', p.kas_id) : null;
  if (lama && (lama.bayar_id || String(lama.batal) === '1')) throw galat_('VALIDATION', 'Transaksi ini tidak bisa diubah. Batalkan bila keliru.');
  if (p.nota) o.nota_file_id = ENV.simpanBerkas('NOTA', 'nota-' + tgl, berkasGambar_(p.nota));
  if (lama) {
    catat_(ctx, 'koreksi_kas', p.kas_id + ' dari ' + JSON.stringify([lama.tanggal, lama.tipe, lama.kategori, lama.nominal, lama.keterangan]));
    ubah_('Kas', p.kas_id, o);
  } else {
    o.kas_id = idBaru_('KAS'); o.bayar_id = ''; o.batal = '0'; o.nota_file_id = o.nota_file_id || ''; tambah_('Kas', o); catat_(ctx, 'tambah_kas', o.kas_id);
  }
  return {};
});

aksi_('kas.batal', ['bendahara'], { tulis: true }, function (ctx, p) {
  var k = wajib_('Kas', p.kas_id), al = teks_(p.alasan, 200, 'Alasan pembatalan');
  if (String(k.batal) === '1') throw galat_('VALIDATION', 'Sudah dibatalkan.');
  ubah_('Kas', k.kas_id, { batal: '1' });
  if (k.bayar_id) {
    var b = get_('Pembayaran', k.bayar_id);
    if (b) { ubah_('Pembayaran', b.bayar_id, { status: 'Ditolak', alasan: al }); ubah_('Tagihan', b.tagihan_id, { status: 'Belum Bayar', alasan: '' }); }
  }
  catat_(ctx, 'batal_kas', k.kas_id + ': ' + al);
  return {};
});

aksi_('kas.nota', ['bendahara', 'ketua'], {}, function (ctx, p) { var k = wajib_('Kas', p.kas_id); return { data: k.nota_file_id ? ENV.ambilBerkas(k.nota_file_id) : '' }; });

aksi_('kas.pdf', LIHAT_KAS, {}, function (ctx, p) {
  var r = laporanKas_(periode_(p));
  if (ctx.role !== 'bendahara' && ctx.role !== 'ketua') r.baris = [];
  return ENV.pdf(htmlLaporanKas_(r, setel_()), 'Laporan-Kas-' + r.periode);
});
/* Logika3.gs — surat, lapor lingkungan, konten, pengaturan. */
var LIHAT_SURAT = ['warga', 'sekretaris', 'ketua'];

function suratMilik_(ctx, id) {
  var s = wajib_('Surat', id), w = wajib_('Warga', s.warga_id);
  if (ctx.role === 'warga' && w.kk_id !== ctx.user.kk_id) throw galat_('FORBIDDEN', 'Bukan surat Anda.');
  return { s: s, w: w };
}

aksi_('surat.list', LIHAT_SURAT, { cache: true }, function (ctx) {
  var w = peta_('Warga'), kk = peta_('KK'), warga = ctx.role === 'warga';
  var list = all_('Surat').filter(function (s) { return !warga || (w[s.warga_id] && w[s.warga_id].kk_id === ctx.user.kk_id); }).map(function (s) {
    var o = w[s.warga_id] || {};
    return { surat_id: s.surat_id, jenis: s.jenis, keperluan: s.keperluan, status: s.status, nomor: s.nomor, tgl: s.tgl_ajukan, catatan: s.catatan, nama: o.nama || '-', rumah: kk[o.kk_id] ? rumah_(kk[o.kk_id]) : '-' };
  }).reverse();
  return { list: list, peran: ctx.role, anggota: warga ? all_('Warga').filter(function (x) { return x.kk_id === ctx.user.kk_id && aktif_(x); }).map(function (x) { return { warga_id: x.warga_id, nama: x.nama }; }) : [] };
});

aksi_('surat.ajukan', ['warga'], { tulis: true }, function (ctx, p) {
  var w = wajib_('Warga', p.warga_id);
  if (w.kk_id !== ctx.user.kk_id) throw galat_('FORBIDDEN', 'Pemohon bukan anggota KK Anda.');
  tambah_('Surat', { surat_id: idBaru_('SRT'), warga_id: w.warga_id, jenis: pilih_(p.jenis, JENIS_SURAT, 'Jenis surat'), keperluan: teks_(p.keperluan, 200, 'Keperluan'), status: 'Diajukan', nomor: '', pdf_file_id: '', kode_verifikasi: '', tgl_ajukan: hariIni_(), tgl_selesai: '', catatan: '' });
  return {};
});

aksi_('surat.draf', ['sekretaris'], { tulis: true }, function (ctx, p) {
  var s = wajib_('Surat', p.surat_id);
  if (s.status !== 'Diajukan') throw galat_('VALIDATION', 'Surat ini bukan berstatus Diajukan.');
  ubah_('Surat', s.surat_id, { status: 'Draf', keperluan: teks_(p.keperluan || s.keperluan, 200), catatan: teks_(p.catatan, 200) });
  catat_(ctx, 'draf_surat', s.surat_id);
  return {};
});

aksi_('surat.putuskan', ['ketua'], { tulis: true }, function (ctx, p) {
  var s = wajib_('Surat', p.surat_id), set = setel_(), hari = hariIni_();
  if (s.status !== 'Draf') throw galat_('VALIDATION', 'Surat harus berstatus Draf Sekretaris.');
  if (!p.setuju) { ubah_('Surat', s.surat_id, { status: 'Ditolak', tgl_selesai: hari, catatan: teks_(p.alasan, 200, 'Alasan penolakan') }); catat_(ctx, 'tolak_surat', s.surat_id); return {}; }
  var th = hari.slice(0, 4), urut = 1 + all_('Surat').reduce(function (m, x) { var n = String(x.nomor); return n.slice(-4) === th ? Math.max(m, parseInt(n, 10) || 0) : m; }, 0);
  var roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][+hari.slice(5, 7) - 1];
  ubah_('Surat', s.surat_id, { status: 'Disetujui', nomor: ('00' + urut).slice(-3) + '/RT' + set.rt + '/' + roman + '/' + th, kode_verifikasi: ENV.uuid().replace(/-/g, '').slice(0, 20), tgl_selesai: hari });
  catat_(ctx, 'setujui_surat', s.surat_id);
  return {};
});

aksi_('surat.pdf', LIHAT_SURAT, {}, function (ctx, p) {
  var x = suratMilik_(ctx, p.surat_id), s = x.s;
  if (s.status !== 'Disetujui') throw galat_('VALIDATION', 'PDF tersedia setelah disetujui Ketua RT.');
  var nama = 'Surat-' + String(s.nomor).replace(/\//g, '-');
  if (s.pdf_file_id) return { data: ENV.ambilBerkas(s.pdf_file_id), nama: nama };
  var set = setel_(), url = set.url_aplikasi ? set.url_aplikasi.replace(/[?#].*$/, '') + '#verifikasi=' + s.kode_verifikasi : 'Kode verifikasi: ' + s.kode_verifikasi;
  var out = ENV.pdf(htmlSurat_(s, x.w, get_('KK', x.w.kk_id), set, ENV.qr(url)), nama);
  if (out.mime === 'application/pdf') { var id = ENV.simpanBerkas('SURAT', nama, out.data); ENV.tx(function () { ubah_('Surat', s.surat_id, { pdf_file_id: id }); }); }
  return out;
});

aksi_('surat.verifikasi', [], { publik: true, cache: true }, function (ctx, p) {
  var kode = teks_(p.kode, 40), set = setel_();
  var s = kode.length >= 16 ? all_('Surat').filter(function (x) { return x.kode_verifikasi === kode && x.status === 'Disetujui'; })[0] : null;
  return s ? { sah: true, nomor: s.nomor, jenis: s.jenis, tanggal: s.tgl_selesai, rt: set.rt, rw: set.rw } : { sah: false };
});

/* ---------- lapor lingkungan ---------- */
var LIHAT_LAPOR = ['warga', 'bendahara', 'sekretaris', 'ketua'];
aksi_('lapor.list', LIHAT_LAPOR, { cache: true }, function (ctx) {
  var us = peta_('Users');
  var list = all_('Laporan').filter(function (l) { return ctx.role !== 'warga' || l.user_id === ctx.user.user_id; }).map(function (l) {
    var r = []; try { r = JSON.parse(l.riwayat || '[]'); } catch (e) { }
    return { laporan_id: l.laporan_id, kategori: l.kategori, deskripsi: l.deskripsi, lokasi: l.lokasi, status: l.status, tanggal: l.tanggal, foto: !!l.foto_file_id, pelapor: (us[l.user_id] || {}).nama || '-', riwayat: r };
  }).reverse();
  return { list: list, kirim: ctx.role === 'warga', tindak: ctx.role === 'sekretaris' || ctx.role === 'ketua' };
});
aksi_('lapor.kirim', ['warga'], { tulis: true }, function (ctx, p) {
  var foto = p.foto ? ENV.simpanBerkas('LAPORAN', 'lapor-' + hariIni_(), berkasGambar_(p.foto)) : '';
  tambah_('Laporan', { laporan_id: idBaru_('LPR'), user_id: ctx.user.user_id, kategori: pilih_(p.kategori, KAT_LAPOR, 'Kategori'), deskripsi: teks_(p.deskripsi, 500, 'Deskripsi'), foto_file_id: foto, lokasi: teks_(p.lokasi, 120, 'Lokasi'), status: 'Baru', tanggal: hariIni_(), riwayat: JSON.stringify([{ t: hariIni_(), s: 'Baru', c: 'Laporan diterima' }]) });
  return {};
});
aksi_('lapor.status', ['sekretaris', 'ketua'], { tulis: true }, function (ctx, p) {
  var l = wajib_('Laporan', p.laporan_id), st = pilih_(p.status, ['Baru', 'Diproses', 'Selesai'], 'Status');
  var r = []; try { r = JSON.parse(l.riwayat || '[]'); } catch (e) { }
  r.push({ t: hariIni_(), s: st, c: teks_(p.catatan, 200) });
  ubah_('Laporan', l.laporan_id, { status: st, riwayat: JSON.stringify(r.slice(-20)) });
  catat_(ctx, 'status_laporan', l.laporan_id + ' ' + st);
  return {};
});
aksi_('lapor.foto', LIHAT_LAPOR, {}, function (ctx, p) {
  var l = wajib_('Laporan', p.laporan_id);
  if (ctx.role === 'warga' && l.user_id !== ctx.user.user_id) throw galat_('FORBIDDEN', 'Bukan laporan Anda.');
  return { data: l.foto_file_id ? ENV.ambilBerkas(l.foto_file_id) : '' };
});

/* ---------- pengurus, pengumuman, jadwal ---------- */
aksi_('konten.list', SEMUA, { cache: true }, function (ctx) {
  return { kelola: ctx.role === 'sekretaris' || ctx.role === 'ketua', list: all_('Konten').filter(function (k) { return k.tipe !== 'dihapus'; }).sort(function (a, b) { return (Number(a.urutan) || 0) - (Number(b.urutan) || 0) || String(b.tanggal).localeCompare(String(a.tanggal)); }) };
});
aksi_('konten.simpan', ['sekretaris', 'ketua'], { tulis: true }, function (ctx, p) {
  var o = { tipe: pilih_(p.tipe, ['pengumuman', 'pengurus', 'ronda', 'kerjabakti', 'darurat'], 'Tipe'), judul: teks_(p.judul, 120, 'Judul'), isi: teks_(p.isi, 1000), tanggal: teks_(p.tanggal, 10) || hariIni_(), urutan: Number(p.urutan) || 0 };
  if (p.konten_id) { wajib_('Konten', p.konten_id); ubah_('Konten', p.konten_id, o); } else { o.konten_id = idBaru_('KTN'); tambah_('Konten', o); }
  catat_(ctx, 'simpan_konten', p.konten_id || o.konten_id);
  return {};
});
aksi_('konten.hapus', ['sekretaris', 'ketua'], { tulis: true }, function (ctx, p) { wajib_('Konten', p.konten_id); ubah_('Konten', p.konten_id, { tipe: 'dihapus' }); catat_(ctx, 'hapus_konten', p.konten_id); return {}; });

/* ---------- pengaturan (Admin IT) ---------- */
aksi_('set.data', ['admin'], { cache: true }, function () {
  var us = all_('Users'), punya = {};
  us.forEach(function (u) { if (u.peran === 'warga' && aktif_(u)) punya[u.kk_id] = 1; });
  var s = setel_(); var qris = !!s.qris_file_id; delete s.qris_file_id;
  return { setel: s, qris: qris,
    akun: us.map(function (u) { return { user_id: u.user_id, kode: u.kode_login, nama: u.nama, peran: u.peran, no_hp: samarHp_(u.no_hp), aktif: aktif_(u), terkunci: Number(u.kunci_sampai) > ENV.now().getTime() }; }),
    rumah: all_('KK').filter(function (k) { return aktif_(k) && k.status_hunian !== 'Rumah Kosong'; }).map(function (k) { return { kk_id: k.kk_id, kode: rumah_(k), ada: !!punya[k.kk_id] }; }).sort(function (a, b) { return a.kode.localeCompare(b.kode); }) };
});
aksi_('set.simpan', ['admin'], { tulis: true }, function (ctx, p) {
  Object.keys(SET_BAWAAN).forEach(function (k) { if (k !== 'qris_file_id' && p[k] !== undefined) simpanSetel_(k, teks_(p[k], 300)); });
  if (p.qris) simpanSetel_('qris_file_id', ENV.simpanBerkas('QRIS', 'qris-rt', berkasGambar_(p.qris)));
  catat_(ctx, 'ubah_pengaturan', Object.keys(p).filter(function (k) { return k !== 'qris'; }).join(','));
  return {};
});
function kredensialAcak_() { return { warna: WARNA[parseInt(ENV.uuid().slice(0, 6), 16) % WARNA.length], pin: ('000000' + (parseInt(ENV.uuid().replace(/-/g, '').slice(0, 8), 16) % 1000000)).slice(-6) }; }
aksi_('set.akunSimpan', ['admin'], { tulis: true }, function (ctx, p) {
  var peran = pilih_(p.peran, PERAN, 'Peran'), kk = peran === 'warga' ? wajib_('KK', p.kk_id) : null;
  var kode = kk ? rumah_(kk) : teks_(p.kode, 30, 'Kode akun').toUpperCase().replace(/\s+/g, '');
  if (all_('Users').some(function (u) { return String(u.kode_login).toUpperCase() === kode; })) throw galat_('VALIDATION', 'Kode ' + kode + ' sudah dipakai.');
  var k = kredensialAcak_();
  buatAkun_({ kode_login: kode, peran: peran, kk_id: kk ? kk.kk_id : '', nama: teks_(p.nama, 80) || (kk ? kk.kepala_keluarga : kode), no_hp: teks_(p.no_hp, 15), warna: k.warna, pin: k.pin, wajib_ganti: true });
  catat_(ctx, 'buat_akun', kode);
  return { daftar: [{ kode: kode, warna: k.warna, pin: k.pin }] };
});
aksi_('set.akunMassal', ['admin'], { tulis: true }, function (ctx) {
  var punya = {}, kodeAda = {};
  all_('Users').forEach(function (u) { kodeAda[String(u.kode_login).toUpperCase()] = 1; if (u.peran === 'warga') punya[u.kk_id] = 1; });
  var out = [];
  all_('KK').filter(function (k) { return aktif_(k) && k.status_hunian !== 'Rumah Kosong' && !punya[k.kk_id] && !kodeAda[rumah_(k)]; }).slice(0, 60).forEach(function (k) {
    var c = kredensialAcak_(), kode = rumah_(k); kodeAda[kode] = 1;
    buatAkun_({ kode_login: kode, peran: 'warga', kk_id: k.kk_id, nama: k.kepala_keluarga, warna: c.warna, pin: c.pin, wajib_ganti: true });
    out.push({ kode: kode, warna: c.warna, pin: c.pin });
  });
  catat_(ctx, 'buat_akun_massal', out.length);
  return { daftar: out };
});
aksi_('set.akunUbah', ['admin'], { tulis: true }, function (ctx, p) {
  var u = wajib_('Users', p.user_id), ver = (Number(u.sesi_ver) || 1) + 1;
  if (u.user_id === ctx.user.user_id) throw galat_('VALIDATION', 'Gunakan Ganti PIN untuk akun sendiri.');
  if (p.op === 'reset') {
    var c = kredensialAcak_(), salt = ENV.uuid();
    ubah_('Users', u.user_id, { salt: salt, pin_hash: hashKredensial_(c.warna, c.pin, salt), sesi_ver: ver, gagal: 0, kunci_sampai: '', wajib_ganti: '1' });
    catat_(ctx, 'reset_pin', u.kode_login);
    return { daftar: [{ kode: u.kode_login, warna: c.warna, pin: c.pin }] };
  }
  ubah_('Users', u.user_id, { aktif: aktif_(u) ? '0' : '1', sesi_ver: ver }); catat_(ctx, 'ubah_status_akun', u.kode_login);
  return {};
});
/* Dokumen.gs — templat HTML untuk PDF berkop RT. Semua teks di-escape. */
function esc_(v) { return String(v === undefined || v === null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function rp_(n) { n = Math.round(Number(n) || 0); return (n < 0 ? '-' : '') + 'Rp ' + String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
function tglIndo_(t) { t = String(t); return t.length >= 10 ? (+t.slice(8, 10)) + ' ' + BULAN[+t.slice(5, 7) - 1] + ' ' + t.slice(0, 4) : t; }
function kop_(s) {
  return '<div style="text-align:center;border-bottom:3px double #000;padding-bottom:8px;margin-bottom:18px"><div style="font-size:18px;font-weight:bold">RUKUN TETANGGA ' + esc_(s.rt) + ' / RW ' + esc_(s.rw) + '</div><div>Kelurahan ' + esc_(s.kelurahan) + ' &middot; Kecamatan ' + esc_(s.kecamatan) + ' &middot; ' + esc_(s.kota) + '</div><div style="font-size:11px">' + esc_(s.alamat_sekretariat) + '</div></div>';
}
function bungkus_(isi) { return '<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{font-family:Arial,sans-serif;font-size:12px;color:#000;margin:32px}table{border-collapse:collapse;width:100%}.d td,.d th{border:1px solid #555;padding:4px 6px}.d th{background:#e8eaf6}h2{font-size:15px;text-align:center;margin:0}</style></head><body>' + isi + '</body></html>'; }
function htmlSurat_(s, w, k, set, qr) {
  var baris = function (a, b) { return '<tr><td style="width:150px;padding:3px 0">' + a + '</td><td style="padding:3px 0">: ' + esc_(b) + '</td></tr>'; };
  return bungkus_(kop_(set) + '<h2><u>SURAT ' + esc_(s.jenis.toUpperCase().replace('PENGANTAR ', 'PENGANTAR ')) + '</u></h2><div style="text-align:center;margin-bottom:18px">Nomor: ' + esc_(s.nomor) + '</div>' +
    '<p>Yang bertanda tangan di bawah ini Ketua RT ' + esc_(set.rt) + ' / RW ' + esc_(set.rw) + ' menerangkan bahwa:</p><table>' + baris('Nama', w.nama) + baris('NIK', w.nik) + baris('Tanggal lahir', tglIndo_(w.tgl_lahir)) + baris('Alamat', 'Blok ' + k.blok + ' No. ' + k.no_rumah + ', RT ' + set.rt + ' RW ' + set.rw) + '</table>' +
    '<p>adalah benar warga kami. Surat ini diberikan untuk keperluan: <b>' + esc_(s.keperluan) + '</b>.</p><p>Demikian surat ini dibuat agar dapat dipergunakan sebagaimana mestinya.</p>' +
    '<table style="margin-top:28px"><tr><td style="width:55%;vertical-align:top"><img src="' + qr + '" width="110" height="110"><div style="font-size:10px">Pindai untuk cek keaslian.<br>Bukan tanda tangan elektronik tersertifikasi.</div></td><td style="text-align:center;vertical-align:top">' + esc_(set.kota) + ', ' + tglIndo_(s.tgl_selesai) + '<br>Ketua RT ' + esc_(set.rt) + '<br><br><br><br><br><b><u>' + esc_(set.nama_ketua) + '</u></b></td></tr></table>');
}
function htmlLaporanKas_(r, set) {
  var label = BULAN[+r.periode.slice(5, 7) - 1] + ' ' + r.periode.slice(0, 4);
  var persen = function (arr) { var t = arr.reduce(function (a, x) { return a + x.nilai; }, 0); return arr.map(function (x) { return '<tr><td>' + x.label + '</td><td style="text-align:right">' + rp_(x.nilai) + '</td><td style="text-align:right">' + (t ? (x.nilai / t * 100).toFixed(1) : '0.0') + '%</td></tr>'; }).join(''); };
  var rinci = r.baris.length ? '<h3>Rincian Transaksi</h3><table class="d"><tr><th>Tanggal</th><th>Kategori</th><th>Keterangan</th><th>Masuk</th><th>Keluar</th></tr>' + r.baris.map(function (k) { return '<tr><td>' + tglIndo_(k.tanggal) + '</td><td>' + esc_(k.kategori) + '</td><td>' + esc_(k.keterangan) + '</td><td style="text-align:right">' + (k.tipe === 'Masuk' ? rp_(k.nominal) : '') + '</td><td style="text-align:right">' + (k.tipe === 'Keluar' ? rp_(k.nominal) : '') + '</td></tr>'; }).join('') + '</table>' : '';
  return bungkus_(kop_(set) + '<h2>LAPORAN KAS ' + label.toUpperCase() + '</h2><table class="d" style="margin:14px 0"><tr><th>Saldo Awal</th><th>Total Masuk</th><th>Total Keluar</th><th>Saldo Akhir</th></tr><tr><td>' + rp_(r.saldoAwal) + '</td><td>' + rp_(r.masuk) + '</td><td>' + rp_(r.keluar) + '</td><td><b>' + rp_(r.saldoAkhir) + '</b></td></tr></table>' +
    '<h3>Pemasukan</h3><table class="d">' + persen(r.pemasukan) + '</table><h3>Pengeluaran</h3><table class="d">' + persen(r.pengeluaran) + '</table>' + rinci +
    '<table style="margin-top:36px;text-align:center"><tr><td>Mengetahui,<br>Ketua RT<br><br><br><br><br><u>' + esc_(set.nama_ketua) + '</u></td><td><br>Bendahara<br><br><br><br><br><u>' + esc_(set.nama_bendahara) + '</u></td></tr></table>');
}
/* Seed.gs — data contoh Okt–Des 2026 (FIKTIF). Semua ID berawalan CTH- agar mudah dihapus. */
function isiContoh_(kred) {
  var depan = ['Hendra', 'Siti', 'Rizky', 'Dedi', 'Rina', 'Agus', 'Dewi', 'Bambang', 'Eko', 'Lina', 'Yusuf', 'Maya', 'Fajar', 'Nita', 'Arif', 'Wulan'];
  var blkg = ['Wijaya', 'Aminah', 'Pratama', 'Kurniawan', 'Lestari', 'Purnomo', 'Prasetyo', 'Salim', 'Hidayat', 'Ramadhan', 'Santoso'];
  var bloks = [['A', 32], ['B', 30], ['C', 28], ['D', 26], ['E', 26]], kk = [], warga = [], tag = [], bayar = [], kas = [], n = 0, ktr = 0;
  var nol = function (v, p) { return ('0000000000000000' + v).slice(-p); };
  var tambahKas = function (tgl, tipe, kat, nom, ket, bid) { kas.push({ kas_id: 'CTH-KAS-' + (++ktr), tanggal: tgl, tipe: tipe, kategori: kat, nominal: nom, keterangan: ket, nota_file_id: '', bayar_id: bid || '', batal: '0' }); };
  bloks.forEach(function (b) {
    for (var i = 1; i <= b[1]; i++) {
      n++;
      var kosong = i % 19 === 0, nama = depan[(n * 7) % depan.length] + ' ' + blkg[(n * 5) % blkg.length], id = 'CTH-KK-' + n;
      kk.push({ kk_id: id, no_kk: kosong ? '' : '99' + nol(n, 14), kepala_keluarga: kosong ? 'Rumah Tidak Dihuni' : nama, blok: b[0], no_rumah: nol(i, 2), status_hunian: kosong ? 'Rumah Kosong' : (i % 5 === 0 ? 'Kontrak/Kos' : 'Tetap'), no_hp: kosong ? '' : '0800000' + nol(n, 4), aktif: '1', dibuat: n > 139 ? '2026-12-05' : '2026-10-01' });
      if (!kosong) for (var j = 0; j < 1 + n % 3; j++) warga.push({ warga_id: 'CTH-WRG-' + n + '-' + j, kk_id: id, nik: '98' + nol(n * 10 + j, 14), nama: j ? depan[(n + j * 3) % depan.length] + ' ' + nama.split(' ')[1] : nama, tgl_lahir: (1970 + (n + j * 11) % 35) + '-0' + (1 + n % 9) + '-1' + (n % 9), no_hp: j ? '' : '0800000' + nol(n, 4), kontak_darurat: j ? '' : 'Keluarga · 0800111' + nol(n, 4), aktif: '1' });
    }
  });
  ['2026-10', '2026-11', '2026-12'].forEach(function (per, m) {
    kk.forEach(function (k, i) {
      if (k.status_hunian === 'Rumah Kosong') return;
      var r = (i * 13 + m * 5) % 29, st = r < (k.blok === 'C' ? 6 : 2) ? 'Belum Bayar' : 'Lunas';
      if (per === '2026-12' && (i === 3 || i === 40 || i === 70)) st = 'Belum Bayar';
      var tid = 'CTH-TGH-' + per + '-' + i;
      tag.push({ tagihan_id: tid, kk_id: k.kk_id, periode: per, jenis: 'Keamanan & Kebersihan', nominal: 150000, status: st, jatuh_tempo: per + '-10', alasan: '' });
      if (st === 'Lunas') {
        var tgl = per + '-' + nol(2 + i % 15, 2), bid = 'CTH-BYR-' + per + '-' + i;
        bayar.push({ bayar_id: bid, tagihan_id: tid, tanggal: tgl, bukti_file_id: '', status: 'Lunas', verifikator: 'CTH-USR-bendahara', metode: i % 3 ? 'QRIS' : 'Tunai', alasan: '' });
        tambahKas(tgl, 'Masuk', 'Iuran Warga', 150000, 'Iuran ' + k.blok + '-' + k.no_rumah + ' · ' + BULAN[+per.slice(5) - 1] + ' ' + per.slice(0, 4), bid);
      }
    });
    var total = [15200000, 16100000, 17400000][m];
    [['Keamanan', .38, 'Honor petugas keamanan malam'], ['Kebersihan', .30, 'Angkut sampah & petugas kebersihan'], ['Infrastruktur', .20, 'Perbaikan lampu jalan dan saluran'], ['Sosial', .12, 'Santunan dan konsumsi warga']].forEach(function (x, j) { tambahKas(per + '-' + (13 + j), 'Keluar', x[0], Math.round(total * x[1]), x[2]); });
    tambahKas(per + '-12', 'Masuk', 'Donasi', 1200000 + m * 250000, 'Donasi warga untuk kerja bakti');
  });
  ENV.db.insert('KK', kk); ENV.db.insert('Warga', warga); ENV.db.insert('Tagihan', tag); ENV.db.insert('Pembayaran', bayar); ENV.db.insert('Kas', kas);
  [['ADMIN', 'admin', 'Admin IT'], ['KETUA', 'ketua', 'Agus Salim'], ['SEKRETARIS', 'sekretaris', 'Dewi Lestari'], ['BENDAHARA', 'bendahara', 'Bambang Purnomo'], ['A-04', 'warga', kk[3].kepala_keluarga]].forEach(function (a) {
    if (all_('Users').some(function (u) { return u.kode_login === a[0]; })) return;
    var k = kred(a[0]);
    buatAkun_({ user_id: 'CTH-USR-' + a[1], kode_login: a[0], peran: a[1], nama: a[2], kk_id: a[1] === 'warga' ? 'CTH-KK-4' : '', warna: k.warna, pin: k.pin });
  });
  var srt = function (i, w, j, st, no, kode) { return { surat_id: 'CTH-SRT-' + i, warga_id: w, jenis: j, keperluan: 'Administrasi perbankan', status: st, nomor: no, pdf_file_id: '', kode_verifikasi: kode, tgl_ajukan: '2026-12-1' + i, tgl_selesai: st === 'Disetujui' ? '2026-12-1' + (i + 1) : '', catatan: '' }; };
  ENV.db.insert('Surat', [srt(1, 'CTH-WRG-2-0', 'Pengantar KTP', 'Disetujui', '001/RT03/XII/2026', 'contohkodeverifikasi1'), srt(2, 'CTH-WRG-4-0', 'Domisili', 'Draf', '', ''), srt(3, 'CTH-WRG-5-0', 'SKTM', 'Diajukan', '', '')]);
  var lp = function (i, kat, d, lok, st) { return { laporan_id: 'CTH-LPR-' + i, user_id: 'CTH-USR-warga', kategori: kat, deskripsi: d, foto_file_id: '', lokasi: lok, status: st, tanggal: '2026-12-1' + i, riwayat: JSON.stringify([{ t: '2026-12-1' + i, s: 'Baru', c: 'Laporan diterima' }]) }; };
  ENV.db.insert('Laporan', [lp(0, 'Keamanan', 'Atap pos kamling bocor.', 'Pos Kamling Blok A', 'Selesai'), lp(3, 'Kebersihan', 'Saluran air tersumbat tumpukan daun.', 'Blok B-11', 'Diproses'), lp(5, 'Infrastruktur', 'Lampu jalan padam sejak kemarin malam.', 'Blok C-08', 'Baru')]);
  var kt = function (i, tipe, judul, isi, tgl) { return { konten_id: 'CTH-KTN-' + i, tipe: tipe, judul: judul, isi: isi, tanggal: tgl, urutan: tipe === 'pengurus' ? i : 0 }; };
  ENV.db.insert('Konten', [kt(1, 'pengurus', 'Ketua RT', 'Agus Salim|08000000001|A-01', '2026-10-01'), kt(2, 'pengurus', 'Sekretaris', 'Dewi Lestari|08000000002|B-03', '2026-10-01'), kt(3, 'pengurus', 'Bendahara', 'Bambang Purnomo|08000000003|A-09', '2026-10-01'), kt(4, 'pengurus', 'Sie Keamanan', 'Eko Prasetyo|08000000004|D-02', '2026-10-01'),
    kt(5, 'pengumuman', 'Kerja bakti akhir tahun', 'Minggu, 3 Januari 2027 pukul 07.00 WIB di Pos Kamling Blok A. Mohon membawa alat kebersihan.', '2026-12-26'), kt(6, 'pengumuman', 'Iuran Desember', 'Bayar lewat QRIS RT di menu Iuran atau tunai ke Bendahara.', '2026-12-01'),
    kt(7, 'ronda', 'Ronda Regu A', 'Blok A', '2027-01-01'), kt(8, 'ronda', 'Ronda Regu B', 'Blok B', '2027-01-02'), kt(9, 'kerjabakti', 'Kerja bakti seluruh KK', 'Saluran air & pos kamling', '2027-01-03')]);
  [['saldo_awal', '5000000'], ['nama_ketua', 'Agus Salim'], ['nama_bendahara', 'Bambang Purnomo']].forEach(function (x) { simpanSetel_(x[0], x[1]); });
}
