import { useEffect, useState, type FormEvent } from 'react'
import { sb } from './lib'
import { useAuth } from './auth'

type Jadwal = {
  id: string
  service_name: string
  day_label: string
  start_time: string
  end_time: string
  location: string | null
  notes: string | null
  is_active: boolean
  sort_order: number
}

const EMPTY = { service_name: '', day_label: 'Senin', start_time: '08:00', end_time: '12:00', location: '', notes: '', is_active: true, sort_order: 0 }
const DAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu', 'Sesuai Kesepakatan']

export function ServiceSchedule() {
  const [rows, setRows] = useState<Jadwal[]>([])
  const [error, setError] = useState('')
  useEffect(() => {
    if (!sb) return
    sb.from('service_schedules').select('*').eq('is_active', true).order('sort_order').order('day_label')
      .then(r => { setRows((r.data ?? []) as Jadwal[]); setError(r.error?.message ?? '') })
  }, [])
  return <section className="grid gap-3">
    <div><h2 className="text-lg font-bold text-navy">Jadwal Pelayanan Warga</h2><p className="text-sm text-slate-600">Periksa jadwal terbaru sebelum datang ke tempat pelayanan.</p></div>
    {error && <p className="card text-sm text-red-700">Jadwal belum dapat dimuat: {error}</p>}
    {!error && rows.length === 0 && <p className="card text-sm text-slate-600">Jadwal pelayanan belum diumumkan. Silakan tanyakan kepada pengurus RT/RW.</p>}
    {rows.map(j => <article key={j.id} className="card border-l-4 border-l-daun">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div><h3 className="font-bold text-navy">{j.service_name}</h3><p className="text-sm font-semibold text-daun">{j.day_label}</p></div>
        <span className="rounded-full bg-green-50 px-3 py-1 text-sm font-semibold text-green-800">{j.start_time.slice(0,5)}–{j.end_time.slice(0,5)}</span>
      </div>
      {j.location && <p className="mt-2 text-sm">📍 {j.location}</p>}
      {j.notes && <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{j.notes}</p>}
    </article>)}
  </section>
}

export function ServiceScheduleAdmin() {
  const { roles, uid } = useAuth()
  const allowed = roles.some(r => ['super_owner', 'admin_rw'].includes(r.role))
  const [rows, setRows] = useState<Jadwal[]>([])
  const [form, setForm] = useState(EMPTY)
  const [editing, setEditing] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [refresh, setRefresh] = useState(0)
  useEffect(() => {
    if (!sb || !allowed) return
    sb.from('service_schedules').select('*').order('sort_order').order('day_label')
      .then(r => { setRows((r.data ?? []) as Jadwal[]); setMessage(r.error?.message ?? '') })
  }, [allowed, refresh])
  if (!allowed) return null
  function reset() { setForm(EMPTY); setEditing(null) }
  async function save(e: FormEvent) {
    e.preventDefault()
    if (!sb) return
    setBusy(true); setMessage('')
    const payload = { ...form, updated_by: uid, updated_at: new Date().toISOString(), service_name: form.service_name.trim(), location: form.location.trim() || null, notes: form.notes.trim() || null }
    const result = editing
      ? await sb.from('service_schedules').update(payload).eq('id', editing)
      : await sb.from('service_schedules').insert(payload)
    setBusy(false)
    if (result.error) { setMessage(result.error.message); return }
    setMessage('Jadwal pelayanan berhasil disimpan dan diperbarui.')
    reset(); setRefresh(x => x + 1)
  }
  async function remove(id: string) {
    if (!sb || !confirm('Hapus jadwal pelayanan ini?')) return
    const result = await sb.from('service_schedules').delete().eq('id', id)
    setMessage(result.error?.message ?? 'Jadwal dihapus.')
    setRefresh(x => x + 1)
  }
  function edit(row: Jadwal) {
    setEditing(row.id)
    setForm({ service_name: row.service_name, day_label: row.day_label, start_time: row.start_time.slice(0,5), end_time: row.end_time.slice(0,5), location: row.location ?? '', notes: row.notes ?? '', is_active: row.is_active, sort_order: row.sort_order })
  }
  return <section className="card grid gap-3">
    <div><h2>Pengaturan Jadwal Pelayanan</h2><p className="text-sm text-slate-600">Admin RW dan Super Owner dapat menambah, mengubah, mengaktifkan, atau menghapus jadwal. Jadwal aktif tampil pada halaman Catatan Khusus.</p></div>
    <form onSubmit={save} className="grid gap-2">
      <label className="grid gap-1 text-sm">Nama pelayanan<input className="inp" required maxLength={120} placeholder="Contoh: Pelayanan administrasi warga" value={form.service_name} onChange={e => setForm({...form, service_name:e.target.value})}/></label>
      <label className="grid gap-1 text-sm">Hari<select className="inp" value={form.day_label} onChange={e => setForm({...form, day_label:e.target.value})}>{DAYS.map(d => <option key={d}>{d}</option>)}</select></label>
      <div className="grid grid-cols-2 gap-2">
        <label className="grid gap-1 text-sm">Mulai<input className="inp" type="time" required value={form.start_time} onChange={e => setForm({...form, start_time:e.target.value})}/></label>
        <label className="grid gap-1 text-sm">Selesai<input className="inp" type="time" required value={form.end_time} onChange={e => setForm({...form, end_time:e.target.value})}/></label>
      </div>
      <label className="grid gap-1 text-sm">Lokasi<input className="inp" maxLength={200} placeholder="Tempat pelayanan" value={form.location} onChange={e => setForm({...form, location:e.target.value})}/></label>
      <label className="grid gap-1 text-sm">Catatan<textarea className="inp" rows={2} maxLength={1000} placeholder="Persyaratan atau keterangan tambahan" value={form.notes} onChange={e => setForm({...form, notes:e.target.value})}/></label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.is_active} onChange={e => setForm({...form, is_active:e.target.checked})}/>Tampilkan kepada warga</label>
      <label className="grid gap-1 text-sm">Urutan tampilan<input className="inp" type="number" min={0} max={999} value={form.sort_order} onChange={e => setForm({...form, sort_order:Number(e.target.value)})}/></label>
      <div className="flex flex-wrap gap-2"><button className="btn" disabled={busy}>{busy ? 'Menyimpan…' : editing ? 'Simpan perubahan' : 'Tambah jadwal'}</button>{editing && <button type="button" className="btn-alt" onClick={reset}>Batal edit</button>}</div>
    </form>
    {message && <p role="status" className="text-sm">{message}</p>}
    <div className="grid gap-2">
      <h3 className="font-semibold">Daftar jadwal ({rows.length})</h3>
      {rows.map(row => <div key={row.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm">
        <div><b>{row.service_name}</b><p>{row.day_label} · {row.start_time.slice(0,5)}–{row.end_time.slice(0,5)} · {row.is_active ? 'Aktif' : 'Disembunyikan'}</p></div>
        <div className="flex gap-2"><button type="button" className="btn-alt" onClick={() => edit(row)}>Edit</button><button type="button" className="btn-alt" onClick={() => remove(row.id)}>Hapus</button></div>
      </div>)}
    </div>
  </section>
}
