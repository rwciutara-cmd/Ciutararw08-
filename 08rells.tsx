import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { appUrl, sb } from './lib'
import { useAuth } from './auth'

type VideoPost = {
  id: string
  author_id: string
  author_name: string
  caption: string
  media_path: string
  created_at: string
  status: string
}
type VideoComment = {
  id: string
  post_id: string
  author_id: string
  author_name: string
  isi: string
  created_at: string
}
type VideoLike = { id: string; post_id: string; user_id: string }

const MAX_VIDEO = 50 * 1024 * 1024
const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-m4v']

export function Rells() {
  const { uid, profile, roles, loading: authLoading } = useAuth()
  const [posts, setPosts] = useState<VideoPost[]>([])
  const [comments, setComments] = useState<VideoComment[]>([])
  const [likes, setLikes] = useState<VideoLike[]>([])
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [video, setVideo] = useState<File | null>(null)
  const [caption, setCaption] = useState('')
  const [message, setMessage] = useState('')
  const [commentText, setCommentText] = useState<Record<string, string>>({})
  const [commentMessage, setCommentMessage] = useState<Record<string, string>>({})
  const isRw = roles.some(r => r.role === 'super_owner' || r.role === 'admin_rw')
  const approved = !!uid && profile?.status === 'approved'

  async function loadFeed() {
    if (!sb) { setLoading(false); return }
    setLoading(true)
    let feedQuery = sb.from('rells_posts').select('*').order('created_at', { ascending: false })
    if (!isRw) feedQuery = feedQuery.eq('status', 'approved')
    const [p, c, l] = await Promise.all([
      feedQuery,
      sb.from('rells_comments').select('*').order('created_at', { ascending: true }),
      sb.from('rells_likes').select('id,post_id,user_id')
    ])
    setPosts((p.data ?? []) as VideoPost[])
    setComments((c.data ?? []) as VideoComment[])
    setLikes((l.data ?? []) as VideoLike[])
    setMessage(p.error?.message || c.error?.message || l.error?.message || '')
    setLoading(false)
  }

  useEffect(() => { void loadFeed() }, [])

  async function loginGoogle() {
    if (!sb) return
    setMessage('')
    const { error } = await sb.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin + appUrl('08rells') }
    })
    if (error) setMessage('Login Google gagal: ' + error.message)
  }

  async function upload(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    if (!sb || !uid || !approved || !profile) return
    if (!video) return setMessage('Pilih video terlebih dahulu.')
    if (!VIDEO_TYPES.includes(video.type)) return setMessage('Format video harus MP4, WEBM, atau MOV.')
    if (video.size > MAX_VIDEO) return setMessage('Ukuran video maksimal 50 MB.')
    setSending(true); setMessage('')
    const ext = video.name.split('.').pop()?.toLowerCase() || 'mp4'
    const path = uid + '/' + crypto.randomUUID() + '.' + ext
    const uploaded = await sb.storage.from('08rells-media').upload(path, video, { contentType: video.type, upsert: false })
    if (uploaded.error) {
      setSending(false)
      return setMessage('Video gagal diunggah: ' + uploaded.error.message)
    }
    const inserted = await sb.from('rells_posts').insert({
      author_id: uid,
      author_name: profile.full_name || 'Warga Ciutara',
      caption: caption.trim(),
      media_path: path,
      status: 'pending'
    })
    if (inserted.error) {
      await sb.storage.from('08rells-media').remove([path])
      setSending(false)
      return setMessage('Posting gagal disimpan: ' + inserted.error.message)
    }
    setVideo(null); setCaption('')
    form.reset()
    setSending(false)
    setMessage('Video berhasil dikirim dan menunggu pemeriksaan Admin RW 08 sebelum ditampilkan.')
    await loadFeed()
  }

  function openVideoFullscreen(button: HTMLButtonElement) {
    const player = button.closest('article')?.querySelector('video') as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null
    if (!player) return
    if (player.requestFullscreen) {
      void player.requestFullscreen()
    } else if (player.webkitEnterFullscreen) {
      player.webkitEnterFullscreen()
    } else {
      setMessage('Mode layar penuh belum didukung oleh browser HP ini.')
    }
  }

  async function sharePost(post: VideoPost) {
    const url = window.location.origin + appUrl('08rells') + '?video=' + encodeURIComponent(post.id)
    const title = 'Video warga Ciutara'
    try {
      if (navigator.share) await navigator.share({ title, text: post.caption || title, url })
      else {
        await navigator.clipboard.writeText(url)
        setCommentMessage(p => ({ ...p, [post.id]: 'Tautan video berhasil disalin untuk dibagikan.' }))
      }
    } catch (error) {
      if (error instanceof Error && error.name !== 'AbortError') setCommentMessage(p => ({ ...p, [post.id]: 'Belum berhasil membagikan video.' }))
    }
  }

  async function toggleLike(post: VideoPost) {
    if (!sb || !uid || !approved) return
    const existing = likes.find(x => x.post_id === post.id && x.user_id === uid)
    const result = existing
      ? await sb.from('rells_likes').delete().eq('id', existing.id)
      : await sb.from('rells_likes').insert({ post_id: post.id, user_id: uid })
    if (result.error) return setCommentMessage(p => ({ ...p, [post.id]: 'Suka belum berhasil disimpan: ' + result.error.message }))
    const refreshed = await sb.from('rells_likes').select('id,post_id,user_id')
    setLikes((refreshed.data ?? []) as VideoLike[])
  }

  async function sendComment(e: FormEvent<HTMLFormElement>, post: VideoPost) {
    e.preventDefault()
    if (!sb || !uid || !approved || !profile) return
    const isi = (commentText[post.id] || '').trim()
    if (!isi) return
    const result = await sb.from('rells_comments').insert({
      post_id: post.id, author_id: uid,
      author_name: profile.full_name || 'Warga Ciutara', isi
    })
    if (result.error) return setCommentMessage(p => ({ ...p, [post.id]: 'Komentar gagal dikirim: ' + result.error.message }))
    setCommentText(p => ({ ...p, [post.id]: '' }))
    setCommentMessage(p => ({ ...p, [post.id]: 'Komentar terkirim.' }))
    const refreshed = await sb.from('rells_comments').select('*').eq('post_id', post.id).order('created_at', { ascending: true })
    setComments(p => [...p.filter(x => x.post_id !== post.id), ...((refreshed.data ?? []) as VideoComment[])])
  }

  async function deletePost(post: VideoPost) {
    if (!sb || !confirm('Hapus video ini dari 08Rells?')) return
    const result = await sb.from('rells_posts').delete().eq('id', post.id)
    if (result.error) return setMessage('Video gagal dihapus: ' + result.error.message)
    const removed = await sb.storage.from('08rells-media').remove([post.media_path])
    setPosts(p => p.filter(x => x.id !== post.id))
    setComments(p => p.filter(x => x.post_id !== post.id))
    setLikes(p => p.filter(x => x.post_id !== post.id))
    setMessage(removed.error ? 'Postingan terhapus, tetapi file video perlu dibersihkan Admin.' : 'Video berhasil dihapus.')
  }

  async function reviewPost(post: VideoPost, status: 'approved' | 'rejected') {
    if (!sb || !isRw) return
    const result = await sb.from('rells_posts').update({ status }).eq('id', post.id)
    if (result.error) return setMessage('Status video gagal diperbarui: ' + result.error.message)
    setMessage(status === 'approved' ? 'Video disetujui dan ditampilkan.' : 'Video ditolak.')
    await loadFeed()
  }

  async function deleteComment(comment: VideoComment) {
    if (!sb || !confirm('Hapus komentar ini?')) return
    const result = await sb.from('rells_comments').delete().eq('id', comment.id)
    if (result.error) return setMessage('Komentar gagal dihapus: ' + result.error.message)
    setComments(p => p.filter(x => x.id !== comment.id))
  }

  if (!sb) return <p className="card">Layanan 08Rells belum terhubung ke database.</p>

  return <section className="mx-auto grid max-w-3xl gap-5">
    <header className="rounded-2xl bg-navy p-5 text-white">
      <p className="text-sm font-semibold text-green-300">VIDEO WARGA KAMPUNG CIUTARA</p>
      <h1 className="mt-1 text-3xl font-bold">Galeri Video</h1><p className="mt-1 text-xs font-semibold text-green-300">08RELLS · REELS WARGA CIUTARA</p>
      <p className="mt-2 text-sm text-white/85">Tempat berbagi video kegiatan, cerita, dan momen warga. Saling menghargai dan gunakan dengan bijak.</p>
    </header>

    {!authLoading && !uid && <div className="card grid gap-3">
      <h2 className="text-lg font-bold">Masuk untuk ikut berpartisipasi</h2>
      <p className="text-sm text-slate-600">Login Google ini khusus untuk 08Rells. Tidak mengubah sistem login halaman website lainnya.</p>
      <button className="btn" type="button" onClick={() => void loginGoogle()}>Masuk dengan Google</button>
    </div>}

    {uid && !approved && <div className="card grid gap-2">
      <h2 className="font-bold">Akun menunggu persetujuan</h2>
      <p className="text-sm text-slate-600">Akun Google sudah masuk, tetapi warga perlu melengkapi nama dan RT di halaman Akun. Setelah itu Admin RW menyetujui akun sebelum warga dapat mengunggah video, memberi suka, dan berkomentar.</p>
      <Link className="btn-alt w-fit" to="/akun">Lengkapi profil warga</Link>
      <p className="text-xs text-slate-500">Status saat ini: {profile?.status === 'approved' ? 'Disetujui' : profile?.status === 'rejected' ? 'Ditolak' : profile?.status === 'disabled' ? 'Dinonaktifkan' : 'Menunggu persetujuan'}</p>
    </div>}

    {approved && <form className="card grid gap-3" onSubmit={upload}>
      <h2 className="text-lg font-bold">Bagikan video Anda</h2>
      <label className="grid gap-1 text-sm font-medium">Pilih video
        <input className="inp" type="file" accept="video/mp4,video/webm,video/quicktime,video/x-m4v" required onChange={e => setVideo(e.target.files?.[0] ?? null)} />
        <span className="text-xs font-normal text-slate-500">MP4, WEBM, atau MOV · maksimal 50 MB.</span>
      </label>
      {video && <p className="text-xs text-slate-600">{video.name} · {(video.size / (1024 * 1024)).toFixed(1)} MB</p>}
      <label className="grid gap-1 text-sm font-medium">Keterangan video
        <textarea className="inp" rows={3} maxLength={5000} value={caption} onChange={e => setCaption(e.target.value)} placeholder="Ceritakan video ini..." />
      </label>
      <button className="btn" disabled={sending}>{sending ? 'Mengunggah video…' : 'Posting video'}</button>
    </form>}

    {message && <p role="status" className="card text-sm">{message}</p>}
    <div className="grid gap-3">
      <div><h2 className="text-xl font-bold">Video Warga</h2><p className="text-sm text-slate-600">Geser ke atas atau bawah untuk melihat video berikutnya. Tekan tombol ⛶ Perbesar di samping video untuk membuka layar penuh.</p></div>
      {loading && <p className="text-sm text-slate-500">Memuat video…</p>}
      {!loading && posts.length === 0 && <p className="card text-sm text-slate-500">Belum ada video. Jadilah warga pertama yang berbagi!</p>}
      <div className="h-[76svh] min-h-[480px] snap-y snap-mandatory space-y-3 overflow-y-auto overscroll-y-contain rounded-2xl bg-black p-1 [scrollbar-width:none]">
      {posts.map(post => {
        const videoUrl = sb!.storage.from('08rells-media').getPublicUrl(post.media_path).data.publicUrl
        const postComments = comments.filter(x => x.post_id === post.id)
        const likeCount = likes.filter(x => x.post_id === post.id).length
        const liked = !!uid && likes.some(x => x.post_id === post.id && x.user_id === uid)
        const canDelete = isRw || post.author_id === uid
        return <article key={post.id} className="relative h-[74svh] min-h-[460px] snap-start snap-always overflow-hidden rounded-xl bg-black text-white">
          <video className="absolute inset-0 h-full w-full bg-black object-contain" controls playsInline preload="none" src={videoUrl}>
            Browser Anda tidak mendukung pemutar video.
          </video>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
          <div className="absolute bottom-4 left-4 right-16 z-10 grid gap-2">
            <p className="font-bold drop-shadow">{post.author_name || 'Warga Ciutara'}{isRw && post.status !== 'approved' ? ` · ${post.status === 'pending' ? 'MENUNGGU' : 'DITOLAK'}` : ''}</p>
            {post.caption && <p className="line-clamp-4 whitespace-pre-line text-sm drop-shadow">{post.caption}</p>}
            <p className="text-xs text-white/75">{new Date(post.created_at).toLocaleDateString('id-ID')} · {likeCount} suka · {postComments.length} komentar</p>
            {isRw && post.status !== 'approved' && <div className="flex flex-wrap gap-2"><button type="button" className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-semibold" onClick={() => void reviewPost(post, 'approved')}>Setujui video</button><button type="button" className="rounded-full bg-amber-600 px-3 py-1 text-xs font-semibold" onClick={() => void reviewPost(post, 'rejected')}>Tolak video</button></div>}{canDelete && <button type="button" className="w-fit rounded-full bg-red-600/90 px-3 py-1 text-xs font-semibold" onClick={() => void deletePost(post)}>Hapus video</button>}
          </div>
          <div className="absolute bottom-24 right-3 z-20 flex flex-col items-center gap-4">
            {approved && <button type="button" aria-label="Suka video" className="rounded-full bg-black/50 px-3 py-2 text-center text-xl" onClick={() => void toggleLike(post)}>👍<span className="block text-[10px]">{likeCount}</span></button>}
            <button type="button" aria-label="Lihat komentar" className="rounded-full bg-black/50 px-3 py-2 text-center text-xl" onClick={() => setCommentMessage(p => ({ ...p, [post.id]: p[post.id] === 'Buka komentar' ? '' : 'Buka komentar' }))}>💬<span className="block text-[10px]">{postComments.length}</span></button>
            <button type="button" aria-label="Perbesar video ke layar penuh" title="Perbesar video" className="rounded-full bg-black/50 px-3 py-2 text-center text-xl" onClick={e => openVideoFullscreen(e.currentTarget)}>⛶<span className="block text-[10px]">Perbesar</span></button>
            <button type="button" aria-label="Bagikan video" className="rounded-full bg-black/50 px-3 py-2 text-center text-xl" onClick={() => void sharePost(post)}>↗<span className="block text-[10px]">Bagikan</span></button>
          </div>
          {commentMessage[post.id] === 'Buka komentar' && <div className="absolute inset-x-2 bottom-2 z-30 max-h-[55%] overflow-y-auto rounded-xl bg-white p-3 text-slate-900 shadow-xl">
            <div className="mb-2 flex items-center justify-between"><b>Komentar ({postComments.length})</b><button type="button" onClick={() => setCommentMessage(p => ({ ...p, [post.id]: '' }))}>Tutup ✕</button></div>
            {postComments.map(comment => <div key={comment.id} className="border-b py-2 text-sm"><b>{comment.author_name}</b><p>{comment.isi}</p></div>)}
            {approved && <form className="mt-2 grid gap-2" onSubmit={e => void sendComment(e, post)}>
              <textarea className="inp" rows={2} maxLength={1000} value={commentText[post.id] || ''} onChange={e => setCommentText(p => ({ ...p, [post.id]: e.target.value }))} placeholder="Tulis komentar..." required />
              <button className="btn" type="submit">Kirim komentar</button>
            </form>}
          </div>}

        </article>
      })}
      </div>
    </div>
  </section>
}


export function RellsAdmin() {
  const { roles } = useAuth()
  const allowed = roles.some(r => r.role === 'super_owner' || r.role === 'admin_rw')
  const [rows, setRows] = useState<VideoPost[]>([])
  const [message, setMessage] = useState('')
  const [tick, setTick] = useState(0)
  useEffect(() => {
    if (!sb || !allowed) return
    let active = true
    sb.from('rells_posts').select('*').neq('status', 'approved').order('created_at', { ascending: false })
      .then(r => { if (!active) return; setRows((r.data ?? []) as VideoPost[]); if (r.error) setMessage(r.error.message) })
    return () => { active = false }
  }, [allowed, tick])
  if (!allowed) return null
  async function review(post: VideoPost, status: 'approved' | 'rejected') {
    const r = await sb!.from('rells_posts').update({ status }).eq('id', post.id)
    setMessage(r.error?.message ?? (status === 'approved' ? 'Video disetujui.' : 'Video ditolak.'))
    if (!r.error) setTick(x => x + 1)
  }
  return <section className="grid gap-3">
    <h2>Pemantauan Video — Galeri Video</h2>
    {message && <p role="status" className="text-sm">{message}</p>}
    {rows.map(post => <article key={post.id} className="card grid gap-2">
      <div className="flex items-center justify-between gap-2"><b>{post.author_name}</b><span className="text-xs text-slate-500">{post.status}</span></div>
      <p className="text-sm">{post.caption || 'Tanpa keterangan'}</p>
      <video className="max-h-80 w-full rounded-xl bg-black" controls playsInline preload="metadata" src={sb!.storage.from('08rells-media').getPublicUrl(post.media_path).data.publicUrl} />
      <div className="flex flex-wrap gap-2">
        {post.status !== 'approved' && <button className="btn-alt" onClick={() => void review(post, 'approved')}>Setujui / Tampilkan</button>}
        {post.status !== 'rejected' && <button className="btn-alt" onClick={() => void review(post, 'rejected')}>Tolak</button>}
      </div>
    </article>)}
    {!rows.length && <p className="text-sm text-slate-500">Tidak ada video yang menunggu pemeriksaan.</p>}
  </section>
}
