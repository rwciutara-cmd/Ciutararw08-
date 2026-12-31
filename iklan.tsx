import { useEffect, useState, type FormEvent } from 'react'
import { sb } from './lib'
import { useAuth } from './auth'

type Usaha = {
  id: string; nama_usaha: string; nama_pemilik: string | null; whatsapp: string | null
  alamat: string | null; deskripsi: string; foto_url: string | null; status: string; created_at: string
}

export function Iklan() {
  const [rows, setRows] = useState<Usaha[]>([])
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [pesan, setPesan] = useState('')
  const [foto, setFoto] = useState<File | null>(null)
  const [fotoBesar, setFotoBesar] = useState<{url:string; nama:string} | null>(null)

  async function muat() {
    if (!sb) { setLoading(false); return }
    const r = await sb.from('umkm_usaha').select('*').order('created_at', { ascending: false })
    setRows((r.data ?? []) as Usaha[])
    setLoading(false)
  }
  useEffect(() => { void muat() }, [])

  async function hapusPostingan(u: Usaha) {
    if (!sb || !confirm(`Hapus postingan usaha "${u.nama_usaha}"? Postingan ini akan dihapus untuk semua pengunjung.`)) return
    const r = await sb.from('umkm_usaha').delete().eq('id', u.id)
    if (r.error) { setPesan('Postingan belum berhasil dihapus: ' + r.error.message); return }
    if (u.foto_url) {
      const marker = '/storage/v1/object/public/umkm-media/'
      const pos = u.foto_url.indexOf(marker)
      if (pos >= 0) {
        const path = decodeURIComponent(u.foto_url.slice(pos + marker.length))
        const removed = await sb.storage.from('umkm-media').remove([path])
        setPesan(removed.error ? 'Postingan sudah dihapus, tetapi file fotonya perlu diperiksa.' : 'Postingan dan fotonya berhasil dihapus.')
      } else setPesan('Postingan berhasil dihapus.')
    } else setPesan('Postingan berhasil dihapus.')
    setRows(current => current.filter(row => row.id !== u.id))
  }

  async function daftar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!sb) return setPesan('Layanan database belum tersedia.')
    const form = e.currentTarget
    const f = new FormData(form)
    setSending(true); setPesan('')
    let foto_url: string | null = null
    if (foto) {
      const ext = foto.name.split('.').pop()?.toLowerCase() || 'jpg'
      const path = `${crypto.randomUUID()}.${ext}`
      const up = await sb.storage.from('umkm-media').upload(path, foto, { contentType: foto.type, upsert: false })
      if (up.error) { setSending(false); return setPesan('Foto belum berhasil diunggah: ' + up.error.message) }
      foto_url = sb.storage.from('umkm-media').getPublicUrl(path).data.publicUrl
    }
    const { error } = await sb.from('umkm_usaha').insert({
      nama_usaha: String(f.get('nama')).trim(),
      nama_pemilik: String(f.get('pemilik') || '').trim() || null,
      whatsapp: String(f.get('whatsapp') || '').trim() || null,
      alamat: String(f.get('alamat') || '').trim() || null,
      deskripsi: String(f.get('deskripsi')).trim(),
      foto_url,
      status: 'approved'
    })
    setSending(false)
    if (error) return setPesan('Kiriman belum berhasil: ' + error.message)
    form.reset(); setFoto(null)
    setPesan('Terima kasih! Usaha berhasil diposting dan langsung tampil di halaman UMKM.')
  }

  return <section className="mx-auto grid max-w-4xl gap-5">
    <div className="rounded-2xl bg-navy p-6 text-white">
      <p className="text-sm font-semibold text-green-300">DUKUNG USAHA LOKAL</p>
      <h1 className="mt-2 text-2xl font-bold">UMKM Usaha Warga Ciutara</h1>
      <p className="mt-2 text-sm">Tempat warga Ciutara memperkenalkan usaha, makanan, minuman, produk, dan jasa miliknya. Gratis untuk seluruh warga.</p>
    </div>

    <form className="card grid gap-3" onSubmit={daftar}>
      <h2 className="text-lg font-bold">Masukkan usaha Anda</h2>
      <p className="text-sm text-slate-600">Warga bebas mengirim foto atau poster dan menulis keterangan usaha dengan bahasa sendiri. Tidak dipungut biaya.</p>
      <label>Nama usaha atau produk
        <input className="inp" name="nama" required maxLength={120} placeholder="Contoh: Seblak Teh Nia" />
      </label>
      <label>Nama pemilik (opsional)
        <input className="inp" name="pemilik" maxLength={120} />
      </label>
      <label>Nomor WhatsApp (opsional)
        <input className="inp" name="whatsapp" type="tel" maxLength={25} placeholder="Nomor untuk pemesanan" />
      </label>
      <label>Alamat atau wilayah (opsional)
        <input className="inp" name="alamat" maxLength={250} placeholder="Contoh: RT 20 Kampung Ciutara" />
      </label>
      <label>Naskah / keterangan usaha
        <textarea className="inp" name="deskripsi" rows={5} required maxLength={5000} placeholder="Ceritakan usaha, menu, harga, cara pesan, jam buka, atau informasi lainnya..." />
      </label>
      <label>Foto atau poster makanan / produk (opsional)
        <input className="inp" type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setFoto(e.target.files?.[0] ?? null)} />
        <span className="mt-1 block text-xs text-slate-500">Format JPG, PNG, atau WEBP. Maksimal 8 MB.</span>
      </label>
      {foto && <p className="text-xs text-slate-600">Foto dipilih: {foto.name}</p>}
      <button className="btn" disabled={sending}>{sending ? 'Mengirim...' : 'Kirim usaha saya'}</button>
      {pesan && <p role="status" className="text-sm">{pesan}</p>}
      <p className="text-xs text-slate-500">Postingan langsung tampil di halaman UMKM. Warga maupun Admin RW dapat menghapus postingan yang tidak sesuai.</p>
    </form>

    <section className="grid gap-3">
      <div><h2 className="text-xl font-bold">Usaha Warga Ciutara</h2><p className="text-sm text-slate-600">Kenali dan dukung produk serta jasa tetangga kita.</p></div>
      {loading && <p className="text-sm text-slate-500">Memuat usaha warga...</p>}
      {!loading && !rows.length && <p className="card text-sm text-slate-500">Belum ada usaha yang ditampilkan. Jadilah warga pertama yang memperkenalkan usahanya!</p>}
      {rows.map(u => <article key={u.id} className="card grid gap-3 sm:grid-cols-[220px_1fr]">
        {u.foto_url ? <button type="button" className="block w-full text-left" onClick={() => setFotoBesar({url:u.foto_url!, nama:u.nama_usaha})} aria-label={`Perbesar foto ${u.nama_usaha}`}>
          <img src={u.foto_url} alt={u.nama_usaha} className="w-full cursor-zoom-in rounded-xl object-cover sm:max-h-64" />
          <span className="mt-1 block text-xs text-slate-500">Ketuk foto untuk memperbesar</span>
        </button> : <div className="flex min-h-36 items-center justify-center rounded-xl bg-slate-100 text-4xl">🛍️</div>}
        <div className="min-w-0">
          <h3 className="text-lg font-bold">{u.nama_usaha}</h3>
          {u.nama_pemilik && <p className="text-xs text-slate-500">Pemilik: {u.nama_pemilik}</p>}
          {u.alamat && <p className="mt-1 text-xs text-slate-500">{u.alamat}</p>}
          <p className="mt-3 whitespace-pre-line text-sm">{u.deskripsi}</p>
          {u.whatsapp && <a className="btn-alt mt-3 inline-flex" href={`https://wa.me/${u.whatsapp.replace(/\D/g, '').replace(/^0/, '62')}`} target="_blank" rel="noreferrer">Hubungi penjual via WhatsApp</a>}
          <button type="button" className="btn-alt mt-3 inline-flex border border-red-300 text-red-700" onClick={() => void hapusPostingan(u)}>Hapus postingan</button>
        </div>
      </article>)}
      {fotoBesar && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-3" role="dialog" aria-modal="true" aria-label={`Foto ${fotoBesar.nama}`} onClick={() => setFotoBesar(null)}>
        <button type="button" className="absolute right-4 top-4 rounded-full bg-white px-4 py-2 font-bold text-slate-900" onClick={() => setFotoBesar(null)}>Tutup ✕</button>
        <img src={fotoBesar.url} alt={fotoBesar.nama} className="max-h-[88vh] max-w-full object-contain" onClick={e => e.stopPropagation()} />
      </div>}
    </section>
  </section>
}

export function UmkmAdmin() {
  const { roles } = useAuth()
  const boleh = roles.some(r => r.role === 'super_owner' || r.role === 'admin_rw')
  const [rows, setRows] = useState<Usaha[]>([])
  const [msg, setMsg] = useState('')
  const [tick, setTick] = useState(0)
  useEffect(() => {
    if (!sb || !boleh) return
    void sb.from('umkm_usaha').select('*').order('created_at', { ascending: false }).then(r => {
      setRows((r.data ?? []) as Usaha[])
      if (r.error) setMsg(r.error.message)
    })
  }, [boleh, tick])
  if (!boleh) return null
  async function status(id: string, next: string) {
    const r = await sb!.from('umkm_usaha').update({ status: next }).eq('id', id)
    setMsg(r.error?.message ?? 'Status usaha diperbarui.')
    setTick(x => x + 1)
  }
  async function hapus(u: Usaha) {
    if (!confirm(`Hapus usaha "${u.nama_usaha}"?`)) return
    const r = await sb!.from('umkm_usaha').delete().eq('id', u.id)
    if (r.error) { setMsg('Usaha belum berhasil dihapus: ' + r.error.message); return }
    if (u.foto_url) {
      const marker = '/storage/v1/object/public/umkm-media/'
      const pos = u.foto_url.indexOf(marker)
      if (pos >= 0) {
        const path = decodeURIComponent(u.foto_url.slice(pos + marker.length))
        const removed = await sb!.storage.from('umkm-media').remove([path])
        setMsg(removed.error ? 'Postingan sudah dihapus. File foto di penyimpanan perlu diperiksa admin.' : 'Postingan dan foto berhasil dihapus.')
      } else setMsg('Postingan berhasil dihapus.')
    } else setMsg('Postingan berhasil dihapus.')
    setTick(x => x + 1)
  }
  return <section className="grid gap-3">
    <h2>Pengelolaan UMKM Usaha Warga</h2>
    {msg && <p role="status" className="text-sm">{msg}</p>}
    {rows.map(u => <div key={u.id} className="card grid gap-2 sm:grid-cols-[100px_1fr]">
      {u.foto_url && <img src={u.foto_url} alt="" className="w-full rounded-lg object-cover" />}
      <div><b>{u.nama_usaha}</b><p className="text-xs text-slate-500">{u.nama_pemilik || 'Tanpa nama pemilik'} · {u.status}</p>
        <p className="whitespace-pre-line text-sm">{u.deskripsi}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {u.status !== 'approved' && <button className="btn-alt" onClick={() => void status(u.id, 'approved')}>Setujui / Tampilkan</button>}
          {u.status === 'approved' && <button className="btn-alt" onClick={() => void status(u.id, 'pending')}>Sembunyikan</button>}
          <button className="btn-alt" onClick={() => void hapus(u)}>Hapus</button>
        </div>
      </div>
    </div>)}
    {!rows.length && <p className="text-sm text-slate-500">Belum ada kiriman usaha.</p>}
  </section>
}
