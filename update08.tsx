import { useEffect, useState, type FormEvent } from 'react'
import { Iklan } from './iklan'
import { useAuth } from './auth'
import { sb } from './lib'

type StatusPost = { id: string; author_id: string; author_name: string; body: string; status: string; created_at: string }

export function Update08() {
  const { uid, profile, login, loading } = useAuth()
  const [rows, setRows] = useState<StatusPost[]>([])
  const [body, setBody] = useState('')
  const [sending, setSending] = useState(false)
  const [message, setMessage] = useState('')
  const [refresh, setRefresh] = useState(0)
  const approved = !!uid && profile?.status === 'approved'

  useEffect(() => {
    if (!sb) return
    let active = true
    sb.from('update08_status').select('*').eq('status', 'approved').order('created_at', { ascending: false })
      .then(r => { if (!active) return; setRows((r.data ?? []) as StatusPost[]); if (r.error) setMessage(r.error.message) })
    return () => { active = false }
  }, [refresh])

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!sb || !uid || !approved || !profile) return
    const value = body.trim()
    if (!value) return
    setSending(true); setMessage('')
    const r = await sb.from('update08_status').insert({
      author_id: uid, author_name: profile.full_name || 'Warga Ciutara',
      body: value, status: 'pending'
    })
    setSending(false)
    if (r.error) return setMessage('Status belum berhasil dikirim: ' + r.error.message)
    setBody('')
    setMessage('Status berhasil dikirim dan sedang menunggu pemeriksaan Admin RW 08.')
    setRefresh(x => x + 1)
  }

  return <div className="mx-auto grid max-w-4xl gap-5">
    <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-[#102b55] via-[#176b55] to-[#78a83d] p-6 text-white shadow-lg">
      <p className="text-xs font-bold uppercase tracking-[0.25em] text-emerald-100">Ruang berbagi warga</p>
      <h1 className="mt-2 text-4xl font-black">UPDATE<span className="text-lime-300">08</span></h1>
      <p className="mt-2 max-w-xl text-sm leading-6 text-white/90">Status warga, kabar lingkungan, serta promosi UMKM dan usaha warga Kampung Ciutara.</p>
      <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold">
        <span className="rounded-full bg-white/15 px-3 py-2">💬 Status warga</span>
        <span className="rounded-full bg-white/15 px-3 py-2">🛍️ UMKM warga</span>
        <span className="rounded-full bg-white/15 px-3 py-2">🛡️ Dipantau admin</span>
      </div>
    </section>

    <section className="card grid gap-3">
      <div><h2 className="text-lg font-bold">Apa kabar warga hari ini?</h2><p className="text-sm text-slate-600">Bagikan kabar atau informasi positif. Status akan diperiksa admin sebelum tampil.</p></div>
      {loading ? <p className="text-sm text-slate-500">Memeriksa akun…</p> : !uid ? <div className="grid gap-2"><p className="text-sm text-slate-600">Pengunjung dapat membaca postingan. Masuk dengan Google untuk mengirim status atau promosi usaha.</p><button className="btn w-fit" onClick={() => void login()}>Masuk dengan Google</button></div> : !approved ? <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Akun warga perlu melengkapi profil dan menunggu persetujuan Admin RW sebelum dapat mengirim postingan.</p> : <form className="grid gap-2" onSubmit={submit}>
        <textarea className="inp" rows={3} maxLength={3000} value={body} onChange={e => setBody(e.target.value)} placeholder="Tulis kabar atau status Anda..." required />
        <button className="btn w-fit" disabled={sending || !body.trim()}>{sending ? 'Mengirim…' : 'Kirim status'}</button>
      </form>}
      {message && <p role="status" className="text-sm">{message}</p>}
    </section>

    <section className="grid gap-3">
      <div><h2 className="text-xl font-extrabold">Status Warga</h2><p className="text-sm text-slate-600">Postingan terbaru yang sudah disetujui Admin RW 08.</p></div>
      {rows.length ? rows.map(p => <article key={p.id} className="card grid gap-2">
        <div className="flex items-center justify-between gap-2"><b className="text-navy">{p.author_name}</b><span className="text-xs text-slate-400">{new Date(p.created_at).toLocaleString('id-ID')}</span></div>
        <p className="whitespace-pre-line text-sm leading-6">{p.body}</p>
      </article>) : <p className="card text-sm text-slate-500">Belum ada status warga yang ditampilkan.</p>}
    </section>

    <div className="border-t border-slate-200 pt-5">
      <Iklan />
    </div>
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
    setMessage(r.error?.message ?? (status === 'approved' ? 'Status warga disetujui.' : 'Status warga ditolak.'))
    if (!r.error) setTick(x => x + 1)
  }
  async function remove(id: string) {
    if (!confirm('Hapus status warga ini?')) return
    const r = await sb!.from('update08_status').delete().eq('id', id)
    setMessage(r.error?.message ?? 'Status dihapus.')
    if (!r.error) setTick(x => x + 1)
  }
  return <section className="grid gap-3">
    <h2>Pemantauan Status Warga — Update08</h2>
    {message && <p role="status" className="text-sm">{message}</p>}
    {rows.map(p => <article key={p.id} className="card grid gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2"><b>{p.author_name}</b><span className="text-xs text-slate-500">{p.status} · {new Date(p.created_at).toLocaleString('id-ID')}</span></div>
      <p className="whitespace-pre-line text-sm">{p.body}</p>
      <div className="flex flex-wrap gap-2">
        {p.status !== 'approved' && <button className="btn-alt" onClick={() => void change(p.id, 'approved')}>Setujui / Tampilkan</button>}
        {p.status !== 'rejected' && <button className="btn-alt" onClick={() => void change(p.id, 'rejected')}>Tolak</button>}
        <button className="btn-alt border-red-300 text-red-700" onClick={() => void remove(p.id)}>Hapus</button>
      </div>
    </article>)}
    {!rows.length && <p className="text-sm text-slate-500">Belum ada status warga.</p>}
  </section>
}
