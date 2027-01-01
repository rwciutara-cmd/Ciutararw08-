import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import './index.css'
import { AuthProvider, useAuth } from './auth'
import { appUrl, assetUrl } from './lib'
import { Beranda, Halaman, Profil, Tentang, Tertib, Privasi, CatatanKhusus } from './pages'
import { Akun } from './account'
import { Admin, Owner } from './admin'
import { ContactPublic } from './settings'
import { ActivityFinancePublic, ActivityPublic } from './activity'
import { Iklan } from './iklan'
import { KritikSaran } from './kritik-saran'
import { Rells } from './08rells'
import { Update08 } from './update08'
const MENU = [['/profil', 'Profil'], ['/', 'Beranda'], ['/kegiatan', 'Kegiatan'], ['/catatan-khusus', 'Catatan'], ['/galery08', 'Update08'], ['/08rells', 'Galeri Video']]
function Layout() {
  const [open, setOpen] = useState(false)
  const { uid } = useAuth()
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
    {!immersiveVideo && <header className="bg-navy text-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between p-3">
        <Link to="/" className="flex items-center gap-2 font-bold"><img src={assetUrl('logo.svg')} alt="" className="h-9 w-9 rounded-lg ring-1 ring-white/30" />WARGA RW 08</Link>
        <div className="flex gap-3"><Link to="/akun" className="font-semibold">{uid ? 'Akun' : 'Masuk'}</Link>
          <button className="md:hidden" aria-expanded={open} onClick={() => setOpen(!open)}>☰ Menu</button></div>
      </div>
      <nav onClick={() => setOpen(false)} className={`${open ? 'grid' : 'hidden'} mx-auto max-w-5xl gap-1 px-3 pb-3 md:flex md:flex-wrap md:gap-4`}>
        {MENU.map(([to, l]) => <NavLink key={to} to={to} className={({ isActive }) => isActive ? 'font-bold text-green-300' : ''}>{l}</NavLink>)}
      </nav>
    </header>}
    <main key={pathname} className={immersiveVideo ? 'w-full flex-1 p-0' : 'mx-auto w-full max-w-5xl flex-1 p-4'}>
      <Routes>
        <Route path="/" element={<><Beranda /><div className="mt-6"><Update08 /></div></>} />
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
