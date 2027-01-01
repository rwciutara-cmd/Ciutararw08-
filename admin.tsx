import { useEffect, useState, type FormEvent } from 'react'
import { sb, RTS, ROLES, SECTIONS, STATUS, tgl, type Profile, type Role, type Post } from './lib'
import { useAuth } from './auth'
import { PostCard, usePosts } from './posts'
import { SiteEditor } from './site'
import { ServiceScheduleAdmin } from './service'
import { OwnerSettings } from './settings'
import { DataKK } from './data-kk'
import { ActivityAdmin } from './activity'
import { UmkmAdmin } from './iklan'
import { KritikSaranAdmin } from './kritik-saran'
import { Update08Admin } from './update08'
import { RellsAdmin } from './08rells'

function useRows<T>(table: string, order: string, limit = 500) {
  const [rows, setRows] = useState<T[]>([]); const [n, setN] = useState(0); const [error, setError] = useState(''); const [loading, setLoading] = useState(!!sb)
  useEffect(() => {
    let active = true
    setLoading(true)
    if (!sb) { setRows([]); setError('Supabase belum dikonfigurasi.'); setLoading(false); return }
    void (async () => {
      try {
        const r = await sb.from(table).select('*').order(order, { ascending: false }).limit(limit)
        if (!active) return
        setRows((r.data ?? []) as T[])
        setError(r.error?.message ?? '')
      } catch (e) {
        if (!active) return
        setRows([])
        setError(e instanceof Error ? e.message : String(e))
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => { active = false }
  }, [table, order, limit, n])
  return { rows, error, loading, reload: () => setN(x => x + 1) }
}

export function Admin() {
  const { roles, uid, loading } = useAuth()
  const has = (r: string) => roles.some(x => x.role === r)
  const rw = has('super_owner') || has('admin_rw')
  const rtSaya = roles.find(r => r.role === 'admin_rt')?.rt ?? null
  const boleh = Object.keys(SECTIONS).filter(s => rw || (s === 'rt' && rtSaya) || (['dkm', 'phbi'].includes(s) && has('admin_dkm')) || (s === 'pemuda' && has('admin_pemuda')) || (s === 'keuangan' && has('admin_keuangan')) || (['dokumentasi', 'pelanggaran'].includes(s) && has('admin_dokumentasi')))
  if (loading) return <p>Memuat…</p>
  if (!roles.length) return <p className="card">Halaman ini khusus admin.</p>
  return <div className="grid gap-6"><h1>Dashboard admin</h1>
    {rw && (
  <>
    <OwnerSettings />
    <SiteEditor />
    <ServiceScheduleAdmin />
    <DataKK />
  </>
)}
    {(rw || rtSaya) && <Warga bolehUbah={rw} />}
    {boleh.length > 0 && <Konten sections={boleh} rw={rw} rtSaya={rtSaya} uid={uid!} />}
    <ActivityAdmin />
    <Update08Admin />
    <UmkmAdmin />
    <RellsAdmin />
    <KritikSaranAdmin />
  </div>
}

function Warga({ bolehUbah }: { bolehUbah: boolean }) {
  const { uid } = useAuth()
  const { rows, error, loading, reload } = useRows<Profile>('profiles', 'created_at')
  const [q, setQ] = useState(''); const [msg, setMsg] = useState('')
  async function ubah(id: string, status: string) {
    if (status !== 'approved' && !confirm(`${STATUS[status]}: lanjutkan?`)) return
    const r = await sb!.rpc('set_account_status', { p_user: id, p_status: status })
    setMsg(r.error?.message ?? 'Status diperbarui.'); reload()
  }
  const list = rows.filter(p => `${p.full_name} ${p.email} RT ${p.rt}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => Number(b.status === 'pending') - Number(a.status === 'pending'))
  return <section className="grid gap-2"><h2>{bolehUbah ? 'Persetujuan dan akun warga' : 'Akun warga RT Anda'}</h2>
    <input className="inp" placeholder="Cari nama, email, RT…" value={q} onChange={e => setQ(e.target.value)} />
    {(msg || error) && <p role="status" className="text-sm">{msg || error}</p>}
    {loading && <p className="text-sm text-slate-500">Memuat akun warga…</p>}
    {list.map(p => <div key={p.id} className="card text-sm">
      <p className="font-semibold">{p.full_name || '(belum diisi)'} · {p.rt ? `RT ${p.rt}` : 'RT belum dipilih'}</p>
      <p>{p.email} {p.phone}</p><p>{STATUS[p.status]}</p>
      {bolehUbah && p.id !== uid && <div className="mt-2 flex gap-2">
        {p.status !== 'approved' && p.rt && <button className="btn-alt" onClick={() => ubah(p.id, 'approved')}>{p.status === 'disabled' ? 'Pulihkan' : 'Setujui'}</button>}
        {p.status === 'pending' && <button className="btn-alt" onClick={() => ubah(p.id, 'rejected')}>Tolak</button>}
        {p.status === 'approved' && <button className="btn-alt" onClick={() => ubah(p.id, 'disabled')}>Nonaktifkan</button>}
      </div>}
    </div>)}
    {!loading && !error && !list.length && <p className="card text-sm text-slate-500">Belum ada akun warga yang cocok.</p>}
  </section>
}

function Konten({ sections, rw, rtSaya, uid }: { sections: string[]; rw: boolean; rtSaya: number | null; uid: string }) {
  const { data, reload } = usePosts({ sections })
  const [edit, setEdit] = useState<Post | null>(null)
  const [section, setSection] = useState(sections[0]); const [msg, setMsg] = useState('')
  const lokal = (s: string) => new Date(new Date(s).getTime() - new Date(s).getTimezoneOffset() * 60000).toISOString().slice(0, 16)
  async function simpan(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget, f = new FormData(form), ev = f.get('waktu') as string
    const kind = String(f.get('jenis'))
    if (kind === 'agenda' && !ev) return setMsg('Agenda harus memiliki tanggal dan waktu.')
    const row = { section, kind: f.get('jenis'), title: f.get('judul'), body: f.get('isi'), location: f.get('lokasi') || null,
      event_at: ev ? new Date(ev).toISOString() : null, is_public: f.get('publik') === 'on',
      rt: section === 'rt' ? (rw ? Number(f.get('rt')) : rtSaya) : null }
    const r = edit ? await sb!.from('posts').update(row).eq('id', edit.id) : await sb!.from('posts').insert({ ...row, author: uid })
    if (r.error) return setMsg(r.error.message)
    setMsg('Tersimpan.'); setEdit(null); form.reset(); reload()
  }
  async function hapus(id: string) {
    if (!confirm('Hapus data ini?')) return
    const r = await sb!.from('posts').delete().eq('id', id); setMsg(r.error?.message ?? 'Dihapus.'); reload()
  }
  const punya = (data ?? []).filter(p => rw || p.section !== 'rt' || p.rt === rtSaya)
  return <section className="grid gap-2"><h2>Pengumuman dan agenda</h2>
    <form key={edit?.id ?? 'baru'} className="card grid gap-2" onSubmit={simpan}>
      <label>Bagian<select className="inp" value={section} onChange={e => setSection(e.target.value)}>{sections.map(s => <option key={s} value={s}>{SECTIONS[s]}</option>)}</select></label>
      {section === 'rt' && (rw ? <label>RT<select className="inp" name="rt" defaultValue={edit?.rt ?? 19}>{RTS.map(r => <option key={r}>{r}</option>)}</select></label> : <p>RT {rtSaya}</p>)}
      <label>Jenis<select className="inp" name="jenis" defaultValue={edit?.kind}><option value="pengumuman">Pengumuman</option><option value="agenda">Agenda</option></select></label>
      <label>Judul<input className="inp" name="judul" required minLength={3} maxLength={150} defaultValue={edit?.title} /></label>
      <label>Isi<textarea className="inp" name="isi" rows={4} maxLength={5000} defaultValue={edit?.body} /></label>
      <label>Waktu (wajib untuk agenda)<input className="inp" type="datetime-local" name="waktu" required={edit?.kind === 'agenda'} defaultValue={edit?.event_at ? lokal(edit.event_at) : ''} /></label>
      <label>Lokasi<input className="inp" name="lokasi" defaultValue={edit?.location ?? ''} /></label>
      <label className="flex gap-2"><input type="checkbox" name="publik" defaultChecked={edit ? edit.is_public : true} />Tampilkan ke publik (tanpa login)</label>
      <div className="flex gap-2"><button className="btn">{edit ? 'Simpan perubahan' : 'Terbitkan'}</button>
        {edit && <button type="button" className="btn-alt" onClick={() => setEdit(null)}>Batal</button>}</div>
      {msg && <p role="status">{msg}</p>}
    </form>
    {punya.map(p => <div key={p.id}><PostCard p={p} /><div className="mt-1 flex gap-2">
      <button className="btn-alt" onClick={() => { setEdit(p); setSection(p.section); scrollTo(0, 0) }}>Edit</button>
      <button className="btn-alt" onClick={() => hapus(p.id)}>Hapus</button></div></div>)}
  </section>
}

type Stat = Record<string, number | string> & { grafik: { periode: string; jumlah: number }[] }
type Log = { id: number; actor: string | null; action: string; target: string | null; detail: object | null; created_at: string }
export function Owner() {
  const { roles, loading } = useAuth()
  if (loading) return <p>Memuat…</p>
  return roles.some(r => r.role === 'super_owner') ? <OwnerIsi /> : <p className="card">Halaman ini khusus Super Owner.</p>
}
function OwnerIsi() {
  const [bucket, setBucket] = useState('day'); const [s, setS] = useState<Stat | null>(null); const [msg, setMsg] = useState('')
  const users = useRows<Profile>('profiles', 'created_at'), peran = useRows<Role>('user_roles', 'user_id'), logs = useRows<Log>('audit_logs', 'id', 100)
  const [sel, setSel] = useState(''); const [role, setRole] = useState('admin_rw'); const [rt, setRt] = useState(19)
  useEffect(() => {
    let active = true
    void (async () => {
      try {
        const r = await sb!.rpc('owner_stats', { p_bucket: bucket })
        if (!active) return
        setS(r.error ? null : r.data)
        setMsg(r.error?.message ?? '')
      } catch (e) {
        if (!active) return
        setS(null)
        setMsg(e instanceof Error ? e.message : String(e))
      }
    })()
    return () => { active = false }
  }, [bucket, logs.rows.length])
  const nama = (id: string | null) => users.rows.find(u => u.id === id)?.full_name || id?.slice(0, 8) || 'sistem'
  async function atur(u: string, ro: string, r: number | null, grant: boolean) {
    if (!confirm(`${grant ? 'Berikan' : 'Cabut'} peran ${ROLES[ro]} untuk ${nama(u)}?`)) return
    const x = await sb!.rpc('set_role', { p_user: u, p_role: ro, p_rt: r, p_grant: grant })
    setMsg(x.error?.message ?? 'Peran diperbarui.'); peran.reload(); logs.reload()
  }
  const max = Math.max(1, ...(s?.grafik.map(g => g.jumlah) ?? []))
  return <div className="grid gap-6"><h1>Dashboard Super Owner</h1>
    {msg && <p role="status" className="card">{msg}</p>}
    {[users, peran, logs].some(x => x.error) && <p role="alert" className="card">Gagal memuat data dashboard: {[users.error, peran.error, logs.error].filter(Boolean).join(' · ')}</p>}
    {s && <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{[['Total pengguna', s.pengguna], ['Warga disetujui', s.warga], ['Menunggu', s.menunggu], ['Admin', s.admin], ['Login 30 hari', s.aktif_30_hari], ['Konten', s.konten], ['Ukuran database', s.ukuran_db]].map(([l, v]) =>
      <div key={l} className="card"><p className="text-xl font-bold text-daun">{v}</p><p className="text-xs">{l}</p></div>)}</div>}
    <section className="card"><h2>Aktivitas</h2>
      <select className="inp" value={bucket} onChange={e => setBucket(e.target.value)}><option value="day">Harian</option><option value="week">Mingguan</option><option value="month">Bulanan</option></select>
      <div className="mt-2 grid gap-1 text-xs">{s?.grafik.map(g => <div key={g.periode} className="flex items-center gap-2"><span className="w-20">{g.periode}</span><span className="flex-1"><span className="block h-3 rounded bg-navy" style={{ width: `${g.jumlah / max * 100}%` }} /></span><span>{g.jumlah}</span></div>)}</div></section>
    <section className="card grid gap-2"><h2>Admin dan hak akses</h2>
      {users.loading || peran.loading ? <p className="text-sm text-slate-500">Memuat pengguna dan peran…</p> : null}
      {!users.loading && !peran.loading && !users.rows.length && <p className="text-sm text-slate-500">Belum ada akun pengguna.</p>}
      <select className="inp" value={sel} onChange={e => setSel(e.target.value)}><option value="">Pilih warga yang sudah disetujui</option>{users.rows.filter(u => u.status === 'approved').map(u => <option key={u.id} value={u.id}>{u.full_name} — {u.email}</option>)}</select>
      <select className="inp" value={role} onChange={e => setRole(e.target.value)}>{Object.keys(ROLES).filter(r => r !== 'super_owner').map(r => <option key={r} value={r}>{ROLES[r]}</option>)}</select>
      {role === 'admin_rt' && <select className="inp" value={rt} onChange={e => setRt(Number(e.target.value))}>{RTS.map(r => <option key={r} value={r}>RT {r}</option>)}</select>}
      <button className="btn" disabled={!sel} onClick={() => atur(sel, role, role === 'admin_rt' ? rt : null, true)}>Tetapkan</button>
      {peran.rows.map(r => <div key={r.user_id + r.role} className="flex items-center justify-between text-sm"><span>{nama(r.user_id)} — {ROLES[r.role] ?? r.role} {r.rt}</span>{r.role !== 'super_owner' && <button className="btn-alt" onClick={() => atur(r.user_id, r.role, r.rt, false)}>Cabut</button>}</div>)}
    </section>
    <section className="card"><h2>Audit log (100 terbaru)</h2>{logs.rows.map(l => <div key={l.id} className="border-b py-1 text-xs break-words">{tgl(l.created_at)} · <b>{nama(l.actor)}</b> · {l.action} {l.target} {l.detail && JSON.stringify(l.detail)}</div>)}</section>
  </div>
}
