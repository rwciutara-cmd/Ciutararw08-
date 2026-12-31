import { useEffect, useState, type FormEvent } from 'react'
import { sb } from './lib'
import { useAuth } from './auth'

type Kritik = { id: string; nama: string | null; kategori: string; isi: string; kontak: string | null; status: string; created_at: string }

export function KritikSaran() {
  const [sending, setSending] = useState(false)
  const [message, setMessage] = useState('')
  async function kirim(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!sb) return setMessage('Layanan belum tersedia. Silakan coba kembali.')
    const form = e.currentTarget
    const data = new FormData(form)
    setSending(true); setMessage('')
    const result = await sb.from('kritik_saran').insert({
      nama: String(data.get('nama') || '').trim() || null,
      kategori: String(data.get('kategori')),
      isi: String(data.get('isi') || '').trim(),
      kontak: String(data.get('kontak') || '').trim() || null
    })
    setSending(false)
    if (result.error) return setMessage('Pesan belum berhasil dikirim: ' + result.error.message)
    form.reset()
    setMessage('Terima kasih. Kritik dan saran Anda sudah terkirim kepada pengurus RW 08.')
  }
  return <section className="mx-auto grid max-w-3xl gap-5">
    <div className="rounded-2xl bg-navy p-6 text-white">
      <p className="text-sm font-semibold text-green-300">SUARA WARGA</p>
      <h1 className="mt-2 text-2xl font-bold">Kritik dan Saran Warga RW 08</h1>
      <p className="mt-2 text-sm">Silakan sampaikan kritik, keluhan, ide, atau usulan demi kemajuan Kampung Ciutara. Semua warga bebas menyampaikan pendapat dengan sopan dan bertanggung jawab.</p>
    </div>
    <form className="card grid gap-3" onSubmit={kirim}>
      <h2 className="text-lg font-bold">Sampaikan pendapat Anda</h2>
      <label>Jenis pesan
        <select className="inp" name="kategori" required defaultValue="Saran">
          <option>Saran</option><option>Kritik</option><option>Keluhan</option><option>Usulan</option><option>Apresiasi</option>
        </select>
      </label>
      <label>Nama (opsional)<input className="inp" name="nama" maxLength={100} placeholder="Boleh dikosongkan" /></label>
      <label>Nomor WhatsApp / kontak (opsional)<input className="inp" name="kontak" maxLength={40} placeholder="Jika ingin dihubungi pengurus" /></label>
      <label>Isi kritik, saran, atau usulan
        <textarea className="inp" name="isi" rows={6} required minLength={5} maxLength={5000} placeholder="Tuliskan pendapat atau masukan Anda di sini..." />
      </label>
      <button className="btn" disabled={sending}>{sending ? 'Mengirim...' : 'Kirim Kritik / Saran'}</button>
      {message && <p role="status" className="text-sm">{message}</p>}
      <p className="text-xs text-slate-500">Pesan hanya dapat dibaca oleh Admin RW dan Super Owner. Nama dan kontak tidak wajib diisi. Mohon tidak mencantumkan kata sandi atau data pribadi yang sensitif.</p>
    </form>
  </section>
}

export function KritikSaranAdmin() {
  const { roles } = useAuth()
  const allowed = roles.some(r => r.role === 'super_owner' || r.role === 'admin_rw')
  const [rows, setRows] = useState<Kritik[]>([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  async function load() {
    if (!sb || !allowed) { setLoading(false); return }
    const r = await sb.from('kritik_saran').select('*').order('created_at', { ascending: false })
    setRows((r.data ?? []) as Kritik[])
    setMessage(r.error?.message ?? '')
    setLoading(false)
  }
  useEffect(() => { void load() }, [allowed])
  async function updateStatus(item: Kritik, status: string) {
    if (!sb) return
    const r = await sb.from('kritik_saran').update({ status }).eq('id', item.id)
    if (r.error) setMessage(r.error.message)
    else { setMessage('Status pesan diperbarui.'); await load() }
  }
  async function remove(item: Kritik) {
    if (!sb || !confirm('Hapus pesan kritik/saran ini?')) return
    const r = await sb.from('kritik_saran').delete().eq('id', item.id)
    if (r.error) setMessage(r.error.message)
    else { setRows(current => current.filter(x => x.id !== item.id)); setMessage('Pesan dihapus.') }
  }
  if (!allowed) return null
  return <section className="card grid gap-3">
    <div><h2 className="text-lg font-bold">Kritik dan Saran Warga</h2><p className="text-sm text-slate-600">Pesan yang dikirim warga. Hanya Admin RW dan Super Owner yang dapat melihat dan mengelolanya.</p></div>
    {message && <p role="status" className="text-sm">{message}</p>}
    {loading && <p className="text-sm text-slate-500">Memuat pesan warga...</p>}
    {!loading && !rows.length && <p className="text-sm text-slate-500">Belum ada kritik atau saran masuk.</p>}
    {rows.map(item => <article key={item.id} className="grid gap-2 rounded-lg border border-slate-200 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2"><b>{item.kategori}</b><span className="text-xs text-slate-500">{new Date(item.created_at).toLocaleString('id-ID')}</span></div>
      <p className="whitespace-pre-wrap text-sm">{item.isi}</p>
      <p className="text-xs text-slate-500">Nama: {item.nama || 'Anonim'} · Kontak: {item.kontak || 'Tidak dicantumkan'} · Status: {item.status}</p>
      <div className="flex flex-wrap gap-2">
        {item.status !== 'ditindaklanjuti' && <button className="btn-alt" onClick={() => void updateStatus(item, 'ditindaklanjuti')}>Tandai ditindaklanjuti</button>}
        {item.status !== 'baru' && <button className="btn-alt" onClick={() => void updateStatus(item, 'baru')}>Kembalikan ke baru</button>}
        <button className="btn-alt border border-red-300 text-red-700" onClick={() => void remove(item)}>Hapus</button>
      </div>
    </article>)}
  </section>
}
