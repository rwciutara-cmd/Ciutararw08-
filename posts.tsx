import { useEffect, useState } from 'react'
import { sb, SECTIONS, tgl, type Post } from './lib'
import { useAuth } from './auth'
export function usePosts(filter: { sections?: string[]; kind?: string; limit?: number }) {
  const { uid } = useAuth()
  const [data, setData] = useState<Post[] | null>(null)
  const [error, setError] = useState('')
  const [n, setN] = useState(0)
  const key = JSON.stringify(filter)
  useEffect(() => {
    if (!sb) { setData([]); return }
    let q = sb.from('posts').select('*').order('created_at', { ascending: false }).limit(filter.limit ?? 100)
    if (filter.sections) q = q.in('section', filter.sections)
    if (filter.kind) q = q.eq('kind', filter.kind)
    let aktif = true
    q.then(r => { if (aktif) { setData(r.data ?? []); setError(r.error?.message ?? '') } })
    return () => { aktif = false }
  }, [key, uid, n])
  return { data, error, reload: () => setN(x => x + 1) }
}
export function PostCard({ p }: { p: Post }) {
  return <article className="card">
    <p className="text-xs font-semibold text-daun">{SECTIONS[p.section]}{p.rt ? ` ${p.rt}` : ''} · {p.kind}</p>
    <h3 className="font-bold text-navy">{p.title}</h3>
    {p.event_at && <p className="text-sm">🗓 {tgl(p.event_at)}</p>}
    {p.location && <p className="text-sm">📍 {p.location}</p>}
    <p className="mt-1 whitespace-pre-line text-sm">{p.body}</p>
  </article>
}
export function PostList({ sections, kind, limit, search }: { sections?: string[]; kind?: string; limit?: number; search?: boolean }) {
  const { data, error } = usePosts({ sections, kind, limit })
  const [q, setQ] = useState('')
  if (!data) return <p>Memuat…</p>
  if (error) return <p role="alert" className="text-red-700">Gagal memuat: {error}</p>
  const hasil = data.filter(p => (p.title + p.body).toLowerCase().includes(q.toLowerCase()))
  return <div className="grid gap-3">
    {search && data.length > 0 && <input className="inp" placeholder="Cari…" value={q} onChange={e => setQ(e.target.value)} />}
    {hasil.length ? hasil.map(p => <PostCard key={p.id} p={p} />) : <p className="card text-sm text-slate-500">Belum ada data.</p>}
  </div>
}
