# WARGA RW 08 — hasil perbaikan akses admin

## Tambahan terbaru: Jadwal Pelayanan
- Jadwal pelayanan sekarang dikelola sebagai data terstruktur, bukan sekadar teks di Catatan Khusus.
- Admin RW/Super Owner dapat menambah, mengedit, menghapus, mengaktifkan/menyembunyikan jadwal, menentukan hari, jam mulai/selesai, lokasi, catatan/persyaratan, dan urutan tampilan.
- Warga melihat jadwal yang aktif pada halaman Catatan Khusus.
- Validasi database mencegah jam selesai sama dengan atau lebih awal dari jam mulai.
- Jadwal belum diisi dengan hari/jam rekaan; pengurus mengisi jadwal resmi melalui dashboard.

## Tambahan terbaru: Catatan Khusus Warga\n- Halaman Catatan Khusus ditambahkan ke navigasi dan footer.\n- Berisi panduan awal tentang informasi resmi, keamanan data, akun, keluhan/saran, kegiatan, bantuan/keuangan, dokumentasi, serta kontak dan jadwal pelayanan.\n- Isinya dapat diedit melalui Pengaturan isi website oleh Admin RW/Super Owner.\n- Nomor kontak, jadwal, dan aturan lokal yang belum diverifikasi tidak diisi dengan data rekaan; pengurus perlu melengkapinya dan mengesahkannya.\n\n## Yang ditambahkan
- Dashboard Admin RW/Super Owner memiliki editor isi halaman: Sambutan Ketua RW, Profil, Tentang Website, Tata Tertib, dan Kebijakan Privasi.
- Perubahan isi halaman disimpan di tabel `page_contents` Supabase dan ditampilkan pada halaman publik.
- Label Admin Keuangan dan Admin Dokumentasi sudah ditambahkan di aplikasi.
- Admin Keuangan dapat mengelola pengumuman/agenda bidang Keuangan.
- Admin Dokumentasi dapat mengelola pengumuman/agenda Dokumentasi dan Pelaporan.
- Menu dan halaman Keuangan, Dokumentasi, serta Pelaporan ditambahkan.
- Pembatasan akses tetap dilakukan di Supabase RLS dan fungsi database, bukan hanya menyembunyikan tombol di tampilan.

## WAJIB dilakukan sebelum deploy
1. Buka Supabase > SQL Editor.
2. Jalankan file `supabase/migrations/002_pengaturan_dan_akses.sql` setelah migrasi `001_tahap1.sql` yang sebelumnya.
3. Commit dan push seluruh isi folder proyek ke GitHub.
4. Deploy ulang dari Vercel.
5. Login sebagai Super Owner/Admin RW, buka Dashboard Admin, uji editor isi halaman.
6. Buat akun uji untuk setiap peran dan pastikan hanya bidang yang sesuai yang dapat dikelola.

## Batasan yang masih ada
Fitur berikut belum dibangun dan tidak boleh dianggap sudah berfungsi: database KK/NIK, pengaduan warga dengan status tindak lanjut, layanan surat, unggah foto/video dan galeri, transaksi/kas dan laporan keuangan, kalender interaktif, peta, polling, notifikasi push, dan kontak darurat. Menu Keuangan dan Dokumentasi pada versi ini baru untuk pengumuman/agenda bidang, bukan aplikasi pembukuan atau galeri file.

## Catatan verifikasi
Paket source telah diperiksa secara statis. Build TypeScript/Vite dan uji RLS belum dapat dinyatakan lulus di lingkungan ini karena pemasangan dependensi npm tidak selesai. Jalankan `npm ci`, `npm run build`, dan `npm test` sebelum digunakan publik.


## Rilis lanjutan: akun pemilik dan kontak publik
- Login warga/admin tetap melalui Google.
- Login Super Owner ditambahkan dengan email tetap `rwciutara@gmail.com` dan kata sandi Supabase Auth.
- Kata sandi Super Owner dapat diganti dari Dashboard Super Owner; tersedia reset melalui email.
- Pengaturan kontak dan lokasi menggunakan tabel `site_settings`; publik hanya dapat membaca, Super Owner saja yang dapat mengubah.
- Kontak awal: Agis, 081563131128. Peta awal membuka pencarian Kampung Ciutara RW 08, bukan klaim titik batas resmi RW.
- Migration tambahan: `004_kontak_dan_login_pemilik.sql`.
- Password tidak disimpan di source code atau migration.

## Checklist sebelum website dipublikasikan
1. Jalankan migration 001, 002, 003, lalu 004 sesuai urutan.
2. Aktifkan Google provider dan Email/Password provider di Supabase Auth.
3. Buat user `rwciutara@gmail.com` melalui Supabase Dashboard, lalu jalankan SQL penetapan Super Owner di PANDUAN.md.
4. Uji login pemilik, ganti kata sandi, reset email, dan logout.
5. Uji perubahan kontak dan tautan peta dari Dashboard Super Owner.
6. Uji login warga dengan Google, persetujuan profil, dan pembagian peran admin.
7. Jalankan `npm test` dan `npm run build`.
8. Set URL redirect dan SMTP/email template Supabase dengan benar sebelum reset password digunakan di produksi.

- Perbaikan hasil kroscek: tautan reset kembali ke `/akun?reset=1` dan halaman tersebut menyediakan formulir menetapkan kata sandi baru; URL reset wajib dimasukkan ke Redirect URLs Supabase.

## Hasil kroscek lanjutan
- Perbaikan: Super Owner tidak lagi diberi RT fiktif; profil disetujui dengan `rt=null`.
- Perbaikan: teks Catatan Khusus diselaraskan dengan kontak pengurus yang kini tampil pada footer.
- Belum dapat dinyatakan rilis produksi: instalasi dependency terhenti karena batas waktu, sehingga `npm run build` dan `npm test` belum dapat dieksekusi di lingkungan pemeriksaan.
- Fitur layanan surat, unggah media/galeri, kas terintegrasi, polling, notifikasi push, dan pelaporan/keluhan dengan formulir serta alur tindak lanjut belum tersedia penuh.


## Gambar tautan dan kesiapan Google
- Banner pratinjau sosial 1200×630 dibuat pada `public/og.jpg` dan `public/og.png`.
- Open Graph, Twitter Card, alt image, canonical, meta robots, JSON-LD Organization, serta judul/deskripsi per rute ditambahkan.
- `robots.txt` dan template sitemap disediakan. Sitemap final memerlukan domain produksi sebenarnya.
- Google Search Console belum dapat didaftarkan tanpa domain aktif dan verifikasi pemilik.


## Versi 1.3.0
- Menambahkan modul kegiatan lintas bidang, foto dokumentasi, pemasukan/pengeluaran per kegiatan, ringkasan saldo, dan cetak laporan melalui browser ke PDF.
- Menambahkan migration 006 dan bucket Supabase Storage `activity-media`.
- Build aplikasi belum diverifikasi; jalankan npm ci dan npm run build sebelum produksi.
