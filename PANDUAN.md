# WARGA RW 08 — Panduan (tahap 1)

## 1. Supabase (database)
1. Buat proyek gratis di https://supabase.com (region Singapore). Aktifkan verifikasi dua langkah pada akun.
2. SQL Editor: jalankan `supabase/migrations/001_tahap1.sql`, `supabase/migrations/002_pengaturan_dan_akses.sql`, `supabase/migrations/003_jadwal_pelayanan.sql`, lalu `supabase/migrations/004_kontak_dan_login_pemilik.sql`, `supabase/migrations/005_cms_banner_admin.sql`, `supabase/migrations/006_kegiatan_keuangan_dokumentasi.sql`, dan `supabase/migrations/007_hak_akses_modul_kegiatan.sql` secara berurutan (masing-masing sekali).
3. Project Settings > API: salin Project URL dan kunci **anon/publishable**. Jangan pernah memakai kunci `service_role`/`secret` di website.
4. Authentication > Sign In / Providers: aktifkan Google untuk warga/admin dan aktifkan Email (Email + Password) untuk login Super Owner. Gunakan pengaturan keamanan email/OTP sesuai kebutuhan; jangan menonaktifkan Google.

## 2. Login Google
1. https://console.cloud.google.com > proyek baru > Google Auth Platform: isi nama aplikasi "WARGA RW 08", audience External, lalu Publish.
2. Buat OAuth Client ID jenis Web application.
3. Authorized redirect URI: salin "Callback URL" dari halaman provider Google di Supabase.
4. Tempel Client ID dan Client Secret ke provider Google di Supabase (bukan ke source code).

## 3. Online (Vercel, gratis)
1. Unggah folder ini ke repository GitHub (privat). `.env` tidak ikut.
2. Di https://vercel.com pilih Import repository (preset Vite).
3. Isi Environment Variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_SITE_URL` (alamat situs, tanpa garis miring di akhir), lalu Deploy.
4. Supabase > Authentication > URL Configuration: isi Site URL dengan alamat situs, tambahkan `https://ALAMAT/akun` dan `https://ALAMAT/akun?reset=1` ke Redirect URLs.

### GitHub Pages
Workflow GitHub Pages mengatur base path dan URL situs secara otomatis. Agar login Supabase aktif, tambahkan Actions repository secrets `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` dengan nilai dari Supabase Project Settings > API. Gunakan hanya anon/publishable key; jangan pernah menambahkan `service_role` atau secret key.

## 4. Membuat akun Super Owner (sekali)
Akun pemilik yang ditetapkan untuk website ini adalah **rwciutara@gmail.com**.

1. Di Supabase > Authentication > Users, pilih **Add user** dan buat user dengan email `rwciutara@gmail.com` serta kata sandi awal yang dibuat sendiri oleh pemilik. Jangan masukkan kata sandi ke source code, GitHub, atau file panduan.
2. Jika tersedia, tandai email sebagai terverifikasi/confirmed setelah memastikan alamat email benar-benar milik pemilik.
3. Setelah user dibuat, buka SQL Editor dan jalankan:

```sql
update profiles
set status='approved', rt=null, full_name='Super Owner RW 08'
where lower(email)=lower('rwciutara@gmail.com');

insert into user_roles(user_id, role)
select id, 'super_owner'
from profiles
where lower(email)=lower('rwciutara@gmail.com')
on conflict (user_id, role) do nothing;
```

Super Owner tidak ditempatkan pada RT tertentu (`rt=null`). Jangan mengubah atau memberikan peran Super Owner kepada email lain tanpa persetujuan pemilik.

4. Login melalui halaman Akun > Login Pemilik Website. Setelah login, buka Dashboard Super Owner untuk mengganti kata sandi kapan saja. Jika lupa, gunakan **Lupa kata sandi pemilik?**. Tautan reset dikirim ke email tersebut.
5. Saat email reset dibuka, halaman `/akun?reset=1` menampilkan formulir untuk membuat kata sandi baru. Pastikan URL tersebut diizinkan di Redirect URLs Supabase.
6. Aktifkan MFA/2FA pada akun Supabase dan akun email pemilik. Gunakan kata sandi unik minimal 12 karakter.


## 5. Pengelolaan sehari-hari
- Warga baru: login > isi nama dan RT > admin RW menyetujui di Dashboard admin.
- Menetapkan admin: Dashboard Super Owner > Admin dan hak akses.
- Pergantian pengurus: cabut peran lama, tetapkan peran baru. Data dan audit log tetap tersimpan.
- Admin RW/Super Owner dapat mengganti foto banner, judul utama, slogan, serta isi halaman Profil, Tentang, Tata Tertib, Privasi, Catatan Khusus, dan Sambutan Ketua RW melalui bagian **Banner dan identitas beranda** serta **Pengaturan isi website** di Dashboard admin. Banner menerima JPG/PNG/WebP maksimal 8 MB.
- Jadwal pelayanan dapat ditambah, diedit, disembunyikan/ditampilkan, diurutkan, dan dihapus melalui bagian **Pengaturan Jadwal Pelayanan** di Dashboard admin. Warga melihat jadwal aktif pada halaman Catatan Khusus.
- Admin bidang Keuangan dan Dokumentasi mendapat ruang pengumuman/agenda sesuai bidangnya; akses dibatasi di database.
- Konten pengumuman/agenda dapat dibuat, diedit, dan dihapus oleh admin yang memiliki hak pada bagian tersebut.
- Upload banner dari dashboard membutuhkan migration `005_cms_banner_admin.sql`; file disimpan pada Supabase Storage bucket `site-media`.

## Catatan teknis
- React + TypeScript + Vite + Tailwind + Supabase. Keamanan ditegakkan di database (RLS dan fungsi), bukan di tampilan.
- Lokal: `npm install`, salin `.env.example` ke `.env`, `npm run dev`. Uji hak akses: `npm test`. Build: `npm run build`.
- Catatan LOGIN/LOGOUT dikirim oleh browser; sumber yang lebih lengkap ada di Supabase > Authentication logs.
- Audit log mencatat perubahan data, bukan setiap kali data dibaca.

## Catatan batasan saat ini
Fitur layanan surat, galeri foto/video untuk dokumentasi warga, kas terintegrasi, kalender interaktif, polling, notifikasi push, dan kontak darurat belum dibangun pada paket ini. Penggantian banner beranda sudah tersedia; gambar pratinjau WhatsApp/Google (Open Graph) masih mengikuti file saat deploy dan tidak otomatis ikut berubah ketika banner diganti dari dashboard. Halaman keuangan, dokumentasi, dan pelaporan saat ini berfungsi sebagai ruang konten/pengumuman sesuai hak akses.


## 7. Gambar tautan dan pencarian Google
- Gambar pratinjau tautan tersedia pada `public/og.jpg` (1200 × 630) dan `public/og.png`.
- Metadata Open Graph, Twitter Card, canonical URL, robots, dan schema.org Organization sudah ditambahkan.
- Judul dan deskripsi halaman diperbarui mengikuti rute website.
- Setelah domain produksi ditetapkan, isi `VITE_SITE_URL` di Vercel dengan URL lengkap `https://...` tanpa garis miring di akhir, kemudian deploy ulang.
- Salin `public/sitemap.xml.template` menjadi `public/sitemap.xml`, ganti semua `https://GANTI-DENGAN-DOMAIN-ANDA` dengan domain produksi, lalu tambahkan baris `Sitemap: https://DOMAIN-ANDA/sitemap.xml` di `public/robots.txt`.
- Daftarkan domain di Google Search Console, verifikasi kepemilikan, kirim sitemap, dan minta pengindeksan melalui URL Inspection.
- Pratinjau WhatsApp/Facebook bisa tersimpan di cache. Setelah deploy, minta platform mengambil ulang tautan melalui alat debug/share preview mereka.
- Pengindeksan dan posisi di Google tidak dapat dijamin; bergantung pada domain aktif, akses publik, kualitas konten, dan proses Google.


## 6. Modul Kegiatan, Dokumentasi, dan Keuangan (versi 1.3.1)
1. Jalankan `supabase/migrations/006_kegiatan_keuangan_dokumentasi.sql`, lalu `007_hak_akses_modul_kegiatan.sql` di Supabase SQL Editor setelah migration 001–005.
2. Deploy ulang website.
3. Buka `/admin` dengan akun pengurus yang sudah diberi role.
4. Pada bagian **Manajemen kegiatan, dokumentasi & keuangan**, buat satu catatan untuk setiap kegiatan: rapat RW, kegiatan RT, DKM, pemuda, sosial, kebersihan, pembangunan, PHBN, PHBI, dan kategori lain.
5. Pilih status **Draft** untuk menyimpan sementara. Pilih **Publikasikan** atau **Selesai** agar kegiatan dan dokumentasinya dapat dilihat publik pada halaman `/kegiatan`.
6. Upload foto dokumentasi (JPG, PNG, WebP, maksimal 10 MB per foto).
7. Admin Keuangan, Admin RW, atau Super Owner dapat mencatat pemasukan dan pengeluaran pada kegiatan yang dipilih. Masukkan nominal positif dan uraian transaksi yang jelas. Link bukti/nota bersifat opsional pada versi ini.
8. Tekan **Cetak / Simpan PDF**. Pada dialog cetak browser, pilih printer **Save as PDF** untuk menyimpan dokumen PDF.

### Hak akses modul
- Super Owner dan Admin RW: kelola kegiatan, foto, transaksi, serta hapus data.
- Admin Keuangan: melihat kegiatan yang dipublikasikan dan mencatat transaksi; tidak mengubah metadata atau menghapus transaksi.
- Admin Dokumentasi: melihat kegiatan yang dipublikasikan, mengunggah dan menghapus foto; tidak mengubah metadata kegiatan.
- Admin DKM dan Pemuda: dapat menambahkan/mengelola metadata kegiatan dan mengunggah foto. Admin RT belum diberi hak mengelola modul kegiatan khusus ini agar tidak dapat mengubah kegiatan RT lain; pengelolaan dilakukan Admin RW.
- Warga/publik: hanya melihat kegiatan yang sudah dipublikasikan atau selesai.

### Catatan penting
- Jalankan migration 006 satu kali saja; jangan menghapus atau mengganti migration lama.
- Backup database sebelum menjalankan migration di proyek yang sudah berisi data.
- Laporan PDF dibuat melalui fitur cetak browser. Sertakan tanda tangan basah/pengesahan setelah dicetak jika dibutuhkan.
- Versi ini belum memiliki alur persetujuan transaksi bertingkat, upload file bukti nota langsung, tanda tangan digital, atau ekspor Excel. Kolom link bukti transaksi sudah tersedia.
- ZIP dan struktur migration sudah diperiksa, tetapi build TypeScript/Vite belum dapat diklaim lulus sebelum `npm ci` dan `npm run build` berhasil dijalankan pada lingkungan proyek.


## Catatan koreksi versi 1.3.1
- Memperbaiki reset form setelah operasi async dengan menyimpan referensi form sebelum menunggu respons.
- Menyamakan tombol hapus transaksi dengan kebijakan database: hanya Super Owner dan Admin RW yang dapat menghapus transaksi.
- Memisahkan akses Admin Keuangan dan Admin Dokumentasi dari pengubahan metadata kegiatan.
- Menambahkan migration 007 untuk menyelaraskan hak akses modul kegiatan.
- Migration 007 harus dijalankan setelah migration 006. Jangan menjalankan ulang migration yang sudah pernah diterapkan kecuali melalui prosedur migrasi yang aman.
