import { useEffect, useState, type FormEvent } from 'react'
import { useAuth } from './auth'
import { sb } from './lib'

type StatusPost = {
  id: string; author_id: string; author_name: string; body: string; status: string;
  created_at: string; media_url?: string | null; media_type?: 'image' | 'video' | null;
  post_type?: 'status' | 'umkm'
}
type UmkmPost = {
  id: string; nama_usaha: string; nama_pemilik: string | null; deskripsi: string;
  foto_url: string | null; status: string; created_at: string
}
type FeedPost = {
  id: string; author: string; body: string; created_at: string;
  media_url: string | null; media_type: 'image' | 'video' | null;
  kind: 'status' | 'umkm'; source: 'status' | 'umkm'
}

function waktu(value: string) {
  return new Date(value).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
}

export function Update08() {
  const { uid, profile, login, loading } = useAuth()
  const [rows, setRows] = useState<FeedPost[]>([])
  const [body, setBody] = useState('')
  const [kind, setKind] = useState<'status' | 'umkm'>('status')
  const [file, setFile] = useState<File | null>(null)
  const [sending, setSending] = useState(false)
  const [message, setMessage] = useState('')
  const [refresh, setRefresh] = useState(0)
  const approved = !!uid && profile?.status === 'approved'

  useEffect(() => {
    if (!sb) return
    let active = true
    void (async () => {
      const [s, u] = await Promise.all([
        sb.from('update08_status').select('*').eq('status', 'approved').order('created_at', { ascending: false }),
        sb.from('umkm_usaha').select('id,nama_usaha,nama_pemilik,deskripsi,foto_url,status,created_at').eq('status', 'approved').order('created_at', { ascending: false })
      ])
      if (!active) return
      if (s.error || u.error) setMessage('Sebagian postingan belum dapat dimuat. ' + (s.error?.message || u.error?.message || ''))
      const statusRows = ((s.data ?? []) as StatusPost[]).map(p => ({
        id: p.id, author: p.author_name || 'Warga RW 08', body: p.body, created_at: p.created_at,
        media_url: p.media_url ?? null, media_type: p.media_type ?? null,
        kind: p.post_type === 'umkm' ? 'umkm' as const : 'status' as const, source: 'status' as const
      }))
      const usahaRows = ((u.data ?? []) as UmkmPost[]).map(p => ({
        id: 'umkm-' + p.id, author: p.nama_pemilik || p.nama_usaha || 'UMKM Warga RW 08',
        body: (p.nama_usaha ? p.nama_usaha + '\\n' : '') + p.deskripsi,
        created_at: p.created_at, media_url: p.foto_url, media_type: p.foto_url ? 'image' as const : null,
        kind: 'umkm' as const, source: 'umkm' as const
      }))
      setRows([...statusRows, ...usahaRows].sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at)))
    })()
    return () => { active = false }
  }, [refresh])

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!sb || !uid || !approved || !profile) return
    const value = body.trim()
    if (!value && !file) return
    if (file && file.size > 50 * 1024 * 1024) return setMessage('Ukuran file maksimal 50 MB.')
    setSending(true); setMessage('')
    let media_url: string | null = null
    let media_type: 'image' | 'video' | null = null
    if (file) {
      media_type = file.type.startsWith('video/') ? 'video' : 'image'
      const ext = file.name.split('.').pop()?.toLowerCase() || (media_type === 'video' ? 'mp4' : 'jpg')
      const path = uid + '/update08/' + crypto.randomUUID() + '.' + ext
      const up = await sb.storage.from('umkm-media').upload(path, file, { contentType: file.type, upsert: false })
      if (up.error) { setSending(false); return setMessage('Media belum berhasil diunggah: ' + up.error.message) }
      media_url = sb.storage.from('umkm-media').getPublicUrl(path).data.publicUrl
    }
    const r = await sb.from('update08_status').insert({
      author_id: uid, author_name: profile.full_name || 'Warga RW 08',
      body: value, media_url, media_type, post_type: kind, status: 'pending'
    })
    setSending(false)
    if (r.error) return setMessage('Postingan belum berhasil dikirim: ' + r.error.message)
    setBody(''); setFile(null); setKind('status')
    const picker = document.getElementById('update08-media') as HTMLInputElement | null
    if (picker) picker.value = ''
    setMessage('Postingan berhasil dikirim. Admin RW 08 akan memeriksa sebelum ditampilkan.')
    setRefresh(x => x + 1)
  }

  return <div className="mx-auto grid max-w-2xl gap-3">
    <section className="flex gap-3 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
      <a href="#buat-postingan" className="flex min-w-[76px] flex-col items-center gap-1 text-center text-xs font-semibold"><span className="grid h-16 w-16 place-items-center rounded-full border-[3px] border-blue-600 bg-slate-100 text-3xl text-blue-600">＋</span>Buat Postingan</a>
      {rows.slice(0,5).map(p => <a key={p.source+p.id} href={"#post-"+p.id} className="flex min-w-[76px] flex-col items-center gap-1 text-center text-xs font-semibold"><span className="grid h-16 w-16 place-items-center overflow-hidden rounded-full border-[3px] border-blue-600 bg-slate-100 text-2xl">{p.media_url ? "📷" : "👤"}</span><span className="max-w-[76px] truncate">{p.kind === "umkm" ? "UMKM" : "Update08"}</span></a>)}
      <a href="/08rells" className="flex min-w-[76px] flex-col items-center gap-1 text-center text-xs font-semibold"><span className="grid h-16 w-16 place-items-center rounded-full border-[3px] border-blue-600 bg-slate-100 text-2xl">🎬</span>Galeri08</a>
      <a href="/kegiatan" className="flex min-w-[76px] flex-col items-center gap-1 text-center text-xs font-semibold"><span className="grid h-16 w-16 place-items-center rounded-full border-[3px] border-blue-600 bg-slate-100 text-2xl">📅</span>Kegiatan RW</a>
    </section>
    <section id="buat-postingan" className="card grid gap-3 rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center gap-3">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-emerald-100 text-lg font-bold text-emerald-800">{profile?.full_name?.slice(0,1)?.toUpperCase() || 'W'}</div>
        <div><h2 className="font-bold">Apa yang ingin Anda bagikan?</h2><p className="text-xs text-slate-500">Bagikan kabar, foto, video, atau usaha warga</p></div>
      </div>
      {loading ? <p className="text-sm text-slate-500">Memeriksa akun…</p> : !uid ? <div className="grid gap-2"><p className="text-sm text-slate-600">Semua orang dapat melihat beranda. Masuk dengan Google untuk membuat status, foto, video, atau promosi UMKM.</p><button className="btn w-fit" onClick={() => void login()}>Masuk dengan Google</button></div> : !approved ? <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Akun Google Anda perlu melengkapi profil dan disetujui Admin RW sebelum dapat membuat postingan.</p> : <form className="grid gap-3" onSubmit={submit}>
        <textarea className="inp min-h-24" rows={3} maxLength={3000} value={body} onChange={e => setBody(e.target.value)} placeholder="Apa yang ingin Anda bagikan hari ini?" />
        <label className="grid gap-1 text-sm font-semibold">Jenis postingan
          <select className="inp" value={kind} onChange={e => setKind(e.target.value as 'status' | 'umkm')}>
            <option value="status">Status / kabar warga</option><option value="umkm">Promosi UMKM / usaha warga</option>
          </select>
        </label>
        <div className="grid grid-cols-3 gap-2">
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-50 p-3 text-sm font-semibold"><span className="text-blue-600">📷</span>Foto<input className="sr-only" type="file" accept="image/*" onChange={e => setFile(e.target.files?.[0] ?? null)} /></label>
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-50 p-3 text-sm font-semibold"><span className="text-red-500">🎥</span>Video<input id="update08-media" className="sr-only" type="file" accept="video/*" onChange={e => setFile(e.target.files?.[0] ?? null)} /></label>
          <button type="button" onClick={() => setBody(x => x + (x ? ' ' : '') + '😊')} className="rounded-xl bg-slate-50 p-3 text-sm font-semibold">😊 Perasaan</button>
        </div>
        {file && <p className="text-xs text-slate-500">Media siap diunggah.</p>}
        <button className="btn w-full" disabled={sending || (!body.trim() && !file)}>{sending ? 'Mengirim postingan…' : 'Posting'}</button>
      </form>}
      {message && <p role="status" className="text-sm">{message}</p>}
      <p className="border-t pt-2 text-xs text-slate-500">Setiap postingan diperiksa dan dikendalikan Admin RW 08. Postingan baru tidak langsung tampil sebelum disetujui.</p>
    </section>

    <section className="grid gap-3">
      
      {rows.length ? rows.map(p => <article id={"post-"+p.id} key={p.source + p.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-3 p-4">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sky-100 font-bold text-sky-800">{p.author.slice(0,1).toUpperCase()}</div>
          <div className="min-w-0"><b className="block truncate text-sm text-slate-900">{p.author}</b><span className="text-xs text-slate-500">{waktu(p.created_at)} · {p.kind === 'umkm' ? 'UMKM' : 'Warga'}</span></div>
        </div>
        {p.body && <p className="whitespace-pre-line px-4 pb-3 text-sm leading-6 text-slate-800">{p.body}</p>}
        {p.media_url && (p.media_type === 'video' ? <video className="max-h-[560px] w-full bg-black" src={p.media_url} controls playsInline preload="metadata" /> : <img className="max-h-[560px] w-full bg-slate-50 object-contain" src={p.media_url} alt="Foto postingan warga" loading="lazy" />)}
        <div className="flex items-center justify-between border-t px-3 py-2 text-xs text-slate-500"><span>👍 ❤️ Warga RW 08</span><span>{p.kind === 'umkm' ? 'UMKM warga' : 'Update08'}</span></div>
        <div className="grid grid-cols-3 border-t border-slate-100 text-sm font-semibold text-slate-600">
          <button type="button" className="p-3" onClick={e => e.currentTarget.classList.toggle('text-blue-600')}>👍 Suka</button>
          <button type="button" className="p-3" onClick={() => alert('Fitur komentar belum diaktifkan.')}>💬 Komentar</button>
          <button type="button" className="p-3" onClick={() => { const url=window.location.origin+window.location.pathname+'#post-'+encodeURIComponent(p.id); const text=(p.body || 'Postingan warga RW 08')+' '+url; if(navigator.share) void navigator.share({title:'WARGA RW 08 Ciutara',text,url}).catch(()=>{}); else window.open('https://wa.me/?text='+encodeURIComponent(text),'_blank','noopener,noreferrer') }}>↗ Bagikan</button>
        </div>
      </article>) : <p className="card text-sm text-slate-500">Belum ada postingan yang disetujui Admin.</p>}
    </section>
  </div>
}

export function Update08Admin() {
  const [rows, setRows] = useState<StatusPost[]>([])
  const [message, setMessage] = useState('')
  const [tick, setTick] = useState(0)
  const { roles } = useAuth()
  const allowed = roles.some(r => r.role === 'super_owner' || r.role === 'admin_rw')
  useEffect(() => {
    if (!sb || !allowed) return
    let active = true
    sb.from('update08_status').select('*').order('created_at', { ascending: false })
      .then(r => { if (!active) return; setRows((r.data ?? []) as StatusPost[]); if (r.error) setMessage(r.error.message) })
    return () => { active = false }
  }, [allowed, tick])
  if (!allowed) return null
  async function change(id: string, status: 'approved' | 'rejected') {
    const r = await sb!.from('update08_status').update({ status }).eq('id', id)
    setMessage(r.error?.message ?? (status === 'approved' ? 'Postingan disetujui.' : 'Postingan ditolak.'))
    if (!r.error) setTick(x => x + 1)
  }
  async function remove(id: string) {
    if (!confirm('Hapus postingan ini?')) return
    const r = await sb!.from('update08_status').delete().eq('id', id)
    setMessage(r.error?.message ?? 'Postingan dihapus.')
    if (!r.error) setTick(x => x + 1)
  }
  return <section className="grid gap-3">
    <h2>Pemantauan postingan — Update08</h2>
    {message && <p role="status" className="text-sm">{message}</p>}
    {rows.map(p => <article key={p.id} className="card grid gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2"><b>{p.author_name}</b><span className="text-xs text-slate-500">{p.post_type === 'umkm' ? 'UMKM' : 'Status'} · {p.status} · {waktu(p.created_at)}</span></div>
      <p className="whitespace-pre-line text-sm">{p.body}</p>
      {p.media_url && (p.media_type === 'video' ? <video className="max-h-72 w-full rounded-xl bg-black" src={p.media_url} controls playsInline /> : <img className="max-h-72 w-full rounded-xl object-contain" src={p.media_url} alt="Lampiran postingan" />)}
      <div className="flex flex-wrap gap-2">
        {p.status !== 'approved' && <button className="btn-alt" onClick={() => void change(p.id, 'approved')}>Setujui / Tampilkan</button>}
        {p.status !== 'rejected' && <button className="btn-alt" onClick={() => void change(p.id, 'rejected')}>Tolak</button>}
        <button className="btn-alt border-red-300 text-red-700" onClick={() => void remove(p.id)}>Hapus</button>
      </div>
    </article>)}
    {!rows.length && <p className="text-sm text-slate-500">Belum ada postingan.</p>}
  </section>
}
