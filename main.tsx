import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import './index.css'
import { AuthProvider, useAuth } from './auth'
import { appUrl, assetUrl } from './lib'
import { Beranda, Halaman, Profil, Tentang, Tertib, Privasi, CatatanKhusus } from './pages'
import { Akun } from './account'
import { Admin, Owner } from './admin'
import { ContactPublic, useSiteSettings } from './settings'
import { ActivityFinancePublic, ActivityPublic } from './activity'
import { Iklan } from './iklan'
import { KritikSaran } from './kritik-saran'
import { Rells } from './08rells'
import { Update08 } from './update08'
const MENU = [['/profil', 'Profil'], ['/', 'Beranda'], ['/kegiatan', 'Kegiatan'], ['/catatan-khusus', 'Catatan'], ['/08rells', 'Galeri08']]
function Layout() {
  const [open, setOpen] = useState(false)
  const { uid } = useAuth()
  const branding = useSiteSettings()
  const { pathname } = useLocation()
  useEffect(() => {
    const labels: Record<string, string> = {
      '/': 'Beranda', '/profil': 'Profil RW 08', '/kegiatan': 'Agenda Kegiatan',
      '/phbn': 'PHBN', '/phbi': 'PHBI', '/informasi': 'Informasi Warga',
      '/kebersihan': 'Kebersihan dan Kerja Bakti', '/dkm': 'DKM', '/pemuda': 'Pemuda',
      '/pembangunan': 'Pembangunan', '/keuangan': 'Informasi Keuangan',
      '/dokumentasi': 'Dokumentasi', '/pelanggaran': 'Pelaporan',
      '/catatan-khusus': 'Catatan Khusus Warga', '/tentang': 'Tentang Website',
      '/tata-tertib': 'Tata Tertib', '/privasi': 'Kebijakan Privasi',
      '/kritik-saran': 'Kritik dan Saran Warga RW 08', '/08rells': 'Galeri Video — 08Rells Warga Ciutara', '/galery08': 'Update08 — Status dan UMKM Warga', '/akun': 'Akun Warga dan Login', '/admin': 'Dashboard Admin', '/owner': 'Dashboard Super Owner'
    }
    const label = labels[pathname] || 'Informasi Warga'
    document.title = `${label} | WARGA RW 08 Kampung Ciutara`
    const canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null
    if (canonical) canonical.href = `${window.location.origin}${appUrl(pathname)}`
    const description = document.querySelector('meta[name="description"]')
    if (description) description.setAttribute('content',
      `${label} WARGA RW 08 Kampung Ciutara, Desa Pondokkaso Landeuh, Kecamatan Parungkuda, Kabupaten Sukabumi.`)
  }, [pathname])
  const immersiveVideo = pathname === '/08rells'
  return <div className="flex min-h-screen flex-col">
    {!immersiveVideo && <header className="sticky top-0 z-30 border-b border-slate-200 bg-white text-slate-700 shadow-sm">
      {pathname === '/' && <section className="relative h-44 overflow-hidden sm:h-56">
        <img src={assetUrl(branding.banner_url)} alt="Kampung Ciutara RW 08" className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-slate-950/10" />
        <div className="absolute inset-x-0 top-3 flex items-center justify-between px-4">
          <img src={assetUrl('logo.svg')} alt="RW 08 Ciutara" className="h-12 w-12 rounded-xl border border-white/70 bg-white/80 p-1" />
          <div className="flex items-center gap-4 text-xl text-white"><Link to="/informasi" aria-label="Cari">⌕</Link><Link to="/akun" aria-label="Notifikasi">♧</Link><Link to="/akun" aria-label="Akun" className="grid h-10 w-10 place-items-center rounded-full border-2 border-white bg-blue-900 text-sm font-bold">{uid ? 'W' : '👤'}</Link></div>
        </div>
        <div className="absolute bottom-4 left-4 right-4 text-white">
          <p className="text-2xl font-black drop-shadow sm:text-3xl">{branding.home_title || 'RW 08 CIUTARA'}</p>
          <p className="text-sm font-semibold drop-shadow">{branding.home_tagline || 'Bersama Membangun Lingkungan yang Lebih Baik'}</p>
        </div>
      </section>}
      <nav className="mx-auto flex max-w-5xl items-stretch justify-around overflow-x-auto" aria-label="Navigasi utama">
        {[
          ['/', '⌂', 'Beranda'], ['/kegiatan', '▣', 'Kegiatan'], ['/profil', '♟', 'Warga'],
          ['/iklan', '▤', 'UMKM'], ['/08rells', '▧', 'Galeri']
        ].map(([to, icon, label]) => <NavLink key={to} to={to} className={({isActive}) => 'flex min-w-[62px] flex-1 flex-col items-center gap-1 border-b-[3px] px-2 py-2 text-xs font-semibold ' + (isActive ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-600')}>
          <span className="text-xl leading-5">{icon}</span><span>{label}</span>
        </NavLink>)}
        <button type="button" onClick={() => setOpen(!open)} className={'flex min-w-[62px] flex-1 flex-col items-center gap-1 border-b-[3px] px-2 py-2 text-xs font-semibold ' + (open ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-600')}><span className="text-xl leading-5">•••</span><span>Lainnya</span></button>
      </nav>
      {open && <div className="grid grid-cols-3 gap-2 border-t bg-white p-3 text-center text-xs font-semibold">
        <Link to="/akun" onClick={()=>setOpen(false)} className="rounded-xl bg-slate-50 p-3">Akun</Link>
        <Link to="/catatan-khusus" onClick={()=>setOpen(false)} className="rounded-xl bg-slate-50 p-3">Catatan</Link>
        <Link to="/kritik-saran" onClick={()=>setOpen(false)} className="rounded-xl bg-slate-50 p-3">Kritik & Saran</Link>
      </div>}
    </header>}
    <main key={pathname} className={immersiveVideo ? 'w-full flex-1 p-0' : 'mx-auto w-full max-w-5xl flex-1 p-4'}>
      <Routes>
        <Route path="/" element={<Beranda />} />
        <Route path="/profil" element={<Profil />} />
        <Route path="/kegiatan" element={<><Halaman judul="Agenda Kegiatan" kind="agenda" /><div className="mt-8"><ActivityPublic /></div></>} />
        <Route path="/phbn" element={<Halaman judul="Peringatan Hari Besar Nasional" sections={['phbn']} />} />
        <Route path="/phbi" element={<Halaman judul="Peringatan Hari Besar Islam" sections={['phbi']} />} />
        <Route path="/informasi" element={<Halaman judul="Informasi" sections={['umum', 'rt', 'bansos']} />} />
        <Route path="/kebersihan" element={<Halaman judul="Kebersihan dan Kerja Bakti" sections={['kebersihan']} />} />
        <Route path="/dkm" element={<Halaman judul="DKM" sections={['dkm', 'phbi']} />} />
        <Route path="/pemuda" element={<Halaman judul="Pemuda" sections={['pemuda']} />} />
        <Route path="/pembangunan" element={<Halaman judul="Pembangunan" sections={['pembangunan']} />} />
        <Route path="/keuangan" element={<ActivityFinancePublic />} />
        <Route path="/dokumentasi" element={<ActivityPublic />} />
        <Route path="/pelanggaran" element={<Halaman judul="Pelaporan Pelanggaran" sections={['pelanggaran']} />} />
        <Route path="/akun" element={<Akun />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/owner" element={<Owner />} />
        <Route path="/tentang" element={<Tentang />} />
        <Route path="/tata-tertib" element={<Tertib />} />
        <Route path="/privasi" element={<Privasi />} />
        <Route path="/catatan-khusus" element={<CatatanKhusus />} />
        <Route path="/iklan" element={<Iklan />} />
        <Route path="/kritik-saran" element={<KritikSaran />} />
        <Route path="/08rells" element={<Rells />} />
        <Route path="/galery08" element={<Update08 />} />
<Route path="*" element={<p>Halaman tidak ditemukan.</p>} />
      </Routes>
    </main>
    {!immersiveVideo && <footer className="bg-navy p-4 text-center text-sm text-white">
      <p><Link to="/tentang">Tentang</Link> · <Link to="/tata-tertib">Tata Tertib</Link> · <Link to="/privasi">Privasi</Link> · <Link to="/catatan-khusus">Catatan Khusus</Link></p>
      <p className="opacity-70">Kampung Ciutara, Desa Pondokkaso Landeuh, Kecamatan Parungkuda, Kabupaten Sukabumi</p>
      <div className="mx-auto mt-3 w-full max-w-xl text-center"><ContactPublic /></div>
    </footer>}
  </div>
}
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <AuthProvider>
        <Layout />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
)
