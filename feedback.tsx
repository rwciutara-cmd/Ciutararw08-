import { useState, type FormEvent } from 'react'
import { sb, tgl } from './lib'
import { useAuth } from './auth'

type Feedback = {
  id: number
  nama: string
  rt: number
  kategori: string
  judul: string
  pesan: string
  status: string
  tanggapan: string | null
  created_at: string
}

const KATEGORI = ['Saran', 'Kritik', 'Keluhan', 'Informasi', 'Usulan']

export function AspirasiWarga() {
  const { uid, profile, login, loading } = useAuth()
  const [kategori, setKategori] = useState('Saran')
  const [judul, setJudul] = useState('')
  const [pesan, setPesan] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [rows, setRows] = useState<Feedback[]>([])
  const [loaded, setLoaded] = useState(false)

  async function muatRiwayat() {
    if (!uid || !sb) return
    const r = await sb.from('feedback_warga')
      .select('*')
      .eq('user_id', uid)
      .order('created_at', { ascending: false })

    if (r.error) setMsg(r.error.message)
    else setRows((r.data ?? []) as Feedback[])
    setLoaded(true)
  }

  async function kirim(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!uid || !profile || !sb) return

    setBusy(true)
    setMsg('')

    const r = await sb.from('feedback_warga').insert({
      user_id: uid,
      nama: profile.full_name,
      rt: profile.rt,
      kategori,
      judul: judul.trim(),
      pesan: pesan.trim()
    })

    setBusy(false)

    if (r.error) {
      setMsg(r.error.message)
      return
    }

    setJudul('')
    setPesan('')
    setMsg('Aspirasi berhasil dikirim. Terima kasih.')
    await muatRiwayat()
  }

  if (loading) return <p>Memuat akun...</p>

  if (!uid) {
    return <section className="card grid gap-3">
      <h1>Aspirasi Warga RW 08</h1>
      <p>Silakan login untuk menyampaikan aspirasi.</p>
      <button className="btn" onClick={login}>Login dengan Google</button>
    </section>
  }

  if (!profile || profile.status !== 'approved' || !profile.rt) {
    return <section className="card">
      <h1>Aspirasi Warga RW 08</h1>
      <p>Akun harus disetujui pengurus dan data RT harus lengkap.</p>
    </section>
  }

  return <div className="grid gap-5">
    <section className="card grid gap-3">
      <h1>Aspirasi Warga RW 08</h1>
      <p className="text-sm">
        Sampaikan saran, kritik, keluhan, informasi, atau usulan
        kepada pengurus RW 08.
      </p>

      <div className="rounded-lg bg-slate-50 p-3 text-sm">
        <b>{profile.full_name}</b>
        <br />
        RT {profile.rt}
      </div>

      <form className="grid gap-3" onSubmit={kirim}>
        <label className="grid gap-1 text-sm">
          Kategori
          <select className="inp" value={kategori}
            onChange={e => setKategori(e.target.value)}>
            {KATEGORI.map(x => <option key={x}>{x}</option>)}
          </select>
        </label>

        <label className="grid gap-1 text-sm">
          Judul aspirasi
          <input className="inp" required minLength={3}
            maxLength={150} value={judul}
            onChange={e => setJudul(e.target.value)} />
        </label>

        <label className="grid gap-1 text-sm">
          Isi aspirasi
          <textarea className="inp" required minLength={5}
            maxLength={5000} rows={5} value={pesan}
            onChange={e => setPesan(e.target.value)} />
        </label>

        <button className="btn" disabled={busy}>
          {busy ? 'Mengirim...' : 'Kirim aspirasi'}
        </button>
      </form>

      {msg && <p role="status">{msg}</p>}
    </section>

    <section className="grid gap-3">
      <h2>Riwayat aspirasi saya</h2>
      <button className="btn-alt" onClick={muatRiwayat}>
        Lihat riwayat
      </button>

      {loaded && rows.length === 0 &&
        <p className="card">Belum ada aspirasi.</p>}

      {rows.map(x => (
        <article className="card grid gap-2" key={x.id}>
          <b>{x.judul}</b>
          <p className="text-xs text-slate-500">
            {x.kategori} · {tgl(x.created_at)}
          </p>
          <p className="whitespace-pre-line text-sm">{x.pesan}</p>
          <b className="text-sm">Status: {x.status}</b>
          {x.tanggapan &&
            <div className="rounded-lg bg-green-50 p-3 text-sm">
              <b>Tanggapan pengurus</b>
              <p>{x.tanggapan}</p>
            </div>}
        </article>
      ))}
    </section>
  </div>
}
