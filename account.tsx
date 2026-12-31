import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { appUrl, sb, RTS, ROLES, STATUS } from './lib'
import { useAuth } from './auth'

const OWNER_EMAIL = 'rwciutara@gmail.com'

export function Akun() {
  const { loading, uid, profile, roles, error, login, logout, reload } = useAuth()
  const [msg, setMsg] = useState('')
  const [ownerPassword, setOwnerPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [recoverySent, setRecoverySent] = useState(false)
  const [resetPassword, setResetPassword] = useState('')
  const [resetConfirm, setResetConfirm] = useState('')
  const [resetBusy, setResetBusy] = useState(false)
  const isPasswordRecovery = new URLSearchParams(window.location.search).get('reset') === '1'

  if (!sb) return <p className="card">Login belum aktif: Supabase belum dikonfigurasi.</p>
  if (isPasswordRecovery) return <section className="card grid gap-3">
    <h1>Buat kata sandi baru Super Owner</h1>
    <p className="text-sm text-slate-600">Gunakan tautan reset yang dikirim ke email pemilik. Buat kata sandi unik minimal 12 karakter.</p>
    <form className="grid gap-2" onSubmit={async e => {
      e.preventDefault()
      setMsg('')
      if (resetPassword.length < 12) return setMsg('Kata sandi minimal 12 karakter.')
      if (resetPassword !== resetConfirm) return setMsg('Konfirmasi kata sandi tidak sama.')
      setResetBusy(true)
      const { error } = await sb!.auth.updateUser({ password: resetPassword })
      setResetBusy(false)
      if (error) return setMsg(`Gagal memperbarui kata sandi: ${error.message}`)
      setResetPassword(''); setResetConfirm('')
      setMsg('Kata sandi berhasil diperbarui. Silakan masuk kembali sebagai Super Owner.')
      window.history.replaceState({}, '', appUrl('akun'))
    }}>
      <label className="grid gap-1 text-sm">Kata sandi baru
        <input className="inp" type="password" autoComplete="new-password" minLength={12} required value={resetPassword} onChange={e => setResetPassword(e.target.value)}/>
      </label>
      <label className="grid gap-1 text-sm">Ulangi kata sandi baru
        <input className="inp" type="password" autoComplete="new-password" minLength={12} required value={resetConfirm} onChange={e => setResetConfirm(e.target.value)}/>
      </label>
      <button className="btn" disabled={resetBusy}>{resetBusy ? 'Memproses…' : 'Simpan kata sandi baru'}</button>
    </form>
    {msg && <p role="status" className="text-sm">{msg}</p>}
  </section>
  if (loading) return <p>Memuat…</p>

  async function ownerLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy(true); setMsg('')
    try {
      const { error } = await sb!.auth.signInWithPassword({ email: OWNER_EMAIL, password: ownerPassword })
      if (error) setMsg('Login pemilik gagal. Periksa kata sandi atau gunakan fitur lupa kata sandi.')
    } catch {
      setMsg('Login pemilik gagal karena koneksi bermasalah. Coba lagi.')
    } finally {
      setBusy(false)
      setOwnerPassword('')
    }
  }

  async function resetOwnerPassword() {
    setBusy(true); setMsg('')
    try {
      const { error } = await sb!.auth.resetPasswordForEmail(OWNER_EMAIL, {
        redirectTo: `${window.location.origin}${appUrl('akun')}?reset=1`
      })
      if (error) setMsg(`Permintaan reset gagal: ${error.message}`)
      else { setRecoverySent(true); setMsg('Tautan reset kata sandi dikirim jika email terdaftar. Periksa kotak masuk dan folder spam.') }
    } catch {
      setMsg('Permintaan reset gagal karena koneksi bermasalah. Coba lagi.')
    } finally {
      setBusy(false)
    }
  }

  if (!uid) return <div className="grid gap-4">
    <div className="card grid gap-3">
      <h1>Masuk Admin</h1>
      <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
        <b>PERINGATAN AKSES AKUN</b>
        <p className="mt-1">Akun website hanya diberikan oleh Admin RW 08 atau Super Owner. Warga tidak dapat mendaftar atau membuat akun sendiri. Jika membutuhkan akses, silakan hubungi Admin RW 08. Jangan membagikan kata sandi kepada siapa pun.</p>
      </div>
      <p className="text-sm text-slate-600">Gunakan akun Google yang telah didaftarkan dan disetujui oleh pengelola.</p>
      <button className="btn" onClick={() => { setMsg(''); void login() }}>Masuk Admin dengan Google</button>
    </div>
    <div className="card grid gap-3">
      <h2>Login Pemilik Website (Super Owner)</h2>
      <p className="text-sm text-slate-600">Login khusus pemilik menggunakan email yang telah ditetapkan.</p>
      <form className="grid gap-2" onSubmit={ownerLogin}>
        <label className="grid gap-1 text-sm">Email pemilik
          <input className="inp" value={OWNER_EMAIL} readOnly />
        </label>
        <label className="grid gap-1 text-sm">Kata sandi
          <input className="inp" type="password" autoComplete="current-password" required value={ownerPassword} onChange={e => setOwnerPassword(e.target.value)}/>
        </label>
        <button className="btn" disabled={busy}>{busy ? 'Memproses…' : 'Masuk sebagai Super Owner'}</button>
      </form>
      <button className="justify-self-start text-sm text-navy underline" disabled={busy || recoverySent} onClick={resetOwnerPassword}>Lupa kata sandi pemilik?</button>
    </div>
    {(msg || error) && <p role={error ? 'alert' : 'status'} className="card text-sm">{msg || error}</p>}
  </div>

  if (!profile) return <div className="card"><p role="alert">Profil tidak dapat dimuat. {error}</p><button className="btn-alt" onClick={logout}>Logout</button></div>

  async function simpan(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const r = await sb!.rpc('update_my_profile', { p_name: f.get('nama'), p_phone: f.get('hp'), p_rt: Number(f.get('rt')) })
    setMsg(r.error ? r.error.message : 'Tersimpan.'); await reload()
  }
  async function hapus() {
    if (!confirm('Hapus akun secara permanen? Tindakan ini tidak dapat dibatalkan.')) return
    const r = await sb!.rpc('delete_my_account')
    if (r.error) return setMsg(r.error.message)
    await sb!.auth.signOut({ scope: 'local' }); location.href = appUrl('')
  }
  const isAdmin = roles.length > 0
  const isOwner = roles.some(r => r.role === 'super_owner')
  return <div className="grid gap-4">
    <h1>Akun saya</h1>
    <div className="card"><p className="font-semibold">{profile.email}</p>
      <p>Status: <b>{isOwner ? 'Super Owner' : profile.rt ? STATUS[profile.status] : 'Lengkapi profil'}</b></p>
      {roles.map(r => <p key={r.role}>Peran: {ROLES[r.role]} {r.rt}</p>)}
      <div className="mt-2 flex flex-wrap gap-2">
        {isAdmin && <Link className="btn" to="/admin">Dashboard admin</Link>}
        {isOwner && <Link className="btn" to="/owner">Dashboard Super Owner</Link>}
        <button className="btn-alt" onClick={logout}>Logout</button>
      </div></div>
    {isOwner && <div className="card grid gap-2">
      <h2>Keamanan akun pemilik</h2>
      <p className="text-sm">Kata sandi dapat diganti dari Dashboard Super Owner. Jika lupa, logout lalu gunakan fitur “Lupa kata sandi pemilik?” di halaman Masuk.</p>
    </div>}
    {profile.status !== 'disabled' && !isOwner ? <form className="card grid gap-3" onSubmit={simpan}>
      <label>Nama lengkap<input className="inp" name="nama" required minLength={3} defaultValue={profile.full_name} /></label>
      <label>Nomor HP (opsional)<input className="inp" name="hp" inputMode="tel" defaultValue={profile.phone ?? ''} /></label>
      <label>RT<select className="inp" name="rt" required defaultValue={profile.rt ?? ''}><option value="">Pilih RT</option>{RTS.map(r => <option key={r} value={r}>RT {r}</option>)}</select></label>
      <button className="btn">Simpan</button>
    </form> : !isOwner ? <p className="card">Akun dinonaktifkan. Hubungi admin RW untuk pemulihan atau banding.</p> : null}
    {(msg || error) && <p role={error ? 'alert' : 'status'} className="card">{msg || error}</p>}
    {!isOwner && <button className="justify-self-start text-sm text-red-700 underline" onClick={hapus}>Hapus akun saya</button>}
  </div>
}
