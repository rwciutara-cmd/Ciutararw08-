
import { useState, type FormEvent } from 'react'
import { sb } from './lib'

const PAKET = [
  { hari: 7, harga: 10000, nama: 'Mingguan' },
  { hari: 30, harga: 30000, nama: 'Bulanan' },
  { hari: 90, harga: 75000, nama: 'Tiga Bulan' }
]

export function Iklan() {
  const [paket, setPaket] = useState(30)
  const [pesan, setPesan] = useState('')
  const [loading, setLoading] = useState(false)

  async function daftar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!sb) return setPesan('Layanan database belum tersedia.')
    const form = e.currentTarget
const f = new FormData(form)
    setLoading(true)
    setPesan('')

    const p = PAKET.find(x => x.hari === paket)!
    const { error } = await sb.from('iklan_usaha').insert({
      nama_usaha: String(f.get('nama')).trim(),
      nama_pemilik: String(f.get('pemilik')).trim(),
      whatsapp: String(f.get('whatsapp')).trim(),
      alamat: String(f.get('alamat')).trim(),
      deskripsi: String(f.get('deskripsi')).trim(),
      foto_url: String(f.get('foto') || '').trim() || null,
      paket_hari: p.hari,
      harga: p.harga,
      status: 'pending'
    })

    setLoading(false)
    if (error) return setPesan('Pendaftaran belum berhasil: ' + error.message)
    form.reset()
    setPesan('Pendaftaran berhasil dikirim. Menunggu pemeriksaan Super Owner.')
  }

  return <section className="mx-auto grid max-w-2xl gap-5">
    <div className="rounded-2xl bg-navy p-6 text-white">
      <p className="text-sm font-semibold text-green-300">PROMOSI USAHA</p>
      <h1 className="mt-2 text-2xl font-bold">Iklan Usaha RW 08</h1>
      <p className="mt-2 text-sm">Promosikan usaha dan produk Anda kepada masyarakat melalui website Warga RW 08 Kampung Ciutara.</p>
    </div>

    <div className="grid gap-3 sm:grid-cols-3">
      {PAKET.map(p => <button type="button" key={p.hari}
        onClick={() => setPaket(p.hari)}
        className={`card text-left ${paket === p.hari ? 'ring-2 ring-green-600' : ''}`}>
        <b>{p.nama}</b>
        <p className="mt-2 text-lg font-bold text-daun">Rp{p.harga.toLocaleString('id-ID')}</p>
        <p className="text-sm">{p.hari} hari</p>
      </button>)}
    </div>

    <form className="card grid gap-3" onSubmit={daftar}>
      <h2 className="text-lg font-bold">Formulir pendaftaran usaha</h2>
      <label>Nama usaha
        <input className="inp" name="nama" required maxLength={120} />
      </label>
      <label>Nama pemilik
        <input className="inp" name="pemilik" required maxLength={120} />
      </label>
      <label>Nomor WhatsApp
        <input className="inp" name="whatsapp" type="tel" required maxLength={20} />
      </label>
      <label>Alamat usaha
        <input className="inp" name="alamat" required maxLength={250} />
      </label>
      <label>Deskripsi usaha atau produk
        <textarea className="inp" name="deskripsi" rows={4} required maxLength={2000} />
      </label>
      <label>Link foto usaha atau produk (opsional)
        <input className="inp" name="foto" type="url" placeholder="https://..." />
      </label>
      <p className="text-sm">Paket dipilih: {PAKET.find(p => p.hari === paket)?.nama} — Rp{PAKET.find(p => p.hari === paket)?.harga.toLocaleString('id-ID')}</p>
      <button className="btn" disabled={loading}>
        {loading ? 'Mengirim...' : 'Kirim pendaftaran'}
      </button>
      {pesan && <p role="status" className="text-sm">{pesan}</p>}
    </form>
    <p className="text-xs text-gray-500">Pendaftaran akan diperiksa oleh pengelola RW 08. Iklan hanya ditayangkan setelah disetujui dan pembayaran diverifikasi.</p>
  </section>
}
