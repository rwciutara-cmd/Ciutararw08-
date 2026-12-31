import { useEffect, useState, type FormEvent } from 'react'
import { assetUrl, sb } from './lib'
import { useAuth } from './auth'

export type SiteSettings = {
  id: boolean
  contact_name: string
  contact_phone: string
  maps_url: string
  banner_url: string
  home_title: string
  home_tagline: string
}

const DEFAULTS: SiteSettings = {
  id: true,
  contact_name: 'Agis',
  contact_phone: '081563131128',
  maps_url: 'https://www.google.com/maps/search/?api=1&query=Kampung+Ciutara+RW+08+Pondokkaso+Landeuh+Parungkuda+Sukabumi',
  banner_url: assetUrl('og.jpg'),
  home_title: 'WARGA RW 08',
  home_tagline: 'Satu Website untuk Seluruh Warga'
}

export function useSiteSettings() {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULTS)
  useEffect(() => {
    if (!sb) return
    sb.from('site_settings').select('*').eq('id', true).maybeSingle()
      .then(({ data }) => { if (data) setSettings(data as SiteSettings) })
  }, [])
  return settings
}

export function ContactPublic() {
  const settings = useSiteSettings()
  const wa = settings.contact_phone.replace(/\D/g, '').replace(/^0/, '62')
  const links = [
    { label: 'WhatsApp', href: `https://wa.me/${wa}`, icon: '◉' },
    { label: 'Lokasi', href: settings.maps_url, icon: '⌖' },
    { label: 'Facebook', href: 'https://www.facebook.com/ciuatararw08', icon: 'f' },
    { label: 'Website', href: 'https://rwciutara-cmd.github.io/Ciutararw08-/', icon: '◎' }
  ]
  return <section className="grid gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
    <h2 className="font-semibold">Kontak Pengurus RW 08</h2>
    <p className="text-xs text-slate-600">{settings.contact_name} · {settings.contact_phone}</p>
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      {links.map(link => <a key={link.label} href={link.href} target="_blank" rel="noreferrer" aria-label={link.label} title={link.label} className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-green-700">
        <span aria-hidden="true" className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-sm font-bold">{link.icon}</span>
        {link.label}
      </a>)}
    </div>
  </section>
}

export function OwnerSettings() {
  const { roles } = useAuth()
  const [settings, setSettings] = useState<SiteSettings>(DEFAULTS)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordMsg, setPasswordMsg] = useState('')
  const [passwordBusy, setPasswordBusy] = useState(false)
  const isSuperOwner = roles.some(r => r.role === 'super_owner')
  const allowed = isSuperOwner || roles.some(r => r.role === 'admin_rw')

  useEffect(() => {
    if (!sb || !allowed) return
    sb.from('site_settings').select('*').eq('id', true).single()
      .then(({ data, error }) => {
        if (data) setSettings(data as SiteSettings)
        if (error) setMsg(error.message)
      })
  }, [allowed])

  if (!allowed) return null

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!sb) return
    setBusy(true); setMsg('')
    const { id, ...values } = settings
    const { error } = await sb.from('site_settings').update({
      ...values, updated_at: new Date().toISOString()
    }).eq('id', true)
    setBusy(false)
    setMsg(error ? `Gagal menyimpan: ${error.message}` : 'Kontak dan lokasi berhasil diperbarui.')
  }

  async function deleteIdentity() {
    if (!sb) return
    const confirmed = window.confirm('Hapus identitas khusus website dan kembalikan ke identitas bawaan RW 08?')
    if (!confirmed) return
    setBusy(true); setMsg('')
    const { id, ...values } = DEFAULTS
    const { error } = await sb.from('site_settings').update({
      ...values, updated_at: new Date().toISOString()
    }).eq('id', true)
    setBusy(false)
    if (error) return setMsg(`Gagal menghapus identitas: ${error.message}`)
    setSettings(DEFAULTS)
    setMsg('Identitas khusus berhasil dihapus. Identitas bawaan RW 08 dipulihkan.')
  }

  async function changePassword(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!sb) return
    setPasswordMsg('')
    if (password.length < 12) return setPasswordMsg('Gunakan minimal 12 karakter.')
    if (password !== confirmPassword) return setPasswordMsg('Konfirmasi kata sandi tidak sama.')
    setPasswordBusy(true)
    const { error } = await sb.auth.updateUser({ password })
    setPasswordBusy(false)
    if (error) return setPasswordMsg(`Gagal mengganti kata sandi: ${error.message}`)
    setPassword(''); setConfirmPassword('')
    setPasswordMsg('Kata sandi Super Owner berhasil diganti.')
  }

  return <div className="grid gap-4">
    <section className="card grid gap-3">
      <h2>Kontak dan lokasi website</h2>
      <p className="text-sm text-slate-600">Admin RW dan Super Owner dapat mengubah identitas website.</p>
      <form className="grid gap-2" onSubmit={save}>
        <label className="grid gap-1 text-sm">Nama narahubung
          <input className="inp" required maxLength={100} value={settings.contact_name} onChange={e => setSettings(s => ({...s, contact_name:e.target.value}))}/>
        </label>
        <label className="grid gap-1 text-sm">Nomor telepon / WhatsApp
          <input className="inp" required inputMode="tel" maxLength={24} value={settings.contact_phone} onChange={e => setSettings(s => ({...s, contact_phone:e.target.value}))}/>
        </label>
        <label className="grid gap-1 text-sm">Tautan Google Maps
          <input className="inp" required type="url" value={settings.maps_url} onChange={e => setSettings(s => ({...s, maps_url:e.target.value}))}/>
        </label>
        <button className="btn" disabled={busy}>{busy ? 'Memproses…' : 'Simpan Identitas'}</button>
        <button type="button" className="btn-alt border border-red-300 text-red-700" disabled={busy} onClick={deleteIdentity}>Hapus Identitas</button>
      </form>
      {msg && <p role="status" className="text-sm">{msg}</p>}
    </section>

    {isSuperOwner && <section className="card grid gap-3">
      <h2>Keamanan akun Super Owner</h2>
      <p className="text-sm text-slate-600">Email pemilik: <b>rwciutara@gmail.com</b>. Kata sandi dapat diganti kapan saja setelah login. Gunakan kata sandi unik minimal 12 karakter dan jangan bagikan kepada siapa pun.</p>
      <form className="grid gap-2" onSubmit={changePassword}>
        <label className="grid gap-1 text-sm">Kata sandi baru
          <input className="inp" type="password" autoComplete="new-password" minLength={12} required value={password} onChange={e => setPassword(e.target.value)}/>
        </label>
        <label className="grid gap-1 text-sm">Ulangi kata sandi baru
          <input className="inp" type="password" autoComplete="new-password" minLength={12} required value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)}/>
        </label>
        <button className="btn" disabled={passwordBusy}>{passwordBusy ? 'Memproses…' : 'Ganti kata sandi'}</button>
      </form>
      {passwordMsg && <p role="status" className="text-sm">{passwordMsg}</p>}
    </section>}
  </div>
}
