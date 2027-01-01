import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { assetUrl, sb, RTS } from './lib'
import { useAuth } from './auth'
import { PostList } from './posts'
import { usePageContent } from './site'
import { useSiteSettings } from './settings'
import { ServiceSchedule } from './service'
import { ActivityPublic } from './activity'

export function Beranda() {
  const { uid, login, error } = useAuth()
  const branding = useSiteSettings()
  const ruang = [
    { icon: '🏘️', title: 'Profil RW', desc: 'Kenali pengurus dan lingkungan RW 08.', to: '/profil' },
    { icon: '🤝', title: 'Pemuda', desc: 'Aktivitas, program, dan kebersamaan pemuda.', to: '/pemuda' },
    { icon: '🕌', title: 'DKM', desc: 'Informasi masjid dan kegiatan keagamaan.', to: '/dkm' },
    { icon: '🇮🇩', title: 'PHBN', desc: 'Peringatan hari besar nasional.', to: '/phbn' },
    { icon: '🌙', title: 'PHBI', desc: 'Peringatan hari besar Islam.', to: '/phbi' },
    { icon: '📅', title: 'Kegiatan RW', desc: 'Agenda dan kegiatan warga terbaru.', to: '/kegiatan' },
    { icon: '🛍️', title: 'Update08', desc: 'Status warga dan promosi UMKM yang tampil di beranda.', to: '/' },
    { icon: '🎬', title: 'Galeri08', desc: 'Video warga layar penuh seperti Reels.', to: '/08rells' },
    { icon: '📷', title: 'Dokumentasi', desc: 'Arsip foto dan dokumentasi kegiatan.', to: '/dokumentasi' },
    { icon: '💰', title: 'Keuangan', desc: 'Informasi keuangan RW yang dipublikasikan.', to: '/keuangan' },
    { icon: '📢', title: 'Informasi', desc: 'Pengumuman dan informasi warga.', to: '/informasi' },
    { icon: '💬', title: 'Kritik dan Saran', desc: 'Sampaikan masukan untuk RW 08.', to: '/kritik-saran' },
  ]
  return <div className="grid gap-6">
    <section className="relative overflow-hidden rounded-2xl">
      <img src={assetUrl(branding.banner_url)} alt="Banner WARGA RW 08 Kampung Ciutara" className="h-72 w-full object-cover" />
      <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-navy/90 to-transparent p-5 text-white">
        <p className="text-3xl font-extrabold">{branding.home_title || 'WARGA RW 08'}</p>
        <p>{branding.home_tagline || 'Pusat Informasi, Kegiatan, dan Kebersamaan Warga Ciutara'}</p>
        <div className="mt-3">{uid ? <Link to="/akun" className="btn">Buka akun saya</Link> : <button className="btn" onClick={login} disabled={!sb}>Login dengan Google</button>}</div>
        {!uid && error && <p role="alert" className="mt-2 text-sm">{error}</p>}
      </div>
    </section>
    <Sambutan />
    <section className="grid gap-3">
      <div>
        <h2 className="text-xl font-bold">Jelajahi RW 08</h2>
        <p className="text-sm text-slate-600">Pilih bagian yang ingin Anda lihat. Setiap bidang memiliki halaman dan informasi tersendiri.</p>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {ruang.map(item => <Link key={item.to} to={item.to} className="card group flex min-h-32 flex-col gap-2 transition hover:-translate-y-0.5 hover:border-daun hover:shadow-md">
          <span className="text-3xl" aria-hidden="true">{item.icon}</span>
          <span className="font-bold text-navy group-hover:text-daun">{item.title}</span>
          <span className="text-xs leading-5 text-slate-600">{item.desc}</span>
        </Link>)}
      </div>
    </section>
    <section className="grid gap-4 md:grid-cols-2">
      <Link to="/08rells" className="group relative flex min-h-52 flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-[#102b55] via-[#176b55] to-[#78a83d] p-5 text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg">
        <div className="pointer-events-none absolute -right-5 -top-8 text-8xl opacity-15" aria-hidden="true">✦</div>
        <div><p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-100">Lapak & kreativitas warga</p><h2 className="mt-2 text-3xl font-black">GALERY<span className="text-lime-300">08</span></h2><p className="mt-2 max-w-xs text-sm text-white/90">Jualan, berbagi foto, dan video hiburan warga Ciutara.</p></div>
        <span className="mt-5 inline-flex w-fit rounded-full bg-white px-4 py-2 text-sm font-bold text-emerald-950 group-hover:bg-lime-200">Buka Galeri08 →</span>
      </Link>
      <div>
        <h2 className="mb-2">Seluruh kegiatan warga RW 08</h2>
        <p className="mb-2 text-sm text-slate-600">Agenda, dokumentasi, dan aktivitas lingkungan yang telah dipublikasikan pengurus.</p>
        <ActivityPublic limit={100} heading={false} />
        <Link to="/kegiatan" className="mt-2 inline-block text-sm font-semibold text-daun">Buka halaman kegiatan →</Link>
      </div>
    </section>
  </div>
}
function Sambutan() {
  const c = usePageContent('beranda_sambutan', 'Sambutan Ketua RW', 'Sambutan resmi belum tersedia.')
  return <section className="card"><h2>{c.title}</h2><p className="whitespace-pre-line text-sm">{c.body}</p></section>
}

export const Halaman = ({ judul, sections, kind }: { judul: string; sections?: string[]; kind?: string }) =>
  <div className="grid gap-4"><h1>{judul}</h1><PostList sections={sections} kind={kind} search /></div>

export const Profil = () => {
  const fallback = `Kampung Ciutara, RW 08, Desa Pondokkaso Landeuh, Kecamatan Parungkuda, Kabupaten Sukabumi, Jawa Barat, Indonesia.\nWilayah: ${RTS.map(r => `RT ${r}`).join(', ')}.`
  const content = usePageContent('profil', 'Profil RW 08', fallback)
  return <div className="grid gap-4"><h1>{content.title}</h1><div className="card whitespace-pre-line">{content.body || fallback}</div></div>
}

const Teks = ({ slug, judul, isi }: { slug: string; judul: string; isi: [string, string[]][] }) => {
  const fallback = isi.map(([h, lines]) => `${h}\n${lines.map(x => `• ${x}`).join('\n')}`).join('\n\n')
  const content = usePageContent(slug, judul, fallback)
  return <div className="grid gap-3"><h1>{content.title}</h1><div className="card whitespace-pre-line text-sm">{content.body || fallback}</div><p className="text-xs text-slate-500">Informasi dapat diperbarui oleh pengurus yang berwenang.</p></div>
}

export const Tentang = () => <Teks slug="tentang" judul="Tentang Website" isi={[
  ['Tujuan', ['Pusat informasi, komunikasi, pelayanan, kegiatan, dan dokumentasi warga RW 08.']],
  ['Visi', ['Lingkungan RW 08 yang rukun, terbuka, dan saling membantu.']],
  ['Misi', ['Menyampaikan informasi resmi dengan cepat.', 'Menata administrasi warga dengan aman.', 'Mendorong partisipasi warga.']],
  ['Manfaat untuk warga', ['Pengumuman resmi dan jadwal kegiatan dalam satu tempat.']],
  ['Manfaat untuk RT dan RW', ['Koordinasi antar-RT lebih mudah dan arsip tersimpan.']],
  ['Manfaat untuk DKM dan Pemuda', ['Mengelola pengumuman dan agenda organisasi.']],
  ['Versi', ['0.1 (tahap 1). Pengelola: pengurus RW 08.']]]} />
export const Tertib = () => <Teks slug="tata_tertib" judul="Tata Tertib" isi={[
  ['Dilarang', ['Menghina warga', 'Menyebarkan berita bohong atau fitnah', 'Memprovokasi', 'Mengunggah pornografi atau konten melanggar hukum', 'Menyebarkan data pribadi tanpa izin', 'Menipu atau mengirim spam', 'Menyalahgunakan akun admin', 'Mengganggu ketertiban', 'Menyalahgunakan foto dan video orang lain']],
  ['Tindakan', ['Peringatan, penghapusan konten, pembatasan sementara, atau penonaktifan setelah pemeriksaan.']],
  ['Pelaporan dan banding', ['Sampaikan langsung kepada pengurus RW atau RT.']]]} />
export const Privasi = () => <Teks slug="privasi" judul="Kebijakan Privasi" isi={[
  ['Data yang dikumpulkan', ['Dari Google Sign-In: nama dan alamat email. Password Google tidak pernah kami terima atau simpan.', 'Diisi sendiri: nama, nomor HP (opsional), dan RT.', 'Catatan aktivitas: waktu login, logout, dan perubahan data.', 'Saat ini website belum mengumpulkan data KK, NIK, foto, atau video.']],
  ['Tujuan', ['Verifikasi warga, pengaturan hak akses, dan keamanan.']],
  ['Penyimpanan dan akses', ['Data disimpan di Supabase. Profil hanya dapat dilihat pemiliknya, admin RT wilayahnya, admin RW, dan Super Owner.', 'Data warga tidak dijual.']],
  ['Hak Anda (UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi)', ['Melihat dan memperbaiki data.', 'Menghapus akun melalui menu Akun. Profil dan peran dihapus; catatan audit hanya menyimpan ID acak akun.']],
  ['Pengaduan privasi', ['Hubungi pengurus RW 08.']]]} />


const CATATAN_DEFAULT = `PENGUMUMAN DAN INFORMASI RESMI
Periksa tanggal, waktu, lokasi, dan pihak penerbit setiap informasi. Utamakan pengumuman yang diterbitkan pengurus RW atau RT. Jika informasi belum jelas, konfirmasikan kepada pengurus sebelum menyebarkannya.

KEAMANAN DAN KERAHASIAAN DATA
Jangan membagikan NIK, nomor KK, alamat lengkap, nomor telepon, kata sandi, kode OTP, atau dokumen pribadi di kolom publik maupun grup yang tidak resmi. Admin tidak akan meminta kata sandi atau kode OTP.

PENGGUNAAN AKUN WARGA
Gunakan akun milik sendiri dan isi data dengan benar. Jangan meminjamkan akun admin. Jika berganti perangkat, kehilangan akses, atau menemukan aktivitas mencurigakan, segera hubungi pengurus yang berwenang.

PENYAMPAIAN KELUHAN DAN SARAN
Sampaikan keluhan dengan bahasa sopan, jelas, dan disertai waktu serta lokasi kejadian bila diperlukan. Hindari menyebarkan tuduhan atau identitas pihak lain di ruang publik. Pengurus dapat meminta keterangan tambahan untuk menindaklanjuti laporan.

KEGIATAN, KERJA BAKTI, DAN LINGKUNGAN
Perhatikan pengumuman resmi mengenai jadwal kegiatan, titik kumpul, perlengkapan, dan pembagian tugas. Jadwal dan penanggung jawab kegiatan harus dikonfirmasi oleh panitia atau pengurus sebelum diumumkan sebagai keputusan.

BANTUAN SOSIAL DAN KEUANGAN
Informasi bantuan, iuran, sumbangan, atau kas harus disertai keterangan tujuan, penanggung jawab, dan bukti yang dapat diperiksa. Jangan mengirim uang ke rekening pribadi yang belum dikonfirmasi melalui kanal resmi pengurus.

DOKUMENTASI FOTO DAN VIDEO
Mintalah izin sebelum mengunggah foto atau video yang menampilkan warga secara jelas, terutama anak-anak. Hindari mengunggah dokumen keluarga, kartu identitas, atau informasi pribadi.

KONTAK DAN JADWAL PELAYANAN
Kontak narahubung pengurus ditampilkan pada bagian Kontak Pengurus di bawah website. Jadwal pelayanan dan prosedur administrasi akan ditampilkan setelah diverifikasi dan disahkan oleh pengurus RW.

PEMBARUAN CATATAN
Catatan ini merupakan panduan awal. Perubahan aturan, jadwal, kontak, dan prosedur hanya berlaku setelah diperiksa dan disahkan oleh pengurus RW 08. Periksa tanggal pembaruan sebelum mengikuti informasi.`
export function CatatanKhusus() {
  const content = usePageContent('catatan_khusus', 'Catatan Khusus Warga RW 08', CATATAN_DEFAULT)
  const sections = content.body.split(/\n(?=[A-Z][A-Z ,&-]{4,}\n)/)
  return <div className="grid gap-4">
    <section className="rounded-2xl bg-gradient-to-br from-navy to-slate-700 p-5 text-white">
      <p className="text-xs font-semibold uppercase tracking-widest text-green-200">Pusat panduan warga</p>
      <h1 className="mt-2 text-2xl font-extrabold text-white">{content.title}</h1>
      <p className="mt-2 text-sm text-white/80">Hal-hal penting agar informasi, kegiatan, dan komunikasi warga tetap tertib, aman, dan saling menghargai.</p>
    </section>
    <div className="grid gap-3 md:grid-cols-2">
      {sections.map((section, i) => {
        const lines = section.split('\n')
        const heading = lines[0]
        const body = lines.slice(1).join('\n').trim()
        return <article key={i} className="card border-l-4 border-l-daun">
          <h2 className="mb-2">{heading}</h2>
          <p className="whitespace-pre-line text-sm leading-6 text-slate-700">{body || section}</p>
        </article>
      })}
    </div>
    <ServiceSchedule />
    <p className="rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-900">Catatan: isi panduan dapat diubah oleh Admin RW atau Super Owner. Jadwal pelayanan yang tampil adalah jadwal aktif yang dimasukkan melalui Dashboard Admin. Pastikan jadwal telah disahkan oleh pengurus sebelum diumumkan.</p>
  </div>
}
