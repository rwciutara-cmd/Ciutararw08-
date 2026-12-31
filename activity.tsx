import { useEffect, useRef, useState, type FormEvent } from 'react'
import { sb, tgl } from './lib'
import { useAuth } from './auth'

type Activity = { id: string; title: string; category: string; organizer: string | null; rt: string | null; event_date: string; location: string | null; description: string; status: string; created_at: string }
type Tx = { id: string; activity_id: string; transaction_date: string; direction: 'income'|'expense'; description: string; source_or_vendor: string | null; amount: number; proof_url: string | null }
type Photo = { id: string; activity_id: string; image_url: string; caption: string | null; created_at: string }
const PHOTO_BUCKET = 'activity-media'
const money = (n: number) => new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(Number(n||0))
const today = () => new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Jakarta'})
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!))

export function ActivityAdmin() {
  const { uid, roles } = useAuth()
  const role = (r:string) => roles.some(x => x.role === r)
  const canManage = role('super_owner') || role('admin_rw') || role('admin_dkm') || role('admin_pemuda')
  const canAccess = canManage || role('admin_keuangan') || role('admin_dokumentasi') || role('admin_rt')
  const canFinance = role('super_owner') || role('admin_rw') || role('admin_keuangan')
  const canPhotos = role('super_owner') || role('admin_rw') || role('admin_dokumentasi') || role('admin_dkm') || role('admin_pemuda') || role('admin_rt')
  const [activities,setActivities] = useState<Activity[]>([])
  const [selected,setSelected] = useState('')
  const [transactions,setTransactions] = useState<Tx[]>([])
  const [photos,setPhotos] = useState<Photo[]>([])
  const [message,setMessage] = useState('')
  const [editing,setEditing] = useState<Activity|null>(null)
  const [busy,setBusy] = useState(false)
  const [loadingActivities,setLoadingActivities] = useState(true)
  const [filter,setFilter] = useState('all')
  const detailRequest = useRef(0)

  async function load() {
    if (!sb) { setMessage('Supabase belum dikonfigurasi.'); setLoadingActivities(false); return }
    setLoadingActivities(true)
    try {
      const a = await sb.from('activities').select('*').order('event_date',{ascending:false}).limit(300)
      if (a.error) { setMessage('Gagal memuat kegiatan: '+a.error.message); return }
      const rows = (a.data ?? []) as Activity[]
      setActivities(rows)
      const current = rows.find(x=>x.id===selected) ?? rows[0]
      setSelected(current?.id ?? '')
      setMessage('')
    } catch (e) {
      setMessage(`Gagal memuat kegiatan: ${e instanceof Error ? e.message : String(e)}`)
    } finally {
      setLoadingActivities(false)
    }
  }
  async function loadDetails(id:string) {
    const request = ++detailRequest.current
    if (!sb || !id) { setTransactions([]); setPhotos([]); return }
    setTransactions([]); setPhotos([])
    try {
      const [t,p] = await Promise.all([
        sb.from('activity_transactions').select('*').eq('activity_id',id).order('transaction_date',{ascending:false}),
        sb.from('activity_photos').select('*').eq('activity_id',id).order('created_at',{ascending:false})
      ])
      if (request !== detailRequest.current) return
      if (t.error) setMessage(`Gagal memuat transaksi: ${t.error.message}`)
      else setTransactions((t.data??[]) as Tx[])
      if (p.error) setMessage(`Gagal memuat foto: ${p.error.message}`)
      else setPhotos((p.data??[]) as Photo[])
    } catch (e) {
      if (request === detailRequest.current) setMessage(`Gagal memuat detail kegiatan: ${e instanceof Error ? e.message : String(e)}`)
    }
  }
  useEffect(()=>{ load() },[])
  useEffect(()=>{ void loadDetails(selected); return ()=>{ detailRequest.current++ } },[selected])
  const totalIn = transactions.filter(x=>x.direction==='income').reduce((n,x)=>n+Number(x.amount),0)
  const totalOut = transactions.filter(x=>x.direction==='expense').reduce((n,x)=>n+Number(x.amount),0)
  const filtered = activities.filter(a=>filter==='all'||a.status===filter)

  async function saveActivity(e:FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (!sb || !uid) return
    const form = e.currentTarget
    const f = new FormData(form)
    const files = f.getAll('activity_photos').filter(x => x instanceof File && x.size > 0) as File[]
    const row = { title:String(f.get('title')), category:String(f.get('category')), organizer:String(f.get('organizer')||'')||null,
      rt:String(f.get('rt')||'')||null, event_date:String(f.get('event_date')), location:String(f.get('location')||'')||null,
      description:String(f.get('description')||''), status:String(f.get('status')), ...(editing?{}:{created_by:uid}) }
    setBusy(true)
    try {
      const r = editing
        ? await sb.from('activities').update(row).eq('id',editing.id).select('id,status').maybeSingle()
        : await sb.from('activities').insert(row).select('id,status').maybeSingle()
      if (r.error) { setMessage('Gagal menyimpan kegiatan: '+r.error.message); return }
      if (!r.data) { setMessage('Perubahan tidak tersimpan: database tidak mengembalikan kegiatan yang diperbarui. Periksa akun dan hak akses Admin RW, lalu coba lagi.'); return }
      let uploaded = 0
      const failures: string[] = []
      for (const file of files) {
        if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 10*1024*1024) { failures.push(file.name+': format atau ukuran tidak sesuai.'); continue }
        const path = String(r.data.id)+'/'+crypto.randomUUID()+'-'+file.name.replace(/[^a-zA-Z0-9._-]/g,'_')
        const up = await sb.storage.from(PHOTO_BUCKET).upload(path,file,{upsert:false,contentType:file.type})
        if (up.error) { failures.push(file.name+': '+up.error.message); continue }
        const url = sb.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl
        const ins = await sb.from('activity_photos').insert({activity_id:r.data.id,image_url:url,caption:String(f.get('photo_caption')||''),uploaded_by:uid})
        if (ins.error) { failures.push(file.name+': '+ins.error.message); continue }
        uploaded++
      }
      setMessage(failures.length ? 'Kegiatan tersimpan. Foto berhasil: '+uploaded+'. Foto gagal: '+failures.join(' | ') : 'Kegiatan berhasil disimpan. '+(uploaded ? uploaded+' foto ikut diunggah.' : 'Tidak ada foto baru.'))
      setEditing(null); form.reset(); await load(); await loadDetails(r.data.id); setSelected(r.data.id)
    } catch (e) { setMessage('Gagal menyimpan kegiatan: '+(e instanceof Error ? e.message : String(e))) }
    finally { setBusy(false) }
  }
  async function deleteActivity(a: Activity) {
    if (!sb || !(role('super_owner') || role('admin_rw'))) return
    if (!confirm(`Hapus kegiatan "${a.title}" beserta data terkait? Tindakan ini tidak dapat dibatalkan.`)) return
    setBusy(true)
    try {
      const r = await sb.from('activities').delete().eq('id', a.id)
      if (r.error) { setMessage('Gagal menghapus kegiatan: ' + r.error.message); return }
      setMessage('Kegiatan berhasil dihapus.')
      setEditing(null)
      if (selected === a.id) { setSelected(''); setTransactions([]); setPhotos([]) }
      await load()
    } catch (e) {
      setMessage('Gagal menghapus kegiatan: ' + (e instanceof Error ? e.message : String(e)))
    } finally {
      setBusy(false)
    }
  }
  async function saveTransaction(e:FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (!sb || !uid || !selected) return
    const form = e.currentTarget
    const f = new FormData(form)
    const row = { activity_id:selected, transaction_date:String(f.get('date')), direction:String(f.get('direction')), description:String(f.get('description')),
      source_or_vendor:String(f.get('party')||'')||null, amount:Number(f.get('amount')), proof_url:String(f.get('proof')||'')||null, recorded_by:uid }
    try {
      const r = await sb.from('activity_transactions').insert(row)
      if (r.error) { setMessage('Gagal mencatat transaksi: '+r.error.message); return }
      setMessage('Transaksi berhasil dicatat.'); form.reset(); await loadDetails(selected)
    } catch (e) {
      setMessage(`Gagal mencatat transaksi: ${e instanceof Error ? e.message : String(e)}`)
    }
  }
  async function uploadPhotos(e:FormEvent<HTMLFormElement>) {
  e.preventDefault()
  if (!sb || !uid || !selected) return

  const form = e.currentTarget
  const f = new FormData(form)
  const files = f.getAll('photos').filter(
    x => x instanceof File && x.size > 0
  ) as File[]

  if (!files.length) {
    setMessage('Pilih minimal satu foto.')
    return
  }

  setBusy(true)
  let berhasil = 0
  const gagal: string[] = []

  try {
    for (const file of files) {
      if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 10*1024*1024) {
        gagal.push(`${file.name}: format atau ukuran tidak sesuai.`)
        continue
      }

      const path = `${selected}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,'_')}`
      const up = await sb.storage.from(PHOTO_BUCKET).upload(path,file,{
        upsert:false,
        contentType:file.type
      })

      if (up.error) {
        gagal.push(`${file.name}: ${up.error.message}`)
        continue
      }

      const url = sb.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl
      const ins = await sb.from('activity_photos').insert({
        activity_id:selected,
        image_url:url,
        caption:String(f.get('caption')||''),
        uploaded_by:uid
      })

      if (ins.error) {
        gagal.push(`${file.name}: ${ins.error.message}`)
        continue
      }

      berhasil++
    }
  } catch (e) {
    gagal.push(`Upload terhenti: ${e instanceof Error ? e.message : String(e)}`)
  } finally {
    setBusy(false)
  }

  setMessage(
    gagal.length
      ? `Berhasil: ${berhasil}. Gagal: ${gagal.join(' | ')}`
      : `Berhasil mengunggah ${berhasil} foto.`
  )

  await loadDetails(selected)
if (berhasil > 0) form.reset()
}
async function removePhoto(p:Photo) {
    if (!sb || !confirm('Hapus foto dokumentasi ini?')) return
    const match = p.image_url.match(/\/storage\/v1\/object\/public\/(activity-media|site-media)\/(.+)$/)
    if (!match) { setMessage('Lokasi file foto tidak dikenali; data tidak dihapus.'); return }
    const [, bucket, rawPath] = match
    const removed = await sb.storage.from(bucket).remove([decodeURIComponent(rawPath)])
    if (removed.error) { setMessage(`Gagal menghapus file foto: ${removed.error.message}`); return }
    const r=await sb.from('activity_photos').delete().eq('id',p.id)
    setMessage(r.error?.message??'Foto dihapus.'); await loadDetails(selected)
}
async function removeTx(id:string) {
  if (!sb || !confirm('Hapus transaksi ini?')) return
  const r = await sb.from('activity_transactions').delete().eq('id',id)
  setMessage(r.error?.message ?? 'Transaksi dihapus.')
  await loadDetails(selected)
}
function printReport() {
    const a=activities.find(x=>x.id===selected); if(!a) return
    const w=window.open('','_blank','width=900,height=700')
    if(!w) { setMessage('Izinkan pop-up untuk mencetak laporan.'); return }
    const rows=transactions.map((x,i)=>`<tr><td>${i+1}</td><td>${esc(x.transaction_date)}</td><td>${x.direction==='income'?'Pemasukan':'Pengeluaran'}</td><td>${esc(x.description)}</td><td>${esc(x.source_or_vendor||'-')}</td><td class="num">${money(Number(x.amount))}</td></tr>`).join('')
    const pics=photos.map(p=>`<figure><img src="${esc(p.image_url)}"><figcaption>${esc(p.caption||'Dokumentasi kegiatan')}</figcaption></figure>`).join('')
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Laporan ${esc(a.title)}</title><style>
      body{font:12px Arial,sans-serif;color:#172033;margin:28px}h1,h2{text-align:center;margin:5px}h1{font-size:19px}h2{font-size:14px}p{margin:6px 0}.meta{margin:22px 0;line-height:1.7}table{width:100%;border-collapse:collapse;margin-top:14px}th,td{border:1px solid #555;padding:7px;text-align:left}th{background:#eee}.num{text-align:right}.totals{margin:16px 0 28px auto;width:300px}.sign{display:flex;justify-content:space-around;margin-top:55px;text-align:center}.sign div{width:28%}.photos{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}.photos img{width:100%;height:190px;object-fit:cover}.photos figure{margin:0;break-inside:avoid}.photos figcaption{text-align:center}.note{font-size:10px;color:#555}@media print{button{display:none}}</style></head><body>
      <h1>WARGA RW 08 KAMPUNG CIUTARA</h1><h2>LAPORAN KEGIATAN DAN PERTANGGUNGJAWABAN KEUANGAN</h2><hr>
      <div class="meta"><b>Nama kegiatan:</b> ${esc(a.title)}<br><b>Kategori:</b> ${esc(a.category)}<br><b>Penyelenggara:</b> ${esc(a.organizer||'-')}<br><b>Tanggal:</b> ${esc(a.event_date)}<br><b>Lokasi:</b> ${esc(a.location||'-')}<br><b>Keterangan:</b> ${esc(a.description||'-')}</div>
      <h3>Rincian Transaksi</h3><table><thead><tr><th>No.</th><th>Tanggal</th><th>Jenis</th><th>Uraian</th><th>Sumber/Penerima</th><th>Jumlah</th></tr></thead><tbody>${rows||'<tr><td colspan="6">Belum ada transaksi</td></tr>'}</tbody></table>
      <div class="totals"><p>Total pemasukan: <b>${money(totalIn)}</b></p><p>Total pengeluaran: <b>${money(totalOut)}</b></p><hr><p>Saldo akhir: <b>${money(totalIn-totalOut)}</b></p></div>
      <h3>Dokumentasi Kegiatan</h3><div class="photos">${pics||'<p>Belum ada foto dokumentasi.</p>'}</div>
      <div class="sign"><div>Ketua Pelaksana<br><br><br>(............................)</div><div>Bendahara<br><br><br>(............................)</div><div>Ketua RW 08<br><br><br>(............................)</div></div>
      <p class="note">Dokumen dicetak dari sistem WARGA RW 08. Periksa dan sahkan laporan sebelum dibagikan.</p><script>window.onload=()=>window.print()</script></body></html>`)
    w.document.close()
  }
  if (!canAccess) return <section className="card"><h2>Manajemen kegiatan</h2><p>Fitur ini khusus pengurus yang diberi hak akses.</p></section>
  return <section className="grid gap-4">
    <div><h2>Manajemen kegiatan, dokumentasi & keuangan</h2><p className="text-sm text-slate-600">Kelola semua kegiatan lingkungan RW 08 sepanjang tahun, bukan hanya kegiatan hari besar.</p></div>
    {message && <p role="status" className="card text-sm">{message}</p>}
    {canManage && <form className="card grid gap-2" key={editing?.id??'new-activity'} onSubmit={saveActivity}>
      <h3 className="font-bold">{editing?'Edit kegiatan':'Tambah kegiatan baru'}</h3>
      <label>Nama kegiatan<input className="inp" name="title" required minLength={3} defaultValue={editing?.title??''} placeholder="Contoh: Kerja Bakti Lingkungan" /></label>
      <label>Kategori<select className="inp" name="category" defaultValue={editing?.category??'umum'}>{['umum','RT','DKM','Pemuda','PHBN','PHBI','Sosial','Kebersihan','Pembangunan','Pendidikan','Olahraga','Lainnya'].map(x=><option key={x} value={x}>{x}</option>)}</select></label>
      <label>Penyelenggara<input className="inp" name="organizer" defaultValue={editing?.organizer??''} placeholder="Panitia / RT / DKM / Pemuda" /></label>
      <label>RT (opsional)<select className="inp" name="rt" defaultValue={editing?.rt??''}><option value="">Lingkup RW / umum</option>{[19,20,21,22].map(x=><option key={x} value={x}>RT {x}</option>)}</select></label>
      <label>Tanggal kegiatan<input className="inp" type="date" name="event_date" required defaultValue={editing?.event_date??today()} /></label>
      <label>Lokasi<input className="inp" name="location" defaultValue={editing?.location??''} /></label>
      <label>Foto kegiatan (JPG, PNG, WebP; maksimal 10 MB per foto)<input className="inp" type="file" name="activity_photos" accept="image/jpeg,image/png,image/webp" multiple /></label>
      <label>Keterangan foto (opsional)<input className="inp" name="photo_caption" placeholder="Contoh: Warga mengikuti kegiatan bersama" /></label>
      <label>Naskah / keterangan kegiatan<textarea className="inp" name="description" rows={4} defaultValue={editing?.description??''} placeholder="Tuliskan cerita atau informasi kegiatan di sini..." /></label>
      <label>Status<select className="inp" name="status" defaultValue={editing?.status??'published'}><option value="draft">Draft (belum tampil ke publik)</option><option value="published">Publikasikan</option><option value="completed">Selesai</option></select></label>
      <div className="grid gap-2"><div className="flex flex-wrap gap-2"><button className="btn" disabled={busy}>{busy?'Memproses…':editing?'Simpan perubahan':'Simpan & publikasikan kegiatan'}</button>{editing&&<button type="button" className="btn-alt" onClick={()=>setEditing(null)}>Batal</button>}</div>{(role('super_owner')||role('admin_rw'))&&<button type="button" className="btn-alt border border-red-300 text-red-700" disabled={busy || !(editing || activities.find(a=>a.id===selected))} onClick={()=>{const target=editing || activities.find(a=>a.id===selected); if(target) void deleteActivity(target)}}>Hapus Kegiatan</button>}</div>
    </form>}
    <div className="card grid gap-2"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold">Daftar kegiatan</h3><select className="inp max-w-48" value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">Semua status</option><option value="draft">Draft</option><option value="published">Dipublikasikan</option><option value="completed">Selesai</option></select></div>
        {loadingActivities && <p className="text-sm text-slate-500">Memuat daftar kegiatan…</p>}
        {filtered.map(a=><div key={a.id} className={`rounded-lg border p-3 ${selected===a.id?'border-daun bg-green-50':'border-slate-200'}`}><button type="button" className="block w-full text-left" aria-pressed={selected===a.id} onClick={e=>{e.preventDefault();setSelected(a.id)}}><b>{a.title}</b><p className="text-xs text-slate-600">{a.category} · {a.event_date} · {a.status}</p></button><div className="mt-2 flex flex-wrap gap-2">{canManage&&<button type="button" className="btn-alt" onClick={e=>{e.preventDefault();setEditing(a);window.scrollTo({top:0,behavior:'smooth'})}}>Edit</button>}{(role('super_owner')||role('admin_rw'))&&<button type="button" className="btn-alt" onClick={async e=>{e.preventDefault();if(confirm('Hapus kegiatan beserta transaksi dan dokumentasinya?')){const r=await sb!.from('activities').delete().eq('id',a.id);setMessage(r.error?.message??'Kegiatan dihapus.');await load()}}}>Hapus</button>}</div></div>)}
      {!loadingActivities&&!filtered.length&&<p className="text-sm text-slate-500">Belum ada kegiatan.</p>}
    </div>
    {selected && <div className="grid gap-4">
      <div className="card grid gap-2"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold">Keuangan: {activities.find(a=>a.id===selected)?.title}</h3><button className="btn-alt" onClick={printReport}>Cetak / Simpan PDF</button></div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3"><div className="rounded-lg bg-green-50 p-3"><small>Pemasukan</small><p className="font-bold text-green-800">{money(totalIn)}</p></div><div className="rounded-lg bg-red-50 p-3"><small>Pengeluaran</small><p className="font-bold text-red-800">{money(totalOut)}</p></div><div className="rounded-lg bg-slate-100 p-3"><small>Saldo</small><p className="font-bold">{money(totalIn-totalOut)}</p></div></div>
        {canFinance&&<form className="grid gap-2 border-t pt-3" onSubmit={saveTransaction}><h4 className="font-semibold">Catat transaksi</h4><div className="grid gap-2 sm:grid-cols-2"><label>Tanggal<input className="inp" type="date" name="date" required defaultValue={today()} /></label><label>Jenis<select className="inp" name="direction"><option value="income">Pemasukan</option><option value="expense">Pengeluaran</option></select></label></div><label>Uraian<input className="inp" name="description" required placeholder="Contoh: Pembelian konsumsi rapat" /></label><label>Sumber dana / penerima<input className="inp" name="party" placeholder="Nama penyumbang atau toko" /></label><label>Jumlah rupiah<input className="inp" type="number" name="amount" min="1" step="1" required /></label><label>Link bukti/nota (opsional)<input className="inp" type="url" name="proof" placeholder="https://..." /></label><button className="btn">Simpan transaksi</button></form>}
        <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr><th className="p-2">Tanggal / Uraian</th><th className="p-2">Jenis</th><th className="p-2 text-right">Jumlah</th>{(role('super_owner')||role('admin_rw'))&&<th/>}</tr></thead><tbody>{transactions.map(t=><tr key={t.id} className="border-t"><td className="p-2">{t.transaction_date}<br/>{t.description}<small className="block text-slate-500">{t.source_or_vendor}</small>{t.proof_url&&<a className="text-blue-700 underline" href={t.proof_url} target="_blank" rel="noreferrer">Bukti transaksi</a>}</td><td className="p-2">{t.direction==='income'?'Pemasukan':'Pengeluaran'}</td><td className="p-2 text-right">{money(Number(t.amount))}</td>{(role('super_owner')||role('admin_rw'))&&<td><button className="btn-alt" onClick={()=>removeTx(t.id)}>Hapus</button></td>}</tr>)}</tbody></table></div>
      </div>
      <div className="card grid gap-2"><h3 className="font-bold">Foto dokumentasi</h3>{canPhotos&&<form className="grid gap-2" onSubmit={uploadPhotos}><label>Pilih foto (JPG, PNG, WebP; maksimal 10 MB per foto)<input className="inp" type="file" name="photos" accept="image/jpeg,image/png,image/webp" multiple required /></label><label>Keterangan foto<input className="inp" name="caption" placeholder="Contoh: Warga bergotong royong" /></label><button className="btn" disabled={busy}>{busy?'Mengunggah…':'Upload foto kegiatan'}</button></form>}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{photos.map(p=><div key={p.id} className="overflow-hidden rounded-lg border"><a href={p.image_url} target="_blank" rel="noreferrer"><img src={p.image_url} alt={p.caption??'Dokumentasi kegiatan'} className="h-32 w-full object-cover"/></a><p className="p-2 text-xs">{p.caption}</p>{(role('super_owner')||role('admin_rw')||role('admin_dokumentasi'))&&<button className="btn-alt m-2" onClick={()=>removePhoto(p)}>Hapus</button>}</div>)}</div>
        {!photos.length&&<p className="text-sm text-slate-500">Belum ada foto dokumentasi.</p>}
      </div>
    </div>}
  </section>
}

export function ActivityPublic({ limit = 100, heading = true }: { limit?: number; heading?: boolean }) {
  const [rows,setRows]=useState<Activity[]>([])
  const [pics,setPics]=useState<Record<string,Photo[]>>({})
  const [err,setErr]=useState('')
  useEffect(()=>{
    let active = true
    if(!sb){setErr('Supabase belum dikonfigurasi.');return}
    void (async()=>{
      const r=await sb.from('activities').select('*').in('status',['published','completed']).order('event_date',{ascending:false}).limit(limit)
      if(r.error){if(active)setErr(`Gagal memuat kegiatan: ${r.error.message}`);return}
      const activities=(r.data??[]) as Activity[]
      if(!active)return
      setRows(activities)
      if(!activities.length)return
      const ids=activities.map(x=>x.id)
      const p=await sb.from('activity_photos').select('*').in('activity_id',ids).order('created_at',{ascending:false})
      if(!active)return
      setErr(p.error?`Gagal memuat foto: ${p.error.message}`:'')
      if(!p.error){
        const grouped:Record<string,Photo[]>={}
        ;((p.data??[]) as Photo[]).forEach(x=>{(grouped[x.activity_id]??=[]).push(x)})
        setPics(grouped)
      }
    })().catch(e=>{if(active)setErr(e instanceof Error?e.message:String(e))})
    return ()=>{active=false}
  },[limit])
  return <section className="grid gap-3">{heading&&<div><h1>Arsip Kegiatan RW 08</h1><p className="text-sm text-slate-600">Dokumentasi kegiatan warga Kampung Ciutara.</p></div>}{err&&<p role="alert">{err}</p>}
    {rows.map(a=><article className="card grid gap-2" key={a.id}><p className="text-xs font-semibold text-daun">{a.category} · {a.event_date}{a.rt?` · RT ${a.rt}`:''}</p><h2>{a.title}</h2><div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{(pics[a.id]??[]).map(p=><a key={p.id} href={p.image_url} target="_blank" rel="noreferrer"><img src={p.image_url} alt={p.caption??a.title} className="h-32 w-full rounded-lg object-cover"/><small>{p.caption}</small></a>)}</div><p className="text-sm">{a.description}</p>{a.location&&<p className="text-sm">Lokasi: {a.location}</p>}</article>)}
    {!rows.length&&!err&&<p className="card">Belum ada kegiatan yang dipublikasikan.</p>}
  </section>
}


export function ActivityFinancePublic() {
  const [rows,setRows]=useState<Activity[]>([])
  const [totals,setTotals]=useState<Record<string,{income:number;expense:number}>>({})
  const [err,setErr]=useState('')
  useEffect(()=>{
    let active=true
    if(!sb){setErr('Supabase belum dikonfigurasi.');return}
    void (async()=>{
      const r=await sb.from('activities').select('id,title,event_date,status').in('status',['published','completed']).order('event_date',{ascending:false}).limit(300)
      if(r.error){if(active)setErr(`Gagal memuat laporan: ${r.error.message}`);return}
      const activities=(r.data??[]) as Activity[]
      if(!active)return
      setRows(activities)
      if(!activities.length)return
      const t=await sb.from('activity_transactions').select('activity_id,direction,amount').in('activity_id',activities.map(x=>x.id))
      if(!active)return
      if(t.error){setErr(`Gagal memuat transaksi: ${t.error.message}`);return}
      const sums:Record<string,{income:number;expense:number}>={}
      ;(t.data??[]).forEach(x=>{
        const v=sums[x.activity_id]??{income:0,expense:0}
        v[x.direction==='income'?'income':'expense']+=Number(x.amount)
        sums[x.activity_id]=v
      })
      setTotals(sums)
    })().catch(e=>{if(active)setErr(e instanceof Error?e.message:String(e))})
    return ()=>{active=false}
  },[])
  const income=Object.values(totals).reduce((n,x)=>n+x.income,0)
  const expense=Object.values(totals).reduce((n,x)=>n+x.expense,0)
  return <section className="grid gap-4"><div><h1>Laporan Keuangan RW 08</h1><p className="text-sm text-slate-600">Ringkasan pemasukan, pengeluaran, dan saldo dari kegiatan yang dipublikasikan.</p></div>{err&&<p role="alert">{err}</p>}<div className="grid grid-cols-1 gap-2 sm:grid-cols-3"><div className="card"><small>Total pemasukan</small><p className="font-bold text-green-800">{money(income)}</p></div><div className="card"><small>Total pengeluaran</small><p className="font-bold text-red-800">{money(expense)}</p></div><div className="card"><small>Saldo keseluruhan</small><p className="font-bold">{money(income-expense)}</p></div></div><div className="grid gap-3">{rows.map(a=>{const x=totals[a.id]??{income:0,expense:0};return <article key={a.id} className="card grid gap-1"><h2>{a.title}</h2><p className="text-xs text-slate-500">{a.event_date}</p><div className="grid grid-cols-3 gap-2 text-xs"><div className="rounded bg-green-50 p-2">Pemasukan<br/><b>{money(x.income)}</b></div><div className="rounded bg-red-50 p-2">Pengeluaran<br/><b>{money(x.expense)}</b></div><div className="rounded bg-slate-100 p-2">Saldo<br/><b>{money(x.income-x.expense)}</b></div></div></article>})}</div>{!rows.length&&!err&&<p className="card">Belum ada laporan keuangan yang tersedia.</p>}</section>
}
