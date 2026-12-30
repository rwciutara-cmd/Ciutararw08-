import { useEffect, useState, type FormEvent } from 'react'
import { sb } from './lib'

type KK = {
  id: string
  no_kk: string | null
  rt: number
  alamat: string
  kepala_keluarga: string
  status: string
}

type Anggota = {
  id: string
  household_id: string
  nama: string
  nik: string | null
  jenis_kelamin: string | null
  tanggal_lahir: string | null
  hubungan: string
  status: string
}

export function DataKK() {
  const [data, setData] = useState<KK[]>([])
  const [anggota, setAnggota] = useState<Anggota[]>([])
  const [pilih, setPilih] = useState('')
  const [cari, setCari] = useState('')
  const [msg, setMsg] = useState('')
  const [loading, setLoading] = useState(true)

  async function muat() {
    setLoading(true)
    const [k, a] = await Promise.all([
      sb!.from('rw08_households').select('*').order('rt').order('kepala_keluarga'),
      sb!.from('rw08_family_members').select('*').order('nama')
    ])
    setData((k.data ?? []) as KK[])
    setAnggota((a.data ?? []) as Anggota[])
    setMsg(k.error?.message || a.error?.message || '')
    setLoading(false)
  }

  useEffect(() => { void muat() }, [])

  async function tambahKK(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const f = new FormData(form)
    const row = {
      no_kk: String(f.get('no_kk') || '').trim() || null,
      rt: Number(f.get('rt')),
      alamat: String(f.get('alamat')).trim(),
      kepala_keluarga: String(f.get('kepala')).trim()
    }
    const r = await sb!.from('rw08_households').insert(row)
    if (r.error) return setMsg(r.error.message)
    form.reset()
    setMsg('Data KK berhasil ditambahkan.')
    await muat()
  }

  async function tambahAnggota(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const f = new FormData(form)
    const row = {
      household_id: pilih,
      nama: String(f.get('nama')).trim(),
      nik: String(f.get('nik') || '').trim() || null,
      jenis_kelamin: String(f.get('jk')),
      tanggal_lahir: String(f.get('lahir') || '') || null,
      hubungan: String(f.get('hubungan')).trim()
    }
    const r = await sb!.from('rw08_family_members').insert(row)
    if (r.error) return setMsg(r.error.message)
    form.reset()
    setMsg('Anggota keluarga berhasil ditambahkan.')
    await muat()
  }

  async function pindahKK(id: string) {
    const tanggal = new Date().toISOString().slice(0, 10)
    if (!confirm('Tandai seluruh KK ini sebagai pindah keluar?')) return
    const r = await sb!.from('rw08_households')
      .update({ status: 'pindah_keluar', tanggal_pindah: tanggal })
      .eq('id', id)
    if (r.error) return setMsg(r.error.message)
    const a = await sb!.from('rw08_resident_movements').insert({
      household_id: id,
      jenis_perpindahan: 'keluar',
      tanggal,
      keterangan: 'Perpindahan seluruh keluarga'
    })
    setMsg(a.error?.message || 'Status KK diperbarui.')
    await muat()
  }

  async function pindahAnggota(id: string, householdId: string) {
    const tanggal = new Date().toISOString().slice(0, 10)
    if (!confirm('Tandai anggota ini pindah keluar?')) return
    const r = await sb!.from('rw08_family_members')
      .update({ status: 'pindah_keluar' }).eq('id', id)
    if (r.error) return setMsg(r.error.message)
    const a = await sb!.from('rw08_resident_movements').insert({
      household_id: householdId,
      member_id: id,
      jenis_perpindahan: 'keluar',
      tanggal,
      keterangan: 'Anggota keluarga pindah keluar'
    })
    setMsg(a.error?.message || 'Status anggota diperbarui.')
    await muat()
  }

  const hasil = data.filter(k =>
    `${k.no_kk ?? ''} ${k.kepala_keluarga} ${k.alamat} RT ${k.rt}`
      .toLowerCase().includes(cari.toLowerCase())
  )

  return <section className="card grid gap-3">
    <h2>Data Kartu Keluarga RW 08</h2>
    <p className="text-sm">Pendataan KK RT 19, 20, 21, dan 22.</p>

    {msg && <p role="status" className="text-sm">{msg}</p>}

    <form className="grid gap-2" onSubmit={tambahKK}>
      <h3 className="font-semibold">Tambah Kartu Keluarga</h3>
      <label>Nomor KK (16 digit)
        <input className="inp" name="no_kk" inputMode="numeric"
          pattern="[0-9]{16}" maxLength={16} />
      </label>
      <label>RT
        <select className="inp" name="rt" required defaultValue="19">
          {[19, 20, 21, 22].map(r =>
            <option key={r} value={r}>RT {r}</option>
          )}
        </select>
      </label>
      <label>Nama Kepala Keluarga
        <input className="inp" name="kepala" required maxLength={150} />
      </label>
      <label>Alamat
        <input className="inp" name="alamat" required maxLength={250} />
      </label>
      <button className="btn">Simpan KK</button>
    </form>

    <hr />
    <h3 className="font-semibold">Tambah Anggota Keluarga</h3>
    <label>Pilih KK
      <select className="inp" value={pilih}
        onChange={e => setPilih(e.target.value)}>
        <option value="">Pilih kepala keluarga</option>
        {data.filter(k => k.status === 'aktif').map(k =>
          <option key={k.id} value={k.id}>
            RT {k.rt} — {k.kepala_keluarga}
          </option>
        )}
      </select>
    </label>

    <form className="grid gap-2" onSubmit={tambahAnggota}>
      <label>Nama anggota
        <input className="inp" name="nama" required maxLength={150} />
      </label>
      <label>NIK (16 digit)
        <input className="inp" name="nik" inputMode="numeric"
          pattern="[0-9]{16}" maxLength={16} />
      </label>
      <label>Jenis kelamin
        <select className="inp" name="jk" required>
          <option value="L">Laki-laki</option>
          <option value="P">Perempuan</option>
        </select>
      </label>
      <label>Tanggal lahir
        <input className="inp" name="lahir" type="date" />
      </label>
      <label>Hubungan keluarga
        <select className="inp" name="hubungan" required>
          {['Kepala Keluarga', 'Istri', 'Suami', 'Anak',
            'Orang Tua', 'Mertua', 'Famili Lain'].map(x =>
            <option key={x}>{x}</option>
          )}
        </select>
      </label>
      <button className="btn" disabled={!pilih}>Simpan Anggota</button>
    </form>

    <hr />
    <h3 className="font-semibold">Daftar Kartu Keluarga</h3>
    <input className="inp" placeholder="Cari nama, nomor KK, atau RT..."
      value={cari} onChange={e => setCari(e.target.value)} />

    {loading ? <p>Memuat data...</p> : hasil.map(k => {
      const orang = anggota.filter(a => a.household_id === k.id)
      return <article className="card grid gap-2" key={k.id}>
        <p className="font-semibold">
          RT {k.rt} · {k.kepala_keluarga}
        </p>
        <p className="text-sm">No. KK: {k.no_kk || 'Belum diisi'}</p>
        <p className="text-sm">Alamat: {k.alamat}</p>
        <p className="text-sm">Status: {k.status}</p>
        <p className="text-sm font-semibold">
          Anggota keluarga ({orang.length})
        </p>
        {orang.map(a =>
          <div key={a.id} className="border-t pt-2 text-sm">
            <p>{a.nama} · {a.hubungan}</p>
            <p>Status: {a.status}</p>
            {a.status === 'aktif' && k.status === 'aktif' &&
              <button type="button" className="btn-alt mt-1"
                onClick={() => pindahAnggota(a.id, k.id)}>
                Pindah keluar
              </button>}
          </div>
        )}
        {k.status === 'aktif' &&
          <button type="button" className="btn-alt"
            onClick={() => pindahKK(k.id)}>
            Pindahkan seluruh KK keluar
          </button>}
      </article>
    })}
    {!loading && hasil.length === 0 && <p>Belum ada data KK.</p>}
    <button type="button" className="btn-alt" onClick={() => void muat()}>
      Muat ulang data
    </button>
  </section>
}
