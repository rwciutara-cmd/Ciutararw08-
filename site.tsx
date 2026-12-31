import { useEffect, useState, type FormEvent } from 'react'
import { assetUrl, sb } from './lib'
import { useAuth } from './auth'

export type PageContent = { slug: string; title: string; body: string }
export function usePageContent(slug: string, fallbackTitle: string, fallbackBody: string) {
  const [content, setContent] = useState<PageContent>({ slug, title: fallbackTitle, body: fallbackBody })
  useEffect(() => {
    if (!sb) return
    sb.from('page_contents').select('slug,title,body').eq('slug', slug).maybeSingle()
      .then(r => { if (r.data) setContent(r.data as PageContent) })
  }, [slug, fallbackTitle, fallbackBody])
  return content
}

const PAGES = [
  ['beranda_sambutan', 'Sambutan Ketua RW'],
  ['profil', 'Profil RW 08'],
  ['tentang', 'Tentang Website'],
  ['tata_tertib', 'Tata Tertib'],
  ['privasi', 'Kebijakan Privasi'],
  ['catatan_khusus', 'Catatan Khusus Warga'],
  ['footer', 'Informasi Footer']
] as const

export function SiteEditor() {
  const { roles, uid } = useAuth()
  const allowed = roles.some(r => ['super_owner', 'admin_rw'].includes(r.role))
  const [slug, setSlug] = useState<string>(PAGES[0][0])
  const [title, setTitle] = useState<string>(PAGES[0][1])
  const [body, setBody] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [bannerUrl, setBannerUrl] = useState(assetUrl('og.jpg'))
  const [homeTitle, setHomeTitle] = useState('WARGA RW 08')
  const [homeTagline, setHomeTagline] = useState('Satu Website untuk Seluruh Warga')
  const [uploadBusy, setUploadBusy] = useState(false)
  useEffect(() => {
    if (!sb || !allowed) return
    sb.from('site_settings').select('banner_url,home_title,home_tagline').eq('id', true).maybeSingle().then(r => {
      if (r.data) { setBannerUrl(assetUrl(r.data.banner_url)); setHomeTitle(r.data.home_title || 'WARGA RW 08'); setHomeTagline(r.data.home_tagline || 'Satu Website untuk Seluruh Warga') }
    })
    sb.from('page_contents').select('slug,title,body').eq('slug', slug).maybeSingle().then(r => {
      if (r.data) { setTitle(r.data.title); setBody(r.data.body) }
      else { setTitle(PAGES.find(p => p[0] === slug)?.[1] ?? slug); setBody('') }
      if (r.error) setMsg(r.error.message)
    })
  }, [slug, allowed])
  if (!allowed) return null
  async function uploadBanner(file?: File) {
    if (!sb) return setMsg('Supabase belum dikonfigurasi. Hubungi pengelola website.')
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return setMsg('Pilih file gambar JPG, PNG, atau WebP.')
    if (file.size > 8 * 1024 * 1024) return setMsg('Ukuran gambar maksimal 8 MB.')
    setUploadBusy(true)
    setMsg('Mengunggah banner…')
    let path: string | undefined
    try {
      const ext = file.type === 'image/jpeg' ? 'jpg' : file.type.split('/')[1]
      path = `banner/utama-${Date.now()}.${ext}`
      const { error: uploadError } = await sb.storage.from('site-media').upload(path, file, {
        upsert: true,
        contentType: file.type,
        cacheControl: '3600'
      })
      if (uploadError) {
        setMsg(`Gagal mengunggah: ${uploadError.message}. Periksa migrasi 005 dan hak akses Admin RW/Super Owner.`)
        return
      }

      const url = sb.storage.from('site-media').getPublicUrl(path).data.publicUrl
      const { data, error: saveError } = await sb.from('site_settings')
        .update({ banner_url: url, updated_at: new Date().toISOString() })
        .eq('id', true)
        .select('id')
        .maybeSingle()
      if (saveError || !data) {
        const reason = saveError?.message ?? 'Pengaturan beranda tidak ditemukan.'
        let cleanupMessage = ''
        try {
          const { error: cleanupError } = await sb.storage.from('site-media').remove([path])
          if (cleanupError) cleanupMessage = ` File sementara juga gagal dihapus: ${cleanupError.message}`
        } catch (cleanupError) {
          cleanupMessage = ` File sementara juga gagal dihapus: ${cleanupError instanceof Error ? cleanupError.message : String(cleanupError)}`
        }
        setMsg(`Foto belum diterapkan di beranda: ${reason}${cleanupMessage}`)
        return
      }

      setBannerUrl(url)
      setMsg('Foto banner berhasil diganti dan ditampilkan di beranda.')
    } catch (e) {
      setMsg(`Upload banner gagal: ${e instanceof Error ? e.message : String(e)}. Periksa konfigurasi Supabase dan hak akses.`)
    } finally {
      setUploadBusy(false)
    }
  }
  async function saveBranding() {
    if (!sb) return
    setBusy(true); setMsg('')
    const r = await sb.from('site_settings').update({ home_title: homeTitle.trim(), home_tagline: homeTagline.trim(), banner_url: bannerUrl, updated_at: new Date().toISOString() }).eq('id', true).select('id').maybeSingle()
    setBusy(false)
    setMsg(r.error ? `Gagal menyimpan identitas beranda: ${r.error.message}` : r.data ? 'Identitas dan tampilan beranda berhasil disimpan.' : 'Tidak ada baris pengaturan yang diperbarui. Periksa hak akses Admin RW/Super Owner.')
  }
  async function simpan(e: FormEvent) {
    e.preventDefault(); if (!sb) return
    setBusy(true); setMsg('')
    const r = await sb.from('page_contents').upsert({ slug, title: title.trim(), body: body.trim(), updated_at: new Date().toISOString(), updated_by: uid }, { onConflict: 'slug' }).select('slug').maybeSingle()
    setBusy(false)
    setMsg(r.error ? `Gagal menyimpan konten halaman: ${r.error.message}` : r.data ? 'Konten halaman berhasil disimpan dan akan tampil sesuai halaman yang dipilih.' : 'Konten tidak tersimpan. Periksa hak akses Admin RW/Super Owner.')
  }
  async function hapusHalaman() {
    if (!sb) return
    const namaHalaman = PAGES.find(p => p[0] === slug)?.[1] ?? slug
    if (!window.confirm(`Hapus perubahan khusus pada halaman "${namaHalaman}" dan kembalikan ke tampilan bawaan?`)) return
    setBusy(true); setMsg('')
    const r = await sb.from('page_contents').delete().eq('slug', slug).select('slug').maybeSingle()
    setBusy(false)
    if (r.error) return setMsg(`Gagal menghapus perubahan halaman: ${r.error.message}`)
    setTitle(namaHalaman); setBody('')
    setMsg(r.data ? 'Perubahan halaman berhasil dihapus. Tampilan bawaan dipulihkan.' : 'Belum ada perubahan khusus untuk halaman ini.')
  }
  return <div className="grid gap-4">
  <section className="card grid gap-3">
    <h2>Banner dan identitas beranda</h2>
    <p className="text-sm text-slate-600">Admin RW dan Super Owner dapat mengganti foto sampul serta tulisan utama langsung dari dashboard.</p>
    <img src={bannerUrl} alt="Pratinjau banner website" className="h-44 w-full rounded-xl object-cover" />
    <label className="grid gap-1 text-sm">Ganti foto banner (JPG, PNG, WebP — maksimal 8 MB)
      <input className="inp" type="file" accept="image/jpeg,image/png,image/webp" disabled={uploadBusy} onChange={e => { void uploadBanner(e.target.files?.[0]); e.currentTarget.value = '' }} />
    </label>
    <label className="grid gap-1 text-sm">Judul utama<input className="inp" maxLength={80} value={homeTitle} onChange={e => setHomeTitle(e.target.value)} /></label>
    <label className="grid gap-1 text-sm">Slogan / keterangan<input className="inp" maxLength={180} value={homeTagline} onChange={e => setHomeTagline(e.target.value)} /></label>
    <button className="btn" type="button" disabled={busy || uploadBusy} onClick={saveBranding}>{busy ? 'Menyimpan…' : 'Simpan identitas beranda'}</button>
    {msg && <p role="status" className="text-sm">{msg}</p>}
  </section>
  <section className="card grid gap-3">
    <h2>Pengaturan isi website</h2>
    <p className="text-sm text-slate-600">Admin RW dan Super Owner dapat mengubah teks halaman tanpa mengedit source code. Perubahan tampil untuk semua pengunjung.</p>
    <label className="grid gap-1 text-sm">Halaman
      <select className="inp" value={slug} onChange={e => setSlug(e.target.value)}>
        {PAGES.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select>
    </label>
    <form className="grid gap-2" onSubmit={simpan}>
      <label className="grid gap-1 text-sm">Judul<input className="inp" value={title} onChange={e => setTitle(e.target.value)} required maxLength={150}/></label>
      <label className="grid gap-1 text-sm">Isi / keterangan<textarea className="inp" rows={8} value={body} onChange={e => setBody(e.target.value)} maxLength={12000}/></label>
      <button className="btn" disabled={busy}>{busy ? 'Memproses…' : 'Simpan Isi Halaman'}</button>
      <button type="button" className="btn-alt border border-red-300 text-red-700" disabled={busy} onClick={hapusHalaman}>Hapus Perubahan Halaman</button>
    </form>
    {msg && <p role="status" className="text-sm">{msg}</p>}
  </section>
  </div>
}
